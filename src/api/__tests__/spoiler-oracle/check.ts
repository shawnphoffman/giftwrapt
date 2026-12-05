// The check for the spoiler oracle: compares what the recipient was sent with
// what the model says they are owed. Imports no production code.

import type { Plan } from './history'
import { isRecipientStep } from './history'
import type { Expected } from './model'
import type { Observation, StepObservation, Verdict } from './observations'
import { differs, pass } from './observations'

export const LAW = 'spoiler protection'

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
			differs(`${at} edit view`, LAW, actual.view.edit, owed.view.edit) ??
			differs(`${at} organize view`, LAW, actual.view.organize, owed.view.organize) ??
			differs(`${at} groups`, LAW, actual.view.groups, owed.view.groups) ??
			differs(`${at} list`, LAW, actual.view.listRest, owed.view.listRest) ??
			differs(`${at} My Lists count`, LAW, actual.view.myListsItemCount, owed.view.myListsItemCount) ??
			differs(`${at} received gifts`, LAW, actual.view.received, owed.view.received) ??
			// A gifter's action must not even stamp a row the recipient reads.
			(isRecipientStep(step)
				? undefined
				: differs(`${at} rows changed`, LAW, actual.touched, [], 'a gifter action changed a row the recipient can read'))
		if (verdict) return verdict
	}
	return pass
}
