import { endOfDay, startOfDay } from 'date-fns'

import { formatDate } from '@/lib/i18n/format'
import { m } from '@/paraglide/messages.js'

export type TimeframePreset = '30d' | '60d' | '6m' | '12m' | 'all'

export type TimeframeValue = { kind: 'preset'; preset: TimeframePreset } | { kind: 'custom'; from: Date; to: Date }

export const TIMEFRAME_PRESETS: ReadonlyArray<TimeframePreset> = ['30d', '60d', '6m', '12m', 'all']

// "Last 30 days".
export function timeframePresetLabel(preset: TimeframePreset): string {
	switch (preset) {
		case '30d':
			return m.timeframe_30d()
		case '60d':
			return m.timeframe_60d()
		case '6m':
			return m.timeframe_6m()
		case '12m':
			return m.timeframe_12m()
		case 'all':
			return m.timeframe_all()
	}
}

// The compact form for a segmented control: "30d", "6m".
export function timeframePresetShortLabel(preset: TimeframePreset): string {
	switch (preset) {
		case '30d':
			return m.timeframe_short_30d()
		case '60d':
			return m.timeframe_short_60d()
		case '6m':
			return m.timeframe_short_6m()
		case '12m':
			return m.timeframe_short_12m()
		case 'all':
			return m.timeframe_all()
	}
}

export function presetCutoff(preset: TimeframePreset): Date | null {
	if (preset === 'all') return null
	const now = Date.now()
	switch (preset) {
		case '30d':
			return new Date(now - 30 * 24 * 60 * 60 * 1000)
		case '60d':
			return new Date(now - 60 * 24 * 60 * 60 * 1000)
		case '6m': {
			const d = new Date()
			d.setMonth(d.getMonth() - 6)
			return d
		}
		case '12m': {
			const d = new Date()
			d.setFullYear(d.getFullYear() - 1)
			return d
		}
	}
}

export function matchesTimeframe(date: Date | string, value: TimeframeValue): boolean {
	const d = typeof date === 'string' ? new Date(date) : date
	if (value.kind === 'preset') {
		const cutoff = presetCutoff(value.preset)
		if (!cutoff) return true
		return d >= cutoff
	}
	const from = startOfDay(value.from).getTime()
	const to = endOfDay(value.to).getTime()
	const t = d.getTime()
	return t >= from && t <= to
}

export function formatTimeframeLabel(value: TimeframeValue): string {
	if (value.kind === 'preset') {
		return timeframePresetLabel(value.preset)
	}
	const sameYear = value.from.getFullYear() === value.to.getFullYear()
	const sameDay = startOfDay(value.from).getTime() === startOfDay(value.to).getTime()
	const withYear = { month: 'short', day: 'numeric', year: 'numeric' } as const
	if (sameDay) return formatDate(value.from, withYear)
	if (sameYear) return `${formatDate(value.from, { month: 'short', day: 'numeric' })} – ${formatDate(value.to, withYear)}`
	return `${formatDate(value.from, withYear)} – ${formatDate(value.to, withYear)}`
}

export const PRESET_DEFAULT: TimeframeValue = { kind: 'preset', preset: '6m' }

// Stable string form for things that need a serializable key, e.g.
// React Query keys. Two `TimeframeValue`s with the same effective
// window resolve to the same string.
export function serializeTimeframe(value: TimeframeValue): string {
	if (value.kind === 'preset') return value.preset
	return `custom:${startOfDay(value.from).toISOString()}:${endOfDay(value.to).toISOString()}`
}

// The form a remembered choice takes in localStorage (see
// `useStoredTimeframe`). A custom range keeps its exact instants so it
// reads back as the same local days it was picked as.
export function encodeTimeframe(value: TimeframeValue): string {
	if (value.kind === 'preset') return JSON.stringify({ kind: 'preset', preset: value.preset })
	return JSON.stringify({ kind: 'custom', from: value.from.toISOString(), to: value.to.toISOString() })
}

// Null for anything that is not a value `encodeTimeframe` wrote: storage
// is user-editable and outlives the code that wrote it.
export function decodeTimeframe(raw: string | null): TimeframeValue | null {
	if (!raw) return null
	let parsed: unknown
	try {
		parsed = JSON.parse(raw)
	} catch {
		return null
	}
	if (typeof parsed !== 'object' || parsed === null) return null
	const v = parsed as { kind?: unknown; preset?: unknown; from?: unknown; to?: unknown }
	if (v.kind === 'preset') {
		const preset = TIMEFRAME_PRESETS.find(p => p === v.preset)
		return preset ? { kind: 'preset', preset } : null
	}
	if (v.kind === 'custom' && typeof v.from === 'string' && typeof v.to === 'string') {
		const from = new Date(v.from)
		const to = new Date(v.to)
		if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) return null
		return { kind: 'custom', from, to }
	}
	return null
}
