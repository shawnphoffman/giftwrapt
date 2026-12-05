// Lists that are not the user's own: shared with them as an editor, a
// child's, a dependent's. The tools must say whose each list is, keep them
// apart from the user's own, and refuse a write aimed at the wrong list.

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import {
	makeDependent,
	makeDependentGuardianship,
	makeGuardianship,
	makeItem,
	makeList,
	makeListEditor,
	makeUser,
} from '@test/integration/factories'
import { eq, inArray } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { db } from '@/db'
import { dependents, items, users } from '@/db/schema'
import { createLogger } from '@/lib/logger'
import { getAppSettings } from '@/lib/settings-loader'

import type { McpActor, ToolContext } from '../context'
import { createMcpServer } from '../server'
import { errorCode, setMcpEnabled } from './helpers'

type ToolResult = {
	isError?: boolean
	_meta?: Record<string, unknown>
	content: Array<{ type: string; text?: string }>
	structuredContent?: Record<string, unknown>
}

type ListRow = { id: number; role: string; forPerson: { kind: string; id: string; name: string | null } | null }

async function connect(userId: string): Promise<{ client: Client; close: () => Promise<void> }> {
	const actor: McpActor = { userId, isAdmin: false, clientId: 'cid-test', tokenId: 'tok-test', scopes: ['openid'] }
	const settings = await getAppSettings(db)
	const ctx: ToolContext = { actor, settings, dbx: db, log: createLogger('mcp-test'), now: new Date() }
	const server = createMcpServer(ctx)
	const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
	await server.connect(serverTransport)
	const client = new Client({ name: 'test', version: '0' })
	await client.connect(clientTransport)
	return {
		client,
		close: async () => {
			await client.close()
			await server.close()
		},
	}
}

async function call(client: Client, name: string, args: Record<string, unknown> = {}): Promise<ToolResult> {
	return (await client.callTool({ name, arguments: args })) as ToolResult
}

const text = (res: ToolResult): string => res.content[0]?.text ?? ''

const createdUserIds: Array<string> = []
const createdDependentIds: Array<string> = []

async function seed() {
	const me = await makeUser(db, { name: 'Sam' })
	const partner = await makeUser(db, { name: 'Robin' })
	const kid = await makeUser(db, { name: 'Kit', role: 'child' })
	const friend = await makeUser(db, { name: 'Ash' })
	createdUserIds.push(me.id, partner.id, kid.id, friend.id)
	await makeGuardianship(db, { parentUserId: me.id, childUserId: kid.id })
	const pet = await makeDependent(db, { name: 'Biscuit', createdByUserId: me.id })
	createdDependentIds.push(pet.id)
	await makeDependentGuardianship(db, { guardianUserId: me.id, dependentId: pet.id })

	const mine = await makeList(db, { ownerId: me.id, name: 'Sam Wishes', type: 'wishlist', isPrimary: true })
	const myIdeas = await makeList(db, {
		ownerId: me.id,
		name: 'My ideas for Ash',
		type: 'giftideas',
		isPrivate: true,
		giftIdeasTargetUserId: friend.id,
	})
	const theirs = await makeList(db, { ownerId: partner.id, name: 'Robin Wishes', type: 'wishlist' })
	const theirIdeas = await makeList(db, {
		ownerId: partner.id,
		name: 'Robin ideas for Ash',
		type: 'giftideas',
		isPrivate: true,
		giftIdeasTargetUserId: friend.id,
	})
	await makeListEditor(db, { listId: theirs.id, userId: me.id, ownerId: partner.id })
	await makeListEditor(db, { listId: theirIdeas.id, userId: me.id, ownerId: partner.id })
	const kidList = await makeList(db, { ownerId: kid.id, name: 'Kit Wishes', type: 'wishlist' })
	const petList = await makeList(db, { ownerId: me.id, name: 'Biscuit Wishes', type: 'wishlist', subjectDependentId: pet.id })
	const friendList = await makeList(db, { ownerId: friend.id, name: 'Ash Wishes', type: 'wishlist', isPrimary: true })

	const myItem = await makeItem(db, { listId: mine.id, title: 'Teal kettle' })
	const theirItem = await makeItem(db, { listId: theirs.id, title: 'Teal scarf' })
	const myIdea = await makeItem(db, { listId: myIdeas.id, title: 'Sam idea: puzzle' })
	const theirIdea = await makeItem(db, { listId: theirIdeas.id, title: 'Robin idea: mug' })
	return {
		me,
		partner,
		kid,
		friend,
		pet,
		mine,
		myIdeas,
		theirs,
		theirIdeas,
		kidList,
		petList,
		friendList,
		myItem,
		theirItem,
		myIdea,
		theirIdea,
	}
}

describe('MCP tools on lists that are not the user’s own', () => {
	beforeEach(async () => {
		await setMcpEnabled(true)
	})
	afterEach(async () => {
		if (createdDependentIds.length) await db.delete(dependents).where(inArray(dependents.id, createdDependentIds.splice(0)))
		if (createdUserIds.length) await db.delete(users).where(inArray(users.id, createdUserIds.splice(0)))
		await setMcpEnabled(false)
	})

	it('list_my_lists says whose each list is and can leave the user’s own out', async () => {
		const s = await seed()
		const { client, close } = await connect(s.me.id)
		try {
			const all = await call(client, 'list_my_lists')
			const rows = (all.structuredContent as { lists: Array<ListRow> }).lists
			const byId = new Map(rows.map(r => [r.id, r]))
			expect(byId.get(s.mine.id)).toMatchObject({ role: 'owner', forPerson: null })
			expect(byId.get(s.theirs.id)).toMatchObject({ role: 'editor', forPerson: { kind: 'user', id: s.partner.id, name: 'Robin' } })
			expect(byId.get(s.kidList.id)).toMatchObject({ role: 'guardian', forPerson: { kind: 'user', id: s.kid.id } })
			expect(byId.get(s.petList.id)).toMatchObject({ role: 'dependent-guardian', forPerson: { kind: 'dependent', id: s.pet.id } })

			const t = text(all)
			expect(t.indexOf('Your own lists:')).toBe(0)
			expect(t).toContain('Lists that are Robin’s, shared with you as an editor')
			expect(t).toContain('Lists that are Kit’s, your child')
			expect(t).toContain('Lists that are Biscuit’s, a dependent you manage')
			// Someone else's ideas list reads as theirs, with the real target.
			expect(t).toContain('Robin’s private ideas for Ash, not yours')
			expect(t).toContain('your private ideas for Ash')
			// The user's own lists come before every other person's.
			expect(t.indexOf(`#${s.mine.id} `)).toBeLessThan(t.indexOf('Lists that are'))
			expect(t.indexOf(`#${s.theirs.id} `)).toBeGreaterThan(t.indexOf('Lists that are Robin’s'))

			const others = await call(client, 'list_my_lists', { scope: 'others' })
			const otherData = others.structuredContent as {
				lists: Array<ListRow>
				editableFor: Array<{ person: { id: string }; role: string; listIds: Array<number> }>
			}
			expect(otherData.lists.some(r => r.role === 'owner')).toBe(false)
			expect(otherData.lists.map(r => r.id).sort()).toEqual([s.theirs.id, s.theirIdeas.id, s.kidList.id, s.petList.id].sort())
			expect(text(others)).not.toContain('Your own lists')
			const robin = otherData.editableFor.find(e => e.person.id === s.partner.id)
			expect(robin?.role).toBe('editor')
			expect(robin?.listIds.sort()).toEqual([s.theirs.id, s.theirIdeas.id].sort())

			const mineOnly = await call(client, 'list_my_lists', { scope: 'mine' })
			const mineData = mineOnly.structuredContent as { lists: Array<ListRow>; editableFor: Array<unknown> }
			expect(mineData.lists.every(r => r.role === 'owner')).toBe(true)
			expect(mineData.editableFor).toEqual([])
		} finally {
			await close()
		}
	})

	it('get_list names the owner, and someone else’s ideas are never "your" ideas', async () => {
		const s = await seed()
		const { client, close } = await connect(s.me.id)
		try {
			const theirs = await call(client, 'get_list', { list_id: s.theirIdeas.id })
			expect(theirs.isError).toBeFalsy()
			expect((theirs.structuredContent as { list: { role: string; owner: { name: string } } }).list).toMatchObject({
				role: 'editor',
				owner: { id: s.partner.id, name: 'Robin' },
				forPerson: { kind: 'user', id: s.partner.id },
			})
			expect(text(theirs)).toContain('Robin’s private gift ideas for Ash')
			expect(text(theirs)).toContain('they are not your ideas')
			expect(text(theirs)).not.toMatch(/your private gift ideas/u)

			const mine = await call(client, 'get_list', { list_id: s.myIdeas.id })
			expect(text(mine)).toContain('These are your private gift ideas for Ash')
			expect((mine.structuredContent as { list: { role: string } }).list.role).toBe('owner')

			const pet = await call(client, 'get_list', { list_id: s.petList.id })
			expect(text(pet)).toContain('Biscuit’s, a dependent you manage')
		} finally {
			await close()
		}
	})

	it('writes land on the list named, say whose it is, and refuse a mismatched list', async () => {
		const s = await seed()
		const { client, close } = await connect(s.me.id)
		try {
			const added = await call(client, 'add_item', { list_id: s.theirs.id, title: 'Wool socks' })
			expect(added.isError).toBeFalsy()
			expect(text(added)).toContain(`list #${s.theirs.id} "Robin Wishes" (Robin’s, shared with you as an editor)`)
			const addedItem = (added.structuredContent as { item: { id: number; listId: number }; list: { role: string } }).item
			expect(addedItem.listId).toBe(s.theirs.id)
			expect((added.structuredContent as { list: { role: string } }).list.role).toBe('editor')
			// Nothing leaked onto the user's own primary list.
			const onMine = await db.select({ id: items.id }).from(items).where(eq(items.listId, s.mine.id))
			expect(onMine.map(r => r.id)).toEqual([s.myItem.id])

			// An item id from their list with my list named: refused, unchanged.
			const wrongUpdate = await call(client, 'update_item', { item_id: s.theirItem.id, list_id: s.mine.id, title: 'Hijacked' })
			expect(errorCode(wrongUpdate)).toBe('list-mismatch')
			const wrongDelete = await call(client, 'delete_item', { item_id: s.theirItem.id, list_id: s.mine.id })
			expect(errorCode(wrongDelete)).toBe('list-mismatch')
			const wrongAvail = await call(client, 'set_item_availability', {
				item_id: s.theirItem.id,
				list_id: s.mine.id,
				availability: 'unavailable',
			})
			expect(errorCode(wrongAvail)).toBe('list-mismatch')
			const wrongMove = await call(client, 'move_items', {
				item_ids: [s.myItem.id, s.theirItem.id],
				from_list_id: s.mine.id,
				target_list_id: s.petList.id,
			})
			expect(errorCode(wrongMove)).toBe('list-mismatch')
			const untouched = await db.query.items.findFirst({ where: eq(items.id, s.theirItem.id) })
			expect(untouched).toMatchObject({ title: 'Teal scarf', listId: s.theirs.id, availability: 'available' })
			expect((await db.query.items.findFirst({ where: eq(items.id, s.myItem.id) }))?.listId).toBe(s.mine.id)
			// An id that does not exist reads the same as one on another list.
			expect(errorCode(await call(client, 'delete_item', { item_id: 999_999_999, list_id: s.mine.id }))).toBe('list-mismatch')

			const updated = await call(client, 'update_item', { item_id: s.theirItem.id, list_id: s.theirs.id, notes: 'Size M' })
			expect(updated.isError).toBeFalsy()
			expect(text(updated)).toContain('(Robin’s, shared with you as an editor)')
			// Without list_id the edit still works and still says whose list.
			const loose = await call(client, 'update_item', { item_id: s.myItem.id, notes: 'Gooseneck' })
			expect(text(loose)).toContain(`list #${s.mine.id} "Sam Wishes" (yours)`)

			const moved = await call(client, 'move_items', { item_ids: [addedItem.id], from_list_id: s.theirs.id, target_list_id: s.petList.id })
			expect(moved.isError).toBeFalsy()
			expect(text(moved)).toContain('(Robin’s, shared with you as an editor)')
			expect(text(moved)).toContain('(Biscuit’s, a dependent you manage)')

			const removed = await call(client, 'delete_item', { item_id: s.theirItem.id, list_id: s.theirs.id })
			expect(removed.isError).toBeFalsy()
			expect(text(removed)).toContain('Robin’s')
		} finally {
			await close()
		}
	})

	it('search stays on the user’s own lists unless asked, and names the owner when it widens', async () => {
		const s = await seed()
		const { client, close } = await connect(s.me.id)
		try {
			type Found = { items: Array<{ id: number; role: string; forPerson: { id: string } | null }>; totalMatches: number }
			const dflt = (await call(client, 'search_my_items', { query: 'teal' })).structuredContent as Found
			expect(dflt.items.map(i => i.id)).toEqual([s.myItem.id])
			expect(dflt.items[0]).toMatchObject({ role: 'owner', forPerson: null })

			const others = await call(client, 'search_my_items', { query: 'teal', scope: 'others' })
			const otherData = others.structuredContent as Found
			expect(otherData.items.map(i => i.id)).toEqual([s.theirItem.id])
			expect(otherData.items[0]).toMatchObject({ role: 'editor', forPerson: { id: s.partner.id } })
			expect(text(others)).toContain('Robin’s, shared with you as an editor')

			const all = (await call(client, 'search_my_items', { query: 'teal', scope: 'all' })).structuredContent as Found
			expect(all.items.map(i => i.id).sort()).toEqual([s.myItem.id, s.theirItem.id].sort())

			const idea = await call(client, 'search_my_items', { query: 'Robin idea', scope: 'others' })
			expect(text(idea)).toContain('Robin’s private gift idea for someone else')
			expect(text(idea)).not.toContain('your private gift idea')
		} finally {
			await close()
		}
	})

	it('someone else’s ideas for a person come back as shared, never as the user’s own', async () => {
		const s = await seed()
		const { client, close } = await connect(s.me.id)
		try {
			type Ideas = {
				myGiftIdeas: Array<{ listId: number; ideas: Array<{ id: number; source: string }> }>
				sharedGiftIdeas: Array<{ listId: number; owner: { id: string; name: string }; ideas: Array<{ id: number; source: string }> }>
			}
			for (const res of [
				await call(client, 'get_wishlist', { list_id: s.friendList.id }),
				await call(client, 'get_gift_context', { person_id: s.friend.id }),
			]) {
				expect(res.isError).toBeFalsy()
				const data = res.structuredContent as Ideas
				expect(data.myGiftIdeas.map(l => l.listId)).toEqual([s.myIdeas.id])
				expect(data.myGiftIdeas[0]?.ideas).toMatchObject([{ id: s.myIdea.id, source: 'my-private-idea' }])
				expect(data.sharedGiftIdeas).toMatchObject([
					{ listId: s.theirIdeas.id, owner: { id: s.partner.id, name: 'Robin' }, ideas: [{ id: s.theirIdea.id, source: 'shared-idea' }] },
				])
				const t = text(res)
				expect(t).toContain(`your own private gift ideas for Ash`)
				expect(t).toContain('Robin’s private gift ideas for Ash')
				expect(t).toContain('NOT your ideas')
				// The user's own block does not carry the other person's idea.
				const ownLine = t.split('\n').find(l => l.includes('your own private gift ideas')) ?? ''
				expect(ownLine).toContain('Sam idea: puzzle')
				expect(ownLine).not.toContain('Robin idea: mug')
			}
		} finally {
			await close()
		}
	})
})
