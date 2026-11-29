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

import { eq, type SQL } from 'drizzle-orm'

import { users } from '@/db/schema'

type BanColumns = Pick<typeof users, 'banned'>

// Pass the relational-query alias (`where: us => notBanned(us)`) inside a
// `db.query.users` callback; the default is the plain `users` table.
export function notBanned(u: BanColumns = users): SQL {
	return eq(u.banned, false)
}
