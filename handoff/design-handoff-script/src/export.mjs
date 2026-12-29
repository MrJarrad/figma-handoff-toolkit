// One Design handoff export from a Figma link: read the node over REST, add what only the Plugin API
// reads from the layer (the live read: annotations, line caps, measurements), run the plugin's own
// export code on it, and fetch whatever else that code asks for (main components, the source
// nodes behind instance layers, prototype destinations, screenshots) until a run asks for nothing new.
import { createScene } from './scene.mjs'
import { createFigmaHost } from './host.mjs'
import { loadDesignSystem } from './design-system.mjs'
import { runPlugin } from './engine.mjs'
import { resolveLibraries } from './libraries.mjs'
import { collectLinkRun, linkRunBrief, specsBesideBrief } from './findings.mjs'
import { collectAsks, asksBrief } from './asks.mjs'
import { applyAnswers } from './answers.mjs'
import { checkLiveRead, loadLiveRead } from './live.mjs'
import { unboundBrief, unboundValues } from './unbound.mjs'

const MAX_PASSES = 6

function findChain(node, id, chain = []) {
  if (node.id === id) return [...chain, node]
  for (const child of node.children ?? []) {
    const found = findChain(child, id, [...chain, node])
    if (found) return found
  }
  return null
}

export async function exportDesignHandoff({ client, fileKey, nodeId, designSystemExport, state = { pluginData: {}, sharedPluginData: {} }, screenshots = true, log = (_message) => {}, inspect = (host) => host, answers = null, liveRead = null }) {
  checkLiveRead(liveRead, { fileKey, nodeId })
  log('Reading ' + nodeId + ' from Figma')
  const file = await client.get('files/' + fileKey, { ids: nodeId, geometry: 'paths' })
  // One Design System Handoff export per file whose variables the node uses: this file's, and any library's.
  const designSystem = loadDesignSystem(designSystemExport, { fileName: file.name })
  const live = loadLiveRead(liveRead)
  const chain = findChain(file.document, nodeId)
  if (!chain) throw new Error('node ' + nodeId + ' is not in this file (check the link, and that the layer still exists)')
  const target = chain[chain.length - 1]
  const page = chain.find((node) => node.type === 'CANVAS')
  // The file read returns only the path down to the node; the parent's full child list gives its position.
  const parent = chain[chain.length - 2]
  const parentFull = (await client.nodes([parent.id], { depth: 1 }))[parent.id]?.document
  // Keep just that path: the same read also returns the main components the node uses, but with each
  // component set cut down to the variants in use and its property definitions derived from that cut
  // (Overlay, Cell: options 2/5/6/12, default 2, where the set has 1–12, default 1). Those are read whole, by id.
  const path = chain.map((node, index) => ({ ...node, children: index === chain.length - 1 ? node.children : node === parent && parentFull?.children ? parentFull.children.map((child) => (child.id === target.id ? target : child)) : [chain[index + 1]] }))
  for (let index = 0; index < path.length - 1; index += 1) path[index].children = path[index].children.map((child) => (child.id === chain[index + 1].id ? path[index + 1] : child))

  const maps = { components: { ...file.components }, componentSets: { ...file.componentSets }, styles: { ...file.styles } }
  const styleIdForKey = (key) => 'S:' + key + ','
  const restStyle = (id) => {
    const key = /^S:([^,]+),/.exec(id)?.[1]
    const meta = key && Object.values(maps.styles).find((style) => style.key === key)
    return meta ? { id, key, name: meta.name, type: meta.styleType, description: meta.description ?? '', remote: !!meta.remote } : null
  }
  const libraries = await resolveLibraries({ client, maps })
  const images = new Map() // `${id}@${scale}` → bytes, or an Error when Figma could not render it
  const stale = new Set() // layers whose annotation label differs between the live read and REST
  const namesDiffer = new Set() // layers whose property or bound-variable names differ between the live read and REST
  const namesMatch = (id, order, names) => {
    if (!order || !names) return order
    if (order.length === names.length && order.every((name) => names.includes(name))) return order
    namesDiffer.add(id)
    return null
  }
  let misses = new Set()
  let imageRequests = new Set()
  const scene = createScene({
    fileKey, maps, styleIdForKey,
    textStyle: (id) => (id ? designSystem.style(id) : null),
    remoteSetDefinitions: (setId) => libraries.setDefinitions.get(setId) ?? {},
    strokeCapMixed: live.strokeCapMixed,
    sectionRadius: live.sectionRadius,
    // REST lists the names unordered; the live read the order. Different names, not a different order, mean the layer changed.
    propertyOrder: (id, names) => namesMatch(id, live.propertyOrder(id), names),
    boundVariableOrder: (id, names) => namesMatch(id, live.boundVariableOrder(id), names),
    annotations: (id, rest) => { const read = live.annotations(id, rest); if (read.stale) stale.add(id); return read.annotations },
    miss: (id) => misses.add(id),
    exportImage: async (id, scale) => {
      const key = id + '@' + scale
      if (!images.has(key)) { imageRequests.add(key); return new Uint8Array(0) }
      const image = images.get(key)
      if (image instanceof Error) throw image
      return image
    },
  })
  scene.load(path[0], null)

  for (let pass = 1; pass <= MAX_PASSES; pass += 1) {
    misses = new Set()
    imageRequests = new Set()
    const runState = structuredClone(state)
    // `inspect` lets a test watch every read the plugin makes through the stand-in.
    const result = await runPlugin((onMessage) => inspect(createFigmaHost({
      fileKey, fileName: file.name, pageCount: chain[0].children.length, page: { id: page.id, name: page.name },
      selection: [scene.get(nodeId)], scene, designSystem, live, restStyle, state: runState, onMessage,
    })))
    if (misses.size === 0 && (imageRequests.size === 0 || !screenshots)) {
      log('Checking styles, libraries and the design system export')
      const exported = JSON.parse(result.json)
      // The link run's own notes are not part of the brief; they come back as a file to write beside it.
      const linkRun = await collectLinkRun({ client, fileKey, fileVersion: file.version, liveReadAt: liveRead.readAt, fileLastModified: file.lastModified, maps, exported, designSystem, libraries, stale, namesDiffer })
      // With no export, only a layer that binds no variables can be built from its link and the project's code.
      const unexported = linkRun.findings.filter((finding) => finding.code === 'VARIABLE_NOT_IN_DS_EXPORTS')
      if (designSystem.exports().length === 0 && unexported.length) throw new Error('--ds is required: this layer binds ' + unexported.length + ' variables, and their names and values come from the Design System Handoff export (.zip or .json) of each file that owns them')
      const unbound = unboundValues({ warnings: result.warnings, layerTree: exported.layerTree, target })
      // The sets the block's instances come from, read whole above; their variants hold the prototype.
      const sets = exported.componentIndex.map((component) => scene.restNode(component.id)).filter((node) => node?.type === 'COMPONENT_SET')
      // Asks never stop an export (decision 2026-10-30-export-asks-never-block): a check that fails is one line.
      let asks = [], notChecked = null
      try { asks = collectAsks({ exported, sets, designSystemExports: [designSystemExport].flat() }) } catch (error) { notChecked = error.message }
      // Each ask's status from the answers ledger (none given: assumed or open).
      const applied = applyAnswers(asks, answers)
      asks = applied.asks
      const linkRunFile = { schema: 'design-handoff-link-run', schemaVersion: 1, brief: { contentHash: exported.contentHash }, linkRun, unboundValues: unbound }
      const linkRunMarkdown = '# Link-run notes\n\n_Written by design-handoff-script beside `' + result.fileName + '.md`; the brief itself is exactly the plugin\'s. Tied to it by content hash `' + exported.contentHash + '`._\n' + linkRunBrief(linkRun) + unboundBrief(unbound) + specsBesideBrief(live.specsNamingLayer()) + asksBrief(asks, fileKey, notChecked, applied.closed)
      return { ...result, json: JSON.stringify(exported, null, 2), markdown: result.markdown, linkRun, linkRunFile, linkRunMarkdown, asks, asksClosed: applied.closed, asksNotChecked: notChecked, state: runState, fileVersion: file.version, passes: pass }
    }
    if (misses.size > 0) {
      log('Reading ' + misses.size + ' referenced node(s)')
      const entries = await client.nodes([...misses], { depth: 1 })
      for (const id of misses) {
        const entry = entries[id]
        if (!entry) { scene.markAbsent(id); continue }
        Object.assign(maps.components, entry.components)
        Object.assign(maps.componentSets, entry.componentSets)
        Object.assign(maps.styles, entry.styles)
        scene.load(entry.document, maps.components[id]?.componentSetId ?? null)
      }
    }
    if (screenshots && imageRequests.size > 0) await fetchImages(client, fileKey, imageRequests, images, log)
  }
  throw new Error('the export kept asking for new nodes after ' + MAX_PASSES + ' passes')
}

async function fetchImages(client, fileKey, requests, images, log) {
  const byScale = new Map()
  for (const key of requests) {
    const at = key.lastIndexOf('@')
    const scale = key.slice(at + 1)
    byScale.set(scale, [...(byScale.get(scale) ?? []), key.slice(0, at)])
  }
  for (const [scale, ids] of byScale) {
    log('Rendering ' + ids.length + ' screenshot(s) at ' + scale + 'x')
    const urls = await client.images(ids, { scale, format: 'png' })
    for (const id of ids) {
      const url = urls?.[id]
      images.set(id + '@' + scale, url ? await client.download(url) : new Error('Figma did not render this node at ' + scale + 'x'))
    }
  }
}
