// lib/settings.ts
//
// Client-safe schema + types + defaults. Does NOT import from
// `@/lib/crypto/app-secret` because that module pulls in `node:crypto`,
// which can't be bundled for the browser. Server-side reads (decrypting
// envelope-shaped secrets in app_settings) and writes (encrypting before
// upsert) live in `src/lib/settings-loader.ts` so this module stays
// browser-safe for the admin form's type imports + the
// useAppSettings hook's runtime import of DEFAULT_APP_SETTINGS.

import { z } from 'zod'

import type { Database, SchemaDatabase } from '@/db'
import { appSettings } from '@/db/schema'
import type { ListType } from '@/db/schema/enums'
import { DEFAULT_TIME_ZONE, isValidTimeZone } from '@/lib/calendar-day'
import { isValidSearchUrlTemplate } from '@/lib/gift-suggestions/search-url'
import { DEFAULT_CURRENCY } from '@/lib/i18n/currency'
import { isLocale } from '@/lib/i18n/locales'

// 1) Shape of settings used across the app.
// Defaults live in DEFAULT_APP_SETTINGS below, NOT on the schema fields:
// `appSettingsSchema.partial()` would otherwise fill every absent field with
// its default and the upsert loop in updateAppSettings would clobber unrelated
// rows back to defaults on each toggle.

// Provider entry types (`scrapeProviders` array). Each entry registers as
// its own `ScrapeProvider` in the orchestrator chain, identified by
// `${type}:${id}` so the persisted `scraperId` column ties back to the
// admin-managed entry. Order in the array is the chain order; the admin
// reorders with drag handles.
//
// Secret fields (token / apiKey / customHeaders) are typed as plain
// strings here. The settings loader decrypts envelope-shaped JSONB rows
// to plaintext before passing data through Zod parse, and the write path
// encrypts strings to envelopes before upsert.
const baseEntryFields = {
	id: z.string().min(1).max(64),
	name: z.string().min(1).max(120),
	enabled: z.boolean(),
	// Tier determines when this provider runs: tier-1 entries fire in
	// parallel first, then tier 2 only if tier 1's merged result fell
	// below qualityThreshold, etc. The always-on `fetch-provider` is
	// implicit tier 0; configurable entries occupy tiers 1-5. Defaults
	// to 1 so existing rows keep behaving like "fire everything in
	// parallel and merge" until the admin demotes specific entries.
	tier: z.number().int().min(1).max(5).default(1),
	// Optional per-entry override for the orchestrator's per-provider
	// HTTP timeout (in ms). Empty/undefined means "inherit
	// scrapeProviderTimeoutMs". Useful when one slow scraper (Stagehand,
	// AI) needs more headroom than the global default without bumping
	// every other provider's budget.
	timeoutMs: z.number().int().positive().optional(),
}

const browserlessEntrySchema = z.object({
	...baseEntryFields,
	type: z.literal('browserless'),
	url: z.union([z.literal(''), z.url()]),
	token: z.string().max(500).optional(),
})

const flaresolverrEntrySchema = z.object({
	...baseEntryFields,
	type: z.literal('flaresolverr'),
	url: z.union([z.literal(''), z.url()]),
})

const browserbaseFetchEntrySchema = z.object({
	...baseEntryFields,
	type: z.literal('browserbase-fetch'),
	apiKey: z.string().max(500),
	proxies: z.boolean().default(true),
	allowRedirects: z.boolean().default(true),
})

const browserbaseStagehandEntrySchema = z.object({
	...baseEntryFields,
	type: z.literal('browserbase-stagehand'),
	apiKey: z.string().max(500),
	projectId: z.string().min(1).max(200),
	modelName: z.string().max(120).optional(),
	instruction: z.string().max(2000).optional(),
})

const customHttpEntrySchema = z.object({
	...baseEntryFields,
	type: z.literal('custom-http'),
	endpoint: z.union([z.literal(''), z.url()]),
	responseKind: z.enum(['html', 'json']),
	customHeaders: z.string().max(4000).optional(),
})

// AI extractor entry. Inherits LLM credentials from the AI config under
// /admin/ai-settings, so the entry itself only needs admin-managed
// metadata (name, enabled, tier). Migrated out of the hardcoded
// `ai-provider` singleton in commit B.
const aiEntrySchema = z.object({
	...baseEntryFields,
	type: z.literal('ai'),
	// Let Anthropic's servers fetch the page when the HTML the scraper has
	// does not yield what the run is missing (or there is no HTML). Only
	// acts when the default AI provider is Anthropic. Off unless set: it
	// adds model calls, and the provider requests the URL itself.
	webFetch: z.boolean().optional(),
})

// Custom Hono facade in front of browserless / flaresolverr / byparr /
// scrapfly that we deploy externally; see
// https://github.com/shawnphoffman/giftwrapt-scraper.
//
// Single endpoint: POST {endpoint}/fetch with X-Browser-Token header and
// {url} body, returns {html, finalUrl, status, ...} on success or
// {error: {code, message, retryable}, attempts} on failure. The facade's
// `auto` mode chains through the upstream solvers, so we treat it as a
// black box and only need endpoint + token here.
const giftwraptScraperEntrySchema = z.object({
	...baseEntryFields,
	type: z.literal('giftwrapt-scraper'),
	endpoint: z.union([z.literal(''), z.url()]),
	token: z.string().max(500),
})

// ScrapFly hosted scraping API (https://scrapfly.io). Hits
// `https://api.scrapfly.io/scrape?key=…&url=…` and returns JSON whose
// `result.content` field is the rendered HTML; we unwrap to a RawPage so
// the standard extractor runs. Toggles map to ScrapFly query params:
// `asp` enables anti-scraping protection (recommended), `render_js`
// enables a headless browser render. Note that both increase the credit
// cost per call. `country` (ISO 3166-1 alpha-2, e.g. `us`) pins the proxy
// location; without it ScrapFly picks one, and stores like Amazon then
// serve that country's page: no price when the item doesn't ship there,
// or a price in the local currency.
const scrapflyEntrySchema = z.object({
	...baseEntryFields,
	type: z.literal('scrapfly'),
	apiKey: z.string().max(500),
	asp: z.boolean().default(true),
	renderJs: z.boolean().default(false),
	country: z.union([z.literal(''), z.string().regex(/^[a-zA-Z]{2}$/)]).optional(),
})

export const scrapeProviderEntrySchema = z.discriminatedUnion('type', [
	browserlessEntrySchema,
	flaresolverrEntrySchema,
	browserbaseFetchEntrySchema,
	browserbaseStagehandEntrySchema,
	customHttpEntrySchema,
	aiEntrySchema,
	giftwraptScraperEntrySchema,
	scrapflyEntrySchema,
])

export type ScrapeProviderEntry = z.infer<typeof scrapeProviderEntrySchema>
export type BrowserlessEntry = Extract<ScrapeProviderEntry, { type: 'browserless' }>
export type FlaresolverrEntry = Extract<ScrapeProviderEntry, { type: 'flaresolverr' }>
export type BrowserbaseFetchEntry = Extract<ScrapeProviderEntry, { type: 'browserbase-fetch' }>
export type BrowserbaseStagehandEntry = Extract<ScrapeProviderEntry, { type: 'browserbase-stagehand' }>
export type CustomHttpEntry = Extract<ScrapeProviderEntry, { type: 'custom-http' }>
export type AiEntry = Extract<ScrapeProviderEntry, { type: 'ai' }>
export type GiftWraptScraperEntry = Extract<ScrapeProviderEntry, { type: 'giftwrapt-scraper' }>
export type ScrapflyEntry = Extract<ScrapeProviderEntry, { type: 'scrapfly' }>

export type ScrapeProviderType = ScrapeProviderEntry['type']

// Secret fields per discriminator. Used by the loader's decrypt-on-read
// pass and the write path's encrypt-on-write pass; declaring it once here
// keeps the two halves in sync.
export const SCRAPE_PROVIDER_SECRET_FIELDS: Record<ScrapeProviderType, ReadonlyArray<string>> = {
	browserless: ['token'],
	flaresolverr: [],
	'browserbase-fetch': ['apiKey'],
	'browserbase-stagehand': ['apiKey'],
	'custom-http': ['customHeaders'],
	ai: [],
	'giftwrapt-scraper': ['token'],
	scrapfly: ['apiKey'],
}

// OIDC sign-in (sign INTO GiftWrapt with an external IdP). Single
// provider per deployment; the admin form at /admin/auth manages it.
// `clientSecret` is a secret field stored encrypted at rest (envelope
// in `app_settings.value`); the loader decrypts before parse and the
// admin write path re-encrypts before upsert.
//
// Empty strings are accepted for optional URL fields so the form can
// distinguish "not set" from a placeholder. The loader normalizes
// empty strings to undefined where the better-auth plugin requires
// it.
export const oidcClientConfigSchema = z.object({
	// Master enable. When false, the genericOAuth plugin is loaded
	// with `config: []` (no-op) and the iOS capabilities probe
	// returns an empty `oidc[]`.
	enabled: z.boolean(),
	// OIDC discovery document URL (issuer + `/.well-known/openid-configuration`).
	// When set, the better-auth plugin fetches the four endpoints +
	// JWKS automatically. Leave the explicit URL fields empty to
	// rely on discovery; populate any of them to override.
	issuerUrl: z.string().max(2000),
	authorizationUrl: z.string().max(2000),
	tokenUrl: z.string().max(2000),
	userinfoUrl: z.string().max(2000),
	jwksUrl: z.string().max(2000),
	logoutUrl: z.string().max(2000),
	clientId: z.string().max(500),
	// Stored encrypted (envelope shape) at rest; the schema sees
	// plaintext after the loader runs.
	clientSecret: z.string().max(2000),
	// OAuth scopes; defaults to OIDC's standard ["openid","email","profile"]
	// when the array is empty.
	scopes: z.array(z.string().min(1).max(80)).max(20),
	// Admin-tunable label for the sign-in button. Falls back to
	// "Sign in with OpenID" when empty.
	buttonText: z.string().max(80),
	// How to reconcile a returning user whose IdP-provided email
	// matches an existing local account:
	// - 'none': always create a new local user (better-auth's default
	//   when there's no existing `account` row).
	// - 'email': match an existing user by email and link the OIDC
	//   account to it. Use when GiftWrapt was bootstrapped with
	//   email+password and admins now want to swap to OIDC without
	//   migrating users by hand.
	matchExistingUsersBy: z.enum(['none', 'email']),
	// When true, a successful sign-in for an unknown email creates a
	// new user. When false, only existing users (matched per
	// `matchExistingUsersBy`) can sign in.
	autoRegister: z.boolean(),
})

export type OidcClientConfig = z.infer<typeof oidcClientConfigSchema>

// Mobile app config (top-level since 2026-05). The redirect-URI
// whitelist gates BOTH passkey and OIDC sign-in from the mobile-API
// begin endpoints: the capabilities probe derives `passkey:
// list.length > 0`, and `/passkey/begin` + `/oidc/begin` validate
// the requested `redirectUri` against this list. Lives outside
// `oidcClient` because it isn't OIDC-specific; the canonical iOS
// app's scheme ships as the default so fresh deployments have
// passkey on out of the box.
export const mobileAppConfigSchema = z.object({
	// URL schemes the iOS mobile-API redirect leg is allowed to
	// bounce back through. The begin endpoints validate the
	// requested URI is on this list before issuing a token. One
	// scheme per line in the admin form; whitespace trimmed.
	// Default ships `wishlists://oauth` (the canonical iOS app's
	// CFBundleURLScheme); admins running a forked build with a
	// different scheme can replace it.
	redirectUris: z.array(z.string().min(1).max(200)).max(8),
})

export type MobileAppConfig = z.infer<typeof mobileAppConfigSchema>

// `clientSecret` is the only secret in this object today. Path is
// scoped to the `oidcClient` settings key.
export const OIDC_CLIENT_SECRET_FIELDS = ['clientSecret'] as const

// =====================================================================
// Barcode lookups (server-side; gates the iOS scan flow).
// =====================================================================
// Independent from URL scraping: single configured provider plus an
// optional scraper-backed fallback, its own cache, its own admin page.
// The iOS handoff is "result -> prepopulated add-item sheet", not a
// direct items write, so no items/schema coupling lives here.
export const barcodeSettingsSchema = z.object({
	enabled: z.boolean(),
	providerId: z.enum(['upcitemdb-trial', 'go-upc']),
	// Bearer token for Go-UPC. Stored encrypted at rest; the loader
	// decrypts envelope-shaped JSONB before this schema sees it.
	goUpcKey: z.string().max(500),
	// 0 disables caching entirely (every lookup re-fetches).
	cacheTtlHours: z.number().int().min(0),
})

export type BarcodeSettings = z.infer<typeof barcodeSettingsSchema>
export const BARCODE_SECRET_FIELDS = ['goUpcKey'] as const

export const appSettingsSchema = z.object({
	// Display title shown in the document <title>, PWA meta, OG tags, and
	// the sidebar header. Admin-editable from /admin; defaults to
	// 'GiftWrapt' until an admin changes it. Surfaced through the public
	// app-settings query so SSR and client hydration agree, preventing a
	// flash on first paint.
	appTitle: z.string().min(1).max(80),
	// Christmas list type gate. Renamed from `enableHolidayLists` (which
	// historically gated only `christmas`). The settings loader maps any
	// legacy `enableHolidayLists` row to this key on read so self-hosters
	// keep their toggle state across the upgrade.
	enableChristmasLists: z.boolean(),
	enableBirthdayLists: z.boolean(),
	enableTodoLists: z.boolean(),
	// Generic `holiday` list type gate (Easter, Mother's Day, Diwali, etc.,
	// via the curated catalog in src/lib/holidays.ts). Independent from
	// `enableChristmasLists`; christmas remains a first-class list type.
	enableGenericHolidayLists: z.boolean(),
	defaultListType: z.enum(['wishlist', 'christmas', 'birthday', 'giftideas', 'holiday', 'todos', 'test']),
	// Days after a birthday before claimed items are auto-archived.
	archiveDaysAfterBirthday: z.number().int().positive(),
	// Days after Dec 25 before claimed Christmas items are auto-archived.
	archiveDaysAfterChristmas: z.number().int().positive(),
	// Days after a generic holiday's end date before claimed items on
	// holiday-typed lists are auto-archived. Multi-day holidays (Hanukkah,
	// Diwali) archive against the end of the festival; single-day
	// holidays archive against the holiday date itself.
	archiveDaysAfterHoliday: z.number().int().positive(),
	// Maximum number of days past a list's event date that an edit-access
	// holder may defer (extend) the auto-archive/reveal. Caps the extension
	// date picker. 90 keeps annual events from deferring across the next
	// occurrence's cycle.
	maxArchiveDeferDays: z.number().int().positive(),
	// Whether birthday emails are sent: the day-of greeting and the reveal
	// email for birthday/wishlist lists.
	enableBirthdayEmails: z.boolean(),
	// Whether the reveal email is sent for Christmas lists.
	enableChristmasEmails: z.boolean(),
	// Whether the reveal email is sent for holiday lists.
	enableGenericHolidayEmails: z.boolean(),
	// Whether users can post comments on items.
	enableComments: z.boolean(),
	// Whether a notification email is sent to the list owner on new comments.
	enableCommentEmails: z.boolean(),
	// Whether gift exchange emails are sent (plan 39): "your assignment is
	// ready" when an admin presses Send Emails, and the automatic "your
	// assignment has changed". Read at send time. Off stops both emails and
	// nothing else.
	enableGiftExchangeEmails: z.boolean(),
	// =====================================================================
	// Pre-event broadcast reminders (Phase B). Each family sends one email
	// to every user when (today + leadDays) matches the event date, gated
	// by both the list-type master toggle and the email-master toggle.
	// =====================================================================
	enableBirthdayReminderEmails: z.boolean(),
	birthdayReminderLeadDays: z.number().int().min(1).max(365),
	enableChristmasReminderEmails: z.boolean(),
	christmasReminderLeadDays: z.number().int().min(1).max(365),
	enableHolidayReminderEmails: z.boolean(),
	holidayReminderLeadDays: z.number().int().min(1).max(365),
	// =====================================================================
	// Relationship reminders (Phase C). Replaces enableParentalRelations.
	// Each of the four families has independent master + lead-days + email
	// toggles. Mother's/Father's date math uses `relationshipRemindersCountry`.
	// Valentine's is Feb 14 globally; Anniversary uses users.partnerAnniversary.
	// =====================================================================
	enableMothersDayReminders: z.boolean(),
	mothersDayReminderLeadDays: z.number().int().min(1).max(365),
	enableMothersDayReminderEmails: z.boolean(),
	enableFathersDayReminders: z.boolean(),
	fathersDayReminderLeadDays: z.number().int().min(1).max(365),
	enableFathersDayReminderEmails: z.boolean(),
	enableValentinesDayReminders: z.boolean(),
	valentinesDayReminderLeadDays: z.number().int().min(1).max(365),
	enableValentinesDayReminderEmails: z.boolean(),
	enableAnniversaryReminders: z.boolean(),
	anniversaryReminderLeadDays: z.number().int().min(1).max(365),
	enableAnniversaryReminderEmails: z.boolean(),
	// ISO 3166-1 alpha-2. Mother's/Father's Day date resolution uses
	// this country (US default; resolved via the pre-computed
	// occurrences table). Valentine's and Anniversary are country-
	// independent.
	relationshipRemindersCountry: z.string().min(2).max(2),
	// IANA time zone the deployment's calendar runs on. Decides which
	// date "today" is for every scheduled job (auto-archive, birthday
	// emails, reminders, orphan cleanup, intelligence) and for the
	// archive-schedule banner. Crons fire at fixed UTC times, so pick a
	// schedule that lands after local midnight. See `lib/calendar-day.ts`.
	timeZone: z.string().refine(isValidTimeZone, 'Unknown time zone'),
	// The language a request renders in when the user has not chosen one and
	// their browser asks for nothing we offer, and the language of emails to
	// users with no choice stored. A locale code; see `lib/i18n/locales.ts`.
	defaultLocale: z.string().refine(value => value === '' || isLocale(value), 'Unknown language'),
	// The currency an amount is shown in when nothing says which it is in: an
	// item with no stored currency, and every purchase total (those carry no
	// currency of their own). A three-letter ISO 4217 code.
	defaultCurrency: z.string().regex(/^[A-Z]{3}$/, 'Use a three-letter currency code, like USD or EUR.'),
	// When true, item save (create/update) will fetch any non-storage
	// imageUrl, run it through the image pipeline, and persist the
	// resulting storage URL instead of the original. Best-effort: a
	// fetch/process failure leaves the original URL in place. No-op when
	// storage is not configured.
	mirrorExternalImagesOnSave: z.boolean(),
	// When true, signed-in users can see /settings/devices and mint
	// per-device API keys for the mobile companion app. Off by default
	// so the surface stays hidden until an admin opts in.
	enableMobileApp: z.boolean(),
	// When true, core acts as an OAuth server for MCP clients and serves
	// `/api/mcp`, the OAuth discovery documents, the consent page, the
	// `/admin/mcp` page, and `/settings/connected-apps`. Off by default;
	// while off none of those routes respond and no token works, so the
	// rest of the app is unaffected (see `docs/architecture/mcp.md`).
	enableMcp: z.boolean(),
	// When true, the security page shows a passkeys panel and the
	// sign-in page surfaces a "Sign in with a passkey" button. The
	// underlying better-auth endpoints stay live regardless; this
	// only gates the UI surface. Off by default so an operator on a
	// non-HTTPS LAN deploy (where WebAuthn won't work anyway) doesn't
	// confuse users with a broken affordance.
	enablePasskeys: z.boolean(),
	// When true, anyone who can reach the deployment can create an account.
	// When false, POST /api/auth/sign-up/email is refused and /sign-up redirects
	// to sign-in, unless the deployment has no admin yet (see
	// src/lib/sign-up-gate.ts). Admins and CLI scripts can always create users;
	// OIDC has its own `autoRegister` switch.
	enableSignUps: z.boolean(),
	// When true and OIDC is active, only admins may sign in with a password
	// (web and mobile), email sign-up is closed, and the sign-in page hides
	// the form unless it is opened as /sign-in?local=1. Has no effect while
	// OIDC is off. See src/lib/password-sign-in-gate.ts.
	passwordSignInAdminsOnly: z.boolean(),
	// OIDC sign-in (single external provider per deployment). Managed
	// from /admin/auth; takes effect after a server restart because
	// better-auth's `genericOAuth` plugin loads its provider list at
	// boot. See `oidcClientConfigSchema` above and the loader pass in
	// `src/lib/settings-loader.ts` that decrypts `clientSecret`.
	oidcClient: oidcClientConfigSchema,
	// Mobile app settings (top-level so the redirect-URI whitelist is
	// editable from /admin/auth without being buried in the OIDC card).
	// See `mobileAppConfigSchema` above. Gates passkey + OIDC begin
	// endpoints on the mobile API.
	mobileApp: mobileAppConfigSchema,
	// =====================================================================
	// URL scraping
	// =====================================================================
	// Per-provider HTTP timeout in ms.
	scrapeProviderTimeoutMs: z.number().int().positive(),
	// Overall budget for a single scrape request in ms (covers sequential
	// chain + parallel racers).
	scrapeOverallTimeoutMs: z.number().int().positive(),
	// Quality threshold the orchestrator uses to short-circuit the chain.
	scrapeQualityThreshold: z.number().int(),
	// How long an existing scrape row counts as "fresh" for dedup. Set to
	// zero to disable URL-based caching.
	scrapeCacheTtlHours: z.number().int().min(0),
	// AI-extractor toggles. Both default off and gate on the configured AI
	// provider being usable.
	scrapeAiProviderEnabled: z.boolean(),
	scrapeAiCleanTitlesEnabled: z.boolean(),
	// Configured scrape providers (0:N). Each entry registers as its own
	// provider in the orchestrator chain, identified by `${type}:${id}`.
	// Built-in providers (browserless, flaresolverr, browserbase-fetch,
	// browserbase-stagehand) and custom-http entries all live here so the
	// admin can manage them in one place; the always-on `fetch-provider`
	// and the parallel `ai-provider` stay wired separately.
	//
	// Order in the array is the chain order. fetch-provider runs first;
	// these run next in array order; ai-provider races in parallel.
	// Drag-reorder in the admin UI persists the new order via
	// `updateAppSettings({ scrapeProviders })`.
	scrapeProviders: z.array(scrapeProviderEntrySchema).max(16),
	// =====================================================================
	// Item import (bulk create + background scrape queue)
	// =====================================================================
	// Master switch for the bulk-import flow on the list-edit page. While
	// off, parse + bulk-create server fns reject and the cron tick exits
	// without claiming jobs. Defaults true so existing deployments don't
	// regress; admins can flip this to disable noisy import work in
	// resource-constrained environments.
	importEnabled: z.boolean(),
	// How many distinct users a single scrape-queue cron tick processes
	// before bailing for the next tick. Mirrors
	// `intelligenceUsersPerInvocation`; lower if cron times out, raise to
	// drain a backlog faster.
	scrapeQueueUsersPerInvocation: z.number().int().min(1).max(500),
	// Max parallel jobs PER USER inside one cron tick. Doubles as the
	// `LIMIT` on the per-user pull, so a single user's queue can't starve
	// other users on the same tick.
	scrapeQueueConcurrency: z.number().int().min(1).max(20),
	// Max attempts per job before flipping to `failed`. A failed job is
	// kept for diagnostics; the parent item retains whatever fields were
	// set at create time.
	scrapeQueueMaxAttempts: z.number().int().min(1).max(10),
	// =====================================================================
	// Intelligence (AI-assisted recommendations)
	// =====================================================================
	// Top-level on/off. When false, cron skips all users and the user-facing
	// page renders a "feature disabled" state.
	intelligenceEnabled: z.boolean(),
	// Cron regenerates recs when the user's last successful run finished at
	// least this many days ago. Engagement-independent: unread active recs
	// do NOT defer the refresh (the old `unread-recs-exist` guard is gone;
	// `persistBatch` replaces the batch and carries dismissed/applied
	// status forward by fingerprint, so re-running never piles them up).
	intelligenceRefreshIntervalDays: z.number().int().min(1).max(90),
	// Manual-refresh rate limit per user (minutes between manual triggers).
	intelligenceManualRefreshCooldownMinutes: z.number().int().min(1).max(1440),
	// Max items per analyzer prompt. Caps token usage on power users.
	intelligenceCandidateCap: z.number().int().min(1).max(500),
	// Max parallel users in a single cron tick. Avoids provider rate limits.
	intelligenceConcurrency: z.number().int().min(1).max(20),
	// How many users a single cron invocation processes before bailing for
	// the next tick. Lower if cron times out; raise for faster drain.
	intelligenceUsersPerInvocation: z.number().int().min(1).max(500),
	// Retention sweep windows (days). Sweep runs at the end of each cron
	// invocation. Both default to 30 days.
	intelligenceStaleRecRetentionDays: z.number().int().min(1).max(365),
	intelligenceRunStepsRetentionDays: z.number().int().min(1).max(365),
	// When true, runs go through the full pipeline (model calls, step
	// logging) but do NOT persist any `recommendations` rows. Run rows
	// and run-step rows are still written so admins can debug.
	intelligenceDryRun: z.boolean(),
	// Per-analyzer enable/disable. New analyzers default to enabled in code
	// (`Analyzer.enabledByDefault`); this map only stores admin overrides.
	intelligencePerAnalyzerEnabled: z.record(z.string(), z.boolean()),
	// Optional per-feature model name override (e.g. "claude-haiku-4-5" to
	// use a cheaper model for Intelligence than the global default). The
	// provider/apiKey/baseUrl come from the global AI config; the override
	// only swaps the model id within that provider. Null = "use the global
	// model name as-is."
	intelligenceModelOverride: z.union([z.null(), z.string().min(1).max(120)]),
	// Per-analyzer model override map: `{ "<analyzerId>": "<modelName>" }`.
	// Takes precedence over `intelligenceModelOverride` and the global AI
	// config's model name. Use this to point cheap analyzers (e.g.
	// duplicates, stale-items) at a smaller model while leaving the
	// grouping analyzer on the default. Empty map = no per-analyzer
	// overrides. The provider/apiKey/baseUrl are still taken from the
	// global AI config; only the model name changes.
	//
	// The batched facet-extraction pre-step resolves under the pseudo-
	// analyzer id 'enrichment'. When neither it nor
	// `intelligenceModelOverride` is set, enrichment DEFAULTS to the
	// provider's cheap tier where one is known to exist (anthropic ->
	// claude-haiku-4-5); set `{ "enrichment": "<model>" }` to override.
	// `intelligencePerAnalyzerEnabled["enrichment"] = false` disables the
	// pre-step entirely (facet-driven analyzers then run on whatever
	// analysis rows already exist).
	intelligenceAnalyzerModels: z.record(z.string(), z.string().min(1).max(120)),
	// Operator Digest email gates. `intelligenceEmailEnabled` is the master
	// kill switch for all intelligence email; `intelligenceEmailWeeklyDigestEnabled`
	// gates the operator digest specifically (both must be true, under
	// `intelligenceEnabled`). `intelligenceEmailTestRecipient`, when set,
	// redirects the scheduled send to that address only and is the target of
	// the "Send test now" button. Cadence/guard live in
	// src/lib/intelligence/operator-digest.ts (interval = refresh interval).
	intelligenceEmailEnabled: z.boolean(),
	intelligenceEmailWeeklyDigestEnabled: z.boolean(),
	intelligenceEmailTestRecipient: z.union([z.null(), z.email()]),
	// List-hygiene analyzer: how many days BEFORE an event qualifies as
	// "in-window" for nudges (convert / make public / create / set primary).
	// 45 means we start nudging 45 days before the event.
	intelligenceUpcomingWindowDays: z.number().int().min(1).max(365),
	// List-hygiene analyzer: the minimum days-until-event threshold below
	// which we stop firing convert/create/privacy recs. 1 means "we keep
	// nudging up through the day before; on the day-of we go quiet."
	// Converting close to the event still improves auto-archive coverage
	// (we never propose conversions AWAY from a matching type), so the
	// floor exists mostly to avoid same-day churn.
	intelligenceMinDaysBeforeEventForRecs: z.number().int().min(0).max(365),
	// List-hygiene analyzer: opt-in AI rename for the convert-public-list
	// branch. When false (default), the analyzer uses the existing regex
	// `renameForConvert` path verbatim. When true, the analyzer attempts
	// an AI rename per candidate (capped per-run, see analyzer code),
	// validates the response (length, banned-word probe, year/title
	// presence), and falls back to the regex name when the AI is
	// unavailable or the response fails validation. The proposed name is
	// baked into the rec at generation time; apply does NOT re-call the
	// AI. The prompt sees ONLY the current name, target list type, event
	// title, and event year — never item content, never claim data.
	intelligenceListHygieneRenameWithAi: z.boolean(),
	// List-hygiene analyzer: stale-public-list pass. Number of days that
	// must elapse after an event-bound list's relevant occurrence before
	// it is eligible to be flagged as stale. Defaults to 90 — past the
	// auto-archive cron's last sweep, past most "spoiler hold-back"
	// windows, and far enough that mistakenly flagging an actively-used
	// list is unlikely. Increasing this biases toward letting lists run
	// long (the spoiler-safety preference); decreasing surfaces clutter
	// sooner at higher risk of false positives.
	intelligenceStaleListPastEventDays: z.number().int().min(1).max(3650),
	// List-hygiene analyzer: stale-public-list pass. Number of months of
	// owner inactivity (no updates to the list itself OR any of its
	// items) before a list is eligible to be flagged as stale. Applies
	// to ALL list types including wishlists (which have no calendar
	// binding). 12 months matches the auto-archive yearly cadence and
	// the user's "run long" preference.
	intelligenceStaleListInactiveMonths: z.number().int().min(1).max(120),
	// =====================================================================
	// Barcode lookups (POST /api/mobile/v1/products/by-barcode). Off by
	// default - the iOS capabilities probe receives 503 until an admin
	// opts in.
	// =====================================================================
	barcode: barcodeSettingsSchema,
	// How long rows in the barcode Lookup History log
	// (`barcode_lookup_history`) are kept. Swept by the daily cleanup cron.
	barcodeLookupHistoryRetentionDays: z.number().int().min(1).max(730),
	// How many days of `cron_runs` history to keep. The daily verification-
	// cleanup tick sweeps rows older than this. 90 days = roughly one
	// quarter of operational history at five endpoints.
	cronRunsRetentionDays: z.number().int().min(0).max(365),
	// How long rows in the AI usage ledger (`ai_usage`) are kept. Swept by
	// the daily cleanup cron.
	aiUsageRetentionDays: z.number().int().min(1).max(730),
	// Optional ceiling on estimated AI spend per calendar month (UTC), in
	// US dollars. Null means no ceiling. Once the month's ledger total
	// reaches it, model calls are refused until the next month (the admin
	// connection test is exempt). Enforced in src/lib/ai-call.ts.
	aiMonthlyCostCeilingUsd: z.union([z.null(), z.number().min(0).max(100_000)]),
	// Prices for models the built-in cost table does not know, keyed by the
	// exact model name: US dollars per million input and output tokens.
	// Checked before the table in src/lib/ai-cost.ts. Without an entry an
	// unknown model is costed at the fallback rate, so the estimate and the
	// monthly ceiling drift for cheap or expensive models.
	aiModelRates: z.record(
		z.string().min(1).max(120),
		z.object({ inPerMTok: z.number().min(0).max(10_000), outPerMTok: z.number().min(0).max(10_000) })
	),
	// Photo to item: a vision call that fills in an item from an uploaded
	// photo. On by default so deployments that already had AI configured
	// keep the behavior they had before the toggle existed.
	aiPhotoExtractEnabled: z.boolean(),
	// Barcode clean-up: after a barcode provider finds a product, one text
	// call turns its raw title into a clean one and moves size and color
	// into notes lines. Off by default, like every AI feature added after
	// the photo flow. See src/lib/product-identify.ts.
	aiBarcodeIdentifyEnabled: z.boolean(),
	// Gift suggestions: a gifter asks for ideas for someone whose list they
	// can see. Off by default; it sends other people's list items to the AI
	// provider. What exactly is sent is spelled out in src/lib/ai-features.ts.
	aiGiftSuggestionsEnabled: z.boolean(),
	// Optional "Search" link on each gift suggestion: a URL with `{query}`
	// where the idea's title goes. The admin types any search or store page;
	// the app picks no provider. Null means no link. http(s) only. See
	// src/lib/gift-suggestions/search-url.ts.
	giftSuggestionsSearchUrl: z.union([
		z.null(),
		z.string().refine(isValidSearchUrlTemplate, 'Enter an http(s) URL that contains {query}, or leave it empty.'),
	]),
	// How long a user's last set of gift suggestions (`gift_suggestion_sets`)
	// is kept so reopening the dialog shows it again. Swept by the daily
	// cleanup cron.
	giftSuggestionRetentionDays: z.number().int().min(1).max(730),
	// Paste Text: an import source that turns pasted free text into item
	// drafts. Off by default. Only the pasted text is sent.
	aiPasteToItemsEnabled: z.boolean(),
	// Thank-you note drafts on the received-gifts page. Off by default.
	// Only first names and the titles of already-revealed gifts are sent.
	aiThankYouDraftsEnabled: z.boolean(),
	// Suggest Categories in a list's Categories dialog. Off by default.
	// Only the titles of the list's uncategorized items and its existing
	// category names are sent. Never available to child accounts.
	aiCategorySuggestionsEnabled: z.boolean(),
	// Relationship reminder emails (Mother's / Father's Day, Valentine's,
	// anniversary) include up to three things still open on the person's
	// lists. Plain ranking, no AI. Off by default.
	enableReminderPicks: z.boolean(),
	// =====================================================================
	// Observability (opt-in per deployment, default off)
	// =====================================================================
	// Runtime kill-switches for the two observability families. Each pairs
	// with an env var (SENTRY_DSN / METRICS_TOKEN) that owns the host /
	// secret; both env + toggle must be true to emit. See
	// src/lib/observability/config.ts for the per-request gate. Nothing
	// ever flows to a maintainer-controlled domain - operators point at
	// their own Sentry / Glitchtip / Prometheus.
	enableSentry: z.boolean(),
	enableMetrics: z.boolean(),
})

// 2) Default values in code (for when DB is empty or missing keys)
export const DEFAULT_APP_SETTINGS: z.infer<typeof appSettingsSchema> = {
	appTitle: 'GiftWrapt',
	enableChristmasLists: true,
	enableBirthdayLists: true,
	enableTodoLists: false,
	enableGenericHolidayLists: true,
	defaultListType: 'wishlist',
	archiveDaysAfterBirthday: 14,
	archiveDaysAfterChristmas: 14,
	archiveDaysAfterHoliday: 14,
	maxArchiveDeferDays: 90,
	enableBirthdayEmails: false,
	enableChristmasEmails: false,
	enableGenericHolidayEmails: false,
	enableComments: true,
	enableCommentEmails: false,
	enableGiftExchangeEmails: false,
	enableBirthdayReminderEmails: false,
	birthdayReminderLeadDays: 30,
	enableChristmasReminderEmails: false,
	christmasReminderLeadDays: 30,
	enableHolidayReminderEmails: false,
	holidayReminderLeadDays: 30,
	enableMothersDayReminders: false,
	mothersDayReminderLeadDays: 30,
	enableMothersDayReminderEmails: false,
	enableFathersDayReminders: false,
	fathersDayReminderLeadDays: 30,
	enableFathersDayReminderEmails: false,
	enableValentinesDayReminders: false,
	valentinesDayReminderLeadDays: 30,
	enableValentinesDayReminderEmails: false,
	enableAnniversaryReminders: false,
	anniversaryReminderLeadDays: 30,
	enableAnniversaryReminderEmails: false,
	relationshipRemindersCountry: 'US',
	timeZone: DEFAULT_TIME_ZONE,
	defaultLocale: '',
	defaultCurrency: DEFAULT_CURRENCY,
	mirrorExternalImagesOnSave: false,
	enableMobileApp: false,
	enableMcp: false,
	enablePasskeys: false,
	enableSignUps: true,
	passwordSignInAdminsOnly: false,
	oidcClient: {
		enabled: false,
		issuerUrl: '',
		authorizationUrl: '',
		tokenUrl: '',
		userinfoUrl: '',
		jwksUrl: '',
		logoutUrl: '',
		clientId: '',
		clientSecret: '',
		scopes: [],
		buttonText: '',
		matchExistingUsersBy: 'none' as const,
		autoRegister: true,
	},
	mobileApp: {
		redirectUris: ['wishlists://oauth'],
	},
	// Per-provider HTTP timeout. Hosted scrapers (Stagehand / AI on
	// heavy pages) routinely need >10s; bumped from 10s after
	// sec-review L5. Tune downward in /admin/scraping if you only run
	// fast providers.
	scrapeProviderTimeoutMs: 20_000,
	// Overall budget for a single scrape (covers the entire chain +
	// any parallel racers). Bumped from 20s for the same reason.
	scrapeOverallTimeoutMs: 45_000,
	scrapeQualityThreshold: 8,
	scrapeCacheTtlHours: 24,
	scrapeAiProviderEnabled: false,
	scrapeAiCleanTitlesEnabled: false,
	scrapeProviders: [],
	// Item import: on by default. Disabling hides the Import dropdown
	// and short-circuits the scrape-queue cron tick.
	importEnabled: true,
	scrapeQueueUsersPerInvocation: 25,
	scrapeQueueConcurrency: 3,
	scrapeQueueMaxAttempts: 3,
	// Intelligence: feature is off by default. Admin must explicitly enable.
	intelligenceEnabled: false,
	intelligenceRefreshIntervalDays: 7,
	intelligenceManualRefreshCooldownMinutes: 60,
	intelligenceCandidateCap: 50,
	intelligenceConcurrency: 3,
	intelligenceUsersPerInvocation: 25,
	intelligenceStaleRecRetentionDays: 30,
	intelligenceRunStepsRetentionDays: 30,
	intelligenceDryRun: false,
	intelligencePerAnalyzerEnabled: {},
	intelligenceModelOverride: null,
	intelligenceAnalyzerModels: {},
	intelligenceEmailEnabled: false,
	intelligenceEmailWeeklyDigestEnabled: false,
	intelligenceEmailTestRecipient: null,
	intelligenceUpcomingWindowDays: 45,
	intelligenceMinDaysBeforeEventForRecs: 1,
	intelligenceListHygieneRenameWithAi: false,
	intelligenceStaleListPastEventDays: 90,
	intelligenceStaleListInactiveMonths: 12,
	cronRunsRetentionDays: 90,
	barcodeLookupHistoryRetentionDays: 90,
	aiUsageRetentionDays: 90,
	aiMonthlyCostCeilingUsd: null,
	aiModelRates: {},
	aiPhotoExtractEnabled: true,
	aiBarcodeIdentifyEnabled: false,
	aiGiftSuggestionsEnabled: false,
	giftSuggestionsSearchUrl: null,
	giftSuggestionRetentionDays: 90,
	aiPasteToItemsEnabled: false,
	aiThankYouDraftsEnabled: false,
	aiCategorySuggestionsEnabled: false,
	enableReminderPicks: false,
	barcode: {
		enabled: false,
		providerId: 'upcitemdb-trial' as const,
		goUpcKey: '',
		cacheTtlHours: 720,
	},
	enableSentry: false,
	enableMetrics: false,
}

export type AppSettings = z.infer<typeof appSettingsSchema>

// 3) Helper to load raw key/value rows from DB. Server-only (Database
// type only resolves on the server), but written here so the loader can
// import a single source of truth.
export async function loadRawSettings(db: Database | SchemaDatabase): Promise<Record<string, unknown>> {
	const rows = await db.select().from(appSettings)
	return Object.fromEntries(rows.map(r => [r.key, r.value]))
}

// 4) Lightweight envelope-shape detector. Doesn't import the crypto
// module so it's safe to keep here; `decryptAppSecret` is called by the
// server-only loader after this guard returns true.
export function looksLikeEncryptedEnvelope(value: unknown): boolean {
	if (!value || typeof value !== 'object') return false
	const v = value as Record<string, unknown>
	return v.v === 1 && typeof v.iv === 'string' && typeof v.tag === 'string' && typeof v.data === 'string'
}

// Public-safe projection of a fully-loaded (decrypted) AppSettings
// object. The unauthenticated `fetchAppSettings` server fn returns this
// on every request, so anything it leaves in place is world-readable.
// Every family the loader decrypts on read (SCRAPE_PROVIDER_SECRET_FIELDS,
// BARCODE_SECRET_FIELDS, OIDC_CLIENT_SECRET_FIELDS) must be stripped or
// blanked here; a regression test walks the output for secret-shaped keys
// so a new secret field added to the schema fails loudly instead of
// leaking by default.
export function toPublicAppSettings(full: AppSettings): AppSettings {
	return {
		...full,
		scrapeProviders: [],
		barcode: { ...full.barcode, goUpcKey: '' },
		oidcClient: { ...full.oidcClient, clientSecret: '' },
	}
}

// Admin-gated list types. `wishlist` and `giftideas` are always available
// (the former is the universal default, the latter has its own role gate).
// Returns true when the type is admin-disabled. Lives here (alongside
// AppSettings) so apply paths in src/api/intelligence.ts can pre-validate
// without statically importing from the server-only _lists-impl module.
export function isListTypeDisabled(type: ListType, settings: AppSettings): boolean {
	if (type === 'christmas') return !settings.enableChristmasLists
	if (type === 'birthday') return !settings.enableBirthdayLists
	if (type === 'holiday') return !settings.enableGenericHolidayLists
	if (type === 'todos') return !settings.enableTodoLists
	return false
}
