import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { getGroupsForListImpl } from '@/api/_groups-impl'
import { getItemsForListEditImpl } from '@/api/_items-extra-impl'
import { getMyListsImpl, type MyListRow } from '@/api/_lists-impl'
import { groupTypeEnumValues, lists, listTypeEnumValues, priorityEnumValues } from '@/db/schema'
import { loadArchiveBannerInfo } from '@/lib/archive-schedule-loader'

import type { ToolContext } from '../context'
import { toolError, toolOk } from '../errors'
import { lines, plural } from '../format'
import { describeList, listRoleSchema, type PersonRef, personRefSchema, whoseLabel } from '../list-ref'
import { defineTool } from '../server'
import { atDetail, detailInput, groupLine, itemLine, itemSchema, pageInput, pageLine, pageSchema, paginate, toItemShape } from '../shapes'

export const myListSchema = z.object({
	id: z.number(),
	name: z.string(),
	type: z.enum(listTypeEnumValues),
	isPrimary: z.boolean(),
	isPrivate: z.boolean(),
	isActive: z.boolean().describe('false means archived'),
	description: z.string().nullable(),
	itemCount: z.number(),
	role: listRoleSchema.describe('owner: mine. editor: someone shared it. guardian: my child’s. dependent-guardian: a dependent I manage.'),
	forPerson: personRefSchema.nullable().describe('Whose list this is when it is not my own. On a giftideas list: whose ideas they are.'),
	giftIdeasTarget: personRefSchema.nullable().describe('For giftideas lists: who the ideas are for'),
	editors: z.array(z.string()),
})

const editableForSchema = z.object({
	person: personRefSchema,
	role: listRoleSchema,
	listIds: z.array(z.number()),
})

type MyList = z.infer<typeof myListSchema>

const samePerson = (a: PersonRef | null, b: PersonRef | null): boolean => a?.kind === b?.kind && a?.id === b?.id

/** One line per list. `mine` picks the wording for a gift-ideas list. */
function listLine(r: MyList): string {
	const target = r.giftIdeasTarget?.name
	const ideas =
		r.type !== 'giftideas'
			? ''
			: r.role === 'owner'
				? `, your private ideas${target ? ` for ${target}` : ''}, not their list`
				: `, ${r.forPerson?.name ?? 'their'}’s private ideas${target ? ` for ${target}` : ''}, not yours and not ${target ?? 'that person'}’s list`
	const flags = [r.isPrimary ? 'primary' : '', r.isPrivate ? 'private' : '', r.isActive ? '' : 'archived'].filter(Boolean).join(', ')
	return `#${r.id} "${r.name}" (${r.type}${ideas}, ${plural(r.itemCount, 'item')}${flags ? `, ${flags}` : ''})`
}

/** Lists grouped under whose they are: the user's own first, then one block per other person. */
function groupedListLines(rows: Array<MyList>): Array<string> {
	const out: Array<string> = []
	const mine = rows.filter(r => r.role === 'owner')
	if (mine.length) out.push('Your own lists:', ...mine.map(listLine))
	const others = rows.filter(r => r.role !== 'owner')
	const seen: Array<MyList> = []
	for (const first of others) {
		if (seen.some(s => s.role === first.role && samePerson(s.forPerson, first.forPerson))) continue
		seen.push(first)
		const block = others.filter(r => r.role === first.role && samePerson(r.forPerson, first.forPerson))
		out.push(
			`Lists that are ${whoseLabel(first)} (${first.forPerson?.kind ?? 'user'} id ${first.forPerson?.id ?? 'unknown'}; not your own):`,
			...block.map(listLine)
		)
	}
	return out
}

export const groupSchema = z.object({
	id: z.number(),
	type: z.enum(groupTypeEnumValues).describe('or: pick one of these. order: buy in sequence.'),
	name: z.string().nullable(),
	priority: z.enum(priorityEnumValues),
	itemIds: z.array(z.number()),
})

const LIST_PAGE = 100

export const getListOutput = {
	list: z.object({
		id: z.number(),
		name: z.string(),
		type: z.enum(listTypeEnumValues),
		description: z.string().nullable(),
		isPrimary: z.boolean(),
		isPrivate: z.boolean(),
		isActive: z.boolean(),
		ownerId: z.string(),
		subjectDependentId: z.string().nullable(),
		role: listRoleSchema.describe('owner: the user’s own list. Anything else: someone else’s list the user can edit.'),
		owner: z.object({ id: z.string(), name: z.string().nullable() }),
		forPerson: personRefSchema.nullable().describe('Whose list this is when it is not the user’s own'),
		giftIdeasFor: personRefSchema
			.nullable()
			.describe('For giftideas lists: who the ideas are for. They did not ask for these items and cannot see this list.'),
	}),
	items: z.array(itemSchema),
	page: pageSchema,
	groups: z.array(groupSchema),
	reveal: z.object({
		applies: z.boolean(),
		eventDate: z.string().nullable(),
		effectiveArchiveDate: z.string().nullable().describe('When claimed gifts on this list are revealed to the recipient'),
		lastArchivedAt: z.string().nullable(),
	}),
}

function toListRow(
	row: MyListRow,
	role: z.infer<typeof listRoleSchema>,
	forPerson: z.infer<typeof personRefSchema> | null
): z.infer<typeof myListSchema> {
	const target = row.giftIdeasTarget
		? { kind: 'user' as const, id: row.giftIdeasTarget.id, name: row.giftIdeasTarget.name ?? row.giftIdeasTarget.email }
		: row.giftIdeasTargetDependent
			? { kind: 'dependent' as const, id: row.giftIdeasTargetDependent.id, name: row.giftIdeasTargetDependent.name }
			: null
	return {
		id: row.id,
		name: row.name,
		type: row.type,
		isPrimary: row.isPrimary,
		isPrivate: row.isPrivate,
		isActive: row.isActive,
		description: row.description,
		itemCount: row.itemCount,
		role,
		forPerson,
		giftIdeasTarget: target,
		editors: row.editors.map(e => e.name ?? e.email),
	}
}

export function registerListTools(server: McpServer, ctx: ToolContext): void {
	defineTool(server, ctx, {
		name: 'list_my_lists',
		title: 'My Lists',
		description:
			'Every list the user can edit, grouped by whose it is: their own (role owner), lists someone shared with them as an editor, and lists of children or dependents they manage. Use scope "others" to answer "whose lists can I edit?", and "mine" for only their own. Each list’s role and forPerson say whose it is; a list that is not role owner belongs to that other person. Owner view: never includes claims.',
		inputSchema: {
			scope: z
				.enum(['all', 'mine', 'others'])
				.optional()
				.describe('all (default). mine: only the user’s own lists. others: only other people’s lists the user can edit.'),
		},
		outputSchema: {
			lists: z.array(myListSchema),
			editableFor: z
				.array(editableForSchema)
				.describe('Each other person whose lists the user can edit, with the user’s role and the list ids'),
		},
		annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
		handler: async (args, { actor, dbx }) => {
			const scope = args.scope ?? 'all'
			const result = await getMyListsImpl(actor.userId, dbx)
			const allRows: Array<MyList> = [
				...[...result.public, ...result.private, ...result.giftIdeas].map(r => toListRow(r, 'owner', null)),
				...result.editable.map(r =>
					toListRow(
						r,
						'editor',
						r.subjectDependentId
							? { kind: 'dependent', id: r.subjectDependentId, name: r.subjectDependentName }
							: { kind: 'user', id: r.ownerId, name: r.ownerName ?? r.ownerEmail }
					)
				),
				...result.children.flatMap(c =>
					c.lists.map(r => toListRow(r, 'guardian', { kind: 'user', id: c.childId, name: c.childName ?? c.childEmail }))
				),
				...result.dependents.flatMap(d =>
					d.lists.map(r => toListRow(r, 'dependent-guardian', { kind: 'dependent', id: d.dependentId, name: d.dependentName }))
				),
			]
			const rows = allRows.filter(r => scope === 'all' || (scope === 'mine') === (r.role === 'owner'))
			const editableFor: Array<z.infer<typeof editableForSchema>> = []
			for (const r of rows) {
				if (r.role === 'owner' || !r.forPerson) continue
				const entry = editableFor.find(e => e.role === r.role && samePerson(e.person, r.forPerson))
				if (entry) entry.listIds.push(r.id)
				else editableFor.push({ person: r.forPerson, role: r.role, listIds: [r.id] })
			}
			const text = rows.length
				? lines(groupedListLines(rows))
				: scope === 'others'
					? 'You cannot edit anyone else’s lists.'
					: 'No lists yet.'
			return toolOk(text, { lists: rows, editableFor })
		},
	})

	defineTool(server, ctx, {
		name: 'get_list',
		title: 'Get List',
		description:
			'A list the user owns or can edit, with its items, item groups, and reveal schedule. The result says whose list it is (role, owner, forPerson): when role is not owner it is someone else’s list, so say so and never call it the user’s. Owner view: claims are never included, so never guess whether something was bought. A giftideas list holds its owner’s private ideas for someone else, not things that person asked for. Use get_wishlist to shop from other people’s lists.',
		inputSchema: {
			list_id: z.number().int().positive(),
			include_archived: z.boolean().optional().describe('Also return items already revealed/received (default false)'),
			...pageInput(LIST_PAGE),
			...detailInput,
		},
		outputSchema: getListOutput,
		annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
		handler: async ({ list_id: listId, include_archived: includeArchived, limit, offset, detail }, { actor, dbx, now }) => {
			const result = await getItemsForListEditImpl({
				userId: actor.userId,
				listId: String(listId),
				includeArchived: includeArchived ?? false,
				dbx,
			})
			if (result.kind === 'error') return toolError(result.reason)
			const header = await dbx.query.lists.findFirst({
				where: eq(lists.id, listId),
				columns: {
					id: true,
					name: true,
					type: true,
					description: true,
					isPrimary: true,
					isPrivate: true,
					isActive: true,
					ownerId: true,
					subjectDependentId: true,
				},
				with: {
					giftIdeasTarget: { columns: { id: true, name: true, email: true } },
					giftIdeasTargetDependent: { columns: { id: true, name: true } },
				},
			})
			if (!header) return toolError('not-found')
			const { giftIdeasTarget, giftIdeasTargetDependent, ...listHeader } = header
			const giftIdeasFor =
				header.type !== 'giftideas'
					? null
					: giftIdeasTarget
						? { kind: 'user' as const, id: giftIdeasTarget.id, name: giftIdeasTarget.name ?? giftIdeasTarget.email }
						: giftIdeasTargetDependent
							? { kind: 'dependent' as const, id: giftIdeasTargetDependent.id, name: giftIdeasTargetDependent.name }
							: null
			const [groups, archive, ref] = await Promise.all([
				getGroupsForListImpl({ listId }),
				loadArchiveBannerInfo(listId, dbx, now),
				describeList(actor.userId, listId, dbx),
			])
			if (!ref) return toolError('not-found')
			const mine = ref.role === 'owner'
			const ideasOwner = ref.forPerson?.name ?? ref.owner.name ?? 'someone else'

			const { rows, page } = paginate(result.items, { limit, offset }, LIST_PAGE)
			const items = rows.map(i => atDetail(toItemShape(i, i.commentCount), detail))
			const structured = {
				list: { ...listHeader, role: ref.role, owner: ref.owner, forPerson: ref.forPerson, giftIdeasFor },
				items,
				page,
				groups: groups.map(g => ({ id: g.id, type: g.type, name: g.name, priority: g.priority, itemIds: g.itemIds })),
				reveal: {
					applies: archive.applies,
					eventDate: archive.eventDate,
					effectiveArchiveDate: archive.effectiveArchiveDate,
					lastArchivedAt: archive.lastArchivedAt,
				},
			}
			const text = lines(
				[
					`List #${header.id} "${header.name}" (${whoseLabel(ref)}; ${header.type}${header.isPrimary ? ', primary' : ''}${header.isPrivate ? ', private' : ''}): ${plural(page.total, 'item')}, ${plural(groups.length, 'group')}.`,
					`Owner: ${mine ? 'you' : (ref.owner.name ?? 'someone else')} (user id ${ref.owner.id})${ref.forPerson?.kind === 'dependent' ? `; for ${ref.forPerson.name ?? 'a dependent'} (dependent id ${ref.forPerson.id})` : ''}.`,
					header.type === 'giftideas'
						? `These are ${mine ? 'your' : `${ideasOwner}’s`} private gift ideas${giftIdeasFor?.name ? ` for ${giftIdeasFor.name}` : ''}${mine ? '' : ', shared with you as an editor; they are not your ideas'}, not things ${giftIdeasFor?.name ?? 'they'} asked for. ${giftIdeasFor?.name ?? 'They'} cannot see this list.`
						: '',
					...items.map(itemLine),
					pageLine(page, 'items'),
					...structured.groups.map(groupLine),
					archive.applies && archive.effectiveArchiveDate
						? `Claimed gifts reveal to the recipient on ${archive.effectiveArchiveDate.slice(0, 10)}.`
						: '',
				].filter(Boolean)
			)
			return toolOk(text, structured)
		},
	})
}
