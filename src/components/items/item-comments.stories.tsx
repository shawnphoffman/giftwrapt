import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'

// The `__setStorybookComments` helper only exists on the Storybook alias of
// `@/api/comments` (see .storybook/mocks/api.ts). TypeScript resolves the path
// to the real API module, so we opt out of the missing-export check.
// @ts-expect-error - storybook-only mock export
import { __setStorybookComments } from '@/api/comments'

import { otherGifter, thirdGifter, viewerUser } from './_stories/fixtures'
import { ItemComments } from './item-comments'

/**
 * An item's comment thread. Comments older than six months start hidden
 * behind a "Show N older comments" link; the count on the trigger is always
 * the whole thread.
 */

const DAY = 24 * 60 * 60 * 1000
const daysAgo = (days: number) => new Date(Date.now() - days * DAY)

type Author = { id: string; name: string | null; email: string; image: string | null }

function seed(itemId: number, rows: Array<[author: Author, text: string, days: number]>) {
	__setStorybookComments(
		itemId,
		rows.map(([user, comment, days], i) => {
			const createdAt = daysAgo(days)
			return { id: itemId * 100 + i, itemId, comment, createdAt, updatedAt: createdAt, user }
		})
	)
	return rows.length
}

const MIXED = 9101
const ALL_OLD = 9102
const ALL_RECENT = 9103

const mixedCount = seed(MIXED, [
	[viewerUser, 'We already have the plans. The finished one is what is wanted.', 750],
	[otherGifter, 'Not the plans, got it.', 748],
	[thirdGifter, 'Is this still wanted?', 400],
	[otherGifter, 'This wish just had its second birthday.', 17],
	[viewerUser, 'Still wanted. A band saw would speed things up.', 17],
])

const allOldCount = seed(ALL_OLD, [
	[otherGifter, 'Which colour?', 500],
	[viewerUser, 'The cream glaze.', 499],
])

const allRecentCount = seed(ALL_RECENT, [
	[otherGifter, 'Hardcover or paperback?', 3],
	[viewerUser, 'Hardcover if you can.', 2],
])

// The panel is a lazy chunk; give its first paint more than the default 1s.
const LOAD = { timeout: 5000 }

const meta = {
	title: 'Items/Components/ItemComments',
	component: ItemComments,
	parameters: { layout: 'padded' },
	decorators: [
		Story => (
			<div className="max-w-xl">
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof ItemComments>

export default meta
type Story = StoryObj<typeof meta>

export const OlderCommentsHidden: Story = {
	args: { itemId: MIXED, commentCount: mixedCount },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement)
		const showOlder = await canvas.findByRole('button', { name: 'Show 3 older comments' }, LOAD)
		// The trigger still counts the whole thread.
		await expect(canvas.getByRole('button', { name: '5 comments' })).toBeInTheDocument()
		await expect(canvas.getByText('This wish just had its second birthday.')).toBeInTheDocument()
		await expect(canvas.queryByText('Not the plans, got it.')).not.toBeInTheDocument()

		await userEvent.click(showOlder)
		await expect(await canvas.findByText('Not the plans, got it.')).toBeInTheDocument()

		await userEvent.click(canvas.getByRole('button', { name: 'Hide older comments' }))
		await expect(canvas.getByRole('button', { name: 'Show 3 older comments' })).toBeInTheDocument()
	},
}

export const EveryCommentOld: Story = {
	args: { itemId: ALL_OLD, commentCount: allOldCount },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement)
		await expect(await canvas.findByRole('button', { name: 'Show 2 older comments' }, LOAD)).toBeInTheDocument()
		await expect(canvas.queryByText('The cream glaze.')).not.toBeInTheDocument()
		await expect(canvas.getByRole('combobox', { name: 'Write a comment' })).toBeInTheDocument()
	},
}

export const EveryCommentRecent: Story = {
	args: { itemId: ALL_RECENT, commentCount: allRecentCount },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement)
		await expect(await canvas.findByText('Hardcover if you can.', undefined, LOAD)).toBeInTheDocument()
		await expect(canvas.queryByRole('button', { name: /older comment/ })).not.toBeInTheDocument()
	},
}
