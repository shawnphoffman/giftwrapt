import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { fetchSignOutRedirect } from '@/api/sign-out'
import { SignOutPageContent } from '@/components/auth/sign-out-page'
import { signOut } from '@/lib/auth-client'
import { errorText, UserFacingError } from '@/lib/i18n/errors'
import { forgetSkeletonShapes } from '@/lib/skullet'
import { m } from '@/paraglide/messages.js'
import { pageHead } from '@/routes/-head'

export const Route = createFileRoute('/(auth)/sign-out')({
	head: pageHead(() => m.page_sign_out()),
	component: SignOut,
})

function SignOut() {
	const navigate = useNavigate()
	const router = useRouter()
	const queryClient = useQueryClient()
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		const handleSignOut = async () => {
			// Race the better-auth call against a 4s ceiling so a hung
			// network or a serverless cold-start DB stall doesn't leave the
			// user stuck on "Signing out...". The browser cookie still goes
			// out as soon as the response comes back; if it never does, the
			// next route's middleware/sign-in flow will treat the cookie as
			// stale and clear it.
			const SIGN_OUT_TIMEOUT_MS = 4_000
			// Drop every client-side cache so the next user doesn't see the
			// previous user's data: queryClient is a module-level singleton
			// (root-provider.tsx) and TanStack DB collections (db-collections/)
			// share it, so clearing here drains both. router.invalidate()
			// forces loaders to refetch on the next route.
			const purgeCaches = async () => {
				queryClient.clear()
				forgetSkeletonShapes()
				await router.invalidate()
			}
			try {
				// Ask where to go next while the session still exists: for an
				// OIDC account with a logout URL set, that is the identity
				// provider's logout, so its session ends too (issue 117). A
				// failure here only costs that step, never the sign-out.
				const signOutAndFindRedirect = async (): Promise<string | null> => {
					const idpLogoutUrl = await fetchSignOutRedirect()
						.then(r => r.idpLogoutUrl)
						.catch(() => null)
					await signOut()
					return idpLogoutUrl
				}
				const idpLogoutUrl = await Promise.race([
					signOutAndFindRedirect(),
					new Promise<never>((_, reject) =>
						setTimeout(() => reject(new UserFacingError(m.auth_sign_out_timed_out())), SIGN_OUT_TIMEOUT_MS)
					),
				])
				await purgeCaches()
				if (idpLogoutUrl) {
					window.location.assign(idpLogoutUrl)
					return
				}
				navigate({ to: '/sign-in' })
			} catch (err) {
				await purgeCaches()
				setError(errorText(err, m.auth_sign_out_failed()))
				setTimeout(() => {
					navigate({ to: '/sign-in' })
				}, 2000)
			}
		}

		handleSignOut()
	}, [navigate, router, queryClient])

	return <SignOutPageContent error={error} />
}
