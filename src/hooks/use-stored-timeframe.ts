import { useCallback, useMemo, useSyncExternalStore } from 'react'

import { decodeTimeframe, encodeTimeframe, type TimeframeValue } from '@/lib/timeframe'

// One key per page, so each page remembers its own range.
export type TimeframePageKey = 'purchases' | 'received' | 'recent-items' | 'recent-comments'

const storageKey = (page: TimeframePageKey) => `giftwrapt:timeframe:${page}`

// The `storage` event only fires in other tabs, so same-tab writes notify
// through this set.
const listeners = new Set<() => void>()

// Where a choice lives for the rest of the visit when localStorage throws
// (some private windows), so the control still works there.
const memory = new Map<string, string>()

function subscribe(onChange: () => void): () => void {
	listeners.add(onChange)
	window.addEventListener('storage', onChange)
	return () => {
		listeners.delete(onChange)
		window.removeEventListener('storage', onChange)
	}
}

function read(page: TimeframePageKey): string | null {
	try {
		return window.localStorage.getItem(storageKey(page))
	} catch {
		return memory.get(storageKey(page)) ?? null
	}
}

/**
 * A page's date range, remembered in localStorage across visits. The
 * server and the hydrating render use `fallback` (storage is not readable
 * there), then the stored choice takes over; client-side navigation reads
 * it on the first render. `fallback` must be a stable reference.
 */
export function useStoredTimeframe(page: TimeframePageKey, fallback: TimeframeValue): [TimeframeValue, (next: TimeframeValue) => void] {
	const raw = useSyncExternalStore(
		subscribe,
		() => read(page),
		() => null
	)
	const value = useMemo(() => decodeTimeframe(raw) ?? fallback, [raw, fallback])

	const setValue = useCallback(
		(next: TimeframeValue) => {
			try {
				window.localStorage.setItem(storageKey(page), encodeTimeframe(next))
			} catch {
				memory.set(storageKey(page), encodeTimeframe(next))
			}
			listeners.forEach(l => l())
		},
		[page]
	)

	return [value, setValue]
}
