import { createServerFn } from '@tanstack/react-start'
import { endOfDay, startOfDay } from 'date-fns'
import { and, type AnyColumn, count, desc, eq, gte, inArray, lte, max, notInArray, type SQL, sql } from 'drizzle-orm'
import { z } from 'zod'

import { db, type SchemaDatabase } from '@/db'
import { giftedItems, itemComments, itemGroups, items, lists, userRelationships, users } from '@/db/schema'
import type { ListType, Priority } from '@/db/schema/enums'
import { refreshMentionNames } from '@/lib/comment-mentions-server'
import { visibleItemsWhere } from '@/lib/item-visibility'
import { loggingMiddleware } from '@/lib/logger'
import { notBanned } from '@/lib/people'
import { getViewerAccessLevelForList } from '@/lib/permissions'
import { filterItemsForRestricted } from '@/lib/restricted-filter'
import { presetCutoff, type TimeframeValue } from '@/lib/timeframe'
import { authMiddleware } from '@/middleware/auth'

const TimeframeSchema = z.discriminatedUnion('kind', [
	z.object({ kind: z.literal('preset'), preset: z.enum(['30d', '60d', '6m', '12m', 'all']) }),
	z.object({ kind: z.literal('custom'), from: z.coerce.date(), to: z.coerce.date() }),
])

const RecentInputSchema = z.object({ timeframe: TimeframeSchema })

// Resolves a timeframe to an SQL predicate against a created-at column.
// `'all'` yields no predicate; presets become a lower-bound `>=`; custom
// ranges become a `BETWEEN`-style pair using start/end-of-day, matching
// the in-memory `matchesTimeframe` semantics.
function createdAtWithin(column: AnyColumn, timeframe: TimeframeValue): Array<SQL> {
	if (timeframe.kind === 'preset') {
		const cutoff = presetCutoff(timeframe.preset)
		return cutoff ? [gte(column, cutoff)] : []
	}
	return [gte(column, startOfDay(timeframe.from)), lte(column, endOfDay(timeframe.to))]
}

// Loads the partner/restricted context the recent feeds need. Cached as a
// single helper so both feeds keep the same restricted-filter behaviour.
async function loadRestrictedContext(viewerId: string): Promise<{ restrictedOwnerIds: Set<string>; viewerPartnerId: string | null }> {
	const [restrictedRels, me] = await Promise.all([
		db.query.userRelationships.findMany({
			where: (rel, { and: a, eq: e }) => a(e(rel.viewerUserId, viewerId), e(rel.accessLevel, 'restricted')),
			columns: { ownerUserId: true },
		}),
		db.query.users.findFirst({ where: eq(users.id, viewerId), columns: { partnerId: true } }),
	])
	return {
		restrictedOwnerIds: new Set(restrictedRels.map(r => r.ownerUserId)),
		viewerPartnerId: me?.partnerId ?? null,
	}
}

// Drops items that a restricted viewer should not see in cross-list feeds.
// `rowsByOwner` lets the caller skip the DB lookup for non-restricted owners.
async function dropItemsHiddenFromRestricted<T extends { id: number; listOwnerId: string }>(
	rows: ReadonlyArray<T>,
	viewerId: string,
	context: { restrictedOwnerIds: Set<string>; viewerPartnerId: string | null }
): Promise<Array<T>> {
	if (context.restrictedOwnerIds.size === 0) return [...rows]
	const restrictedItemIds = rows.filter(r => context.restrictedOwnerIds.has(r.listOwnerId)).map(r => r.id)
	if (restrictedItemIds.length === 0) return [...rows]

	const [itemRows, claimRows] = await Promise.all([
		db
			.select({ id: items.id, quantity: items.quantity, groupId: items.groupId, groupSortOrder: items.groupSortOrder })
			.from(items)
			.where(inArray(items.id, restrictedItemIds)),
		db
			.select({
				itemId: giftedItems.itemId,
				gifterId: giftedItems.gifterId,
				additionalGifterIds: giftedItems.additionalGifterIds,
				quantity: giftedItems.quantity,
			})
			.from(giftedItems)
			.where(inArray(giftedItems.itemId, restrictedItemIds)),
	])
	const groupIds = Array.from(new Set(itemRows.map(i => i.groupId).filter((g): g is number => g !== null)))
	const groupRows =
		groupIds.length > 0
			? await db.select({ id: itemGroups.id, type: itemGroups.type }).from(itemGroups).where(inArray(itemGroups.id, groupIds))
			: []

	const claimsByItem = new Map<number, Array<{ gifterId: string; additionalGifterIds: Array<string> | null; quantity: number }>>()
	for (const c of claimRows) {
		const bucket = claimsByItem.get(c.itemId) ?? []
		bucket.push({ gifterId: c.gifterId, additionalGifterIds: c.additionalGifterIds, quantity: c.quantity })
		claimsByItem.set(c.itemId, bucket)
	}
	const itemsForFilter = itemRows.map(i => ({
		id: i.id,
		quantity: i.quantity,
		groupId: i.groupId,
		groupSortOrder: i.groupSortOrder,
		gifts: claimsByItem.get(i.id) ?? [],
	}))
	const visible = filterItemsForRestricted(itemsForFilter, groupRows, viewerId, context.viewerPartnerId)
	const visibleIds = new Set(visible.map(i => i.id))

	return rows.filter(r => !context.restrictedOwnerIds.has(r.listOwnerId) || visibleIds.has(r.id))
}

// ===============================
// READ - recent items (across visible lists)
// ===============================

// Which of these rows sit on lists where the viewer gets no comments (the
// owner restricted them; see `canUseListComments`). A list for a dependent
// resolves through the dependent's guardians, not the list's owner, so
// those go through the list-aware resolver, once per dependent.
export async function commentHiddenItemIds<T extends { id: number; listOwnerId: string; subjectDependentId: string | null }>(
	rows: ReadonlyArray<T>,
	viewerId: string,
	restrictedOwnerIds: ReadonlySet<string>,
	dbx: SchemaDatabase = db
): Promise<Set<number>> {
	const levelByDependent = new Map<string, ReturnType<typeof getViewerAccessLevelForList>>()
	const hidden = new Set<number>()
	for (const r of rows) {
		if (!r.subjectDependentId) {
			if (restrictedOwnerIds.has(r.listOwnerId)) hidden.add(r.id)
			continue
		}
		let level = levelByDependent.get(r.subjectDependentId)
		if (!level) {
			level = getViewerAccessLevelForList(viewerId, { ownerId: r.listOwnerId, subjectDependentId: r.subjectDependentId }, dbx)
			levelByDependent.set(r.subjectDependentId, level)
		}
		if ((await level) === 'restricted') hidden.add(r.id)
	}
	return hidden
}

export type RecentItemRow = {
	id: number
	title: string
	url: string | null
	price: string | null
	imageUrl: string | null
	priority: Priority
	quantity: number
	createdAt: Date
	listId: number
	listName: string
	listType: ListType
	listOwnerName: string | null
	listOwnerEmail: string
	listOwnerImage: string | null
	// Populated when the list is FOR a dependent. UI surfaces should
	// render the dependent's identity in place of the (guardian) owner's
	// when this is non-null.
	subjectDependentId: string | null
	subjectDependentName: string | null
	subjectDependentImage: string | null
	commentCount: number
}

export const getRecentItems = createServerFn({ method: 'GET' })
	.middleware([authMiddleware, loggingMiddleware])
	.inputValidator((data: z.input<typeof RecentInputSchema>) => RecentInputSchema.parse(data))
	.handler(async ({ context, data }): Promise<Array<RecentItemRow>> => {
		const viewerId = context.session.user.id

		const deniedOwners = db
			.select({ ownerUserId: userRelationships.ownerUserId })
			.from(userRelationships)
			.where(and(eq(userRelationships.viewerUserId, viewerId), eq(userRelationships.accessLevel, 'none')))

		// Independent of the item query below; kick it off in parallel.
		const restrictedCtxPromise = loadRestrictedContext(viewerId)
		const rawRows = await db
			.select({
				id: items.id,
				title: items.title,
				url: items.url,
				price: items.price,
				imageUrl: items.imageUrl,
				priority: items.priority,
				quantity: items.quantity,
				createdAt: items.createdAt,
				listId: lists.id,
				listName: lists.name,
				listType: lists.type,
				listOwnerId: lists.ownerId,
				listOwnerName: users.name,
				listOwnerEmail: users.email,
				listOwnerImage: users.image,
				subjectDependentId: lists.subjectDependentId,
				subjectDependentName: sql<string | null>`subject_dep.name`,
				subjectDependentImage: sql<string | null>`subject_dep.image`,
			})
			.from(items)
			.innerJoin(lists, and(eq(lists.id, items.listId), eq(lists.isActive, true), eq(lists.isPrivate, false)))
			.innerJoin(users, eq(users.id, lists.ownerId))
			.leftJoin(sql`dependents as subject_dep`, sql`subject_dep.id = ${lists.subjectDependentId}`)
			.where(
				and(
					visibleItemsWhere('visible'),
					...createdAtWithin(items.createdAt, data.timeframe),
					notInArray(lists.ownerId, deniedOwners),
					notBanned()
				)
			)
			.orderBy(desc(items.createdAt))
			.limit(50)

		const restrictedCtx = await restrictedCtxPromise
		const rows = await dropItemsHiddenFromRestricted(rawRows, viewerId, restrictedCtx)

		// No comment counts from lists whose owner restricted the viewer.
		const commentHidden = await commentHiddenItemIds(rows, viewerId, restrictedCtx.restrictedOwnerIds)
		const itemIds = rows.filter(r => !commentHidden.has(r.id)).map(r => r.id)
		const counts =
			itemIds.length > 0
				? await db
						.select({ itemId: itemComments.itemId, total: count() })
						.from(itemComments)
						.where(inArray(itemComments.itemId, itemIds))
						.groupBy(itemComments.itemId)
				: []
		const countMap = new Map(counts.map(c => [c.itemId, Number(c.total)]))

		return rows.map(r => {
			// Strip the helper-only listOwnerId from the public payload.
			const { listOwnerId: _ownerId, ...rest } = r
			return {
				...rest,
				priority: r.priority,
				listType: r.listType,
				commentCount: countMap.get(r.id) ?? 0,
			}
		})
	})

// ===============================
// READ - recent conversations (items with recent comment activity)
// ===============================

const COMMENTS_PER_ITEM = 3
const ITEM_LIMIT = 25

export type RecentConversationComment = {
	id: number
	comment: string
	createdAt: Date
	user: {
		id: string
		name: string | null
		email: string
		image: string | null
	}
}

export type RecentConversationRow = {
	id: number
	title: string
	url: string | null
	priority: Priority
	imageUrl: string | null
	createdAt: Date
	listId: number
	listName: string
	listType: ListType
	listOwnerName: string | null
	listOwnerEmail: string
	listOwnerImage: string | null
	subjectDependentId: string | null
	subjectDependentName: string | null
	subjectDependentImage: string | null
	comments: Array<RecentConversationComment>
	commentCount: number
}

export const getRecentConversations = createServerFn({ method: 'GET' })
	.middleware([authMiddleware, loggingMiddleware])
	.inputValidator((data: z.input<typeof RecentInputSchema>) => RecentInputSchema.parse(data))
	.handler(async ({ context, data }): Promise<Array<RecentConversationRow>> => {
		const viewerId = context.session.user.id

		const deniedOwners = db
			.select({ ownerUserId: userRelationships.ownerUserId })
			.from(userRelationships)
			.where(and(eq(userRelationships.viewerUserId, viewerId), eq(userRelationships.accessLevel, 'none')))

		const activeItems = await db
			.select({
				itemId: itemComments.itemId,
				latestAt: max(itemComments.createdAt),
				total: count(),
			})
			.from(itemComments)
			.innerJoin(items, eq(items.id, itemComments.itemId))
			.innerJoin(lists, and(eq(lists.id, items.listId), eq(lists.isActive, true), eq(lists.isPrivate, false)))
			.where(
				and(
					visibleItemsWhere('visible'),
					...createdAtWithin(itemComments.createdAt, data.timeframe),
					notInArray(lists.ownerId, deniedOwners)
				)
			)
			.groupBy(itemComments.itemId)
			.orderBy(desc(max(itemComments.createdAt)))
			.limit(ITEM_LIMIT)

		if (activeItems.length === 0) return []

		const itemIds = activeItems.map(r => r.itemId)

		// Independent of the item query below; kick it off in parallel.
		const restrictedCtxPromise = loadRestrictedContext(viewerId)
		const itemRowsRaw = await db
			.select({
				id: items.id,
				title: items.title,
				url: items.url,
				priority: items.priority,
				imageUrl: items.imageUrl,
				createdAt: items.createdAt,
				listId: lists.id,
				listName: lists.name,
				listType: lists.type,
				listOwnerId: lists.ownerId,
				listOwnerName: users.name,
				listOwnerEmail: users.email,
				listOwnerImage: users.image,
				subjectDependentId: lists.subjectDependentId,
				subjectDependentName: sql<string | null>`subject_dep.name`,
				subjectDependentImage: sql<string | null>`subject_dep.image`,
			})
			.from(items)
			.innerJoin(lists, eq(lists.id, items.listId))
			.innerJoin(users, eq(users.id, lists.ownerId))
			.leftJoin(sql`dependents as subject_dep`, sql`subject_dep.id = ${lists.subjectDependentId}`)
			.where(and(inArray(items.id, itemIds), notBanned()))

		const restrictedCtx = await restrictedCtxPromise
		const visibleRows = await dropItemsHiddenFromRestricted(itemRowsRaw, viewerId, restrictedCtx)
		// A conversation on a list whose owner restricted the viewer is not
		// theirs to read, even when they can see the item.
		const commentHidden = await commentHiddenItemIds(visibleRows, viewerId, restrictedCtx.restrictedOwnerIds)
		const itemRows = visibleRows.filter(r => !commentHidden.has(r.id))

		const itemMap = new Map(itemRows.map(r => [r.id, r]))

		// Top N comments per item using a window function. Drizzle's typed
		// builder doesn't have a clean shorthand for this so we drop into
		// raw SQL via a CTE and ROW_NUMBER().
		const commentRows = await db.execute<{
			id: number
			item_id: number
			user_id: string
			comment: string
			created_at: Date
		}>(sql`
			SELECT id, item_id, user_id, comment, created_at FROM (
				SELECT
					${itemComments.id} AS id,
					${itemComments.itemId} AS item_id,
					${itemComments.userId} AS user_id,
					${itemComments.comment} AS comment,
					${itemComments.createdAt} AS created_at,
					ROW_NUMBER() OVER (PARTITION BY ${itemComments.itemId} ORDER BY ${itemComments.createdAt} DESC) AS rn
				FROM ${itemComments}
				WHERE ${itemComments.itemId} IN (${sql.join(
					itemIds.map(id => sql`${id}`),
					sql`, `
				)})
			) ranked
			WHERE rn <= ${COMMENTS_PER_ITEM}
			ORDER BY item_id, created_at DESC
		`)

		const commenterIds = [...new Set(commentRows.rows.map(r => r.user_id))]
		const commenters =
			commenterIds.length > 0
				? await db.query.users.findMany({
						where: (u, { inArray: ia }) => ia(u.id, commenterIds),
						columns: { id: true, name: true, email: true, image: true },
					})
				: []
		const commenterMap = new Map(commenters.map(c => [c.id, c]))

		const commentsByItem = new Map<number, Array<RecentConversationComment>>()
		for (const row of await refreshMentionNames(db, commentRows.rows)) {
			const list = commentsByItem.get(row.item_id) ?? []
			list.push({
				id: row.id,
				comment: row.comment,
				createdAt: new Date(row.created_at),
				user: commenterMap.get(row.user_id) ?? { id: row.user_id, name: null, email: '', image: null },
			})
			commentsByItem.set(row.item_id, list)
		}

		return activeItems
			.map(active => {
				const item = itemMap.get(active.itemId)
				if (!item) return null
				return {
					id: item.id,
					title: item.title,
					url: item.url,
					priority: item.priority,
					imageUrl: item.imageUrl,
					createdAt: item.createdAt,
					listId: item.listId,
					listName: item.listName,
					listType: item.listType,
					listOwnerName: item.listOwnerName,
					listOwnerEmail: item.listOwnerEmail,
					listOwnerImage: item.listOwnerImage,
					comments: commentsByItem.get(item.id) ?? [],
					commentCount: Number(active.total),
				}
			})
			.filter((r): r is RecentConversationRow => r !== null)
	})
