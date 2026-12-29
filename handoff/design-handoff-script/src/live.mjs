// What belongs to the layer and REST cannot read, from a live read of the layer: live/read.js, run
// through Figma MCP use_figma by the agent (the same Plugin API the Design handoff plugin reads).
// Annotations in full (markdown, category, pinned properties), annotation categories, line caps that
// differ along a vector ("mixed"), measurements, a section's corner radius, and the order of each
// instance's properties. Decision
// 2026-11-02-link-handoff-parity: none of this comes from the Design System Handoff export.

export const LIVE_READ_SCHEMA = 'design-handoff-live-read'
// 1: one return holding the whole read. 2: the read in chunks, each distinct property or bound-variable order
// listed once (live/read.js); combineLiveReads turns the chunks back into the version 1 shape. 3: also the
// text of Figma Specs, in segments, covered by the checksum.
export const LIVE_READ_VERSIONS = [1, 2, 3]

// The fields live/read.js checksums, in its terms: keys sorted, a 32-bit hash over the text's UTF-16 units.
const CHECKSUMMED = ['annotations', 'mixedStrokeCaps', 'measurements', 'sectionRadii', 'propertyOrder', 'boundVariableOrder']
const canonical = (value) => (Array.isArray(value) ? '[' + value.map(canonical).join(',') + ']' : value && typeof value === 'object' ? '{' + Object.keys(value).sort().map((key) => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}' : JSON.stringify(value === undefined ? null : value))
export function liveReadChecksum(read, { specs = read.schemaVersion >= 3 && read.specs !== undefined } = {}) {
  const text = canonical(Object.fromEntries((specs ? [...CHECKSUMMED, 'specs'] : CHECKSUMMED).map((key) => [key, read[key]])))
  let hash = 5381
  for (let index = 0; index < text.length; index++) hash = ((hash * 33) ^ text.charCodeAt(index)) >>> 0
  return hash.toString(16).padStart(8, '0')
}

/**
 * The live read inside a file the agent saved. The file is Figma MCP's return as the read itself, or as the
 * tool saved it: content blocks (an array, or an object with `content`), a `result` field, or a JSON string.
 * Unwrapped here so a large return can be handed over as saved rather than retyped; checkLiveRead's
 * checksum still guards the content.
 */
export function parseLiveFile(text, label = 'the live read file') {
  const parse = (source, what = label) => { try { return JSON.parse(source) } catch { throw new Error(what + ' is not JSON' + (what === label ? '' : ' (the tool returned: ' + source.slice(0, 80).replace(/\s+/g, ' ') + ')') + '. Save what Figma MCP use_figma returned, whole.') } }
  const isText = (blocks) => Array.isArray(blocks) && blocks.length > 0 && blocks.every((block) => block && typeof block.text === 'string')
  let value = parse(text)
  for (let depth = 0; depth < 4; depth++) {
    if (typeof value === 'string') value = parse(value, label + ', once unwrapped,')
    else if (isText(value)) value = parse(value.map((block) => block.text).join(''), label + ', once unwrapped,')
    else if (value && value.schema === undefined && isText(value.content)) value = value.content
    else if (value && value.schema === undefined && typeof value.result === 'string') value = parse(value.result, label + ', once unwrapped,')
    else break
  }
  return value
}

/** Check a live read belongs to this layer: its schema, file and node. Throws with the fix. */
export function checkLiveRead(read, { fileKey, nodeId, label = 'the live read' }) {
  const rerun = ' Run live/read.js through Figma MCP use_figma on ' + nodeId + ' and save what it returns.'
  if (read?.schema !== LIVE_READ_SCHEMA) throw new Error(label + ' is not a Design handoff live read (schema ' + JSON.stringify(read?.schema) + ').' + rerun)
  if (!LIVE_READ_VERSIONS.includes(read.schemaVersion)) throw new Error(label + ' is schema version ' + read.schemaVersion + '; this script reads ' + LIVE_READ_VERSIONS.join(', ') + '.' + rerun)
  if (read.fileKey !== fileKey) throw new Error(label + ' is from file ' + read.fileKey + ', not ' + fileKey + '.' + rerun)
  if (read.nodeId !== nodeId) throw new Error(label + ' is of node ' + read.nodeId + ', not ' + nodeId + '.' + rerun)
  // A read made before the checksum existed has none. One that has it must still match: the agent copies the return by hand.
  if (read.checksum !== undefined && read.checksum !== liveReadChecksum(read)) throw new Error(label + ' does not match its own checksum (' + read.checksum + ' in the file, ' + liveReadChecksum(read) + ' for its content): it was changed after Figma returned it, most likely a copy error. Save the return exactly as given.' + rerun)
  return read
}

/**
 * The live read of a layer from the file(s) the agent saved: one version 1 read as it is, or every chunk of a
 * version 2 read, joined. Each chunk is checked on its own (checkLiveRead); together they must be exactly one
 * read of the layer, every chunk once, all from the same read. Returns the version 1 shape loadLiveRead takes.
 */
export function combineLiveReads(reads, context) {
  const labelOf = (read, index) => (reads.length > 1 && read?.chunk ? 'chunk ' + read.chunk.index + ' of the live read' : reads.length > 1 ? 'live read file ' + (index + 1) : context.label)
  reads.forEach((read, index) => checkLiveRead(read, { ...context, label: labelOf(read, index) }))
  if (reads.length === 1 && reads[0].schemaVersion === 1) return reads[0]
  const rerun = ' Run live/read.js through Figma MCP use_figma on ' + context.nodeId + ' again, for every chunk, and save each return.'
  if (reads.some((read) => read.schemaVersion !== reads[0].schemaVersion || read.schemaVersion < 2 || !read.chunk)) throw new Error('The live read files are not all chunks of one version 2 or 3 read (a version 1 read is one file on its own).' + rerun)
  const { count, whole } = reads[0].chunk
  if (reads.some((read) => read.chunk.count !== count || read.chunk.whole !== whole)) throw new Error('The live read chunks are not the same read: the layer changed between runs, or two reads were mixed.' + rerun)
  const byIndex = new Map()
  for (const read of reads) {
    if (byIndex.has(read.chunk.index)) throw new Error('Chunk ' + read.chunk.index + ' of ' + count + ' was given more than once.')
    byIndex.set(read.chunk.index, read)
  }
  for (let index = 0; index < count; index++) if (!byIndex.has(index)) throw new Error('Chunk ' + index + ' of ' + count + ' is missing.' + rerun)
  const ordered = [...byIndex.entries()].sort(([one], [two]) => one - two).map(([, read]) => read)
  const decode = (field) => Object.fromEntries(Object.entries(field?.nodes ?? {}).map(([id, at]) => [id, field.orders[at]]))
  const joined = {
    schema: LIVE_READ_SCHEMA, schemaVersion: 1, fileKey: ordered[0].fileKey, nodeId: ordered[0].nodeId, readAt: ordered[0].readAt,
    annotations: { categories: ordered[0].annotations?.categories ?? [], nodes: Object.assign({}, ...ordered.map((read) => read.annotations?.nodes)) },
    mixedStrokeCaps: ordered.flatMap((read) => read.mixedStrokeCaps ?? []),
    measurements: Object.assign({}, ...ordered.map((read) => read.measurements)),
    sectionRadii: Object.assign({}, ...ordered.map((read) => read.sectionRadii)),
    propertyOrder: Object.assign({}, ...ordered.map((read) => decode(read.propertyOrder))),
    boundVariableOrder: Object.assign({}, ...ordered.map((read) => decode(read.boundVariableOrder))),
  }
  // Version 3: a spec's text arrives in segments, in any chunk; every segment of every spec must be there.
  // A runtime with no spec reader sends no `specs` at all; the joined read then has none either.
  const hasSpecs = ordered[0].schemaVersion >= 3 && ordered.some((read) => read.specs !== undefined)
  if (hasSpecs) {
    const found = {}
    for (const read of ordered) {
      for (const [id, spec] of Object.entries(read.specs ?? {})) {
        found[id] = found[id] ?? { name: spec.name, where: spec.where, count: spec.count, segments: {} }
        Object.assign(found[id].segments, spec.segments)
      }
    }
    joined.specs = Object.fromEntries(Object.entries(found).map(([id, spec]) => {
      const parts = Array.from({ length: spec.count }, (_, index) => spec.segments[index])
      const missing = parts.findIndex((part) => part === undefined)
      if (missing >= 0) throw new Error('Part ' + missing + ' of the text of spec ' + id + ' is missing from the chunks given.' + rerun)
      return [id, { name: spec.name, where: spec.where, markdown: parts.join('\n') }]
    }))
  }
  if (liveReadChecksum(joined, { specs: hasSpecs }) !== whole) throw new Error('The live read chunks joined do not match the checksum of the whole read (' + whole + '): a chunk is out of date or was changed.' + rerun)
  return joined
}

export function loadLiveRead(read) {
  const annotationNodes = read.annotations?.nodes ?? {}
  const mixedStrokeCaps = new Set(read.mixedStrokeCaps ?? [])
  const measurements = read.measurements ?? {}
  const sectionRadii = read.sectionRadii ?? {}
  const propertyOrder = read.propertyOrder ?? {}
  const boundVariableOrder = read.boundVariableOrder ?? {}
  const specs = read.specs ?? {}
  // A layer inside an instance (I<instance>;…;<source>) may be listed under its source node.
  const byNode = (has, get, id) => (has(id) ? get(id) : id.startsWith('I') && has(id.slice(id.lastIndexOf(';') + 1)) ? get(id.slice(id.lastIndexOf(';') + 1)) : undefined)
  return {
    readAt: read.readAt,
    // REST gives each annotation's label; the live read gives the rest. A label that differs means the
    // layer changed between the two reads: the REST labels stand and `stale` says so.
    annotations: (id, rest) => {
      const plain = rest.map((annotation) => ({ labelMarkdown: null, categoryId: null, properties: [], ...annotation }))
      if (!rest.length) return { annotations: plain }
      const entries = byNode((key) => key in annotationNodes, (key) => annotationNodes[key], id)
      const current = entries?.length === rest.length && entries.every((entry, index) => entry.label.trim() === (rest[index].label ?? '').trim())
      return current ? { annotations: structuredClone(entries) } : { annotations: plain, stale: true }
    },
    strokeCapMixed: (id) => byNode((key) => mixedStrokeCaps.has(key), () => true, id) ?? false,
    annotationCategories: () => structuredClone(read.annotations?.categories ?? []),
    measurements: (id) => structuredClone(measurements[id] ?? []),
    sectionRadius: (id) => (sectionRadii[id] ? { ...sectionRadii[id] } : null),
    propertyOrder: (id) => propertyOrder[id] ?? null,
    boundVariableOrder: (id) => boundVariableOrder[id] ?? null,
    // Figma Specs: the text of those inside the layer and of those on the page that name it. A read made
    // before specs were carried has none, and the export says its spec text is unavailable, as before.
    hasSpecReader: () => read.specs !== undefined,
    spec: (id) => (specs[id] ? { ...specs[id] } : null),
    specsNamingLayer: () => Object.entries(specs).filter(([, spec]) => spec.where === 'names-layer').map(([id, spec]) => ({ id, ...spec })),
  }
}
