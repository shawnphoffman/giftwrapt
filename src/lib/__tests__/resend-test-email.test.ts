// Loaded up front, with the file's other imports. The catalog is thousands
// of small modules; importing it for the first time inside a test or a hook
// is slow enough under full-suite load to hit their timeouts.
import '@/paraglide/messages.js'

import { beforeEach, describe, expect, it, vi } from 'vitest'

// The first test in this file is sensitive to cold-transform latency
// when the full suite runs in parallel: `@/lib/resend` pulls in a fan
// of React Email templates and the message catalog that vitest has to
// transform on first import. The default 5s per-test timeout is sometimes too tight under
// heavy concurrent compile load. Tests themselves are fast (~0.5s each
// once cached), so we raise the timeout for headroom.
vi.setConfig({ testTimeout: 60_000 })

vi.mock('@/env', () => ({
	env: {
		RESEND_API_KEY: 're_bad_key',
		RESEND_FROM_EMAIL: 'from@example.com',
		RESEND_FROM_NAME: undefined,
		RESEND_BCC_ADDRESS: undefined,
		LOG_LEVEL: 'silent',
		LOG_PRETTY: false,
		BETTER_AUTH_SECRET: 'test-secret',
	},
}))

vi.mock('@/db', () => {
	// `from()` must be both awaitable (for loadRawSettings -> getAppSettings)
	// and chainable with `.where()` (for resolveEmailConfig). Make it a thenable
	// with a `.where()` method.
	const fromResult = () => {
		const promise = Promise.resolve([] as Array<unknown>)
		return Object.assign(promise, { where: () => Promise.resolve([] as Array<unknown>) })
	}
	const emptyQuery = {
		select: () => ({ from: () => fromResult() }),
	}
	return { db: emptyQuery }
})

// Stub the email template `sendTestEmail` lazy-imports for kind: 'test'.
// Resolving the real React Email template under the heavy parallel test
// pass can exceed the per-test timeout; this test exercises error
// propagation from the Resend client, not template rendering.
vi.mock('@/emails/test-email', () => ({
	default: () => null,
}))
vi.mock('@/emails/intelligence-operator-digest', () => ({
	default: () => null,
}))

const sendMock = vi.fn()
vi.mock('resend', () => ({
	// A regular function, not an arrow: the code under test calls `new Resend()`,
	// and Vitest 4 no longer lets an arrow-function mock be constructed.
	Resend: vi.fn().mockImplementation(function () {
		return { emails: { send: sendMock } }
	}),
}))

describe('sendTestEmail error propagation', () => {
	beforeEach(() => {
		// NOTE: we intentionally do NOT call `vi.resetModules()` here. Each
		// test re-imports `@/lib/resend` but vitest will reuse the cached
		// transformed module, so the only per-test state we need to reset is
		// the mocked Resend `send` function. Module-resetting forces vitest
		// to re-transform the full email-template subtree every test, which
		// blew the per-test timeout in the heavy parallel suite.
		sendMock.mockReset()
	})

	it('throws the Resend error message when send returns { error }', async () => {
		sendMock.mockResolvedValue({
			data: null,
			error: { message: 'API key is invalid', name: 'validation_error', statusCode: 401 },
		})
		const { sendTestEmail } = await import('@/lib/resend')
		await expect(sendTestEmail('test', 'qa@example.com')).rejects.toThrow('API key is invalid')
	})

	it('throws a generic message when the error has no message field', async () => {
		sendMock.mockResolvedValue({ data: null, error: { statusCode: 500 } })
		const { sendTestEmail } = await import('@/lib/resend')
		await expect(sendTestEmail('test', 'qa@example.com')).rejects.toThrow(/resend rejected/i)
	})

	it('resolves normally when send returns { data }', async () => {
		sendMock.mockResolvedValue({ data: { id: 'email-123' }, error: null })
		const { sendTestEmail } = await import('@/lib/resend')
		await expect(sendTestEmail('test', 'qa@example.com')).resolves.toMatchObject({ data: { id: 'email-123' } })
	})
})

describe('never sends to the From address', () => {
	beforeEach(() => {
		sendMock.mockReset()
		sendMock.mockResolvedValue({ data: { id: 'email-123' }, error: null })
	})

	it('sendTestEmail throws instead of falling back to From when no recipient or BCC is set', async () => {
		const { sendTestEmail } = await import('@/lib/resend')
		await expect(sendTestEmail()).rejects.toThrow(/no recipient/i)
		expect(sendMock).not.toHaveBeenCalled()
	})

	it('sendOperatorDigestEmail sends one email per recipient, addressed to that recipient', async () => {
		const { sendOperatorDigestEmail } = await import('@/lib/resend')
		await sendOperatorDigestEmail(['a@example.com', 'b@example.com'], {} as never, 'subject')
		expect(sendMock).toHaveBeenCalledTimes(2)
		const payloads = sendMock.mock.calls.map(c => c[0])
		expect(payloads.map(p => p.to)).toEqual(['a@example.com', 'b@example.com'])
		for (const p of payloads) {
			expect(p.bcc).toBeUndefined()
			expect(JSON.stringify([p.to, p.cc, p.bcc])).not.toContain('from@example.com')
		}
	})

	it('sendOperatorDigestEmail throws when every send fails', async () => {
		sendMock.mockResolvedValue({ data: null, error: { message: 'bounced' } })
		const { sendOperatorDigestEmail } = await import('@/lib/resend')
		await expect(sendOperatorDigestEmail(['a@example.com'], {} as never, 'subject')).rejects.toThrow('bounced')
	})
})
