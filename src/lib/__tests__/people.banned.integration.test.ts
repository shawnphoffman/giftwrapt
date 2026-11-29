// A banned account is gone for everyone else: out of the people feeds and
// pickers, refused by the write paths behind those pickers, and its own
// lists stop opening for other people. See src/lib/people.ts.

import {
	makeDependent,
	makeDependentGuardianship,
	makeGiftedItem,
	makeGuardianship,
	makeItem,
	makeList,
	makeUser,
} from '@test/integration/factories'
import { withRollback } from '@test/integration/setup'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

import { createItemCommentImpl } from '@/api/_comments-impl'
import { addGuardianImpl } from '@/api/_dependents-impl'
import { getAddableCoGiftersImpl, updateCoGiftersImpl } from '@/api/_gifts-impl'
import { claimItemGiftImpl } from '@/api/_gifts-impl'
import { createListAddonImpl } from '@/api/_list-addons-impl'
import { addListEditorImpl, getAddableEditorsImpl } from '@/api/_list-editors-impl'
import { getPublicListsImpl } from '@/api/_lists-impl'
import { getMyPeopleImpl, getOwnersWithRelationshipsForMeImpl, getUsersWithRelationshipsImpl } from '@/api/_permissions-impl'
import { giftedItems, users } from '@/db/schema'
import { canViewList } from '@/lib/permissions'

describe('banned accounts: feeds and pickers', () => {
	it('leaves a banned person out of the home feed and My People', async () => {
		await withRollback(async tx => {
			const viewer = await makeUser(tx)
			const active = await makeUser(tx, { name: 'Active' })
			const banned = await makeUser(tx, { name: 'Banned', banned: true })
			await makeList(tx, { ownerId: active.id })
			await makeList(tx, { ownerId: banned.id })

			const feedIds = (await getPublicListsImpl(viewer.id, tx)).map(u => u.id)
			expect(feedIds).toContain(active.id)
			expect(feedIds).not.toContain(banned.id)

			const peopleIds = (await getMyPeopleImpl(tx, viewer.id)).map(p => p.id)
			expect(peopleIds).toContain(active.id)
			expect(peopleIds).not.toContain(banned.id)
		})
	})

	it('keeps a banned person out whatever expiry is on the row', async () => {
		await withRollback(async tx => {
			const viewer = await makeUser(tx)
			const lapsed = await makeUser(tx, { banned: true })
			await tx
				.update(users)
				.set({ banExpires: new Date('2020-01-01T00:00:00Z') })
				.where(eq(users.id, lapsed.id))
			const list = await makeList(tx, { ownerId: lapsed.id })

			expect((await getPublicListsImpl(viewer.id, tx)).map(u => u.id)).not.toContain(lapsed.id)
			expect((await canViewList(viewer.id, list, tx)).ok).toBe(false)
		})
	})

	it('leaves a banned person out of both permissions settings lists', async () => {
		await withRollback(async tx => {
			const viewer = await makeUser(tx)
			const active = await makeUser(tx)
			const banned = await makeUser(tx, { banned: true })

			for (const rows of [await getUsersWithRelationshipsImpl(viewer.id, tx), await getOwnersWithRelationshipsForMeImpl(viewer.id, tx)]) {
				const ids = rows.map(r => r.id)
				expect(ids).toContain(active.id)
				expect(ids).not.toContain(banned.id)
			}
		})
	})

	it('still lists a banned person in both permissions lists for the admin dialog', async () => {
		await withRollback(async tx => {
			const viewer = await makeUser(tx)
			const banned = await makeUser(tx, { banned: true })
			const opts = { includeBanned: true }

			for (const rows of [
				await getUsersWithRelationshipsImpl(viewer.id, tx, opts),
				await getOwnersWithRelationshipsForMeImpl(viewer.id, tx, opts),
			]) {
				expect(rows.map(r => r.id)).toContain(banned.id)
			}
		})
	})

	it('leaves a banned person out of the editor picker and refuses to add them', async () => {
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const active = await makeUser(tx)
			const banned = await makeUser(tx, { banned: true })
			const list = await makeList(tx, { ownerId: owner.id })

			const ids = (await getAddableEditorsImpl({ ownerId: owner.id, listId: list.id, dbx: tx })).map(u => u.id)
			expect(ids).toContain(active.id)
			expect(ids).not.toContain(banned.id)

			const result = await addListEditorImpl({ ownerId: owner.id, input: { listId: list.id, userId: banned.id }, dbx: tx })
			expect(result).toEqual({ kind: 'error', reason: 'user-not-found' })
		})
	})

	it('leaves a banned person out of the co-gifter picker and refuses to add them', async () => {
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const gifter = await makeUser(tx)
			const active = await makeUser(tx)
			const banned = await makeUser(tx, { banned: true })
			const list = await makeList(tx, { ownerId: owner.id })
			const item = await makeItem(tx, { listId: list.id })
			const gift = await makeGiftedItem(tx, { itemId: item.id, gifterId: gifter.id })

			const ids = (await getAddableCoGiftersImpl({ callerId: gifter.id, giftId: gift.id, dbx: tx })).map(u => u.id)
			expect(ids).toContain(active.id)
			expect(ids).not.toContain(banned.id)

			const result = await updateCoGiftersImpl({
				gifterId: gifter.id,
				input: { giftId: gift.id, additionalGifterIds: [banned.id] },
				dbx: tx,
			})
			expect(result).toEqual({ kind: 'error', reason: 'not-allowed' })
		})
	})

	it('refuses a banned person as a dependent’s guardian', async () => {
		await withRollback(async tx => {
			const guardian = await makeUser(tx)
			const banned = await makeUser(tx, { banned: true })
			const dependent = await makeDependent(tx, { createdByUserId: guardian.id })

			const result = await addGuardianImpl({ input: { dependentId: dependent.id, userId: banned.id }, dbx: tx })
			expect(result).toEqual({ kind: 'error', reason: 'guardian-not-found' })
		})
	})
})

describe('banned accounts: existing data and new actions', () => {
	it('keeps existing claims but refuses a new claim, off-list gift or comment on their list', async () => {
		await withRollback(async tx => {
			const banned = await makeUser(tx, { banned: true })
			const earlier = await makeUser(tx)
			const gifter = await makeUser(tx)
			const list = await makeList(tx, { ownerId: banned.id })
			const claimed = await makeItem(tx, { listId: list.id })
			const open = await makeItem(tx, { listId: list.id })
			const existing = await makeGiftedItem(tx, { itemId: claimed.id, gifterId: earlier.id })

			const claim = await claimItemGiftImpl({ gifterId: gifter.id, input: { itemId: open.id, quantity: 1, totalCost: undefined }, dbx: tx })
			expect(claim.kind).toBe('error')
			const addon = await createListAddonImpl({
				userId: gifter.id,
				input: { listId: list.id, description: 'Socks', totalCost: undefined },
				dbx: tx,
			})
			expect(addon.kind).toBe('error')
			const comment = await createItemCommentImpl({ userId: gifter.id, input: { itemId: open.id, comment: 'hi' }, dbx: tx })
			expect(comment.kind).toBe('error')

			const rows = await tx.select().from(giftedItems).where(eq(giftedItems.id, existing.id))
			expect(rows).toHaveLength(1)
		})
	})
})

describe('banned accounts: canViewList', () => {
	it('stops a banned owner’s list opening for other people, but not for their guardian', async () => {
		await withRollback(async tx => {
			const viewer = await makeUser(tx)
			const parent = await makeUser(tx)
			const banned = await makeUser(tx, { role: 'child', banned: true })
			await makeGuardianship(tx, { parentUserId: parent.id, childUserId: banned.id })
			const list = await makeList(tx, { ownerId: banned.id })

			expect(await canViewList(viewer.id, list, tx)).toEqual({ ok: false, reason: 'denied' })
			expect((await canViewList(parent.id, list, tx)).ok).toBe(true)
		})
	})

	it('keeps a dependent’s list open when the guardian who made it is banned', async () => {
		await withRollback(async tx => {
			const viewer = await makeUser(tx)
			const banned = await makeUser(tx, { banned: true })
			const other = await makeUser(tx)
			const dependent = await makeDependent(tx, { createdByUserId: banned.id })
			await makeDependentGuardianship(tx, { guardianUserId: other.id, dependentId: dependent.id })
			const list = await makeList(tx, { ownerId: banned.id, subjectDependentId: dependent.id })

			expect((await canViewList(viewer.id, list, tx)).ok).toBe(true)
		})
	})
})
