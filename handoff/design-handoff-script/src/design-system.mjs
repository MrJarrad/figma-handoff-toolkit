// Design System Handoff exports, read back as the plugin API's variables, collections and styles.
// REST cannot read variables on this plan (Enterprise only), so these exports are the script's
// design system: the plugin exports it, the script joins nodes to it by id and key.
//
// One export is this file's own design system (its local collections, companion record and
// fingerprint). Others are libraries: a library variable bound in this file has an id carrying its
// key (VariableID:<key>/<id>), so it is found in its library's export by key. Not yet seen on a real
// multi-file setup (the 29 Oct files use no library), so that id form is the one Figma documents.

// The export writes colours as #RRGGBBAA; the plugin API holds 0–1 channels.
function colour(hex) {
  const byte = (index) => Number.parseInt(hex.slice(index, index + 2), 16) / 255
  return { r: byte(1), g: byte(3), b: byte(5), a: byte(7) }
}
const isHexColour = (value) => typeof value === 'string' && /^#[0-9A-Fa-f]{8}$/.test(value)
const keyOf = (id, prefix) => (typeof id === 'string' && id.startsWith(prefix) && id.includes('/') ? id.slice(prefix.length, id.indexOf('/')) : null)

function readExport(exported) {
  const collections = new Map()
  const variables = new Map()
  for (const source of exported.collections) {
    collections.set(source.id, {
      id: source.id, key: source.key, name: source.name, remote: !!source.remote, hiddenFromPublishing: !!source.hiddenFromPublishing,
      isExtension: !!source.isExtension, defaultModeId: source.defaultModeId,
      modes: source.modes.map((mode) => ({ modeId: mode.id, name: mode.name })),
      variableIds: source.variables.map((variable) => variable.id),
    })
    for (const variable of source.variables) {
      variables.set(variable.id, {
        id: variable.id, key: variable.key, name: variable.name, description: variable.description ?? '',
        resolvedType: variable.type, scopes: [...variable.scopes], variableCollectionId: source.id,
        remote: !!variable.remote, hiddenFromPublishing: !!variable.hiddenFromPublishing,
        // The export also lists derived names; the plugin API's codeSyntax holds only manual ones.
        codeSyntax: Object.fromEntries(Object.entries(variable.codeSyntax ?? {}).filter(([, name]) => name.source === 'manual').map(([platform, name]) => [platform, name.value])),
        valuesByMode: Object.fromEntries(variable.modes.map((mode) => [mode.modeId, variable.type === 'COLOR' && isHexColour(mode.raw) ? colour(mode.raw) : mode.raw])),
      })
    }
  }
  return { exported, collections, variables }
}

// A library's variable or collection as this file sees it: ids in the key form, aliases to the
// library's own variables rewritten the same way so they resolve through the library too.
const remoteVariableId = (library, local) => { const target = library.variables.get(local); return target ? 'VariableID:' + target.key + '/' + local.slice('VariableID:'.length) : local }
const remoteCollectionId = (collection) => 'VariableCollectionId:' + collection.key + '/' + collection.id.slice('VariableCollectionId:'.length)
function asRemote(library, variable) {
  const valuesByMode = Object.fromEntries(Object.entries(variable.valuesByMode).map(([mode, value]) => [mode, value && value.type === 'VARIABLE_ALIAS' ? { ...value, id: remoteVariableId(library, value.id) } : value]))
  return { ...variable, id: remoteVariableId(library, variable.id), remote: true, variableCollectionId: remoteCollectionId(library.collections.get(variable.variableCollectionId)), valuesByMode }
}

export function loadDesignSystem(exports, { fileName = null } = {}) {
  const all = (Array.isArray(exports) ? exports : [exports]).map(readExport)
  // No export: a layer that binds no variables runs from its link alone; this is the empty design system.
  const local = all.find((entry) => entry.exported.documentName === fileName) ?? all[0] ?? null
  const libraries = all.filter((entry) => entry !== local)
  const libraryVariables = new Map() // key → { library, variable }
  const libraryCollections = new Map() // key → { library, collection }
  for (const library of libraries) {
    for (const variable of library.variables.values()) libraryVariables.set(variable.key, { library, variable })
    for (const collection of library.collections.values()) libraryCollections.set(collection.key, { library, collection })
  }

  const stylesByKey = new Map()
  for (const entry of [...libraries, local].filter(Boolean)) for (const type of ['PAINT', 'TEXT', 'EFFECT', 'GRID']) for (const source of entry.exported.styles[type] ?? []) {
    stylesByKey.set(source.key, { id: source.id, key: source.key, name: source.name, type, description: source.description ?? '', remote: entry !== local || !!source.remote, properties: source.properties })
  }

  const exported = local?.exported ?? null
  // The export's own annotations and mixedStrokeCaps (v19) are not read: what belongs to the layer
  // comes from the live read of it (live.mjs, decision 2026-11-02-link-handoff-parity).
  // The record Design System Handoff writes to the file (sharedPluginData designhandoff/designSystemLatest).
  const companionRecord = () => exported && ({
    schema: exported.schema, schemaVersion: exported.schemaVersion, contract: exported.artifact.contract, lane: exported.artifact.lane,
    artifactFilename: exported.artifactFilename, contentHash: exported.contentHash, designSystemStateHash: exported.fingerprint.designSystemStateHash,
    fingerprintPolicyVersion: exported.fingerprint.policy.version, namingPolicyVersion: exported.policies.naming.version, unitsPolicyVersion: exported.policies.units.version,
    typeRampPolicyVersion: exported.policies.typeRamp.version, modePolicyVersion: exported.policies.mode.version, responsivePolicyVersion: exported.policies.responsive.version,
    modeMappings: exported.collections.map((collection) => ({ collectionIdentity: collection.key || collection.id, collectionName: collection.name, mappings: collection.modeMapping })),
    breakpoints: exported.breakpoints, figma: exported.figma, counts: exported.counts, generatedAt: exported.generatedAt,
    companionExpectedLastKnownContentHash: exported.compatibility.companion.expectedLastKnownContentHash,
  })

  function variable(id) {
    if (local?.variables.has(id)) return local.variables.get(id)
    const found = libraryVariables.get(keyOf(id, 'VariableID:'))
    return found ? { ...asRemote(found.library, found.variable), id } : null
  }
  function collection(id) {
    if (local?.collections.has(id)) return local.collections.get(id)
    const found = libraryCollections.get(keyOf(id, 'VariableCollectionId:'))
    if (!found) return null
    return { ...found.collection, id, remote: true, variableIds: found.collection.variableIds.map((variableId) => remoteVariableId(found.library, variableId)) }
  }

  return {
    variable,
    collection,
    collections: () => [...(local?.collections.values() ?? [])],
    style: (id) => stylesByKey.get(/^S:([^,]+),/.exec(id)?.[1]) ?? null,
    styleByKey: (key) => stylesByKey.get(key) ?? null,
    companionRecord,
    fingerprint: () => exported && ({ designSystemStateHash: exported.fingerprint.designSystemStateHash, counts: { ...exported.counts } }),
    // The exports given, and which one a bound variable resolves from (null: none of them).
    exports: () => all.map((entry) => ({ documentName: entry.exported.documentName, artifactFilename: entry.exported.artifactFilename, generatedAt: entry.exported.generatedAt, contentHash: entry.exported.contentHash, local: entry === local })),
    variableSource: (id) => (local?.variables.has(id) ? local.exported.documentName : libraryVariables.get(keyOf(id, 'VariableID:'))?.library.exported.documentName ?? null),
  }
}
