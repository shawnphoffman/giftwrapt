import { cva } from 'class-variance-authority'
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, ExternalLink, Gift, PackageOpen, PackagePlus, PenLine } from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'

import type { GifterUnit, ReceivedGiftsResult } from '@/api/received'
import { DateRangeFilter } from '@/components/common/date-range-filter'
import { PageHeading } from '@/components/common/page-heading'
import { RemoteImage } from '@/components/common/remote-image'
import UserAvatar from '@/components/common/user-avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useStoredTimeframe } from '@/hooks/use-stored-timeframe'
import { formatDate } from '@/lib/i18n/format'
import { type GifterUnitGroup, groupByGifterUnit, type ReceivedRow } from '@/lib/received-grouping'
import { matchesTimeframe, type TimeframeValue } from '@/lib/timeframe'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages.js'

type Props = {
	data: ReceivedGiftsResult
	// When set, each giver's section gets a "Draft a Thank-You" button.
	// The route passes it only when the admin has turned the feature on.
	onDraftThankYou?: (group: GifterUnitGroup) => void
}

const SELF_RECIPIENT_KEY = '__self__'

const DEFAULT_TIMEFRAME: TimeframeValue = { kind: 'preset', preset: '12m' }

export function ReceivedPageContent({ data, onDraftThankYou }: Props) {
	// Flatten everything into one stream the client filters by recipient.
	const { selfRows, dependentRows } = useMemo(() => {
		const self: Array<ReceivedRow> = [...data.gifts, ...data.addons]
		const dep = new Map<string, Array<ReceivedRow>>()
		for (const section of data.dependents) {
			dep.set(section.dependent.id, [...section.gifts, ...section.addons])
		}
		return { selfRows: self, dependentRows: dep }
	}, [data])

	const dependentTabs = data.dependents.map(d => d.dependent)
	const hasSelf = selfRows.length > 0
	const hasDependents = dependentTabs.length > 0

	const [recipientKey, setRecipientKey] = useState<string>(() => {
		if (hasSelf) return SELF_RECIPIENT_KEY
		if (hasDependents) return dependentTabs[0].id
		return SELF_RECIPIENT_KEY
	})
	const [timeframe, setTimeframe] = useStoredTimeframe('received', DEFAULT_TIMEFRAME)
	const [openKeys, setOpenKeys] = useState<Set<string>>(new Set())

	const activeRows: Array<ReceivedRow> = useMemo(() => {
		if (recipientKey === SELF_RECIPIENT_KEY) return selfRows
		return dependentRows.get(recipientKey) ?? []
	}, [recipientKey, selfRows, dependentRows])

	const filtered = useMemo(() => activeRows.filter(r => matchesTimeframe(r.createdAt, timeframe)), [activeRows, timeframe])

	const groups = useMemo(() => groupByGifterUnit(filtered), [filtered])

	const allOpen = groups.length > 0 && openKeys.size === groups.length
	function toggleAll() {
		if (allOpen) setOpenKeys(new Set())
		else setOpenKeys(new Set(groups.map(g => g.key)))
	}
	function toggleOpen(key: string) {
		setOpenKeys(prev => {
			const next = new Set(prev)
			if (next.has(key)) next.delete(key)
			else next.add(key)
			return next
		})
	}

	const metrics = useMemo(() => {
		const totalGifts = filtered.filter(r => r.type === 'item').length
		const totalAddons = filtered.filter(r => r.type === 'addon').length
		const totalItems = totalGifts + totalAddons
		return { totalGifts, totalAddons, totalItems }
	}, [filtered])

	const totalReceived = selfRows.length + Array.from(dependentRows.values()).reduce((s, rs) => s + rs.length, 0)

	return (
		<div className="wish-page">
			<div className="flex flex-col flex-1 gap-6">
				<PageHeading title={m.page_received()} icon={PackageOpen} color="cyan" />

				<p className="text-sm text-muted-foreground">{m.received_intro()}</p>

				{totalReceived === 0 ? (
					<div className="text-sm text-muted-foreground py-6 text-center border border-dashed rounded-lg bg-accent/30">
						{m.received_empty()}
					</div>
				) : (
					<>
						{/* CONTROLS */}
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div className="flex items-center gap-2 flex-wrap">
								{hasDependents && (
									<>
										<span className="text-sm text-muted-foreground">{m.received_recipient_label()}</span>
										<Select value={recipientKey} onValueChange={setRecipientKey}>
											<SelectTrigger className="w-45">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{hasSelf && <SelectItem value={SELF_RECIPIENT_KEY}>{m.received_recipient_you()}</SelectItem>}
												{dependentTabs.map(d => (
													<SelectItem key={d.id} value={d.id}>
														{d.name}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</>
								)}
								<DateRangeFilter value={timeframe} onChange={setTimeframe} />
							</div>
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
								{m.received_empty_timeframe()}
							</div>
						) : (
							<>
								{/* PER-GIFTER-UNIT BREAKDOWN */}
								<div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
									<Table>
										<TableHeader className="bg-muted">
											<TableRow>
												<TableHead className="pl-3">{m.received_column_gifter()}</TableHead>
												<TableHead className="text-right">{m.received_label_gifts()}</TableHead>
												<TableHead className="text-right">{m.received_label_off_list()}</TableHead>
												<TableHead className="text-right">{m.received_label_total()}</TableHead>
												<TableHead className="w-8 pr-3"></TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{groups.map(g => {
												const isOpen = openKeys.has(g.key)
												return (
													<Fragment key={g.key}>
														<TableRow className="cursor-pointer" data-state={isOpen ? 'open' : 'closed'} onClick={() => toggleOpen(g.key)}>
															<TableCell className="pl-3 py-2">
																<div className="flex items-center gap-3 min-w-0">
																	<UnitAvatars members={g.members} />
																	<div className="flex flex-col min-w-0">
																		<span className="font-medium truncate">{g.label}</span>
																		<span className="text-xs text-muted-foreground">{m.received_gift_count({ count: g.totalCount })}</span>
																	</div>
																</div>
															</TableCell>
															<TableCell className="text-right">
																<CountChip count={g.giftCount} variant="gifts" />
															</TableCell>
															<TableCell className="text-right">
																<CountChip count={g.addonCount} variant="addons" />
															</TableCell>
															<TableCell className="text-right">
																<CountChip count={g.totalCount} variant="total" />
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
																			{g.rows.map((row, i) => (
																				<ReceivedDetailRow key={`${g.key}-${i}`} row={row} />
																			))}
																			{onDraftThankYou && (
																				<div className="flex justify-end px-3 py-2">
																					<Button
																						type="button"
																						variant="outline"
																						size="sm"
																						tabIndex={isOpen ? 0 : -1}
																						onClick={() => onDraftThankYou(g)}
																					>
																						<PenLine className="size-4" /> {m.received_draft_thank_you_button()}
																					</Button>
																				</div>
																			)}
																		</div>
																	</div>
																</div>
															</TableCell>
														</TableRow>
													</Fragment>
												)
											})}
										</TableBody>
									</Table>
								</div>

								<Separator />

								{/* METRICS */}
								<div className="grid grid-cols-3 gap-4">
									<MetricCard
										label={m.received_label_total()}
										value={metrics.totalItems}
										icon={<PackageOpen className="size-6" />}
										tone="cyan"
									/>
									<MetricCard label={m.received_label_gifts()} value={metrics.totalGifts} icon={<Gift className="size-6" />} tone="pink" />
									<MetricCard
										label={m.received_label_off_list()}
										value={metrics.totalAddons}
										icon={<PackagePlus className="size-6" />}
										tone="violet"
									/>
								</div>
							</>
						)}
					</>
				)}
			</div>
		</div>
	)
}

function ReceivedDetailRow({ row }: { row: ReceivedRow }) {
	const imageUrl = row.type === 'item' ? row.itemImageUrl : row.imageUrl
	const linkUrl = row.type === 'item' ? row.itemUrl : row.url
	return (
		<div className="flex items-start gap-3 px-3 py-2.5">
			<div className="flex flex-col items-center gap-2 shrink-0 mt-0.5">
				{row.type === 'item' ? <Gift className="size-4 text-muted-foreground" /> : <PackagePlus className="size-4 text-muted-foreground" />}
			</div>
			{imageUrl ? <RemoteImage src={imageUrl} alt="" className="size-10 object-contain rounded shrink-0" /> : null}
			<div className="flex-1 min-w-0">
				<div className="flex items-center gap-2 min-w-0">
					<span className="text-sm font-medium truncate">{row.type === 'item' ? row.itemTitle : row.description}</span>
					{linkUrl && (
						<a
							href={linkUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="text-muted-foreground hover:text-foreground shrink-0"
							aria-label={m.received_open_product_link()}
						>
							<ExternalLink className="size-3.5" />
						</a>
					)}
				</div>
				<div className="text-xs text-muted-foreground truncate">{row.listName}</div>
			</div>
			{row.type === 'item' && row.quantity > 1 && (
				<Badge variant="secondary" className="text-xs tabular-nums shrink-0">
					{m.purchases_quantity_badge({ quantity: row.quantity })}
				</Badge>
			)}
			{row.type === 'addon' && (
				<Badge variant="secondary" className="text-xs shrink-0">
					{m.received_off_list_badge()}
				</Badge>
			)}
			<Badge variant="outline" className="text-xs tabular-nums shrink-0">
				{formatDate(row.createdAt, { month: 'short', day: 'numeric' })}
			</Badge>
		</div>
	)
}

function UnitAvatars({ members }: { members: GifterUnit['members'] }) {
	if (members.length === 0) return null
	if (members.length === 1) {
		const member = members[0]
		return <UserAvatar name={member.name} image={member.image} size="medium" />
	}
	// Pair: render two stacked avatars (similar to the partner-purchase
	// affordance on the purchases page).
	const [a, b] = members
	return (
		<div className="flex -space-x-2">
			<UserAvatar name={a.name} image={a.image} size="medium" className="ring-2 ring-card" />
			<UserAvatar name={b.name} image={b.image} size="medium" className="ring-2 ring-card" />
		</div>
	)
}

const metricCardTone = cva('bg-gradient-to-br', {
	variants: {
		tone: {
			cyan: 'from-cyan-400/40 via-sky-400/30 to-blue-500/40',
			pink: 'from-pink-400/40 via-rose-400/30 to-orange-400/40',
			violet: 'from-violet-400/40 via-purple-400/30 to-fuchsia-500/40',
		},
	},
})

function MetricCard({
	label,
	value,
	icon,
	tone,
}: {
	label: string
	value: number
	icon?: React.ReactNode
	tone: 'cyan' | 'pink' | 'violet'
}) {
	return (
		<Card size="sm" className={metricCardTone({ tone })}>
			<CardContent className="flex flex-col gap-3 py-5">
				<div className="text-base font-medium flex items-center gap-2">
					{icon}
					<span>{label}</span>
				</div>
				<div className="text-5xl font-semibold tabular-nums leading-none">{value}</div>
			</CardContent>
		</Card>
	)
}

function CountChip({ count, variant }: { count: number; variant: 'gifts' | 'addons' | 'total' }) {
	const zero = count === 0
	const classes = zero
		? 'bg-muted text-muted-foreground'
		: variant === 'gifts'
			? 'bg-cyan-700 text-white'
			: variant === 'addons'
				? 'bg-violet-700 text-white'
				: 'bg-pink-700 text-white'
	return (
		<span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${classes}`}>
			{count}
		</span>
	)
}
