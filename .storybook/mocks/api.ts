/**
 * Aliased in place of `@/api/*` for Storybook.
 *
 * The real API modules use `createServerFn` from @tanstack/react-start and
 * import server-only code (`@/db`, auth middleware, etc.). Pulling those into
 * the browser bundle means Storybook would try to load Drizzle + Postgres at
 * render time. Instead, we replace every API module with this stub so the
 * components can import names without dragging in the server.
 *
 * Only names that are actually imported at module-evaluation time need to
 * exist here. The stubs no-op; stories should not trigger server actions.
 */

import { MAX_ITEM_SEARCH_RESULTS, MIN_ITEM_SEARCH_QUERY_LENGTH, tokenizeItemSearchQuery } from '@/lib/item-search'
import { DEFAULT_APP_SETTINGS } from '@/lib/settings'

type OkResult = { kind: 'ok' }
const ok = (): Promise<OkResult> => Promise.resolve({ kind: 'ok' })
const emptyArray = (): Promise<Array<unknown>> => Promise.resolve([])

// @/api/items
export const createItem = ok
export const updateItem = ok
export const deleteItem = ok
export const archiveItem = ok
export const setItemAvailability = ok
export const moveItemToList = ok
export const archiveItems = (): Promise<{ kind: 'ok'; updated: number }> => Promise.resolve({ kind: 'ok', updated: 0 })
export const deleteItems = (): Promise<{ kind: 'ok'; deleted: number }> => Promise.resolve({ kind: 'ok', deleted: 0 })
export const setItemsPriority = (): Promise<{ kind: 'ok'; updated: number }> => Promise.resolve({ kind: 'ok', updated: 0 })
export const reorderItems = (): Promise<{ kind: 'ok'; updated: number }> => Promise.resolve({ kind: 'ok', updated: 0 })
export const reorderListEntries = (): Promise<{ kind: 'ok'; updatedItems: number; updatedGroups: number }> =>
	Promise.resolve({ kind: 'ok', updatedItems: 0, updatedGroups: 0 })
export const setGroupsPriority = (): Promise<{ kind: 'ok'; updated: number }> => Promise.resolve({ kind: 'ok', updated: 0 })
export const deleteGroups = (): Promise<{ kind: 'ok'; deletedGroups: number; deletedItems: number }> =>
	Promise.resolve({ kind: 'ok', deletedGroups: 0, deletedItems: 0 })
export const moveItemsToList = (): Promise<{ kind: 'ok'; moved: number; claimsCleared: number; commentsDeleted: number }> =>
	Promise.resolve({ kind: 'ok', moved: 0, claimsCleared: 0, commentsDeleted: 0 })
export const copyItemToList = ok
export const getItemsForListView = (): Promise<{ kind: 'ok'; items: Array<unknown> }> => Promise.resolve({ kind: 'ok', items: [] })
export const getItemsForListEdit = (): Promise<{ kind: 'ok'; items: Array<unknown> }> => Promise.resolve({ kind: 'ok', items: [] })
// Stories seed the item-search dataset via __setStorybookMyItemSearchRows([...]).
// Shape matches `MyItemSearchRow`; unset means "no items on my lists". The real
// searchMyItems matches / ranks / caps in SQL; this stub does the same job over
// the seeded rows so stories exercise the dialog's states.
type StorybookMyItemSearchRow = {
	itemId: number
	title: string
	notes: string | null
	url: string | null
	imageUrl: string | null
	price: string | null
	currency: string | null
	listId: number
	listName: string
	listType: string
	listIsPrivate: boolean
}
let storybookMyItemSearchRows: Array<StorybookMyItemSearchRow> = []
export function __setStorybookMyItemSearchRows(rows: Array<StorybookMyItemSearchRow>) {
	storybookMyItemSearchRows = rows
}
export const searchMyItems = ({ data }: { data: { query: string } }): Promise<unknown> => {
	const tokens = tokenizeItemSearchQuery(data.query)
	if (tokens.length === 0) return Promise.resolve({ kind: 'query-too-short', minLength: MIN_ITEM_SEARCH_QUERY_LENGTH })

	const whole = data.query.trim().toLowerCase()
	const matches = storybookMyItemSearchRows
		.filter(row => {
			const haystacks = [row.title.toLowerCase(), row.listName.toLowerCase(), row.notes?.toLowerCase() ?? '']
			return tokens.every(token => haystacks.some(haystack => haystack.includes(token.toLowerCase())))
		})
		.map(row => {
			const title = row.title.toLowerCase()
			const listName = row.listName.toLowerCase()
			const rank = title.startsWith(whole) ? 0 : title.includes(whole) ? 1 : listName.includes(whole) ? 2 : 3
			return { row, rank }
		})
		.sort((a, b) => a.rank - b.rank)

	return Promise.resolve({
		kind: 'ok',
		items: matches.slice(0, MAX_ITEM_SEARCH_RESULTS).map(m => m.row),
		totalMatches: matches.length,
		hasAnyItems: storybookMyItemSearchRows.length > 0,
	})
}
export const archiveListPurchases = (): Promise<{ kind: 'ok'; archived: number }> => Promise.resolve({ kind: 'ok', archived: 0 })

// @/api/groups
export const createItemGroup = ok
export const updateItemGroup = ok
export const deleteItemGroup = ok
export const assignItemsToGroup = ok
export const reorderGroupItems = ok
export const getGroupsForList = emptyArray
export const moveGroupToList = ok

// @/api/categories
export const createCategory = ok
export const updateCategory = ok
export const reorderCategories = ok
export const deleteCategory = ok
export const assignCategory = ok
export const getCategoryNameSuggestions = (): Promise<{ kind: 'ok'; names: Array<string> }> =>
	Promise.resolve({ kind: 'ok', names: ['Books', 'Home', 'Shoes'] })
export const getListCategories = (): Promise<{ kind: 'ok'; categories: Array<{ id: number; name: string; sortOrder: number }> }> =>
	Promise.resolve({ kind: 'ok', categories: [] })

export const suggestCategories = (): Promise<{
	kind: 'ok'
	suggestions: Array<{ name: string; isNew: boolean; itemIds: Array<number>; groupIds: Array<number> }>
	unplaced: number
}> =>
	Promise.resolve({
		kind: 'ok',
		suggestions: [
			{ name: 'Clothes', isNew: false, itemIds: [1, 2], groupIds: [] },
			{ name: 'Kids: toys', isNew: true, itemIds: [3, 4, 5], groupIds: [10] },
			{ name: 'Home & kitchen', isNew: true, itemIds: [6, 7], groupIds: [] },
		],
		unplaced: 2,
	})
export const applyCategorySuggestions = (): Promise<{ kind: 'ok'; assigned: number }> => Promise.resolve({ kind: 'ok', assigned: 8 })

// @/api/gifts
export const getGiftsForItems = emptyArray
export const claimItemGift = ok
export const updateItemGift = ok
export const unclaimItemGift = ok
export const updateCoGifters = ok
export const getAddableCoGifters = emptyArray
export const setContributionSplit = ok
export const getContributionSplit = (): Promise<null> => Promise.resolve(null)

// @/api/comments
// Stories can seed comments per itemId via __setStorybookComments(itemId, [...]).
// getCommentsForItem reads from this registry; unknown ids return [].
type StorybookComment = {
	id: number
	itemId: number
	comment: string
	createdAt: Date
	updatedAt: Date
	user: { id: string; name: string | null; email: string; image: string | null }
}
const storybookCommentsByItem = new Map<number, Array<StorybookComment>>()
export function __setStorybookComments(itemId: number, comments: Array<StorybookComment>) {
	storybookCommentsByItem.set(itemId, comments)
}
export const getCommentsForItem = ({ data }: { data: { itemId: number } }): Promise<Array<StorybookComment>> =>
	Promise.resolve(storybookCommentsByItem.get(data.itemId) ?? [])
// Stories can seed the @mention typeahead via __setStorybookMentionables(itemId, [...]).
type StorybookMentionable = { id: string; name: string | null; email: string; image: string | null }
const storybookMentionablesByItem = new Map<number, Array<StorybookMentionable>>()
export function __setStorybookMentionables(itemId: number, people: Array<StorybookMentionable>) {
	storybookMentionablesByItem.set(itemId, people)
}
export const getMentionableUsersForItem = ({ data }: { data: { itemId: number } }): Promise<Array<StorybookMentionable>> =>
	Promise.resolve(storybookMentionablesByItem.get(data.itemId) ?? [])
export const createItemComment = ok
export const updateItemComment = ok
export const deleteItemComment = ok
export const getRecentComments = emptyArray

// @/api/user
export const getPotentialPartners = emptyArray
type StorybookGiftIdeasRecipient = { id: string; name: string | null; email: string; image: string | null }
let storybookGiftIdeasRecipients: Array<StorybookGiftIdeasRecipient> = []
export function __setStorybookGiftIdeasRecipients(recipients: Array<StorybookGiftIdeasRecipient>) {
	storybookGiftIdeasRecipients = recipients
}
export const getGiftIdeasRecipients = (): Promise<Array<StorybookGiftIdeasRecipient>> => Promise.resolve(storybookGiftIdeasRecipients)
export const updateUserProfile = ok
export const updateUserPassword = ok
export const updateUserLocale = (): Promise<{ kind: 'ok'; locale: string | null }> => Promise.resolve({ kind: 'ok', locale: null })

// @/api/lists
export const getListForViewing = () => Promise.resolve({ kind: 'ok' as const, list: null })
export const getListAccess = (): Promise<{ kind: 'ok'; access: null }> => Promise.resolve({ kind: 'ok', access: null })
export const getListHeader = (): Promise<null> => Promise.resolve(null)
export const getListAddons = (): Promise<{ addons: Array<unknown> }> => Promise.resolve({ addons: [] })
export const getPublicDependents = emptyArray
export const getMyLists = () => Promise.resolve({ lists: [], childGroups: [] })
export const createList = (): Promise<{ kind: 'ok'; list: { id: number; name: string; type: string } }> =>
	Promise.resolve({ kind: 'ok', list: { id: 1, name: 'New list', type: 'wishlist' } })
export const updateList = ok
export const deleteList = ok
export const setPrimaryList = ok
export const getListForEditing = () => Promise.resolve({ kind: 'ok' as const, list: null })
export const getListSummaries = (): Promise<{ summaries: Array<unknown> }> => Promise.resolve({ summaries: [] })
export const getMyLastHolidayCountry = (): Promise<string | null> => Promise.resolve(null)

// @/api/holiday-catalog
type StorybookHolidayEntry = { key: string; name: string; rule: string; start: string; end: string }
const STORYBOOK_HOLIDAY_SNAPSHOT = {
	year: 2026,
	countries: [
		{ code: 'US', name: 'United States' },
		{ code: 'CA', name: 'Canada' },
		{ code: 'GB', name: 'United Kingdom' },
		{ code: 'AU', name: 'Australia' },
	],
	byCountry: {
		US: [
			{ key: 'easter', name: 'Easter Sunday', rule: 'easter', start: '2026-04-05T04:00:00.000Z', end: '2026-04-06T04:00:00.000Z' },
			{
				key: 'mothers-day',
				name: "Mother's Day",
				rule: '2nd sunday in May',
				start: '2026-05-10T04:00:00.000Z',
				end: '2026-05-11T04:00:00.000Z',
			},
			{
				key: 'thanksgiving',
				name: 'Thanksgiving Day',
				rule: '4th thursday in November',
				start: '2026-11-26T05:00:00.000Z',
				end: '2026-11-27T05:00:00.000Z',
			},
		] as Array<StorybookHolidayEntry>,
		CA: [{ key: 'canada-day', name: 'Canada Day', rule: '07-01', start: '2026-07-01T04:00:00.000Z', end: '2026-07-02T04:00:00.000Z' }],
		GB: [{ key: 'easter', name: 'Easter Sunday', rule: 'easter', start: '2026-04-05T00:00:00.000Z', end: '2026-04-06T00:00:00.000Z' }],
		AU: [{ key: 'anzac-day', name: 'Anzac Day', rule: '04-25', start: '2026-04-25T00:00:00.000Z', end: '2026-04-26T00:00:00.000Z' }],
	} as Record<string, Array<StorybookHolidayEntry>>,
}
export const getHolidaySnapshot = (): Promise<typeof STORYBOOK_HOLIDAY_SNAPSHOT> => Promise.resolve(STORYBOOK_HOLIDAY_SNAPSHOT)

// @/api/custom-holidays
export const listCustomHolidaysForPicker = emptyArray
export const listCustomHolidaysAsAdmin = emptyArray
export const createCustomHolidayAsAdmin = ok
export const updateCustomHolidayAsAdmin = ok
export const deleteCustomHolidayAsAdmin = ok
export const previewCustomHolidayOccurrence = (): Promise<null> => Promise.resolve(null)
export const listCatalogEntriesAsAdmin = emptyArray
export const listLibraryCandidatesAsAdmin = emptyArray
export const getAdminSupportedCountries = (): Promise<Array<{ code: string; name: string }>> =>
	Promise.resolve(STORYBOOK_HOLIDAY_SNAPSHOT.countries)
export const addCatalogEntryAsAdmin = ok
export const updateCatalogEntryAsAdmin = ok
export const deleteCatalogEntryAsAdmin = ok

// @/api/gift-exchanges
export const listGiftExchangesAsAdmin = emptyArray
export const getGiftExchangeAsAdmin = (): Promise<{ kind: 'error'; reason: 'not-found' }> =>
	Promise.resolve({ kind: 'error', reason: 'not-found' })
export const createGiftExchangeAsAdmin = (): Promise<{ kind: 'ok'; id: string }> => Promise.resolve({ kind: 'ok', id: 'storybook' })
export const updateGiftExchangeAsAdmin = ok
export const deleteGiftExchangeAsAdmin = ok
export const addGiftExchangeMembersAsAdmin = (): Promise<{ kind: 'ok'; added: number }> => Promise.resolve({ kind: 'ok', added: 0 })
export const removeGiftExchangeMemberAsAdmin = ok
export const saveGiftExchangeMemberRulesAsAdmin = (): Promise<{ kind: 'ok'; redrew: boolean }> =>
	Promise.resolve({ kind: 'ok', redrew: false })
export const drawGiftExchangeAsAdmin = ok
export const redrawGiftExchangeAsAdmin = ok
export const archiveGiftExchangeAsAdmin = ok
export const sendGiftExchangeReadyEmailsAsAdmin = (): Promise<{ kind: 'ok'; sent: number; failed: number }> =>
	Promise.resolve({ kind: 'ok', sent: 0, failed: 0 })

// @/api/my-gift-exchanges
export const getMyGiftExchanges = (): Promise<{ exchanges: Array<unknown>; children: Array<unknown> }> =>
	Promise.resolve({ exchanges: [], children: [] })
export const getMyGiftExchangeCount = (): Promise<{ count: number }> => Promise.resolve({ count: 0 })
export const revealMyGiftExchangeAssignment = (): Promise<{ kind: 'error'; reason: 'not-member' }> =>
	Promise.resolve({ kind: 'error', reason: 'not-member' })
export const revealChildGiftExchangeAssignment = (): Promise<{ kind: 'error'; reason: 'not-guardian' }> =>
	Promise.resolve({ kind: 'error', reason: 'not-guardian' })

// @/api/purchases
export const getPurchaseSummary = (): Promise<{ items: Array<unknown>; partner: null }> => Promise.resolve({ items: [], partner: null })

// @/api/list-addons
export const createListAddon = ok

// @/api/gift-ideas
export type GiftIdeasSource = {
	list: { id: number; name: string }
	owner: { id: string; name: string | null; email: string; image: string | null }
	viewerIsOwner: boolean
	items: Array<unknown>
}
export const getGiftIdeasForList = (): Promise<{ kind: 'ok'; sources: Array<GiftIdeasSource> }> =>
	Promise.resolve({ kind: 'ok', sources: [] })
export const copyGiftIdeaToAddon = ok
export const updateListAddon = ok
export const archiveListAddon = ok
export const deleteListAddon = ok

// @/api/uploads
export const uploadItemImage = (): Promise<{ kind: 'ok'; value: { url: string } }> => Promise.resolve({ kind: 'ok', value: { url: '' } })
export const removeItemImage = ok
export const uploadListAddonImage = (): Promise<{ kind: 'ok'; value: { url: string } }> =>
	Promise.resolve({ kind: 'ok', value: { url: 'https://placehold.co/200x200/png?text=Uploaded' } })
export const uploadAvatar = (): Promise<{ kind: 'ok'; value: { url: string } }> => Promise.resolve({ kind: 'ok', value: { url: '' } })
export const removeAvatar = ok
export const uploadAvatarAsAdmin = (): Promise<{ kind: 'ok'; value: { url: string } }> =>
	Promise.resolve({ kind: 'ok', value: { url: '' } })
export const removeAvatarAsAdmin = ok
export const uploadPurchaseAttachment = (): Promise<{ kind: 'ok'; value: { url: string } }> =>
	Promise.resolve({ kind: 'ok', value: { url: '' } })
export const removePurchaseAttachment = ok

// @/api/storage-status
export const fetchStorageStatus = (): Promise<{ configured: boolean }> => Promise.resolve({ configured: true })

// @/api/admin-oidc
export const oidcAppTypeValues = ['web', 'native', 'public', 'user-agent-based'] as const
export type OidcAppType = (typeof oidcAppTypeValues)[number]
export type OidcApplicationRow = {
	id: string
	clientId: string
	clientSecret: string | null
	name: string
	type: OidcAppType
	icon: string | null
	redirectUrls: Array<string>
	disabled: boolean
	createdAt: Date
	updatedAt: Date
}
export const listOidcApplicationsAsAdmin = (): Promise<Array<OidcApplicationRow>> => Promise.resolve([])
export const createOidcApplicationAsAdmin = ok
export const updateOidcApplicationAsAdmin = ok
export const deleteOidcApplicationAsAdmin = ok
export const rotateOidcSecretAsAdmin = ok

// @/api/oidc
export const getOidcClientPublicInfo = (): Promise<{ kind: 'ok'; client: null }> => Promise.resolve({ kind: 'ok', client: null })
export const submitOidcConsent = ok

// @/api/admin
export const getUsersAsAdmin = emptyArray
export const getUserDetailsAsAdmin = (): Promise<null> => Promise.resolve(null)
export const getPermissionsMatrixAsAdmin = (): Promise<{
	users: []
	dependents: []
	guardianships: []
	relationships: []
	listEditorCounts: []
}> => Promise.resolve({ users: [], dependents: [], guardianships: [], relationships: [], listEditorCounts: [] })
export const updateUserAsAdmin = ok
export const banUserAsAdmin = ok
export const unbanUserAsAdmin = ok
export const sendVerifyEmailAsAdmin = ok
export const updateUserPartner = ok
export const createGuardianships = ok
export const removeGuardianshipsForChild = ok
export const sendTestEmailAsAdmin = ok
export const sendSentryTestErrorAsAdmin = ok

// @/api/dependents
export type DependentSummary = {
	id: string
	name: string
	image: string | null
	birthMonth: string | null
	birthDay: number | null
	birthYear: number | null
	isArchived: boolean
	createdAt: string
	updatedAt: string
	guardianIds: Array<string>
}
type StorybookDependent = {
	id: string
	name: string
	image: string | null
	birthMonth: string | null
	birthDay: number | null
	birthYear: number | null
	isArchived: boolean
	createdAt: string
	updatedAt: string
	guardianIds: Array<string>
}
let storybookDependents: Array<StorybookDependent> = []
export function __setStorybookDependents(dependents: Array<StorybookDependent>) {
	storybookDependents = dependents
}
export const getMyDependents = (): Promise<{ dependents: Array<StorybookDependent> }> =>
	Promise.resolve({ dependents: storybookDependents })
export const getAllDependents = (): Promise<{ dependents: Array<unknown> }> => Promise.resolve({ dependents: [] })
export const createDependent = ok
export const updateDependent = ok
export const deleteDependent = ok
export const addDependentGuardian = ok
export const removeDependentGuardian = ok

// @/api/settings
export const fetchAppSettings = (): Promise<typeof DEFAULT_APP_SETTINGS> => Promise.resolve(DEFAULT_APP_SETTINGS)
export const fetchAppSettingsAsAdmin = (): Promise<typeof DEFAULT_APP_SETTINGS> => Promise.resolve(DEFAULT_APP_SETTINGS)
export const updateAppSettings = ok

// @/api/list-change-impact
export const getListChangeImpactInputs = (): Promise<{ inWindowEvents: Array<unknown>; otherSubjectLists: Array<unknown> }> =>
	Promise.resolve({ inWindowEvents: [], otherSubjectLists: [] })

// @/api/list-editors
export const addListEditor = ok
export const removeListEditor = ok
export const getListEditors = emptyArray
export const getAddableEditors = emptyArray
export const getPartnerEditorAffectedLists = (): Promise<{ toAdd: Array<unknown>; toRemove: Array<unknown> }> =>
	Promise.resolve({ toAdd: [], toRemove: [] })
export const applyPartnerEditorChanges = ok

// @/api/relation-labels
export const addRelationLabel = ok
export const removeRelationLabel = ok
export const getMyRelationLabels = emptyArray

// @/api/permissions
export const upsertUserRelationships = ok
export const upsertViewerRelationships = ok
export const getUsersWithRelationships = emptyArray

// @/api/intelligence
export const applyRecommendation = ok
export const dismissRecommendation = ok
export const getMyRecommendations = emptyArray
export const requestRecommendationsRefresh = ok

// @/api/common
export const isEmailConfigured = (): Promise<boolean> => Promise.resolve(true)
export const getObservabilityStatus = () =>
	Promise.resolve({
		sentry: { enabled: false as const, reason: 'env-missing' as const },
		metrics: { enabled: false as const, reason: 'env-missing' as const },
	})

// @/api/admin-intelligence
export const adminInvalidateInputHash = ok
export const adminPurgeRecsForUser = ok
export const adminRunForMe = ok
export const adminRunForUser = ok
export const adminSendOperatorDigestNow = (): Promise<{ ok: true; recipients: Array<string> }> =>
	Promise.resolve({ ok: true, recipients: ['admin@example.com'] })
export const getAdminIntelligenceData = (): Promise<null> => Promise.resolve(null)
export const getAdminUserRunSummaries = emptyArray

// @/api/admin-ai
export const testAiConnectionAsAdmin = ok
export const fetchAiUsageAsAdmin = (): Promise<null> => Promise.resolve(null)
export const fetchAiConfigAsAdmin = (): Promise<null> => Promise.resolve(null)
export const updateAiConfigAsAdmin = ok
export const fetchAiSlotsAsAdmin = (): Promise<null> => Promise.resolve(null)
export const updateAiSlotAsAdmin = ok

// @/api/admin-cron
export const getCronEndpointsSummaryAsAdmin = (): Promise<{ endpoints: Array<unknown> }> => Promise.resolve({ endpoints: [] })
export const runCronAsAdmin = ok
export const getCronRunsAsAdmin = emptyArray

// @/api/admin-email
export const testResendApiKeyAsAdmin = ok

// @/api/admin-oidc-client
export const fetchOidcClientConfigAsAdmin = (): Promise<null> => Promise.resolve(null)
export const updateOidcClientConfigAsAdmin = ok

// @/api/admin-mobile-app
export const fetchMobileAppConfigAsAdmin = (): Promise<null> => Promise.resolve(null)
export const updateMobileAppConfigAsAdmin = ok

// @/api/admin-mcp
export const listOauthClientsAsAdmin = emptyArray
export const listOauthGrantsAsAdmin = emptyArray
export const revokeOauthGrantAsAdmin = ok
export const setOauthClientDisabledAsAdmin = ok
export const deleteOauthClientAsAdmin = ok

// @/api/gift-suggestions
export const getGiftSuggestions = (): Promise<{ kind: 'ok'; recipientName: string; suggestions: Array<unknown> }> =>
	Promise.resolve({
		kind: 'ok',
		recipientName: 'Linda',
		suggestions: [
			{
				title: 'Enameled Cast Iron Braiser',
				details:
					'A wide, shallow lidded pan around 3.5 quarts, the natural companion to a Dutch oven. Look for a light interior enamel so browning is easy to see, and a lid that is oven-safe to at least 450 degrees.',
				reason: 'She asked for a Dutch oven, so cookware in the same style should suit her kitchen.',
				priceBand: '100-250',
			},
			{
				title: 'Bypass Pruning Shears',
				details:
					'Hand pruners with a hardened steel bypass blade and a replaceable spring, sized for a medium hand. A model that can be taken apart for sharpening will last for years of hydrangea trimming.',
				reason: 'There is a hydrangea for the side yard on her list.',
				priceBand: '25-50',
			},
			{
				title: 'Clip-On Reading Light',
				details:
					'A small rechargeable light with a warm, dimmable setting and a padded clip that will not mark an e-reader cover. Amber modes are easier on the eyes at night.',
				reason: 'She wants an e-reader, and this goes with it.',
				priceBand: 'under-25',
			},
		],
	})
export const saveGiftSuggestion = ok
export const setGiftSuggestionFeedback = ok
export const clearGiftSuggestionFeedback = ok
// No stored answer, so the page stories start from the budget form.
export const getLatestGiftSuggestionSet = (): Promise<{ kind: 'ok'; recipientName: string; set: null }> =>
	Promise.resolve({ kind: 'ok', recipientName: 'Linda', set: null })
export const getListInterests = (): Promise<{ interests: Array<unknown>; analysedItems: number }> =>
	Promise.resolve({ interests: [], analysedItems: 0 })

// @/api/mcp-grants
export const listMyConnectedApps = emptyArray
export const revokeMyConnectedApp = ok
export const setMyConnectedAppAccess = ok

// @/api/mcp-oauth
export const fetchOAuthClientInfo = (): Promise<{ enabled: boolean; client: null }> => Promise.resolve({ enabled: true, client: null })

// @/api/admin-barcode
export const runBarcodeProbeAsAdmin = (): Promise<{ kind: 'miss'; providerId: string; gtin14: string }> =>
	Promise.resolve({ kind: 'miss', providerId: 'upcitemdb-trial', gtin14: '00000000000000' })
export const listBarcodeLookupsAsAdmin = emptyArray

// @/api/admin-scrapes
export const getScrapeDetailAsAdmin = (): Promise<null> => Promise.resolve(null)
export const listScrapesAsAdmin = emptyArray
export const SCRAPE_WINDOW_HOURS = [24, 168, 720] as const
export const getScrapeStatsAsAdmin = (): Promise<null> => Promise.resolve(null)

// @/api/admin-storage
export const fetchStorageBrowser = (): Promise<{ objects: Array<unknown>; summary: null }> =>
	Promise.resolve({ objects: [], summary: null })
export const deleteStorageObjectAsAdmin = ok

// @/api/backup
export const exportAppDataAsAdmin = ok
export const importAppDataAsAdmin = ok

// @/api/recent
// (only types are imported, but keep this section as a marker)

// @/api/received
// (only types are imported, but keep this section as a marker)

// @/api/thank-you
export const draftThankYou = (): Promise<{ kind: 'ok'; note: string }> =>
	Promise.resolve({ kind: 'ok', note: 'Dear Kate, thank you so much for the scarf.\n\nSam' })

// @/api/orphan-claims
// Stories that need rows visible should prime the React Query cache with
// `client.setQueryData(['orphan-claims', 'list', listId], rows)` etc.
// These stubs return empty by default so unsuspected mounts are silent.
export type OrphanedClaimRow = {
	giftId: number
	itemId: number
	itemTitle: string
	itemUrl: string | null
	itemImageUrl: string | null
	itemPrice: string | null
	itemCurrency: string | null
	quantity: number
	totalCost: string | null
	notes: string | null
	isPartnerPurchase: boolean
	pendingDeletionAt: Date
}
export type OrphanedClaimSummaryRow = {
	listId: number
	listName: string
	listIsActive: boolean
	listOwnerId: string
	recipientKind: 'user' | 'dependent'
	recipientName: string
	count: number
}
export type AcknowledgeOrphanedClaimResult = { kind: 'ok'; itemDeleted: boolean } | { kind: 'error'; reason: string }
export const getOrphanedClaimsForList = (): Promise<Array<OrphanedClaimRow>> => Promise.resolve([])
export const getOrphanedClaimsSummary = (): Promise<Array<OrphanedClaimSummaryRow>> => Promise.resolve([])
export const acknowledgeOrphanedClaim = (): Promise<AcknowledgeOrphanedClaimResult> => Promise.resolve({ kind: 'ok', itemDeleted: true })

// @/api/scraper
export type CachedScrapeImagesResult = { kind: 'ok'; imageUrls: ReadonlyArray<string> } | { kind: 'miss' }
// Stories seed cached scrape images via the `cachedScrapeImages` parameter
// (see `.storybook/preview.tsx`); default is a cache miss.
let cachedScrapeImages: ReadonlyArray<string> = []
export function __setStorybookCachedScrapeImages(urls: ReadonlyArray<string> | undefined) {
	cachedScrapeImages = urls ?? []
}
export const getCachedScrapeImages = (): Promise<CachedScrapeImagesResult> =>
	Promise.resolve(cachedScrapeImages.length > 0 ? { kind: 'ok', imageUrls: cachedScrapeImages } : { kind: 'miss' })
export const scrapeUrl = (): Promise<{ kind: 'error'; reason: string; attempts: number }> =>
	Promise.resolve({ kind: 'error', reason: 'storybook-stub', attempts: 0 })

// @/api/import
export type ItemDraft = {
	title?: string | null
	url?: string | null
	price?: string | null
	currency?: string | null
	imageUrl?: string | null
	notes?: string | null
	priority?: string
	quantity?: number
}
export const bulkCreateItems = (): Promise<{ kind: 'ok'; items: Array<unknown>; enqueued: number }> =>
	Promise.resolve({ kind: 'ok', items: [], enqueued: 0 })
export const fetchImportSource = (): Promise<{ kind: 'ok'; drafts: Array<ItemDraft> }> => Promise.resolve({ kind: 'ok', drafts: [] })
export const extractItemsFromText = (): Promise<{ kind: 'ok'; items: Array<ItemDraft> }> =>
	Promise.resolve({
		kind: 'ok',
		items: [
			{ title: 'Blue Enamel Mug', url: 'https://shop.example.com/mug', price: null, notes: 'the big one' },
			{ title: 'Wool Socks', url: null, price: '$18', notes: 'size M' },
			{ title: 'Trail Map Poster', url: null, price: null, notes: null },
		],
	})
