// OpenID Connect RP-initiated logout (issue 117). When someone with an OIDC
// account signs out, the sign-out page sends the browser on to the identity
// provider's logout URL (the admin's `oidcClient.logoutUrl`), so the provider
// session ends too and the next OIDC click asks again. People with no OIDC
// account, and deployments with no logout URL set, sign out as before.
//
// The session does not record how it was signed in, so "has an OIDC account"
// stands in for "signed in with OIDC". Someone with both a password and a
// linked OIDC account is sent through the provider's logout either way, which
// is harmless: with no provider session left the provider sends them back.

import { and, desc, eq } from 'drizzle-orm'

import { db } from '@/db'
import { account } from '@/db/schema'
import { env } from '@/env'
import { createLogger } from '@/lib/logger'
import { isOidcActive } from '@/lib/password-sign-in-gate'
import { getAppSettings } from '@/lib/settings-loader'

const log = createLogger('auth:oidc-logout')

/** The better-auth provider id OIDC accounts are stored under (see `buildGenericOAuthPlugins`). */
const OIDC_PROVIDER_ID = 'oidc'

/** Where the identity provider sends the browser back to after logging out. */
export function postLogoutRedirectUri(): string {
	return new URL('/sign-in', env.BETTER_AUTH_URL || 'http://localhost:3001').href
}

/**
 * The URL to send this user to after GiftWrapt's own sign-out, or null to go
 * straight to `/sign-in`. Null unless OIDC is working, a logout URL is set,
 * and the user has an OIDC account.
 */
export async function idpLogoutUrlFor(userId: string): Promise<string | null> {
	const settings = await getAppSettings(db)
	const logoutUrl = settings.oidcClient.logoutUrl.trim()
	if (logoutUrl.length === 0) return null
	if (!(await isOidcActive(settings))) return null

	let url: URL
	try {
		url = new URL(logoutUrl)
	} catch {
		log.warn('OIDC logout URL is not a valid URL; skipping identity provider logout')
		return null
	}
	if (url.protocol !== 'https:' && url.protocol !== 'http:') {
		log.warn({ protocol: url.protocol }, 'OIDC logout URL is not http(s); skipping identity provider logout')
		return null
	}

	const rows = await db
		.select({ idToken: account.idToken })
		.from(account)
		.where(and(eq(account.userId, userId), eq(account.providerId, OIDC_PROVIDER_ID)))
		.orderBy(desc(account.updatedAt))
		.limit(1)
	if (rows.length === 0) return null

	const idToken = rows[0].idToken
	if (idToken) url.searchParams.set('id_token_hint', idToken)
	url.searchParams.set('client_id', settings.oidcClient.clientId)
	url.searchParams.set('post_logout_redirect_uri', postLogoutRedirectUri())
	return url.href
}
