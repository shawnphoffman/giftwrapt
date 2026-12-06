// Who may edit the details of a purchase (src/lib/purchase-access.ts): the
// gifter who made it or their partner, never the person the gift is for.
// Every path that edits or reads those details is run for the same five
// people, so a new path that forgets the recipient rule fails here.

import {
	makeDependent,
	makeDependentGuardianship,
	makeGiftedItem,
	makeItem,
	makeList,
	makeListAddon,
	makeUser,
} from '@test/integration/factories'
import { withRollback } from '@test/integration/setup'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

import { getContributionSplitImpl, setContributionSplitImpl, unclaimItemGiftImpl, updateItemGiftImpl } from '@/api/_gifts-impl'
import { deleteListAddonImpl, updateListAddonImpl } from '@/api/_list-addons-impl'
import { canManageReceiptsImpl } from '@/api/_receipts-impl'
import type { SchemaDatabase } from '@/db'
import { giftedItems, listAddons, users } from '@/db/schema'
import { addonEditAccess, claimEditAccess } from '@/lib/purchase-access'

// A gift bought by `gifter` for `recipient`, who is the gifter's partner, plus
// the same gift bought for a third person.
async function seed(tx: SchemaDatabase) {
	const gifter = await makeUser(tx, { name: 'Gifter' })
	const recipient = await makeUser(tx, { name: 'Recipient', partnerId: gifter.id })
	await tx.update(users).set({ partnerId: recipient.id }).where(eq(users.id, gifter.id))
	const other = await makeUser(tx, { name: 'Other' })
	const stranger = await makeUser(tx, { name: 'Stranger' })

	const forPartner = await makeList(tx, { ownerId: recipient.id })
	const forOther = await makeList(tx, { ownerId: other.id })
	const claimFor = async (listId: number) => {
		const item = await makeItem(tx, { listId, quantity: 1 })
		return makeGiftedItem(tx, { itemId: item.id, gifterId: gifter.id, totalCost: '50.00', notes: 'secret' })
	}
	return {
		gifter,
		recipient,
		other,
		stranger,
		claimForPartner: await claimFor(forPartner.id),
		claimForOther: await claimFor(forOther.id),
		addonForPartner: await makeListAddon(tx, { listId: forPartner.id, userId: gifter.id, totalCost: '20.00' }),
		addonForOther: await makeListAddon(tx, { listId: forOther.id, userId: gifter.id, totalCost: '20.00' }),
	}
}

describe('claim details', () => {
	it('lets the gifter and their partner edit a claim for someone else', async () => {
		await withRollback(async tx => {
			const s = await seed(tx)
			for (const actor of [s.gifter, s.recipient]) {
				expect(await claimEditAccess(actor.id, s.claimForOther.id, tx)).toBe('ok')
				const edit = await updateItemGiftImpl({
					gifterId: actor.id,
					input: { giftId: s.claimForOther.id, quantity: 1, totalCost: '60.00' },
					dbx: tx,
				})
				expect(edit.kind).toBe('ok')
				expect(await getContributionSplitImpl({ callerId: actor.id, giftId: s.claimForOther.id, dbx: tx })).not.toBeNull()
				expect(
					await setContributionSplitImpl({ actorId: actor.id, input: { giftId: s.claimForOther.id, coGifters: [] }, dbx: tx })
				).toEqual({
					kind: 'ok',
				})
				expect(await canManageReceiptsImpl(actor.id, 'claim', s.claimForOther.id, tx)).toBe('ok')
			}
		})
	})

	it('gives the recipient the answer a stranger gets for a claim on their own list', async () => {
		await withRollback(async tx => {
			const s = await seed(tx)
			for (const actor of [s.recipient, s.stranger]) {
				expect(await claimEditAccess(actor.id, s.claimForPartner.id, tx)).toBe('not-yours')
				expect(
					await updateItemGiftImpl({ gifterId: actor.id, input: { giftId: s.claimForPartner.id, quantity: 1, totalCost: '1.00' }, dbx: tx })
				).toEqual({ kind: 'error', reason: 'not-yours' })
				expect(await getContributionSplitImpl({ callerId: actor.id, giftId: s.claimForPartner.id, dbx: tx })).toBeNull()
				expect(
					await setContributionSplitImpl({ actorId: actor.id, input: { giftId: s.claimForPartner.id, coGifters: [] }, dbx: tx })
				).toEqual({ kind: 'error', reason: 'not-yours' })
				expect(await canManageReceiptsImpl(actor.id, 'claim', s.claimForPartner.id, tx)).toBe('not-yours')
			}
			const row = await tx.query.giftedItems.findFirst({ where: eq(giftedItems.id, s.claimForPartner.id) })
			expect(row).toMatchObject({ totalCost: '50.00', notes: 'secret' })
			// The gifter still can.
			expect(await claimEditAccess(s.gifter.id, s.claimForPartner.id, tx)).toBe('ok')
		})
	})

	it('keeps unclaim with the gifter who made the claim', async () => {
		await withRollback(async tx => {
			const s = await seed(tx)
			const result = await unclaimItemGiftImpl({ gifterId: s.recipient.id, input: { giftId: s.claimForOther.id }, dbx: tx })
			expect(result.kind).toBe('error')
		})
	})

	it('treats a guardian who owns a dependent list as a gifter, not the recipient', async () => {
		await withRollback(async tx => {
			const guardian = await makeUser(tx)
			const partner = await makeUser(tx, { partnerId: guardian.id })
			const dependent = await makeDependent(tx, { createdByUserId: guardian.id })
			await makeDependentGuardianship(tx, { guardianUserId: guardian.id, dependentId: dependent.id })
			const list = await makeList(tx, { ownerId: guardian.id, subjectDependentId: dependent.id })
			const item = await makeItem(tx, { listId: list.id })
			const gift = await makeGiftedItem(tx, { itemId: item.id, gifterId: partner.id })
			expect(await claimEditAccess(guardian.id, gift.id, tx)).toBe('ok')
			expect(await claimEditAccess(partner.id, gift.id, tx)).toBe('ok')
		})
	})
})

describe('off-list gift details', () => {
	it('lets the gifter and their partner edit an off-list gift for someone else', async () => {
		await withRollback(async tx => {
			const s = await seed(tx)
			for (const actor of [s.gifter, s.recipient]) {
				expect(await addonEditAccess(actor.id, s.addonForOther.id, tx)).toBe('ok')
				const edit = await updateListAddonImpl({ userId: actor.id, input: { addonId: s.addonForOther.id, totalCost: '25.00' }, dbx: tx })
				expect(edit.kind).toBe('ok')
				expect(await canManageReceiptsImpl(actor.id, 'addon', s.addonForOther.id, tx)).toBe('ok')
			}
		})
	})

	it('gives the recipient the answer a stranger gets for an off-list gift on their own list', async () => {
		await withRollback(async tx => {
			const s = await seed(tx)
			for (const actor of [s.recipient, s.stranger]) {
				expect(await addonEditAccess(actor.id, s.addonForPartner.id, tx)).toBe('not-yours')
				expect(
					await updateListAddonImpl({ userId: actor.id, input: { addonId: s.addonForPartner.id, totalCost: '1.00' }, dbx: tx })
				).toEqual({
					kind: 'error',
					reason: 'not-yours',
				})
				expect(await canManageReceiptsImpl(actor.id, 'addon', s.addonForPartner.id, tx)).toBe('not-yours')
			}
			const row = await tx.query.listAddons.findFirst({ where: eq(listAddons.id, s.addonForPartner.id) })
			expect(row?.totalCost).toBe('20.00')
		})
	})

	it('keeps delete with the gifter who added it', async () => {
		await withRollback(async tx => {
			const s = await seed(tx)
			const result = await deleteListAddonImpl({ userId: s.recipient.id, input: { addonId: s.addonForOther.id }, dbx: tx })
			expect(result).toEqual({ kind: 'error', reason: 'not-yours' })
		})
	})
})
