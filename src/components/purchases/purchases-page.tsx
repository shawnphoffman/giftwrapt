import { startOfMonth } from 'date-fns'
import {
	ChevronDown,
	ChevronsDownUp,
	ChevronsUpDown,
	DollarSign,
	ExternalLink,
	FileText,
	Gift,
	Info,
	PackagePlus,
	Paperclip,
	Pencil,
	Receipt,
	StickyNote,
	Truck,
	Users,
} from 'lucide-react'
import { Fragment, lazy, Suspense, useMemo, useState } from 'react'

import type { SummaryItem } from '@/api/purchases'
import { DateRangeFilter } from '@/components/common/date-range-filter'
import DependentAvatar from '@/components/common/dependent-avatar'
import { MarkdownNotes } from '@/components/common/markdown-notes'
import { PageHeading } from '@/components/common/page-heading'
import UserAvatar from '@/components/common/user-avatar'
import { PurchasesOrphanSummary } from '@/components/orphan-claims/purchases-orphan-summary'
import { ContributionSplitDialog } from '@/components/purchases/contribution-split-dialog'
import { type EditablePurchase, PurchaseEditDialog } from '@/components/purchases/purchase-edit-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TapTooltip, TapTooltipContent, TapTooltipTrigger, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { detectCarrier } from '@/lib/tracking/carriers'
import { cn } from '@/lib/utils'

// recharts is ~350 KB. The chart cards only render once spend data is
// summarised, so paying that cost up front for every /purchases visit
// (especially for empty / first-time users) is wasteful. Pull the chart
// island in lazily so the page paints first, then hydrates the charts.
const SpendByRecipientChart = lazy(() => import('./purchases-charts').then(mod => ({ default: mod.SpendByRecipientChart })))
const SpendOverTimeChart = lazy(() => import('./purchases-charts').then(mod => ({ default: mod.SpendOverTimeChart })))
const ChartCardFallback = () => (
	<CardContent>
		<Skeleton className="h-60 w-full" />
	</CardContent>
)
import { useMoney } from '@/hooks/use-money'
import { useStoredTimeframe } from '@/hooks/use-stored-timeframe'
import { formatDate, formatNumber } from '@/lib/i18n/format'
import { groupByPerson, type PersonGroup } from '@/lib/purchases-grouping'
import { matchesTimeframe, type TimeframeValue } from '@/lib/timeframe'
import { m } from '@/paraglide/messages.js'

import { Separator } from '../ui/separator'

// Chart axis label for a month: "Nov 26".
const MONTH_LABEL = { month: 'short', year: '2-digit' } as const

function toEditable(item: SummaryItem): EditablePurchase | null {
	// Co-gifter claims aren't editable until we have UI for per-gifter spend.
	if (item.isCoGifter) return null
	if (item.type === 'claim' && item.giftId != null) {
		return {
			type: 'claim',
			giftId: item.giftId,
			quantity: item.quantity,
			totalCost: item.totalCostRaw,
			notes: item.notes,
			trackingNumber: item.trackingNumber,
			attachmentUrls: item.attachmentUrls,
		}
	}
	if (item.type === 'addon' && item.addonId != null) {
		return {
			type: 'addon',
			addonId: item.addonId,
			totalCost: item.totalCostRaw,
			notes: item.notes,
			trackingNumber: item.trackingNumber,
			attachmentUrls: item.attachmentUrls,
		}
	}
	return null
}

type Props = {
	items: Array<SummaryItem>
	partner: { name: string; image: string | null } | null
}

// An average count, one decimal: "2.5".
const ONE_DECIMAL = { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false } as const

type MonthBucket = { month: string; gifts: number; addons: number }

function buildMonthlyBuckets(items: Array<SummaryItem>): Array<MonthBucket> {
	if (items.length === 0) return []
	const map = new Map<string, MonthBucket>()
	let minTime = Infinity
	let maxTime = -Infinity
	for (const item of items) {
		const d = startOfMonth(new Date(item.createdAt))
		const key = d.toISOString()
		if (d.getTime() < minTime) minTime = d.getTime()
		if (d.getTime() > maxTime) maxTime = d.getTime()
		let bucket = map.get(key)
		if (!bucket) {
			bucket = { month: formatDate(d, MONTH_LABEL), gifts: 0, addons: 0 }
			map.set(key, bucket)
		}
		const cost = item.cost ?? 0
		if (item.type === 'claim') bucket.gifts += cost
		else bucket.addons += cost
	}
	// Fill gaps so the x-axis reads continuously.
	const result: Array<MonthBucket> = []
	const cursor = new Date(minTime)
	const end = new Date(maxTime)
	while (cursor.getTime() <= end.getTime()) {
		const key = cursor.toISOString()
		result.push(map.get(key) ?? { month: formatDate(cursor, MONTH_LABEL), gifts: 0, addons: 0 })
		cursor.setMonth(cursor.getMonth() + 1)
	}
	return result
}

const DEFAULT_TIMEFRAME: TimeframeValue = { kind: 'preset', preset: '6m' }

export function PurchasesPageContent({ items, partner }: Props) {
	const money = useMoney()
	const [timeframe, setTimeframe] = useStoredTimeframe('purchases', DEFAULT_TIMEFRAME)
	const [openKeys, setOpenKeys] = useState<Set<string>>(new Set())
	const [editing, setEditing] = useState<EditablePurchase | null>(null)
	const [dialogOpen, setDialogOpen] = useState(false)

	function openEdit(item: SummaryItem) {
		const editable = toEditable(item)
		if (!editable) return
		setEditing(editable)
		setDialogOpen(true)
	}

	function handleDialogChange(open: boolean) {
		setDialogOpen(open)
		if (!open) setEditing(null)
	}

	function toggleOpen(key: string) {
		setOpenKeys(prev => {
			const next = new Set(prev)
			if (next.has(key)) next.delete(key)
			else next.add(key)
			return next
		})
	}

	const filtered = useMemo(() => items.filter(i => matchesTimeframe(i.createdAt, timeframe)), [items, timeframe])

	const groups = useMemo(() => groupByPerson(filtered), [filtered])
	const monthly = useMemo(() => buildMonthlyBuckets(filtered), [filtered])

	const allOpen = groups.length > 0 && openKeys.size === groups.length
	function toggleAll() {
		if (allOpen) setOpenKeys(new Set())
		else setOpenKeys(new Set(groups.map(g => g.key)))
	}

	const metrics = useMemo(() => {
		const totalGifts = filtered.filter(i => i.type === 'claim').length
		const totalAddons = filtered.filter(i => i.type === 'addon').length
		const totalItems = totalGifts + totalAddons

		const giftsTotalSpend = filtered.reduce((s, i) => s + (i.type === 'claim' ? (i.cost ?? 0) : 0), 0)
		const addonsTotalSpend = filtered.reduce((s, i) => s + (i.type === 'addon' ? (i.cost ?? 0) : 0), 0)
		const totalSpend = giftsTotalSpend + addonsTotalSpend

		const itemsWithCost = filtered.filter(i => (i.cost ?? 0) > 0)
		const perItem = totalItems > 0 ? totalSpend / totalItems : 0
		const perItemExclZero = itemsWithCost.length > 0 ? itemsWithCost.reduce((s, i) => s + (i.cost ?? 0), 0) / itemsWithCost.length : 0
		const maxSpend = itemsWithCost.reduce((max, i) => Math.max(max, i.cost ?? 0), 0)

		const totalPeople = groups.length
		const peopleWithSpend = groups.filter(g => g.totalSpent > 0).length
		const itemsPerPerson = totalPeople > 0 ? totalItems / totalPeople : 0
		const itemsPerPersonExclZero = peopleWithSpend > 0 ? itemsWithCost.length / peopleWithSpend : 0

		// Groups are pre-sorted by totalSpent desc. Top is the first with spend;
		// bottom is the last with spend (so we don't surface zero-spend rows).
		const spendingGroups = groups.filter(g => g.totalSpent > 0)
		const topGroup: PersonGroup | null = spendingGroups[0] ?? null
		const bottomGroup: PersonGroup | null = spendingGroups.length > 0 ? spendingGroups[spendingGroups.length - 1] : null

		return {
			totalGifts,
			totalAddons,
			totalItems,
			giftsTotalSpend,
			addonsTotalSpend,
			totalSpend,
			perItem,
			perItemExclZero,
			maxSpend,
			totalPeople,
			peopleWithSpend,
			itemsPerPerson,
			itemsPerPersonExclZero,
			topGroup,
			bottomGroup,
		}
	}, [filtered, groups])

	const recipientChartData = useMemo(
		() =>
			groups.map(g => ({
				name: g.name,
				gifts: g.giftsTotal,
				addons: g.addonsTotal,
			})),
		[groups]
	)

	return (
		<div className="wish-page">
			<div className="flex flex-col flex-1 gap-6">
				<PageHeading title={m.page_purchases()} icon={Receipt} color="pink" />

				<p className="text-sm text-muted-foreground">{m.purchases_intro()}</p>

				<PurchasesOrphanSummary />

				{/* CONTROLS */}
				<div className="flex flex-wrap items-center justify-between gap-3">
					<DateRangeFilter value={timeframe} onChange={setTimeframe} />
					{groups.length > 0 && (
						<Button variant="outline" size="sm" onClick={toggleAll}>
							{allOpen ? (
								<>
									<ChevronsDownUp className="size-4" /> {m.purchases_collapse_all()}
								</>
							) : (
								<>
									<ChevronsUpDown className="size-4" /> {m.purchases_expand_all()}
								</>
							)}
						</Button>
					)}
				</div>

				{filtered.length === 0 ? (
					<div className="text-sm text-muted-foreground py-6 text-center border border-dashed rounded-lg bg-accent/30">
						{m.purchases_empty_timeframe()}
					</div>
				) : (
					<>
						{/* PER-PERSON BREAKDOWN */}
						<div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
							<Table>
								<TableHeader className="bg-muted">
									<TableRow>
										<TableHead className="pl-3">{m.purchases_column_person()}</TableHead>
										<TableHead className="text-right">{m.purchases_label_gifts()}</TableHead>
										<TableHead className="text-right">{m.purchases_label_addons()}</TableHead>
										<TableHead className="text-right">{m.purchases_label_total()}</TableHead>
										<TableHead className="w-8 pr-3"></TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{groups.map(g => {
										const isOpen = openKeys.has(g.key)
										const purchaseCount = g.claimCount + g.addonCount
										return (
											<Fragment key={g.key}>
												<TableRow className="cursor-pointer" data-state={isOpen ? 'open' : 'closed'} onClick={() => toggleOpen(g.key)}>
													<TableCell className="pl-3 py-2">
														<div className="flex items-center gap-3 min-w-0">
															<RecipientAvatar group={g} size="medium" />
															<div className="flex flex-col min-w-0">
																<div className="flex items-center gap-2 min-w-0">
																	<span className="font-medium truncate">{g.name}</span>
																</div>
																<span className="text-xs text-muted-foreground">{m.purchases_count({ count: purchaseCount })}</span>
															</div>
														</div>
													</TableCell>
													<TableCell className="text-right">
														<MoneyChip amount={g.giftsTotal} variant="gifts" />
													</TableCell>
													<TableCell className="text-right">
														<MoneyChip amount={g.addonsTotal} variant="addons" />
													</TableCell>
													<TableCell className="text-right">
														<MoneyChip amount={g.totalSpent} variant="total" />
													</TableCell>
													<TableCell className="pr-3 text-muted-foreground">
														<ChevronDown className={`size-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
													</TableCell>
												</TableRow>
												<TableRow className="hover:bg-transparent border-0">
													<TableCell colSpan={5} className="p-0">
														<div
															className={cn(
																'grid transition-[grid-template-rows] duration-200 ease-out',
																isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
															)}
															aria-hidden={!isOpen}
														>
															<div className="overflow-hidden">
																<div className="divide-y border-b bg-muted/50">
																	{g.items.map((item, i) => (
																		<PurchaseDetailRow key={`${g.key}-${i}`} item={item} partner={partner} onEdit={() => openEdit(item)} />
																	))}
																</div>
															</div>
														</div>
													</TableCell>
												</TableRow>
											</Fragment>
										)
									})}
								</TableBody>
								<TableFooter className="bg-muted">
									<TableRow>
										<TableCell className="pl-3 font-semibold">{m.purchases_label_total()}</TableCell>
										<TableCell className="text-right">
											<MoneyChip amount={metrics.giftsTotalSpend} variant="gifts" />
										</TableCell>
										<TableCell className="text-right">
											<MoneyChip amount={metrics.addonsTotalSpend} variant="addons" />
										</TableCell>
										<TableCell className="text-right">
											<MoneyChip amount={metrics.totalSpend} variant="total" />
										</TableCell>
										<TableCell className="pr-3"></TableCell>
									</TableRow>
								</TableFooter>
							</Table>
						</div>

						<Separator />

						{/* METRICS + CHART (below the list) */}
						<div className="flex flex-col gap-4 **:data-[slot=card]:bg-linear-to-t **:data-[slot=card]:from-accent/50 **:data-[slot=card]:to-card dark:**:data-[slot=card]:bg-card">
							<div className="grid grid-cols-1 @md/page:grid-cols-2 @4xl/page:grid-cols-3 gap-4">
								<MetricsGroup title={m.purchases_metrics_totals()} cols={3}>
									<Metric label={m.purchases_metric_total_spend()} value={<MoneyChip amount={metrics.totalSpend} variant="total" />} />
									<Metric label={m.purchases_label_gifts()} value={<MoneyChip amount={metrics.giftsTotalSpend} variant="gifts" />} />
									<Metric label={m.purchases_label_addons()} value={<MoneyChip amount={metrics.addonsTotalSpend} variant="addons" />} />
									<Metric
										label={m.purchases_metric_total_items()}
										value={<span className="text-base font-semibold tabular-nums">{metrics.totalItems}</span>}
									/>
									<Metric
										label={m.purchases_label_gifts()}
										value={<span className="text-base font-semibold tabular-nums">{metrics.totalGifts}</span>}
									/>
									<Metric
										label={m.purchases_label_addons()}
										value={<span className="text-base font-semibold tabular-nums">{metrics.totalAddons}</span>}
									/>
								</MetricsGroup>

								<MetricsGroup title={m.purchases_metrics_averages()}>
									<Metric label={m.purchases_metric_per_item()} value={<MoneyChip amount={metrics.perItem} variant="total" />} />
									<Metric
										label={m.purchases_metric_per_item_excl_zero({ amount: money.roundAmount(0) })}
										value={<MoneyChip amount={metrics.perItemExclZero} variant="total" />}
									/>
									<Metric
										label={m.purchases_metric_items_per_person()}
										value={
											<span className="text-base font-semibold tabular-nums">{formatNumber(metrics.itemsPerPerson, ONE_DECIMAL)}</span>
										}
									/>
									<Metric
										label={m.purchases_metric_items_per_person_excl_zero({ amount: money.roundAmount(0) })}
										value={
											<span className="text-base font-semibold tabular-nums">
												{formatNumber(metrics.itemsPerPersonExclZero, ONE_DECIMAL)}
											</span>
										}
									/>
								</MetricsGroup>

								<MetricsGroup title={m.purchases_metrics_highlights()} className="@md/page:col-span-2 @4xl/page:col-span-1">
									<Metric
										label={m.purchases_metric_recipients()}
										value={<span className="text-base font-semibold tabular-nums">{metrics.totalPeople}</span>}
									/>
									<Metric label={m.purchases_metric_max_recipient()} value={<PersonCell group={metrics.topGroup} />} />
									<Metric label={m.purchases_metric_max_single_item()} value={<MoneyChip amount={metrics.maxSpend} variant="total" />} />
									<Metric label={m.purchases_metric_min_recipient()} value={<PersonCell group={metrics.bottomGroup} />} />
								</MetricsGroup>
							</div>

							<div className="grid grid-cols-1 @4xl/page:grid-cols-2 gap-4">
								<Card size="sm" className="min-w-0">
									<CardHeader>
										<CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
											{m.purchases_chart_by_recipient_title()}
										</CardTitle>
										<CardDescription>{m.purchases_chart_by_recipient_description()}</CardDescription>
									</CardHeader>
									<Suspense fallback={<ChartCardFallback />}>
										<SpendByRecipientChart data={recipientChartData} />
									</Suspense>
								</Card>

								<Card size="sm" className="min-w-0">
									<CardHeader>
										<CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
											{m.purchases_chart_over_time_title()}
										</CardTitle>
										<CardDescription>{m.purchases_chart_over_time_description()}</CardDescription>
									</CardHeader>
									<Suspense fallback={<ChartCardFallback />}>
										<SpendOverTimeChart data={monthly} />
									</Suspense>
								</Card>
							</div>
						</div>
					</>
				)}
			</div>

			<PurchaseEditDialog open={dialogOpen} onOpenChange={handleDialogChange} purchase={editing} />
		</div>
	)
}

function PurchaseDetailRow({
	item,
	partner,
	onEdit,
}: {
	item: SummaryItem
	partner: { name: string; image: string | null } | null
	onEdit: () => void
}) {
	const money = useMoney()
	const hasNotes = !!item.notes
	const editable = (item.isOwn || item.isPartnerPurchase) && !item.isCoGifter
	const showPartner = item.isPartnerPurchase && partner !== null
	const attachments = item.attachmentUrls ?? []
	const carrierMatch = item.trackingNumber ? detectCarrier(item.trackingNumber) : null
	const canSplit = editable && item.type === 'claim' && item.giftId != null && item.hasCoGifters
	const [splitOpen, setSplitOpen] = useState(false)

	return (
		<div className="flex items-start gap-3 px-3 py-2.5">
			<div className="flex flex-col items-center gap-2 shrink-0 mt-0.5">
				{item.type === 'claim' ? (
					<Gift className="size-4 text-muted-foreground" />
				) : (
					<PackagePlus className="size-4 text-muted-foreground" />
				)}
				{hasNotes && <StickyNote className="size-4 text-muted-foreground" />}
			</div>
			<div className="flex-1 min-w-0">
				<div className="flex items-center gap-2 min-w-0">
					<span className="text-sm font-medium truncate">{item.title}</span>
					{item.itemUrl && (
						<a
							href={item.itemUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="text-muted-foreground hover:text-foreground shrink-0"
							onClick={e => e.stopPropagation()}
						>
							<ExternalLink className="size-3.5" />
						</a>
					)}
					{item.isCoGifter && (
						<TapTooltip>
							<TapTooltipTrigger asChild>
								<Badge variant="secondary" className="text-xs shrink-0 gap-1">
									<Users className="size-3" /> {m.purchases_co_gifter_badge()}
								</Badge>
							</TapTooltipTrigger>
							<TapTooltipContent>{m.purchases_co_gifter_tooltip()}</TapTooltipContent>
						</TapTooltip>
					)}
				</div>
				{hasNotes && <MarkdownNotes content={item.notes!} className="text-xs text-foreground/75 mt-0.5" />}
				{item.trackingNumber && (
					<div className="text-xs mt-0.5 flex items-center gap-1 min-w-0">
						<Truck className="size-3 text-muted-foreground shrink-0" />
						{carrierMatch?.trackingUrl ? (
							<a
								href={carrierMatch.trackingUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="text-foreground underline decoration-dotted underline-offset-2 hover:text-foreground truncate"
								onClick={e => e.stopPropagation()}
							>
								{item.trackingNumber} · {carrierMatch.carrierName}
							</a>
						) : (
							<span className="text-foreground/80 truncate">{item.trackingNumber}</span>
						)}
					</div>
				)}
				<div className="flex items-center gap-1.5 min-w-0">
					{showPartner && (
						<TapTooltip>
							<TapTooltipTrigger asChild>
								<span className="shrink-0" onClick={e => e.stopPropagation()}>
									<UserAvatar name={partner.name} image={partner.image} size="small" />
								</span>
							</TapTooltipTrigger>
							<TapTooltipContent>{m.purchases_claimed_by_partner({ name: partner.name })}</TapTooltipContent>
						</TapTooltip>
					)}
					<div className="text-xs text-muted-foreground truncate">{item.listName}</div>
				</div>
			</div>
			{attachments.length > 0 && <AttachmentBadge urls={attachments} />}
			{item.type === 'claim' && item.quantity > 1 && (
				<Badge variant="secondary" className="text-xs tabular-nums shrink-0">
					{m.purchases_quantity_badge({ quantity: item.quantity })}
				</Badge>
			)}
			{item.type === 'addon' && (
				<Badge variant="secondary" className="text-xs shrink-0">
					{m.purchases_addon_badge()}
				</Badge>
			)}
			{item.cost != null && item.cost > 0 && (
				<Badge variant="outline" className="text-xs tabular-nums shrink-0">
					{money.amount(item.cost)}
				</Badge>
			)}
			<Badge variant="outline" className="text-xs tabular-nums shrink-0">
				{formatDate(item.createdAt, { month: 'short', day: 'numeric' })}
			</Badge>
			{canSplit && (
				<Button
					variant="outline"
					size="icon-xs"
					className="shrink-0 text-muted-foreground hover:text-foreground"
					onClick={e => {
						e.stopPropagation()
						setSplitOpen(true)
					}}
					aria-label={m.purchases_edit_split_label()}
				>
					<DollarSign className="size-4" />
				</Button>
			)}
			{editable ? (
				<Button
					variant="outline"
					size="icon-xs"
					className="shrink-0 text-muted-foreground hover:text-foreground"
					onClick={e => {
						e.stopPropagation()
						onEdit()
					}}
					aria-label={m.purchases_edit_details_label()}
				>
					<Pencil className="size-4" />
				</Button>
			) : (
				<div className="size-7 shrink-0" />
			)}
			{canSplit && item.giftId != null && (
				<ContributionSplitDialog open={splitOpen} onOpenChange={setSplitOpen} giftId={item.giftId} itemTitle={item.title} />
			)}
		</div>
	)
}

function AttachmentBadge({ urls }: { urls: Array<string> }) {
	const first = urls[0]
	const isPdf = first.toLowerCase().endsWith('.pdf')
	const extra = urls.length - 1
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<a
					href={first}
					target="_blank"
					rel="noopener noreferrer"
					className="shrink-0 size-7 rounded border bg-muted flex items-center justify-center overflow-hidden text-muted-foreground hover:text-foreground"
					onClick={e => e.stopPropagation()}
					aria-label={m.purchases_attachment_count({ count: urls.length })}
				>
					{isPdf ? (
						<FileText className="size-4" />
					) : (
						<img src={first} alt={m.purchases_attachment_receipt_alt()} className="size-full object-cover" />
					)}
					{extra > 0 && (
						<span className="absolute -mt-5 -mr-5 ml-3 bg-foreground text-background text-3xs rounded-full px-1 leading-tight pointer-events-none">
							+{extra}
						</span>
					)}
				</a>
			</TooltipTrigger>
			<TooltipContent>
				<Paperclip className="size-3 inline-block mr-1" />
				{m.purchases_attachment_count({ count: urls.length })}
			</TooltipContent>
		</Tooltip>
	)
}

function MetricsGroup({
	title,
	cols = 2,
	className,
	children,
}: {
	title?: string
	cols?: 2 | 3
	className?: string
	children: React.ReactNode
}) {
	const gridCols = cols === 3 ? 'grid-cols-3' : 'grid-cols-2'
	return (
		<Card size="sm" className={className}>
			{title && (
				<CardHeader>
					<CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</CardTitle>
				</CardHeader>
			)}
			<CardContent className={`grid ${gridCols} gap-x-4 gap-y-3`}>{children}</CardContent>
		</Card>
	)
}

// A dependent has no initials to fall back on; it gets the Sprout avatar
// everywhere, the same as on its lists.
function RecipientAvatar({ group, size }: { group: PersonGroup; size: 'small' | 'medium' }) {
	if (group.kind === 'dependent') return <DependentAvatar name={group.name} image={group.image} size={size} />
	return <UserAvatar name={group.name} image={group.image} size={size} />
}

function PersonCell({ group }: { group: PersonGroup | null }) {
	if (!group) return <span className="text-sm text-muted-foreground">-</span>
	return (
		<div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
			<div className="flex items-center gap-2 min-w-0">
				<RecipientAvatar group={group} size="small" />
				<span className="truncate text-sm font-medium">{group.name}</span>
			</div>
			<MoneyChip amount={group.totalSpent} variant="total" />
		</div>
	)
}

function Metric({ label, value, tooltip }: { label: string; value: React.ReactNode; tooltip?: string }) {
	return (
		<div className="flex flex-col gap-1 min-w-0">
			<div className="text-xs text-muted-foreground flex items-center gap-1">
				<span>{label}</span>
				{tooltip && (
					<TapTooltip>
						<TapTooltipTrigger asChild>
							<Info className="size-3 text-muted-foreground cursor-help" />
						</TapTooltipTrigger>
						<TapTooltipContent>{tooltip}</TapTooltipContent>
					</TapTooltip>
				)}
			</div>
			<div className="min-w-0">{value}</div>
		</div>
	)
}

function MoneyChip({ amount, variant }: { amount: number; variant: 'total' | 'gifts' | 'addons' | 'muted' }) {
	const money = useMoney()
	const zero = amount === 0
	const classes = zero
		? 'bg-muted text-muted-foreground'
		: variant === 'total'
			? 'bg-pink-700 text-white'
			: variant === 'addons'
				? 'bg-violet-700 text-white'
				: variant === 'gifts'
					? 'bg-cyan-700 text-white'
					: 'bg-muted text-foreground'
	return (
		<span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${classes}`}>
			{money.amount(amount)}
		</span>
	)
}
