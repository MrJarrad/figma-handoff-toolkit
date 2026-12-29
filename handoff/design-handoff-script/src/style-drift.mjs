// The comparable values of a style, from a REST style node or from the Design System Handoff
// export's `properties`, so the published, live and exported states can be compared field by field.
const round = (value) => (typeof value === 'number' ? Math.round(value * 100) / 100 : value)
const hex = (color) => {
  if (typeof color === 'string') return color.toUpperCase()
  if (!color) return null
  return '#' + [color.r, color.g, color.b, color.a ?? 1].map((channel) => Math.round(channel * 255).toString(16).padStart(2, '0')).join('').toUpperCase()
}
const px = (value, fontSize) => (value?.unit === 'PERCENT' ? (value.value / 100) * fontSize : value?.value)

function textValues(source) {
  if (source.style) {
    const style = source.style
    return { fontFamily: style.fontFamily, fontStyle: style.fontStyle, fontSize: round(style.fontSize), lineHeight: style.lineHeightUnit === 'INTRINSIC_%' ? 'auto' : round(style.lineHeightPx) + 'px', letterSpacing: round(style.letterSpacing ?? 0), textCase: style.textCase ?? 'ORIGINAL', textDecoration: style.textDecoration ?? 'NONE' }
  }
  const lineHeight = source.lineHeight?.unit === 'AUTO' ? 'auto' : round(px(source.lineHeight, source.fontSize)) + 'px'
  return { fontFamily: source.fontFamily, fontStyle: source.fontStyle, fontSize: round(source.fontSize), lineHeight, letterSpacing: round(px(source.letterSpacing, source.fontSize) ?? 0), textCase: source.textCase ?? 'ORIGINAL', textDecoration: source.textDecoration ?? 'NONE' }
}

function listValues(prefix, items, pick) {
  const values = { [prefix + '.count']: items.length }
  items.forEach((item, index) => { for (const [field, value] of Object.entries(pick(item))) values[prefix + '[' + index + '].' + field] = value })
  return values
}
const effectValues = (source) => listValues('effects', source.effects ?? [], (effect) => ({ type: effect.type, visible: effect.visible !== false, radius: round(effect.radius), spread: round(effect.spread ?? 0), offset: effect.offset ? round(effect.offset.x) + ',' + round(effect.offset.y) : null, color: hex(effect.color), blurType: effect.type.endsWith('BLUR') ? effect.blurType ?? 'NORMAL' : null }))
const gridValues = (source) => listValues('layoutGrids', source.layoutGrids ?? [], (grid) => ({ pattern: grid.pattern, visible: grid.visible !== false, count: grid.count ?? null, gutterSize: round(grid.gutterSize ?? null), offset: round(grid.offset ?? null), alignment: grid.alignment ?? null, sectionSize: grid.pattern === 'GRID' ? round(grid.sectionSize) : null }))
const paintValues = (source) => listValues('fills', source.fills ?? source.paints ?? [], (paint) => ({ type: paint.type, visible: paint.visible !== false, color: hex(paint.color), opacity: round(paint.opacity ?? 1) }))

const VALUES = { TEXT: textValues, EFFECT: effectValues, GRID: gridValues, PAINT: paintValues, FILL: paintValues }

// Fields whose value differs between two states of one style, in a stable order.
export function styleChanges(type, before, after) {
  const read = VALUES[type]
  const a = read(before), b = read(after)
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((field) => JSON.stringify(a[field]) !== JSON.stringify(b[field])).map((field) => ({ field, before: a[field] ?? null, after: b[field] ?? null }))
}
