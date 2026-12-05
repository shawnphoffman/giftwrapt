// The spoiler oracle. Law: until the recipient reveals an item, nothing the
// recipient can read differs because of what gifters did to it.
//
// Authority: docs/logic.md, "Spoiler protection & reveal" and
// "Pending-deletion (recipient deleted, gifter alerted)".
// Limits: one owner, two gifters, one wishlist; the recipient actions and the
// four recipient reads the driver uses. Not emails, the MCP tools, the mobile
// API, admin pages, races, or what a gifter may see.
//
// The parts (history, model, driver, check) keep the shapes
// `oracleProperty` from @tanstack/oracles takes. The package is younger than
// this repo's seven-day install rule allows, so for now a fast-check property
// runs them; see plan 44.

import fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { check, LAW } from './spoiler-oracle/check'
import { driver } from './spoiler-oracle/driver'
import type { History } from './spoiler-oracle/history'
import { constructed, historyArbitrary, resolve, STATES } from './spoiler-oracle/history'
import { model, reached } from './spoiler-oracle/model'
import type { Observation, StepObservation, Verdict } from './spoiler-oracle/observations'

const RUNS = Number(process.env.ORACLE_RUNS ?? 150)
const FIXED_SEEDS = [20261205, 44]

async function runHistory(history: History) {
	const plan = resolve(history)
	const trace: Array<Observation> = []
	await driver(plan, (checkpoint, value) => trace.push({ checkpoint, value }))
	const expected = model(plan, trace)
	return { plan, trace, expected, verdict: check(plan, trace, expected) }
}

function explain(verdict: Verdict): string {
	if (verdict.kind === 'pass') return 'pass'
	return `${verdict.law}: ${verdict.difference} at ${verdict.checkpoint}\n${JSON.stringify(verdict.values, null, 2)}`
}

// Rewrites the last step's observation, the way a broken read would.
function corruptLastStep(trace: ReadonlyArray<Observation>, change: (step: StepObservation) => void): Array<Observation> {
	const copy = structuredClone(trace) as Array<Observation>
	const last = copy.filter(o => o.checkpoint === 'step').at(-1)
	if (!last) throw new Error('the history has no steps')
	change(last.value as StepObservation)
	return copy
}

describe('spoiler oracle', () => {
	describe('constructed histories', () => {
		for (const entry of constructed) {
			it(`${entry.name}: holds, and enters ${entry.enters.join(', ')}`, async () => {
				const { plan, trace, verdict } = await runHistory(entry.history)
				expect(explain(verdict)).toBe('pass')
				const states = reached(plan, trace)
				for (const state of entry.enters) expect(states, `never entered "${state}"`).toContain(state)
			})
		}

		it('between them, enter every declared state', () => {
			const entered = new Set(constructed.flatMap(entry => entry.enters))
			for (const state of STATES) expect(entered).toContain(state)
		})
	})

	// Each calibration hands the check a wrong answer it must reject under
	// the spoiler law. A check that passes one of these is not checking.
	describe('calibrations', () => {
		const history = (name: string) => constructed.find(entry => entry.name === name)!.history

		const expectRejected = (verdict: Verdict, checkpoint: RegExp) => {
			expect(verdict.kind).toBe('violation')
			if (verdict.kind !== 'violation') return
			expect(verdict.law).toBe(LAW)
			expect(verdict.checkpoint).toMatch(checkpoint)
		}

		it('rejects a claim count on an edit-view item', async () => {
			const { plan, trace, expected, verdict } = await runHistory(history('a claimed item'))
			expect(explain(verdict)).toBe('pass')
			const corrupted = corruptLastStep(trace, step => {
				step.view.edit[0].rest.claimCount = 1
			})
			expectRejected(check(plan, corrupted, expected), /edit view/)
		})

		it('rejects an unrevealed claimed item in received gifts', async () => {
			const { plan, trace, expected, verdict } = await runHistory(history('a claimed item'))
			expect(explain(verdict)).toBe('pass')
			const corrupted = corruptLastStep(trace, step => {
				;(step.view.received.gifts as Array<unknown>).push({ slot: 0, gifters: ['Gifter Zero'], quantity: 1 })
			})
			expectRejected(check(plan, corrupted, expected), /received gifts/)
		})

		it('rejects a deleted claimed item left in the organize view', async () => {
			const { plan, trace, expected, verdict } = await runHistory(history('a deleted item with a live claim').slice(0, 3))
			expect(explain(verdict)).toBe('pass')
			const before = (trace.filter(o => o.checkpoint === 'step')[1].value as StepObservation).view.organize[0]
			const corrupted = corruptLastStep(trace, step => {
				;(step.view.organize as Array<unknown>).push(before)
			})
			expectRejected(check(plan, corrupted, expected), /organize view/)
		})

		it('rejects a gifter action that stamps a row the recipient reads', async () => {
			const { plan, trace, expected, verdict } = await runHistory(history('a claimed item'))
			expect(explain(verdict)).toBe('pass')
			const corrupted = corruptLastStep(trace, step => {
				;(step.touched as Array<number>).push(0)
			})
			expectRejected(check(plan, corrupted, expected), /rows changed/)
		})

		it('rejects a revealed off-list gift nobody revealed', async () => {
			const { plan, trace, expected, verdict } = await runHistory(history('a revealed item'))
			expect(explain(verdict)).toBe('pass')
			const corrupted = corruptLastStep(trace, step => {
				;(step.view.received.addons as Array<string>).push('An off-list gift')
			})
			expectRejected(check(plan, corrupted, expected), /received gifts/)
		})
	})

	describe('generated histories', () => {
		const property = () =>
			fc.asyncProperty(historyArbitrary, async history => {
				const { verdict } = await runHistory(history)
				if (verdict.kind !== 'pass') throw new Error(explain(verdict))
			})

		for (const seed of FIXED_SEEDS) {
			it(`holds for ${RUNS} histories at seed ${seed}`, async () => {
				await fc.assert(property(), { numRuns: RUNS, seed, endOnFailure: false })
			})
		}

		it(`holds for ${RUNS} histories at a fresh seed`, async () => {
			await fc.assert(property(), { numRuns: RUNS })
		})
	})
})
