// The one rule for "is this account a person other people can see and pick".
//
// A banned account ("Disable User Login" in admin) is gone for everyone
// else: it leaves the people feeds, every person picker, and its own lists
// stop opening for other people. Any query that lists people for a
// non-admin reader adds `notBanned()` to its `where`. Admin screens still
// list banned accounts.
//
// The SQL twin of `isUserBanned` in user-ban.ts: a ban lasts until an admin
// lifts it. Keep the two in step.

import { and, eq, type SQL } from 'drizzle-orm'

import type { SchemaDatabase } from '@/db'
import { userRelationships, users } from '@/db/schema'

type BanColumns = Pick<typeof users, 'banned'>

// Pass the relational-query alias (`where: us => notBanned(us)`) inside a
// `db.query.users` callback; the default is the plain `users` table.
export function notBanned(u: BanColumns = users): SQL {
	return eq(u.banned, false)
}

// "Who can this viewer see": a person who has set the viewer to `none` is
// gone for that viewer. The home feed has always worked this way; every
// person picker (co-gifter, partner, editor, mentions, gift-ideas recipient)
// follows the same rule, and the writes behind them refuse the same people.
// Per-direction: the viewer setting someone else to `none` hides nothing
// from the viewer.
export async function ownersHidingFrom(viewerId: string, dbx: SchemaDatabase): Promise<Array<string>> {
	const rows = await dbx
		.select({ ownerUserId: userRelationships.ownerUserId })
		.from(userRelationships)
		.where(and(eq(userRelationships.viewerUserId, viewerId), eq(userRelationships.accessLevel, 'none')))
	return rows.map(r => r.ownerUserId)
}

// True when `ownerId` has set `viewerId` to `none`.
export async function hasShutOut(ownerId: string, viewerId: string, dbx: SchemaDatabase): Promise<boolean> {
	const row = await dbx.query.userRelationships.findFirst({
		where: and(
			eq(userRelationships.ownerUserId, ownerId),
			eq(userRelationships.viewerUserId, viewerId),
			eq(userRelationships.accessLevel, 'none')
		),
		columns: { ownerUserId: true },
	})
	return !!row
}
