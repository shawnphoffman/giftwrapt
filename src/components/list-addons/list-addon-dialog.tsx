import { useForm } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { DollarSign, Loader2, Sparkles, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'

import { copyGiftIdeaToAddon } from '@/api/gift-ideas'
import { createListAddon, updateListAddon } from '@/api/list-addons'
import type { AddonOnList } from '@/api/lists'
import { getCachedScrapeImages } from '@/api/scraper'
import { uploadListAddonImage } from '@/api/uploads'
import { MarkdownTextarea } from '@/components/common/markdown-textarea'
import { RemoteImage } from '@/components/common/remote-image'
import { ImagePicker } from '@/components/items/image-picker'
import { ScrapeProgressAlert } from '@/components/items/scrape-progress-alert'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { useStorageStatus } from '@/hooks/use-storage-status'
import { errorText, uploadErrorText } from '@/lib/i18n/errors'
import { normalizeAmountInput } from '@/lib/i18n/format'
import { zodIssuesText, zodParams } from '@/lib/i18n/zod'
import { applyListEventLocally } from '@/lib/list-events'
import { applyScrapePrefill } from '@/lib/scrapers/apply-prefill'
import { resizeImageForUpload } from '@/lib/storage/client-resize'
import { normalizeHttpUrl } from '@/lib/urls'
import { useScrapeUrl } from '@/lib/use-scrape-url'
import { LIMITS } from '@/lib/validation/limits'
import { m } from '@/paraglide/messages.js'

export type ListAddonInitialValues = Partial<{
	description: string
	notes: string
	totalCost: string
	url: string
	imageUrl: string
}>

type BaseProps = {
	open: boolean
	onOpenChange: (open: boolean) => void
	listId: number
}

type CreateProps = BaseProps & {
	mode?: 'create'
	addon?: never
	// Prefills the form. A prefilled URL counts as already scraped: it never
	// auto-scrapes on open or first blur, but its cached scrape images are
	// offered in the picker.
	initialValues?: ListAddonInitialValues
	// Claiming a gift idea: submitting copies the idea into this off-list gift
	// and deletes the idea (server-side, one transaction). Pair with
	// `initialValues` prefilled from the idea.
	fromIdea?: { ideaItemId: number }
}
type EditProps = BaseProps & { mode: 'edit'; addon: AddonOnList; initialValues?: never; fromIdea?: never }

type Props = CreateProps | EditProps

// Built per submit, not when the module loads, so the messages are worded in
// the language of the page showing them.
const buildSchema = () =>
	z.object({
		url: z.string().max(LIMITS.URL).optional(),
		description: z.string().min(1, m.lists_addon_description_required()).max(LIMITS.SHORT_TEXT, m.lists_addon_too_long()),
		notes: z.string().max(LIMITS.MEDIUM_TEXT, m.lists_addon_too_long()).optional(),
		totalCost: z
			.string()
			.trim()
			.optional()
			.transform(v => (v ? normalizeAmountInput(v) : v))
			.refine(v => !v || /^\d+(\.\d{1,2})?$/.test(v), {
				message: m.lists_addon_cost_invalid(),
			}),
		imageUrl: z.string().max(LIMITS.URL).optional(),
	})

function getErrorMessage(errors: Array<unknown>): string {
	return errors
		.map(err => {
			if (typeof err === 'string') return err
			if (err && typeof err === 'object' && 'message' in err) return (err as { message: string }).message
			return String(err)
		})
		.join(', ')
}

export function ListAddonDialog(props: Props) {
	const { open, onOpenChange, listId } = props
	const isEdit = props.mode === 'edit'
	const fromIdea = props.mode === 'edit' ? undefined : props.fromIdea
	const router = useRouter()
	const queryClient = useQueryClient()
	const [submitting, setSubmitting] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const initial: ListAddonInitialValues = isEdit
		? {
				description: props.addon.description,
				notes: props.addon.notes ?? '',
				totalCost: props.addon.totalCost ?? '',
				url: props.addon.url ?? '',
				imageUrl: props.addon.imageUrl ?? '',
			}
		: (props.initialValues ?? {})

	// Scrape integration, mirroring the item form. lastScrapedUrlRef stops the
	// blur handler from re-firing while the URL is unchanged; the Sparkles
	// button always forces. Only the description and image are prefilled from
	// a scrape: Total cost is what the gifter paid, not the listed price.
	const { state: scrapeState, start: startScrape, cancel: cancelScrape } = useScrapeUrl()
	const lastScrapedUrlRef = useRef('')
	const lastScrapeAppliedRef = useRef<Partial<{ description: string; imageUrl: string }>>({})
	const cacheSeededForUrlRef = useRef<string | null>(null)
	const [imageCandidates, setImageCandidates] = useState<ReadonlyArray<string>>([])

	// Direct image upload. The storage key embeds the addon id, so in create
	// mode the chosen file is staged and uploaded once the addon exists; in
	// edit mode it uploads right away, like the item edit dialog.
	const { configured: storageConfigured } = useStorageStatus()
	const fileInputRef = useRef<HTMLInputElement>(null)
	const [uploadingImage, setUploadingImage] = useState(false)
	const [stagedFile, setStagedFile] = useState<File | null>(null)
	const [stagedPreview, setStagedPreview] = useState<string | null>(null)

	useEffect(() => {
		if (!stagedFile) {
			setStagedPreview(null)
			return
		}
		const previewUrl = URL.createObjectURL(stagedFile)
		setStagedPreview(previewUrl)
		return () => URL.revokeObjectURL(previewUrl)
	}, [stagedFile])

	// Uploads the staged file to a just-created addon. A failure keeps the
	// addon; the gifter can retry from the edit dialog.
	async function uploadStagedImage(addonId: number) {
		if (!stagedFile) return
		try {
			const upload = await resizeImageForUpload(stagedFile)
			const formData = new FormData()
			formData.append('file', upload)
			formData.append('addonId', String(addonId))
			const result = await uploadListAddonImage({ data: formData })
			if (result.kind === 'error') toast.error(m.lists_addon_image_upload_failed({ message: uploadErrorText(result.reason) }))
		} catch (err) {
			toast.error(m.lists_addon_image_upload_failed({ message: errorText(err, m.lists_addon_save_failed()) }))
		}
	}

	const form = useForm({
		defaultValues: {
			url: initial.url ?? '',
			description: initial.description ?? '',
			notes: initial.notes ?? '',
			totalCost: initial.totalCost ?? '',
			imageUrl: initial.imageUrl ?? '',
		},
		onSubmit: async ({ value }) => {
			const parsed = buildSchema().safeParse(value, zodParams())
			if (!parsed.success) {
				setError(zodIssuesText(parsed.error))
				return
			}

			const url = normalizeHttpUrl(parsed.data.url) ?? (parsed.data.url?.trim() || null)
			const imageUrl = parsed.data.imageUrl?.trim() || null
			const notes = parsed.data.notes?.trim() || null
			const totalCost = parsed.data.totalCost?.trim() || null

			setSubmitting(true)
			setError(null)
			try {
				if (isEdit) {
					const result = await updateListAddon({
						data: {
							addonId: props.addon.id,
							description: parsed.data.description.trim(),
							notes,
							totalCost,
							url,
							imageUrl,
						},
					})

					if (result.kind === 'error') {
						switch (result.reason) {
							case 'not-yours':
								setError(m.lists_addon_error_not_yours_edit())
								break
							case 'not-found':
								setError(m.lists_addon_error_gone())
								break
						}
						return
					}

					toast.success(m.lists_addon_updated())
				} else {
					const data = {
						listId,
						description: parsed.data.description.trim(),
						notes: notes ?? undefined,
						totalCost: totalCost ?? undefined,
						url: url ?? undefined,
						imageUrl: imageUrl ?? undefined,
					}
					const result = fromIdea
						? await copyGiftIdeaToAddon({ data: { ...data, ideaItemId: fromIdea.ideaItemId } })
						: await createListAddon({ data })

					if (result.kind === 'error') {
						switch (result.reason) {
							case 'idea-not-found':
							case 'idea-already-used':
								// Someone else got to it first. Close and refresh so it drops out.
								toast.error(m.lists_addon_idea_used())
								applyListEventLocally({ kind: 'addon', listId, addonId: 0 }, { queryClient, router })
								onOpenChange(false)
								break
							case 'group-out-of-order':
								// The view was stale: an earlier idea in the set is still on the list.
								setError(m.lists_addon_error_idea_out_of_order())
								applyListEventLocally({ kind: 'addon', listId, addonId: 0 }, { queryClient, router })
								break
							case 'not-allowed':
								setError(m.lists_addon_error_ideas_not_allowed())
								break
							case 'not-visible':
								setError(m.lists_addon_error_not_visible())
								break
							case 'cannot-add-to-own-list':
								setError(m.lists_addon_error_own_list())
								break
							case 'list-not-found':
								setError(m.lists_addon_error_list_gone())
								break
						}
						return
					}

					await uploadStagedImage(result.addon.id)
					toast.success(fromIdea ? m.lists_addon_idea_claimed() : m.lists_addon_added())
				}

				// Refresh the actor's own surfaces immediately. The gifter list view
				// renders addons via listAddonsQueryOptions (React Query), which
				// router.invalidate alone wouldn't touch; SSE only reaches it on a
				// shared-process host, not Vercel.
				applyListEventLocally({ kind: 'addon', listId, addonId: isEdit ? props.addon.id : 0 }, { queryClient, router })
				onOpenChange(false)
				form.reset()
			} catch (err) {
				setError(errorText(err, m.lists_addon_save_failed()))
			} finally {
				setSubmitting(false)
			}
		},
	})

	// Shared "fill if empty" rule (see applyScrapePrefill), limited to the
	// description (from the scraped title) and the image.
	useEffect(() => {
		if (scrapeState.phase !== 'partial' && scrapeState.phase !== 'done') return
		const result = scrapeState.result
		if (!result) return
		const values = form.state.values
		const applied = lastScrapeAppliedRef.current
		const update = applyScrapePrefill({ title: values.description, price: '', notes: '', imageUrl: values.imageUrl }, result, {
			title: applied.description,
			imageUrl: applied.imageUrl,
		})
		if (update.title !== undefined) {
			form.setFieldValue('description', update.title.slice(0, LIMITS.SHORT_TEXT))
			applied.description = update.title.slice(0, LIMITS.SHORT_TEXT)
		}
		if (update.imageUrl !== undefined) {
			form.setFieldValue('imageUrl', update.imageUrl)
			applied.imageUrl = update.imageUrl
		}
		setImageCandidates(update.imageCandidates)
	}, [scrapeState, form])

	// On open, treat any existing/prefilled URL as already scraped so an
	// unchanged URL never auto-scrapes; on close, tear down scrape state.
	const initialUrl = (initial.url ?? '').trim()
	useEffect(() => {
		if (open) {
			lastScrapedUrlRef.current = initialUrl
			return
		}
		cancelScrape()
		lastScrapedUrlRef.current = ''
		lastScrapeAppliedRef.current = {}
		cacheSeededForUrlRef.current = null
		setImageCandidates([])
		setStagedFile(null)
	}, [open, initialUrl, cancelScrape])

	// Cache-only lookup of the images the initial URL was scraped with, so they
	// can be re-picked for free (same as the item edit dialog).
	useEffect(() => {
		if (!open || !initialUrl) return
		if (cacheSeededForUrlRef.current === initialUrl) return
		cacheSeededForUrlRef.current = initialUrl
		let cancelled = false
		void getCachedScrapeImages({ data: { url: initialUrl } })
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
	}, [open, initialUrl])

	const scrapeInFlight = scrapeState.phase === 'scraping'
	const formLocked = submitting || scrapeInFlight

	const triggerAutoScrape = (rawUrl: string) => {
		const normalized = normalizeHttpUrl(rawUrl)
		if (!normalized) return
		if (normalized !== rawUrl) form.setFieldValue('url', normalized)
		if (normalized === lastScrapedUrlRef.current) return
		lastScrapedUrlRef.current = normalized
		startScrape(normalized)
	}

	const triggerManualScrape = (rawUrl: string) => {
		const normalized = normalizeHttpUrl(rawUrl)
		if (!normalized) return
		if (normalized !== rawUrl) form.setFieldValue('url', normalized)
		lastScrapedUrlRef.current = normalized
		startScrape(normalized, { force: true })
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl lg:max-w-2xl">
				<DialogHeader>
					<DialogTitle>
						{isEdit ? m.lists_addon_dialog_title_edit() : fromIdea ? m.lists_addon_dialog_title_claim() : m.lists_addon_dialog_title_add()}
					</DialogTitle>
					<DialogDescription>
						{isEdit
							? m.lists_addon_dialog_description_edit()
							: fromIdea
								? m.lists_addon_dialog_description_claim()
								: m.lists_addon_dialog_description_add()}
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={e => {
						e.preventDefault()
						e.stopPropagation()
						form.handleSubmit()
					}}
					className="space-y-4"
				>
					<form.Field name="url">
						{field => {
							const urlScrapable = normalizeHttpUrl(field.state.value) !== null
							return (
								<div className="grid gap-2">
									<Label htmlFor={field.name}>{m.lists_addon_url_label()}</Label>
									<InputGroup>
										<InputGroupInput
											id={field.name}
											type="url"
											placeholder={m.lists_addon_url_placeholder()}
											value={field.state.value}
											onChange={e => field.handleChange(e.target.value)}
											onBlur={() => {
												field.handleBlur()
												triggerAutoScrape(field.state.value)
											}}
											disabled={submitting || scrapeInFlight}
											maxLength={LIMITS.URL}
										/>
										<InputGroupAddon align="inline-end">
											<InputGroupButton
												type="button"
												size="icon-xs"
												aria-label={scrapeInFlight ? m.lists_addon_import_busy() : m.lists_addon_import_label()}
												title={scrapeInFlight ? m.lists_addon_import_busy() : m.lists_addon_import_label()}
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

					<form.Field name="description">
						{field => (
							<div className="grid gap-2">
								<Label htmlFor={field.name}>{m.lists_addon_what_label()}</Label>
								<Input
									id={field.name}
									type="text"
									placeholder={m.lists_addon_what_placeholder()}
									value={field.state.value}
									onChange={e => field.handleChange(e.target.value)}
									onBlur={field.handleBlur}
									disabled={formLocked}
									maxLength={LIMITS.SHORT_TEXT}
								/>
								{field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
									<p className="text-destructive text-sm">{getErrorMessage(field.state.meta.errors)}</p>
								)}
							</div>
						)}
					</form.Field>

					<form.Field name="totalCost">
						{field => (
							<div className="grid gap-2">
								<Label htmlFor={field.name}>{m.lists_addon_cost_label()}</Label>
								<div className="relative">
									<DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
									<Input
										id={field.name}
										type="number"
										inputMode="decimal"
										min="0"
										step="0.01"
										placeholder="0.00"
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										onBlur={field.handleBlur}
										disabled={submitting}
										className="pl-8"
									/>
								</div>
								{field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
									<p className="text-destructive text-sm">{getErrorMessage(field.state.meta.errors)}</p>
								)}
							</div>
						)}
					</form.Field>

					<form.Field name="notes">
						{field => (
							<div className="grid gap-2">
								<Label htmlFor={field.name}>{m.lists_addon_notes_label()}</Label>
								<MarkdownTextarea
									id={field.name}
									placeholder={m.lists_addon_notes_placeholder()}
									rows={3}
									value={field.state.value}
									onChange={v => field.handleChange(v)}
									onBlur={field.handleBlur}
									disabled={submitting}
									maxLength={LIMITS.MEDIUM_TEXT}
								/>
								{field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
									<p className="text-destructive text-sm">{getErrorMessage(field.state.meta.errors)}</p>
								)}
							</div>
						)}
					</form.Field>

					<form.Field name="imageUrl">
						{field => {
							const currentUrl = field.state.value.trim() || null

							// Any other way of choosing an image replaces a staged file.
							const setImageUrl = (url: string) => {
								setStagedFile(null)
								field.handleChange(url)
							}

							const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
								const file = e.target.files?.[0]
								e.target.value = ''
								if (!file) return
								if (!isEdit) {
									// The staged file becomes the image, so drop the URL rather
									// than mirror one that is about to be replaced.
									setStagedFile(file)
									field.handleChange('')
									return
								}
								setUploadingImage(true)
								try {
									// Pre-shrink so the request fits under the function-runtime body
									// limit; the server re-processes it anyway.
									const upload = await resizeImageForUpload(file)
									const formData = new FormData()
									// eslint-disable-next-line i18next/no-literal-string -- form field name
									formData.append('file', upload)
									// eslint-disable-next-line i18next/no-literal-string -- form field name
									formData.append('addonId', String(props.addon.id))
									const result = await uploadListAddonImage({ data: formData })
									if (result.kind === 'error') {
										toast.error(m.lists_addon_image_upload_failed({ message: uploadErrorText(result.reason) }))
										return
									}
									field.handleChange(result.value.url)
									toast.success(m.lists_addon_image_uploaded())
									// The upload is saved already; refresh the card behind the dialog.
									applyListEventLocally({ kind: 'addon', listId, addonId: props.addon.id }, { queryClient, router })
								} catch (err) {
									toast.error(m.lists_addon_image_upload_failed({ message: errorText(err, m.lists_addon_save_failed()) }))
								} finally {
									setUploadingImage(false)
								}
							}

							return (
								<div className="grid gap-2">
									<Label htmlFor={field.name}>{m.lists_addon_image_label()}</Label>
									{currentUrl && (
										<div className="flex items-center gap-3">
											<RemoteImage src={currentUrl} alt="" className="size-16 rounded border object-cover" />
											<Button
												type="button"
												variant="outline"
												size="sm"
												onClick={() => field.handleChange('')}
												disabled={submitting || uploadingImage}
												className="gap-1.5"
											>
												<Trash2 className="size-3" />
												{m.action_remove()}
											</Button>
										</div>
									)}
									{stagedFile && (
										<div className="flex items-center gap-3">
											{stagedPreview && <img src={stagedPreview} alt="" className="size-16 rounded border object-cover" />}
											<span className="min-w-0 truncate text-xs text-muted-foreground">{stagedFile.name}</span>
											<Button
												type="button"
												variant="outline"
												size="sm"
												onClick={() => setStagedFile(null)}
												disabled={submitting}
												className="shrink-0 gap-1.5"
											>
												<Trash2 className="size-3" />
												{m.action_remove()}
											</Button>
										</div>
									)}
									<ImagePicker
										images={imageCandidates}
										value={field.state.value}
										onChange={setImageUrl}
										disabled={formLocked || uploadingImage}
									/>
									<div className="flex gap-2">
										<Input
											id={field.name}
											placeholder={m.lists_addon_url_placeholder()}
											value={field.state.value}
											onChange={e => setImageUrl(e.target.value)}
											onBlur={field.handleBlur}
											disabled={submitting || uploadingImage}
											maxLength={LIMITS.URL}
										/>
										{storageConfigured && (
											<>
												<input type="file" className="hidden" ref={fileInputRef} accept="image/*" onChange={handleFilePick} />
												<Button
													type="button"
													variant="outline"
													onClick={() => fileInputRef.current?.click()}
													disabled={formLocked || uploadingImage}
													className="shrink-0 gap-1.5"
												>
													{uploadingImage ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
													{currentUrl || stagedFile ? m.lists_addon_image_replace_button() : m.lists_addon_image_upload_button()}
												</Button>
											</>
										)}
									</div>
								</div>
							)
						}}
					</form.Field>

					{error && (
						<Alert variant="destructive">
							<AlertTitle>{isEdit ? m.lists_addon_error_title_update() : m.lists_addon_error_title_save()}</AlertTitle>
							<AlertDescription>{error}</AlertDescription>
						</Alert>
					)}

					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
							{m.action_cancel()}
						</Button>
						<Button type="submit" disabled={submitting || uploadingImage}>
							{submitting ? m.state_saving() : isEdit ? m.action_save() : fromIdea ? m.lists_addon_claim_button() : m.action_add()}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
