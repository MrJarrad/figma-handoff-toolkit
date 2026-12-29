# design-handoff-script

**This is how Design handoff exports are made.** The Design handoff plugin's own export in
Figma is superseded; the plugin stays in the repo, because its code is what this script runs.

The Design handoff export, run from a Figma link instead of from the plugin. It writes the same
pair the plugin downloads: a `.md` brief and a `.json` companion, schema v13 (v14 when the
selection holds a spec or a code layer, v15 with an image or video fill, v16 with a measurement).

It does not re-implement the export. It runs the Design handoff plugin's own export code
(`../design-handoff/code.js`) against the Figma REST API, so every change to the plugin reaches
the script with no extra work. The variables still come from the **Design System Handoff**
plugin: Figma only lets Enterprise plans read variables over its API (checked 30 Oct 2026: this
account's token gets 403, "requires the file_variables:read scope"), so that plugin's export is
passed to the script with `--ds`.

**A layer that binds no variables needs no `--ds`**: its values are plain numbers, so the link,
the live read and the project's own code are enough. Leave `--ds` out and the run goes ahead; if the
layer turns out to bind any variable, it stops and says how many, and `--ds` is needed after all.

Everything that belongs to the layer comes from the layer itself. What REST cannot read —
annotations in full (category, markdown, pinned properties), line caps that differ along a vector,
Dev Mode measurements, a section's corner radius, the order of each instance's properties and the order of each layer's bound variables — comes
from a **live read**: `live/read.js`, run by the agent through Figma MCP `use_figma`, the same Plugin
API the plugin reads. So an annotation edit needs no new Design System Handoff export (decision
`2026-11-02-link-handoff-parity`). The only setup beyond the plugin's is connecting Figma's MCP.

## One-time setup

1. **Node 22 or later.** Check with `node --version` in Terminal.
2. **A Figma personal access token** — a password the script uses to read your files.
   - In Figma, click your avatar (top left) → **Settings** → **Security** → **Personal access tokens** → **Generate new token**.
   - Name it `design-handoff`. Under scopes, give **read** access to **File content**, **File versions**, **Library content** and **Library assets**. Nothing needs write access.
   - Copy the token (Figma shows it once).
3. **Save the token where the script looks for it.** In Terminal:
   ```
   mkdir -p ~/.config/figma && pbpaste > ~/.config/figma/token && chmod 600 ~/.config/figma/token
   ```
   (`pbpaste` writes what you just copied.) The script reads it from there every time. To use a
   different token for one run, set `FIGMA_TOKEN` instead.

## Each export

1. When the design system's variables or styles have changed, run the **Design System Handoff**
   plugin in Figma as today and keep its download (the `.zip` is fine as it is). The findings say
   when it is out of date. Annotations do not need it.
2. In Figma, select the layer (a block, layout or component) → right-click → **Copy link to selection**.
3. **The live read.** The agent passes `live/read.js` to Figma MCP `use_figma` as the code, with
   `__NODE_ID__` replaced by the layer's node id (`node-id=4227-16274` in the link is `4227:16274`)
   and `__CHUNK__` by `0`, and saves what it returns as a `.json` file, whole and unedited. Where the agent's
   tool already saved the return to a file (Claude Code does for a large one), `--live` takes that file as it
   is: content blocks, a `result` field or a JSON string are unwrapped, so nothing is retyped, and the checksum
   still guards the content. It changes
   nothing in the file. `use_figma` returns at most about 48,000 bytes from one run, and a big layer's
   read is more than that, so the read comes in chunks that each fit: chunk `0` says how many there are
   (`chunk.count`), and the agent runs the same code again with `__CHUNK__` set to `1`, `2`, … and
   saves each return as its own file. A small layer is one chunk. Each run reads the whole layer again,
   so every chunk carries a checksum of the whole read. The return carries a `checksum` of its content, so a
   file copied wrongly is refused with the mismatch named (a missing checksum, from an older read, is
   accepted). The read also covers the hidden children of instances, which Figma MCP otherwise leaves out and
   the plugin's brief includes. Measured through `use_figma` on 7 Nov 2026: Overlay (1,179 layers) was read
   in about 6 s; its read came to 116,822 bytes in one piece and comes now as 2 chunks of 46,972 and 28,212
   bytes. The 404 section (823 layers) came to 66,016 bytes in one piece and is now one chunk of 33,158 bytes.
   `__CHUNK__` must be replaced by a whole number from 0; anything else is refused.
4. In Terminal, from the `toolkit` folder:
   ```
   node handoff/design-handoff-script/bin/design-handoff.mjs "<the link>" --ds <path to the Design System Handoff .zip> --live <the live read .json> --out <folder>
   ```
   Give `--live` once for each chunk file. A missing `--live`, a live read of another file or layer, a
   missing, repeated or altered chunk, or chunks from different reads of the layer, is refused before anything is read.
   It writes `design-handoff-<file>-<page>-<layer>-<date-time>.md` and `.json` into the folder,
   named the way the plugin names them, and exactly the plugin's: nothing is added to them. The
   script's own notes (the findings, sources and asks below) are in two files beside them,
   `….link-run.md` and `….link-run.json`. `handoff-css validate` finds the `.link-run.json` next to the
   brief by itself.

If the layer uses variables from another file (a library), add that library's Design System
Handoff export too: `--ds <this file's export> --ds <the library's export>`.

**Values not bound to a variable**: `….link-run.json` lists every one as `unboundValues` — one
row per layer and property, `{ nodeId, node, kind, property, value }`, `kind` one of `colour`
(`#RRGGBBAA`, paint opacity folded in), `spacing`, `size`, `radius`, `border` (stroke weight) or `type`
(`fontSize`, `lineHeight`, `letterSpacing`, `fontWeight`; numbers in px) — and `….link-run.md` prints them as a table.
`handoff-css match --export <brief .json> --src <the project's CSS>` matches each to the closest of the
project's own tokens. Spacing, size, radius, stroke and colour come from the plugin's own ⚠ warnings (so
a layer inside a library instance is not listed, as in the plugin); type comes from each text layer's
own style, which the plugin does not warn on.

**The brief opens its Design Summary with `### Component Properties`** (schema v17): every
property the Figma properties panel shows for a component or component set in the layer — its own, then those of each
nested instance it exposes (`isExposedInstance`), with the value the block ships, the nested component's own default,
the options of a variant, and a proposed Props-by-default build class and "follows through to the CMS?". The same rows are
`componentProperties[]` in the `.json`; handoff-css `validate` refuses a table that leaves out a property the tree has.
A row the export cannot class from the property alone (a boolean, a variant or a swap that is no state, breakpoint or
spacer) is marked `(open)` and is an ask, `PROPERTY_CLASS_OPEN`, with the proposal as its suggestion.

**Placed instances** (schema v18): where a component is placed in the layer (outside any component definition), the
`.json` lists every setting of every placed instance, at any depth, in `placedInstances[]`: the value here and the value
the component ships at the same place (for a nested instance, the same place inside the outermost placed instance's main
component; for the outermost one, the component's own default), and whether the layout changed it. The brief's
`### Placed Instances` section lists only the changes and says every other setting uses the component's own, with one line per
component for placements that change nothing. A different component in that place is `swappedHere`; a component this file
cannot read (a library) gives no block value and is counted, not guessed.

**The link-run notes file ends with `## Asks`**: the questions a build would otherwise have to guess,
one per gap, each with a suggested answer from the design system or the motion law where one exists.
The checks are deterministic: a button state nothing transitions into, an enter with no exit (read on
the destination variant), an exit not 2–4× faster than its enter, a transition off the motion tokens,
placeholder copy on an instance (a text property's default inside its own component is not asked), and
a colour or radius bound to no variable. Each names its likely outcome — `figma-update`, `code-side` or
`accept-suggestion`. Asks never stop a run: until one is answered, a build uses its suggestion and records
it as an assumption (decision `2026-10-30-export-asks-never-block`). The command prints how many there are.

**Answers flow back through a ledger.** The agent asks each one in chat and records
what the person says in a small JSON file, keyed by the ask's key, then passes it on every export:
```
node handoff/design-handoff-script/bin/design-handoff.mjs "<link>" --ds <export> --live <live read> --answers answers.json --out <folder>
```
```json
{ "schema": "design-handoff-answers", "answers": {
  "MOTION_STATE_NO_TRANSITION:326:3200:state=focused": { "outcome": "accept-suggestion" },
  "PLACEHOLDER_COPY:ActionButton:label": { "outcome": "code-side", "answer": "the project title from the CMS" },
  "VALUE_UNBOUND:4227:16300:fill": { "outcome": "figma-update", "answer": "--color-text-primary" } } }
```
Each `## Asks` line then carries a status that says what a build does now: **answered** (a build
uses the answer; an accepted suggestion is the suggestion itself), **waiting on Figma** (the person
changes Figma, and the line gives the note to add on the layer; until a fresh export no longer raises
it, a build uses the answer as a recorded assumption), **assumed** (no answer yet; a build uses the
suggestion) or **open** (no answer, no suggestion; a build guesses nothing and reports it). An answer
whose ask a fresh export no longer raises is listed under **Closed since the answers** (resolved in
Figma, or no longer asked), to drop from the ledger. The command prints one line of counts. The script
never writes the ledger, and a bad one (unknown outcome, a code-side or Figma answer with no words)
stops before any Figma call, naming the key. The script reads Figma over REST, which cannot write
annotations, so a `figma-update` note is the person's to add.

**When a brief is out of date** — made from another Design System Handoff run than the one you
have (handoff-css `validate` says `STALE_PAIR` and prints this command) — bring it up to date
instead of exporting it again by hand:
```
node handoff/design-handoff-script/bin/design-handoff.mjs --regenerate <the brief .json or .zip> --ds <the export> --live <a fresh live read of its layer> --out <folder>
```
It exports the brief's own layer again against the export given, and writes nothing when the brief
already matches it. A brief made by the plugin (not this script) does not record its file: add the
file's link after the brief.

**When the Design System Handoff export itself is behind the file**, the script ends with one line —
`Needed: run the Design System Handoff plugin on <file>, then run this again with its export` — the
only step a person has to take. It says so when the findings below show the export is behind: a newer
run on the file, a style changed since, or a variable of this file's that the export does not have.

Options: `--file-version <id>` reads a saved version instead of the live file (ids from Figma's
version history); `--no-screenshots` skips the screenshots; `--state <file>` keeps the change baseline
at that path instead; `--record <file>` is for testing.

**Media.** When the layer holds an image or video fill, the export is schema v15 and lists
each one: the JSON's `media[]` and the brief's `## Media` give the layer, its path, the scale mode,
crop, tile scale and rotation, its size on screen and the full image hash. It never downloads a file
and carries no alt text. Video has no hash: Figma's API gives none for it.

## What stays the same as the plugin, and what does not

- **Change tracking.** The plugin keeps its last export inside the Figma file; the script cannot
  write to the file, so it keeps its own copy beside the briefs, in `<out>/.design-handoff-state/<file key>.json`.
  The copy travels with the folder (commit it with the briefs), so a fresh session that has the folder reports
  the same changes the plugin would. Give the same `--out` folder each run. A copy an earlier version left in
  `~/.config/figma/design-handoff/<file key>.json` is read when the folder has none. The first export of a block
  says "No prior export for this subject", and the export counter starts at 1. The file is large (about the size of
  the brief's JSON) and is rewritten each run; an `out/` folder that git ignores loses it. A copy that cannot be read
  stops the run with its path; delete it to start fresh.
- **Links** carry the real file key, and so do the plugin's: its manifest sets `enablePrivatePluginApi`, which lets a plugin imported from its manifest read the key. An install where Figma gives no key still writes `FILEKEY`. A plugin with that setting cannot be published to the Figma Community; it is imported from its manifest (or published privately to an organisation).
- **Annotations** come in full — category (Interaction, Development…), markdown and pinned
  properties — from the live read, joined by layer id while each label matches REST's. An annotation
  edited between the live read and the run keeps its label only, and the findings say to read again.
- **Mixed stroke caps, measurements, section radius and instance property order** also come from the
  live read; REST gives one cap per layer, no measurements, no section radius, and its own property order.
- **Specs.** Spec text comes in the version 3 live read, since the plugin and the API cannot read it:
  `live/read.js` reads each spec through Figma's spec reader (page by page, in segments that can span
  chunks), and the brief prints the text. Without it (an older live read, or a runtime with no spec
  reader) the export lists each spec and points at its spec index entry, with the file key.
- **The design system's state hash** is the one in the Design System Handoff export. The script
  cannot read the live variables, so it tells that export is out of date from what it can read —
  the file's record of its latest run, styles, annotations and the variables bound in the layer — and
  a variable whose value alone changed goes unseen until Design System Handoff runs again.

## Findings

The brief and its JSON are exactly the plugin's. The link run's own notes are in `….link-run.md`
(**Link-run findings**, **Sources**, **Asks**) and `….link-run.json` (`linkRun`, tied to the brief by its
content hash; schema `handoff-css/schema/link-run`). A brief made before this has the same notes after
the plugin's sections and as a `linkRun` key, and still validates and regenerates. The notes say, in
plain words:

- **A style used here is not published**, or **has changed since it was last published** (field,
  published value, current value) — publish it. "Published" values are read from the first saved
  version after the publish time, so an edit saved inside that same minute is not seen.
- **A style differs from the Design System Handoff export** — run Design System Handoff again.
- **The Design System Handoff export given is not the latest run on this file** — use the newer one.
- **The live read is out of date** (`LIVE_READ_STALE`) — run `live/read.js` again, then this. Three checks raise it:
  an annotation's label differs from REST's; a layer's property names or bound-variable names differ from
  REST's (their order differs by design and is not a change); and the file changed (REST `lastModified`)
  more than a minute after the live read's `readAt`. The Plugin API has no file version to compare
  (probed 7 Nov 2026), so the time is the file-level signal. Two gaps remain. With a `--file-version`
  pinned older than the live read, an edit between the pin and the read is not seen. And an edit to a note's
  markdown, category or pinned properties with its label unchanged, or to measurements or line caps, is
  seen only through the file time.
- **A variable is in none of the exports given** — add its library's export with another `--ds`.
- **A component or style comes from a library that cannot be found** (deleted, unpublished, or not
  shared with your token; Figma shows such layers as "missing library", e.g. after pasting from
  another file) — or a library file the token cannot open.

Two findings, "the file changed at … after the live read was made" and "is not the latest run on this file",
appear in the notes and the brief's findings. They do not stop the run. The notes say what may have moved; run the live read again, or export the design system again,
when the layer or the system was edited since, and run the script again. Otherwise the brief stands.

**Sources** lists this file and each library the layer uses, with what is used from each and which
Design System Handoff export covers its variables. Figma's API has no list of the libraries a file
has enabled, so the list is built from what the layer actually uses. Libraries are found by key
(component, set and style keys over REST); variables from a library are joined by the key in their
id. No real multi-file setup has been exported yet, so that path is tested on a synthetic file only.

## How it works

`src/export.mjs` reads the node (and the path down to it) over REST, builds plugin-API-shaped
nodes from it (`src/scene.mjs`) with the live read's layer data (`src/live.mjs`), and runs the plugin's code with a stand-in `figma` object
(`src/host.mjs`, `src/engine.mjs`). Whatever that code asks for and the script has not read yet —
main components, the layers behind instance children, prototype destinations, screenshots — is
fetched, and the export runs again, until a run asks for nothing new (usually 2–3 runs, a few
seconds each). Requests are batched and wait out Figma's rate limit (HTTP 429).

## Checking parity with the plugin

Making exports from the script instead of the plugin rests on the two exports matching: nothing
unexplained, and nothing the script cannot read. To re-check a plugin export against a script export
of the same layer:
```
node handoff/design-handoff-script/bin/parity.mjs <plugin export .zip> <script export .json> [<recording .json>]
```
The recording is the script's `--record <file>` of the same run; it gives each grid's own column and
row gaps, so a grid gap the plugin export read differently is checked against them (without it, such
a difference is unexplained).
It prints one row per reason the two differ (plugin export predates a fix, by design, key order
only; nothing is excused for annotations, caps or section radius, which come from the live read) and lists anything no rule explains; it exits 1 when
something is unexplained. `test/parity.test.mjs` runs it on Navigation and Overlay.

## Tests

`npm test` (offline): recorded REST reads of the Navigation and Overlay blocks are run through the
script and held against the plugin's own 29 Oct exports of the same blocks. `npm run typecheck`.

**Schema.** handoff-css is the one schema source: it is a dev dependency pinned to a tag, and
`test/schema.test.mjs` (here) and `design-system-handoff/test/annotations.test.mjs` hold what the
plugins write against handoff-css's schema for the `schemaVersion` they declare. A field added
without a version bump fails them, so a new export version is published in handoff-css (new tag,
then the pin here moves) before the plugin writes it.

In a cloud session, live runs need Node to use the proxy:
`NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt` (any token value works there).
