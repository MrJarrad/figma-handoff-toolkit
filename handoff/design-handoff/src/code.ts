type RunMsg =
  | { type: 'action'; id: string; variables?: boolean; runId: number }
  | { type: 'resize'; height: number }
  | { type: 'navigate'; nodeId: string }
const TOOL_ID = "dc3ab240-0835-4446-958a-66d242c837b3"
const DISPLAY_NAME = "Design handoff"
const SHARED_NAMESPACE = 'designhandoff'
const HANDOFF_SCHEMA_VERSION = 13
const HANDOFF_SCHEMA_VERSION_WITH_SPECS = 14
const HANDOFF_SCHEMA_VERSION_WITH_MEDIA = 15
const HANDOFF_SCHEMA_VERSION_WITH_MEASUREMENTS = 16
const HANDOFF_SCHEMA_VERSION_WITH_COMPONENT_PROPERTIES = 17
const HANDOFF_SCHEMA_VERSION_WITH_PLACED_INSTANCES = 18

// Dev Mode measurements, read from the current page: those that start from this node, so each is listed once.
type MeasurementJson = { id: string; start: { nodeId: string; side: string }; end: { nodeId: string; name: string; side: string }; offset: { type: 'INNER'; relative: number } | { type: 'OUTER'; fixed: number }; freeText: string | null }
function measurementEntries(node: SceneNode): MeasurementJson[] {
  const page = figma.currentPage as PageNode & { getMeasurementsForNode?: (node: SceneNode) => Measurement[] }
  if (typeof page.getMeasurementsForNode !== 'function') return []
  try {
    return page.getMeasurementsForNode(node).filter((m) => m.start.node.id === node.id).map((m) => ({
      id: m.id, start: { nodeId: m.start.node.id, side: m.start.side }, end: { nodeId: m.end.node.id, name: m.end.node.name, side: m.end.side },
      offset: m.offset.type === 'INNER' ? { type: 'INNER' as const, relative: m.offset.relative } : { type: 'OUTER' as const, fixed: m.offset.fixed }, freeText: m.freeText || null,
    }))
  } catch { return [] }
}
const NAMING_POLICY_VERSION = '3'
const UNITS_POLICY_VERSION = '5'
const TYPE_RAMP_POLICY_VERSION = '1'
const MODE_POLICY_VERSION = '3'
const RESPONSIVE_POLICY_VERSION = '1'
const FINGERPRINT_POLICY_VERSION = '1'
const SNAPSHOT_META_KEY = 'diffSnapshotMeta'
const SNAPSHOT_CHUNK_PREFIX = 'diffSnapshotChunk.'
const SNAPSHOT_CHUNK_SIZE = 8000
// Specs (SPEC_BLOCK) go into the export; node kinds outside the known design types (a code layer, or
// anything newer than these typings) are listed as built reference and never read as design.
// figma.spec is absent from the published typings and the public Plugin API (typings 1.142.0, manifest
// permissions, Proposed API page); Figma documents it only for the MCP use_figma runtime. It is declared
// locally and feature-detected; an export without it says so and points at the spec index.
type SpecContent = { markdown?: string; offset?: number; linesReturned?: number; hasMore?: boolean }
type SpecApi = { getContent?: (args: { specNodeId: string; offset?: number }) => Promise<SpecContent> }
type SpecEntry = { id: string; name: string; markdown: string | null; markdownUnavailable?: string }
type BuiltReferenceEntry = { id: string; name: string; type: string }
// The media list: one entry per visible image or video fill, so a build knows what each spot
// needs (layer, size on screen, crop). It lists the media only: no file bytes, no alt text.
// Video has no hash: the REST API gives no reference for it, and the script's export must match this one.
type MediaEntry = { nodeId: string; layerName: string; nodePath: string; kind: 'image' | 'video'; hash: string | null; scaleMode: string; imageTransform?: number[][]; scalingFactor?: number; rotation?: number; renderedSize: { width: number; height: number } }
function mediaEntries(node: SceneNode, nodePath: string): MediaEntry[] {
  if (!('fills' in node)) return []
  const fills = (node as GeometryMixin).fills
  if (!Array.isArray(fills)) return []
  const entries: MediaEntry[] = []
  for (const fill of fills as Paint[]) {
    if (fill.visible === false || (fill.type !== 'IMAGE' && fill.type !== 'VIDEO')) continue
    const media = fill as ImagePaint
    const entry: MediaEntry = { nodeId: node.id, layerName: node.name, nodePath, kind: fill.type === 'IMAGE' ? 'image' : 'video', hash: fill.type === 'IMAGE' ? media.imageHash : null, scaleMode: media.scaleMode, renderedSize: { width: node.width, height: node.height } }
    if (media.scaleMode === 'CROP' && media.imageTransform) entry.imageTransform = media.imageTransform.map((row) => [...row])
    if (media.scaleMode === 'TILE' && typeof media.scalingFactor === 'number') entry.scalingFactor = media.scalingFactor
    if (media.rotation) entry.rotation = media.rotation
    entries.push(entry)
  }
  return entries
}
function mediaBriefLines(media: readonly MediaEntry[]): string[] {
  if (media.length === 0) return []
  const lines = ['## Media', '', 'Every image and video fill, with its size on screen and crop. Listed only: the files are not in this export.', '']
  for (const entry of media) {
    const px = (value: number) => String(Math.round(value * 100) / 100)
    const details = [entry.kind, entry.scaleMode, px(entry.renderedSize.width) + '×' + px(entry.renderedSize.height)]
    if (entry.imageTransform) details.push('crop ' + JSON.stringify(entry.imageTransform))
    if (entry.scalingFactor !== undefined) details.push('tile ×' + entry.scalingFactor)
    if (entry.rotation) details.push('rotated ' + entry.rotation + '°')
    lines.push('- **' + entry.layerName + '** — ' + entry.nodePath + ' (' + details.join(', ') + ')' + (entry.hash ? ' `' + entry.hash + '`' : '') + ' #' + entry.nodeId)
  }
  lines.push('')
  return lines
}
// Every property the Figma properties panel shows, nested exposed instances included.
// A component set (or a plain component) lists its own properties; each instance inside it that the
// panel exposes (`isExposedInstance`) lists its properties too, under the chain of exposed instances that
// leads to it. An instance that is not exposed is not in the panel, so its insides are left out. Placed
// instances in a page frame are not listed here: their values are the `props()` on each instance line.
type PropertyDefinitionJson = { type: string; defaultValue?: unknown; variantOptions?: string[] }
type PropertyEntryJson = { type: string; value: unknown; overridden: boolean; default?: unknown; options?: string[] }
type PropertyTreeNode = {
  id: string; name: string; type: string
  component?: { exposed?: boolean; props: Record<string, PropertyEntryJson>; sourceId?: string; sourceName?: string; setName?: string | null }
  componentPropertyDefinitions?: Record<string, PropertyDefinitionJson>
  children?: PropertyTreeNode[]
}
type ComponentPropertyRow = {
  key: string; owner: string; ownerPath: string; nodeId: string; property: string; type: string
  value: unknown; componentDefault: unknown; options?: string[]; source: 'own' | 'exposed'
  buildClass: { proposed: string; basis: string }; cms: { proposed: string; basis: string }; open: boolean
}
const PROPERTY_STATE_NAMES = /^(state|status|hover|hovered|pressed|focus|focused|active|disabled)$/i
const PROPERTY_STATE_VALUES = /^(default|hover|hovered|pressed|focus|focused|active|disabled|selected|activated|deactivated)$/i
const PROPERTY_RESPONSIVE_NAMES = /^(device|breakpoint|viewport|screen|size-class)$/i
const PROPERTY_RESPONSIVE_VALUES = /^(xs|sm|md|lg|xl|xxl|mobile|tablet|desktop)$/i
function classifyComponentProperty(ownerLeaf: string, name: string, type: string, options: string[] | undefined): Pick<ComponentPropertyRow, 'buildClass' | 'cms' | 'open'> {
  if (type === 'VARIANT' && (PROPERTY_STATE_NAMES.test(name) || (options && options.length > 1 && options.every((option) => PROPERTY_STATE_VALUES.test(option) || /^(hover|press|focus)/i.test(option))))) {
    return { buildClass: { proposed: 'state', basis: 'the property switches interaction states' }, cms: { proposed: 'no', basis: 'a state is set by the visitor, not an editor' }, open: false }
  }
  if (type === 'VARIANT' && (PROPERTY_RESPONSIVE_NAMES.test(name) || (options && options.length > 1 && options.every((option) => PROPERTY_RESPONSIVE_VALUES.test(option))))) {
    return { buildClass: { proposed: 'responsive', basis: 'the property switches device or breakpoint' }, cms: { proposed: 'no', basis: 'built as breakpoints, not chosen per entry' }, open: false }
  }
  if (/spacer/i.test(ownerLeaf)) {
    return { buildClass: { proposed: 'build prop', basis: 'a spacer property is spacing (margin or gap on the block it edges)' }, cms: { proposed: 'no', basis: 'spacing is a design decision, not editor content' }, open: false }
  }
  if (type === 'TEXT') {
    return { buildClass: { proposed: 'build prop', basis: 'a text property is the block\'s copy' }, cms: { proposed: 'yes', basis: 'copy is filled per use' }, open: false }
  }
  return { buildClass: { proposed: 'build prop', basis: 'no state, breakpoint or spacer reading; the Props-by-default default' }, cms: { proposed: 'yes', basis: 'an option a designer sets per use; whether an editor may is a ruling' }, open: true }
}
function collectComponentProperties(roots: readonly PropertyTreeNode[]): ComponentPropertyRow[] {
  const rows: ComponentPropertyRow[] = []
  const clean = (key: string) => key.replace(/#\d+:\d+$/, '')
  const add = (owner: string, ownerPath: string, nodeId: string, property: string, source: 'own' | 'exposed', entry: { type: string; value: unknown; componentDefault: unknown; options?: string[] }) => {
    const leaf = ownerPath.split(' › ').pop() as string
    const row: ComponentPropertyRow = { key: nodeId + ':' + property, owner, ownerPath, nodeId, property, type: entry.type, value: entry.value, componentDefault: entry.componentDefault, source, ...classifyComponentProperty(leaf, property, entry.type, entry.options) }
    if (entry.options) row.options = entry.options
    rows.push(row)
  }
  // Inside a definition: only the chain of exposed instances is in the panel.
  const exposedInside = (node: PropertyTreeNode, owner: string, path: string) => {
    for (const child of node.children ?? []) {
      if (child.component) {
        if (!child.component.exposed) continue
        const childPath = path + ' › ' + child.name
        for (const [key, prop] of Object.entries(child.component.props)) add(owner, childPath, child.id, clean(key), 'exposed', { type: prop.type, value: prop.value, componentDefault: prop.default, options: prop.options })
        exposedInside(child, owner, childPath)
      } else exposedInside(child, owner, path)
    }
  }
  const walk = (node: PropertyTreeNode) => {
    if (node.type === 'COMPONENT_SET' || (node.type === 'COMPONENT' && node.componentPropertyDefinitions)) {
      for (const [key, definition] of Object.entries(node.componentPropertyDefinitions ?? {})) add(node.name, node.name, node.id, clean(key), 'own', { type: definition.type, value: definition.defaultValue, componentDefault: definition.defaultValue, options: definition.variantOptions })
      // Every variant holds the same nested instances; the first one is read.
      const holder = node.type === 'COMPONENT_SET' ? (node.children ?? [])[0] : node
      if (holder) exposedInside(holder, node.name, node.name)
      return
    }
    for (const child of node.children ?? []) walk(child)
  }
  roots.forEach(walk)
  return rows
}
function componentPropertyBriefLines(rows: readonly ComponentPropertyRow[]): string[] {
  if (rows.length === 0) return []
  const show = showPropertyValue
  const lines = ['### Component Properties', '', 'Every property the Figma properties panel shows, nested exposed instances included, as the block ships it. Being in this table is what says a property is shown in the panel; Source says whether it is the component\'s own (own) or exposed from a nested instance (exposed). Build class (Props by default) and CMS follow-through are proposed from the property, not decided: an open one is an ask in the link-run notes, and a build takes the proposal until it is answered.', '',
    '| Owner | Node | Property | Type | Value | Component default | Options | Source | Build class | Follows to CMS |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |']
  for (const row of rows) lines.push('| ' + row.ownerPath + ' | #' + row.nodeId + ' | ' + row.property + ' | ' + row.type + ' | ' + show(row.value) + ' | ' + show(row.componentDefault) + ' | ' + (row.options ? row.options.map((option) => '`' + option + '`').join(', ') : '—') + ' | ' + row.source + ' | ' + row.buildClass.proposed + (row.open ? ' (open)' : '') + ' | ' + row.cms.proposed + (row.open ? ' (open)' : '') + ' |')
  lines.push('')
  return lines
}
type PlacedPropertyRow = {
  key: string; instancePath: string; nodeId: string; placementId: string; component: string; property: string; type: string
  value: unknown; blockValue: unknown; blockKnown: boolean; swappedHere: boolean; componentDefault: unknown; options?: string[]
  source: 'own' | 'exposed' | 'nested'; changedHere: boolean
}
type PlacedPlacement = { nodeId: string; name: string; component: string; changed: number; unknown: number }
type PlacedInstances = { rows: PlacedPropertyRow[]; placements: PlacedPlacement[] }
type PlacedBlockLookup = (placedId: string) => Promise<{ sourceId: string; props: Record<string, unknown> } | null>
function showPropertyValue(value: unknown): string {
  return value === undefined ? '—' : typeof value === 'string' ? '`' + value.replace(/\|/g, '\\|') + '`' : String(value)
}
// The same place inside the outermost placed instance's main component. A nested layer's id is
// `I<outermost instance>;<id in its main>` (an `I` and a `;` for each instance level below), so dropping the
// outermost instance id names it in the main — and the main is what the component ships at that place.
function blockNodeId(placedId: string): string | null {
  const parts = placedId.replace(/^I/, '').split(';')
  if (parts.length < 2) return null
  const tail = parts.slice(1)
  return tail.length === 1 ? tail[0] : 'I' + tail.join(';')
}
// Every instance placed in the layout (outside any component definition) and every setting on it, at any depth.
// The outermost placed instance is compared with its component's own default; a nested one with the same place in
// the outermost instance's main component (a different component there is `swappedHere`; a main this file cannot
// read leaves the block value unknown). Settings the placement changes are `changedHere`.
async function collectPlacedInstances(roots: readonly PropertyTreeNode[], lookup: PlacedBlockLookup): Promise<PlacedInstances> {
  const rows: PlacedPropertyRow[] = []
  const placements: PlacedPlacement[] = []
  const clean = (key: string) => key.replace(/#\d+:\d+$/, '')
  const visit = async (node: PropertyTreeNode, path: readonly string[], placement: PlacedPlacement | null): Promise<void> => {
    if (node.type === 'COMPONENT' || node.type === 'COMPONENT_SET') return
    let next = path
    let current = placement
    if (node.component) {
      const nested = placement !== null
      next = nested ? [...path, node.name] : [node.name]
      if (!placement) {
        current = { nodeId: node.id, name: node.name, component: node.component.setName || node.component.sourceName || node.name, changed: 0, unknown: 0 }
        placements.push(current)
      }
      const target = current as PlacedPlacement
      const ownMain = node.id.indexOf(';') === -1
      const block = ownMain ? null : await lookup(node.id)
      const swapped = block !== null && block.sourceId !== node.component.sourceId
      for (const [key, prop] of Object.entries(node.component.props)) {
        const property = clean(key)
        let blockValue: unknown = null
        let blockKnown = true
        let changed = false
        if (ownMain) {
          blockKnown = prop.default !== undefined
          blockValue = blockKnown ? prop.default : null
          changed = blockKnown && String(prop.value) !== String(prop.default)
        } else if (block === null) {
          blockKnown = false
        } else if (swapped) {
          changed = true
        } else if (property in block.props) {
          blockValue = block.props[property]
          changed = String(prop.value) !== String(blockValue)
        } else blockKnown = false
        if (changed) target.changed += 1
        if (!blockKnown) target.unknown += 1
        const row: PlacedPropertyRow = {
          key: node.id + ':' + property, instancePath: next.join(' › '), nodeId: node.id, placementId: target.nodeId, component: node.component.setName || node.component.sourceName || node.name,
          property, type: prop.type, value: prop.value, blockValue, blockKnown, swappedHere: swapped, componentDefault: prop.default,
          source: !nested ? 'own' : node.component.exposed ? 'exposed' : 'nested', changedHere: changed,
        }
        if (prop.options) row.options = prop.options
        rows.push(row)
      }
    }
    for (const child of node.children ?? []) await visit(child, next, current)
  }
  for (const root of roots) await visit(root, [], null)
  return { rows, placements }
}
function placedInstanceBriefLines(placed: PlacedInstances): string[] {
  if (placed.placements.length === 0) return []
  const lines = ['### Placed Instances', '', 'Where a component is placed in this layout it uses the component\'s own settings: every setting not listed here uses the component\'s own. Listed is only what a placement changes, the value here against the component\'s. The complete list is `placedInstances[]` in the JSON.', '']
  const changed = placed.rows.filter((row) => row.changedHere)
  if (changed.length > 0) {
    lines.push('| Placement | Node | Property | Type | Value here | Component value | Source |', '| --- | --- | --- | --- | --- | --- | --- |')
    for (const row of changed) lines.push('| ' + row.instancePath + ' | #' + row.nodeId + ' | ' + row.property + ' | ' + row.type + ' | ' + showPropertyValue(row.value) + ' | ' + (row.swappedHere ? '(swapped here)' : showPropertyValue(row.blockValue)) + ' | ' + row.source + ' |')
    lines.push('')
  }
  const byComponent = new Map<string, { unchanged: number; unknown: number }>()
  for (const placement of placed.placements) {
    const entry = byComponent.get(placement.component) || { unchanged: 0, unknown: 0 }
    if (placement.changed === 0) entry.unchanged += 1
    entry.unknown += placement.unknown
    byComponent.set(placement.component, entry)
  }
  byComponent.forEach((entry, component) => {
    if (entry.unchanged > 0) lines.push('- ' + component + ': ' + entry.unchanged + (entry.unchanged === 1 ? ' placement uses' : ' placements use') + ' the component\'s settings unchanged.')
    if (entry.unknown > 0) lines.push('- ' + component + ': ' + entry.unknown + (entry.unknown === 1 ? ' setting' : ' settings') + ' could not be compared with the component\'s own (the component, or the one it sits in, is in a library this export cannot read).')
  })
  lines.push('')
  return lines
}
// figma.fileKey needs enablePrivatePluginApi (set in the manifest, which also enables it for plugins
// imported from their manifest); an install without it has no key, so a spec is located by node id +
// file name (figma.root.name) and the key is named only when Figma provides it.
type SpecFile = { name: string; key?: string }
function nodeKind(type: string): 'spec' | 'design' | 'builtReference' {
  if (type === 'SPEC_BLOCK') return 'spec'
  const known = ['SLICE', 'FRAME', 'GROUP', 'COMPONENT_SET', 'COMPONENT', 'INSTANCE', 'BOOLEAN_OPERATION', 'VECTOR', 'STAR', 'LINE', 'ELLIPSE', 'POLYGON', 'RECTANGLE', 'TEXT', 'TEXT_PATH', 'TRANSFORM_GROUP', 'STICKY', 'CONNECTOR', 'SHAPE_WITH_TEXT', 'CODE_BLOCK', 'STAMP', 'WIDGET', 'EMBED', 'LINK_UNFURL', 'MEDIA', 'SECTION', 'HIGHLIGHT', 'WASHI_TAPE', 'TABLE', 'SLIDE', 'SLIDE_ROW', 'SLIDE_GRID', 'SLOT', 'INTERACTIVE_SLIDE_ELEMENT']
  return known.indexOf(type) !== -1 ? 'design' : 'builtReference'
}
function designChildren(node: SceneNode): SceneNode[] {
  return 'children' in node ? (node as FrameNode).children.filter((child) => nodeKind(child.type) === 'design') : []
}
async function readSpec(node: { id: string; name: string }, specApi: SpecApi | undefined): Promise<SpecEntry> {
  if (!specApi || typeof specApi.getContent !== 'function') return { id: node.id, name: node.name, markdown: null, markdownUnavailable: 'api-absent' }
  try {
    // getContent pages long specs: follow hasMore from offset + linesReturned until the end or no progress.
    let content = await specApi.getContent({ specNodeId: node.id })
    if (!content || typeof content.markdown !== 'string') return { id: node.id, name: node.name, markdown: null, markdownUnavailable: 'error: getContent returned no markdown' }
    let markdown = content.markdown
    while (content.hasMore && typeof content.linesReturned === 'number' && content.linesReturned > 0) {
      const offset = (content.offset ?? 0) + content.linesReturned
      content = await specApi.getContent({ specNodeId: node.id, offset })
      if (!content || typeof content.markdown !== 'string') break
      markdown += (markdown === '' || markdown.endsWith('\n') ? '' : '\n') + content.markdown
    }
    return { id: node.id, name: node.name, markdown }
  } catch (e) {
    return { id: node.id, name: node.name, markdown: null, markdownUnavailable: 'error: ' + (e && typeof (e as { message?: unknown }).message === 'string' ? (e as { message: string }).message : String(e)) }
  }
}
function specUnavailableLine(spec: SpecEntry, file: SpecFile): string {
  const why = spec.markdownUnavailable && spec.markdownUnavailable.startsWith('error: ')
    ? 'figma.spec.getContent failed: ' + spec.markdownUnavailable.slice('error: '.length)
    : "Figma doesn't give plugins spec text"
  const where = 'Read it from the spec index entry for node ' + spec.id + ' in file ' + file.name + (file.key ? ' (key ' + file.key + ')' : '') + '.'
  return '_Spec text not exported (' + why + '). ' + where + '_'
}
function specBriefLines(specs: readonly SpecEntry[], builtReference: readonly BuiltReferenceEntry[], file: SpecFile = { name: '' }): string[] {
  const lines: string[] = []
  if (specs.length > 0) {
    lines.push('## Specs', '')
    for (const spec of specs) {
      lines.push('### ' + spec.name + ' #' + spec.id, '', spec.markdown !== null ? spec.markdown : specUnavailableLine(spec, file), '')
    }
  }
  if (builtReference.length > 0) {
    lines.push('## Built reference', '', 'Code layers and other non-design node kinds. Listed for context; not read as design.', '')
    for (const item of builtReference) lines.push('- **' + item.name + '** (' + item.type + ') #' + item.id)
    lines.push('')
  }
  return lines
}

type TokenBindingProvenance = { variableId: string; variableName: string; collectionId: string; collectionName: string; collectionPresentInLocalExport: boolean; source: 'direct' }
type TokenValidationFinding = { code: 'MISSING_VARIABLE' | 'MISSING_COLLECTION' | 'COLLECTION_ABSENT_FROM_LOCAL_EXPORT' | 'INHERITED_BINDING_UNVERIFIED'; pointer: string; nodeId: string; propertyPath: string; detail: string }
type NodeSnapshot = { nodeId: string; name: string; type: string; parentId: string | null; siblingIndex: number; geometry: string; layout: string; bindings: string; annotations: string; descriptions: string; text: string; component: string; emitted: string }
type FrameSnapshotItem = { nodeId: string; name: string; contentSignature: string; textStrings?: Record<string, string>; tokenBindings?: Record<string, string>; nodes?: NodeSnapshot[] }
type FrameDiffItem = { nodeId: string; name: string; previousName?: string }
type FrameChangedItem = FrameDiffItem & { before: string; after: string }
type NodeChangeItem = FrameDiffItem & { category: 'geometry' | 'layout' | 'bindings' | 'annotations' | 'descriptions' | 'text' | 'component' | 'contentChanged'; before: string; after: string }
type FrameSnapshotChanges = {
  baseline: { available: boolean; generatedAt: string | null; contentHash: string | null }
  frames: { added: FrameDiffItem[]; removed: FrameDiffItem[]; renamed: FrameDiffItem[]; contentChanged: FrameChangedItem[] }
  nodes: { available: boolean; added: FrameDiffItem[]; removed: FrameDiffItem[]; renamed: FrameDiffItem[]; moved: (FrameDiffItem & { beforeParentId: string | null; afterParentId: string | null })[]; reordered: (FrameDiffItem & { parentId: string | null; beforeIndex: number; afterIndex: number })[]; changed: NodeChangeItem[] }
  policyChanges: { field: string; before: string; after: string }[]
  summary: { added: number; removed: number; renamed: number; moved: number; reordered: number; geometryChanged: number; layoutChanged: number; bindingChanged: number; annotationChanged: number; descriptionChanged: number; textChanged: number; componentChanged: number; contentChanged: number; policyChanged: number }
}
type FrameDiffSnapshot = { version: 1 | 2 | 3; subjectKey?: string; rootNodeIds?: string[]; generatedAt: string; contentHash: string; unitsPolicyVersion?: string; namingPolicyVersion?: string; modePolicyVersion?: string; responsivePolicyVersion?: string; frames: FrameSnapshotItem[] }
type CodeName = { value: string; source: 'manual' | 'derived' }
type ScaleNormalization = { status: 'resolved' | 'ambiguous'; sourceScale: 'fraction-0-1' | 'percent-0-100' | null; conversionStrategy: 'identity' | 'divide-by-100' | null }
type UnitHint = { storedUnit: 'raw-number' | null; sourceUnit: 'px' | 'raw-number' | null; buildUnit: 'px' | 'rem' | 'unitless' | 'em' | '%' | null; conversionStrategy: 'identity' | 'divide-by-root-font-size' | 'divide-by-associated-font-size' | 'divide-by-100' | null; rootFontSizePx?: number; convertedValue?: number; rawValue?: number; sourceScale?: ScaleNormalization['sourceScale']; normalizedValue?: number; normalizedFraction?: number; percentageValue?: number; normalizationStatus?: ScaleNormalization['status']; inheritedFrom?: { variableId: string; variableKey: string; variableName: string; collectionId: string; collectionKey: string; collectionName: string; resolutionStatus: string }; confidence: 'high' | 'medium' | 'low' | 'none'; source: 'scope' | 'type' | 'name' | 'context' | 'inherited' | 'unresolved'; policy: string }
type ResponsiveSample = { modeId: string; modeName: string; family: string | null; widthPx: number | null; heightPx: number | null; layoutVariant: 'default' | 'flush' | 'sidebar-main' | 'sidebar-main-flush'; rawPx: number | null; buildRem: number | null }
type ResponsiveRule = { layoutVariant: ResponsiveSample['layoutVariant']; strategy: 'fluid-clamp' | 'mode-stepped' | 'fixed' | 'sample-only' | 'unresolved' | 'viewport-width' | 'viewport-height'; samples: ResponsiveSample[]; minRem?: number; maxRem?: number; viewportFraction?: number; css?: string; fit?: { maxErrorRem: number; toleranceRem: number } }
type DesignSystemFingerprint = { designSystemStateHash: string; counts: { collections: number; variables: number; styles: number } }
type ComposeColorExpression = { type: 'VARIABLE_EXPRESSION'; expressionFunction: 'COMPOSE_COLOR'; expressionArguments: [VariableAlias, VariableAlias] }
type ComposeColorPair = { color: VariableAlias; opacity: VariableAlias }
type ComposeColorLike = ComposeColorExpression | ComposeColorPair
const namingPolicy = {
  version: NAMING_POLICY_VERSION,
  input: 'Full slash-delimited variable name plus its collection family/name.',
  transformations: ['Split on slash.', 'Trim segments.', 'Split camelCase and acronym boundaries.', 'Replace non-alphanumeric runs with separators.', 'Lowercase all words.', 'Drop one leading segment when its normalized value is core.', 'After normalization, drop a leading variable path segment when it equals the normalized collection family/name.', 'Collapse an immediately preceding normalized segment when the next segment is identical or begins with the preceding segment plus a hyphen.'],
  manualPrecedence: 'A non-empty variable.codeSyntax value is emitted unchanged with source manual; otherwise the derived value is emitted.',
  examples: [{ collection: 'color', input: 'color/background/default/primary', WEB: '--background-default-primary', ANDROID: 'background_default_primary', iOS: 'backgroundDefaultPrimary' }],
}
const unitsPolicy = {
  version: UNITS_POLICY_VERSION,
  statement: 'Figma stores numeric values, not responsive CSS or platform units. storedUnit/sourceUnit describe the raw design value; buildUnit is a recommendation.',
  rootFontSizePx: 16,
  rules: ['Opacity and explicit percentage semantics infer one scale per collection/group cohort.', 'Classified FLOAT modes carry deterministic build cells.', 'Effect blur radii remain px and integral grid column counts remain unitless.', 'Aliases inherit terminal type, scope, name, collection, and cohort semantics.', 'Contextual pixel line height and letter spacing convert using the known font size.'],
}
const typeRampPolicy = { version: TYPE_RAMP_POLICY_VERSION, statement: 'Typography preserves exact Figma values and binding provenance while exposing contextual developer-ready values.' }
const responsivePolicy = { version: RESPONSIVE_POLICY_VERSION, rootFontSizePx: 16, fitToleranceRem: 0.125, statement: 'Figma mode values remain source samples; endpoint clamps are recommendations only when every sample fits.' }
const fingerprintPolicy = {
  version: FINGERPRINT_POLICY_VERSION,
  hashAlgorithm: 'SHA-256',
  encoding: 'UTF-8',
  fieldsInScope: {
    variables: ['identity(key, fallback id)', 'id', 'key', 'name', 'collection identity/name', 'type', 'scopes', 'manual codeSyntax', 'ordered mode IDs/names/parent IDs/raw values; aliases represented by target variable IDs'],
    styles: ['identity(key, fallback id)', 'id', 'key', 'type', 'name', 'properties including variable alias target IDs'],
  },
  volatileExclusions: ['generatedAt', 'usage', 'diff/changes', 'publish status', 'descriptions', 'derived naming', 'unit hints', 'responsive behavior', 'contextual typography', 'consumer data', 'contentHash'],
  objectKeys: 'Recursively sorted lexicographically.',
  numbers: 'Finite numbers use decimal form rounded to at most 12 fractional places with trailing zeroes removed; negative zero is 0.',
  identityAndSorting: 'Identity and primary sort use key, falling back to id only when key is absent; id and key remain fingerprint values.',
  arrays: 'Collection modes retain Figma order; scopes and top-level variable/style state records are sorted lexicographically; all other arrays retain semantic source order.',
}
const contentHashPolicy = { version: '1', hashAlgorithm: 'SHA-256', encoding: 'UTF-8', serialization: 'The same canonical serializer as fingerprint.policy.', stablePayload: 'Schema/contract/lane, document and page identity, selected node IDs/names, options, current design-system state hash, policy metadata, companion identity excluding generation time, and the structured selected layer tree.', exclusions: ['Every object property named contentHash.', 'Every object property named generatedAt.', 'Every object property named changes.', 'Changelog Markdown and time-derived export filenames.'] }
// No depth limit — walk the full tree
let isExecuting = false

function words(value: string): string[] { return value.trim().replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean).map((word) => word.toLowerCase()) }
function deriveCodeSyntax(fullName: string, collectionName: string, manual: { WEB?: string; ANDROID?: string; iOS?: string }): { WEB: CodeName; ANDROID: CodeName; iOS: CodeName } {
  const normalized = fullName.split('/').map(words).filter((segment) => segment.length > 0)
  let segments = normalized[0]?.join('-') === 'core' ? normalized.slice(1) : normalized
  const collectionSegments = collectionName.split('/').map((part) => words(part).join('-')).filter(Boolean)
  const collectionWithoutCore = collectionSegments[0] === 'core' ? collectionSegments.slice(1) : collectionSegments
  const families = new Set([collectionWithoutCore.join('-'), collectionWithoutCore[collectionWithoutCore.length - 1]].filter(Boolean))
  if (segments.length > 1 && families.has(segments[0].join('-'))) segments = segments.slice(1)
  const collapsed = segments.reduce<string[][]>((result, segment) => { const previous = result[result.length - 1]?.join('-'); const current = segment.join('-'); if (previous && (current === previous || current.startsWith(previous + '-'))) result[result.length - 1] = segment; else result.push(segment); return result }, [])
  const allWords = collapsed.reduce<string[]>((result, segment) => result.concat(segment), [])
  const web = '--' + collapsed.map((segment) => segment.join('-')).join('-'); const android = allWords.join('_'); const ios = allWords.map((word, index) => index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return { WEB: manual.WEB ? { value: manual.WEB, source: 'manual' } : { value: web || '--token', source: 'derived' }, ANDROID: manual.ANDROID ? { value: manual.ANDROID, source: 'manual' } : { value: android || 'token', source: 'derived' }, iOS: manual.iOS ? { value: manual.iOS, source: 'manual' } : { value: ios || 'token', source: 'derived' } }
}
function rounded(value: number): number { return Math.round(value * 1000000) / 1000000 }
function snapToPercent(fraction: number): number { const nearest = Math.round(fraction * 100) / 100; return Math.abs(fraction - nearest) <= 0.005 ? nearest : Math.round(fraction * 1000) / 1000 }
function parseViewportDescription(description: string): { axis: 'width' | 'height'; percent: number } | null { const m = description.match(/(\d+)\s*%\s+of\s+screen\s+(width|height)/i); return m ? { axis: m[2].toLowerCase() as 'width' | 'height', percent: Number(m[1]) } : null }
function inferScale(values: readonly number[]): ScaleNormalization { if (!values.length || values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) return { status: 'ambiguous', sourceScale: null, conversionStrategy: null }; return values.every((value) => value <= 1) ? { status: 'resolved', sourceScale: 'fraction-0-1', conversionStrategy: 'identity' } : { status: 'resolved', sourceScale: 'percent-0-100', conversionStrategy: 'divide-by-100' } }
function inferUnitHint(type: string, scopes: readonly string[], name: string, rawValue?: number, associatedFontSizePx?: number, scale?: ScaleNormalization, inheritedFrom?: UnitHint['inheritedFrom']): UnitHint {
  if (type !== 'FLOAT') return { storedUnit: null, sourceUnit: null, buildUnit: null, conversionStrategy: null, confidence: 'none', source: 'unresolved', policy: 'Units do not apply to this variable type.' }
  const terms = words(name); const has = (...values: string[]): boolean => values.some((value) => terms.includes(value)); const withValue = (value: number | undefined): { convertedValue?: number } => value === undefined || !Number.isFinite(value) ? {} : { convertedValue: rounded(value) }; const base = { storedUnit: 'raw-number' as const, ...(rawValue === undefined ? {} : { rawValue: rounded(rawValue) }), ...(inheritedFrom ? { inheritedFrom } : {}) }; const source = (fallback: UnitHint['source']): UnitHint['source'] => inheritedFrom ? 'inherited' : fallback
  if (scopes.includes('STROKE_FLOAT') || has('stroke', 'border', 'outline')) return { ...base, sourceUnit: 'px', buildUnit: 'px', conversionStrategy: 'identity', ...withValue(rawValue), confidence: scopes.includes('STROKE_FLOAT') ? 'high' : 'medium', source: scopes.includes('STROKE_FLOAT') ? 'scope' : 'name', policy: 'Border and stroke widths remain px.' }
  if (scopes.includes('EFFECT_FLOAT') || (has('blur') && (has('radius') || terms.length <= 2))) return { ...base, sourceUnit: 'px', buildUnit: 'px', conversionStrategy: 'identity', ...withValue(rawValue), confidence: 'high', source: source(scopes.includes('EFFECT_FLOAT') ? 'scope' : 'name'), policy: 'Effect blur radius remains px.' }
  const columnCount = (has('grid') && has('columns')) || (has('column') && has('count')) || has('columncount')
  if (columnCount && (rawValue === undefined || Number.isInteger(rawValue))) return { ...base, sourceUnit: 'raw-number', buildUnit: 'unitless', conversionStrategy: 'identity', ...withValue(rawValue), confidence: 'high', source: source('name'), policy: 'Integral grid column counts are unitless.' }
  if (has('breakpoint', 'device', 'viewport', 'screen')) return { ...base, sourceUnit: 'px', buildUnit: 'px', conversionStrategy: 'identity', ...withValue(rawValue), confidence: 'high', source: 'name', policy: 'Breakpoint and device/viewport/screen dimensions remain px.' }
  if (scopes.includes('FONT_SIZE') || (has('font') && has('size'))) return { ...base, sourceUnit: 'px', buildUnit: 'rem', conversionStrategy: 'divide-by-root-font-size', rootFontSizePx: 16, ...withValue(rawValue === undefined ? undefined : rawValue / 16), confidence: scopes.includes('FONT_SIZE') ? 'high' : 'medium', source: scopes.includes('FONT_SIZE') ? 'scope' : 'name', policy: 'Font size is recommended in rem relative to the root font size.' }
  if ((has('line') && has('height')) || has('lineheight')) return { ...base, sourceUnit: 'px', buildUnit: 'unitless', conversionStrategy: 'divide-by-associated-font-size', ...withValue(rawValue === undefined || !associatedFontSizePx ? undefined : rawValue / associatedFontSizePx), confidence: associatedFontSizePx ? 'high' : 'medium', source: associatedFontSizePx ? 'context' : 'name', policy: 'Line height is unitless; conversion requires an associated font size.' }
  if ((has('letter') && has('spacing')) || has('letterspacing')) return { ...base, sourceUnit: 'px', buildUnit: 'em', conversionStrategy: 'divide-by-associated-font-size', ...withValue(rawValue === undefined || !associatedFontSizePx ? undefined : rawValue / associatedFontSizePx), confidence: associatedFontSizePx ? 'high' : 'medium', source: associatedFontSizePx ? 'context' : 'name', policy: 'Letter spacing is recommended in em; conversion requires an associated font size.' }
  const opacity = scopes.includes('OPACITY') || has('opacity', 'alpha'); const percentage = has('percent', 'percentage', 'pct', 'proportion')
  if (opacity || percentage) { const normalization = scale ?? inferScale(rawValue === undefined ? [] : [rawValue]); const fraction = normalization.status === 'resolved' && rawValue !== undefined ? rounded(normalization.sourceScale === 'percent-0-100' ? rawValue / 100 : rawValue) : undefined; return { ...base, sourceUnit: 'raw-number', buildUnit: opacity ? 'unitless' : '%', conversionStrategy: normalization.conversionStrategy, sourceScale: normalization.sourceScale, normalizationStatus: normalization.status, ...(opacity && fraction !== undefined ? { normalizedValue: fraction, convertedValue: fraction } : {}), ...(!opacity && fraction !== undefined ? { normalizedFraction: fraction, percentageValue: rounded(fraction * 100), convertedValue: rounded(fraction * 100) } : {}), confidence: normalization.status === 'resolved' ? 'high' : 'none', source: source(normalization.status === 'resolved' ? scopes.includes('OPACITY') ? 'scope' : 'name' : 'unresolved'), policy: normalization.status === 'resolved' ? 'Scale inferred from all concrete terminal mode values.' : 'Scale is ambiguous; raw value is preserved without normalization.' } }
  const dimensionalScope = scopes.find((scope) => scope === 'WIDTH_HEIGHT' || scope === 'GAP' || scope === 'CORNER_RADIUS')
  if (dimensionalScope || has('spacing', 'space', 'gap', 'gutter', 'padding', 'margin', 'radius', 'width', 'height', 'size', 'dimension')) return { ...base, sourceUnit: 'px', buildUnit: 'rem', conversionStrategy: 'divide-by-root-font-size', rootFontSizePx: 16, ...withValue(rawValue === undefined ? undefined : rawValue / 16), confidence: dimensionalScope ? 'high' : 'medium', source: dimensionalScope ? 'scope' : 'name', policy: 'Spacing, gaps, dimensions, and radii are recommended in rem relative to the root font size.' }
  return { ...base, sourceUnit: 'raw-number', buildUnit: null, conversionStrategy: null, confidence: 'none', source: 'unresolved', policy: 'No deterministic build-unit signal.' }
}
function cohortFamily(name: string): string { const parts = name.split('/').map((part) => words(part).join('-')).filter(Boolean); return parts.length > 1 ? parts[0] : (parts[0]?.replace(/-?\d+$/, '') || 'ungrouped') }
function buildValue(raw: unknown, hint: UnitHint): Record<string, unknown> { if (hint.buildUnit === null || hint.conversionStrategy === null || hint.convertedValue === undefined) return { status: 'unresolved', raw, confidence: hint.confidence, source: hint.source }; const suffix = hint.buildUnit === 'unitless' ? '' : hint.buildUnit === '%' ? '%' : hint.buildUnit; return { status: 'resolved', raw, value: hint.convertedValue, unit: hint.buildUnit, css: String(hint.convertedValue) + suffix, conversionStrategy: hint.conversionStrategy, sourceScale: hint.sourceScale, confidence: hint.confidence, source: hint.source, inheritedFrom: hint.inheritedFrom } }

function textDecorationLengthCss(field: { unit: 'PIXELS' | 'PERCENT'; value: number } | { unit: 'AUTO' } | null | undefined): string | undefined {
  if (!field) return undefined
  if (field.unit === 'AUTO') return 'auto'
  if (field.unit === 'PERCENT') return rounded((field as { value: number }).value / 100) + 'em'
  if (field.unit === 'PIXELS') return rounded((field as { value: number }).value) + 'px'
  return undefined
}
// Underline/strikethrough is on/off via textDecoration; the designer-authored percentages
// (style/thickness/offset/skipInk/color) live on separate node-level fields that are only
// meaningful when textDecoration is UNDERLINE. Feature-detected because TextStyle (shared
// text styles) does not expose these fields in @figma/plugin-typings 1.138.0 — only TextNode
// (and StyledTextSegment) does.
function buildTextDecorationDetail(source: {
  textDecoration?: unknown
  textDecorationStyle?: unknown
  textDecorationOffset?: unknown
  textDecorationThickness?: unknown
  textDecorationColor?: unknown
  textDecorationSkipInk?: unknown
}): Record<string, unknown> | undefined {
  const decoration = source.textDecoration as string
  if (decoration !== 'UNDERLINE' && decoration !== 'STRIKETHROUGH') return undefined
  const unresolved: string[] = []
  const has = (key: string) => key in source
  const style = has('textDecorationStyle') ? (source.textDecorationStyle as string | null) : (unresolved.push('style'), null)
  const offset = has('textDecorationOffset') ? (source.textDecorationOffset as { unit: string; value?: number } | null) : (unresolved.push('offset'), null)
  const thickness = has('textDecorationThickness') ? (source.textDecorationThickness as { unit: string; value?: number } | null) : (unresolved.push('thickness'), null)
  const skipInk = has('textDecorationSkipInk') ? (source.textDecorationSkipInk as boolean | null) : (unresolved.push('skipInk'), null)
  const color = has('textDecorationColor') ? (source.textDecorationColor as { value: unknown } | null) : (unresolved.push('color'), null)
  const detail: Record<string, unknown> = { decoration: decoration.toLowerCase() }
  if (style) detail.style = style.toLowerCase()
  if (thickness) detail.thickness = thickness
  if (offset) detail.offset = offset
  if (skipInk !== null && skipInk !== undefined) detail.skipInk = skipInk
  if (color) detail.color = (color.value === 'AUTO' ? 'auto' : color.value)
  const css: Record<string, string> = {}
  if (style) css.textDecorationStyle = style.toLowerCase()
  const thicknessCss = textDecorationLengthCss(thickness as never); if (thicknessCss) css.textDecorationThickness = thicknessCss
  const offsetCss = textDecorationLengthCss(offset as never); if (offsetCss) css.textUnderlineOffset = offsetCss
  if (skipInk !== null && skipInk !== undefined) css.textDecorationSkipInk = skipInk ? 'auto' : 'none'
  if (color) css.textDecorationColor = color.value === 'AUTO' ? 'currentColor' : 'rgba-paint'
  if (Object.keys(css).length > 0) detail.css = css
  if (unresolved.length > 0) detail.unresolved = unresolved
  return detail
}

function contextualTypography(fontSize: unknown, lineHeight: unknown, letterSpacing: unknown, sourceContext: string): Record<string, unknown> {
  const size = typeof fontSize === 'number' && Number.isFinite(fontSize) ? fontSize : null; const result: Record<string, unknown> = { fontSize: size === null ? { raw: String(fontSize), status: 'mixed-or-unresolved' } : { raw: size, px: size, rem: rounded(size / 16), conversion: { strategy: 'divide-by-root-font-size', rootFontSizePx: 16, source: sourceContext } } }
  if (lineHeight && typeof lineHeight === 'object' && 'unit' in lineHeight) { const value = lineHeight as { unit: string; value?: number }; result.lineHeight = value.unit === 'AUTO' ? { raw: lineHeight, unit: 'AUTO', preserved: true } : value.unit === 'PIXELS' && typeof value.value === 'number' ? { raw: lineHeight, unit: 'PIXELS', px: value.value, ...(size === null ? { status: 'context-unresolved' } : { unitlessRatio: rounded(value.value / size), conversion: { strategy: 'divide-by-associated-font-size', fontSizePx: size, source: sourceContext } }) } : value.unit === 'PERCENT' && typeof value.value === 'number' ? { raw: lineHeight, unit: 'PERCENT', percentageValue: value.value, normalizedFraction: rounded(value.value / 100), conversion: { strategy: 'divide-by-100', source: 'figma-percent-semantics' } } : { raw: String(lineHeight), status: 'mixed-or-unresolved' } }
  if (letterSpacing && typeof letterSpacing === 'object' && 'unit' in letterSpacing) { const value = letterSpacing as { unit: string; value?: number }; result.letterSpacing = value.unit === 'PIXELS' && typeof value.value === 'number' ? { raw: letterSpacing, unit: 'PIXELS', px: value.value, ...(size === null ? { status: 'context-unresolved' } : { em: rounded(value.value / size), conversion: { strategy: 'divide-by-associated-font-size', fontSizePx: size, source: sourceContext } }) } : value.unit === 'PERCENT' && typeof value.value === 'number' ? { raw: letterSpacing, unit: 'PERCENT', percentageValue: value.value, em: rounded(value.value / 100), conversion: { strategy: 'percent-of-font-size-to-em', source: 'figma-percent-semantics' } } : { raw: String(letterSpacing), status: 'mixed-or-unresolved' } }
  return result
}
function responsiveRules(samples: ResponsiveSample[], allowViewport: boolean = true): ResponsiveRule[] {
  const RATIO_TOLERANCE = 0.005
  const constantRatio = (group: ResponsiveSample[], ref: 'widthPx' | 'heightPx'): number | null => {
    const pairs = group.filter((s) => s.rawPx !== null && s[ref] !== null && s[ref]! > 0)
    if (pairs.length < 2) return null
    const ratios = pairs.map((s) => s.rawPx! / s[ref]!)
    const first = ratios[0]
    if (ratios.every((r) => Math.abs(r - first) <= RATIO_TOLERANCE)) return snapToPercent(first)
    return null
  }
  const variants: ResponsiveSample['layoutVariant'][] = ['default', 'flush', 'sidebar-main', 'sidebar-main-flush']
  const rules: ResponsiveRule[] = []
  for (const layoutVariant of variants) { const group = samples.filter((sample) => sample.layoutVariant === layoutVariant).sort((a, b) => (a.widthPx ?? Infinity) - (b.widthPx ?? Infinity) || a.modeId.localeCompare(b.modeId)); if (!group.length) continue; if (group.length === 1) { const s = group[0]; if (s.buildRem !== null) { rules.push({ layoutVariant, strategy: 'fixed', samples: group, minRem: s.buildRem, maxRem: s.buildRem }); } else { rules.push({ layoutVariant, strategy: 'sample-only', samples: group }); } continue } const numericBuildRems = group.filter((s) => s.buildRem !== null).map((s) => s.buildRem as number); if (numericBuildRems.length > 0 && new Set(numericBuildRems).size === 1) { rules.push({ layoutVariant, strategy: 'fixed', samples: group, minRem: numericBuildRems[0], maxRem: numericBuildRems[0] }); continue } if (allowViewport) { const vwFraction = constantRatio(group, 'widthPx'); if (vwFraction !== null) { rules.push({ layoutVariant, strategy: 'viewport-width', samples: group, viewportFraction: vwFraction, css: String(rounded(vwFraction * 100)) + 'vw' }); continue } const vhFraction = constantRatio(group, 'heightPx'); if (vhFraction !== null) { rules.push({ layoutVariant, strategy: 'viewport-height', samples: group, viewportFraction: vhFraction, css: String(rounded(vhFraction * 100)) + 'dvh' }); continue } } if (group.some((sample) => sample.widthPx === null || sample.buildRem === null)) { rules.push({ layoutVariant, strategy: 'unresolved', samples: group }); continue } const values = group.map((sample) => sample.buildRem as number); if (new Set(values).size === 1) { rules.push({ layoutVariant, strategy: 'fixed', samples: group, minRem: values[0], maxRem: values[0] }); continue } if (!group.every((sample, index) => index === 0 || (sample.widthPx as number) > (group[index - 1].widthPx as number)) || !values.every((value, index) => index === 0 || value >= values[index - 1])) { rules.push({ layoutVariant, strategy: 'mode-stepped', samples: group }); continue } const first = group[0]; const last = group[group.length - 1]; const slope = rounded(((last.buildRem as number) - (first.buildRem as number)) / ((last.widthPx as number) - (first.widthPx as number))); const intercept = rounded((first.buildRem as number) - slope * (first.widthPx as number)); const maxErrorRem = rounded(Math.max(...group.map((sample) => Math.abs((sample.buildRem as number) - (slope * (sample.widthPx as number) + intercept))))); if (maxErrorRem > 0.125) { rules.push({ layoutVariant, strategy: 'mode-stepped', samples: group, fit: { maxErrorRem, toleranceRem: 0.125 } }); continue } const minRem = Math.min(...values); const maxRem = Math.max(...values); rules.push({ layoutVariant, strategy: 'fluid-clamp', samples: group, minRem, maxRem, css: 'clamp(' + minRem + 'rem, ' + rounded(slope * 100) + 'vw + ' + intercept + 'rem, ' + maxRem + 'rem)', fit: { maxErrorRem, toleranceRem: 0.125 } }) }
  return rules
}
const policyFixtures = { opacity50: inferUnitHint('FLOAT', ['OPACITY'], 'opacity', 50, undefined, inferScale([50])), opacityPoint5: inferUnitHint('FLOAT', ['OPACITY'], 'opacity', 0.5, undefined, inferScale([0.5])), percentagePoint5: inferUnitHint('FLOAT', [], 'percentage', 0.5, undefined, inferScale([0.5])), font16: inferUnitHint('FLOAT', ['FONT_SIZE'], 'font-size', 16), gap24: inferUnitHint('FLOAT', ['GAP'], 'gap', 24), lineHeight24Over16: inferUnitHint('FLOAT', [], 'line-height', 24, 16), letterSpacingPoint32Over16: inferUnitHint('FLOAT', [], 'letter-spacing', 0.32, 16), fluidGap: responsiveRules([{ modeId: 'sm', modeName: 'sm', family: 'sm', widthPx: 320, heightPx: null, layoutVariant: 'default', rawPx: 16, buildRem: 1 }, { modeId: 'lg', modeName: 'lg', family: 'lg', widthPx: 1280, heightPx: null, layoutVariant: 'default', rawPx: 32, buildRem: 2 }])[0] }

function colorToHex(value: RGB | RGBA): string {
  const channel = (number: number): string => Math.round(Math.max(0, Math.min(1, number)) * 255).toString(16).padStart(2, '0').toUpperCase()
  return `#${channel(value.r)}${channel(value.g)}${channel(value.b)}${'a' in value ? channel(value.a) : 'FF'}`
}
function safeValue(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return value
  if ('r' in value && 'g' in value && 'b' in value) return colorToHex(value as RGB | RGBA)
  if (Array.isArray(value)) return value.map(safeValue)
  const result: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value)) result[key] = safeValue(child)
  return result
}
function isAlias(value: unknown): value is VariableAlias {
  return typeof value === 'object' && value !== null && 'type' in value && value.type === 'VARIABLE_ALIAS' && 'id' in value && typeof value.id === 'string'
}
// A COMPOSE_COLOR value reaches the plugin API (and the Design System Handoff export) as a bare
// { color, opacity } pair since 16 Sep 2026; older reads wrapped it as a VARIABLE_EXPRESSION. Both are
// read the same way — same detection as design-system-handoff's composeColorArguments.
function composeColorArguments(value: unknown): [VariableAlias, VariableAlias] | null {
  if (typeof value !== 'object' || value === null) return null
  const expression = value as Record<string, unknown>
  if ('type' in expression && expression.type === 'VARIABLE_EXPRESSION' && expression.expressionFunction === 'COMPOSE_COLOR' && Array.isArray(expression.expressionArguments) && expression.expressionArguments.length === 2 && isAlias(expression.expressionArguments[0]) && isAlias(expression.expressionArguments[1])) {
    return [expression.expressionArguments[0], expression.expressionArguments[1]]
  }
  if ('color' in expression && 'opacity' in expression && isAlias(expression.color) && isAlias(expression.opacity)) return [expression.color, expression.opacity]
  return null
}
function isComposeColorExpression(value: unknown): value is ComposeColorLike {
  return composeColorArguments(value) !== null
}
function identity(item: { key: string; id: string }): string { return item.key || item.id }
function normalizeNumber(value: number): string {
  if (!Number.isFinite(value)) return JSON.stringify(String(value))
  if (Object.is(value, -0)) return '0'
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(12).replace(/0+$/, '').replace(/\.$/, '')
}
function canonicalSerialize(value: unknown, excludedKeys: ReadonlySet<string> = new Set()): string {
  if (value === null) return 'null'
  if (typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value)
  if (typeof value === 'number') return normalizeNumber(value)
  if (value === undefined) return 'null'
  if (Array.isArray(value)) return `[${value.map((item) => canonicalSerialize(item, excludedKeys)).join(',')}]`
  if (typeof value === 'object') {
    const object = value as Record<string, unknown>
    const keys = Object.keys(object).filter((key) => !excludedKeys.has(key) && object[key] !== undefined).sort()
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalSerialize(object[key], excludedKeys)}`).join(',')}}`
  }
  return JSON.stringify(String(value))
}

// Pure SHA-256 keeps hashing deterministic in plugin sandboxes without Web Crypto.
function sha256(text: string): string {
  const source = unescape(encodeURIComponent(text))
  const byteLength = source.length
  const paddedLength = Math.ceil((byteLength + 9) / 64) * 64
  const bytes = new Uint8Array(paddedLength)
  for (let index = 0; index < byteLength; index += 1) bytes[index] = source.charCodeAt(index)
  bytes[byteLength] = 0x80
  const bitLength = byteLength * 8
  for (let index = 0; index < 8; index += 1) bytes[paddedLength - 1 - index] = Math.floor(bitLength / Math.pow(256, index)) & 0xff
  const constants = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]
  const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
  const rotate = (value: number, amount: number): number => value >>> amount | value << (32 - amount)
  const schedule = new Array<number>(64)
  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      const position = offset + index * 4
      schedule[index] = bytes[position] << 24 | bytes[position + 1] << 16 | bytes[position + 2] << 8 | bytes[position + 3]
    }
    for (let index = 16; index < 64; index += 1) {
      const s0 = rotate(schedule[index - 15], 7) ^ rotate(schedule[index - 15], 18) ^ schedule[index - 15] >>> 3
      const s1 = rotate(schedule[index - 2], 17) ^ rotate(schedule[index - 2], 19) ^ schedule[index - 2] >>> 10
      schedule[index] = (schedule[index - 16] + s0 + schedule[index - 7] + s1) | 0
    }
    let a = hash[0]; let b = hash[1]; let c = hash[2]; let d = hash[3]; let e = hash[4]; let f = hash[5]; let g = hash[6]; let h = hash[7]
    for (let index = 0; index < 64; index += 1) {
      const sum1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25)
      const choice = e & f ^ ~e & g
      const temp1 = (h + sum1 + choice + constants[index] + schedule[index]) | 0
      const sum0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22)
      const majority = a & b ^ a & c ^ b & c
      const temp2 = (sum0 + majority) | 0
      h = g; g = f; f = e; e = (d + temp1) | 0; d = c; c = b; b = a; a = (temp1 + temp2) | 0
    }
    hash[0] = (hash[0] + a) | 0; hash[1] = (hash[1] + b) | 0; hash[2] = (hash[2] + c) | 0; hash[3] = (hash[3] + d) | 0
    hash[4] = (hash[4] + e) | 0; hash[5] = (hash[5] + f) | 0; hash[6] = (hash[6] + g) | 0; hash[7] = (hash[7] + h) | 0
  }
  return hash.map((value) => (value >>> 0).toString(16).padStart(8, '0')).join('')
}

function aliasesAsIds(value: unknown): unknown {
  if (isAlias(value)) return { type: 'VARIABLE_ALIAS', id: value.id }
  if (Array.isArray(value)) return value.map(aliasesAsIds)
  if (typeof value !== 'object' || value === null) return safeValue(value)
  const result: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value)) result[key] = aliasesAsIds(child)
  return result
}

// The design-system state fingerprint must hash the design system's raw content only — never
// a plugin's own derived/build representation of it. design-handoff and design-system-handoff
// each maintain an independent `buildTextDecorationDetail` (different return shapes: this file's
// returns `undefined` for a plain style; design-system-handoff's always returns an object, so a
// plain style's `.value` is `null`) — feeding either derived shape into the fingerprint makes the
// two plugins' hashes diverge for identical design-system content, since canonicalSerialize drops
// `undefined` keys but keeps `null` ones. Both files call this identically, right before pushing
// into the fingerprint-only styleState, replacing the derived detail object with the raw source
// fields (independent of either plugin's own UNITS_POLICY_VERSION/other policy constants, and of
// either plugin's own derived-object convention).
function fingerprintStyleProperties(type: string, styleInput: unknown, raw: unknown): unknown {
  const style = styleInput as { textDecorationStyle?: unknown; textDecorationOffset?: unknown; textDecorationThickness?: unknown; textDecorationColor?: unknown; textDecorationSkipInk?: unknown }
  if (type !== 'TEXT' || typeof raw !== 'object' || raw === null) return raw
  const { textDecorationDetail: _drop, ...rest } = raw as Record<string, unknown>
  return {
    ...rest,
    textDecorationStyle: 'textDecorationStyle' in style ? style.textDecorationStyle ?? null : null,
    textDecorationOffset: 'textDecorationOffset' in style ? style.textDecorationOffset ?? null : null,
    textDecorationThickness: 'textDecorationThickness' in style ? style.textDecorationThickness ?? null : null,
    textDecorationColor: 'textDecorationColor' in style ? style.textDecorationColor ?? null : null,
    textDecorationSkipInk: 'textDecorationSkipInk' in style ? style.textDecorationSkipInk ?? null : null,
  }
}

function subjectSnapshotKeys(subjectKey: string): { meta: string; chunks: string } { return { meta: SNAPSHOT_META_KEY + '.' + subjectKey, chunks: SNAPSHOT_CHUNK_PREFIX + subjectKey + '.' } }
function readFrameSnapshot(metaKey: string, chunkPrefix: string): FrameDiffSnapshot | null {
  try {
    const metadata = JSON.parse(figma.root.getPluginData(metaKey) || 'null') as { chunks?: number } | null
    if (!metadata?.chunks || metadata.chunks < 1) return null
    let json = ''
    for (let index = 0; index < metadata.chunks; index += 1) json += figma.root.getPluginData(`${chunkPrefix}${index}`)
    const parsed = JSON.parse(json) as FrameDiffSnapshot
    return parsed.version === 1 || parsed.version === 2 || parsed.version === 3 ? parsed : null
  } catch { return null }
}

function loadFrameSnapshot(subjectKey: string, rootNodeIds: readonly string[]): FrameDiffSnapshot | null {
  const keys = subjectSnapshotKeys(subjectKey)
  const subjectSnapshot = readFrameSnapshot(keys.meta, keys.chunks)
  const expected = [...rootNodeIds].sort().join('|')
  if (subjectSnapshot && [...(subjectSnapshot.rootNodeIds ?? subjectSnapshot.frames.map((frame) => frame.nodeId))].sort().join('|') === expected) return subjectSnapshot
  const legacy = readFrameSnapshot(SNAPSHOT_META_KEY, SNAPSHOT_CHUNK_PREFIX)
  const legacyIds = [...(legacy?.rootNodeIds ?? legacy?.frames.map((frame) => frame.nodeId) ?? [])].sort().join('|')
  return legacy && legacyIds === expected ? legacy : null
}

function persistFrameSnapshot(subjectKey: string, snapshot: FrameDiffSnapshot): void {
  const keys = subjectSnapshotKeys(subjectKey)
  const previousMetaText = figma.root.getPluginData(keys.meta)
  let previousChunks = 0
  try { previousChunks = (JSON.parse(previousMetaText || 'null') as { chunks?: number } | null)?.chunks ?? 0 } catch { previousChunks = 0 }
  const json = JSON.stringify(snapshot)
  const chunks = Math.ceil(json.length / SNAPSHOT_CHUNK_SIZE)
  for (let index = 0; index < chunks; index += 1) figma.root.setPluginData(`${keys.chunks}${index}`, json.slice(index * SNAPSHOT_CHUNK_SIZE, (index + 1) * SNAPSHOT_CHUNK_SIZE))
  for (let index = chunks; index < previousChunks; index += 1) figma.root.setPluginData(`${keys.chunks}${index}`, '')
  figma.root.setPluginData(keys.meta, JSON.stringify({ version: snapshot.version, subjectKey, chunks, generatedAt: snapshot.generatedAt, contentHash: snapshot.contentHash }))
}

function compareFrames(previous: FrameSnapshotItem[], current: FrameSnapshotItem[]): FrameSnapshotChanges['frames'] {
  const before = new Map(previous.map(item => [item.nodeId, item]))
  const after = new Map(current.map(item => [item.nodeId, item]))
  const added: FrameDiffItem[] = []
  const removed: FrameDiffItem[] = []
  const renamed: FrameDiffItem[] = []
  const contentChanged: FrameChangedItem[] = []
  // Only report frames as "added" if they share at least one nodeId with the previous snapshot
  // (otherwise a different selection would cause phantom adds/removes)
  const hasOverlap = current.some(item => before.has(item.nodeId))
  for (const item of current) {
    const old = before.get(item.nodeId)
    if (!old) { if (hasOverlap) added.push({ nodeId: item.nodeId, name: item.name }); continue }
    if (old.name !== item.name) renamed.push({ nodeId: item.nodeId, name: item.name, previousName: old.name })
    if (old.contentSignature !== item.contentSignature) {
      const entry: FrameChangedItem = { nodeId: item.nodeId, name: item.name, before: old.contentSignature, after: item.contentSignature }
      // Diff text strings
      const oldTexts = old.textStrings ?? {}
      const newTexts = item.textStrings ?? {}
      const textDiffs: string[] = []
      for (const [id, newVal] of Object.entries(newTexts)) {
        const oldVal = oldTexts[id]
        if (oldVal !== undefined && oldVal !== newVal) textDiffs.push(id + ': "' + oldVal.slice(0, 40) + '" → "' + newVal.slice(0, 40) + '"')
        else if (oldVal === undefined) textDiffs.push(id + ': added "' + newVal.slice(0, 40) + '"')
      }
      for (const id of Object.keys(oldTexts)) { if (!(id in newTexts)) textDiffs.push(id + ': removed') }
      // Diff token bindings
      const oldTokens = old.tokenBindings ?? {}
      const newTokens = item.tokenBindings ?? {}
      const tokenDiffs: string[] = []
      for (const [id, newVal] of Object.entries(newTokens)) {
        const oldVal = oldTokens[id]
        if (oldVal !== undefined && oldVal !== newVal) tokenDiffs.push(id + ': ' + oldVal + ' → ' + newVal)
        else if (oldVal === undefined) tokenDiffs.push(id + ': bound to ' + newVal)
      }
      for (const id of Object.keys(oldTokens)) { if (!(id in newTokens)) tokenDiffs.push(id + ': unbound') }
      if (textDiffs.length > 0 || tokenDiffs.length > 0) {
        (entry as Record<string, unknown>).textDiffs = textDiffs;
        (entry as Record<string, unknown>).tokenDiffs = tokenDiffs
      }
      contentChanged.push(entry)
    }
  }
  for (const item of previous) if (!after.has(item.nodeId) && hasOverlap) removed.push({ nodeId: item.nodeId, name: item.name })
  return { added, removed, renamed, contentChanged }
}

function compareSnapshotNodes(previous: FrameSnapshotItem[], current: FrameSnapshotItem[]): FrameSnapshotChanges['nodes'] {
  const oldNodes = new Map<string, NodeSnapshot>()
  const newNodes = new Map<string, NodeSnapshot>()
  for (const frame of previous) for (const node of frame.nodes ?? []) oldNodes.set(node.nodeId, node)
  for (const frame of current) for (const node of frame.nodes ?? []) newNodes.set(node.nodeId, node)
  const result: FrameSnapshotChanges['nodes'] = { available: true, added: [], removed: [], renamed: [], moved: [], reordered: [], changed: [] }
  for (const node of newNodes.values()) {
    const old = oldNodes.get(node.nodeId)
    if (!old) { result.added.push({ nodeId: node.nodeId, name: node.name }); continue }
    if (old.name !== node.name) result.renamed.push({ nodeId: node.nodeId, name: node.name, previousName: old.name })
    if (old.parentId !== node.parentId) result.moved.push({ nodeId: node.nodeId, name: node.name, beforeParentId: old.parentId, afterParentId: node.parentId })
    else if (old.siblingIndex !== node.siblingIndex) result.reordered.push({ nodeId: node.nodeId, name: node.name, parentId: node.parentId, beforeIndex: old.siblingIndex, afterIndex: node.siblingIndex })
    const categories: readonly ('geometry' | 'layout' | 'bindings' | 'annotations' | 'descriptions' | 'text' | 'component')[] = ['geometry', 'layout', 'bindings', 'annotations', 'descriptions', 'text', 'component']
    let categorized = false
    for (const category of categories) {
      if (old[category] === node[category]) continue
      categorized = true
      result.changed.push({ nodeId: node.nodeId, name: node.name, category, before: old[category], after: node[category] })
    }
    if (!categorized && old.emitted !== node.emitted) result.changed.push({ nodeId: node.nodeId, name: node.name, category: 'contentChanged', before: old.emitted, after: node.emitted })
  }
  for (const node of oldNodes.values()) if (!newNodes.has(node.nodeId)) result.removed.push({ nodeId: node.nodeId, name: node.name })
  return result
}

async function computeDesignSystemFingerprint(): Promise<DesignSystemFingerprint> {
  // A host without the live design system (the link-run script) supplies the Design
  // System Handoff export's own fingerprint; colour values rebuilt from its hex would hash differently.
  const hosted = (figma as unknown as { designSystemFingerprint?: DesignSystemFingerprint }).designSystemFingerprint
  if (hosted) return hosted
  const [localCollections, paintStyles, textStyles, effectStyles, gridStyles] = await Promise.all([
    figma.variables.getLocalVariableCollectionsAsync(), figma.getLocalPaintStylesAsync(), figma.getLocalTextStylesAsync(), figma.getLocalEffectStylesAsync(), figma.getLocalGridStylesAsync(),
  ])
  const variableState: unknown[] = []
  let variableCount = 0
  for (const collection of localCollections) {
    const extension = collection.isExtension ? collection as unknown as ExtendedVariableCollection : null
    for (const variableId of collection.variableIds) {
      const variable = await figma.variables.getVariableByIdAsync(variableId)
      if (!variable) continue
      variableCount += 1
      const effectiveValues = collection.isExtension ? await variable.valuesByModeForCollectionAsync(collection) : variable.valuesByMode
      const manualCodeSyntax = { ...variable.codeSyntax }
      const stateModes = collection.modes.map((mode) => ({ id: mode.modeId, name: mode.name, parentModeId: extension?.modes.find((item) => item.modeId === mode.modeId)?.parentModeId ?? null, raw: aliasesAsIds(effectiveValues[mode.modeId]) }))
      variableState.push({ identity: identity(variable), id: variable.id, key: variable.key, name: variable.name, collection: { identity: identity(collection), id: collection.id, key: collection.key, name: collection.name }, type: variable.resolvedType, scopes: [...variable.scopes].sort(), codeSyntax: manualCodeSyntax, modes: stateModes })
    }
  }
  const styleGroups: Record<StyleType, BaseStyle[]> = { PAINT: paintStyles, TEXT: textStyles, EFFECT: effectStyles, GRID: gridStyles }
  const styleState: unknown[] = []
  for (const type of ['PAINT', 'TEXT', 'EFFECT', 'GRID'] as const) for (const style of styleGroups[type]) {
    let rawProperties: unknown
    if (style.type === 'PAINT') rawProperties = { paints: style.paints, boundVariables: style.boundVariables }
    else if (style.type === 'TEXT') rawProperties = { fontFamily: style.fontName.family, fontStyle: style.fontName.style, fontSize: style.fontSize, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing, paragraphSpacing: style.paragraphSpacing, paragraphIndent: style.paragraphIndent, textCase: style.textCase, textDecoration: style.textDecoration, textDecorationDetail: buildTextDecorationDetail(style), boundVariables: style.boundVariables }
    else if (style.type === 'EFFECT') rawProperties = { effects: style.effects, boundVariables: style.boundVariables }
    else rawProperties = { layoutGrids: style.layoutGrids, boundVariables: style.boundVariables }
    styleState.push({ identity: identity(style), id: style.id, key: style.key, type, name: style.name, properties: aliasesAsIds(fingerprintStyleProperties(type, style, rawProperties)) })
  }
  variableState.sort((left, right) => String((left as { identity: string }).identity).localeCompare(String((right as { identity: string }).identity)))
  styleState.sort((left, right) => String((left as { identity: string }).identity).localeCompare(String((right as { identity: string }).identity)))
  return { designSystemStateHash: sha256(canonicalSerialize({ variables: variableState, styles: styleState })), counts: { collections: localCollections.length, variables: variableCount, styles: styleState.length } }
}

// Screenshot targets: one per frame/component/instance inside the selection, at any depth.
// SECTIONs are recursed; a COMPONENT_SET yields one per variant. Siblings keep reading order.
function collectScreenshotTargets(
  selection: readonly SceneNode[],
  sortFn: (nodes: SceneNode[]) => SceneNode[]
): { node: SceneNode; name: string }[] {
  const raw: { node: SceneNode; name: string }[] = []
  function walk(nodes: readonly SceneNode[], prefix: string): void {
    for (const node of sortFn(nodes.slice())) {
      if (node.type === 'SECTION' || node.type === 'COMPONENT_SET') {
        const label = prefix ? prefix + ' / ' + node.name : node.name
        walk((node as SectionNode | ComponentSetNode).children as readonly SceneNode[], node.type === 'SECTION' ? prefix : label)
      } else if (nodeKind(node.type) === 'design') {
        raw.push({ node, name: prefix ? prefix + ' / ' + node.name : node.name })
      }
    }
  }
  walk(selection, '')
  // Names stay readable; only genuine repeats get the node id appended.
  const counts = new Map<string, number>()
  for (const t of raw) counts.set(t.name, (counts.get(t.name) || 0) + 1)
  return raw.map(t => ({ node: t.node, name: (counts.get(t.name) || 0) > 1 ? t.name + ' [' + t.node.id + ']' : t.name }))
}

// Exports each target as PNG at scale 1; on error retries at lower scales (too-large nodes).
// Every target ends up in `screenshots` (with the scale used) or `failures` (name, id, reason).
async function exportScreenshots(
  targets: { node: SceneNode; name: string }[],
  encode: (bytes: Uint8Array) => string
): Promise<{
  screenshots: { name: string; nodeId: string; base64: string; scale: number }[]
  failures: { name: string; nodeId: string; reason: string }[]
}> {
  const screenshots: { name: string; nodeId: string; base64: string; scale: number }[] = []
  const failures: { name: string; nodeId: string; reason: string }[] = []
  for (const t of targets) {
    let reason = ''
    let done = false
    for (const scale of [1, 0.5, 0.25, 0.125]) {
      try {
        const bytes = await (t.node as FrameNode).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: scale } })
        screenshots.push({ name: t.name, nodeId: t.node.id, base64: encode(bytes), scale })
        done = true
        break
      } catch (e) {
        if (!reason) reason = e instanceof Error ? e.message : String(e)
      }
    }
    if (!done) failures.push({ name: t.name, nodeId: t.node.id, reason })
  }
  return { screenshots, failures }
}

function uint8ToBase64(bytes: Uint8Array): string {
  const lookup = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let result = ''
  const len = bytes.length
  const remainder = len % 3
  const mainLen = len - remainder
  for (let i = 0; i < mainLen; i += 3) {
    const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2]
    result += lookup[a >> 2] + lookup[((a & 3) << 4) | (b >> 4)] + lookup[((b & 15) << 2) | (c >> 6)] + lookup[c & 63]
  }
  if (remainder === 1) {
    const a = bytes[mainLen]
    result += lookup[a >> 2] + lookup[(a & 3) << 4] + '=='
  } else if (remainder === 2) {
    const a = bytes[mainLen], b = bytes[mainLen + 1]
    result += lookup[a >> 2] + lookup[((a & 3) << 4) | (b >> 4)] + lookup[(b & 15) << 2] + '='
  }
  return result
}

type GapSource = { value: number; alias: VariableAlias | undefined }
type LayoutGaps = { gap: GapSource; counterAxisGap?: GapSource }
type GapFields = { layoutMode: string; layoutWrap?: string; itemSpacing?: number; counterAxisSpacing?: number | null; gridRowGap?: number; gridColumnGap?: number }
// Each gap value travels with the variable bound to that same field. A GRID frame's gaps
// are its own gridColumnGap / gridRowGap; Figma keeps a leftover auto-layout itemSpacing on grid
// frames that is neither, so it is never read there. Likewise a row or column that does not wrap
// keeps a leftover counterAxisSpacing Figma ignores, so its cross-axis gap is read only with wrap.
function layoutGaps(f: GapFields, bv: Record<string, VariableAlias> | undefined): LayoutGaps {
  const isGrid = f.layoutMode === 'GRID'
  const gap = isGrid
    ? { value: typeof f.gridColumnGap === 'number' ? f.gridColumnGap : 0, alias: bv?.gridColumnGap }
    : { value: typeof f.itemSpacing === 'number' ? f.itemSpacing : 0, alias: bv?.itemSpacing }
  const counter = isGrid
    ? { value: f.gridRowGap, alias: bv?.gridRowGap }
    : { value: f.layoutWrap === 'WRAP' ? f.counterAxisSpacing : 0, alias: bv?.counterAxisSpacing }
  if (typeof counter.value === 'number' && counter.value > 0) return { gap, counterAxisGap: { value: counter.value, alias: counter.alias } }
  return { gap }
}
function uniqueSceneNodes(nodes: readonly SceneNode[]): SceneNode[] {
  return [...new Set(nodes)].filter((node) => !node.removed)
}

// textDecoration is figma.mixed (a Symbol) when a text node has runs with different decoration.
function textDecorationName(value: unknown): string | null {
  if (value === figma.mixed) return 'mixed'
  if (typeof value !== 'string' || value === '' || value === 'NONE') return null
  return value.toLowerCase()
}

// Runs one export step on a node; a failure is rethrown naming the step and the node (name, id, type).
async function inNodeStep<T>(node: { id: string; name: string; type: string }, step: string, fn: () => T | Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    const message = typeof (error as { message?: unknown } | null)?.message === 'string' ? (error as { message: string }).message : String(error)
    if (/ failed on ".*" \(.*\): /.test(message)) throw error
    throw new Error(step + ' failed on "' + node.name + '" (' + node.id + ', ' + node.type + '): ' + message)
  }
}

function attachRelaunch(nodes: readonly SceneNode[]): void {
  const unique = uniqueSceneNodes(nodes)
  if (unique.length > 0) {
    for (const node of unique) node.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME })
  } else {
    figma.root.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME })
  }
}

function evaluateEnabled(selection: readonly SceneNode[]): boolean {
  return selection.length >= 1
}

function actionTarget(): SceneNode | null {
  const selection = figma.currentPage.selection
  if (!evaluateEnabled(selection)) return null
  return selection[0] ?? null
}

async function runBrief(useVariables: boolean = true, runId: number = 0): Promise<void> {
  const target = actionTarget()
  if (!target) return
  isExecuting = true
  try {
    const selection = figma.currentPage.selection
    const fk = figma.fileKey || 'FILEKEY'

    // Caches
    const varNameCache = new Map<string, string>()
    const collectionCache = new Map<string, VariableCollection | null>()
    const styleCache = new Map<string, string | null>()
    const localCollections = await figma.variables.getLocalVariableCollectionsAsync()
    const localCollectionIds = new Set(localCollections.map((collection) => collection.id))
    const tokenValidationFindings: TokenValidationFinding[] = []

    // Pre-load annotation categories for resolving category labels
    const annotationCategoryCache = new Map<string, string>()
    const categories = await figma.annotations.getAnnotationCategoriesAsync()
    for (const cat of categories) {
      annotationCategoryCache.set(cat.id, cat.label)
    }

    // Pre-load helper variables — scan all collections for aspect, z-index, and motion/transition tokens
    // #7 — Z-index scale variables: z-index group → { name, value }
    const zIndexTokens: { name: string; value: string }[] = []
    // #8 — Motion/transition tokens: duration and easing variables
    const motionTokens: { name: string; value: string; kind: 'duration' | 'easing' | 'delay' | 'other' }[] = []

    if (useVariables) {
      for (const collection of localCollections) {
        const defaultModeId = collection.modes[0]?.modeId
        if (!defaultModeId) continue
        for (const varId of collection.variableIds) {
          const v = await figma.variables.getVariableByIdAsync(varId)
          if (!v) continue
          const nameParts = v.name.split('/')
          const nameLower = v.name.toLowerCase()

          // #7 — Z-index variables (FLOAT or STRING type, "z-index" or "zindex" or "z" group)
          if (nameParts.some(p => /^z[-_]?index$/i.test(p) || (p.toLowerCase() === 'z' && nameParts.length > 1))) {
            const val = v.valuesByMode[defaultModeId]
            const strVal = typeof val === 'number' ? String(val) : typeof val === 'string' ? val : null
            if (strVal !== null) {
              zIndexTokens.push({ name: v.name, value: strVal })
            }
          }

          // #8 — Motion/transition variables (duration, easing, delay)
          if (/motion|transition|animation|duration|easing|timing|delay/.test(nameLower)) {
            const val = v.valuesByMode[defaultModeId]
            const strVal = typeof val === 'number' ? String(val) : typeof val === 'string' ? val : null
            if (strVal !== null) {
              let kind: 'duration' | 'easing' | 'delay' | 'other' = 'other'
              if (/duration|time/.test(nameLower)) kind = 'duration'
              else if (/easing|ease|timing|curve|bezier/.test(nameLower)) kind = 'easing'
              else if (/delay/.test(nameLower)) kind = 'delay'
              motionTokens.push({ name: v.name, value: strVal, kind })
            }
          }
        }
      }
    }

    async function resolveVarName(alias: VariableAlias | undefined): Promise<string | null> {
      if (!alias) return null
      if (!useVariables) return null
      if (varNameCache.has(alias.id)) {
        const cachedName = varNameCache.get(alias.id)!
        // Track in variable index
        const existing = variableIndex.get(alias.id)
        if (existing) {
          existing.count++
        } else {
          variableIndex.set(alias.id, { name: cachedName, aliasId: alias.id, count: 1 })
        }
        return cachedName
      }
      const v = await figma.variables.getVariableByIdAsync(alias.id)
      const collection = v ? await getCollection(v.variableCollectionId) : null
      const name = v && collection ? v.name : null
      if (name) {
        varNameCache.set(alias.id, name)
        // Track in variable index
        const existing = variableIndex.get(alias.id)
        if (existing) {
          existing.count++
        } else {
          variableIndex.set(alias.id, { name, aliasId: alias.id, count: 1 })
        }
      }
      return name
    }

    async function resolveValue(val: unknown, visited: ReadonlySet<string> = new Set(), requestedModes: ReadonlyMap<string, string> = new Map()): Promise<string | null> {
      if (typeof val === 'number') return String(Math.round(val * 100) / 100)
      if (typeof val === 'string') return val
      if (typeof val === 'boolean') return String(val)
      // Color value
      if (val && typeof val === 'object' && 'r' in val) {
        const c = val as RGBA
        return '#' + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
      }
      if (isComposeColorExpression(val)) {
        const names = await Promise.all(composeColorArguments(val)!.map(async (alias) => {
          const variable = await figma.variables.getVariableByIdAsync(alias.id)
          if (!variable) return null
          const collection = await getCollection(variable.variableCollectionId)
          return deriveCodeSyntax(variable.name, collection?.name ?? '', { ...variable.codeSyntax }).WEB.value
        }))
        return names[0] && names[1] ? `rgb(from var(${names[0]}) r g b / var(${names[1]}))` : null
      }
      // Resolve aliases through each target collection's requested mode, then default mode.
      if (val && typeof val === 'object' && 'type' in val && (val as VariableAlias).type === 'VARIABLE_ALIAS') {
        const aliasId = (val as VariableAlias).id
        if (visited.has(aliasId)) return '[cycle:' + aliasId + ']'
        const aliasVar = await figma.variables.getVariableByIdAsync(aliasId)
        if (!aliasVar) return '[broken alias:' + aliasId + ']'
        const collection = await getCollection(aliasVar.variableCollectionId)
        if (!collection) return '$' + aliasVar.name + '→[missing collection]'
        const requestedModeId = requestedModes.get(collection.id)
        const mode = collection.modes.find(item => item.modeId === requestedModeId) ?? collection.modes.find(item => item.modeId === collection.defaultModeId)
        if (!mode) return '$' + aliasVar.name + '→[missing default mode]'
        const next = aliasVar.valuesByMode[mode.modeId]
        if (next === undefined) return '$' + aliasVar.name + '→[missing mode value]'
        const nextVisited = new Set(visited)
        nextVisited.add(aliasId)
        const terminal = await resolveValue(next, nextVisited, requestedModes)
        return '$' + aliasVar.name + (terminal === null ? '' : '→' + terminal)
      }
      return null
    }

    async function terminalValue(val: unknown, visited: ReadonlySet<string> = new Set(), requestedModes: ReadonlyMap<string, string> = new Map()): Promise<{ value: unknown; variable: Variable | null; collection: VariableCollection | null; status: string }> {
      if (!isAlias(val)) return { value: val, variable: null, collection: null, status: 'resolved' }
      if (visited.has(val.id)) return { value: val, variable: null, collection: null, status: 'cycle' }
      const variable = await figma.variables.getVariableByIdAsync(val.id)
      if (!variable) return { value: val, variable: null, collection: null, status: 'broken' }
      const collection = await getCollection(variable.variableCollectionId)
      if (!collection) return { value: val, variable, collection: null, status: 'broken' }
      const requestedModeId = requestedModes.get(collection.id)
      const mode = collection.modes.find((item) => item.modeId === requestedModeId) ?? collection.modes.find((item) => item.modeId === collection.defaultModeId)
      if (!mode || variable.valuesByMode[mode.modeId] === undefined) return { value: val, variable, collection, status: 'missing-mode-value' }
      const nextVisited = new Set(visited); nextVisited.add(val.id)
      const terminal = await terminalValue(variable.valuesByMode[mode.modeId], nextVisited, requestedModes)
      return terminal.variable ? terminal : { ...terminal, variable, collection }
    }

    async function cohortScaleFor(variable: Variable, collection: VariableCollection): Promise<ScaleNormalization> {
      const family = cohortFamily(variable.name)
      const values: number[] = []
      for (const id of collection.variableIds) {
        const candidate = await figma.variables.getVariableByIdAsync(id)
        if (!candidate || candidate.resolvedType !== 'FLOAT' || cohortFamily(candidate.name) !== family) continue
        for (const mode of collection.modes) {
          const terminal = await terminalValue(candidate.valuesByMode[mode.modeId])
          if (typeof terminal.value === 'number' && Number.isFinite(terminal.value)) values.push(terminal.value)
        }
      }
      return inferScale(values)
    }

    function colorBytes(value: unknown): { r: number; g: number; b: number; a: number } | null {
      if (typeof value === 'object' && value !== null && 'r' in value && 'g' in value && 'b' in value) {
        const color = value as RGB | RGBA
        return { r: color.r * 255, g: color.g * 255, b: color.b * 255, a: 'a' in color ? color.a : 1 }
      }
      if (typeof value === 'string' && /^#[0-9A-Fa-f]{8}$/.test(value)) return { r: Number.parseInt(value.slice(1, 3), 16), g: Number.parseInt(value.slice(3, 5), 16), b: Number.parseInt(value.slice(5, 7), 16), a: Number.parseInt(value.slice(7, 9), 16) / 255 }
      return null
    }
    function colorHex(value: { r: number; g: number; b: number; a: number }): string {
      const byte = (channel: number): string => Math.round(Math.max(0, Math.min(255, channel))).toString(16).padStart(2, '0').toUpperCase()
      return `#${byte(value.r)}${byte(value.g)}${byte(value.b)}${byte(value.a * 255)}`
    }
    async function variableCssName(alias: VariableAlias): Promise<string | null> {
      const variable = await figma.variables.getVariableByIdAsync(alias.id)
      if (!variable) return null
      const collection = await getCollection(variable.variableCollectionId)
      return deriveCodeSyntax(variable.name, collection?.name ?? '', { ...variable.codeSyntax }).WEB.value
    }
    async function composeColorBuild(expression: ComposeColorLike, requestedModes: ReadonlyMap<string, string>): Promise<Record<string, unknown>> {
      const [colorAlias, opacityAlias] = composeColorArguments(expression)!
      const [colorTerminal, opacityTerminal, colorName, opacityName] = await Promise.all([terminalValue(colorAlias, new Set(), requestedModes), terminalValue(opacityAlias, new Set(), requestedModes), variableCssName(colorAlias), variableCssName(opacityAlias)])
      const color = colorBytes(colorTerminal.value)
      const scale = opacityTerminal.variable && opacityTerminal.collection ? await cohortScaleFor(opacityTerminal.variable, opacityTerminal.collection) : inferScale([])
      const opacityRaw = opacityTerminal.value
      const opacity = typeof opacityRaw === 'number' && scale.status === 'resolved' ? rounded(scale.sourceScale === 'percent-0-100' ? opacityRaw / 100 : opacityRaw) : null
      if (!color || opacity === null || !colorName || !opacityName || colorTerminal.status !== 'resolved' || opacityTerminal.status !== 'resolved') return { status: 'unresolved', raw: safeValue(expression), confidence: 'none', source: 'expression' }
      return { status: 'resolved', raw: safeValue(expression), css: `rgb(from var(${colorName}) r g b / var(${opacityName}))`, literal: colorHex({ ...color, a: color.a * opacity }), conversionStrategy: 'compose-color', sourceScale: scale.sourceScale, confidence: 'high', source: 'expression' }
    }
    async function buildModeValue(raw: unknown, variable: Variable, collection: VariableCollection, modeId: string, scale: ScaleNormalization, inheritedFrom: UnitHint['inheritedFrom']): Promise<Record<string, unknown>> {
      const requestedModes = new Map([[collection.id, modeId]])
      const terminal = await terminalValue(raw, new Set(), requestedModes)
      if (isComposeColorExpression(terminal.value)) return composeColorBuild(terminal.value, requestedModes)
      if (variable.resolvedType === 'COLOR') {
        const literal = colorBytes(terminal.value)
        if (!literal) return { status: 'unresolved', raw: safeValue(raw), confidence: 'none', source: 'unresolved' }
        const cssName = isAlias(raw) ? await variableCssName(raw) : null
        return { status: 'resolved', raw: safeValue(raw), css: cssName ? `var(${cssName})` : colorHex(literal), literal: colorHex(literal), conversionStrategy: cssName ? 'variable-reference' : 'identity', confidence: 'high', source: cssName ? 'inherited' : 'type' }
      }
      const hint = inferUnitHint(terminal.variable?.resolvedType ?? variable.resolvedType, terminal.variable?.scopes ?? variable.scopes, terminal.variable ? terminal.variable.name + '/' + (terminal.collection?.name ?? '') : variable.name, typeof terminal.value === 'number' ? terminal.value : undefined, undefined, scale, inheritedFrom)
      return buildValue(terminal.value, hint)
    }

    async function buildBreakpoints(): Promise<{ entries: Record<string, unknown>[]; base: Record<string, unknown>; variants: Record<string, Record<string, unknown>> }> {
      const entries: Record<string, unknown>[] = []
      const collections = await figma.variables.getLocalVariableCollectionsAsync()
      for (const collection of collections) {
        const normalizedCollection = words(collection.name).join('-')
        if (normalizedCollection === 'color') {
          for (const mode of collection.modes) entries.push({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, modeId: mode.modeId, modeName: mode.name, family: null, widthPx: null, layoutVariant: null, isTheme: true, theme: words(mode.name).join('-'), source: 'theme-name', confidence: 'high' })
          continue
        }
        if (normalizedCollection !== 'layout') continue
        let deviceWidth: Variable | null = null
        for (const id of collection.variableIds) { const candidate = await figma.variables.getVariableByIdAsync(id); if (candidate && words(candidate.name).slice(-2).join('/') === 'device/width') { deviceWidth = candidate; break } }
        if (!deviceWidth) continue
        for (const mode of collection.modes) {
          const match = words(mode.name).join('-').match(/^(sm|md|lg|xl)(?:-(flush|sidebar-main|sidebar-main-flush))?$/)
          if (!match) continue
          const terminal = await terminalValue(deviceWidth.valuesByMode[mode.modeId])
          if (typeof terminal.value !== 'number' || !Number.isFinite(terminal.value)) continue
          entries.push({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, modeId: mode.modeId, modeName: mode.name, family: match[1], widthPx: terminal.value, layoutVariant: match[2] ?? 'default', isTheme: false, source: 'device-width-variable', confidence: 'high' })
        }
      }
      const base = entries.filter((item) => item.isTheme === false && item.layoutVariant === 'default').reduce<Record<string, unknown>>((result, item) => { result[String(item.family)] = item; return result }, {})
      const variants = entries.filter((item) => item.isTheme === false && item.layoutVariant !== 'default').reduce<Record<string, Record<string, unknown>>>((result, item) => { const variant = String(item.layoutVariant); (result[variant] ??= {})[String(item.family)] = item; return result }, {})
      return { entries, base, variants }
    }

    async function resolveVarValues(aliasId: string): Promise<string> {
      const v = await figma.variables.getVariableByIdAsync(aliasId)
      if (!v) return ''
      const coll = await getCollection(v.variableCollectionId)
      if (!coll) return ''
      const modes = coll.modes
      if (modes.length <= 1) {
        // Single mode — just show the resolved value
        const val = v.valuesByMode[modes[0].modeId]
        const resolved = await resolveValue(val)
        if (resolved !== null) return '(=' + resolved + ')'
        return ''
      }
      // Multiple modes — show per-mode values
      const parts: string[] = []
      for (const mode of modes) {
        const val = v.valuesByMode[mode.modeId]
        const resolved = await resolveValue(val)
        if (resolved !== null) parts.push(resolved + ' @' + mode.name)
      }
      return parts.length > 0 ? '(=' + parts.join(' / ') + ')' : ''
    }

    async function resolveStyleName(styleId: string): Promise<string | null> {
      if (!styleId || styleId === '') return null
      if (styleCache.has(styleId)) return styleCache.get(styleId)!
      const s = await figma.getStyleByIdAsync(styleId)
      const name = s ? s.name : null
      styleCache.set(styleId, name)
      return name
    }

    async function getCollection(id: string): Promise<VariableCollection | null> {
      if (collectionCache.has(id)) return collectionCache.get(id)!
      const c = await figma.variables.getVariableCollectionByIdAsync(id)
      collectionCache.set(id, c)
      return c
    }

    async function resolveTokenBinding(alias: VariableAlias | undefined, nodeId: string, propertyPath: string): Promise<{ token: string | null; provenance: TokenBindingProvenance | null }> {
      if (!alias || !useVariables) return { token: null, provenance: null }
      const pointer = '/validation/findings/' + tokenValidationFindings.length
      const variable = await figma.variables.getVariableByIdAsync(alias.id)
      if (!variable) {
        tokenValidationFindings.push({ code: 'MISSING_VARIABLE', pointer, nodeId, propertyPath, detail: 'Binding references missing variable ' + alias.id + '.' })
        return { token: null, provenance: null }
      }
      const collection = await getCollection(variable.variableCollectionId)
      if (!collection) {
        tokenValidationFindings.push({ code: 'MISSING_COLLECTION', pointer, nodeId, propertyPath, detail: 'Variable "' + variable.name + '" references missing collection ' + variable.variableCollectionId + '.' })
        return { token: null, provenance: null }
      }
      const present = localCollectionIds.has(collection.id)
      if (!present) tokenValidationFindings.push({ code: 'COLLECTION_ABSENT_FROM_LOCAL_EXPORT', pointer, nodeId, propertyPath, detail: 'Collection "' + collection.name + '" is not among the local collections exported by Design System Handoff.' })
      return { token: variable.name, provenance: { variableId: variable.id, variableName: variable.name, collectionId: collection.id, collectionName: collection.name, collectionPresentInLocalExport: present, source: 'direct' } }
    }

    function nodeLink(node: SceneNode): string {
      return 'https://figma.com/design/' + fk + '?node-id=' + node.id.replace(':', '-')
    }

    // Collect raw value warnings — dedupe instance children to source component
    const warnings: { nodeId: string; node: string; link: string; property: string; value: string }[] = []
    const warningKeys = new Set<string>()

    function findInstanceAncestor(node: SceneNode): InstanceNode | null {
      let current: BaseNode | null = node.parent
      while (current && 'parent' in current) {
        if (current.type === 'INSTANCE') return current as InstanceNode
        current = current.parent
      }
      return null
    }

    function getSourceNodeId(node: SceneNode): string {
      // For nodes inside instances (ID like "I..;sourceId"), extract source ID
      const id = node.id
      if (id.startsWith('I')) {
        const parts = id.split(';')
        if (parts.length >= 2) return parts[parts.length - 1]
      }
      return id
    }

    function isInsideSection(node: SceneNode): boolean {
      return node.type === 'SECTION'
    }

    // Only direct bindings are authoritative: instance raw overrides can mask source bindings.
    const sourceBvCache = new Map<string, Record<string, unknown> | null>()
    function getDirectBoundVariables(node: SceneNode): Record<string, unknown> | undefined {
      const bv = ('boundVariables' in node) ? (node as FrameNode).boundVariables : undefined
      return bv && Object.keys(bv).length > 0 ? bv as Record<string, unknown> : undefined
    }
    async function getUnverifiedSourceBoundVariables(node: SceneNode): Promise<Record<string, unknown> | undefined> {
      const sourceId = getSourceNodeId(node)
      if (sourceId === node.id) return undefined
      if (sourceBvCache.has(sourceId)) {
        const cached = sourceBvCache.get(sourceId)
        return cached as Record<string, unknown> | undefined
      }
      const sourceNode = await figma.getNodeByIdAsync(sourceId)
      if (sourceNode && 'boundVariables' in sourceNode) {
        const sBv = (sourceNode as FrameNode).boundVariables as Record<string, unknown> | undefined
        sourceBvCache.set(sourceId, sBv || null)
        return sBv
      }
      sourceBvCache.set(sourceId, null)
      return undefined
    }

    // COMPONENT_SET container: skip ALL visual properties — purely a variant container
    function isComponentSetContainer(node: SceneNode): boolean {
      return node.type === 'COMPONENT_SET'
    }
    // Variant frame: direct COMPONENT child of COMPONENT_SET — has Figma chrome
    // (purple dashed border: cornerRadius:5, strokeWeight:1, stroke:#9747ff)
    // but its layout, fill, and dimensions are real design values
    function isVariantFrame(node: SceneNode): boolean {
      return !!(node.parent && node.parent.type === 'COMPONENT_SET')
    }
    // Chrome properties that appear on variant frames (Figma UI, not design values)
    const VARIANT_CHROME_PROPS = new Set([
      'cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius',
      'strokeWeight', 'strokeTopWeight', 'strokeBottomWeight', 'strokeLeftWeight', 'strokeRightWeight',
      'stroke'
    ])

    // Cache whether an instance is remote (from an external library)
    const remoteInstanceCache = new Map<string, boolean>()
    async function isRemoteInstance(inst: InstanceNode): Promise<boolean> {
      const id = inst.id
      if (remoteInstanceCache.has(id)) return remoteInstanceCache.get(id)!
      try {
        const mc = await inst.getMainComponentAsync()
        const remote = mc ? mc.remote : false
        remoteInstanceCache.set(id, remote)
        return remote
      } catch {
        remoteInstanceCache.set(id, false)
        return false
      }
    }

    async function trackWarning(node: SceneNode, property: string, value: string): Promise<void> {
      if (!useVariables) return
      if (isInsideSection(node)) return
      // COMPONENT_SET container: skip all warnings
      if (isComponentSetContainer(node)) return
      // Variant frame: skip only chrome property warnings (radius, stroke)
      if (isVariantFrame(node) && VARIANT_CHROME_PROPS.has(property)) return
      // If the node itself is a remote instance, skip warnings
      if (node.type === 'INSTANCE' && await isRemoteInstance(node as InstanceNode)) return
      // If node is inside an instance, resolve to source component node
      const instAncestor = findInstanceAncestor(node)
      let targetId = node.id
      let targetName = node.name
      let targetLink = nodeLink(node)

      if (instAncestor) {
        // Skip warnings for nodes inside remote/external library instances
        if (await isRemoteInstance(instAncestor)) return

        const sourceId = getSourceNodeId(node)
        const sourceNode = await figma.getNodeByIdAsync(sourceId)
        if (sourceNode && 'id' in sourceNode) {
          targetId = sourceNode.id
          targetName = sourceNode.name
          targetLink = nodeLink(sourceNode as SceneNode)
        }
      }

      // Dedupe by node+property
      const key = targetId + ':' + property
      if (warningKeys.has(key)) return
      warningKeys.add(key)

      warnings.push({ nodeId: targetId, node: targetName, link: targetLink, property, value })
    }

    function fmtVal(varName: string | null, raw: number): string {
      if (varName) return '$' + varName
      if (raw === 0) return '0'
      return useVariables ? '⚠' + String(raw) : String(raw)
    }

    async function getModesInfo(node: SceneNode): Promise<string> {
      if (!useVariables) return ''
      if (!('explicitVariableModes' in node)) return ''
      const modes = (node as FrameNode).explicitVariableModes
      const entries = Object.entries(modes)
      if (entries.length === 0) return ''
      const parts: string[] = []
      for (const [collId, modeId] of entries) {
        const coll = await getCollection(collId)
        if (!coll) continue
        const mode = coll.modes.find(m => m.modeId === modeId)
        parts.push(coll.name + ':' + (mode ? mode.name : modeId))
      }
      return parts.length > 0 ? ' modes(' + parts.join(', ') + ')' : ''
    }

    function isAbsolute(node: SceneNode): boolean {
      return 'layoutPositioning' in node && (node as FrameNode).layoutPositioning === 'ABSOLUTE'
    }

    // Annotation collection for the aggregate section
    const allAnnotations: { nodeName: string; nodeId: string; link: string; category: string | null; label: string }[] = []

    function collectAnnotations(node: SceneNode): void {
      if (!('annotations' in node)) return
      const annotations = (node as FrameNode).annotations
      if (!annotations || annotations.length === 0) return
      for (const ann of annotations) {
        const label = ann.label || ''
        if (!label.trim()) continue
        const catLabel = ann.categoryId ? annotationCategoryCache.get(ann.categoryId) || null : null
        allAnnotations.push({
          nodeName: node.name,
          nodeId: node.id,
          link: nodeLink(node),
          category: catLabel,
          label: label.trim(),
        })
      }
    }

    // Variable index — collect unique variables referenced during the walk
    const variableIndex = new Map<string, { name: string; aliasId: string; count: number }>()

    // Component index — collect unique components and instance counts during tree walk
    let currentFrameName = ''
    const componentIndex = new Map<string, { label: string; link: string; id: string; count: number; perFrame: Map<string, number> }>()

    // Typography index — unique font combos during tree walk
    const typographyIndex = new Map<string, { family: string; style: string; size: number | null; lineHeight: string; letterSpacing: string; metadata: Record<string, unknown>; count: number; role: string }>()

    // Spacing audit — all raw spacing values used
    const spacingValues = new Map<number, { properties: Set<string>; nodes: Set<string> }>()

    // Accessibility — contrast issues
    const contrastIssues: { nodeName: string; nodeId: string; link: string; ratio: number; required: number; fontSize: number; fgHex: string; bgHex: string }[] = []

    // Prototype flows
    const prototypeFlows: { sourceName: string; sourceId: string; link: string; trigger: string; action: string; destination: string; destinationId: string | null; transition: string | null }[] = []

    // Motion / animation data — full keyframe extraction
    type MotionKeyframe = { position: number; value: string; easing: string; easingCSS: string }
    type MotionTrack = { property: string; baseValue: string; duration: number; keyframes: MotionKeyframe[]; keyframeOperation?: string }
    type MotionFillStrokeTrack = { collection: 'fills' | 'strokes'; index: number; baseValue: string; duration: number; keyframes: MotionKeyframe[] }
    type MotionEffectTrack = { collection: 'effects'; index: number; field: string; baseValue: string; duration: number; keyframes: MotionKeyframe[] }
    type MotionStyleEntry = { name: string; styleId: string; duration: number | undefined; timelineOffset: number | undefined; props: Record<string, string> }
    type MotionEntry = {
      nodeName: string; nodeId: string; link: string
      isClip: boolean; isClipBackedInstance: boolean; nestedTimelineOffset: number | null
      animationStyles: MotionStyleEntry[]
      propertyTracks: MotionTrack[]
      fillStrokeTracks: MotionFillStrokeTrack[]
      effectTracks: MotionEffectTrack[]
      timelineDuration: number | null
    }
    const motionEntries: MotionEntry[] = []

    async function getComponentInfo(node: SceneNode): Promise<string> {
      if (node.type !== 'INSTANCE') return ''
      const inst = node as InstanceNode
      const main = await inst.getMainComponentAsync()
      if (!main) return ''
      const linkTarget = main.parent?.type === 'COMPONENT_SET' ? main.parent : main
      const compLink = nodeLink(linkTarget as SceneNode)
      const compId = (linkTarget as SceneNode).id
      const setName = main.parent?.type === 'COMPONENT_SET' ? main.parent.name : null
      const label = setName ? setName + '/' + main.name : main.name

      // Track in component index (dedupe by component/set ID)
      const indexKey = compId
      const existing = componentIndex.get(indexKey)
      if (existing) {
        existing.count++
        if (currentFrameName) {
          existing.perFrame.set(currentFrameName, (existing.perFrame.get(currentFrameName) || 0) + 1)
        }
      } else {
        // For the index, use the set name if available, otherwise the component name
        const indexLabel = setName || main.name
        const perFrame = new Map<string, number>()
        if (currentFrameName) perFrame.set(currentFrameName, 1)
        componentIndex.set(indexKey, { label: indexLabel, link: compLink, id: compId, count: 1, perFrame })
      }

      let result = ' ◆instance of [' + label + '](' + compLink + ') #' + compId

      // Show component properties — mark overrides with * prefix
      const props = inst.componentProperties
      if (props) {
        const defSource = main.parent?.type === 'COMPONENT_SET' ? main.parent as ComponentSetNode : main
        const defs = defSource.componentPropertyDefinitions || {}
        const propParts: string[] = []
        for (const [key, prop] of Object.entries(props)) {
          const cleanKey = key.replace(/#\d+:\d+$/, '')
          const def = defs[key]
          if (prop.type === 'VARIANT') {
            propParts.push(cleanKey + '=' + String(prop.value))
          } else if (prop.type === 'BOOLEAN') {
            const isOverride = def && def.type === 'BOOLEAN' && def.defaultValue !== prop.value
            propParts.push((isOverride ? '*' : '') + cleanKey + '=' + String(prop.value))
          } else if (prop.type === 'TEXT') {
            const isOverride = def && def.type === 'TEXT' && def.defaultValue !== prop.value
            propParts.push((isOverride ? '*' : '') + cleanKey + '="' + String(prop.value) + '"')
          } else if (prop.type === 'INSTANCE_SWAP') {
            const isOverride = def && def.type === 'INSTANCE_SWAP' && def.defaultValue !== prop.value
            propParts.push((isOverride ? '*' : '') + cleanKey + '=' + String(prop.value))
          }
        }
        if (propParts.length > 0) result += ' props(' + propParts.join(', ') + ')'
      }

      return result
    }

    async function getLayoutInfo(node: SceneNode): Promise<string> {
      if (isComponentSetContainer(node)) return ''
      if (!('layoutMode' in node)) return ''
      const f = node as FrameNode
      if (f.layoutMode === 'NONE') return ''
      const bv = f.boundVariables
      const isGrid = f.layoutMode === 'GRID'
      const dir = isGrid ? 'Grid' : f.layoutMode === 'HORIZONTAL' ? 'H' : 'V'
      const parts = [dir]

      if (isGrid) {
        // Grid layout uses gridColumnGap and gridRowGap
        const bvRecord = bv as Record<string, VariableAlias> | undefined
        const colGapVar = await resolveVarName(bvRecord?.gridColumnGap)
        const rowGapVar = await resolveVarName(bvRecord?.gridRowGap)
        const colGapRaw = typeof f.gridColumnGap === 'number' ? f.gridColumnGap : 0
        const rowGapRaw = typeof f.gridRowGap === 'number' ? f.gridRowGap : 0
        if (colGapVar || colGapRaw > 0) {
          parts.push('colGap:' + fmtVal(colGapVar, colGapRaw))
          if (!colGapVar && colGapRaw > 0) await trackWarning(node, 'gridColumnGap', String(colGapRaw))
        }
        if (rowGapVar || rowGapRaw > 0) {
          parts.push('rowGap:' + fmtVal(rowGapVar, rowGapRaw))
          if (!rowGapVar && rowGapRaw > 0) await trackWarning(node, 'gridRowGap', String(rowGapRaw))
        }
        // Row-wrap detection: use native gridRowCount
        const rowCount = typeof f.gridRowCount === 'number' ? f.gridRowCount : 0
        if (rowCount > 1 && 'children' in f) {
          // Group children by row anchor
          const rowBuckets: Record<number, string[]> = {}
          for (const child of designChildren(f)) {
            const rIdx = 'gridRowAnchorIndex' in child ? (child as SceneNode & { gridRowAnchorIndex: number }).gridRowAnchorIndex : 0
            const cSpan = 'gridColumnSpan' in child ? (child as SceneNode & { gridColumnSpan: number }).gridColumnSpan : 1
            if (!rowBuckets[rIdx]) rowBuckets[rIdx] = []
            rowBuckets[rIdx].push(child.name + ' ' + cSpan)
          }
          const sortedRows = Object.keys(rowBuckets).map(Number).sort((a, b) => a - b)
          if (sortedRows.length > 1) {
            const rowDescs = sortedRows.map((rIdx) => 'row ' + (rIdx + 1) + ': ' + rowBuckets[rIdx].join(' + ')).join(', ')
            parts.push('† row-wrap (' + rowDescs + ')')
          }
        }
        // Grid container alignment — map Figma's primary/counter axis to CSS grid equivalents
        const gridAlignMap: Record<string, string> = { MIN: 'start', CENTER: 'center', MAX: 'end', SPACE_BETWEEN: 'space-between', BASELINE: 'baseline' }
        const gPrimary = f.primaryAxisAlignItems
        const gCounter = f.counterAxisAlignItems
        // In CSS Grid: justify-items controls inline (column) alignment of children, align-items controls block (row) alignment
        parts.push('justify-items:' + (gridAlignMap[gPrimary] || gPrimary?.toLowerCase() || 'start'))
        parts.push('align-items:' + (gridAlignMap[gCounter] || gCounter?.toLowerCase() || 'start'))
        // align-content for multi-row grids
        const gAlignContent = (f as FrameNode).counterAxisAlignContent
        if (gAlignContent && gAlignContent !== 'AUTO') parts.push('align-content:' + (gridAlignMap[gAlignContent] || gAlignContent.toLowerCase()))
      } else {
        // H/V layout uses itemSpacing (and counterAxisSpacing for wrap)
        const gapVar = await resolveVarName(bv?.itemSpacing)
        const gapRaw = typeof f.itemSpacing === 'number' ? f.itemSpacing : 0
        if (gapVar || gapRaw > 0) {
          parts.push('gap:' + fmtVal(gapVar, gapRaw))
          if (!gapVar && gapRaw > 0) await trackWarning(node, 'gap', String(gapRaw))
        }
        // Counter-axis spacing for wrap layouts
        if (f.layoutWrap === 'WRAP') {
          const crossGapVar = await resolveVarName(bv?.counterAxisSpacing)
          const crossGapRaw = typeof f.counterAxisSpacing === 'number' ? f.counterAxisSpacing : 0
          if (crossGapVar || crossGapRaw > 0) {
            parts.push('crossGap:' + fmtVal(crossGapVar, crossGapRaw))
            if (!crossGapVar && crossGapRaw > 0) await trackWarning(node, 'counterAxisSpacing', String(crossGapRaw))
          }
        }
      }

      const ptVar = await resolveVarName(bv?.paddingTop)
      const prVar = await resolveVarName(bv?.paddingRight)
      const pbVar = await resolveVarName(bv?.paddingBottom)
      const plVar = await resolveVarName(bv?.paddingLeft)
      const ptRaw = typeof f.paddingTop === 'number' ? f.paddingTop : 0
      const prRaw = typeof f.paddingRight === 'number' ? f.paddingRight : 0
      const pbRaw = typeof f.paddingBottom === 'number' ? f.paddingBottom : 0
      const plRaw = typeof f.paddingLeft === 'number' ? f.paddingLeft : 0
      if (!ptVar && ptRaw > 0) await trackWarning(node, 'paddingTop', String(ptRaw))
      if (!prVar && prRaw > 0) await trackWarning(node, 'paddingRight', String(prRaw))
      if (!pbVar && pbRaw > 0) await trackWarning(node, 'paddingBottom', String(pbRaw))
      if (!plVar && plRaw > 0) await trackWarning(node, 'paddingLeft', String(plRaw))
      const pt = fmtVal(ptVar, ptRaw)
      const pr = fmtVal(prVar, prRaw)
      const pb = fmtVal(pbVar, pbRaw)
      const pl = fmtVal(plVar, plRaw)
      const hasPad = ptRaw > 0 || prRaw > 0 || pbRaw > 0 || plRaw > 0 || ptVar || prVar || pbVar || plVar
      if (hasPad) {
        if (pt === pr && pr === pb && pb === pl) parts.push('pad:' + pt)
        else parts.push('pad:' + pt + '/' + pr + '/' + pb + '/' + pl)
      }

      if (f.layoutWrap === 'WRAP') parts.push('wrap')

      // Alignment — Figma axis-relative values + CSS-resolved equivalents
      if (!isGrid) {
        const pAlign = f.primaryAxisAlignItems
        const cAlign = f.counterAxisAlignItems
        const alignMap: Record<string, string> = { MIN: 'start', CENTER: 'center', MAX: 'end', SPACE_BETWEEN: 'space-between', BASELINE: 'baseline' }
        if (pAlign && pAlign !== 'MIN') parts.push('justify:' + (alignMap[pAlign] || pAlign))
        if (cAlign && cAlign !== 'MIN') parts.push('align:' + (alignMap[cAlign] || cAlign))
        // CSS-resolved pair: in H direction, primary→justify-content, counter→align-items
        // In V direction they swap: primary→align-items (block), counter→justify-content (inline) — but Figma V maps to flex-direction:column where justify-content is block axis
        // For CSS flexbox: justify-content always = primary axis, align-items always = cross axis regardless of direction
        const jcVal = alignMap[pAlign] || 'start'
        const aiVal = alignMap[cAlign] || 'start'
        parts.push('justify-content:' + jcVal)
        parts.push('align-items:' + aiVal)
        // counterAxisAlignContent → align-content (only relevant for wrap)
        if (f.layoutWrap === 'WRAP') {
          const caContent = (f as FrameNode).counterAxisAlignContent
          if (caContent && caContent !== 'AUTO') parts.push('align-content:' + (alignMap[caContent] || caContent))
        }
      }
      // Reverse stacking order
      if (f.itemReverseZIndex) parts.push('reverseZ')

      // Min/max width/height constraints
      const minW = 'minWidth' in f ? (f as FrameNode).minWidth : null
      const maxW = 'maxWidth' in f ? (f as FrameNode).maxWidth : null
      const minH = 'minHeight' in f ? (f as FrameNode).minHeight : null
      const maxH = 'maxHeight' in f ? (f as FrameNode).maxHeight : null
      const bvSize = bv as Record<string, VariableAlias> | undefined
      // A min/max constraint can be authored on a nested instance child's main component
      // (e.g. a title bound to dimension-700 inside an ActionButtonJustifiedTitle instance):
      // the instance override's own boundVariables is empty, so fall back to the source
      // node's bindings — the same effective-binding pattern getStrokeInfo uses (line ~1262).
      async function resolveSizeVar(direct: VariableAlias | undefined, prop: string): Promise<string | null> {
        const own = await resolveVarName(direct)
        if (own) return own
        if (!node.id.startsWith('I')) return null
        const sourceBv = await getUnverifiedSourceBoundVariables(node) as Record<string, VariableAlias> | undefined
        return resolveVarName(sourceBv?.[prop])
      }
      const minWVar = await resolveSizeVar(bvSize?.minWidth, 'minWidth')
      const maxWVar = await resolveSizeVar(bvSize?.maxWidth, 'maxWidth')
      const minHVar = await resolveSizeVar(bvSize?.minHeight, 'minHeight')
      const maxHVar = await resolveSizeVar(bvSize?.maxHeight, 'maxHeight')
      const constraints: string[] = []
      if (typeof minW === 'number' && minW > 0) {
        constraints.push('min-w:' + fmtVal(minWVar, Math.round(minW)))
        if (!minWVar) await trackWarning(node, 'minWidth', String(Math.round(minW)))
      }
      if (typeof maxW === 'number' && maxW > 0 && maxW < 100000) {
        constraints.push('max-w:' + fmtVal(maxWVar, Math.round(maxW)))
        if (!maxWVar) await trackWarning(node, 'maxWidth', String(Math.round(maxW)))
      }
      if (typeof minH === 'number' && minH > 0) {
        constraints.push('min-h:' + fmtVal(minHVar, Math.round(minH)))
        if (!minHVar) await trackWarning(node, 'minHeight', String(Math.round(minH)))
      }
      if (typeof maxH === 'number' && maxH > 0 && maxH < 100000) {
        constraints.push('max-h:' + fmtVal(maxHVar, Math.round(maxH)))
        if (!maxHVar) await trackWarning(node, 'maxHeight', String(Math.round(maxH)))
      }

      // Container query signal: wrap + children with min-w constraints suggest @container candidate
      let cqSignal = ''
      if (f.layoutWrap === 'WRAP' && 'children' in f) {
        const fNode = f as FrameNode
        const childrenWithMin = fNode.children.filter(c => { if (!('minWidth' in c)) return false; const mw = (c as FrameNode).minWidth; return typeof mw === 'number' && mw > 0 })
        if (childrenWithMin.length > 0) cqSignal = ' 💡 @container candidate (wrap + child min-widths)'
      }

      return ' [' + parts.join(', ') + ']' + (constraints.length > 0 ? ' ' + constraints.join(' ') : '') + cqSignal
    }

    // 1. Corner radius with variable names
    // Figma can bind individual corners (topLeftRadius etc.) even when cornerRadius is uniform,
    // so always check individual corner bindings as fallback.
    async function getCornerRadiusInfo(node: SceneNode): Promise<string> {
      if (isComponentSetContainer(node) || isVariantFrame(node)) return ''
      if (!('cornerRadius' in node)) return ''
      const n = node as RectangleNode
      const bv = getDirectBoundVariables(node) as Record<string, VariableAlias> | undefined

      // Always resolve individual corner bindings — they may exist even when cornerRadius is uniform
      const tlVar = await resolveVarName(bv?.topLeftRadius)
      const trVar = await resolveVarName(bv?.topRightRadius)
      const blVar = await resolveVarName(bv?.bottomLeftRadius)
      const brVar = await resolveVarName(bv?.bottomRightRadius)
      const hasAnyCornerBinding = !!(tlVar || trVar || blVar || brVar)

      const smoothSuffix = 'cornerSmoothing' in n && typeof n.cornerSmoothing === 'number' && n.cornerSmoothing > 0 ? ' smooth(' + Math.round(n.cornerSmoothing * 100) + '%)' : ''
      if (n.cornerRadius !== figma.mixed) {
        if (n.cornerRadius === 0) return smoothSuffix ? smoothSuffix : ''
        // Check uniform binding first, then fall back to individual corner bindings
        const uniformVar = await resolveVarName(bv?.cornerRadius)
        if (uniformVar) return ' radius($' + uniformVar + ')' + smoothSuffix
        // If individual corners are all bound, use the first one (they're all the same value)
        if (hasAnyCornerBinding) {
          const varName = tlVar || trVar || blVar || brVar
          return ' radius($' + varName + ')' + smoothSuffix
        }
        await trackWarning(node, 'cornerRadius', String(n.cornerRadius))
        return ' radius(' + (useVariables ? '⚠' : '') + String(n.cornerRadius) + ')' + smoothSuffix
      }
      // Mixed radii — check each corner
      const tl = n.topLeftRadius || 0
      const tr = n.topRightRadius || 0
      const bl = n.bottomLeftRadius || 0
      const br = n.bottomRightRadius || 0
      if (tl === 0 && tr === 0 && bl === 0 && br === 0) return ''
      if (!tlVar && tl > 0) await trackWarning(node, 'topLeftRadius', String(tl))
      if (!trVar && tr > 0) await trackWarning(node, 'topRightRadius', String(tr))
      if (!blVar && bl > 0) await trackWarning(node, 'bottomLeftRadius', String(bl))
      if (!brVar && br > 0) await trackWarning(node, 'bottomRightRadius', String(br))
      return ' radius(' + fmtVal(tlVar, tl) + '/' + fmtVal(trVar, tr) + '/' + fmtVal(brVar, br) + '/' + fmtVal(blVar, bl) + ')' + smoothSuffix
    }

    // 2. Hidden layer flag
    function getVisibilityInfo(node: SceneNode): string {
      if ('visible' in node && !(node as FrameNode).visible) return ' 👁hidden'
      return ''
    }

    // 3. Opacity
    function getOpacityInfo(node: SceneNode): string {
      if (!('opacity' in node)) return ''
      const op = (node as FrameNode).opacity
      if (typeof op === 'number' && op < 1) return ' opacity(' + Math.round(op * 100) + '%)'
      return ''
    }

    // 4. Image/video fill detection with details
    function getMediaFillInfo(node: SceneNode): string {
      if (!('fills' in node)) return ''
      const fills = (node as GeometryMixin).fills
      if (!Array.isArray(fills)) return ''
      const parts: string[] = []
      for (const f of fills) {
        if (f.visible === false) continue
        if (f.type === 'IMAGE') {
          const ip = f as ImagePaint
          const details: string[] = ['image']
          if (ip.scaleMode) details.push(ip.scaleMode.toLowerCase())
          if (ip.imageHash) {
            details.push('#' + ip.imageHash.substring(0, 8))
          }
          parts.push('🖼' + details.join(' '))
        } else if (f.type === 'VIDEO') {
          const vp = f as VideoPaint
          const details: string[] = ['video']
          if (vp.scaleMode) details.push(vp.scaleMode.toLowerCase())
          parts.push('🎬' + details.join(' '))
        }
      }
      return parts.length > 0 ? ' ' + parts.join(' ') : ''
    }

    // 5. Stroke/border info with variable names
    async function getStrokeInfo(node: SceneNode): Promise<string> {
      if (isComponentSetContainer(node) || isVariantFrame(node)) return ''
      if (!('strokes' in node)) return ''
      // Check stroke style first (paint style binding) — also check source node for instance children
      if ('strokeStyleId' in node) {
        let ssid = (node as FrameNode).strokeStyleId
        if (typeof ssid === 'string' && ssid !== '') {
          const styleName = await resolveStyleName(ssid)
          if (styleName) return ' stroke(style:' + styleName + ')'
        }
        // For instance children, check source node's strokeStyleId
        if ((!ssid || ssid === '') && node.id.startsWith('I')) {
          const sourceId = getSourceNodeId(node)
          if (sourceId !== node.id) {
            const sourceNode = await figma.getNodeByIdAsync(sourceId)
            if (sourceNode && 'strokeStyleId' in sourceNode) {
              ssid = (sourceNode as FrameNode).strokeStyleId
              if (typeof ssid === 'string' && ssid !== '') {
                const styleName = await resolveStyleName(ssid)
                if (styleName) return ' stroke(style:' + styleName + ')'
              }
            }
          }
        }
      }
      const n = node as GeometryMixin & SceneNode
      const strokes = n.strokes
      if (!Array.isArray(strokes) || strokes.length === 0) return ''
      const first = strokes[0]
      if (first.visible === false) return ''

      const bv = getDirectBoundVariables(node) as Record<string, VariableAlias | VariableAlias[]> | undefined
      const parts: string[] = []

      // Stroke weight — check uniform binding, then individual side bindings as fallback
      // (Figma can bind strokeTopWeight/strokeBottomWeight/etc. while strokeWeight binding stays empty)
      if ('strokeWeight' in n) {
        const sw = (n as FrameNode).strokeWeight
        if (typeof sw === 'number' && sw > 0) {
          const swVar = await resolveVarName(bv?.strokeWeight as VariableAlias | undefined)
          if (swVar) {
            parts.push('$' + swVar)
          } else {
            // Check individual side weight bindings
            const stVar = await resolveVarName(bv?.strokeTopWeight as VariableAlias | undefined)
            const sbVar = await resolveVarName(bv?.strokeBottomWeight as VariableAlias | undefined)
            const slVar = await resolveVarName(bv?.strokeLeftWeight as VariableAlias | undefined)
            const srVar = await resolveVarName(bv?.strokeRightWeight as VariableAlias | undefined)
            const anySideVar = stVar || sbVar || slVar || srVar
            if (anySideVar) {
              parts.push('$' + anySideVar)
            } else {
              parts.push((useVariables ? '⚠' : '') + String(sw))
              await trackWarning(node, 'strokeWeight', String(sw))
            }
          }
        }
      }

      // Stroke color
      if (first.type === 'SOLID') {
        let strokeColorVar: string | null = null
        const strokesBv = bv?.strokes as VariableAlias[] | undefined
        if (strokesBv && strokesBv.length > 0) {
          strokeColorVar = await resolveVarName(strokesBv[0])
        }
        if (strokeColorVar) {
          parts.push('$' + strokeColorVar)
        } else {
          const c = first.color
          const hex = '#' + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
          await trackWarning(node, 'stroke', hex)
          parts.push((useVariables ? '⚠' : '') + hex)
        }
      }

      // Stroke alignment
      if ('strokeAlign' in n) {
        const sa = (n as GeometryMixin).strokeAlign
        if (typeof sa === 'string' && sa !== 'INSIDE') parts.push(sa.toLowerCase())
      }
      // Dash pattern
      if ('dashPattern' in n) {
        const dp = (n as GeometryMixin).dashPattern
        if (Array.isArray(dp) && dp.length > 0) parts.push('dashed(' + dp.join('-') + ')')
      }
      // Stroke cap and join
      if ('strokeCap' in n) {
        const sc = (n as VectorNode).strokeCap
        if (typeof sc === 'string' && sc !== 'NONE') parts.push('cap:' + sc.toLowerCase())
        else if (sc === figma.mixed) parts.push('cap:mixed')
      }
      if ('strokeJoin' in n) {
        const sj = (n as VectorNode).strokeJoin
        if (typeof sj === 'string' && sj !== 'MITER') parts.push('join:' + sj.toLowerCase())
        else if (sj === figma.mixed) parts.push('join:mixed')
      }
      // Strokes included in layout — affects box-sizing
      if ('strokesIncludedInLayout' in n && !(n as FrameNode).strokesIncludedInLayout) {
        parts.push('outside-layout')
      }
      return parts.length > 0 ? ' stroke(' + parts.join(', ') + ')' : ''
    }

    async function getFillInfo(node: SceneNode): Promise<string> {
      if (isComponentSetContainer(node)) return ''
      if (!('fills' in node)) return ''
      // Check fill style first (paint style binding) — also check source node for instance children
      if ('fillStyleId' in node) {
        let fsid = (node as FrameNode).fillStyleId
        if (typeof fsid === 'string' && fsid !== '') {
          const styleName = await resolveStyleName(fsid)
          if (styleName) return ' fill(style:' + styleName + ')'
        }
        // For instance children, check source node's fillStyleId
        if ((!fsid || fsid === '') && node.id.startsWith('I')) {
          const sourceId = getSourceNodeId(node)
          if (sourceId !== node.id) {
            const sourceNode = await figma.getNodeByIdAsync(sourceId)
            if (sourceNode && 'fillStyleId' in sourceNode) {
              fsid = (sourceNode as FrameNode).fillStyleId
              if (typeof fsid === 'string' && fsid !== '') {
                const styleName = await resolveStyleName(fsid)
                if (styleName) return ' fill(style:' + styleName + ')'
              }
            }
          }
        }
      }
      const fills = (node as GeometryMixin).fills
      if (!Array.isArray(fills) || fills.length === 0) return ''
      const visibleFills = fills.filter(f => f.visible !== false)
      if (visibleFills.length === 0) return ''
      const first = visibleFills[0]
      if (first.type === 'SOLID') {
        // Check variable binding
        const bv = getDirectBoundVariables(node) as Record<string, VariableAlias[]> | undefined
        if (bv?.fills && bv.fills.length > 0) {
          const varName = await resolveVarName(bv.fills[0])
          if (varName) {
            const extra = visibleFills.length > 1 ? ' +' + (visibleFills.length - 1) + ' fills' : ''
            return ' fill($' + varName + ')' + extra
          }
        }
        const c = first.color
        const a = typeof first.opacity === 'number' && first.opacity < 1 ? Math.round(first.opacity * 100) + '%' : ''
        const hex = '#' + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
        await trackWarning(node, 'fill', hex)
        const extra = visibleFills.length > 1 ? ' +' + (visibleFills.length - 1) + ' fills' : ''
        return ' fill(' + (useVariables ? '⚠' : '') + hex + (a ? ' ' + a : '') + ')' + extra
      } else if (first.type === 'GRADIENT_LINEAR' || first.type === 'GRADIENT_RADIAL' || first.type === 'GRADIENT_ANGULAR' || first.type === 'GRADIENT_DIAMOND') {
        const gp = first as GradientPaint
        const typeMap: Record<string, string> = { GRADIENT_LINEAR: 'linear', GRADIENT_RADIAL: 'radial', GRADIENT_ANGULAR: 'conic', GRADIENT_DIAMOND: 'diamond' }
        const stopCount = gp.gradientStops ? gp.gradientStops.length : 0
        const stopDesc = stopCount > 0 ? gp.gradientStops.map(s => {
          const sc = s.color
          const sh = '#' + [sc.r, sc.g, sc.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
          return sh + (sc.a < 1 ? '/' + Math.round(sc.a * 100) + '%' : '') + ' ' + Math.round(s.position * 100) + '%'
        }).join(', ') : ''
        return ' fill(' + typeMap[first.type] + '-gradient(' + stopDesc + '))'
      }
      // Other fill types (IMAGE/VIDEO handled by getMediaFillInfo)
      return ''
    }

    async function getTextStyleInfo(node: SceneNode): Promise<string> {
      if (node.type !== 'TEXT') return ''
      const sid = (node as TextNode).textStyleId
      if (typeof sid !== 'string' || sid === '') return ''
      const name = await resolveStyleName(sid)
      return name ? ' textStyle(' + name + ')' : ''
    }

    async function getEffectStyleInfo(node: SceneNode): Promise<string> {
      if (!('effectStyleId' in node)) return ''
      const sid = (node as FrameNode).effectStyleId
      if (typeof sid !== 'string' || sid === '') return ''
      const name = await resolveStyleName(sid)
      return name ? ' effectStyle(' + name + ')' : ''
    }

    // Layout grid style info — distinguishes structural GRID layout from visual overlay grids
    async function getGridStyleInfo(node: SceneNode): Promise<string> {
      const isStructuralGrid = 'layoutMode' in node && (node as FrameNode).layoutMode === 'GRID'
      // Grid style reference
      let styleStr = ''
      if ('gridStyleId' in node) {
        const gsid = (node as FrameNode).gridStyleId
        if (typeof gsid === 'string' && gsid !== '') {
          const styleName = await resolveStyleName(gsid)
          if (styleName) styleStr = ' gridStyle(' + styleName + ')'
        }
      }
      // Raw layout grid overlays
      if (!('layoutGrids' in node)) return styleStr
      const grids = (node as FrameNode).layoutGrids
      if (!Array.isArray(grids) || grids.length === 0) return styleStr
      const parts: string[] = []
      for (const g of grids) {
        if (g.visible === false) continue
        if (g.pattern === 'COLUMNS' || g.pattern === 'ROWS') {
          const rg = g as RowsColsLayoutGrid
          const countStr = rg.count === Infinity ? 'auto' : String(rg.count)
          const bvg = rg.boundVariables
          const gutterVar = bvg?.gutterSize ? await resolveVarName(bvg.gutterSize) : null
          const gutterStr = gutterVar ? '$' + gutterVar : String(rg.gutterSize)
          const marginVar = bvg?.offset ? await resolveVarName(bvg.offset) : null
          const marginStr = marginVar ? '$' + marginVar : (rg.offset ? String(rg.offset) : null)
          let overlayDesc = g.pattern.toLowerCase() + ':' + countStr + ' gutter:' + gutterStr + ' ' + rg.alignment.toLowerCase()
          if (marginStr) overlayDesc += ' margin:' + marginStr
          parts.push(overlayDesc)
        } else {
          parts.push('grid:' + g.sectionSize)
        }
      }
      if (parts.length === 0) return styleStr
      // Tag as overlay(matches) when the overlay column count matches the structural grid, or overlay(visual-only) when it's a guide
      const overlayTag = isStructuralGrid ? 'overlay' : 'grid'
      return styleStr + ' ' + overlayTag + '(' + parts.join(', ') + ')'
    }

    // Grid placement — read column/row anchor + span from the Plugin API for children of GRID frames
    function getColSpanInfo(node: SceneNode): string {
      const parent = node.parent
      if (!parent || !('layoutMode' in parent) || (parent as FrameNode).layoutMode !== 'GRID') return ''
      const f = parent as FrameNode
      const colCount = typeof f.gridColumnCount === 'number' ? f.gridColumnCount : 0
      if (colCount <= 0) return ''
      // Read native grid child properties
      const colAnchor = 'gridColumnAnchorIndex' in node ? (node as SceneNode & { gridColumnAnchorIndex: number }).gridColumnAnchorIndex : -1
      const colSpan = 'gridColumnSpan' in node ? (node as SceneNode & { gridColumnSpan: number }).gridColumnSpan : -1
      const rowAnchor = 'gridRowAnchorIndex' in node ? (node as SceneNode & { gridRowAnchorIndex: number }).gridRowAnchorIndex : -1
      const rowSpan = 'gridRowSpan' in node ? (node as SceneNode & { gridRowSpan: number }).gridRowSpan : -1
      if (colSpan <= 0) return ''
      // col(start/span of total) — 1-based for CSS grid-column compatibility
      const colStart = colAnchor >= 0 ? colAnchor + 1 : 1
      let result = ' col(' + colStart + '/' + colSpan + ' of ' + colCount + ')'
      // Add row placement if multi-row
      const rowCount = typeof f.gridRowCount === 'number' ? f.gridRowCount : 0
      if (rowCount > 1 && rowAnchor >= 0 && rowSpan > 0) {
        result += ' row(' + (rowAnchor + 1) + '/' + rowSpan + ')'
      }
      // Grid cell alignment (justify-self / align-self equivalents) — always emit, including defaults
      const hAlign = 'gridChildHorizontalAlign' in node ? (node as SceneNode & { gridChildHorizontalAlign: string }).gridChildHorizontalAlign : 'AUTO'
      const vAlign = 'gridChildVerticalAlign' in node ? (node as SceneNode & { gridChildVerticalAlign: string }).gridChildVerticalAlign : 'AUTO'
      const cellAlignMap: Record<string, string> = { MIN: 'start', CENTER: 'center', MAX: 'end', AUTO: 'auto', STRETCH: 'stretch' }
      result += ' justifySelf:' + (cellAlignMap[hAlign] || hAlign.toLowerCase())
      result += ' alignSelf:' + (cellAlignMap[vAlign] || vAlign.toLowerCase())
      return result
    }

    // Common aspect ratio matching — reusable helper
    const COMMON_RATIOS: [number, number, string][] = [
      [16, 9, '16:9'],
      [9, 16, '9:16'],
      [4, 3, '4:3'],
      [3, 4, '3:4'],
      [4, 5, '4:5'],
      [5, 4, '5:4'],
      [3, 2, '3:2'],
      [2, 3, '2:3'],
      [1, 1, '1:1'],
      [21, 9, '21:9'],
    ]
    const RATIO_TOLERANCE = 0.02
    function matchCommonRatio(w: number, h: number): string | null {
      if (w <= 0 || h <= 0) return null
      const ratio = w / h
      for (const [rw, rh, label] of COMMON_RATIOS) {
        const target = rw / rh
        if (Math.abs(ratio - target) / target <= RATIO_TOLERANCE) return label
      }
      return null
    }
    function aspectDisplayLabel(ratioLabel: string): string {
      return ratioLabel
    }

    // Aspect ratio detection — match node dimensions against common aspect ratios
    function getAspectRatioInfo(node: SceneNode): string {
      if (!('width' in node) || !('height' in node)) return ''
      // Only apply to nodes with FIXED sizing on both axes
      const hSizing = 'layoutSizingHorizontal' in node ? (node as FrameNode).layoutSizingHorizontal : 'FIXED'
      const vSizing = 'layoutSizingVertical' in node ? (node as FrameNode).layoutSizingVertical : 'FIXED'
      if (hSizing !== 'FIXED' || vSizing !== 'FIXED') return ''
      // Skip if width or height has a variable binding (the variable communicates intent)
      const bvNode = ('boundVariables' in node) ? (node as FrameNode).boundVariables : undefined
      if (bvNode?.width || bvNode?.height) return ''
      const w = node.width
      const h = node.height
      // constrainProportions — aspect ratio locking
      const locked = 'constrainProportions' in node && (node as FrameNode).constrainProportions
      const label = matchCommonRatio(w, h)
      if (label) return ' aspect(' + aspectDisplayLabel(label) + (locked ? ', locked' : '') + ')'
      if (locked) return ' aspectLocked'
      return ''
    }

    // Measurements — Dev Mode measurements that start from this node
    function getMeasurementInfo(node: SceneNode): string {
      const parts = measurementEntries(node).map((m) => 'to ' + m.end.name + ' #' + m.end.nodeId + ' (' + m.start.side.toLowerCase() + '→' + m.end.side.toLowerCase() + ', ' + (m.offset.type === 'INNER' ? 'inner ' + m.offset.relative : 'outer ' + m.offset.fixed) + (m.freeText ? ', "' + m.freeText + '"' : '') + ')')
      return parts.length > 0 ? ' 📏' + parts.join(' · ') : ''
    }

    // Annotations — designer notes attached to nodes
    function getAnnotationInfo(node: SceneNode): string {
      if (!('annotations' in node)) return ''
      const annotations = (node as FrameNode).annotations
      if (!annotations || annotations.length === 0) return ''
      const parts: string[] = []
      for (const ann of annotations) {
        const label = ann.label || ''
        if (!label.trim()) continue
        const catLabel = ann.categoryId ? annotationCategoryCache.get(ann.categoryId) : null
        const prefix = catLabel ? catLabel + ': ' : ''
        // Show pinned properties if any
        const props = ann.properties && ann.properties.length > 0
          ? ' [' + ann.properties.map(p => p.type).join(', ') + ']'
          : ''
        parts.push(prefix + label.trim() + props)
      }
      if (parts.length === 0) return ''
      return ' 📝' + parts.join(' · ')
    }

    async function getDimensionsInfo(node: SceneNode, warn: boolean = false): Promise<string> {
      if (!('width' in node) || !('height' in node)) return ''
      // Component set and variant frame dimensions are managed by Figma — never warn
      if (isComponentSetContainer(node) || isVariantFrame(node)) warn = false
      // Only show dimensions on frame-like nodes (FRAME, COMPONENT, INSTANCE, SECTION)
      const frameTypes = ['FRAME', 'COMPONENT', 'INSTANCE', 'SECTION', 'COMPONENT_SET']
      if (!frameTypes.includes(node.type)) return ''
      const bvNode = ('boundVariables' in node) ? (node as FrameNode).boundVariables : undefined
      const wVar = await resolveVarName(bvNode?.width)
      const hVar = await resolveVarName(bvNode?.height)
      const hSizing = 'layoutSizingHorizontal' in node ? (node as FrameNode).layoutSizingHorizontal : 'FIXED'
      const vSizing = 'layoutSizingVertical' in node ? (node as FrameNode).layoutSizingVertical : 'FIXED'
      // Only warn for FIXED dimensions that are unbound — fill/hug are computed, never need binding
      if (warn && hSizing === 'FIXED') {
        if (!wVar && Math.round(node.width) > 0) await trackWarning(node, 'width', String(Math.round(node.width)))
      }
      if (warn && vSizing === 'FIXED') {
        if (!hVar && Math.round(node.height) > 0) await trackWarning(node, 'height', String(Math.round(node.height)))
      }
      // Per-axis: FIXED → variable or raw value, FILL/HUG → label
      const wStr = hSizing === 'FIXED'
        ? (wVar ? '$' + wVar : String(Math.round(node.width)))
        : hSizing.toLowerCase()
      const hStr = vSizing === 'FIXED'
        ? (hVar ? '$' + hVar : String(Math.round(node.height)))
        : vSizing.toLowerCase()
      return ' ' + wStr + '×' + hStr
    }

    // Constraints info — only relevant for nodes NOT in auto-layout parents
    function getConstraintsInfo(node: SceneNode): string {
      if (!('constraints' in node)) return ''
      // Skip if parent uses auto-layout (constraints are irrelevant there)
      const parent = node.parent
      if (parent && 'layoutMode' in parent && (parent as FrameNode).layoutMode !== 'NONE') return ''
      const c = (node as FrameNode).constraints
      if (!c) return ''
      // Only show non-default constraints (default is MIN/MIN i.e. top-left pinned)
      if (c.horizontal === 'MIN' && c.vertical === 'MIN') return ''
      return ' constraints(' + c.horizontal.toLowerCase() + ', ' + c.vertical.toLowerCase() + ')'
    }

    // Effect details — shadows and blurs when no effect style is bound
    async function getEffectDetailsInfo(node: SceneNode): Promise<string> {
      if (!('effects' in node)) return ''
      // Skip if an effect style is bound — the style name is enough
      if ('effectStyleId' in node) {
        const sid = (node as FrameNode).effectStyleId
        if (typeof sid === 'string' && sid !== '') return ''
      }
      const effects = (node as FrameNode).effects
      if (!Array.isArray(effects) || effects.length === 0) return ''
      const parts: string[] = []
      for (const e of effects) {
        if (e.visible === false) continue
        if (e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW') {
          const s = e as DropShadowEffect
          const c = s.color
          const a = Math.round((c.a ?? 1) * 100)
          const hex = '#' + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
          const label = e.type === 'DROP_SHADOW' ? 'shadow' : 'inner-shadow'
          const spreadVal = 'spread' in s ? (s as DropShadowEffect).spread : 0
          const spread = spreadVal ? ' spread:' + spreadVal : ''
          parts.push(label + '(' + s.offset.x + ',' + s.offset.y + ' blur:' + s.radius + spread + ' ' + hex + '@' + a + '%)')
        } else if (e.type === 'LAYER_BLUR') {
          parts.push('blur(' + (e as BlurEffect).radius + ')')
        } else if (e.type === 'BACKGROUND_BLUR') {
          parts.push('backdrop-blur(' + (e as BlurEffect).radius + ')')
        }
      }
      return parts.length > 0 ? ' effects(' + parts.join(', ') + ')' : ''
    }

    // Clip content — overflow: hidden vs visible
    function getClipInfo(node: SceneNode): string {
      if (!('clipsContent' in node)) return ''
      const f = node as FrameNode
      const clips = f.clipsContent
      let result = ''
      // Only show when explicitly clipping (the interesting case for devs)
      if (clips) result += ' clip'
      // Overflow / scroll direction — signals scrollable containers
      if ('overflowDirection' in f) {
        const od = f.overflowDirection
        if (od === 'HORIZONTAL') result += ' scrollX'
        else if (od === 'VERTICAL') result += ' scrollY'
        else if (od === 'BOTH') result += ' scrollXY'
      }
      return result
    }

    // Mask detection — identifies mask sources and their type
    function getMaskInfo(node: SceneNode): string {
      if (!('isMask' in node)) return ''
      if (!(node as SceneNode & { isMask: boolean }).isMask) return ''
      const maskType = 'maskType' in node ? (node as SceneNode & { maskType: string }).maskType : 'VECTOR'
      const typeMap: Record<string, string> = { VECTOR: 'clip-path', ALPHA: 'alpha-mask', LUMINANCE: 'luminance-mask' }
      return ' 🎭mask(' + (typeMap[maskType] || maskType) + ')'
    }

    // Rotation
    function getRotationInfo(node: SceneNode): string {
      if (!('rotation' in node)) return ''
      const r = (node as FrameNode).rotation
      if (typeof r !== 'number' || r === 0) return ''
      return ' rotate(' + Math.round(r * 100) / 100 + '°)'
    }

    // Blend mode — only when not NORMAL or PASS_THROUGH
    function getBlendModeInfo(node: SceneNode): string {
      if (!('blendMode' in node)) return ''
      const bm = (node as FrameNode).blendMode
      if (!bm || bm === 'NORMAL' || bm === 'PASS_THROUGH') return ''
      return ' blend(' + bm.toLowerCase().replace(/_/g, '-') + ')'
    }

    // Absolute bounding box — canvas position for absolute-positioned elements
    function getAbsoluteBoundsInfo(node: SceneNode): string {
      if (!isAbsolute(node)) return ''
      if (!('absoluteBoundingBox' in node)) return ''
      const box = (node as FrameNode).absoluteBoundingBox
      if (!box) return ''
      return ' bounds(' + Math.round(box.x) + ',' + Math.round(box.y) + ' ' + Math.round(box.width) + '×' + Math.round(box.height) + ')'
    }

    // === Spacing audit helper ===
    function trackSpacing(value: number, property: string, nodeName: string): void {
      if (value <= 0) return
      const rounded = Math.round(value)
      const existing = spacingValues.get(rounded)
      if (existing) {
        existing.properties.add(property)
        existing.nodes.add(nodeName)
      } else {
        spacingValues.set(rounded, { properties: new Set([property]), nodes: new Set([nodeName]) })
      }
    }

    function auditSpacing(node: SceneNode): void {
      if (!('layoutMode' in node)) return
      const f = node as FrameNode
      if (f.layoutMode === 'NONE') return
      if (f.layoutMode === 'GRID') {
        trackSpacing(typeof f.gridColumnGap === 'number' ? f.gridColumnGap : 0, 'colGap', node.name)
        trackSpacing(typeof f.gridRowGap === 'number' ? f.gridRowGap : 0, 'rowGap', node.name)
      } else {
        trackSpacing(typeof f.itemSpacing === 'number' ? f.itemSpacing : 0, 'gap', node.name)
        if (f.layoutWrap === 'WRAP') {
          trackSpacing(typeof f.counterAxisSpacing === 'number' ? f.counterAxisSpacing : 0, 'crossGap', node.name)
        }
      }
      trackSpacing(typeof f.paddingTop === 'number' ? f.paddingTop : 0, 'padding', node.name)
      trackSpacing(typeof f.paddingRight === 'number' ? f.paddingRight : 0, 'padding', node.name)
      trackSpacing(typeof f.paddingBottom === 'number' ? f.paddingBottom : 0, 'padding', node.name)
      trackSpacing(typeof f.paddingLeft === 'number' ? f.paddingLeft : 0, 'padding', node.name)
    }

    // === Typography collection ===
    function collectTypography(node: SceneNode): void {
      if (node.type !== 'TEXT') return
      const t = node as TextNode
      const family = t.fontName === figma.mixed ? 'mixed' : (t.fontName as FontName).family
      const style = t.fontName === figma.mixed ? 'mixed' : (t.fontName as FontName).style
      const size = t.fontSize === figma.mixed ? null : t.fontSize as number
      const lh = t.lineHeight as LineHeight
      let lhStr = t.lineHeight === figma.mixed ? 'mixed' : 'auto'
      if (lh && typeof lh === 'object' && 'value' in lh && (lh as { unit: string }).unit !== 'AUTO') {
        lhStr = (lh as { unit: string }).unit === 'PERCENT' ? Math.round(lh.value) + '%' : String(Math.round(lh.value))
      }
      const ls = t.letterSpacing as LetterSpacing
      let lsStr = t.letterSpacing === figma.mixed ? 'mixed' : '0'
      if (ls && typeof ls === 'object' && 'value' in ls && ls.value !== 0) {
        lsStr = (ls as { unit: string }).unit === 'PERCENT' ? (Math.round(ls.value * 100) / 100) + '%' : String(Math.round(ls.value * 100) / 100)
      }
      let role = 'body'
      if (size === null) role = 'mixed'
      else if (size >= 32) role = 'display'
      else if (size >= 24) role = 'heading'
      else if (size >= 18) role = 'subheading'
      else if (size < 14) role = 'caption'
      const key = family + '|' + style + '|' + size + '|' + lhStr
      const metadata = contextualTypography(size, t.lineHeight, t.letterSpacing, 'text-node-context')
      const existing = typographyIndex.get(key)
      if (existing) {
        existing.count++
      } else {
        typographyIndex.set(key, { family, style, size, lineHeight: lhStr, letterSpacing: lsStr, metadata, count: 1, role })
      }
    }

    // === Accessibility — contrast checking ===
    function getEffectiveBgColor(node: SceneNode): { r: number; g: number; b: number } {
      let current: BaseNode | null = node.parent
      while (current) {
        if ('fills' in current) {
          const fills = (current as GeometryMixin).fills
          if (Array.isArray(fills)) {
            for (let i = fills.length - 1; i >= 0; i--) {
              const f = fills[i]
              if (f.type === 'SOLID' && f.visible !== false && (f.opacity ?? 1) > 0.5) {
                return { r: Math.round(f.color.r * 255), g: Math.round(f.color.g * 255), b: Math.round(f.color.b * 255) }
              }
            }
          }
        }
        current = 'parent' in current ? current.parent : null
      }
      return { r: 255, g: 255, b: 255 }
    }

    function srgbLuminance(r: number, g: number, b: number): number {
      const [rs, gs, bs] = [r, g, b].map(c => {
        const s = c / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
    }

    function checkTextContrast(node: SceneNode): void {
      if (node.type !== 'TEXT') return
      const t = node as TextNode
      if (t.fontName === figma.mixed || t.fontSize === figma.mixed) return
      if ('visible' in t && !t.visible) return
      const fills = t.fills
      if (!Array.isArray(fills) || fills.length === 0) return
      const fg = fills[0]
      if (fg.type !== 'SOLID' || fg.visible === false) return
      const fgR = Math.round(fg.color.r * 255)
      const fgG = Math.round(fg.color.g * 255)
      const fgB = Math.round(fg.color.b * 255)
      const bg = getEffectiveBgColor(node)
      const fgL = srgbLuminance(fgR, fgG, fgB)
      const bgL = srgbLuminance(bg.r, bg.g, bg.b)
      const ratio = (Math.max(fgL, bgL) + 0.05) / (Math.min(fgL, bgL) + 0.05)
      const size = t.fontSize as number
      const fontStyle = (t.fontName as FontName).style.toLowerCase()
      const isBold = fontStyle.includes('bold') || fontStyle.includes('black') || fontStyle.includes('heavy') || fontStyle.includes('semibold')
      const isLarge = size >= 24 || (size >= 18.67 && isBold)
      const required = isLarge ? 3 : 4.5
      if (ratio < required) {
        const fgHex = '#' + [fgR, fgG, fgB].map(v => v.toString(16).padStart(2, '0')).join('')
        const bgHex = '#' + [bg.r, bg.g, bg.b].map(v => v.toString(16).padStart(2, '0')).join('')
        contrastIssues.push({
          nodeName: node.name, nodeId: node.id, link: nodeLink(node),
          ratio: Math.round(ratio * 100) / 100, required, fontSize: size,
          fgHex, bgHex,
        })
      }
    }

    // === Transition formatting helper ===
    function formatTransition(transition: { type: string; easing?: { type: string; easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number }; easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number } }; duration?: number; direction?: string; matchLayers?: boolean } | null | undefined): string | null {
      if (!transition) return null
      const parts: string[] = []
      parts.push(String(transition.type || '').toLowerCase().replace(/_/g, '-'))
      if ('direction' in transition && transition.direction) {
        parts.push(String(transition.direction).toLowerCase())
      }
      if (transition.duration !== undefined) {
        parts.push(Math.round(transition.duration * 1000) + 'ms')
      }
      if (transition.easing) {
        const e = transition.easing
        const easingName = String(e.type || '').toLowerCase().replace(/_/g, '-')
        if (e.type === 'CUSTOM_CUBIC_BEZIER' && e.easingFunctionCubicBezier) {
          const b = e.easingFunctionCubicBezier
          parts.push('cubic-bezier(' + [b.x1, b.y1, b.x2, b.y2].map(v => Number(v.toFixed(3))).join(', ') + ')')
        } else if (e.type === 'CUSTOM_SPRING' && e.easingFunctionSpring) {
          const s = e.easingFunctionSpring
          parts.push('spring(mass:' + s.mass + ' stiffness:' + s.stiffness + ' damping:' + s.damping + ')')
        } else {
          parts.push(easingName)
        }
      }
      if ('matchLayers' in transition && transition.matchLayers) {
        parts.push('match-layers')
      }
      return parts.join(' ')
    }

    // === Prototype flow collection ===
    async function collectPrototypeFlows(node: SceneNode): Promise<void> {
      if (!('reactions' in node)) return
      const reactions = (node as FrameNode).reactions
      if (!reactions || reactions.length === 0) return
      for (const reaction of reactions) {
        if (!reaction.trigger) continue
        const triggerType = reaction.trigger as { type: string; timeout?: number; delay?: number }
        let triggerStr = String(triggerType.type || 'unknown').toLowerCase().replace(/_/g, '-')
        if (triggerType.type === 'AFTER_TIMEOUT' && triggerType.timeout !== undefined) {
          triggerStr += '(' + Math.round(triggerType.timeout * 1000) + 'ms)'
        } else if (triggerType.delay !== undefined && triggerType.delay > 0) {
          triggerStr += '(delay:' + Math.round(triggerType.delay * 1000) + 'ms)'
        }
        const actions = reaction.actions || (reaction.action ? [reaction.action] : [])
        for (const action of actions) {
          if (!action) continue
          let actionStr = ''
          let destName = ''
          let destId: string | null = null
          let transitionStr: string | null = null
          if (action.type === 'NODE') {
            actionStr = String(action.navigation || 'NAVIGATE').toLowerCase().replace(/_/g, '-')
            destId = action.destinationId || null
            if (action.destinationId) {
              try {
                const destNode = await figma.getNodeByIdAsync(action.destinationId)
                destName = destNode ? destNode.name : action.destinationId
              } catch { destName = action.destinationId }
            }
            transitionStr = formatTransition(action.transition as { type: string; easing?: { type: string; easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number }; easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number } }; duration?: number; direction?: string; matchLayers?: boolean } | null)
          } else if (action.type === 'BACK') {
            actionStr = 'back'
          } else if (action.type === 'CLOSE') {
            actionStr = 'close-overlay'
          } else if (action.type === 'URL') {
            actionStr = 'open-url'
            destName = action.url || ''
          } else {
            actionStr = String(action.type || '').toLowerCase().replace(/_/g, '-')
          }
          prototypeFlows.push({
            sourceName: node.name, sourceId: node.id, link: nodeLink(node),
            trigger: triggerStr, action: actionStr, destination: destName,
            destinationId: destId, transition: transitionStr,
          })
        }
      }
    }

    // === Easing to CSS helper ===
    function easingToCSS(easing: { type: string; easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number }; easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number } }): string {
      if (!easing) return 'linear'
      const t = easing.type
      if (t === 'CUSTOM_CUBIC_BEZIER' && easing.easingFunctionCubicBezier) {
        const b = easing.easingFunctionCubicBezier
        return 'cubic-bezier(' + [b.x1, b.y1, b.x2, b.y2].map(v => Number(v.toFixed(4))).join(', ') + ')'
      }
      if (t === 'CUSTOM_SPRING' && easing.easingFunctionSpring) {
        const s = easing.easingFunctionSpring
        return 'spring(mass:' + s.mass + ' stiffness:' + s.stiffness + ' damping:' + s.damping + ' velocity:' + s.initialVelocity + ')'
      }
      // Named easing → CSS mapping
      const cssMap: Record<string, string> = {
        'LINEAR': 'linear',
        'EASE_IN': 'cubic-bezier(0.42, 0, 1, 1)',
        'EASE_OUT': 'cubic-bezier(0, 0, 0.58, 1)',
        'EASE_IN_AND_OUT': 'cubic-bezier(0.42, 0, 0.58, 1)',
        'EASE_IN_BACK': 'cubic-bezier(0.36, 0, 0.66, -0.56)',
        'EASE_OUT_BACK': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        'EASE_IN_AND_OUT_BACK': 'cubic-bezier(0.68, -0.6, 0.32, 1.6)',
        'GENTLE': 'cubic-bezier(0.4, 0, 0.2, 1)',
        'QUICK': 'cubic-bezier(0.11, 0, 0.5, 0)',
        'BOUNCY': 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
        'SLOW': 'cubic-bezier(0.5, 0, 0.1, 1)',
      }
      return cssMap[t] || t.toLowerCase().replace(/_/g, '-')
    }

    function easingLabel(easing: { type: string; easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number }; easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number } }): string {
      if (!easing) return 'linear'
      return String(easing.type).toLowerCase().replace(/_/g, '-')
    }

    // === Keyframe value formatting ===
    function formatKeyframeValue(kv: { type: string; value: unknown }): string {
      if (!kv) return '?'
      switch (kv.type) {
        case 'FLOAT': return String(rounded(kv.value as number))
        case 'BOOL': return String(kv.value)
        case 'COLOR': {
          const c = kv.value as { r: number; g: number; b: number; a: number }
          const toHex = (n: number) => Math.round(n * 255).toString(16).padStart(2, '0')
          const hex = '#' + toHex(c.r) + toHex(c.g) + toHex(c.b)
          return c.a < 1 ? hex + toHex(c.a) : hex
        }
        case 'VECTOR': {
          const v = kv.value as { x: number; y: number }
          return '(' + rounded(v.x) + ', ' + rounded(v.y) + ')'
        }
        case 'TEXT_DATA': return '"' + String(kv.value).slice(0, 40) + '"'
        default: return String(kv.value)
      }
    }

    // === Motion / animation collection — full keyframe extraction ===
    function collectMotion(node: SceneNode): void {
      if (!('animationStyles' in node)) return
      const motionNode = node as SceneNode & {
        animationStyles?: { id: string; styleId: string; name: string; duration?: number; timelineOffset?: number; props?: Record<string, unknown> }[]
        animations?: Record<string, { baseValue: { type: string; value: unknown }; timelineDuration: number; tracks: { id: string; keyframeOperation?: string; keyframes: { id: string; timelinePosition: number; value: { type: string; value: unknown }; easing: { type: string; easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number }; easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number } } }[] }[] }>
        timelines?: { id: string; duration: number }[]
        isClip?: boolean
        isClipBackedComponentInstance?: boolean
        getNestedTimelineOffset?: () => number
      }
      const styles = motionNode.animationStyles
      const animations = motionNode.animations
      const timelines = motionNode.timelines
      const hasStyles = styles && styles.length > 0
      const animKeys = animations ? Object.keys(animations) : []
      const hasPropertyKeyframes = animKeys.some(k => k !== 'fills' && k !== 'strokes' && k !== 'effects')
      const hasFillStrokeEffectKeyframes = animKeys.some(k => k === 'fills' || k === 'strokes' || k === 'effects')
      if (!hasStyles && !hasPropertyKeyframes && !hasFillStrokeEffectKeyframes) return

      // Animation styles
      const styleEntries: MotionStyleEntry[] = (styles || []).map(s => {
        const props: Record<string, string> = {}
        if (s.props) {
          for (const [k, v] of Object.entries(s.props)) {
            if (v && typeof v === 'object' && 'type' in (v as unknown as Record<string, unknown>)) {
              const mv = v as { type: string; easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number } }
              props[k] = mv.type === 'CUSTOM_CUBIC_BEZIER' && mv.easingFunctionCubicBezier
                ? 'cubic-bezier(' + [mv.easingFunctionCubicBezier.x1, mv.easingFunctionCubicBezier.y1, mv.easingFunctionCubicBezier.x2, mv.easingFunctionCubicBezier.y2].map(n => Number(n.toFixed(3))).join(',') + ')'
                : String(mv.type).toLowerCase().replace(/_/g, '-')
            } else {
              props[k] = String(v)
            }
          }
        }
        return { name: s.name, styleId: s.styleId, duration: s.duration, timelineOffset: s.timelineOffset, props }
      })

      // Property keyframe tracks — full extraction
      const propertyTracks: MotionTrack[] = []
      if (animations) {
        for (const [prop, binding] of Object.entries(animations)) {
          if (prop === 'fills' || prop === 'strokes' || prop === 'effects') continue
          if (!binding || typeof binding !== 'object') continue
          const b = binding as { baseValue?: { type: string; value: unknown }; timelineDuration?: number; tracks?: { id: string; keyframeOperation?: string; keyframes: { timelinePosition: number; value: { type: string; value: unknown }; easing: { type: string; easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number }; easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number } } }[] }[] }
          if (b.timelineDuration === undefined) continue
          const tracks = b.tracks || []
          for (const track of tracks) {
            const keyframes: MotionKeyframe[] = (track.keyframes || []).map(kf => ({
              position: rounded(kf.timelinePosition),
              value: formatKeyframeValue(kf.value),
              easing: easingLabel(kf.easing),
              easingCSS: easingToCSS(kf.easing),
            }))
            propertyTracks.push({
              property: prop,
              baseValue: b.baseValue ? formatKeyframeValue(b.baseValue) : '?',
              duration: b.timelineDuration,
              keyframes,
              keyframeOperation: track.keyframeOperation,
            })
          }
        }
      }

      // Fill/stroke keyframe tracks
      const fillStrokeTracks: MotionFillStrokeTrack[] = []
      if (animations) {
        for (const collection of ['fills', 'strokes'] as const) {
          const indexed = (animations as Record<string, unknown>)[collection] as Record<string, unknown> | undefined
          if (!indexed) continue
          for (const [indexStr, binding] of Object.entries(indexed)) {
            if (!binding || typeof binding !== 'object') continue
            const b = binding as { baseValue?: { type: string; value: unknown }; timelineDuration?: number; tracks?: { keyframes: { timelinePosition: number; value: { type: string; value: unknown }; easing: { type: string; easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number }; easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number } } }[] }[] }
            if (b.timelineDuration === undefined) continue
            const tracks = b.tracks || []
            for (const track of tracks) {
              fillStrokeTracks.push({
                collection,
                index: parseInt(indexStr, 10),
                baseValue: b.baseValue ? formatKeyframeValue(b.baseValue) : '?',
                duration: b.timelineDuration,
                keyframes: (track.keyframes || []).map(kf => ({
                  position: rounded(kf.timelinePosition),
                  value: formatKeyframeValue(kf.value),
                  easing: easingLabel(kf.easing),
                  easingCSS: easingToCSS(kf.easing),
                })),
              })
            }
          }
        }
      }

      // Effect keyframe tracks
      const effectTracks: MotionEffectTrack[] = []
      if (animations) {
        const effectsIndexed = (animations as Record<string, unknown>)['effects'] as Record<string, unknown> | undefined
        if (effectsIndexed) {
          for (const [indexStr, fieldBindings] of Object.entries(effectsIndexed)) {
            if (!fieldBindings || typeof fieldBindings !== 'object') continue
            for (const [field, binding] of Object.entries(fieldBindings as Record<string, unknown>)) {
              if (field === 'properties') continue
              if (!binding || typeof binding !== 'object') continue
              const b = binding as { baseValue?: { type: string; value: unknown }; timelineDuration?: number; tracks?: { keyframes: { timelinePosition: number; value: { type: string; value: unknown }; easing: { type: string; easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number }; easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number } } }[] }[] }
              if (b.timelineDuration === undefined) continue
              const tracks = b.tracks || []
              for (const track of tracks) {
                effectTracks.push({
                  collection: 'effects',
                  index: parseInt(indexStr, 10),
                  field,
                  baseValue: b.baseValue ? formatKeyframeValue(b.baseValue) : '?',
                  duration: b.timelineDuration,
                  keyframes: (track.keyframes || []).map(kf => ({
                    position: rounded(kf.timelinePosition),
                    value: formatKeyframeValue(kf.value),
                    easing: easingLabel(kf.easing),
                    easingCSS: easingToCSS(kf.easing),
                  })),
                })
              }
            }
          }
        }
      }

      // Clip and nested timeline info
      const isClip = motionNode.isClip === true
      const isClipBackedInstance = motionNode.isClipBackedComponentInstance === true
      let nestedTimelineOffset: number | null = null
      if (isClipBackedInstance && motionNode.getNestedTimelineOffset) {
        try { nestedTimelineOffset = motionNode.getNestedTimelineOffset() } catch { /* ignore */ }
      }

      const timelineDuration = timelines && timelines.length > 0 ? timelines[0].duration : null

      motionEntries.push({
        nodeName: node.name,
        nodeId: node.id,
        link: nodeLink(node),
        isClip,
        isClipBackedInstance,
        nestedTimelineOffset,
        animationStyles: styleEntries,
        propertyTracks,
        fillStrokeTracks,
        effectTracks,
        timelineDuration,
      })
    }

    // === #1 Semantic HTML element hints — auto-detect and validate parent/child legality ===
    type SemanticHint = { tag: string; source: 'authored' | 'inferred' } | null
    type SemanticIssue = { tag: string; source: 'authored' | 'inferred'; reason: string }
    type SemanticDecision = { hint: SemanticHint; issue?: SemanticIssue; rejected?: SemanticIssue }
    const listTags = new Set(['ul', 'ol', 'menu'])
    const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])
    const blockTags = new Set(['address', 'article', 'aside', 'blockquote', 'div', 'dl', 'fieldset', 'footer', 'form', 'header', 'hr', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul', 'menu', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
    const interactiveTags = new Set(['a', 'button', 'input', 'select', 'textarea'])
    function semanticInvalidReason(tag: string, ancestors: readonly string[]): string | null {
      const parent = ancestors[ancestors.length - 1]
      if (parent && listTags.has(parent) && tag !== 'li') return '<' + parent + '> direct children must be <li>'
      if (tag === 'li' && (!parent || !listTags.has(parent))) return '<li> requires a direct <ul>, <ol>, or <menu> parent'
      const voidParent = [...ancestors].reverse().find((ancestor) => voidTags.has(ancestor))
      if (voidParent) return 'void element <' + voidParent + '> cannot have semantic children'
      const restrictedTextParent = [...ancestors].reverse().find((ancestor) => ancestor === 'p' || /^h[1-6]$/.test(ancestor))
      if (restrictedTextParent && blockTags.has(tag)) return '<' + restrictedTextParent + '> cannot contain block descendant <' + tag + '>'
      const interactiveParent = [...ancestors].reverse().find((ancestor) => interactiveTags.has(ancestor))
      if (interactiveParent && interactiveTags.has(tag)) return 'interactive control <' + tag + '> cannot be nested inside <' + interactiveParent + '>'
      return null
    }
    function getSemanticHintStructured(node: SceneNode, semanticAncestors: readonly string[] = []): SemanticDecision {
      // Authored: designer wrote semantic(<tag>) in the node description — always wins
      if ('description' in node) {
        const desc = ((node as ComponentNode).description || '').trim()
        const authoredMatch = desc.match(/\bsemantic\s*\(\s*<?(\w+)>?\s*\)/i)
        if (authoredMatch) {
          const hint = { tag: authoredMatch[1].toLowerCase(), source: 'authored' as const }
          const reason = semanticInvalidReason(hint.tag, semanticAncestors)
          return reason ? { hint, issue: { ...hint, reason } } : { hint }
        }
      }

      // Propagated: child of an inferred list gets <li>
      const parentSemanticTag = semanticAncestors[semanticAncestors.length - 1]
      let hint: SemanticHint = listTags.has(parentSemanticTag) ? { tag: 'li', source: 'inferred' } : null

      const name = node.name.toLowerCase().replace(/[-_]/g, ' ')
      const type = node.type

      // Text nodes → various semantic elements based on style/role
      if (!hint && type === 'TEXT') {
        const t = node as TextNode
        const fs = typeof t.fontSize === 'number' ? t.fontSize : 0
        // Link detection: hyperlinked text
        const hl = t.hyperlink as HyperlinkTarget | null
        if (hl && typeof hl === 'object' && 'type' in hl && hl.type === 'URL') hint = { tag: 'a', source: 'inferred' }
        // Heading detection: large text or name pattern
        else if (/^h[1-6]\b/.test(name) || /heading|title/.test(name)) {
          const level = /^h([1-6])/.exec(name)
          hint = { tag: level ? 'h' + level[1] : fs >= 32 ? 'h1' : fs >= 24 ? 'h2' : fs >= 20 ? 'h3' : 'h2', source: 'inferred' }
        }
        else if (fs >= 32) hint = { tag: 'h1', source: 'inferred' }
        else if (fs >= 24) hint = { tag: 'h2', source: 'inferred' }
        // Paragraph
        else if (/paragraph|body|description|caption/.test(name)) hint = { tag: 'p', source: 'inferred' }
      }

      // Frame-like nodes — check naming patterns
      if (!hint && (type === 'FRAME' || type === 'COMPONENT' || type === 'INSTANCE' || type === 'SECTION')) {
        // Navigation
        if (/\bnav\b|navigation|navbar|nav bar|breadcrumb/.test(name)) hint = { tag: 'nav', source: 'inferred' }
        // Header
        else if (/\bheader\b|site.?header|page.?header|top.?bar/.test(name)) hint = { tag: 'header', source: 'inferred' }
        // Footer
        else if (/\bfooter\b|site.?footer|page.?footer/.test(name)) hint = { tag: 'footer', source: 'inferred' }
        // Main content
        else if (/\bmain\b|main.?content/.test(name)) hint = { tag: 'main', source: 'inferred' }
        // Aside / sidebar
        else if (/\baside\b|sidebar|side.?bar|side.?panel/.test(name)) hint = { tag: 'aside', source: 'inferred' }
        // Article
        else if (/\barticle\b|blog.?post|news.?item|card.?content/.test(name)) hint = { tag: 'article', source: 'inferred' }
        // Section — only when the layer is not a Figma SECTION node (which is a canvas organisational concept)
        else if (/\bsection\b|content.?section|page.?section/.test(name) && type !== 'SECTION') hint = { tag: 'section', source: 'inferred' }
        // List detection — repeated identical-name children in auto-layout or grid
        if (!hint && 'children' in node) {
          const isAutoLayout = 'layoutMode' in node && (node as FrameNode).layoutMode !== 'NONE'
          const isGrid = 'layoutGrids' in node && Array.isArray((node as FrameNode).layoutGrids) && (node as FrameNode).layoutGrids.length > 0
          if ((isAutoLayout || isGrid) && designChildren(node).length >= 2) {
            const children = designChildren(node)
            const firstType = children[0].type
            const firstName = children[0].name
            const allSame = children.every(c => c.type === firstType && c.name === firstName)
            if (allSame && (firstType === 'INSTANCE' || firstType === 'FRAME' || firstType === 'COMPONENT')) {
               hint = { tag: 'ul', source: 'inferred' }
            }
          }
        }
        // Form elements
        if (!hint && /\bform\b/.test(name)) hint = { tag: 'form', source: 'inferred' }
        if (!hint && /\binput\b|text.?field|text.?input|search.?field/.test(name)) hint = { tag: 'input', source: 'inferred' }
        if (!hint && /\bselect\b|dropdown|combobox/.test(name)) hint = { tag: 'select', source: 'inferred' }
        if (!hint && /\btextarea\b|text.?area|multi.?line/.test(name)) hint = { tag: 'textarea', source: 'inferred' }
        // Button detection — name or small interactive frame
        if (!hint && /\bbtn\b|\bbutton\b|cta\b/.test(name)) hint = { tag: 'button', source: 'inferred' }
        // Image container
        if (!hint && /\bimg\b|\bimage\b|photo|thumbnail|avatar|logo/.test(name)) hint = { tag: 'img', source: 'inferred' }
        // Dialog / modal
        if (!hint && /\bdialog\b|\bmodal\b|popup|popover|overlay/.test(name)) hint = { tag: 'dialog', source: 'inferred' }
      }

      if (!hint) return { hint: null }
      const reason = semanticInvalidReason(hint.tag, semanticAncestors)
      return reason ? { hint: null, rejected: { ...hint, reason } } : { hint }
    }
    function getSemanticHint(node: SceneNode, semanticAncestors: readonly string[] = []): string {
      const decision = getSemanticHintStructured(node, semanticAncestors)
      if (decision.rejected) return ' ~semantic-rejected(<' + decision.rejected.tag + '>; ' + decision.rejected.reason + ')'
      if (!decision.hint) return ''
      const display = decision.hint.source === 'authored' ? ' semantic(<' + decision.hint.tag + '>)' : ' ~semantic(<' + decision.hint.tag + '>)'
      return display + (decision.issue ? ' ⚠semantic-invalid(' + decision.issue.reason + ')' : '')
    }

    // === #2 Component variant → CSS state mapping ===
    // Detects state-related variant properties and emits the available states
    function getVariantStateInfo(node: SceneNode): string {
      if (node.type !== 'COMPONENT_SET') return ''
      const csNode = node as ComponentSetNode
      const defs = csNode.componentPropertyDefinitions || {}
      // Look for a property that contains state-like values
      const stateKeywords = ['hover', 'active', 'pressed', 'focus', 'focused', 'disabled', 'selected', 'checked', 'error', 'loading', 'visited']
      const cssPseudoMap: Record<string, string> = {
        hover: ':hover', active: ':active', pressed: ':active',
        focus: ':focus', focused: ':focus-visible',
        disabled: ':disabled', '[disabled]': ':disabled',
        selected: '[aria-selected]', checked: ':checked',
        error: '[aria-invalid]', visited: ':visited',
      }
      const stateEntries: string[] = []
      for (const [key, def] of Object.entries(defs)) {
        if (def.type !== 'VARIANT') continue
        const cleanKey = key.replace(/#\d+:\d+$/, '').toLowerCase()
        // Check if property name itself is state-related
        if (/state|status|interaction|mode/.test(cleanKey)) {
          const values = (def as ComponentPropertyDefinitions[string] & { variantOptions?: string[] }).variantOptions || []
          for (const val of values) {
            const valLower = val.toLowerCase()
            if (stateKeywords.includes(valLower)) {
              const css = cssPseudoMap[valLower] || valLower
              stateEntries.push(css)
            }
          }
        }
        // Check if it's a boolean-style state: property named "disabled", "selected", etc.
        if (stateKeywords.includes(cleanKey)) {
          const css = cssPseudoMap[cleanKey] || cleanKey
          stateEntries.push(css)
        }
      }
      if (stateEntries.length === 0) return ''
      // Deduplicate
      const unique = [...new Set(stateEntries)]
      return ' states(' + unique.join(', ') + ')'
    }

    // === #3 Interactive role detection — frames with prototype actions ===
    function getInteractiveRoleInfo(node: SceneNode): string {
      if (!('reactions' in node)) return ''
      const reactions = (node as FrameNode).reactions
      if (!reactions || reactions.length === 0) return ''
      const triggers: string[] = []
      for (const reaction of reactions) {
        if (!reaction.trigger) continue
        const t = (reaction.trigger as { type: string }).type
        if (t === 'ON_CLICK' || t === 'ON_PRESS') triggers.push('click')
        else if (t === 'ON_HOVER' || t === 'MOUSE_ENTER') triggers.push('hover')
        else if (t === 'ON_DRAG') triggers.push('drag')
        else if (t === 'ON_KEY_DOWN') triggers.push('keyboard')
      }
      if (triggers.length === 0) return ''
      const unique = [...new Set(triggers)]
      return ' interactive(' + unique.join(', ') + ')'
    }

    // === #4 Position sticky/fixed from description convention ===
    // === #5 Container query hints from description convention ===
    // === #6 ARIA/accessibility notes from description convention ===
    function getDescriptionHints(node: SceneNode): string {
      if (!('description' in node)) return ''
      const desc = ((node as ComponentNode).description || '').trim()
      if (!desc) return ''
      const hints: string[] = []

      // #4 — Position hints
      if (/\bsticky\b/i.test(desc)) hints.push('position(sticky)')
      if (/\bfixed\b/i.test(desc) && !/\bfixed.?width\b/i.test(desc) && !/\bfixed.?height\b/i.test(desc)) hints.push('position(fixed)')

      // #5 — Container query hints
      if (/@container\b/i.test(desc)) hints.push('@container')
      if (/\bcontainer.?query\b/i.test(desc)) hints.push('@container')

      // #6 — ARIA / accessibility notes
      // Match aria-* directives in description
      const ariaMatches = desc.match(/aria-[\w-]+\s*[:=]\s*"[^"]*"|aria-[\w-]+\s*[:=]\s*\S+/gi)
      if (ariaMatches) {
        for (const m of ariaMatches) {
          const cleaned = m.replace(/\s*[:=]\s*/, ': ').trim()
          hints.push('a11y(' + cleaned + ')')
        }
      }
      // Match role=X
      const roleMatch = desc.match(/\brole\s*[:=]\s*"?(\w+)"?/i)
      if (roleMatch) hints.push('a11y(role: ' + roleMatch[1] + ')')
      // Match aria-label shorthand
      if (/\blabel\s*[:=]\s*"([^"]*)"/i.test(desc) && !ariaMatches?.some(m => /aria-label/i.test(m))) {
        const labelMatch = desc.match(/\blabel\s*[:=]\s*"([^"]*)"/i)
        if (labelMatch) hints.push('a11y(aria-label: "' + labelMatch[1] + '")')
      }

      // Emit remaining description as a note if it has non-hint content
      // (strip out the parsed hints to see if there's more)
      const remainder = desc
        .replace(/\bsticky\b/gi, '')
        .replace(/\bfixed\b/gi, '')
        .replace(/@container\b/gi, '')
        .replace(/\bcontainer.?query\b/gi, '')
        .replace(/aria-[\w-]+\s*[:=]\s*"[^"]*"|aria-[\w-]+\s*[:=]\s*\S+/gi, '')
        .replace(/\brole\s*[:=]\s*"?\w+"?/gi, '')
        .replace(/\blabel\s*[:=]\s*"[^"]*"/gi, '')
        .replace(/\bsemantic\s*\(\s*<?[^>)]+>?\s*\)/gi, '')
        .replace(/[,;·\s]+/g, ' ')
        .trim()
      if (remainder.length > 0 && remainder.length < 200) {
        hints.push('desc("' + remainder + '")')
      }

      if (hints.length === 0) return ''
      return ' ' + hints.join(' ')
    }

    async function getSpacerInfo(node: SceneNode): Promise<string> {
      if (node.type !== 'INSTANCE') return ''
      if ('visible' in node && !node.visible) return ''
      const main = await (node as InstanceNode).getMainComponentAsync()
      const spacerName = ((main?.parent?.type === 'COMPONENT_SET' ? main.parent.name + '/' : '') + (main?.name || node.name)).toLowerCase()
      if (!/(^|[\s/_-])spacer([\s/_-]|$)/.test(spacerName)) return ''
      const parent = node.parent && 'children' in node.parent ? node.parent : null
      const relevant = parent ? parent.children.filter((child) => !('visible' in child) || child.visible) : [node]
      const index = relevant.indexOf(node)
      const marker = relevant.length <= 1 ? 'edge:both' : index <= 0 ? 'edge:start' : index === relevant.length - 1 ? 'edge:end' : 'mid'
      const bv = getDirectBoundVariables(node) as Record<string, VariableAlias> | undefined
      const parentMode = parent && 'layoutMode' in parent ? parent.layoutMode : 'NONE'
      const alias = parentMode === 'HORIZONTAL' ? bv?.width : parentMode === 'VERTICAL' ? bv?.height : bv?.width || bv?.height || bv?.itemSpacing
      const token = await resolveVarName(alias)
      return ' spacer(' + marker + ')' + (token ? ' spacing($' + token + ')' : '')
    }

    async function getNodeLine(node: SceneNode, indent: number, semanticAncestors: readonly string[] = []): Promise<string> {
      const prefix = '  '.repeat(indent) + '- '
      let line = prefix + '**' + node.name + '** (' + node.type + ') #' + node.id

      line += getVisibilityInfo(node)
      if (isAbsolute(node)) line += ' ⊹absolute'
      line += getAbsoluteBoundsInfo(node)
      line += await getComponentInfo(node)
      line += await getSpacerInfo(node)
      line += await getDimensionsInfo(node)
      line += getColSpanInfo(node)
      line += getAspectRatioInfo(node)
      line += await getLayoutInfo(node)
      line += await getModesInfo(node)
      line += getConstraintsInfo(node)
      line += getClipInfo(node)
      line += getMaskInfo(node)
      line += getRotationInfo(node)
      line += getBlendModeInfo(node)
      line += await getCornerRadiusInfo(node)
      line += await getFillInfo(node)
      line += getMediaFillInfo(node)
      line += await getStrokeInfo(node)
      line += getOpacityInfo(node)
      line += await getTextStyleInfo(node)
      line += await getEffectStyleInfo(node)
      line += await getEffectDetailsInfo(node)
      line += await getGridStyleInfo(node)
      line += getAnnotationInfo(node)
      line += getMeasurementInfo(node)
      line += getSemanticHint(node, semanticAncestors)
      line += getVariantStateInfo(node)
      line += getInteractiveRoleInfo(node)
      line += getDescriptionHints(node)

      if (node.type === 'TEXT') {
        const t = node as TextNode
        // Text alignment — only emit non-default values
        const hAlign = t.textAlignHorizontal as string
        if (hAlign && hAlign !== 'LEFT') {
          const hMap: Record<string, string> = { CENTER: 'center', RIGHT: 'right', JUSTIFIED: 'justify' }
          if (hMap[hAlign]) line += ' text-align:' + hMap[hAlign]
        }
        const vAlign = t.textAlignVertical as string
        if (vAlign && vAlign !== 'TOP') {
          const vMap: Record<string, string> = { CENTER: 'middle', BOTTOM: 'bottom' }
          if (vMap[vAlign]) line += ' vertical-align:' + vMap[vAlign]
        }
        // Text case — text-transform
        const tc = t.textCase as string
        if (tc && tc !== 'ORIGINAL') {
          const caseMap: Record<string, string> = { UPPER: 'uppercase', LOWER: 'lowercase', TITLE: 'capitalize', SMALL_CAPS: 'small-caps', SMALL_CAPS_FORCED: 'all-small-caps' }
          if (caseMap[tc]) line += ' case:' + caseMap[tc]
        }
        // Text decoration
        const td = textDecorationName(t.textDecoration)
        if (td) {
          line += ' decoration:' + td
          const decorationDetail = buildTextDecorationDetail(t)
          if (decorationDetail) {
            const parts: string[] = []
            if (typeof decorationDetail.style === 'string') parts.push('style:' + decorationDetail.style)
            const thickness = decorationDetail.thickness as { unit: string; value?: number } | undefined
            if (thickness) parts.push('thickness:' + (thickness.unit === 'PERCENT' ? thickness.value + '%' : thickness.unit === 'PIXELS' ? thickness.value + 'px' : 'auto'))
            const offset = decorationDetail.offset as { unit: string; value?: number } | undefined
            if (offset) parts.push('offset:' + (offset.unit === 'PERCENT' ? offset.value + '%' : offset.unit === 'PIXELS' ? offset.value + 'px' : 'auto'))
            if (typeof decorationDetail.skipInk === 'boolean') parts.push('skipInk:' + decorationDetail.skipInk)
            if (decorationDetail.color !== undefined) parts.push('color:' + (decorationDetail.color === 'auto' ? 'auto' : 'custom'))
            if (parts.length > 0) line += '(' + parts.join(' ') + ')'
          }
        }
        // Text resize & truncation — critical for overflow behavior
        const autoResize = t.textAutoResize
        if (autoResize === 'NONE') line += ' textFixed'
        else if (autoResize === 'HEIGHT') line += ' textAutoH'
        // WIDTH_AND_HEIGHT is default/hug — skip
        const trunc = t.textTruncation
        if (trunc === 'ENDING') {
          const ml = t.maxLines
          line += ' truncate' + (ml !== null ? '(' + ml + ' lines)' : '')
        }
        const textChars = t.characters
        line += ' — "' + textChars + '"'
        // Detect placeholder text — common default/unoverridden content
        const lc = textChars.trim().toLowerCase()
        const PLACEHOLDER_PATTERNS = ['title', 'subtitle', 'description', 'heading', 'subheading', 'label', 'placeholder', 'your text here', 'lorem ipsum', 'body text', 'text', 'enter text', 'add text', 'caption', 'paragraph']
        if (PLACEHOLDER_PATTERNS.includes(lc) || /^lorem ipsum/i.test(textChars.trim())) {
          line += ' ⚠ placeholder'
        }
        // Hyperlink
        const hl = t.hyperlink as HyperlinkTarget | null
        if (hl && typeof hl === 'object' && 'type' in hl) {
          if (hl.type === 'URL') line += ' link(' + hl.value + ')'
          else if (hl.type === 'NODE') line += ' link(#' + hl.value + ')'
        }
        // Paragraph spacing / indent (non-default values only)
        const pSpacing = t.paragraphSpacing as number | typeof figma.mixed
        if (typeof pSpacing === 'number' && pSpacing > 0) {
          line += ' paragraphGap:' + Math.round(pSpacing)
        }
        const pIndent = t.paragraphIndent as number | typeof figma.mixed
        if (typeof pIndent === 'number' && pIndent > 0) {
          line += ' indent:' + Math.round(pIndent)
        }
        // OpenType features — font-feature-settings
        const otf = t.openTypeFeatures as Record<string, boolean> | typeof figma.mixed
        if (otf && typeof otf === 'object') {
          const enabled = Object.keys(otf).filter(k => otf[k])
          if (enabled.length > 0) line += ' opentype(' + enabled.join(',') + ')'
        }
        // Text wrap style
        const tws = (t as unknown as { textWrapStyle?: string }).textWrapStyle
        if (tws && tws !== 'AUTO') line += ' textWrap:' + tws.toLowerCase()
        // Leading trim
        const lt = (t as unknown as { leadingTrim?: string }).leadingTrim
        if (lt && lt !== 'NONE') line += ' leadingTrim:' + lt.toLowerCase()
        // List spacing
        const lsp = (t as unknown as { listSpacing?: number }).listSpacing
        if (typeof lsp === 'number' && lsp > 0) line += ' listGap:' + Math.round(lsp)
        // Hanging punctuation / hanging list
        const hp = (t as unknown as { hangingPunctuation?: boolean }).hangingPunctuation
        if (hp) line += ' hangingPunct'
        const hlst = (t as unknown as { hangingList?: boolean }).hangingList
        if (hlst) line += ' hangingList'
        // Mixed text segments — indicate when inline formatting exists
        if (t.fontName === figma.mixed || t.fontSize === figma.mixed || t.fills === figma.mixed) {
          line += ' ⚠mixed-styles'
        }
      }

      // Frame-level hyperlinks (non-text nodes) — check via 'hyperlink' property presence
      if (node.type !== 'TEXT' && 'hyperlink' in node) {
        const fhl = (node as unknown as { hyperlink: HyperlinkTarget | null }).hyperlink
        if (fhl && typeof fhl === 'object' && 'type' in fhl) {
          if (fhl.type === 'URL') line += ' link(' + fhl.value + ')'
          else if (fhl.type === 'NODE') line += ' link(#' + fhl.value + ')'
        }
      }

      // For hidden nodes with children, append child count summary
      if ('visible' in node && !(node as FrameNode).visible && 'children' in node) {
        const childCount = (node as FrameNode).children.length
        if (childCount > 0) {
          line += ' (' + childCount + ' children — not rendered)'
        }
      }

      line += ' [→](' + nodeLink(node) + ')'
      return line
    }

    function sortSpatially(children: SceneNode[]): SceneNode[] {
      // Sort top-to-bottom, left-to-right (reading order for free-placed children like in sections)
      return children.sort((a, b) => {
        const ay = 'y' in a ? (a as FrameNode).y : 0
        const by = 'y' in b ? (b as FrameNode).y : 0
        // Group into rows: if Y positions are within 50px, treat as same row
        const rowThreshold = 50
        if (Math.abs(ay - by) > rowThreshold) return ay - by
        const ax = 'x' in a ? (a as FrameNode).x : 0
        const bx = 'x' in b ? (b as FrameNode).x : 0
        return ax - bx
      })
    }

    // Responsive Grid Summary — generates a comparison table for COMPONENT_SET variants with grid layouts
    async function generateResponsiveGridSummary(csNode: ComponentSetNode, indent: number): Promise<string[]> {
      const variants = csNode.children
      if (variants.length < 2) return []

      // Detect the device/responsive property name
      const defs = csNode.componentPropertyDefinitions || {}
      const devicePropName = Object.keys(defs).find(k => {
        const def = defs[k]
        return def.type === 'VARIANT' && /device|breakpoint|screen|size|layout|viewport/i.test(k)
      })

      // Collect grid info per variant
      type GridChildInfo = { name: string; colStart: number; colSpan: number; rowStart: number; rowSpan: number; colCount: number; hAlign: string; vAlign: string; width: number; height: number; aspectLabel: string | null }
      type VariantGridInfo = {
        variantName: string
        variantDimStr: string
        gridChildren: GridChildInfo[]
        colGapToken: string | null
        colGapRaw: number
        rowGapToken: string | null
        rowGapRaw: number
        padTokens: { top: string; right: string; bottom: string; left: string }
        padRaw: { top: number; right: number; bottom: number; left: number }
        colCount: number
        hasRowWrap: boolean
        rowLayout: string[][]
      }

      const variantInfos: VariantGridInfo[] = []
      for (const variant of variants) {
        if (variant.type !== 'COMPONENT') continue
        // Variant dimensions (variable-aware)
        const vBv = variant.boundVariables as Record<string, VariableAlias> | undefined
        const vwVar = await resolveVarName(vBv?.width)
        const vhVar = await resolveVarName(vBv?.height)
        const vhSizing = 'layoutSizingHorizontal' in variant ? (variant as ComponentNode).layoutSizingHorizontal : 'FIXED'
        const vvSizing = 'layoutSizingVertical' in variant ? (variant as ComponentNode).layoutSizingVertical : 'FIXED'
        const wStr = vhSizing === 'FIXED' ? (vwVar ? '$' + vwVar : String(Math.round(variant.width))) : vhSizing.toLowerCase()
        const hStr = vvSizing === 'FIXED' ? (vhVar ? '$' + vhVar : String(Math.round(variant.height))) : vvSizing.toLowerCase()
        const variantDimStr = wStr + '×' + hStr
        // Find the first grid-layout child frame (the "content" frame)
        let gridFrame: FrameNode | null = null
        if ('children' in variant) {
          for (const child of (variant as ComponentNode).children) {
            if ('layoutMode' in child && (child as FrameNode).layoutMode === 'GRID') {
              gridFrame = child as FrameNode
              break
            }
          }
        }
        if (!gridFrame) continue

        const bvRecord = gridFrame.boundVariables as Record<string, VariableAlias> | undefined
        const colGapToken = await resolveVarName(bvRecord?.gridColumnGap)
        const rowGapToken = await resolveVarName(bvRecord?.gridRowGap)
        const colGapRaw = typeof gridFrame.gridColumnGap === 'number' ? gridFrame.gridColumnGap : 0
        const rowGapRaw = typeof gridFrame.gridRowGap === 'number' ? gridFrame.gridRowGap : 0

        const ptVar = await resolveVarName(bvRecord?.paddingTop)
        const prVar = await resolveVarName(bvRecord?.paddingRight)
        const pbVar = await resolveVarName(bvRecord?.paddingBottom)
        const plVar = await resolveVarName(bvRecord?.paddingLeft)
        const ptRaw = typeof gridFrame.paddingTop === 'number' ? gridFrame.paddingTop : 0
        const prRaw = typeof gridFrame.paddingRight === 'number' ? gridFrame.paddingRight : 0
        const pbRaw = typeof gridFrame.paddingBottom === 'number' ? gridFrame.paddingBottom : 0
        const plRaw = typeof gridFrame.paddingLeft === 'number' ? gridFrame.paddingLeft : 0

        // Read grid dimensions from native API
        const colCount = typeof gridFrame.gridColumnCount === 'number' ? gridFrame.gridColumnCount : 0

        // Read col/row placement from native grid child properties
        const gridChildren: GridChildInfo[] = []
        if (colCount > 0) {
          for (const child of gridFrame.children) {
            const colStart = 'gridColumnAnchorIndex' in child ? (child as SceneNode & { gridColumnAnchorIndex: number }).gridColumnAnchorIndex + 1 : 1
            const colSpan = 'gridColumnSpan' in child ? (child as SceneNode & { gridColumnSpan: number }).gridColumnSpan : 1
            const rowStart = 'gridRowAnchorIndex' in child ? (child as SceneNode & { gridRowAnchorIndex: number }).gridRowAnchorIndex + 1 : 1
            const rowSpan = 'gridRowSpan' in child ? (child as SceneNode & { gridRowSpan: number }).gridRowSpan : 1
            const hAlign = 'gridChildHorizontalAlign' in child ? (child as SceneNode & { gridChildHorizontalAlign: string }).gridChildHorizontalAlign : 'AUTO'
            const vAlign = 'gridChildVerticalAlign' in child ? (child as SceneNode & { gridChildVerticalAlign: string }).gridChildVerticalAlign : 'AUTO'
            const cw = 'width' in child ? child.width : 0
            const ch = 'height' in child ? child.height : 0
            const aspectLabel = matchCommonRatio(cw, ch)
            gridChildren.push({ name: child.name, colStart, colSpan, rowStart, rowSpan, colCount, hAlign, vAlign, width: cw, height: ch, aspectLabel })
          }
        }

        // Detect row wrapping from native row anchors
        const rowBuckets: Record<number, string[]> = {}
        for (const gc of gridChildren) {
          if (!rowBuckets[gc.rowStart]) rowBuckets[gc.rowStart] = []
          rowBuckets[gc.rowStart].push(gc.name)
        }
        const sortedRowKeys = Object.keys(rowBuckets).map(Number).sort((a, b) => a - b)
        const rowLayout: string[][] = sortedRowKeys.map(k => rowBuckets[k])

        variantInfos.push({
          variantName: variant.name,
          variantDimStr,
          gridChildren,
          colGapToken,
          colGapRaw,
          rowGapToken,
          rowGapRaw,
          padTokens: { top: ptVar || '', right: prVar || '', bottom: pbVar || '', left: plVar || '' },
          padRaw: { top: ptRaw, right: prRaw, bottom: pbRaw, left: plRaw },
          colCount,
          hasRowWrap: rowLayout.length > 1,
          rowLayout,
        })
      }

      if (variantInfos.length < 2) return []
      // Only emit if at least one variant uses a grid
      if (!variantInfos.some(v => v.colCount > 0)) return []

      const pad = '  '.repeat(indent)
      const summaryLines: string[] = []

      // Device property line
      if (devicePropName) {
        summaryLines.push(pad + '  **Responsive via:** `' + devicePropName + '` property (' + variantInfos.map(v => v.variantName.replace(/^.*=/, '')).join(' → ') + ')')
      }

      // Grid summary header
      const colCount = variantInfos[0]?.colCount || 0
      summaryLines.push(pad + '  **Responsive grid:** ' + colCount + '-col')
      summaryLines.push(pad + '')

      // Collect all unique child names across all variants (union, preserving order from first variant)
      const allChildNames: string[] = []
      for (const vi of variantInfos) {
        for (const gc of vi.gridChildren) {
          if (!allChildNames.includes(gc.name)) allChildNames.push(gc.name)
        }
      }

      // Build the table with a Notes column for annotations
      const headerCols = variantInfos.map(v => v.variantName.replace(/^.*=/, ''))
      summaryLines.push(pad + '  | Child | ' + headerCols.join(' | ') + ' | Notes |')
      summaryLines.push(pad + '  |' + '---|'.repeat(headerCols.length + 2))

      // Frame size row
      const sizeCells = variantInfos.map(v => v.variantDimStr)
      summaryLines.push(pad + '  | size (w×h) | ' + sizeCells.join(' | ') + ' | |')

      // Child grid placement rows — col(start/span of total)
      for (const childName of allChildNames) {
        const cells = variantInfos.map(vi => {
          const gc = vi.gridChildren.find(c => c.name === childName)
          if (!gc) return '—'
          let cell = 'col(' + gc.colStart + '/' + gc.colSpan + ' of ' + gc.colCount + ')'
          if (gc.rowSpan > 1 || gc.rowStart > 1) cell += ' row(' + gc.rowStart + '/' + gc.rowSpan + ')'
          const cellAlignMap: Record<string, string> = { MIN: 'start', CENTER: 'center', MAX: 'end', AUTO: 'auto', STRETCH: 'stretch' }
          cell += ' justifySelf:' + (cellAlignMap[gc.hAlign] || gc.hAlign.toLowerCase())
          cell += ' alignSelf:' + (cellAlignMap[gc.vAlign] || gc.vAlign.toLowerCase())
          return cell
        })
        // Cross-breakpoint aspect ratio analysis for this child
        const childAspects = variantInfos.map(vi => {
          const gc = vi.gridChildren.find(c => c.name === childName)
          return gc ? gc.aspectLabel : null
        })
        const nonNullAspects = childAspects.filter((a): a is string => a !== null)
        let aspectNote = ''
        if (nonNullAspects.length > 0) {
          const uniqueAspects = [...new Set(nonNullAspects)]
          if (uniqueAspects.length === 1 && nonNullAspects.length === variantInfos.length) {
            // Same ratio at every breakpoint — stable → resolve to variable name if available
            aspectNote = 'aspect: ' + aspectDisplayLabel(uniqueAspects[0]) + ' (stable)'
          } else if (uniqueAspects.length === 1 && nonNullAspects.length < variantInfos.length) {
            // Ratio detected at some breakpoints, not others (child absent or non-matching)
            aspectNote = 'aspect: ' + aspectDisplayLabel(uniqueAspects[0]) + ' (partial)'
          } else if (uniqueAspects.length > 1) {
            // Ratio shifts across breakpoints — show the progression with variable names
            const progression = childAspects.map(a => a ? aspectDisplayLabel(a) : '—').join('→')
            aspectNote = 'aspect: varies (' + progression + ')'
          }
        }
        summaryLines.push(pad + '  | ' + childName + ' | ' + cells.join(' | ') + ' | ' + aspectNote + ' |')
      }

      // colGap row — detect token swaps
      const colGapCells = variantInfos.map(v => v.colGapToken ? '$' + v.colGapToken : String(v.colGapRaw))
      const colGapTokens = new Set(variantInfos.map(v => v.colGapToken || ''))
      const colGapNote = colGapTokens.size > 1 ? '† token-swap' : ''
      summaryLines.push(pad + '  | colGap | ' + colGapCells.join(' | ') + ' | ' + colGapNote + ' |')

      // rowGap row if any variant has rowGap
      if (variantInfos.some(v => v.rowGapToken || v.rowGapRaw > 0)) {
        const rowGapCells = variantInfos.map(v => {
          if (v.rowGapToken) return '$' + v.rowGapToken
          if (v.rowGapRaw > 0) return String(v.rowGapRaw)
          return '—'
        })
        const rowGapTokens = new Set(variantInfos.filter(v => v.rowGapToken || v.rowGapRaw > 0).map(v => v.rowGapToken || ''))
        const rowGapNote = rowGapTokens.size > 1 ? '† token-swap' : ''
        const hasVariantOnly = variantInfos.some(v => !v.rowGapToken && v.rowGapRaw === 0) && variantInfos.some(v => v.rowGapToken || v.rowGapRaw > 0)
        summaryLines.push(pad + '  | rowGap | ' + rowGapCells.join(' | ') + ' | ' + (rowGapNote || (hasVariantOnly ? '† variant-only' : '')) + ' |')
      }

      // Padding row — show token names, flag when tokens themselves change
      const padCells = variantInfos.map(v => {
        const t = v.padTokens.top ? '$' + v.padTokens.top : String(v.padRaw.top)
        const r = v.padTokens.right ? '$' + v.padTokens.right : String(v.padRaw.right)
        return t + ' / ' + r
      })
      const padTokenSets = new Set(variantInfos.map(v => (v.padTokens.top || '') + '|' + (v.padTokens.right || '')))
      const padNote = padTokenSets.size > 1 ? '† token-swap' : ''
      summaryLines.push(pad + '  | padding (v/h) | ' + padCells.join(' | ') + ' | ' + padNote + ' |')

      // Row-wrap annotations (now as table rows with notes)
      for (const vi of variantInfos) {
        if (vi.hasRowWrap) {
          const rowDescs = vi.rowLayout.map((row, i) => 'row ' + (i + 1) + ': ' + row.join(' + ')).join(', ')
          const emptyCells = variantInfos.map(() => '').join(' | ')
          summaryLines.push(pad + '  | ' + vi.variantName.replace(/^.*=/, '') + ' | ' + emptyCells + ' | † row-wrap: ' + vi.rowLayout.length + ' rows (' + rowDescs + ') |')
        }
      }

      summaryLines.push(pad + '')
      return summaryLines
    }

    // === JSON companion — structured per-node data ===
    type NodeJson = {
      id: string; name: string; type: string; depth: number; link: string; parentId: string | null
      siblingIndex: number
      visible: boolean; absolute: boolean; locked?: boolean
      absoluteBounds?: { x: number; y: number; width: number; height: number }
      component?: { sourceId: string; sourceName: string; sourceLink: string; setName: string | null; description: string; props: Record<string, { type: string; value: unknown; overridden: boolean; default?: unknown; options?: string[] }>; exposed: boolean; exposedInstances: string[] }
      componentPropertyDefinitions?: unknown
      description?: string
      variableBindings?: unknown
      styleBindings?: Record<string, string>
      tokenBindings?: Record<string, TokenBindingProvenance>
      spacer?: { marker: 'edge:start' | 'edge:end' | 'edge:both' | 'mid'; spacingToken: string | null; spacingBinding: TokenBindingProvenance | null }
      dimensions?: { width: number; height: number; widthToken: string | null; heightToken: string | null; hSizing: string; vSizing: string; minWidth?: number; minWidthToken?: string | null; maxWidth?: number; maxWidthToken?: string | null; minHeight?: number; minHeightToken?: string | null; maxHeight?: number; maxHeightToken?: string | null }
      gridPlacement?: { colStart: number; colSpan: number; colCount: number; rowStart?: number; rowSpan?: number; justifySelf?: string; alignSelf?: string }
      aspectRatio?: { label: string; token: string | null; locked: boolean; stable?: boolean }
      layout?: { mode: string; wrap?: boolean; gap?: { value: number; token: string | null }; counterAxisGap?: { value: number; token: string | null }; padding?: { top: number; right: number; bottom: number; left: number; topToken: string | null; rightToken: string | null; bottomToken: string | null; leftToken: string | null }; justify?: string; align?: string; justifyContent?: string; alignItems?: string; alignContent?: string; reverseZ?: boolean }
      overflow?: { scrollX: boolean; scrollY: boolean }
      modes?: Record<string, string>
      constraints?: { horizontal: string; vertical: string }
      clip?: boolean
      mask?: string | null
      rotation?: number
      blendMode?: string
      cornerRadius?: { topLeft: number; topRight: number; bottomLeft: number; bottomRight: number; uniform: boolean; tokens: { topLeft: string | null; topRight: string | null; bottomLeft: string | null; bottomRight: string | null }; smooth?: number }
      fills?: { type: string; color?: string; token?: string; opacity?: number; gradient?: string; count?: number }[]
      mediaFill?: { type: 'image' | 'video'; scaleMode?: string }
      strokes?: { color?: string; token?: string; weight: number | { top: number; right: number; bottom: number; left: number }; align: string; dash?: string; cap?: string; join?: string }[]
      opacity?: number
      textStyle?: { family: string; weight: string; size: number; sizeToken: string | null; lineHeight?: unknown; letterSpacing?: unknown; styleName?: string }
      effectStyle?: string | null
      effects?: { type: string; color?: string; offset?: { x: number; y: number }; radius?: number; spread?: number; token?: string }[]
      gridStyle?: string | null
      annotations?: { label: string; labelMarkdown: string | null; categoryId: string | null; category: string | null; properties: { type: string; value: unknown }[] }[]
      measurements?: MeasurementJson[]
      semantic?: string | null
      semanticSource?: 'authored' | 'inferred'
      semanticValidation?: { status: 'invalid-authored'; reason: string }
      semanticRejected?: { tag: string; source: 'inferred'; reason: string }
      variantStates?: string[]
      interactive?: string[]
      descriptionHints?: { position?: string; container?: boolean; a11y?: string[]; description?: string }
      text?: { characters: string; align?: string; verticalAlign?: string; case?: string; decoration?: string; decorationDetail?: Record<string, unknown>; autoResize?: string; truncate?: number | null; placeholder?: boolean; hyperlink?: string; paragraphGap?: number; indent?: number; openType?: string[]; textWrap?: string; leadingTrim?: string; listGap?: number; hangingPunct?: boolean; hangingList?: boolean; mixedStyles?: boolean }
      hyperlink?: string
      children?: NodeJson[]
    }

    // Measurements pinned in Dev Mode, listed on the node they start from (each one once).
    let measurementCount = 0
    async function annotationPropertyValue(node: SceneNode, type: AnnotationPropertyType): Promise<unknown> {
      try {
        if (type === 'padding' && 'paddingTop' in node) return { top: node.paddingTop, right: node.paddingRight, bottom: node.paddingBottom, left: node.paddingLeft }
        if (type === 'alignItems' && 'primaryAxisAlignItems' in node) return { primary: node.primaryAxisAlignItems, counter: node.counterAxisAlignItems }
        if ((type === 'fontFamily' || type === 'fontStyle') && node.type === 'TEXT') {
          if (node.fontName === figma.mixed) return '[mixed]'
          return type === 'fontFamily' ? node.fontName.family : node.fontName.style
        }
        if (type === 'fontWeight' && node.type === 'TEXT') return typeof node.fontWeight === 'number' && Number.isFinite(node.fontWeight) ? node.fontWeight : undefined
        if (type === 'mainComponent' && node.type === 'INSTANCE') { const component = await node.getMainComponentAsync(); return component ? { id: component.id, name: component.name } : null }
        if (type in node) { const value = (node as unknown as Record<string, unknown>)[type]; return value === figma.mixed ? '[mixed]' : aliasesAsIds(value) }
      } catch { return '[unavailable]' }
      return null
    }

    async function collectNodeJson(node: SceneNode, depth: number, semanticAncestors: readonly string[] = []): Promise<NodeJson> {
      const nj: NodeJson = {
        id: node.id, name: node.name, type: node.type, depth, link: nodeLink(node),
        parentId: node.parent && node.parent.type !== 'PAGE' && node.parent.type !== 'DOCUMENT' ? node.parent.id : null,
        siblingIndex: node.parent && 'children' in node.parent ? node.parent.children.indexOf(node) : 0,
        visible: !('visible' in node) || (node as FrameNode).visible,
        absolute: isAbsolute(node),
      }
      if ('locked' in node && (node as FrameNode).locked) nj.locked = true
      if ('description' in node && (node as ComponentNode).description) nj.description = (node as ComponentNode).description
      // Property definitions live on the component set, or on a standalone component.
      // A variant (a COMPONENT whose parent is a COMPONENT_SET) throws on this getter
      // ("Can only get component property definitions of a component set or non-variant
      // component"), so a variant is skipped here and its set carries the definitions.
      const ownsPropertyDefinitions = node.type === 'COMPONENT_SET' || (node.type === 'COMPONENT' && node.parent?.type !== 'COMPONENT_SET')
      if (ownsPropertyDefinitions) {
        try {
          const defs = (node as ComponentNode | ComponentSetNode).componentPropertyDefinitions
          if (defs) nj.componentPropertyDefinitions = aliasesAsIds(defs)
        } catch (_e) { /* not a definition owner; nothing to record */ }
      }
      const authoredBindings = getDirectBoundVariables(node)
      if (authoredBindings && Object.keys(authoredBindings).length > 0) nj.variableBindings = aliasesAsIds(authoredBindings)
      const sourceBindings = await getUnverifiedSourceBoundVariables(node)
      const unverifiedSourceProperties = sourceBindings ? Object.keys(sourceBindings).filter((property) => !authoredBindings || !(property in authoredBindings)) : []
      if (unverifiedSourceProperties.length > 0) {
        tokenValidationFindings.push({ code: 'INHERITED_BINDING_UNVERIFIED', pointer: '/validation/findings/' + tokenValidationFindings.length, nodeId: node.id, propertyPath: unverifiedSourceProperties.join(','), detail: 'Component-definition bindings for ' + unverifiedSourceProperties.join(', ') + ' were omitted because an instance raw override may mask them and rendered equivalence was not proven.' })
      }
      const styleBindings: Record<string, string> = {}
      for (const property of ['fillStyleId', 'strokeStyleId', 'textStyleId', 'effectStyleId', 'gridStyleId'] as const) {
        if (property in node) { const value = (node as unknown as Record<string, unknown>)[property]; if (typeof value === 'string' && value) styleBindings[property] = value }
      }
      if (Object.keys(styleBindings).length > 0) nj.styleBindings = styleBindings

      // Absolute bounds
      if ('absoluteBoundingBox' in node) {
        const b = (node as FrameNode).absoluteBoundingBox
        if (b) nj.absoluteBounds = { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) }
      }

      // Component instance
      if (node.type === 'INSTANCE') {
        const inst = node as InstanceNode
        const main = await inst.getMainComponentAsync()
        if (main) {
          const linkTarget = main.parent?.type === 'COMPONENT_SET' ? main.parent : main
          const setName = main.parent?.type === 'COMPONENT_SET' ? main.parent.name : null
          const propEntries: Record<string, { type: string; value: unknown; overridden: boolean; default?: unknown; options?: string[] }> = {}
          const props = inst.componentProperties
          if (props) {
            const defSource = main.parent?.type === 'COMPONENT_SET' ? main.parent as ComponentSetNode : main
            const defs = defSource.componentPropertyDefinitions || {}
            for (const [key, prop] of Object.entries(props)) {
              const cleanKey = key.replace(/#\d+:\d+$/, '')
              const def = defs[key]
              const overridden = def ? String(prop.value) !== String(def.defaultValue) : false
              propEntries[cleanKey] = { type: prop.type, value: prop.value, overridden }
              if (def) { if ('defaultValue' in def) propEntries[cleanKey].default = def.defaultValue; if ('variantOptions' in def && def.variantOptions) propEntries[cleanKey].options = def.variantOptions }
            }
          }
          nj.component = { sourceId: (linkTarget as SceneNode).id, sourceName: setName ? setName + '/' + main.name : main.name, sourceLink: nodeLink(linkTarget as SceneNode), setName, description: main.description || '', props: propEntries, exposed: inst.isExposedInstance === true, exposedInstances: (inst.exposedInstances || []).map((exposed) => exposed.id) }
        }
      }

      const bindToken = async (propertyPath: string, alias: VariableAlias | undefined): Promise<string | null> => {
        const resolved = await resolveTokenBinding(alias, node.id, propertyPath)
        if (resolved.provenance) (nj.tokenBindings ??= {})[propertyPath] = resolved.provenance
        return resolved.token
      }

      // Dimensions
      if ('width' in node && 'height' in node) {
        const frameTypes = ['FRAME', 'COMPONENT', 'INSTANCE', 'SECTION', 'COMPONENT_SET']
        if (frameTypes.includes(node.type)) {
          const bvNode = getDirectBoundVariables(node) as Record<string, VariableAlias> | undefined
          const wVar = await bindToken('dimensions.widthToken', bvNode?.width)
          const hVar = await bindToken('dimensions.heightToken', bvNode?.height)
          const hSizing = 'layoutSizingHorizontal' in node ? (node as FrameNode).layoutSizingHorizontal : 'FIXED'
          const vSizing = 'layoutSizingVertical' in node ? (node as FrameNode).layoutSizingVertical : 'FIXED'
          nj.dimensions = { width: Math.round(node.width), height: Math.round(node.height), widthToken: wVar, heightToken: hVar, hSizing, vSizing }
          const minWNode = 'minWidth' in node ? (node as FrameNode).minWidth : null
          const maxWNode = 'maxWidth' in node ? (node as FrameNode).maxWidth : null
          const minHNode = 'minHeight' in node ? (node as FrameNode).minHeight : null
          const maxHNode = 'maxHeight' in node ? (node as FrameNode).maxHeight : null
          if (typeof minWNode === 'number' && minWNode > 0) {
            nj.dimensions.minWidth = Math.round(minWNode)
            nj.dimensions.minWidthToken = await bindToken('dimensions.minWidthToken', bvNode?.minWidth)
          }
          if (typeof maxWNode === 'number' && maxWNode > 0 && maxWNode < 100000) {
            nj.dimensions.maxWidth = Math.round(maxWNode)
            nj.dimensions.maxWidthToken = await bindToken('dimensions.maxWidthToken', bvNode?.maxWidth)
          }
          if (typeof minHNode === 'number' && minHNode > 0) {
            nj.dimensions.minHeight = Math.round(minHNode)
            nj.dimensions.minHeightToken = await bindToken('dimensions.minHeightToken', bvNode?.minHeight)
          }
          if (typeof maxHNode === 'number' && maxHNode > 0 && maxHNode < 100000) {
            nj.dimensions.maxHeight = Math.round(maxHNode)
            nj.dimensions.maxHeightToken = await bindToken('dimensions.maxHeightToken', bvNode?.maxHeight)
          }
        }
      }

      // Grid placement — only on actual grid children (parent is GRID layout)
      const isGridChild = node.parent && 'layoutMode' in node.parent && (node.parent as FrameNode).layoutMode === 'GRID'
      if (isGridChild && 'gridColumnAnchorIndex' in node) {
        const parentColCount = (node.parent && 'gridColumnCount' in node.parent) ? (node.parent as FrameNode & { gridColumnCount: number }).gridColumnCount : 0
        if (parentColCount > 0) {
          const gp: NodeJson['gridPlacement'] = {
            colStart: (node as SceneNode & { gridColumnAnchorIndex: number }).gridColumnAnchorIndex + 1,
            colSpan: 'gridColumnSpan' in node ? (node as SceneNode & { gridColumnSpan: number }).gridColumnSpan : 1,
            colCount: parentColCount,
          }
          if ('gridRowAnchorIndex' in node) {
            const rs = (node as SceneNode & { gridRowAnchorIndex: number }).gridRowAnchorIndex + 1
            const rsp = 'gridRowSpan' in node ? (node as SceneNode & { gridRowSpan: number }).gridRowSpan : 1
            if (rs > 1 || rsp > 1) { gp.rowStart = rs; gp.rowSpan = rsp }
          }
          // Always emit alignment including defaults so builders know the resolved value
          const hA = 'gridChildHorizontalAlign' in node ? (node as SceneNode & { gridChildHorizontalAlign: string }).gridChildHorizontalAlign : 'AUTO'
          const vA = 'gridChildVerticalAlign' in node ? (node as SceneNode & { gridChildVerticalAlign: string }).gridChildVerticalAlign : 'AUTO'
          const cellAlignMap: Record<string, string> = { MIN: 'start', CENTER: 'center', MAX: 'end', AUTO: 'auto', STRETCH: 'stretch' }
          gp.justifySelf = cellAlignMap[hA] || hA.toLowerCase()
          gp.alignSelf = cellAlignMap[vA] || vA.toLowerCase()
          nj.gridPlacement = gp
        }
      }

      // Aspect ratio
      if ('width' in node && 'height' in node && node.width > 0 && node.height > 0) {
        const label = matchCommonRatio(node.width, node.height)
        const locked = 'constrainProportions' in node && (node as FrameNode).constrainProportions
        if (label || locked) {
          nj.aspectRatio = { label: label || (Math.round(node.width) + ':' + Math.round(node.height)), token: null, locked: !!locked }
        }
      }

      // Auto-layout
      if ('layoutMode' in node) {
        const f = node as FrameNode
        if (f.layoutMode !== 'NONE') {
          const bv = getDirectBoundVariables(node) as Record<string, VariableAlias> | undefined
          const lo: NodeJson['layout'] = { mode: f.layoutMode === 'GRID' ? 'grid' : f.layoutMode === 'HORIZONTAL' ? 'row' : 'column' }
          if ('layoutWrap' in f && (f as FrameNode & { layoutWrap: string }).layoutWrap === 'WRAP') lo.wrap = true
          const gaps = layoutGaps(f, bv)
          lo.gap = { value: gaps.gap.value, token: await bindToken('layout.gap.token', gaps.gap.alias) }
          if (gaps.counterAxisGap) lo.counterAxisGap = { value: gaps.counterAxisGap.value, token: await bindToken('layout.counterAxisGap.token', gaps.counterAxisGap.alias) }
          const ptToken = await bindToken('layout.padding.topToken', bv?.paddingTop)
          const prToken = await bindToken('layout.padding.rightToken', bv?.paddingRight)
          const pbToken = await bindToken('layout.padding.bottomToken', bv?.paddingBottom)
          const plToken = await bindToken('layout.padding.leftToken', bv?.paddingLeft)
          lo.padding = { top: f.paddingTop || 0, right: f.paddingRight || 0, bottom: f.paddingBottom || 0, left: f.paddingLeft || 0, topToken: ptToken, rightToken: prToken, bottomToken: pbToken, leftToken: plToken }
          const jMap: Record<string, string> = { MIN: 'start', CENTER: 'center', MAX: 'end', SPACE_BETWEEN: 'space-between' }
          const aMap: Record<string, string> = { MIN: 'start', CENTER: 'center', MAX: 'end', BASELINE: 'baseline' }
          if (f.primaryAxisAlignItems !== 'MIN') lo.justify = jMap[f.primaryAxisAlignItems] || f.primaryAxisAlignItems
          if (f.counterAxisAlignItems !== 'MIN') lo.align = aMap[f.counterAxisAlignItems] || f.counterAxisAlignItems
          // CSS-resolved alignment — always emit so builders have explicit values
          lo.justifyContent = jMap[f.primaryAxisAlignItems] || 'start'
          lo.alignItems = aMap[f.counterAxisAlignItems] || 'start'
          if ('counterAxisAlignContent' in f) {
            const ac = (f as FrameNode & { counterAxisAlignContent: string }).counterAxisAlignContent
            if (ac && ac !== 'AUTO') lo.alignContent = ac.toLowerCase().replace(/_/g, '-')
          }
          if ('itemReverseZIndex' in f && (f as FrameNode & { itemReverseZIndex: boolean }).itemReverseZIndex) lo.reverseZ = true
          nj.layout = lo
        }
      }

      // Overflow scroll
      if ('overflowDirection' in node) {
        const od = String((node as FrameNode).overflowDirection)
        if (od === 'HORIZONTAL_SCROLLING') nj.overflow = { scrollX: true, scrollY: false }
        else if (od === 'VERTICAL_SCROLLING') nj.overflow = { scrollX: false, scrollY: true }
        else if (od === 'HORIZONTAL_AND_VERTICAL_SCROLLING') nj.overflow = { scrollX: true, scrollY: true }
      }

      // Explicit mode overrides
      if ('explicitVariableModes' in node) {
        const evm = (node as FrameNode).explicitVariableModes
        if (evm && typeof evm === 'object' && Object.keys(evm).length > 0) {
          const modeMap: Record<string, string> = {}
          for (const [collectionId, modeId] of Object.entries(evm)) {
            try {
              const coll = await figma.variables.getVariableCollectionByIdAsync(collectionId)
              if (!coll) continue
              const mode = coll.modes.find(m => m.modeId === modeId)
              if (mode) modeMap[coll.name] = mode.name
            } catch { /* skip */ }
          }
          if (Object.keys(modeMap).length > 0) nj.modes = modeMap
        }
      }

      // Constraints
      if ('constraints' in node) {
        const c = (node as FrameNode).constraints
        if (c && !isAbsolute(node)) {
          // Only emit if non-default (STRETCH is default for auto-layout children)
          if (c.horizontal !== 'MIN' || c.vertical !== 'MIN') {
            nj.constraints = { horizontal: c.horizontal, vertical: c.vertical }
          }
        }
      }

      // Clip
      if ('clipsContent' in node && (node as FrameNode).clipsContent) nj.clip = true

      // Mask
      if ('isMask' in node && (node as SceneNode & { isMask: boolean }).isMask) {
        const maskType = 'maskType' in node ? (node as SceneNode & { maskType: string }).maskType : 'ALPHA'
        nj.mask = maskType === 'VECTOR' ? 'clip-path' : maskType === 'LUMINANCE' ? 'luminance-mask' : 'alpha-mask'
      }

      // Rotation
      if ('rotation' in node && typeof (node as FrameNode).rotation === 'number') {
        const r = Math.round((node as FrameNode).rotation * 100) / 100
        if (r !== 0) nj.rotation = r
      }

      // Blend mode
      if ('blendMode' in node) {
        const bm = (node as FrameNode).blendMode as string
        if (bm && bm !== 'PASS_THROUGH' && bm !== 'NORMAL') nj.blendMode = bm.toLowerCase().replace(/_/g, '-')
      }

      // Corner radius
      if ('cornerRadius' in node) {
        const f = node as FrameNode
        const bv = getDirectBoundVariables(node) as Record<string, VariableAlias> | undefined
        const tl = typeof f.topLeftRadius === 'number' ? f.topLeftRadius : 0
        const tr = typeof f.topRightRadius === 'number' ? f.topRightRadius : 0
        const bl = typeof f.bottomLeftRadius === 'number' ? f.bottomLeftRadius : 0
        const br = typeof f.bottomRightRadius === 'number' ? f.bottomRightRadius : 0
        if (tl > 0 || tr > 0 || bl > 0 || br > 0) {
          const cr: NodeJson['cornerRadius'] = {
            topLeft: tl, topRight: tr, bottomLeft: bl, bottomRight: br,
            uniform: tl === tr && tr === bl && bl === br,
            tokens: { topLeft: await bindToken('cornerRadius.tokens.topLeft', bv?.topLeftRadius || bv?.cornerRadius), topRight: await bindToken('cornerRadius.tokens.topRight', bv?.topRightRadius || bv?.cornerRadius), bottomLeft: await bindToken('cornerRadius.tokens.bottomLeft', bv?.bottomLeftRadius || bv?.cornerRadius), bottomRight: await bindToken('cornerRadius.tokens.bottomRight', bv?.bottomRightRadius || bv?.cornerRadius) },
          }
          if ('cornerSmoothing' in f && typeof f.cornerSmoothing === 'number' && f.cornerSmoothing > 0) {
            cr.smooth = Math.round(f.cornerSmoothing * 100)
          }
          nj.cornerRadius = cr
        }
      }

      // Fills
      if ('fills' in node && !isComponentSetContainer(node)) {
        const fills = (node as FrameNode).fills
        if (fills && typeof fills !== 'symbol' && Array.isArray(fills) && fills.length > 0) {
          const bv = getDirectBoundVariables(node) as Record<string, VariableAlias[]> | undefined
          const fillArr: NonNullable<NodeJson['fills']> = []
          for (let i = 0; i < fills.length; i++) {
            const fill = fills[i]
            if (!fill.visible) continue
            const entry: NonNullable<NodeJson['fills']>[0] = { type: fill.type }
            if (fill.type === 'SOLID') {
              entry.color = colorToHex(fill.color)
              if (fill.opacity !== undefined && fill.opacity < 1) entry.opacity = Math.round(fill.opacity * 100)
              const fbv = bv?.fills as VariableAlias[] | undefined
              if (fbv && fbv[i]) entry.token = await bindToken('fills[' + i + '].token', fbv[i]) || undefined
            } else if (fill.type === 'GRADIENT_LINEAR' || fill.type === 'GRADIENT_RADIAL' || fill.type === 'GRADIENT_ANGULAR' || fill.type === 'GRADIENT_DIAMOND') {
              entry.gradient = fill.type.replace('GRADIENT_', '').toLowerCase()
            }
            fillArr.push(entry)
          }
          if (fillArr.length > 0) nj.fills = fillArr
        }
      }

      // Media fills (image/video)
      if ('fills' in node) {
        const fills = (node as FrameNode).fills
        if (fills && typeof fills !== 'symbol' && Array.isArray(fills)) {
          for (const fill of fills) {
            if (fill.type === 'IMAGE') { nj.mediaFill = { type: 'image', scaleMode: fill.scaleMode }; break }
            if (fill.type === 'VIDEO') { nj.mediaFill = { type: 'video' }; break }
          }
        }
      }

      // Strokes
      if ('strokes' in node && !isComponentSetContainer(node)) {
        const strokes = (node as FrameNode).strokes
        if (strokes && Array.isArray(strokes) && strokes.length > 0) {
          const bv = getDirectBoundVariables(node) as Record<string, VariableAlias[]> | undefined
          const visibleStrokes = strokes.filter(s => s.visible !== false)
          if (visibleStrokes.length > 0) {
            const s = visibleStrokes[0]
            const rawAlign = (node as FrameNode).strokeAlign
            const entry: NonNullable<NodeJson['strokes']>[0] = {
              color: s.type === 'SOLID' ? colorToHex(s.color) : undefined,
              weight: typeof (node as FrameNode).strokeWeight === 'number' ? (node as FrameNode).strokeWeight as number : 0,
              align: (typeof rawAlign === 'string' ? rawAlign : 'INSIDE').toLowerCase(),
            }
            const sbv = bv?.strokes as VariableAlias[] | undefined
            if (sbv && sbv[0]) entry.token = await bindToken('strokes[0].token', sbv[0]) || undefined
            // Dash pattern
            if ('dashPattern' in node) {
              const dp = (node as FrameNode & { dashPattern: number[] }).dashPattern
              if (dp && dp.length > 0) entry.dash = dp.join('-')
            }
            if ('strokeCap' in node) {
              const sc = (node as FrameNode & { strokeCap: string | typeof figma.mixed }).strokeCap
              if (typeof sc === 'string' && sc !== 'NONE') entry.cap = sc.toLowerCase()
              else if (sc === figma.mixed) entry.cap = 'mixed'
            }
            if ('strokeJoin' in node) {
              const sj = (node as FrameNode & { strokeJoin: string | typeof figma.mixed }).strokeJoin
              if (typeof sj === 'string' && sj !== 'MITER') entry.join = sj.toLowerCase()
              else if (sj === figma.mixed) entry.join = 'mixed'
            }
            nj.strokes = [entry]
          }
        }
      }

      // Opacity
      if ('opacity' in node && typeof (node as FrameNode).opacity === 'number') {
        const o = (node as FrameNode).opacity
        if (o < 1) nj.opacity = Math.round(o * 100) / 100
      }

      // Annotations
      if ('annotations' in node) {
        const annotations = (node as FrameNode).annotations
        if (annotations && annotations.length > 0) {
          const parts: NonNullable<NodeJson['annotations']> = []
          for (const ann of annotations) {
            const label = ann.label || ''
            if (label.trim()) {
              const properties: { type: string; value: unknown }[] = []
              for (const property of ann.properties || []) {
                const value = await annotationPropertyValue(node, property.type)
                if (value !== undefined) properties.push({ type: property.type, value })
              }
              parts.push({ label: label.trim(), labelMarkdown: ann.labelMarkdown || null, categoryId: ann.categoryId || null, category: ann.categoryId ? annotationCategoryCache.get(ann.categoryId) || null : null, properties })
            }
          }
          if (parts.length > 0) nj.annotations = parts
        }
      }

      // Measurements
      const measured = measurementEntries(node)
      if (measured.length > 0) { nj.measurements = measured; measurementCount += measured.length }

      if (node.type === 'INSTANCE' && (!('visible' in node) || node.visible)) {
        const main = await (node as InstanceNode).getMainComponentAsync()
        const spacerName = ((main?.parent?.type === 'COMPONENT_SET' ? main.parent.name + '/' : '') + (main?.name || node.name)).toLowerCase()
        if (/(^|[\s/_-])spacer([\s/_-]|$)/.test(spacerName)) {
          const parent = node.parent && 'children' in node.parent ? node.parent : null
          const relevant = parent ? parent.children.filter((child) => !('visible' in child) || child.visible) : [node]
          const index = relevant.indexOf(node)
          const marker: NonNullable<NodeJson['spacer']>['marker'] = relevant.length <= 1 ? 'edge:both' : index <= 0 ? 'edge:start' : index === relevant.length - 1 ? 'edge:end' : 'mid'
          const bv = getDirectBoundVariables(node) as Record<string, VariableAlias> | undefined
          const parentMode = parent && 'layoutMode' in parent ? parent.layoutMode : 'NONE'
          const spacingAlias = parentMode === 'HORIZONTAL' ? bv?.width : parentMode === 'VERTICAL' ? bv?.height : bv?.width || bv?.height || bv?.itemSpacing
          const resolved = await resolveTokenBinding(spacingAlias, node.id, 'spacer.spacingToken')
          if (resolved.provenance) (nj.tokenBindings ??= {})['spacer.spacingToken'] = resolved.provenance
          nj.spacer = { marker, spacingToken: resolved.token, spacingBinding: resolved.provenance }
        }
      }

      // Semantic HTML hint (structured: tag + source)
      const semDecision = getSemanticHintStructured(node, semanticAncestors)
      if (semDecision.hint) {
        nj.semantic = semDecision.hint.tag
        nj.semanticSource = semDecision.hint.source
      }
      if (semDecision.issue) nj.semanticValidation = { status: 'invalid-authored', reason: semDecision.issue.reason }
      if (semDecision.rejected) nj.semanticRejected = { tag: semDecision.rejected.tag, source: 'inferred', reason: semDecision.rejected.reason }

      // Variant states
      if (node.type === 'COMPONENT_SET') {
        const vs = getVariantStateInfo(node).trim()
        if (vs) {
          const m = vs.match(/states\(([^)]+)\)/)
          if (m) nj.variantStates = m[1].split(',').map(s => s.trim())
        }
      }

      // Interactive role
      const ir = getInteractiveRoleInfo(node).trim()
      if (ir) {
        const m = ir.match(/interactive\(([^)]+)\)/)
        if (m) nj.interactive = m[1].split(',').map(s => s.trim())
      }

      // Description hints
      if ('description' in node) {
        const desc = ((node as ComponentNode).description || '').trim()
        if (desc) {
          const dh: NonNullable<NodeJson['descriptionHints']> = {}
          if (/\bsticky\b/i.test(desc)) dh.position = 'sticky'
          else if (/\bfixed\b/i.test(desc) && !/\bfixed.?width\b/i.test(desc) && !/\bfixed.?height\b/i.test(desc)) dh.position = 'fixed'
          if (/@container\b/i.test(desc) || /\bcontainer.?query\b/i.test(desc)) dh.container = true
          const ariaMatches = desc.match(/aria-[\w-]+\s*[:=]\s*"[^"]*"|aria-[\w-]+\s*[:=]\s*\S+/gi)
          if (ariaMatches) dh.a11y = ariaMatches.map(m => m.replace(/\s*[:=]\s*/, ': ').trim())
          const roleMatch = desc.match(/\brole\s*[:=]\s*"?(\w+)"?/i)
          if (roleMatch) { if (!dh.a11y) dh.a11y = []; dh.a11y.push('role: ' + roleMatch[1]) }
          // Remaining description as note
          const remainder = desc.replace(/\bsticky\b/gi, '').replace(/\bfixed\b/gi, '').replace(/@container\b/gi, '').replace(/\bcontainer.?query\b/gi, '').replace(/aria-[\w-]+\s*[:=]\s*"[^"]*"|aria-[\w-]+\s*[:=]\s*\S+/gi, '').replace(/\brole\s*[:=]\s*"?\w+"?/gi, '').replace(/[,;·\s]+/g, ' ').trim()
          if (remainder.length > 0 && remainder.length < 200) dh.description = remainder
          if (Object.keys(dh).length > 0) nj.descriptionHints = dh
        }
      }

      // Text properties
      if (node.type === 'TEXT') {
        const t = node as TextNode
        const textData: NonNullable<NodeJson['text']> = { characters: t.characters }
        const hAlign = t.textAlignHorizontal as string
        if (hAlign && hAlign !== 'LEFT') { const m: Record<string, string> = { CENTER: 'center', RIGHT: 'right', JUSTIFIED: 'justify' }; if (m[hAlign]) textData.align = m[hAlign] }
        const vAlign = t.textAlignVertical as string
        if (vAlign && vAlign !== 'TOP') { const m: Record<string, string> = { CENTER: 'middle', BOTTOM: 'bottom' }; if (m[vAlign]) textData.verticalAlign = m[vAlign] }
        const tc = t.textCase as string
        if (tc && tc !== 'ORIGINAL') { const m: Record<string, string> = { UPPER: 'uppercase', LOWER: 'lowercase', TITLE: 'capitalize', SMALL_CAPS: 'small-caps', SMALL_CAPS_FORCED: 'all-small-caps' }; if (m[tc]) textData.case = m[tc] }
        const td = textDecorationName(t.textDecoration)
        if (td) {
          textData.decoration = td
          const decorationDetail = buildTextDecorationDetail(t)
          if (decorationDetail) textData.decorationDetail = decorationDetail
        }
        const autoResize = t.textAutoResize
        if (autoResize === 'NONE') textData.autoResize = 'fixed'
        else if (autoResize === 'HEIGHT') textData.autoResize = 'autoHeight'
        const trunc = t.textTruncation
        if (trunc === 'ENDING') textData.truncate = t.maxLines !== null ? t.maxLines : null
        // Placeholder detection
        const lc = t.characters.trim().toLowerCase()
        const PLACEHOLDER_PATTERNS = ['title', 'subtitle', 'description', 'heading', 'subheading', 'label', 'placeholder', 'your text here', 'lorem ipsum', 'body text', 'text', 'enter text', 'add text', 'caption', 'paragraph']
        if (PLACEHOLDER_PATTERNS.includes(lc) || /^lorem ipsum/i.test(t.characters.trim())) textData.placeholder = true
        // Hyperlink
        const hl = t.hyperlink as HyperlinkTarget | null
        if (hl && typeof hl === 'object' && 'type' in hl) {
          textData.hyperlink = hl.type === 'URL' ? hl.value : hl.type === 'NODE' ? '#' + hl.value : undefined
        }
        const pSpacing = t.paragraphSpacing as number | typeof figma.mixed
        if (typeof pSpacing === 'number' && pSpacing > 0) textData.paragraphGap = Math.round(pSpacing)
        const pIndent = t.paragraphIndent as number | typeof figma.mixed
        if (typeof pIndent === 'number' && pIndent > 0) textData.indent = Math.round(pIndent)
        const otf = t.openTypeFeatures as Record<string, boolean> | typeof figma.mixed
        if (otf && typeof otf === 'object') { const enabled = Object.keys(otf).filter(k => otf[k]); if (enabled.length > 0) textData.openType = enabled }
        const tws = (t as unknown as { textWrapStyle?: string }).textWrapStyle
        if (tws && tws !== 'AUTO') textData.textWrap = tws.toLowerCase()
        const lt = (t as unknown as { leadingTrim?: string }).leadingTrim
        if (lt && lt !== 'NONE') textData.leadingTrim = lt.toLowerCase()
        const lsp = (t as unknown as { listSpacing?: number }).listSpacing
        if (typeof lsp === 'number' && lsp > 0) textData.listGap = Math.round(lsp)
        const hp = (t as unknown as { hangingPunctuation?: boolean }).hangingPunctuation
        if (hp) textData.hangingPunct = true
        const hlst = (t as unknown as { hangingList?: boolean }).hangingList
        if (hlst) textData.hangingList = true
        if (t.fontName === figma.mixed || t.fontSize === figma.mixed || t.fills === figma.mixed) textData.mixedStyles = true
        nj.text = textData
      }

      // Frame-level hyperlinks
      if (node.type !== 'TEXT' && 'hyperlink' in node) {
        const fhl = (node as unknown as { hyperlink: HyperlinkTarget | null }).hyperlink
        if (fhl && typeof fhl === 'object' && 'type' in fhl) {
          nj.hyperlink = fhl.type === 'URL' ? fhl.value : fhl.type === 'NODE' ? '#' + fhl.value : undefined
        }
      }

      return nj
    }

    function snapshotNodes(root: NodeJson): NodeSnapshot[] {
      const result: NodeSnapshot[] = []
      const visit = (node: NodeJson): void => {
        const geometry = { absoluteBounds: node.absoluteBounds, dimensions: node.dimensions, gridPlacement: node.gridPlacement, aspectRatio: node.aspectRatio, rotation: node.rotation }
        const layout = { visible: node.visible, absolute: node.absolute, layout: node.layout, overflow: node.overflow, constraints: node.constraints, clip: node.clip, mask: node.mask, blendMode: node.blendMode, cornerRadius: node.cornerRadius }
        const bindings = { tokenBindings: node.tokenBindings, variableBindings: node.variableBindings, styleBindings: node.styleBindings, fills: node.fills, strokes: node.strokes, modes: node.modes, textStyle: node.textStyle, effectStyle: node.effectStyle, gridStyle: node.gridStyle, effects: node.effects, spacer: node.spacer }
        const descriptions = { description: node.description, descriptionHints: node.descriptionHints, semantic: node.semantic, semanticSource: node.semanticSource, semanticValidation: node.semanticValidation, semanticRejected: node.semanticRejected }
        const emitted = { ...node, children: undefined, link: undefined, depth: undefined }
        result.push({ nodeId: node.id, name: node.name, type: node.type, parentId: node.parentId, siblingIndex: node.siblingIndex, geometry: canonicalSerialize(geometry), layout: canonicalSerialize(layout), bindings: canonicalSerialize(bindings), annotations: canonicalSerialize(node.annotations ?? []), descriptions: canonicalSerialize(descriptions), text: canonicalSerialize(node.text ?? null), component: canonicalSerialize({ component: node.component, componentPropertyDefinitions: node.componentPropertyDefinitions, variantStates: node.variantStates, interactive: node.interactive }), emitted: canonicalSerialize(emitted) })
        for (const child of node.children ?? []) visit(child)
      }
      visit(root)
      return result
    }

    // JSON tree accumulator
    const jsonNodes: NodeJson[] = []
    const specEntries: SpecEntry[] = []
    const builtReferenceEntries: BuiltReferenceEntry[] = []
    const media: MediaEntry[] = []
    let mediaRoot: BaseNode | null = null
    function collectMedia(node: SceneNode): void {
      const names: string[] = []
      for (let at: BaseNode | null = node; at; at = at === mediaRoot ? null : at.parent) names.unshift(at.name)
      media.push(...mediaEntries(node, names.join(' › ')))
    }
    // Specs and built-reference nodes are listed in their own sections, never walked as design layers.
    async function setAside(node: SceneNode): Promise<boolean> {
      const kind = nodeKind(node.type)
      if (kind === 'spec') specEntries.push(await readSpec(node, (figma as unknown as { spec?: SpecApi }).spec))
      else if (kind === 'builtReference') builtReferenceEntries.push({ id: node.id, name: node.name, type: node.type })
      return kind !== 'design'
    }

    async function walkNode(node: SceneNode, depth: number, lines: string[], semanticAncestors: readonly string[] = []): Promise<NodeJson> {
      lines.push(await inNodeStep(node, 'layer line', () => getNodeLine(node, depth, semanticAncestors)))
      const nj = await inNodeStep(node, 'layer data', () => collectNodeJson(node, depth, semanticAncestors))
      await inNodeStep(node, 'snapshot and audits', async () => {
        collectSnapshotText(node)
        await collectSnapshotTokens(node)
        collectAnnotations(node)
        collectTypography(node)
        auditSpacing(node)
        checkTextContrast(node)
        await collectPrototypeFlows(node)
        collectMotion(node)
        collectMedia(node)
      })

      // Responsive Grid Summary for COMPONENT_SET nodes
      if (node.type === 'COMPONENT_SET') {
        const gridSummary = await generateResponsiveGridSummary(node as ComponentSetNode, depth)
        for (const summaryLine of gridSummary) {
          lines.push(summaryLine)
        }
      }

      // If node is hidden, don't recurse into children (already summarized in getNodeLine)
      if ('visible' in node && !(node as FrameNode).visible) {
        jsonNodes.push(nj)
        return nj
      }

      if ('children' in node) {
        const children = [...(node as FrameNode).children]
        if (node.type === 'SECTION') {
          sortSpatially(children)
        } else {
          children.sort((a, b) => {
            const aAbs = isAbsolute(a) ? 0 : 1
            const bAbs = isAbsolute(b) ? 0 : 1
            return aAbs - bAbs
          })
        }
        nj.children = []
        const childSemanticAncestors = nj.semantic ? [...semanticAncestors, nj.semantic] : semanticAncestors
        for (const child of children) {
          if (await setAside(child)) continue
          const childNj = await walkNode(child, depth + 1, lines, childSemanticAncestors)
          nj.children.push(childNj)
        }
      }

      jsonNodes.push(nj)
      return nj
    }

    // Timestamp in ISO format
    const now = new Date()
    const generatedAt = now.toISOString()
    const timestamp = now.toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC')

    // Walk the tree first to collect component usage and build layer lines
    const treeLines: string[] = []
    const frameSnapshots: FrameSnapshotItem[] = []
    // Per-frame text and token collectors for rich changelog
    let _snapTexts: Record<string, string> = {}
    let _snapTokens: Record<string, string> = {}
    function collectSnapshotText(node: SceneNode) {
      if (node.type === 'TEXT') { _snapTexts[node.id] = (node as TextNode).characters }
    }
    async function collectSnapshotTokens(node: SceneNode) {
      const bv = (node as SceneNode & { boundVariables?: Record<string, VariableAlias | { readonly [propertyName: string]: VariableAlias }> }).boundVariables
      if (!bv) return
      for (const [prop, alias] of Object.entries(bv)) {
        if (alias && typeof alias === 'object' && 'id' in alias && 'type' in alias) {
          const vName = await resolveVarName(alias as VariableAlias)
          if (vName) _snapTokens[node.id + ':' + prop] = vName
        }
      }
    }
    const jsonRootFrames: NodeJson[] = []
    for (const sel of selection) {
      if (await setAside(sel)) continue
      const frameLineStart = treeLines.length
      _snapTexts = {}
      _snapTokens = {}
      currentFrameName = sel.name
      mediaRoot = sel
      let header = '### ' + sel.name + ' (' + sel.type + ') #' + sel.id
      header += getVisibilityInfo(sel)
      header += await getDimensionsInfo(sel, true)
      header += ' [→](' + nodeLink(sel) + ')'
      header += await getLayoutInfo(sel)
      header += await getModesInfo(sel)
      header += getClipInfo(sel)
      header += getRotationInfo(sel)
      header += getBlendModeInfo(sel)
      header += await getCornerRadiusInfo(sel)
      header += await getFillInfo(sel)
      header += getMediaFillInfo(sel)
      header += await getStrokeInfo(sel)
      header += getOpacityInfo(sel)
      header += await getTextStyleInfo(sel)
      header += await getEffectStyleInfo(sel)
      header += await getEffectDetailsInfo(sel)
      header += await getGridStyleInfo(sel)
      header += getAnnotationInfo(sel)
      header += getMeasurementInfo(sel)
      header += getSemanticHint(sel)
      // Collect JSON for root frame
      const rootNj = await inNodeStep(sel, 'layer data', () => collectNodeJson(sel, -1))
      await inNodeStep(sel, 'snapshot and audits', async () => {
        collectAnnotations(sel)
        collectTypography(sel)
        auditSpacing(sel)
        checkTextContrast(sel)
        await collectPrototypeFlows(sel)
        collectMotion(sel)
        collectMedia(sel)
      })
      treeLines.push(header)
      treeLines.push('')
      if ('children' in sel) {
        const children = [...(sel as FrameNode).children]
        if (sel.type === 'SECTION') sortSpatially(children)
        rootNj.children = []
        const rootSemanticAncestors = rootNj.semantic ? [rootNj.semantic] : []
        for (const child of children) {
          if (await setAside(child)) continue
          const childNj = await walkNode(child, 0, treeLines, rootSemanticAncestors)
          rootNj.children.push(childNj)
        }
      }
      jsonRootFrames.push(rootNj)
      treeLines.push('')
      // Compute per-frame content signature for changelog tracking
      const frameLines = treeLines.slice(frameLineStart)
      frameSnapshots.push({ nodeId: sel.id, name: sel.name, contentSignature: sha256(frameLines.join('\n')), textStrings: Object.keys(_snapTexts).length > 0 ? { ..._snapTexts } : undefined, tokenBindings: Object.keys(_snapTokens).length > 0 ? { ..._snapTokens } : undefined, nodes: snapshotNodes(rootNj) })
    }

    const componentProperties = collectComponentProperties(jsonRootFrames as unknown as PropertyTreeNode[])
    // What the component ships at the same place inside the outermost placed instance's main (a main this file cannot read gives null).
    const readBlockInstance: PlacedBlockLookup = async (placedId) => {
      const at = blockNodeId(placedId)
      if (!at) return null
      const found = await figma.getNodeByIdAsync(at)
      if (!found || found.type !== 'INSTANCE') return null
      const main = await found.getMainComponentAsync()
      if (!main) return null
      const props: Record<string, unknown> = {}
      for (const [key, prop] of Object.entries(found.componentProperties)) props[key.replace(/#\d+:\d+$/, '')] = prop.value
      return { sourceId: main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent.id : main.id, props }
    }
    const placedInstances = await collectPlacedInstances(jsonRootFrames as unknown as PropertyTreeNode[], readBlockInstance)
    // --- Design Summary: auto-detect frame groups, scroll states, patterns ---
    const KNOWN_STATES = new Set([
      'landing', 'scrolled', 'scrolled up', 'scrolled down', 'end',
      'hovered', 'hover', 'pressed', 'active', 'focused', 'focus', 'default',
      'open', 'closed', 'loading', 'empty', 'error', 'disabled',
      'expanded', 'collapsed', 'selected'
    ])
    const DEVICE_MAP: Record<string, string> = { 'm': 'Mobile', 'd': 'Desktop', 't': 'Tablet' }

    interface ParsedFrame {
      node: SceneNode
      device: string | null
      view: string
      states: string[]
      width: number
      height: number
      dimStr: string // variable-aware dimension string e.g. "$device/width×$device/height"
    }

    function parseFrameName(name: string): { device: string | null; view: string; states: string[] } {
      const parts = name.split(/\s[-–]\s/)
      if (parts.length === 0) return { device: null, view: name, states: [] }
      let device: string | null = null
      let startIdx = 0
      const firstLower = parts[0]?.trim().toLowerCase() || ''
      if (DEVICE_MAP[firstLower]) { device = DEVICE_MAP[firstLower]; startIdx = 1 }
      const states: string[] = []
      let endIdx = parts.length
      for (let i = parts.length - 1; i >= startIdx + 1; i--) {
        if (KNOWN_STATES.has(parts[i].trim().toLowerCase())) {
          states.unshift(parts[i].trim())
          endIdx = i
        } else break
      }
      const view = parts.slice(startIdx, endIdx).map(p => p.trim()).join(' - ') || name
      return { device, view, states }
    }

    function getStructureSignature(node: SceneNode, depth: number): string {
      if (depth > 2) return node.type
      if (!('children' in node)) return node.type
      const ch = designChildren(node)
      return node.type + '[' + ch.map(c => {
        if (c.type === 'INSTANCE') {
          const inst = c as InstanceNode
          // Use component name for signature (instances of same component = same structure)
          return 'I:' + inst.name
        }
        if (c.type === 'TEXT') return 'T'
        return getStructureSignature(c, depth + 1)
      }).join(',') + ']'
    }

    function findCommonPrefix(names: string[]): string {
      if (names.length === 0) return ''
      // Try to find a common naming pattern
      const words0 = names[0].split(/[\s_-]+/)
      let common = 0
      outer: for (let w = 0; w < words0.length; w++) {
        for (const name of names) {
          const words = name.split(/[\s_-]+/)
          if (w >= words.length || words[w] !== words0[w]) break outer
        }
        common = w + 1
      }
      return common > 0 ? words0.slice(0, common).join(' ') : ''
    }

    function extractSectionContent(node: SceneNode): string[] {
      const texts: string[] = []
      function walk(n: SceneNode) {
        if (texts.length >= 5) return
        if (n.type === 'TEXT') {
          const t = (n as TextNode).characters.trim()
          if (t) texts.push('"' + t + '"')
        }
        if ('children' in n) {
          for (const child of designChildren(n)) {
            walk(child)
            if (texts.length >= 5) return
          }
        }
      }
      walk(node)
      return texts
    }

    function countImages(node: SceneNode): number {
      let count = 0
      function walk(n: SceneNode) {
        if ('fills' in n) {
          const fills = (n as GeometryMixin).fills
          if (Array.isArray(fills)) {
            for (const f of fills) {
              if ((f.type === 'IMAGE' || f.type === 'VIDEO') && f.visible !== false) count++
            }
          }
        }
        if ('children' in n) {
          for (const child of designChildren(n)) walk(child)
        }
      }
      walk(node)
      return count
    }

    async function buildDesignSummary(sel: readonly SceneNode[]): Promise<string[]> {
      const lines: string[] = []
      if (sel.length < 1) return lines

      // Parse all selected frames with variable-aware dimensions
      const parsed: ParsedFrame[] = []
      for (const node of sel) {
        const p = parseFrameName(node.name)
        const w = 'width' in node ? Math.round(node.width) : 0
        const h = 'height' in node ? Math.round(node.height) : 0
        // Build variable-aware dimension string (trimmed — getDimensionsInfo adds leading space)
        const dimStr = (await getDimensionsInfo(node)).trim()
        parsed.push({ node, device: p.device, view: p.view, states: p.states, width: w, height: h, dimStr })
      }

      // Group by view name
      const viewGroups = new Map<string, ParsedFrame[]>()
      for (const pf of parsed) {
        if (!viewGroups.has(pf.view)) viewGroups.set(pf.view, [])
        viewGroups.get(pf.view)!.push(pf)
      }

      lines.push('---')
      lines.push('')
      lines.push('## Design Summary')
      lines.push('')
      lines.push(...componentPropertyBriefLines(componentProperties))
      lines.push(...placedInstanceBriefLines(placedInstances))

      // === Frame Groups ===
      const hasGroups = [...viewGroups.values()].some(g => g.length > 1) || parsed.some(p => p.device)
      if (hasGroups && parsed.length > 1) {
        lines.push('### Frame Groups')
        lines.push('')

        for (const [view, frames] of viewGroups) {
          // Sub-group by device
          const byDevice = new Map<string, ParsedFrame[]>()
          for (const f of frames) {
            const dev = f.device || 'General'
            if (!byDevice.has(dev)) byDevice.set(dev, [])
            byDevice.get(dev)!.push(f)
          }

          for (const [device, devFrames] of byDevice) {
            const label = device !== 'General' ? device + ' — ' + view : view
            lines.push('**' + label + '** (' + devFrames.length + ' frame' + (devFrames.length > 1 ? 's' : '') + ', ' + devFrames[0].dimStr + ')')

            // Detect scroll states: one tall frame (full page) + viewport-height frames (states)
            const fullPageFrames = devFrames.filter(f => f.height > 1200)
            const viewportFrames = devFrames.filter(f => f.height <= 1200)

            if (fullPageFrames.length > 0 && viewportFrames.length > 0) {
              // Clear scroll-state relationship
              for (const fp of fullPageFrames) {
                lines.push('- **Full page:** ' + fp.node.name + ' (' + fp.dimStr + ') — scrollable content')
              }
              lines.push('- **Viewport states** (' + viewportFrames[0].dimStr + '):')
              for (const vf of viewportFrames) {
                const stateLabel = vf.states.length > 0 ? vf.states.join(' → ') : vf.node.name
                lines.push('  - ' + stateLabel)
              }
            } else if (devFrames.length > 1 && devFrames.every(f => f.states.length > 0)) {
              // All have states but no clear full-page/viewport split
              for (const f of devFrames) {
                lines.push('- **' + f.states.join(' → ') + ':** ' + f.node.name + ' (' + f.dimStr + ')')
              }
            } else {
              // Just list them
              for (const f of devFrames) {
                lines.push('- ' + f.node.name + ' (' + f.dimStr + ')')
              }
            }
            lines.push('')
          }
        }
      }

      // === Responsive Variants ===
      const viewDevices = new Map<string, Map<string, string>>()
      for (const pf of parsed) {
        if (!pf.device) continue
        if (!viewDevices.has(pf.view)) viewDevices.set(pf.view, new Map())
        const devMap = viewDevices.get(pf.view)!
        if (!devMap.has(pf.device)) devMap.set(pf.device, pf.dimStr)
      }
      const multiDeviceViews = [...viewDevices.entries()].filter(([_, devs]) => devs.size > 1)
      if (multiDeviceViews.length > 0) {
        lines.push('### Responsive Variants')
        lines.push('')
        for (const [view, devs] of multiDeviceViews) {
          const pairs = [...devs.entries()].map(([d, dim]) => d + ' (' + dim + ')')
          lines.push('- **' + view + ':** ' + pairs.join(' ↔ '))
        }
        lines.push('')
      }

      // === Content Outline — from the largest/tallest frame ===
      const mainFrame = [...parsed].sort((a, b) => b.height - a.height)[0]
      if (mainFrame && 'children' in mainFrame.node) {
        const children = designChildren(mainFrame.node)
        if (children.length > 0) {
          lines.push('### Content Outline')
          lines.push('_From ' + mainFrame.node.name + ':_')
          lines.push('')

          // Sort children the same way as the layer tree: absolute first, then preserve order
          function sortOutlineChildren(nodes: readonly SceneNode[]): SceneNode[] {
            const sorted = [...nodes]
            sorted.sort((a, b) => {
              const aAbs = isAbsolute(a) ? 0 : 1
              const bAbs = isAbsolute(b) ? 0 : 1
              return aAbs - bAbs
            })
            return sorted
          }

          function outlineChild(child: SceneNode, indent: number): void {
            const texts = extractSectionContent(child)
            const imgCount = countImages(child)
            const parts: string[] = []
            if (texts.length > 0) parts.push(texts.join(', '))
            if (imgCount > 0) parts.push(imgCount + ' image' + (imgCount > 1 ? 's' : ''))
            const pad = '  '.repeat(indent)
            if (parts.length > 0) {
              lines.push(pad + '- **' + child.name + ':** ' + parts.join(' · '))
            } else {
              lines.push(pad + '- **' + child.name + '**')
            }
            // For wrapper frames with many children (e.g. a content wrapper holding sections),
            // expand one level deeper so the outline shows the actual sections
            if ('children' in child && indent === 0) {
              const subChildren = designChildren(child)
              if (subChildren.length > 2) {
                const sortedSub = sortOutlineChildren(subChildren)
                for (const sub of sortedSub) {
                  outlineChild(sub, indent + 1)
                }
              }
            }
          }

          const sortedChildren = sortOutlineChildren(children)
          for (const child of sortedChildren) {
            outlineChild(child, 0)
          }
          lines.push('')
        }
      }

      // === Repeated Patterns — detect children with identical structure ===
      if (mainFrame && 'children' in mainFrame.node) {
        const children = designChildren(mainFrame.node)
        const sigMap = new Map<string, SceneNode[]>()
        for (const child of children) {
          // Only consider substantial children (with sub-children)
          if (designChildren(child).length === 0) continue
          const sig = getStructureSignature(child, 0)
          if (!sigMap.has(sig)) sigMap.set(sig, [])
          sigMap.get(sig)!.push(child)
        }
        const patterns: { count: number; label: string; names: string[] }[] = []
        for (const [_sig, nodes] of sigMap) {
          if (nodes.length >= 2) {
            const prefix = findCommonPrefix(nodes.map(n => n.name))
            patterns.push({
              count: nodes.length,
              label: prefix || nodes[0].name,
              names: nodes.map(n => n.name)
            })
          }
        }
        if (patterns.length > 0) {
          lines.push('### Repeated Patterns')
          lines.push('')
          for (const p of patterns) {
            lines.push('- ' + p.count + '× **' + p.label + '** pattern (' + p.names.join(', ') + ')')
          }
          lines.push('')
        }
      }

      // === Accessibility — contrast issues ===
      if (contrastIssues.length > 0) {
        lines.push('### Accessibility')
        lines.push('_' + contrastIssues.length + ' contrast issue' + (contrastIssues.length === 1 ? '' : 's') + ' (WCAG AA):_')
        lines.push('')
        for (const issue of contrastIssues) {
          lines.push('- ⚠ **' + issue.nodeName + '** — ' + issue.ratio + ':1 (needs ' + issue.required + ':1) ' + issue.fgHex + ' on ' + issue.bgHex + ' at ' + issue.fontSize + 'px [→](' + issue.link + ')')
        }
        lines.push('')
      }

      // === Spacing Scale ===
      if (spacingValues.size > 0) {
        const sorted = [...spacingValues.keys()].sort((a, b) => a - b)
        // Detect base unit: find GCD of all values, or check multiples of 4/8
        const allMul8 = sorted.every(v => v % 8 === 0)
        const allMul4 = sorted.every(v => v % 4 === 0)
        const baseUnit = allMul8 ? 8 : allMul4 ? 4 : 0
        const onScale: number[] = []
        const offScale: { value: number; usage: string }[] = []
        if (baseUnit > 0) {
          for (const v of sorted) {
            if (v % baseUnit === 0) {
              onScale.push(v)
            } else {
              const info = spacingValues.get(v)!
              const nodes = [...info.nodes].slice(0, 3).join(', ')
              offScale.push({ value: v, usage: [...info.properties][0] + ' in ' + nodes })
            }
          }
        }
        lines.push('### Spacing Scale')
        lines.push('_' + sorted.length + ' unique value' + (sorted.length === 1 ? '' : 's') + ':_ ' + sorted.join(', '))
        if (baseUnit > 0) {
          lines.push('- Base unit: **' + baseUnit + 'px**' + (offScale.length === 0 ? ' (all values on scale)' : ''))
          for (const o of offScale) {
            lines.push('- ⚠ Off-scale: **' + o.value + '** (' + o.usage + ')')
          }
        }
        lines.push('')
      }

      // === Prototype Flows ===
      if (prototypeFlows.length > 0) {
        lines.push('### Prototype Flows')
        lines.push('')
        for (const flow of prototypeFlows) {
          const dest = flow.destination ? ' → "' + flow.destination + '"' : ''
          const trans = flow.transition ? ' `' + flow.transition + '`' : ''
          lines.push('- **' + flow.sourceName + '** ' + flow.trigger + ' → ' + flow.action + dest + trans + ' [→](' + flow.link + ')')
        }
        lines.push('')
      }

      // === #7 Z-Index Scale ===
      if (zIndexTokens.length > 0) {
        lines.push('### Z-Index Scale')
        lines.push('')
        // Sort by numeric value descending
        const sorted = [...zIndexTokens].sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0))
        for (const t of sorted) {
          lines.push('- `$' + t.name + '` = ' + t.value + ' → `z-index: ' + t.value + '`')
        }
        lines.push('')
      }

      // === #8 Motion/Transition Tokens ===
      if (motionTokens.length > 0) {
        lines.push('### Motion & Transition Tokens')
        lines.push('')
        const durations = motionTokens.filter(t => t.kind === 'duration')
        const easings = motionTokens.filter(t => t.kind === 'easing')
        const delays = motionTokens.filter(t => t.kind === 'delay')
        const others = motionTokens.filter(t => t.kind === 'other')
        if (durations.length > 0) {
          lines.push('**Durations:**')
          for (const t of durations) {
            // If value is a raw number, it might be seconds — convert to ms for CSS
            const numVal = Number(t.value)
            const cssVal = !isNaN(numVal) && numVal < 10 ? Math.round(numVal * 1000) + 'ms' : t.value
            lines.push('- `$' + t.name + '` = ' + t.value + ' → `' + cssVal + '`')
          }
        }
        if (easings.length > 0) {
          lines.push('**Easings:**')
          for (const t of easings) {
            lines.push('- `$' + t.name + '` = `' + t.value + '`')
          }
        }
        if (delays.length > 0) {
          lines.push('**Delays:**')
          for (const t of delays) {
            const numVal = Number(t.value)
            const cssVal = !isNaN(numVal) && numVal < 10 ? Math.round(numVal * 1000) + 'ms' : t.value
            lines.push('- `$' + t.name + '` = ' + t.value + ' → `' + cssVal + '`')
          }
        }
        if (others.length > 0) {
          lines.push('**Other:**')
          for (const t of others) {
            lines.push('- `$' + t.name + '` = `' + t.value + '`')
          }
        }
        lines.push('')
      }

      // === Motion & Animations ===
      if (motionEntries.length > 0) {
        lines.push('### Motion & Animations')
        lines.push('')

        for (const entry of motionEntries) {
          // Node header with clip and timeline info
          let header = '#### ' + entry.nodeName + ' #' + entry.nodeId
          if (entry.isClip) header += ' 🎬clip-root'
          if (entry.isClipBackedInstance) header += ' 🎬clip-instance'
          if (entry.timelineDuration !== null) header += ' timeline:' + entry.timelineDuration + 's'
          if (entry.nestedTimelineOffset !== null) header += ' nested-offset:' + entry.nestedTimelineOffset + 's'
          header += ' [→](' + entry.link + ')'
          lines.push(header)
          lines.push('')

          // Applied animation styles
          for (const style of entry.animationStyles) {
            let styleLine = '- 🎞 **' + style.name + '**'
            if (style.duration !== undefined) styleLine += ' ' + Math.round(style.duration * 1000) + 'ms'
            if (style.timelineOffset !== undefined && style.timelineOffset > 0) styleLine += ' offset:' + rounded(style.timelineOffset) + 's'
            const propKeys = Object.keys(style.props)
            if (propKeys.length > 0) {
              styleLine += ' — ' + propKeys.map(k => '`' + k + ':' + style.props[k] + '`').join(' ')
            }
            lines.push(styleLine)
          }

          // Property keyframe tracks — full keyframe tables
          if (entry.propertyTracks.length > 0) {
            // Group tracks by property for coordinated timeline view
            const byProp = new Map<string, MotionTrack[]>()
            for (const t of entry.propertyTracks) {
              if (!byProp.has(t.property)) byProp.set(t.property, [])
              byProp.get(t.property)!.push(t)
            }

            for (const [prop, tracks] of byProp) {
              for (const track of tracks) {
                const opLabel = track.keyframeOperation && track.keyframeOperation !== 'SET' ? ' (' + track.keyframeOperation.toLowerCase() + ')' : ''
                lines.push('- ⏱ **' + prop + '**' + opLabel + ' — base: `' + track.baseValue + '` duration: ' + track.duration + 's')
                if (track.keyframes.length > 0) {
                  // Output as readable keyframe table
                  lines.push('  | time | value | easing | css |')
                  lines.push('  |------|-------|--------|-----|')
                  for (const kf of track.keyframes) {
                    lines.push('  | ' + kf.position + 's | `' + kf.value + '` | ' + kf.easing + ' | `' + kf.easingCSS + '` |')
                  }
                }
              }
            }
          }

          // Fill/stroke keyframe tracks
          for (const fst of entry.fillStrokeTracks) {
            lines.push('- ⏱ **' + fst.collection + '[' + fst.index + ']** — base: `' + fst.baseValue + '` duration: ' + fst.duration + 's')
            if (fst.keyframes.length > 0) {
              lines.push('  | time | value | easing | css |')
              lines.push('  |------|-------|--------|-----|')
              for (const kf of fst.keyframes) {
                lines.push('  | ' + kf.position + 's | `' + kf.value + '` | ' + kf.easing + ' | `' + kf.easingCSS + '` |')
              }
            }
          }

          // Effect keyframe tracks
          for (const et of entry.effectTracks) {
            lines.push('- ⏱ **effects[' + et.index + '].' + et.field + '** — base: `' + et.baseValue + '` duration: ' + et.duration + 's')
            if (et.keyframes.length > 0) {
              lines.push('  | time | value | easing | css |')
              lines.push('  |------|-------|--------|-----|')
              for (const kf of et.keyframes) {
                lines.push('  | ' + kf.position + 's | `' + kf.value + '` | ' + kf.easing + ' | `' + kf.easingCSS + '` |')
              }
            }
          }

          lines.push('')
        }

        // === Interaction → Motion linking ===
        // Find prototype flows whose destinations have motion entries
        const motionNodeIds = new Set(motionEntries.map(e => e.nodeId))
        // Also check if any motion entry is a child of a destination
        const flowsWithMotion = prototypeFlows.filter(f => f.destinationId && motionNodeIds.has(f.destinationId))
        if (flowsWithMotion.length > 0) {
          lines.push('#### Interaction → Motion Map')
          lines.push('_Prototype flows whose destinations have motion animations:_')
          lines.push('')
          for (const flow of flowsWithMotion) {
            const motionEntry = motionEntries.find(e => e.nodeId === flow.destinationId)
            if (!motionEntry) continue
            let interLine = '- **' + flow.sourceName + '** ' + flow.trigger + ' → ' + flow.action + ' → "' + flow.destination + '"'
            if (flow.transition) interLine += ' `' + flow.transition + '`'
            lines.push(interLine)
            // List what animations fire on the destination
            for (const style of motionEntry.animationStyles) {
              lines.push('  - entry animation: **' + style.name + '**' + (style.duration !== undefined ? ' ' + Math.round(style.duration * 1000) + 'ms' : ''))
            }
            for (const track of motionEntry.propertyTracks) {
              lines.push('  - animates: **' + track.property + '** over ' + track.duration + 's')
            }
          }
          lines.push('')
        }
      }

      // === Responsive Changes — diff variable values across modes used by selected frames ===
      // Only relevant when variables are enabled
      if (!useVariables) return lines
      // Collect explicit variable modes from all selected frames
      const collectionModeMap = new Map<string, Map<string, Set<string>>>()
      // collectionId -> Map<modeId, Set<frameNames>>
      for (const pf of parsed) {
        if (!('explicitVariableModes' in pf.node)) continue
        const evModes = (pf.node as FrameNode).explicitVariableModes
        for (const [collId, modeId] of Object.entries(evModes)) {
          if (!collectionModeMap.has(collId)) collectionModeMap.set(collId, new Map())
          const modeMap = collectionModeMap.get(collId)!
          if (!modeMap.has(modeId)) modeMap.set(modeId, new Set())
          modeMap.get(modeId)!.add(pf.node.name)
        }
      }

      // Filter to collections that have different modes across frames
      const diffCollections: { collId: string; modeIds: string[] }[] = []
      for (const [collId, modeMap] of collectionModeMap) {
        if (modeMap.size > 1) {
          diffCollections.push({ collId, modeIds: [...modeMap.keys()] })
        }
      }

      if (diffCollections.length > 0) {
        const diffLines: string[] = []

        for (const { collId, modeIds } of diffCollections) {
          const coll = await getCollection(collId)
          if (!coll) continue

          // Resolve mode names
          const modeNames: string[] = []
          for (const mId of modeIds) {
            const mode = coll.modes.find(m => m.modeId === mId)
            modeNames.push(mode ? mode.name : mId)
          }

          // Get variables in this collection
          const varDiffs: string[] = []
          for (const varId of coll.variableIds) {
            const variable = await figma.variables.getVariableByIdAsync(varId)
            if (!variable) continue

            // Get values for each mode
            const modeValues: (string | null)[] = []
            let allSame = true
            let firstResolved: string | null = null
            for (const mId of modeIds) {
              const val = variable.valuesByMode[mId]
              const resolved = await resolveValue(val)
              modeValues.push(resolved)
              if (firstResolved === null) {
                firstResolved = resolved
              } else if (resolved !== firstResolved) {
                allSame = false
              }
            }

            // Only show variables where values differ between modes
            if (!allSame && modeValues.length > 1) {
              const valuesStr = modeValues.map(v => v ?? '?').join(' → ')
              varDiffs.push('- $' + variable.name + ': ' + valuesStr)
            }
          }

          if (varDiffs.length > 0) {
            diffLines.push('**' + coll.name + '** (' + modeNames.join(' → ') + '):')
            diffLines.push(...varDiffs)
            diffLines.push('')
          }
        }

        if (diffLines.length > 0) {
          lines.push('### Responsive Changes')
          lines.push('_Variables that change between modes:_')
          lines.push('')
          lines.push(...diffLines)
        }

        // Multi-mode reference — show ALL variables referenced in the selection with per-mode values
        if (variableIndex.size > 0) {
          const refLines: string[] = []
          for (const { collId, modeIds } of diffCollections) {
            const coll = await getCollection(collId)
            if (!coll) continue
            const modeNames: string[] = []
            for (const mId of modeIds) {
              const mode = coll.modes.find(m => m.modeId === mId)
              modeNames.push(mode ? mode.name : mId)
            }
            // Show used variables from this collection with all mode values
            const usedInColl: string[] = []
            for (const [aliasId, varInfo] of variableIndex) {
              const variable = await figma.variables.getVariableByIdAsync(aliasId)
              if (!variable || variable.variableCollectionId !== collId) continue
              const vals: string[] = []
              for (const mId of modeIds) {
                const val = variable.valuesByMode[mId]
                const resolved = await resolveValue(val)
                vals.push(resolved ?? '?')
              }
              usedInColl.push('- $' + varInfo.name + ': ' + vals.join(' / '))
            }
            if (usedInColl.length > 0) {
              refLines.push('**' + coll.name + '** (' + modeNames.join(' / ') + '):')
              refLines.push(...usedInColl)
              refLines.push('')
            }
          }
          if (refLines.length > 0) {
            lines.push('### Multi-Mode Reference')
            lines.push('_All referenced variables with values per mode:_')
            lines.push('')
            lines.push(...refLines)
          }
        }
      }

      return lines
    }

    // Build the design summary
    const summaryLines = await buildDesignSummary(selection)

    // Export screenshots — one per frame/component at any depth inside a section (see collectScreenshotTargets)
    const screenshotTargets = collectScreenshotTargets(selection, sortSpatially)
    const { screenshots, failures: screenshotFailures } = await exportScreenshots(screenshotTargets, uint8ToBase64)

    // File and page context
    const fileName_ = figma.root.name || 'Untitled'
    const pageName = figma.currentPage.name || 'Page'
    const fileLink = 'https://figma.com/design/' + fk
    const pageLink = fileLink + '?node-id=' + figma.currentPage.id.replace(':', '-')
    const sanitize = (s: string) => s.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
    const selNames = selection.map(s => sanitize(s.name)).join('-')
    const previousExportVersion = parseInt(figma.root.getPluginData('exportVersion') || '0', 10)
    const exportVersion = previousExportVersion + 1
    figma.root.setPluginData('exportVersion', String(exportVersion))
    const artifactFileName = 'design-handoff-' + sanitize(fileName_) + '-' + sanitize(pageName) + '-' + selNames
    const downloadFileName = artifactFileName + '-' + generatedAt.replace(/\.\d+Z$/, 'Z').replace(/[:.]/g, '-').replace(/T/, '-').replace(/Z$/, '')
    const fileName = artifactFileName
    const designSystemMetadata = readDesignSystemMetadata()
    const designSystemFingerprint = await computeDesignSystemFingerprint()
    const breakpoints = await buildBreakpoints()

    // Changelog: compare against the previous export of the same root-node subject.
    const subjectNodeIds = selection.map((node) => node.id).sort()
    const subjectKey = sha256(subjectNodeIds.join('|')).slice(0, 32)
    const previousSnapshot = loadFrameSnapshot(subjectKey, subjectNodeIds)
    const frameChanges = compareFrames(previousSnapshot?.frames ?? [], frameSnapshots)
    const nodeChanges = compareSnapshotNodes(previousSnapshot?.frames ?? [], frameSnapshots)
    const structuredBaselineAvailable = !!previousSnapshot?.frames.every((frame) => Array.isArray(frame.nodes))
    nodeChanges.available = structuredBaselineAvailable
    if (structuredBaselineAvailable) frameChanges.contentChanged = []
    else {
      nodeChanges.added = []
      nodeChanges.removed = []
      nodeChanges.renamed = []
      nodeChanges.moved = []
      nodeChanges.reordered = []
      nodeChanges.changed = []
    }
    const framePolicyChanges: FrameSnapshotChanges['policyChanges'] = []
    if (previousSnapshot) {
      if (previousSnapshot.unitsPolicyVersion && previousSnapshot.unitsPolicyVersion !== UNITS_POLICY_VERSION) framePolicyChanges.push({ field: 'units', before: previousSnapshot.unitsPolicyVersion, after: UNITS_POLICY_VERSION })
      if (previousSnapshot.namingPolicyVersion && previousSnapshot.namingPolicyVersion !== NAMING_POLICY_VERSION) framePolicyChanges.push({ field: 'naming', before: previousSnapshot.namingPolicyVersion, after: NAMING_POLICY_VERSION })
      if (previousSnapshot.modePolicyVersion && previousSnapshot.modePolicyVersion !== MODE_POLICY_VERSION) framePolicyChanges.push({ field: 'mode', before: previousSnapshot.modePolicyVersion, after: MODE_POLICY_VERSION })
      if (previousSnapshot.responsivePolicyVersion && previousSnapshot.responsivePolicyVersion !== RESPONSIVE_POLICY_VERSION) framePolicyChanges.push({ field: 'responsive', before: previousSnapshot.responsivePolicyVersion, after: RESPONSIVE_POLICY_VERSION })
    }
    const categoryCount = (category: NodeChangeItem['category']): number => nodeChanges.changed.filter((item) => item.category === category).length
    const changeSummary = { added: structuredBaselineAvailable ? nodeChanges.added.length : frameChanges.added.length, removed: structuredBaselineAvailable ? nodeChanges.removed.length : frameChanges.removed.length, renamed: structuredBaselineAvailable ? nodeChanges.renamed.length : frameChanges.renamed.length, moved: nodeChanges.moved.length, reordered: nodeChanges.reordered.length, geometryChanged: categoryCount('geometry'), layoutChanged: categoryCount('layout'), bindingChanged: categoryCount('bindings'), annotationChanged: categoryCount('annotations'), descriptionChanged: categoryCount('descriptions'), textChanged: categoryCount('text'), componentChanged: categoryCount('component'), contentChanged: categoryCount('contentChanged') + frameChanges.contentChanged.length, policyChanged: framePolicyChanges.length }
    const changes: FrameSnapshotChanges = {
      baseline: { available: previousSnapshot !== null, generatedAt: previousSnapshot?.generatedAt ?? null, contentHash: previousSnapshot?.contentHash ?? null },
      frames: frameChanges,
      nodes: nodeChanges,
      policyChanges: framePolicyChanges,
      summary: changeSummary,
    }
    // On first export (no baseline), suppress "added" since everything is new
    if (!previousSnapshot) { changes.frames.added = []; changes.nodes.added = []; changes.summary.added = 0 }

    // Assemble final output: header → legend → component index → layer tree
    const legendParts = [
      '`◆instance of` = component instance (with #nodeId of source)',
      '`props()` = component property values (`*` = overridden from default)',
      '`#id` = node ID for Plugin API',
      '`⊹absolute` = absolute positioned',
      '`constraints()` = pinning (when not in auto-layout)',
      '`col(S/N of M)` = grid-column: S / span N on M-col grid',
      '`row(S/N)` = grid-row: S / span N',
      '`aspect: $token (stable)` = same aspect-ratio across all breakpoints → use CSS `aspect-ratio`; `$token` references an aspect variable when available',
      '`aspect: varies ($t1→$t2)` = ratio shifts across breakpoints → implement per-breakpoint dimensions',
      '`justify:X` / `align:X` = flex/grid alignment',
      '`scrollX` / `scrollY` / `scrollXY` = overflow scroll direction',
      '`text-align:X` = text-align · `case:X` = text-transform · `decoration:X` = text-decoration',
      '`decoration:X(style:… thickness:… offset:… skipInk:… color:…)` = full underline/strikethrough config — thickness/offset percentages are of font size (10% → 0.1em); percentages are the operator-authored contract, not token-bound',
      '`truncate(N lines)` = text-overflow: ellipsis with max lines',
      '`link(url)` = hyperlink destination',
      '`🎭mask(type)` = clipping mask (clip-path / alpha-mask / luminance-mask)',
      '`⚠mixed-styles` = text node with mixed inline formatting (needs `<span>` sub-ranges)',
      '`👁hidden` = not visible',
      '`🖼` = image fill (with scaleMode)',
      '`🎬` = video fill',
      '`📝` = annotation',
      ...(measurementCount > 0 ? ['`📏` = measurement (to the end node, its sides, offset and note)'] : []),
      '`spacer(edge:start|edge:end|edge:both|mid)` = Spacer position among visible siblings',
      '`🎞` = animation style',
      '`⏱` = keyframe track',
      '`[→]` = node link',
      '`semantic(<tag>)` = authored HTML element (designer wrote `semantic(<tag>)` in description) · `~semantic(<tag>)` = inferred HTML element (from naming, structure, or interactions)',
      '`⚠semantic-invalid(reason)` = authored directive with invalid nesting · `~semantic-rejected(<tag>; reason)` = rejected inference; do not use that tag',
      '`states(:hover, :focus, …)` = CSS pseudo-class states available as component variants',
      '`interactive(click, hover)` = node has prototype interactions → needs interactive HTML element',
      '`position(sticky)` / `position(fixed)` = positioning hint from description',
      '`@container` = container query hint from description',
      '`a11y(…)` = accessibility attribute from description (aria-*, role)',
      '`desc("…")` = designer description note',
    ]
    if (useVariables) {
      legendParts.unshift('`$name` = variable', '`⚠raw value` = unbound raw value', '`⚠ placeholder` = placeholder copy', '`†` = table note (token-swap, variant-only, row-wrap)')
    }

    // YAML front matter — machine-readable identity, companion, breakpoints, policies
    // v14 only when the export carries specs or built-reference nodes; every other export stays v13, byte for byte.
    const hasSpecsOrBuiltReference = specEntries.length + builtReferenceEntries.length > 0
    const schemaVersion = placedInstances.rows.length > 0 ? HANDOFF_SCHEMA_VERSION_WITH_PLACED_INSTANCES : componentProperties.length > 0 ? HANDOFF_SCHEMA_VERSION_WITH_COMPONENT_PROPERTIES : measurementCount > 0 ? HANDOFF_SCHEMA_VERSION_WITH_MEASUREMENTS : media.length > 0 ? HANDOFF_SCHEMA_VERSION_WITH_MEDIA : hasSpecsOrBuiltReference ? HANDOFF_SCHEMA_VERSION_WITH_SPECS : HANDOFF_SCHEMA_VERSION
    const schemaNote = 'Schema v13 additive fields: dimensions.minWidth/minWidthToken/maxWidth/maxWidthToken/minHeight/minHeightToken/maxHeight/maxHeightToken (min/max size variable bindings).' + (hasSpecsOrBuiltReference ? ' Schema v14 additive fields: specs[] ({ id, name, markdown | null, markdownUnavailable? }, from figma.spec.getContent; markdownUnavailable is "api-absent" or "error: <message>" when markdown is null) and builtReference[] ({ id, name, type }, nodes outside the known design node types, e.g. code layers).' : '') + (media.length > 0 ? ' Schema v15 additive fields: media[] ({ nodeId, layerName, nodePath, kind, hash, scaleMode, imageTransform?, scalingFactor?, rotation?, renderedSize }, one per visible image or video fill; no file bytes, no alt text).' : '') + (measurementCount > 0 ? ' Schema v16 additive fields: layerTree[].measurements[] ({ id, start: { nodeId, side }, end: { nodeId, name, side }, offset, freeText | null }, Dev Mode measurements listed on the node they start from).' : '') + (componentProperties.length > 0 ? ' Schema v17 additive fields: componentProperties[] ({ key, owner, ownerPath, nodeId, property, type, value, componentDefault, options?, source: own | exposed, buildClass: { proposed, basis }, cms: { proposed, basis }, open }, every property the Figma properties panel shows, nested exposed instances included) and, on each instance, component.exposed, component.exposedInstances[] and component.props[].default/options.' : '') + (placedInstances.rows.length > 0 ? ' Schema v18 additive fields: placedInstances[] ({ key, instancePath, nodeId, placementId, component, property, type, value, blockValue, blockKnown, swappedHere, componentDefault, options?, source: own | exposed | nested, changedHere }, every setting of every instance placed outside a component definition, compared with what the component ships at the same place) and placements[] ({ nodeId, name, component, changed, unknown }, one per outermost placed instance).' : '')
    const frontMatter: string[] = ['---']
    frontMatter.push('schema: design-handoff')
    frontMatter.push('schemaVersion: ' + schemaVersion)
    frontMatter.push('contract: layer-brief/1')
    frontMatter.push('lane: selection/design')
    frontMatter.push('generatedAt: "' + generatedAt + '"')
    frontMatter.push('exportVersion: ' + exportVersion)
    frontMatter.push('documentName: "' + fileName_.replace(/"/g, '\\"') + '"')
    frontMatter.push('pageName: "' + pageName.replace(/"/g, '\\"') + '"')
    frontMatter.push('figma:')
    frontMatter.push('  pageCount: ' + figma.root.children.length)
    frontMatter.push('policies:')
    frontMatter.push('  fingerprint: ' + FINGERPRINT_POLICY_VERSION)
    frontMatter.push('  naming: ' + NAMING_POLICY_VERSION)
    frontMatter.push('  units: ' + UNITS_POLICY_VERSION)
    frontMatter.push('  mode: ' + MODE_POLICY_VERSION)
    frontMatter.push('  responsive: ' + RESPONSIVE_POLICY_VERSION)
    frontMatter.push('  typeRamp: ' + TYPE_RAMP_POLICY_VERSION)
    frontMatter.push('  contentHash: ' + contentHashPolicy.version)
    frontMatter.push('fingerprint:')
    frontMatter.push('  designSystemStateHash: "' + designSystemFingerprint.designSystemStateHash + '"')
    if (designSystemMetadata) {
      frontMatter.push('companion:')
      frontMatter.push('  artifactFilename: "' + designSystemMetadata.artifactFilename + '"')
      frontMatter.push('  schema: "' + designSystemMetadata.schema + '"')
      frontMatter.push('  schemaVersion: ' + designSystemMetadata.schemaVersion)
      frontMatter.push('  contentHash: "' + designSystemMetadata.contentHash + '"')
      frontMatter.push('  designSystemStateHash: "' + designSystemMetadata.designSystemStateHash + '"')
      frontMatter.push('  stale: ' + (designSystemMetadata.designSystemStateHash !== designSystemFingerprint.designSystemStateHash ? 'true' : 'false'))
    }
    if (breakpoints.entries.length) {
      frontMatter.push('breakpoints:')
      for (const bp of breakpoints.entries.filter((item) => item.isTheme === false)) {
        frontMatter.push('  - family: ' + String(bp.family))
        frontMatter.push('    layoutVariant: ' + String(bp.layoutVariant))
        frontMatter.push('    widthPx: ' + String(bp.widthPx))
      }
    }
    frontMatter.push('selectedNodes:')
    for (const sel of selection) {
      frontMatter.push('  - id: "' + sel.id + '"')
      frontMatter.push('    name: "' + sel.name.replace(/"/g, '\\"') + '"')
    }
    frontMatter.push('---')

    const lines: string[] = [...frontMatter,
      '',
      '## Design handoff',
      '',
      '**Artifact:** `design-handoff` schema v' + schemaVersion + ' · compatibility `layer-brief/1` · lane `selection/design` · filename `' + fileName + '.md`',
      '',
      '**Fingerprint:** current design-system state `' + designSystemFingerprint.designSystemStateHash + '` · SHA-256 policy v' + FINGERPRINT_POLICY_VERSION + ' · naming v' + NAMING_POLICY_VERSION + ' · units v' + UNITS_POLICY_VERSION + ' · mode v' + MODE_POLICY_VERSION + ' · responsive v' + RESPONSIVE_POLICY_VERSION,
      '',
      '**File:** [' + fileName_ + '](' + fileLink + ') · ' + figma.root.children.length + ' pages · **Page:** [' + pageName + '](' + pageLink + ')',
      '',
      '_Generated: ' + timestamp + '_',
      '',
      '**Legend:** ' + legendParts.join(' · '),
      '',
      '**How to use this brief:**',
      '1. **Screenshots are visual ground truth** — match them before consulting the layer tree',
      '2. **Understand frame groups** — full-page frames contain the complete design; viewport-state frames show scroll positions for reference only',
      '3. **Use components, don\'t rebuild them** — instantiate from the component index by name with the right props',
    ]
    if (tokenValidationFindings.length > 0) lines.push('**Warning:** ' + tokenValidationFindings.length + ' token binding validation finding(s); see `validation.findings` in JSON.', '')
    if (useVariables) {
      lines.push('4. **Follow variable bindings** — use `$token` values, never hardcode a matching raw value; `⚠raw` flags values that should be bound; `⚠ placeholder` flags placeholder copy')
    }
    const nextRule = useVariables ? 5 : 4
    lines.push(
      nextRule + '. **Recreate top-down** — frame → auto-layout sections → component instances → details',
      (nextRule + 1) + '. **Ignore** — viewport state frames (reference only), `👁hidden` layers, computed fill/hug dimensions',
      (nextRule + 2) + '. **Cite by node ID** — use `#id` references (stable across exports), not line numbers (which drift)',
      (nextRule + 3) + '. **Responsive implementation** — pixel dimensions are reference only; implement using grid placement (`col(start/span of total)`), flex/fill sizing, and aspect ratios. When the grid table Notes column shows `aspect: R (stable)`, use `aspect-ratio: R` in CSS and let height be intrinsic. When it shows `aspect: varies`, set explicit dimensions per breakpoint instead' + (useVariables ? '. The Variable Tokens section shows how values change across modes' : ''),
      (nextRule + 4) + '. **Semantic HTML** — `semantic(<tag>)` is an authored directive (designer-specified in description); `~semantic(<tag>)` is an inferred hint (from naming or structure — treat as guidance, not requirement). When `~semantic(<ul>)` is inferred, its children carry `~semantic(<li>)`. Use `interactive()` to identify elements that need event handling; use `states()` to implement CSS pseudo-class variants',
      (nextRule + 5) + '. **Accessibility** — honour `a11y()` attributes from designer descriptions; use `semantic()` and `~semantic()` tags for correct ARIA roles; interactive elements without `semantic(<button>)` or `semantic(<a>)` still need `role` and keyboard handling',
      (nextRule + 6) + '. **Description conventions** — `position(sticky/fixed)` and `@container` hints come from designer descriptions and should be implemented directly; `desc()` is a designer note for build context',
      '',
    )

    lines.push('**Design system handoff:**')
    if (designSystemMetadata) {
      const counts = designSystemMetadata.counts
      const matches = designSystemMetadata.designSystemStateHash === designSystemFingerprint.designSystemStateHash
      lines.push('- Last-known companion `' + designSystemMetadata.artifactFilename + '` · `' + designSystemMetadata.schema + '` v' + designSystemMetadata.schemaVersion + ' · content `' + designSystemMetadata.contentHash + '` · state `' + designSystemMetadata.designSystemStateHash + '`')
      lines.push('- Policies: fingerprint v' + designSystemMetadata.fingerprintPolicyVersion + ' · naming v' + designSystemMetadata.namingPolicyVersion + ' · units v' + (designSystemMetadata.unitsPolicyVersion ?? 'unavailable') + ' · mode v' + designSystemMetadata.modePolicyVersion + ' · ' + counts.collections + ' collections · ' + counts.variables + ' variables · ' + counts.styles + ' styles')
      lines.push('- Generated: ' + designSystemMetadata.generatedAt + ' · independent state hash ' + (matches ? '✓ matches' : '**⚠ companion stale** — design system has changed since the companion was generated') + '.')
      lines.push('- Hash references identify the last-known companion only; they do not claim simultaneous export.')
    } else {
      lines.push('- No last-known companion metadata found. Generate a Design system handoff to provide variables, modes, aliases, styles, diagnostics, and usage context.')
      lines.push('- Independent current state hash: `' + designSystemFingerprint.designSystemStateHash + '` (fingerprint policy v' + FINGERPRINT_POLICY_VERSION + ').')
    }
    lines.push('')
    if (breakpoints.entries.length) {
      const responsiveBreakpoints = breakpoints.entries.filter((item) => item.isTheme === false)
      if (responsiveBreakpoints.length) lines.push('**Breakpoints:** ' + responsiveBreakpoints.map((item) => String(item.family) + '/' + String(item.layoutVariant) + '=' + String(item.widthPx) + 'px').join(' · '), '')
      const themes = breakpoints.entries.filter((item) => item.isTheme === true)
      if (themes.length) lines.push('**Themes:** ' + themes.map((item) => String(item.theme) + ' (`' + String(item.modeId) + '`)').join(' · '), '')
    }

    // Build standards
    let bsNum = 1
    lines.push('**Build standards:**')
    lines.push(bsNum++ + '. **Repeated property combinations become a class** — when the same combination of properties appears on more than one node, implement it as one named class/utility applied by name, never re-declared per surface or inlined. Inline `style=` only for truly per-instance computed values. Name the role (`.blend-ink`), not the properties.')
    lines.push(bsNum++ + '. **Semantic structure** — use elements that describe what content *is*, not how it looks. Navigation is `<nav>`, a list of items is `<ul>`/`<ol>`, a page region is a landmark (`<header>`, `<main>`, `<footer>`, `<aside>`). Heading levels follow document outline, not visual size.')
    if (useVariables) {
      lines.push(bsNum++ + '. **Token-first values** — every `$token` in this brief must resolve to a variable/token in code (CSS custom property, Tailwind theme value, or equivalent), never a hardcoded literal that happens to match. If the design says `$spacing/lg`, code says `var(--spacing-lg)` or the framework equivalent — not `24px`.')
    }
    lines.push(bsNum++ + '. **Component boundaries match the design** — if this brief shows a `◆instance of`, it is a component in code with the same name, same props, same boundary. Do not flatten instances into inline markup or split one instance across multiple components.')
    lines.push(bsNum++ + '. **Grid frames are CSS Grid containers** — a `[Grid]` frame is a CSS `display: grid` container in code; children are placed by `grid-column: start / span N`, never by widths computed from column maths. `col(S/N of M)` maps to `grid-column: S / span N` on an M-column grid. When `row()` is present, also set `grid-row`.')
    lines.push('')

    // Changelog section
    const totalChanges = Object.values(changes.summary).reduce((sum, value) => sum + value, 0)
    if (changes.baseline.available) {
      lines.push('**Changelog** _(since ' + (changes.baseline.generatedAt ?? 'unknown') + '):_')
      if (!changes.nodes.available) lines.push('- Structured per-node categories are unavailable for this legacy baseline; this migration uses frame-level comparison.')
      if (totalChanges === 0) {
        lines.push('- No changes detected.')
      } else {
        if (changes.nodes.added.length > 0) for (const item of changes.nodes.added) lines.push('- **Structure / added:** ' + item.name + ' #' + item.nodeId)
        if (changes.nodes.removed.length > 0) for (const item of changes.nodes.removed) lines.push('- **Structure / removed:** ' + item.name + ' #' + item.nodeId)
        if (changes.nodes.renamed.length > 0) for (const item of changes.nodes.renamed) lines.push('- **Structure / renamed:** ' + item.previousName + ' -> ' + item.name + ' #' + item.nodeId)
        if (changes.nodes.moved.length > 0) for (const item of changes.nodes.moved) lines.push('- **Structure / moved:** ' + item.name + ' #' + item.nodeId + ' from ' + (item.beforeParentId || 'root') + ' to ' + (item.afterParentId || 'root'))
        if (changes.nodes.reordered.length > 0) for (const item of changes.nodes.reordered) lines.push('- **Structure / reordered:** ' + item.name + ' #' + item.nodeId + ' from ' + item.beforeIndex + ' to ' + item.afterIndex)
        for (const item of changes.nodes.changed) lines.push('- **' + (item.category === 'contentChanged' ? 'Content changed' : item.category.charAt(0).toUpperCase() + item.category.slice(1) + ' changed') + ':** ' + item.name + ' #' + item.nodeId + ' (`' + item.before.slice(0, 120) + '` -> `' + item.after.slice(0, 120) + '`)')
        if (changes.frames.contentChanged.length > 0) {
          for (const item of changes.frames.contentChanged) {
            const rec = item as Record<string, unknown>
            const textDiffs = rec.textDiffs as string[] | undefined
            const tokenDiffs = rec.tokenDiffs as string[] | undefined
            const hasDiffs = (textDiffs && textDiffs.length > 0) || (tokenDiffs && tokenDiffs.length > 0)
            if (!hasDiffs) {
              lines.push('- **' + item.name + '** #' + item.nodeId + ' — content changed')
            } else {
              lines.push('- **' + item.name + '** #' + item.nodeId + ' — content changed:')
              if (textDiffs && textDiffs.length > 0) {
                for (const td of textDiffs.slice(0, 5)) lines.push('  - 📝 ' + td)
                if (textDiffs.length > 5) lines.push('  - … and ' + (textDiffs.length - 5) + ' more text changes')
              }
              if (tokenDiffs && tokenDiffs.length > 0) {
                for (const td of tokenDiffs.slice(0, 5)) lines.push('  - 🔗 ' + td)
                if (tokenDiffs.length > 5) lines.push('  - … and ' + (tokenDiffs.length - 5) + ' more token changes')
              }
            }
          }
        }
        if (changes.frames.added.length > 0) {
          for (const item of changes.frames.added) lines.push('- **' + item.name + '** #' + item.nodeId + ' — new frame (not in previous export)')
        }
        if (changes.frames.removed.length > 0) {
          for (const item of changes.frames.removed) lines.push('- **' + item.name + '** #' + item.nodeId + ' — removed (was in previous export)')
        }
        if (changes.frames.renamed.length > 0) {
          for (const item of changes.frames.renamed) lines.push('- **' + item.name + '** #' + item.nodeId + ' — renamed from "' + (item.previousName ?? '') + '"')
        }
        if (changes.policyChanges.length > 0) {
          for (const pc of changes.policyChanges) lines.push('- Policy **' + pc.field + '** changed: v' + pc.before + ' → v' + pc.after)
        }
      }
      lines.push('')
    } else {
      lines.push('**Changelog:** _No prior export for this subject._')
      lines.push('')
    }

    // Development notes — aggregated annotations
    if (allAnnotations.length > 0) {
      lines.push('**Development notes:**')
      for (const ann of allAnnotations) {
        const catStr = ann.category ? ' (' + ann.category + ')' : ''
        lines.push('- **' + ann.nodeName + '**' + catStr + ': ' + ann.label + ' [→](' + ann.link + ')')
      }
      lines.push('')
    }

    // Screenshots section (base64-embedded images, one per frame/component; failures listed, never dropped)
    if (screenshots.length > 0) {
      lines.push('**Screenshots (' + screenshots.length + '):**')
      lines.push('')
      for (const ss of screenshots) {
        lines.push('![' + ss.name + (ss.scale < 1 ? ' (exported at ' + ss.scale + 'x — too large at 1x)' : '') + '](data:image/png;base64,' + ss.base64 + ')')
        lines.push('')
      }
    }
    if (screenshotFailures.length > 0) {
      lines.push('**Screenshots not exported (' + screenshotFailures.length + '):**')
      for (const f of screenshotFailures) {
        lines.push('- ' + f.name + ' (' + f.nodeId + '): ' + f.reason)
      }
      lines.push('')
    }

    // Design Summary section
    if (summaryLines.length > 0) {
      lines.push(...summaryLines)
    }

    // Component index — deduped, sorted by instance count descending
    if (componentIndex.size > 0) {
      const sorted = [...componentIndex.values()].sort((a, b) => b.count - a.count)
      lines.push('**Components used (' + sorted.length + '):**')
      for (const comp of sorted) {
        const plural = comp.count === 1 ? 'instance' : 'instances'
        let perFrameStr = ''
        if (comp.perFrame.size > 0) {
          const frameParts: string[] = []
          for (const [frameName, count] of comp.perFrame) {
            frameParts.push(frameName + ': ' + count)
          }
          perFrameStr = ' (' + frameParts.join(', ') + ')'
        }
        lines.push('- [' + comp.label + '](' + comp.link + ') #' + comp.id + ' — ' + comp.count + ' ' + plural + perFrameStr)
      }
      lines.push('')
    }

    // Typography inventory — unique font combos grouped by role
    if (typographyIndex.size > 0) {
      const sortedTypo = [...typographyIndex.values()].sort((a, b) => {
        const roleOrder: Record<string, number> = { display: 0, heading: 1, subheading: 2, body: 3, caption: 4 }
        const ro = (roleOrder[a.role] ?? 5) - (roleOrder[b.role] ?? 5)
        if (ro !== 0) return ro
        return (b.size ?? -1) - (a.size ?? -1)
      })
      lines.push('**Typography (' + sortedTypo.length + ' unique style' + (sortedTypo.length === 1 ? '' : 's') + '):**')
      for (const t of sortedTypo) {
        const lsNote = t.letterSpacing !== '0' ? ' ls:' + t.letterSpacing : ''
        // Extract CSS-ready values from metadata
        const m = t.metadata as Record<string, Record<string, unknown>>
        const fsRem = m.fontSize?.rem as number | undefined
        const lhRatio = m.lineHeight?.normalizedFraction as number | undefined
        const lsEm = m.letterSpacing?.em as number | undefined
        const cssHint = ' → CSS: ' + (fsRem ? fsRem + 'rem' : (t.size ?? 'mixed') + 'px') + '/' + (lhRatio ?? t.lineHeight) + (lsEm ? ' ls:' + lsEm + 'em' : '')
        lines.push('- **' + t.role + '** — ' + t.family + ' ' + t.style + ' ' + (t.size ?? 'mixed') + '/' + t.lineHeight + lsNote + cssHint + ' (' + t.count + '×)')
        lines.push('  build `' + JSON.stringify(t.metadata) + '`')
      }
      lines.push('')
    }

    // Variable tokens — unique variables with resolved values per mode (only when variables mode is on)
    if (useVariables && variableIndex.size > 0) {
      const sortedVars = [...variableIndex.values()].sort((a, b) => b.count - a.count)
      lines.push('**Variable tokens (' + sortedVars.length + ' unique):**')
      lines.push('_Naming v' + NAMING_POLICY_VERSION + ' preserves manual syntax and existing collection/core rules. Units v' + UNITS_POLICY_VERSION + ' infers opacity/percentage scale across terminal mode values and inherits alias units. Responsive v' + RESPONSIVE_POLICY_VERSION + ' treats layout gap modes as unchanged samples._')
      for (const v of sortedVars) {
        const resolved = await resolveVarValues(v.aliasId)
        const variable = await figma.variables.getVariableByIdAsync(v.aliasId)
        if (!variable) {
          lines.push('- $' + v.name + (resolved ? ' ' + resolved : ''))
          continue
        }
        const collection = await getCollection(variable.variableCollectionId)
        const codeSyntax = deriveCodeSyntax(variable.name, collection?.name ?? '', { ...variable.codeSyntax })
        const terminals = collection ? await Promise.all(collection.modes.map((mode) => terminalValue(variable.valuesByMode[mode.modeId]))) : []
        const scale = collection ? await cohortScaleFor(variable, collection) : inferScale([])
        const terminal = terminals.find((item) => item.variable)?.variable ?? null
        const terminalCollection = terminals.find((item) => item.collection)?.collection ?? null
        const inheritedFrom = terminal && terminalCollection ? { variableId: terminal.id, variableKey: terminal.key, variableName: terminal.name, collectionId: terminalCollection.id, collectionKey: terminalCollection.key, collectionName: terminalCollection.name, resolutionStatus: terminals.find((item) => item.variable)?.status ?? 'resolved' } : undefined
        const unitHint = inferUnitHint(terminal?.resolvedType ?? variable.resolvedType, terminal?.scopes ?? variable.scopes, terminal ? terminal.name + '/' + (terminalCollection?.name ?? '') : variable.name, undefined, undefined, scale, inheritedFrom)
        const scopeText = variable.scopes.length > 0 ? variable.scopes.join(', ') : 'ALL_SCOPES'
        const unitText = unitHint.buildUnit === null ? 'build unit unresolved' : 'stored ' + (unitHint.storedUnit ?? 'n/a') + ' / source ' + (unitHint.sourceUnit ?? 'n/a') + ' / build ' + unitHint.buildUnit + ' via ' + unitHint.conversionStrategy + (unitHint.rootFontSizePx ? ' (root ' + unitHint.rootFontSizePx + 'px)' : '') + ' (' + unitHint.confidence + ')'
        const modeBuilds: Record<string, unknown>[] = []
        if (collection) for (const mode of collection.modes) modeBuilds.push({ modeId: mode.modeId, modeName: mode.name, build: await buildModeValue(variable.valuesByMode[mode.modeId], variable, collection, mode.modeId, scale, inheritedFrom) })
        const descText = variable.description ? ' · 📝 ' + variable.description.replace(/\n/g, ' ').trim() : ''
        // Condensed CSS quick-reference per mode
        const cssQuick = modeBuilds.map(mb => {
          const b = mb.build as Record<string, unknown> | undefined
          if (!b) return String(mb.modeName) + '=?'
          const css = b.css as string | undefined
          const literal = b.literal as string | undefined
          return String(mb.modeName) + '=' + (css || literal || '?')
        }).join(' · ')
        lines.push('- $' + v.name + ' → CSS `' + codeSyntax.WEB.value + '` · ' + cssQuick)
        lines.push('  scopes ' + scopeText + ' · ' + unitText + (inheritedFrom ? ' · alias→`' + inheritedFrom.variableName + '`' : '') + descText)
        if (modeBuilds.length > 0) lines.push('  modes `' + JSON.stringify(modeBuilds) + '`')
        if (resolved) lines.push('  ' + resolved)

        // Responsive behavior: extended to all dimensional variables that differ across modes
        const isDimensional = variable.resolvedType === 'FLOAT' && (variable.scopes.some(s => ['GAP', 'WIDTH_HEIGHT', 'FONT_SIZE', 'LINE_HEIGHT', 'LETTER_SPACING', 'CORNER_RADIUS'].includes(s)) || /gap|grid|spacing|padding|margin|size|font|radius|device|viewport/i.test(variable.name))
        const modeValues = collection ? collection.modes.map((_, idx) => terminals[idx]?.value) : []
        const distinctValues = new Set(modeValues.filter(v => typeof v === 'number'))
        const valuesDiffer = distinctValues.size > 1
        if (isDimensional && valuesDiffer && collection && collection.modes.length > 1) {
          let deviceWidth: Variable | null = null
          let deviceHeight: Variable | null = null
          for (const id of collection.variableIds) { const candidate = await figma.variables.getVariableByIdAsync(id); if (!candidate) continue; const cWords = words(candidate.name); if (cWords.slice(-2).join('/') === 'device/width') { deviceWidth = candidate } else if ((cWords.includes('device') || cWords.includes('screen')) && cWords.includes('height') && cWords.includes('full')) { deviceHeight = candidate } }
          if (deviceWidth || deviceHeight) {
            // Viewport eligibility: only variables in reference-variable groups or with viewport descriptions
            const heightRefPrefix = deviceHeight ? deviceHeight.name.split('/').slice(0, -1).join('/') : null
            const varGroupPrefix = variable.name.split('/').slice(0, -1).join('/')
            const descVp = parseViewportDescription(variable.description)
            const isViewportEligible = (deviceWidth !== null && variable.name === deviceWidth.name) || (heightRefPrefix !== null && varGroupPrefix === heightRefPrefix) || descVp !== null
            const widthTerminals = deviceWidth ? await Promise.all(collection.modes.map((mode: { modeId: string }) => terminalValue(deviceWidth!.valuesByMode[mode.modeId]))) : []
            const heightTerminals = deviceHeight ? await Promise.all(collection.modes.map((mode: { modeId: string }) => terminalValue(deviceHeight!.valuesByMode[mode.modeId]))) : []
            const samples = collection.modes.map((mode: { modeId: string; name: string }, index: number): ResponsiveSample => { const parts = words(mode.name); const family = ['sm', 'md', 'lg', 'xl'].includes(parts[0] ?? '') ? parts[0] : null; const normalized = parts.join('-'); const variant: ResponsiveSample['layoutVariant'] = normalized.includes('sidebar-main-flush') ? 'sidebar-main-flush' : normalized.includes('sidebar-main') ? 'sidebar-main' : normalized.includes('flush') ? 'flush' : 'default'; const raw = terminals[index]?.value; const width = widthTerminals[index]?.value; const height = heightTerminals[index]?.value; return { modeId: mode.modeId, modeName: mode.name, family, widthPx: typeof width === 'number' ? width : null, heightPx: typeof height === 'number' ? height : null, layoutVariant: variant, rawPx: typeof raw === 'number' ? raw : null, buildRem: typeof raw === 'number' ? rounded(raw / 16) : null } })
            const rules = responsiveRules(samples, isViewportEligible)
            const hasResponsive = rules.some((rule) => rule.strategy !== 'fixed' && rule.strategy !== 'sample-only')
            if (hasResponsive) {
              const isFontScope = variable.scopes.includes('FONT_SIZE') || variable.scopes.includes('LINE_HEIGHT') || variable.scopes.includes('LETTER_SPACING') || /font.size|line.height|letter.spacing/i.test(variable.name)
              const label = isFontScope ? 'Responsive typography' : 'Responsive behavior'
              lines.push('  ' + label + ': ' + rules.map((rule) => rule.layoutVariant + '=' + (rule.css ?? (rule.strategy === 'fixed' ? rule.minRem + 'rem' : rule.strategy))).join('; '))
            }
          }
        }
      }
      lines.push('')
    }

    // Append the layer tree
    lines.push(...treeLines)
    lines.push(...specBriefLines(specEntries, builtReferenceEntries, { name: figma.root.name, key: figma.fileKey }))
    lines.push(...mediaBriefLines(media))

    const selectedNodes = selection.map(node => ({ id: node.id, name: node.name }))
    const frontMatterEnd = frontMatter.length
    const artifactPayload = {
      schema: 'design-handoff', schemaVersion: schemaVersion, schemaNote: schemaNote, contract: 'layer-brief/1', lane: 'selection/design', documentName: fileName_, pageName, figma: { pageCount: figma.root.children.length }, breakpoints,
      selectedNodes, options: { useVariables }, designSystemStateHash: designSystemFingerprint.designSystemStateHash, fingerprintPolicyVersion: FINGERPRINT_POLICY_VERSION,
      policies: { fingerprint: fingerprintPolicy, naming: namingPolicy, units: unitsPolicy, typeRamp: typeRampPolicy, mode: { version: MODE_POLICY_VERSION }, responsive: responsivePolicy, fixtures: policyFixtures, contentHash: contentHashPolicy }, companion: designSystemMetadata, validation: { findings: tokenValidationFindings }, layerTree: jsonRootFrames, componentProperties: componentProperties.length > 0 ? componentProperties : undefined, placedInstances: placedInstances.rows.length > 0 ? placedInstances.rows : undefined, placements: placedInstances.rows.length > 0 ? placedInstances.placements : undefined, specs: specEntries.length > 0 ? specEntries : undefined, builtReference: builtReferenceEntries.length > 0 ? builtReferenceEntries : undefined, media: media.length > 0 ? media : undefined,
    }
    const contentHash = sha256(canonicalSerialize(artifactPayload, new Set(['contentHash', 'generatedAt', 'changes', 'exportVersion'])))
    // Insert contentHash into YAML front matter (before closing ---)
    lines.splice(frontMatterEnd - 1, 0, 'contentHash: "' + contentHash + '"')
    // Insert content hash after the Artifact line (adjusted +1 for the line we just inserted)
    lines.splice(frontMatterEnd + 5, 0, '**Content hash:** `' + contentHash + '` · SHA-256 · policy v' + contentHashPolicy.version + ' · canonical structured payload excludes generation metadata and changelog state', '')

    // Build display text (replace base64 images with placeholders for code block readability)
    const fullText = lines.join('\n')
    const displayText = lines.map(line => {
      if (line.startsWith('![') && line.includes('data:image/png;base64,')) {
        const name = line.match(/!\[([^\]]*)\]/)?.[1] || 'Screenshot'
        return '📸 ' + name + ' (embedded in exported file)'
      }
      return line
    }).join('\n')

    // === JSON companion artifact ===
    const jsonCompanion = {
      schema: 'design-handoff', schemaVersion: schemaVersion, schemaNote: schemaNote, contract: 'layer-brief/1', lane: 'selection/design',
      generatedAt, exportVersion, contentHash, documentName: fileName_, pageName,
      figma: { pageCount: figma.root.children.length }, breakpoints, selectedNodes,
      options: { useVariables },
      designSystemStateHash: designSystemFingerprint.designSystemStateHash,
      fingerprintPolicyVersion: FINGERPRINT_POLICY_VERSION,
      policies: { fingerprint: fingerprintPolicy, naming: namingPolicy, units: unitsPolicy, typeRamp: typeRampPolicy, mode: { version: MODE_POLICY_VERSION }, responsive: responsivePolicy, contentHash: contentHashPolicy },
      companion: designSystemMetadata,
      screenshots: { exported: screenshots.map(x => ({ name: x.name, nodeId: x.nodeId, scale: x.scale })), failed: screenshotFailures },
      validation: { findings: tokenValidationFindings },
      changes,
      // Structured layer tree — one root per selected frame, with nested children
      layerTree: jsonRootFrames, componentProperties: componentProperties.length > 0 ? componentProperties : undefined, placedInstances: placedInstances.rows.length > 0 ? placedInstances.rows : undefined, placements: placedInstances.rows.length > 0 ? placedInstances.placements : undefined, specs: specEntries.length > 0 ? specEntries : undefined, builtReference: builtReferenceEntries.length > 0 ? builtReferenceEntries : undefined, media: media.length > 0 ? media : undefined,
      // Non-tree sections
      componentIndex: Array.from(componentIndex.entries()).map(([id, entry]) => ({
        id, label: entry.label, link: entry.link, count: entry.count,
        perFrame: (() => { const o: Record<string, number> = {}; entry.perFrame.forEach((v, k) => { o[k] = v }); return o })(),
      })),
      variableTokens: Array.from(variableIndex.entries()).map(([id, entry]) => ({
        id, name: entry.name, aliasId: entry.aliasId, count: entry.count,
      })),
      prototypeFlows: prototypeFlows.map(f => ({
        sourceName: f.sourceName, sourceId: f.sourceId, trigger: f.trigger,
        action: f.action, destination: f.destination, destinationId: f.destinationId,
        transition: f.transition,
      })),
      motionEntries: motionEntries.map(e => ({
        nodeId: e.nodeId, nodeName: e.nodeName, isClip: e.isClip,
        isClipBackedInstance: e.isClipBackedInstance,
        timelineDuration: e.timelineDuration,
        animationStyles: e.animationStyles,
        propertyTracks: e.propertyTracks,
        fillStrokeTracks: e.fillStrokeTracks,
        effectTracks: e.effectTracks,
      })),
      zIndexScale: zIndexTokens.map(t => ({ name: t.name, value: t.value })),
      motionTransitionTokens: motionTokens.map(t => ({ name: t.name, value: t.value, kind: t.kind })),
    }
    const jsonText = JSON.stringify(jsonCompanion, null, 2)

    figma.ui.postMessage({ type: 'set-output', runId, text: fullText, displayText, fileName: downloadFileName, screenshots, screenshotFailures, jsonText, jsonFileName: downloadFileName })
    figma.ui.postMessage({ type: 'set-warnings', runId, warnings: useVariables ? warnings : [] })
    figma.root.setSharedPluginData(SHARED_NAMESPACE, 'designLatest', JSON.stringify({
      schema: 'design-handoff',
      schemaVersion: schemaVersion,
      handoffSchemaVersion: schemaVersion,
      contract: 'layer-brief/1',
      lane: 'selection/design',
      generatedAt,
      artifactFilename: fileName + '.md',
      contentHash,
      contentHashPolicyVersion: contentHashPolicy.version,
      designSystemStateHash: designSystemFingerprint.designSystemStateHash,
      fingerprintPolicyVersion: FINGERPRINT_POLICY_VERSION,
      namingPolicyVersion: NAMING_POLICY_VERSION,
      unitsPolicyVersion: UNITS_POLICY_VERSION,
      modePolicyVersion: MODE_POLICY_VERSION,
      responsivePolicyVersion: RESPONSIVE_POLICY_VERSION,
      typeRampPolicyVersion: TYPE_RAMP_POLICY_VERSION,
      breakpoints,
      figma: { pageCount: figma.root.children.length },
      selectedNodes,
      expectedCompanionContentHash: designSystemMetadata?.contentHash ?? null,
      expectedCompanionStateHash: designSystemMetadata?.designSystemStateHash ?? null,
    }))
    persistFrameSnapshot(subjectKey, { version: 3, subjectKey, rootNodeIds: subjectNodeIds, generatedAt, contentHash, unitsPolicyVersion: UNITS_POLICY_VERSION, namingPolicyVersion: NAMING_POLICY_VERSION, modePolicyVersion: MODE_POLICY_VERSION, responsivePolicyVersion: RESPONSIVE_POLICY_VERSION, frames: frameSnapshots })
    attachRelaunch([target])
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    figma.ui.postMessage({ type: 'set-output', runId, error: true, text: 'Error: ' + message, displayText: 'Error: ' + message, fileName: 'error', screenshots: [] })
  } finally {
    isExecuting = false
  }
}

type DesignSystemMetadata = {
  schema: string
  generatedAt: string
  schemaVersion: number
  counts: { collections: number; variables: number; styles: number }
  artifactFilename: string
  contentHash: string
  designSystemStateHash: string
  fingerprintPolicyVersion: string
  namingPolicyVersion: string
  unitsPolicyVersion?: string
  modePolicyVersion: string
  responsivePolicyVersion?: string
  typeRampPolicyVersion?: string
  breakpoints?: { entries: Record<string, unknown>[]; base: Record<string, unknown>; variants: Record<string, Record<string, unknown>> }
  figma?: { pageCount: number }
}

function readDesignSystemMetadata(): DesignSystemMetadata | null {
  const raw = figma.root.getSharedPluginData(SHARED_NAMESPACE, 'designSystemLatest')
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<DesignSystemMetadata>
    if (typeof value.schema !== 'string' || typeof value.generatedAt !== 'string' || typeof value.schemaVersion !== 'number' || typeof value.artifactFilename !== 'string') return null
    if (typeof value.contentHash !== 'string' || typeof value.designSystemStateHash !== 'string' || typeof value.fingerprintPolicyVersion !== 'string' || typeof value.namingPolicyVersion !== 'string' || typeof value.modePolicyVersion !== 'string') return null
    if (!value.counts || typeof value.counts.collections !== 'number' || typeof value.counts.variables !== 'number' || typeof value.counts.styles !== 'number') return null
    return value as DesignSystemMetadata
  } catch {
    return null
  }
}

function pushActionStates(): void {
  const selection = figma.currentPage.selection
  const enabled = evaluateEnabled(selection)
  figma.ui.postMessage({
    type: 'action-state',
    actions: {
      "brief": { enabled },
    },
  })
}

figma.root.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME })
figma.showUI(__html__, { width: 360, height: 52, themeColors: true })
pushActionStates()
figma.on('selectionchange', () => { if (!isExecuting) pushActionStates() })

figma.ui.onmessage = (msg: RunMsg) => {
  if (msg.type === 'resize') {
    figma.ui.resize(360, Math.max(52, Math.min(900, Math.round(msg.height))))
    return
  }
  if (msg.type === 'action' && msg.id === 'brief') {
    if (!isExecuting) void runBrief(msg.variables !== false, msg.runId)
    return
  }
  if (msg.type === 'navigate') {
    void (async () => {
      const node = await figma.getNodeByIdAsync(msg.nodeId)
      if (!node || node.type === 'DOCUMENT' || node.type === 'PAGE') return
      // Find the page this node lives on
      let current: BaseNode | null = node
      while (current && current.type !== 'PAGE') {
        current = current.parent
      }
      if (current && current.type === 'PAGE' && current.id !== figma.currentPage.id) {
        await figma.setCurrentPageAsync(current as PageNode)
      }
      const sceneNode = node as SceneNode
      figma.currentPage.selection = [sceneNode]
      figma.viewport.scrollAndZoomIntoView([sceneNode])
    })()
    return
  }
}
