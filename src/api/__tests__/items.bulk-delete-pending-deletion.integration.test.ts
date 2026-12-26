// The Organize view deletes items in bulk, and deletes groups with their
// items. Both must treat a claimed item the way `deleteItemImpl` does:
// hold it as pending-deletion with its claims, tell its gifters, and give
// the person deleting the same answer either way. Until 2026-12-26 both
// deleted the rows outright and the claims cascaded away with them.

import { makeGiftedItem, makeItem, makeList, makeUser } from '@test/integration/factories'
import { withRollback } from '@test/integration/setup'
import { eq, inArray } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'

import { deleteGroupsImpl, deleteItemsImpl } from '@/api/_items-extra-impl'
import { giftedItems, itemGroups, items } from '@/db/schema'

vi.mock('@/lib/resend', () => ({
	sendOrphanClaimEmail: vi.fn(() => Promise.resolve(null)),
	isEmailConfigured: vi.fn(() => Promise.resolve(true)),
}))

const { sendOrphanClaimEmail } = await import('@/lib/resend')

type Tx = Parameters<Parameters<typeof withRollback>[0]>[0]

async function makeGroup(tx: Tx, listId: number) {
	const [group] = await tx.insert(itemGroups).values({ listId, type: 'or' }).returning()
	return group
}

describe('deleteItemsImpl and claimed items', () => {
	it('holds the claimed item with its claim and deletes the unclaimed one', async () => {
		vi.mocked(sendOrphanClaimEmail).mockClear()
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const gifter = await makeUser(tx, { email: 'gifter@test.local' })
			const list = await makeList(tx, { ownerId: owner.id })
			const claimed = await makeItem(tx, { listId: list.id, title: 'Claimed' })
			const unclaimed = await makeItem(tx, { listId: list.id, title: 'Unclaimed' })
			await makeGiftedItem(tx, { itemId: claimed.id, gifterId: gifter.id })

			const result = await deleteItemsImpl({ userId: owner.id, input: { itemIds: [claimed.id, unclaimed.id] }, dbx: tx })

			expect(result).toEqual({ kind: 'ok', deleted: 2 })
			const left = await tx
				.select()
				.from(items)
				.where(inArray(items.id, [claimed.id, unclaimed.id]))
			expect(left.map(r => r.id)).toEqual([claimed.id])
			expect(left[0].pendingDeletionAt).toBeInstanceOf(Date)
			expect(await tx.select().from(giftedItems).where(eq(giftedItems.itemId, claimed.id))).toHaveLength(1)
			expect(vi.mocked(sendOrphanClaimEmail).mock.calls.map(c => c[0])).toEqual(['gifter@test.local'])
		})
	})

	it('answers the same whether or not the items were claimed', async () => {
		const answers: Array<unknown> = []
		for (const withClaim of [false, true]) {
			await withRollback(async tx => {
				const owner = await makeUser(tx)
				const gifter = await makeUser(tx)
				const list = await makeList(tx, { ownerId: owner.id })
				const a = await makeItem(tx, { listId: list.id })
				const b = await makeItem(tx, { listId: list.id })
				if (withClaim) await makeGiftedItem(tx, { itemId: a.id, gifterId: gifter.id })
				answers.push(await deleteItemsImpl({ userId: owner.id, input: { itemIds: [a.id, b.id] }, dbx: tx }))
			})
		}
		expect(answers[0]).toEqual({ kind: 'ok', deleted: 2 })
		expect(answers[1]).toEqual(answers[0])
	})
})

describe('deleteGroupsImpl and claimed items', () => {
	it('deletes the group, holds its claimed member, and deletes the rest', async () => {
		vi.mocked(sendOrphanClaimEmail).mockClear()
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const gifter = await makeUser(tx, { email: 'gifter@test.local' })
			const list = await makeList(tx, { ownerId: owner.id })
			const group = await makeGroup(tx, list.id)
			const claimed = await makeItem(tx, { listId: list.id, groupId: group.id, groupSortOrder: 0 })
			const unclaimed = await makeItem(tx, { listId: list.id, groupId: group.id, groupSortOrder: 1 })
			await makeGiftedItem(tx, { itemId: claimed.id, gifterId: gifter.id })

			const result = await deleteGroupsImpl({ userId: owner.id, input: { groupIds: [group.id] }, dbx: tx })

			expect(result).toEqual({ kind: 'ok', deletedGroups: 1, deletedItems: 2 })
			expect(await tx.select().from(itemGroups).where(eq(itemGroups.id, group.id))).toHaveLength(0)
			const left = await tx
				.select()
				.from(items)
				.where(inArray(items.id, [claimed.id, unclaimed.id]))
			expect(left.map(r => r.id)).toEqual([claimed.id])
			expect(left[0].pendingDeletionAt).toBeInstanceOf(Date)
			expect(left[0].groupId).toBeNull()
			expect(await tx.select().from(giftedItems).where(eq(giftedItems.itemId, claimed.id))).toHaveLength(1)
			expect(vi.mocked(sendOrphanClaimEmail).mock.calls.map(c => c[0])).toEqual(['gifter@test.local'])
		})
	})

	it('leaves a member that was already deleted alone and does not count it', async () => {
		const answers: Array<unknown> = []
		for (const earlierHadClaim of [false, true]) {
			await withRollback(async tx => {
				const owner = await makeUser(tx)
				const gifter = await makeUser(tx)
				const list = await makeList(tx, { ownerId: owner.id })
				const group = await makeGroup(tx, list.id)
				await makeItem(tx, { listId: list.id, groupId: group.id, groupSortOrder: 0 })
				// A member the owner deleted earlier. With a claim it is still a
				// row (pending-deletion); without one it is gone. The owner must
				// get the same count either way, and the claim must survive.
				if (earlierHadClaim) {
					const earlier = await makeItem(tx, { listId: list.id, groupId: group.id, groupSortOrder: 1, pendingDeletionAt: new Date() })
					await makeGiftedItem(tx, { itemId: earlier.id, gifterId: gifter.id })
					answers.push(await deleteGroupsImpl({ userId: owner.id, input: { groupIds: [group.id] }, dbx: tx }))
					expect(await tx.select().from(giftedItems).where(eq(giftedItems.itemId, earlier.id))).toHaveLength(1)
				} else {
					answers.push(await deleteGroupsImpl({ userId: owner.id, input: { groupIds: [group.id] }, dbx: tx }))
				}
			})
		}
		expect(answers[0]).toEqual({ kind: 'ok', deletedGroups: 1, deletedItems: 1 })
		expect(answers[1]).toEqual(answers[0])
	})
})
