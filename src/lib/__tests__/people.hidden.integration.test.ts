// "Who can this viewer see": someone who has set the viewer to `none` is gone
// for that viewer in every person picker, and the writes behind the pickers
// refuse them. A pair that has set each other to `none` leaves both settings
// pages and is managed by an admin. See src/lib/people.ts.

import { makeGiftedItem, makeGuardianship, makeItem, makeList, makeUser, makeUserRelationship } from '@test/integration/factories'
import { withRollback } from '@test/integration/setup'
import { and, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

import { createItemCommentImpl, getMentionableUsersForItemImpl } from '@/api/_comments-impl'
import { getAddableCoGiftersImpl, updateCoGiftersImpl } from '@/api/_gifts-impl'
import { addListEditorImpl, getAddableEditorsImpl } from '@/api/_list-editors-impl'
import {
	getOwnersWithRelationshipsForMeImpl,
	getUsersWithRelationshipsImpl,
	upsertUserRelationshipsImpl,
	upsertViewerRelationshipsImpl,
} from '@/api/_permissions-impl'
import { userRelationships } from '@/db/schema'
import { formatMentionToken } from '@/lib/comment-mentions'
import { applyPartnerAndAnniversary, PartnerUnavailableError } from '@/lib/partner-update'

type Tx = Parameters<Parameters<typeof withRollback>[0]>[0]

// `owner` sets `viewer` to none: `viewer` can no longer see `owner`.
const shutOut = (tx: Tx, owner: { id: string }, viewer: { id: string }) =>
	makeUserRelationship(tx, { ownerUserId: owner.id, viewerUserId: viewer.id, accessLevel: 'none' })

describe('pickers hide people who set you to none', () => {
	it('co-gifter picker and write', async () => {
		await withRollback(async tx => {
			const recipient = await makeUser(tx)
			const gifter = await makeUser(tx)
			const visible = await makeUser(tx)
			const hidden = await makeUser(tx)
			await shutOut(tx, hidden, gifter)
			const list = await makeList(tx, { ownerId: recipient.id })
			const item = await makeItem(tx, { listId: list.id })
			const gift = await makeGiftedItem(tx, { itemId: item.id, gifterId: gifter.id })

			const ids = (await getAddableCoGiftersImpl({ callerId: gifter.id, giftId: gift.id, dbx: tx })).map(u => u.id)
			expect(ids).toContain(visible.id)
			expect(ids).not.toContain(hidden.id)

			const result = await updateCoGiftersImpl({
				gifterId: gifter.id,
				input: { giftId: gift.id, additionalGifterIds: [hidden.id] },
				dbx: tx,
			})
			expect(result).toEqual({ kind: 'error', reason: 'not-allowed' })
		})
	})

	it('keeps a co-gifter who was already on the claim when the list is resent', async () => {
		await withRollback(async tx => {
			const recipient = await makeUser(tx)
			const gifter = await makeUser(tx)
			const hidden = await makeUser(tx)
			const banned = await makeUser(tx, { banned: true })
			const added = await makeUser(tx)
			await shutOut(tx, hidden, gifter)
			const list = await makeList(tx, { ownerId: recipient.id })
			const item = await makeItem(tx, { listId: list.id })
			const gift = await makeGiftedItem(tx, { itemId: item.id, gifterId: gifter.id, additionalGifterIds: [hidden.id, banned.id] })

			const result = await updateCoGiftersImpl({
				gifterId: gifter.id,
				input: { giftId: gift.id, additionalGifterIds: [hidden.id, banned.id, added.id] },
				dbx: tx,
			})
			expect(result.kind).toBe('ok')
		})
	})

	it('partner write: refused for the user, allowed for an admin', async () => {
		await withRollback(async tx => {
			const user = await makeUser(tx)
			const hidden = await makeUser(tx)
			await shutOut(tx, hidden, user)
			const input = { userId: user.id, currentPartnerId: null, newPartnerId: hidden.id, newAnniversary: undefined }

			await expect(applyPartnerAndAnniversary(tx, input)).rejects.toBeInstanceOf(PartnerUnavailableError)
			const { selfUpdates } = await applyPartnerAndAnniversary(tx, { ...input, actingAsAdmin: true })
			expect(selfUpdates.partnerId).toBe(hidden.id)
		})
	})

	it('editor picker and write', async () => {
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const visible = await makeUser(tx)
			const hidden = await makeUser(tx)
			await shutOut(tx, hidden, owner)
			const list = await makeList(tx, { ownerId: owner.id })

			const ids = (await getAddableEditorsImpl({ ownerId: owner.id, listId: list.id, dbx: tx })).map(u => u.id)
			expect(ids).toContain(visible.id)
			expect(ids).not.toContain(hidden.id)

			const result = await addListEditorImpl({ ownerId: owner.id, input: { listId: list.id, userId: hidden.id }, dbx: tx })
			expect(result).toEqual({ kind: 'error', reason: 'user-not-found' })
		})
	})

	it('mentions: left out of the typeahead and demoted to plain text on save', async () => {
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const author = await makeUser(tx)
			const visible = await makeUser(tx, { name: 'Visible' })
			const hidden = await makeUser(tx, { name: 'Hidden' })
			await shutOut(tx, hidden, author)
			const list = await makeList(tx, { ownerId: owner.id })
			const item = await makeItem(tx, { listId: list.id })

			const ids = (await getMentionableUsersForItemImpl({ userId: author.id, itemId: item.id, dbx: tx })).map(u => u.id)
			expect(ids).toContain(visible.id)
			expect(ids).not.toContain(hidden.id)

			const token = formatMentionToken({ userId: hidden.id, name: 'Hidden' })
			const result = await createItemCommentImpl({ userId: author.id, input: { itemId: item.id, comment: `hi ${token}` }, dbx: tx })
			expect(result.kind).toBe('ok')
			if (result.kind === 'ok') expect(result.comment.comment).toBe('hi @Hidden')
		})
	})
})

describe('settings permissions lists hide a pair that set each other to none', () => {
	const bothLists = async (tx: Tx, userId: string, opts?: { forAdmin?: boolean }) => [
		(await getUsersWithRelationshipsImpl(userId, tx, opts)).map(r => r.id),
		(await getOwnersWithRelationshipsForMeImpl(userId, tx, opts)).map(r => r.id),
	]

	it('keeps a one-sided none visible in either direction', async () => {
		await withRollback(async tx => {
			const me = await makeUser(tx)
			const blockedMe = await makeUser(tx)
			const iBlocked = await makeUser(tx)
			await shutOut(tx, blockedMe, me)
			await shutOut(tx, me, iBlocked)

			for (const ids of await bothLists(tx, me.id)) {
				expect(ids).toContain(blockedMe.id)
				expect(ids).toContain(iBlocked.id)
			}
		})
	})

	it('hides a mutual none from both people, but not from the admin dialog', async () => {
		await withRollback(async tx => {
			const me = await makeUser(tx)
			const other = await makeUser(tx)
			await shutOut(tx, me, other)
			await shutOut(tx, other, me)

			for (const ids of await bothLists(tx, me.id)) expect(ids).not.toContain(other.id)
			for (const ids of await bothLists(tx, other.id)) expect(ids).not.toContain(me.id)
			for (const ids of await bothLists(tx, me.id, { forAdmin: true })) expect(ids).toContain(other.id)
		})
	})

	it('never hides a guardian pair', async () => {
		await withRollback(async tx => {
			const parent = await makeUser(tx)
			const child = await makeUser(tx, { role: 'child' })
			await makeGuardianship(tx, { parentUserId: parent.id, childUserId: child.id })
			await shutOut(tx, parent, child)
			await shutOut(tx, child, parent)

			for (const ids of await bothLists(tx, parent.id)) expect(ids).toContain(child.id)
		})
	})
})

describe('permission writes', () => {
	it('a mutual none can only be changed by an admin', async () => {
		await withRollback(async tx => {
			const me = await makeUser(tx)
			const other = await makeUser(tx)
			await shutOut(tx, me, other)
			await shutOut(tx, other, me)
			const row = (accessLevel: 'none' | 'view') => ({ relationships: [{ viewerUserId: other.id, accessLevel, canEdit: false }] })

			expect(await upsertUserRelationshipsImpl({ ownerUserId: me.id, input: row('view'), dbx: tx })).toEqual({
				success: false,
				reason: 'managed-by-admin',
				viewerUserIds: [other.id],
			})
			// Resending the row unchanged still saves.
			expect(await upsertUserRelationshipsImpl({ ownerUserId: me.id, input: row('none'), dbx: tx })).toEqual({ success: true })
			expect(await upsertUserRelationshipsImpl({ ownerUserId: me.id, input: row('view'), dbx: tx, actingAsAdmin: true })).toEqual({
				success: true,
			})
		})
	})

	it('a one-sided none can still be undone by the person who set it', async () => {
		await withRollback(async tx => {
			const me = await makeUser(tx)
			const other = await makeUser(tx)
			await shutOut(tx, me, other)

			const result = await upsertUserRelationshipsImpl({
				ownerUserId: me.id,
				input: { relationships: [{ viewerUserId: other.id, accessLevel: 'view', canEdit: false }] },
				dbx: tx,
			})
			expect(result).toEqual({ success: true })
		})
	})

	it('a viewer can lower the access an owner gives them but never raise it', async () => {
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const viewer = await makeUser(tx)
			await shutOut(tx, owner, viewer)
			const row = (accessLevel: 'none' | 'restricted' | 'view') => ({ relationships: [{ ownerUserId: owner.id, accessLevel }] })
			const stored = async () =>
				(
					await tx
						.select({ accessLevel: userRelationships.accessLevel })
						.from(userRelationships)
						.where(and(eq(userRelationships.ownerUserId, owner.id), eq(userRelationships.viewerUserId, viewer.id)))
				)[0].accessLevel

			for (const level of ['restricted', 'view'] as const) {
				expect(await upsertViewerRelationshipsImpl({ viewerUserId: viewer.id, input: row(level), dbx: tx })).toEqual({
					success: false,
					reason: 'cannot-raise-own-access',
					ownerUserIds: [owner.id],
				})
			}
			expect(await stored()).toBe('none')

			expect(await upsertViewerRelationshipsImpl({ viewerUserId: viewer.id, input: row('view'), dbx: tx, actingAsAdmin: true })).toEqual({
				success: true,
			})
			expect(await upsertViewerRelationshipsImpl({ viewerUserId: viewer.id, input: row('restricted'), dbx: tx })).toEqual({ success: true })
			expect(await stored()).toBe('restricted')
		})
	})
})
