// What the link run checks beyond the plugin's export, written beside the brief as `linkRun` and a closing
// section: the sources the block uses (this file, its libraries, the DS exports joined), and
// findings — styles not published or changed since publish, a DS export older than the file's last
// Design System Handoff run, bindings no DS export covers, and libraries that cannot be found.
import { styleChanges } from './style-drift.mjs'

const STYLE_TYPE = { FILL: 'PAINT', PAINT: 'PAINT', TEXT: 'TEXT', EFFECT: 'EFFECT', GRID: 'GRID' }
const VERSION_PAGES = 5

function walk(tree, visit) { (function go(node) { visit(node); (node.children ?? []).forEach(go) })(tree[0]) }

// The first saved version at or after `time` (versions come newest first, 100 a page).
async function versionAfter(client, fileKey, time, cache) {
  cache.versions ??= []
  cache.next ??= { path: 'files/' + fileKey + '/versions', params: { page_size: 100 } }
  for (let page = 0; ; page += 1) {
    const older = cache.versions.find((version) => version.created_at < time)
    if (older || !cache.next || page >= VERSION_PAGES) {
      const after = cache.versions.filter((version) => version.created_at >= time)
      return older || !cache.next ? after[after.length - 1] ?? null : null
    }
    const body = await client.get(cache.next.path, cache.next.params)
    cache.versions.push(...body.versions)
    const next = body.pagination?.next_page ? new URL(body.pagination.next_page) : null
    cache.next = next ? { path: next.pathname.replace('/v1/', ''), params: Object.fromEntries(next.searchParams) } : null
  }
}

async function styleFindings({ client, fileKey, maps, designSystem, used }) {
  const findings = []
  const local = used.filter((style) => !style.remote)
  if (!local.length) return findings
  const published = new Map((await client.get('files/' + fileKey + '/styles')).meta.styles.map((style) => [style.key, style]))
  const live = await client.nodes(local.map((style) => style.nodeId))
  const atPublish = new Map() // version id → nodes
  const versions = {}
  for (const style of local) {
    const now = live[style.nodeId]?.document
    const type = STYLE_TYPE[style.type]
    const exported = designSystem.styleByKey(style.key)
    if (exported && now) {
      const changes = styleChanges(type, exported.properties, now)
      if (changes.length) findings.push({ code: 'STYLE_DIFFERS_FROM_DS_EXPORT', style: style.name, key: style.key, changes, message: 'style ' + style.name + ' differs from the Design System Handoff export (' + describe(changes) + ') — run Design System Handoff again' })
    }
    const publish = published.get(style.key)
    if (!publish) { findings.push({ code: 'STYLE_UNPUBLISHED', style: style.name, key: style.key, message: 'style ' + style.name + ' is not published — publish it so other files and scripts see it' }); continue }
    const version = await versionAfter(client, fileKey, publish.updated_at, versions)
    if (!version) { findings.push({ code: 'STYLE_PUBLISH_NOT_CHECKED', style: style.name, key: style.key, message: 'style ' + style.name + ' was published ' + publish.updated_at + '; no saved version after that was found, so changes since publish were not checked' }); continue }
    if (!atPublish.has(version.id)) {
      const ids = local.map((other) => other.nodeId)
      atPublish.set(version.id, await client.nodes(ids, { version: version.id }))
    }
    const then = atPublish.get(version.id)[style.nodeId]?.document
    if (!then || !now) continue
    const changes = styleChanges(type, then, now)
    if (changes.length) findings.push({ code: 'STYLE_CHANGED_SINCE_PUBLISH', style: style.name, key: style.key, publishedAt: publish.updated_at, comparedWith: version.created_at, changes, message: 'style ' + style.name + ' changed since it was published ' + publish.updated_at + ' (' + describe(changes) + ') — publish it' })
  }
  return findings
}
const describe = (changes) => changes.map((change) => change.field + ': ' + JSON.stringify(change.before) + ' → ' + JSON.stringify(change.after)).join('; ')

// The record Design System Handoff leaves on the file says which export is the latest.
async function designSystemExportFinding({ client, fileKey, designSystem }) {
  const document = (await client.nodes(['0:0'], { depth: 1, plugin_data: 'shared' }))['0:0']?.document
  const record = document?.sharedPluginData?.designhandoff?.designSystemLatest
  if (!record) return []
  const latest = JSON.parse(record)
  const given = designSystem.exports().find((entry) => entry.local)
  if (!given) return []
  // A run newer than the record (the file read at an older saved version) is not out of date.
  if (latest.contentHash === given.contentHash || latest.generatedAt <= given.generatedAt) return []
  return [{ code: 'DS_EXPORT_NOT_LATEST', given: { artifactFilename: given.artifactFilename, generatedAt: given.generatedAt, contentHash: given.contentHash }, latest: { generatedAt: latest.generatedAt, contentHash: latest.contentHash }, message: 'the Design System Handoff export given (' + given.generatedAt + ') is not the latest run on this file (' + latest.generatedAt + ') — use the newer export' }]
}

// The Plugin API has no file version to compare with REST's, so the live read's own time is compared with the
// time REST says the file last changed. A few seconds are the two clocks, not an edit.
const CLOCK_ALLOWANCE_MS = 60_000
export function liveReadOlderThanFile({ readAt, fileLastModified }) {
  const read = Date.parse(readAt), changed = Date.parse(fileLastModified)
  if (Number.isNaN(read) || Number.isNaN(changed) || changed - read <= CLOCK_ALLOWANCE_MS) return []
  return [{ code: 'LIVE_READ_STALE', layers: [], readAt, fileLastModified, message: 'the file changed at ' + fileLastModified + ', after the live read was made (' + readAt + '), so annotations, notes, line caps, measurements and section radii may have changed since; run live/read.js again, then this' }]
}

export async function collectLinkRun({ client, fileKey, fileVersion, liveReadAt, fileLastModified, maps, exported, designSystem, libraries, stale = new Set(), namesDiffer = new Set() }) {
  const styleNodeByKey = new Map(Object.entries(maps.styles).map(([nodeId, meta]) => [meta.key, { nodeId, ...meta }]))
  const styleKeys = new Set()
  const variableIds = new Map() // id → names of the layers it is bound on
  walk(exported.layerTree, (node) => {
    for (const id of Object.values(node.styleBindings ?? {})) styleKeys.add(/^S:([^,]+),/.exec(id)?.[1])
    const seen = new Set()
    JSON.stringify(node.variableBindings ?? {}, (key, value) => { if (value?.type === 'VARIABLE_ALIAS') seen.add(value.id); return value })
    for (const id of seen) variableIds.set(id, [...(variableIds.get(id) ?? []), node.name])
  })
  const used = [...styleKeys].map((key) => { const node = styleNodeByKey.get(key); const style = designSystem.styleByKey(key); return { key, nodeId: node?.nodeId, name: node?.name ?? style?.name ?? key, type: node?.styleType ?? style?.type, remote: !!node?.remote } })

  const findings = [
    ...liveReadOlderThanFile({ readAt: liveReadAt, fileLastModified }),
    ...await designSystemExportFinding({ client, fileKey, designSystem }),
    ...await styleFindings({ client, fileKey, maps, designSystem, used: used.filter((style) => style.nodeId) }),
  ]
  // REST names no variable, so one no export covers is named by the layers it is bound on.
  for (const [id, layers] of variableIds) if (!designSystem.variableSource(id)) findings.push({ code: 'VARIABLE_NOT_IN_DS_EXPORTS', variableId: id, layers, message: 'a variable bound on ' + layers.length + ' layer' + (layers.length === 1 ? '' : 's') + ' (' + [...new Set(layers)].slice(0, 5).join(', ') + ') is in none of the Design System Handoff exports given (' + id + ') — add its library\'s export with another --ds' })
  // An annotation whose label differs between the live read and the REST read: the layer changed in between.
  const names = new Map()
  walk(exported.layerTree, (node) => names.set(node.id, node.name))
  const edited = [...stale].filter((id) => names.has(id))
  if (edited.length) findings.push({ code: 'LIVE_READ_STALE', layers: edited, message: 'the annotation on ' + edited.length + ' layer' + (edited.length === 1 ? '' : 's') + ' (' + [...new Set(edited.map((id) => names.get(id)))].slice(0, 5).join(', ') + ') changed between the live read and this run — run live/read.js again, then this; until then they carry the label only' })
  const renamed = [...namesDiffer].filter((id) => names.has(id))
  if (renamed.length) findings.push({ code: 'LIVE_READ_STALE', layers: renamed, message: 'the properties or variable bindings on ' + renamed.length + ' layer' + (renamed.length === 1 ? '' : 's') + ' (' + [...new Set(renamed.map((id) => names.get(id)))].slice(0, 5).join(', ') + ') have different names in the live read and in this run — the layer changed in between; run live/read.js again, then this; until then they keep the order Figma\'s API lists' })
  for (const item of libraries.missing) findings.push({ code: 'LIBRARY_MISSING', kind: item.kind, name: item.name, key: item.key, message: item.kind + ' ' + item.name + ' comes from a library that cannot be found (' + item.reason + ') — Figma shows it as a missing library' })
  for (const library of libraries.libraries) if (!library.name) findings.push({ code: 'LIBRARY_NOT_READABLE', fileKey: library.fileKey, name: library.label, message: library.label + ' is used but this token cannot open its file (' + library.fileKey + ')' })

  const localComponents = exported.componentIndex.filter((component) => !(maps.components[component.id]?.remote || maps.componentSets[component.id]?.remote))
  const exports = designSystem.exports()
  const thisFile = { role: 'this file', fileKey, name: exported.documentName, components: localComponents.map((component) => ({ id: component.id, name: component.label, instances: component.count })), styles: used.filter((style) => !style.remote).map(({ key, name }) => ({ key, name })), variables: [...variableIds.keys()].filter((id) => designSystem.variableSource(id) === exported.documentName).length, designSystemExport: exports.find((entry) => entry.local)?.artifactFilename ?? null }
  const librarySources = libraries.libraries.map((library) => {
    const variables = [...variableIds.keys()].filter((id) => library.name && designSystem.variableSource(id) === library.name).length
    return { role: 'library', fileKey: library.fileKey, name: library.name, label: library.label, components: [...library.componentSets, ...library.components].map(({ key, name }) => ({ key, name })), styles: library.styles, variables, designSystemExport: exports.find((entry) => !entry.local && entry.documentName === library.name)?.artifactFilename ?? null }
  })
  return { generatedBy: 'design-handoff-script', fileVersion, designSystemExports: exports.map(({ artifactFilename, documentName, generatedAt }) => ({ artifactFilename, documentName, generatedAt })), sources: [thisFile, ...librarySources], findings }
}

// Findings that mean a Design System Handoff export is behind the file it came from. Variables
// cannot be read without that plugin (REST /variables needs the Enterprise-only file_variables:read
// scope), so the one thing to ask a person for is that plugin run, named by file. A variable from a
// library (its id carries the library's key) is a missing --ds, not a stale export, and is left out.
const BEHIND = new Set(['DS_EXPORT_NOT_LATEST', 'STYLE_DIFFERS_FROM_DS_EXPORT'])
export function designSystemRuns(linkRun) {
  const behind = linkRun.findings.some((finding) => BEHIND.has(finding.code) || (finding.code === 'VARIABLE_NOT_IN_DS_EXPORTS' && !finding.variableId.includes('/')))
  return behind ? [linkRun.sources.find((source) => source.role === 'this file').name] : []
}

export function linkRunBrief(linkRun) {
  const lines = ['', '## Link-run findings', '', '_Checked by design-handoff-script against Figma file version ' + linkRun.fileVersion + '; not part of the plugin export._', '']
  if (!linkRun.findings.length) lines.push('No findings.')
  else for (const finding of linkRun.findings) lines.push('- ⚠ ' + finding.message)
  lines.push('', '**Sources:**')
  for (const source of linkRun.sources) lines.push('- ' + (source.role === 'this file' ? 'This file' : 'Library') + ': ' + (source.name ?? source.label ?? source.fileKey) + ' (' + source.fileKey + ') — ' + source.components.length + ' component' + (source.components.length === 1 ? '' : 's') + ', ' + source.styles.length + ' style' + (source.styles.length === 1 ? '' : 's') + ', ' + source.variables + ' variable' + (source.variables === 1 ? '' : 's') + (source.designSystemExport ? '; variables from `' + source.designSystemExport + '`' : '; no Design System Handoff export given'))
  lines.push('')
  return lines.join('\n')
}

// Specs on the same page that name the layer: beside the frames, not inside them, so not in the plugin's
// brief. Their text comes from the live read; the agent reads them with the brief.
export function specsBesideBrief(specs) {
  if (!specs.length) return ''
  const lines = ['', '## Specs that name this layer', '', '_On the same page, outside the layer. Read from the live read; not part of the plugin export. Each is a spec that names the layer in its title or text, so check it is about this layer._', '']
  for (const spec of specs) lines.push('### ' + spec.name + ' (' + spec.id + ', names the layer)', '', spec.markdown, '')
  return lines.join('\n')
}
