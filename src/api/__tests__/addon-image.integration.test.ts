import { makeList, makeListAddon, makeUser } from '@test/integration/factories'
import { withRollback } from '@test/integration/setup'
import { eq } from 'drizzle-orm'
import sharp from 'sharp'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { uploadListAddonImageImpl } from '@/api/_addon-image-impl'
import { listAddons } from '@/db/schema'
import type * as EnvModule from '@/env'
import { _setStorageForTesting, type StorageAdapter } from '@/lib/storage/adapter'
import { cleanupImageUrls } from '@/lib/storage/cleanup'

vi.mock('@/env', async () => {
	const actual = await vi.importActual<typeof EnvModule>('@/env')
	return {
		...actual,
		env: {
			...actual.env,
			STORAGE_ENDPOINT: 'http://storage.test',
			STORAGE_REGION: 'us-east-1',
			STORAGE_BUCKET: 'test-bucket',
			STORAGE_ACCESS_KEY_ID: 'test-key',
			STORAGE_SECRET_ACCESS_KEY: 'test-secret',
			STORAGE_PUBLIC_URL: 'https://cdn.test',
			STORAGE_MAX_UPLOAD_MB: 8,
		},
	}
})

type FakeStorage = StorageAdapter & {
	uploads: Array<{ key: string; contentType: string }>
}

function makeFakeStorage(): FakeStorage {
	const uploads: FakeStorage['uploads'] = []
	return {
		uploads,
		upload: vi.fn((key: string, _buffer: Buffer, contentType: string) => {
			uploads.push({ key, contentType })
			return Promise.resolve()
		}),
		delete: vi.fn(() => Promise.resolve()),
		stream: vi.fn(),
		list: vi.fn(),
		ready: vi.fn(),
		getPublicUrl: (key: string) => `https://cdn.test/${key}`,
	}
}

async function makeTinyJpeg(): Promise<Buffer> {
	return sharp({ create: { width: 4, height: 4, channels: 3, background: { r: 0, g: 120, b: 0 } } })
		.jpeg()
		.toBuffer()
}

afterEach(() => {
	_setStorageForTesting(undefined)
	vi.mocked(cleanupImageUrls).mockClear()
})

describe('uploadListAddonImageImpl', () => {
	it('stores the photo under the public addon key and points the addon at it', async () => {
		const storage = makeFakeStorage()
		_setStorageForTesting(storage)
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const gifter = await makeUser(tx)
			const list = await makeList(tx, { ownerId: owner.id })
			const addon = await makeListAddon(tx, { listId: list.id, userId: gifter.id })

			const result = await uploadListAddonImageImpl({ db: tx, userId: gifter.id, addonId: addon.id, bytes: await makeTinyJpeg() })

			expect(result.kind).toBe('ok')
			expect(storage.uploads).toHaveLength(1)
			// Same shape as the save-time mirror, not the private receipt prefix.
			expect(storage.uploads[0].key).toMatch(new RegExp(`^purchases/addon/${addon.id}/[0-9A-Za-z]+\\.webp$`))
			expect(storage.uploads[0].contentType).toBe('image/webp')
			const row = await tx.query.listAddons.findFirst({ where: eq(listAddons.id, addon.id), columns: { imageUrl: true } })
			expect(row?.imageUrl).toBe(`https://cdn.test/${storage.uploads[0].key}`)
			if (result.kind === 'ok') expect(result.value.url).toBe(row?.imageUrl)
			expect(cleanupImageUrls).not.toHaveBeenCalled()
		})
	})

	it('cleans up the image it replaces', async () => {
		_setStorageForTesting(makeFakeStorage())
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const gifter = await makeUser(tx)
			const list = await makeList(tx, { ownerId: owner.id })
			const addon = await makeListAddon(tx, {
				listId: list.id,
				userId: gifter.id,
				imageUrl: 'https://cdn.test/purchases/addon/1/old.webp',
			})

			const result = await uploadListAddonImageImpl({ db: tx, userId: gifter.id, addonId: addon.id, bytes: await makeTinyJpeg() })

			expect(result.kind).toBe('ok')
			expect(cleanupImageUrls).toHaveBeenCalledWith(['https://cdn.test/purchases/addon/1/old.webp'])
		})
	})

	it("lets the gifter's partner upload a photo", async () => {
		const storage = makeFakeStorage()
		_setStorageForTesting(storage)
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const gifter = await makeUser(tx)
			const partner = await makeUser(tx, { partnerId: gifter.id })
			const list = await makeList(tx, { ownerId: owner.id })
			const addon = await makeListAddon(tx, { listId: list.id, userId: gifter.id })

			const result = await uploadListAddonImageImpl({ db: tx, userId: partner.id, addonId: addon.id, bytes: await makeTinyJpeg() })
			expect(result.kind).toBe('ok')
		})
	})

	it('refuses the list owner and an unrelated gifter', async () => {
		const storage = makeFakeStorage()
		_setStorageForTesting(storage)
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const gifter = await makeUser(tx)
			const otherGifter = await makeUser(tx)
			const list = await makeList(tx, { ownerId: owner.id })
			const addon = await makeListAddon(tx, { listId: list.id, userId: gifter.id })

			for (const userId of [owner.id, otherGifter.id]) {
				const result = await uploadListAddonImageImpl({ db: tx, userId, addonId: addon.id, bytes: await makeTinyJpeg() })
				expect(result).toMatchObject({ kind: 'error', reason: 'not-authorized' })
			}
			expect(storage.uploads).toHaveLength(0)
			const row = await tx.query.listAddons.findFirst({ where: eq(listAddons.id, addon.id), columns: { imageUrl: true } })
			expect(row?.imageUrl).toBeNull()
		})
	})

	it('returns not-found for a missing addon', async () => {
		_setStorageForTesting(makeFakeStorage())
		await withRollback(async tx => {
			const gifter = await makeUser(tx)
			const result = await uploadListAddonImageImpl({ db: tx, userId: gifter.id, addonId: 999_999, bytes: await makeTinyJpeg() })
			expect(result).toMatchObject({ kind: 'error', reason: 'not-found' })
		})
	})

	it('rejects bytes that are not an image', async () => {
		const storage = makeFakeStorage()
		_setStorageForTesting(storage)
		await withRollback(async tx => {
			const owner = await makeUser(tx)
			const gifter = await makeUser(tx)
			const list = await makeList(tx, { ownerId: owner.id })
			const addon = await makeListAddon(tx, { listId: list.id, userId: gifter.id })

			const result = await uploadListAddonImageImpl({ db: tx, userId: gifter.id, addonId: addon.id, bytes: Buffer.from('not an image') })

			expect(result).toMatchObject({ kind: 'error', reason: 'bad-mime' })
			expect(storage.uploads).toHaveLength(0)
		})
	})
})
