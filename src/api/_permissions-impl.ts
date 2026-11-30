// Server-only relationship/permission implementations.

import { and, asc, eq, inArray } from 'drizzle-orm'

import { db, type SchemaDatabase } from '@/db'
import type { BirthMonth } from '@/db/schema'
import { accessLevelEnumValues, guardianships, listEditors, userRelationships, users } from '@/db/schema'
import type { AccessLevel } from '@/db/schema/enums'
import { notBanned, ownersHidingFrom } from '@/lib/people'

export type RelationshipRow = {
	id: string
	email: string
	name: string | null
	image: string | null
	accessLevel: AccessLevel
	canEdit: boolean
	// True iff the target user is in `guardianships` or `users.partnerId` for
	// the current user, in which case `restricted` cannot be set on the
	// relationship (see role rules in logic.md).
	cannotBeRestricted: boolean
	// True iff the target user is a guardian (parent) of the current user. A
	// child must not be able to change permissions toward their own guardian
	// in either direction - the guardian's full access is a fixed grant, not
	// something the child manages. The settings UI locks the whole row.
	isGuardian: boolean
}

// Guardians (parents) of `childUserId`. Returns the subset of `candidateIds`
// that are guardians of the child; omit `candidateIds` to get all of them.
// Used both to flag rows for the settings UI and to reject child-initiated
// writes against a guardian in the upsert paths below.
async function getGuardianIdsOf(dbx: SchemaDatabase, childUserId: string, candidateIds?: ReadonlyArray<string>): Promise<Set<string>> {
	if (candidateIds && candidateIds.length === 0) return new Set()
	const ids = candidateIds as Array<string> | undefined
	const rows = await dbx.query.guardianships.findMany({
		where:
			ids && ids.length > 0
				? and(eq(guardianships.childUserId, childUserId), inArray(guardianships.parentUserId, ids))
				: eq(guardianships.childUserId, childUserId),
		columns: { parentUserId: true },
	})
	return new Set(rows.map(r => r.parentUserId))
}

async function getCannotBeRestrictedSet(dbx: SchemaDatabase, currentUserId: string, otherIds: ReadonlyArray<string>): Promise<Set<string>> {
	const out = new Set<string>()
	if (otherIds.length === 0) return out
	const ids = otherIds as Array<string>

	// Partner: symmetric. If X.partnerId === Y or Y.partnerId === X, neither
	// direction of the relationship can be 'restricted'.
	const me = await dbx.query.users.findFirst({
		where: eq(users.id, currentUserId),
		columns: { partnerId: true },
	})
	if (me?.partnerId && ids.includes(me.partnerId)) out.add(me.partnerId)
	const partneredBack = await dbx.query.users.findMany({
		where: inArray(users.id, ids),
		columns: { id: true, partnerId: true },
	})
	for (const u of partneredBack) {
		if (u.partnerId === currentUserId) out.add(u.id)
	}

	// Guardianship: any guardian/child pair must always be 'view' on both
	// directions. Cover both orientations of the pair.
	const asParent = await dbx.query.guardianships.findMany({
		where: and(eq(guardianships.parentUserId, currentUserId), inArray(guardianships.childUserId, ids)),
		columns: { childUserId: true },
	})
	for (const row of asParent) out.add(row.childUserId)
	const asChild = await dbx.query.guardianships.findMany({
		where: and(eq(guardianships.childUserId, currentUserId), inArray(guardianships.parentUserId, ids)),
		columns: { parentUserId: true },
	})
	for (const row of asChild) out.add(row.parentUserId)

	return out
}

// The admin Edit User dialog passes `forAdmin` so an admin still sees every
// row: banned people, and pairs that have set each other to `none`. The
// settings page never does.
type PeopleListOptions = { forAdmin?: boolean }

// Once two people have set each other to `none` there is nothing left for
// either to manage, so the row leaves both settings pages and only an admin
// can change it. One-sided `none` stays visible: the person who was shut out
// can still answer in kind, and the person who did it can undo it. Partner
// and guardian pairs never hide (access ignores `none` between them).
async function mutualNoneIds(dbx: SchemaDatabase, userId: string, skip: ReadonlySet<string>): Promise<Set<string>> {
	const [hidingFromMe, iShutOut] = await Promise.all([
		ownersHidingFrom(userId, dbx),
		dbx
			.select({ viewerUserId: userRelationships.viewerUserId })
			.from(userRelationships)
			.where(and(eq(userRelationships.ownerUserId, userId), eq(userRelationships.accessLevel, 'none'))),
	])
	const mine = new Set(iShutOut.map(r => r.viewerUserId))
	return new Set(hidingFromMe.filter(id => mine.has(id) && !skip.has(id)))
}

export async function getUsersWithRelationshipsImpl(
	currentUserId: string,
	dbx: SchemaDatabase = db,
	opts: PeopleListOptions = {}
): Promise<Array<RelationshipRow>> {
	const [allUsers, relationships] = await Promise.all([
		dbx.query.users.findMany({
			where: (us, { and: a, ne }) => a(ne(us.id, currentUserId), opts.forAdmin ? undefined : notBanned(us)),
			orderBy: [asc(users.name), asc(users.email)],
		}),
		dbx.query.userRelationships.findMany({
			where: (rel, ops) => ops.eq(rel.ownerUserId, currentUserId),
		}),
	])

	const map = new Map(relationships.map(rel => [rel.viewerUserId, rel]))
	const userIds = allUsers.map(u => u.id)
	const [cannotBeRestricted, myGuardians] = await Promise.all([
		getCannotBeRestrictedSet(dbx, currentUserId, userIds),
		getGuardianIdsOf(dbx, currentUserId, userIds),
	])

	const hiddenIds = opts.forAdmin ? new Set<string>() : await mutualNoneIds(dbx, currentUserId, cannotBeRestricted)

	return allUsers
		.filter(user => !hiddenIds.has(user.id))
		.map(user => {
			const r = map.get(user.id)
			return {
				id: user.id,
				email: user.email,
				name: user.name,
				image: user.image,
				accessLevel: r?.accessLevel ?? 'view',
				canEdit: r?.canEdit ?? false,
				cannotBeRestricted: cannotBeRestricted.has(user.id),
				isGuardian: myGuardians.has(user.id),
			}
		})
}

export async function getOwnersWithRelationshipsForMeImpl(
	currentUserId: string,
	dbx: SchemaDatabase = db,
	opts: PeopleListOptions = {}
): Promise<Array<RelationshipRow>> {
	const [allUsers, relationships] = await Promise.all([
		dbx.query.users.findMany({
			where: (us, { and: a, ne }) => a(ne(us.id, currentUserId), opts.forAdmin ? undefined : notBanned(us)),
			orderBy: [asc(users.name), asc(users.email)],
		}),
		dbx.query.userRelationships.findMany({
			where: (rel, ops) => ops.eq(rel.viewerUserId, currentUserId),
		}),
	])

	const map = new Map(relationships.map(rel => [rel.ownerUserId, rel]))
	const userIds = allUsers.map(u => u.id)
	const [cannotBeRestricted, myGuardians] = await Promise.all([
		getCannotBeRestrictedSet(dbx, currentUserId, userIds),
		getGuardianIdsOf(dbx, currentUserId, userIds),
	])

	const hiddenIds = opts.forAdmin ? new Set<string>() : await mutualNoneIds(dbx, currentUserId, cannotBeRestricted)

	return allUsers
		.filter(user => !hiddenIds.has(user.id))
		.map(user => {
			const r = map.get(user.id)
			return {
				id: user.id,
				email: user.email,
				name: user.name,
				image: user.image,
				accessLevel: r?.accessLevel ?? 'view',
				canEdit: r?.canEdit ?? false,
				cannotBeRestricted: cannotBeRestricted.has(user.id),
				isGuardian: myGuardians.has(user.id),
			}
		})
}

// "My people" - the consolidated directory used by mobile/MCP clients
// to populate person pickers and resolve names like "Jason" to user
// IDs without making three round-trips. Returns every other user with
// computed flags for the four pairwise visibility/edit dimensions plus
// partner status.
//
// Defaults (no userRelationships row) match the rest of the app: open
// by default for canView, closed for canEdit. Consumers filter to
// `canIViewTheirList` to get the gift-shopping universe; to `isPartner`
// for the partner picker; etc.
export type MyPersonRow = {
	id: string
	email: string
	name: string | null
	image: string | null
	birthMonth: BirthMonth | null
	birthDay: number | null
	birthYear: number | null
	// Primary classification, prioritized partner > owner > viewer > none.
	// "owner" means I can view their list (they're a gift target for me).
	// "viewer" means they can view my list (I'm a gift target for them).
	relationship: 'partner' | 'owner' | 'viewer' | 'none'
	isPartner: boolean
	canIViewTheirList: boolean
	canIEditTheirList: boolean
	canTheyViewMyList: boolean
	canTheyEditMyList: boolean
	// New per-direction restricted flags, added alongside the
	// canView/canEdit dimensions so mobile clients can surface the same
	// state the web settings page exposes.
	myAccessToTheirList: AccessLevel
	theirAccessToMyList: AccessLevel
}

// `dbx` accepts either the singleton `db` or a transaction handle so
// integration tests can run inside `withRollback` without deadlocking
// against the open savepoint (pglite is single-connection). Production
// callers pass the imported singleton.
export async function getMyPeopleImpl(dbx: SchemaDatabase, currentUserId: string): Promise<Array<MyPersonRow>> {
	const me = await dbx.query.users.findFirst({
		where: (us, ops) => ops.eq(us.id, currentUserId),
		columns: { partnerId: true },
	})
	const myPartnerId = me?.partnerId ?? null

	const allUsers = await dbx.query.users.findMany({
		where: (us, { and: a, ne }) => a(ne(us.id, currentUserId), notBanned(us)),
		orderBy: [asc(users.name), asc(users.email)],
	})

	// Rows where I'm the owner -> their access to MY list.
	const asViewerRels = await dbx.query.userRelationships.findMany({
		where: (rel, ops) => ops.eq(rel.ownerUserId, currentUserId),
	})
	const viewerMap = new Map(asViewerRels.map(rel => [rel.viewerUserId, rel]))

	// Rows where I'm the viewer -> my access to THEIR list.
	const asOwnerRels = await dbx.query.userRelationships.findMany({
		where: (rel, ops) => ops.eq(rel.viewerUserId, currentUserId),
	})
	const ownerMap = new Map(asOwnerRels.map(rel => [rel.ownerUserId, rel]))

	return allUsers.map(user => {
		const asViewer = viewerMap.get(user.id)
		const asOwner = ownerMap.get(user.id)
		const theirAccessToMyList = asViewer?.accessLevel ?? 'view'
		const myAccessToTheirList = asOwner?.accessLevel ?? 'view'
		const canTheyViewMyList = theirAccessToMyList !== 'none'
		const canTheyEditMyList = asViewer?.canEdit ?? false
		const canIViewTheirList = myAccessToTheirList !== 'none'
		const canIEditTheirList = asOwner?.canEdit ?? false
		const isPartner = user.id === myPartnerId

		let relationship: 'partner' | 'owner' | 'viewer' | 'none' = 'none'
		if (isPartner) relationship = 'partner'
		else if (canIViewTheirList) relationship = 'owner'
		else if (canTheyViewMyList) relationship = 'viewer'

		return {
			id: user.id,
			email: user.email,
			name: user.name,
			image: user.image,
			birthMonth: user.birthMonth,
			birthDay: user.birthDay,
			birthYear: user.birthYear,
			relationship,
			isPartner,
			canIViewTheirList,
			canIEditTheirList,
			canTheyViewMyList,
			canTheyEditMyList,
			myAccessToTheirList,
			theirAccessToMyList,
		}
	})
}

export type UpsertUserRelationshipsInput = {
	relationships: Array<{
		viewerUserId: string
		accessLevel: AccessLevel
		canEdit: boolean
	}>
}

export type UpsertUserRelationshipsResult =
	| { success: true }
	| { success: false; reason: 'restricted-not-allowed'; viewerUserIds: Array<string> }
	| { success: false; reason: 'guardian-not-allowed'; viewerUserIds: Array<string> }
	| { success: false; reason: 'managed-by-admin'; viewerUserIds: Array<string> }

export async function upsertUserRelationshipsImpl(args: {
	ownerUserId: string
	input: UpsertUserRelationshipsInput
	// `dbx` accepts either the singleton `db` or a transaction handle so
	// integration tests can run inside `withRollback` without deadlocking
	// against the open savepoint (pglite is single-connection). Production
	// callers omit it and get the singleton.
	dbx?: SchemaDatabase
	// When the actor is an admin acting on behalf of `ownerUserId` (not the
	// owner themselves), skip the actor-only guardian guard below. The guard
	// exists to stop a CHILD from editing permissions toward their own
	// guardian; an admin editing a child legitimately submits every row,
	// guardians included. The restricted-on-guardian/partner invariant still
	// applies - that's a data-integrity rule, not an actor permission.
	actingAsAdmin?: boolean
}): Promise<UpsertUserRelationshipsResult> {
	const { ownerUserId, input, dbx = db, actingAsAdmin = false } = args

	// A child cannot change permissions toward their own guardian. Reject any
	// row whose viewer is a guardian of the owner before touching the DB.
	// Bypassed for admins (see `actingAsAdmin`).
	if (!actingAsAdmin) {
		const guardianViewers = await getGuardianIdsOf(
			dbx,
			ownerUserId,
			input.relationships.map(r => r.viewerUserId)
		)
		if (guardianViewers.size > 0) {
			return { success: false, reason: 'guardian-not-allowed', viewerUserIds: [...guardianViewers] }
		}
	}

	// A pair that has set each other to `none` is managed by an admin (see
	// `mutualNoneIds`). Resending the row unchanged is fine, so a settings page
	// loaded before the row disappeared still saves.
	if (!actingAsAdmin) {
		const changing = input.relationships.filter(r => r.accessLevel !== 'none').map(r => r.viewerUserId)
		if (changing.length > 0) {
			const exempt = await getCannotBeRestrictedSet(dbx, ownerUserId, changing)
			const locked = await mutualNoneIds(dbx, ownerUserId, exempt)
			const offenders = changing.filter(id => locked.has(id))
			if (offenders.length > 0) return { success: false, reason: 'managed-by-admin', viewerUserIds: offenders }
		}
	}

	// Reject restricted on partner/guardian pairs in either direction.
	const restrictedTargets = input.relationships.filter(r => r.accessLevel === 'restricted').map(r => r.viewerUserId)
	if (restrictedTargets.length > 0) {
		const blocked = await getCannotBeRestrictedSet(dbx, ownerUserId, restrictedTargets)
		const offenders = restrictedTargets.filter(id => blocked.has(id))
		if (offenders.length > 0) {
			return { success: false, reason: 'restricted-not-allowed', viewerUserIds: offenders }
		}
	}

	await dbx.transaction(async tx => {
		for (const rel of input.relationships) {
			// Restricted suppresses canEdit. Persist canEdit=false alongside it
			// so a future read never observes the conflicting (restricted,
			// canEdit=true) state.
			const canEdit = rel.accessLevel === 'restricted' ? false : rel.canEdit
			await tx
				.insert(userRelationships)
				.values({
					ownerUserId,
					viewerUserId: rel.viewerUserId,
					accessLevel: rel.accessLevel,
					canEdit,
				})
				.onConflictDoUpdate({
					target: [userRelationships.ownerUserId, userRelationships.viewerUserId],
					set: { accessLevel: rel.accessLevel, canEdit },
				})

			// Restricted is mutually exclusive with list-level editor grants.
			// Drop any existing rows so the restricted relationship "wins" the
			// conflict immediately, in the same transaction as the upsert.
			if (rel.accessLevel === 'restricted') {
				await tx.delete(listEditors).where(and(eq(listEditors.ownerId, ownerUserId), eq(listEditors.userId, rel.viewerUserId)))
			}
		}
	})

	return { success: true }
}

const ACCESS_RANK: Record<AccessLevel, number> = { none: 0, restricted: 1, view: 2 }

export type UpsertViewerRelationshipsInput = {
	relationships: Array<{
		ownerUserId: string
		accessLevel: AccessLevel
	}>
}

export type UpsertViewerRelationshipsResult =
	| { success: true }
	| { success: false; reason: 'restricted-not-allowed'; ownerUserIds: Array<string> }
	| { success: false; reason: 'guardian-not-allowed'; ownerUserIds: Array<string> }
	| { success: false; reason: 'cannot-raise-own-access'; ownerUserIds: Array<string> }

export async function upsertViewerRelationshipsImpl(args: {
	viewerUserId: string
	input: UpsertViewerRelationshipsInput
	dbx?: SchemaDatabase
	// See `upsertUserRelationshipsImpl`. Admins editing a user submit every
	// row, so the actor-only guardian guard is skipped for them; the
	// restricted-on-guardian/partner invariant still applies.
	actingAsAdmin?: boolean
}): Promise<UpsertViewerRelationshipsResult> {
	const { viewerUserId, input, dbx = db, actingAsAdmin = false } = args

	// A child cannot change permissions toward their own guardian. Reject any
	// row whose owner is a guardian of the viewer before touching the DB.
	// Bypassed for admins (see `actingAsAdmin`).
	if (!actingAsAdmin) {
		const guardianOwners = await getGuardianIdsOf(
			dbx,
			viewerUserId,
			input.relationships.map(r => r.ownerUserId)
		)
		if (guardianOwners.size > 0) {
			return { success: false, reason: 'guardian-not-allowed', ownerUserIds: [...guardianOwners] }
		}
	}

	// A viewer may lower the access an owner gives them (opt out of someone's
	// lists) but never raise it: otherwise anyone set to `none` or `restricted`
	// could call this and let themselves back in. No row means the default,
	// `view`. Only an admin, or the owner through their own upsert, can raise it.
	if (!actingAsAdmin && input.relationships.length > 0) {
		const existing = await dbx
			.select({ ownerUserId: userRelationships.ownerUserId, accessLevel: userRelationships.accessLevel })
			.from(userRelationships)
			.where(
				and(
					eq(userRelationships.viewerUserId, viewerUserId),
					inArray(
						userRelationships.ownerUserId,
						input.relationships.map(r => r.ownerUserId)
					)
				)
			)
		const current = new Map(existing.map(r => [r.ownerUserId, r.accessLevel]))
		const offenders = input.relationships
			.filter(r => ACCESS_RANK[r.accessLevel] > ACCESS_RANK[current.get(r.ownerUserId) ?? 'view'])
			.map(r => r.ownerUserId)
		if (offenders.length > 0) return { success: false, reason: 'cannot-raise-own-access', ownerUserIds: offenders }
	}

	const restrictedTargets = input.relationships.filter(r => r.accessLevel === 'restricted').map(r => r.ownerUserId)
	if (restrictedTargets.length > 0) {
		const blocked = await getCannotBeRestrictedSet(dbx, viewerUserId, restrictedTargets)
		const offenders = restrictedTargets.filter(id => blocked.has(id))
		if (offenders.length > 0) {
			return { success: false, reason: 'restricted-not-allowed', ownerUserIds: offenders }
		}
	}

	await dbx.transaction(async tx => {
		for (const rel of input.relationships) {
			await tx
				.insert(userRelationships)
				.values({
					ownerUserId: rel.ownerUserId,
					viewerUserId,
					accessLevel: rel.accessLevel,
				})
				.onConflictDoUpdate({
					target: [userRelationships.ownerUserId, userRelationships.viewerUserId],
					set: { accessLevel: rel.accessLevel },
				})

			if (rel.accessLevel === 'restricted') {
				await tx.delete(listEditors).where(and(eq(listEditors.ownerId, rel.ownerUserId), eq(listEditors.userId, viewerUserId)))
			}
		}
	})

	return { success: true }
}

// Re-export so other modules can import the canonical enum values list.
export { accessLevelEnumValues }
