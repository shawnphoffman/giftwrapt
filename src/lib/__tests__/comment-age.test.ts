import { describe, expect, it } from 'vitest'

import { splitOlderComments } from '../comment-age'

const NOW = new Date('2026-12-14T12:00:00Z')
const at = (iso: string) => ({ createdAt: new Date(iso) })

describe('splitOlderComments', () => {
	it('splits a thread at six months before now', () => {
		const old = at('2024-11-22T10:00:00Z')
		const borderlineOld = at('2026-06-14T11:59:59Z')
		const borderlineRecent = at('2026-06-14T12:00:00Z')
		const fresh = at('2026-11-27T09:00:00Z')

		const { older, recent } = splitOlderComments([old, borderlineOld, borderlineRecent, fresh], NOW)

		expect(older).toEqual([old, borderlineOld])
		expect(recent).toEqual([borderlineRecent, fresh])
	})

	it('puts every comment in older when the whole thread is old', () => {
		const comments = [at('2024-01-01T00:00:00Z'), at('2025-01-01T00:00:00Z')]
		expect(splitOlderComments(comments, NOW)).toEqual({ older: comments, recent: [] })
	})

	it('keeps a fully recent thread intact', () => {
		const comments = [at('2026-12-01T00:00:00Z'), at('2026-12-13T00:00:00Z')]
		expect(splitOlderComments(comments, NOW)).toEqual({ older: [], recent: comments })
	})

	it('accepts createdAt as an ISO string', () => {
		const { older, recent } = splitOlderComments([{ createdAt: '2025-01-01T00:00:00Z' }, { createdAt: '2026-12-01T00:00:00Z' }], NOW)
		expect(older).toHaveLength(1)
		expect(recent).toHaveLength(1)
	})

	it('clamps to the last day of a shorter month', () => {
		// Six months before Aug 31 is Feb 28, not Mar 3.
		const now = new Date('2026-08-31T12:00:00Z')
		const { older, recent } = splitOlderComments([at('2026-02-27T12:00:00Z'), at('2026-03-01T12:00:00Z')], now)
		expect(older).toHaveLength(1)
		expect(recent).toHaveLength(1)
	})
})
