#!/usr/bin/env node
// Put the handoff-to-code skill into a project, where its coding agent finds it.
//
//   node scripts/install-skill.mjs <project folder> [--claude] [--cursor] [--agents]
//
// --claude copies it to <project>/.claude/skills/handoff-to-code (Claude Code reads project skills
// there); --cursor to <project>/.cursor/skills/handoff-to-code; --agents to
// <project>/.agents/skills/handoff-to-code (the folder Codex reads; not confirmed to load in Claude
// Code). No flag means all three. An existing
// copy is replaced, and the command says which folders it wrote.
import { cpSync, existsSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const skill = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'handoff-to-code')

export function installSkill(project, { claude = false, cursor = false, agents = false } = {}) {
  if (!existsSync(project) || !statSync(project).isDirectory()) throw new Error(project + ' is not a folder')
  const hosts = !claude && !cursor && !agents ? ['.claude', '.cursor', '.agents'] : [claude && '.claude', cursor && '.cursor', agents && '.agents'].filter(Boolean)
  return hosts.map((host) => {
    const to = path.join(project, host, 'skills', 'handoff-to-code')
    rmSync(to, { recursive: true, force: true })
    cpSync(skill, to, { recursive: true })
    return to
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const project = args.find((arg) => !arg.startsWith('--'))
  if (!project) {
    process.stderr.write('usage: node scripts/install-skill.mjs <project folder> [--claude] [--cursor] [--agents]\n')
    process.exit(1)
  }
  for (const to of installSkill(path.resolve(project), { claude: args.includes('--claude'), cursor: args.includes('--cursor'), agents: args.includes('--agents') })) process.stdout.write('installed ' + to + '\n')
}
