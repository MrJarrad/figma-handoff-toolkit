# Agent guide — figma-agent-handoff-toolkit

This repo turns a Figma file into code an agent can build accurately. Read `README.md` for the
whole path; this file is what an agent needs before touching anything.

## Building from a handoff export

Load the `handoff-to-code` skill (`skills/handoff-to-code/SKILL.md`) whenever a Design Handoff
export is involved: a `design-handoff-*.md` / `.json` brief, a `*-design-system-handoff.json`, or a
`.zip` of either. The export is the contract. Every node, token, copy string and annotation in it is
built; nothing is read off Figma pixels; every departure is a row in the deviation table the skill
defines.

Before mapping tokens, the skill has you write down how the design system is built with `profile`
(step 2b). A binding with no token name, or a value the brief does not bind, is a need: reuse a token
the system already has with `resolve`, and add a colour ramp with `ramp` only when no colour fits (step 3b,
`skills/handoff-to-code/references/reuse-or-add.md`). A new name, and any write into Figma, wait for
the person's yes.

## Setting up a project

When the person asks you to set up the toolkit in their project:

1. Clone this repo somewhere outside the project (or use the copy you are in) and run `npm run setup`.
2. Run `npm run install-skill -- <project>` so the project carries the `handoff-to-code` skill.
3. Copy `starter/handoff.config.mjs` to the project root as `handoff.config.mjs`. Point `paths.input` at
   the Design System Handoff export(s) the person saves in `design/handoff/`, and change the collection
   names, breakpoints and output paths to match their file and codebase.
   Create `paths.handAuthored` (`src/styles.css` in the starter) as an empty file if you want hand overrides. If it doesn't exist, the generator builds with no hand declarations and says so with a warning in its report.
4. Add `tokens` and `tokens:check` scripts to the project that run the generator with and without `--check`.
5. Check the person has a Figma access token at `~/.config/figma/token` (or `FIGMA_TOKEN`). Never ask
   them to paste it into chat.
6. Check Figma's MCP server is connected to you (you need its `use_figma` tool). If it is not, ask the
   person to connect it; an export cannot run without the live read.

## What the live read and the MCP add

- **Spec text.** The live read (version 3) carries the text of Figma Specs inside the layer and of
  same-page specs that name it. The brief holds the first; the second is in `….link-run.md` under
  "Specs that name this layer". Read both with the brief. A spec the runtime cannot read is skipped (the rest still travel); never guess its text, and use the spec index where one exists.
- **Keyframes.** A link has none. For a layer that has keyframes, call Figma MCP's `get_motion_context`
  (recursive) and follow `skills/handoff-to-code/references/motion.md`: use the CSS it returns, merge by node id,
  a layer with no keyframes has no keyframe animation (its prototype transition from the brief still applies), motion's value wins over the design's with a deviation row.
- **Notes back.** Write a note onto the layer with `use_figma` only after the person has agreed, and follow
  `skills/handoff-to-code/references/write-back.md`: on the outermost instance, one of `label` or
  `labelMarkdown`, add never replace, read it back identical.

## Commands

| Job | Command |
| --- | --- |
| Install dependencies | `npm run setup` |
| Read the layer live | Pass `handoff/design-handoff-script/live/read.js` to Figma MCP `use_figma` as the code, `__NODE_ID__` replaced by the layer's node id (`node-id=4227-16274` is `4227:16274`) and `__CHUNK__` by `0`. Save what it returns whole, unedited, as a `.json` file. It reads only. Figma MCP returns at most about 48,000 bytes from one run, so a big layer comes in chunks: chunk 0 says how many there are (`chunk.count`); run it again with `__CHUNK__` 1, 2, … and save each as its own file. Give `--live` once for each. A chunk missing, repeated, altered or from a different read is refused. |
| Make a Design Handoff export from a Figma link | `node handoff/design-handoff-script/bin/design-handoff.mjs "<link>" --ds <design-system export .zip> --live <live read .json> [--live <next chunk>] --out <folder>` (refused without `--live`). It writes the brief (`.md` and `.json`) and, beside it, `….link-run.md` and `….link-run.json` |
| Read keyframes | Figma MCP `get_motion_context` on the layer, `recursive: true` (no script here) |
| Write a note back | Figma MCP `use_figma`, after the person agrees (no script here) |
| Check an export set | `node handoff-css/bin/handoff-css.mjs validate <brief .zip> <design-system export .zip>`; it reads the `.link-run.json` beside the brief, so keep the files together |
| Generate tokens | `node handoff-css/bin/handoff-css.mjs --config handoff.config.mjs` |
| Check built CSS against the export | `node handoff-css/bin/handoff-css.mjs conform …` |
| Profile the design system | `node handoff-css/bin/handoff-css.mjs profile --export <design-system export .zip> --out <folder>` writes `system-profile.md` and `system-profile.json`. `--check` writes nothing and exits 1 when the export has moved on |
| Find an existing token for a need | `node handoff-css/bin/handoff-css.mjs resolve --export <design-system export .zip> --need <needs.json> [--rulings <md>] --out <folder>` writes `resolve-report.md` and `resolve-report.json`, one verdict per need. Exit 2 means a need is open: a question for the person, not a failure |
| Profile the components | `node handoff-css/bin/handoff-css.mjs components --export <layer export .json>… [--src <code paths…>] [--config <mjs>] --out <folder>` writes `component-profile.md` and `component-profile.json`: the components the layers use, how they are named, the properties they share. `--check` writes nothing and exits 1 when the profile is out of date. A layer export lists only the components its layers use, so the profile counts "of an unknown total"; add `--ds-export <design system export .json>…` (a Design System Handoff export of schema 20 or newer, which lists every component its file defines) and it counts "N of M defined in the library are placed", names the ones no layer placed, and counts a component placed from another library as outside the total. Add `--need <needs.json> [--rulings <md>]` to get one verdict per component need (`REUSE`, `REUSE_WITH_PROP`, `PROP_GAP`, `SIBLING`, `COMPOSE`, `NEW_COMPONENT`). Exit 2 means a need is open: a question for the person, not a failure; `--json` prints the report. `--src` also reads each React component from code and writes `component-code-compare.md` and `.json`: per design component, its code match (names equal once case and separators are set aside) and which properties code lacks. `--ds-export` alone (no `--export`) writes the inventory itself, none counted as placed |
| Find what binds a variable | `node handoff-css/bin/handoff-css.mjs bindings --export <layer export .json|.zip>… --variable <name> [--ds-export <json>] [--config <mjs>] [--out <folder>]` writes a map of every component and instance that binds the variable, with the layer's frame images when the brief embeds them; without `--out` it prints and extracts no images; `--css-name <--name>` can stand in for `--variable` |
| Check colour contrast | `node handoff-css/bin/handoff-css.mjs contrast --export <design-system export .json> [--pairs <pairs.json>] [--brief <layer brief .json>] [--json]` (give at least one of `--pairs` or `--brief`; the export may be `.json`, `.json.gz` or `.zip`) grades each foreground/background pair per mode against WCAG AA; exits 1 when one fails |
| Check built CSS for drift | `conform … --bindings <bindings .json> [--drift-only]` adds component token drift, and a raw colour literal beside a token, to the conform findings |
| Propose a new colour ramp | `node handoff-css/bin/handoff-css.mjs ramp --export <design-system export .zip> --anchor <#hex>[@step] [--for <semantic variable> --on <surface variable>] [--from-scratch] --out <folder>` writes `ramp-proposal.md` and `ramp-proposal.json` (a patch) and nothing into Figma. `--for` and `--on` take full variable names from `system-profile.json` With no system, `ramp --from-palette <name>=<#hex>… [--feedback-tolerance <degrees>] [--no-add-feedback] [--pin-end] [--json]` lists the ramps a brand palette needs, writing nothing. |
| Toolkit checks | `npm test` and `npm run skills:check` |

## Layout

| Folder | What it is |
| --- | --- |
| `handoff/` | The Design System Handoff Figma plugin, the link-run export script and the export code it runs |
| `handoff-css/` | The generator and checker |
| `skills/handoff-to-code/` | The agent skill, built by handoff-css (`npm run skills:sync`) |
| `starter/` | A config to copy into a project |

`handoff/` and `handoff-css/` are copied in at the commits `sources.json` records
(`scripts/import-sources.sh`). Change them at their source and re-import; `npm run sources:check` says whether they lag, and `npm run sources:sync` re-imports and runs the checks (maintainers only: set `HANDOFF_CSS_URL` and `HANDOFF_PLUGINS_URL` to the two source repos first); an edit made here is
lost on the next import.
