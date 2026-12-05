// Reordering must answer the same for an item the recipient deleted while it
// had a claim (pending-deletion: the row survives for the gifter) as for one
// that was really deleted. Any other answer tells the recipient the item
// they deleted had been claimed. Same gap the spoiler oracle found in
// grouping (groups.pending-deletion.integration.test.ts).

import { makeGiftedItem, makeItem, makeList, makeUser } from '@test/integration/factories'
import { withRollback } from '@test/integration/setup'
import { eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'

import { reorderItemsImpl, reorderListEntriesImpl } from '@/api/_items-extra-impl'
import { deleteItemImpl } from '@/api/_items-impl'
import { items } from '@/db/schema'

vi.mock('@/lib/resend', () => ({
	sendOrphanClaimEmail: vi.fn(() => Promise.resolve(null)),
	isEmailConfigured: vi.fn(() => Promise.resolve(false)),
}))

type Tx = Parameters<Parameters<typeof withRollback>[0]>[0]

// `claimed` decides whether the item the owner deletes had a claim, which is
// the only thing that differs between the two runs of each test.
async function deleteOne(tx: Tx, claimed: boolean) {
	const owner = await makeUser(tx)
	const gifter = await makeUser(tx)
	const list = await makeList(tx, { ownerId: owner.id })
	const kept = await makeItem(tx, { listId: list.id })
	const deleted = await makeItem(tx, { listId: list.id })
	if (claimed) await makeGiftedItem(tx, { itemId: deleted.id, gifterId: gifter.id })
	const result = await deleteItemImpl({ db: tx, actor: { id: owner.id }, input: { itemId: deleted.id } })
	expect(result.kind).toBe('ok')
	return { owner, list, kept, deleted }
}

const NOT_FOUND = { kind: 'error', reason: 'not-found' }

describe('reordering and a deleted item that had a claim', () => {
	it('reorderItems answers not-found whether or not the deleted item was claimed', async () => {
		const answers: Array<unknown> = []
		for (const claimed of [false, true]) {
			await withRollback(async tx => {
				const { owner, list, kept, deleted } = await deleteOne(tx, claimed)
				answers.push(
					await reorderItemsImpl({
						userId: owner.id,
						input: {
							listId: list.id,
							updates: [
								{ itemId: kept.id, priority: 'high', sortOrder: 0 },
								{ itemId: deleted.id, priority: 'high', sortOrder: 1 },
							],
						},
						dbx: tx,
					})
				)
				// Refused as a whole: the kept item is not moved either.
				const row = await tx.query.items.findFirst({ where: eq(items.id, kept.id), columns: { priority: true, sortOrder: true } })
				expect(row).toEqual({ priority: 'normal', sortOrder: null })
			})
		}
		expect(answers[0]).toEqual(NOT_FOUND)
		expect(answers[1]).toEqual(NOT_FOUND)
	})

	it('reorderListEntries answers not-found whether or not the deleted item was claimed', async () => {
		const answers: Array<unknown> = []
		for (const claimed of [false, true]) {
			await withRollback(async tx => {
				const { owner, list, deleted } = await deleteOne(tx, claimed)
				answers.push(
					await reorderListEntriesImpl({
						userId: owner.id,
						input: { listId: list.id, items: [{ itemId: deleted.id, priority: 'low', sortOrder: 0 }], groups: [] },
						dbx: tx,
					})
				)
			})
		}
		expect(answers[0]).toEqual(NOT_FOUND)
		expect(answers[1]).toEqual(NOT_FOUND)
	})

	it('still reorders items the recipient can see, archived ones included', async () => {
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const list = await makeList(tx, { ownerId: owner.id })
			const a = await makeItem(tx, { listId: list.id })
			const archived = await makeItem(tx, { listId: list.id, isArchived: true })
			const result = await reorderItemsImpl({
				userId: owner.id,
				input: {
					listId: list.id,
					updates: [
						{ itemId: a.id, priority: 'high', sortOrder: 1 },
						{ itemId: archived.id, priority: 'low', sortOrder: 0 },
					],
				},
				dbx: tx,
			})
			expect(result).toEqual({ kind: 'ok', updated: 2 })
		})
	})
})
