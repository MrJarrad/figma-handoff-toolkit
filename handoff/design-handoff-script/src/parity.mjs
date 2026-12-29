// Script export vs plugin export of the same layer, field by field (JSON) and line by line (brief).
// Each difference has to match a rule below, which names why it differs; anything else is unexplained.
// This is the check for making exports from the script: the exports match when nothing is unexplained.

export const CATEGORY = {
  rest: 'REST cannot read it',
  scope: 'Out of scope',
  baseline: 'Plugin export predates a fix now in the code',
  design: 'By design',
  order: 'Key order only',
}
export const RULES = {
  'run-stamps': [CATEGORY.design, 'Export time, export number and content hash belong to each run.'],
  'change-baseline': [CATEGORY.design, 'Each tool compares against its own last export: the plugin keeps it in the Figma file, the script in its state file, so the script\'s first export has no baseline.'],
  'link-run': [CATEGORY.design, 'The script adds its own findings and sources after the plugin\'s sections (`linkRun`, "Link-run findings").'],
  'asks': [CATEGORY.design, 'The script adds the questions a build would otherwise guess after its findings ("Asks").'],
  'file-key-links': [CATEGORY.baseline, 'A plugin export made before the plugin read the file key (manifest enablePrivatePluginApi) writes FILEKEY in links and leaves the key off spec lines; the plugin now reads it and writes the real key, as the script does.'],
  'key-order': [CATEGORY.order, 'Same values in a different key order (REST lists bindings and instance properties differently). The content hash sorts keys, so it is unaffected.'],
  'props-order': [CATEGORY.order, 'The brief lists the same instance properties in a different order.'],
  'leftover-gap': [CATEGORY.baseline, 'The 29 Oct plugin export read gaps from fields Figma keeps but ignores (a grid\'s itemSpacing, cross-axis spacing on a row that does not wrap). the current plugin reads each grid\'s own column and row gaps with their tokens; the script runs that code, the 29 Oct export predates it.'],
  'compose-colour': [CATEGORY.baseline, 'The 29 Oct plugin build read a compose colour (a colour token plus an opacity token) only in Figma\'s old wrapped shape, so every mode printed "?". The current plugin reads the bare { color, opacity } pair Figma now returns; the script runs that code, the 29 Oct export predates it.'],
  'spec-reason': [CATEGORY.baseline, 'The 29 Oct plugin build predates recording why spec text is missing and pointing at the spec index.'],
  'component-properties': [CATEGORY.baseline, 'The 29 Oct plugin build predates the property table: `componentProperties[]`, the brief\'s "Component Properties" section, `component.exposed` / `exposedInstances` and each property\'s default and options on an instance, and schema v17 for an export that holds a component with properties.'],
  'media-list': [CATEGORY.baseline, 'The 29 Oct plugin build predates the media list: `media[]`, the brief\'s "Media" section and schema v15 for an export that holds an image or video fill. The script runs that code, the 29 Oct export predates it.'],
}
// An export holding media is v15; a plugin export from before it says 13 or 14 for the same layer.
const MEDIA_NOTE = / Schema v15 additive fields: media\[\].*$/
const mediaVersion = (plugin, script) => script === 15 && (plugin === 13 || plugin === 14)

// An export holding a component with properties is v17; a plugin export from before it says 13 to 16 for the same layer.
const PROPERTIES_NOTE = / Schema v17 additive fields: componentProperties\[\].*$/
const propertiesVersion = (plugin, script) => script === 17 && plugin >= 13 && plugin <= 16
// What the plugin recorded on an instance before it said which properties are exposed, and each one's default and options.
const withoutExposure = (component) => component && typeof component === 'object' ? { ...without(component, ['exposed', 'exposedInstances']), props: Object.fromEntries(Object.entries(component.props ?? {}).map(([name, prop]) => [name, without(prop, ['default', 'options'])])) } : component

const FILE_LINK = /https:\/\/figma\.com\/design\/(?!FILEKEY)[A-Za-z0-9]+/g
const unlink = (text) => text.replace(FILE_LINK, 'https://figma.com/design/FILEKEY')
const plain = (value) => (value === undefined ? 'undefined' : unlink(JSON.stringify(value)))
const sorted = (value) => (value === undefined ? 'undefined' : unlink(JSON.stringify(value, (key, item) => (item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort()) : item))))
const without = (value, keys) => (value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key))) : value)
const flat = (tree) => { const nodes = new Map(); (function walk(node) { nodes.set(node.id, node); (node.children ?? []).forEach(walk) })(tree[0]); return nodes }

// The two gap shapes the current plugin reads: a grid reads both gaps from its own column and row fields (and the script's must
// equal them, from `grids`); a row or column that does not wrap drops its cross-axis gap. Any other
// gap difference stays unexplained.
const GAPS = { grid: [['gap', 'counterAxisGap'], ['layout.gap.token', 'layout.counterAxisGap.token']], nowrap: [['counterAxisGap'], ['layout.counterAxisGap.token']] }
const gapShape = (layout) => (layout?.mode === 'grid' ? GAPS.grid : layout && !layout.wrap ? GAPS.nowrap : null)
const leftoverGap = (plugin, script, keys, dropped, ownGaps) => sorted(without(plugin, keys)) === sorted(without(script, keys)) && (keys.length > 1 ? ownGaps(script) : script?.[dropped] === undefined) && 'leftover-gap'
const gridValues = (grid) => (layout) => !!grid && (layout?.gap?.value ?? 0) === grid.columnGap && (layout?.counterAxisGap?.value ?? 0) === grid.rowGap
const gridTokens = (grid) => (bindings) => !!grid && (bindings?.['layout.gap.token']?.variableId ?? null) === grid.columnGapVariable && (bindings?.['layout.counterAxisGap.token']?.variableId ?? null) === grid.rowGapVariable

// Each grid frame's own column and row gaps (and their variables) from a recorded REST read (`--record`).
export function gridGapsFrom(recording) {
  const grids = new Map()
  const walk = (node) => { if (node.layoutMode === 'GRID') grids.set(node.id, { columnGap: node.gridColumnGap ?? 0, rowGap: node.gridRowGap ?? 0, columnGapVariable: node.boundVariables?.gridColumnGap?.id ?? null, rowGapVariable: node.boundVariables?.gridRowGap?.id ?? null }); (node.children ?? []).forEach(walk) }
  for (const body of Object.values(recording)) {
    if (body?.document) walk(body.document)
    for (const entry of Object.values(body?.nodes ?? {})) if (entry?.document) walk(entry.document)
  }
  return grids
}
// Rules for a layer field that differs after key order and links are set aside.
const NODE_RULES = {
  // Annotations, line caps and a section's radius come from the live read of the layer, so
  // no rule explains a difference in them.
  component: (plugin, script) => sorted(plugin) === sorted(withoutExposure(script)) && 'component-properties',
  layout: (plugin, script, node, grids) => { const shape = plugin?.mode === script?.mode && gapShape(plugin); return shape && leftoverGap(plugin, script, shape[0], 'counterAxisGap', gridValues(grids.get(node.id))) },
  tokenBindings: (plugin, script, node, grids) => { const shape = gapShape(node.layout); return shape && leftoverGap(plugin, script, shape[1], 'layout.counterAxisGap.token', gridTokens(grids.get(node.id))) },
}
const TOP_RULES = {
  generatedAt: () => 'run-stamps', exportVersion: () => 'run-stamps', contentHash: () => 'run-stamps',
  changes: () => 'change-baseline',
  schemaVersion: (plugin, script) => (mediaVersion(plugin, script) && 'media-list') || (propertiesVersion(plugin, script) && 'component-properties'),
  componentProperties: (plugin, script) => plugin === undefined && Array.isArray(script) && 'component-properties',
  media: (plugin, script) => plugin === undefined && Array.isArray(script) && 'media-list',
  schemaNote: (plugin, script) => {
    const withoutProperties = typeof script === 'string' ? script.replace(PROPERTIES_NOTE, '') : script
    const note = typeof withoutProperties === 'string' ? withoutProperties.replace(MEDIA_NOTE, '') : withoutProperties
    if (/markdownUnavailable/.test(note) && !/markdownUnavailable/.test(plugin)) return 'spec-reason'
    if (note === plugin && withoutProperties !== script && note === withoutProperties) return 'component-properties'
    return note !== script && note === plugin && (note !== withoutProperties ? 'media-list' : 'component-properties')
  },
  specs: (plugin, script) => sorted(plugin) === sorted(script?.map((spec) => without(spec, ['markdownUnavailable']))) && 'spec-reason',
}

// Brief lines: each rule rewrites the plugin's and the script's line; a line pair that ends equal is
// explained by the rules that changed it.
const both = (rewrite) => (one, two) => [rewrite(one), rewrite(two)]
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const MODES = '  modes `'
const COMPOSE_CSS = /([a-z0-9-]+)=rgb\(from var\(--[a-z0-9-]+\) r g b \/ var\(--[a-z0-9-]+\)\)/g
const COMPOSE_ARROW = /→rgb\(from var\(--[a-z0-9-]+\) r g b \/ var\(--[a-z0-9-]+\)\)/g
const COMPOSE_MODE = /(^| \/ )rgb\(from var\(--[a-z0-9-]+\) r g b \/ var\(--[a-z0-9-]+\)\) @[A-Za-z0-9 _-]+?(?= \/ |$)/g
// The resolved-value line the script now prints under a compose colour; the plugin printed none.
const COMPOSE_RESOLVED = /^  \(=rgb\(from var\(--[a-z0-9-]+\) r g b \/ var\(--[a-z0-9-]+\)\) @/
const LINE_RULES = [
  // The plugin names a file without its key (it cannot read it), as in its FILEKEY links.
  { rule: 'file-key-links', rewrite: both((line) => line.replace(/ \(key [A-Za-z0-9]+\)/g, '')) },
  { rule: 'run-stamps', rewrite: both((line) => line.replace(/[0-9a-f]{64}/g, 'HASH').replace(/^generatedAt: ".*"$/, 'generatedAt: X').replace(/^exportVersion: \d+$/, 'exportVersion: X').replace(/^_Generated: .*_$/, '_Generated: X_')) },
  // Only where the plugin could not read a compose colour: the script's resolved value stands in for its "?".
  { rule: 'compose-colour', rewrite: (one, two) => {
    if (one.startsWith('- $') && one.includes('=?')) return [one, two.replace(COMPOSE_CSS, '$1=?')]
    // Per mode: a compose colour behind an alias gains its value; one set directly was left out, so it goes.
    if (one.startsWith('  (=') && !one.includes('rgb(from var(') && two.startsWith('  (=') && two.endsWith(')')) return [one, '  (=' + two.slice(4, -1).replace(COMPOSE_ARROW, '').replace(COMPOSE_MODE, '').replace(/^ \/ /, '') + ')']
    if (!one.startsWith(MODES) || !two.startsWith(MODES)) return [one, two]
    const [plugin, script] = [one, two].map((line) => JSON.parse(line.slice(MODES.length, -1)))
    if (plugin.length !== script.length) return [one, two]
    const unread = script.map((mode, index) => (mode.build?.conversionStrategy === 'compose-color' && plugin[index].build?.status === 'unresolved' ? { ...mode, build: plugin[index].build } : mode))
    return [one, MODES + JSON.stringify(unread) + '`']
  } },
  { rule: 'spec-reason', rewrite: both((line) => (/^_Spec (content unavailable|text not exported)/.test(line) ? '_Spec text missing_' : line)) },
  // The version an export holding media declares, front matter and artifact line, where the plugin's says 13 or 14.
  // The same for a layer with component properties: v17 where the plugin's says 13 to 16.
  { rule: 'component-properties', rewrite: (one, two) => {
    const version = (line) => Number(/^schemaVersion: (\d+)$/.exec(line)?.[1] ?? /^\*\*Artifact:\*\* `design-handoff` schema v(\d+) /.exec(line)?.[1])
    return propertiesVersion(version(one), version(two)) ? [one, two.replace('schemaVersion: 17', 'schemaVersion: ' + version(one)).replace('schema v17 ', 'schema v' + version(one) + ' ')] : [one, two]
  } },
  { rule: 'media-list', rewrite: (one, two) => {
    const version = (line) => Number(/^schemaVersion: (\d+)$/.exec(line)?.[1] ?? /^\*\*Artifact:\*\* `design-handoff` schema v(\d+) /.exec(line)?.[1])
    return mediaVersion(version(one), version(two)) ? [one, two.replace('schemaVersion: 15', 'schemaVersion: ' + version(one)).replace('schema v15 ', 'schema v' + version(one) + ' ')] : [one, two]
  } },
]
// Instance properties can span lines (multi-line text values), so their order is set aside on the whole brief.
const PROPS = /props\(([^)]*)\)/g
const sortProps = (text) => text.replace(PROPS, (match, list) => 'props(' + list.split(', ').sort().join(', ') + ')')

function splitBrief(markdown, { predatesMedia = false, predatesProperties = false } = {}) {
  let text = unlink(markdown).replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g, 'data:image/png;base64,IMG')
  // The script's own sections are set aside, each up to the next section; anything after them is compared.
  const setAside = (heading) => {
    const at = text.indexOf('\n## ' + heading + '\n')
    if (at < 0) return 0
    const nextAt = text.indexOf('\n## ', at + 1)
    const end = nextAt >= 0 ? nextAt : text.length
    const count = text.slice(at, end).split('\n').length
    text = text.slice(0, at) + text.slice(end)
    return count
  }
  const linkRun = setAside('Link-run findings')
  const asks = setAside('Asks')
  // Only against a plugin export from before the media list: once both have it, it is compared.
  const media = predatesMedia ? setAside('Media') : 0
  // The property table opens the Design Summary; only against a plugin export from before it.
  let properties = 0
  if (predatesProperties) {
    const at = text.indexOf('\n### Component Properties\n')
    if (at >= 0) {
      const nextAt = text.indexOf('\n### ', at + 1)
      const end = nextAt >= 0 ? nextAt : text.length
      properties = text.slice(at, end).split('\n').length
      text = text.slice(0, at) + text.slice(end)
    }
  }
  const lines = []
  let changelog = []
  let inChangelog = false
  for (const line of text.split('\n')) {
    if (line.startsWith('**Changelog')) { inChangelog = true; lines.push('**Changelog**'); changelog.push(line); continue }
    if (inChangelog) { if (line === '') { inChangelog = false; lines.push(line) } else changelog.push(line); continue }
    lines.push(line)
  }
  return { lines, changelog: changelog.join('\n'), linkRun, asks, media, properties, text: lines.join('\n') }
}

// `grids`: each grid frame's own gaps (gridGapsFrom); without them a grid gap difference is unexplained.
export function compareExports(plugin, script, { grids = new Map() } = {}) {
  const rows = new Map()
  const unexplained = []
  const compared = { fields: 0, briefLines: 0 }
  const count = (rule, kind, id) => {
    const row = rows.get(rule) ?? { rule, category: RULES[rule][0], why: RULES[rule][1], layerIds: new Set(), fields: 0, lines: 0 }
    rows.set(rule, row)
    if (kind === 'line') row.lines += 1
    else { row.fields += 1; if (id) row.layerIds.add(id) }
  }
  function field(rules, key, a, b, context, where) {
    compared.fields += 1
    if (sorted(a) === sorted(b)) {
      if (JSON.stringify(a) !== JSON.stringify(b)) count(plain(a) === plain(b) ? 'file-key-links' : 'key-order', 'field', context?.id)
      return
    }
    const rule = rules[key]?.(a, b, context, grids)
    if (rule) count(rule, 'field', context?.id)
    else unexplained.push({ ...where, field: key, plugin: plain(a)?.slice(0, 200), script: plain(b)?.slice(0, 200) })
  }

  const p = plugin.json, s = script.json
  for (const key of new Set([...Object.keys(p), ...Object.keys(s)])) {
    if (key === 'layerTree') continue
    if (key === 'linkRun' && !(key in p)) { count('link-run', 'field'); compared.fields += 1; continue }
    field(TOP_RULES, key, p[key], s[key], null, { area: 'top' })
  }
  const pluginNodes = flat(p.layerTree), scriptNodes = flat(s.layerTree)
  for (const [id, node] of pluginNodes) {
    const mine = scriptNodes.get(id)
    if (!mine) { unexplained.push({ area: 'layerTree', field: 'node', id, name: node.name, plugin: 'present', script: 'missing' }); continue }
    for (const key of new Set([...Object.keys(node), ...Object.keys(mine)])) if (key !== 'children') field(NODE_RULES, key, node[key], mine[key], node, { area: 'layerTree', id, name: node.name })
    field({}, 'children', (node.children ?? []).map((child) => child.id), (mine.children ?? []).map((child) => child.id), node, { area: 'layerTree', id, name: node.name })
  }
  for (const [id, node] of scriptNodes) if (!pluginNodes.has(id)) unexplained.push({ area: 'layerTree', field: 'node', id, name: node.name, plugin: 'missing', script: 'present' })

  const a = splitBrief(plugin.markdown), b = splitBrief(script.markdown, { predatesMedia: !plugin.markdown.includes('\n## Media\n'), predatesProperties: !plugin.markdown.includes('\n### Component Properties\n') })
  for (let index = 0; index < b.linkRun; index += 1) count('link-run', 'line')
  for (let index = 0; index < b.asks; index += 1) count('asks', 'line')
  for (let index = 0; index < b.media; index += 1) count('media-list', 'line')
  for (let index = 0; index < b.properties; index += 1) count('component-properties', 'line')
  if (a.changelog !== b.changelog) count('change-baseline', 'line')
  const propsB = [...b.text.matchAll(PROPS)].map((match) => match[0])
  ;[...a.text.matchAll(PROPS)].forEach(([props], index) => { if (props !== propsB[index] && sortProps(props) === sortProps(propsB[index] ?? '')) count('props-order', 'line') })
  const linesA = sortProps(a.text).split('\n'), linesB = sortProps(b.text).split('\n').filter((line, index, all) => {
    const added = COMPOSE_RESOLVED.test(line) && all[index - 1]?.startsWith(MODES) && all[index - 1].includes('"conversionStrategy":"compose-color"') && !linesA.includes(line)
    if (added) count('compose-colour', 'line')
    return !added
  })
  for (let index = 0; index < Math.max(linesA.length, linesB.length); index += 1) {
    compared.briefLines += 1
    let one = linesA[index] ?? '', two = linesB[index] ?? ''
    if (one === two) continue
    const used = []
    for (const { rule, rewrite } of LINE_RULES) {
      if (one === two) break
      const [nextOne, nextTwo] = rewrite(one, two)
      if (nextOne !== one || nextTwo !== two) used.push(rule)
      one = nextOne; two = nextTwo
    }
    if (one === two) used.forEach((rule) => count(rule, 'line'))
    else unexplained.push({ area: 'brief', line: (linesB[index] ?? '').slice(0, 160), plugin: (linesA[index] ?? '').slice(0, 160), lineNumber: index + 1 })
  }
  return { rows: [...rows.values()].map(({ layerIds, ...row }) => ({ ...row, layers: layerIds.size })), unexplained, compared }
}

// The parity table for the report: one row per reason, with how much it covers in each export.
export function parityTable(blocks) {
  const rules = Object.keys(RULES).filter((rule) => blocks.some(({ report }) => report.rows.some((row) => row.rule === rule)))
  const cell = (report, rule) => { const row = report.rows.find((r) => r.rule === rule); return row ? [row.layers && row.layers + ' layers', row.fields && row.fields + ' fields', row.lines && row.lines + ' brief lines'].filter(Boolean).join(', ') : '—' }
  const lines = ['| What differs | ' + blocks.map(({ block }) => block).join(' | ') + ' | Why | Category |', '|---|' + blocks.map(() => '---|').join('') + '---|---|']
  lines.push('| **Compared** | ' + blocks.map(({ report }) => report.compared.fields + ' fields, ' + report.compared.briefLines + ' brief lines').join(' | ') + ' | | |')
  lines.push('| **Unexplained** | ' + blocks.map(({ report }) => String(report.unexplained.length)).join(' | ') + ' | Must be 0 to switch | |')
  for (const rule of rules) lines.push('| ' + rule + ' | ' + blocks.map(({ report }) => cell(report, rule)).join(' | ') + ' | ' + RULES[rule][1] + ' | ' + RULES[rule][0] + ' |')
  return lines.join('\n')
}
