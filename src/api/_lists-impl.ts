// Server-only list implementations. Lives in a separate file from
// `lists.ts` so server-only side-effecting imports stay out of the
// client bundle. `lists.ts` only references these from inside server-fn
// handler / inputValidator bodies, which TanStack Start strips on the
// client.

import { and, arrayOverlaps, asc, count, desc, eq, inArray, isNotNull, max, ne, or, sql } from 'drizzle-orm'
import { z } from 'zod'

import type { SchemaDatabase } from '@/db'
import { db } from '@/db'
import {
	customHolidays,
	dependentGuardianships,
	dependents,
	giftedItems,
	guardianships,
	itemGroups,
	items,
	listAddons,
	listEditors,
	lists,
	todoItems,
	userRelationships,
	users,
} from '@/db/schema'
import { type BirthMonth, type GroupType, type ListType, listTypeEnumValues, type Priority } from '@/db/schema/enums'
import type { ListAddon } from '@/db/schema/lists'
import type { ArchiveBannerInfo } from '@/lib/archive-schedule-loader'
import { loadArchiveBannerInfo } from '@/lib/archive-schedule-loader'
import { customHolidayDisplayDate } from '@/lib/custom-holidays'
import { computeListItemCounts } from '@/lib/gifts'
import { type CategorySummary, effectiveCategoryId } from '@/lib/item-categories'
import { visibleItemsWhere } from '@/lib/item-visibility'
import { notifyListEvent } from '@/lib/list-event-bus'
import { listsCreatedTotal } from '@/lib/observability/metrics'
import { userHasPendingDeletionClaimOnList } from '@/lib/orphan-claims'
import { notBanned } from '@/lib/people'
import { canEditListAsAnyone, canViewList, getViewerAccessLevelForList } from '@/lib/permissions'
import { filterItemsForRestricted } from '@/lib/restricted-filter'
import { isListTypeDisabled } from '@/lib/settings'
import { getAppSettings } from '@/lib/settings-loader'

import { loadCategoriesForList } from './_categories-impl'
import { getItemsForListViewImpl } from './_items-extra-impl'

// =====================================================================
// Public types
// =====================================================================

export type AddonOnList = Pick<
	ListAddon,
	'id' | 'listId' | 'userId' | 'description' | 'totalCost' | 'notes' | 'url' | 'imageUrl' | 'createdAt'
> & {
	user: {
		id: string
		name: string | null
		email: string
		image: string | null
	}
}

export type GroupSummary = {
	id: number
	type: GroupType
	name: string | null
	priority: Priority
	sortOrder: number | null
	// The category every member shows under (docs/logic.md "Item categories").
	// Sent on the edit view, and on the gifter view only when the viewer can
	// see an item in that category. Absent on other surfaces.
	categoryId?: number | null
}

export type ListForViewingSubjectDependent = {
	id: string
	name: string
	image: string | null
}

export type ListForViewing = {
	id: number
	name: string
	type: ListType
	description: string | null
	owner: {
		id: string
		name: string | null
		email: string
		image: string | null
	}
	subjectDependent: ListForViewingSubjectDependent | null
	groups: Array<GroupSummary>
	// The list's categories that hold at least one item this viewer can
	// see, in the owner's order. A category whose items are all hidden from
	// the viewer, or that is empty, is never sent.
	categories: Array<CategorySummary>
	addons: Array<AddonOnList>
	// True when the viewer can edit this list (owner / guardian / dependent
	// guardian / explicit listEditors row, all with the restricted-wins
	// rule applied). Surfaces that conditionally render edit affordances
	// inside the gifter view (e.g. the Add ToDo button on todos lists)
	// should read this rather than re-checking ownership client-side.
	canEdit: boolean
	// Reveal-timing info for the gifting banner ("purchases revealed on X").
	archiveInfo: ArchiveBannerInfo
}

export type GetListForViewingResult =
	| {
			kind: 'ok'
			list: ListForViewing
	  }
	| {
			kind: 'redirect'
			listId: string
	  }
	| null

// Lightweight payload for the loader: just enough to make a routing decision
// (does the list exist, can the viewer see it, should we redirect to edit).
// The fuller header + addons payloads load client-side via Suspense.
export type ListHeader = Omit<ListForViewing, 'addons'>

export type GetListAccessResult = { kind: 'ok'; listId: number; name: string } | { kind: 'redirect'; listId: string } | null

export type GetListHeaderResult = { kind: 'ok'; list: ListHeader } | null

export type GetListAddonsResult = { kind: 'ok'; addons: Array<AddonOnList> } | null

export type ListSummary = { id: number; name: string }

export type MyListRow = {
	id: number
	name: string
	type: ListType
	isActive: boolean
	isPrivate: boolean
	isPrimary: boolean
	description: string | null
	giftIdeasTargetUserId: string | null
	giftIdeasTarget: {
		id: string
		name: string | null
		email: string
		image: string | null
	} | null
	giftIdeasTargetDependentId: string | null
	giftIdeasTargetDependent: {
		id: string
		name: string
		image: string | null
	} | null
	subjectDependentId: string | null
	itemCount: number
	// Other users who can edit this list besides the viewer. For owned lists
	// this is everyone the owner has shared with; for `editable` rows it is
	// every co-editor except the viewer themselves.
	editors: Array<{ name: string | null; email: string; image: string | null }>
}

export type ChildListGroup = {
	childId: string
	childName: string | null
	childEmail: string
	childImage: string | null
	birthMonth: BirthMonth | null
	birthDay: number | null
	birthYear: number | null
	lastGiftedAt: Date | null
	lists: Array<MyListRow>
}

export type DependentListGroup = {
	dependentId: string
	dependentName: string
	dependentImage: string | null
	birthMonth: BirthMonth | null
	birthDay: number | null
	birthYear: number | null
	lastGiftedAt: Date | null
	lists: Array<MyListRow>
}

export type MyListsResult = {
	public: Array<MyListRow>
	private: Array<MyListRow>
	giftIdeas: Array<MyListRow>
	editable: Array<
		MyListRow & {
			ownerId: string
			ownerName: string | null
			ownerEmail: string
			ownerImage: string | null
			// Populated when the list has a subject dependent. UI surfaces
			// (e.g. /me's "Lists I Can Edit" row) should use this in place of
			// the owner identity to put the dependent's avatar/name on the
			// row instead of the guardian who created it.
			subjectDependentName: string | null
			subjectDependentImage: string | null
		}
	>
	children: Array<ChildListGroup>
	dependents: Array<DependentListGroup>
}

export type PublicListType = Exclude<ListType, 'giftideas'>

export type PublicList = {
	id: number
	name: string
	type: PublicListType
	description: string | null
	isPrimary: boolean
	itemsTotal: number
	itemsRemaining: number
	createdAt: string
	updatedAt: string
	// For `holiday`-typed lists, the date (ISO 8601, UTC start-of-day) of
	// the upcoming occurrence, or the past stored date for a one-time
	// custom holiday that has already passed. Null for non-holiday lists
	// and for holiday lists whose customHolidayId can't be resolved.
	holidayDate: string | null
}

export type PublicUser = {
	id: string
	name: string | null
	email: string
	image: string | null
	birthMonth: BirthMonth | null
	birthDay: number | null
	partnerId: string | null
	lastGiftedAt: string | null
	lists: Array<PublicList>
}

// Dependents surfaced in the public-lists feed alongside users. Lists
// where `subjectDependentId` matches collapse into a single feed entry
// with the dependent's name/avatar (rather than the guardian-creator's).
export type PublicDependent = {
	id: string
	name: string
	image: string | null
	birthMonth: BirthMonth | null
	birthDay: number | null
	guardianIds: Array<string>
	lastGiftedAt: string | null
	lists: Array<PublicList>
}

export type CreateListResult =
	| { kind: 'ok'; list: { id: number; name: string; type: ListType } }
	| {
			kind: 'error'
			reason: 'child-cannot-create-gift-ideas' | 'not-dependent-guardian' | 'invalid-holiday-selection' | 'list-type-disabled'
	  }

export type UpdateListResult =
	| { kind: 'ok' }
	| {
			kind: 'error'
			reason:
				| 'not-found'
				| 'not-authorized'
				| 'child-cannot-create-gift-ideas'
				| 'not-dependent-guardian'
				| 'invalid-holiday-selection'
				| 'list-type-disabled'
				| 'todo-list-type-locked'
	  }

export type DeleteListResult = { kind: 'ok'; action: 'deleted' | 'archived' } | { kind: 'error'; reason: 'not-found' | 'not-owner' }

export type SetPrimaryListResult = { kind: 'ok' } | { kind: 'error'; reason: 'not-found' | 'not-owner' | 'invalid-type' }

export type ListForEditing = {
	id: number
	name: string
	type: ListType
	isActive: boolean
	isPrivate: boolean
	isPrimary: boolean
	description: string | null
	ownerId: string
	giftIdeasTargetUserId: string | null
	subjectDependentId: string | null
	customHolidayId: string | null
	groups: Array<GroupSummary>
	// This list's categories in the owner's order. Empty for most lists.
	categories: Array<CategorySummary>
	isOwner: boolean
	owner: {
		id: string
		name: string | null
		email: string
		image: string | null
	}
	subjectDependent: ListForViewingSubjectDependent | null
	// Reveal-timing info for the edit-view banner: force-reveal CTA,
	// extend/cancel controls, and the "last archived" display.
	archiveInfo: ArchiveBannerInfo
}

export type GetListForEditingResult = { kind: 'ok'; list: ListForEditing } | { kind: 'error'; reason: 'not-found' | 'not-authorized' }

// =====================================================================
// Input schemas
// =====================================================================

export const GetListSummariesInputSchema = z.object({
	listIds: z.array(z.number().int().positive()).max(50),
})

export const CreateListInputSchema = z.object({
	name: z.string().min(1).max(200),
	type: z.enum(listTypeEnumValues),
	isPrivate: z.boolean().default(false),
	description: z.string().max(2000).optional(),
	giftIdeasTargetUserId: z.string().optional(),
	giftIdeasTargetDependentId: z.string().optional(),
	// When set, the new list is FOR a dependent. The actor must be a
	// guardian of this dependent; the actor remains the `ownerId`.
	subjectDependentId: z.string().optional(),
	// Required when type === 'holiday'. UUID pointing at a custom_holidays
	// row that drives the holiday date math.
	customHolidayId: z.uuid().optional(),
})

export const UpdateListInputSchema = z.object({
	listId: z.number().int().positive(),
	name: z.string().min(1).max(200).optional(),
	type: z.enum(listTypeEnumValues).optional(),
	isPrivate: z.boolean().optional(),
	description: z.string().max(2000).nullable().optional(),
	isActive: z.boolean().optional(),
	giftIdeasTargetUserId: z.string().nullable().optional(),
	giftIdeasTargetDependentId: z.string().nullable().optional(),
	subjectDependentId: z.string().nullable().optional(),
	customHolidayId: z.uuid().nullable().optional(),
})

export const DeleteListInputSchema = z.object({
	listId: z.number().int().positive(),
})

export const SetPrimaryListInputSchema = z.object({
	listId: z.number().int().positive(),
	isPrimary: z.boolean(),
})

// =====================================================================
// Helpers
// =====================================================================

// The gifter view's categories: only the ones holding at least one item
// this viewer can see, so the name of an empty category, or of one whose
// items are all hidden from a restricted viewer, never leaves the server.
// "Can see" is decided by the same function that serves the gifter's
// items, so the two cannot drift. A group's categoryId is nulled when its
// category is not in that set. Lists with no categories skip the item read.
async function categoriesForViewer(
	dbx: SchemaDatabase,
	args: { userId: string; listId: number; groups: Array<GroupSummary> }
): Promise<{ categories: Array<CategorySummary>; groups: Array<GroupSummary> }> {
	const all = await loadCategoriesForList(dbx, args.listId)
	if (all.length === 0) return { categories: [], groups: args.groups.map(g => ({ ...g, categoryId: null })) }

	const visible = await getItemsForListViewImpl({ userId: args.userId, listId: String(args.listId), dbx })
	const visibleItems = visible.kind === 'ok' ? visible.items : []
	const groupCategoryById = new Map(args.groups.map(g => [g.id, g.categoryId ?? null]))
	const used = new Set<number>()
	for (const item of visibleItems) {
		const id = effectiveCategoryId(item, groupCategoryById)
		if (id !== null) used.add(id)
	}
	return {
		categories: all.filter(c => used.has(c.id)),
		groups: args.groups.map(g => ({ ...g, categoryId: g.categoryId != null && used.has(g.categoryId) ? g.categoryId : null })),
	}
}

// =====================================================================
// Impls
// =====================================================================

export async function getListForViewingImpl(args: {
	userId: string
	listId: string
	dbx?: SchemaDatabase
}): Promise<GetListForViewingResult> {
	const { dbx = db } = args
	const listId = Number(args.listId)
	if (!Number.isFinite(listId)) return null

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, listId),
		columns: {
			id: true,
			name: true,
			type: true,
			description: true,
			isActive: true,
			isPrivate: true,
			ownerId: true,
			subjectDependentId: true,
		},
		with: {
			owner: {
				columns: {
					id: true,
					name: true,
					email: true,
					image: true,
				},
			},
			subjectDependent: {
				columns: {
					id: true,
					name: true,
					image: true,
				},
			},
		},
	})

	if (!list?.owner) return null

	// For dependent-subject lists, the owner is the guardian, not the
	// recipient - guardians shouldn't be redirected to "their own" edit
	// view because the list isn't really theirs as a recipient.
	if (list.ownerId === args.userId && !list.subjectDependentId) {
		return { kind: 'redirect', listId: String(list.id) }
	}

	const view = await canViewList(args.userId, list, dbx)
	// Allow archived-list navigation as a fallback when the caller has a
	// pending-deletion claim on the list. The /purchases summary alert
	// links here so the gifter can ack from the per-list alert UI even
	// after the recipient archived the list.
	if (!view.ok) {
		if (view.reason === 'inactive' && (await userHasPendingDeletionClaimOnList(dbx, args.userId, list.id))) {
			// fall through to the normal payload
		} else {
			return null
		}
	}

	const accessLevel = await getViewerAccessLevelForList(args.userId, list, dbx)

	const [rawAddons, allGroups] = await Promise.all([
		// Restricted viewers see ONLY their own addons - they can still
		// volunteer extras, and need to see what they've offered, but they
		// don't get to see other gifters' addons (same spoiler-protection
		// rationale as the item filter). The owner-side received-gifts view
		// surfaces them once revealed.
		dbx.query.listAddons.findMany({
			where:
				accessLevel === 'restricted'
					? and(eq(listAddons.listId, list.id), eq(listAddons.userId, args.userId), eq(listAddons.isArchived, false))
					: and(eq(listAddons.listId, list.id), eq(listAddons.isArchived, false)),
			columns: {
				id: true,
				listId: true,
				userId: true,
				description: true,
				totalCost: true,
				notes: true,
				url: true,
				imageUrl: true,
				createdAt: true,
			},
			with: {
				user: {
					columns: { id: true, name: true, email: true, image: true },
				},
			},
			orderBy: [desc(listAddons.createdAt)],
		}),
		dbx.query.itemGroups.findMany({
			where: eq(itemGroups.listId, list.id),
			columns: { id: true, type: true, name: true, priority: true, sortOrder: true, categoryId: true },
		}),
	])
	const forViewer = await categoriesForViewer(dbx, { userId: args.userId, listId: list.id, groups: allGroups })
	const viewGroups = forViewer.groups

	// What a gifter paid is their own business; strip totalCost from any
	// addon the viewer doesn't own. The recipient sees prices via the
	// received-gifts surface after reveal, not through this view.
	const addons = rawAddons.map(addon => (addon.userId === args.userId ? addon : { ...addon, totalCost: null }))

	const canEdit = (await canEditListAsAnyone(args.userId, list, dbx)).ok

	const archiveInfo = await loadArchiveBannerInfo(list.id, dbx)

	return {
		kind: 'ok',
		list: {
			id: list.id,
			name: list.name,
			type: list.type,
			description: list.description,
			owner: {
				id: list.owner.id,
				name: list.owner.name,
				email: list.owner.email,
				image: list.owner.image,
			},
			subjectDependent: list.subjectDependent
				? {
						id: list.subjectDependent.id,
						name: list.subjectDependent.name,
						image: list.subjectDependent.image,
					}
				: null,
			groups: viewGroups,
			categories: forViewer.categories,
			addons,
			canEdit,
			archiveInfo,
		},
	}
}

// Loader-only: cheap routing-decision payload. Resolves the owner-redirect
// short-circuit and a view-permission check so we can `throw redirect()`
// before any UI mounts, but defers the heavy header + addons fetches to
// client-side Suspense for snappier route transitions.
export async function getListAccessImpl(args: { userId: string; listId: string; dbx?: SchemaDatabase }): Promise<GetListAccessResult> {
	const { dbx = db } = args
	const listId = Number(args.listId)
	if (!Number.isFinite(listId)) return null

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, listId),
		columns: { id: true, name: true, ownerId: true, subjectDependentId: true, isActive: true, isPrivate: true },
	})
	if (!list) return null

	// Owner of a non-dependent list bounces to their own edit view.
	if (list.ownerId === args.userId && !list.subjectDependentId) {
		return { kind: 'redirect', listId: String(list.id) }
	}

	const view = await canViewList(args.userId, list, dbx)
	if (!view.ok) {
		if (view.reason === 'inactive' && (await userHasPendingDeletionClaimOnList(dbx, args.userId, list.id))) {
			// fall through; the pending-deletion alert flow needs viewer
			// access to acknowledge the orphan even on an archived list
		} else {
			return null
		}
	}
	return { kind: 'ok', listId: list.id, name: list.name }
}

// Client-side after access: list row + owner + subjectDependent + groups.
// Re-runs the access check so the endpoint stands on its own (defense in
// depth: never trust the loader to have already gated it).
export async function getListHeaderImpl(args: { userId: string; listId: string; dbx?: SchemaDatabase }): Promise<GetListHeaderResult> {
	const { dbx = db } = args
	const listId = Number(args.listId)
	if (!Number.isFinite(listId)) return null

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, listId),
		columns: {
			id: true,
			name: true,
			type: true,
			description: true,
			isActive: true,
			isPrivate: true,
			ownerId: true,
			subjectDependentId: true,
		},
		with: {
			owner: { columns: { id: true, name: true, email: true, image: true } },
			subjectDependent: { columns: { id: true, name: true, image: true } },
		},
	})
	if (!list?.owner) return null

	const view = await canViewList(args.userId, list, dbx)
	if (!view.ok) {
		if (view.reason === 'inactive' && (await userHasPendingDeletionClaimOnList(dbx, args.userId, list.id))) {
			// fall through
		} else {
			return null
		}
	}

	const allGroups = await dbx.query.itemGroups.findMany({
		where: eq(itemGroups.listId, list.id),
		columns: { id: true, type: true, name: true, priority: true, sortOrder: true, categoryId: true },
	})
	const forViewer = await categoriesForViewer(dbx, { userId: args.userId, listId: list.id, groups: allGroups })
	const viewGroups = forViewer.groups

	const canEdit = (await canEditListAsAnyone(args.userId, list, dbx)).ok

	const archiveInfo = await loadArchiveBannerInfo(list.id, dbx)

	return {
		kind: 'ok',
		list: {
			id: list.id,
			name: list.name,
			type: list.type,
			description: list.description,
			owner: { id: list.owner.id, name: list.owner.name, email: list.owner.email, image: list.owner.image },
			subjectDependent: list.subjectDependent
				? { id: list.subjectDependent.id, name: list.subjectDependent.name, image: list.subjectDependent.image }
				: null,
			groups: viewGroups,
			categories: forViewer.categories,
			canEdit,
			archiveInfo,
		},
	}
}

// Client-side after access: list addons only. Re-runs view + access-level
// gates; restricted viewers see only their own addons (same rule as the
// composite getListForViewingImpl).
export async function getListAddonsImpl(args: { userId: string; listId: string; dbx?: SchemaDatabase }): Promise<GetListAddonsResult> {
	const { dbx = db } = args
	const listId = Number(args.listId)
	if (!Number.isFinite(listId)) return null

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isActive: true, isPrivate: true },
	})
	if (!list) return null

	const view = await canViewList(args.userId, list, dbx)
	if (!view.ok) {
		if (view.reason === 'inactive' && (await userHasPendingDeletionClaimOnList(dbx, args.userId, list.id))) {
			// fall through
		} else {
			return null
		}
	}

	const accessLevel = await getViewerAccessLevelForList(args.userId, list, dbx)

	const rawAddons = await dbx.query.listAddons.findMany({
		where:
			accessLevel === 'restricted'
				? and(eq(listAddons.listId, list.id), eq(listAddons.userId, args.userId), eq(listAddons.isArchived, false))
				: and(eq(listAddons.listId, list.id), eq(listAddons.isArchived, false)),
		columns: {
			id: true,
			listId: true,
			userId: true,
			description: true,
			totalCost: true,
			notes: true,
			url: true,
			imageUrl: true,
			createdAt: true,
		},
		with: {
			user: { columns: { id: true, name: true, email: true, image: true } },
		},
		orderBy: [desc(listAddons.createdAt)],
	})

	const addons = rawAddons.map(addon => (addon.userId === args.userId ? addon : { ...addon, totalCost: null }))
	return { kind: 'ok', addons }
}

export async function getListSummariesImpl(args: {
	userId: string
	input: z.infer<typeof GetListSummariesInputSchema>
}): Promise<{ summaries: Array<ListSummary> }> {
	const { userId, input: data } = args
	if (data.listIds.length === 0) return { summaries: [] }

	const rows = await db.query.lists.findMany({
		where: inArray(lists.id, data.listIds),
		columns: { id: true, name: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})

	const visible: Array<ListSummary> = []
	for (const row of rows) {
		if (row.ownerId === userId) {
			if (row.isActive) visible.push({ id: row.id, name: row.name })
			continue
		}
		const view = await canViewList(userId, row)
		if (view.ok) visible.push({ id: row.id, name: row.name })
	}
	return { summaries: visible }
}

// Todo-typed lists keep their row count in `todo_items`, not `items`. Both
// the gift-items left-join (used by getMyListsImpl) and the
// `computeListItemCounts(items)` rollup (used by the public-list paths)
// always return 0 for todos. Surfaces that display per-list counts must
// override with this helper. `unclaimed` for a todo = `claimedByUserId IS
// NULL`, which is the same "remaining" semantic the gifter UI uses.
async function loadTodoCountsByListId(
	dbx: SchemaDatabase,
	listIds: ReadonlyArray<number>
): Promise<Map<number, { total: number; unclaimed: number }>> {
	if (listIds.length === 0) return new Map()
	const rows = await dbx
		.select({
			listId: todoItems.listId,
			total: count(todoItems.id),
			unclaimed: sql<number>`count(*) filter (where ${todoItems.claimedByUserId} is null)`,
		})
		.from(todoItems)
		.where(inArray(todoItems.listId, listIds))
		.groupBy(todoItems.listId)
	return new Map(rows.map(r => [r.listId, { total: Number(r.total), unclaimed: Number(r.unclaimed) }]))
}

export async function getMyListsImpl(userId: string, dbx: SchemaDatabase = db): Promise<MyListsResult> {
	const me = await dbx.query.users.findFirst({
		where: eq(users.id, userId),
		columns: { partnerId: true },
	})
	const gifterIds: Array<string> = me?.partnerId ? [userId, me.partnerId] : [userId]

	const lastGiftedSubquery = dbx
		.select({
			recipientOwnerId: lists.ownerId,
			lastGiftedAt: max(giftedItems.createdAt).as('lastGiftedAt'),
		})
		.from(giftedItems)
		.innerJoin(items, eq(items.id, giftedItems.itemId))
		.innerJoin(lists, eq(lists.id, items.listId))
		.where(or(inArray(giftedItems.gifterId, gifterIds), arrayOverlaps(giftedItems.additionalGifterIds, gifterIds)))
		.groupBy(lists.ownerId)
		.as('lastGifted')

	const [ownedLists, listEditorRows, childRows, dependentRows] = await Promise.all([
		dbx
			.select({
				id: lists.id,
				name: lists.name,
				type: lists.type,
				isActive: lists.isActive,
				isPrivate: lists.isPrivate,
				isPrimary: lists.isPrimary,
				description: lists.description,
				giftIdeasTargetUserId: lists.giftIdeasTargetUserId,
				giftIdeasTargetDependentId: lists.giftIdeasTargetDependentId,
				subjectDependentId: lists.subjectDependentId,
				itemCount: count(items.id),
			})
			.from(lists)
			// "Owned by me" excludes lists I created FOR a dependent - those
			// belong in the dependents section below, not in my personal lists.
			.leftJoin(items, and(eq(items.listId, lists.id), visibleItemsWhere('visible')))
			.where(and(eq(lists.ownerId, userId), eq(lists.isActive, true), sql`${lists.subjectDependentId} IS NULL`))
			.groupBy(lists.id)
			.orderBy(desc(lists.isPrimary), asc(lists.name)),

		dbx
			.select({
				id: lists.id,
				name: lists.name,
				type: lists.type,
				isActive: lists.isActive,
				isPrivate: lists.isPrivate,
				isPrimary: lists.isPrimary,
				description: lists.description,
				giftIdeasTargetUserId: lists.giftIdeasTargetUserId,
				giftIdeasTargetDependentId: lists.giftIdeasTargetDependentId,
				subjectDependentId: lists.subjectDependentId,
				subjectDependentName: sql<string | null>`subject_dep.name`,
				subjectDependentImage: sql<string | null>`subject_dep.image`,
				ownerId: lists.ownerId,
				ownerName: sql<string | null>`owner.name`,
				ownerEmail: sql<string>`owner.email`,
				ownerImage: sql<string | null>`owner.image`,
				itemCount: count(items.id),
			})
			.from(listEditors)
			.innerJoin(lists, and(eq(lists.id, listEditors.listId), eq(lists.isActive, true)))
			.innerJoin(sql`users as owner`, sql`owner.id = ${lists.ownerId}`)
			.leftJoin(sql`dependents as subject_dep`, sql`subject_dep.id = ${lists.subjectDependentId}`)
			.leftJoin(items, and(eq(items.listId, lists.id), visibleItemsWhere('visible')))
			.where(eq(listEditors.userId, userId))
			.groupBy(lists.id, sql`owner.name`, sql`owner.email`, sql`owner.image`, sql`subject_dep.name`, sql`subject_dep.image`)
			.orderBy(asc(lists.name)),

		dbx
			.select({
				childId: users.id,
				childName: users.name,
				childEmail: users.email,
				childImage: users.image,
				birthMonth: users.birthMonth,
				birthDay: users.birthDay,
				birthYear: users.birthYear,
				lastGiftedAt: lastGiftedSubquery.lastGiftedAt,
			})
			.from(guardianships)
			.innerJoin(users, eq(users.id, guardianships.childUserId))
			.leftJoin(lastGiftedSubquery, eq(lastGiftedSubquery.recipientOwnerId, users.id))
			.where(eq(guardianships.parentUserId, userId))
			.orderBy(asc(users.name)),

		dbx
			.select({
				dependentId: dependents.id,
				dependentName: dependents.name,
				dependentImage: dependents.image,
				birthMonth: dependents.birthMonth,
				birthDay: dependents.birthDay,
				birthYear: dependents.birthYear,
			})
			.from(dependentGuardianships)
			.innerJoin(dependents, and(eq(dependents.id, dependentGuardianships.dependentId), eq(dependents.isArchived, false)))
			.where(eq(dependentGuardianships.guardianUserId, userId))
			.orderBy(asc(dependents.name)),
	])

	const childIds = childRows.map(c => c.childId)

	// User-level edit grants (`userRelationships.canEdit`) give edit access to
	// every list of that owner, with no `listEditors` row, so they need their
	// own lookup or the grantee has no way to find the lists. Only the owner's
	// public, non-gift-ideas lists are surfaced: canEditList also covers the
	// private ones, but listing an owner's private and gift-ideas lists to a
	// blanket editor could show them a list about themselves. Restricted wins,
	// as in canEditList. Children's and guarded dependents' lists already have
	// their own sections.
	const grantedOwnerIds = (
		await dbx
			.select({ ownerUserId: userRelationships.ownerUserId })
			.from(userRelationships)
			.where(
				and(eq(userRelationships.viewerUserId, userId), eq(userRelationships.canEdit, true), eq(userRelationships.accessLevel, 'view'))
			)
	)
		.map(r => r.ownerUserId)
		.filter(id => id !== userId && !childIds.includes(id))
	const guardedDependentIds = new Set(dependentRows.map(d => d.dependentId))
	const listEditorListIds = new Set(listEditorRows.map(r => r.id))
	const grantedRows = grantedOwnerIds.length
		? (
				await dbx
					.select({
						id: lists.id,
						name: lists.name,
						type: lists.type,
						isActive: lists.isActive,
						isPrivate: lists.isPrivate,
						isPrimary: lists.isPrimary,
						description: lists.description,
						giftIdeasTargetUserId: lists.giftIdeasTargetUserId,
						giftIdeasTargetDependentId: lists.giftIdeasTargetDependentId,
						subjectDependentId: lists.subjectDependentId,
						subjectDependentName: sql<string | null>`subject_dep.name`,
						subjectDependentImage: sql<string | null>`subject_dep.image`,
						ownerId: lists.ownerId,
						ownerName: sql<string | null>`owner.name`,
						ownerEmail: sql<string>`owner.email`,
						ownerImage: sql<string | null>`owner.image`,
						itemCount: count(items.id),
					})
					.from(lists)
					.innerJoin(sql`users as owner`, sql`owner.id = ${lists.ownerId}`)
					.leftJoin(sql`dependents as subject_dep`, sql`subject_dep.id = ${lists.subjectDependentId}`)
					.leftJoin(items, and(eq(items.listId, lists.id), visibleItemsWhere('visible')))
					.where(
						and(inArray(lists.ownerId, grantedOwnerIds), eq(lists.isActive, true), eq(lists.isPrivate, false), ne(lists.type, 'giftideas'))
					)
					.groupBy(lists.id, sql`owner.name`, sql`owner.email`, sql`owner.image`, sql`subject_dep.name`, sql`subject_dep.image`)
			).filter(r => !listEditorListIds.has(r.id) && !(r.subjectDependentId && guardedDependentIds.has(r.subjectDependentId)))
		: []
	const editableRows = [...listEditorRows, ...grantedRows].sort((x, y) => x.name.localeCompare(y.name))
	const allChildLists = childIds.length
		? await dbx
				.select({
					ownerId: lists.ownerId,
					id: lists.id,
					name: lists.name,
					type: lists.type,
					isActive: lists.isActive,
					isPrivate: lists.isPrivate,
					isPrimary: lists.isPrimary,
					description: lists.description,
					giftIdeasTargetUserId: lists.giftIdeasTargetUserId,
					giftIdeasTargetDependentId: lists.giftIdeasTargetDependentId,
					subjectDependentId: lists.subjectDependentId,
					itemCount: count(items.id),
				})
				.from(lists)
				.leftJoin(items, and(eq(items.listId, lists.id), visibleItemsWhere('visible')))
				.where(and(inArray(lists.ownerId, childIds), eq(lists.isActive, true)))
				.groupBy(lists.id)
				.orderBy(asc(lists.name))
		: []
	const listsByChildId = new Map<string, Array<MyListRow>>()
	for (const row of allChildLists) {
		const bucket = listsByChildId.get(row.ownerId) ?? []
		bucket.push({
			id: row.id,
			name: row.name,
			type: row.type,
			isActive: row.isActive,
			isPrivate: row.isPrivate,
			isPrimary: row.isPrimary,
			description: row.description,
			giftIdeasTargetUserId: row.giftIdeasTargetUserId,
			giftIdeasTarget: null,
			giftIdeasTargetDependentId: row.giftIdeasTargetDependentId,
			giftIdeasTargetDependent: null,
			subjectDependentId: row.subjectDependentId,
			itemCount: row.itemCount,
			editors: [],
		})
		listsByChildId.set(row.ownerId, bucket)
	}

	const dependentIds = dependentRows.map(d => d.dependentId)
	const allDependentLists = dependentIds.length
		? await dbx
				.select({
					subjectDependentId: lists.subjectDependentId,
					id: lists.id,
					name: lists.name,
					type: lists.type,
					isActive: lists.isActive,
					isPrivate: lists.isPrivate,
					isPrimary: lists.isPrimary,
					description: lists.description,
					giftIdeasTargetUserId: lists.giftIdeasTargetUserId,
					giftIdeasTargetDependentId: lists.giftIdeasTargetDependentId,
					itemCount: count(items.id),
				})
				.from(lists)
				.leftJoin(items, and(eq(items.listId, lists.id), visibleItemsWhere('visible')))
				.where(and(inArray(lists.subjectDependentId, dependentIds), eq(lists.isActive, true)))
				.groupBy(lists.id)
				.orderBy(asc(lists.name))
		: []
	const listsByDependentId = new Map<string, Array<MyListRow>>()
	for (const row of allDependentLists) {
		if (!row.subjectDependentId) continue
		const bucket = listsByDependentId.get(row.subjectDependentId) ?? []
		bucket.push({
			id: row.id,
			name: row.name,
			type: row.type,
			isActive: row.isActive,
			isPrivate: row.isPrivate,
			isPrimary: row.isPrimary,
			description: row.description,
			giftIdeasTargetUserId: row.giftIdeasTargetUserId,
			giftIdeasTarget: null,
			giftIdeasTargetDependentId: row.giftIdeasTargetDependentId,
			giftIdeasTargetDependent: null,
			subjectDependentId: row.subjectDependentId,
			itemCount: row.itemCount,
			editors: [],
		})
		listsByDependentId.set(row.subjectDependentId, bucket)
	}

	// "Last gifted at" for dependents: most recent claim across all lists
	// where this dependent is the subject. Uses the same gifter/co-gifter
	// predicate as the user surface above.
	const dependentLastGiftedRows = dependentIds.length
		? await dbx
				.select({
					subjectDependentId: lists.subjectDependentId,
					lastGiftedAt: max(giftedItems.createdAt),
				})
				.from(giftedItems)
				.innerJoin(items, eq(items.id, giftedItems.itemId))
				.innerJoin(lists, eq(lists.id, items.listId))
				.where(
					and(
						inArray(lists.subjectDependentId, dependentIds),
						or(inArray(giftedItems.gifterId, gifterIds), arrayOverlaps(giftedItems.additionalGifterIds, gifterIds))
					)
				)
				.groupBy(lists.subjectDependentId)
		: []
	const lastGiftedByDependentId = new Map<string, Date | null>()
	for (const row of dependentLastGiftedRows) {
		if (row.subjectDependentId) lastGiftedByDependentId.set(row.subjectDependentId, row.lastGiftedAt)
	}

	// Editor lookup covers both owned lists (so /me can render "shared with"
	// avatars on the row) and editable lists (so the editable section can
	// render co-editors besides the viewer). The viewer is excluded so they
	// never appear as their own co-editor.
	const editorLookupListIds = [...ownedLists.map(l => l.id), ...editableRows.map(r => r.id)]
	const editorRows = editorLookupListIds.length
		? await dbx
				.select({
					listId: listEditors.listId,
					name: users.name,
					email: users.email,
					image: users.image,
				})
				.from(listEditors)
				.innerJoin(users, eq(users.id, listEditors.userId))
				.where(and(inArray(listEditors.listId, editorLookupListIds), ne(listEditors.userId, userId)))
				.orderBy(asc(users.name))
		: []
	const editorsByListId = new Map<number, Array<{ name: string | null; email: string; image: string | null }>>()
	for (const row of editorRows) {
		const bucket = editorsByListId.get(row.listId) ?? []
		bucket.push({ name: row.name, email: row.email, image: row.image })
		editorsByListId.set(row.listId, bucket)
	}

	const targetUserIds = Array.from(
		new Set([...ownedLists, ...editableRows].map(l => l.giftIdeasTargetUserId).filter((id): id is string => Boolean(id)))
	)
	const targetUsers = targetUserIds.length
		? await dbx
				.select({ id: users.id, name: users.name, email: users.email, image: users.image })
				.from(users)
				.where(inArray(users.id, targetUserIds))
		: []
	const targetUserById = new Map(targetUsers.map(u => [u.id, u]))
	const resolveTarget = (id: string | null) => (id ? (targetUserById.get(id) ?? null) : null)

	const targetDependentIds = Array.from(
		new Set([...ownedLists, ...editableRows].map(l => l.giftIdeasTargetDependentId).filter((id): id is string => Boolean(id)))
	)
	const targetDependents = targetDependentIds.length
		? await dbx
				.select({ id: dependents.id, name: dependents.name, image: dependents.image })
				.from(dependents)
				.where(inArray(dependents.id, targetDependentIds))
		: []
	const targetDependentById = new Map(targetDependents.map(d => [d.id, d]))
	const resolveTargetDependent = (id: string | null) => (id ? (targetDependentById.get(id) ?? null) : null)

	const childListGroups: Array<ChildListGroup> = childRows.map(child => ({
		childId: child.childId,
		childName: child.childName,
		childEmail: child.childEmail,
		childImage: child.childImage,
		birthMonth: child.birthMonth,
		birthDay: child.birthDay,
		birthYear: child.birthYear,
		lastGiftedAt: child.lastGiftedAt,
		lists: listsByChildId.get(child.childId) ?? [],
	}))

	const dependentListGroups: Array<DependentListGroup> = dependentRows.map(d => ({
		dependentId: d.dependentId,
		dependentName: d.dependentName,
		dependentImage: d.dependentImage,
		birthMonth: d.birthMonth,
		birthDay: d.birthDay,
		birthYear: d.birthYear,
		lastGiftedAt: lastGiftedByDependentId.get(d.dependentId) ?? null,
		lists: listsByDependentId.get(d.dependentId) ?? [],
	}))

	const todoListIds = [
		...ownedLists.filter(l => l.type === 'todos').map(l => l.id),
		...editableRows.filter(r => r.type === 'todos').map(r => r.id),
		...allChildLists.filter(r => r.type === 'todos').map(r => r.id),
		...allDependentLists.filter(r => r.type === 'todos').map(r => r.id),
	]
	const todoCountByListId = await loadTodoCountsByListId(dbx, todoListIds)
	const resolveItemCount = (type: string, listId: number, baseCount: number) =>
		type === 'todos' ? (todoCountByListId.get(listId)?.total ?? 0) : baseCount
	for (const bucket of listsByChildId.values()) {
		for (const row of bucket) row.itemCount = resolveItemCount(row.type, row.id, row.itemCount)
	}
	for (const bucket of listsByDependentId.values()) {
		for (const row of bucket) row.itemCount = resolveItemCount(row.type, row.id, row.itemCount)
	}

	const decorateOwned = (l: (typeof ownedLists)[number]): MyListRow => ({
		id: l.id,
		name: l.name,
		type: l.type,
		isActive: l.isActive,
		isPrivate: l.isPrivate,
		isPrimary: l.isPrimary,
		description: l.description,
		giftIdeasTargetUserId: l.giftIdeasTargetUserId,
		giftIdeasTarget: resolveTarget(l.giftIdeasTargetUserId),
		giftIdeasTargetDependentId: l.giftIdeasTargetDependentId,
		giftIdeasTargetDependent: resolveTargetDependent(l.giftIdeasTargetDependentId),
		subjectDependentId: l.subjectDependentId,
		itemCount: resolveItemCount(l.type, l.id, l.itemCount),
		editors: editorsByListId.get(l.id) ?? [],
	})

	return {
		public: ownedLists.filter(l => !l.isPrivate && l.type !== 'giftideas').map(decorateOwned),
		private: ownedLists.filter(l => l.isPrivate && l.type !== 'giftideas').map(decorateOwned),
		giftIdeas: ownedLists.filter(l => l.type === 'giftideas').map(decorateOwned),
		editable: editableRows.map(r => ({
			id: r.id,
			name: r.name,
			type: r.type,
			isActive: r.isActive,
			isPrivate: r.isPrivate,
			isPrimary: r.isPrimary,
			description: r.description,
			giftIdeasTargetUserId: r.giftIdeasTargetUserId,
			giftIdeasTarget: resolveTarget(r.giftIdeasTargetUserId),
			giftIdeasTargetDependentId: r.giftIdeasTargetDependentId,
			giftIdeasTargetDependent: resolveTargetDependent(r.giftIdeasTargetDependentId),
			subjectDependentId: r.subjectDependentId,
			itemCount: resolveItemCount(r.type, r.id, r.itemCount),
			ownerId: r.ownerId,
			ownerName: r.ownerName,
			ownerEmail: r.ownerEmail,
			ownerImage: r.ownerImage,
			subjectDependentName: r.subjectDependentName,
			subjectDependentImage: r.subjectDependentImage,
			editors: editorsByListId.get(r.id) ?? [],
		})),
		children: childListGroups,
		dependents: dependentListGroups,
	}
}

export async function getPublicListsImpl(viewerUserId: string, dbx: SchemaDatabase = db): Promise<Array<PublicUser>> {
	const deniedRelationships = await dbx.query.userRelationships.findMany({
		where: (rel, { and: a, eq: e }) => a(e(rel.viewerUserId, viewerUserId), e(rel.accessLevel, 'none')),
		columns: { ownerUserId: true },
	})
	const deniedOwnerIds = deniedRelationships.map(rel => rel.ownerUserId)

	// Per-owner restricted set so we can apply per-item filtering when
	// rolling up itemsRemaining/itemsTotal for the public-list view.
	const restrictedRelationships = await dbx.query.userRelationships.findMany({
		where: (rel, { and: a, eq: e }) => a(e(rel.viewerUserId, viewerUserId), e(rel.accessLevel, 'restricted')),
		columns: { ownerUserId: true },
	})
	const restrictedOwnerIds = new Set(restrictedRelationships.map(rel => rel.ownerUserId))

	const me = await dbx.query.users.findFirst({
		where: eq(users.id, viewerUserId),
		columns: { partnerId: true },
	})
	const gifterIds: Array<string> = me?.partnerId ? [viewerUserId, me.partnerId] : [viewerUserId]

	const lastGiftedRows = await dbx
		.select({
			recipientId: lists.ownerId,
			lastGiftedAt: max(giftedItems.createdAt),
		})
		.from(giftedItems)
		.innerJoin(items, eq(items.id, giftedItems.itemId))
		.innerJoin(lists, eq(lists.id, items.listId))
		.where(or(inArray(giftedItems.gifterId, gifterIds), arrayOverlaps(giftedItems.additionalGifterIds, gifterIds)))
		.groupBy(lists.ownerId)
	const lastGiftedByUserId = new Map<string, Date | null>(lastGiftedRows.map(r => [r.recipientId, r.lastGiftedAt]))

	const viewerPartnerId = me?.partnerId ?? null

	const allUsers = await dbx.query.users.findMany({
		where: (us, { and: a, ne: n, notInArray: nia }) =>
			a(n(us.id, viewerUserId), notBanned(us), deniedOwnerIds.length > 0 ? nia(us.id, deniedOwnerIds) : undefined),
		columns: {
			id: true,
			name: true,
			email: true,
			image: true,
			birthMonth: true,
			birthDay: true,
			partnerId: true,
		},
		with: {
			// Lists owned by this user, EXCLUDING any that are about a
			// dependent - those surface under the dependent's own feed entry,
			// not under the guardian-creator's.
			lists: {
				where: (l, { and: a, eq: e, ne: n, isNull }) =>
					a(e(l.isPrivate, false), e(l.isActive, true), n(l.type, 'giftideas'), isNull(l.subjectDependentId)),
				orderBy: [desc(lists.isPrimary), desc(lists.createdAt)],
				columns: {
					id: true,
					name: true,
					type: true,
					description: true,
					isPrimary: true,
					createdAt: true,
					updatedAt: true,
					customHolidayId: true,
				},
				with: {
					itemGroups: { columns: { id: true, type: true } },
					items: {
						where: (i, { isNull }) => isNull(i.pendingDeletionAt),
						columns: {
							id: true,
							isArchived: true,
							quantity: true,
							groupId: true,
							groupSortOrder: true,
						},
						with: {
							gifts: {
								columns: { gifterId: true, additionalGifterIds: true, quantity: true },
							},
						},
					},
				},
			},
		},
	})

	const publicTodoListIds = allUsers.flatMap(u => u.lists.filter(l => l.type === 'todos').map(l => l.id))
	const [publicTodoCountByListId, publicHolidayDateByListId] = await Promise.all([
		loadTodoCountsByListId(dbx, publicTodoListIds),
		resolveHolidayDatesForLists(
			allUsers.flatMap(u => u.lists.map(l => ({ listId: l.id, customHolidayId: l.customHolidayId ?? null }))),
			dbx
		),
	])

	return allUsers.map(user => {
		const lastGiftedAt = lastGiftedByUserId.get(user.id) ?? null
		const isRestrictedHere = restrictedOwnerIds.has(user.id)
		return {
			id: user.id,
			name: user.name,
			email: user.email,
			image: user.image,
			birthMonth: user.birthMonth,
			birthDay: user.birthDay,
			partnerId: user.partnerId ?? null,
			lastGiftedAt: lastGiftedAt instanceof Date ? lastGiftedAt.toISOString() : lastGiftedAt,
			lists: user.lists.map(list => {
				const { items: listItems, itemGroups: listGroups, ...rest } = list
				const visibleItems = isRestrictedHere
					? filterItemsForRestricted(
							listItems.filter(i => !i.isArchived),
							listGroups,
							viewerUserId,
							viewerPartnerId
						)
					: listItems
				const { total, unclaimed } =
					rest.type === 'todos' ? (publicTodoCountByListId.get(rest.id) ?? { total: 0, unclaimed: 0 }) : computeListItemCounts(visibleItems)
				return {
					id: rest.id,
					name: rest.name,
					type: rest.type as PublicListType,
					description: rest.description,
					isPrimary: rest.isPrimary,
					itemsTotal: total,
					itemsRemaining: unclaimed,
					createdAt: rest.createdAt instanceof Date ? rest.createdAt.toISOString() : rest.createdAt,
					updatedAt: rest.updatedAt instanceof Date ? rest.updatedAt.toISOString() : rest.updatedAt,
					holidayDate: publicHolidayDateByListId.get(rest.id) ?? null,
				}
			}),
		}
	})
}

// Batch-resolve display dates for any holiday-typed lists in the input.
// One round-trip to `custom_holidays` plus one per catalog-source row
// (small N in practice; the helper is idempotent so callers can pass
// the whole list including non-holiday rows). Returns ISO 8601
// (UTC start-of-day) strings keyed by list id.
async function resolveHolidayDatesForLists(
	rows: Array<{ listId: number; customHolidayId: string | null }>,
	dbx: SchemaDatabase = db
): Promise<Map<number, string>> {
	const map = new Map<number, string>()
	const holidayRows = rows.filter((r): r is { listId: number; customHolidayId: string } => r.customHolidayId !== null)
	if (holidayRows.length === 0) return map
	const uniqueIds = Array.from(new Set(holidayRows.map(r => r.customHolidayId)))
	const customHolidayRows = await dbx.query.customHolidays.findMany({
		where: inArray(customHolidays.id, uniqueIds),
	})
	const dateByHolidayId = new Map<string, string>()
	const now = new Date()
	for (const row of customHolidayRows) {
		const date = await customHolidayDisplayDate(row, now)
		if (date) dateByHolidayId.set(row.id, date.toISOString())
	}
	for (const r of holidayRows) {
		const iso = dateByHolidayId.get(r.customHolidayId)
		if (iso) map.set(r.listId, iso)
	}
	return map
}

// Mirror of getPublicListsImpl for dependent recipients. Lists where
// `subjectDependentId IS NOT NULL` are grouped by their subject so that
// a dependent appears as a single feed entry, not under each guardian
// who happened to author one of their lists.
export async function getPublicDependentsImpl(viewerUserId: string, dbx: SchemaDatabase = db): Promise<Array<PublicDependent>> {
	const me = await dbx.query.users.findFirst({
		where: eq(users.id, viewerUserId),
		columns: { partnerId: true },
	})
	const gifterIds: Array<string> = me?.partnerId ? [viewerUserId, me.partnerId] : [viewerUserId]

	// "Last gifted" per dependent (any list with that subjectDependentId).
	const lastGiftedRows = await dbx
		.select({
			subjectDependentId: lists.subjectDependentId,
			lastGiftedAt: max(giftedItems.createdAt),
		})
		.from(giftedItems)
		.innerJoin(items, eq(items.id, giftedItems.itemId))
		.innerJoin(lists, eq(lists.id, items.listId))
		.where(or(inArray(giftedItems.gifterId, gifterIds), arrayOverlaps(giftedItems.additionalGifterIds, gifterIds)))
		.groupBy(lists.subjectDependentId)
	const lastGiftedByDependentId = new Map<string, Date | null>()
	for (const row of lastGiftedRows) {
		if (row.subjectDependentId) lastGiftedByDependentId.set(row.subjectDependentId, row.lastGiftedAt)
	}

	const allDependents = await dbx.query.dependents.findMany({
		where: eq(dependents.isArchived, false),
		columns: {
			id: true,
			name: true,
			image: true,
			birthMonth: true,
			birthDay: true,
		},
		with: {
			guardianships: {
				columns: { guardianUserId: true },
			},
			// All non-private, non-giftideas active lists owned-by-subject for this dependent.
		},
	})

	if (allDependents.length === 0) return []

	const dependentIds = allDependents.map(d => d.id)
	const dependentLists = await dbx.query.lists.findMany({
		where: (l, { and: a, eq: e, ne: n, isNotNull: nn, inArray: ia }) =>
			a(
				e(l.isPrivate, false),
				e(l.isActive, true),
				n(l.type, 'giftideas'),
				nn(l.subjectDependentId),
				ia(l.subjectDependentId, dependentIds)
			),
		orderBy: [desc(lists.isPrimary), desc(lists.createdAt)],
		columns: {
			id: true,
			name: true,
			type: true,
			description: true,
			isPrimary: true,
			ownerId: true,
			subjectDependentId: true,
			createdAt: true,
			updatedAt: true,
			customHolidayId: true,
		},
		with: {
			items: {
				where: (i, { isNull }) => isNull(i.pendingDeletionAt),
				columns: { id: true, isArchived: true, quantity: true, groupId: true, groupSortOrder: true },
				with: {
					gifts: { columns: { gifterId: true, additionalGifterIds: true, quantity: true } },
				},
			},
			itemGroups: { columns: { id: true, type: true } },
		},
	})

	const dependentTodoListIds = dependentLists.filter(l => l.type === 'todos').map(l => l.id)
	const [dependentTodoCountByListId, dependentHolidayDateByListId] = await Promise.all([
		loadTodoCountsByListId(dbx, dependentTodoListIds),
		resolveHolidayDatesForLists(dependentLists.map(l => ({ listId: l.id, customHolidayId: l.customHolidayId ?? null }))),
	])

	// Resolve the viewer's access per dependent with the same resolver the
	// list view uses: an explicit `none` from any guardian drops the
	// dependent from the feed entirely (canViewList would deny every list),
	// and `restricted` runs the item filter so counts don't reveal hidden
	// items. Every dependent list resolves the same way, so any one list's
	// owner is enough for the no-guardian fallback.
	const ownerIdByDependentId = new Map<string, string>()
	for (const list of dependentLists) {
		if (list.subjectDependentId && !ownerIdByDependentId.has(list.subjectDependentId)) {
			ownerIdByDependentId.set(list.subjectDependentId, list.ownerId)
		}
	}
	const accessLevelByDependentId = new Map(
		await Promise.all(
			Array.from(ownerIdByDependentId, async ([subjectDependentId, ownerId]) => {
				const level = await getViewerAccessLevelForList(viewerUserId, { ownerId, subjectDependentId }, dbx)
				return [subjectDependentId, level] as const
			})
		)
	)

	const listsByDependentId = new Map<string, Array<PublicList>>()
	for (const list of dependentLists) {
		if (!list.subjectDependentId) continue
		const accessLevel = accessLevelByDependentId.get(list.subjectDependentId)
		if (accessLevel === 'none') continue
		const liveItems = list.items.filter(i => !i.isArchived)
		const visibleItems =
			accessLevel === 'restricted' ? filterItemsForRestricted(liveItems, list.itemGroups, viewerUserId, me?.partnerId ?? null) : liveItems
		const { total, unclaimed } =
			list.type === 'todos' ? (dependentTodoCountByListId.get(list.id) ?? { total: 0, unclaimed: 0 }) : computeListItemCounts(visibleItems)
		const bucket = listsByDependentId.get(list.subjectDependentId) ?? []
		bucket.push({
			id: list.id,
			name: list.name,
			type: list.type as PublicListType,
			description: list.description,
			isPrimary: list.isPrimary,
			itemsTotal: total,
			itemsRemaining: unclaimed,
			createdAt: list.createdAt instanceof Date ? list.createdAt.toISOString() : list.createdAt,
			updatedAt: list.updatedAt instanceof Date ? list.updatedAt.toISOString() : list.updatedAt,
			holidayDate: dependentHolidayDateByListId.get(list.id) ?? null,
		})
		listsByDependentId.set(list.subjectDependentId, bucket)
	}

	return allDependents
		.filter(d => (listsByDependentId.get(d.id)?.length ?? 0) > 0)
		.map(d => {
			const lastGiftedAt = lastGiftedByDependentId.get(d.id) ?? null
			return {
				id: d.id,
				name: d.name,
				image: d.image,
				birthMonth: d.birthMonth,
				birthDay: d.birthDay,
				guardianIds: d.guardianships.map(g => g.guardianUserId),
				lastGiftedAt: lastGiftedAt instanceof Date ? lastGiftedAt.toISOString() : lastGiftedAt,
				lists: listsByDependentId.get(d.id) ?? [],
			}
		})
}

// Returns the country code from the user's most recently created
// `holiday`-typed list, or null if they've never made one. Powers the
// create-list dialog's "default to last-used country" affordance, with
// the UI falling back to 'US' when this returns null.
export async function getMyLastHolidayCountryImpl(args: { userId: string; dbx?: SchemaDatabase }): Promise<string | null> {
	const dbx = args.dbx ?? db
	const row = await dbx.query.lists.findFirst({
		where: and(eq(lists.ownerId, args.userId), eq(lists.type, 'holiday'), isNotNull(lists.customHolidayId)),
		columns: { customHolidayId: true },
		orderBy: [desc(lists.createdAt)],
		with: { customHoliday: { columns: { catalogCountry: true } } },
	})
	return row?.customHoliday?.catalogCountry ?? null
}

// `isListTypeDisabled` previously lived here; it has moved to
// `@/lib/settings` (imported above) so client surfaces can pre-validate
// without dragging this entire server-only module into the browser bundle.

export async function createListImpl(args: {
	actor: { id: string; isChild: boolean }
	input: z.infer<typeof CreateListInputSchema>
}): Promise<CreateListResult> {
	const { actor, input: data } = args

	if (data.type === 'giftideas' && actor.isChild) {
		return { kind: 'error', reason: 'child-cannot-create-gift-ideas' }
	}

	const settings = await getAppSettings(db)
	if (isListTypeDisabled(data.type, settings)) {
		return { kind: 'error', reason: 'list-type-disabled' }
	}

	// If a subject-dependent is requested, the actor must be one of its
	// guardians. Children can't be guardians (enforced elsewhere) so the
	// child-create rule above is sufficient on the role side.
	if (data.subjectDependentId) {
		const guard = await db.query.dependentGuardianships.findFirst({
			where: and(eq(dependentGuardianships.guardianUserId, actor.id), eq(dependentGuardianships.dependentId, data.subjectDependentId)),
			columns: { guardianUserId: true },
		})
		if (!guard) return { kind: 'error', reason: 'not-dependent-guardian' }
	}

	// Resolve the gift-ideas target. Exactly one of user / dependent may be
	// set; both null is valid (a generic gift-ideas list with no pinned
	// recipient).
	const giftIdeasTargetUserId = data.type === 'giftideas' ? (data.giftIdeasTargetUserId ?? null) : null
	const giftIdeasTargetDependentId = data.type === 'giftideas' ? (data.giftIdeasTargetDependentId ?? null) : null

	// Holiday metadata: required when type === 'holiday'. Resolves a
	// custom_holidays row by id, or the create fails with
	// `invalid-holiday-selection`.
	let customHolidayId: string | null = null
	if (data.type === 'holiday') {
		if (!data.customHolidayId) return { kind: 'error', reason: 'invalid-holiday-selection' }
		const row = await db.query.customHolidays.findFirst({
			where: eq(customHolidays.id, data.customHolidayId),
		})
		if (!row) return { kind: 'error', reason: 'invalid-holiday-selection' }
		customHolidayId = row.id
	}

	const [inserted] = await db
		.insert(lists)
		.values({
			name: data.name,
			type: data.type,
			isPrivate: data.type === 'giftideas' ? true : data.isPrivate,
			description: data.description ?? null,
			ownerId: actor.id,
			subjectDependentId: data.subjectDependentId ?? null,
			giftIdeasTargetUserId,
			giftIdeasTargetDependentId,
			customHolidayId,
		})
		.returning({ id: lists.id, name: lists.name, type: lists.type })

	notifyListEvent({ kind: 'list', listId: inserted.id, shape: 'added' })
	listsCreatedTotal.inc({ type: inserted.type })
	return { kind: 'ok', list: inserted }
}

export async function updateListImpl(args: {
	actor: { id: string; isChild: boolean }
	input: z.infer<typeof UpdateListInputSchema>
}): Promise<UpdateListResult> {
	const { actor, input: data } = args

	const list = await db.query.lists.findFirst({
		where: eq(lists.id, data.listId),
		columns: {
			id: true,
			ownerId: true,
			subjectDependentId: true,
			isPrivate: true,
			isActive: true,
			type: true,
			customHolidayId: true,
		},
	})
	if (!list) return { kind: 'error', reason: 'not-found' }
	const isOwner = list.ownerId === actor.id
	const edit = await canEditListAsAnyone(actor.id, list)
	if (!edit.ok) return { kind: 'error', reason: 'not-authorized' }

	if (data.type === 'giftideas' && actor.isChild) {
		return { kind: 'error', reason: 'child-cannot-create-gift-ideas' }
	}

	// Gate type CHANGES on the admin toggles. We don't gate a no-op edit
	// of a list that already exists on a now-disabled type; the toggle
	// blocks new creation/conversion, not maintenance of existing data.
	if (data.type !== undefined && data.type !== list.type) {
		// Todo lists are type-locked once created. No conversion in either
		// direction (a todo can't become a wishlist; a wishlist can't
		// become a todo). The row shape is too different to map cleanly.
		if (list.type === 'todos' || data.type === 'todos') {
			return { kind: 'error', reason: 'todo-list-type-locked' }
		}
		const settings = await getAppSettings(db)
		if (isListTypeDisabled(data.type, settings)) {
			return { kind: 'error', reason: 'list-type-disabled' }
		}
	}

	const updates: Record<string, unknown> = {}
	if (data.name !== undefined) updates.name = data.name
	if (data.type !== undefined) updates.type = data.type
	if (data.isPrivate !== undefined) updates.isPrivate = data.isPrivate
	if (data.description !== undefined) updates.description = data.description
	if (data.isActive !== undefined) updates.isActive = data.isActive
	if (data.giftIdeasTargetUserId !== undefined && isOwner) {
		updates.giftIdeasTargetUserId = data.giftIdeasTargetUserId
		// Setting a user target clears the dependent target (mutually exclusive).
		if (data.giftIdeasTargetUserId) updates.giftIdeasTargetDependentId = null
	}
	if (data.giftIdeasTargetDependentId !== undefined && isOwner) {
		updates.giftIdeasTargetDependentId = data.giftIdeasTargetDependentId
		if (data.giftIdeasTargetDependentId) updates.giftIdeasTargetUserId = null
	}
	if (data.subjectDependentId !== undefined && isOwner) {
		if (data.subjectDependentId) {
			const guard = await db.query.dependentGuardianships.findFirst({
				where: and(eq(dependentGuardianships.guardianUserId, actor.id), eq(dependentGuardianships.dependentId, data.subjectDependentId)),
				columns: { guardianUserId: true },
			})
			if (!guard) return { kind: 'error', reason: 'not-dependent-guardian' }
		}
		updates.subjectDependentId = data.subjectDependentId
	}

	const nextType = data.type ?? list.type
	// Keyed on the RESULTING type, not the payload's: an update that omits
	// `type` but sets `isPrivate: false` on an existing giftideas list
	// would otherwise persist a public gift-ideas list, breaking the
	// always-private spoiler invariant in docs/logic.md.
	if (nextType === 'giftideas') {
		updates.isPrivate = true
	}
	if (data.type !== undefined && data.type !== 'giftideas') {
		updates.giftIdeasTargetUserId = null
		updates.giftIdeasTargetDependentId = null
	}

	// Holiday metadata: validate when the result will be a holiday list,
	// null when it leaves the holiday type.
	if (nextType === 'holiday') {
		const nextCustomHolidayId = data.customHolidayId !== undefined ? data.customHolidayId : list.customHolidayId
		if (!nextCustomHolidayId) return { kind: 'error', reason: 'invalid-holiday-selection' }
		const row = await db.query.customHolidays.findFirst({
			where: eq(customHolidays.id, nextCustomHolidayId),
		})
		if (!row) return { kind: 'error', reason: 'invalid-holiday-selection' }
		if (data.customHolidayId !== undefined) updates.customHolidayId = row.id
		const customIdChanged = data.customHolidayId !== undefined && data.customHolidayId !== list.customHolidayId
		const typeJustBecameHoliday = data.type === 'holiday' && list.type !== 'holiday'
		if (customIdChanged || typeJustBecameHoliday) updates.lastHolidayArchiveAt = null
	} else if (data.type !== undefined && data.type !== 'holiday') {
		// Type is changing AWAY from holiday: clear all holiday metadata.
		updates.customHolidayId = null
		updates.lastHolidayArchiveAt = null
	}

	if (Object.keys(updates).length > 0) {
		await db.update(lists).set(updates).where(eq(lists.id, data.listId))
	}

	// `isActive: false` is the archive flow; treat it as a shape change so
	// home-feed badges drop the list. Other updates carry no shape.
	if (data.isActive === false) {
		notifyListEvent({ kind: 'list', listId: data.listId, shape: 'archived' })
	} else {
		notifyListEvent({ kind: 'list', listId: data.listId })
	}

	return { kind: 'ok' }
}

export async function deleteListImpl(args: {
	db: SchemaDatabase
	actor: { id: string }
	input: { listId: number }
}): Promise<DeleteListResult> {
	const { db: dbx, actor, input } = args

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, input.listId),
		columns: { id: true, ownerId: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }
	if (list.ownerId !== actor.id) return { kind: 'error', reason: 'not-owner' }

	const listItemIds = await dbx.select({ id: items.id }).from(items).where(eq(items.listId, input.listId))

	let hasClaims = false
	if (listItemIds.length > 0) {
		const claimCount = await dbx
			.select({ cnt: count() })
			.from(giftedItems)
			.where(
				inArray(
					giftedItems.itemId,
					listItemIds.map(i => i.id)
				)
			)
		hasClaims = (claimCount[0]?.cnt ?? 0) > 0
	}

	if (hasClaims) {
		await dbx.update(lists).set({ isActive: false }).where(eq(lists.id, input.listId))
		notifyListEvent({ kind: 'list', listId: input.listId, shape: 'archived' })
		return { kind: 'ok', action: 'archived' }
	}

	await dbx.delete(lists).where(eq(lists.id, input.listId))
	notifyListEvent({ kind: 'list', listId: input.listId, shape: 'removed' })
	return { kind: 'ok', action: 'deleted' }
}

export async function setPrimaryListImpl(args: {
	actor: { id: string }
	input: z.infer<typeof SetPrimaryListInputSchema>
}): Promise<SetPrimaryListResult> {
	const { actor, input: data } = args

	const list = await db.query.lists.findFirst({
		where: eq(lists.id, data.listId),
		columns: { id: true, ownerId: true, type: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }
	if (list.ownerId !== actor.id) return { kind: 'error', reason: 'not-owner' }
	if (list.type === 'giftideas') return { kind: 'error', reason: 'invalid-type' }

	await db.transaction(async tx => {
		if (data.isPrimary) {
			await tx
				.update(lists)
				.set({ isPrimary: false })
				.where(and(eq(lists.ownerId, actor.id), eq(lists.isPrimary, true)))
		}
		await tx.update(lists).set({ isPrimary: data.isPrimary }).where(eq(lists.id, data.listId))
	})

	return { kind: 'ok' }
}

export async function getListForEditingImpl(args: {
	userId: string
	listId: string
	dbx?: SchemaDatabase
}): Promise<GetListForEditingResult> {
	const { dbx = db } = args
	const listId = Number(args.listId)
	if (!Number.isFinite(listId)) return { kind: 'error', reason: 'not-found' }

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, listId),
		columns: {
			id: true,
			name: true,
			type: true,
			isActive: true,
			isPrivate: true,
			isPrimary: true,
			description: true,
			ownerId: true,
			giftIdeasTargetUserId: true,
			subjectDependentId: true,
			customHolidayId: true,
		},
		with: {
			owner: {
				columns: { id: true, name: true, email: true, image: true },
			},
			subjectDependent: {
				columns: { id: true, name: true, image: true },
			},
		},
	})
	if (!list) return { kind: 'error', reason: 'not-found' }

	const isOwner = list.ownerId === args.userId

	const edit = await canEditListAsAnyone(args.userId, list, dbx)
	if (!edit.ok) return { kind: 'error', reason: 'not-authorized' }

	const groups = await dbx.query.itemGroups.findMany({
		where: eq(itemGroups.listId, list.id),
		columns: { id: true, type: true, name: true, priority: true, sortOrder: true, categoryId: true },
	})
	const categories = await loadCategoriesForList(dbx, list.id)

	const archiveInfo = await loadArchiveBannerInfo(list.id, dbx)

	return {
		kind: 'ok',
		list: {
			id: list.id,
			name: list.name,
			type: list.type,
			isActive: list.isActive,
			isPrivate: list.isPrivate,
			isPrimary: list.isPrimary,
			description: list.description,
			ownerId: list.ownerId,
			giftIdeasTargetUserId: list.giftIdeasTargetUserId,
			subjectDependentId: list.subjectDependentId,
			customHolidayId: list.customHolidayId,
			groups,
			categories,
			isOwner,
			archiveInfo,
			owner: {
				id: list.owner.id,
				name: list.owner.name,
				email: list.owner.email,
				image: list.owner.image,
			},
			subjectDependent: list.subjectDependent
				? {
						id: list.subjectDependent.id,
						name: list.subjectDependent.name,
						image: list.subjectDependent.image,
					}
				: null,
		},
	}
}
