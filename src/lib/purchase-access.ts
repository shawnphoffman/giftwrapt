// Who may edit the details of a purchase: a claim's cost, notes, quantity,
// tracking, cost split and receipts, or an off-list gift's fields, image and
// receipts.
//
//   - the gifter who made it, or that gifter's partner (either partnership
//     direction), because partners share a gifter unit
//   - never the recipient. When the gifter's partner is the person the gift is
//     for (they own the list and it is not for a dependent), they get the same
//     answer as a stranger, so the answer never tells them a gift exists.
//
// Removing a purchase (unclaim, deleting an off-list gift) stays with the
// gifter who made it and does not go through here.

import { eq } from 'drizzle-orm'

import type { SchemaDatabase } from '@/db'
import { giftedItems, items, listAddons, lists, users } from '@/db/schema'

export type PurchaseEditAccess = 'ok' | 'not-found' | 'not-yours'

async function resolve(
	actorId: string,
	purchase: { gifterId: string; ownerId: string; subjectDependentId: string | null } | undefined,
	dbx: SchemaDatabase
): Promise<PurchaseEditAccess> {
	if (!purchase) return 'not-found'
	if (purchase.ownerId === actorId && !purchase.subjectDependentId) return 'not-yours'
	if (purchase.gifterId === actorId) return 'ok'
	const [actor, gifter] = await Promise.all([
		dbx.query.users.findFirst({ where: eq(users.id, actorId), columns: { partnerId: true } }),
		dbx.query.users.findFirst({ where: eq(users.id, purchase.gifterId), columns: { partnerId: true } }),
	])
	return actor?.partnerId === purchase.gifterId || gifter?.partnerId === actorId ? 'ok' : 'not-yours'
}

export async function claimEditAccess(actorId: string, giftId: number, dbx: SchemaDatabase): Promise<PurchaseEditAccess> {
	const rows = await dbx
		.select({ gifterId: giftedItems.gifterId, ownerId: lists.ownerId, subjectDependentId: lists.subjectDependentId })
		.from(giftedItems)
		.innerJoin(items, eq(items.id, giftedItems.itemId))
		.innerJoin(lists, eq(lists.id, items.listId))
		.where(eq(giftedItems.id, giftId))
	return resolve(actorId, rows.at(0), dbx)
}

export async function addonEditAccess(actorId: string, addonId: number, dbx: SchemaDatabase): Promise<PurchaseEditAccess> {
	const rows = await dbx
		.select({ gifterId: listAddons.userId, ownerId: lists.ownerId, subjectDependentId: lists.subjectDependentId })
		.from(listAddons)
		.innerJoin(lists, eq(lists.id, listAddons.listId))
		.where(eq(listAddons.id, addonId))
	return resolve(actorId, rows.at(0), dbx)
}
