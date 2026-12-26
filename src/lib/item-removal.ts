// How an item is removed by someone who edits the list.
//
// The person removing it is usually the recipient, who must not learn
// whether it was claimed. So every removal looks the same to them, and
// what differs happens out of their sight: an item with a claim is held
// as pending-deletion (the claims stay and its gifters are told), an
// item with none is hard-deleted. Every path that removes items for a
// list editor goes through `holdOrDeleteItems`; deleting the rows
// directly cascades the claims away with no trace. See logic.md,
// "Pending-deletion".

import { and, asc, inArray } from 'drizzle-orm'

import type { SchemaDatabase } from '@/db'
import { giftedItems, items } from '@/db/schema'
import { visibleItemsWhere } from '@/lib/item-visibility'
import { itemsPendingDeletionTotal } from '@/lib/observability/metrics'
import { dispatchOrphanClaimEmails, resolveListRecipientName } from '@/lib/orphan-claims'
import { cleanupImageUrls } from '@/lib/storage/cleanup'

type RemovedItem = { id: number; listId: number; title: string; imageUrl: string | null }

export type RemovedItems = {
	// Claimed: now pending-deletion, claims intact.
	held: Array<RemovedItem>
	// Unclaimed: gone.
	deleted: Array<RemovedItem>
}

// The database half. Run it inside the caller's transaction. Items that
// are already pending-deletion are left alone, like every other
// recipient-side mutation leaves them. The row lock is the one a claim
// takes, so a claim landing at the same moment either sees the item gone
// or is counted here.
export async function holdOrDeleteItems(tx: SchemaDatabase, itemIds: ReadonlyArray<number>): Promise<RemovedItems> {
	if (itemIds.length === 0) return { held: [], deleted: [] }

	const rows = await tx
		.select({ id: items.id, listId: items.listId, title: items.title, imageUrl: items.imageUrl })
		.from(items)
		.where(and(inArray(items.id, [...itemIds]), visibleItemsWhere('editable')))
		.orderBy(asc(items.id))
		.for('update')
	if (rows.length === 0) return { held: [], deleted: [] }

	const claimed = await tx
		.selectDistinct({ itemId: giftedItems.itemId })
		.from(giftedItems)
		.where(
			inArray(
				giftedItems.itemId,
				rows.map(r => r.id)
			)
		)
	const claimedIds = new Set(claimed.map(c => c.itemId))
	const held = rows.filter(r => claimedIds.has(r.id))
	const deleted = rows.filter(r => !claimedIds.has(r.id))

	if (held.length > 0) {
		await tx
			.update(items)
			.set({ pendingDeletionAt: new Date() })
			.where(
				inArray(
					items.id,
					held.map(r => r.id)
				)
			)
	}
	if (deleted.length > 0) {
		await tx.delete(items).where(
			inArray(
				items.id,
				deleted.map(r => r.id)
			)
		)
	}
	return { held, deleted }
}

// The half that runs once the removal is committed: tell the gifters of
// each held item, and clean up the images of the deleted ones. Email
// failures are logged inside the dispatch, never thrown.
export async function afterItemsRemoved(dbx: SchemaDatabase, removed: RemovedItems): Promise<void> {
	if (removed.held.length > 0) {
		const listIds = [...new Set(removed.held.map(r => r.listId))]
		const listRows = await dbx.query.lists.findMany({
			where: (l, { inArray: ia }) => ia(l.id, listIds),
			columns: { id: true, name: true, ownerId: true, subjectDependentId: true },
		})
		for (const list of listRows) {
			const recipientName = await resolveListRecipientName(dbx, list)
			for (const item of removed.held) {
				if (item.listId !== list.id) continue
				await dispatchOrphanClaimEmails({
					dbx,
					itemId: item.id,
					itemTitle: item.title,
					itemImageUrl: item.imageUrl,
					list,
					recipientName,
				})
			}
		}
		itemsPendingDeletionTotal.inc(removed.held.length)
	}
	await cleanupImageUrls(removed.deleted.map(r => r.imageUrl))
}
