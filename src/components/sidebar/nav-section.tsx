import { Link, useRouterState } from '@tanstack/react-router'
import { cva } from 'class-variance-authority'

import {
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'

type Props = {
	title?: string
	items: Array<NavItem>
	className?: string
}

export type NavItem = {
	// A function, not a string: nav tables are built at module level, before
	// any request has a language.
	name: () => string
	url: string
	icon?: React.ElementType
	hoverColor?: string
	// Highlights one item in its section; the classes live in navItemTone.
	tone?: 'suggestions'
	mask?: string
	activeOptions?: React.ComponentProps<typeof Link>['activeOptions']
	activePaths?: Array<string>
	activeMatch?: (pathname: string) => boolean
	// Intercept the click. Call `preventDefault` to keep the router from
	// navigating (the Link honors `defaultPrevented`); used by the iOS web
	// tab to hand an action to the native app instead of the web.
	onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void
}

export const NavItem = ({ item, className }: { item: NavItem; className?: string }) => {
	const Icon = item.icon
	const forceActive = useRouterState({
		select: s => {
			const path = s.location.pathname
			if (item.activeMatch?.(path)) return true
			if (!item.activePaths?.length) return false
			return item.activePaths.some(p => path === p || path.startsWith(p.endsWith('/') ? p : `${p}/`))
		},
	})
	return (
		<SidebarMenuItem key={item.url} className="w-full">
			<SidebarMenuButton asChild tooltip={item.name()} className={cn(className, 'text-base font-medium')}>
				<Link
					to={item.url}
					className="group/link"
					mask={item.mask ? { to: item.mask } : undefined}
					activeOptions={item.activeOptions ? item.activeOptions : undefined}
					onClick={item.onClick}
					// eslint-disable-next-line i18next/no-literal-string -- attribute values, not text
					{...(forceActive && { 'data-status': 'active', 'aria-current': 'page' })}
				>
					{Icon && <Icon className={cn(item.hoverColor, 'transition-colors duration-50 ease-linear')} />}
					<span>{item.name()}</span>
				</Link>
			</SidebarMenuButton>
		</SidebarMenuItem>
	)
}

const navItemTone = cva('', {
	variants: {
		tone: {
			suggestions:
				'bg-gradient-to-r from-amber-500/10 via-pink-500/10 to-fuchsia-500/10 hover:from-amber-500/20 hover:via-pink-500/20 hover:to-fuchsia-500/20 text-fuchsia-600 dark:text-fuchsia-300 hover:text-fuchsia-600 dark:hover:text-fuchsia-300',
		},
	},
})

export default function NavSection({ title, items, className }: Props) {
	return (
		<SidebarGroup className={className}>
			{title && (
				<SidebarGroupLabel className="text-sm font-semibold underline underline-offset-4 decoration-dashed">{title}</SidebarGroupLabel>
			)}
			<SidebarGroupContent>
				<SidebarMenu>
					{items.map(item => (
						<NavItem key={item.url} item={item} className={navItemTone({ tone: item.tone })} />
					))}
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	)
}
