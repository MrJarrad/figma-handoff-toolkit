// Components, component sets and styles from other files: find each one's library by key (REST
// /components, /component_sets and /styles answer with its file), name the library, and read a
// library set's property definitions so instances of it get the plugin's overridden flags. One
// that cannot be found is a missing library: its file is gone, unpublished, or not shared with
// this token (Figma shows such layers as "missing library", e.g. after pasting from another file).
// REST has no list of the libraries a file has enabled, so libraries come from what is used.

const REASON = 'not published in any library this token can read'

// Not found or not shared with this token; any other failure (a server error, rate-limit retries spent) is thrown.
const notReadable = (error) => { if (/^(403|404) /.test(error.message)) return null; throw error }

async function lookUp(client, kind, key) {
  try { return (await client.get(kind + '/' + key)).meta } catch (error) { return notReadable(error) }
}

export async function resolveLibraries({ client, maps }) {
  const wanted = [
    ...Object.entries(maps.components).filter(([, meta]) => meta.remote).map(([id, meta]) => ({ kind: 'component', endpoint: 'components', id, meta })),
    ...Object.entries(maps.componentSets).filter(([, meta]) => meta.remote).map(([id, meta]) => ({ kind: 'componentSet', endpoint: 'component_sets', id, meta })),
    ...Object.entries(maps.styles).filter(([, meta]) => meta.remote).map(([id, meta]) => ({ kind: 'style', endpoint: 'styles', id, meta })),
  ]
  const byFile = new Map()
  const missing = []
  const setNodes = new Map() // library file → [{ localSetId, nodeId }]
  for (const item of wanted) {
    const found = await lookUp(client, item.endpoint, item.meta.key)
    if (!found) { missing.push({ kind: item.kind, key: item.meta.key, name: item.meta.name, reason: REASON }); continue }
    const library = byFile.get(found.file_key) ?? { fileKey: found.file_key, name: null, label: null, components: [], componentSets: [], styles: [] }
    byFile.set(found.file_key, library)
    library[item.kind === 'component' ? 'components' : item.kind === 'componentSet' ? 'componentSets' : 'styles'].push({ key: item.meta.key, name: item.meta.name })
    if (item.kind === 'componentSet') setNodes.set(found.file_key, [...(setNodes.get(found.file_key) ?? []), { localSetId: item.id, nodeId: found.node_id }])
  }

  const setDefinitions = new Map()
  for (const library of byFile.values()) {
    try { library.name = (await client.get('files/' + library.fileKey, { depth: 1 })).name } catch (error) { library.name = notReadable(error) }
    // A library whose file cannot be opened is named by what is used from it (five names at most).
    const used = [...library.components, ...library.componentSets, ...library.styles].map((item) => item.name)
    library.label = library.name ?? 'the library of ' + used.slice(0, 5).join(', ') + (used.length > 5 ? ' and ' + (used.length - 5) + ' more' : '')
    const sets = setNodes.get(library.fileKey) ?? []
    if (!sets.length) continue
    try {
      const nodes = await client.nodes(sets.map((set) => set.nodeId), { depth: 1 }, library.fileKey)
      for (const set of sets) { const definitions = nodes[set.nodeId]?.document?.componentPropertyDefinitions; if (definitions) setDefinitions.set(set.localSetId, definitions) }
    } catch (error) { notReadable(error) /* not readable with this token: instances keep no overridden flags */ }
  }
  return { libraries: [...byFile.values()], missing, setDefinitions }
}
