import { cva } from 'class-variance-authority'
import { AlertCircle, CheckCircle2, Circle, Layers2, Loader2, MinusCircle, XCircle } from 'lucide-react'
import * as React from 'react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { ProviderProgress, ScrapeUiState } from '@/lib/use-scrape-url'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages.js'

type Props = {
	state: ScrapeUiState
	url?: string
	onCancel?: () => void
	onRetry?: () => void
	className?: string
}

// Renders a per-phase alert summarising a scrape session. The component is
// presentational - the parent owns the URL, the hook, and any retry logic.
//
// Provider ids are resolved to user-facing names via `state.providerNames`
// (populated by the `plan` event); the raw id is the fallback when a name
// isn't supplied (built-ins, mostly).
function displayName(id: string, names: Record<string, string>): string {
	return names[id] ?? id
}

export function ScrapeProgressAlert({ state, url, onCancel, onRetry, className }: Props): React.ReactElement | null {
	// Hooks must run on every render. This component returns early for the
	// idle/failed/done phases, and a live scrape transitions through those on
	// the same mounted instance, so the lookup hook has to be called above
	// every early return (rules-of-hooks). It's cheap and only consumed by the
	// in-progress/partial render path below.
	const tierByProviderId = useTierLookup(state.tiers)

	if (state.phase === 'idle') return null

	const hostname = url ? safeHostname(url) : null

	if (state.phase === 'failed') {
		return (
			<Alert variant="destructive" className={cn('text-sm', className)}>
				<AlertCircle />
				<AlertTitle>{m.items_scrape_failed_title()}</AlertTitle>
				<AlertDescription>
					{describeFailure(state)}
					{onRetry && state.reason !== 'dead-link' && (
						<div className="mt-2">
							<Button type="button" size="sm" variant="outline" onClick={onRetry}>
								{m.action_try_again()}
							</Button>
						</div>
					)}
				</AlertDescription>
			</Alert>
		)
	}

	if (state.phase === 'done') {
		const elapsed = formatDurationMs(state.elapsedMs)
		const title = state.cached ? m.items_scrape_done_cached({ elapsed }) : m.items_scrape_done({ elapsed })
		return (
			<Alert variant="default" className={cn('text-sm', className)}>
				<CheckCircle2 className="text-emerald-600 dark:text-emerald-500" />
				<AlertTitle>{title}</AlertTitle>
			</Alert>
		)
	}

	const isPartial = state.phase === 'partial'
	// Only count providers that may still produce a result. `pending` keeps
	// counting (a queued tier may still run); `skipped` does not (its tier
	// was bypassed and will never fire).
	const stillRunning = state.providers.filter(p => p.status === 'pending' || p.status === 'in_progress').length

	return (
		<Alert variant="default" className={cn('text-sm', className)}>
			<Loader2 className="animate-spin text-muted-foreground" />
			<AlertTitle>
				{isPartial && stillRunning > 0
					? m.items_scrape_partial_checking({ count: stillRunning })
					: isPartial
						? m.items_scrape_partial_finalizing()
						: hostname
							? m.items_scrape_importing_from({ hostname })
							: m.items_scrape_importing()}
			</AlertTitle>
			<AlertDescription>
				<ul className="mt-1 space-y-1 text-xs">
					{state.providers.map(p => (
						<ProviderRow
							key={p.providerId}
							progress={p}
							label={displayName(p.providerId, state.providerNames)}
							tier={tierByProviderId.get(p.providerId)}
						/>
					))}
				</ul>
				<div className="mt-2 text-xs text-muted-foreground">
					{formatElapsed(state.elapsedMs, state.totalTimeoutMs)}
					{onCancel && (
						<>
							{' · '}
							<button type="button" onClick={onCancel} className="underline hover:text-foreground">
								{isPartial ? m.items_scrape_cancel_remaining() : m.action_cancel()}
							</button>
						</>
					)}
				</div>
			</AlertDescription>
		</Alert>
	)
}

function ProviderRow({ progress, label, tier }: { progress: ProviderProgress; label: string; tier: number | undefined }) {
	const Icon = ICONS[progress.status]
	const { badge, meta } = providerDetail(progress)
	const muted = progress.status === 'skipped'
	const showScoreTiming = progress.status === 'done' && typeof progress.score === 'number' && typeof progress.ms === 'number'
	return (
		<li className={cn('flex items-center gap-2', muted && 'opacity-60')}>
			<Icon className={cn('size-3.5 shrink-0', ICON_TONE[progress.status])} />
			{typeof tier === 'number' && (
				<Badge
					variant="outline"
					className="h-4 gap-1 px-1.5 py-0 text-3xs font-normal text-muted-foreground"
					title={m.items_scrape_tier({ tier })}
				>
					<Layers2 className="size-2.5" aria-hidden="true" />
					{tier}
					<span className="sr-only">{m.items_scrape_tier({ tier })}</span>
				</Badge>
			)}
			<span className={cn('font-mono', muted && 'line-through')}>{label}</span>
			{badge && (
				<Badge variant={BADGE_VARIANT[progress.status]} className={badgeTone({ status: progress.status })}>
					{badge}
				</Badge>
			)}
			{showScoreTiming && <ScoreTimingPill score={progress.score!} ms={progress.ms!} />}
			{meta && <span className="text-muted-foreground">{meta}</span>}
		</li>
	)
}

// Two-segment pill mirroring `<PriceQuantityBadge>`: score on the left,
// elapsed time on the right, separated by a 1px divider. Sized to match
// the surrounding status badge (h-4, text-3xs). Tones match the existing
// status palette so a green left half reads as "good score" and a sky right
// half as "informational metric".
function ScoreTimingPill({ score, ms }: { score: number; ms: number }) {
	return (
		<span
			className="inline-flex h-4 items-stretch overflow-hidden rounded-full border text-3xs font-medium whitespace-nowrap"
			title={m.items_scrape_score_title({ score, duration: formatDurationMs(ms) })}
		>
			<span className="inline-flex items-center bg-emerald-100 px-1.5 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
				{score}
			</span>
			<span className="w-px bg-border" aria-hidden="true" />
			<span className="inline-flex items-center bg-sky-100 px-1.5 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
				{formatDurationMs(ms)}
			</span>
		</span>
	)
}

// Reverse-index providerId → tier number so a provider row can render its
// tier badge in O(1). Memoised so the map only rebuilds when the tier list
// shape changes.
function useTierLookup(tiers: ScrapeUiState['tiers']): Map<string, number> {
	return React.useMemo(() => {
		const out = new Map<string, number>()
		for (const t of tiers ?? []) {
			for (const id of t.providerIds) out.set(id, t.tier)
		}
		return out
	}, [tiers])
}

const ICONS = {
	pending: Circle,
	in_progress: SpinnerIcon,
	done: CheckCircle2,
	failed: XCircle,
	skipped: MinusCircle,
} as const satisfies Record<ProviderProgress['status'], React.ComponentType<{ className?: string }>>

const ICON_TONE: Record<ProviderProgress['status'], string> = {
	pending: 'text-muted-foreground',
	in_progress: 'text-muted-foreground',
	done: 'text-emerald-600 dark:text-emerald-500',
	failed: 'text-destructive',
	skipped: 'text-muted-foreground',
}

const BADGE_VARIANT: Record<ProviderProgress['status'], 'secondary' | 'outline' | 'destructive' | 'default'> = {
	pending: 'outline',
	in_progress: 'secondary',
	done: 'secondary',
	failed: 'destructive',
	skipped: 'outline',
}

const badgeTone = cva('h-4 px-1.5 py-0 text-3xs font-normal', {
	variants: {
		status: {
			pending: 'text-muted-foreground',
			in_progress: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
			done: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
			failed: '',
			skipped: 'text-muted-foreground',
		} satisfies Record<ProviderProgress['status'], string>,
	},
})

function SpinnerIcon({ className }: { className?: string }): React.ReactElement {
	return <Loader2 className={cn('animate-spin', className)} />
}

function providerDetail(p: ProviderProgress): { badge: string | null; meta: string | null } {
	switch (p.status) {
		case 'pending':
			return { badge: m.items_scrape_status_pending(), meta: null }
		case 'in_progress':
			return { badge: m.items_scrape_status_in_progress(), meta: null }
		case 'done':
			// Score + duration render as a separate two-segment pill on the
			// row, so meta stays empty here.
			return { badge: m.items_scrape_status_done(), meta: null }
		case 'failed':
			return {
				badge: p.errorCode ?? m.items_scrape_status_failed(),
				meta: typeof p.ms === 'number' ? formatDurationMs(p.ms) : null,
			}
		case 'skipped':
			return { badge: m.items_scrape_status_skipped(), meta: null }
	}
}

function describeFailure(state: ScrapeUiState): string {
	if (!state.reason) return m.items_scrape_failure_generic()
	switch (state.reason) {
		case 'all-providers-failed':
			return m.items_scrape_failure_all_providers()
		case 'invalid-url':
			return m.items_scrape_failure_invalid_url()
		case 'not-authorized':
			return m.items_scrape_failure_not_authorized()
		case 'timeout':
			return m.items_scrape_failure_timeout()
		case 'no-providers-available':
			return m.items_scrape_failure_no_providers()
		case 'dead-link':
			return m.items_scrape_failure_dead_link()
		case 'stream-closed':
			return m.items_scrape_failure_stream_closed()
		default:
			return m.items_scrape_failure_reason({ reason: state.reason })
	}
}

function formatElapsed(elapsedMs: number, totalTimeoutMs: number | undefined): string {
	const elapsed = formatDurationMs(elapsedMs)
	if (!totalTimeoutMs) return m.items_scrape_elapsed({ elapsed })
	return m.items_scrape_elapsed_of_budget({ elapsed, budget: formatDurationMs(totalTimeoutMs) })
}

function formatDurationMs(ms: number): string {
	if (ms < 1000) return `${ms}ms`
	const s = ms / 1000
	if (s < 10) return `${s.toFixed(1)}s`
	return `${Math.round(s)}s`
}

function safeHostname(url: string): string | null {
	try {
		return new URL(url).hostname.replace(/^www\./, '')
	} catch {
		return null
	}
}
