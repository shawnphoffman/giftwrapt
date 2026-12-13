import { type SQL, sql } from 'drizzle-orm'

import type { Database } from '@/db'

export type AdvisoryLock = {
	// Releases the lock. Safe to call once, from a `finally`.
	release: () => Promise<void>
}

// Tries to take the advisory lock for `lockKey` (a bigint SQL fragment)
// without waiting. Returns null when another holder has it.
//
// The lock is transaction-scoped (`pg_try_advisory_xact_lock`) and held by
// a transaction that stays open on its own connection until `release()`.
// A session-level lock (`pg_try_advisory_lock` + `pg_advisory_unlock`) is
// not safe here: the pool, and a transaction-mode pooler such as Supavisor
// or pgbouncer in front of it, may run the unlock on a different backend
// than the lock, which leaves the lock held and logs "you don't own a lock
// of type ExclusiveLock". An open transaction pins one backend in every
// pooling mode, and Postgres drops the lock when it ends, however it ends.
//
// The caller's own queries keep using `db` and so run outside the holding
// transaction, which only ever runs the one lock statement.
export async function tryAdvisoryLock(db: Database, lockKey: SQL): Promise<AdvisoryLock | null> {
	let finish!: () => void
	const finished = new Promise<void>(resolve => {
		finish = resolve
	})
	let settle!: (acquired: boolean) => void
	let fail!: (err: unknown) => void
	const outcome = new Promise<boolean>((resolve, reject) => {
		settle = resolve
		fail = reject
	})

	const holder = db.transaction(async tx => {
		const res = await tx.execute<{ acquired: boolean }>(sql`select pg_try_advisory_xact_lock(${lockKey}) as acquired`)
		const acquired = res.rows[0]?.acquired === true
		settle(acquired)
		if (acquired) await finished
	})
	// Covers a failure to begin or to run the lock statement. A failure
	// after `settle` (the commit) is a no-op here and handled in release().
	holder.catch(fail)

	if (!(await outcome)) {
		await holder
		return null
	}
	return {
		release: async () => {
			finish()
			// The transaction is over whether or not the commit succeeded,
			// so the lock is gone either way.
			await holder.catch(() => undefined)
		},
	}
}
