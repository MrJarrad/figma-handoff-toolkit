// The questions a build would otherwise have to guess, asked at export. Each is a real gap
// found by a deterministic check, asked once where its answer lives (a component set's state, a
// component's text property), with a suggested answer from the design system or the motion law
// where one exists. The prototype lives on the component sets' variants (REST `interactions`); the
// block export carries only the instances, so the sets the script already reads whole are passed in.

// A variant's name is its props: "style=primary, size=200, state=hovered".
const props = (name) => Object.fromEntries(name.split(',').map((pair) => pair.trim().split('=')))

// Every CHANGE_TO between two variants of one set, with the transition it plays.
// ponytail: only variant-to-variant changes inside a component set are read. A block's own reactions
//   (a frame's ON_CLICK open-overlay, NAVIGATE) are not checked yet; add them from the block's REST read.
function changes(set) {
  const inSet = new Map(set.children.map((child) => [child.id, child]))
  return set.children.flatMap((source) => (source.interactions ?? []).flatMap((interaction) => interaction.actions
    .filter((action) => action?.navigation === 'CHANGE_TO' && inSet.has(action.destinationId))
    .map((action) => ({ source, destination: inSet.get(action.destinationId), trigger: interaction.trigger.type, transition: action.transition }))))
}

// The design system's motion atoms: duration steps in ms and easing curves, by CSS name.
function motionAtoms(designSystemExports) {
  // A variable with no WEB name has no token to suggest, so it is left out (handoff-css #38 r1 A1).
  const variables = designSystemExports.flatMap((exported) => exported.collections.flatMap((collection) => collection.variables)).filter((variable) => variable.codeSyntax?.WEB?.value)
  return {
    durations: variables.filter((variable) => variable.type === 'TIMING' && /(^|\/)duration\//.test(variable.name) && typeof variable.modes[0].raw === 'number').map((variable) => ({ name: variable.codeSyntax.WEB.value, ms: Math.round(Number(variable.modes[0].raw) * 1000) })).sort((a, b) => a.ms - b.ms),
    easings: variables.filter((variable) => variable.type === 'EASING' && variable.modes[0].raw?.easingFunctionCubicBezier).map((variable) => ({ name: variable.codeSyntax.WEB.value, bezier: variable.modes[0].raw.easingFunctionCubicBezier })),
  }
}
const easingOf = (atoms, transition) => { const bezier = transition?.easing?.easingFunctionCubicBezier; return bezier && atoms.easings.find((easing) => ['x1', 'y1', 'x2', 'y2'].every((key) => Math.abs(easing.bezier[key] - bezier[key]) < 0.005)) }
// The longest duration step in [lo, hi] ms.
const durationIn = (atoms, lo, hi) => atoms.durations.filter((duration) => duration.ms >= lo && duration.ms <= hi).at(-1)
// Motion law, Clocks: short UI feedback is --duration-100 … --duration-200.
const SHORT_FEEDBACK_MS = [100, 200]

// MOTION_STATE_NO_TRANSITION: in a prototyped set, the props its changes switch (here `state`) name
// the states; a value no change leads into is a state the build would have to animate by guess.
function stateAsks(set, atoms) {
  const all = changes(set)
  const duration = durationIn(atoms, ...SHORT_FEEDBACK_MS)
  const easing = all.map((change) => easingOf(atoms, change.transition)).find(Boolean)
  const suggested = duration && easing ? { answer: duration.name + ' · ' + easing.name, source: 'motion law, Clocks (short UI feedback), on the easing atom this set already uses' } : null
  const axes = new Set(all.flatMap(({ source, destination }) => { const from = props(source.name), to = props(destination.name); return Object.keys(to).filter((key) => from[key] !== to[key]) }))
  const asks = []
  for (const axis of axes) {
    const reached = new Set(all.flatMap(({ source, destination }) => [props(source.name)[axis], props(destination.name)[axis]]))
    for (const value of new Set(set.children.map((child) => props(child.name)[axis]))) {
      if (reached.has(value)) continue
      const nodeIds = set.children.filter((child) => props(child.name)[axis] === value).map((child) => child.id)
      asks.push({ key: 'MOTION_STATE_NO_TRANSITION:' + set.id + ':' + axis + '=' + value, code: 'MOTION_STATE_NO_TRANSITION', layer: set.name + ' → ' + axis + '=' + value, nodeIds,
        question: 'Nothing transitions into ' + set.name + ' ' + axis + '=' + value + ' — what plays when it changes to that state?', suggested })
    }
  }
  return asks
}

// An enter and the trigger that undoes it. ON_HOVER / ON_PRESS ("while hovering/pressing") reverse by themselves.
const EXIT_OF = { MOUSE_ENTER: 'MOUSE_LEAVE', MOUSE_DOWN: 'MOUSE_UP' }

// MOTION_NO_EXIT: an enter whose destination has no way back to where it came from. Motion law,
// Grammar "Enter from nothing": exit 2–4× faster than entry, so the suggestion is the step nearest 2×.
function exitAsks(set, atoms) {
  const all = changes(set)
  return all.filter((change) => EXIT_OF[change.trigger]).flatMap((enter) => {
    const exit = all.find((change) => change.source === enter.destination && change.destination === enter.source && change.trigger === EXIT_OF[enter.trigger])
    if (typeof enter.transition?.duration !== 'number') return []
    const ms = Math.round(enter.transition.duration * 1000)
    const duration = durationIn(atoms, ms / 4, ms / 2)
    const easing = easingOf(atoms, enter.transition)
    if (exit) {
      const exitMs = Math.round(exit.transition?.duration * 1000)
      if (Number.isNaN(exitMs) || (exitMs >= ms / 4 && exitMs <= ms / 2)) return []
      return [{ key: 'MOTION_EXIT_RATIO:' + exit.source.id + ':' + exit.trigger, code: 'MOTION_EXIT_RATIO', layer: set.name + ' → ' + exit.source.name, nodeIds: [exit.source.id],
        question: exit.trigger + ' takes ' + exitMs + 'ms to undo a ' + ms + 'ms enter — the law asks for an exit 2–4× faster; which step?',
        suggested: duration ? { answer: duration.name, source: 'motion law, Grammar "Enter from nothing" (exit 2–4× faster than the ' + ms + 'ms enter)' } : null }]
    }
    return [{ key: 'MOTION_NO_EXIT:' + enter.source.id + ':' + enter.trigger, code: 'MOTION_NO_EXIT', layer: set.name + ' → ' + enter.source.name, nodeIds: [enter.source.id],
      question: enter.trigger + ' changes ' + set.name + ' ' + enter.source.name + ' to ' + enter.destination.name + ' and nothing changes it back — what plays on ' + EXIT_OF[enter.trigger] + '?',
      suggested: duration && easing ? { answer: 'back to ' + enter.source.name + ', ' + duration.name + ' · ' + easing.name, source: 'motion law, Grammar "Enter from nothing" (exit 2–4× faster than the ' + ms + 'ms enter), on the enter\'s easing atom' } : null }]
  })
}

// MOTION_OFF_ATOM: a transition whose duration is no duration step, or whose curve is no easing token.
function atomAsks(set, atoms) {
  return changes(set).flatMap((change) => {
    if (typeof change.transition?.duration !== 'number') return []
    const ms = Math.round(change.transition.duration * 1000)
    if ((atoms.durations.some((duration) => duration.ms === ms) && easingOf(atoms, change.transition))) return []
    const nearest = atoms.durations.reduce((best, duration) => (Math.abs(duration.ms - ms) < Math.abs(best.ms - ms) ? duration : best), atoms.durations[0])
    const easing = easingOf(atoms, change.transition)
    return [{ key: 'MOTION_OFF_ATOM:' + change.source.id + ':' + change.trigger, code: 'MOTION_OFF_ATOM', layer: set.name + ' → ' + change.source.name, nodeIds: [change.source.id],
      question: change.trigger + ' plays ' + ms + 'ms' + (easing ? '' : ' on a curve no easing token holds') + ' — which motion atom should it be on?',
      suggested: nearest ? { answer: nearest.name + (easing ? ' · ' + easing.name : ''), source: 'the nearest duration step in the Design System Handoff export' } : null }]
  })
}

// PLACEHOLDER_COPY (handoff-css's code): placeholder text the plugin flagged. Inside a component's own
// definition it is a text property's default — a display convention, never the build's copy — so only
// an instance (or a plain layer) showing it is asked, once per component text property.
function copyAsks(exported) {
  const byId = new Map()
  ;(function walk(node) { byId.set(node.id, node); (node.children ?? []).forEach(walk) })(exported.layerTree[0])
  const asks = new Map()
  for (const node of byId.values()) {
    if (!node.text?.placeholder || node.visible === false) continue
    let owner = byId.get(node.parentId)
    while (owner && !owner.component && owner.type !== 'COMPONENT' && owner.type !== 'COMPONENT_SET') owner = byId.get(owner.parentId)
    if (owner && !owner.component) {
      const set = owner.type === 'COMPONENT_SET' ? owner : byId.get(owner.parentId)
      if (Object.values(set?.componentPropertyDefinitions ?? owner.componentPropertyDefinitions ?? {}).some((definition) => definition.type === 'TEXT' && definition.defaultValue === node.text.characters)) continue
    }
    const component = owner?.component
    const prop = component && Object.entries(component.props ?? {}).find(([, value]) => value.type === 'TEXT' && value.value === node.text.characters)?.[0]
    const name = component ? component.setName || component.sourceName : node.name
    const key = 'PLACEHOLDER_COPY:' + (prop ? name + ':' + prop : node.id)
    if (asks.has(key)) { asks.get(key).nodeIds.push(node.id); continue }
    asks.set(key, { key, code: 'PLACEHOLDER_COPY', layer: prop ? name + ' → ' + prop : name, nodeIds: [node.id],
      question: (prop ? name + ' `' + prop + '`' : node.name) + ' still shows placeholder copy ("' + node.text.characters.slice(0, 60) + (node.text.characters.length > 60 ? '…' : '') + '") — what is the real copy?',
      suggested: prop ? { answer: 'content field: the `' + prop + '` text property is filled per use', source: name + '\'s `' + prop + '` text property' } : null })
  }
  return [...asks.values()]
}

// VALUE_UNBOUND: a colour or corner radius on a built layer bound to no variable. Sections and
// component sets are canvas frames, not built. The suggestion is the variables of the same value, less
// any another of them aliases (a semantic token over its primitive). A value alone never picks between
// several (handoff-css `match`), so every one is offered for the designer to choose.
const CANVAS = new Set(['SECTION', 'COMPONENT_SET'])
// Drawn artwork (a cursor, an icon) ships as an SVG asset, so its paint is not a token question.
const ARTWORK = new Set(['VECTOR', 'BOOLEAN_OPERATION'])
const CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
function valueAsks(exported, designSystemExports) {
  const variables = designSystemExports.flatMap((each) => each.collections.flatMap((collection) => collection.variables)).filter((variable) => variable.codeSyntax?.WEB?.value)
  const valueOf = (variable) => variable.modes[0].alias?.terminalValue ?? variable.modes[0].raw
  const aliased = (variable) => variable.modes.flatMap((mode) => mode.alias?.chain ?? []).map((link) => link.variableId)
  const candidates = (matches) => {
    const top = matches.filter((variable) => !variable.hiddenFromPublishing).filter((variable) => !matches.some((other) => aliased(other).includes(variable.id)))
    return top.length ? { answer: top.map((variable) => variable.codeSyntax.WEB.value).join(' | '), source: top.length === 1 ? 'the one variable of that value in the Design System Handoff export' : 'the ' + top.length + ' variables of that value in the Design System Handoff export — pick one' } : null
  }
  const colour = (hex) => candidates(variables.filter((variable) => variable.type === 'COLOR' && valueOf(variable) === hex))
  const radius = (px) => candidates(variables.filter((variable) => variable.type === 'FLOAT' && variable.scopes?.includes('CORNER_RADIUS') && valueOf(variable) === px))
  const asks = []
  ;(function walk(node) {
    if (!CANVAS.has(node.type) && !ARTWORK.has(node.type) && node.visible !== false) {
      const ask = (property, value, suggested) => asks.push({ key: 'VALUE_UNBOUND:' + node.id + ':' + property, code: 'VALUE_UNBOUND', layer: node.name + ' → ' + property, nodeIds: [node.id],
        question: node.name + ' ' + property + ' ' + value + ' is bound to no variable — which token?', suggested })
      for (const [property, paints] of [['fill', node.fills], ['stroke', node.strokes]]) for (const paint of paints ?? []) if (paint.color && !paint.token && (paint.type ?? 'SOLID') === 'SOLID') ask(property, paint.color, colour(paint.color))
      const corner = node.cornerRadius && CORNERS.find((key) => node.cornerRadius[key] && !node.cornerRadius.tokens?.[key])
      if (corner) ask('radius', node.cornerRadius[corner], radius(node.cornerRadius[corner]))
    }
    ;(node.children ?? []).forEach(walk)
  })(exported.layerTree[0])
  return asks
}

// PROPERTY_CLASS_OPEN: a panel property whose build class (Props by default) or CMS follow-through
// the export cannot read from the property alone — a boolean, a variant or a swap that is no state, no
// breakpoint and no spacer. One ask per open property, with the export's own proposal as the
// recommendation: a build takes it until the answer comes, the same never-block pattern as every ask here.
function propertyAsks(exported) {
  return (exported.componentProperties ?? []).filter((row) => row.open).map((row) => ({
    key: 'PROPERTY_CLASS_OPEN:' + row.nodeId + ':' + row.property, code: 'PROPERTY_CLASS_OPEN', layer: row.ownerPath + ' → ' + row.property, nodeIds: [row.nodeId],
    question: row.ownerPath + ' `' + row.property + '` (' + row.type + ', ' + (row.value === undefined ? 'no value' : String(row.value)) + (row.options ? '; options ' + row.options.join(', ') : '') + ') — is it a build prop, a state, responsive or Figma-only, and does it follow through to the CMS?',
    suggested: { answer: row.buildClass.proposed + ' · follows to CMS: ' + row.cms.proposed, source: 'Props by default, from the property: ' + row.buildClass.basis + '; ' + row.cms.basis },
  }))
}

// Decision 2026-10-30-export-asks-never-block: an ask resolves to a Figma update by the person, a
// code-side addition, or the suggestion accepted. The likely one: a content field is filled in code; a
// suggestion that is one answer can be accepted (an automated run does); anything else is Figma's.
const outcomeOf = (ask) => (ask.code === 'PLACEHOLDER_COPY' && ask.suggested ? 'code-side' : ask.suggested && !ask.suggested.answer.includes(' | ') ? 'accept-suggestion' : 'figma-update')

export function collectAsks({ exported, sets, designSystemExports }) {
  const atoms = motionAtoms(designSystemExports)
  const asks = [...sets.flatMap((set) => [...stateAsks(set, atoms), ...exitAsks(set, atoms), ...atomAsks(set, atoms)]), ...propertyAsks(exported), ...copyAsks(exported), ...valueAsks(exported, designSystemExports)]
  return asks.map((ask) => ({ ...ask, outcome: outcomeOf(ask) }))
}

import { statusText } from './answers.mjs'

// The closing brief section: one line per ask — its key (stable across runs), suggestion, likely
// outcome and a link to each layer it is asked on. `notChecked`: why the checks did not run.
export function asksBrief(asks, fileKey, notChecked = null, closed = []) {
  const lines = ['', '## Asks', '', '_What a build would otherwise guess, checked by design-handoff-script. Asks are answered in chat, through the agent, and never stop a run: until one is answered, a build takes its suggestion (from the design system or the motion law) as a recorded assumption. Outcome is the likely route: figma-update (the person changes Figma), code-side (added in the codebase) or accept-suggestion. The key matches an open ask across runs._', '']
  if (notChecked) lines.push('Asks not checked: ' + notChecked)
  else if (!asks.length) lines.push('No asks.')
  for (const ask of asks) lines.push('- **' + ask.code + '** `' + ask.key + '` ' + ask.layer + ': ' + ask.question + (ask.suggested ? ' Suggested: ' + ask.suggested.answer + ' (' + ask.suggested.source + ').' : ' No suggestion.') + ' Outcome: ' + ask.outcome + '. ' + (ask.status ? statusText(ask) + ' ' : '') + ask.nodeIds.map((id) => '[→](https://figma.com/design/' + fileKey + '?node-id=' + id.replaceAll(':', '-') + ')').join(' '))
  // Answers in the ledger this export no longer raises.
  if (closed.length) {
    lines.push('', '### Closed since the answers', '')
    for (const entry of closed) lines.push('- `' + entry.key + '` ' + entry.status + ' (' + entry.outcome + (entry.answer ? ': ' + entry.answer : '') + ') — drop it from the answers ledger.')
  }
  lines.push('')
  return lines.join('\n')
}
