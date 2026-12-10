// The language of histories for the spoiler oracle: what a recipient and two
// gifters can do to one wishlist, and how a generated history becomes a plan
// of concrete steps. Pure data and fast-check only: nothing here may import
// production code.

import fc from 'fast-check'

export type GifterIndex = 0 | 1

// A generated action points at items and groups by a small number. `resolve`
// turns that into a slot (the n-th item ever created) or a group index (the
// n-th group ever created), so every generated history is legal and shrinks
// without a filter.
export type Action =
	| { kind: 'createItem'; quantity: number }
	| { kind: 'updateItem'; item: number; quantity: number }
	| { kind: 'deleteItem'; item: number }
	| { kind: 'archiveItem'; item: number }
	| { kind: 'createGroup' }
	| { kind: 'assign'; items: ReadonlyArray<number>; group: number | null }
	| { kind: 'claim'; gifter: GifterIndex; item: number; quantity: number }
	| { kind: 'editClaim'; gifter: GifterIndex; item: number; quantity: number }
	| { kind: 'unclaim'; gifter: GifterIndex; item: number }
	| { kind: 'addAddon'; gifter: GifterIndex }

export type History = ReadonlyArray<Action>

export type Step =
	// Recipient steps.
	| { kind: 'createItem'; slot: number; quantity: number }
	| { kind: 'updateItem'; slot: number; quantity: number }
	| { kind: 'deleteItem'; slot: number }
	| { kind: 'archiveItem'; slot: number }
	| { kind: 'createGroup'; group: number }
	| { kind: 'assign'; slots: ReadonlyArray<number>; group: number | null }
	// Gifter steps.
	| { kind: 'claim'; gifter: GifterIndex; slot: number; quantity: number }
	| { kind: 'editClaim'; gifter: GifterIndex; slot: number; quantity: number }
	| { kind: 'unclaim'; gifter: GifterIndex; slot: number }
	| { kind: 'addAddon'; gifter: GifterIndex }
	// An action that pointed at an item or group before any existed.
	| { kind: 'skip' }

export type Plan = ReadonlyArray<Step>

export const RECIPIENT_STEPS: ReadonlySet<Step['kind']> = new Set([
	'createItem',
	'updateItem',
	'deleteItem',
	'archiveItem',
	'createGroup',
	'assign',
])

export function isRecipientStep(step: Step): boolean {
	return RECIPIENT_STEPS.has(step.kind)
}

export function resolve(history: History): Plan {
	let itemCount = 0
	let groupCount = 0
	const plan: Array<Step> = []
	for (const action of history) {
		switch (action.kind) {
			case 'createItem':
				plan.push({ kind: 'createItem', slot: itemCount++, quantity: action.quantity })
				break
			case 'createGroup':
				plan.push({ kind: 'createGroup', group: groupCount++ })
				break
			case 'addAddon':
				plan.push({ kind: 'addAddon', gifter: action.gifter })
				break
			case 'assign': {
				if (itemCount === 0 || (action.group !== null && groupCount === 0)) {
					plan.push({ kind: 'skip' })
					break
				}
				const slots = [...new Set(action.items.map(i => i % itemCount))]
				plan.push({ kind: 'assign', slots, group: action.group === null ? null : action.group % groupCount })
				break
			}
			default: {
				if (itemCount === 0) {
					plan.push({ kind: 'skip' })
					break
				}
				const { item, ...rest } = action
				plan.push({ ...rest, slot: item % itemCount })
			}
		}
	}
	return plan
}

const index = fc.nat({ max: 5 })
const quantity = fc.integer({ min: 1, max: 3 })
const gifter = fc.constantFrom<GifterIndex>(0, 1)

export const actionArbitrary: fc.Arbitrary<Action> = fc.oneof(
	{ weight: 5, arbitrary: fc.record({ kind: fc.constant('createItem' as const), quantity }) },
	{ weight: 2, arbitrary: fc.record({ kind: fc.constant('updateItem' as const), item: index, quantity }) },
	{ weight: 3, arbitrary: fc.record({ kind: fc.constant('deleteItem' as const), item: index }) },
	{ weight: 3, arbitrary: fc.record({ kind: fc.constant('archiveItem' as const), item: index }) },
	{ weight: 2, arbitrary: fc.record({ kind: fc.constant('createGroup' as const) }) },
	{
		weight: 4,
		arbitrary: fc.record({
			kind: fc.constant('assign' as const),
			items: fc.array(index, { minLength: 1, maxLength: 3 }),
			group: fc.option(fc.nat({ max: 2 }), { nil: null, freq: 5 }),
		}),
	},
	{ weight: 6, arbitrary: fc.record({ kind: fc.constant('claim' as const), gifter, item: index, quantity }) },
	{ weight: 1, arbitrary: fc.record({ kind: fc.constant('editClaim' as const), gifter, item: index, quantity }) },
	{ weight: 2, arbitrary: fc.record({ kind: fc.constant('unclaim' as const), gifter, item: index }) },
	{ weight: 1, arbitrary: fc.record({ kind: fc.constant('addAddon' as const), gifter }) }
)

export const historyArbitrary: fc.Arbitrary<History> = fc.array(actionArbitrary, { minLength: 1, maxLength: 24 })

// Hand-built histories, one per state the oracle must reach. Random runs do
// not reach these often enough to rely on.
export const constructed: ReadonlyArray<{ name: string; enters: ReadonlyArray<string>; history: History }> = [
	{
		name: 'a claimed item',
		enters: ['claimed'],
		history: [
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'claim', gifter: 0, item: 0, quantity: 1 },
		],
	},
	{
		name: 'an over-claimed item',
		enters: ['claimed', 'over-claimed'],
		history: [
			{ kind: 'createItem', quantity: 3 },
			{ kind: 'claim', gifter: 0, item: 0, quantity: 3 },
			{ kind: 'updateItem', item: 0, quantity: 1 },
		],
	},
	{
		name: 'a deleted item with a live claim',
		enters: ['claimed', 'pending-deletion'],
		history: [
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'claim', gifter: 1, item: 0, quantity: 1 },
			{ kind: 'deleteItem', item: 0 },
			{ kind: 'updateItem', item: 0, quantity: 2 },
			{ kind: 'archiveItem', item: 0 },
			{ kind: 'deleteItem', item: 0 },
		],
	},
	{
		name: 'a pick-one group with one claimed member',
		enters: ['claimed', 'claimed-in-group'],
		history: [
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createGroup' },
			{ kind: 'assign', items: [0, 1], group: 0 },
			{ kind: 'claim', gifter: 0, item: 1, quantity: 1 },
		],
	},
	{
		name: 'a revealed item',
		enters: ['claimed', 'revealed'],
		history: [
			{ kind: 'createItem', quantity: 2 },
			{ kind: 'claim', gifter: 0, item: 0, quantity: 1 },
			{ kind: 'claim', gifter: 1, item: 0, quantity: 1 },
			{ kind: 'addAddon', gifter: 0 },
			{ kind: 'archiveItem', item: 0 },
		],
	},
	{
		name: 'a revealed pick in a pick-one group',
		enters: ['claimed', 'claimed-in-group', 'revealed'],
		history: [
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createGroup' },
			{ kind: 'assign', items: [0, 1, 2], group: 0 },
			{ kind: 'claim', gifter: 0, item: 0, quantity: 1 },
			{ kind: 'archiveItem', item: 0 },
		],
	},
	{
		name: 'a deleted claimed member, then a new member joins the group',
		enters: ['claimed', 'claimed-in-group', 'pending-deletion'],
		history: [
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createGroup' },
			{ kind: 'assign', items: [0, 1], group: 0 },
			{ kind: 'claim', gifter: 0, item: 1, quantity: 1 },
			{ kind: 'deleteItem', item: 1 },
			{ kind: 'assign', items: [2], group: 0 },
			{ kind: 'assign', items: [1], group: null },
		],
	},
	{
		// Two items claimed on their own, grouped afterwards, then one revealed.
		// The other member's claim is still hidden, so the group must stay as
		// it is: archiving the rest would reveal that claim.
		name: 'a revealed pick beside a member with a hidden claim',
		enters: ['claimed', 'claimed-in-group', 'revealed', 'hidden-claim-beside-revealed-pick'],
		history: [
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'claim', gifter: 0, item: 0, quantity: 1 },
			{ kind: 'claim', gifter: 1, item: 1, quantity: 1 },
			{ kind: 'createGroup' },
			{ kind: 'assign', items: [0, 1, 2], group: 0 },
			{ kind: 'archiveItem', item: 0 },
		],
	},
]

// Named histories that are not there to reach a state: a calibration runs on
// this one. The recipient has just deleted an item a gifter claimed.
export const fixed: ReadonlyArray<{ name: string; history: History; enters: ReadonlyArray<string> }> = [
	{
		name: 'a claimed item, just deleted',
		enters: ['claimed', 'pending-deletion'],
		history: [
			{ kind: 'createItem', quantity: 1 },
			{ kind: 'claim', gifter: 1, item: 0, quantity: 1 },
			{ kind: 'deleteItem', item: 0 },
		],
	},
]

export const STATES = [
	'claimed',
	'over-claimed',
	'pending-deletion',
	'claimed-in-group',
	'revealed',
	'hidden-claim-beside-revealed-pick',
] as const
