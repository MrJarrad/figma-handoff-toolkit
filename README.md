# Figma Agent Handoff Toolkit

A Figma-to-code toolkit that helps design teams build with AI using their own design system.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="images/handoff-4.png">
  <img src="images/handoff-4.webp" alt="A page for a chair, and the design system underneath it">
</picture>

A Figma link gives a coding agent a design to work from. The Toolkit adds the context it needs to build it: which parts of the design system to reuse, what the designer specified and where there’s still a decision to make.

Works with Claude Code and Cursor. [Get started](https://github.com/MrJarrad/figma-handoff-toolkit#getting-started)

- **Brief the agent from a layer link.** A live read of the layer and a design system export become one build brief, covering structure, tokens, copy and specs down to formatted notes and pinned measurements. For large layers, the Toolkit checks that every part of the read is present before the agent builds.
- **Bring the design system into code.** Generate CSS tokens, themes and style classes from Figma, or match Figma variables and components to what’s already in the codebase. The team approves those mappings once and later handoffs reuse them.
- **Resolve gaps in the design.** The agent raises open questions with suggested answers and records any assumptions it builds with. It looks for an existing token first. If the system needs a new colour, it can propose a full ramp and show the contrast in each mode.

  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="images/handoff-7.png">
    <img src="images/handoff-7.webp" alt="A brand colour opening into its full ramp, with the greys under it">
  </picture>

- **Carry motion through.** The agent reads keyframes through Figma’s MCP server and applies them to the corresponding elements. With approval, it can add a decision back to the Figma layer as a note.

  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="images/handoff-3.png">
    <img src="images/handoff-3.webp" alt="A switch beside the curve and the time that move it" width="480">
  </picture>

- **Check the build.** The Toolkit checks the CSS against the brief, flags generated tokens that have fallen out of step with the export, and reports where the implementation differs from Figma and why.

  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="images/handoff-6.png">
    <img src="images/handoff-6.webp" alt="Six components checked against their design, and the one that differs put right">
  </picture>

Built with Node.js, a Figma plugin and Figma’s MCP server. Open source under the MIT licence.

## What you'll do

1. Set up the toolkit in your project, once: install a Figma plugin, create an access token and connect Figma's MCP, which is how your agent talks to Figma.
2. Export your design system from Figma. Your agent turns it into CSS tokens.
3. Copy a link to a layer, give it to your agent, and review what it builds and anything it couldn't match.

A few terms used throughout. Your **design system export** is the file the plugin creates from your Figma variables and styles. A **live read** is your agent reading a layer directly through Figma's MCP. The **brief** is the description of the layer your agent builds from, covering every node, token, piece of copy, annotation and spec.

## Getting started

**1. Install the plugin in Figma.** Download this repo, then in Figma desktop open **Plugins**, **Development**, **Import plugin from manifest**, and choose `handoff/design-system-handoff/manifest.json`. It appears as "Design system handoff".

**2. Create an access token.** In Figma, open your avatar, then **Settings**, **Security**, **Personal access tokens**, and generate one with read access to File content, File versions, Library content and Library assets. Save it in a text file at `~/.config/figma/token`. Your agent reads it from there, so nothing needs write access.

**3. Connect Figma's MCP.** Connect Figma's own MCP server to your agent, following Figma's instructions for Claude Code or Cursor. Your agent uses it to read layers live through the `use_figma` tool. This connection is read-only.

**4. Set up your project.** Ask your agent to set up the toolkit, for example: *"Set up the Figma Agent Handoff Toolkit from github.com/MrJarrad/figma-handoff-toolkit in this project."* It installs the toolkit, adds its skill to your agent and copies in a starter config.

The starter config also expects a stylesheet at `src/styles.css`. If your project doesn't have one, create an empty file there or change `paths.handAuthored` in `handoff.config.mjs` to point to your own stylesheet. Without the file, the generator still builds, with no hand declarations and a warning in its report; add the file if you want hand overrides.

**5. Export your design system.** In Figma, run **Design system handoff** on your design system file and save the downloaded `.zip` in your project at `design/handoff/latest/design-system-handoff.zip`. If your variables are spread across several files, export each one.

**6. Ask for a build.** In Figma, right-click the block, layout or component you want to build and choose **Copy link to selection**. Then give the link to your agent, for example: *"Build this layer: (the link)."*

Your agent reads the layer live through the MCP, then builds the brief from your link, design system export and live read. Large layers are read in several pieces to work around Figma's limit on how much one run can return. Your agent handles this automatically.

If your agent's tool saves a large return to a file instead of showing it, the script reads that file as it is, so nothing has to be retyped. In a sandbox or cloud session where Node doesn't use the network proxy by default, set `NODE_USE_ENV_PROXY=1` (and `NODE_EXTRA_CA_CERTS` to the proxy's certificate file) before the run, or, as observed in a sandbox, the Figma calls fail with a 403 "Invalid token".

Before building, it checks that everything belongs together. If something doesn't match, such as a read from another file or a missing piece, it stops and tells you. Alongside the brief, it writes `.link-run` files containing its findings and questions, which the later checks also use.

Two findings can appear in the notes and the brief, and neither stops the run: "the file changed at … after the live read was made" and "is not the latest run on this file". They are normal when you edit Figma while working. Read the layer again, or export the design system again, if the layer or the system changed since; otherwise the brief stands.

The live read also captures the text of any Figma spec inside the layer, as well as specs elsewhere on the same page that mention the layer in their title or text. Specs inside the layer are included in the brief. Specs elsewhere on the page are listed in the notes beside it (`.link-run.md`), under "Specs that name this layer", for the agent to check they're relevant.

If the live read can't access a spec, it skips it and continues with the rest. A skipped spec on the same page won't appear in the notes; for a spec inside the layer, the brief marks its text as unavailable. The spec index below covers any spec you want the agent to read regardless.

**7. Build animated layers.** Figma links don't carry keyframes because Figma's API doesn't expose them. When a layer has keyframes, your agent reads them through Figma's MCP using its `get_motion_context` tool, uses the CSS `@keyframes` Figma provides, and builds each one on the element for the corresponding layer.

If Figma's motion and the design's transitions disagree, the agent builds the motion and lists the difference. A layer without keyframes has no keyframe animation, although its prototype transition from the brief still applies. If Figma's MCP isn't connected, the agent says so rather than guessing.

The steps are in the `handoff-to-code` skill (`references/motion.md`).

**8. Answer, then review.** Your agent asks about anything the design leaves open, such as a button state with no transition into it or placeholder copy. Each question comes with a suggested answer, so nothing has to wait on you. Until you answer, the agent builds using the suggestion and records it as an assumption.

When the build is complete, you get a table showing every place the code differs from the design, and why.

**9. Write notes back to Figma.** Some answers belong on the layer itself, such as motion or behaviour that no property can describe, or a note you've decided to add to the design.

With your agreement, the agent writes the note onto the layer through Figma's MCP, using a category already in your file, then reads it back to check it. It only adds to the layer's notes; it never replaces or removes an existing note, yours or anyone else's.

Apart from a new colour ramp you've approved, this is the only step that writes to your Figma file. If you'd rather add the note yourself, the agent gives you the text instead. The steps are in the skill (`references/write-back.md`).

## What's in the toolkit

The toolkit has ten parts, each with a specific job. Here's how they fit together.

| Part | What it does | Where it lives |
| --- | --- | --- |
| **Design System Handoff plugin** (runs in Figma) | Exports every variable, style, annotation and spec from your design system, including the CSS name of each. Figma only lets plugins read variables, so this is the one part you run yourself in Figma. | `handoff/design-system-handoff/` |
| **Brief code** | The code behind the link export. The script below runs it to write the brief, so there's nothing to install. | `handoff/design-handoff/` |
| **Link-run export script** | Combines a Figma link, design system export and live read to generate the brief (`.md` and `.json`), plus notes alongside it (`.link-run.md` and `.link-run.json`). | `handoff/design-handoff-script/` |
| **Live read** | Reads the layer through Figma's MCP, capturing annotations, pinned measurements, mixed line caps and spec text. Large layers are read in chunks to stay within Figma's return limit. It doesn't change anything in your file. | `handoff/design-handoff-script/live/read.js` |
| **handoff-css** | Turns the design system export into CSS: one custom property per variable, a theme file, one class per Figma style, and a report of every warning. | `handoff-css/` |
| **handoff-css checks** | `validate` checks that the export set is well-formed and in step. `conform` checks built CSS against the brief. `match` finds the closest existing code for each Figma variable and component. `vendor` adds a new export without overwriting the old one. `profile` writes down how your design system is built. `resolve` looks for an existing token for each value a build needs. `components` reads how your components are built and checks whether one you need already exists. `ramp` proposes a whole new colour ramp when nothing in the system is close. | `handoff-css/bin/handoff-css.mjs` |
| **handoff-to-code skill** | The agent's instructions: treat the export as the contract, build with tokens only, ask about anything the design leaves open, and return a table of every departure. It also ships as a Codex file (`handoff-css/skills/handoff-to-code/dist/codex/AGENTS.md`), but the installer doesn't place that file and it hasn't been run in Codex yet. | `skills/handoff-to-code/` |
| **Skill references** | Further instructions the skill loads when needed, covering motion, writing notes back, existing projects, reusing or adding a token, the export set, export shape and a worked example. | `skills/handoff-to-code/references/` |
| **Installers** | Put the skill into your project for Claude Code (`.claude/skills`), Cursor (`.cursor/skills`) and Codex (`.agents/skills`; not yet confirmed to load in Claude Code). Claude Code can also install it as a plugin from this repo. | `scripts/install-skill.mjs`, `.claude-plugin/` |
| **Starter config** | A complete `handoff.config.mjs` to copy into your project, with every key explained. | `starter/` |

`npm test` runs the toolkit's checks. CI also runs `skills:check` to keep the skill copies in step, along with the script's typecheck.

### What you can do with it

1. **Set up a project once.** Your agent installs the toolkit, skill and config ([Getting started](#getting-started)).
2. **Turn a design system into tokens.** Export from Figma, generate the stylesheets and check that the committed files stay in step with the export ([Your first design system export](#your-first-design-system-export)).
3. **Match an existing project.** Your agent proposes the closest code match for each variable and component, and you approve each one ([Your first design system export](#your-first-design-system-export)).
4. **Fill a gap in your system.** Your agent reuses a token you already have, or proposes a new colour ramp for you to approve ([When your design system is missing something](#when-your-design-system-is-missing-something)).
5. **Build a layer from a link.** The link, design system export and live read become a brief, a build using your tokens, and a table of every departure ([Getting started](#getting-started), steps 6 and 8).
6. **Build animated layers.** Keyframes are read through Figma's MCP and built on the corresponding elements ([Getting started](#getting-started), step 7).
7. **Answer the agent's questions.** Each question includes a suggestion and a status ([Answering the agent's questions](#answering-the-agents-questions)).
8. **Bring in specs.** Read them directly where Figma allows, or use a spec index where it doesn't ([Specs](#specs)).
9. **Write notes back to Figma.** Add notes only with your agreement, then read them back to check ([Getting started](#getting-started), step 9).
10. **Keep everything in step.** Run `validate` on each new export set, `conform` on the built CSS and the token check on every commit ([For agents](#for-agents)).
11. **Use Cursor instead of Claude Code.** The same exports, with a different install target ([Using Cursor](#using-cursor)).

## Who does what

**What you do**

1. Install the Design System Handoff plugin in Figma, once.
2. Create an access token for your agent, once.
3. Connect Figma's MCP server to your agent, once.
4. Export your design system from Figma whenever its variables or styles change.
5. Copy a link to the layer you want built and give it to your agent.
6. Answer the agent's questions in chat.
7. Review the build and anything the agent couldn't match.

**What your agent does**

1. Sets up the toolkit in your project.
2. Turns your design system export into CSS tokens.
3. Reads the layer from your link and again, live through Figma's MCP. It uses both to write a brief covering every node, token, piece of copy, annotation and spec.
4. Checks that the brief, notes alongside it and design system export belong together.
5. Asks about anything the design leaves open, then builds the layer using your tokens.
6. Reads the layer's keyframes through Figma's MCP and builds its animation.
7. Checks the CSS against the export and reports every difference.
8. Writes a note back onto the layer in Figma, but only when you've agreed.

## Two exports, two ways to make them

**Your design system** comes from the Design System Handoff plugin. Figma only lets plugins read variables and their modes, so you run this plugin yourself in Figma. It creates one file containing every variable, style, annotation and spec, along with the CSS name of each.

**A layer** comes from its link. You copy the link, and your agent builds the brief from three things: your access token, your design system export and a live read of the layer through Figma's MCP. You don't need to install a plugin for this.

Figma's API can't see annotation categories, formatted notes, pinned measurements or mixed line caps. The live read can, so changes to annotations don't require a new design system export. The live read also leaves your Figma file unchanged.

If the design system export is older than a change to your variables or styles, the notes alongside the brief flag this and ask for a fresh export.

## Your first design system export

The first export is where your tokens come from. What happens next depends on whether your project already has its own.

**A project with no tokens yet.** Save the export at `design/handoff/latest/design-system-handoff.zip`, the path read by the starter config, and ask your agent to generate your tokens.

It writes two stylesheets into `src/`: one containing a custom property for every variable, and another for your themes and breakpoints. It also creates a report listing every warning. If your export includes Figma styles, it writes a third stylesheet with one class for each style.

Your project imports these files but never edits them. Each time you export again, your agent regenerates them. A check fails whenever the committed files no longer match the export, so outdated tokens can't linger unnoticed.

**A project that already has tokens and components.** Your agent doesn't replace what you have. With the first brief, it compares every Figma variable and component with your existing code, then proposes the closest match for each.

Each proposal includes the evidence behind it (the name, value and how often your code uses it), along with a confidence level. Nothing is bound until you rule on it.

You keep a short ruling table in your project. Each row tells the agent to **use** your existing name, add the design's name as **new**, or **skip** it in this project. Your agent fills in its proposals for you to confirm, and every later brief reads the same table, so you only need to rule once.

If a name you've chosen later disappears from your code, the agent asks you about that one again.

## When your design system is missing something

Before it builds, your agent writes down how your design system is put together: its collections, how names are formed, its ramps and their steps, and what each mode means. It reads your system from that profile rather than assuming it works like any other.

When a layer needs a value your design system has no token for, your agent looks for one you already have before suggesting anything new. If a token is close but not the same, or the design asks for a name your system doesn't have, it asks you once, with a recommendation. Choosing a new name is always up to you. Until you answer, the build uses the raw value and records it as an assumption.

If no colour in your system is close, it proposes a whole ramp in your system's own steps, never a single colour, and shows you the contrast each semantic colour gets in each mode. Nothing is added to your Figma file until you say yes. After that, your agent writes the ramp into your file and reads it back. Export your design system again and the build uses the new tokens.

The steps are in the `handoff-to-code` skill (steps 2b and 3b, `references/reuse-or-add.md`).

## Using Cursor

Everything above works the same in Cursor. You make the same exports and access token, and you can give Cursor's agent the setup prompt from step 4.

Setup puts the skill in your project at `.cursor/skills/handoff-to-code`, where Cursor looks for project skills (the installer also writes `.claude/skills` and `.agents/skills`). If you'd rather install it yourself, run this command from the toolkit folder:

```sh
npm run install-skill -- <your project> --cursor
```

Run the command without `--cursor` and it installs the skill for Claude Code (`.claude/skills`) as well.

Cursor doesn't support the plugin install, so the plugin commands under [For agents](#for-agents) are for Claude Code only. In Cursor, run the install command again whenever you update the toolkit, so your project gets the latest version of the skill.

## Answering the agent's questions

Each brief ends with **Asks**, covering anything a build would otherwise have to guess. Your agent asks you about these in chat and keeps your answers in a small file that every new export reads.

Each ask has a status showing how the build handles it:

- **answered** means the build uses your answer.
- **waiting on Figma** means you're changing the design, and the agent gives you the note to add to the layer.
- **assumed** means nobody has answered yet, so the build uses the suggestion and records it.
- **open** means there's no answer or suggestion, so the build leaves it out and tells you.

## Specs

Specs written in Figma Spec come through the live read with their text, as described in step 6, so they need no additional setup.

For a spec the live read can't reach, keep its text in a Markdown file in your project and add it to a spec index. The index is a table of file key, spec node ID, spec name and file. Your agent reads the spec alongside the brief and flags any spec without an entry rather than guessing.

## For agents

Everything an agent needs is in `AGENTS.md` and the `handoff-to-code` skill in `skills/handoff-to-code/`.

The commands below are run from the toolkit folder:

```sh
npm run setup                                         # install dependencies
npm run install-skill -- <project>                    # skill into .claude/skills, .cursor/skills and .agents/skills
node handoff-css/bin/handoff-css.mjs --config <project>/handoff.config.mjs            # tokens
# the live read: pass handoff/design-handoff-script/live/read.js to Figma MCP use_figma as the code,
# with __NODE_ID__ replaced by the layer's node id (4227-16274 in a link is 4227:16274) and __CHUNK__ by 0;
# save what it returns, whole and unedited, as <live read .json> (or give the file your agent tool saved it to). Chunk 0 says how many chunks there are:
# run it again with __CHUNK__ 1, 2, … and save each as its own file
node handoff/design-handoff-script/bin/design-handoff.mjs "<link>" \
  --ds <design system .zip> [--ds <library .zip>] --live <live read .json> [--live <next chunk>] \
  [--answers <answers.json>] --out <folder>   # brief, plus <brief>.link-run.md and .link-run.json beside it
node handoff-css/bin/handoff-css.mjs validate <brief .zip> <design system .zip> [--spec-index <md>]   # reads the .link-run.json beside the brief
node handoff-css/bin/handoff-css.mjs conform --export <brief .json> --handoff <brief .md> \
  --tokens <tokens.css> --css <stylesheets…>                                          # check the build
node handoff-css/bin/handoff-css.mjs profile --export <design system .zip> --out <dir>   # system-profile.md and .json
node handoff-css/bin/handoff-css.mjs resolve --export <design system .zip> --need <needs.json> \
  [--rulings <md>] --out <dir>                    # reuse or ask, per need; exits 2 while a need is open
node handoff-css/bin/handoff-css.mjs components [--config <mjs>] --export <layer export .json> [--ds-export <design system export .json>] [--src <code paths>] [--out <dir>]   # component-profile.md and .json; --ds-export makes the total known; --src also compares each component with its code
node handoff-css/bin/handoff-css.mjs components --export <layer export .json> --need <needs.json> \
  [--rulings <md>]                                # reuse a component, add a property, or ask; exits 2 while a need is open
node handoff-css/bin/handoff-css.mjs bindings --export <layer export .json|.zip> --variable <name> [--ds-export <json>] [--config <mjs>] [--out <dir>]   # who binds this variable
node handoff-css/bin/handoff-css.mjs contrast --export <design system export .json> [--pairs <pairs.json>] [--brief <layer brief .json>]   # give at least one of --pairs/--brief; WCAG AA per mode; exits 1 on a fail
node handoff-css/bin/handoff-css.mjs ramp --export <design system .zip> --anchor <#hex> \
  [--for <semantic variable> --on <surface variable>] [--from-scratch] --out <dir>   # ramp-proposal.md and .json
node handoff-css/bin/handoff-css.mjs ramp --from-palette <name>=<#hex>…   # a brand palette's whole ramp system; writes nothing
```

Keyframes and notes written back to Figma go through Figma's MCP, not these commands. Figma's `get_motion_context` reads a layer's keyframes, and `use_figma` writes a note onto it (see `skills/handoff-to-code/references/motion.md` and `write-back.md`).

Claude Code can also install the skill as a plugin, since this repo is its own marketplace:

```sh
claude plugin marketplace add MrJarrad/figma-handoff-toolkit
claude plugin install handoff-toolkit@figma-agent-handoff-toolkit
```

The config starts from `starter/handoff.config.mjs`, where every key is required and explained. If your design system is spread across several files, list each file's export under `paths.input`. The exports are joined by variable key, so a token borrowed from a library stays a `var()`.

The export script's answers file and statuses are described in `handoff/design-handoff-script/README.md`. Every generator rule is documented in `handoff-css/docs/POLICIES.md`.

## Contributing

Issues and pull requests are welcome. Please describe the Figma setup you used and what you asked your agent to do. Attach the export too, if you can share it.

## Licence

MIT, see `LICENSE`.
