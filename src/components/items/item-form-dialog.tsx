import { useForm } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Camera, Loader2, Sparkles, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'

import { createItem } from '@/api/items'
import { getCachedScrapeImages } from '@/api/scraper'
import { removeItemImage, uploadItemImage } from '@/api/uploads'
import { MarkdownTextarea } from '@/components/common/markdown-textarea'
import PriorityIcon from '@/components/common/priority-icon'
import { RemoteImage } from '@/components/common/remote-image'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { priorityEnumValues } from '@/db/schema/enums'
import type { Item } from '@/db/schema/items'
import { MOBILE_DIALOG_QUERY, useKeyboardInset } from '@/hooks/use-keyboard-inset'
import { useStorageStatus } from '@/hooks/use-storage-status'
import { errorText, uploadErrorText } from '@/lib/i18n/errors'
import { formatNumber } from '@/lib/i18n/format'
import { priorityLabel } from '@/lib/i18n/labels'
import { zodIssuesText, zodParams } from '@/lib/i18n/zod'
import { useUpdateItem } from '@/lib/mutations/update-item'
import { itemsKeys } from '@/lib/queries/items'
import { applyScrapePrefill } from '@/lib/scrapers/apply-prefill'
import { resizeImageForUpload } from '@/lib/storage/client-resize'
import { normalizeHttpUrl } from '@/lib/urls'
import { useExtractPhoto } from '@/lib/use-extract-photo'
import { useScrapeUrl } from '@/lib/use-scrape-url'
import { LIMITS } from '@/lib/validation/limits'
import { m } from '@/paraglide/messages.js'

import { ImagePicker } from './image-picker'
import { useListCategories } from './list-categories-context'
import { ScrapeProgressAlert } from './scrape-progress-alert'

type BaseProps = {
	open: boolean
	onOpenChange: (open: boolean) => void
}

type CreateProps = BaseProps & {
	mode: 'create'
	listId: number
	item?: never
	groupId?: number | null
	// When provided, opens with the photo already staged as the item
	// image and kicks off a vision extraction to prefill title/price/notes.
	// The staged photo uploads as the item image after createItem succeeds.
	initialPhotoFile?: File | null
}
type EditProps = BaseProps & {
	mode: 'edit'
	listId?: never
	item: Item
	groupId?: never
	initialPhotoFile?: never
	onSaved?: () => void
}

type Props = CreateProps | EditProps

// Built on each submit, not at module load, so its messages are in the
// language the page is rendering in.
function makeSchema() {
	return z.object({
		title: z.string().min(1, m.items_form_error_title_required()).max(LIMITS.ITEM_TITLE),
		url: z.string().max(LIMITS.URL).optional(),
		price: z.string().max(LIMITS.PRICE).optional(),
		notes: z.string().max(LIMITS.LONG_TEXT).optional(),
		priority: z.enum(priorityEnumValues),
		quantity: z.coerce.number().int().positive(m.items_form_error_quantity_min()).max(999),
		imageUrl: z.string().max(LIMITS.URL).optional(),
	})
}

// The category select's value for "no category". Radix Select has no empty value.
const NO_CATEGORY = 'none'

// Shows the expected shape of a link; not translated.
const URL_PLACEHOLDER = 'https://...'

// Seconds with one decimal, as in "Photo read in 1.2s".
const ONE_DECIMAL: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 1 }

export function ItemFormDialog(props: Props) {
	const { open, onOpenChange } = props
	const isEdit = props.mode === 'edit'
	const dialogRef = useKeyboardInset(open)
	const initialFocusRef = useRef<HTMLInputElement>(null)
	const queryClient = useQueryClient()
	const updateMutation = useUpdateItem()
	// The category field shows once the list has a category. It is hidden for
	// an item in a group, since the group's category covers it, and anywhere
	// the form is not under this list's edit view (the context is empty there).
	const listCategories = useListCategories()
	const formListId = isEdit ? props.item.listId : props.listId
	const inGroup = isEdit ? props.item.groupId !== null : props.groupId != null
	const showCategory = listCategories.listId === formListId && listCategories.categories.length > 0 && !inGroup
	const [submitting, setSubmitting] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [uploadingImage, setUploadingImage] = useState(false)
	const fileInputRef = useRef<HTMLInputElement>(null)
	const { configured: storageConfigured } = useStorageStatus()
	// Upload UI is only offered when the item already exists (itemId required
	// for the upload endpoint) AND storage is configured on the server.
	const showUploadButton = isEdit && storageConfigured

	// Scrape integration. lastScrapedUrlRef stops the blur handler from
	// re-firing on every focus change while the URL is unchanged; manual
	// re-scrapes via the icon button bypass it and always force.
	const { state: scrapeState, start: startScrape, cancel: cancelScrape } = useScrapeUrl()
	const lastScrapedUrlRef = useRef('')
	const [imageCandidates, setImageCandidates] = useState<ReadonlyArray<string>>([])
	// Tracks the exact field values the scrape itself last wrote, so a later
	// scrape event (e.g. the AI-cleaned title in `result_updated`) can upgrade
	// a field it filled one event earlier without clobbering a user edit.
	const lastScrapeAppliedRef = useRef<Partial<{ title: string; price: string; notes: string; imageUrl: string }>>({})
	// Tracks the URL the on-open cache seed already ran for, so the effect
	// fires once per open and re-seeds when the dialog is reopened.
	const cacheSeededForUrlRef = useRef<string | null>(null)

	// Photo upload + AI vision integration (create mode only). The chosen
	// photo is staged in memory until `createItem` succeeds — the upload
	// endpoint embeds itemId in the storage key, so we can't run the
	// upload earlier. The vision extractor runs in parallel and prefills
	// title/price/notes via the same `applyScrapePrefill` rule used by
	// URL scrapes.
	const { state: photoState, start: startPhotoExtract, reset: resetPhotoExtract } = useExtractPhoto()
	const [stagedPhotoFile, setStagedPhotoFile] = useState<File | null>(null)
	const [stagedPhotoPreview, setStagedPhotoPreview] = useState<string | null>(null)
	// Track which file the prefill effect has already consumed so a
	// re-render doesn't re-apply the same result and clobber edits.
	const photoPrefillAppliedRef = useRef<File | null>(null)

	// Scheme-less input (`www.amazon.com/...`) is the common paste shape, so
	// the gate coerces rather than rejects. See normalizeHttpUrl.
	const isHttpUrl = (raw: string): boolean => normalizeHttpUrl(raw) !== null

	// Items whose URL points back into our own /lists/:id route are
	// "sublist" links, not external products. Skip scraping them.
	const isSublistUrl = (raw: string): boolean => {
		const trimmed = raw.trim()
		if (!trimmed) return false
		try {
			const parsed = new URL(trimmed)
			if (typeof window !== 'undefined' && parsed.origin !== window.location.origin) return false
			return /^\/lists\/\d+(?:\/|$)/.test(parsed.pathname)
		} catch {
			return false
		}
	}

	const form = useForm({
		defaultValues: {
			title: isEdit ? props.item.title : '',
			url: isEdit ? (props.item.url ?? '') : '',
			price: isEdit ? (props.item.price ?? '') : '',
			notes: isEdit ? (props.item.notes ?? '') : '',
			priority: isEdit ? props.item.priority : 'normal',
			categoryId: isEdit && props.item.categoryId !== null ? String(props.item.categoryId) : NO_CATEGORY,
			quantity: isEdit ? String(props.item.quantity) : '1',
			imageUrl: isEdit ? (props.item.imageUrl ?? '') : '',
		},
		onSubmit: async ({ value }) => {
			const parsed = makeSchema().safeParse(value, zodParams())
			if (!parsed.success) {
				setError(zodIssuesText(parsed.error))
				return
			}

			if (isEdit) {
				// Optimistic edit: close immediately so the row shows the new
				// content right away. The mutation patches the items cache via
				// onMutate, then writes the server's canonical row on success or
				// rolls back on error. A spinner on the row signals the in-flight
				// state via useIsMutating in ItemEditRow / ItemRow.
				const trimmedUrl = normalizeHttpUrl(parsed.data.url) ?? (parsed.data.url?.trim() || null)
				const trimmedPrice = parsed.data.price?.trim() || null
				const trimmedNotes = parsed.data.notes?.trim() || null
				const trimmedImageUrl = parsed.data.imageUrl?.trim() || null

				onOpenChange(false)
				form.reset()
				setError(null)
				try {
					const result = await updateMutation.mutateAsync({
						listId: props.item.listId,
						itemId: props.item.id,
						title: parsed.data.title,
						url: trimmedUrl,
						price: trimmedPrice,
						notes: trimmedNotes,
						priority: parsed.data.priority,
						quantity: parsed.data.quantity,
						imageUrl: trimmedImageUrl,
						...(showCategory ? { categoryId: value.categoryId === NO_CATEGORY ? null : Number(value.categoryId) } : {}),
					})
					if (result.kind === 'error') {
						toast.error(result.reason === 'not-authorized' ? m.items_edit_error_not_authorized() : m.items_error_item_not_found())
						return
					}
					toast.success(m.items_edit_toast_updated())
					props.onSaved?.()
				} catch (err) {
					toast.error(errorText(err, m.items_error_save_failed()))
				}
				return
			}

			setSubmitting(true)
			setError(null)
			try {
				const result = await createItem({
					data: {
						listId: props.listId,
						title: parsed.data.title,
						url: normalizeHttpUrl(parsed.data.url) ?? (parsed.data.url?.trim() || undefined),
						price: parsed.data.price?.trim() || undefined,
						notes: parsed.data.notes?.trim() || undefined,
						priority: parsed.data.priority,
						quantity: parsed.data.quantity,
						imageUrl: parsed.data.imageUrl?.trim() || undefined,
						groupId: props.groupId ?? undefined,
						categoryId: showCategory && value.categoryId !== NO_CATEGORY ? Number(value.categoryId) : undefined,
					},
				})

				if (result.kind === 'error') {
					if (result.reason === 'not-authorized') {
						setError(m.items_form_error_add_not_authorized())
					} else if (result.reason === 'todo-list-rejects-items') {
						setError(m.items_error_todo_list())
					} else {
						setError(m.items_error_list_not_found())
					}
					return
				}

				// Upload the staged photo (if any) now that we have an itemId.
				// A failure here doesn't roll back the item; the user can
				// retry the upload from the edit dialog.
				if (stagedPhotoFile) {
					try {
						const upload = await resizeImageForUpload(stagedPhotoFile)
						const formData = new FormData()
						formData.append('file', upload)
						formData.append('itemId', String(result.item.id))
						const uploadResult = await uploadItemImage({ data: formData })
						if (uploadResult.kind === 'error') {
							toast.error(m.items_image_upload_failed({ message: uploadResult.message }))
						}
					} catch (uploadErr) {
						const msg = errorText(uploadErr, m.items_unknown_error())
						toast.error(m.items_image_upload_failed({ message: msg }))
					}
				}

				toast.success(m.items_toast_added())
				onOpenChange(false)
				form.reset()
				queryClient.invalidateQueries({ queryKey: ['recent', 'items'] })
				await queryClient.invalidateQueries({ queryKey: itemsKeys.byList(props.listId) })
			} catch (err) {
				setError(errorText(err, m.items_error_save_failed()))
			} finally {
				setSubmitting(false)
			}
		},
	})

	// Shared "fill if empty" rule (see applyScrapePrefill). Same call
	// handles both the auto-scrape on URL blur and a manual re-scrape via
	// the Sparkles button.
	useEffect(() => {
		if (scrapeState.phase !== 'partial' && scrapeState.phase !== 'done') return
		const result = scrapeState.result
		if (!result) return
		const values = form.state.values
		const applied = lastScrapeAppliedRef.current
		const update = applyScrapePrefill(
			{ title: values.title, price: values.price, notes: values.notes, imageUrl: values.imageUrl },
			result,
			applied
		)
		if (update.title !== undefined) {
			form.setFieldValue('title', update.title)
			applied.title = update.title
		}
		if (update.price !== undefined) {
			form.setFieldValue('price', update.price)
			applied.price = update.price
		}
		if (update.notes !== undefined) {
			form.setFieldValue('notes', update.notes)
			applied.notes = update.notes
		}
		if (update.imageUrl !== undefined) {
			form.setFieldValue('imageUrl', update.imageUrl)
			applied.imageUrl = update.imageUrl
		}
		setImageCandidates(update.imageCandidates)
	}, [scrapeState, form])

	// Apply the vision-extracted result the same way. Pass an empty
	// imageUrl to `applyScrapePrefill` because the staged photo already
	// owns the item image — we don't want the helper picking up an
	// imageUrls candidate (there won't be any, but the rule is the same).
	useEffect(() => {
		if (photoState.phase !== 'done') return
		const result = photoState.result
		if (!result) return
		if (photoPrefillAppliedRef.current === stagedPhotoFile) return
		photoPrefillAppliedRef.current = stagedPhotoFile
		const values = form.state.values
		const update = applyScrapePrefill({ title: values.title, price: values.price, notes: values.notes, imageUrl: '' }, result)
		if (update.title !== undefined) form.setFieldValue('title', update.title)
		if (update.price !== undefined) form.setFieldValue('price', update.price)
		if (update.notes !== undefined) form.setFieldValue('notes', update.notes)
		// Size, color, style, and where it is sold, as read from the photo.
		// Only into an empty notes field: typed notes are never replaced.
		else if (photoState.suggestedNotes && !values.notes.trim()) form.setFieldValue('notes', photoState.suggestedNotes)
	}, [photoState, form, stagedPhotoFile])

	// Manage the local preview URL for the staged photo. Created when a
	// file is staged, revoked on swap/clear so the blob memory doesn't
	// linger.
	useEffect(() => {
		if (!stagedPhotoFile) {
			setStagedPhotoPreview(null)
			return
		}
		const previewUrl = URL.createObjectURL(stagedPhotoFile)
		setStagedPhotoPreview(previewUrl)
		return () => URL.revokeObjectURL(previewUrl)
	}, [stagedPhotoFile])

	// On open with `initialPhotoFile`, stage it and kick off extraction.
	// Guarded against re-firing when the parent re-renders with the same
	// file by tracking which file the effect already consumed.
	const initialPhotoFile = !isEdit ? (props.initialPhotoFile ?? null) : null
	const seededFromPropRef = useRef<File | null>(null)
	useEffect(() => {
		if (!open || !initialPhotoFile) return
		if (seededFromPropRef.current === initialPhotoFile) return
		seededFromPropRef.current = initialPhotoFile
		setStagedPhotoFile(initialPhotoFile)
		photoPrefillAppliedRef.current = null
		void startPhotoExtract(initialPhotoFile)
	}, [open, initialPhotoFile, startPhotoExtract])

	// Tear down any in-flight scrape and reset prefill state when the dialog
	// closes. The form itself is reset by callers post-submit; this runs
	// regardless to clean up the side-effect of opening + closing without
	// saving. On open in edit mode, seed the ref with the item's existing
	// URL so an unchanged URL doesn't auto-scrape on first blur; the
	// Sparkles button still force-scrapes.
	const initialUrl = isEdit ? (props.item.url ?? '') : null
	useEffect(() => {
		if (open) {
			if (initialUrl !== null) lastScrapedUrlRef.current = initialUrl.trim()
			return
		}
		cancelScrape()
		resetPhotoExtract()
		setStagedPhotoFile(null)
		photoPrefillAppliedRef.current = null
		seededFromPropRef.current = null
		lastScrapedUrlRef.current = ''
		lastScrapeAppliedRef.current = {}
		cacheSeededForUrlRef.current = null
		setImageCandidates([])
	}, [open, initialUrl, cancelScrape, resetPhotoExtract])

	// On open in edit mode with an existing URL, do a cache-only lookup for the
	// images that URL was originally scraped with and seed the picker on a hit.
	// This is a pure DB read (no fetch, no orchestrator), so re-picking from the
	// original candidates costs nothing; a real re-scrape stays behind the
	// Sparkles button. The functional setState guards against clobbering fresher
	// candidates if the user triggers a scrape before this resolves, and the
	// `cancelled` flag drops a late response after the dialog closes.
	useEffect(() => {
		if (!open || !isEdit) return
		const url = (initialUrl ?? '').trim()
		if (!url) return
		if (cacheSeededForUrlRef.current === url) return
		cacheSeededForUrlRef.current = url
		let cancelled = false
		void getCachedScrapeImages({ data: { url } })
			.then(res => {
				if (cancelled || res.kind !== 'ok' || res.imageUrls.length === 0) return
				setImageCandidates(prev => (prev.length > 0 ? prev : res.imageUrls))
			})
			.catch(() => {
				// Best-effort: a failed cache lookup just leaves the picker as-is.
			})
		return () => {
			cancelled = true
		}
	}, [open, isEdit, initialUrl])

	const photoExtractInFlight = photoState.phase === 'extracting'
	const formLocked = submitting || scrapeState.phase === 'scraping' || photoExtractInFlight
	const scrapeInFlight = scrapeState.phase === 'scraping'

	const triggerAutoScrape = (rawUrl: string) => {
		const normalized = normalizeHttpUrl(rawUrl)
		if (!normalized) return
		if (isSublistUrl(normalized)) return
		// Write the coerced form back so the saved item URL carries a scheme.
		if (normalized !== rawUrl) form.setFieldValue('url', normalized)
		if (normalized === lastScrapedUrlRef.current) return
		lastScrapedUrlRef.current = normalized
		startScrape(normalized)
	}

	const triggerManualScrape = (rawUrl: string) => {
		const normalized = normalizeHttpUrl(rawUrl)
		if (!normalized) return
		if (isSublistUrl(normalized)) return
		if (normalized !== rawUrl) form.setFieldValue('url', normalized)
		// Manual button always forces a fresh scrape so users can re-run after
		// editing the URL or just to bypass the cache.
		lastScrapedUrlRef.current = normalized
		startScrape(normalized, { force: true, ...(isEdit ? { itemId: props.item.id } : {}) })
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				ref={dialogRef}
				className="flex max-h-[85svh] flex-col overflow-hidden sm:max-w-xl lg:max-w-2xl max-sm:inset-0 max-sm:h-full max-sm:max-h-none max-sm:max-w-none max-sm:translate-none max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:rounded-none max-sm:pt-[max(1.5rem,env(safe-area-inset-top))] max-sm:pb-[calc(max(1.5rem,env(safe-area-inset-bottom))+var(--keyboard-inset,0px))] max-sm:data-open:zoom-in-100 max-sm:data-closed:zoom-out-100 max-sm:[&>[data-slot=dialog-close]]:top-[max(1rem,env(safe-area-inset-top))]"
				onOpenAutoFocus={event => {
					event.preventDefault()
					const target = window.matchMedia(MOBILE_DIALOG_QUERY).matches ? event.currentTarget : initialFocusRef.current
					if (target instanceof HTMLElement) target.focus({ preventScroll: true })
				}}
			>
				<DialogHeader className="shrink-0 pr-10">
					<DialogTitle>{isEdit ? m.items_form_edit_title() : m.items_form_add_title()}</DialogTitle>
					<DialogDescription>{isEdit ? m.items_form_edit_description() : m.items_form_add_description()}</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={e => {
						e.preventDefault()
						e.stopPropagation()
						form.handleSubmit()
					}}
					className="flex min-h-0 flex-1 flex-col gap-4 max-sm:flex-none"
				>
					<div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-1 -m-1 max-sm:flex-none max-sm:overflow-visible">
						{!isEdit && stagedPhotoFile && (
							<PhotoExtractStatus
								file={stagedPhotoFile}
								previewUrl={stagedPhotoPreview}
								phase={photoState.phase}
								error={photoState.error}
								ms={photoState.ms}
								elapsedMs={photoState.elapsedMs}
								onClear={() => {
									setStagedPhotoFile(null)
									photoPrefillAppliedRef.current = null
									seededFromPropRef.current = null
									resetPhotoExtract()
								}}
								onRetry={() => {
									photoPrefillAppliedRef.current = null
									void startPhotoExtract(stagedPhotoFile)
								}}
							/>
						)}

						<form.Field name="url">
							{field => {
								const urlScrapable = isHttpUrl(field.state.value) && !isSublistUrl(field.state.value)
								return (
									<div className="grid gap-2">
										<Label htmlFor={field.name}>{m.items_form_url_label()}</Label>
										<InputGroup>
											<InputGroupInput
												id={field.name}
												type="url"
												placeholder={URL_PLACEHOLDER}
												value={field.state.value}
												onChange={e => field.handleChange(e.target.value)}
												onBlur={() => {
													field.handleBlur()
													triggerAutoScrape(field.state.value)
												}}
												disabled={submitting || scrapeInFlight}
												ref={!isEdit ? initialFocusRef : undefined}
												maxLength={LIMITS.URL}
											/>
											<InputGroupAddon align="inline-end">
												<InputGroupButton
													type="button"
													size="icon-xs"
													aria-label={scrapeInFlight ? m.items_scrape_button_busy() : m.items_scrape_button()}
													title={scrapeInFlight ? m.items_scrape_button_busy() : m.items_scrape_button()}
													disabled={!urlScrapable || scrapeInFlight || submitting}
													onClick={() => triggerManualScrape(field.state.value)}
												>
													{scrapeInFlight ? <Loader2 className="animate-spin" /> : <Sparkles />}
												</InputGroupButton>
											</InputGroupAddon>
										</InputGroup>
										<ScrapeProgressAlert
											state={scrapeState}
											url={field.state.value}
											onCancel={cancelScrape}
											onRetry={() => triggerManualScrape(field.state.value)}
											className="mt-1"
										/>
									</div>
								)
							}}
						</form.Field>

						<form.Field name="title">
							{field => (
								<div className="grid gap-2">
									<Label htmlFor={field.name}>{m.items_field_title()}</Label>
									<Input
										id={field.name}
										name="item-title"
										placeholder={m.items_form_title_placeholder()}
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										onBlur={field.handleBlur}
										disabled={formLocked}
										ref={isEdit ? initialFocusRef : undefined}
										autoComplete="off"
										data-1p-ignore
										data-lpignore="true"
										maxLength={LIMITS.ITEM_TITLE}
									/>
									{field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
										<p className="text-destructive text-sm">
											{field.state.meta.errors.map(e => (typeof e === 'string' ? e : String(e))).join(', ')}
										</p>
									)}
								</div>
							)}
						</form.Field>

						<div className="grid grid-cols-2 gap-4">
							<form.Field name="price">
								{field => (
									<div className="grid gap-2">
										<Label htmlFor={field.name}>{m.items_form_price_label()}</Label>
										<Input
											id={field.name}
											placeholder="29.99"
											inputMode="decimal"
											value={field.state.value}
											onChange={e => field.handleChange(e.target.value)}
											onBlur={field.handleBlur}
											disabled={formLocked}
											maxLength={LIMITS.PRICE}
										/>
									</div>
								)}
							</form.Field>

							<form.Field name="quantity">
								{field => (
									<div className="grid gap-2">
										<Label htmlFor={field.name}>{m.items_field_quantity()}</Label>
										<Input
											id={field.name}
											type="number"
											min={1}
											max={999}
											value={field.state.value}
											onChange={e => field.handleChange(e.target.value)}
											onBlur={field.handleBlur}
											disabled={submitting}
										/>
									</div>
								)}
							</form.Field>
						</div>

						<form.Field name="priority">
							{field => (
								<div className="@container/priority grid gap-2">
									<Label id={`${field.name}-label`}>{m.items_field_priority()}</Label>
									{/* One row of four, or two by two once the field is too narrow for "Normal" (a phone with the text size turned up). */}
									<ToggleGroup
										type="single"
										variant="outline"
										value={field.state.value}
										onValueChange={v => {
											if (v) field.handleChange(v as typeof field.state.value)
										}}
										disabled={submitting}
										aria-labelledby={`${field.name}-label`}
										className="grid w-full grid-cols-4 sm:flex sm:w-fit @max-[12.5rem]/priority:grid-cols-2 @max-[12.5rem]/priority:gap-1"
									>
										{[...priorityEnumValues].reverse().map(p => (
											<ToggleGroupItem
												key={p}
												value={p}
												aria-label={priorityLabel(p)}
												className="min-w-0 px-1.5 @max-[12.5rem]/priority:rounded-md! @max-[12.5rem]/priority:border! data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary data-[state=on]:hover:text-primary-foreground"
											>
												{p !== 'normal' && <PriorityIcon priority={p} />}
												<span className={p === 'normal' ? undefined : 'hidden sm:inline'}>{priorityLabel(p)}</span>
											</ToggleGroupItem>
										))}
									</ToggleGroup>
								</div>
							)}
						</form.Field>

						{showCategory && (
							<form.Field name="categoryId">
								{field => (
									<div className="grid gap-2">
										<Label htmlFor={field.name}>{m.items_field_category()}</Label>
										<Select value={field.state.value} onValueChange={field.handleChange} disabled={submitting}>
											<SelectTrigger id={field.name} className="w-full sm:w-64">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value={NO_CATEGORY}>{m.items_category_none()}</SelectItem>
												{listCategories.categories.map(c => (
													<SelectItem key={c.id} value={String(c.id)}>
														{c.name}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
								)}
							</form.Field>
						)}

						<form.Field name="notes">
							{field => (
								<div className="grid gap-2">
									<Label htmlFor={field.name}>{m.items_form_notes_label()}</Label>
									<MarkdownTextarea
										id={field.name}
										placeholder={m.items_form_notes_placeholder()}
										rows={3}
										value={field.state.value}
										onChange={v => field.handleChange(v)}
										onBlur={field.handleBlur}
										disabled={formLocked}
										maxLength={LIMITS.LONG_TEXT}
									/>
								</div>
							)}
						</form.Field>

						<form.Field name="imageUrl">
							{field => {
								const currentUrl = field.state.value.trim() || null

								const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
									const file = e.target.files?.[0]
									e.target.value = ''
									if (!file || !isEdit) return
									setUploadingImage(true)
									try {
										// Pre-shrink on the client so the request body fits comfortably
										// under the function-runtime limit (Vercel ~4.5 MB on Node, 1 MB
										// on edge). Server still re-processes via Sharp.
										const upload = await resizeImageForUpload(file)
										const formData = new FormData()
										// eslint-disable-next-line i18next/no-literal-string -- form field name
										formData.append('file', upload)
										// eslint-disable-next-line i18next/no-literal-string -- form field name
										formData.append('itemId', String(props.item.id))
										const result = await uploadItemImage({ data: formData })
										if (result.kind === 'error') {
											toast.error(m.items_image_upload_failed({ message: uploadErrorText(result.reason) }))
											return
										}
										field.handleChange(result.value.url)
										toast.success(m.items_image_toast_uploaded())
									} catch (err) {
										const msg = errorText(err, m.items_unknown_error())
										toast.error(m.items_image_upload_failed({ message: msg }))
									} finally {
										setUploadingImage(false)
									}
								}

								const handleRemove = async () => {
									if (!isEdit || !storageConfigured) {
										field.handleChange('')
										return
									}
									const result = await removeItemImage({ data: { itemId: props.item.id } })
									if (result.kind === 'error') {
										toast.error(m.items_image_remove_failed({ message: uploadErrorText(result.reason) }))
										return
									}
									field.handleChange('')
									toast.success(m.items_image_toast_removed())
								}

								return (
									<div className="grid gap-2">
										<Label htmlFor={field.name}>{m.items_form_image_label()}</Label>
										{/* Preview current image if any */}
										{currentUrl && (
											<div className="flex items-center gap-3">
												<RemoteImage src={currentUrl} alt="" className="size-16 rounded border object-cover" />
												<Button
													type="button"
													variant="outline"
													size="sm"
													onClick={handleRemove}
													disabled={submitting || uploadingImage}
													className="gap-1.5"
												>
													<Trash2 className="size-3" />
													{m.action_remove()}
												</Button>
											</div>
										)}
										<ImagePicker
											images={imageCandidates}
											value={field.state.value}
											onChange={url => field.handleChange(url)}
											disabled={formLocked || uploadingImage}
										/>
										<div className="flex gap-2">
											<Input
												id={field.name}
												placeholder={showUploadButton ? m.items_form_image_placeholder_upload() : URL_PLACEHOLDER}
												value={field.state.value}
												onChange={e => field.handleChange(e.target.value)}
												onBlur={field.handleBlur}
												disabled={submitting || uploadingImage}
												maxLength={LIMITS.URL}
											/>
											{showUploadButton && (
												<>
													<input type="file" className="hidden" ref={fileInputRef} accept="image/*" onChange={handleFileChange} />
													<Button
														type="button"
														variant="outline"
														onClick={() => fileInputRef.current?.click()}
														disabled={submitting || uploadingImage}
														className="shrink-0 gap-1.5"
													>
														{uploadingImage ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
														{m.items_form_upload_button()}
													</Button>
												</>
											)}
										</div>
										{!isEdit && storageConfigured && <p className="text-muted-foreground text-xs">{m.items_form_upload_after_create()}</p>}
									</div>
								)
							}}
						</form.Field>

						{error && (
							<Alert variant="destructive">
								<AlertTitle>{isEdit ? m.items_form_error_update_title() : m.items_form_error_add_title()}</AlertTitle>
								<AlertDescription>{error}</AlertDescription>
							</Alert>
						)}
					</div>
					<DialogFooter className="shrink-0">
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
							{m.action_cancel()}
						</Button>
						<Button type="submit" disabled={submitting}>
							{submitting ? m.state_saving() : isEdit ? m.action_save() : m.items_add_submit()}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

type PhotoExtractStatusProps = {
	file: File
	previewUrl: string | null
	phase: 'idle' | 'extracting' | 'done' | 'failed'
	error?: string
	ms?: number
	elapsedMs: number
	onClear: () => void
	onRetry: () => void
}

function PhotoExtractStatus({ file, previewUrl, phase, error, ms, elapsedMs, onClear, onRetry }: PhotoExtractStatusProps) {
	const isExtracting = phase === 'extracting'
	const isDone = phase === 'done'
	const isFailed = phase === 'failed'

	return (
		<Alert variant={isFailed ? 'destructive' : 'default'} className="text-sm">
			{isExtracting && <Loader2 className="animate-spin text-muted-foreground" />}
			{isDone && <Camera className="text-emerald-600 dark:text-emerald-500" />}
			{isFailed && <AlertCircle />}
			<AlertTitle>
				{isExtracting && m.items_photo_reading({ seconds: formatNumber(elapsedMs / 1000, ONE_DECIMAL) })}
				{isDone && (ms !== undefined ? m.items_photo_read_in({ seconds: formatNumber(ms / 1000, ONE_DECIMAL) }) : m.items_photo_read())}
				{isFailed && m.items_photo_failed()}
			</AlertTitle>
			<AlertDescription>
				<div className="flex items-center gap-3">
					{previewUrl && <img src={previewUrl} alt="" className="size-12 rounded border object-cover" />}
					<span className="truncate text-xs text-muted-foreground">{file.name}</span>
					<div className="ml-auto flex gap-2">
						{isFailed && (
							<Button type="button" size="sm" variant="outline" onClick={onRetry}>
								{m.action_try_again()}
							</Button>
						)}
						<Button type="button" size="sm" variant="outline" onClick={onClear} className="gap-1.5">
							<Trash2 className="size-4" /> {m.action_remove()}
						</Button>
					</div>
				</div>
				{isFailed && error && <p className="mt-2 text-xs">{error}</p>}
				{isDone && <p className="mt-2 text-xs text-muted-foreground">{m.items_photo_filled_hint()}</p>}
			</AlertDescription>
		</Alert>
	)
}
