// The driver for the spoiler oracle: runs one plan against the real impls on
// the integration suite's PGlite database and records what the recipient is
// sent after every step.
//
// Each run builds its own owner, two gifters and one wishlist, and deletes
// the three users (which cascades to everything else) before it returns, so
// runs never see each other and nothing is left behind.

import { eq, inArray } from 'drizzle-orm'

import { claimItemGiftImpl, unclaimItemGiftImpl, updateItemGiftImpl } from '@/api/_gifts-impl'
import { assignItemsToGroupImpl, createItemGroupImpl } from '@/api/_groups-impl'
import { archiveItemImpl, getItemsForListEditImpl } from '@/api/_items-extra-impl'
import { createItemImpl, deleteItemImpl, updateItemImpl } from '@/api/_items-impl'
import { createListAddonImpl } from '@/api/_list-addons-impl'
import { getListForEditingImpl, getMyListsImpl } from '@/api/_lists-impl'
import { getReceivedGiftsImpl } from '@/api/received'
import type { SchemaDatabase } from '@/db'
import { giftedItems, items, users } from '@/db/schema'

import { makeList, makeUser } from '../../../../test/integration/factories'
import { ready, testDb } from '../../../../test/integration/pglite-db'
import type { Plan, Step } from './history'
import { GIFTER_NAMES } from './model'
import type { ClaimFact, GroupView, ItemView, RecipientResult, RecipientView, StepObservation } from './observations'

type Observe = (checkpoint: string, value: unknown) => void

const db = testDb as unknown as SchemaDatabase

// Observations must be plain data: no Date, no class instance.
const asData = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const slotOfTitle = (title: string) => Number(title.slice(1))

function toResult(result: { kind: string; reason?: string }): RecipientResult {
	return result.kind === 'ok' ? { kind: 'ok' } : { kind: 'error', reason: result.reason ?? 'unknown' }
}

export async function driver(plan: Plan, observe: Observe): Promise<void> {
	await ready
	const owner = await makeUser(db, { name: 'Owner' })
	const gifters = [await makeUser(db, { name: GIFTER_NAMES[0] }), await makeUser(db, { name: GIFTER_NAMES[1] })]
	const userIds = [owner.id, gifters[0].id, gifters[1].id]

	try {
		const list = await makeList(db, { ownerId: owner.id, name: 'Wishlist', type: 'wishlist' })
		const listId = String(list.id)

		// The driver's own bookkeeping: which database id each slot and group
		// index got. Nothing here is compared with the model.
		const itemIdOfSlot = new Map<number, number>()
		const groupIdOfIndex = new Map<number, number>()
		const groupIndexOfId = () => new Map([...groupIdOfIndex.entries()].map(([index, id]) => [id, index]))
		const updatedAtOfSlot = new Map<number, string>()

		const itemView = (row: Record<string, unknown>): ItemView => {
			const { id, listId: _listId, title, quantity, isArchived, archivedAt, groupId, groupSortOrder, createdAt, updatedAt, ...rest } = row
			void id
			void createdAt
			void updatedAt
			return {
				slot: slotOfTitle(title as string),
				quantity: quantity as number,
				isArchived: isArchived as boolean,
				hasArchivedAt: archivedAt !== null,
				group: groupId === null ? null : (groupIndexOfId().get(groupId as number) ?? -1),
				groupSortOrder: groupSortOrder as number | null,
				rest: asData(rest),
			}
		}

		const readView = async (): Promise<{ view: RecipientView; touched: Array<number> }> => {
			const edit = await getItemsForListEditImpl({ userId: owner.id, listId, dbx: db })
			const organize = await getItemsForListEditImpl({ userId: owner.id, listId, includeArchived: true, dbx: db })
			const listRead = await getListForEditingImpl({ userId: owner.id, listId, dbx: db })
			const myLists = await getMyListsImpl(owner.id, db)
			const received = await getReceivedGiftsImpl({ userId: owner.id, dbx: db })
			if (edit.kind !== 'ok' || organize.kind !== 'ok' || listRead.kind !== 'ok') throw new Error('the owner could not read their own list')

			const bySlot = (a: ItemView, b: ItemView) => a.slot - b.slot
			const touched: Array<number> = []
			for (const row of organize.items) {
				const slot = slotOfTitle(row.title)
				const stamp = row.updatedAt.toISOString()
				const before = updatedAtOfSlot.get(slot)
				if (before !== undefined && before !== stamp) touched.push(slot)
				updatedAtOfSlot.set(slot, stamp)
			}

			const { groups, id: _id, ownerId: _ownerId, owner: _owner, ...listRest } = listRead.list
			const indexOfId = groupIndexOfId()
			const groupViews: Array<GroupView> = groups
				.map(({ id, type, ...rest }) => ({ group: indexOfId.get(id) ?? -1, type, rest: asData(rest) }))
				.sort((a, b) => a.group - b.group)

			const mine = [...myLists.public, ...myLists.private, ...myLists.giftIdeas].find(row => row.id === list.id)

			return {
				touched: touched.sort((a, b) => a - b),
				view: {
					edit: edit.items.map(itemView).sort(bySlot),
					organize: organize.items.map(itemView).sort(bySlot),
					groups: groupViews,
					listRest: asData(listRest),
					myListsItemCount: mine ? mine.itemCount : null,
					received: {
						gifts: received.gifts
							.map(gift => ({ slot: slotOfTitle(gift.itemTitle), gifters: [...gift.gifterNames].sort(), quantity: gift.quantity }))
							.sort((a, b) => a.slot - b.slot || a.gifters[0].localeCompare(b.gifters[0])),
						addons: received.addons.map(addon => addon.description),
					},
				},
			}
		}

		// The gifters' side, read straight from the tables.
		const readFacts = async () => {
			const rows = await db
				.select({
					title: items.title,
					gifterId: giftedItems.gifterId,
					quantity: giftedItems.quantity,
					pendingDeletionAt: items.pendingDeletionAt,
				})
				.from(giftedItems)
				.innerJoin(items, eq(items.id, giftedItems.itemId))
				.where(eq(items.listId, list.id))
			const claims: Array<ClaimFact> = rows
				.map((row): ClaimFact => ({ slot: slotOfTitle(row.title), gifter: row.gifterId === gifters[0].id ? 0 : 1, quantity: row.quantity }))
				.sort((a, b) => a.slot - b.slot || a.gifter - b.gifter)
			const pendingDeletion = [...new Set(rows.filter(row => row.pendingDeletionAt !== null).map(row => slotOfTitle(row.title)))].sort(
				(a, b) => a - b
			)
			return { claims, pendingDeletion }
		}

		const giftIdOf = async (slot: number, gifter: 0 | 1) => {
			const rows = await db
				.select({ id: giftedItems.id, gifterId: giftedItems.gifterId })
				.from(giftedItems)
				.where(eq(giftedItems.itemId, itemIdOfSlot.get(slot)!))
			return rows.find(row => row.gifterId === gifters[gifter].id)?.id
		}

		const run = async (step: Step): Promise<RecipientResult | null> => {
			const actor = { id: owner.id }
			switch (step.kind) {
				case 'createItem': {
					const result = await createItemImpl({ db, actor, input: { listId: list.id, title: `S${step.slot}`, quantity: step.quantity } })
					if (result.kind === 'ok') itemIdOfSlot.set(step.slot, result.item.id)
					return toResult(result)
				}
				case 'updateItem':
					return toResult(await updateItemImpl({ db, actor, input: { itemId: itemIdOfSlot.get(step.slot)!, quantity: step.quantity } }))
				case 'deleteItem':
					return toResult(await deleteItemImpl({ db, actor, input: { itemId: itemIdOfSlot.get(step.slot)! } }))
				case 'archiveItem':
					return toResult(
						await archiveItemImpl({ userId: owner.id, input: { itemId: itemIdOfSlot.get(step.slot)!, archived: true }, dbx: db })
					)
				case 'createGroup': {
					const result = await createItemGroupImpl({ userId: owner.id, input: { listId: list.id, type: 'or' } })
					if (result.kind === 'ok') groupIdOfIndex.set(step.group, result.group.id)
					return toResult(result)
				}
				case 'assign':
					return toResult(
						await assignItemsToGroupImpl({
							userId: owner.id,
							input: {
								itemIds: step.slots.map(slot => itemIdOfSlot.get(slot)!),
								groupId: step.group === null ? null : groupIdOfIndex.get(step.group)!,
							},
							dbx: db,
						})
					)
				case 'claim':
					// One claim per gifter per item, so a claim fact names its row.
					if ((await giftIdOf(step.slot, step.gifter)) === undefined) {
						await claimItemGiftImpl({
							gifterId: gifters[step.gifter].id,
							input: { itemId: itemIdOfSlot.get(step.slot)!, quantity: step.quantity, totalCost: undefined },
							dbx: db,
						})
					}
					return null
				case 'editClaim': {
					const giftId = await giftIdOf(step.slot, step.gifter)
					if (giftId !== undefined) {
						await updateItemGiftImpl({
							gifterId: gifters[step.gifter].id,
							input: { giftId, quantity: step.quantity, notes: 'a note', totalCost: undefined },
							dbx: db,
						})
					}
					return null
				}
				case 'unclaim': {
					const giftId = await giftIdOf(step.slot, step.gifter)
					if (giftId !== undefined) await unclaimItemGiftImpl({ gifterId: gifters[step.gifter].id, input: { giftId }, dbx: db })
					return null
				}
				case 'addAddon':
					await createListAddonImpl({
						userId: gifters[step.gifter].id,
						input: { listId: list.id, description: 'An off-list gift', totalCost: undefined },
						dbx: db,
					})
					return null
				case 'skip':
					return null
			}
		}

		observe('init', { view: (await readView()).view })
		for (let i = 0; i < plan.length; i++) {
			const result = await run(plan[i])
			const { view, touched } = await readView()
			const facts = await readFacts()
			const observation: StepObservation = { step: i, result, view, touched, ...facts }
			observe('step', observation)
		}
	} finally {
		await db.delete(users).where(inArray(users.id, userIds))
	}
}
