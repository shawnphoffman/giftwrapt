import { describe, expect, it } from 'vitest'

import type { SummaryItem } from '@/api/purchases'

import { groupByPerson } from '../purchases-grouping'

function item(overrides: Partial<SummaryItem> = {}): SummaryItem {
	return {
		type: 'claim',
		giftId: 1,
		addonId: null,
		isOwn: true,
		isPartnerPurchase: false,
		isCoGifter: false,
		hasCoGifters: false,
		title: 'A thing',
		itemUrl: null,
		cost: null,
		totalCostRaw: null,
		notes: null,
		attachmentUrls: null,
		trackingNumber: null,
		quantity: 1,
		listName: 'Wishlist',
		createdAt: new Date('2026-01-01'),
		recipientKind: 'user',
		subjectDependentId: null,
		ownerId: 'owner-1',
		ownerName: 'Owner One',
		ownerEmail: 'owner1@example.com',
		ownerImage: null,
		...overrides,
	}
}

describe('groupByPerson', () => {
	it('returns an empty array when given no items', () => {
		expect(groupByPerson([])).toEqual([])
	})

	it('groups items by recipient and sums gift vs addon totals separately', () => {
		const groups = groupByPerson([
			item({ ownerId: 'jamie', ownerName: 'Jamie', ownerEmail: 'j@example.com', cost: 50 }),
			item({ ownerId: 'jamie', ownerName: 'Jamie', ownerEmail: 'j@example.com', cost: 30 }),
			item({ type: 'addon', giftId: null, addonId: 1, ownerId: 'jamie', ownerName: 'Jamie', ownerEmail: 'j@example.com', cost: 10 }),
		])
		expect(groups).toHaveLength(1)
		expect(groups[0]).toMatchObject({
			key: 'jamie',
			name: 'Jamie',
			claimCount: 2,
			addonCount: 1,
			giftsTotal: 80,
			addonsTotal: 10,
			totalSpent: 90,
		})
	})

	it('sorts groups by total spent descending', () => {
		const groups = groupByPerson([
			item({ ownerId: 'a', ownerName: 'A', ownerEmail: 'a@x', cost: 20 }),
			item({ ownerId: 'b', ownerName: 'B', ownerEmail: 'b@x', cost: 100 }),
			item({ ownerId: 'c', ownerName: 'C', ownerEmail: 'c@x', cost: 50 }),
		])
		expect(groups.map(g => g.name)).toEqual(['B', 'C', 'A'])
	})

	it('keeps partnered recipients in separate groups', () => {
		// Partners are intentionally not merged on the purchases (spending) side.
		// Each recipient gets their own row even when they're partners.
		const groups = groupByPerson([
			item({ ownerId: 'alice', ownerName: 'Alice', ownerEmail: 'alice@x', cost: 40 }),
			item({ ownerId: 'bob', ownerName: 'Bob', ownerEmail: 'bob@x', cost: 60 }),
		])
		expect(groups).toHaveLength(2)
		expect(groups.map(g => g.name).sort()).toEqual(['Alice', 'Bob'])
	})

	it('sums every claim cost including co-gifter shares', () => {
		// Co-gifters now carry their even share of the total (not $0), so a
		// co-gifter claim contributes to both claimCount and the totals.
		const groups = groupByPerson([
			item({ ownerId: 'sam', ownerName: 'Sam', ownerEmail: 'sam@x', cost: 55 }),
			item({ ownerId: 'sam', ownerName: 'Sam', ownerEmail: 'sam@x', isOwn: false, isCoGifter: true, cost: 55 }),
		])
		expect(groups).toHaveLength(1)
		expect(groups[0]).toMatchObject({
			claimCount: 2,
			giftsTotal: 110,
			totalSpent: 110,
		})
	})

	it('gives a dependent their own row, apart from the guardian who owns the list', () => {
		// A dependent's list is owned by the guardian's user row, so both carry
		// the same ownerId. The recipient is still a different person.
		const groups = groupByPerson([
			item({ ownerId: 'alice', ownerName: 'Alice', ownerEmail: 'alice@x', cost: 40 }),
			item({
				ownerId: 'alice',
				recipientKind: 'dependent',
				subjectDependentId: 'dep-1',
				ownerName: 'Mochi',
				ownerEmail: '',
				cost: 15,
			}),
			item({ ownerId: 'alice', ownerName: 'Alice', ownerEmail: 'alice@x', cost: 5 }),
		])
		expect(groups).toHaveLength(2)
		expect(groups.map(g => ({ name: g.name, totalSpent: g.totalSpent, count: g.items.length }))).toEqual([
			{ name: 'Alice', totalSpent: 45, count: 2 },
			{ name: 'Mochi', totalSpent: 15, count: 1 },
		])
		expect(new Set(groups.map(g => g.key)).size).toBe(2)
	})

	it('keeps two dependents of the same guardian on separate rows', () => {
		const groups = groupByPerson([
			item({ ownerId: 'alice', recipientKind: 'dependent', subjectDependentId: 'dep-1', ownerName: 'Mochi', ownerEmail: '', cost: 15 }),
			item({ ownerId: 'alice', recipientKind: 'dependent', subjectDependentId: 'dep-2', ownerName: 'Peanut', ownerEmail: '', cost: 20 }),
			item({ ownerId: 'alice', recipientKind: 'dependent', subjectDependentId: 'dep-1', ownerName: 'Mochi', ownerEmail: '', cost: 10 }),
		])
		expect(groups.map(g => ({ name: g.name, totalSpent: g.totalSpent }))).toEqual([
			{ name: 'Mochi', totalSpent: 25 },
			{ name: 'Peanut', totalSpent: 20 },
		])
	})

	it('marks each row as a user or a dependent so the page can pick the avatar', () => {
		const groups = groupByPerson([
			item({ ownerId: 'alice', ownerName: 'Alice', ownerEmail: 'alice@x', cost: 40 }),
			item({ ownerId: 'alice', recipientKind: 'dependent', subjectDependentId: 'dep-1', ownerName: 'Mochi', ownerEmail: '', cost: 15 }),
		])
		expect(groups.map(g => ({ name: g.name, kind: g.kind }))).toEqual([
			{ name: 'Alice', kind: 'user' },
			{ name: 'Mochi', kind: 'dependent' },
		])
	})

	it('uses email as display name when name is null', () => {
		const groups = groupByPerson([item({ ownerId: 'alice', ownerName: null, ownerEmail: 'alice@example.com', cost: 10 })])
		expect(groups[0].name).toBe('alice@example.com')
	})
})
