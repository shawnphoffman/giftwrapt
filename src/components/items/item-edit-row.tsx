import { useIsMutating } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import {
	ArrowDown,
	ArrowRightLeft,
	ArrowUp,
	Group,
	ListOrdered,
	Loader2,
	MoreHorizontal,
	PackageCheck,
	PackageX,
	Pencil,
	Shuffle,
	Trash2,
	Ungroup,
} from 'lucide-react'
import { memo, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import type { GroupSummary } from '@/api/lists'
import ListLinkBadge from '@/components/common/list-link-badge'
import { MarkdownNotes } from '@/components/common/markdown-notes'
import PriorityIcon from '@/components/common/priority-icon'
import UrlBadge from '@/components/common/url-badge'
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { GroupType, Priority } from '@/db/schema/enums'
import type { Item } from '@/db/schema/items'
import { useSession } from '@/lib/auth-client'
import { useAssignCategory } from '@/lib/mutations/assign-category'
import { useAssignItemsToGroup } from '@/lib/mutations/assign-items-to-group'
import { useCreateGroupAndAssignItems } from '@/lib/mutations/create-group-and-assign'
import { useDeleteItem } from '@/lib/mutations/delete-item'
import { useToggleItemAvailability } from '@/lib/mutations/toggle-item-availability'
import { useUpdateItem } from '@/lib/mutations/update-item'
import { priorityRingClass, priorityTabBgClass } from '@/lib/priority-classes'
import { parseInternalListLink } from '@/lib/urls'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages.js'

import { CategoryPicker } from './category-picker'
import { DateAdded } from './date-added'
import { useInternalListLinks } from './internal-list-links-context'
import { ItemComments } from './item-comments'
import { ItemFormDialog } from './item-form-dialog'
import { ItemImage } from './item-image'
import { useListCategories } from './list-categories-context'
import { PriceQuantityBadge } from './price-quantity-badge'
import { PriorityQuickPicker } from './priority-quick-picker'
import { QuantityRemainingBadge } from './quantity-remaining-badge'
import { ReceivedGiftDeleteNote } from './received-gift-delete-note'

type Props = {
	item: Item
	commentCount?: number
	onMoveClick?: (item: Item) => void
	groups?: Array<GroupSummary>
	grouped?: boolean
	/**
	 * When provided, renders up/down arrow buttons for reordering this item
	 * within its ordered group. Each callback is undefined when the item is
	 * already at the corresponding edge of the group.
	 */
	onMoveUp?: () => void
	onMoveDown?: () => void
}

export const ItemEditRow = memo(function ItemEditRow({
	item,
	commentCount = 0,
	onMoveClick,
	groups = [],
	grouped = false,
	onMoveUp,
	onMoveDown,
}: Props) {
	const { data: session } = useSession()
	const isAdmin = session?.user.isAdmin
	const [editOpen, setEditOpen] = useState(false)
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
	// Controlled so the inline priority buttons (plain buttons, not menu
	// items) can close it. Left open, the row jumps to its new priority
	// slot, the menu follows it off-screen, and its modal lock freezes the page.
	const [menuOpen, setMenuOpen] = useState(false)

	// Suggestion deep-links land on the list with `?edit=ITEM_ID` and pop
	// open the matching item's edit dialog on first mount. Tracked in a ref
	// so we don't re-open on subsequent renders if the user closes the
	// dialog manually.
	const editFromSearch = useLocation({ select: l => (l.search as { edit?: number } | undefined)?.edit })
	const autoOpenedRef = useRef(false)
	useEffect(() => {
		if (autoOpenedRef.current) return
		if (editFromSearch === item.id) {
			autoOpenedRef.current = true
			setEditOpen(true)
		}
	}, [editFromSearch, item.id])
	const toggleAvailability = useToggleItemAvailability()
	const updateItem = useUpdateItem()
	const assignGroup = useAssignItemsToGroup()
	const assignCategory = useAssignCategory()
	// Empty outside the list edit view, and for a list with no categories.
	const { categories } = useListCategories()
	const createGroupAndAssign = useCreateGroupAndAssignItems()
	const deleteOne = useDeleteItem()
	const isSaving =
		useIsMutating({
			mutationKey: ['updateItem'],
			predicate: mutation => {
				const vars = mutation.state.variables as { itemId?: number; itemIds?: ReadonlyArray<number> } | undefined
				if (vars?.itemId === item.id) return true
				if (vars?.itemIds?.includes(item.id)) return true
				return false
			},
		}) > 0

	const internalListLinks = useInternalListLinks()
	const internalLinkHit = item.url && typeof window !== 'undefined' ? parseInternalListLink(item.url, window.location.origin) : null
	const internalListSummary = internalLinkHit ? internalListLinks.get(internalLinkHit.listId) : undefined

	const otherGroups = groups.filter(g => g.id !== item.groupId)
	const hasCurrentGroup = item.groupId != null && groups.some(g => g.id === item.groupId)

	const handleAssignGroup = async (groupId: number | null) => {
		const result = await assignGroup.mutateAsync({ listId: item.listId, itemIds: [item.id], groupId })
		if (result.kind === 'ok') {
			toast.success(groupId === null ? m.items_group_toast_removed() : m.items_group_toast_added())
		} else {
			toast.error(m.items_group_toast_update_failed())
		}
	}

	const handleCreateGroupWithItem = async (type: GroupType) => {
		const result = await createGroupAndAssign.mutateAsync({ listId: item.listId, itemIds: [item.id], type })
		if (result.kind === 'ok') {
			toast.success(type === 'or' ? m.items_group_toast_created_or() : m.items_group_toast_created_order())
		} else {
			toast.error(m.items_group_toast_create_failed())
		}
	}

	const handleSetCategory = async (categoryId: number | null) => {
		if (categoryId === item.categoryId) return
		const result = await assignCategory.mutateAsync({ listId: item.listId, categoryId, itemIds: [item.id] })
		if (result.kind === 'error') toast.error(m.items_category_toast_failed())
	}

	const handleSetPriority = async (priority: Priority) => {
		if (priority === item.priority) return
		const result = await updateItem.mutateAsync({ listId: item.listId, itemId: item.id, priority })
		if (result.kind === 'ok') {
			toast.success(m.items_priority_toast_updated())
		} else {
			toast.error(m.items_priority_toast_failed())
		}
	}

	const isUnavailable = item.availability === 'unavailable'
	const handleToggleAvailability = async () => {
		const next = isUnavailable ? 'available' : 'unavailable'
		const result = await toggleAvailability.mutateAsync({ listId: item.listId, itemId: item.id, availability: next })
		if (result.kind === 'ok') {
			toast.success(next === 'unavailable' ? m.items_availability_toast_unavailable() : m.items_availability_toast_available())
		} else {
			toast.error(m.items_availability_toast_failed())
		}
	}

	const handleDelete = async () => {
		setDeleteDialogOpen(false)
		const result = await deleteOne.mutateAsync({ listId: item.listId, itemId: item.id })
		if (result.kind === 'ok') {
			toast.success(m.items_toast_deleted())
		} else {
			toast.error(m.items_toast_delete_failed())
		}
	}

	// Standalone rows get a peeking priority tab on the left; grouped rows stay
	// simple since their parent group owns the priority indicator.
	const hasPriorityTab = !grouped && item.priority !== 'normal'
	const dimmed = isUnavailable

	const hasContentRow = !!(item.notes || item.imageUrl || onMoveUp || onMoveDown)

	const rowInner = (
		<div className="flex flex-col w-full gap-2 scroll-mt-24" id={`item-${item.id}`}>
			{/* HEADER */}
			<div className="flex items-center gap-2 font-medium leading-tight">
				<span className={cn('truncate min-w-0', dimmed && 'opacity-60')}>{item.title}</span>
				{internalListSummary ? (
					<ListLinkBadge listId={internalListSummary.id} name={internalListSummary.name} from={item.listId} />
				) : (
					<UrlBadge url={item.url} />
				)}
				<span className="flex-1" />
				{isSaving && <Loader2 className="size-3.5 shrink-0 text-muted-foreground animate-spin" aria-label={m.items_row_saving_label()} />}
				{isUnavailable && (
					<QuantityRemainingBadge
						variant="inline-pill"
						quantity={item.quantity}
						remaining={item.quantity}
						firstPerson
						unavailable
						unavailableChangedAt={item.availabilityChangedAt}
					/>
				)}
				<DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
					<DropdownMenuTrigger asChild>
						<Button variant="outline" size="icon-xs" className="shrink-0" aria-label={m.items_row_actions_label()}>
							<MoreHorizontal className="size-5" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem onClick={() => setEditOpen(true)}>
							<Pencil className="size-4" /> {m.action_edit()}
						</DropdownMenuItem>
						{onMoveClick && (
							<DropdownMenuItem onClick={() => onMoveClick(item)}>
								<ArrowRightLeft className="size-4" /> {m.items_action_move_to()}
							</DropdownMenuItem>
						)}
						<DropdownMenuSub>
							<DropdownMenuSubTrigger>
								<Group className="size-4" /> {m.items_row_group_menu()}
							</DropdownMenuSubTrigger>
							<DropdownMenuSubContent>
								<DropdownMenuItem onClick={() => handleCreateGroupWithItem('or')}>
									<Shuffle className="size-4" /> {m.items_row_new_group_or()}
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => handleCreateGroupWithItem('order')}>
									<ListOrdered className="size-4" /> {m.items_row_new_group_order()}
								</DropdownMenuItem>
								{otherGroups.length > 0 && <DropdownMenuSeparator />}
								{otherGroups.map(g => {
									const GroupTypeIcon = g.type === 'or' ? Shuffle : ListOrdered
									const label =
										g.name ||
										(g.type === 'or' ? m.items_row_group_numbered_or({ id: g.id }) : m.items_row_group_numbered_order({ id: g.id }))
									return (
										<DropdownMenuItem key={g.id} onClick={() => handleAssignGroup(g.id)}>
											<GroupTypeIcon className="size-4" /> {label}
										</DropdownMenuItem>
									)
								})}
								{hasCurrentGroup && <DropdownMenuSeparator />}
								{hasCurrentGroup && (
									<DropdownMenuItem onClick={() => handleAssignGroup(null)}>
										<Ungroup className="size-4" /> {m.items_row_remove_from_group()}
									</DropdownMenuItem>
								)}
							</DropdownMenuSubContent>
						</DropdownMenuSub>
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
						{!grouped && (
							<>
								<DropdownMenuSeparator />
								<PriorityQuickPicker
									value={item.priority}
									onSelect={priority => {
										setMenuOpen(false)
										void handleSetPriority(priority)
									}}
								/>
							</>
						)}
						<DropdownMenuSeparator />
						<DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteDialogOpen(true)}>
							<Trash2 className="size-4" /> {m.action_delete()}
						</DropdownMenuItem>
						{isAdmin && (
							<>
								<DropdownMenuSeparator />
								<DropdownMenuLabel className="text-muted-foreground font-mono text-xs">
									{m.items_row_admin_id({ id: item.id })}
								</DropdownMenuLabel>
							</>
						)}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>

			{/* CONTENT */}
			{hasContentRow && (
				<div className="flex flex-row items-start gap-3">
					<div className={cn('flex-1 min-w-0 flex flex-col gap-0.5', dimmed && 'opacity-60')}>
						{item.notes && <MarkdownNotes content={item.notes} className="text-xs text-foreground/75" />}
					</div>
					{item.imageUrl && <ItemImage src={item.imageUrl} alt={item.title} className={cn(dimmed && 'opacity-60')} />}
					{(onMoveUp || onMoveDown) && (
						<div className="flex flex-col shrink-0">
							<Button
								variant="outline"
								size="icon-xs"
								className="rounded-b-none"
								onClick={onMoveUp}
								disabled={!onMoveUp}
								title={m.items_row_move_up()}
								aria-label={m.items_row_move_up()}
							>
								<ArrowUp className="size-4" />
							</Button>
							<Button
								variant="outline"
								size="icon-xs"
								className="-mt-px rounded-t-none"
								onClick={onMoveDown}
								disabled={!onMoveDown}
								title={m.items_row_move_down()}
								aria-label={m.items_row_move_down()}
							>
								<ArrowDown className="size-4" />
							</Button>
						</div>
					)}
				</div>
			)}

			{/* COMMENTS */}
			<ItemComments
				itemId={item.id}
				commentCount={commentCount}
				trailing={
					<div className="flex min-w-0 items-center gap-2">
						{/* A grouped row has no label of its own: the group's category covers it (see GroupBlock's footer). */}
						{!grouped && categories.length > 0 && <CategoryPicker value={item.categoryId} onChange={handleSetCategory} />}
						<div className={cn('flex items-center gap-2', dimmed && 'opacity-60')}>
							<DateAdded createdAt={item.createdAt} />
							{item.price && <PriceQuantityBadge price={item.price} currency={item.currency} quantity={1} hideQuantity />}
						</div>
						{item.quantity > 1 && (
							<QuantityRemainingBadge variant="inline-pill" quantity={item.quantity} remaining={item.quantity} firstPerson />
						)}
					</div>
				}
			/>
		</div>
	)

	return (
		<>
			{grouped ? (
				<div className="flex items-start gap-2 p-2 border-b last:border-b-0 ps-4">{rowInner}</div>
			) : (
				<div className="relative">
					{hasPriorityTab && (
						<div
							className={cn(
								'absolute left-0 top-0 h-[calc(100%-0.25rem)] max-h-16 -translate-x-1/2 translate-y-0.5 w-12 rounded-md shadow-sm drop-shadow-[1px_1px_10px_rgb(0_0_0_/_0.2)] dark:drop-shadow-[1px_1px_10px_rgb(0_0_0_/_0.5)] hidden xs:flex items-center p-1 z-0',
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
							'relative z-10 flex items-start gap-2 p-2 ps-4 ring-1 ring-inset ring-border rounded-lg bg-card shadow-sm',
							!isUnavailable && priorityRingClass[item.priority]
						)}
					>
						{rowInner}
					</div>
				</div>
			)}

			<ItemFormDialog open={editOpen} onOpenChange={setEditOpen} mode="edit" item={item} />

			<AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{m.items_delete_confirm_title({ title: item.title })}</AlertDialogTitle>
						<AlertDialogDescription>{m.items_delete_confirm_description()}</AlertDialogDescription>
					</AlertDialogHeader>
					<ReceivedGiftDeleteNote />
					<AlertDialogFooter>
						<AlertDialogCancel>{m.action_cancel()}</AlertDialogCancel>
						<AlertDialogAction variant="destructive" onClick={handleDelete}>
							{m.action_delete()}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	)
})
