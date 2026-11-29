import { Ban, CheckCircle2, Trash2 } from 'lucide-react'

import type { OauthClientRow } from '@/api/_mcp-admin-impl'
import EmptyMessage from '@/components/common/empty-message'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatRelative } from '@/lib/format-relative'
import { m } from '@/paraglide/messages.js'

export type McpClientsTableProps = {
	clients: Array<OauthClientRow>
	onToggleDisabled: (client: OauthClientRow) => void
	onDelete: (client: OauthClientRow) => void
	/** Client id with an in-flight mutation; its buttons are disabled. */
	busyClientId?: string | null
}

/** Names shown per client before the rest collapse into "+N more". */
const VISIBLE_USERS = 3

/**
 * Registered OAuth clients (one row per app install that registered
 * itself through dynamic client registration). Disable stops new
 * sign-ins and revokes existing tokens; delete also drops consents.
 */
export function McpClientsTable({ clients, onToggleDisabled, onDelete, busyClientId = null }: McpClientsTableProps) {
	if (clients.length === 0) {
		return <EmptyMessage message={m.admin_settings_mcp_clients_empty()} />
	}
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead>{m.admin_settings_mcp_client_column()}</TableHead>
					<TableHead>{m.admin_settings_mcp_clients_users_column()}</TableHead>
					<TableHead className="text-right">{m.admin_settings_mcp_clients_grants_column()}</TableHead>
					<TableHead>{m.admin_settings_mcp_last_used_column()}</TableHead>
					<TableHead>{m.admin_settings_mcp_clients_registered_column()}</TableHead>
					<TableHead className="w-0" />
				</TableRow>
			</TableHeader>
			<TableBody>
				{clients.map(client => {
					const busy = busyClientId === client.clientId
					return (
						<TableRow key={client.id} className={client.disabled ? 'opacity-60' : undefined}>
							<TableCell>
								<div className="flex items-center gap-2">
									<span className="font-medium">{client.name || m.admin_settings_mcp_unnamed_client()}</span>
									{client.disabled ? <Badge variant="secondary">{m.admin_settings_mcp_clients_disabled_badge()}</Badge> : null}
								</div>
								<code className="font-mono text-2xs text-muted-foreground">{client.clientId.slice(0, 12)}…</code>
							</TableCell>
							<TableCell>
								<ClientUsers users={client.users} />
							</TableCell>
							<TableCell className="text-right tabular-nums">{client.activeGrants}</TableCell>
							<TableCell className="text-muted-foreground">{formatRelative(client.lastUsedAt)}</TableCell>
							<TableCell className="text-muted-foreground">{formatRelative(client.createdAt)}</TableCell>
							<TableCell>
								<div className="flex justify-end gap-1">
									<Button
										variant="outline"
										size="sm"
										disabled={busy}
										onClick={() => onToggleDisabled(client)}
										aria-label={
											client.disabled ? m.admin_settings_mcp_clients_enable_label() : m.admin_settings_mcp_clients_disable_label()
										}
									>
										{client.disabled ? <CheckCircle2 className="size-4" /> : <Ban className="size-4" />}
									</Button>
									<Button
										variant="outline"
										size="sm"
										disabled={busy}
										onClick={() => onDelete(client)}
										aria-label={m.admin_settings_mcp_clients_delete_label()}
										className="text-muted-foreground hover:text-destructive"
									>
										<Trash2 className="size-4" />
									</Button>
								</div>
							</TableCell>
						</TableRow>
					)
				})}
			</TableBody>
		</Table>
	)
}

function ClientUsers({ users }: { users: OauthClientRow['users'] }) {
	if (users.length === 0) {
		return <span className="text-muted-foreground tabular-nums">0</span>
	}
	const shown = users.slice(0, VISIBLE_USERS)
	const hidden = users.slice(VISIBLE_USERS)
	return (
		<ul className="space-y-0.5">
			{shown.map(user => (
				<li key={user.id} className="max-w-32 truncate" title={user.email}>
					{user.name || user.email}
				</li>
			))}
			{hidden.length > 0 ? (
				<li className="text-xs text-muted-foreground" title={hidden.map(u => u.name || u.email).join(', ')}>
					{m.admin_settings_mcp_clients_more_users({ count: hidden.length })}
				</li>
			) : null}
		</ul>
	)
}
