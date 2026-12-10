// The model for the spoiler oracle: the recipient's world kept in plain
// objects. It imports nothing from `src/api`, `src/lib` or `src/db`, and that
// is the point: it has to compute what the recipient should be sent without
// sharing a line with the code under test.
//
// What gifters did reaches the model only as claim facts from the trace, and
// it reads them in two places:
//   1. Received gifts, for items the recipient has revealed. That is the
//      reveal working as intended.
//   2. `hasHiddenClaim` in the pick-one cascade. That is the one exception to
//      the law, kept on purpose (logic.md, "The spoiler oracle" and
//      "Revealing the pick archives the rest of an `or` group"): a sibling
//      with a hidden claim keeps the group as it is, so the recipient can
//      tell that some sibling is claimed. The alternative is archiving the
//      rest and revealing that second gift early. Do not "fix" this in the
//      model: the history "a revealed pick beside a member with a hidden
//      claim" requires production to keep the group in place.
// Everything else the recipient is sent is computed with no claim data.

import type { Observation } from '@tanstack/oracles'

import type { Plan, Step } from './history'
import type { ClaimFact, GroupView, InitialObservation, ItemView, RecipientResult, RecipientView, StepObservation } from './observations'

type ModelItem = { quantity: number; archived: boolean; deleted: boolean; group: number | null; groupSortOrder: number | null }

export type ExpectedStep = { result: RecipientResult | null; view: RecipientView }

// `bystander` is what the second recipient is owed at the end: exactly what
// they could read before the first step, or null when the trace has no start.
export type Expected = { steps: ReadonlyArray<ExpectedStep>; bystander: RecipientView | null }

const OK: RecipientResult = { kind: 'ok' }
const NOT_FOUND: RecipientResult = { kind: 'error', reason: 'not-found' }

function stepObservations(trace: ReadonlyArray<Observation>): Array<StepObservation> {
	return trace.filter(o => o.checkpoint === 'step').map(o => o.value as StepObservation)
}

function initial(trace: ReadonlyArray<Observation>): InitialObservation | null {
	const init = trace.find(o => o.checkpoint === 'init')
	return init ? (init.value as InitialObservation) : null
}

function initialView(trace: ReadonlyArray<Observation>): RecipientView | null {
	return initial(trace)?.view ?? null
}

// The columns the model does not predict, as first sent to the recipient.
// The law for them is only that they never change afterwards.
function firstSeen(trace: ReadonlyArray<Observation>) {
	const itemRest = new Map<number, Record<string, unknown>>()
	const groupViews = new Map<number, GroupView>()
	const views: Array<RecipientView> = []
	const init = initialView(trace)
	if (init) views.push(init)
	for (const s of stepObservations(trace)) views.push(s.view)
	for (const view of views) {
		for (const item of [...view.organize, ...view.edit]) if (!itemRest.has(item.slot)) itemRest.set(item.slot, item.rest)
		for (const group of view.groups) if (!groupViews.has(group.group)) groupViews.set(group.group, group)
	}
	return { itemRest, groupViews, listRest: init?.listRest ?? null }
}

export function model(plan: Plan, trace: ReadonlyArray<Observation>): Expected {
	const observed = stepObservations(trace)
	const seen = firstSeen(trace)

	const items = new Map<number, ModelItem>()
	const liveGroups = new Set<number>()
	const steps: Array<ExpectedStep> = []

	const members = (group: number) => [...items.entries()].filter(([, item]) => !item.deleted && item.group === group)

	// Settle the pick-one groups after an archive, then drop any group left
	// with nothing visible in it.
	const tidyAfterArchive = (group: number, claimsBefore: ReadonlyArray<ClaimFact>) => {
		const claimed = (slot: number) => claimsBefore.some(c => c.slot === slot)
		const inGroup = members(group)
		const hasRevealedClaim = inGroup.some(([slot, item]) => item.archived && claimed(slot))
		const hasHiddenClaim = inGroup.some(([slot, item]) => !item.archived && claimed(slot))
		if (hasRevealedClaim && !hasHiddenClaim) for (const [, item] of inGroup) item.archived = true
		if (inGroup.every(([, item]) => item.archived)) {
			liveGroups.delete(group)
			for (const [, item] of inGroup) {
				item.group = null
				item.groupSortOrder = null
			}
		}
	}

	const apply = (step: Step, claimsBefore: ReadonlyArray<ClaimFact>): RecipientResult | null => {
		switch (step.kind) {
			case 'createItem':
				items.set(step.slot, { quantity: step.quantity, archived: false, deleted: false, group: null, groupSortOrder: null })
				return OK
			case 'updateItem': {
				const item = items.get(step.slot)
				if (!item || item.deleted) return NOT_FOUND
				item.quantity = step.quantity
				return OK
			}
			case 'deleteItem': {
				const item = items.get(step.slot)
				if (!item || item.deleted) return NOT_FOUND
				item.deleted = true
				return OK
			}
			case 'archiveItem': {
				const item = items.get(step.slot)
				if (!item || item.deleted) return NOT_FOUND
				item.archived = true
				if (item.group !== null) tidyAfterArchive(item.group, claimsBefore)
				return OK
			}
			case 'createGroup':
				liveGroups.add(step.group)
				return OK
			case 'assign': {
				const targets = step.slots.map(slot => items.get(slot))
				if (targets.some(item => !item || item.deleted)) return NOT_FOUND
				if (step.group === null) {
					for (const item of targets) {
						item!.group = null
						item!.groupSortOrder = null
					}
					return OK
				}
				if (!liveGroups.has(step.group)) return NOT_FOUND
				const joining = step.slots.filter(slot => items.get(slot)!.group !== step.group)
				const staying = members(step.group).filter(([slot]) => !joining.includes(slot))
				const start = staying.reduce((next, [, item]) => Math.max(next, (item.groupSortOrder ?? -1) + 1), 0)
				joining.forEach((slot, i) => {
					const item = items.get(slot)!
					item.group = step.group
					item.groupSortOrder = start + i
				})
				return OK
			}
			default:
				// Gifter steps and skips change nothing the recipient can read.
				return null
		}
	}

	const project = (claimsAfter: ReadonlyArray<ClaimFact>): RecipientView => {
		const view = (slot: number, item: ModelItem): ItemView => ({
			slot,
			quantity: item.quantity,
			isArchived: item.archived,
			hasArchivedAt: item.archived,
			group: item.group,
			groupSortOrder: item.groupSortOrder,
			rest: seen.itemRest.get(slot) ?? {},
		})
		const all = [...items.entries()].filter(([, item]) => !item.deleted).sort(([a], [b]) => a - b)
		const organize = all.map(([slot, item]) => view(slot, item))
		const edit = organize.filter(item => !item.isArchived)
		const groups = [...liveGroups].sort((a, b) => a - b).map(group => seen.groupViews.get(group) ?? { group, type: 'or', rest: {} })
		const revealed = new Set(all.filter(([, item]) => item.archived).map(([slot]) => slot))
		const gifts = claimsAfter
			.filter(c => revealed.has(c.slot))
			.map(c => ({
				slot: c.slot,
				gifters: [GIFTER_NAMES[c.gifter]],
				quantity: c.quantity,
				// The driver creates every item with a title and a quantity
				// and nothing else, on the one list, for the one recipient.
				sent: {
					type: 'item',
					itemSlot: c.slot,
					itemUrl: null,
					itemPrice: null,
					itemImageUrl: null,
					onThisList: true,
					listName: LIST_NAME,
					hasRevealTime: true,
					recipientKind: 'self',
					recipientIsReader: true,
				},
			}))
			.sort((a, b) => a.slot - b.slot || a.gifters[0].localeCompare(b.gifters[0]))
		return {
			edit,
			organize,
			groups,
			listRest: seen.listRest,
			myListsItemCount: edit.length,
			// No step in the pilot reveals an off-list gift, so the recipient
			// is never sent one.
			received: { gifts, addons: [] },
		}
	}

	plan.forEach((step, i) => {
		// Accept any prefix of a trace: stop where the observations stop.
		if (i >= observed.length) return
		const claimsBefore = i === 0 ? [] : observed[i - 1].claims
		const result = apply(step, claimsBefore)
		steps.push({ result, view: project(observed[i].claims) })
	})

	return { steps, bystander: initial(trace)?.bystander ?? null }
}

// The name the driver gives the list.
export const LIST_NAME = 'Wishlist'

// The bystander's items take slots from here up, and their group this index,
// so they can never be mistaken for the first recipient's.
export const BYSTANDER_SLOT = 900
export const BYSTANDER_GROUP = 900

// The display names the driver gives the two gifters.
export const GIFTER_NAMES = ['Gifter Zero', 'Gifter One'] as const

// Which declared states a history entered, from the plan and the trace.
export function reached(plan: Plan, trace: ReadonlyArray<Observation>): Set<string> {
	const states = new Set<string>()
	const observed = stepObservations(trace)
	const quantities = new Map<number, number>()
	observed.forEach((obs, i) => {
		const step = plan[i]
		if (step.kind === 'createItem' || (step.kind === 'updateItem' && obs.result?.kind === 'ok')) quantities.set(step.slot, step.quantity)
		const visible = new Map(obs.view.edit.map(item => [item.slot, item]))
		const claimedSlots = new Set(obs.claims.map(c => c.slot))
		for (const slot of claimedSlots) {
			const item = visible.get(slot)
			if (item) states.add('claimed')
			if (item && item.group !== null) states.add('claimed-in-group')
			const total = obs.claims.filter(c => c.slot === slot).reduce((sum, c) => sum + c.quantity, 0)
			if (item && total > (quantities.get(slot) ?? 0)) states.add('over-claimed')
		}
		if (obs.pendingDeletion.length > 0) states.add('pending-deletion')
		if (obs.view.received.gifts.length > 0) states.add('revealed')
		const revealedGroups = new Set(
			obs.view.organize.filter(item => item.isArchived && item.group !== null && claimedSlots.has(item.slot)).map(item => item.group)
		)
		if (obs.view.edit.some(item => item.group !== null && revealedGroups.has(item.group) && claimedSlots.has(item.slot))) {
			states.add('hidden-claim-beside-revealed-pick')
		}
	})
	return states
}
