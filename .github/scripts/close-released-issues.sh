#!/usr/bin/env bash
# Close the issues a release ships (the close-released-issues job in
# main-pipeline.yml). A commit names an issue with a trailer:
#
#   Closes-on-release: #117
#
# GitHub's own keywords (Fixes, Closes) close an issue as soon as the commit
# lands on main, before anyone can install the fix. This waits for the
# release that contains the commit, then comments with a link and closes.
#
# Usage: close-released-issues.sh <tag>
#   DRY_RUN=1 prints what it would close instead of closing.
set -euo pipefail

tag="${1:?usage: close-released-issues.sh <tag>}"
repo="${GITHUB_REPOSITORY:-shawnphoffman/giftwrapt}"

# Commits since the previous tag; the whole history for the first release.
prev="$(git describe --tags --abbrev=0 "${tag}^" 2>/dev/null || true)"
range="${prev:+$prev..}$tag"

issues="$(git log --format=%B "$range" |
	grep -iE '^Closes-on-release:' |
	grep -oE '#[0-9]+' | tr -d '#' | sort -un || true)"

if [ -z "$issues" ]; then
	echo "No Closes-on-release trailers in $range"
	exit 0
fi

url="https://github.com/$repo/releases/tag/$tag"
failed=0
for n in $issues; do
	state="$(gh issue view "$n" --repo "$repo" --json state --jq .state 2>/dev/null || echo MISSING)"
	case "$state" in
	OPEN) ;;
	CLOSED)
		echo "#$n is already closed, skipping"
		continue
		;;
	*)
		echo "::warning::#$n is not an issue in $repo, skipping"
		continue
		;;
	esac
	if [ "${DRY_RUN:-}" = 1 ]; then
		echo "would close #$n with: Released in [$tag]($url)."
		continue
	fi
	if gh issue close "$n" --repo "$repo" --reason completed --comment "Released in [$tag]($url)."; then
		echo "closed #$n"
	else
		echo "::error::could not close #$n"
		failed=1
	fi
done
exit "$failed"
