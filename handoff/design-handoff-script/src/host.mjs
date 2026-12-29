// The `figma` global the plugin's export code runs against: a scene of REST nodes, the design
// system from the Design System Handoff export, and plugin data kept in a local state file
// (REST cannot write to a Figma file, so the change-tracking baseline lives on disk).
import { MIXED } from './scene.mjs'

const NAMESPACE = 'designhandoff'

export function createFigmaHost({ fileKey, fileName, pageCount, page, selection, scene, designSystem, live, restStyle, state, onMessage }) {
  const pluginData = state.pluginData
  const shared = state.sharedPluginData
  const ui = { onmessage: null, postMessage: (message) => onMessage(message), resize() {} }
  return {
    mixed: MIXED,
    fileKey,
    root: {
      name: fileName,
      children: { length: pageCount },
      getPluginData: (key) => pluginData[key] ?? '',
      setPluginData: (key, value) => { if (value === '') delete pluginData[key]; else pluginData[key] = value },
      // The companion record is the one Design System Handoff writes; here it comes from its export.
      getSharedPluginData: (namespace, key) => (namespace === NAMESPACE && key === 'designSystemLatest' ? (designSystem.companionRecord() ? JSON.stringify(designSystem.companionRecord()) : '') : shared[namespace]?.[key] ?? ''),
      setSharedPluginData: (namespace, key, value) => { (shared[namespace] ??= {})[key] = value },
      setRelaunchData() {},
    },
    currentPage: {
      id: page.id, name: page.name, selection,
      // Dev Mode measurements, from the live read of the layer (REST cannot read them).
      getMeasurementsForNode: (node) => live.measurements(node.id).map((m) => ({ ...m, start: { node: scene.get(m.start.nodeId), side: m.start.side }, end: { node: scene.get(m.end.nodeId), side: m.end.side } })).filter((m) => m.start.node && m.end.node),
    },
    variables: {
      getLocalVariableCollectionsAsync: async () => designSystem.collections(),
      getVariableByIdAsync: async (id) => designSystem.variable(id),
      getVariableCollectionByIdAsync: async (id) => designSystem.collection(id),
    },
    // The fingerprint seam in computeDesignSystemFingerprint (design-handoff/src/code.ts).
    // None with no export: the plugin's own hash of the (empty) local design system.
    designSystemFingerprint: designSystem.fingerprint() ?? undefined,
    getStyleByIdAsync: async (id) => designSystem.style(id) ?? restStyle(id),
    getLocalPaintStylesAsync: async () => [], getLocalTextStylesAsync: async () => [], getLocalEffectStylesAsync: async () => [], getLocalGridStylesAsync: async () => [],
    // REST has no annotation categories; they come from the live read of the layer.
    annotations: { getAnnotationCategoriesAsync: async () => live.annotationCategories() },
    getNodeByIdAsync: async (id) => scene.get(id),
    // Figma's spec reader is not in a plugin's runtime; the live read (use_figma) carries the text of the specs
    // inside the layer, and this hands it back through the reader the plugin's code looks for.
    spec: live.hasSpecReader() ? {
      getContent: async ({ specNodeId }) => {
        const spec = live.spec(specNodeId)
        if (!spec || spec.where !== 'inside') throw new Error('spec ' + specNodeId + ' is not in the live read')
        return { specNodeId, markdown: spec.markdown, offset: 0, linesReturned: spec.markdown.split('\n').length, hasMore: false }
      },
    } : undefined,
    ui,
    showUI() {}, on() {}, setCurrentPageAsync: async () => {}, viewport: { scrollAndZoomIntoView() {} },
  }
}
