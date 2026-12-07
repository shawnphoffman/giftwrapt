import { useIsMutating } from '@tanstack/react-query'
import { Copy, Gift, Lightbulb, Loader2, MoreHorizontal, PackageCheck, PackageX } from 'lucide-react'
import { memo, type ReactNode, useState } from 'react'
import { toast } from 'sonner'

import type { ItemWithGifts } from '@/api/lists'
import ListLinkBadge from '@/components/common/list-link-badge'
import { MarkdownNotes } from '@/components/common/markdown-notes'
import PriorityIcon from '@/components/common/priority-icon'
import UrlBadge from '@/components/common/url-badge'
import { ItemComments } from '@/components/items/item-comments'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useSession } from '@/lib/auth-client'
import { computeRemainingClaimableQuantity, computeRemainingClaimableQuantityExcluding } from '@/lib/gifts'
import { useToggleItemAvailability } from '@/lib/mutations/toggle-item-availability'
import { priorityRingClass, priorityTabBgClass } from '@/lib/priority-classes'
import { parseInternalListLink } from '@/lib/urls'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages.js'

import { ClaimAction } from './claim-action'
import { type ClaimEntry, ClaimUsers } from './claim-users'
import { CopyItemDialog } from './copy-item-dialog'
import { DateAdded } from './date-added'
import { useInternalListLinks } from './internal-list-links-context'
import { ItemImage } from './item-image'
import { PriceQuantityBadge } from './price-quantity-badge'
import { QuantityRemainingBadge } from './quantity-remaining-badge'

export type LockReason = 'order' | 'or'

type Props = {
	item: ItemWithGifts
	/**
	 * When set, this item is blocked by group rules and the Claim button is
	 * suppressed in favor of a "Locked" indicator. 'order' means an earlier
	 * item in the ordered group still has slots open; 'or' means a sibling
	 * in the pick-one group is already claimed. Existing claims remain
	 * editable, locking is forward-only, matching the server-side guards.
	 */
	lockReason?: LockReason
	/**
	 * When true, render without the outer rounded card, priority tab, or
	 * priority ring. Used inside a GroupBlock which owns the priority
	 * indicator for the whole group.
	 */
	grouped?: boolean
	/**
	 * Renders the row as a gift idea on a recipient's list (an item from a
	 * gift-ideas list the viewer owns or edits): no overflow menu, no
	 * comments, and Claim calls `onClaim` (which copies the idea into an
	 * off-list gift) instead of opening the claim dialog.
	 */
	giftIdea?: { onClaim: () => void }
}

function ItemRowImpl({ item, lockReason, grouped = false, giftIdea }: Props) {
	const { data: session } = useSession()
	const currentUserId = session?.user.id
	const toggleAvailability = useToggleItemAvailability()
	const internalListLinks = useInternalListLinks()
	const [copyOpen, setCopyOpen] = useState(false)
	const isSaving =
		useIsMutating({
			mutationKey: ['updateItem'],
			predicate: mutation => (mutation.state.variables as { itemId?: number } | undefined)?.itemId === item.id,
		}) > 0

	const remaining = computeRemainingClaimableQuantity(
		item.quantity,
		item.gifts.map(g => ({ quantity: g.quantity }))
	)
	// Unclamped sum of every gifter's claim quantity. Passed to the badge so it
	// can detect the over-claim case (recipient lowered items.quantity after
	// claims existed); `remaining` alone can't express it because it clamps to 0.
	const claimedCount = item.gifts.reduce((sum, g) => sum + g.quantity, 0)
	const fullyClaimed = remaining === 0
	const myClaim = currentUserId ? item.gifts.find(g => g.gifterId === currentUserId) : undefined
	const isUnavailable = item.availability === 'unavailable'
	const hasNoClaims = item.gifts.length === 0
	const canToggleAvailability = !!currentUserId && hasNoClaims

	const handleToggleAvailability = async () => {
		const next = isUnavailable ? 'available' : 'unavailable'
		const result = await toggleAvailability.mutateAsync({ listId: item.listId, itemId: item.id, availability: next })
		if (result.kind === 'ok') {
			toast.success(next === 'unavailable' ? m.items_availability_toast_unavailable() : m.items_availability_toast_available())
		} else {
			toast.error(m.items_availability_toast_failed())
		}
	}

	const remainingForEdit = myClaim
		? computeRemainingClaimableQuantityExcluding(
				item.quantity,
				item.gifts.map(g => ({ id: g.id, quantity: g.quantity })),
				myClaim.id
			)
		: remaining

	// Group rule blocks the viewer from claiming. If they already hold a
	// claim, the rule is forward-only so they can still edit, matching the
	// server-side guard.
	const groupLockedForViewer = !!lockReason && !myClaim
	// Visual "done" state: fully claimed (including by the viewer
	// themselves), group-locked, or marked unavailable.
	const dimmed = fullyClaimed || groupLockedForViewer || isUnavailable

	// Hide URL/domain links once the item is "done" for the viewer (fully
	// claimed or group-locked). The link no longer drives an action, so it
	// just adds noise. Unavailable items keep their URL so the viewer can
	// still verify availability on the source site.
	const urlsHidden = fullyClaimed || groupLockedForViewer
	const linkUrl = !urlsHidden ? item.url : null
	const internalLinkHit = linkUrl && typeof window !== 'undefined' ? parseInternalListLink(linkUrl, window.location.origin) : null
	const internalListSummary = internalLinkHit ? internalListLinks.get(internalLinkHit.listId) : undefined
	const hasPriorityTab = !grouped && item.priority !== 'normal'

	// One avatar per participant across all claims: primary gifters, co-gifters,
	// and their partners (gifter units), deduped by user id. Restricted viewers
	// only ever get the primary gifter's solo unit from the server.
	const claimEntries: Array<ClaimEntry> = []
	const seenClaimMembers = new Set<string>()
	for (const g of item.gifts) {
		for (const unit of g.units) {
			for (const member of unit.members) {
				if (seenClaimMembers.has(member.id)) continue
				seenClaimMembers.add(member.id)
				claimEntries.push({ user: { id: member.id, name: member.name, image: member.image }, quantity: g.quantity })
			}
		}
	}

	const dimmedBadges: Array<ReactNode> = []
	dimmedBadges.push(<DateAdded key="date" createdAt={item.createdAt} />)
	if (item.price) {
		dimmedBadges.push(<PriceQuantityBadge key="price" price={item.price} currency={item.currency} quantity={1} hideQuantity />)
	}
	// The badges never wrap. When they outgrow the row (a phone with the text size
	// turned up) the strip scrolls sideways, anchored to its end so the claim
	// state stays in view; -m-1 p-1 leaves room for focus rings.
	const trailing = (
		<div className="-m-1 flex min-w-0 flex-row-reverse overflow-x-auto p-1 [scrollbar-width:none]">
			<div className="flex items-center gap-2 justify-end whitespace-nowrap">
				<div className={cn('flex items-center gap-1', dimmed && 'opacity-60')}>{dimmedBadges}</div>
				<QuantityRemainingBadge
					variant="inline-pill"
					quantity={item.quantity}
					remaining={remaining}
					claimedCount={claimedCount}
					youClaimed={!!myClaim}
					lockReason={groupLockedForViewer ? lockReason : undefined}
					unavailable={isUnavailable}
					unavailableChangedAt={item.availabilityChangedAt}
				/>
				{claimEntries.length > 0 && <ClaimUsers claims={claimEntries} />}
			</div>
		</div>
	)

	// Items whose URL points to another list in this app are category
	// pickers ("which one from this sub-list?") not giftable items - the
	// claim happens on the linked list's items, not here.
	const pointsToInternalList = !!internalLinkHit
	// Mirror ClaimAction's own render decision so we can drop the wrapper
	// row entirely (instead of leaving an empty flex container that still
	// contributes a gap) when there's nothing to render. Unavailable items
	// can still be edited by an existing claimer, but no new claims open.
	const showClaimAction = !pointsToInternalList && (!!myClaim || (!fullyClaimed && !groupLockedForViewer && !isUnavailable))

	const hasContentRow = !!(item.notes || item.imageUrl || showClaimAction)

	const rowInner = (
		<div className="flex flex-col w-full gap-2 scroll-mt-24" id={`item-${item.id}`}>
			{/* HEADER */}
			<div className="flex items-center gap-2 font-medium leading-tight">
				{giftIdea && (
					<Lightbulb
						className={cn('size-4 shrink-0 text-teal-500', dimmed && 'opacity-60')}
						role="img"
						aria-label={m.items_row_gift_idea_label()}
					/>
				)}
				<span className={cn('truncate min-w-0', dimmed && 'opacity-60')}>{item.title}</span>
				{internalListSummary ? (
					<ListLinkBadge listId={internalListSummary.id} name={internalListSummary.name} from={item.listId} />
				) : (
					<UrlBadge url={linkUrl} />
				)}
				<span className="flex-1" />
				{isSaving && <Loader2 className="size-3.5 shrink-0 text-muted-foreground animate-spin" aria-label={m.items_row_saving_label()} />}
				{currentUserId && !pointsToInternalList && !giftIdea && (
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button variant="outline" size="icon-xs" className="shrink-0" aria-label={m.items_row_actions_label()}>
								<MoreHorizontal className="size-5" />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuItem onClick={() => setCopyOpen(true)}>
								<Copy className="size-4" /> {m.items_row_copy_to_list()}
							</DropdownMenuItem>
							{canToggleAvailability && (
								<DropdownMenuItem onClick={handleToggleAvailability} disabled={toggleAvailability.isPending}>
									{isUnavailable ? (
										<>
											<PackageCheck className="size-4" /> {m.items_row_mark_available()}
										</>
									) : (
										<>
											<PackageX className="size-4" /> {m.items_row_mark_unavailable()}
										</>
									)}
								</DropdownMenuItem>
							)}
						</DropdownMenuContent>
					</DropdownMenu>
				)}
			</div>

			{/* CONTENT */}
			{hasContentRow && (
				<div className="flex flex-row gap-3">
					<div className={cn('flex-1 min-w-0 flex flex-col gap-0.5', dimmed && 'opacity-60')}>
						{item.notes && <MarkdownNotes content={item.notes} className="text-xs text-foreground/75" />}
					</div>
					{(item.imageUrl || showClaimAction) && (
						<div className="shrink-0 flex flex-col items-end gap-2 justify-between">
							{item.imageUrl && <ItemImage src={item.imageUrl} alt={item.title} className={cn(dimmed && 'opacity-60')} />}
							{showClaimAction && (
								<div className="mt-auto">
									{giftIdea ? (
										<Button size="xs" variant="outline" className="text-sm" onClick={giftIdea.onClaim}>
											<Gift className="size-3.5 transition-colors group-hover/button:text-green-500" />
											{m.items_claim_button()}
										</Button>
									) : (
										<ClaimAction
											itemId={item.id}
											listId={item.listId}
											itemTitle={item.title}
											itemImageUrl={item.imageUrl}
											itemQuantity={item.quantity}
											remaining={remaining}
											remainingForEdit={remainingForEdit}
											myClaim={myClaim}
											locked={groupLockedForViewer}
											claimedCount={claimedCount}
											unavailable={isUnavailable}
											unavailableChangedAt={item.availabilityChangedAt}
										/>
									)}
								</div>
							)}
						</div>
					)}
				</div>
			)}

			{/* COMMENTS (gift ideas, and lists whose owner restricted the viewer, show only the badges) */}
			{giftIdea || item.commentsHidden ? (
				<div className="flex justify-end">{trailing}</div>
			) : (
				<ItemComments itemId={item.id} commentCount={item.commentCount} trailing={trailing} />
			)}

			<CopyItemDialog open={copyOpen} onOpenChange={setCopyOpen} itemId={item.id} itemTitle={item.title} />
		</div>
	)

	return grouped ? (
		<div className="flex items-start gap-2 p-2 ps-4 border-b last:border-b-0">{rowInner}</div>
	) : (
		<div className="relative">
			{hasPriorityTab && (
				<div
					className={cn(
						'absolute left-0 top-0 h-[calc(100%-0.25rem)] max-h-16 -translate-x-1/2 translate-y-0.5 w-12 rounded-md shadow-sm drop-shadow-[1px_1px_10px_rgb(0_0_0/0.2)] dark:drop-shadow-[1px_1px_10px_rgb(0_0_0/0.5)] hidden xs:flex items-center p-1 z-0',
						priorityTabBgClass[item.priority],
						isUnavailable && 'opacity-60'
					)}
					aria-hidden
				>
					<PriorityIcon priority={item.priority} className="size-4" />
				</div>
			)}
			<div
				className={cn(
					'relative z-10 flex items-start gap-2 p-3 ps-4 ring-1 ring-inset ring-border rounded-lg bg-card shadow-sm',
					!isUnavailable && priorityRingClass[item.priority]
				)}
			>
				{rowInner}
			</div>
		</div>
	)
}

const ItemRow = memo(ItemRowImpl)
export default ItemRow
