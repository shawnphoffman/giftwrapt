import { describe, expect, it } from 'vitest'

import type { GroupSummary } from '@/api/lists'
import { makeGift, makeItemWithGifts } from '@/components/items/_stories/fixtures'
import { computeGroupLocks, pickOneLockedItemIds } from '@/lib/group-locks'

function group(overrides: Partial<GroupSummary> & { id: number }): GroupSummary {
	return { type: 'or', name: null, priority: 'normal', sortOrder: null, categoryId: null, ...overrides }
}

describe('computeGroupLocks', () => {
	it('locks nothing in a pick-one group with no claims', () => {
		const a = makeItemWithGifts({ id: 1, groupId: 10 })
		const b = makeItemWithGifts({ id: 2, groupId: 10 })
		expect(computeGroupLocks('or', [a, b]).size).toBe(0)
	})

	it('locks the unclaimed members of a pick-one group once one is claimed', () => {
		const claimed = makeItemWithGifts({ id: 1, groupId: 10, gifts: [makeGift()] })
		const b = makeItemWithGifts({ id: 2, groupId: 10 })
		const c = makeItemWithGifts({ id: 3, groupId: 10 })
		const locks = computeGroupLocks('or', [claimed, b, c])
		expect(locks.get(1)).toBeUndefined()
		expect(locks.get(2)).toBe('or')
		expect(locks.get(3)).toBe('or')
	})

	it('locks every in-order member after the first one with units left', () => {
		const full = makeItemWithGifts({ id: 1, groupId: 11, gifts: [makeGift()] })
		const partial = makeItemWithGifts({ id: 2, groupId: 11, quantity: 2, gifts: [makeGift({ quantity: 1 })] })
		const later = makeItemWithGifts({ id: 3, groupId: 11 })
		const locks = computeGroupLocks('order', [full, partial, later])
		expect(locks.get(1)).toBeUndefined()
		expect(locks.get(2)).toBeUndefined()
		expect(locks.get(3)).toBe('order')
	})
})

describe('pickOneLockedItemIds', () => {
	it('names the unclaimed members of claimed pick-one groups only', () => {
		const loose = makeItemWithGifts({ id: 1 })
		const picked = makeItemWithGifts({ id: 2, groupId: 10, gifts: [makeGift()] })
		const lockedA = makeItemWithGifts({ id: 3, groupId: 10 })
		const lockedB = makeItemWithGifts({ id: 4, groupId: 10 })
		const openA = makeItemWithGifts({ id: 5, groupId: 20 })
		const openB = makeItemWithGifts({ id: 6, groupId: 20 })
		const orderFirst = makeItemWithGifts({ id: 7, groupId: 30, groupSortOrder: 0 })
		const orderSecond = makeItemWithGifts({ id: 8, groupId: 30, groupSortOrder: 1 })
		const ids = pickOneLockedItemIds(
			[loose, picked, lockedA, lockedB, openA, openB, orderFirst, orderSecond],
			[group({ id: 10 }), group({ id: 20 }), group({ id: 30, type: 'order' })]
		)
		expect([...ids].sort()).toEqual([3, 4])
	})
})
