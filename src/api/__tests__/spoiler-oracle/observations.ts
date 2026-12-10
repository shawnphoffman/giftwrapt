// The shapes the driver records and the model predicts. Pure types: the
// observation and verdict types themselves come from @tanstack/oracles.
// Nothing here may import production code.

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

export type ReceivedGiftView = {
	slot: number
	gifters: ReadonlyArray<string>
	quantity: number
	// The row's other fields, with ids turned into facts two runs share.
	sent: {
		type: string
		itemSlot: number
		itemUrl: string | null
		itemPrice: string | null
		itemImageUrl: string | null
		onThisList: boolean
		listName: string
		hasRevealTime: boolean
		recipientKind: string
		recipientIsReader: boolean
	}
}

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

// `bystander` is what a second recipient, whose list no history touches, can
// read before the first step.
export type InitialObservation = { view: RecipientView; bystander: RecipientView }

// The same read after the last step, with the bystander's rows that changed.
export type EndObservation = { view: RecipientView; touched: ReadonlyArray<number> }

// Production threw. `step` is -1 when the first read threw, before any step.
export type CrashObservation = { step: number; phase: 'action' | 'read'; error: string }
