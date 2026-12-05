// An item the recipient deleted while it had a claim is pending-deletion: the
// row survives for the gifter, but to the recipient it is gone. Grouping has
// to treat it as gone too, or the recipient can tell a deleted item was
// claimed. Both cases below were found by the spoiler oracle
// (spoiler.oracle.property.test.ts).

import { makeGiftedItem, makeItem, makeList, makeUser } from '@test/integration/factories'
import { withRollback } from '@test/integration/setup'
import { eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'

import { assignItemsToGroupImpl } from '@/api/_groups-impl'
import { deleteItemImpl } from '@/api/_items-impl'
import { itemGroups, items } from '@/db/schema'

vi.mock('@/lib/resend', () => ({
	sendOrphanClaimEmail: vi.fn(() => Promise.resolve(null)),
	isEmailConfigured: vi.fn(() => Promise.resolve(false)),
}))

type Tx = Parameters<Parameters<typeof withRollback>[0]>[0]

async function makeGroup(tx: Tx, listId: number) {
	const [group] = await tx.insert(itemGroups).values({ listId, type: 'or' }).returning()
	return group
}

// One owner and one list. `claimed` decides whether the item the owner then
// deletes had a claim, which is the only thing that differs between runs.
async function deleteOne(tx: Tx, claimed: boolean) {
	const owner = await makeUser(tx)
	const gifter = await makeUser(tx)
	const list = await makeList(tx, { ownerId: owner.id })
	const group = await makeGroup(tx, list.id)
	const kept = await makeItem(tx, { listId: list.id, groupId: group.id, groupSortOrder: 0 })
	const deleted = await makeItem(tx, { listId: list.id, groupId: group.id, groupSortOrder: 1 })
	const loose = await makeItem(tx, { listId: list.id })
	if (claimed) await makeGiftedItem(tx, { itemId: deleted.id, gifterId: gifter.id })
	const result = await deleteItemImpl({ db: tx, actor: { id: owner.id }, input: { itemId: deleted.id } })
	expect(result.kind).toBe('ok')
	return { owner, group, kept, deleted, loose }
}

describe('grouping and a deleted item that had a claim', () => {
	it('answers not-found for the deleted item whether or not it was claimed', async () => {
		const answers: Array<unknown> = []
		for (const claimed of [false, true]) {
			await withRollback(async tx => {
				const { owner, deleted } = await deleteOne(tx, claimed)
				answers.push(await assignItemsToGroupImpl({ userId: owner.id, input: { groupId: null, itemIds: [deleted.id] }, dbx: tx }))
			})
		}
		expect(answers[0]).toEqual({ kind: 'error', reason: 'not-found' })
		expect(answers[1]).toEqual(answers[0])
	})

	it('gives the next member the same position whether or not the deleted member was claimed', async () => {
		const positions: Array<number | null> = []
		for (const claimed of [false, true]) {
			await withRollback(async tx => {
				const { owner, group, loose } = await deleteOne(tx, claimed)
				const result = await assignItemsToGroupImpl({ userId: owner.id, input: { groupId: group.id, itemIds: [loose.id] }, dbx: tx })
				expect(result.kind).toBe('ok')
				const row = await tx.query.items.findFirst({ where: eq(items.id, loose.id), columns: { groupSortOrder: true } })
				positions.push(row!.groupSortOrder)
			})
		}
		expect(positions[0]).toBe(1)
		expect(positions[1]).toBe(positions[0])
	})
})
