// One definition of "is this account banned right now", shared by every
// credential guard (web cookie, mobile apiKey, MCP token). better-auth's
// admin plugin only blocks NEW sessions for a banned user; a cookie still
// inside its cookieCache window and a mobile apiKey both keep working unless
// each guard checks the row itself.
//
// A ban lasts until an admin lifts it. better-auth has a `banExpires` column
// for timed bans, but the app never sets one and never reads it: nobody is
// unbanned automatically. `notBanned()` in people.ts is the SQL twin.
export function isUserBanned(user: { banned: boolean | null }): boolean {
	return user.banned === true
}
