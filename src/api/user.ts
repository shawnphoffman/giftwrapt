import { createServerFn } from '@tanstack/react-start'
import { deleteCookie, getRequestHeaders, setCookie } from '@tanstack/react-start/server'
import { APIError } from 'better-auth/api'
import { and, asc, eq, ne, notInArray } from 'drizzle-orm'
import { z } from 'zod'

import { updateUserLocaleImpl } from '@/api/_user-locale-impl'
import { db } from '@/db'
import type { BirthMonth } from '@/db/schema'
import { userRelationships, users } from '@/db/schema'
import { env } from '@/env'
import { auth } from '@/lib/auth'
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from '@/lib/i18n/locales'
import { createLogger, loggingMiddleware } from '@/lib/logger'
import { applyPartnerAndAnniversary, ChildPartnerError, PartnerUnavailableError } from '@/lib/partner-update'
import { notBanned, ownersHidingFrom } from '@/lib/people'
import { LIMITS } from '@/lib/validation/limits'
import { authMiddleware } from '@/middleware/auth'
import { revokeAllDevicesImpl } from '@/server/mobile-api/devices'

const passwordLog = createLogger('password-change')

const updateProfileInputSchema = z.object({
	name: z.string().min(1).max(LIMITS.SHORT_NAME),
	birthMonth: z.string().max(20).nullable().optional(),
	birthDay: z.number().int().min(1).max(31).nullable().optional(),
	birthYear: z.number().int().min(1900).max(new Date().getFullYear()).nullable().optional(),
	partnerId: z.string().max(LIMITS.SHORT_ID).nullable().optional(),
	// YYYY-MM-DD string; `null` clears. Ignored when the user has no
	// partner (whether they already had none or just cleared it in the
	// same submit). Bidirectionally mirrored onto the partner's row.
	partnerAnniversary: z.union([z.iso.date(), z.literal(''), z.null()]).optional(),
})

const updatePasswordInputSchema = z.object({
	currentPassword: z.string().min(1).max(LIMITS.PASSWORD),
	newPassword: z.string().min(8).max(LIMITS.PASSWORD),
})

// Get potential partners for the current user (non-child users excluding current user)
export const getPotentialPartners = createServerFn({
	method: 'GET',
})
	.middleware([authMiddleware, loggingMiddleware])
	.handler(async ({ context }) => {
		const currentUserId = context.session.user.id

		// People who set the current user to `none` are gone for them. The
		// current partner always stays so the form can show who it is.
		const me = await db.query.users.findFirst({ where: eq(users.id, currentUserId), columns: { partnerId: true } })
		const hidden = (await ownersHidingFrom(currentUserId, db)).filter(id => id !== me?.partnerId)

		// Fetch all non-child users except current user
		const potentialPartners = await db.query.users.findMany({
			where: and(
				ne(users.id, currentUserId),
				ne(users.role, 'child'),
				notBanned(),
				hidden.length > 0 ? notInArray(users.id, hidden) : undefined
			),
			orderBy: [asc(users.name), asc(users.email)],
			columns: {
				id: true,
				name: true,
				email: true,
				image: true,
				role: true,
				partnerId: true,
			},
		})

		return potentialPartners
	})

// Get recipients eligible for a gift-ideas list: anyone the current user could
// plausibly buy gifts for, i.e. any user except themselves and anyone who has
// explicitly hidden their lists from the current user.
export const getGiftIdeasRecipients = createServerFn({
	method: 'GET',
})
	.middleware([authMiddleware, loggingMiddleware])
	.handler(async ({ context }) => {
		const currentUserId = context.session.user.id

		const blockers = await db
			.select({ ownerUserId: userRelationships.ownerUserId })
			.from(userRelationships)
			.where(and(eq(userRelationships.viewerUserId, currentUserId), eq(userRelationships.accessLevel, 'none')))
		const blockedOwnerIds = blockers.map(b => b.ownerUserId)

		const recipients = await db.query.users.findMany({
			where: and(ne(users.id, currentUserId), notBanned(), blockedOwnerIds.length > 0 ? notInArray(users.id, blockedOwnerIds) : undefined),
			orderBy: [asc(users.name), asc(users.email)],
			columns: {
				id: true,
				name: true,
				email: true,
				image: true,
				role: true,
			},
		})

		return recipients
	})

// Update user profile.
//
// Why the body is inline (not extracted to a top-level `*Impl`): this
// handler references `auth.api.updateUser`, which lives in
// `@/lib/auth.ts`. That module evaluates `env.TRUSTED_ORIGINS` at top
// level. As long as the `auth` reference stays inside the
// `.handler(...)` callback, TanStack Start's strip removes it from the
// client bundle and Rollup tree-shakes the `auth` import. Lifting it
// into a top-level `*Impl` function keeps the reference alive (the
// strip only touches handler bodies), the import survives, and the
// client bundle blows up at first paint with t3-env's "server-side
// variable on the client" guard. Same trap to avoid in any other
// `src/api/*.ts` file that touches `@/lib/auth` (or another
// top-level-env-reading module).
export const updateUserProfile = createServerFn({
	method: 'POST',
})
	.middleware([authMiddleware, loggingMiddleware])
	.inputValidator((data: z.infer<typeof updateProfileInputSchema>) => updateProfileInputSchema.parse(data))
	.handler(async ({ context, data }) => {
		const userId = context.session.user.id
		const currentPartnerId = context.session.user.partnerId || null

		const updateData: {
			name?: string
			birthMonth?: BirthMonth | null
			birthDay?: number | null
			birthYear?: number | null
			partnerId?: string | null
			partnerAnniversary?: string | null
		} = {}

		updateData.name = data.name
		if (data.birthMonth !== undefined) {
			updateData.birthMonth = (data.birthMonth || null) as BirthMonth | null
		}
		if (data.birthDay !== undefined) {
			updateData.birthDay = data.birthDay ?? null
		}
		if (data.birthYear !== undefined) {
			updateData.birthYear = data.birthYear ?? null
		}

		const newPartnerId = data.partnerId !== undefined ? data.partnerId || null : undefined
		const newAnniversary = data.partnerAnniversary !== undefined ? data.partnerAnniversary || null : undefined

		// The child-cannot-have-a-partner rule (either side) is enforced
		// centrally in `applyPartnerAndAnniversary`, which throws
		// `ChildPartnerError`; it surfaces to the profile form as a toast.

		// A thrown error reaches the browser as its English message and nothing
		// else, so the one refusal a person can act on comes back as a reason
		// the form can put into words.
		let result
		try {
			result = await db.transaction(async tx => {
				const { selfUpdates } = await applyPartnerAndAnniversary(tx, {
					userId,
					currentPartnerId,
					newPartnerId,
					newAnniversary,
				})
				Object.assign(updateData, selfUpdates)
				return await tx.update(users).set(updateData).where(eq(users.id, userId))
			})
		} catch (err) {
			if (err instanceof ChildPartnerError) return { success: false as const, reason: 'child-partner' as const }
			if (err instanceof PartnerUnavailableError) return { success: false as const, reason: 'partner-unavailable' as const }
			throw err
		}

		if (result.rowCount === 0) {
			throw new Error('Failed to update user')
		}

		// The partner fields were written above and aren't accepted here. This
		// call also rewrites the session cookie from the updated row, which is how
		// the session picks up the new partner.
		await auth.api.updateUser({
			body: {
				name: data.name,
				...(data.birthDay !== undefined && { birthDay: data.birthDay ?? null }),
				...(data.birthMonth !== undefined && { birthMonth: data.birthMonth || null }),
				...(data.birthYear !== undefined && { birthYear: data.birthYear ?? null }),
			},
			headers: getRequestHeaders(),
		})

		return { success: true as const, rowsUpdated: result.rowCount }
	})

export { updateProfileInputSchema as UpdateProfileInputSchema }

// Update user password.
//
// On success we revoke every OTHER access path so the password change
// actually behaves like a "kick everyone out" signal:
//
//   - `revokeOtherSessions: true` tells better-auth to wipe every
//     entry in the `session` table that isn't the current request's.
//     The user stays signed in here; every other browser/tab gets a
//     401 on the next nav.
//   - `revokeAllDevicesImpl(userId)` deletes every row in the `apikey`
//     table for this user. iOS catches the next 401 as the global
//     sign-out signal (matches the documented revoke-all contract in
//     `src/server/mobile-api/devices.ts`).
//
// The reset-password flow has equivalent wiring in `@/lib/auth`
// (`emailAndPassword.revokeSessionsOnPasswordReset` and `onPasswordReset`).
// See `docs/security/2026-05-checklist-audit.md` §47 follow-up.
export const updateUserPassword = createServerFn({
	method: 'POST',
})
	.middleware([authMiddleware, loggingMiddleware])
	.inputValidator((data: z.infer<typeof updatePasswordInputSchema>) => updatePasswordInputSchema.parse(data))
	.handler(async ({ context, data }) => {
		// Better Auth's changePassword throws on failure. A wrong current
		// password comes back as a reason so the form can say so in the reader's
		// language; anything else is unexpected and still throws.
		try {
			await auth.api.changePassword({
				body: {
					currentPassword: data.currentPassword,
					newPassword: data.newPassword,
					revokeOtherSessions: true,
				},
				headers: getRequestHeaders(),
			})
		} catch (err) {
			if (err instanceof APIError && err.body?.code === 'INVALID_PASSWORD') {
				return { success: false as const, reason: 'invalid-password' as const }
			}
			throw err
		}

		const userId = context.session.user.id
		const revoked = await revokeAllDevicesImpl(userId)
		passwordLog.info({ userId, revokedKeys: revoked.revoked }, 'password change: revoked mobile apiKeys')

		return { success: true as const }
	})

// Saves the signed-in user's language, or clears it (null) to follow the
// browser and the deployment default again. Also updates the `gw-locale`
// cookie the server reads on every request, so the caller only has to reload
// the page to see the new language.
export const updateUserLocale = createServerFn({
	method: 'POST',
})
	.middleware([authMiddleware, loggingMiddleware])
	.inputValidator((data: { locale: string | null }) => z.object({ locale: z.string().max(35).nullable() }).parse(data))
	.handler(async ({ context, data }) => {
		const result = await updateUserLocaleImpl({ userId: context.session.user.id, locale: data.locale, dbx: db })
		if (result.kind === 'error') return result
		if (result.locale) {
			// Same rule as the auth cookies: Secure whenever the deployment is
			// served over HTTPS.
			const secure = (env.BETTER_AUTH_URL ?? '').startsWith('https://') && !env.INSECURE_COOKIES
			setCookie(LOCALE_COOKIE, result.locale, { path: '/', maxAge: LOCALE_COOKIE_MAX_AGE, sameSite: 'lax', secure, httpOnly: false })
		} else {
			deleteCookie(LOCALE_COOKIE, { path: '/' })
		}
		return result
	})
