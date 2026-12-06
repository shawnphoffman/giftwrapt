import { describe, expect, it } from 'vitest'

import { decodeTimeframe, encodeTimeframe, TIMEFRAME_PRESETS } from '@/lib/timeframe'

describe('timeframe storage form', () => {
	it('round-trips every preset', () => {
		for (const preset of TIMEFRAME_PRESETS) {
			expect(decodeTimeframe(encodeTimeframe({ kind: 'preset', preset }))).toEqual({ kind: 'preset', preset })
		}
	})

	it('round-trips a custom range', () => {
		const value = { kind: 'custom' as const, from: new Date(2026, 0, 5), to: new Date(2026, 2, 9) }
		expect(decodeTimeframe(encodeTimeframe(value))).toEqual(value)
	})

	it.each([
		['nothing stored', null],
		['an empty string', ''],
		['not JSON', '30d'],
		['a non-object', '42'],
		['an unknown preset', '{"kind":"preset","preset":"90d"}'],
		['an unknown kind', '{"kind":"rolling"}'],
		['an invalid date', '{"kind":"custom","from":"nope","to":"2026-01-01T00:00:00.000Z"}'],
		['a reversed range', '{"kind":"custom","from":"2026-02-01T00:00:00.000Z","to":"2026-01-01T00:00:00.000Z"}'],
	])('rejects %s', (_label, raw) => {
		expect(decodeTimeframe(raw)).toBeNull()
	})
})
