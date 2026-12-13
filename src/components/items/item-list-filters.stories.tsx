import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'

import type { GroupSummary } from '@/api/lists'

import { makeGift, makeItemWithGifts } from './_stories/fixtures'
import { ItemListView } from './item-list'

/**
 * The gifter list's Unpurchased filter and groups. A filter hides rows, but a
 * group's locks still come from every member, so hiding the claimed member
 * never makes the rest look open.
 */

const groups: Array<GroupSummary> = [
	{ id: 10, type: 'or', name: 'MTB shirt', priority: 'normal', sortOrder: 0, categoryId: null },
	{ id: 20, type: 'or', name: 'Headphones', priority: 'normal', sortOrder: 1, categoryId: null },
	{ id: 30, type: 'order', name: 'Espresso setup', priority: 'normal', sortOrder: 2, categoryId: null },
]

const items = [
	// A Pick One group with its pick made: the other two are locked.
	makeItemWithGifts({ title: 'Forest jersey', groupId: 10, groupSortOrder: 0, gifts: [makeGift()] }),
	makeItemWithGifts({ title: 'Sunset jersey', groupId: 10, groupSortOrder: 1 }),
	makeItemWithGifts({ title: 'Monster jersey', groupId: 10, groupSortOrder: 2 }),
	// A Pick One group nobody has picked from.
	makeItemWithGifts({ title: 'Sony WH-1000XM5', groupId: 20, groupSortOrder: 0 }),
	makeItemWithGifts({ title: 'Bose QuietComfort', groupId: 20, groupSortOrder: 1 }),
	// An In Order group whose first member still has a unit left.
	makeItemWithGifts({ title: 'Espresso cups', quantity: 2, groupId: 30, groupSortOrder: 0, gifts: [makeGift({ quantity: 1 })] }),
	makeItemWithGifts({ title: 'Milk pitcher', groupId: 30, groupSortOrder: 1 }),
	makeItemWithGifts({ title: 'Wool socks' }),
]

const meta = {
	title: 'Items/List Filters',
	parameters: { layout: 'fullscreen' },
	decorators: [
		Story => (
			<div className="flex min-h-full w-full justify-center p-4">
				<div className="@container/page w-full max-w-3xl">
					<Story />
				</div>
			</div>
		),
	],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** Unpurchased leaves out a picked Pick One group, and keeps In Order locks. */
export const UnpurchasedWithGroups: Story = {
	render: () => <ItemListView items={items} groups={groups} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement)
		await userEvent.click(canvas.getByRole('button', { name: 'All items' }))
		await userEvent.click(await within(document.body).findByRole('menuitem', { name: 'Unpurchased' }))

		// The picked group is done: none of its members are left to buy.
		await expect(canvas.queryByText('Forest jersey')).not.toBeInTheDocument()
		await expect(canvas.queryByText('Sunset jersey')).not.toBeInTheDocument()
		await expect(canvas.queryByText('Monster jersey')).not.toBeInTheDocument()
		await expect(canvas.queryByText('MTB shirt')).not.toBeInTheDocument()

		// The untouched group and the loose item stay, open to claim.
		await expect(canvas.getByText('Sony WH-1000XM5')).toBeInTheDocument()
		await expect(canvas.getByText('Bose QuietComfort')).toBeInTheDocument()
		await expect(canvas.getByText('Wool socks')).toBeInTheDocument()

		// The partly claimed first step is hidden, and the next step is still
		// locked behind it.
		await expect(canvas.queryByText('Espresso cups')).not.toBeInTheDocument()
		await expect(canvas.getByText('Milk pitcher')).toBeInTheDocument()
		await expect(canvas.getAllByText('Locked')).toHaveLength(1)
		// Found once the menu has closed and the list is no longer aria-hidden.
		await expect(await canvas.findAllByRole('button', { name: /claim/i })).toHaveLength(3)
	},
}
