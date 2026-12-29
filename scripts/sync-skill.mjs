#!/usr/bin/env node
// The agent skill this toolkit ships, `skills/handoff-to-code/`, is built by handoff-css from one
// canonical SKILL.md (handoff-css/scripts/build-skill-adapters.mjs). The host-neutral output
// (`dist/standalone/SKILL.md`) is the one both Claude Code and Cursor read, with the references
// beside it. This copies it here; `--check` exits 1 when the copy has drifted from handoff-css.
//
//   node scripts/sync-skill.mjs          # write skills/handoff-to-code/
//   node scripts/sync-skill.mjs --check  # exit 1 if it would change
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'handoff-css', 'skills', 'handoff-to-code')
const target = path.join(root, 'skills', 'handoff-to-code')

/** Every file the skill folder should hold, as { relative path: contents }. */
export function expectedSkill() {
  const files = { 'SKILL.md': readFileSync(path.join(source, 'dist', 'standalone', 'SKILL.md'), 'utf8') }
  for (const name of readdirSync(path.join(source, 'references')).sort()) {
    files[path.join('references', name)] = readFileSync(path.join(source, 'references', name), 'utf8')
  }
  return files
}

/** What is in skills/handoff-to-code now. */
export function currentSkill() {
  const files = {}
  if (!existsSync(target)) return files
  for (const entry of readdirSync(target, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const abs = path.join(entry.parentPath ?? entry.path, entry.name)
    files[path.relative(target, abs)] = readFileSync(abs, 'utf8')
  }
  return files
}

export function drift() {
  const want = expectedSkill(), have = currentSkill()
  return [...new Set([...Object.keys(want), ...Object.keys(have)])].sort().filter((file) => want[file] !== have[file])
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const files = drift()
    if (files.length) {
      process.stderr.write('skills/handoff-to-code differs from handoff-css: ' + files.join(', ') + ' — run npm run skills:sync\n')
      process.exit(1)
    }
    process.stdout.write('skills/handoff-to-code matches handoff-css\n')
  } else {
    rmSync(target, { recursive: true, force: true })
    for (const [file, text] of Object.entries(expectedSkill())) {
      mkdirSync(path.dirname(path.join(target, file)), { recursive: true })
      writeFileSync(path.join(target, file), text)
    }
    process.stdout.write('wrote skills/handoff-to-code\n')
  }
}
