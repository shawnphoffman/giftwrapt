import { describe, expect, it } from 'vitest'

import { isUserBanned } from '../user-ban'

describe('isUserBanned', () => {
	it('is false for an account that was never banned', () => {
		expect(isUserBanned({ banned: false })).toBe(false)
		expect(isUserBanned({ banned: null })).toBe(false)
	})

	it('is true for a banned account', () => {
		expect(isUserBanned({ banned: true })).toBe(true)
	})
})
