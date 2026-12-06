// Server-only off-list gift image upload, called by the web server fn
// (`uploadListAddonImage` in uploads.ts). The storage key embeds the addon
// id, so the create dialog creates the addon first and uploads after.
//
// Callers own reading the request: they check the declared size before
// buffering the body, then hand the bytes here. This owns the permission
// check, the image pipeline, the storage write, and swapping the addon's
// imageUrl. The key is the same public `purchases/addon/<id>/` shape the
// save-time mirror writes: an addon image is shown to every list viewer, so
// it is not a receipt.

import { eq } from 'drizzle-orm'

import { type SchemaDatabase } from '@/db'
import { listAddons } from '@/db/schema'
import { env } from '@/env'
import { notifyListEvent } from '@/lib/list-event-bus'
import { createLogger } from '@/lib/logger'
import { addonEditAccess } from '@/lib/purchase-access'
import { getStorage } from '@/lib/storage/adapter'
import { cleanupImageUrls } from '@/lib/storage/cleanup'
import { err, ok, UploadError, type UploadResult } from '@/lib/storage/errors'
import { assertImageBytes, processImage } from '@/lib/storage/image-pipeline'
import { purchaseAttachmentKey } from '@/lib/storage/keys'

const log = createLogger('api:addon-image')

const ADDON_IMAGE_MAX_BYTES = env.STORAGE_MAX_UPLOAD_MB * 1024 * 1024

const STORAGE_DISABLED_MESSAGE = 'image uploads are not configured on this server'

export async function uploadListAddonImageImpl(args: {
	db: SchemaDatabase
	userId: string
	addonId: number
	bytes: Buffer
}): Promise<UploadResult<{ url: string }>> {
	const { db: dbx, userId, addonId, bytes } = args

	const storage = getStorage()
	if (!storage) return err('upstream', STORAGE_DISABLED_MESSAGE)

	if (bytes.length > ADDON_IMAGE_MAX_BYTES) return err('too-large', `file exceeds ${env.STORAGE_MAX_UPLOAD_MB} MB limit`)
	if (bytes.length === 0) return err('bad-mime', 'file is empty')

	const addon = await dbx.query.listAddons.findFirst({
		where: eq(listAddons.id, addonId),
		columns: { id: true, userId: true, listId: true, imageUrl: true },
	})
	if (!addon) return err('not-found', 'off-list gift not found')

	// Same gate as updateListAddonImpl: the gifter who added it or their partner.
	if ((await addonEditAccess(userId, addon.id, dbx)) !== 'ok') return err('not-authorized', 'cannot edit this off-list gift')

	let buffer: Buffer
	try {
		assertImageBytes(bytes)
		const processed = await processImage(bytes, 'item')
		buffer = processed.buffer
	} catch (error) {
		if (error instanceof UploadError) return err(error.reason, error.message)
		log.error({ err: error, addonId: addon.id }, 'addon.pipeline.unexpected')
		return err('pipeline-failed', 'image processing failed')
	}

	const key = purchaseAttachmentKey('addon', addon.id, 'webp')
	try {
		await storage.upload(key, buffer, 'image/webp')
	} catch (error) {
		if (error instanceof UploadError) return err(error.reason, error.message)
		return err('upstream', 'storage upload failed')
	}

	const url = storage.getPublicUrl(key)
	await dbx.update(listAddons).set({ imageUrl: url }).where(eq(listAddons.id, addon.id))

	// Best-effort; a failed delete leaves an orphan the storage-gc sweeper
	// collects. No-op for URLs we didn't mint.
	if (addon.imageUrl) void cleanupImageUrls([addon.imageUrl])

	notifyListEvent({ kind: 'addon', listId: addon.listId, addonId: addon.id })
	return ok({ url })
}
