// The check for the spoiler oracle: compares what the recipient was sent with
// what the model says they are owed. Imports no production code.

import type { Observation, Verdict } from '@tanstack/oracles'
import { differs, pass } from '@tanstack/oracles'

import type { Plan } from './history'
import { isRecipientStep } from './history'
import type { Expected } from './model'
import type { CrashObservation, EndObservation, StepObservation } from './observations'

export const LAW = 'spoiler protection'
// No history in the oracle's language makes production throw: every refusal
// is an answer, not an exception.
export const NO_ERROR_LAW = 'no production error'
// What a history does to one list changes nothing a second recipient can
// read about their own.
export const OTHER_LIST_LAW = 'other lists untouched'

export function check(plan: Plan, observations: ReadonlyArray<Observation>, expected: Expected): Verdict {
	const steps = observations.filter(o => o.checkpoint === 'step').map(o => o.value as StepObservation)
	for (let i = 0; i < steps.length; i++) {
		const actual = steps[i]
		const owed = expected.steps.at(i)
		const step = plan[i]
		const at = `step ${i} (${step.kind})`
		if (!owed) return { kind: 'violation', checkpoint: at, law: LAW, difference: 'the model has no answer for this step' }

		const verdict =
			differs(`${at} result`, LAW, actual.result, owed.result, 'the recipient got a different answer to their own action') ??
			differs(`${at} edit view`, LAW, actual.view.edit, owed.view.edit, 'the edit view differs') ??
			differs(`${at} organize view`, LAW, actual.view.organize, owed.view.organize, 'the organize view differs') ??
			differs(`${at} groups`, LAW, actual.view.groups, owed.view.groups, 'the groups differ') ??
			differs(`${at} list`, LAW, actual.view.listRest, owed.view.listRest, 'the list read differs') ??
			differs(`${at} My Lists count`, LAW, actual.view.myListsItemCount, owed.view.myListsItemCount, 'the My Lists count differs') ??
			differs(`${at} received gifts`, LAW, actual.view.received, owed.view.received, 'the received gifts differ') ??
			// A gifter's action must not even stamp a row the recipient reads.
			(isRecipientStep(step)
				? undefined
				: differs(`${at} rows changed`, LAW, actual.touched, [], 'a gifter action changed a row the recipient can read'))
		if (verdict) return verdict
	}
	const crash = observations.find(o => o.checkpoint === 'crash')?.value as CrashObservation | undefined
	if (crash) {
		const where = crash.step < 0 ? 'the first read' : `step ${crash.step} (${plan[crash.step].kind}) ${crash.phase}`
		return { kind: 'violation', checkpoint: where, law: NO_ERROR_LAW, difference: `production threw ${crash.error}` }
	}
	const end = observations.find(o => o.checkpoint === 'end')?.value as EndObservation | undefined
	if (end) {
		const verdict = differs(
			"the end, another recipient's list",
			OTHER_LIST_LAW,
			{ view: end.view, touched: end.touched },
			{ view: expected.bystander, touched: [] },
			"another recipient's list changed"
		)
		if (verdict) return verdict
	}
	return pass
}
