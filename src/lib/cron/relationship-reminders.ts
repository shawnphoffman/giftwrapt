// Phase C relationship-reminders cron. Supersedes
// `parental-reminders.ts` with a four-family fan-out:
//
//   - Mother's Day: per-user, fires if today + leadDays === next
//     occurrence of Mother's Day in `relationshipRemindersCountry`, AND
//     the user has at least one `userRelationLabels.label='mother'` row.
//   - Father's Day: same pattern, `label='father'`.
//   - Valentine's Day: next occurrence of the country's Valentine's
//     holiday (`valentinesSlug`, e.g. June 12 in Brazil), falling back
//     to Feb 14 when the catalog has no entry; fires for users with
//     `partnerId IS NOT NULL`.
//   - Anniversary: fires for each user whose `partnerAnniversary` date
//     (month/day) is exactly leadDays away. Both partners get the email
//     because anniversary is mirrored to both rows in `users`.
//
// Mother's / Father's Day reuse the existing parental-relations email
// (HolidayName/leadDays/people props); Valentine's and Anniversary have
// their own dedicated templates.

import { and, eq, inArray, sql } from 'drizzle-orm'

import type { SchemaDatabase } from '@/db'
import { dependents, userRelationLabels, users } from '@/db/schema'
import type { RelationLabel } from '@/db/schema/enums'
import { calendarDayInZone } from '@/lib/calendar-day'
import { isSameUtcDay } from '@/lib/custom-holidays'
import { fanOutToGuardians } from '@/lib/guardian-emails'
import { fathersDaySlug, getCatalogEntry, mothersDaySlug, nextOccurrence, valentinesSlug } from '@/lib/holidays'
import { createLogger } from '@/lib/logger'
import { sendParentsDayReminderEmail, sendPartnerAnniversaryReminderEmail, sendValentinesDayReminderEmail } from '@/lib/resend'

import { loadReminderPicks, type ReminderPerson } from './reminder-picks'

const log = createLogger('cron:relationship-reminders')

// Picks for the reader's own copy of a reminder. Guardian copies (the
// `fanOutToGuardians` calls below) never get them: a child's guardian is
// often the very person the reminder is about, and picks are built from
// that person's list in the gifter view. A failure here must not cost
// the reader their reminder, so it degrades to "no picks".
async function picksFor(db: SchemaDatabase, viewerId: string, people: ReadonlyArray<ReminderPerson>) {
	try {
		const picks = await loadReminderPicks({ db, viewerId, people })
		return picks.length ? picks : undefined
	} catch (err) {
		log.warn({ err: err instanceof Error ? err.message : String(err) }, 'reminder picks failed; sending without them')
		return undefined
	}
}

export type RelationshipRemindersResult = {
	mothersDayReminders: number
	fathersDayReminders: number
	valentinesDayReminders: number
	anniversaryReminders: number
}

type Args = {
	db: SchemaDatabase
	now: Date
	settings: {
		relationshipRemindersCountry: string
		enableMothersDayReminders: boolean
		mothersDayReminderLeadDays: number
		enableMothersDayReminderEmails: boolean
		enableFathersDayReminders: boolean
		fathersDayReminderLeadDays: number
		enableFathersDayReminderEmails: boolean
		enableValentinesDayReminders: boolean
		valentinesDayReminderLeadDays: number
		enableValentinesDayReminderEmails: boolean
		enableAnniversaryReminders: boolean
		anniversaryReminderLeadDays: number
		enableAnniversaryReminderEmails: boolean
		// Deployment time zone; decides which date "today" is. Defaults to UTC.
		timeZone?: string
		// Add up to three still-open picks from the person's lists to the
		// reader's own copy of each reminder. Optional so existing callers
		// keep working; absent means off.
		enableReminderPicks?: boolean
	}
}

export async function relationshipRemindersImpl({ db, now: instant, settings }: Args): Promise<RelationshipRemindersResult> {
	// Every sender below does UTC-calendar math on `now`, so it gets the
	// deployment's date (as UTC midnight) rather than the raw instant.
	const now = calendarDayInZone(instant, settings.timeZone)
	const withPicks = settings.enableReminderPicks === true
	const out: RelationshipRemindersResult = {
		mothersDayReminders: 0,
		fathersDayReminders: 0,
		valentinesDayReminders: 0,
		anniversaryReminders: 0,
	}

	if (settings.enableMothersDayReminders && settings.enableMothersDayReminderEmails) {
		out.mothersDayReminders = await sendParentLabelReminders(
			db,
			now,
			'mother',
			mothersDaySlug(settings.relationshipRemindersCountry),
			settings.mothersDayReminderLeadDays,
			settings.relationshipRemindersCountry,
			withPicks
		)
	}
	if (settings.enableFathersDayReminders && settings.enableFathersDayReminderEmails) {
		out.fathersDayReminders = await sendParentLabelReminders(
			db,
			now,
			'father',
			fathersDaySlug(settings.relationshipRemindersCountry),
			settings.fathersDayReminderLeadDays,
			settings.relationshipRemindersCountry,
			withPicks
		)
	}
	if (settings.enableValentinesDayReminders && settings.enableValentinesDayReminderEmails) {
		out.valentinesDayReminders = await sendValentinesReminders(
			db,
			now,
			settings.valentinesDayReminderLeadDays,
			settings.relationshipRemindersCountry,
			withPicks
		)
	}
	if (settings.enableAnniversaryReminders && settings.enableAnniversaryReminderEmails) {
		out.anniversaryReminders = await sendAnniversaryReminders(db, now, settings.anniversaryReminderLeadDays, withPicks)
	}

	return out
}

async function sendParentLabelReminders(
	db: SchemaDatabase,
	now: Date,
	label: RelationLabel,
	catalogKey: string,
	leadDays: number,
	country: string,
	withPicks: boolean
): Promise<number> {
	const target = new Date(now)
	target.setUTCDate(target.getUTCDate() + leadDays)
	const occurrence = await nextOccurrence(country, catalogKey, now, db)
	if (!occurrence || !isSameUtcDay(occurrence, target)) return 0

	const rows = await db
		.select({
			userId: userRelationLabels.userId,
			userEmail: users.email,
			userLocale: users.locale,
			targetUserId: userRelationLabels.targetUserId,
			targetDependentId: userRelationLabels.targetDependentId,
		})
		.from(userRelationLabels)
		.innerJoin(users, eq(users.id, userRelationLabels.userId))
		.where(and(eq(userRelationLabels.label, label), eq(users.banned, false)))

	if (rows.length === 0) return 0

	const targetUserIds = Array.from(new Set(rows.map(r => r.targetUserId).filter((x): x is string => Boolean(x))))
	const targetDepIds = Array.from(new Set(rows.map(r => r.targetDependentId).filter((x): x is string => Boolean(x))))
	const targetUsers = targetUserIds.length
		? await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(inArray(users.id, targetUserIds))
		: []
	const targetDeps = targetDepIds.length
		? await db.select({ id: dependents.id, name: dependents.name }).from(dependents).where(inArray(dependents.id, targetDepIds))
		: []
	const userNameById = new Map(targetUsers.map(u => [u.id, u.name ?? u.email]))
	const depNameById = new Map(targetDeps.map(d => [d.id, d.name]))

	type Recipient = { email: string; locale: string | null; people: Array<{ name: string }>; targets: Array<ReminderPerson> }
	const byUserId = new Map<string, Recipient>()
	for (const row of rows) {
		const name = row.targetUserId
			? userNameById.get(row.targetUserId)
			: row.targetDependentId
				? depNameById.get(row.targetDependentId)
				: undefined
		if (!name) continue
		const existing = byUserId.get(row.userId) ?? { email: row.userEmail, locale: row.userLocale, people: [], targets: [] }
		existing.people.push({ name })
		existing.targets.push(
			row.targetUserId ? { kind: 'user', id: row.targetUserId, name } : { kind: 'dependent', id: row.targetDependentId ?? '', name }
		)
		byUserId.set(row.userId, existing)
	}

	const entry = await getCatalogEntry(country, catalogKey, db)
	const holidayName = entry?.name ?? catalogKey

	let sent = 0
	for (const [userId, recipient] of byUserId.entries()) {
		try {
			const picks = withPicks ? await picksFor(db, userId, recipient.targets) : undefined
			await sendParentsDayReminderEmail(recipient.email, {
				holidayName,
				relation: label,
				leadDays,
				people: recipient.people,
				picks,
				locale: recipient.locale,
			})
			sent += 1
		} catch {
			/* logged in resend */
		}
		await fanOutToGuardians(db, userId, g =>
			sendParentsDayReminderEmail(g.email, { holidayName, relation: label, leadDays, people: recipient.people, locale: g.locale })
		)
	}
	return sent
}

async function sendValentinesReminders(
	db: SchemaDatabase,
	now: Date,
	leadDays: number,
	country: string,
	withPicks: boolean
): Promise<number> {
	const target = new Date(now)
	target.setUTCDate(target.getUTCDate() + leadDays)
	const occurrence = await nextOccurrence(country, valentinesSlug(country), now, db)
	const isValentines = occurrence ? isSameUtcDay(occurrence, target) : target.getUTCMonth() === 1 && target.getUTCDate() === 14
	if (!isValentines) return 0

	const rows = await db
		.select({ id: users.id, email: users.email, name: users.name, locale: users.locale, partnerId: users.partnerId })
		.from(users)
		.where(sql`${users.partnerId} IS NOT NULL AND ${users.banned} = false`)

	if (rows.length === 0) return 0
	const partnerIds = rows.map(r => r.partnerId!).filter(Boolean)
	const partners = partnerIds.length
		? await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(inArray(users.id, partnerIds))
		: []
	const partnerNameById = new Map(partners.map(p => [p.id, p.name ?? p.email]))

	let sent = 0
	for (const u of rows) {
		const partnerName = u.partnerId ? partnerNameById.get(u.partnerId) : undefined
		if (!partnerName) continue
		try {
			const picks = withPicks && u.partnerId ? await picksFor(db, u.id, [{ kind: 'user', id: u.partnerId, name: partnerName }]) : undefined
			await sendValentinesDayReminderEmail(u.email, { name: u.name ?? u.email, partnerName, leadDays, picks, locale: u.locale })
			sent += 1
		} catch {
			/* logged in resend */
		}
		await fanOutToGuardians(db, u.id, g =>
			sendValentinesDayReminderEmail(g.email, { name: u.name ?? u.email, partnerName, leadDays, locale: g.locale })
		)
	}
	return sent
}

async function sendAnniversaryReminders(db: SchemaDatabase, now: Date, leadDays: number, withPicks: boolean): Promise<number> {
	const target = new Date(now)
	target.setUTCDate(target.getUTCDate() + leadDays)
	const month = target.getUTCMonth() + 1 // 1-12
	const day = target.getUTCDate()

	// SQL date comparison on month/day. partnerAnniversary is stored as
	// a date string 'YYYY-MM-DD'. Extract MM and DD via substring.
	const rows = await db
		.select({
			id: users.id,
			email: users.email,
			name: users.name,
			locale: users.locale,
			partnerId: users.partnerId,
			anniversary: users.partnerAnniversary,
		})
		.from(users)
		.where(
			sql`${users.partnerAnniversary} IS NOT NULL
				AND ${users.partnerId} IS NOT NULL
				AND ${users.banned} = false
				AND CAST(substr(${users.partnerAnniversary}, 6, 2) AS INTEGER) = ${month}
				AND CAST(substr(${users.partnerAnniversary}, 9, 2) AS INTEGER) = ${day}`
		)

	if (rows.length === 0) return 0
	const partnerIds = rows.map(r => r.partnerId!).filter(Boolean)
	const partners = partnerIds.length
		? await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(inArray(users.id, partnerIds))
		: []
	const partnerNameById = new Map(partners.map(p => [p.id, p.name ?? p.email]))

	let sent = 0
	for (const u of rows) {
		const partnerName = u.partnerId ? partnerNameById.get(u.partnerId) : undefined
		if (!partnerName) continue
		try {
			const picks = withPicks && u.partnerId ? await picksFor(db, u.id, [{ kind: 'user', id: u.partnerId, name: partnerName }]) : undefined
			await sendPartnerAnniversaryReminderEmail(u.email, { name: u.name ?? u.email, partnerName, leadDays, picks, locale: u.locale })
			sent += 1
		} catch {
			/* logged in resend */
		}
		await fanOutToGuardians(db, u.id, g =>
			sendPartnerAnniversaryReminderEmail(g.email, { name: u.name ?? u.email, partnerName, leadDays, locale: g.locale })
		)
	}
	return sent
}
