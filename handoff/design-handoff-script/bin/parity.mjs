#!/usr/bin/env node
// node bin/parity.mjs <plugin export .zip, or its .json> <script export .json> [<REST recording .json>]
// Prints the parity table; exits 1 when a difference is unexplained. The recording (the script's
// --record of the same run) gives each grid's own gaps, the only thing that can vouch for a grid gap difference.
import { readFileSync } from 'node:fs'
import { textFromZip } from '../src/cli.mjs'
import { compareExports, gridGapsFrom, parityTable } from '../src/parity.mjs'

const [pluginPath, scriptPath, recordingPath] = process.argv.slice(2)
if (!pluginPath || !scriptPath) { console.error('usage: parity.mjs <plugin export .zip or .json> <script export .json> [<REST recording .json>]'); process.exit(2) }
const read = (path, suffix) => (path.endsWith('.zip') ? textFromZip(readFileSync(path), suffix) : readFileSync(path.replace(/\.json$/, suffix), 'utf8'))
const plugin = { json: JSON.parse(read(pluginPath, '.json')), markdown: read(pluginPath, '.md') }
const script = { json: JSON.parse(read(scriptPath, '.json')), markdown: read(scriptPath, '.md') }
const grids = recordingPath ? gridGapsFrom(JSON.parse(readFileSync(recordingPath, 'utf8'))) : new Map()
const report = compareExports(plugin, script, { grids })
console.log(parityTable([{ block: plugin.json.selectedNodes.map((node) => node.name).join(', '), report }]))
for (const item of report.unexplained) console.log('UNEXPLAINED ' + JSON.stringify(item))
process.exit(report.unexplained.length ? 1 : 0)
