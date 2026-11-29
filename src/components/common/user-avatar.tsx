import { cva } from 'class-variance-authority'

import { avatarColorClass } from '@/lib/avatar-color'
import { cn } from '@/lib/utils'

import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar'

type UserAvatarProps = {
	name: string
	image?: string | null
	className?: string
	size?: 'small' | 'medium' | 'large' | 'huge'
}

const avatarSize = cva('', {
	variants: {
		size: {
			huge: 'size-28',
			large: 'xs:size-18 size-12',
			medium: 'size-10',
			small: 'size-6',
		},
	},
})

const fallbackSize = cva('', {
	variants: {
		size: {
			huge: 'text-6xl',
			large: 'xs:text-4xl text-2xl',
			medium: 'text-2xl',
			small: 'text-sm',
		},
	},
})

export default function UserAvatar({ name, image, className, size = 'medium' }: UserAvatarProps) {
	const initials = name.charAt(0).toUpperCase() || '?'
	return (
		<Avatar className={cn(avatarSize({ size }), className)}>
			<AvatarImage src={image || undefined} alt={''} />
			{/* The name's hash picks one of AVATAR_COLORS, so this class comes from data. */}
			{/* eslint-disable-next-line shadcn/require-static-classes */}
			<AvatarFallback className={cn('font-bold text-white leading-none', avatarColorClass(name), fallbackSize({ size }))}>
				{initials}
			</AvatarFallback>
		</Avatar>
	)
}
