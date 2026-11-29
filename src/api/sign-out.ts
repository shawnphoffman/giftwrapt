// Server function for the sign-out page: where to send the browser after
// GiftWrapt's own sign-out (issue 117). It is called before `signOut()`,
// while the session still exists. Without a session `authMiddleware`
// refuses it, which the sign-out page treats as "nowhere else to go".

import { createServerFn } from '@tanstack/react-start'

import { loggingMiddleware } from '@/lib/logger'
import { idpLogoutUrlFor } from '@/lib/oidc-logout'
import { authMiddleware } from '@/middleware/auth'

export type SignOutRedirect = { idpLogoutUrl: string | null }

export const fetchSignOutRedirect = createServerFn({ method: 'POST' })
	.middleware([authMiddleware, loggingMiddleware])
	.handler(async ({ context }): Promise<SignOutRedirect> => {
		return { idpLogoutUrl: await idpLogoutUrlFor(context.session.user.id) }
	})
