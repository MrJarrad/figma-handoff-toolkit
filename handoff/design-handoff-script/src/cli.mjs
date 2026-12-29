// design-handoff <figma link> [--ds <Design System Handoff .zip or .json>] --live <live read> [--out dir]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { inflateRawSync } from 'node:zlib'
import { parseFigmaLink } from './link.mjs'
import { createRestClient } from './rest.mjs'
import { exportDesignHandoff } from './export.mjs'
import { designSystemRuns } from './findings.mjs'
import { readAnswers, statusCounts } from './answers.mjs'
import { combineLiveReads, parseLiveFile } from './live.mjs'

const USAGE = 'usage: design-handoff "<figma link to a layer>" [--ds <design-system-handoff .zip or .json>] [--ds <a library\'s export> …] --live <live read .json> [--live <next chunk> …] [--out <folder>] [--file-version <id>] [--no-screenshots] [--state <file>] [--record <file>] [--answers <file>]\n       design-handoff --regenerate <stale design-handoff .json or .zip> --ds <…> --live <live read .json> ["<figma link to the file>"] [--out <folder>]'
// What the live read is and how to make it: the layer's own data, read through Figma MCP.
const LIVE_HOW = '--live is required: the live read of the layer (its annotations, line caps, measurements). Run live/read.js through Figma MCP use_figma on the layer, with __NODE_ID__ replaced by its node id and __CHUNK__ by 0, and save what it returns as a .json file, or the file your agent tool saved the return to (a layer too big for one return comes in chunks: chunk 0 says how many, run it again with __CHUNK__ 1, 2, … and give --live once for each). '

export function readToken(env, home) {
  if (env.FIGMA_TOKEN) return env.FIGMA_TOKEN.trim()
  const file = join(home, '.config', 'figma', 'token')
  if (existsSync(file)) return readFileSync(file, 'utf8').trim()
  throw new Error('no Figma token. In Figma: your avatar → Settings → Security → Personal access tokens → Generate new token (read access to File content, File versions, Library content, Library assets). Save it in ' + file + ' (or set FIGMA_TOKEN).')
}

// The plugins download a .zip holding the .json and its .md brief; read an entry from it directly.
export function textFromZip(zip, suffix, except = null) {
  let end = zip.length - 22
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end -= 1
  if (end < 0) throw new Error('not a zip file')
  let entry = zip.readUInt32LE(end + 16)
  for (let count = zip.readUInt16LE(end + 10); count > 0; count -= 1) {
    const nameLength = zip.readUInt16LE(entry + 28)
    const name = zip.toString('utf8', entry + 46, entry + 46 + nameLength)
    if (name.endsWith(suffix) && !(except && name.endsWith(except))) {
      const local = zip.readUInt32LE(entry + 42)
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
      const data = zip.subarray(start, start + zip.readUInt32LE(entry + 20))
      return (zip.readUInt16LE(entry + 10) === 8 ? inflateRawSync(data) : data).toString('utf8')
    }
    entry += 46 + nameLength + zip.readUInt16LE(entry + 30) + zip.readUInt16LE(entry + 32)
  }
  throw new Error('the zip holds no ' + suffix + ' file')
}

export function readDesignSystemExport(path) {
  const bytes = readFileSync(path)
  const exported = JSON.parse(path.endsWith('.zip') ? textFromZip(bytes, '.json') : bytes.toString('utf8'))
  if (exported.schema !== 'design-system-handoff') throw new Error(path + ' is not a Design System Handoff export (schema "' + exported.schema + '")')
  return exported
}

// A brief is current when it names the exports given: its companion is this file's export, and each
// export the link run joined is the same run (handoff-css `validate` checks the same, as STALE_PAIR).
const ownExport = (brief, exports) => exports.find((exported) => exported.documentName === brief.documentName) ?? exports[0]

export function briefMatches(brief, exports) {
  const own = ownExport(brief, exports)
  return brief.companion?.contentHash === own.contentHash
    && (brief.linkRun?.designSystemExports ?? []).every((member) => exports.some((exported) => exported.artifactFilename === member.artifactFilename && exported.generatedAt === member.generatedAt))
}

// A brief to bring up to date: the layer it was made from, and its file when the link run recorded it.
export function readBrief(path) {
  const bytes = readFileSync(path)
  const zipped = path.endsWith('.zip')
  const brief = JSON.parse(zipped ? textFromZip(bytes, '.json', '.link-run.json') : bytes.toString('utf8'))
  if (brief.schema !== 'design-handoff') throw new Error(path + ' is not a Design handoff export (schema "' + brief.schema + '")')
  if (brief.selectedNodes?.length !== 1) throw new Error(path + ' was made from ' + (brief.selectedNodes?.length ?? 0) + ' layers; --regenerate takes a brief of one layer')
  // The link run's notes (the file it recorded, the exports it joined): inside a brief made before the link run wrote its notes to a file,
  // otherwise in the link-run file beside it (or in its zip), which names its brief by content hash.
  if (!brief.linkRun) {
    let text = null
    if (zipped) { try { text = textFromZip(bytes, '.link-run.json') } catch { text = null } }
    else { const beside = path.replace(/\.json$/, '.link-run.json'); if (beside !== path && existsSync(beside)) text = readFileSync(beside, 'utf8') }
    if (text) {
      const notes = JSON.parse(text)
      if (notes.schema !== 'design-handoff-link-run') throw new Error('the link-run file beside ' + path + ' is not a link-run file (schema "' + notes.schema + '")')
      if (notes.brief?.contentHash !== brief.contentHash) throw new Error('the link-run file beside ' + path + ' was made for another brief (contentHash ' + notes.brief?.contentHash + ', this brief\'s is ' + brief.contentHash + '); use the one the script wrote with it')
      brief.linkRun = notes.linkRun
    }
  }
  return brief
}

// The change baseline. A file that is not one (a merge conflict, a half-written copy) stops the run: carrying on as "no prior export" would hide the lost history.
function readState(path) {
  const stop = (why) => new Error('The change-baseline file ' + path + ' ' + why + '. Delete it to start without a prior export, or restore it.')
  let state
  try { state = JSON.parse(readFileSync(path, 'utf8')) } catch (error) { throw stop('cannot be read (' + (error instanceof Error ? error.message : error) + ')') }
  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
  if (!isObject(state) || !isObject(state.pluginData) || !isObject(state.sharedPluginData)) throw stop('is not a change baseline (it lacks pluginData and sharedPluginData)')
  return state
}

export async function main(argv, { env = process.env, home = env.HOME ?? '', fetch = globalThis.fetch, log = console.log } = {}) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: {
    ds: { type: 'string', multiple: true }, out: { type: 'string', default: '.' }, 'file-version': { type: 'string' },
    'no-screenshots': { type: 'boolean', default: false }, state: { type: 'string' }, record: { type: 'string' }, regenerate: { type: 'string' }, answers: { type: 'string' }, live: { type: 'string', multiple: true },
  } })
  const brief = values.regenerate ? readBrief(resolve(values.regenerate)) : null
  if (positionals.length > 1 || (!brief && positionals.length !== 1)) throw new Error(USAGE)
  // A layer that binds no variables needs no export; one that does is refused once the run sees its bindings.
  if (brief && !values.ds?.length) throw new Error('--ds is required with --regenerate: the Design System Handoff export (.zip or .json) the brief is brought up to date with. ' + USAGE)
  const linked = positionals[0] ? parseFigmaLink(positionals[0], { node: !brief }) : null
  // A plugin-made brief names no file key (its links say FILEKEY); one from this script records it.
  const fileKey = brief?.linkRun?.sources?.find((source) => source.role === 'this file')?.fileKey ?? linked?.fileKey
  if (!fileKey) throw new Error(values.regenerate + ' does not record its Figma file; give the file\'s link too. ' + USAGE)
  const nodeId = brief ? brief.selectedNodes[0].id : linked.nodeId
  // This file's own export, plus one per library whose variables the layer uses.
  const designSystemExport = (values.ds ?? []).map((path) => readDesignSystemExport(resolve(path)))
  const given = brief && ownExport(brief, designSystemExport)
  if (brief && Date.parse(brief.companion?.generatedAt) > Date.parse(given.generatedAt)) {
    throw new Error(values.regenerate + ' is newer than the export given (' + brief.companion.generatedAt + ' vs ' + given.generatedAt + '); use that export or a newer one')
  }
  if (brief && briefMatches(brief, designSystemExport)) {
    log(values.regenerate + ' is already made from the Design System Handoff export given; nothing to regenerate')
    return { upToDate: true }
  }
  if (!values.live?.length) throw new Error(LIVE_HOW + USAGE)
  const liveRead = combineLiveReads(values.live.map((file) => parseLiveFile(readFileSync(resolve(file), 'utf8'), file)), { fileKey, nodeId, label: values.live[0] })
  // The answers the agent recorded from chat, keyed by ask key. Read before any Figma call, so a bad ledger stops nothing but itself.
  const answers = values.answers ? readAnswers(resolve(values.answers)) : null
  const token = readToken(env, home)

  // Plugin data lives in the Figma file; the script keeps its own copy per file (export counter, change baseline).
  // The copy sits beside the briefs, in the output folder, so it travels with the project; a fresh session that has the project has the baseline.
  // A baseline an earlier version left in the home folder is read when the output folder has none.
  const homeState = join(home, '.config', 'figma', 'design-handoff', fileKey + '.json')
  const statePath = resolve(values.state ?? join(values.out, '.design-handoff-state', fileKey + '.json'))
  const readFrom = [statePath, ...(values.state ? [] : [homeState])].find((path) => existsSync(path))
  const state = readFrom ? readState(readFrom) : { pluginData: {}, sharedPluginData: {} }
  const record = values.record ? {} : null
  const client = createRestClient({ token, fileKey, version: values['file-version'] ?? null, fetch, record })

  const result = await exportDesignHandoff({ client, fileKey, nodeId, designSystemExport, liveRead, state, screenshots: !values['no-screenshots'], log, answers })
  const out = resolve(values.out)
  mkdirSync(out, { recursive: true })
  const base = join(out, result.fileName)
  writeFileSync(base + '.md', result.markdown)
  writeFileSync(base + '.json', result.json)
  // The brief is exactly the plugin's; the link run's findings, sources and asks sit beside it.
  writeFileSync(base + '.link-run.md', result.linkRunMarkdown)
  writeFileSync(base + '.link-run.json', JSON.stringify(result.linkRunFile, null, 2))
  mkdirSync(dirname(statePath), { recursive: true })
  writeFileSync(statePath, JSON.stringify(result.state))
  if (record) writeFileSync(resolve(values.record), JSON.stringify(record))
  log('Wrote ' + base + '.md')
  log('Wrote ' + base + '.json')
  log('Wrote ' + base + '.link-run.md and .link-run.json (the link run\'s notes, beside the brief)')
  // The asks live in the link-run file's closing section, not in the brief or its .json.
  if (result.asksNotChecked) log('Asks not checked: ' + result.asksNotChecked + ' — the link-run file is written without them.')
  if (result.asks.length) log(result.asks.length + ' ask' + (result.asks.length === 1 ? '' : 's') + ' — questions a build would otherwise guess, listed in the link-run file (## Asks).')
  if (answers || result.asksClosed.length) {
    const n = statusCounts(result.asks, result.asksClosed)
    log('Asks: ' + n.answered + ' answered, ' + n.waiting + ' waiting on Figma, ' + n.assumed + ' assumed, ' + n.open + ' open; ' + n.closed + ' closed since the answers.')
  }
  for (const finding of result.linkRun.findings) log('⚠ ' + finding.message)
  const runs = designSystemRuns(result.linkRun)
  for (const file of runs) log('Needed: run the Design System Handoff plugin on ' + file + ', then run this again with its export')
  if (result.linkRunFile.unboundValues.length) log(result.linkRunFile.unboundValues.length + ' value(s) not bound to a variable — listed in the link-run file (unboundValues); handoff-css match --export matches them to the project\'s tokens.')
  return { ...result, designSystemRuns: runs }
}
