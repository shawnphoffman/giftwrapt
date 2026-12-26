import { Gift } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { m } from '@/paraglide/messages.js'

/**
 * Sits in every delete confirmation a list owner sees, so nobody deletes
 * a gift they received to tidy their list. The wording is the same for
 * every item, claimed or not: the owner must learn nothing from it.
 */
export function ReceivedGiftDeleteNote() {
	return (
		<Alert variant="warning">
			<Gift />
			<AlertTitle>{m.items_delete_received_note_title()}</AlertTitle>
			<AlertDescription>{m.items_delete_received_note_body()}</AlertDescription>
		</Alert>
	)
}
