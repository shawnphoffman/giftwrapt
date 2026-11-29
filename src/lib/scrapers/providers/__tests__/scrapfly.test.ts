import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/env', () => ({
	env: {
		LOG_LEVEL: 'silent',
		LOG_PRETTY: false,
		BETTER_AUTH_SECRET: 'test-secret',
	},
}))

import type { ScrapflyEntry } from '@/lib/settings'

import type { ScrapeContext } from '../../types'
import { createScrapflyProvider } from '../scrapfly'

const TEST_ENTRY: ScrapflyEntry = {
	type: 'scrapfly',
	id: 'test',
	name: 'ScrapFly Test',
	enabled: true,
	tier: 4,
	apiKey: 'sf_key_123',
	asp: true,
	renderJs: false,
}

function silentLogger(): ScrapeContext['logger'] {
	const noop = () => {}
	const fn = noop as unknown as ScrapeContext['logger']
	return new Proxy({} as object, { get: (_, p) => (p === 'child' ? () => fn : noop) }) as ScrapeContext['logger']
}

function makeCtx(url: string): ScrapeContext {
	return { url, signal: new AbortController().signal, logger: silentLogger(), perAttemptTimeoutMs: 5000 }
}

const PRODUCT_HTML = '<html><head><title>Widget</title></head><body><h1>Widget</h1><p>A product page.</p></body></html>'

let requestedUrls: Array<URL> = []

beforeEach(() => {
	requestedUrls = []
	vi.stubGlobal('fetch', (input: RequestInfo) => {
		requestedUrls.push(new URL(typeof input === 'string' ? input : input.url))
		const body = { result: { url: 'https://example.com/p', status_code: 200, content: PRODUCT_HTML } }
		return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } }))
	})
})

afterEach(() => {
	vi.unstubAllGlobals()
})

async function requestFor(overrides: Partial<ScrapflyEntry>): Promise<URL> {
	const provider = createScrapflyProvider({ ...TEST_ENTRY, ...overrides })
	await provider.fetch(makeCtx('https://example.com/p'))
	expect(requestedUrls).toHaveLength(1)
	return requestedUrls[0]
}

describe('scrapfly provider country', () => {
	it('sends the configured country, lowercased', async () => {
		const url = await requestFor({ country: 'US' })
		expect(url.searchParams.get('country')).toBe('us')
	})

	it('leaves country off when it is not set', async () => {
		const url = await requestFor({})
		expect(url.searchParams.has('country')).toBe(false)
	})

	it('leaves country off when it is empty', async () => {
		const url = await requestFor({ country: '' })
		expect(url.searchParams.has('country')).toBe(false)
	})

	it('still sends the other params', async () => {
		const url = await requestFor({ country: 'gb', renderJs: true })
		expect(url.searchParams.get('key')).toBe('sf_key_123')
		expect(url.searchParams.get('url')).toBe('https://example.com/p')
		expect(url.searchParams.get('asp')).toBe('true')
		expect(url.searchParams.get('render_js')).toBe('true')
	})
})
