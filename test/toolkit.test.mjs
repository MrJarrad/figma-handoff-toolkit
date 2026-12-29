// The toolkit's own checks: the pieces a friend relies on on day one. Each test reads the real files
// in this repo; outputs go to temp folders, never into the tree.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { drift } from '../scripts/sync-skill.mjs'
import { installSkill } from '../scripts/install-skill.mjs'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const at = (...p) => path.join(root, ...p)
const json = (...p) => JSON.parse(readFileSync(at(...p), 'utf8'))

test('the shipped skill is exactly what handoff-css builds for any host', () => {
  assert.deepEqual(drift(), [])
})

test('the skill folder is a valid Agent Skill: its name is its folder', () => {
  const skill = readFileSync(at('skills', 'handoff-to-code', 'SKILL.md'), 'utf8')
  assert.match(skill, /^---\nname: handoff-to-code\n/)
  for (const ref of new Set(skill.match(/references\/[a-z0-9-]+\.md/g))) assert.ok(existsSync(at('skills', 'handoff-to-code', ref)), ref)
})

test('opening this repo in Claude Code or Cursor finds the same skill', () => {
  const skill = realpathSync(at('skills', 'handoff-to-code', 'SKILL.md'))
  assert.equal(realpathSync(at('.claude', 'skills', 'handoff-to-code', 'SKILL.md')), skill)
  assert.equal(realpathSync(at('.agents', 'skills', 'handoff-to-code', 'SKILL.md')), skill)
})

test('the repo is its own Claude Code marketplace, offering the plugin it holds', () => {
  const plugin = json('.claude-plugin', 'plugin.json')
  const market = json('.claude-plugin', 'marketplace.json')
  assert.deepEqual(market.plugins.map((p) => [p.name, p.source]), [[plugin.name, './']])
})

test('install-skill puts the skill where Claude Code, Cursor and Codex read project skills', () => {
  const project = mkdtempSync(path.join(tmpdir(), 'project-'))
  const written = installSkill(project)
  assert.deepEqual(written.map((p) => path.relative(project, p)), [path.join('.claude', 'skills', 'handoff-to-code'), path.join('.cursor', 'skills', 'handoff-to-code'), path.join('.agents', 'skills', 'handoff-to-code')])
  for (const to of written) assert.equal(readFileSync(path.join(to, 'SKILL.md'), 'utf8'), readFileSync(at('skills', 'handoff-to-code', 'SKILL.md'), 'utf8'))
  const cursorOnly = mkdtempSync(path.join(tmpdir(), 'project-'))
  installSkill(cursorOnly, { cursor: true })
  assert.ok(!existsSync(path.join(cursorOnly, '.claude')))
  assert.ok(!existsSync(path.join(cursorOnly, '.agents')))
  const agentsOnly = mkdtempSync(path.join(tmpdir(), 'project-'))
  installSkill(agentsOnly, { agents: true })
  assert.ok(existsSync(path.join(agentsOnly, '.agents', 'skills', 'handoff-to-code', 'SKILL.md')))
  assert.ok(!existsSync(path.join(agentsOnly, '.claude')) && !existsSync(path.join(agentsOnly, '.cursor')))
})

test('sources.json records the commit of each copied source and the handoff-css version that is here', () => {
  const sources = json('sources.json')
  assert.match(sources.handoff.commit, /^[0-9a-f]{40}$/)
  assert.match(sources['handoff-css'].commit, /^[0-9a-f]{40}$/)
  assert.equal(sources['handoff-css'].version, json('handoff-css', 'package.json').version)
})

test('each Figma plugin imports from its manifest: the built code it names is there', () => {
  for (const plugin of ['design-handoff', 'design-system-handoff']) {
    const manifest = json('handoff', plugin, 'manifest.json')
    assert.ok(existsSync(at('handoff', plugin, manifest.main)), plugin + ' ' + manifest.main)
    assert.ok(existsSync(at('handoff', plugin, manifest.ui)), plugin + ' ' + manifest.ui)
  }
})

test('the export script uses the handoff-css in this repo, not a downloaded one', () => {
  assert.equal(json('handoff', 'design-handoff-script', 'package.json').devDependencies['handoff-css'], 'file:../../handoff-css')
})

test('the agent guide and the README name every flag the components command takes', () => {
  const usage = readFileSync(at('handoff-css', 'src', 'components-cli.mjs'), 'utf8').match(/const USAGE = `([^`]*)`/)[1]
  const flags = [...new Set(usage.match(/--[a-z-]+/g))]
  assert.ok(flags.includes('--ds-export'), 'the command takes --ds-export')
  const row = readFileSync(at('AGENTS.md'), 'utf8').split('\n').find((l) => l.startsWith('| Profile the components'))
  assert.ok(row, 'AGENTS.md has a components row')
  const readme = readFileSync(at('README.md'), 'utf8')
  for (const flag of flags) {
    assert.ok(row.includes(flag), 'AGENTS.md components row names ' + flag)
    if (flag !== '--check' && flag !== '--json') assert.ok(readme.includes(flag), 'README names ' + flag)
  }
})
