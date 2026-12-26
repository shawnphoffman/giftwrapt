// Server-only item implementations that aren't in `_items-impl.ts`
// (which is reserved for the original create/update/delete trio with
// the storage-mirror chain). Same isolation rationale as
// `_items-impl.ts`: keeps `db`, `cleanup`, drizzle ops, and friends out
// of the client bundle by ensuring `items.ts` only references these
// from inside server-fn handler / inputValidator bodies.

import { and, asc, count, desc, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'

import { db, type SchemaDatabase } from '@/db'
import { giftedItems, itemComments, itemGroups, items, lists, users } from '@/db/schema'
import { availabilityEnumValues, type ListType, type Priority, priorityEnumValues } from '@/db/schema/enums'
import type { GiftedItem } from '@/db/schema/gifts'
import type { Item } from '@/db/schema/items'
import { carryCategoriesToList, loadEffectiveCategoryIds, resolveCategoryForList } from '@/lib/category-carry'
import { buildGifterUnits, type GifterUnit, type GifterUserMeta } from '@/lib/gifter-units'
import { afterItemsRemoved, holdOrDeleteItems } from '@/lib/item-removal'
import { visibleItemsWhere } from '@/lib/item-visibility'
import { notifyListEvent } from '@/lib/list-event-bus'
import { isCrossTypeMoveDestructive, SPOILER_PROTECTED_TYPES } from '@/lib/list-type-moves'
import { itemsArchivedTotal, revealsTriggeredTotal } from '@/lib/observability/metrics'
import { canEditListAsAnyone, canViewList, canViewListAsAnyone, getViewerAccessLevelForList } from '@/lib/permissions'
import { filterItemsForRestricted } from '@/lib/restricted-filter'
import { type RevealedPurchases, revealListPurchases, type TidiedGroups, tidyGroupsAfterArchive } from '@/lib/reveal'
import { getVendorFromUrl } from '@/lib/urls'

// Re-exported for callers that already import from this module (mirrors
// the previous local definition). The predicate itself lives in
// src/lib/list-type-moves.ts so the intelligence merge-lists apply
// branch can import it without pulling this file's SSE / storage /
// restricted-filter imports.
export { isCrossTypeMoveDestructive, SPOILER_PROTECTED_TYPES }

// ===============================
// Public types
// ===============================

export type GiftOnItem = Pick<
	GiftedItem,
	'id' | 'itemId' | 'gifterId' | 'quantity' | 'notes' | 'totalCost' | 'additionalGifterIds' | 'createdAt'
> & {
	gifter: {
		id: string
		name: string | null
		email: string
		image: string | null
	}
	// Resolved gifter units (primary + co-gifters, partner-paired, recipient
	// excluded) for the avatar stack on the gifting view. Restricted viewers get
	// a single solo unit for the primary gifter only.
	units: Array<GifterUnit>
}

export type ItemWithGifts = Item & {
	gifts: Array<GiftOnItem>
	commentCount: number
	// Set for a viewer the list's owner has restricted: they get no comments
	// on this list, so the row shows no comment control.
	commentsHidden?: true
}

export type ItemForEditing = Item & { commentCount: number }

export type SortOption = 'priority-asc' | 'priority-desc' | 'date-asc' | 'date-desc'

export type CopyItemResult =
	| { kind: 'ok'; item: Item }
	| { kind: 'error'; reason: 'not-found' | 'source-not-visible' | 'not-authorized' | 'todo-list-rejects-items' }

export type ArchiveItemResult = { kind: 'ok' } | { kind: 'error'; reason: 'not-found' | 'not-authorized' }

export type SetItemAvailabilityResult = { kind: 'ok'; item: Item } | { kind: 'error'; reason: 'not-found' | 'not-visible' }

export type MoveItemsResult =
	| { kind: 'ok'; moved: number; claimsCleared: number; commentsDeleted: number }
	| { kind: 'error'; reason: 'not-found' | 'not-authorized' | 'todo-items-cannot-cross-types' }

export type ArchiveItemsResult = { kind: 'ok'; updated: number } | { kind: 'error'; reason: 'not-found' | 'not-authorized' }

export type ArchiveListPurchasesResult =
	| { kind: 'ok'; updated: number; addonsArchived: number }
	| { kind: 'error'; reason: 'not-found' | 'not-authorized' }

export type DeleteItemsResult = { kind: 'ok'; deleted: number } | { kind: 'error'; reason: 'not-found' | 'not-authorized' }

export type SetItemsPriorityResult = { kind: 'ok'; updated: number } | { kind: 'error'; reason: 'not-found' | 'not-authorized' }

export type ReorderItemsResult = { kind: 'ok'; updated: number } | { kind: 'error'; reason: 'not-found' | 'not-authorized' | 'mixed-lists' }

export type ReorderEntriesResult =
	| { kind: 'ok'; updatedItems: number; updatedGroups: number }
	| { kind: 'error'; reason: 'not-found' | 'not-authorized' | 'mixed-lists' }

export type SetGroupsPriorityResult =
	| { kind: 'ok'; updated: number }
	| { kind: 'error'; reason: 'not-found' | 'not-authorized' | 'mixed-lists' }

export type DeleteGroupsResult =
	| { kind: 'ok'; deletedGroups: number; deletedItems: number }
	| { kind: 'error'; reason: 'not-found' | 'not-authorized' | 'mixed-lists' }

export type GetItemsForListViewResult =
	| { kind: 'ok'; items: Array<ItemWithGifts> }
	| { kind: 'error'; reason: 'not-found' | 'not-visible' | 'is-owner' }

export type GetItemsForListEditResult =
	| { kind: 'ok'; items: Array<ItemForEditing> }
	| { kind: 'error'; reason: 'not-found' | 'not-authorized' }

// ===============================
// Input schemas
// ===============================

export const CopyItemInputSchema = z.object({
	itemId: z.number().int().positive(),
	targetListId: z.number().int().positive(),
})

export const ArchiveItemInputSchema = z.object({
	itemId: z.number().int().positive(),
	archived: z.boolean(),
})

export const SetItemAvailabilityInputSchema = z.object({
	itemId: z.number().int().positive(),
	availability: z.enum(availabilityEnumValues),
})

const BulkIdsSchema = z.array(z.number().int().positive()).min(1).max(500)

export const MoveItemsInputSchema = z.object({
	itemIds: BulkIdsSchema,
	targetListId: z.number().int().positive(),
	purgeComments: z.boolean().default(false),
})

export const ArchiveItemsInputSchema = z.object({
	itemIds: BulkIdsSchema,
	archived: z.boolean(),
})

export const ArchiveListPurchasesInputSchema = z.object({
	listId: z.number().int().positive(),
})

export const DeleteItemsInputSchema = z.object({
	itemIds: BulkIdsSchema,
})

export const SetItemsPriorityInputSchema = z.object({
	itemIds: BulkIdsSchema,
	priority: z.enum(priorityEnumValues),
})

export const ReorderItemsInputSchema = z.object({
	listId: z.number().int().positive(),
	updates: z
		.array(
			z.object({
				itemId: z.number().int().positive(),
				priority: z.enum(priorityEnumValues),
				sortOrder: z.number().int().min(0),
			})
		)
		.min(1)
		.max(500),
})

export const ReorderEntriesInputSchema = z.object({
	listId: z.number().int().positive(),
	items: z
		.array(
			z.object({
				itemId: z.number().int().positive(),
				priority: z.enum(priorityEnumValues),
				sortOrder: z.number().int().min(0),
			})
		)
		.max(500),
	groups: z
		.array(
			z.object({
				groupId: z.number().int().positive(),
				priority: z.enum(priorityEnumValues),
				sortOrder: z.number().int().min(0),
			})
		)
		.max(500),
})

export const SetGroupsPriorityInputSchema = z.object({
	groupIds: z.array(z.number().int().positive()).min(1).max(100),
	priority: z.enum(priorityEnumValues),
})

export const DeleteGroupsInputSchema = z.object({
	groupIds: z.array(z.number().int().positive()).min(1).max(100),
})

// ===============================
// Helpers
// ===============================

type ListForPermCheck = { id: number; ownerId: string; subjectDependentId: string | null; isPrivate: boolean; isActive: boolean }

type ItemRow = { id: number; listId: number }

async function loadAndAuthorizeItems(
	userId: string,
	itemIds: ReadonlyArray<number>,
	dbx: SchemaDatabase = db
): Promise<
	| { ok: true; rows: Array<ItemRow>; lists: Map<number, ListForPermCheck & { type: ListType }> }
	| { ok: false; reason: 'not-found' | 'not-authorized' }
> {
	// Pending-deletion items are excluded so the recipient's bulk
	// mutations (organize / move / etc.) treat them as not-found, matching
	// the per-item 404 contract.
	const rows = await dbx.query.items.findMany({
		where: and(inArray(items.id, [...itemIds]), visibleItemsWhere('editable')),
		columns: { id: true, listId: true },
	})
	if (rows.length !== itemIds.length) return { ok: false, reason: 'not-found' }

	const listIds = [...new Set(rows.map(r => r.listId))]
	const listRows = await dbx.query.lists.findMany({
		where: inArray(lists.id, listIds),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true, type: true },
	})
	if (listRows.length !== listIds.length) return { ok: false, reason: 'not-found' }

	const map = new Map<number, ListForPermCheck & { type: ListType }>()
	for (const l of listRows) {
		const perm = await canEditListAsAnyone(userId, l, dbx)
		if (!perm.ok) return { ok: false, reason: 'not-authorized' }
		map.set(l.id, l)
	}
	return { ok: true, rows, lists: map }
}

// ===============================
// Impls
// ===============================

export async function copyItemToListImpl(args: {
	userId: string
	input: z.infer<typeof CopyItemInputSchema>
	dbx?: SchemaDatabase
}): Promise<CopyItemResult> {
	const { userId, input: data, dbx = db } = args

	// The source must be an item the viewer can see on the list view:
	// 'visible' (not archived, not pending-deletion) plus the restricted
	// filter below. Anything looser lets a viewer read a hidden item by
	// guessing its id and copying it onto their own list.
	const sourceItem = await dbx.query.items.findFirst({
		where: and(eq(items.id, data.itemId), visibleItemsWhere('visible')),
	})
	if (!sourceItem) return { kind: 'error', reason: 'not-found' }

	const sourceList = await dbx.query.lists.findFirst({
		where: eq(lists.id, sourceItem.listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!sourceList) return { kind: 'error', reason: 'not-found' }

	const view = await canViewList(userId, sourceList, dbx)
	if (!view.ok) return { kind: 'error', reason: 'source-not-visible' }

	if ((await getViewerAccessLevelForList(userId, sourceList, dbx)) === 'restricted') {
		// The filter's group rules need every item and claim on the list,
		// not just the source item, so load the same set the list view does.
		const [listItems, groupTypes, viewerRow] = await Promise.all([
			dbx.query.items.findMany({
				where: and(eq(items.listId, sourceList.id), visibleItemsWhere('visible')),
				columns: { id: true, quantity: true, groupId: true, groupSortOrder: true },
				with: { gifts: { columns: { gifterId: true, additionalGifterIds: true, quantity: true } } },
			}),
			dbx.query.itemGroups.findMany({
				where: eq(itemGroups.listId, sourceList.id),
				columns: { id: true, type: true },
			}),
			dbx.query.users.findFirst({ where: eq(users.id, userId), columns: { partnerId: true } }),
		])
		const visible = filterItemsForRestricted(listItems, groupTypes, userId, viewerRow?.partnerId ?? null)
		if (!visible.some(i => i.id === sourceItem.id)) return { kind: 'error', reason: 'source-not-visible' }
	}

	const targetList = await dbx.query.lists.findFirst({
		where: eq(lists.id, data.targetListId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true, type: true },
	})
	if (!targetList) return { kind: 'error', reason: 'not-found' }

	const perm = await canEditListAsAnyone(userId, targetList, dbx)
	if (!perm.ok) return { kind: 'error', reason: 'not-authorized' }

	// A todo list holds rows of a different table and takes no gift items.
	// Every path that inserts into `items` carries this gate (docs/logic.md
	// "Todo lists are type-locked"); the copy path was missing it.
	if (targetList.type === 'todos') return { kind: 'error', reason: 'todo-list-rejects-items' }

	const vendor = sourceItem.url ? getVendorFromUrl(sourceItem.url) : null

	// The copy keeps the category the source showed under, by name, on the
	// target list (docs/logic.md "Item categories").
	const sourceCategoryId = (await loadEffectiveCategoryIds(dbx, [sourceItem.id])).get(sourceItem.id) ?? null
	const categoryId = await resolveCategoryForList(dbx, { categoryId: sourceCategoryId, targetListId: data.targetListId })

	const [inserted] = await dbx
		.insert(items)
		.values({
			listId: data.targetListId,
			title: sourceItem.title,
			url: sourceItem.url,
			vendorId: vendor?.id ?? null,
			vendorSource: vendor ? 'rule' : null,
			price: sourceItem.price,
			currency: sourceItem.currency,
			notes: sourceItem.notes,
			priority: sourceItem.priority,
			quantity: sourceItem.quantity,
			imageUrl: sourceItem.imageUrl,
			categoryId,
		})
		.returning()

	notifyListEvent({ kind: 'item', listId: data.targetListId, itemId: inserted.id, shape: 'added' })
	return { kind: 'ok', item: inserted }
}

export async function archiveItemImpl(args: {
	userId: string
	input: z.infer<typeof ArchiveItemInputSchema>
	dbx?: SchemaDatabase
}): Promise<ArchiveItemResult> {
	const { userId, input: data, dbx = db } = args

	// Pending-deletion items are not-found from the recipient's perspective.
	const item = await dbx.query.items.findFirst({
		where: and(eq(items.id, data.itemId), visibleItemsWhere('editable')),
		columns: { id: true, listId: true },
	})
	if (!item) return { kind: 'error', reason: 'not-found' }

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, item.listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }

	const perm = await canEditListAsAnyone(userId, list, dbx)
	if (!perm.ok) return { kind: 'error', reason: 'not-authorized' }

	const now = new Date()
	const tidied = await dbx.transaction(async tx => {
		await tx
			.update(items)
			.set({ isArchived: data.archived, archivedAt: data.archived ? now : null })
			.where(eq(items.id, data.itemId))
		return data.archived ? tidyGroupsAfterArchive(tx, [data.itemId], now) : null
	})
	notifyListEvent({ kind: 'item', listId: item.listId, itemId: data.itemId })
	notifyTidiedGroups(tidied)
	if (data.archived) {
		itemsArchivedTotal.inc()
		revealsTriggeredTotal.inc({ trigger: 'manual' })
	}
	return { kind: 'ok' }
}

export async function setItemAvailabilityImpl(args: {
	userId: string
	input: z.infer<typeof SetItemAvailabilityInputSchema>
	dbx?: SchemaDatabase
}): Promise<SetItemAvailabilityResult> {
	const { userId, input: data, dbx = db } = args

	const item = await dbx.query.items.findFirst({
		where: and(eq(items.id, data.itemId), visibleItemsWhere('editable')),
		columns: { id: true, listId: true },
	})
	if (!item) return { kind: 'error', reason: 'not-found' }

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, item.listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }

	const view = await canViewListAsAnyone(userId, list, dbx)
	if (!view.ok) return { kind: 'error', reason: 'not-visible' }

	const [updated] = await dbx
		.update(items)
		.set({ availability: data.availability, availabilityChangedAt: new Date() })
		.where(eq(items.id, data.itemId))
		.returning()
	notifyListEvent({ kind: 'item', listId: item.listId, itemId: updated.id })
	return { kind: 'ok', item: updated }
}

export async function moveItemsToListImpl(args: {
	userId: string
	input: z.infer<typeof MoveItemsInputSchema>
	dbx?: SchemaDatabase
}): Promise<MoveItemsResult> {
	const { userId, input: data, dbx = db } = args

	const loaded = await loadAndAuthorizeItems(userId, data.itemIds, dbx)
	if (!loaded.ok) return { kind: 'error', reason: loaded.reason }

	const targetList = await dbx.query.lists.findFirst({
		where: eq(lists.id, data.targetListId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true, type: true },
	})
	if (!targetList) return { kind: 'error', reason: 'not-found' }
	const targetPerm = await canEditListAsAnyone(userId, targetList, dbx)
	if (!targetPerm.ok) return { kind: 'error', reason: 'not-authorized' }

	// Todo lists are isolated: an item from a todo list can't move to a
	// non-todo list and vice versa. Within-todos moves are allowed
	// (covered by the source==target check below).
	const anyTodoCrossType = loaded.rows.some(r => {
		const src = loaded.lists.get(r.listId)!
		if (src.type === targetList.type) return false
		return src.type === 'todos' || targetList.type === 'todos'
	})
	if (anyTodoCrossType) return { kind: 'error', reason: 'todo-items-cannot-cross-types' }

	const destructiveItemIds = loaded.rows
		.filter(r => r.listId !== data.targetListId)
		.filter(r => {
			const src = loaded.lists.get(r.listId)!
			return isCrossTypeMoveDestructive(src.type, targetList.type)
		})
		.map(r => r.id)

	const result = await dbx.transaction(async tx => {
		// A moved item leaves its group, so the category it showed under (its
		// group's, while grouped) is written onto the item first. Then the
		// category is carried to the target list by name.
		const effective = await loadEffectiveCategoryIds(tx, data.itemIds)
		for (const [itemId, categoryId] of effective) {
			await tx.update(items).set({ categoryId }).where(eq(items.id, itemId))
		}
		await tx
			.update(items)
			.set({ listId: data.targetListId, groupId: null, groupSortOrder: null })
			.where(inArray(items.id, [...data.itemIds]))
		await carryCategoriesToList(tx, data.targetListId)

		let claimsCleared = 0
		if (destructiveItemIds.length > 0) {
			const deleted = await tx.delete(giftedItems).where(inArray(giftedItems.itemId, destructiveItemIds)).returning({ id: giftedItems.id })
			claimsCleared = deleted.length
		}

		let commentsDeleted = 0
		if (data.purgeComments) {
			const deleted = await tx
				.delete(itemComments)
				.where(inArray(itemComments.itemId, [...data.itemIds]))
				.returning({ id: itemComments.id })
			commentsDeleted = deleted.length
		}

		return { kind: 'ok' as const, moved: data.itemIds.length, claimsCleared, commentsDeleted }
	})

	// Per the plan: type-crossing moves clear claims but the two `item`
	// shape events on source/dest are sufficient — cleared claims fall out
	// of the refetched items query without an extra `claim` event.
	for (const row of loaded.rows) {
		if (row.listId !== data.targetListId) {
			notifyListEvent({ kind: 'item', listId: row.listId, itemId: row.id, shape: 'removed' })
		}
		notifyListEvent({ kind: 'item', listId: data.targetListId, itemId: row.id, shape: 'added' })
	}

	return result
}

export async function archiveItemsImpl(args: {
	userId: string
	input: z.infer<typeof ArchiveItemsInputSchema>
}): Promise<ArchiveItemsResult> {
	const { userId, input: data } = args
	const loaded = await loadAndAuthorizeItems(userId, data.itemIds)
	if (!loaded.ok) return { kind: 'error', reason: loaded.reason }

	const now = new Date()
	const tidied = await db.transaction(async tx => {
		await tx
			.update(items)
			.set({ isArchived: data.archived, archivedAt: data.archived ? now : null })
			.where(inArray(items.id, [...data.itemIds]))
		return data.archived ? tidyGroupsAfterArchive(tx, [...data.itemIds], now) : null
	})
	for (const row of loaded.rows) {
		notifyListEvent({ kind: 'item', listId: row.listId, itemId: row.id })
	}
	notifyTidiedGroups(tidied)
	return { kind: 'ok', updated: data.itemIds.length }
}

function notifyTidiedGroups(tidied: TidiedGroups | null) {
	if (!tidied) return
	for (const s of tidied.siblings) notifyListEvent({ kind: 'item', listId: s.listId, itemId: s.id })
	// Group-shape changes use itemId -1, as in _groups-impl.ts.
	for (const g of tidied.deletedGroups) notifyListEvent({ kind: 'item', listId: g.listId, itemId: -1 })
}

// Reveal a list's claimed items + addons on behalf of an edit-access holder,
// with the live-update notifications and metrics a user-driven reveal needs.
// Returns exactly what was revealed so a caller can email it
// (`forceArchiveListImpl`); `archiveListPurchasesImpl` sends nothing.
export async function revealListForEditor(args: {
	userId: string
	listId: number
	dbx?: SchemaDatabase
	now?: Date
}): Promise<{ kind: 'ok'; revealed: RevealedPurchases } | { kind: 'error'; reason: 'not-found' | 'not-authorized' }> {
	const { userId, listId, dbx = db, now = new Date() } = args

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }
	const perm = await canEditListAsAnyone(userId, list, dbx)
	if (!perm.ok) return { kind: 'error', reason: 'not-authorized' }

	const revealed = await revealListPurchases(dbx, list.id, now)
	if (revealed.itemIds.length === 0 && revealed.addonIds.length === 0) return { kind: 'ok', revealed }

	for (const id of revealed.itemIds) {
		notifyListEvent({ kind: 'item', listId: list.id, itemId: id })
	}
	if (revealed.itemIds.length > 0) itemsArchivedTotal.inc(revealed.itemIds.length)
	revealsTriggeredTotal.inc({ trigger: 'manual' })
	return { kind: 'ok', revealed }
}

// The manual "Archive all purchases" button. The owner is revealing their
// own list, so no reveal email is sent.
export async function archiveListPurchasesImpl(args: {
	userId: string
	input: z.infer<typeof ArchiveListPurchasesInputSchema>
	dbx?: SchemaDatabase
	now?: Date
}): Promise<ArchiveListPurchasesResult> {
	const result = await revealListForEditor({ userId: args.userId, listId: args.input.listId, dbx: args.dbx, now: args.now })
	if (result.kind === 'error') return result
	return { kind: 'ok', updated: result.revealed.itemIds.length, addonsArchived: result.revealed.addonIds.length }
}

export async function deleteItemsImpl(args: {
	userId: string
	input: z.infer<typeof DeleteItemsInputSchema>
	dbx?: SchemaDatabase
}): Promise<DeleteItemsResult> {
	const { userId, input: data, dbx = db } = args
	const loaded = await loadAndAuthorizeItems(userId, data.itemIds, dbx)
	if (!loaded.ok) return { kind: 'error', reason: loaded.reason }

	// Claimed items are held, not deleted (see lib/item-removal). The
	// answer counts every item asked for, so it is the same either way.
	const removed = await dbx.transaction(tx => holdOrDeleteItems(tx, data.itemIds))
	await afterItemsRemoved(dbx, removed)
	for (const row of loaded.rows) {
		notifyListEvent({ kind: 'item', listId: row.listId, itemId: row.id, shape: 'removed' })
	}
	return { kind: 'ok', deleted: data.itemIds.length }
}

export async function setItemsPriorityImpl(args: {
	userId: string
	input: z.infer<typeof SetItemsPriorityInputSchema>
}): Promise<SetItemsPriorityResult> {
	const { userId, input: data } = args
	const loaded = await loadAndAuthorizeItems(userId, data.itemIds)
	if (!loaded.ok) return { kind: 'error', reason: loaded.reason }

	await db
		.update(items)
		.set({ priority: data.priority })
		.where(inArray(items.id, [...data.itemIds]))
	for (const row of loaded.rows) {
		notifyListEvent({ kind: 'item', listId: row.listId, itemId: row.id })
	}
	return { kind: 'ok', updated: data.itemIds.length }
}

export async function reorderItemsImpl(args: {
	userId: string
	input: z.infer<typeof ReorderItemsInputSchema>
	dbx?: SchemaDatabase
}): Promise<ReorderItemsResult> {
	const { userId, input: data, dbx = db } = args

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, data.listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }
	const perm = await canEditListAsAnyone(userId, list, dbx)
	if (!perm.ok) return { kind: 'error', reason: 'not-authorized' }

	const ids = data.updates.map(u => u.itemId)
	// Pending-deletion items are not-found to the recipient: an `ok` here
	// would tell them the item they deleted had a claim.
	const rows = await dbx.query.items.findMany({
		where: and(inArray(items.id, ids), visibleItemsWhere('editable')),
		columns: { id: true, listId: true },
	})
	if (rows.length !== ids.length) return { kind: 'error', reason: 'not-found' }
	if (rows.some(r => r.listId !== data.listId)) return { kind: 'error', reason: 'mixed-lists' }

	await dbx.transaction(async tx => {
		for (const u of data.updates) {
			await tx
				.update(items)
				.set({ priority: u.priority, sortOrder: u.sortOrder })
				.where(and(eq(items.id, u.itemId), eq(items.listId, data.listId)))
		}
	})
	notifyListEvent({ kind: 'item', listId: data.listId, itemId: -1 })
	return { kind: 'ok', updated: data.updates.length }
}

export async function reorderListEntriesImpl(args: {
	userId: string
	input: z.infer<typeof ReorderEntriesInputSchema>
	dbx?: SchemaDatabase
}): Promise<ReorderEntriesResult> {
	const { userId, input: data, dbx = db } = args

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, data.listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }
	const perm = await canEditListAsAnyone(userId, list, dbx)
	if (!perm.ok) return { kind: 'error', reason: 'not-authorized' }

	if (data.items.length > 0) {
		const itemIds = data.items.map(u => u.itemId)
		// Pending-deletion items are not-found here too, as in reorderItems.
		const itemRows = await dbx.query.items.findMany({
			where: and(inArray(items.id, itemIds), visibleItemsWhere('editable')),
			columns: { id: true, listId: true },
		})
		if (itemRows.length !== itemIds.length) return { kind: 'error', reason: 'not-found' }
		if (itemRows.some(r => r.listId !== data.listId)) return { kind: 'error', reason: 'mixed-lists' }
	}

	if (data.groups.length > 0) {
		const groupIds = data.groups.map(u => u.groupId)
		const groupRows = await dbx.query.itemGroups.findMany({
			where: inArray(itemGroups.id, groupIds),
			columns: { id: true, listId: true },
		})
		if (groupRows.length !== groupIds.length) return { kind: 'error', reason: 'not-found' }
		if (groupRows.some(r => r.listId !== data.listId)) return { kind: 'error', reason: 'mixed-lists' }
	}

	await dbx.transaction(async tx => {
		for (const u of data.items) {
			await tx
				.update(items)
				.set({ priority: u.priority, sortOrder: u.sortOrder })
				.where(and(eq(items.id, u.itemId), eq(items.listId, data.listId)))
		}
		for (const u of data.groups) {
			await tx
				.update(itemGroups)
				.set({ priority: u.priority, sortOrder: u.sortOrder })
				.where(and(eq(itemGroups.id, u.groupId), eq(itemGroups.listId, data.listId)))
		}
	})
	notifyListEvent({ kind: 'item', listId: data.listId, itemId: -1 })
	return { kind: 'ok', updatedItems: data.items.length, updatedGroups: data.groups.length }
}

export async function setGroupsPriorityImpl(args: {
	userId: string
	input: z.infer<typeof SetGroupsPriorityInputSchema>
}): Promise<SetGroupsPriorityResult> {
	const { userId, input: data } = args

	const groupRows = await db.query.itemGroups.findMany({
		where: inArray(itemGroups.id, data.groupIds),
		columns: { id: true, listId: true },
	})
	if (groupRows.length !== data.groupIds.length) return { kind: 'error', reason: 'not-found' }
	const listIds = new Set(groupRows.map(r => r.listId))
	if (listIds.size > 1) return { kind: 'error', reason: 'mixed-lists' }

	const list = await db.query.lists.findFirst({
		where: eq(lists.id, groupRows[0].listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }
	const perm = await canEditListAsAnyone(userId, list)
	if (!perm.ok) return { kind: 'error', reason: 'not-authorized' }

	await db.update(itemGroups).set({ priority: data.priority }).where(inArray(itemGroups.id, data.groupIds))
	notifyListEvent({ kind: 'item', listId: groupRows[0].listId, itemId: -1 })
	return { kind: 'ok', updated: data.groupIds.length }
}

export async function deleteGroupsImpl(args: {
	userId: string
	input: z.infer<typeof DeleteGroupsInputSchema>
	dbx?: SchemaDatabase
}): Promise<DeleteGroupsResult> {
	const { userId, input: data, dbx = db } = args

	const groupRows = await dbx.query.itemGroups.findMany({
		where: inArray(itemGroups.id, data.groupIds),
		columns: { id: true, listId: true },
	})
	if (groupRows.length !== data.groupIds.length) return { kind: 'error', reason: 'not-found' }
	const listIds = new Set(groupRows.map(r => r.listId))
	if (listIds.size > 1) return { kind: 'error', reason: 'mixed-lists' }

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, groupRows[0].listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }
	const perm = await canEditListAsAnyone(userId, list, dbx)
	if (!perm.ok) return { kind: 'error', reason: 'not-authorized' }

	// Only the members the person deleting can see. One they deleted
	// earlier that had a claim is still a row (pending-deletion); it is
	// left for its gifters and not counted, and the group's delete clears
	// its `groupId`.
	const itemRows = await dbx.query.items.findMany({
		where: and(inArray(items.groupId, data.groupIds), visibleItemsWhere('editable')),
		columns: { id: true },
	})
	const itemIds = itemRows.map(r => r.id)

	// Claimed members are held, not deleted (see lib/item-removal).
	const removed = await dbx.transaction(async tx => {
		const result = await holdOrDeleteItems(tx, itemIds)
		await tx.delete(itemGroups).where(inArray(itemGroups.id, data.groupIds))
		return result
	})

	await afterItemsRemoved(dbx, removed)
	notifyListEvent({ kind: 'item', listId: groupRows[0].listId, itemId: -1 })
	return { kind: 'ok', deletedGroups: data.groupIds.length, deletedItems: itemIds.length }
}

// Resolve each claim's gifter units for the gifting-view avatar stack. Mirrors
// the received-gifts two-pass lookup (users, then their partners). Restricted
// viewers get a single solo unit for the primary gifter only - no co-gifters and
// no partner pairing - so no outsider identity is ever resolved into the payload.
async function resolveGiftUnitsByGiftId(
	itemsWithGifts: ReadonlyArray<{
		gifts: ReadonlyArray<{
			id: number
			gifterId: string
			additionalGifterIds: Array<string> | null
			gifter: { id: string; name: string | null; email: string; image: string | null }
		}>
	}>,
	recipientId: string | null,
	restricted: boolean,
	dbx: SchemaDatabase
): Promise<Map<number, Array<GifterUnit>>> {
	const out = new Map<number, Array<GifterUnit>>()

	if (restricted) {
		for (const item of itemsWithGifts) {
			for (const g of item.gifts) {
				const label = g.gifter.name || g.gifter.email
				out.set(g.id, [{ key: `solo:${g.gifter.id}`, label, members: [{ id: g.gifter.id, name: label, image: g.gifter.image }] }])
			}
		}
		return out
	}

	const ids = new Set<string>()
	if (recipientId) ids.add(recipientId)
	for (const item of itemsWithGifts) {
		for (const g of item.gifts) {
			ids.add(g.gifterId)
			for (const cg of g.additionalGifterIds ?? []) ids.add(cg)
		}
	}

	const lookup = new Map<string, GifterUserMeta>()
	const loadUsers = async (userIds: Array<string>) => {
		if (userIds.length === 0) return
		const rows = await dbx
			.select({ id: users.id, name: users.name, email: users.email, image: users.image, partnerId: users.partnerId })
			.from(users)
			.where(inArray(users.id, userIds))
		for (const r of rows) lookup.set(r.id, r)
	}
	await loadUsers(Array.from(ids))
	// Second pass: partners referenced by the first pass that aren't loaded yet.
	const partnerIds = new Set<string>()
	for (const u of lookup.values()) {
		if (u.partnerId && !lookup.has(u.partnerId)) partnerIds.add(u.partnerId)
	}
	await loadUsers(Array.from(partnerIds))

	for (const item of itemsWithGifts) {
		for (const g of item.gifts) {
			out.set(g.id, buildGifterUnits(g.gifterId, g.additionalGifterIds, recipientId, lookup))
		}
	}
	return out
}

export async function getItemsForListViewImpl(args: {
	userId: string
	listId: string
	sort?: SortOption
	dbx?: SchemaDatabase
}): Promise<GetItemsForListViewResult> {
	const { dbx = db } = args
	const sort = args.sort ?? ('priority-desc' as SortOption)
	const listId = Number(args.listId)
	if (!Number.isFinite(listId)) return { kind: 'error', reason: 'not-found' }

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }

	// For dependent-subject lists the gifter universe doesn't include
	// "the list owner is a real recipient" - the owner is the guardian,
	// not the recipient. Guardians (including the creator) get the same
	// gifter view that any other claimer has.
	if (list.ownerId === args.userId && !list.subjectDependentId) return { kind: 'error', reason: 'is-owner' }

	const view = await canViewList(args.userId, list, dbx)
	if (!view.ok) {
		// Archived-list orphan-resolution exception: render an empty item
		// list so the page can show its orphan-aside instead of failing.
		if (view.reason === 'inactive') return { kind: 'ok', items: [] }
		return { kind: 'error', reason: 'not-visible' }
	}

	const accessLevel = await getViewerAccessLevelForList(args.userId, list, dbx)
	const [sortBy, sortOrder] = sort.split('-') as [string, 'asc' | 'desc']
	const orderBy = sortBy === 'priority' ? [asc(items.id)] : sortOrder === 'asc' ? [asc(items.createdAt)] : [desc(items.createdAt)]

	const [listItemsRaw, viewGroups, groupTypes, viewerRow] = await Promise.all([
		dbx.query.items.findMany({
			where: and(eq(items.listId, list.id), visibleItemsWhere('visible')),
			orderBy,
			with: {
				gifts: {
					columns: {
						id: true,
						itemId: true,
						gifterId: true,
						quantity: true,
						notes: true,
						totalCost: true,
						additionalGifterIds: true,
						createdAt: true,
					},
					with: {
						gifter: {
							columns: { id: true, name: true, email: true, image: true },
						},
					},
				},
			},
		}),
		dbx.query.itemGroups.findMany({
			where: eq(itemGroups.listId, list.id),
			columns: { id: true, priority: true },
		}),
		dbx.query.itemGroups.findMany({
			where: eq(itemGroups.listId, list.id),
			columns: { id: true, type: true },
		}),
		accessLevel === 'restricted'
			? dbx.query.users.findFirst({ where: eq(users.id, args.userId), columns: { partnerId: true } })
			: Promise.resolve(null),
	])

	const listItems =
		accessLevel === 'restricted'
			? filterItemsForRestricted(listItemsRaw, groupTypes, args.userId, viewerRow?.partnerId ?? null)
			: listItemsRaw

	// A restricted viewer gets no comments on this list, so no counts either.
	const countedItems = accessLevel === 'restricted' ? [] : listItems
	const commentCountRows = countedItems.length
		? await dbx
				.select({ itemId: itemComments.itemId, count: count(itemComments.id) })
				.from(itemComments)
				.where(
					inArray(
						itemComments.itemId,
						countedItems.map(i => i.id)
					)
				)
				.groupBy(itemComments.itemId)
		: []
	const commentCountByItem = new Map(commentCountRows.map(r => [r.itemId, Number(r.count)]))

	let sortedItems = listItems
	if (sortBy === 'priority') {
		const rank: Record<Priority, number> = { 'very-high': 4, high: 3, normal: 2, low: 1 }
		const groupPriorityById = new Map(viewGroups.map(g => [g.id, g.priority]))
		const effective = (i: (typeof listItems)[number]) => (i.groupId !== null ? groupPriorityById.get(i.groupId) : undefined) ?? i.priority
		sortedItems = [...listItems].sort((a, b) => {
			const diff = rank[effective(a)] - rank[effective(b)]
			if (diff !== 0) return sortOrder === 'asc' ? diff : -diff
			return a.id - b.id
		})
	}

	const recipientId = list.subjectDependentId ? null : list.ownerId
	const unitsByGiftId = await resolveGiftUnitsByGiftId(listItems, recipientId, accessLevel === 'restricted', dbx)

	return {
		kind: 'ok',
		items: sortedItems.map(i => ({
			...i,
			gifts: i.gifts.map(g => ({ ...g, units: unitsByGiftId.get(g.id) ?? [] })),
			commentCount: commentCountByItem.get(i.id) ?? 0,
			...(accessLevel === 'restricted' ? { commentsHidden: true as const } : {}),
		})),
	}
}

export type GetItemForEditResult = { kind: 'ok'; item: Item } | { kind: 'error'; reason: 'not-found' | 'not-authorized' }

// Single-item edit fetch. Used by the suggestions page so an Edit button
// on a sub-row can open the standard `ItemFormDialog` inline without
// leaving the page. Pending-deletion items are not-found (spoiler).
export async function getItemForEditImpl(args: { userId: string; itemId: string; dbx?: SchemaDatabase }): Promise<GetItemForEditResult> {
	const { dbx = db } = args
	const itemId = Number(args.itemId)
	if (!Number.isFinite(itemId)) return { kind: 'error', reason: 'not-found' }

	const item = await dbx.query.items.findFirst({
		where: and(eq(items.id, itemId), visibleItemsWhere('editable')),
	})
	if (!item) return { kind: 'error', reason: 'not-found' }

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, item.listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }

	const perm = await canEditListAsAnyone(args.userId, list, dbx)
	if (!perm.ok) return { kind: 'error', reason: 'not-authorized' }

	return { kind: 'ok', item }
}

export async function getItemsForListEditImpl(args: {
	userId: string
	listId: string
	includeArchived?: boolean
	dbx?: SchemaDatabase
}): Promise<GetItemsForListEditResult> {
	const { dbx = db } = args
	const listId = Number(args.listId)
	if (!Number.isFinite(listId)) return { kind: 'error', reason: 'not-found' }

	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, listId),
		columns: { id: true, ownerId: true, subjectDependentId: true, isPrivate: true, isActive: true },
	})
	if (!list) return { kind: 'error', reason: 'not-found' }

	const edit = await canEditListAsAnyone(args.userId, list, dbx)
	if (!edit.ok) return { kind: 'error', reason: 'not-authorized' }

	// Pending-deletion items are invisible to the recipient even with
	// `includeArchived` (which surfaces revealed gifts in the organize
	// view). Spoiler protection extends to that view.
	const listItems = await dbx.query.items.findMany({
		where: and(eq(items.listId, list.id), visibleItemsWhere(args.includeArchived ? 'editable' : 'visible')),
		orderBy: [desc(items.createdAt)],
	})

	const commentCountRows = listItems.length
		? await dbx
				.select({ itemId: itemComments.itemId, count: count(itemComments.id) })
				.from(itemComments)
				.where(
					inArray(
						itemComments.itemId,
						listItems.map(i => i.id)
					)
				)
				.groupBy(itemComments.itemId)
		: []
	const commentCountByItem = new Map(commentCountRows.map(r => [r.itemId, Number(r.count)]))

	return {
		kind: 'ok',
		items: listItems.map(i => ({ ...i, commentCount: commentCountByItem.get(i.id) ?? 0 })),
	}
}
