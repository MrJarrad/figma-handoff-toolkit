// Every value the layer states as a plain number, not bound to a Figma variable — one row per
// layer and property — so a build can match each to the project's own coded tokens (handoff-css `match`).
// The plugin's own warnings say which spacing, size, radius, stroke and colour values are unbound; it
// does not warn on type, so type comes from the REST text layers' own style and bound variables.

const KIND = {
  gap: 'spacing', counterAxisSpacing: 'spacing', gridColumnGap: 'spacing', gridRowGap: 'spacing',
  paddingTop: 'spacing', paddingRight: 'spacing', paddingBottom: 'spacing', paddingLeft: 'spacing',
  width: 'size', height: 'size', minWidth: 'size', maxWidth: 'size', minHeight: 'size', maxHeight: 'size',
  cornerRadius: 'radius', topLeftRadius: 'radius', topRightRadius: 'radius', bottomLeftRadius: 'radius', bottomRightRadius: 'radius',
  strokeWeight: 'border', fill: 'colour', stroke: 'colour',
}

// The layer's first paint as #RRGGBBAA, its paint opacity folded into the alpha (the warning holds only #rrggbb).
function paintHex(node, property) {
  const paint = (property === 'fill' ? node?.fills : node?.strokes)?.[0]
  if (!paint?.color) return null
  const alpha = Number.parseInt(paint.color.slice(7, 9), 16) * (typeof paint.opacity === 'number' ? paint.opacity / 100 : 1)
  return paint.color.slice(0, 7).toUpperCase() + Math.round(alpha).toString(16).padStart(2, '0').toUpperCase()
}

/** @type {[string, (style: any) => number | undefined][]} */
const TYPE = [
  ['fontSize', (style) => style.fontSize],
  // Auto line height is not a value the layer states.
  ['lineHeight', (style) => (style.lineHeightUnit === 'INTRINSIC_%' ? undefined : style.lineHeightPx)],
  // No tracking is not a value to match (the plugin skips zero spacing the same way).
  ['letterSpacing', (style) => style.letterSpacing || undefined],
  ['fontWeight', (style) => style.fontWeight],
]

/**
 * @param {{ warnings: {nodeId: string, node: string, property: string, value: string}[], layerTree: object[], target: object }} input
 *   the plugin's unbound-value warnings, the brief's layer tree, and the layer as REST returned it
 * @returns {{ nodeId: string, node: string, kind: string, property: string, value: number|string }[]}
 */
export function unboundValues({ warnings, layerTree, target }) {
  const layers = new Map()
  ;(function walk(nodes) { for (const node of nodes ?? []) { layers.set(node.id, node); walk(node.children) } })(layerTree)
  const rows = warnings.filter((warning) => KIND[warning.property]).map((warning) => {
    const kind = KIND[warning.property]
    const value = kind === 'colour' ? paintHex(layers.get(warning.nodeId), warning.property) ?? warning.value.toUpperCase() + 'FF' : Number(warning.value)
    return { nodeId: warning.nodeId, node: warning.node, kind, property: warning.property, value }
  })
  ;(function walk(node) {
    if (node.visible === false) return
    if (node.type === 'TEXT' && node.style) {
      for (const [property, read] of TYPE) {
        const value = read(node.style)
        if (typeof value === 'number' && !node.boundVariables?.[property]) rows.push({ nodeId: node.id, node: node.name, kind: 'type', property, value })
      }
    }
    for (const child of node.children ?? []) walk(child)
  })(target)
  return rows
}

export function unboundBrief(rows) {
  if (!rows.length) return ''
  const lines = ['', '## Values not bound to a variable', '', rows.length + ' value' + (rows.length === 1 ? '' : 's') + ' the layer states as a plain number; `handoff-css match --export` matches each to the project\'s own tokens.', '', '| layer | kind | property | value |', '| --- | --- | --- | --- |']
  for (const row of rows) lines.push('| ' + row.node + ' (`' + row.nodeId + '`) | ' + row.kind + ' | ' + row.property + ' | ' + row.value + ' |')
  return lines.join('\n') + '\n'
}
