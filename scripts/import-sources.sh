#!/usr/bin/env bash
# Re-import handoff/ and handoff-css/ from their source repos at named commits, then record the
# commits in sources.json. Run from the toolkit root:
#
#   scripts/import-sources.sh <plugins clone> <commit> <handoff-css clone> <commit>
#
# Only what a user runs is copied. handoff/: the Design System Handoff plugin and the
# export code (source, built code.js, manifest, UI) and the export script (source, bin, README), without tests, fixtures or product briefs.
# handoff-css/: the file set its package publishes (npm pack), without the house preset, its
# fixtures, the house-flavoured skill host or the changelog; package.json is trimmed to match.
# The export script and the Design System Handoff plugin then depend on the copy of handoff-css here. Run npm test afterwards.
set -euo pipefail
plugins="$1"; plugins_sha="$2"; css="$3"; css_sha="$4"
root="$(cd "$(dirname "$0")/.." && pwd)"

rm -rf "$root/handoff" "$root/handoff-css"
git -C "$plugins" archive "$plugins_sha" handoff | tar -x -C "$root"
find "$root/handoff" -depth \( -name test -type d -o -name product-brief.md \) -exec rm -rf {} +

tmp="$(mktemp -d)"
git -C "$css" archive "$css_sha" | tar -x -C "$tmp"
mkdir -p "$root/handoff-css"
(cd "$tmp" && npm pack --dry-run --json 2>/dev/null \
  | node -e 'const j=JSON.parse(require("fs").readFileSync(0));console.log(j[0].files.map(f=>f.path).filter(p=>!/^(presets|fixtures)\//.test(p)&&!/hosts\/claude-plugin|dist\/claude-plugin/.test(p)).join("\n"))' \
  | tar -c -T - | tar -x -C "$root/handoff-css")
rm -rf "$tmp"
node -e '
const fs=require("fs"); const p=process.argv[1]; const j=JSON.parse(fs.readFileSync(p));
for (const k of Object.keys(j.exports)) if (k.startsWith("./presets/")) delete j.exports[k];
j.files=j.files.filter((f)=>!/^(presets|fixtures)(\/|$)/.test(f));
fs.writeFileSync(p, JSON.stringify(j,null,2)+"\n")' "$root/handoff-css/package.json"

for pkg in design-handoff-script design-system-handoff; do
  node -e '
const fs=require("fs"); const p=process.argv[1]; const j=JSON.parse(fs.readFileSync(p));
if (j.devDependencies?.["handoff-css"]) j.devDependencies["handoff-css"]="file:../../handoff-css";
fs.writeFileSync(p, JSON.stringify(j,null,2)+"\n")' "$root/handoff/$pkg/package.json"
  rm -f "$root/handoff/$pkg/package-lock.json"
  (cd "$root/handoff/$pkg" && npm install --no-audit --no-fund --silent)
done

version="$(node -p 'require("'"$root"'/handoff-css/package.json").version')"
node -e '
const fs=require("fs"); const [file, ps, cs, v]=process.argv.slice(1);
fs.writeFileSync(file, JSON.stringify({ handoff: { commit: ps }, "handoff-css": { commit: cs, version: v } }, null, 2) + "\n")' \
  "$root/sources.json" "$(git -C "$plugins" rev-parse "$plugins_sha")" "$(git -C "$css" rev-parse "$css_sha")" "$version"

node "$root/scripts/sync-skill.mjs"
echo "imported plugins $plugins_sha and handoff-css $css_sha ($version); run npm test"
