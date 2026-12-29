# handoff — local dev plugins

`design-handoff/` and `design-system-handoff/` are the two Figma handoff plugins, built
from `src/code.ts` and imported into Figma as **development** plugins.

`design-handoff-script/` runs the Design handoff export from a Figma link, without opening
Figma: it runs `design-handoff/code.js` against the Figma REST API, with variables from a Design
System Handoff export. Setup and use: `design-handoff-script/README.md`.

## Design handoff exports come from the script

The link-run script is the way to make a Design handoff export. What that means:

- **Design handoff:** copy the layer's link in Figma and run the script with the latest Design
  System Handoff export (`design-handoff-script/README.md`). Its export is the plugin's export, plus
  real file-key links and the link-run findings.
- **Design System Handoff stays a plugin**, run in Figma as today. The script needs its export: it
  carries the variables (REST cannot read them on this plan), each annotation's category, markdown
  and pinned properties, and mixed stroke caps (REST cannot read those either).

What it does not mean:

- **The Design handoff plugin is not removed.** Its Figma export is superseded, not deleted:
  `design-handoff/code.js` is the export code the script runs, and the plugin stays importable for
  parity checks (`design-handoff-script/bin/parity.mjs`). Removing it is a separate call.
- **Nothing about the export changes.** Same schema, sections and content hash as the plugin.

## Why these exist

Imported as development plugins, a change to the handoff logic ships with a rebuild and a
re-run in Figma, with no publish step.

## Building

```
cd handoff/design-handoff && npm install && npm run build
cd handoff/design-system-handoff && npm install && npm run build
```

Each `npm run build` produces `code.js` next to that plugin's `manifest.json`.
`npm run typecheck` runs `tsc --noEmit` against `src/code.ts`.

## Importing into Figma

1. Open Figma desktop → **Plugins → Development → Import plugin from manifest…**
2. Point it at:
   - `handoff/design-handoff/manifest.json` (plugin id `dc3ab240-0835-4446-958a-66d242c837b3`)
   - `handoff/design-system-handoff/manifest.json` (plugin id `b363c2e7-ed4d-4d76-bee7-c1b3d871fb5b`)
3. The plugins appear under **Plugins → Development** by their plain names:
   "Design handoff" and "Design system handoff".

After changing the `manifest.json` (e.g., updating `id` or `relaunchButtons`), 
remove the old plugin from Figma and re-import using the updated manifest.

Re-run `npm run build` after any `src/code.ts` change and re-run the plugin from
the Development menu — Figma dev plugins re-read `code.js` on each run, no
re-import needed.

## `ui.html` styling

Dev plugins don't get Figma's PropsKit web components (`<fig-button>` etc.) that
the library "generative plugin" runtime injects — only `--figma-color-*` CSS
variables, and only once `manifest.json` sets `"themeColors": true`. Both
`ui.html` files use plain `<button class="btn btn-primary|btn-secondary">`
elements with hand-written CSS reproducing the PropsKit button look, instead of
`<fig-button>`.

- `ui.html` changes: just re-run the plugin from **Plugins → Development** —
  Figma reloads `ui.html` on next run, no re-import needed.
- `manifest.json` changes (this round added `"themeColors": true`): remove the
  dev plugin from Figma and re-import from the updated manifest — manifest
  changes require a re-import, unlike `ui.html`/`code.js`.

## Specs and code layers (schema v14 / v18)

- **Specs** (`SPEC_BLOCK`, Figma Specs): the markdown is read with `figma.spec.getContent({ specNodeId })` and exported as `specs[]` (`{ id, name, markdown | null }`) in the JSON companion, plus a `## Specs` section in the brief. Design handoff picks up specs that are selected or sit inside the selection; Design system handoff sweeps every page. `figma.spec` is not part of the public Plugin API: it is absent from `@figma/plugin-typings` (1.142.0), no manifest permission or Proposed API enables it, and Figma documents it only for the Figma MCP `use_figma` runtime. It is feature-detected; without it a spec is listed with `markdown: null` and `markdownUnavailable: 'api-absent'` (or `'error: <message>'` when the call throws), and the brief points at the spec index entry for that node id and file name (the file key only when Figma provides it; `figma.fileKey` is undefined outside private plugins). When it exists, every page of a long spec is read (`hasMore` / `offset`).
- **Code layers and any other node kind outside the known design types** are never read as design. They are listed as `builtReference[]` (`{ id, name, type }`) and under `## Built reference`. Chosen over omitting them so the export doesn't silently lose them.
- **Versioning:** Design handoff moves 13 → 14 and Design system handoff 17 → 18 only when an export holds a spec or built-reference node. Every other export is unchanged, version included.
- Tests: `design-handoff/test/specs-and-built-reference.test.mjs` (runs against both plugins' twin helpers).
