// REST nodes read back as plugin API scene nodes, so the plugin's own export code can walk
// them. Property names, value shapes and defaults follow @figma/plugin-typings; a property
// a node type does not have in the plugin API is left off, because the export tests `'x' in node`.

export const MIXED = Symbol('figma.mixed')

const FRAME_LIKE = new Set(['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE', 'SLOT'])
const GEOMETRY = new Set(['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE', 'RECTANGLE', 'ELLIPSE', 'POLYGON', 'REGULAR_POLYGON', 'STAR', 'VECTOR', 'LINE', 'TEXT', 'BOOLEAN_OPERATION', 'SLOT'])
const CORNERS = new Set(['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE', 'RECTANGLE', 'VECTOR', 'POLYGON', 'REGULAR_POLYGON', 'STAR', 'SLOT'])
const NO_CONSTRAINTS = new Set(['GROUP', 'SECTION', 'SPEC_BLOCK'])
const CONSTRAINT = { TOP: 'MIN', LEFT: 'MIN', BOTTOM: 'MAX', RIGHT: 'MAX', CENTER: 'CENTER', TOP_BOTTOM: 'STRETCH', LEFT_RIGHT: 'STRETCH', SCALE: 'SCALE' }
const SCALE_MODE = { STRETCH: 'CROP' }
// REST groups some bindings under one key; the plugin API names each property.
const BINDING_KEYS = {
  size: { x: 'width', y: 'height' },
  rectangleCornerRadii: { RECTANGLE_TOP_LEFT_CORNER_RADIUS: 'topLeftRadius', RECTANGLE_TOP_RIGHT_CORNER_RADIUS: 'topRightRadius', RECTANGLE_BOTTOM_LEFT_CORNER_RADIUS: 'bottomLeftRadius', RECTANGLE_BOTTOM_RIGHT_CORNER_RADIUS: 'bottomRightRadius' },
  individualStrokeWeights: { BORDER_TOP_WEIGHT: 'strokeTopWeight', BORDER_RIGHT_WEIGHT: 'strokeRightWeight', BORDER_BOTTOM_WEIGHT: 'strokeBottomWeight', BORDER_LEFT_WEIGHT: 'strokeLeftWeight' },
}

function boundVariables(rest) {
  const result = {}
  for (const [key, value] of Object.entries(rest ?? {})) {
    if (BINDING_KEYS[key]) { for (const [part, name] of Object.entries(BINDING_KEYS[key])) if (value[part]) result[name] = value[part] }
    else result[key] = value
  }
  return result
}

// An object's entries in a given key order; keys the order does not name keep their place after it.
const inOrder = (object, order) => (order ? Object.fromEntries(Object.entries(object).sort(([one], [two]) => (order.indexOf(one) + 1 || Infinity) - (order.indexOf(two) + 1 || Infinity))) : object)
const withoutKey = (object, key) => Object.fromEntries(Object.entries(object).filter(([name]) => name !== key))
const rgb = (color) => ({ r: color.r, g: color.g, b: color.b })
function paint(rest) {
  const result = { type: rest.type, visible: rest.visible !== false, opacity: rest.opacity ?? 1, blendMode: rest.blendMode ?? 'NORMAL' }
  if (rest.type === 'SOLID') result.color = rgb(rest.color)
  if (rest.gradientStops) result.gradientStops = rest.gradientStops.map((stop) => ({ position: stop.position, color: stop.color, ...(stop.boundVariables ? { boundVariables: stop.boundVariables } : {}) }))
  if (rest.type === 'IMAGE' || rest.type === 'VIDEO') {
    result.scaleMode = SCALE_MODE[rest.scaleMode] ?? rest.scaleMode
    result.imageHash = rest.imageRef ?? null
    result.rotation = rest.rotation ?? 0
    if (rest.imageTransform) result.imageTransform = rest.imageTransform
    if (rest.scalingFactor !== undefined) result.scalingFactor = rest.scalingFactor
  }
  if (rest.boundVariables) result.boundVariables = rest.boundVariables
  return result
}
function effect(rest) {
  const result = { ...rest, visible: rest.visible !== false }
  if (rest.color) result.color = { ...rest.color }
  return result
}

function lineHeight(style) {
  if (style.lineHeightUnit === 'PIXELS') return { unit: 'PIXELS', value: style.lineHeightPx }
  if (style.lineHeightUnit === 'FONT_SIZE_%') return { unit: 'PERCENT', value: style.lineHeightPercentFontSize }
  return { unit: 'AUTO' }
}
const hyperlink = (link) => (!link ? null : link.type === 'URL' ? { type: 'URL', value: link.url } : { type: 'NODE', value: link.nodeID })

// Text: one style for the node, plus per-run overrides that make a property figma.mixed.
function textProperties(rest, textStyle) {
  const style = rest.style ?? {}
  const overrides = new Set((rest.characterStyleOverrides ?? []).filter(Boolean).map(String))
  const changed = (field) => [...overrides].some((id) => rest.styleOverrideTable?.[id] && field in rest.styleOverrideTable[id])
  // REST reports letter spacing in px; the plugin API keeps the authored unit, which a bound text style carries.
  const styleSpacing = textStyle?.properties?.letterSpacing
  const letterSpacing = styleSpacing && styleSpacing.unit === 'PERCENT' && Math.abs((styleSpacing.value / 100) * style.fontSize - style.letterSpacing) < 1e-3 ? { ...styleSpacing } : { unit: 'PIXELS', value: style.letterSpacing ?? 0 }
  return {
    characters: rest.characters ?? '',
    fontName: changed('fontFamily') || changed('fontStyle') ? MIXED : { family: style.fontFamily, style: style.fontStyle },
    fontSize: changed('fontSize') ? MIXED : style.fontSize,
    fontWeight: changed('fontWeight') ? MIXED : style.fontWeight,
    lineHeight: changed('lineHeightPx') || changed('lineHeightUnit') ? MIXED : lineHeight(style),
    letterSpacing: changed('letterSpacing') ? MIXED : letterSpacing,
    textAlignHorizontal: style.textAlignHorizontal ?? 'LEFT',
    textAlignVertical: style.textAlignVertical ?? 'TOP',
    textCase: changed('textCase') ? MIXED : style.textCase ?? 'ORIGINAL',
    textDecoration: changed('textDecoration') ? MIXED : style.textDecoration ?? 'NONE',
    textDecorationStyle: style.textDecorationStyle ?? null,
    textDecorationOffset: style.textDecorationOffset ?? null,
    textDecorationThickness: style.textDecorationThickness ?? null,
    textDecorationColor: style.textDecorationColor ?? null,
    textDecorationSkipInk: style.textDecorationSkipInk ?? null,
    textAutoResize: style.textAutoResize ?? 'NONE',
    textTruncation: style.textTruncation ?? 'DISABLED',
    maxLines: style.maxLines ?? null,
    paragraphSpacing: style.paragraphSpacing ?? 0,
    paragraphIndent: style.paragraphIndent ?? 0,
    listSpacing: style.listSpacing ?? 0,
    hangingPunctuation: !!style.hangingPunctuation,
    hangingList: !!style.hangingList,
    leadingTrim: style.leadingTrim ?? 'NONE',
    textWrapStyle: style.textWrapStyle ?? 'AUTO',
    openTypeFeatures: changed('opentypeFlags') ? MIXED : Object.fromEntries(Object.entries(style.opentypeFlags ?? {}).map(([feature, on]) => [feature, !!on])),
    hyperlink: changed('hyperlink') ? MIXED : hyperlink(style.hyperlink),
  }
}

// A grid frame keeps a leftover auto-layout itemSpacing that REST does not return. The plugin API
// reports the value of whichever grid gap shares its variable, else 0 (Navigation, 29 Oct: 15 of 15 grid frames).
function gridItemSpacing(rest) {
  const bound = rest.boundVariables?.itemSpacing?.id
  if (rest.itemSpacing !== undefined) return rest.itemSpacing
  if (bound && bound === rest.boundVariables?.gridRowGap?.id) return rest.gridRowGap ?? 0
  if (bound && bound === rest.boundVariables?.gridColumnGap?.id) return rest.gridColumnGap ?? 0
  return 0
}

// A scene over REST nodes. `lookup` answers ids outside the loaded tree; an id it cannot answer
// is reported through `miss`, so the caller can fetch it and run again.
export function createScene({ fileKey, maps, styleIdForKey, textStyle, miss, exportImage, remoteSetDefinitions = (_setId) => ({}), strokeCapMixed = (_id) => false, sectionRadius = (_id) => null, propertyOrder = (_id, _names) => null, boundVariableOrder = (_id, _names) => null, annotations = (_id, rest) => rest.map((annotation) => ({ labelMarkdown: null, categoryId: null, properties: [], ...annotation })) }) {
  const loaded = new Map() // id → REST node (with its REST parent id)
  const adapters = new Map()
  const absent = new Set()

  function load(rest, parentId) {
    if (!rest || loaded.has(rest.id)) return
    loaded.set(rest.id, { rest, parentId })
    for (const child of rest.children ?? []) load(child, rest.id)
  }
  function styleId(rest, kind) {
    const nodeId = rest.styles?.[kind]
    const key = nodeId && maps.styles[nodeId]?.key
    return key ? styleIdForKey(key) : ''
  }

  function get(id) {
    if (adapters.has(id)) return adapters.get(id)
    const entry = loaded.get(id)
    if (!entry) {
      if (!absent.has(id)) miss(id)
      return null
    }
    const adapter = adapt(entry.rest, entry.parentId)
    adapters.set(id, adapter)
    return adapter
  }

  function adapt(rest, parentId) {
    const type = rest.type === 'REGULAR_POLYGON' ? 'POLYGON' : rest.type === 'CANVAS' ? 'PAGE' : rest.type
    const node = {
      id: rest.id, name: rest.name, type, removed: false,
      get parent() { return parentId ? get(parentId) : null },
      visible: rest.visible !== false,
      locked: !!rest.locked,
      explicitVariableModes: rest.explicitVariableModes ?? {},
      // REST lists bound variables in its own order; the live read gives the Plugin API's.
      boundVariables: (() => { const bound = boundVariables(rest.boundVariables); return inOrder(bound, boundVariableOrder(rest.id, Object.keys(bound ?? {}))) })(),
      setRelaunchData() {}, setPluginData() {}, getPluginData: () => '',
    }
    if (rest.children) Object.defineProperty(node, 'children', { enumerable: true, get: () => rest.children.map((child) => get(child.id)).filter(Boolean) })
    if (rest.absoluteBoundingBox) node.absoluteBoundingBox = { ...rest.absoluteBoundingBox }
    if (type !== 'DOCUMENT' && type !== 'PAGE') {
      const box = rest.absoluteBoundingBox ?? { x: 0, y: 0, width: 0, height: 0 }
      node.width = rest.size?.x ?? box.width
      node.height = rest.size?.y ?? box.height
      node.x = rest.relativeTransform?.[0]?.[2] ?? box.x
      node.y = rest.relativeTransform?.[1]?.[2] ?? box.y
      // REST rotates in radians one way; the plugin API in degrees the other (Overlay 5361:11333: π → -180).
      node.rotation = rest.rotation ? -(rest.rotation * 180) / Math.PI : 0
      node.opacity = rest.opacity ?? 1
      node.blendMode = rest.blendMode ?? 'PASS_THROUGH'
      node.isMask = !!rest.isMask
      if (rest.isMask) node.maskType = rest.maskType ?? 'ALPHA'
      node.effects = (rest.effects ?? []).map(effect)
      node.effectStyleId = styleId(rest, 'effect')
      // REST gives an annotation's label only; `annotations` adds markdown, category and pinned properties.
      node.annotations = annotations(rest.id, rest.annotations ?? [])
      node.reactions = (rest.interactions ?? []).map((interaction) => ({ trigger: interaction.trigger ?? null, actions: interaction.actions ?? [] }))
      node.layoutPositioning = rest.layoutPositioning ?? 'AUTO'
      node.layoutSizingHorizontal = rest.layoutSizingHorizontal ?? 'FIXED'
      node.layoutSizingVertical = rest.layoutSizingVertical ?? 'FIXED'
      node.minWidth = rest.minWidth ?? null
      node.maxWidth = rest.maxWidth ?? null
      node.minHeight = rest.minHeight ?? null
      node.maxHeight = rest.maxHeight ?? null
      node.constrainProportions = !!rest.targetAspectRatio || !!rest.preserveRatio
      if (!NO_CONSTRAINTS.has(type) && rest.constraints) node.constraints = { horizontal: CONSTRAINT[rest.constraints.horizontal] ?? rest.constraints.horizontal, vertical: CONSTRAINT[rest.constraints.vertical] ?? rest.constraints.vertical }
      const parent = parentId ? loaded.get(parentId)?.rest : null
      if (parent?.layoutMode === 'GRID') {
        node.gridColumnAnchorIndex = rest.gridColumnAnchorIndex ?? 0
        node.gridRowAnchorIndex = rest.gridRowAnchorIndex ?? 0
        node.gridColumnSpan = rest.gridColumnSpan ?? 1
        node.gridRowSpan = rest.gridRowSpan ?? 1
        node.gridChildHorizontalAlign = rest.gridChildHorizontalAlign ?? 'AUTO'
        node.gridChildVerticalAlign = rest.gridChildVerticalAlign ?? 'AUTO'
      }
      node.exportAsync = async (settings) => exportImage(rest.id, settings?.constraint?.value ?? 1)
    }
    if (GEOMETRY.has(type) || type === 'SECTION') {
      node.fills = (rest.fills ?? []).map(paint)
      node.fillStyleId = styleId(rest, 'fill')
    }
    if (GEOMETRY.has(type) || type === 'SECTION') {
      node.strokes = (rest.strokes ?? []).map(paint)
      node.strokeStyleId = styleId(rest, 'stroke')
      node.strokeWeight = rest.strokeWeight ?? 1
      node.strokeAlign = rest.strokeAlign ?? 'INSIDE'
      node.strokeCap = strokeCapMixed(rest.id) ? MIXED : rest.strokeCap ?? 'NONE'
      node.strokeJoin = rest.strokeJoin ?? 'MITER'
      node.dashPattern = rest.strokeDashes ?? []
      if (rest.individualStrokeWeights) Object.assign(node, { strokeTopWeight: rest.individualStrokeWeights.top, strokeRightWeight: rest.individualStrokeWeights.right, strokeBottomWeight: rest.individualStrokeWeights.bottom, strokeLeftWeight: rest.individualStrokeWeights.left })
    }
    if (CORNERS.has(type)) {
      const radii = rest.rectangleCornerRadii ?? [rest.cornerRadius ?? 0, rest.cornerRadius ?? 0, rest.cornerRadius ?? 0, rest.cornerRadius ?? 0]
      node.cornerRadius = new Set(radii).size > 1 ? MIXED : radii[0]
      node.topLeftRadius = radii[0]
      node.topRightRadius = radii[1]
      node.bottomRightRadius = radii[2]
      node.bottomLeftRadius = radii[3]
      node.cornerSmoothing = rest.cornerSmoothing ?? 0
    }
    // REST gives a section no corner radius; the live read of the layer does.
    const section = type === 'SECTION' && sectionRadius(rest.id)
    if (section) {
      const radii = [section.topLeft, section.topRight, section.bottomRight, section.bottomLeft]
      Object.assign(node, { cornerRadius: new Set(radii).size > 1 ? MIXED : radii[0], topLeftRadius: radii[0], topRightRadius: radii[1], bottomRightRadius: radii[2], bottomLeftRadius: radii[3], cornerSmoothing: 0 })
    }
    if (FRAME_LIKE.has(type)) {
      Object.assign(node, {
        layoutMode: rest.layoutMode ?? 'NONE', layoutWrap: rest.layoutWrap ?? 'NO_WRAP',
        primaryAxisAlignItems: rest.primaryAxisAlignItems ?? 'MIN', counterAxisAlignItems: rest.counterAxisAlignItems ?? 'MIN', counterAxisAlignContent: rest.counterAxisAlignContent ?? 'AUTO',
        itemSpacing: rest.layoutMode === 'GRID' ? gridItemSpacing(rest) : rest.itemSpacing ?? 0, counterAxisSpacing: rest.counterAxisSpacing ?? 0, itemReverseZIndex: !!rest.itemReverseZIndex,
        paddingTop: rest.paddingTop ?? 0, paddingRight: rest.paddingRight ?? 0, paddingBottom: rest.paddingBottom ?? 0, paddingLeft: rest.paddingLeft ?? 0,
        gridRowCount: rest.gridRowCount ?? 0, gridColumnCount: rest.gridColumnCount ?? 0, gridRowGap: rest.gridRowGap ?? 0, gridColumnGap: rest.gridColumnGap ?? 0,
        strokesIncludedInLayout: !!rest.strokesIncludedInLayout, clipsContent: !!rest.clipsContent,
        overflowDirection: rest.overflowDirection ?? 'NONE',
        layoutGrids: (rest.layoutGrids ?? []).map((grid) => ({ ...grid, visible: grid.visible !== false })),
        gridStyleId: styleId(rest, 'grid'),
      })
    }
    if (type === 'TEXT') Object.assign(node, textProperties(rest, textStyle(styleId(rest, 'text'))), { textStyleId: styleId(rest, 'text') })
    if (type === 'COMPONENT' || type === 'COMPONENT_SET') {
      const meta = (type === 'COMPONENT' ? maps.components : maps.componentSets)[rest.id] ?? {}
      node.key = meta.key ?? ''
      node.description = meta.description ?? ''
      node.remote = !!meta.remote
      const isVariant = type === 'COMPONENT' && (meta.componentSetId || loaded.get(parentId)?.rest.type === 'COMPONENT_SET')
      if (!isVariant) node.componentPropertyDefinitions = Object.fromEntries(Object.entries(rest.componentPropertyDefinitions ?? {}).map(([name, definition]) => [name, definition.type === 'SLOT' ? withoutKey(definition, 'defaultValue') : definition]))
    }
    if (type === 'INSTANCE') {
      // A SLOT property has no value or default in the plugin API; REST sends an internal placeholder guid.
      const properties = Object.entries(rest.componentProperties ?? {}).map(([name, property]) => [name, property.type === 'SLOT' ? withoutKey(property, 'value') : property])
      // REST lists an instance's properties in its own order; the live read gives the Plugin API's.
      const order = propertyOrder(rest.id, properties.map(([name]) => name))
      if (order) properties.sort(([one], [two]) => (order.indexOf(one) + 1 || Infinity) - (order.indexOf(two) + 1 || Infinity))
      node.componentProperties = Object.fromEntries(properties)
      // REST names what the panel exposes: `isExposedInstance` on a nested instance, and on the instance that holds it the ids in `exposedInstances`.
      node.isExposedInstance = !!rest.isExposedInstance
      node.exposedInstances = (rest.exposedInstances ?? []).map((id) => ({ id }))
      node.getMainComponentAsync = async () => mainComponent(rest.componentId)
    }
    return node
  }

  // A remote main component is not in this file; it reads from the response's component maps.
  function mainComponent(id) {
    const local = get(id)
    if (local) return local
    const meta = maps.components[id]
    if (!meta || !meta.remote) return null
    const set = meta.componentSetId && maps.componentSets[meta.componentSetId]
    // A library set's property definitions come from its library file, when the token can read it.
    const parent = set ? { id: meta.componentSetId, name: set.name, type: 'COMPONENT_SET', key: set.key, remote: true, description: set.description ?? '', componentPropertyDefinitions: remoteSetDefinitions(meta.componentSetId) } : null
    return { id, name: meta.name, type: 'COMPONENT', key: meta.key, remote: true, description: meta.description ?? '', parent, componentPropertyDefinitions: {} }
  }

  return {
    load, get,
    markAbsent: (id) => absent.add(id),
    has: (id) => loaded.has(id),
    restNode: (id) => loaded.get(id)?.rest ?? null,
  }
}
