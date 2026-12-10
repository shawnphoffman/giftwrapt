// The spoiler oracle, registered through `oracleProperty` from
// @tanstack/oracles. Every test in this file comes from that one call: the
// hand-built histories (each must hold and reach its states), the
// calibrations (wrong answers the check must reject), and the generated
// histories at two fixed seeds and one fresh seed.
//
// The parts live in ./spoiler-oracle/. How it is built and how to add to it:
// docs/architecture.md, "Oracles".

import type { Observation } from '@tanstack/oracles'
import { oracleProperty } from '@tanstack/oracles'

import { check, LAW, NO_ERROR_LAW, OTHER_LIST_LAW } from './spoiler-oracle/check'
import { driver } from './spoiler-oracle/driver'
import { constructed, fixed, historyArbitrary, resolve, STATES } from './spoiler-oracle/history'
import { model, reached } from './spoiler-oracle/model'
import type { EndObservation, StepObservation } from './spoiler-oracle/observations'

// Rewrites the last step's observation, the way a broken read would.
function corruptLastStep(
	trace: ReadonlyArray<Observation>,
	change: (step: StepObservation, steps: ReadonlyArray<StepObservation>) => void
) {
	const copy = structuredClone(trace) as Array<Observation>
	const steps = copy.filter(o => o.checkpoint === 'step').map(o => o.value as StepObservation)
	const last = steps.at(-1)
	if (!last) return undefined
	change(last, steps)
	return copy
}

oracleProperty({
	id: 'spoiler-protection',
	law: {
		statement: 'Until the recipient reveals an item, nothing the recipient can read differs because of what gifters did to it.',
		authority: 'docs/logic.md, "Spoiler protection & reveal" and "Pending-deletion (recipient deleted, gifter alerted)".',
		limits:
			'One owner, two gifters, one wishlist; the recipient actions and the recipient reads the driver uses. Not emails, the MCP tools, the mobile API, admin pages, races, or what a gifter may see. One exception, kept on purpose: a pick-one group with a revealed pick stays as it is while another member has a hidden claim.',
	},
	// The production code the gap check changes and expects this oracle to
	// notice. A function entry owns that function and what it calls.
	owns: [
		'src/lib/item-visibility.ts',
		'src/lib/reveal.ts#tidyGroupsAfterArchive',
		'src/api/received.ts#getReceivedGiftsImpl',
		'src/api/_items-impl.ts#deleteItemImpl',
		'src/api/_items-extra-impl.ts#archiveItemImpl',
		'src/api/_items-extra-impl.ts#getItemsForListEditImpl',
		'src/api/_groups-impl.ts#assignItemsToGroupImpl',
		'src/api/_groups-impl.ts#placeItemsInGroup',
	],
	histories: {
		arbitrary: historyArbitrary,
		states: STATES,
		// Per campaign. `ORACLE_RUNS_MULTIPLIER=4 pnpm test:oracle` runs more.
		runs: 150,
		fixedSeeds: [20261205, 44],
		// The hand-built histories ignore the generated base, so one is enough.
		bases: 1,
		constructed: constructed.map(entry => ({ name: entry.name, enters: entry.enters, build: () => entry.history })),
		fixed,
	},
	resolve,
	model,
	reached,
	driver,
	check,
	// Each calibration hands the check a wrong answer it must reject under
	// the spoiler law. A check that passes one of these is not checking.
	calibrations: [
		{
			name: 'a claim count on an edit-view item',
			law: LAW,
			difference: /edit view/,
			history: { constructed: 'a claimed item' },
			corrupt: trace =>
				corruptLastStep(trace, step => {
					step.view.edit[0].rest.claimCount = 1
				}),
		},
		{
			name: 'an unrevealed claimed item in received gifts',
			law: LAW,
			difference: /received gifts/,
			history: { constructed: 'a claimed item' },
			corrupt: trace =>
				corruptLastStep(trace, step => {
					;(step.view.received.gifts as Array<unknown>).push({ slot: 0, gifters: ['Gifter Zero'], quantity: 1, sent: {} })
				}),
		},
		{
			name: 'a deleted claimed item left in the organize view',
			law: LAW,
			difference: /organize view/,
			history: { fixed: 'a claimed item, just deleted' },
			corrupt: trace =>
				corruptLastStep(trace, (step, steps) => {
					// The row as it was before the delete.
					;(step.view.organize as Array<unknown>).push(steps[1].view.organize[0])
				}),
		},
		{
			name: 'a gifter action that stamps a row the recipient reads',
			law: LAW,
			difference: 'a gifter action changed a row the recipient can read',
			history: { constructed: 'a claimed item' },
			corrupt: trace =>
				corruptLastStep(trace, step => {
					;(step.touched as Array<number>).push(0)
				}),
		},
		{
			name: 'a revealed off-list gift nobody revealed',
			law: LAW,
			difference: /received gifts/,
			history: { constructed: 'a revealed item' },
			corrupt: trace =>
				corruptLastStep(trace, step => {
					;(step.view.received.addons as Array<string>).push('An off-list gift')
				}),
		},
		{
			name: "a pick-one cascade that reaches another recipient's list",
			law: OTHER_LIST_LAW,
			difference: /another recipient's list changed/,
			history: { constructed: 'a revealed pick in a pick-one group' },
			corrupt: trace => {
				const copy = structuredClone(trace) as Array<Observation>
				const end = copy.find(o => o.checkpoint === 'end')?.value as EndObservation | undefined
				if (!end)
					return undefined
					// The member still on their list, archived with the pick.
				;(end.view.edit as Array<unknown>).shift()
				return copy
			},
		},
		{
			name: 'production throwing on a read',
			law: NO_ERROR_LAW,
			difference: /production threw/,
			history: { constructed: 'a claimed item' },
			corrupt: trace => [
				...trace.filter(o => o.checkpoint === 'init'),
				{ checkpoint: 'crash', value: { step: 1, phase: 'read', error: 'Error: a broken read' } },
			],
		},
	],
})
