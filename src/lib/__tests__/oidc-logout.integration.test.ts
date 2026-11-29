// OpenID Connect RP-initiated logout (issue 117): after GiftWrapt's own
// sign-out, someone with an OIDC account is sent on to the identity
// provider's logout URL, so the provider session ends too. Only when OIDC is
// working, a logout URL is set, and the user has an OIDC account.

import { inArray, like } from 'drizzle-orm'
import { afterEach, describe, expect, it } from 'vitest'

import { db } from '@/db'
import { account, appSettings, users } from '@/db/schema'
import { idpLogoutUrlFor, postLogoutRedirectUri } from '@/lib/oidc-logout'
import { setOidcLoadedAtBoot } from '@/lib/password-sign-in-gate'
import { encryptOidcClientSecrets } from '@/lib/settings-loader'

const EMAIL_PREFIX = 'oidc-logout-'
const LOGOUT_URL = 'https://idp.test/application/o/giftwrapt/end-session/'

async function setOidc(opts: { enabled?: boolean; logoutUrl?: string } = {}): Promise<void> {
	const value = encryptOidcClientSecrets({
		enabled: opts.enabled ?? true,
		issuerUrl: 'https://idp.test/application/o/giftwrapt',
		authorizationUrl: '',
		tokenUrl: '',
		userinfoUrl: '',
		jwksUrl: '',
		logoutUrl: opts.logoutUrl ?? LOGOUT_URL,
		clientId: 'test-client-id',
		clientSecret: 'test-client-secret',
		scopes: [],
		buttonText: '',
		matchExistingUsersBy: 'none',
		autoRegister: true,
	})
	await db.insert(appSettings).values({ key: 'oidcClient', value }).onConflictDoUpdate({ target: appSettings.key, set: { value } })
}

async function createUser(): Promise<string> {
	const id = `oidc-logout-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
	await db.insert(users).values({ id, name: 'Logout User', email: `${EMAIL_PREFIX}${id}@test.local` })
	return id
}

async function linkAccount(userId: string, providerId: string, idToken: string | null = null): Promise<void> {
	await db.insert(account).values({ id: `${userId}-${providerId}`, accountId: `${userId}-sub`, providerId, userId, idToken })
}

describe('idpLogoutUrlFor', () => {
	afterEach(async () => {
		const created = await db
			.select({ id: users.id })
			.from(users)
			.where(like(users.email, `${EMAIL_PREFIX}%`))
		if (created.length > 0) {
			await db.delete(users).where(
				inArray(
					users.id,
					created.map(u => u.id)
				)
			)
		}
		await db.delete(appSettings).where(inArray(appSettings.key, ['oidcClient']))
		setOidcLoadedAtBoot(false)
	})

	it('sends an OIDC account to the logout URL with the id token, client id and a way back', async () => {
		await setOidc()
		setOidcLoadedAtBoot(true)
		const userId = await createUser()
		await linkAccount(userId, 'oidc', 'the-id-token')

		const result = await idpLogoutUrlFor(userId)

		expect(result).not.toBeNull()
		const url = new URL(result!)
		expect(`${url.origin}${url.pathname}`).toBe(LOGOUT_URL)
		expect(url.searchParams.get('id_token_hint')).toBe('the-id-token')
		expect(url.searchParams.get('client_id')).toBe('test-client-id')
		expect(url.searchParams.get('post_logout_redirect_uri')).toBe(postLogoutRedirectUri())
		expect(postLogoutRedirectUri().endsWith('/sign-in')).toBe(true)
	})

	it('keeps a query string already on the logout URL, and leaves out a missing id token', async () => {
		await setOidc({ logoutUrl: 'https://idp.test/logout?tenant=family' })
		setOidcLoadedAtBoot(true)
		const userId = await createUser()
		await linkAccount(userId, 'oidc')

		const url = new URL((await idpLogoutUrlFor(userId))!)

		expect(url.searchParams.get('tenant')).toBe('family')
		expect(url.searchParams.has('id_token_hint')).toBe(false)
		expect(url.searchParams.get('client_id')).toBe('test-client-id')
	})

	it('does nothing for someone with no OIDC account', async () => {
		await setOidc()
		setOidcLoadedAtBoot(true)
		const userId = await createUser()
		await linkAccount(userId, 'credential')

		expect(await idpLogoutUrlFor(userId)).toBeNull()
	})

	it('does nothing when no logout URL is set', async () => {
		await setOidc({ logoutUrl: '' })
		setOidcLoadedAtBoot(true)
		const userId = await createUser()
		await linkAccount(userId, 'oidc', 'the-id-token')

		expect(await idpLogoutUrlFor(userId)).toBeNull()
	})

	it('does nothing while OIDC is off or was not loaded at boot', async () => {
		const userId = await createUser()
		await linkAccount(userId, 'oidc', 'the-id-token')

		await setOidc({ enabled: false })
		setOidcLoadedAtBoot(true)
		expect(await idpLogoutUrlFor(userId)).toBeNull()

		await setOidc()
		setOidcLoadedAtBoot(false)
		expect(await idpLogoutUrlFor(userId)).toBeNull()
	})

	it('ignores a logout URL that is not an http(s) URL', async () => {
		setOidcLoadedAtBoot(true)
		const userId = await createUser()
		await linkAccount(userId, 'oidc', 'the-id-token')

		await setOidc({ logoutUrl: 'not a url' })
		expect(await idpLogoutUrlFor(userId)).toBeNull()

		await setOidc({ logoutUrl: 'javascript:alert(1)' })
		expect(await idpLogoutUrlFor(userId)).toBeNull()
	})
})
