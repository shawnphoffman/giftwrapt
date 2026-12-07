// A viewer the owner has restricted gets no comments on that owner's lists:
// no thread, no count, no posting, no mention, no email, no live event. The
// rule is per owner, so the same viewer keeps comments everywhere else.
// The role x list-state matrix for read and create lives in
// permissions/comment.permissions.integration.test.ts.

import {
	makeDependent,
	makeDependentGuardianship,
	makeItem,
	makeItemComment,
	makeList,
	makeUser,
	makeUserRelationship,
} from '@test/integration/factories'
import { withRollback } from '@test/integration/setup'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createItemCommentImpl, deleteItemCommentImpl, getCommentsForItemImpl, getMentionableUsersForItemImpl } from '@/api/_comments-impl'
import { getItemsForListViewImpl } from '@/api/_items-extra-impl'
import { commentHiddenItemIds } from '@/api/recent'
import type { SchemaDatabase } from '@/db'
import { appSettings } from '@/db/schema'
import { formatMentionToken } from '@/lib/comment-mentions'
import { resolveListAudience, shouldDeliverListEvent } from '@/lib/list-event-audience'
import { canUseListComments } from '@/lib/permissions'

vi.mock('@/lib/resend', () => ({
	sendNewCommentEmail: vi.fn(() => Promise.resolve(null)),
}))

const { sendNewCommentEmail } = await import('@/lib/resend')

beforeEach(() => {
	vi.mocked(sendNewCommentEmail).mockClear()
})

async function seed(tx: SchemaDatabase) {
	const owner = await makeUser(tx, { name: 'Owner' })
	const restricted = await makeUser(tx, { name: 'Restricted' })
	const gifter = await makeUser(tx, { name: 'Gifter' })
	await makeUserRelationship(tx, { ownerUserId: owner.id, viewerUserId: restricted.id, accessLevel: 'restricted' })
	const list = await makeList(tx, { ownerId: owner.id })
	const item = await makeItem(tx, { listId: list.id })
	await makeItemComment(tx, { itemId: item.id, userId: gifter.id, comment: 'I already bought this' })
	return { owner, restricted, gifter, list, item }
}

describe('comments for a restricted viewer', () => {
	it('returns no thread and no count, and hides the comment control', async () => {
		await withRollback(async tx => {
			const { restricted, gifter, list, item } = await seed(tx)

			expect(await getCommentsForItemImpl({ userId: restricted.id, itemId: item.id, dbx: tx })).toEqual([])
			expect(await getCommentsForItemImpl({ userId: gifter.id, itemId: item.id, dbx: tx })).toHaveLength(1)

			const mine = await getItemsForListViewImpl({ userId: restricted.id, listId: String(list.id), dbx: tx })
			expect(mine.kind).toBe('ok')
			if (mine.kind === 'ok') {
				expect(mine.items.map(i => i.commentCount)).toEqual([0])
				expect(mine.items.map(i => i.commentsHidden)).toEqual([true])
			}

			const theirs = await getItemsForListViewImpl({ userId: gifter.id, listId: String(list.id), dbx: tx })
			if (theirs.kind === 'ok') {
				expect(theirs.items.map(i => i.commentCount)).toEqual([1])
				expect(theirs.items.map(i => i.commentsHidden)).toEqual([undefined])
			}
		})
	})

	it('refuses a new comment and offers nobody to mention', async () => {
		await withRollback(async tx => {
			const { restricted, item } = await seed(tx)
			const result = await createItemCommentImpl({ userId: restricted.id, input: { itemId: item.id, comment: 'hello' }, dbx: tx })
			expect(result).toEqual({ kind: 'error', reason: 'not-visible' })
			expect(await getMentionableUsersForItemImpl({ userId: restricted.id, itemId: item.id, dbx: tx })).toEqual([])
		})
	})

	it('cannot be mentioned or emailed about a comment', async () => {
		await withRollback(async tx => {
			const { restricted, gifter, item } = await seed(tx)
			await tx
				.insert(appSettings)
				.values({ key: 'enableCommentEmails', value: true })
				.onConflictDoUpdate({ target: appSettings.key, set: { value: true } })

			const people = await getMentionableUsersForItemImpl({ userId: gifter.id, itemId: item.id, dbx: tx })
			expect(people.map(p => p.id)).not.toContain(restricted.id)

			const token = formatMentionToken({ userId: restricted.id, name: 'Restricted' })
			const result = await createItemCommentImpl({ userId: gifter.id, input: { itemId: item.id, comment: `ask ${token}` }, dbx: tx })
			expect(result.kind).toBe('ok')
			if (result.kind === 'ok') expect(result.comment.comment).toBe('ask @Restricted')
			const emailed = vi.mocked(sendNewCommentEmail).mock.calls.map(c => c[1])
			expect(emailed).not.toContain(restricted.email)
		})
	})

	it('can still delete a comment they wrote before being restricted', async () => {
		await withRollback(async tx => {
			const { restricted, item } = await seed(tx)
			const old = await makeItemComment(tx, { itemId: item.id, userId: restricted.id })
			expect(await deleteItemCommentImpl({ userId: restricted.id, input: { commentId: old.id }, dbx: tx })).toEqual({ kind: 'ok' })
		})
	})

	it('gets no live comment events, but still gets item events', async () => {
		await withRollback(async tx => {
			const { restricted, gifter, list, item } = await seed(tx)
			const decision = await resolveListAudience(restricted.id, list, tx)
			expect(decision.canSubscribe).toBe(true)
			expect(shouldDeliverListEvent({ kind: 'comment', listId: list.id, itemId: item.id }, decision)).toBe(false)
			expect(shouldDeliverListEvent({ kind: 'item', listId: list.id, itemId: item.id }, decision)).toBe(true)

			const other = await resolveListAudience(gifter.id, list, tx)
			expect(shouldDeliverListEvent({ kind: 'comment', listId: list.id, itemId: item.id }, other)).toBe(true)
		})
	})

	it('is per owner: comments on other owners and on their own lists are untouched', async () => {
		await withRollback(async tx => {
			const { restricted, gifter } = await seed(tx)
			const elsewhere = await makeList(tx, { ownerId: gifter.id })
			const own = await makeList(tx, { ownerId: restricted.id })
			expect(await canUseListComments(restricted.id, elsewhere, tx)).toBe(true)
			expect(await canUseListComments(restricted.id, own, tx)).toBe(true)

			const item = await makeItem(tx, { listId: own.id })
			await makeItemComment(tx, { itemId: item.id, userId: gifter.id })
			expect(await getCommentsForItemImpl({ userId: restricted.id, itemId: item.id, dbx: tx })).toHaveLength(1)
		})
	})
})

describe('commentHiddenItemIds (recent feeds)', () => {
	it('flags rows on a restricting owner and resolves a dependent list through its guardians', async () => {
		await withRollback(async tx => {
			const { owner, restricted, gifter } = await seed(tx)
			// The list for the dependent is owned by `gifter`, who has not
			// restricted the viewer; the other guardian (`owner`) has.
			const dependent = await makeDependent(tx, { createdByUserId: gifter.id })
			await makeDependentGuardianship(tx, { guardianUserId: gifter.id, dependentId: dependent.id })
			await makeDependentGuardianship(tx, { guardianUserId: owner.id, dependentId: dependent.id })

			const rows = [
				{ id: 1, listOwnerId: owner.id, subjectDependentId: null },
				{ id: 2, listOwnerId: gifter.id, subjectDependentId: null },
				{ id: 3, listOwnerId: gifter.id, subjectDependentId: dependent.id },
			]
			const hidden = await commentHiddenItemIds(rows, restricted.id, new Set([owner.id]), tx)
			expect([...hidden].sort()).toEqual([1, 3])
			expect(await commentHiddenItemIds(rows, gifter.id, new Set(), tx)).toEqual(new Set())
		})
	})
})
