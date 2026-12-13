// tryAdvisoryLock against a real Postgres server. PGlite is one connection,
// and a session can always re-take its own advisory lock, so only real
// connections can show one holder excluding another.
//
// Local-only: `TEST_PG_URL=postgresql://postgres:password@localhost:54321/postgres pnpm test:pg`
// (the docker-compose postgres). Advisory locks need no tables, so this
// creates nothing on the server.

import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { Database } from '@/db'

import { tryAdvisoryLock } from '../advisory-lock'

const URL = process.env.TEST_PG_URL
const key = (name: string) => sql`hashtextextended(${`advisory-lock-test:${name}:${process.pid}`}, 0)`

let pool: Pool | null = null
let db: Database

async function heldAdvisoryLocks(): Promise<number> {
	const res = await db.execute<{ n: number }>(
		sql`select count(*)::int as n from pg_locks where locktype = 'advisory' and pid in (select pid from pg_stat_activity where datname = current_database())`
	)
	return res.rows[0].n
}

describe.skipIf(!URL)('tryAdvisoryLock on real connections', () => {
	beforeAll(() => {
		pool = new Pool({ connectionString: URL, max: 8 })
		db = drizzle(pool) as unknown as Database
	})

	afterAll(async () => {
		await pool?.end()
	})

	it('excludes a second holder until released, then lets it in', async () => {
		const first = await tryAdvisoryLock(db, key('exclusive'))
		expect(first).not.toBeNull()
		expect(await tryAdvisoryLock(db, key('exclusive'))).toBeNull()
		await first!.release()
		const second = await tryAdvisoryLock(db, key('exclusive'))
		expect(second).not.toBeNull()
		await second!.release()
	})

	it('does not block a different key', async () => {
		const a = await tryAdvisoryLock(db, key('a'))
		const b = await tryAdvisoryLock(db, key('b'))
		expect(a).not.toBeNull()
		expect(b).not.toBeNull()
		await a!.release()
		await b!.release()
	})

	it('leaves no lock behind when the pool spreads queries over many connections', async () => {
		const before = await heldAdvisoryLocks()
		for (let round = 0; round < 10; round++) {
			const lock = await tryAdvisoryLock(db, key(`spread-${round}`))
			// Keep several connections busy so later queries land elsewhere.
			await Promise.all(Array.from({ length: 6 }, () => db.execute(sql`select pg_sleep(0.01)`)))
			await lock!.release()
		}
		expect(await heldAdvisoryLocks()).toBe(before)
	})
})
