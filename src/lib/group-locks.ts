// Which members of a group a gifter cannot claim, mirroring the server
// guards in api/_gifts-impl.ts. Pure and client-safe.
//
// Always pass every member the viewer was sent, never a filtered subset:
// the claim that locks a member is on a different member, so dropping the
// claimed one makes the rest look open.

import type { GroupSummary } from '@/api/lists'
import { computeRemainingClaimableQuantity } from '@/lib/gifts'

export type GroupLockReason = 'order' | 'or'

type Member = {
	id: number
	groupId: number | null
	quantity: number
	gifts: ReadonlyArray<{ quantity: number }>
}

// `items` are one group's members, in group order.
export function computeGroupLocks(type: GroupSummary['type'], items: ReadonlyArray<Member>): Map<number, GroupLockReason> {
	const locks = new Map<number, GroupLockReason>()
	if (type === 'order') {
		let sawUnfilled = false
		for (const item of items) {
			if (sawUnfilled) {
				locks.set(item.id, 'order')
				continue
			}
			const remaining = computeRemainingClaimableQuantity(
				item.quantity,
				item.gifts.map(g => ({ quantity: g.quantity }))
			)
			if (remaining > 0) sawUnfilled = true
		}
		return locks
	}
	if (items.some(i => i.gifts.length > 0)) {
		for (const item of items) {
			if (item.gifts.length === 0) locks.set(item.id, 'or')
		}
	}
	return locks
}

// Across a whole list: the unclaimed members of Pick One groups that already
// have their pick. Nobody can buy these, so they are not "unpurchased".
export function pickOneLockedItemIds(items: ReadonlyArray<Member>, groups: ReadonlyArray<Pick<GroupSummary, 'id' | 'type'>>): Set<number> {
	const pickOneIds = new Set(groups.filter(g => g.type === 'or').map(g => g.id))
	const claimedGroups = new Set<number>()
	for (const item of items) {
		if (item.groupId !== null && pickOneIds.has(item.groupId) && item.gifts.length > 0) claimedGroups.add(item.groupId)
	}
	const locked = new Set<number>()
	for (const item of items) {
		if (item.groupId !== null && claimedGroups.has(item.groupId) && item.gifts.length === 0) locked.add(item.id)
	}
	return locked
}
