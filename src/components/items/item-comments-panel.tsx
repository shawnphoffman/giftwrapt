import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { type KeyboardEvent, useEffect, useId, useMemo, useState } from 'react'
import { toast } from 'sonner'

import {
	type CommentWithUser,
	createItemComment,
	deleteItemComment,
	getCommentsForItem,
	getMentionableUsersForItem,
	type MentionableUser,
	updateItemComment,
} from '@/api/comments'
import UserAvatar from '@/components/common/user-avatar'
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
import { useSession } from '@/lib/auth-client'
import { splitOlderComments } from '@/lib/comment-age'
import { decodeMentionDraft, encodeMentionDraft, type MentionRef } from '@/lib/comment-mentions'
import { formatDate, formatTimeAgo } from '@/lib/i18n/format'
import { cn } from '@/lib/utils'
import { LIMITS } from '@/lib/validation/limits'
import { m } from '@/paraglide/messages.js'

import { CommentBody } from './comment-body'
import { MentionTextarea } from './mention-textarea'

// The exact time of a comment, shown on hover.
const FULL_TIMESTAMP = { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' } as const

type Props = {
	itemId: number
	onCountChange?: (count: number) => void
}

function isSubmitShortcut(e: KeyboardEvent) {
	return (e.metaKey || e.ctrlKey) && e.key === 'Enter'
}

// Candidates for the @mention typeahead, fetched the first time a
// composer on this item opens a mention query.
function useMentionCandidates(itemId: number) {
	const [wanted, setWanted] = useState(false)
	const { data } = useQuery({
		queryKey: ['item-comment-mentionables', itemId],
		queryFn: () => getMentionableUsersForItem({ data: { itemId } }),
		enabled: wanted,
		staleTime: 60_000,
	})
	return { candidates: data, requestCandidates: () => setWanted(true) }
}

export default function ItemCommentsPanel({ itemId, onCountChange }: Props) {
	const session = useSession()
	const queryClient = useQueryClient()
	const currentUserId = session.data?.user.id
	const prefersReducedMotion = useReducedMotion()
	const duration = prefersReducedMotion ? 0 : 0.15

	const { data: comments, refetch } = useQuery({
		queryKey: ['item-comments', itemId],
		queryFn: () => getCommentsForItem({ data: { itemId } }),
	})

	const [newComment, setNewComment] = useState('')
	const [newMentions, setNewMentions] = useState<Array<MentionRef>>([])
	const [submitting, setSubmitting] = useState(false)
	const { candidates, requestCandidates } = useMentionCandidates(itemId)
	const hintId = useId()

	useEffect(() => {
		if (comments && onCountChange) onCountChange(comments.length)
	}, [comments, onCountChange])

	const handleSubmit = async () => {
		if (!newComment.trim()) return
		setSubmitting(true)
		try {
			const comment = encodeMentionDraft(newComment.trim(), newMentions)
			const result = await createItemComment({ data: { itemId, comment } })
			if (result.kind === 'ok') {
				setNewComment('')
				setNewMentions([])
				await refetch()
				queryClient.invalidateQueries({ queryKey: ['recent', 'conversations'] })
				toast.success(m.items_comment_toast_added())
			}
		} catch {
			toast.error(m.items_comment_toast_add_failed())
		} finally {
			setSubmitting(false)
		}
	}

	const displayCount = comments?.length ?? 0

	// Old conversation is hidden until asked for. The cutoff is fixed when the
	// thread opens so a comment can't slip behind the link while it's on screen.
	const [openedAt] = useState(() => new Date())
	const [showOlder, setShowOlder] = useState(false)
	const { older, recent } = useMemo(() => splitOlderComments(comments ?? [], openedAt), [comments, openedAt])
	const shown = showOlder ? comments : recent

	return (
		<div className={cn('flex flex-col gap-2 pl-2 border-l', displayCount > 0 ? 'border-blue-600 dark:border-blue-400' : 'border-muted')}>
			{older.length > 0 && (
				<button
					type="button"
					onClick={() => setShowOlder(v => !v)}
					aria-expanded={showOlder}
					className="w-fit text-xs text-muted-foreground hover:text-foreground hover:underline"
				>
					{showOlder ? m.items_comment_hide_older() : m.items_comment_show_older({ count: older.length })}
				</button>
			)}
			<AnimatePresence initial={false}>
				{shown?.map(c => (
					<motion.div
						key={c.id}
						layout
						initial={{ opacity: 0, y: -4 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -4 }}
						transition={{ duration, ease: 'easeOut' }}
					>
						<CommentRow
							comment={c}
							currentUserId={currentUserId}
							onDeleted={refetch}
							candidates={candidates}
							onMentionIntent={requestCandidates}
						/>
					</motion.div>
				))}
			</AnimatePresence>

			<div className="flex gap-2">
				{/* Keep the placeholder to one line. Safari's field-sizing ignores
				    the placeholder, so a wrapping one overflows the textarea (and the
				    card) on narrow screens. The visibility warning lives below. */}
				<MentionTextarea
					placeholder={m.items_comment_placeholder()}
					aria-label={m.items_comment_input_label()}
					aria-describedby={hintId}
					rows={2}
					value={newComment}
					onValueChange={setNewComment}
					mentions={newMentions}
					onMentionsChange={setNewMentions}
					candidates={candidates}
					onMentionIntent={requestCandidates}
					onKeyDown={e => {
						if (isSubmitShortcut(e)) {
							e.preventDefault()
							void handleSubmit()
						}
					}}
					disabled={submitting}
					maxLength={LIMITS.LONG_TEXT}
					className="text-base md:text-sm"
				/>
				<Button size="sm" onClick={handleSubmit} disabled={submitting || !newComment.trim()}>
					{submitting ? '...' : m.items_comment_post_button()}
				</Button>
			</div>
			<p id={hintId} className="text-xs text-muted-foreground">
				{m.items_comment_visibility_hint()}
			</p>
		</div>
	)
}

function CommentRow({
	comment,
	currentUserId,
	onDeleted,
	candidates,
	onMentionIntent,
}: {
	comment: CommentWithUser
	currentUserId: string | undefined
	onDeleted: () => void
	candidates: Array<MentionableUser> | undefined
	onMentionIntent: () => void
}) {
	const [editing, setEditing] = useState(false)
	const [editText, setEditText] = useState('')
	const [editMentions, setEditMentions] = useState<Array<MentionRef>>([])
	const [saving, setSaving] = useState(false)
	const [deleteOpen, setDeleteOpen] = useState(false)
	const prefersReducedMotion = useReducedMotion()
	const duration = prefersReducedMotion ? 0 : 0.15

	const isOwn = comment.user.id === currentUserId
	const name = comment.user.name || comment.user.email

	const handleSave = async () => {
		if (!editText.trim()) return
		setSaving(true)
		try {
			const result = await updateItemComment({
				data: { commentId: comment.id, comment: encodeMentionDraft(editText.trim(), editMentions) },
			})
			if (result.kind === 'ok') {
				setEditing(false)
				onDeleted()
				toast.success(m.items_comment_toast_updated())
			}
		} catch {
			toast.error(m.items_comment_toast_update_failed())
		} finally {
			setSaving(false)
		}
	}

	// Seed the editor from the stored text each time so an edit started
	// after a refetch reflects the latest version (and current names).
	const startEditing = () => {
		const { draft, mentions } = decodeMentionDraft(comment.comment)
		setEditText(draft)
		setEditMentions(mentions)
		setEditing(true)
	}

	const handleDelete = async () => {
		const result = await deleteItemComment({ data: { commentId: comment.id } })
		if (result.kind === 'ok') {
			onDeleted()
			toast.success(m.items_comment_toast_deleted())
		}
		setDeleteOpen(false)
	}

	return (
		<>
			<div id={`comment-${comment.id}`} className="flex gap-2 text-sm group scroll-mt-24">
				<UserAvatar name={name} image={comment.user.image} size="small" />
				<div className="flex-1 min-w-0">
					<div className="flex items-baseline gap-1.5">
						<span className="font-medium text-xs">{name}</span>
						<span className="text-xs text-muted-foreground" title={formatDate(comment.createdAt, FULL_TIMESTAMP)}>
							{formatTimeAgo(comment.createdAt)}
						</span>
					</div>
					<AnimatePresence mode="wait" initial={false}>
						{editing ? (
							<motion.div
								key="editor"
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								exit={{ opacity: 0 }}
								transition={{ duration }}
								className="flex gap-1 mt-1"
							>
								<MentionTextarea
									aria-label={m.items_comment_edit_label()}
									value={editText}
									onValueChange={setEditText}
									mentions={editMentions}
									onMentionsChange={setEditMentions}
									candidates={candidates}
									onMentionIntent={onMentionIntent}
									onKeyDown={e => {
										if (isSubmitShortcut(e)) {
											e.preventDefault()
											void handleSave()
										}
									}}
									rows={2}
									disabled={saving}
									maxLength={LIMITS.LONG_TEXT}
									className="text-base md:text-sm"
								/>
								<div className="flex flex-col gap-1">
									<Button size="sm" variant="outline" onClick={handleSave} disabled={saving}>
										{m.action_save()}
									</Button>
									<Button size="sm" variant="outline" onClick={() => setEditing(false)}>
										{m.action_cancel()}
									</Button>
								</div>
							</motion.div>
						) : (
							<motion.p
								key="display"
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								exit={{ opacity: 0 }}
								transition={{ duration }}
								className="text-foreground/80 whitespace-pre-wrap"
							>
								<CommentBody text={comment.comment} currentUserId={currentUserId} />
							</motion.p>
						)}
					</AnimatePresence>
				</div>
				{isOwn && !editing && (
					<div className="flex gap-0.5 can-hover:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
						<Button variant="outline" size="icon-xs" onClick={startEditing} aria-label={m.items_comment_edit_label()}>
							<Pencil className="size-3" />
						</Button>
						<Button variant="outline" size="icon-xs" onClick={() => setDeleteOpen(true)} aria-label={m.items_comment_delete_label()}>
							<Trash2 className="size-3" />
						</Button>
					</div>
				)}
			</div>

			<AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{m.items_comment_delete_title()}</AlertDialogTitle>
						<AlertDialogDescription>{m.items_comment_delete_description()}</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{m.action_cancel()}</AlertDialogCancel>
						<AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
							{m.action_delete()}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	)
}
