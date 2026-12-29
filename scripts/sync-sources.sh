#!/usr/bin/env bash
# Keep handoff/ and handoff-css/ level with their source repos.
#
#   scripts/sync-sources.sh --check   exit 1 and say how far behind each source is
#   scripts/sync-sources.sh           clone both sources at their default branch, re-import, run the checks
#
# For maintainers: set HANDOFF_CSS_URL and HANDOFF_PLUGINS_URL to the two source repos (the URLs are not kept
# here because this repo must stay free of private names) and have read access to both. Users of the toolkit never run it.
# Nothing is committed or pushed; review the diff and open the pull request yourself.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
css_url="${HANDOFF_CSS_URL:?set HANDOFF_CSS_URL to the handoff-css repo URL}"
plugins_url="${HANDOFF_PLUGINS_URL:?set HANDOFF_PLUGINS_URL to the repo URL that holds the handoff/ folder}"

pinned() { node -e 'const s=require(process.argv[1]);console.log(s[process.argv[2]].commit)' "$root/sources.json" "$1"; }
head_of() { git ls-remote "$1" HEAD | cut -f1; }

css_pin="$(pinned handoff-css)"; plugins_pin="$(pinned handoff)"
css_head="$(head_of "$css_url")"; plugins_head="$(head_of "$plugins_url")"
behind=0
[ "$css_pin" = "$css_head" ] || { echo "handoff-css: pinned ${css_pin:0:7}, source is at ${css_head:0:7}"; behind=1; }
[ "$plugins_pin" = "$plugins_head" ] || { echo "handoff (figma-plugins): pinned ${plugins_pin:0:7}, source is at ${plugins_head:0:7}"; behind=1; }
[ "$behind" = 0 ] && echo "sources are level with their source repos" && exit 0
[ "${1:-}" = "--check" ] && exit 1

tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
git clone --quiet --depth 1 "$css_url" "$tmp/css"
git clone --quiet --depth 1 "$plugins_url" "$tmp/plugins"
"$root/scripts/import-sources.sh" "$tmp/plugins" "$plugins_head" "$tmp/css" "$css_head"
(cd "$root" && npm run setup --silent && npm test && npm run skills:check)
echo "re-imported and checks pass; review 'git diff', then commit and open a pull request"
