// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Lists about a dependent the viewer guards come back from getMyLists in
// their own `dependents` bucket, never in the owned or editable ones, so the
// picker has to offer that bucket or a guardian cannot reach those lists.

let categories: Array<{ id: number; name: string; sortOrder: number }> = []
let myLists: Record<string, unknown> = {}
const seenCategoryQueries: Array<{ listId: string; enabled: boolean }> = []

vi.mock('@tanstack/react-router', () => ({ useRouter: () => ({ navigate: vi.fn() }) }))
vi.mock('@tanstack/react-query', () => ({
	useQuery: (options: { queryKey: ReadonlyArray<unknown>; enabled?: boolean }) => {
		if (options.queryKey[0] === 'list-categories') {
			seenCategoryQueries.push({ listId: String(options.queryKey[1]), enabled: options.enabled !== false })
			return { data: options.enabled === false ? undefined : { kind: 'ok', categories } }
		}
		return { data: myLists }
	},
	useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))
vi.mock('@/api/categories', () => ({ getListCategories: vi.fn() }))
vi.mock('@/api/items', () => ({ createItem: vi.fn() }))
vi.mock('@/api/lists', () => ({ getMyLists: vi.fn() }))
vi.mock('@/api/uploads', () => ({ uploadItemImage: vi.fn() }))
vi.mock('@/hooks/use-storage-status', () => ({ useStorageStatus: () => ({ configured: false }) }))
vi.mock('@/hooks/use-app-settings', () => ({ useAppSetting: () => 'USD' }))
vi.mock('@/lib/storage/client-resize', () => ({ resizeImageForUpload: vi.fn() }))
vi.mock('@/lib/use-scrape-url', () => ({
	useScrapeUrl: () => ({ state: { phase: 'idle' }, start: vi.fn(), cancel: vi.fn(), reset: vi.fn() }),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../image-picker', () => ({ ImagePicker: () => null }))
vi.mock('../scrape-progress-alert', () => ({ ScrapeProgressAlert: () => null }))

import { AddItemDialog } from '../add-item-dialog'

const dependentGroup = {
	dependentId: 'dep-1',
	dependentName: 'Iggy & Rosie',
	lists: [
		{ id: 130, name: 'Pet Christmas', type: 'christmas', isPrivate: false, isPrimary: false },
		{ id: 131, name: 'Pet Chores', type: 'todos', isPrivate: false, isPrimary: false },
	],
}

describe('AddItemDialog dependent lists', () => {
	afterEach(cleanup)

	beforeEach(() => {
		categories = []
		seenCategoryQueries.length = 0
		globalThis.ResizeObserver = class {
			observe() {}
			unobserve() {}
			disconnect() {}
		} as unknown as typeof ResizeObserver
	})

	it("picks a guarded dependent's list when it is the only one", () => {
		myLists = { public: [], private: [], giftIdeas: [], editable: [], children: [], dependents: [dependentGroup] }
		render(<AddItemDialog open onOpenChange={() => {}} />)
		expect(screen.getByRole('combobox', { name: 'List' }).textContent).toContain('Pet Christmas')
		expect(seenCategoryQueries.at(-1)).toEqual({ listId: '130', enabled: true })
	})

	it('still defaults to the primary list when the viewer has one', () => {
		myLists = {
			public: [{ id: 7, name: 'Wishlist', type: 'wishlist', isPrivate: false, isPrimary: true }],
			private: [],
			giftIdeas: [],
			editable: [],
			children: [],
			dependents: [dependentGroup],
		}
		render(<AddItemDialog open onOpenChange={() => {}} />)
		expect(screen.getByRole('combobox', { name: 'List' }).textContent).toContain('Wishlist')
	})
})
