// Design handoff live read: what belongs to a layer and Figma's REST API cannot read, read through the
// Plugin API the Design handoff plugin uses. The agent passes this file to Figma MCP `use_figma` as the
// code, with NODE_ID set to the layer's node id (from its link: node-id=4227-16274 is 4227:16274), and
// saves what it returns as a .json file for `design-handoff --live`.
//
// It reads, for the layer and everything inside it: annotations in full (label, markdown, category,
// pinned property types), the file's annotation categories, line caps that differ along a vector
// ("mixed"), Dev Mode measurements (listed on the node they start from), each section's corner radius,
// the order of each instance's properties and the order of each layer's bound variables (REST lists
// both in another order). It changes nothing in the file.
//
// Figma MCP leaves the hidden children of instances out of a search unless told otherwise, and the plugin's
// brief covers them, so the read turns that off. The agent copies the return into a file, so the return
// carries a checksum of its content; `design-handoff --live` refuses a file that no longer matches it.
const NODE_ID = '__NODE_ID__'
// Which chunk of the read to return, counting from 0. A section too big for one return is read in several
// runs, 0 first (it says how many there are); a small one is the one chunk, 0.
const CHUNK_GIVEN = '__CHUNK__'
const CHUNK = /^\d+$/.test(CHUNK_GIVEN) ? Number(CHUNK_GIVEN) : NaN
if (!Number.isInteger(CHUNK)) throw new Error('The chunk number must be a whole number from 0 (0 for the first chunk, or the only one); this run was given ' + JSON.stringify(CHUNK_GIVEN) + '.')

const root = await figma.getNodeByIdAsync(NODE_ID)
if (!root) throw new Error('node ' + NODE_ID + ' is not in this file (check the link, and that the layer still exists)')
let page = root
while (page && page.type !== 'PAGE') page = page.parent
if (!page) throw new Error('node ' + NODE_ID + ' is not on a page')
await figma.setCurrentPageAsync(page)
figma.skipInvisibleInstanceChildren = false

const nodes = [root, ...('findAll' in root ? root.findAll(() => true) : [])]
const annotationNodes = {}
const mixedStrokeCaps = []
const measurements = {}
const sectionRadii = {}
const propertyOrder = {}
const boundVariableOrder = {}
// Measurements: one call for the page, kept for the layers read. A call per layer takes about 20 ms each
// (110 ms with hidden children included), which puts a full read past use_figma's 60 s limit. A Figma
// without the page call falls back to the per-layer one.
const pageMeasurements = typeof page.getMeasurements === 'function'
const addMeasurement = (nodeId, m) => {
  if (m.start.node.id !== nodeId) return
  const offset = m.offset.type === 'INNER' ? { type: 'INNER', relative: m.offset.relative } : { type: 'OUTER', fixed: m.offset.fixed }
  ;(measurements[nodeId] = measurements[nodeId] || []).push({ id: m.id, start: { nodeId: m.start.node.id, side: m.start.side }, end: { nodeId: m.end.node.id, side: m.end.side }, offset, freeText: m.freeText || null })
}
if (pageMeasurements) {
  const read = new Set(nodes.map((node) => node.id))
  for (const m of page.getMeasurements()) if (read.has(m.start.node.id)) addMeasurement(m.start.node.id, m)
}
for (const node of nodes) {
  if ('annotations' in node && node.annotations && node.annotations.length > 0) {
    annotationNodes[node.id] = node.annotations.map((annotation) => ({
      label: annotation.label || '', labelMarkdown: annotation.labelMarkdown || null, categoryId: annotation.categoryId || null,
      properties: (annotation.properties || []).map((property) => ({ type: property.type })),
    }))
  }
  if ('strokeCap' in node && node.strokeCap === figma.mixed) mixedStrokeCaps.push(node.id)
  if (!pageMeasurements && typeof page.getMeasurementsForNode === 'function') for (const m of page.getMeasurementsForNode(node)) addMeasurement(node.id, m)
  if (node.boundVariables && typeof node.boundVariables === 'object') {
    const keys = Object.keys(node.boundVariables)
    if (keys.length > 1) boundVariableOrder[node.id] = keys
  }
  if (node.type === 'INSTANCE') {
    const keys = Object.keys(node.componentProperties || {})
    if (keys.length > 1) propertyOrder[node.id] = keys
  }
  if (node.type === 'SECTION' && 'topLeftRadius' in node) {
    sectionRadii[node.id] = { topLeft: node.topLeftRadius, topRight: node.topRightRadius, bottomRight: node.bottomRightRadius, bottomLeft: node.bottomLeftRadius }
  }
}
const categories = (await figma.annotations.getAnnotationCategoriesAsync()).map((category) => ({ id: category.id, label: category.label, color: category.color }))

// Figma Specs. The spec reader exists in this runtime and not in a plugin or in REST, so the text of the specs
// that belong to the layer travels in the read: those inside it, and those on the same page that name it (a
// spec often sits beside the frames, not inside them). A spec is read page by page, as Figma gives it.
const specsRead = {}
const specApi = figma.spec && typeof figma.spec.getContent === 'function' ? figma.spec : null
if (specApi) {
  const readSpecText = async (id) => {
    let content = await specApi.getContent({ specNodeId: id })
    let text = typeof content.markdown === 'string' ? content.markdown : ''
    while (content.hasMore && typeof content.linesReturned === 'number' && content.linesReturned > 0) {
      content = await specApi.getContent({ specNodeId: id, offset: (content.offset || 0) + content.linesReturned })
      if (typeof content.markdown !== 'string') break
      text += (text === '' || text.endsWith('\n') ? '' : '\n') + content.markdown
    }
    return text
  }
  const isDocument = (node) => node.type === 'SPEC_BLOCK' && (!node.specBlockType || node.specBlockType === 'DOCUMENT')
  const inside = new Set(nodes.filter(isDocument).map((node) => node.id))
  const naming = (text, name) => root.name && new RegExp('(^|[^A-Za-z0-9])' + root.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z0-9]|$)').test(name + '\n' + text)
  // One spec that cannot be read is left out; it never fails the whole read.
  const tryRead = async (id) => { try { return await readSpecText(id) } catch (error) { return null } }
  for (const node of nodes.filter(isDocument)) {
    const text = await tryRead(node.id)
    if (text !== null) specsRead[node.id] = { name: node.name, where: 'inside', text }
  }
  for (const node of page.findAllWithCriteria({ types: ['SPEC_BLOCK'] })) {
    if (inside.has(node.id) || !isDocument(node)) continue
    const text = await tryRead(node.id)
    if (text !== null && naming(text, node.name)) specsRead[node.id] = { name: node.name, where: 'names-layer', text }
  }
}
// A spec's text goes in segments of whole lines, so one long spec can be split across chunks.
const SEGMENT_CHARS = 6000
const specSegments = {}
for (const [id, spec] of Object.entries(specsRead)) {
  const segments = []
  let current = []
  let size = 0
  for (const line of spec.text.split('\n')) {
    if (current.length > 0 && size + line.length + 1 > SEGMENT_CHARS) { segments.push(current.join('\n')); current = []; size = 0 }
    current.push(line)
    size += line.length + 1
  }
  segments.push(current.join('\n'))
  specSegments[id] = segments
}
const specsWhole = Object.fromEntries(Object.entries(specsRead).map(([id, spec]) => [id, { name: spec.name, where: spec.where, markdown: spec.text }]))

// use_figma returns at most about 48,000 bytes, and a big section's read is more (the 404 section: 66,016
// bytes; Overlay: 116,822). It is returned in chunks that each fit, the layers split between them in the
// order they were read. Every run reads the whole layer again, so each chunk says which read it belongs to
// (`whole`, a checksum of all of it) and `--live` refuses chunks that do not all come from the same one.
const RETURN_LIMIT = 47000
const canonical = (value) => (Array.isArray(value) ? '[' + value.map(canonical).join(',') + ']' : value && typeof value === 'object' ? '{' + Object.keys(value).sort().map((key) => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}' : JSON.stringify(value === undefined ? null : value))
// The same checksum as src/live.mjs: keys sorted, 32-bit hash over the text's UTF-16 units, 8 hex digits.
const checksumOf = (value) => {
  const text = canonical(value)
  let hash = 5381
  for (let index = 0; index < text.length; index++) hash = ((hash * 33) ^ text.charCodeAt(index)) >>> 0
  return hash.toString(16).padStart(8, '0')
}
// Each distinct key order is listed once and a layer points at its order by position: the same few orders
// repeat on layer after layer.
const share = (byNode) => {
  const orders = [], position = new Map(), at = {}
  for (const id of Object.keys(byNode)) {
    const key = JSON.stringify(byNode[id])
    if (!position.has(key)) { position.set(key, orders.length); orders.push(byNode[id]) }
    at[id] = position.get(key)
  }
  return { orders, nodes: at }
}
const whole = checksumOf({ annotations: { categories, nodes: annotationNodes }, mixedStrokeCaps, measurements, sectionRadii, propertyOrder, boundVariableOrder, ...(specApi ? { specs: specsWhole } : {}) })

// One unit per layer that has anything to say, in reading order; a chunk holds whole units.
const caps = new Set(mixedStrokeCaps)
const units = nodes.map((node) => node.id).filter((id) => id in annotationNodes || caps.has(id) || id in measurements || id in sectionRadii || id in propertyOrder || id in boundVariableOrder)
for (const [id, segments] of Object.entries(specSegments)) segments.forEach((_, index) => units.push('spec/' + id + '/' + index))
const pick = (ids, byNode) => { const mine = new Set(ids); return Object.fromEntries(Object.keys(byNode).filter((id) => mine.has(id)).map((id) => [id, byNode[id]])) }
// The spec segments among these units, grouped by spec: { id: { name, where, count, segments: { n: text } } }.
const specsIn = (ids) => {
  const found = {}
  for (const unit of ids) {
    const at = /^spec\/(.+)\/(\d+)$/.exec(unit)
    if (!at) continue
    const [, id, index] = at
    const spec = specsRead[id]
    found[id] = found[id] || { name: spec.name, where: spec.where, count: specSegments[id].length, segments: {} }
    found[id].segments[index] = specSegments[id][Number(index)]
  }
  return found
}
const contentOf = (ids) => {
  const mine = new Set(ids)
  return { annotations: { categories, nodes: pick(ids, annotationNodes) }, mixedStrokeCaps: mixedStrokeCaps.filter((id) => mine.has(id)), measurements: pick(ids, measurements), sectionRadii: pick(ids, sectionRadii), propertyOrder: share(pick(ids, propertyOrder)), boundVariableOrder: share(pick(ids, boundVariableOrder)), ...(specApi ? { specs: specsIn(ids) } : {}) }
}
const readAt = new Date().toISOString()
const chunkOf = (ids, index, count) => {
  const content = contentOf(ids)
  return { schema: 'design-handoff-live-read', schemaVersion: 3, fileKey: figma.fileKey || null, nodeId: NODE_ID, readAt, swept: nodes.length, chunk: { index, count, whole }, ...content, checksum: checksumOf(content) }
}
// What a chunk of these layers serialises to, with the checksum and chunk numbers at their longest.
const measure = (ids) => JSON.stringify({ schema: 'design-handoff-live-read', schemaVersion: 3, fileKey: figma.fileKey || null, nodeId: NODE_ID, readAt, swept: nodes.length, chunk: { index: 999, count: 999, whole }, ...contentOf(ids), checksum: '00000000' }).length
// Chunks are filled by what they really serialise to: a chunk takes the most layers whose whole return still
// fits (the count is not known yet, so the chunk numbers are measured as three digits). The most is found by
// doubling and then halving, so a chunk is measured a handful of times, not once for every layer added to it.
const chunks = []
const fitsIn = (start, count) => measure(units.slice(start, start + count)) <= RETURN_LIMIT
for (let start = 0; start < units.length || chunks.length === 0;) {
  let fits = 1, most = units.length - start
  while (fits < most) {
    const next = Math.min(fits * 2, most)
    if (fitsIn(start, next)) fits = next
    else { most = next - 1; break }
  }
  while (fits < most) {
    const middle = Math.ceil((fits + most) / 2)
    if (fitsIn(start, middle)) fits = middle
    else most = middle - 1
  }
  chunks.push(units.slice(start, start + fits))
  start += fits
}
if (CHUNK >= chunks.length) throw new Error('The live read of ' + NODE_ID + ' has only ' + chunks.length + ' chunk' + (chunks.length === 1 ? '' : 's') + ' (0 to ' + (chunks.length - 1) + '); chunk ' + CHUNK + ' does not exist.')

const result = chunkOf(chunks[CHUNK], CHUNK, chunks.length)
const size = JSON.stringify(result).length
if (size > RETURN_LIMIT) throw new Error('Layer ' + chunks[CHUNK][0] + ' alone makes a chunk of ' + size.toLocaleString('en-US') + ' bytes, more than use_figma returns (about 48,000), and a layer cannot be split.')
return result
