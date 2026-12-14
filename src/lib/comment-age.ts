// An item's thread opens showing only its recent comments. Anything older
// than this many months sits behind a "show older" link.
const OLDER_COMMENT_MONTHS = 6

function monthsBefore(now: Date, months: number): Date {
	const cutoff = new Date(now)
	const day = cutoff.getUTCDate()
	cutoff.setUTCDate(1)
	cutoff.setUTCMonth(cutoff.getUTCMonth() - months)
	// Aug 31 minus six months is Feb 28/29, never a date in March.
	const lastDay = new Date(Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0)).getUTCDate()
	cutoff.setUTCDate(Math.min(day, lastDay))
	return cutoff
}

/**
 * Splits a thread into the comments hidden by default and the ones shown.
 * Order is preserved within each half.
 */
export function splitOlderComments<T extends { createdAt: Date | string }>(
	comments: ReadonlyArray<T>,
	now: Date = new Date()
): { older: Array<T>; recent: Array<T> } {
	const cutoff = monthsBefore(now, OLDER_COMMENT_MONTHS).getTime()
	const older: Array<T> = []
	const recent: Array<T> = []
	for (const c of comments) {
		if (new Date(c.createdAt).getTime() < cutoff) older.push(c)
		else recent.push(c)
	}
	return { older, recent }
}
