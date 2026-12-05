// The shapes the driver records and the model predicts. Pure types plus the
// verdict helpers, which mirror `pass` / `differs` from @tanstack/oracles so
// the check moves under `oracleProperty` without a rewrite. Nothing here may
// import production code.

import { isDeepStrictEqual } from 'node:util'

export type Observation = { checkpoint: string; value: unknown }

export type Verdict =
	| { kind: 'pass' }
	| { kind: 'violation'; checkpoint: string; difference: string; law?: string; values?: { actual: unknown; expected: unknown } }

export const pass: Verdict = { kind: 'pass' }

export function differs(checkpoint: string, law: string, actual: unknown, expected: unknown, difference?: string): Verdict | undefined {
	if (isDeepStrictEqual(actual, expected)) return undefined
	return { kind: 'violation', checkpoint, law, difference: difference ?? `${checkpoint} differs`, values: { actual, expected } }
}

// One item as the recipient is sent it, with database ids replaced by the
// slot and the group index so two runs compare.
export type ItemView = {
	slot: number
	quantity: number
	isArchived: boolean
	// True when the row carries a reveal time.
	hasArchivedAt: boolean
	group: number | null
	groupSortOrder: number | null
	// Every other column of the row, untouched. The model never predicts
	// these; it only requires that they never change.
	rest: Record<string, unknown>
}

export type GroupView = { group: number; type: string; rest: Record<string, unknown> }

export type ReceivedGiftView = { slot: number; gifters: ReadonlyArray<string>; quantity: number }

// Everything the recipient can read about the list, after one step.
export type RecipientView = {
	// The edit view's items (`getItemsForListEditImpl`).
	edit: ReadonlyArray<ItemView>
	// The organize view's items (the same read with `includeArchived`).
	organize: ReadonlyArray<ItemView>
	// The list read (`getListForEditingImpl`): its groups and the rest.
	groups: ReadonlyArray<GroupView>
	listRest: unknown
	// The list's row in My Lists (`getMyListsImpl`).
	myListsItemCount: number | null
	// Received gifts (`getReceivedGiftsImpl`).
	received: { gifts: ReadonlyArray<ReceivedGiftView>; addons: ReadonlyArray<string> }
}

// What gifters have done, read straight from the claims table. This is an
// input to the model, never part of what the recipient is sent.
export type ClaimFact = { slot: number; gifter: 0 | 1; quantity: number }

export type RecipientResult = { kind: 'ok' } | { kind: 'error'; reason: string }

export type StepObservation = {
	step: number
	// Null on gifter steps and skips.
	result: RecipientResult | null
	view: RecipientView
	claims: ReadonlyArray<ClaimFact>
	// Slots whose row the recipient can read changed its `updatedAt` during
	// this step.
	touched: ReadonlyArray<number>
	// Slots that are in the pending-deletion state after this step. Reach
	// bookkeeping only; the model never reads it.
	pendingDeletion: ReadonlyArray<number>
}

export type InitialObservation = { view: RecipientView }
