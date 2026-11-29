// MarkdownNotes loads its renderer lazily. Importing it here puts the chunk
// in the module cache while the file is collected, so the first story does
// not spend its 15 seconds waiting for it when the whole suite is running.
import './markdown-renderer'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor, within } from 'storybook/test'

import { MarkdownNotes } from './markdown-notes'

const meta = {
	title: 'Common/Markdown/MarkdownNotes',
	component: MarkdownNotes,
	parameters: {
		layout: 'padded',
	},
	decorators: [
		Story => (
			<div className="max-w-xl">
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof MarkdownNotes>

export default meta
type Story = StoryObj<typeof meta>

// MarkdownRenderer is React.lazy, and until its chunk loads the Suspense
// fallback shows the raw text. Checks run against the fallback fail (the
// image story, under full-suite load) or pass without testing anything (every
// "no <script>/<iframe>" check), so each play waits for the real render.
async function waitForRenderer(canvasElement: HTMLElement) {
	// The default 1s is far too short when the whole suite is running: the chunk
	// can take longer than that to arrive.
	await waitFor(
		() => {
			const root = canvasElement.querySelector('[data-slot="markdown-notes"]')
			expect(root).not.toBeNull()
			expect(root!.querySelector(':scope > .whitespace-pre-wrap')).toBeNull()
		},
		{ timeout: 30_000 }
	)
}

export const PlainText: Story = {
	args: { content: 'Any neutral color works, cream, sage, or stone preferred over bright glazes.' },
}

export const WithFormatting: Story = {
	args: {
		content: `**Preferred**: size medium.\n\n*Also fine*: size large if medium is sold out.\n\nSee [the brand page](https://example.com) for sizing.`,
	},
}

export const WithList: Story = {
	args: {
		content: `Top picks:\n\n- Black or navy\n- No logos\n- Natural fabric if possible\n\n> A runner-up option is linked below.`,
	},
}

// A single Enter is a line break, the way it looks in the textarea. Without
// remark-breaks, "Size: Large" and "Styles:" would run together on one line.
export const SingleLineBreaks: Story = {
	args: {
		content: `**Size**: Large\n**Styles**:\n- Monstera\n- Mushroom\n- Sand (in that order)`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		const p = canvasElement.querySelector('[data-slot="markdown-notes"] p')
		await expect(p).not.toBeNull()
		await expect(p!.querySelectorAll('br')).toHaveLength(1)
		await expect(canvasElement.querySelectorAll('[data-slot="markdown-notes"] li')).toHaveLength(3)
	},
}

export const Autolinks: Story = {
	args: {
		content: `Bare URLs become clickable: https://example.com and http://docs.example.org/path?q=1.\n\nMarkdown links still work: [explicit label](https://example.com).`,
	},
}

// =====================================================================
// Security / sanitization
//
// MarkdownRenderer runs react-markdown with rehype-sanitize (GitHub schema)
// and linkify-react constrained to http(s). These stories pin the behavior
// against known XSS vectors so a future plugin swap or config change can't
// silently regress it.
// =====================================================================

export const SanitizesScriptTag: Story = {
	args: {
		content: `Safe text before. <script>alert('xss')</script> Safe text after.`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		const canvas = within(canvasElement)
		await expect(canvas.getByText(/Safe text before/i)).toBeInTheDocument()
		await expect(canvasElement.querySelector('script')).toBeNull()
	},
}

export const SanitizesJavascriptLinkHref: Story = {
	args: {
		content: `Click [me](javascript:alert('xss')) to test.`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		for (const a of canvasElement.querySelectorAll('a')) {
			const href = a.getAttribute('href') ?? ''
			await expect(href.toLowerCase().startsWith('javascript:')).toBe(false)
		}
	},
}

export const SanitizesJavascriptImageSrc: Story = {
	args: {
		content: `Image: ![alt](javascript:alert('xss'))`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		for (const img of canvasElement.querySelectorAll('img')) {
			const src = img.getAttribute('src') ?? ''
			await expect(src.toLowerCase().startsWith('javascript:')).toBe(false)
		}
	},
}

export const SanitizesInlineEventHandler: Story = {
	args: {
		content: `Inline event handler: <img src="x" onerror="alert('xss')" /> should be stripped.`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		for (const el of canvasElement.querySelectorAll('*')) {
			for (const attr of Array.from(el.attributes)) {
				await expect(attr.name.toLowerCase().startsWith('on')).toBe(false)
			}
		}
	},
}

export const SanitizesIframe: Story = {
	args: {
		content: `An iframe: <iframe src="https://evil.example.com"></iframe> should not render.`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		await expect(canvasElement.querySelector('iframe')).toBeNull()
	},
}

export const SanitizesStyleTag: Story = {
	args: {
		content: `A style tag: <style>body { display: none }</style> should not render.`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		await expect(canvasElement.querySelector('style')).toBeNull()
	},
}

export const SanitizesSvgWithOnload: Story = {
	args: {
		content: `SVG with onload: <svg onload="alert('xss')"><circle r="10" /></svg>`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		const svg = canvasElement.querySelector('svg')
		if (svg) {
			await expect(svg.getAttribute('onload')).toBeNull()
		}
	},
}

export const SanitizesRawHtmlAnchorWithJavascript: Story = {
	args: {
		content: `Raw HTML link: <a href="javascript:alert('xss')">click</a>.`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		for (const a of canvasElement.querySelectorAll('a')) {
			const href = a.getAttribute('href') ?? ''
			await expect(href.toLowerCase().startsWith('javascript:')).toBe(false)
		}
	},
}

export const SanitizesDataUriImage: Story = {
	args: {
		content: `Image with data URI: ![bad](data:text/html;base64,PHNjcmlwdD5hbGVydCgneHNzJyk8L3NjcmlwdD4=)`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		for (const img of canvasElement.querySelectorAll('img')) {
			const src = img.getAttribute('src') ?? ''
			await expect(src.toLowerCase().startsWith('data:text/html')).toBe(false)
		}
	},
}

export const ImageRendersAsClickableThumbnail: Story = {
	args: {
		content: `Here is an inline image:\n\n![Markdown logo](https://example.com/logo.svg)`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		const img = canvasElement.querySelector('img')
		await expect(img).not.toBeNull()
		// The renderer wraps markdown images in ItemImage's lightbox button so
		// they share the thumbnail-then-zoom UX with item-row images.
		const button = img?.closest('button')
		await expect(button).not.toBeNull()
		await expect(button?.getAttribute('aria-label')).toMatch(/view larger image of markdown logo/i)
		// Sized to match the item-row thumbnail (max-w/max-h-16 mobile, -24 at xs+, auto width).
		await expect(img?.className).toMatch(/max-w-16/)
		await expect(img?.className).toMatch(/max-h-16/)
		await expect(img?.className).toMatch(/object-contain/)
	},
}

export const LinkifyOnlyAcceptsHttp: Story = {
	args: {
		content: `Bare https URL becomes a link: https://example.com. A javascript: bare string javascript:alert('xss') must NOT become an anchor.`,
	},
	play: async ({ canvasElement }) => {
		await waitForRenderer(canvasElement)
		// linkify-react only autolinks http(s); the javascript: bare string
		// must remain plain text, not turn into an anchor.
		for (const a of canvasElement.querySelectorAll('a')) {
			const href = a.getAttribute('href') ?? ''
			await expect(href.toLowerCase().startsWith('javascript:')).toBe(false)
		}
	},
}
