// "Whose list is this?" for the owner-side tools. A person edits their own
// lists, lists shared with them, their children's and their dependents', all
// through the same tools, so every result that touches a list says which of
// those it is. This file only labels: permission stays with the impls.

import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'

import type { SchemaDatabase } from '@/db'
import { dependentGuardianships, guardianships, items, lists, listTypeEnumValues } from '@/db/schema'

export const listRoleSchema = z.enum(['owner', 'editor', 'guardian', 'dependent-guardian'])
export type ListRole = z.infer<typeof listRoleSchema>

export const personRefSchema = z.object({ kind: z.enum(['user', 'dependent']), id: z.string(), name: z.string().nullable() })
export type PersonRef = z.infer<typeof personRefSchema>

export const listRefSchema = z.object({
	id: z.number(),
	name: z.string(),
	type: z.enum(listTypeEnumValues),
	role: listRoleSchema.describe(
		'owner: the user’s own list. editor: someone else’s list, shared with the user. guardian: their child’s. dependent-guardian: a dependent they manage.'
	),
	owner: z.object({ id: z.string(), name: z.string().nullable() }).describe('The account the list belongs to'),
	forPerson: personRefSchema
		.nullable()
		.describe('Whose gifts this list is for when it is not the user’s own; null on the user’s own lists'),
})
export type ListRef = z.infer<typeof listRefSchema>

/**
 * Labels a list for the actor. Does not check access: call it for a list an
 * impl has already let the actor read or change.
 */
export async function describeList(userId: string, listId: number, dbx: SchemaDatabase): Promise<ListRef | null> {
	const list = await dbx.query.lists.findFirst({
		where: eq(lists.id, listId),
		columns: { id: true, name: true, type: true, ownerId: true, subjectDependentId: true },
		with: {
			owner: { columns: { id: true, name: true, email: true } },
			subjectDependent: { columns: { id: true, name: true } },
		},
	})
	if (!list) return null
	const owner = { id: list.owner.id, name: list.owner.name ?? list.owner.email }
	const base = { id: list.id, name: list.name, type: list.type, owner }

	if (list.subjectDependentId) {
		const guard = await dbx.query.dependentGuardianships.findFirst({
			where: and(eq(dependentGuardianships.guardianUserId, userId), eq(dependentGuardianships.dependentId, list.subjectDependentId)),
			columns: { dependentId: true },
		})
		const forPerson: PersonRef = { kind: 'dependent', id: list.subjectDependentId, name: list.subjectDependent?.name ?? null }
		return { ...base, role: guard ? 'dependent-guardian' : 'editor', forPerson }
	}
	if (list.ownerId === userId) return { ...base, role: 'owner', forPerson: null }
	const guardian = await dbx.query.guardianships.findFirst({
		where: and(eq(guardianships.parentUserId, userId), eq(guardianships.childUserId, list.ownerId)),
		columns: { childUserId: true },
	})
	return { ...base, role: guardian ? 'guardian' : 'editor', forPerson: { kind: 'user', id: owner.id, name: owner.name } }
}

/** "yours", "Madison’s, shared with you as an editor", ... */
export function whoseLabel(ref: { role: ListRole; forPerson: PersonRef | null }): string {
	const name = ref.forPerson?.name ?? 'someone'
	if (ref.role === 'owner') return 'yours'
	if (ref.role === 'editor') return `${name}’s, shared with you as an editor`
	if (ref.role === 'guardian') return `${name}’s, your child`
	return `${name}’s, a dependent you manage`
}

/** `list #12 "Wishes" (yours)` */
export function listLabel(ref: ListRef): string {
	return `list #${ref.id} "${ref.name}" (${whoseLabel(ref)})`
}

/** The same, for a list that could not be loaded (should not happen after a successful write). */
export function listLabelOr(ref: ListRef | null, listId: number): string {
	return ref ? listLabel(ref) : `list #${listId}`
}

/**
 * True when any of the items is not on the list. An item that does not
 * exist counts as "not on it", so the answer never says whether an id the
 * actor cannot see is real.
 */
export async function itemsOffList(itemIds: Array<number>, listId: number, dbx: SchemaDatabase): Promise<boolean> {
	const unique = [...new Set(itemIds)]
	const rows = await dbx
		.select({ id: items.id })
		.from(items)
		.where(and(inArray(items.id, unique), eq(items.listId, listId)))
	return rows.length !== unique.length
}
