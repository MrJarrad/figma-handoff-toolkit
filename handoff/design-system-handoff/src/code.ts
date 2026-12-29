type UiMessage = { type: 'scan'; runId: number } | { type: 'resize'; height: number }
type PublishState = PublishStatus | 'UNKNOWN'
type Consumer = { nodeId: string; nodeName: string; pageId: string; pageName: string; occurrenceCount: number }
type AliasStep = { variableId: string; variableKey: string; variableName: string; collectionId: string; collectionKey: string; collectionName: string; variableType: VariableResolvedDataType; scopes: VariableScope[]; modeId: string; modeName: string; remote: boolean }
type AliasResolution = {
  rawAlias: VariableAlias
  chain: AliasStep[]
  terminalValue: unknown
  resolutionContext: { collectionId: string; collectionName: string; modeId: string; modeName: string; source: 'requested' | 'default' }[]
  status: 'resolved' | 'broken' | 'cycle' | 'missing-mode-value'
}
type ComposeColorExpression = { type: 'VARIABLE_EXPRESSION'; expressionFunction: 'COMPOSE_COLOR'; expressionArguments: [VariableAlias, VariableAlias] }
type ComposeColorPair = { color: VariableAlias; opacity: VariableAlias }
type ComposeColorLike = ComposeColorExpression | ComposeColorPair
type CodeName = { value: string; source: 'manual' | 'derived' }
type ScaleNormalization = { status: 'resolved' | 'ambiguous'; sourceScale: 'fraction-0-1' | 'percent-0-100' | null; conversionStrategy: 'identity' | 'divide-by-100' | null }
type InheritedFrom = { variableId: string; variableKey: string; variableName: string; collectionId: string; collectionKey: string; collectionName: string; resolutionStatus: AliasResolution['status'] }
type UnitHint = { storedUnit: 'raw-number' | null; sourceUnit: 'px' | 'raw-number' | null; buildUnit: 'px' | 'rem' | 'unitless' | 'em' | '%' | null; conversionStrategy: 'identity' | 'divide-by-root-font-size' | 'divide-by-associated-font-size' | 'divide-by-100' | null; rootFontSizePx?: number; convertedValue?: number; rawValue?: number; sourceScale?: ScaleNormalization['sourceScale']; normalizedValue?: number; normalizedFraction?: number; percentageValue?: number; normalizationStatus?: ScaleNormalization['status']; inheritedFrom?: InheritedFrom; confidence: 'high' | 'medium' | 'low' | 'none'; source: 'scope' | 'type' | 'name' | 'context' | 'inherited' | 'unresolved'; policy: string }
type ResponsiveSample = { modeId: string; modeName: string; family: ModeMapping['family']; widthPx: number | null; heightPx: number | null; layoutVariant: NonNullable<ModeMapping['layoutVariant']>; rawPx: number | null; buildRem: number | null }
type ResponsiveRule = { layoutVariant: ResponsiveSample['layoutVariant']; strategy: 'fluid-clamp' | 'mode-stepped' | 'fixed' | 'sample-only' | 'unresolved' | 'viewport-width' | 'viewport-height'; samples: ResponsiveSample[]; minRem?: number; maxRem?: number; viewportFraction?: number; preferred?: { slopeRemPerPx: number; interceptRem: number; expression: string }; css?: string; anchors?: { min: ResponsiveSample; max: ResponsiveSample }; fit?: { maxErrorRem: number; toleranceRem: number } }
type BuildCell = { status: 'resolved' | 'unresolved'; raw: unknown; value?: number; unit?: NonNullable<UnitHint['buildUnit']>; css?: string; literal?: string; conversionStrategy?: NonNullable<UnitHint['conversionStrategy']> | 'variable-reference' | 'compose-color'; sourceScale?: NonNullable<UnitHint['sourceScale']>; confidence: UnitHint['confidence']; source: UnitHint['source'] | 'expression'; aliasTerminal?: InheritedFrom }
type ExportModeValue = { modeId: string; modeName: string; parentModeId?: string; raw: unknown; alias?: AliasResolution; unitHint: UnitHint; build: BuildCell; effective: boolean; inherited: boolean; overridden: boolean }
type VariableUsage = {
  variableId: string
  variableName: string
  directBindingOccurrences: number
  directBindingUniqueConsumerNodes: number
  directBindingPageCount: number
  dependencyReferences: number
  styleDefinitionBindings: number
  styleMediatedUniqueConsumerNodes: number
  styleMediatedPageCount: number
  topConsumers: Consumer[]
}
type ExportVariable = {
  id: string; key: string; name: string; group: string[]; leafName: string; type: VariableResolvedDataType; description: string; scopes: VariableScope[]
  hiddenFromPublishing: boolean; effectivelyHiddenFromPublishing: boolean; remote: boolean; publishStatus: PublishState
  codeSyntax: { WEB: CodeName; ANDROID: CodeName; iOS: CodeName }; unitHint: UnitHint; modes: ExportModeValue[]; differsAcrossModes: boolean; responsiveBehavior?: { policyVersion: string; rules: ResponsiveRule[] }; fontWeightNumeric?: { numeric: number; confidence: 'high' | 'medium' | 'low'; sourceStyleName: string; css: string; cssProperty: 'font-weight'; unresolved?: boolean }; usage: VariableUsage
}
type VariableGroupSummary = { name: string; path: string[]; ungrouped: boolean; directVariableCount: number; totalDescendantVariableCount: number; variableTypes: VariableResolvedDataType[]; children: VariableGroupSummary[] }
type ModeMapping = { modeId: string; modeName: string; order: number; family: 'sm' | 'md' | 'lg' | 'xl' | 'mobile' | 'tablet' | 'desktop' | 'wide' | null; widthPx: number | null; heightPx: number | null; layoutVariant: 'flush' | 'sidebar-main' | 'sidebar-main-flush' | 'default' | null; isResponsiveLayout: boolean; isTheme: boolean; theme: string | null; source: 'device-width-variable' | 'explicit-name' | 'semantic-name' | 'theme-name' | 'unresolved'; confidence: 'high' | 'medium' | 'low' | 'none' }
type ExportCollection = {
  id: string; key: string; name: string; modes: { id: string; name: string; parentModeId?: string }[]; defaultModeId: string
  hiddenFromPublishing: boolean; remote: boolean; publishStatus: PublishState; isExtension: boolean; parentVariableCollectionId?: string; rootVariableCollectionId?: string
  modeMapping: ModeMapping[]; groups: VariableGroupSummary[]; variables: ExportVariable[]
}
type RawStyleProperty = { path: string; classification: 'variable-bound' | 'raw'; variableId?: string; value?: unknown }
type ExportStyle = {
  id: string; key: string; name: string; group: string[]; leafName: string; description: string; descriptionMarkdown: string; remote: boolean; publishStatus: PublishState
  properties: unknown; typeRamp?: Record<string, unknown>; cssClass?: Record<string, unknown>; codeSyntax: { className: string }; fontStack?: string[]; fontStackCss?: string; inheritance?: { basedOn: string; diff: Record<string, { from: unknown; to: unknown }> }; rawStyleProperties: RawStyleProperty[]; consumerCount: number; consumerPageCount: number; topConsumers: Consumer[]
}
type StyleGroupSummary = { name: string; path: string[]; ungrouped: boolean; directStyleCount: number; totalDescendantStyleCount: number; children: StyleGroupSummary[] }
type StyleTypeSummary = { type: StyleType; styleCount: number; groups: StyleGroupSummary[] }
type MutableUsage = { directOccurrences: number; directNodes: Map<string, Consumer>; dependencies: number; styleBindings: number; styleNodes: Map<string, Consumer> }
type SnapshotItem = { identity: string; id: string; key: string; name: string; collectionName?: string; valueSignature: string; aliasSignature: string; descriptionSignature?: string; responsiveStrategySig?: string; derivedCodeNames?: { WEB: string; ANDROID: string; iOS: string } }
type DiffItem = { identity: string; key?: string; id: string; name: string; previousName?: string }
type ChangedItem = DiffItem & { before: string; after: string }
type PolicyChange = { field: string; before: string; after: string }
type StrategyChange = { identity: string; name: string; before: string; after: string }
type DescriptionChange = { identity: string; name: string; before: string; after: string }
type SnapshotChanges = {
  baseline: { available: boolean; generatedAt: string | null; designSystemStateHash: string | null }
  variables: { added: DiffItem[]; removed: DiffItem[]; renamed: DiffItem[]; codeNameChanged: (DiffItem & { class: 'NAME-CHANGED'; before: { WEB: string; ANDROID: string; iOS: string }; after: { WEB: string; ANDROID: string; iOS: string } })[]; valueChanged: ChangedItem[]; aliasRetargeted: ChangedItem[] }
  styles: { added: DiffItem[]; removed: DiffItem[]; renamed: DiffItem[]; codeNameChanged: (DiffItem & { class: 'NAME-CHANGED'; before: { WEB: string; ANDROID: string; iOS: string }; after: { WEB: string; ANDROID: string; iOS: string } })[]; valueChanged: ChangedItem[]; aliasRetargeted: ChangedItem[] }
  policyChanges: PolicyChange[]
  strategyChanged: StrategyChange[]
  descriptionChanges: DescriptionChange[]
  summary: { added: number; removed: number; renamed: number; codeNameChanged: number; valueChanged: number; aliasRetargeted: number; policyChanged: number; strategyChanged: number; descriptionChanged: number; schemaVersion?: number; schemaChangeNote?: string }
}
type CompactModeMetadata = { collectionIdentity: string; collectionName: string; mappings: ModeMapping[] }
type DiffSnapshot = { version: 1 | 2 | 3; generatedAt: string; designSystemStateHash: string; namingPolicyVersion?: string; unitsPolicyVersion?: string; modePolicyVersion: string; responsivePolicyVersion?: string; typeRampPolicyVersion?: string; modeMappings: CompactModeMetadata[]; variables: SnapshotItem[]; styles: SnapshotItem[] }

const PLUGIN_NAME = 'Design system handoff'
const TOOL_ID = 'b363c2e7-ed4d-4d76-bee7-c1b3d871fb5b'
const SHARED_NAMESPACE = 'designhandoff'
const EXPORT_SCHEMA_VERSION = 17
const EXPORT_SCHEMA_VERSION_WITH_SPECS = 18
const EXPORT_SCHEMA_VERSION_WITH_ANNOTATIONS = 19
const EXPORT_SCHEMA_VERSION_WITH_COMPONENTS = 20
const COMPONENTS_SCHEMA_CHANGE_NOTE = 'Adds components[]: every component and component set this file defines, once each (variants are not listed), with id, name, kind (set or component), page and property definitions, so the component profile can report N of a known total. Library components this file only places are not listed. Present only when the file defines at least one; counts.components says how many. In contentHash, not in designSystemStateHash.'
const ANNOTATIONS_SCHEMA_CHANGE_NOTE = 'Adds what the REST API cannot read, by node id, for the link-run Design handoff script: annotations ({ categories: [{ id, label, color }], nodes: { [nodeId]: [{ label, labelMarkdown, categoryId, properties: [{ type }] }] } }; REST gives the label only) and mixedStrokeCaps[] (ids of nodes whose strokeCap is figma.mixed; REST gives one cap per node). Each present only when the file has them; specs[] and builtReference[] as in v18 when the file has them.'
const SPECS_SCHEMA_CHANGE_NOTE = 'Adds specs[] ({ id, name, markdown | null, markdownUnavailable? }, from figma.spec.getContent; markdownUnavailable is "api-absent" or "error: <message>" when markdown is null) and builtReference[] ({ id, name, type }, nodes outside the known design node types, e.g. code layers). Present only when the file has them.'
const SCHEMA_CHANGE_NOTE = 'Validates exported style bindings and unresolved font-relative build cells, reports derived code-name changes on rename, and derives CSS class fallbacks from exported variable build cells.'
const NAMING_POLICY_VERSION = '3'
const UNITS_POLICY_VERSION = '6'
const TYPE_RAMP_POLICY_VERSION = '3'
const RESPONSIVE_POLICY_VERSION = '4'
const FIT_TOLERANCE_REM = 0.125
const MODE_POLICY_VERSION = '3'
const FINGERPRINT_POLICY_VERSION = '1'
const SNAPSHOT_META_KEY = 'diffSnapshotMeta'
const SNAPSHOT_CHUNK_PREFIX = 'diffSnapshotChunk.'
const SNAPSHOT_CHUNK_SIZE = 8000
const CONTENT_HASH_EXCLUDED_KEYS = new Set(['contentHash', 'generatedAt', 'changes', 'exportVersion'])
let isExecuting = false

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
  rules: ['Opacity and explicit percentage semantics infer one scale from every concrete terminal value in their collection/group cohort.', 'Every classified FLOAT mode emits a deterministic build cell; unresolved cells fabricate no value.', 'Effect blur radii remain px and integral grid column counts remain unitless.', 'Aliases inherit terminal variable type, scopes, name, collection, and cohort semantics.', 'Font size and dimensions use rem at a 16px root; contextual pixel line height and letter spacing use unitless and em ratios.', 'Letter-spacing and line-height variables resolve their associated font-size divisor from sibling variables: same-step size/<n> for primitives; text/<fam>/font-size-<step> for layout collections. The divisor is never invented; unresolvable associations emit status:unresolved.', 'Breakpoints remain px in unitHint. Device dimensions that are viewport fractions carry a viewport-width or viewport-height responsive rule; consumers emit vw/dvh. Fractions are derived from value ÷ designer-designated reference variable, not from names.'],
}
const typeRampPolicy = { version: TYPE_RAMP_POLICY_VERSION, statement: 'Text styles preserve exact Figma values and variable binding provenance while exposing build-ready CSS properties: font-size (rem), line-height (unitless), letter-spacing (em), font-weight (numeric from style name), and font-family. Each build field carries cssProperty, css, and buildReady:true so generators emit one class per text style with no hand-typing. STRING weight/* variables also carry fontWeightNumeric with the CSS-usable numeric value.' }
const responsivePolicy = { version: RESPONSIVE_POLICY_VERSION, rootFontSizePx: 16, fitToleranceRem: FIT_TOLERANCE_REM, statement: 'Figma mode values remain source samples. Viewport fractions are derived from value ÷ designer-designated reference variable; only variables in a reference-variable group or with a screen-percentage description are eligible. Fractions snap to the nearest whole percent within 0.005. The preferred vw coefficient is slopeRemPerPx × rootFontSizePx × 100 (1 vw = viewport/100 px; slope is rem/px so ×16 converts to rem-per-vw-unit, then ×100 for the CSS multiplier). A fluid-clamp fit is valid only if: (1) every sample is within tolerance of the fitted line, AND (2) a round-trip self-check evaluating the emitted CSS expression at each sample width (root 16 px) reproduces rawPx within tolerance. Any miss beyond tolerance downgrades the rule to mode-stepped and emits a FLUID_CSS_MISMATCH validation finding. Variables with only 2 distinct values across 3+ samples are inherently step functions and classified mode-stepped before fitting. Affected variables are listed in changes.strategyChanged.' }
const expressionsPolicy = { version: '1', statement: 'Supported variable expressions are resolved into developer-ready build cells while the raw expression remains auditable.', supportedFunctions: ['COMPOSE_COLOR'], COMPOSE_COLOR: { arguments: ['COLOR variable alias', 'FLOAT opacity variable alias'], css: 'Relative CSS color syntax retaining both variable references.', literal: 'Eight-digit hexadecimal fallback resolved for the active mode.' } }
const modePolicy = {
  version: MODE_POLICY_VERSION,
  ordering: 'Preserve Figma collection mode order and IDs exactly.',
  layoutCollection: 'For the local collection named layout, sm/md/lg/xl and their flush/sidebar-main variants are responsive layout variants, never themes. Widths come from the file device/width variable in the corresponding mode.',
  layoutVariants: { sm: 'default', md: 'default', lg: 'default', xl: 'default', 'sm-flush': 'flush', 'md-flush': 'flush', 'lg-flush': 'flush', 'xl-flush': 'flush', 'lg-sidebar-main': 'sidebar-main', 'lg-sidebar-main-flush': 'sidebar-main-flush' },
  dynamicWidths: 'Read numeric device/width values dynamically. If unavailable, retain the explicit semantic family and an unresolved null width rather than a stale hardcoded breakpoint.',
  colorCollection: 'Every mode in the local color collection is a theme. Theme identity is the normalized mode name, including light and dark.',
  genericCollections: 'Other collections only parse explicit numeric widths and whole-word mobile/tablet/desktop/wide families; unknown values remain null and no theme is invented.',
}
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
const contentHashPolicy = { version: '1', hashAlgorithm: 'SHA-256', encoding: 'UTF-8', serialization: 'The same canonical serializer as fingerprint.policy.', exclusions: ['Every object property named contentHash.', 'Every object property named generatedAt.', 'Every object property named changes.', 'Every object property named exportVersion.'], stability: 'Identical design-system state and policy inputs produce identical contentHash values across successive exports regardless of baseline or run count.' }

function pathParts(name: string): { group: string[]; leafName: string } {
  const parts = name.split('/').map((part) => part.trim()).filter(Boolean)
  return { group: parts.slice(0, -1), leafName: parts[parts.length - 1] ?? name }
}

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
function inferScale(values: readonly number[]): ScaleNormalization {
  if (!values.length || values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) return { status: 'ambiguous', sourceScale: null, conversionStrategy: null }
  return values.every((value) => value <= 1) ? { status: 'resolved', sourceScale: 'fraction-0-1', conversionStrategy: 'identity' } : { status: 'resolved', sourceScale: 'percent-0-100', conversionStrategy: 'divide-by-100' }
}
function inferUnitHint(type: string, scopes: readonly string[], name: string, rawValue?: number, associatedFontSizePx?: number, scale?: ScaleNormalization, inheritedFrom?: InheritedFrom): UnitHint {
  if (type !== 'FLOAT') return { storedUnit: null, sourceUnit: null, buildUnit: null, conversionStrategy: null, confidence: 'none', source: 'unresolved', policy: 'Units do not apply to this variable type.' }
  const terms = words(name); const has = (...values: string[]): boolean => values.some((value) => terms.includes(value)); const withValue = (value: number | undefined): { convertedValue?: number } => value === undefined || !Number.isFinite(value) ? {} : { convertedValue: rounded(value) }; const base = { storedUnit: 'raw-number' as const, ...(rawValue === undefined ? {} : { rawValue: rounded(rawValue) }), ...(inheritedFrom ? { inheritedFrom } : {}) }; const source = (fallback: UnitHint['source']): UnitHint['source'] => inheritedFrom ? 'inherited' : fallback
  if (scopes.includes('STROKE_FLOAT') || has('stroke', 'border', 'outline')) return { ...base, sourceUnit: 'px', buildUnit: 'px', conversionStrategy: 'identity', ...withValue(rawValue), confidence: scopes.includes('STROKE_FLOAT') ? 'high' : 'medium', source: source(scopes.includes('STROKE_FLOAT') ? 'scope' : 'name'), policy: 'Border and stroke widths remain px.' }
  if (scopes.includes('EFFECT_FLOAT') || (has('blur') && (has('radius') || terms.length <= 2))) return { ...base, sourceUnit: 'px', buildUnit: 'px', conversionStrategy: 'identity', ...withValue(rawValue), confidence: 'high', source: source(scopes.includes('EFFECT_FLOAT') ? 'scope' : 'name'), policy: 'Effect blur radius remains px.' }
  const columnCount = (has('grid') && has('columns')) || (has('column') && has('count')) || has('columncount')
  if (columnCount && (rawValue === undefined || Number.isInteger(rawValue))) return { ...base, sourceUnit: 'raw-number', buildUnit: 'unitless', conversionStrategy: 'identity', ...withValue(rawValue), confidence: 'high', source: source('name'), policy: 'Integral grid column counts are unitless.' }
  if (has('breakpoint', 'device', 'viewport', 'screen')) return { ...base, sourceUnit: 'px', buildUnit: 'px', conversionStrategy: 'identity', ...withValue(rawValue), confidence: 'high', source: 'name', policy: 'Breakpoints remain px. Device dimensions that are viewport fractions carry a responsive rule; consumers emit viewport units.' }
  if (scopes.includes('FONT_SIZE') || (has('font') && has('size'))) return { ...base, sourceUnit: 'px', buildUnit: 'rem', conversionStrategy: 'divide-by-root-font-size', rootFontSizePx: 16, ...withValue(rawValue === undefined ? undefined : rawValue / 16), confidence: scopes.includes('FONT_SIZE') ? 'high' : 'medium', source: scopes.includes('FONT_SIZE') ? 'scope' : 'name', policy: 'Font size is recommended in rem relative to the root font size.' }
  if ((has('line') && has('height')) || has('lineheight')) return { ...base, sourceUnit: 'px', buildUnit: 'unitless', conversionStrategy: 'divide-by-associated-font-size', ...withValue(rawValue === undefined || !associatedFontSizePx ? undefined : rawValue / associatedFontSizePx), confidence: associatedFontSizePx ? 'high' : 'medium', source: associatedFontSizePx ? 'context' : 'name', policy: 'Line height is unitless; conversion requires an associated font size.' }
  if ((has('letter') && has('spacing')) || has('letterspacing')) return { ...base, sourceUnit: 'px', buildUnit: 'em', conversionStrategy: 'divide-by-associated-font-size', ...withValue(rawValue === undefined || !associatedFontSizePx ? undefined : rawValue / associatedFontSizePx), confidence: associatedFontSizePx ? 'high' : 'medium', source: associatedFontSizePx ? 'context' : 'name', policy: 'Letter spacing is recommended in em; conversion requires an associated font size.' }
  const opacity = scopes.includes('OPACITY') || has('opacity', 'alpha')
  const percentage = has('percent', 'percentage', 'pct', 'proportion')
  if (opacity || percentage) { const normalization = scale ?? inferScale(rawValue === undefined ? [] : [rawValue]); const fraction = normalization.status === 'resolved' && rawValue !== undefined ? rounded(normalization.sourceScale === 'percent-0-100' ? rawValue / 100 : rawValue) : undefined; return { ...base, sourceUnit: 'raw-number', buildUnit: opacity ? 'unitless' : '%', conversionStrategy: normalization.conversionStrategy, sourceScale: normalization.sourceScale, normalizationStatus: normalization.status, ...(opacity && fraction !== undefined ? { normalizedValue: fraction, convertedValue: fraction } : {}), ...(!opacity && fraction !== undefined ? { normalizedFraction: fraction, percentageValue: rounded(fraction * 100), convertedValue: rounded(fraction * 100) } : {}), confidence: normalization.status === 'resolved' ? (scopes.includes('OPACITY') ? 'high' : 'medium') : 'none', source: source(normalization.status === 'resolved' ? scopes.includes('OPACITY') ? 'scope' : 'name' : 'unresolved'), policy: normalization.status === 'resolved' ? 'Scale inferred from all concrete terminal mode values.' : 'Scale is ambiguous; raw value is preserved without normalization.' } }
  const dimensionalScope = scopes.find((scope) => scope === 'WIDTH_HEIGHT' || scope === 'GAP' || scope === 'CORNER_RADIUS')
  if (dimensionalScope || has('spacing', 'space', 'gap', 'gutter', 'padding', 'margin', 'radius', 'width', 'height', 'size', 'dimension')) return { ...base, sourceUnit: 'px', buildUnit: 'rem', conversionStrategy: 'divide-by-root-font-size', rootFontSizePx: 16, ...withValue(rawValue === undefined ? undefined : rawValue / 16), confidence: dimensionalScope ? 'high' : 'medium', source: dimensionalScope ? 'scope' : 'name', policy: 'Spacing, gaps, dimensions, and radii are recommended in rem relative to the root font size.' }
  return { ...base, sourceUnit: 'raw-number', buildUnit: null, conversionStrategy: null, confidence: 'none', source: 'unresolved', policy: 'No deterministic build-unit signal.' }
}

function cohortFamily(name: string): string { const parts = name.split('/').map((part) => words(part).join('-')).filter(Boolean); return parts.length > 1 ? parts[0] : (parts[0]?.replace(/-?\d+$/, '') || 'ungrouped') }
function cohortKey(collection: { key: string; id: string }, name: string): string { return identity(collection) + ':' + cohortFamily(name) }
function buildCell(raw: unknown, hint: UnitHint): BuildCell {
  if (hint.buildUnit === null || hint.conversionStrategy === null || hint.convertedValue === undefined) return { status: 'unresolved', raw, confidence: hint.confidence, source: hint.source, ...(hint.inheritedFrom ? { aliasTerminal: hint.inheritedFrom } : {}) }
  const value = hint.convertedValue; const suffix = hint.buildUnit === 'unitless' ? '' : hint.buildUnit === '%' ? '%' : hint.buildUnit
  return { status: 'resolved', raw, value, unit: hint.buildUnit, css: String(value) + suffix, conversionStrategy: hint.conversionStrategy, ...(hint.sourceScale ? { sourceScale: hint.sourceScale } : {}), confidence: hint.confidence, source: hint.source, ...(hint.inheritedFrom ? { aliasTerminal: hint.inheritedFrom } : {}) }
}

function fixedRule(layoutVariant: ResponsiveSample['layoutVariant'], samples: ResponsiveSample[], rem: number): ResponsiveRule {
  return { layoutVariant, strategy: 'fixed', samples, minRem: rem, maxRem: rem, css: String(rem) + 'rem' }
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
  for (const layoutVariant of variants) {
    const group = samples.filter((sample) => sample.layoutVariant === layoutVariant).sort((a, b) => (a.widthPx ?? Infinity) - (b.widthPx ?? Infinity) || a.modeId.localeCompare(b.modeId))
    if (!group.length) continue
    if (group.length === 1) { const s = group[0]; if (s.buildRem !== null) { rules.push(fixedRule(layoutVariant, group, s.buildRem)) } else { rules.push({ layoutVariant, strategy: 'sample-only', samples: group }) } continue }
    const numericBuildRems = group.filter((s) => s.buildRem !== null).map((s) => s.buildRem as number)
    if (numericBuildRems.length > 0 && new Set(numericBuildRems).size === 1) { rules.push(fixedRule(layoutVariant, group, numericBuildRems[0])); continue }
    if (allowViewport) {
      const vwFraction = constantRatio(group, 'widthPx')
      if (vwFraction !== null) { rules.push({ layoutVariant, strategy: 'viewport-width', samples: group, viewportFraction: vwFraction, css: String(rounded(vwFraction * 100)) + 'vw' }); continue }
      const vhFraction = constantRatio(group, 'heightPx')
      if (vhFraction !== null) { rules.push({ layoutVariant, strategy: 'viewport-height', samples: group, viewportFraction: vhFraction, css: String(rounded(vhFraction * 100)) + 'dvh' }); continue }
    }
    if (group.some((sample) => sample.widthPx === null || sample.buildRem === null)) { rules.push({ layoutVariant, strategy: 'unresolved', samples: group }); continue }
    const values = group.map((sample) => sample.buildRem as number)
    if (new Set(values).size === 1) { rules.push(fixedRule(layoutVariant, group, values[0])); continue }
    // Step-function pattern: only 2 distinct values across 3+ samples is inherently a
    // step function, not a continuous ramp. Classify as mode-stepped before fitting.
    if (new Set(values).size === 2 && values.length >= 3) { rules.push({ layoutVariant, strategy: 'mode-stepped', samples: group }); continue }
    if (!group.every((sample, index) => index === 0 || (sample.widthPx as number) > (group[index - 1].widthPx as number)) || !values.every((value, index) => index === 0 || value >= values[index - 1])) { rules.push({ layoutVariant, strategy: 'mode-stepped', samples: group }); continue }
    const first = group[0]; const last = group[group.length - 1]
    const slope = rounded(((last.buildRem as number) - (first.buildRem as number)) / ((last.widthPx as number) - (first.widthPx as number)))
    const intercept = rounded((first.buildRem as number) - slope * (first.widthPx as number))
    const minRem = Math.min(...values); const maxRem = Math.max(...values)
    // Clamp-aware per-sample fit: check each sample against what clamp() would actually output,
    // not the raw fitted line. The clamp output is max(minRem, min(maxRem, slope*w + intercept)).
    const clampErrors = group.map((sample) => {
      const fitted = slope * (sample.widthPx as number) + intercept
      const clamped = Math.max(minRem, Math.min(maxRem, fitted))
      return Math.abs((sample.buildRem as number) - clamped)
    })
    const maxErrorRem = rounded(Math.max(...clampErrors))
    if (maxErrorRem > FIT_TOLERANCE_REM) { rules.push({ layoutVariant, strategy: 'mode-stepped', samples: group, fit: { maxErrorRem, toleranceRem: FIT_TOLERANCE_REM } }); continue }
    // Convert slope (rem/px) to vw coefficient: slope × rootFontSizePx × 100
    // 1 vw = viewport_width / 100 px; 1 rem = rootFontSizePx px
    const ROOT = unitsPolicy.rootFontSizePx
    const slopeVw = rounded(slope * ROOT * 100)
    const expression = slopeVw + 'vw + ' + intercept + 'rem'
    // Round-trip self-check: evaluate the emitted CSS at each sample viewport width.
    // Catches rounding drift from rounded(slope*1600) vs exact slope×width.
    const cssErrors = group.map((sample) => {
      const preferredRem = slopeVw / 100 * (sample.widthPx as number) / ROOT + intercept
      const clampedRem = Math.max(minRem, Math.min(maxRem, preferredRem))
      return Math.abs((sample.buildRem as number) - clampedRem)
    })
    const maxCssErrorRem = rounded(Math.max(...cssErrors))
    if (maxCssErrorRem > FIT_TOLERANCE_REM) { rules.push({ layoutVariant, strategy: 'mode-stepped', samples: group, fit: { maxErrorRem: maxCssErrorRem, toleranceRem: FIT_TOLERANCE_REM } }); continue }
    rules.push({ layoutVariant, strategy: 'fluid-clamp', samples: group, minRem, maxRem, preferred: { slopeRemPerPx: slope, interceptRem: intercept, expression }, css: 'clamp(' + minRem + 'rem, ' + expression + ', ' + maxRem + 'rem)', anchors: { min: first, max: last }, fit: { maxErrorRem: maxCssErrorRem, toleranceRem: FIT_TOLERANCE_REM } })
  }
  return rules
}
const policyFixtures = {
  opacity50: inferUnitHint('FLOAT', ['OPACITY'], 'opacity', 50, undefined, inferScale([50])),
  opacityPoint5: inferUnitHint('FLOAT', ['OPACITY'], 'opacity', 0.5, undefined, inferScale([0.5])),
  percentagePoint5: inferUnitHint('FLOAT', [], 'percentage', 0.5, undefined, inferScale([0.5])),
  font16: inferUnitHint('FLOAT', ['FONT_SIZE'], 'font-size', 16),
  gap24: inferUnitHint('FLOAT', ['GAP'], 'gap', 24),
  lineHeight24Over16: inferUnitHint('FLOAT', [], 'line-height', 24, 16),
  letterSpacingPoint32Over16: inferUnitHint('FLOAT', [], 'letter-spacing', 0.32, 16),
  fluidGap: responsiveRules([{ modeId: 'sm', modeName: 'sm', family: 'sm', widthPx: 320, heightPx: null, layoutVariant: 'default', rawPx: 16, buildRem: 1 }, { modeId: 'lg', modeName: 'lg', family: 'lg', widthPx: 1280, heightPx: null, layoutVariant: 'default', rawPx: 32, buildRem: 2 }])[0],
}

function modeMappings(collectionName: string, modes: readonly { modeId: string; name: string }[], deviceWidths: ReadonlyMap<string, number>, deviceHeights?: ReadonlyMap<string, number>): ModeMapping[] {
  const isLayout = words(collectionName).join('-') === 'layout'
  const isColor = words(collectionName).join('-') === 'color'
  const heights = deviceHeights ?? new Map<string, number>()
  return modes.map((mode, order) => { const normalized = words(mode.name).join('-'); const match = isLayout ? normalized.match(/^(sm|md|lg|xl)(?:-(flush|sidebar-main|sidebar-main-flush))?$/) : null; if (match) { const family = match[1] as 'sm' | 'md' | 'lg' | 'xl'; const layoutVariant = (match[2] ?? 'default') as ModeMapping['layoutVariant']; const widthPx = deviceWidths.get(mode.modeId) ?? deviceWidths.get(family) ?? null; const heightPx = heights.get(mode.modeId) ?? heights.get(family) ?? null; return { modeId: mode.modeId, modeName: mode.name, order, family, widthPx, heightPx, layoutVariant, isResponsiveLayout: true, isTheme: false, theme: null, source: widthPx === null ? 'semantic-name' : 'device-width-variable', confidence: widthPx === null ? 'medium' : 'high' } as ModeMapping } if (isColor) return { modeId: mode.modeId, modeName: mode.name, order, family: null, widthPx: null, heightPx: null, layoutVariant: null, isResponsiveLayout: false, isTheme: true, theme: normalized, source: 'theme-name', confidence: 'high' } as ModeMapping; const widthMatch = mode.name.match(/(?:^|\D)(\d{2,5})(?:\D|$)/); const semanticMatch = mode.name.toLowerCase().match(/(?:^|[^a-z])(mobile|tablet|desktop|wide)(?:[^a-z]|$)/); const widthPx = widthMatch ? Number(widthMatch[1]) : null; const heightPx = heights.get(mode.modeId) ?? null; const family = semanticMatch ? semanticMatch[1] as ModeMapping['family'] : null; return { modeId: mode.modeId, modeName: mode.name, order, family, widthPx, heightPx, layoutVariant: null, isResponsiveLayout: widthPx !== null || family !== null, isTheme: false, theme: null, source: widthPx !== null ? 'explicit-name' : family ? 'semantic-name' : 'unresolved', confidence: widthPx !== null ? 'high' : family ? 'medium' : 'none' } as ModeMapping })
}

// Specs (SPEC_BLOCK) go into the export; node kinds outside the known design types (a code layer, or
// anything newer than these typings) are listed as built reference and never read as design.
// figma.spec is absent from the published typings and the public Plugin API (typings 1.142.0, manifest
// permissions, Proposed API page); Figma documents it only for the MCP use_figma runtime. It is declared
// locally and feature-detected; an export without it says so and points at the spec index.
type SpecContent = { markdown?: string; offset?: number; linesReturned?: number; hasMore?: boolean }
type SpecApi = { getContent?: (args: { specNodeId: string; offset?: number }) => Promise<SpecContent> }
type SpecEntry = { id: string; name: string; markdown: string | null; markdownUnavailable?: string }
type BuiltReferenceEntry = { id: string; name: string; type: string }
// figma.fileKey is undefined outside private plugins (needs enablePrivatePluginApi), so a spec is
// located by node id + file name (figma.root.name); the key is named only when Figma provides it.
type SpecFile = { name: string; key?: string }
function nodeKind(type: string): 'spec' | 'design' | 'builtReference' {
  if (type === 'SPEC_BLOCK') return 'spec'
  const known = ['SLICE', 'FRAME', 'GROUP', 'COMPONENT_SET', 'COMPONENT', 'INSTANCE', 'BOOLEAN_OPERATION', 'VECTOR', 'STAR', 'LINE', 'ELLIPSE', 'POLYGON', 'RECTANGLE', 'TEXT', 'TEXT_PATH', 'TRANSFORM_GROUP', 'STICKY', 'CONNECTOR', 'SHAPE_WITH_TEXT', 'CODE_BLOCK', 'STAMP', 'WIDGET', 'EMBED', 'LINK_UNFURL', 'MEDIA', 'SECTION', 'HIGHLIGHT', 'WASHI_TAPE', 'TABLE', 'SLIDE', 'SLIDE_ROW', 'SLIDE_GRID', 'SLOT', 'INTERACTIVE_SLIDE_ELEMENT']
  return known.indexOf(type) !== -1 ? 'design' : 'builtReference'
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
// Annotations as the plugin API reads them, for joining by node id where REST gives the label only.
// Pinned properties carry their type; their values are read from the node by whoever consumes them.
type AnnotationEntry = { label: string; labelMarkdown: string | null; categoryId: string | null; properties: { type: string }[] }
type ComponentPropertyEntry = { name: string; type: string; defaultValue: string | number | boolean | null; options: string[] }
type ComponentEntry = { id: string; name: string; kind: 'set' | 'component'; page: string; properties: ComponentPropertyEntry[] }
// A set is one component (its variants are not listed); a variant's parent is its set. Property keys carry a '#id' suffix in Figma.
function componentEntry(node: SceneNode, pageName: string): ComponentEntry | null {
  if (node.type === 'COMPONENT' && node.parent && node.parent.type === 'COMPONENT_SET') return null
  if (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET') return null
  const definitions = (node.componentPropertyDefinitions ?? {}) as Record<string, { type: string; defaultValue?: string | number | boolean; variantOptions?: string[] }>
  const properties = Object.keys(definitions).map((key) => ({ name: key.replace(/#\d+:\d+$/, ''), type: definitions[key].type, defaultValue: definitions[key].defaultValue ?? null, options: definitions[key].variantOptions ? [...definitions[key].variantOptions as string[]] : [] }))
  return { id: node.id, name: node.name, kind: node.type === 'COMPONENT_SET' ? 'set' : 'component', page: pageName, properties }
}
function annotationEntries(node: { annotations?: readonly Annotation[] }): AnnotationEntry[] {
  return (node.annotations ?? []).map((annotation) => ({ label: annotation.label ?? '', labelMarkdown: annotation.labelMarkdown ?? null, categoryId: annotation.categoryId ?? null, properties: (annotation.properties ?? []).map((property) => ({ type: property.type })) }))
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

type HandoffGroupNode = { name: string; path: string[]; directTypes: Set<VariableResolvedDataType>; directCount: number; children: HandoffGroupNode[] }
function groupNodes<T extends { group: string[] }>(items: T[], typeFor: (item: T) => VariableResolvedDataType): HandoffGroupNode[] {
  const roots: HandoffGroupNode[] = []
  const ensure = (siblings: HandoffGroupNode[], name: string, path: string[]): HandoffGroupNode => {
    let node = siblings.find((item) => item.name === name)
    if (!node) { node = { name, path, directTypes: new Set(), directCount: 0, children: [] }; siblings.push(node) }
    return node
  }
  for (const item of items) {
    if (!item.group.length) { const node = ensure(roots, 'Ungrouped', []); node.directCount += 1; node.directTypes.add(typeFor(item)); continue }
    let siblings = roots
    let node: HandoffGroupNode | undefined
    const path: string[] = []
    for (const part of item.group) { path.push(part); node = ensure(siblings, part, [...path]); siblings = node.children }
    if (node) { node.directCount += 1; node.directTypes.add(typeFor(item)) }
  }
  return roots
}
function variableGroupSummaries(variables: ExportVariable[]): VariableGroupSummary[] {
  const summarize = (node: HandoffGroupNode): VariableGroupSummary => {
    const children = node.children.map(summarize)
    const variableTypes = new Set<VariableResolvedDataType>(node.directTypes)
    for (const child of children) for (const type of child.variableTypes) variableTypes.add(type)
    return { name: node.name, path: node.path, ungrouped: node.path.length === 0, directVariableCount: node.directCount, totalDescendantVariableCount: node.directCount + children.reduce((sum, child) => sum + child.totalDescendantVariableCount, 0), variableTypes: [...variableTypes].sort(), children }
  }
  return groupNodes(variables, (variable) => variable.type).map(summarize)
}
function styleGroupSummaries(styles: ExportStyle[]): StyleGroupSummary[] {
  const summarize = (node: HandoffGroupNode): StyleGroupSummary => {
    const children = node.children.map(summarize)
    return { name: node.name, path: node.path, ungrouped: node.path.length === 0, directStyleCount: node.directCount, totalDescendantStyleCount: node.directCount + children.reduce((sum, child) => sum + child.totalDescendantStyleCount, 0), children }
  }
  return groupNodes(styles, () => 'STRING').map(summarize)
}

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
function contextualTypography(fontSize: unknown, lineHeight: unknown, letterSpacing: unknown): Record<string, unknown> {
  const size = typeof fontSize === 'number' && Number.isFinite(fontSize) ? fontSize : null
  const result: Record<string, unknown> = { fontSize: size === null ? { raw: safeValue(fontSize), status: 'mixed-or-unresolved' } : { raw: fontSize, px: size, rem: rounded(size / 16), conversion: { strategy: 'divide-by-root-font-size', rootFontSizePx: 16, source: 'text-style-context' } } }
  if (lineHeight && typeof lineHeight === 'object' && 'unit' in lineHeight) { const value = lineHeight as { unit: string; value?: number }; result.lineHeight = value.unit === 'AUTO' ? { raw: safeValue(lineHeight), unit: 'AUTO', preserved: true } : value.unit === 'PIXELS' && typeof value.value === 'number' ? { raw: safeValue(lineHeight), unit: 'PIXELS', px: value.value, ...(size === null ? { status: 'context-unresolved' } : { unitlessRatio: rounded(value.value / size), conversion: { strategy: 'divide-by-associated-font-size', fontSizePx: size, source: 'text-style-context' } }) } : value.unit === 'PERCENT' && typeof value.value === 'number' ? { raw: safeValue(lineHeight), unit: 'PERCENT', percentageValue: value.value, normalizedFraction: rounded(value.value / 100), conversion: { strategy: 'divide-by-100', source: 'figma-percent-semantics' } } : { raw: safeValue(lineHeight), status: 'mixed-or-unresolved' } } else result.lineHeight = { raw: safeValue(lineHeight), status: 'mixed-or-unresolved' }
  if (letterSpacing && typeof letterSpacing === 'object' && 'unit' in letterSpacing) { const value = letterSpacing as { unit: string; value?: number }; result.letterSpacing = value.unit === 'PIXELS' && typeof value.value === 'number' ? { raw: safeValue(letterSpacing), unit: 'PIXELS', px: value.value, ...(size === null ? { status: 'context-unresolved' } : { em: rounded(value.value / size), conversion: { strategy: 'divide-by-associated-font-size', fontSizePx: size, source: 'text-style-context' } }) } : value.unit === 'PERCENT' && typeof value.value === 'number' ? { raw: safeValue(letterSpacing), unit: 'PERCENT', percentageValue: value.value, em: rounded(value.value / 100), conversion: { strategy: 'percent-of-font-size-to-em', source: 'figma-percent-semantics' } } : { raw: safeValue(letterSpacing), status: 'mixed-or-unresolved' } } else result.letterSpacing = { raw: safeValue(letterSpacing), status: 'mixed-or-unresolved' }
  return result
}
function isAlias(value: unknown): value is VariableAlias {
  return typeof value === 'object' && value !== null && 'type' in value && value.type === 'VARIABLE_ALIAS' && 'id' in value && typeof value.id === 'string'
}
// Figma's Plugin API historically wrapped a resolved COMPOSE_COLOR variable value as
// { type: 'VARIABLE_EXPRESSION', expressionFunction: 'COMPOSE_COLOR', expressionArguments: [color, opacity] }.
// As of the 2026-09-16 export, the same value kind is returned as a bare pair
// { color: VariableAlias, opacity: VariableAlias } with no wrapper — confirmed by diffing the
// 2026-09-13 vs 2026-09-16 14:05 exports of color/border/action/primary (one theme mode): identical
// alias ids (VariableID:8:273 / VariableID:4702:191371), different wrapper shape. Both shapes are
// recognised and resolved identically. See product-brief.md for the dated note.
function composeColorArguments(value: unknown): [VariableAlias, VariableAlias] | null {
  if (typeof value !== 'object' || value === null) return null
  const expression = value as Record<string, unknown>
  if (expression.type === 'VARIABLE_EXPRESSION' && expression.expressionFunction === 'COMPOSE_COLOR' && Array.isArray(expression.expressionArguments) && expression.expressionArguments.length === 2 && isAlias(expression.expressionArguments[0]) && isAlias(expression.expressionArguments[1])) {
    return [expression.expressionArguments[0], expression.expressionArguments[1]]
  }
  if (isAlias(expression.color) && isAlias(expression.opacity)) return [expression.color, expression.opacity]
  return null
}
function isComposeColorExpression(value: unknown): value is ComposeColorLike {
  return composeColorArguments(value) !== null
}
function sanitizeFilePart(value: string): string { return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled' }
async function publishStatus(item: { getPublishStatusAsync(): Promise<PublishStatus> }): Promise<PublishState> { try { return await item.getPublishStatusAsync() } catch { return 'UNKNOWN' } }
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

function parseCssVarCalls(input: string): { name: string; fallback: string }[] {
  const calls: { name: string; fallback: string }[] = []
  for (let start = 0; start < input.length - 4; start += 1) {
    if (input.slice(start, start + 4) !== 'var(') continue
    let depth = 0
    let comma = -1
    let end = -1
    for (let index = start + 4; index < input.length; index += 1) {
      const character = input[index]
      if (character === '(') depth += 1
      else if (character === ')') {
        if (depth === 0) { end = index; break }
        depth -= 1
      } else if (character === ',' && depth === 0 && comma < 0) comma = index
    }
    if (comma < 0 || end < 0) continue
    const name = input.slice(start + 4, comma).trim()
    if (/^--[a-z0-9-]+$/.test(name)) calls.push({ name, fallback: input.slice(comma + 1, end).trim() })
  }
  return calls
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
function withoutAliases(value: unknown): unknown {
  if (isAlias(value)) return { type: 'VARIABLE_ALIAS' }
  if (Array.isArray(value)) return value.map(withoutAliases)
  if (typeof value !== 'object' || value === null) return safeValue(value)
  const result: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value)) result[key] = withoutAliases(child)
  return result
}
// The design-system state fingerprint must hash the design system's raw content only — never
// a plugin's own derived/build representation of it. design-system-handoff and design-handoff
// each maintain an independent `buildTextDecorationDetail` (different return shapes: this file's
// always returns an object, so a plain style's `.value` is `null`; design-handoff's returns
// `undefined` for a plain style) — feeding either derived shape into the fingerprint makes the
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
function collectAliasTargets(value: unknown, path: string, targets: string[]): void {
  if (isAlias(value)) { targets.push(`${path}:${value.id}`); return }
  if (Array.isArray(value)) { value.forEach((child, index) => collectAliasTargets(child, `${path}[${index}]`, targets)); return }
  if (typeof value === 'object' && value !== null) for (const key of Object.keys(value).sort()) collectAliasTargets((value as Record<string, unknown>)[key], path ? `${path}.${key}` : key, targets)
}
function rawStyleProperties(value: unknown): RawStyleProperty[] {
  const result: RawStyleProperty[] = []
  const visit = (item: unknown, path: string): void => {
    if (isAlias(item)) { result.push({ path, classification: 'variable-bound', variableId: item.id }); return }
    if (Array.isArray(item)) { if (!item.length) result.push({ path, classification: 'raw', value: [] }); else item.forEach((child, index) => visit(child, `${path}[${index}]`)); return }
    if (typeof item === 'object' && item !== null && !('r' in item && 'g' in item && 'b' in item)) { const entries = Object.entries(item); if (!entries.length) result.push({ path, classification: 'raw', value: {} }); else entries.forEach(([key, child]) => visit(child, path ? `${path}.${key}` : key)); return }
    result.push({ path, classification: 'raw', value: safeValue(item) })
  }
  visit(value, '')
  return result.sort((left, right) => left.path.localeCompare(right.path))
}

function findPage(node: BaseNode): PageNode | null { let current: BaseNode | null = node; while (current && current.type !== 'PAGE') current = current.parent; return current?.type === 'PAGE' ? current : null }
function addConsumer(target: Map<string, Consumer>, node: BaseNode, occurrences: number): void {
  const page = findPage(node)
  const existing = target.get(node.id)
  if (existing) existing.occurrenceCount += occurrences
  else target.set(node.id, { nodeId: node.id, nodeName: node.name, pageId: page?.id ?? '', pageName: page?.name ?? '', occurrenceCount: occurrences })
}
function rankedConsumers(...maps: Map<string, Consumer>[]): Consumer[] {
  const combined = new Map<string, Consumer>()
  for (const map of maps) for (const item of map.values()) {
    const existing = combined.get(item.nodeId)
    if (existing) existing.occurrenceCount += item.occurrenceCount
    else combined.set(item.nodeId, { ...item })
  }
  return [...combined.values()].sort((left, right) => right.occurrenceCount - left.occurrenceCount || left.pageName.localeCompare(right.pageName) || left.nodeName.localeCompare(right.nodeName) || left.nodeId.localeCompare(right.nodeId)).slice(0, 5)
}

function summarizeChanges(variables: SnapshotChanges['variables'], styles: SnapshotChanges['styles'], policyChanges: PolicyChange[], strategyChanges: StrategyChange[], descriptionChanges: DescriptionChange[]): SnapshotChanges['summary'] {
  return {
    added: variables.added.length + styles.added.length,
    removed: variables.removed.length + styles.removed.length,
    renamed: variables.renamed.length + styles.renamed.length,
    codeNameChanged: variables.codeNameChanged.length + styles.codeNameChanged.length,
    valueChanged: variables.valueChanged.length + styles.valueChanged.length,
    aliasRetargeted: variables.aliasRetargeted.length + styles.aliasRetargeted.length,
    policyChanged: policyChanges.length,
    strategyChanged: strategyChanges.length,
    descriptionChanged: descriptionChanges.length,
  }
}
function compareItems(previous: SnapshotItem[], current: SnapshotItem[]): Omit<SnapshotChanges['variables'], never> {
  const before = new Map(previous.map((item) => [item.identity, item]))
  const after = new Map(current.map((item) => [item.identity, item]))
  const added: DiffItem[] = []; const removed: DiffItem[] = []; const renamed: DiffItem[] = []; const codeNameChanged: SnapshotChanges['variables']['codeNameChanged'] = []; const valueChanged: ChangedItem[] = []; const aliasRetargeted: ChangedItem[] = []
  const detail = (item: SnapshotItem): DiffItem => ({ identity: item.identity, ...(item.key ? { key: item.key } : {}), id: item.id, name: item.name })
  for (const item of current) {
    const old = before.get(item.identity)
    if (!old) { added.push(detail(item)); continue }
    if (old.name !== item.name) renamed.push({ ...detail(item), previousName: old.name })
    const oldCodeNames = old.derivedCodeNames ?? (old.name !== item.name && item.collectionName ? (() => { const names = deriveCodeSyntax(old.name, item.collectionName, {}); return { WEB: names.WEB.value, ANDROID: names.ANDROID.value, iOS: names.iOS.value } })() : undefined)
    if (oldCodeNames && item.derivedCodeNames && canonicalSerialize(oldCodeNames) !== canonicalSerialize(item.derivedCodeNames)) codeNameChanged.push({ ...detail(item), class: 'NAME-CHANGED', before: oldCodeNames, after: item.derivedCodeNames })
    if (old.valueSignature !== item.valueSignature) valueChanged.push({ ...detail(item), before: old.valueSignature, after: item.valueSignature })
    if (old.aliasSignature !== item.aliasSignature) aliasRetargeted.push({ ...detail(item), before: old.aliasSignature, after: item.aliasSignature })
  }
  for (const item of previous) if (!after.has(item.identity)) removed.push(detail(item))
  const sort = <T extends DiffItem>(items: T[]): T[] => items.sort((left, right) => left.identity.localeCompare(right.identity))
  return { added: sort(added), removed: sort(removed), renamed: sort(renamed), codeNameChanged: sort(codeNameChanged), valueChanged: sort(valueChanged), aliasRetargeted: sort(aliasRetargeted) }
}
function loadSnapshot(): DiffSnapshot | null {
  try {
    const metadata = JSON.parse(figma.root.getPluginData(SNAPSHOT_META_KEY) || 'null') as { chunks?: number } | null
    if (!metadata?.chunks || metadata.chunks < 1) return null
    let json = ''
    for (let index = 0; index < metadata.chunks; index += 1) json += figma.root.getPluginData(`${SNAPSHOT_CHUNK_PREFIX}${index}`)
    const parsed = JSON.parse(json) as DiffSnapshot
    return parsed.version === 1 || parsed.version === 2 || parsed.version === 3 ? parsed : null
  } catch { return null }
}
function persistSnapshot(snapshot: DiffSnapshot): void {
  const previousMetaText = figma.root.getPluginData(SNAPSHOT_META_KEY)
  let previousChunks = 0
  try { previousChunks = (JSON.parse(previousMetaText || 'null') as { chunks?: number } | null)?.chunks ?? 0 } catch { previousChunks = 0 }
  const json = JSON.stringify(snapshot)
  const chunks = Math.ceil(json.length / SNAPSHOT_CHUNK_SIZE)
  for (let index = 0; index < chunks; index += 1) figma.root.setPluginData(`${SNAPSHOT_CHUNK_PREFIX}${index}`, json.slice(index * SNAPSHOT_CHUNK_SIZE, (index + 1) * SNAPSHOT_CHUNK_SIZE))
  for (let index = chunks; index < previousChunks; index += 1) figma.root.setPluginData(`${SNAPSHOT_CHUNK_PREFIX}${index}`, '')
  figma.root.setPluginData(SNAPSHOT_META_KEY, JSON.stringify({ version: snapshot.version, chunks, generatedAt: snapshot.generatedAt, designSystemStateHash: snapshot.designSystemStateHash }))
}

async function scan(runId: number): Promise<void> {
  if (isExecuting) return
  isExecuting = true
  figma.ui.postMessage({ type: 'status', runId, status: 'scanning', message: 'Reading variables and styles...' })
  try {
    const variableCache = new Map<string, Variable | null>()
    const collectionCache = new Map<string, VariableCollection | null>()
    const usage = new Map<string, MutableUsage>()
    const usageFor = (id: string): MutableUsage => {
      let item = usage.get(id)
      if (!item) { item = { directOccurrences: 0, directNodes: new Map(), dependencies: 0, styleBindings: 0, styleNodes: new Map() }; usage.set(id, item) }
      return item
    }
    const getVariable = async (id: string): Promise<Variable | null> => { if (!variableCache.has(id)) variableCache.set(id, await figma.variables.getVariableByIdAsync(id)); return variableCache.get(id) ?? null }
    const getCollection = async (id: string): Promise<VariableCollection | null> => { if (!collectionCache.has(id)) collectionCache.set(id, await figma.variables.getVariableCollectionByIdAsync(id)); return collectionCache.get(id) ?? null }

    async function resolveAlias(alias: VariableAlias, requestedModes: ReadonlyMap<string, string>): Promise<AliasResolution> {
      const chain: AliasStep[] = []; const resolutionContext: AliasResolution['resolutionContext'] = []; const visited = new Set<string>(); let currentAlias = alias
      while (true) {
        if (visited.has(currentAlias.id)) return { rawAlias: { type: 'VARIABLE_ALIAS', id: alias.id }, chain, terminalValue: null, resolutionContext, status: 'cycle' }
        visited.add(currentAlias.id)
        const variable = await getVariable(currentAlias.id)
        if (!variable) return { rawAlias: { type: 'VARIABLE_ALIAS', id: alias.id }, chain, terminalValue: null, resolutionContext, status: 'broken' }
        const collection = await getCollection(variable.variableCollectionId)
        if (!collection) return { rawAlias: { type: 'VARIABLE_ALIAS', id: alias.id }, chain, terminalValue: null, resolutionContext, status: 'broken' }
        const requestedModeId = requestedModes.get(collection.id)
        const selectedMode = collection.modes.find((mode) => mode.modeId === requestedModeId) ?? collection.modes.find((mode) => mode.modeId === collection.defaultModeId)
        if (!selectedMode) return { rawAlias: { type: 'VARIABLE_ALIAS', id: alias.id }, chain, terminalValue: null, resolutionContext, status: 'missing-mode-value' }
        chain.push({ variableId: variable.id, variableKey: variable.key, variableName: variable.name, collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, variableType: variable.resolvedType, scopes: [...variable.scopes], modeId: selectedMode.modeId, modeName: selectedMode.name, remote: variable.remote })
        resolutionContext.push({ collectionId: collection.id, collectionName: collection.name, modeId: selectedMode.modeId, modeName: selectedMode.name, source: requestedModeId === selectedMode.modeId ? 'requested' : 'default' })
        const value = variable.valuesByMode[selectedMode.modeId]
        if (value === undefined) return { rawAlias: { type: 'VARIABLE_ALIAS', id: alias.id }, chain, terminalValue: null, resolutionContext, status: 'missing-mode-value' }
        if (!isAlias(value)) return { rawAlias: { type: 'VARIABLE_ALIAS', id: alias.id }, chain, terminalValue: safeValue(value), resolutionContext, status: 'resolved' }
        currentAlias = value
      }
    }
    function parseHexColor(value: unknown): { r: number; g: number; b: number; a: number } | null {
      if (typeof value !== 'string' || !/^#[0-9A-Fa-f]{8}$/.test(value)) return null
      return { r: Number.parseInt(value.slice(1, 3), 16), g: Number.parseInt(value.slice(3, 5), 16), b: Number.parseInt(value.slice(5, 7), 16), a: Number.parseInt(value.slice(7, 9), 16) / 255 }
    }
    function rgbaBytesToHex(color: { r: number; g: number; b: number; a: number }): string {
      const byte = (value: number): string => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, '0').toUpperCase()
      return `#${byte(color.r)}${byte(color.g)}${byte(color.b)}${byte(color.a * 255)}`
    }
    async function codeNameFor(alias: VariableAlias): Promise<string | null> {
      const variable = await getVariable(alias.id)
      if (!variable) return null
      const collection = await getCollection(variable.variableCollectionId)
      return deriveCodeSyntax(variable.name, collection?.name ?? '', { ...variable.codeSyntax }).WEB.value
    }
    async function composeColorBuild(expression: ComposeColorLike, requestedModes: ReadonlyMap<string, string>): Promise<BuildCell> {
      const raw = safeValue(expression)
      const args = composeColorArguments(expression)
      if (!args) return { status: 'unresolved', raw, confidence: 'none', source: 'expression' }
      const [colorAlias, opacityAlias] = args
      const [colorResolution, opacityResolution, colorName, opacityName] = await Promise.all([resolveAlias(colorAlias, requestedModes), resolveAlias(opacityAlias, requestedModes), codeNameFor(colorAlias), codeNameFor(opacityAlias)])
      const color = parseHexColor(colorResolution.terminalValue)
      const opacityTerminal = opacityResolution.chain[opacityResolution.chain.length - 1]
      const opacityScale = opacityTerminal ? cohortScales.get(cohortKey({ key: opacityTerminal.collectionKey, id: opacityTerminal.collectionId }, opacityTerminal.variableName)) : undefined
      const opacityRaw = opacityResolution.terminalValue
      const opacity = typeof opacityRaw === 'number' && opacityScale?.status === 'resolved' ? rounded(opacityScale.sourceScale === 'percent-0-100' ? opacityRaw / 100 : opacityRaw) : null
      if (colorResolution.status !== 'resolved' || opacityResolution.status !== 'resolved' || !color || opacity === null || !colorName || !opacityName) return { status: 'unresolved', raw, confidence: 'none', source: 'expression' }
      return { status: 'resolved', raw, css: `rgb(from var(${colorName}) r g b / var(${opacityName}))`, literal: rgbaBytesToHex({ ...color, a: color.a * opacity }), conversionStrategy: 'compose-color', ...(opacityScale?.sourceScale ? { sourceScale: opacityScale.sourceScale } : {}), confidence: 'high', source: 'expression' }
    }
    async function colorBuild(rawValue: unknown, alias: AliasResolution | undefined, requestedModes: ReadonlyMap<string, string>): Promise<BuildCell> {
      const terminal = alias?.terminalValue ?? safeValue(rawValue)
      if (isComposeColorExpression(terminal)) return composeColorBuild(terminal, requestedModes)
      const literal = parseHexColor(terminal)
      if (!literal) return { status: 'unresolved', raw: safeValue(rawValue), confidence: 'none', source: 'unresolved' }
      if (isAlias(rawValue)) {
        const name = await codeNameFor(rawValue)
        if (!name || alias?.status !== 'resolved') return { status: 'unresolved', raw: safeValue(rawValue), confidence: 'none', source: 'unresolved' }
        return { status: 'resolved', raw: safeValue(rawValue), css: `var(${name})`, literal: rgbaBytesToHex(literal), conversionStrategy: 'variable-reference', confidence: 'high', source: 'inherited' }
      }
      return { status: 'resolved', raw: safeValue(rawValue), css: rgbaBytesToHex(literal), literal: rgbaBytesToHex(literal), confidence: 'high', source: 'type' }
    }
    function recordDependencies(value: unknown): void {
      if (isAlias(value)) { usageFor(value.id).dependencies += 1; return }
      if (Array.isArray(value)) { for (const child of value) recordDependencies(child); return }
      if (typeof value === 'object' && value !== null) for (const child of Object.values(value)) recordDependencies(child)
    }
    async function enrichAliases(value: unknown): Promise<unknown> {
      if (isAlias(value)) { usageFor(value.id).styleBindings += 1; return { ...value, resolution: await resolveAlias(value, new Map()) } }
      if (Array.isArray(value)) return Promise.all(value.map(enrichAliases))
      if (typeof value !== 'object' || value === null || ('r' in value && 'g' in value && 'b' in value)) return safeValue(value)
      const result: Record<string, unknown> = {}
      for (const [key, child] of Object.entries(value)) result[key] = await enrichAliases(child)
      return result
    }

    async function bindingRecord(alias: VariableAlias | undefined): Promise<Record<string, unknown> | undefined> {
      if (!alias) return undefined
      const variable = await getVariable(alias.id)
      const collection = variable ? await getCollection(variable.variableCollectionId) : null
      const resolution = await resolveAlias(alias, new Map())
      return {
        variableId: alias.id,
        ...(variable ? { variableKey: variable.key, variableName: variable.name, codeSyntax: deriveCodeSyntax(variable.name, collection?.name ?? '', { ...variable.codeSyntax }) } : {}),
        ...(collection ? { collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name } : {}),
        resolution,
      }
    }
    // Standard font-style-name → CSS numeric weight lookup
    const FONT_WEIGHT_MAP: Record<string, number> = {
      thin: 100, hairline: 100, extralight: 200, 'extra light': 200, ultralight: 200, 'ultra light': 200,
      light: 300, regular: 400, normal: 400, book: 400, roman: 400,
      medium: 500, semibold: 600, 'semi bold': 600, demibold: 600, 'demi bold': 600,
      bold: 700, extrabold: 800, 'extra bold': 800, ultrabold: 800, 'ultra bold': 800,
      black: 900, heavy: 900, extrablack: 950, 'extra black': 950, ultrablack: 950, 'ultra black': 950,
    }
    function resolveNumericWeight(styleName: string): { numeric: number; confidence: 'high' | 'medium' | 'low' } {
      // Strip italic/oblique suffixes and whitespace
      const cleaned = styleName.replace(/\b(italic|oblique)\b/gi, '').trim().toLowerCase()
      // Direct match
      if (FONT_WEIGHT_MAP[cleaned] !== undefined) return { numeric: FONT_WEIGHT_MAP[cleaned], confidence: 'high' }
      // Try each key as a substring (e.g. "SemiBold Italic" → "semibold")
      for (const [key, value] of Object.entries(FONT_WEIGHT_MAP)) {
        if (cleaned.includes(key)) return { numeric: value, confidence: 'medium' }
      }
      // Default to 400 with low confidence
      return { numeric: 400, confidence: 'low' }
    }

    async function textStyleTypeRamp(style: TextStyle): Promise<Record<string, unknown>> {
      const bindings = style.boundVariables as Record<string, VariableAlias | undefined>
      const size = typeof style.fontSize === 'number' && Number.isFinite(style.fontSize) ? style.fontSize : null
      const property = async (name: string, raw: unknown, build: Record<string, unknown>): Promise<Record<string, unknown>> => {
        const binding = await bindingRecord(bindings?.[name])
        return { developerName: name, status: binding ? 'bound' : 'raw', ...(binding ? { binding } : {}), rawFigma: safeValue(raw), build }
      }
      const fontSizeBuild = size === null ? { status: 'unresolved' } : { status: 'resolved', value: rounded(size / 16), unit: 'rem', css: rounded(size / 16) + 'rem', sourcePx: size, conversionStrategy: 'divide-by-root-font-size', rootFontSizePx: 16 }
      let lineHeightBuild: Record<string, unknown> = { status: 'unresolved' }
      {
        const value = style.lineHeight
        if (value.unit === 'AUTO') lineHeightBuild = { status: 'resolved', value: 'AUTO', unit: 'AUTO', css: 'normal', cssProperty: 'line-height', conversionStrategy: 'preserve-auto', buildReady: true }
        else if (value.unit === 'PERCENT') lineHeightBuild = { status: 'resolved', value: rounded(value.value / 100), unit: 'unitless', css: String(rounded(value.value / 100)), cssProperty: 'line-height', percentageValue: value.value, ...(size === null ? {} : { computedPx: rounded(size * value.value / 100) }), conversionStrategy: 'divide-by-100', buildReady: true }
        else if (value.unit === 'PIXELS') lineHeightBuild = size === null ? { status: 'unresolved', sourcePx: value.value } : { status: 'resolved', value: rounded(value.value / size), unit: 'unitless', css: String(rounded(value.value / size)), cssProperty: 'line-height', sourcePx: value.value, conversionStrategy: 'divide-by-associated-font-size', associatedFontSizePx: size, buildReady: true }
      }
      let letterSpacingBuild: Record<string, unknown> = { status: 'unresolved' }
      {
        const value = style.letterSpacing
        if (value.unit === 'PIXELS') letterSpacingBuild = size === null ? { status: 'unresolved', sourcePx: value.value } : { status: 'resolved', value: rounded(value.value / size), unit: 'em', css: rounded(value.value / size) + 'em', cssProperty: 'letter-spacing', sourcePx: value.value, conversionStrategy: 'divide-by-associated-font-size', associatedFontSizePx: size, buildReady: true }
        else if (value.unit === 'PERCENT') letterSpacingBuild = { status: 'resolved', value: value.value, unit: '%', css: value.value + '%', cssProperty: 'letter-spacing', conversionStrategy: 'preserve-percent', buildReady: true }
      }
      // Resolve numeric font weight from style name
      const weightResolution = resolveNumericWeight(style.fontName.style)
      const fontWeightBuild: Record<string, unknown> = {
        status: 'resolved', value: weightResolution.numeric, unit: 'numeric',
        css: String(weightResolution.numeric), cssProperty: 'font-weight',
        sourceStyleName: style.fontName.style,
        confidence: weightResolution.confidence, buildReady: true,
      }
      return {
        policyVersion: TYPE_RAMP_POLICY_VERSION,
        fontSize: await property('fontSize', style.fontSize, { ...fontSizeBuild, ...(fontSizeBuild.status === 'resolved' ? { cssProperty: 'font-size', buildReady: true } : {}) }),
        lineHeight: await property('lineHeight', style.lineHeight, lineHeightBuild),
        letterSpacing: await property('letterSpacing', style.letterSpacing, letterSpacingBuild),
        fontFamily: { developerName: 'fontFamily', status: 'raw', rawFigma: style.fontName.family, build: { status: 'resolved', value: style.fontName.family, unit: 'font-family', css: '"' + style.fontName.family + '"', cssProperty: 'font-family', buildReady: true } },
        fontStyle: { developerName: 'fontStyle', status: 'raw', rawFigma: style.fontName.style, build: { status: 'resolved', value: style.fontName.style, unit: 'font-style' } },
        fontWeight: { developerName: 'fontWeight', status: 'raw', rawFigma: style.fontName.style, build: fontWeightBuild },
        paragraphSpacing: await property('paragraphSpacing', style.paragraphSpacing, { status: 'resolved', value: rounded(style.paragraphSpacing / 16), unit: 'rem', css: rounded(style.paragraphSpacing / 16) + 'rem', conversionStrategy: 'divide-by-root-font-size' }),
        paragraphIndent: await property('paragraphIndent', style.paragraphIndent, { status: 'resolved', value: rounded(style.paragraphIndent / 16), unit: 'rem', css: rounded(style.paragraphIndent / 16) + 'rem', conversionStrategy: 'divide-by-root-font-size' }),
        textCase: await property('textCase', style.textCase, textCaseBuild(style.textCase)),
        textDecoration: await property('textDecoration', style.textDecoration, textDecorationBuild(style.textDecoration)),
        textDecorationDetail: await property('textDecorationDetail', style.textDecoration, buildTextDecorationDetail(style)),
      }
    }

    // #3 — textCase and textDecoration → CSS values
    const TEXT_CASE_MAP: Record<string, string> = { UPPER: 'uppercase', LOWER: 'lowercase', TITLE: 'capitalize', SMALL_CAPS: 'small-caps', SMALL_CAPS_FORCED: 'small-caps', ORIGINAL: 'none' }
    function textCaseBuild(value: string): Record<string, unknown> {
      const css = TEXT_CASE_MAP[value]
      if (!css || css === 'none') return { status: 'resolved', value: value, unit: 'enum' }
      // small-caps maps to font-variant, not text-transform
      const prop = value === 'SMALL_CAPS' || value === 'SMALL_CAPS_FORCED' ? 'font-variant' : 'text-transform'
      return { status: 'resolved', value: css, unit: 'enum', css: css, cssProperty: prop, buildReady: true }
    }
    const TEXT_DECORATION_MAP: Record<string, string> = { UNDERLINE: 'underline', STRIKETHROUGH: 'line-through', NONE: 'none' }
    function textDecorationBuild(value: string): Record<string, unknown> {
      const css = TEXT_DECORATION_MAP[value]
      if (!css || css === 'none') return { status: 'resolved', value: value, unit: 'enum' }
      return { status: 'resolved', value: css, unit: 'enum', css: css, cssProperty: 'text-decoration', buildReady: true }
    }
    // Underline/strikethrough is on/off via textDecoration alone; the designer-authored
    // percentages (style/thickness/offset/skipInk/color) live on separate fields that are
    // only meaningful when textDecoration is UNDERLINE/STRIKETHROUGH. Feature-detected
    // because TextStyle does not expose these fields in @figma/plugin-typings 1.138.0 —
    // only TextNode (and StyledTextSegment) does; a shared TEXT style therefore reports
    // `unresolved` for every sub-field and callers should read the value from the node.
    function textDecorationLengthCss(field: { unit: string; value?: number } | null | undefined): string | undefined {
      if (!field) return undefined
      if (field.unit === 'AUTO') return 'auto'
      if (field.unit === 'PERCENT' && typeof field.value === 'number') return rounded(field.value / 100) + 'em'
      if (field.unit === 'PIXELS' && typeof field.value === 'number') return rounded(field.value) + 'px'
      return undefined
    }
    function buildTextDecorationDetail(source: {
      textDecoration?: unknown
      textDecorationStyle?: unknown
      textDecorationOffset?: unknown
      textDecorationThickness?: unknown
      textDecorationColor?: unknown
      textDecorationSkipInk?: unknown
    }): Record<string, unknown> {
      const decoration = source.textDecoration as string
      if (decoration !== 'UNDERLINE' && decoration !== 'STRIKETHROUGH') return { status: 'resolved', value: null, unit: 'detail' }
      const unresolved: string[] = []
      const has = (key: string) => key in source
      const style = has('textDecorationStyle') ? (source.textDecorationStyle as string | null) : (unresolved.push('style'), null)
      const offset = has('textDecorationOffset') ? (source.textDecorationOffset as { unit: string; value?: number } | null) : (unresolved.push('offset'), null)
      const thickness = has('textDecorationThickness') ? (source.textDecorationThickness as { unit: string; value?: number } | null) : (unresolved.push('thickness'), null)
      const skipInk = has('textDecorationSkipInk') ? (source.textDecorationSkipInk as boolean | null) : (unresolved.push('skipInk'), null)
      const color = has('textDecorationColor') ? (source.textDecorationColor as { value: unknown } | null) : (unresolved.push('color'), null)
      const value: Record<string, unknown> = {}
      if (style) value.style = style.toLowerCase()
      if (thickness) value.thickness = thickness
      if (offset) value.offset = offset
      if (skipInk !== null && skipInk !== undefined) value.skipInk = skipInk
      if (color) value.color = color.value === 'AUTO' ? 'auto' : color.value
      const css: Record<string, string> = {}
      if (style) css['text-decoration-style'] = style.toLowerCase()
      const thicknessCss = textDecorationLengthCss(thickness); if (thicknessCss) css['text-decoration-thickness'] = thicknessCss
      const offsetCss = textDecorationLengthCss(offset); if (offsetCss) css['text-underline-offset'] = offsetCss
      if (skipInk !== null && skipInk !== undefined) css['text-decoration-skip-ink'] = skipInk ? 'auto' : 'none'
      if (color) css['text-decoration-color'] = color.value === 'AUTO' ? 'currentColor' : 'rgba-paint'
      const buildReady = Object.keys(css).length > 0
      return {
        status: unresolved.length > 0 && Object.keys(value).length === 0 ? 'unresolved' : 'resolved',
        value, unit: 'detail', css, cssProperties: Object.keys(css), buildReady,
        ...(unresolved.length > 0 ? { unresolved } : {}),
      }
    }

    // #5 — Font stack fallbacks
    const FONT_STACK_FALLBACKS: Record<string, string[]> = {
      // Sans-serif families
      'Inter': ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      'Roboto': ['Roboto', 'system-ui', '-apple-system', '"Segoe UI"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      'SF Pro': ['"SF Pro"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      'Helvetica Neue': ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
      'Arial': ['Arial', '"Helvetica Neue"', 'Helvetica', 'sans-serif'],
    }
    const GENERIC_FAMILIES: Record<string, string[]> = {
      sansSerif: ['system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      serif: ['Georgia', '"Times New Roman"', '"Noto Serif"', 'serif'],
      monospace: ['"SF Mono"', '"Fira Code"', '"Cascadia Code"', 'Consolas', '"Courier New"', 'monospace'],
    }
    function fontStackFor(family: string): string[] {
      if (FONT_STACK_FALLBACKS[family]) return FONT_STACK_FALLBACKS[family]
      // Heuristic: detect serif/mono from name, else assume sans-serif
      const lower = family.toLowerCase()
      if (lower.includes('mono') || lower.includes('code') || lower.includes('consola')) return ['"' + family + '"'].concat(GENERIC_FAMILIES.monospace)
      if (lower.includes('serif') && !lower.includes('sans')) return ['"' + family + '"'].concat(GENERIC_FAMILIES.serif)
      return ['"' + family + '"'].concat(GENERIC_FAMILIES.sansSerif)
    }

    // #1 — Pre-assembled CSS class from typeRamp
    // #2 — Style codeSyntax (derive CSS class name for styles)
    function deriveStyleClassName(styleName: string, typePrefix?: string): string {
      // Use same word-splitting logic as variable codeSyntax but emit a dot-prefixed class name
      const parts = styleName.split('/').map((part) => part.trim()).filter(Boolean)
      const allWords: string[] = []
      if (typePrefix) allWords.push(typePrefix)
      for (const part of parts) for (const w of words(part)) allWords.push(w)
      return '.' + allWords.join('-')
    }
    // Lookup map: font family name → variable web name (from STRING variables in family/* groups)
    const familyVarLookup = new Map<string, string>()

    function assembleTextCssClass(styleName: string, ramp: Record<string, unknown>, fallbackCssByVariableId: ReadonlyMap<string, string> = new Map()): Record<string, unknown> {
      const selector = deriveStyleClassName(styleName)
      const declarations: string[] = []
      const variableReferences: string[] = []
      // Walk typeRamp entries; collect build-ready CSS declarations
      for (const key of ['fontSize', 'lineHeight', 'letterSpacing', 'fontWeight', 'fontFamily', 'textCase', 'textDecoration', 'textDecorationDetail'] as const) {
        const entry = ramp[key] as Record<string, unknown> | undefined
        if (!entry) continue
        const build = entry.build as Record<string, unknown> | undefined
        if (!build || !build.buildReady) continue
        // textDecorationDetail spans multiple CSS properties (style/thickness/offset/skipInk/color)
        // rather than the single cssProperty/css pair the other keys use — token binding on these
        // is impossible in Figma, so no variable-reference branch applies here.
        if (key === 'textDecorationDetail') {
          const css = build.css as Record<string, string> | undefined
          if (css) for (const [prop, val] of Object.entries(css)) declarations.push(prop + ': ' + val)
          continue
        }
        if (!build.cssProperty || !build.css) continue
        // If bound to a variable, use the variable reference instead of the raw value
        const binding = entry.binding as Record<string, unknown> | undefined
        if (binding && binding.codeSyntax) {
          const cs = binding.codeSyntax as Record<string, Record<string, unknown>> | undefined
          const webName = cs?.WEB?.value as string | undefined
          if (webName) {
            const variableId = binding.variableId as string | undefined
            const fallback = variableId ? fallbackCssByVariableId.get(variableId) : undefined
            declarations.push(String(build.cssProperty) + ': var(' + webName + ', ' + String(fallback ?? build.css) + ')')
            variableReferences.push(webName)
            continue
          }
        }
        // For fontFamily: cross-reference STRING variables in family/* groups
        if (key === 'fontFamily' && typeof build.value === 'string') {
          const varName = familyVarLookup.get(build.value)
          if (varName) {
            declarations.push(String(build.cssProperty) + ': var(' + varName + ', ' + String(build.css) + ')')
            variableReferences.push(varName)
            continue
          }
        }
        declarations.push(String(build.cssProperty) + ': ' + String(build.css))
      }
      const css = selector + ' {\n' + declarations.map((d) => '  ' + d + ';').join('\n') + '\n}'
      return { selector, declarations, variableReferences, css, buildReady: declarations.length > 0 }
    }

    // Effect style → CSS build (with variable token resolution)
    type EffectLike = { type: string; color?: RGBA; offset?: { x: number; y: number }; radius: number; spread?: number; visible: boolean; boundVariables?: Record<string, VariableAlias> }
    type CssToken = { name: string; variableId: string }
    type EffectTokens = { color?: CssToken; radius?: CssToken; spread?: CssToken; offsetX?: CssToken; offsetY?: CssToken }
    async function resolveEffectTokens(effect: EffectLike): Promise<EffectTokens> {
      const bv = effect.boundVariables
      if (!bv) return {}
      const tokens: EffectTokens = {}
      for (const [key, alias] of Object.entries(bv)) {
        if (!isAlias(alias)) continue
        const variable = await getVariable(alias.id)
        if (!variable) continue
        const collection = await getCollection(variable.variableCollectionId)
        const webName = deriveCodeSyntax(variable.name, collection?.name ?? '', { ...variable.codeSyntax }).WEB.value
        const token = { name: webName, variableId: variable.id }
        if (key === 'color') tokens.color = token
        else if (key === 'radius') tokens.radius = token
        else if (key === 'spread') tokens.spread = token
        else if (key === 'offsetX') tokens.offsetX = token
        else if (key === 'offsetY') tokens.offsetY = token
      }
      return tokens
    }
    function effectToCss(effect: EffectLike, tokens: EffectTokens, fallbackCssByVariableId: ReadonlyMap<string, string> = new Map()): { cssProperty: string; css: string; variableReferences: string[] } | null {
      if (!effect.visible) return null
      const refs: string[] = []
      if (effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW') {
        const c = effect.color || { r: 0, g: 0, b: 0, a: 1 }
        const ox = effect.offset ? Math.round(effect.offset.x) : 0
        const oy = effect.offset ? Math.round(effect.offset.y) : 0
        const r = Math.round(effect.radius)
        const s = typeof effect.spread === 'number' ? Math.round(effect.spread) : 0
        const alpha = typeof c.a === 'number' ? c.a : 1
        const rawColor = alpha < 1 ? 'rgba(' + Math.round(c.r * 255) + ', ' + Math.round(c.g * 255) + ', ' + Math.round(c.b * 255) + ', ' + rounded(alpha) + ')' : colorToHex({ r: c.r, g: c.g, b: c.b })
        const ref = (token: CssToken, raw: string): string => { refs.push(token.name); return 'var(' + token.name + ', ' + (fallbackCssByVariableId.get(token.variableId) ?? raw) + ')' }
        const colorStr = tokens.color ? ref(tokens.color, rawColor) : rawColor
        const oxStr = tokens.offsetX ? ref(tokens.offsetX, ox + 'px') : ox + 'px'
        const oyStr = tokens.offsetY ? ref(tokens.offsetY, oy + 'px') : oy + 'px'
        const rStr = tokens.radius ? ref(tokens.radius, r + 'px') : r + 'px'
        const inset = effect.type === 'INNER_SHADOW' ? 'inset ' : ''
        let value = inset + oxStr + ' ' + oyStr + ' ' + rStr
        if (s !== 0 || tokens.spread) {
          const sStr = tokens.spread ? ref(tokens.spread, s + 'px') : s + 'px'
          value += ' ' + sStr
        }
        value += ' ' + colorStr
        return { cssProperty: 'box-shadow', css: value, variableReferences: refs }
      }
      if (effect.type === 'LAYER_BLUR') {
        const rStr = tokens.radius ? (refs.push(tokens.radius.name), 'var(' + tokens.radius.name + ', ' + (fallbackCssByVariableId.get(tokens.radius.variableId) ?? Math.round(effect.radius) + 'px') + ')') : Math.round(effect.radius) + 'px'
        return { cssProperty: 'filter', css: 'blur(' + rStr + ')', variableReferences: refs }
      }
      if (effect.type === 'BACKGROUND_BLUR') {
        const rStr = tokens.radius ? (refs.push(tokens.radius.name), 'var(' + tokens.radius.name + ', ' + (fallbackCssByVariableId.get(tokens.radius.variableId) ?? Math.round(effect.radius) + 'px') + ')') : Math.round(effect.radius) + 'px'
        return { cssProperty: 'backdrop-filter', css: 'blur(' + rStr + ')', variableReferences: refs }
      }
      return null
    }
    async function assembleEffectCssClass(styleName: string, effects: EffectLike[], fallbackCssByVariableId: ReadonlyMap<string, string> = new Map()): Promise<Record<string, unknown>> {
      const selector = deriveStyleClassName(styleName, 'effect')
      const grouped: Record<string, string[]> = {}
      const allDeclarations: string[] = []
      const allRefs: string[] = []
      for (const effect of effects) {
        const tokens = await resolveEffectTokens(effect)
        const result = effectToCss(effect, tokens, fallbackCssByVariableId)
        if (!result) continue
        if (!grouped[result.cssProperty]) grouped[result.cssProperty] = []
        grouped[result.cssProperty].push(result.css)
        for (const ref of result.variableReferences) allRefs.push(ref)
      }
      for (const prop of Object.keys(grouped)) {
        const separator = prop === 'box-shadow' ? ', ' : ' '
        allDeclarations.push(prop + ': ' + grouped[prop].join(separator))
      }
      const css = allDeclarations.length > 0 ? selector + ' {\n' + allDeclarations.map((d) => '  ' + d + ';').join('\n') + '\n}' : ''
      const effectDetails: (Record<string, unknown> | null)[] = []
      for (const e of effects) { if (e.visible) { const t = await resolveEffectTokens(e); effectDetails.push(effectToCss(e, t, fallbackCssByVariableId)) } }
      return { selector, declarations: allDeclarations, variableReferences: allRefs, css, buildReady: allDeclarations.length > 0, effects: effectDetails.filter(Boolean) }
    }

    // Grid style → CSS build (with variable token resolution)
    type GridLike = { pattern: string; alignment: string; count: number; gutterSize: number; offset: number; sectionSize: number; visible: boolean; boundVariables?: Record<string, VariableAlias> }
    type GridTokens = { gutterSize?: CssToken; count?: CssToken; offset?: CssToken; sectionSize?: CssToken }
    async function resolveGridTokens(grid: GridLike): Promise<GridTokens> {
      const bv = grid.boundVariables
      if (!bv) return {}
      const tokens: GridTokens = {}
      for (const [key, alias] of Object.entries(bv)) {
        if (!isAlias(alias)) continue
        const variable = await getVariable(alias.id)
        if (!variable) continue
        const collection = await getCollection(variable.variableCollectionId)
        const webName = deriveCodeSyntax(variable.name, collection?.name ?? '', { ...variable.codeSyntax }).WEB.value
        const token = { name: webName, variableId: variable.id }
        if (key === 'gutterSize') tokens.gutterSize = token
        else if (key === 'count') tokens.count = token
        else if (key === 'offset') tokens.offset = token
        else if (key === 'sectionSize') tokens.sectionSize = token
      }
      return tokens
    }
    async function assembleGridCssClass(styleName: string, grids: GridLike[], fallbackCssByVariableId: ReadonlyMap<string, string> = new Map()): Promise<Record<string, unknown>> {
      const selector = deriveStyleClassName(styleName, 'grid')
      const declarations: string[] = []
      const allRefs: string[] = []
      const gridSpecs: Record<string, unknown>[] = []
      for (const grid of grids) {
        if (!grid.visible) continue
        const tokens = await resolveGridTokens(grid)
        if (grid.pattern === 'COLUMNS') {
          const count = grid.count > 0 ? grid.count : 'auto-fill'
          const colWidth = grid.sectionSize > 0 ? grid.sectionSize + 'px' : '1fr'
          const template = typeof count === 'number' ? 'repeat(' + count + ', 1fr)' : 'repeat(' + count + ', minmax(' + colWidth + ', 1fr))'
          declarations.push('display: grid')
          declarations.push('grid-template-columns: ' + template)
          if (grid.gutterSize > 0 || tokens.gutterSize) {
            const fallback = grid.gutterSize + 'px'
            if (tokens.gutterSize) { allRefs.push(tokens.gutterSize.name); declarations.push('column-gap: var(' + tokens.gutterSize.name + ', ' + (fallbackCssByVariableId.get(tokens.gutterSize.variableId) ?? fallback) + ')') }
            else declarations.push('column-gap: ' + fallback)
          }
          if (grid.offset > 0 || tokens.offset) {
            if (grid.alignment !== 'STRETCH') {
              const fallback = grid.offset + 'px'
              if (tokens.offset) { allRefs.push(tokens.offset.name); declarations.push('padding-inline: var(' + tokens.offset.name + ', ' + (fallbackCssByVariableId.get(tokens.offset.variableId) ?? fallback) + ')') }
              else declarations.push('padding-inline: ' + fallback)
            }
          }
          gridSpecs.push({ pattern: 'columns', count: grid.count, gutter: grid.gutterSize, gutterToken: tokens.gutterSize?.name || null, offset: grid.offset, offsetToken: tokens.offset?.name || null, sectionSize: grid.sectionSize, alignment: grid.alignment.toLowerCase(), cssProperty: 'grid-template-columns', css: template })
        } else if (grid.pattern === 'ROWS') {
          const count = grid.count > 0 ? grid.count : 'auto-fill'
          const template = typeof count === 'number' ? 'repeat(' + count + ', 1fr)' : 'repeat(' + count + ', auto)'
          declarations.push('grid-template-rows: ' + template)
          if (grid.gutterSize > 0 || tokens.gutterSize) {
            const fallback = grid.gutterSize + 'px'
            if (tokens.gutterSize) { allRefs.push(tokens.gutterSize.name); declarations.push('row-gap: var(' + tokens.gutterSize.name + ', ' + (fallbackCssByVariableId.get(tokens.gutterSize.variableId) ?? fallback) + ')') }
            else declarations.push('row-gap: ' + fallback)
          }
          if (grid.offset > 0 || tokens.offset) {
            const fallback = grid.offset + 'px'
            if (tokens.offset) { allRefs.push(tokens.offset.name); declarations.push('padding-block: var(' + tokens.offset.name + ', ' + (fallbackCssByVariableId.get(tokens.offset.variableId) ?? fallback) + ')') }
            else declarations.push('padding-block: ' + fallback)
          }
          gridSpecs.push({ pattern: 'rows', count: grid.count, gutter: grid.gutterSize, gutterToken: tokens.gutterSize?.name || null, offset: grid.offset, offsetToken: tokens.offset?.name || null, alignment: grid.alignment.toLowerCase(), cssProperty: 'grid-template-rows', css: template })
        } else if (grid.pattern === 'GRID') {
          if (grid.sectionSize > 0) {
            declarations.push('display: grid')
            declarations.push('grid-template-columns: repeat(auto-fill, ' + grid.sectionSize + 'px)')
            if (grid.gutterSize > 0 || tokens.gutterSize) {
              const fallback = grid.gutterSize + 'px'
              if (tokens.gutterSize) { allRefs.push(tokens.gutterSize.name); declarations.push('gap: var(' + tokens.gutterSize.name + ', ' + (fallbackCssByVariableId.get(tokens.gutterSize.variableId) ?? fallback) + ')') }
              else declarations.push('gap: ' + fallback)
            }
          }
          gridSpecs.push({ pattern: 'grid', cellSize: grid.sectionSize, gutter: grid.gutterSize, gutterToken: tokens.gutterSize?.name || null, cssProperty: 'grid-template-columns', css: 'repeat(auto-fill, ' + grid.sectionSize + 'px)' })
        }
      }
      const css = declarations.length > 0 ? selector + ' {\n' + declarations.map((d) => '  ' + d + ';').join('\n') + '\n}' : ''
      return { selector, declarations, variableReferences: allRefs, css, buildReady: declarations.length > 0, grids: gridSpecs }
    }

    // #6 — Text style inheritance / diff detection
    function detectStyleInheritance(textStyles: ExportStyle[]): Record<string, { basedOn: string; diff: Record<string, { from: unknown; to: unknown }> }> {
      const inheritance: Record<string, { basedOn: string; diff: Record<string, { from: unknown; to: unknown }> }> = {}
      // Group styles by their group path (family)
      const families: Record<string, ExportStyle[]> = {}
      for (const s of textStyles) {
        const familyKey = s.group.join('/')
        if (!families[familyKey]) families[familyKey] = []
        families[familyKey].push(s)
      }
      for (const familyKey of Object.keys(families)) {
        const family = families[familyKey]
        if (family.length < 2) continue
        // Find the base style: prefer "default", "regular", or "base" leaf name; otherwise first by name sort
        const base = family.find((s) => /^(default|regular|base|normal)$/i.test(s.leafName)) || family.sort((a, b) => a.name.localeCompare(b.name))[0]
        if (!base || !base.typeRamp) continue
        const baseRamp = base.typeRamp as Record<string, Record<string, unknown>>
        for (const s of family) {
          if (s.id === base.id || !s.typeRamp) continue
          const ramp = s.typeRamp as Record<string, Record<string, unknown>>
          const diff: Record<string, { from: unknown; to: unknown }> = {}
          for (const prop of ['fontSize', 'lineHeight', 'letterSpacing', 'fontWeight', 'fontFamily', 'fontStyle', 'textCase', 'textDecoration', 'textDecorationDetail']) {
            const baseBuild = (baseRamp[prop] as Record<string, unknown> | undefined)?.build as Record<string, unknown> | undefined
            const thisBuild = (ramp[prop] as Record<string, unknown> | undefined)?.build as Record<string, unknown> | undefined
            if (!baseBuild || !thisBuild) continue
            const baseVal = baseBuild.css ?? baseBuild.value
            const thisVal = thisBuild.css ?? thisBuild.value
            // textDecorationDetail's css/value are objects (multi-property); compare by content, not reference
            const changed = typeof baseVal === 'object' && baseVal !== null ? JSON.stringify(baseVal) !== JSON.stringify(thisVal) : baseVal !== thisVal
            if (changed) diff[prop] = { from: baseVal, to: thisVal }
          }
          if (Object.keys(diff).length > 0 && Object.keys(diff).length < 6) {
            // Only emit if it's a partial override, not a completely different style
            inheritance[s.name] = { basedOn: base.name, diff }
          }
        }
      }
      return inheritance
    }

    const [localCollections, paintStyles, textStyles, effectStyles, gridStyles] = await Promise.all([
      figma.variables.getLocalVariableCollectionsAsync(), figma.getLocalPaintStylesAsync(), figma.getLocalTextStylesAsync(), figma.getLocalEffectStylesAsync(), figma.getLocalGridStylesAsync(),
    ])
    for (const collection of localCollections) collectionCache.set(collection.id, collection)

    function recordAliases(value: unknown, node: SceneNode): void {
      if (isAlias(value)) { const item = usageFor(value.id); item.directOccurrences += 1; addConsumer(item.directNodes, node, 1); return }
      if (Array.isArray(value)) { for (const child of value) recordAliases(child, node); return }
      if (typeof value === 'object' && value !== null) for (const child of Object.values(value)) recordAliases(child, node)
    }
    let loadedPages = 0
    const specEntries: SpecEntry[] = []
    const builtReferenceEntries: BuiltReferenceEntry[] = []
    const annotationsByNode: Record<string, AnnotationEntry[]> = {}
    const mixedStrokeCaps: string[] = []
    const componentEntries: ComponentEntry[] = []
    for (const page of figma.root.children) {
      await page.loadAsync()
      const nodes = page.findAll()
      loadedPages += 1
      const builtReferenceIds = new Set<string>()
      for (const node of nodes) {
        // Descendants of a built-reference node are part of that reference, not design: skip them too.
        let inReference = false
        for (let up = node.parent; up && up.type !== 'PAGE'; up = up.parent) if (builtReferenceIds.has(up.id)) { inReference = true; break }
        if (inReference) continue
        const kind = nodeKind(node.type)
        if (kind === 'spec') { specEntries.push(await readSpec(node, (figma as unknown as { spec?: SpecApi }).spec)); continue }
        if (kind === 'builtReference') { builtReferenceEntries.push({ id: node.id, name: node.name, type: node.type }); builtReferenceIds.add(node.id); continue }
        const componentItem = componentEntry(node, page.name)
        if (componentItem) componentEntries.push(componentItem)
        if ('boundVariables' in node && node.boundVariables) recordAliases(node.boundVariables, node)
        if ('annotations' in node && node.annotations.length > 0) annotationsByNode[node.id] = annotationEntries(node)
        if ('strokeCap' in node && node.strokeCap === figma.mixed) mixedStrokeCaps.push(node.id)
      }
      figma.ui.postMessage({ type: 'progress', runId, current: loadedPages, total: figma.root.children.length, pageName: page.name })
    }
    // v18 only when the file holds specs or built-reference nodes; every other export stays v17, byte for byte.
    const hasSpecsOrBuiltReference = specEntries.length + builtReferenceEntries.length > 0
    const hasAnnotations = Object.keys(annotationsByNode).length > 0
    const hasComponents = componentEntries.length > 0
    const exportSchemaVersion = hasComponents ? EXPORT_SCHEMA_VERSION_WITH_COMPONENTS : hasAnnotations || mixedStrokeCaps.length > 0 ? EXPORT_SCHEMA_VERSION_WITH_ANNOTATIONS : hasSpecsOrBuiltReference ? EXPORT_SCHEMA_VERSION_WITH_SPECS : EXPORT_SCHEMA_VERSION
    const otherSchemaChangeNote = hasAnnotations || mixedStrokeCaps.length > 0 ? ANNOTATIONS_SCHEMA_CHANGE_NOTE : hasSpecsOrBuiltReference ? SPECS_SCHEMA_CHANGE_NOTE : SCHEMA_CHANGE_NOTE
    // Components join the note of what else the file carries (specs, annotations); they never replace it.
    const schemaChangeNote = hasComponents ? otherSchemaChangeNote + ' ' + COMPONENTS_SCHEMA_CHANGE_NOTE : otherSchemaChangeNote

    // Pre-scan STRING variables in family/* groups to populate familyVarLookup for CSS class font-family binding
    for (const collection of localCollections) {
      for (const variableId of collection.variableIds) {
        const variable = await getVariable(variableId)
        if (!variable || variable.resolvedType !== 'STRING') continue
        const groupLower = variable.name.split('/').slice(0, -1).map((g: string) => g.toLowerCase())
        if (!groupLower.includes('family')) continue
        // Read the default mode's value
        const vals = collection.isExtension ? await variable.valuesByModeForCollectionAsync(collection) : variable.valuesByMode
        const defaultVal = vals[collection.defaultModeId]
        if (typeof defaultVal === 'string' && defaultVal.trim()) {
          const webName = deriveCodeSyntax(variable.name, collection.name, { ...variable.codeSyntax }).WEB.value
          familyVarLookup.set(defaultVal.trim(), webName)
        }
      }
    }

    const styleGroups: Record<StyleType, BaseStyle[]> = { PAINT: paintStyles, TEXT: textStyles, EFFECT: effectStyles, GRID: gridStyles }
    const styleConsumers = new Map<string, StyleConsumers[]>()
    const rawStyleValues = new Map<string, unknown>()
    // Fingerprint-only: the raw Figma style object per id, so the later fingerprint styleState
    // loop (which iterates the derived ExportStyle array, not the raw Figma style) can still
    // read text-decoration source fields directly — see fingerprintStyleProperties.
    const rawStyleObjects = new Map<string, BaseStyle>()
    const styles: Record<StyleType, ExportStyle[]> = { PAINT: [], TEXT: [], EFFECT: [], GRID: [] }
    for (const type of ['PAINT', 'TEXT', 'EFFECT', 'GRID'] as const) for (const style of styleGroups[type]) {
      const consumers = await style.getStyleConsumersAsync()
      styleConsumers.set(style.id, consumers)
      let rawProperties: unknown
      if (style.type === 'PAINT') rawProperties = { paints: style.paints, boundVariables: style.boundVariables }
      else if (style.type === 'TEXT') rawProperties = { fontFamily: style.fontName.family, fontStyle: style.fontName.style, fontSize: style.fontSize, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing, paragraphSpacing: style.paragraphSpacing, paragraphIndent: style.paragraphIndent, textCase: style.textCase, textDecoration: style.textDecoration, textDecorationDetail: buildTextDecorationDetail(style).value, boundVariables: style.boundVariables }
      else if (style.type === 'EFFECT') rawProperties = { effects: style.effects, boundVariables: style.boundVariables }
      else rawProperties = { layoutGrids: style.layoutGrids, boundVariables: style.boundVariables }
      rawStyleValues.set(style.id, rawProperties)
      rawStyleObjects.set(style.id, style)
      const path = pathParts(style.name)
      const consumerMap = new Map<string, Consumer>()
      for (const consumer of consumers) addConsumer(consumerMap, consumer.node, 1)
      const pages = new Set([...consumerMap.values()].map((consumer) => consumer.pageId).filter(Boolean))
      const properties = await enrichAliases(rawProperties) as Record<string, unknown>
      const typeRamp = style.type === 'TEXT' ? await textStyleTypeRamp(style) : undefined
      if (style.type === 'TEXT') properties.typography = contextualTypography(style.fontSize, style.lineHeight, style.letterSpacing)
      // CSS class, codeSyntax, font stack — for TEXT, EFFECT, and GRID styles
      let cssClass: Record<string, unknown> | undefined
      let fontStack: string[] | undefined
      let fontStackCss: string | undefined
      // Type-specific prefix for scoped class names; TEXT uses no prefix (text style names are already descriptive)
      const typePrefix = style.type === 'EFFECT' ? 'effect' : style.type === 'GRID' ? 'grid' : undefined
      const styleCodeSyntax = { className: deriveStyleClassName(style.name, typePrefix) }
      if (style.type === 'TEXT' && typeRamp) {
        cssClass = assembleTextCssClass(style.name, typeRamp)
        fontStack = fontStackFor(style.fontName.family)
        fontStackCss = fontStack.join(', ')
      } else if (style.type === 'EFFECT') {
        cssClass = await assembleEffectCssClass(style.name, style.effects as unknown as EffectLike[])
      } else if (style.type === 'GRID') {
        cssClass = await assembleGridCssClass(style.name, style.layoutGrids as unknown as GridLike[])
      }
      styles[type].push({ id: style.id, key: style.key, name: style.name, group: path.group, leafName: path.leafName, description: style.description, descriptionMarkdown: style.descriptionMarkdown, remote: style.remote, publishStatus: await publishStatus(style), properties, ...(typeRamp ? { typeRamp } : {}), ...(cssClass ? { cssClass } : {}), codeSyntax: styleCodeSyntax, ...(fontStack ? { fontStack, fontStackCss } : {}), rawStyleProperties: rawStyleProperties(rawProperties), consumerCount: consumerMap.size, consumerPageCount: pages.size, topConsumers: rankedConsumers(consumerMap) })
    }

    const collections: ExportCollection[] = []
    const variableState: unknown[] = []
    const variableSnapshots: SnapshotItem[] = []
    const deviceWidths = new Map<string, number>()
    const deviceHeights = new Map<string, number>()
    let widthRefVar: Variable | null = null
    let heightRefVar: Variable | null = null
    for (const candidateCollection of localCollections) {
      for (const variableId of candidateCollection.variableIds) {
        const candidate = await getVariable(variableId)
        if (!candidate) continue
        const nameWords = words(candidate.name)
        const lastTwo = nameWords.slice(-2).join('/')
        const isWidth = lastTwo === 'device/width'
        const isHeight = (nameWords.includes('device') || nameWords.includes('screen')) && nameWords.includes('height') && nameWords.includes('full')
        if (!isWidth && !isHeight) continue
        if (isWidth) widthRefVar = candidate
        if (isHeight) heightRefVar = candidate
        const values = candidateCollection.isExtension ? await candidate.valuesByModeForCollectionAsync(candidateCollection) : candidate.valuesByMode
        for (const mode of candidateCollection.modes) {
          const raw = values[mode.modeId]
          const resolved = isAlias(raw) ? (await resolveAlias(raw, new Map([[candidateCollection.id, mode.modeId]]))).terminalValue : raw
          if (typeof resolved !== 'number' || !Number.isFinite(resolved)) continue
          const target = isWidth ? deviceWidths : deviceHeights
          target.set(mode.modeId, resolved)
          const family = words(mode.name)[0]
          if (family === 'sm' || family === 'md' || family === 'lg' || family === 'xl') target.set(family, resolved)
        }
      }
    }
    // Build viewport-eligible group prefixes from reference variables and descriptions
    // Viewport eligibility: per-group for height family, per-variable for width reference, per-description for anything
    const viewportEligibleGroups = new Map<string, 'width' | 'height'>()
    const viewportEligibleNames = new Set<string>()
    if (widthRefVar) viewportEligibleNames.add(widthRefVar.name)
    if (heightRefVar) { const p = heightRefVar.name.split('/').slice(0, -1).join('/'); if (p) viewportEligibleGroups.set(p, 'height'); viewportEligibleNames.add(heightRefVar.name) }
    const viewportDescriptionValidation: { variable: string; descAxis: string; descPercent: number; derivedFraction: number | null; derivedStrategy: string | null; status: 'match' | 'mismatch' | 'no-derivation' }[] = []
    for (const col of localCollections) { for (const vid of col.variableIds) { const v = await getVariable(vid); if (!v?.description) continue; const vp = parseViewportDescription(v.description); if (vp) { const prefix = v.name.split('/').slice(0, -1).join('/'); if (prefix && !viewportEligibleGroups.has(prefix)) viewportEligibleGroups.set(prefix, vp.axis) } } }
    const cohortValues = new Map<string, number[]>()
    const addCohortValue = (key: string, value: unknown): void => { if (typeof value !== 'number' || !Number.isFinite(value)) return; const values = cohortValues.get(key) ?? []; values.push(value); cohortValues.set(key, values) }
    for (const candidateCollection of localCollections) for (const variableId of candidateCollection.variableIds) {
      const variable = await getVariable(variableId)
      if (!variable || variable.resolvedType !== 'FLOAT') continue
      const values = candidateCollection.isExtension ? await variable.valuesByModeForCollectionAsync(candidateCollection) : variable.valuesByMode
      for (const mode of candidateCollection.modes) {
        const raw = values[mode.modeId]
        if (isAlias(raw)) {
          const resolution = await resolveAlias(raw, new Map([[candidateCollection.id, mode.modeId]]))
          const terminal = resolution.chain[resolution.chain.length - 1]
          if (terminal) addCohortValue(cohortKey({ key: terminal.collectionKey, id: terminal.collectionId }, terminal.variableName), resolution.terminalValue)
        } else addCohortValue(cohortKey(candidateCollection, variable.name), raw)
      }
    }
    const cohortScales = new Map([...cohortValues].map(([key, values]) => [key, inferScale(values)]))

    // Pre-build per-collection variable name → Variable lookup for font-size association (#1)
    const collectionVarByName = new Map<string, Map<string, Variable>>()
    for (const coll of localCollections) {
      const nameMap = new Map<string, Variable>()
      for (const vid of coll.variableIds) {
        const v = await getVariable(vid)
        if (v && v.resolvedType === 'FLOAT') nameMap.set(v.name, v)
      }
      collectionVarByName.set(coll.id, nameMap)
    }
    /** Derive the font-size variable associated with a letter-spacing or line-height variable.
     *  Patterns:
     *    letter-spacing/<step>       → size/<step>        (primitives)
     *    line-height/<fam>/<step>    → size/<step>        (primitives)
     *    text/<fam>/letter-spacing-<step> → text/<fam>/font-size-<step> (layout)
     *    text/<fam>/line-height-<step>    → text/<fam>/font-size-<step> (layout)  */
    function findAssociatedFontSizeVar(varName: string, collectionId: string): Variable | null {
      const nameMap = collectionVarByName.get(collectionId)
      if (!nameMap) return null
      const parts = varName.split('/')
      // Layout pattern: text/<fam>/<prop>-<step> → text/<fam>/font-size-<step>
      const leafIdx = parts.length - 1
      const leaf = parts[leafIdx]
      const lsMatch = leaf.match(/^letter-spacing-(.+)$/)
      if (lsMatch) { const candidate = [...parts.slice(0, leafIdx), 'font-size-' + lsMatch[1]].join('/'); return nameMap.get(candidate) ?? null }
      const lhMatch = leaf.match(/^line-height-(.+)$/)
      if (lhMatch) { const candidate = [...parts.slice(0, leafIdx), 'font-size-' + lhMatch[1]].join('/'); return nameMap.get(candidate) ?? null }
      // Primitives pattern: letter-spacing/<step> → size/<step>
      if (parts[0] === 'letter-spacing' && parts.length === 2) return nameMap.get('size/' + parts[1]) ?? null
      // Primitives pattern: line-height/<fam>/<step> → size/<step>
      if (parts[0] === 'line-height' && parts.length === 3) return nameMap.get('size/' + parts[2]) ?? null
      if (parts[0] === 'line-height' && parts.length === 2) return nameMap.get('size/' + parts[1]) ?? null
      return null
    }
    /** Resolve a font-size variable's terminal numeric value for a given mode. */
    async function resolveFontSizeForMode(fsVar: Variable, collection: VariableCollection, modeId: string): Promise<number | undefined> {
      const ext = collection.isExtension ? collection as unknown as ExtendedVariableCollection : null
      const values = ext ? await fsVar.valuesByModeForCollectionAsync(collection) : fsVar.valuesByMode
      const raw = values[modeId]
      if (typeof raw === 'number') return raw
      if (isAlias(raw)) {
        const resolution = await resolveAlias(raw, new Map([[collection.id, modeId]]))
        if (typeof resolution.terminalValue === 'number') return resolution.terminalValue
      }
      return undefined
    }

    for (const collection of localCollections) {
      const extension = collection.isExtension ? collection as unknown as ExtendedVariableCollection : null
      const collectionModeMapping = modeMappings(collection.name, collection.modes, deviceWidths, deviceHeights)
      const modes = collection.modes.map((mode) => { const parentModeId = extension?.modes.find((item) => item.modeId === mode.modeId)?.parentModeId; return { id: mode.modeId, name: mode.name, ...(parentModeId ? { parentModeId } : {}) } })
      const exportVariables: ExportVariable[] = []
      for (const variableId of collection.variableIds) {
        const variable = await getVariable(variableId)
        if (!variable) continue
        const effectiveValues = collection.isExtension ? await variable.valuesByModeForCollectionAsync(collection) : variable.valuesByMode
        const drafts: { mode: { modeId: string; name: string }; raw: VariableValue | undefined; alias?: AliasResolution; numericValue?: number; parentModeId?: string; inherited: boolean; overridden: boolean }[] = []
        for (const mode of collection.modes) {
          const raw = effectiveValues[mode.modeId]
          const overridden = extension !== null && Object.prototype.hasOwnProperty.call(extension.variableOverrides[variable.id] ?? {}, mode.modeId)
          const inherited = extension !== null && !overridden
          let alias: AliasResolution | undefined
          recordDependencies(raw)
          if (isAlias(raw)) alias = await resolveAlias(raw, new Map([[collection.id, mode.modeId]]))
          const parentModeId = extension?.modes.find((item) => item.modeId === mode.modeId)?.parentModeId
          const terminalValue = alias ? alias.terminalValue : raw
          drafts.push({ mode, raw, ...(alias ? { alias } : {}), ...(typeof terminalValue === 'number' ? { numericValue: terminalValue } : {}), ...(parentModeId ? { parentModeId } : {}), inherited, overridden })
        }
        // Font-size association: find the font-size variable for letter-spacing and line-height (#1)
        const associatedFontSizeVar = findAssociatedFontSizeVar(variable.name, collection.id)
        // Pre-resolve font-size terminal per mode (undefined when not applicable)
        const fontSizePerMode = new Map<string, number | undefined>()
        if (associatedFontSizeVar) {
          for (const draft of drafts) {
            fontSizePerMode.set(draft.mode.modeId, await resolveFontSizeForMode(associatedFontSizeVar, collection, draft.mode.modeId))
          }
        }
        const hintFor = (draft: typeof drafts[number], value?: number): UnitHint => { const terminal = draft.alias?.chain[draft.alias.chain.length - 1]; const inheritedFrom = terminal ? { variableId: terminal.variableId, variableKey: terminal.variableKey, variableName: terminal.variableName, collectionId: terminal.collectionId, collectionKey: terminal.collectionKey, collectionName: terminal.collectionName, resolutionStatus: draft.alias!.status } as InheritedFrom : undefined; const scaleKey = terminal ? cohortKey({ key: terminal.collectionKey, id: terminal.collectionId }, terminal.variableName) : cohortKey(collection, variable.name); const scale = cohortScales.get(scaleKey); const fontSize = fontSizePerMode.get(draft.mode.modeId); return inferUnitHint(terminal?.variableType ?? variable.resolvedType, terminal?.scopes ?? variable.scopes, terminal ? terminal.variableName + '/' + terminal.collectionName : variable.name, value, fontSize, scale, inheritedFrom) }
        const modeValues: ExportModeValue[] = []
        for (const draft of drafts) {
          const unitHint = hintFor(draft, draft.numericValue)
          const raw = safeValue(draft.raw)
          const requestedModes = new Map<string, string>([[collection.id, draft.mode.modeId]])
          draft.alias?.resolutionContext.forEach((context) => requestedModes.set(context.collectionId, context.modeId))
          const build = variable.resolvedType === 'COLOR' ? await colorBuild(draft.raw, draft.alias, requestedModes) : buildCell(draft.numericValue ?? raw, unitHint)
          modeValues.push({ modeId: draft.mode.modeId, modeName: draft.mode.name, ...(draft.parentModeId ? { parentModeId: draft.parentModeId } : {}), raw, ...(draft.alias ? { alias: draft.alias } : {}), unitHint, build, effective: true, inherited: draft.inherited, overridden: draft.overridden })
        }
        const comparison = modeValues.map((item) => canonicalSerialize(item.alias?.terminalValue ?? item.raw))
        const path = pathParts(variable.name)
        const itemUsage = usageFor(variable.id)
        const codeSyntax = deriveCodeSyntax(variable.name, collection.name, { ...variable.codeSyntax })
        const derivedCodeNames = deriveCodeSyntax(variable.name, collection.name, {})
        const exported: ExportVariable = {
          id: variable.id, key: variable.key, name: variable.name, group: path.group, leafName: path.leafName, type: variable.resolvedType, description: variable.description, scopes: [...variable.scopes], hiddenFromPublishing: variable.hiddenFromPublishing,
          effectivelyHiddenFromPublishing: collection.hiddenFromPublishing || variable.hiddenFromPublishing, remote: variable.remote, publishStatus: await publishStatus(variable), codeSyntax, unitHint: hintFor(drafts[0]), modes: modeValues, differsAcrossModes: new Set(comparison).size > 1,
          usage: { variableId: variable.id, variableName: variable.name, directBindingOccurrences: itemUsage.directOccurrences, directBindingUniqueConsumerNodes: 0, directBindingPageCount: 0, dependencyReferences: itemUsage.dependencies, styleDefinitionBindings: itemUsage.styleBindings, styleMediatedUniqueConsumerNodes: 0, styleMediatedPageCount: 0, topConsumers: [] },
        }
        // Responsive behavior: extended to all dimensional FLOAT variables (including device/viewport names)
        const isDimensional = variable.resolvedType === 'FLOAT' && (variable.scopes.some((s) => ['GAP', 'WIDTH_HEIGHT', 'FONT_SIZE', 'LINE_HEIGHT', 'LETTER_SPACING', 'CORNER_RADIUS'].includes(s)) || /gap|grid|spacing|padding|margin|size|font|radius|dimension|device|viewport/i.test(variable.name))
        const numericModeValues = drafts.map((d) => d.numericValue).filter((v): v is number => v !== undefined)
        const modeValuesVary = numericModeValues.length > 1 && numericModeValues.some((v) => Math.abs(v - numericModeValues[0]) > 1e-4)
        const hasViewportContext = collectionModeMapping.some((m) => m.widthPx !== null || m.heightPx !== null)
        const varGroupPrefix = variable.name.split('/').slice(0, -1).join('/')
        const isViewportEligible = viewportEligibleNames.has(variable.name) || viewportEligibleGroups.has(varGroupPrefix)
        if (isDimensional && drafts.length > 1) {
          if (!modeValuesVary) {
            // Constant dimensional token across all modes — explicitly fixed
            const fixedRem = numericModeValues.length > 0 ? rounded(numericModeValues[0] / 16) : null
            exported.responsiveBehavior = { policyVersion: RESPONSIVE_POLICY_VERSION, rules: [fixedRem !== null ? fixedRule('default', [], fixedRem) : { layoutVariant: 'default', strategy: 'fixed', samples: [] }] }
          } else if (hasViewportContext) {
            const samples = drafts.map((draft, index): ResponsiveSample => { const mapping = collectionModeMapping[index]; return { modeId: draft.mode.modeId, modeName: draft.mode.name, family: mapping?.family ?? null, widthPx: mapping?.widthPx ?? null, heightPx: mapping?.heightPx ?? null, layoutVariant: mapping?.layoutVariant ?? 'default', rawPx: draft.numericValue ?? null, buildRem: draft.numericValue === undefined ? null : rounded(draft.numericValue / 16) } })
            const rules = responsiveRules(samples, isViewportEligible)
            if (rules.some((r) => r.strategy !== 'fixed' && r.strategy !== 'sample-only')) {
              exported.responsiveBehavior = { policyVersion: RESPONSIVE_POLICY_VERSION, rules }
            }
          }
          // Viewport description cross-check
          const descVp = parseViewportDescription(variable.description)
          if (descVp) {
            const vpRule = exported.responsiveBehavior?.rules.find((r) => r.strategy === 'viewport-width' || r.strategy === 'viewport-height')
            if (vpRule && vpRule.viewportFraction !== undefined) {
              const derivedPercent = Math.round(vpRule.viewportFraction * 100)
              viewportDescriptionValidation.push({ variable: variable.name, descAxis: descVp.axis, descPercent: descVp.percent, derivedFraction: vpRule.viewportFraction, derivedStrategy: vpRule.strategy, status: derivedPercent === descVp.percent ? 'match' : 'mismatch' })
            } else {
              viewportDescriptionValidation.push({ variable: variable.name, descAxis: descVp.axis, descPercent: descVp.percent, derivedFraction: null, derivedStrategy: null, status: 'no-derivation' })
            }
          }
        }
        // Font weight numeric: resolve STRING variables in weight/* groups to CSS numeric weight
        if (variable.resolvedType === 'STRING') {
          const groupLower = path.group.map((g) => g.toLowerCase())
          if (groupLower.includes('weight') || path.leafName.toLowerCase().includes('weight')) {
            // Use the default mode's resolved string value as the style name
            const defaultModeValue = modeValues.find((m) => m.modeId === collection.defaultModeId)
            const styleName = typeof defaultModeValue?.raw === 'string' ? defaultModeValue.raw : path.leafName
            const wr = resolveNumericWeight(styleName)
            exported.fontWeightNumeric = { numeric: wr.numeric, confidence: wr.confidence, sourceStyleName: styleName, css: String(wr.numeric), cssProperty: 'font-weight', ...(wr.confidence === 'low' ? { unresolved: true } : {}) }
          }
        }
        exportVariables.push(exported)
        const manualCodeSyntax = { ...variable.codeSyntax }
        const stateModes = collection.modes.map((mode) => ({ id: mode.modeId, name: mode.name, parentModeId: extension?.modes.find((item) => item.modeId === mode.modeId)?.parentModeId ?? null, raw: aliasesAsIds(effectiveValues[mode.modeId]) }))
        variableState.push({ identity: identity(variable), id: variable.id, key: variable.key, name: variable.name, collection: { identity: identity(collection), id: collection.id, key: collection.key, name: collection.name }, type: variable.resolvedType, scopes: [...variable.scopes].sort(), codeSyntax: manualCodeSyntax, modes: stateModes })
        const aliasTargets: string[] = []; stateModes.forEach((mode, index) => collectAliasTargets(effectiveValues[collection.modes[index].modeId], `modes.${mode.id}`, aliasTargets))
        const responsiveStrategySig = exported.responsiveBehavior ? sha256(canonicalSerialize(exported.responsiveBehavior.rules.map((r) => ({ lv: r.layoutVariant, s: r.strategy })).sort((a, b) => (a.lv ?? '').localeCompare(b.lv ?? '')))) : undefined
        variableSnapshots.push({ identity: identity(variable), id: variable.id, key: variable.key, name: variable.name, collectionName: collection.name, valueSignature: sha256(canonicalSerialize(stateModes.map((mode, index) => ({ modeId: mode.id, raw: withoutAliases(effectiveValues[collection.modes[index].modeId]) })))), aliasSignature: sha256(canonicalSerialize(aliasTargets.sort())), descriptionSignature: sha256(variable.description || ''), ...(responsiveStrategySig ? { responsiveStrategySig } : {}), derivedCodeNames: { WEB: derivedCodeNames.WEB.value, ANDROID: derivedCodeNames.ANDROID.value, iOS: derivedCodeNames.iOS.value } })
      }
      collections.push({ id: collection.id, key: collection.key, name: collection.name, modes, defaultModeId: collection.defaultModeId, hiddenFromPublishing: collection.hiddenFromPublishing, remote: collection.remote, publishStatus: await publishStatus(collection), isExtension: collection.isExtension, ...(extension ? { parentVariableCollectionId: extension.parentVariableCollectionId, rootVariableCollectionId: extension.rootVariableCollectionId } : {}), modeMapping: collectionModeMapping, groups: variableGroupSummaries(exportVariables), variables: exportVariables })
    }

    for (const type of ['PAINT', 'TEXT', 'EFFECT', 'GRID'] as const) for (const style of styles[type]) {
      const boundIds = new Set<string>(); collectAliasIds(style.properties, boundIds)
      const consumers = styleConsumers.get(style.id) ?? []
      for (const variableId of boundIds) { const item = usageFor(variableId); for (const consumer of consumers) addConsumer(item.styleNodes, consumer.node, 1) }
    }
    for (const collection of collections) for (const variable of collection.variables) {
      const item = usageFor(variable.id)
      variable.usage = { variableId: variable.id, variableName: variable.name, directBindingOccurrences: item.directOccurrences, directBindingUniqueConsumerNodes: item.directNodes.size, directBindingPageCount: new Set([...item.directNodes.values()].map((consumer) => consumer.pageId).filter(Boolean)).size, dependencyReferences: item.dependencies, styleDefinitionBindings: item.styleBindings, styleMediatedUniqueConsumerNodes: item.styleNodes.size, styleMediatedPageCount: new Set([...item.styleNodes.values()].map((consumer) => consumer.pageId).filter(Boolean)).size, topConsumers: rankedConsumers(item.directNodes, item.styleNodes) }
    }

    // CSS class fallbacks must be byte-for-byte identical to the exported default-mode build cell.
    const fallbackCssByVariableId = new Map<string, string>()
    for (const collection of collections) for (const variable of collection.variables) {
      const mode = variable.modes.find((item) => item.modeId === collection.defaultModeId)
      const css = mode?.build.status === 'resolved' ? mode.build.css ?? mode.build.literal : undefined
      if (css) fallbackCssByVariableId.set(variable.id, String(css))
    }
    for (const style of styles.TEXT) if (style.typeRamp) style.cssClass = assembleTextCssClass(style.name, style.typeRamp, fallbackCssByVariableId)
    for (const style of styles.EFFECT) {
      const raw = rawStyleValues.get(style.id) as { effects?: EffectLike[] } | undefined
      style.cssClass = await assembleEffectCssClass(style.name, raw?.effects ?? [], fallbackCssByVariableId)
    }
    for (const style of styles.GRID) {
      const raw = rawStyleValues.get(style.id) as { layoutGrids?: GridLike[] } | undefined
      style.cssClass = await assembleGridCssClass(style.name, raw?.layoutGrids ?? [], fallbackCssByVariableId)
    }

    const styleState: unknown[] = []
    const styleSnapshots: SnapshotItem[] = []
    for (const type of ['PAINT', 'TEXT', 'EFFECT', 'GRID'] as const) for (const style of styles[type]) {
      const raw = rawStyleValues.get(style.id)
      const rawStyleObject = rawStyleObjects.get(style.id)
      styleState.push({ identity: identity(style), id: style.id, key: style.key, type, name: style.name, properties: aliasesAsIds(fingerprintStyleProperties(type, rawStyleObject ?? style, raw)) })
      const aliasTargets: string[] = []; collectAliasTargets(raw, 'properties', aliasTargets)
      styleSnapshots.push({ identity: identity(style), id: style.id, key: style.key, name: style.name, valueSignature: sha256(canonicalSerialize(withoutAliases(raw))), aliasSignature: sha256(canonicalSerialize(aliasTargets.sort())) })
    }
    variableState.sort((left, right) => String((left as { identity: string }).identity).localeCompare(String((right as { identity: string }).identity)))
    styleState.sort((left, right) => String((left as { identity: string }).identity).localeCompare(String((right as { identity: string }).identity)))
    variableSnapshots.sort((left, right) => left.identity.localeCompare(right.identity)); styleSnapshots.sort((left, right) => left.identity.localeCompare(right.identity))
    const designSystemStateHash = sha256(canonicalSerialize({ variables: variableState, styles: styleState }))
    const generatedAt = new Date().toISOString()
    const previousSnapshot = loadSnapshot()
    const variableChanges = compareItems(previousSnapshot?.variables ?? [], variableSnapshots)
    const styleChanges = compareItems(previousSnapshot?.styles ?? [], styleSnapshots)
    // Policy version diffs
    const policyChanges: PolicyChange[] = []
    if (previousSnapshot) {
      if (previousSnapshot.namingPolicyVersion && previousSnapshot.namingPolicyVersion !== NAMING_POLICY_VERSION) policyChanges.push({ field: 'naming', before: previousSnapshot.namingPolicyVersion, after: NAMING_POLICY_VERSION })
      if (previousSnapshot.unitsPolicyVersion && previousSnapshot.unitsPolicyVersion !== UNITS_POLICY_VERSION) policyChanges.push({ field: 'units', before: previousSnapshot.unitsPolicyVersion, after: UNITS_POLICY_VERSION })
      if (previousSnapshot.modePolicyVersion && previousSnapshot.modePolicyVersion !== MODE_POLICY_VERSION) policyChanges.push({ field: 'mode', before: previousSnapshot.modePolicyVersion, after: MODE_POLICY_VERSION })
      if (previousSnapshot.responsivePolicyVersion && previousSnapshot.responsivePolicyVersion !== RESPONSIVE_POLICY_VERSION) policyChanges.push({ field: 'responsive', before: previousSnapshot.responsivePolicyVersion, after: RESPONSIVE_POLICY_VERSION })
      if (previousSnapshot.typeRampPolicyVersion && previousSnapshot.typeRampPolicyVersion !== TYPE_RAMP_POLICY_VERSION) policyChanges.push({ field: 'typeRamp', before: previousSnapshot.typeRampPolicyVersion, after: TYPE_RAMP_POLICY_VERSION })
    }
    // Strategy diffs (compare responsiveStrategySig on variables that exist in both)
    const strategyChanges: StrategyChange[] = []
    if (previousSnapshot) {
      const prevByIdentity = new Map(previousSnapshot.variables.map((v) => [v.identity, v]))
      for (const curr of variableSnapshots) {
        const prev = prevByIdentity.get(curr.identity)
        if (prev && (prev.responsiveStrategySig || curr.responsiveStrategySig) && prev.responsiveStrategySig !== curr.responsiveStrategySig) {
          strategyChanges.push({ identity: curr.identity, name: curr.name, before: prev.responsiveStrategySig || 'none', after: curr.responsiveStrategySig || 'none' })
        }
      }
    }
    // Description diffs (compare descriptionSignature on variables that exist in both)
    const descriptionChanges: DescriptionChange[] = []
    if (previousSnapshot) {
      const prevByIdentity = new Map(previousSnapshot.variables.map((v) => [v.identity, v]))
      for (const curr of variableSnapshots) {
        const prev = prevByIdentity.get(curr.identity)
        if (prev && prev.descriptionSignature && curr.descriptionSignature && prev.descriptionSignature !== curr.descriptionSignature) {
          descriptionChanges.push({ identity: curr.identity, name: curr.name, before: prev.descriptionSignature, after: curr.descriptionSignature })
        }
      }
    }
    const changes: SnapshotChanges = { baseline: { available: previousSnapshot !== null, generatedAt: previousSnapshot?.generatedAt ?? null, designSystemStateHash: previousSnapshot?.designSystemStateHash ?? null }, variables: variableChanges, styles: styleChanges, policyChanges, strategyChanged: strategyChanges, descriptionChanges, summary: summarizeChanges(variableChanges, styleChanges, policyChanges, strategyChanges, descriptionChanges) }
    if (!previousSnapshot) { changes.variables.added = []; changes.styles.added = []; changes.strategyChanged = []; changes.summary = summarizeChanges(changes.variables, changes.styles, policyChanges, [], descriptionChanges) }
    changes.summary.schemaVersion = exportSchemaVersion
    changes.summary.schemaChangeNote = schemaChangeNote

    let companion: { expectedLastKnownContentHash: string | null; generatedAt: string | null; schema: string | null } = { expectedLastKnownContentHash: null, generatedAt: null, schema: null }
    try {
      const shared = JSON.parse(figma.root.getSharedPluginData(SHARED_NAMESPACE, 'designLatest') || 'null') as { contentHash?: string; generatedAt?: string; schema?: string } | null
      if (shared) companion = { expectedLastKnownContentHash: shared.contentHash ?? null, generatedAt: shared.generatedAt ?? null, schema: shared.schema ?? null }
    } catch { /* Companion metadata is optional. */ }

    const variableCount = collections.reduce((sum, collection) => sum + collection.variables.length, 0)
    const styleCount = Object.values(styles).reduce((sum, items) => sum + items.length, 0)
    const allDirectNodes = new Map<string, Consumer>(); const allStyleNodes = new Map<string, Consumer>()
    for (const item of usage.values()) { for (const consumer of item.directNodes.values()) allDirectNodes.set(consumer.nodeId, consumer); for (const consumer of item.styleNodes.values()) allStyleNodes.set(consumer.nodeId, consumer) }
    const globalUsage = {
      semantics: { directBindings: 'Alias occurrences in node boundVariables; counts bindings, unique consumer nodes, and pages, not rendered pixels.', dependencyReferences: 'Alias references from variable definitions.', styleDefinitionBindings: 'Alias occurrences embedded in style definitions.', styleMediatedConsumers: 'Unique nodes/pages consuming styles whose definitions bind variables, from getStyleConsumersAsync.' },
      totals: {
        directBindingOccurrences: [...usage.values()].reduce((sum, item) => sum + item.directOccurrences, 0), directBindingUniqueConsumerNodes: allDirectNodes.size, directBindingPageCount: new Set([...allDirectNodes.values()].map((item) => item.pageId).filter(Boolean)).size,
        dependencyReferences: [...usage.values()].reduce((sum, item) => sum + item.dependencies, 0), styleDefinitionBindings: [...usage.values()].reduce((sum, item) => sum + item.styleBindings, 0), styleMediatedUniqueConsumerNodes: allStyleNodes.size, styleMediatedPageCount: new Set([...allStyleNodes.values()].map((item) => item.pageId).filter(Boolean)).size, pagesTraversed: loadedPages,
      },
    }
    const previousExportVersion = parseInt(figma.root.getPluginData('exportVersion') || '0', 10)
    const exportVersion = previousExportVersion + 1
    figma.root.setPluginData('exportVersion', String(exportVersion))
    const artifactFilename = `${sanitizeFilePart(figma.root.name)}-design-system-handoff`
    const styleSummaries: StyleTypeSummary[] = (['PAINT', 'TEXT', 'EFFECT', 'GRID'] as const).map((type) => ({ type, styleCount: styles[type].length, groups: styleGroupSummaries(styles[type]) }))
    const compactModeMappings: CompactModeMetadata[] = collections.map((collection) => ({ collectionIdentity: identity(collection), collectionName: collection.name, mappings: collection.modeMapping }))
    const breakpointEntries = collections.reduce<Record<string, unknown>[]>((entries, collection) => {
      for (const mapping of collection.modeMapping) {
        if (mapping.isTheme) entries.push({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, modeId: mapping.modeId, modeName: mapping.modeName, family: null, widthPx: null, layoutVariant: null, isTheme: true, theme: mapping.theme, source: mapping.source, confidence: mapping.confidence })
        else if (mapping.isResponsiveLayout && mapping.widthPx !== null && (mapping.family === 'sm' || mapping.family === 'md' || mapping.family === 'lg' || mapping.family === 'xl')) entries.push({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, modeId: mapping.modeId, modeName: mapping.modeName, family: mapping.family, widthPx: mapping.widthPx, layoutVariant: mapping.layoutVariant ?? 'default', isTheme: false, source: mapping.source, confidence: mapping.confidence })
      }
      return entries
    }, [])
    const breakpoints = {
      entries: breakpointEntries,
      base: breakpointEntries.filter((item) => item.isTheme === false && item.layoutVariant === 'default').reduce<Record<string, unknown>>((result, item) => { result[String(item.family)] = item; return result }, {}),
      variants: breakpointEntries.filter((item) => item.isTheme === false && item.layoutVariant !== 'default').reduce<Record<string, Record<string, unknown>>>((result, item) => { const variant = String(item.layoutVariant); (result[variant] ??= {})[String(item.family)] = item; return result }, {}),
    }
    const allVariables = collections.reduce<ExportVariable[]>((items, collection) => items.concat(collection.variables), [])
    const allModeValues = allVariables.reduce<ExportModeValue[]>((items, variable) => items.concat(variable.modes), [])
    const unitModeValues = allVariables.filter((variable) => variable.type === 'FLOAT').reduce<ExportModeValue[]>((items, variable) => items.concat(variable.modes), [])
    const unitResolved = unitModeValues.filter((mode) => mode.build.status === 'resolved').length
    const expressionCells = allModeValues.filter((mode) => isComposeColorExpression(mode.alias?.terminalValue ?? mode.raw))
    const allBuildResolved = allModeValues.filter((mode) => mode.build.status === 'resolved').length
    const responsiveCounts: Record<ResponsiveRule['strategy'], number> = { 'fluid-clamp': 0, 'mode-stepped': 0, fixed: 0, 'sample-only': 0, unresolved: 0, 'viewport-width': 0, 'viewport-height': 0 }
    let fluidDowngrades = 0
    const fluidDowngradeNames: string[] = []
    allVariables.forEach((variable) => variable.responsiveBehavior?.rules.forEach((rule) => {
      responsiveCounts[rule.strategy] += 1
      // Count mode-stepped rules that have a fit object — these were downgraded from fluid-clamp
      if (rule.strategy === 'mode-stepped' && rule.fit) { fluidDowngrades += 1; fluidDowngradeNames.push(variable.name) }
    }))
    const aliasStatuses = { resolved: 0, broken: 0, cycle: 0, 'missing-mode-value': 0 }
    allModeValues.forEach((mode) => { if (mode.alias) aliasStatuses[mode.alias.status] += 1 })
    const blurCells = unitModeValues.filter((mode) => mode.unitHint.policy === 'Effect blur radius remains px.')
    const countCells = unitModeValues.filter((mode) => mode.unitHint.policy === 'Integral grid column counts are unitless.')
    const opacityCells = unitModeValues.filter((mode) => mode.unitHint.sourceScale !== undefined)
    const typeRamps = styles.TEXT.filter((style) => style.typeRamp)
    const fontWeightVars: ExportVariable[] = []
    for (const c of collections) for (const v of c.variables) if (v.fontWeightNumeric) fontWeightVars.push(v)
    const fontWeightUnresolved = fontWeightVars.filter((v: ExportVariable) => v.fontWeightNumeric?.unresolved)
    const viewportValidationSummary = { checked: viewportDescriptionValidation.length, matched: viewportDescriptionValidation.filter((v) => v.status === 'match').length, mismatched: viewportDescriptionValidation.filter((v) => v.status === 'mismatch').length, noDerivation: viewportDescriptionValidation.filter((v) => v.status === 'no-derivation').length, eligibleGroups: [...viewportEligibleGroups.entries()].map(([prefix, axis]) => ({ prefix, axis })), eligibleNames: [...viewportEligibleNames], details: viewportDescriptionValidation }
    const validation = { schema: { name: 'design-system-handoff', version: exportSchemaVersion, supportedVariableValueKinds: ['BOOLEAN', 'COLOR', 'FLOAT', 'STRING', 'VARIABLE_ALIAS', 'VARIABLE_EXPRESSION'], supportedExpressionFunctions: ['COMPOSE_COLOR'], supportedStyleValueKinds: ['PAINT', 'TEXT', 'EFFECT', 'GRID'] }, canonicalHash: { policyVersion: FINGERPRINT_POLICY_VERSION, algorithm: 'SHA-256', fingerprintProduced: designSystemStateHash.length === 64, contentHashProduced: true }, counts: { unitConversions: { resolved: unitResolved, unresolved: unitModeValues.length - unitResolved }, buildCells: { total: allModeValues.length, resolved: allBuildResolved, unresolved: allModeValues.length - allBuildResolved }, expressions: { resolved: expressionCells.filter((mode) => mode.build.status === 'resolved').length, unresolved: expressionCells.filter((mode) => mode.build.status === 'unresolved').length, total: expressionCells.length }, blurPx: { resolved: blurCells.filter((mode) => mode.build.status === 'resolved').length, total: blurCells.length }, unitlessCounts: { resolved: countCells.filter((mode) => mode.build.status === 'resolved').length, total: countCells.length }, opacityCohort: { resolved: opacityCells.filter((mode) => mode.build.status === 'resolved').length, total: opacityCells.length }, typeRamps: { resolved: typeRamps.length, total: styles.TEXT.length }, fontWeightNumeric: { resolved: fontWeightVars.length - fontWeightUnresolved.length, unresolved: fontWeightUnresolved.length, total: fontWeightVars.length, unresolvedNames: fontWeightUnresolved.map((v: ExportVariable) => v.name) }, breakpoints: { resolved: breakpointEntries.length }, aliasResolutions: aliasStatuses, responsiveBehaviors: responsiveCounts, fluidClampDowngrades: { count: fluidDowngrades, names: fluidDowngradeNames }, viewportValidation: viewportValidationSummary }, policyVersions: { naming: NAMING_POLICY_VERSION, units: UNITS_POLICY_VERSION, typeRamp: TYPE_RAMP_POLICY_VERSION, mode: MODE_POLICY_VERSION, responsive: RESPONSIVE_POLICY_VERSION, fingerprint: FINGERPRINT_POLICY_VERSION } }
    // #4 — Pre-assembled CSS custom property sheets per theme/mode
    type CssCustomPropertySheet = { selector: string; theme: string | null; modeId: string; modeName: string; collectionName: string; declarations: string[]; css: string }
    const cssCustomPropertySheets: CssCustomPropertySheet[] = []
    for (const collection of collections) {
      for (const mapping of collection.modeMapping) {
        const isDefault = mapping.modeId === collection.defaultModeId
        const selector = mapping.isTheme ? (mapping.theme === 'light' || isDefault ? ':root' : '[data-theme="' + (mapping.theme || mapping.modeName) + '"]') : (isDefault ? ':root' : '/* mode: ' + mapping.modeName + ' */')
        const declarations: string[] = []
        for (const variable of collection.variables) {
          if (variable.effectivelyHiddenFromPublishing) continue
          const webName = variable.codeSyntax.WEB.value
          const modeValue = variable.modes.find((m) => m.modeId === mapping.modeId)
          if (!modeValue) continue
          let cssValue: string
          // Priority: build.css (CSS-ready) > build.literal (hex fallback) > alias terminal > raw
          if (modeValue.build.status === 'resolved' && modeValue.build.css) {
            cssValue = String(modeValue.build.css)
          } else if (modeValue.build.status === 'resolved' && modeValue.build.literal) {
            cssValue = String(modeValue.build.literal)
          } else if (modeValue.alias && modeValue.alias.status === 'resolved' && modeValue.alias.terminalValue !== undefined) {
            // Use the resolved terminal value for aliases whose build cell is unresolved
            const tv = modeValue.alias.terminalValue
            if (typeof tv === 'string') cssValue = tv
            else if (typeof tv === 'number') cssValue = String(tv)
            else if (typeof tv === 'boolean') cssValue = tv ? '1' : '0'
            else if (tv !== null && typeof tv === 'object' && 'r' in (tv as Record<string, unknown>)) cssValue = colorToHex(tv as RGBA)
            else cssValue = JSON.stringify(safeValue(tv))
          } else if (typeof modeValue.raw === 'string') {
            cssValue = modeValue.raw
          } else if (typeof modeValue.raw === 'number') {
            cssValue = String(modeValue.raw)
          } else if (typeof modeValue.raw === 'boolean') {
            cssValue = modeValue.raw ? '1' : '0'
          } else if (modeValue.raw !== null && typeof modeValue.raw === 'object') {
            // Object values (alias refs, color objects) — safeValue handles colors → hex
            const safe = safeValue(modeValue.raw)
            cssValue = typeof safe === 'string' ? safe : JSON.stringify(safe)
          } else {
            cssValue = String(modeValue.raw ?? '')
          }
          // Font weight numeric override for STRING weight variables
          if (variable.fontWeightNumeric && !variable.fontWeightNumeric.unresolved) cssValue = String(variable.fontWeightNumeric.numeric)
          declarations.push(webName + ': ' + cssValue)
        }
        if (declarations.length > 0) {
          const css = selector + ' {\n' + declarations.map((d) => '  ' + d + ';').join('\n') + '\n}'
          cssCustomPropertySheets.push({ selector, theme: mapping.theme, modeId: mapping.modeId, modeName: mapping.modeName, collectionName: collection.name, declarations, css })
        }
      }
    }

    // #6 — Populate text style inheritance
    const textStyleInheritance = detectStyleInheritance(styles.TEXT)
    for (const s of styles.TEXT) {
      if (textStyleInheritance[s.name]) s.inheritance = textStyleInheritance[s.name]
    }

    const data: Record<string, unknown> = {
      schema: 'design-system-handoff', schemaVersion: exportSchemaVersion, schemaChangeNote: schemaChangeNote, artifact: { contract: 'layer-brief/1', lane: 'design-system', filenameBase: artifactFilename },
      compatibility: { contract: 'layer-brief/1', lane: 'design-system', sharedNamespace: SHARED_NAMESPACE, sharedKey: 'designSystemLatest', companionDesignKey: 'designLatest', companion },
      documentName: figma.root.name, figma: { pageCount: figma.root.children.length }, generatedAt, exportVersion, artifactFilename, counts: { collections: collections.length, variables: variableCount, styles: styleCount, ...(hasComponents ? { components: componentEntries.length } : {}) },
      fingerprint: { designSystemStateHash, policy: fingerprintPolicy }, contentHash: '', contentHashPolicy, policies: { naming: namingPolicy, units: unitsPolicy, expressions: expressionsPolicy, typeRamp: typeRampPolicy, mode: modePolicy, responsive: responsivePolicy, fixtures: policyFixtures }, naming: { policy: namingPolicy }, units: { policy: unitsPolicy }, expressions: { policy: expressionsPolicy }, mode: { policy: modePolicy, collections: collections.map((collection) => ({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, mappings: collection.modeMapping })) }, breakpoints,
      validation, changes: { ...changes, schema: [{ version: 7, description: 'Adds VARIABLE_EXPRESSION support, resolves COMPOSE_COLOR to live CSS variable references plus literal fallbacks, and publishes color modes as themes.' }, { version: 8, description: 'Explicit fixed classification for constant dimensional tokens; height reference uses designer-named full-height variable; floating-point tolerance for identity comparison.' }, { version: 9, description: 'Viewport-relative classification: viewport-width and viewport-height strategies gated by designer signal (reference-variable group membership or screen-percentage description convention); fractions snapped to nearest whole percent within 0.005; isDimensional broadened to device/viewport names; unit policy updated for viewport rules; description cross-check validation.' }, { version: 10, description: 'Type ramp v2: each TEXT style typeRamp build field carries cssProperty and buildReady:true for direct CSS class generation (font-size, line-height, letter-spacing, font-weight, font-family). fontWeight added with numeric resolution from font style name. STRING variables in weight/* groups carry fontWeightNumeric with CSS-usable numeric value. Unresolvable style names flagged with confidence:low.' }, { version: 11, description: 'Production CSS class generation: pre-assembled cssClass per TEXT style with selector/declarations/css; style codeSyntax with derived CSS class name; text-transform and text-decoration mapped to CSS values with buildReady; font stack fallbacks per family; CSS custom property sheets per theme/mode; text style inheritance detection (basedOn/diff).' }, { version: 12, description: 'EFFECT and GRID style CSS classes: effect styles emit box-shadow/filter/backdrop-filter with multi-effect compositing; grid styles emit grid-template-columns/rows, gap, and padding from column/row/grid patterns. All style types now carry codeSyntax with derived CSS class name.' }, { version: 13, description: 'Variable token bindings in effect and grid CSS classes: bound variables resolve to var(--token, fallback) matching text class behavior. Grid and effect class names scoped with type prefix (grid-*, effect-*) to prevent collisions.' }, { version: 14, description: 'Responsive policy v3: fluid-clamp ceiling and floor guards. A fluid fit is valid only if the fitted line reaches maxRem within the largest sampled viewport width AND starts at or below minRem at the smallest sampled viewport width; otherwise classified mode-stepped. Prevents false fluid-clamp on nearly-flat slopes that never leave the floor. Downgraded variables reported in validation.counts.fluidClampDowngrades.' }, { version: 15, description: 'Three fixes: (1) fluid-clamp now checks error against clamp() output not raw fitted line — catches slopes that technically pass per-sample tolerance but clamp-floor the output; (2) TEXT cssClass binds font-family to STRING variables in family/* groups via cross-reference lookup; (3) cssCustomPropertySheets resolves alias terminal values and object raws instead of [object Object].' }, { version: 16, description: 'Responsive policy v4: (1) vw coefficient fixed — slopeRemPerPx × rootFontSizePx × 100 (was missing ×16, producing 16× too-small vw terms that never left the clamp floor); (2) round-trip CSS self-check evaluates each fluid expression at every sample width and downgrades to mode-stepped on any miss beyond tolerance, with FLUID_CSS_MISMATCH validation finding; (3) 2-distinct-values step-function detection — variables with only 2 unique sample values across 3+ modes classified mode-stepped before fitting; (4) changes.strategyChanged lists every variable whose responsive strategy flipped between snapshots.' }, { version: 17, description: 'Units policy v6: letter-spacing and line-height variables now resolve their associated font-size divisor from sibling variables by naming convention (primitives: size/<step>; layout: text/<fam>/font-size-<step>). Previously-unresolved relative-unit build cells now emit em/unitless CSS. codeNameChanged classification fires on rename (not just code-syntax edits). New validation findings: UNRESOLVED_RELATIVE_UNIT (variable needs divide-by-associated-font-size but build cell unresolved) and DANGLING_VARIABLE_BINDING (style binds to variable ID absent from all collections).' }] }, collections, styles, styleSummaries, cssCustomPropertySheets, textStyleInheritance, globalUsage,
    }
    if (specEntries.length > 0) data.specs = specEntries
    if (hasComponents) data.components = componentEntries
    if (builtReferenceEntries.length > 0) data.builtReference = builtReferenceEntries
    if (mixedStrokeCaps.length > 0) data.mixedStrokeCaps = mixedStrokeCaps
    if (hasAnnotations) data.annotations = { categories: (await figma.annotations.getAnnotationCategoriesAsync()).map((category) => ({ id: category.id, label: category.label, color: category.color })), nodes: annotationsByNode }
    ;(data.changes as Record<string, unknown>).schema = [{ version: exportSchemaVersion, description: schemaChangeNote }]
    // Pre-hash validation: run hand-written schema checks
    const preHashFindings = validateExport(data, true)
    ;(data.validation as Record<string, unknown>).findings = preHashFindings
    data.contentHash = sha256(canonicalSerialize(data, CONTENT_HASH_EXCLUDED_KEYS))
    const contentHash = String(data.contentHash)
    // Full validation checks the final hash while preserving the already-hashed findings content.
    const postHashFindings = validateExport(data, false)
    ;(data.validation as Record<string, unknown>).findings = postHashFindings
    const bridge = { schema: 'design-system-handoff', schemaVersion: exportSchemaVersion, contract: 'layer-brief/1', lane: 'design-system', artifactFilename, contentHash, designSystemStateHash, fingerprintPolicyVersion: FINGERPRINT_POLICY_VERSION, namingPolicyVersion: NAMING_POLICY_VERSION, unitsPolicyVersion: UNITS_POLICY_VERSION, typeRampPolicyVersion: TYPE_RAMP_POLICY_VERSION, modePolicyVersion: MODE_POLICY_VERSION, responsivePolicyVersion: RESPONSIVE_POLICY_VERSION, modeMappings: compactModeMappings, breakpoints, figma: { pageCount: figma.root.children.length }, counts: data.counts, generatedAt, companionExpectedLastKnownContentHash: companion.expectedLastKnownContentHash }
    figma.root.setSharedPluginData(SHARED_NAMESPACE, 'designSystemLatest', JSON.stringify(bridge))
    persistSnapshot({ version: 3, generatedAt, designSystemStateHash, namingPolicyVersion: NAMING_POLICY_VERSION, unitsPolicyVersion: UNITS_POLICY_VERSION, modePolicyVersion: MODE_POLICY_VERSION, responsivePolicyVersion: RESPONSIVE_POLICY_VERSION, typeRampPolicyVersion: TYPE_RAMP_POLICY_VERSION, modeMappings: compactModeMappings, variables: variableSnapshots, styles: styleSnapshots })
    if (postHashFindings.length > 0) {
      figma.ui.postMessage({ type: 'status', runId, status: 'warning', message: postHashFindings.length + ' validation finding(s) — see validation.findings in the export JSON.' })
    }
    figma.ui.postMessage({ type: 'result', runId, data })
  } catch (error) {
    figma.ui.postMessage({ type: 'status', runId, status: 'error', message: error instanceof Error ? error.message : String(error) })
  } finally {
    isExecuting = false
  }
}

type ValidationFinding = { code: string; pointer: string; variable?: string; detail: string }
function validateExport(data: Record<string, unknown>, skipContentHash: boolean = false): ValidationFinding[] {
  const findings: ValidationFinding[] = []
  // Required top-level keys
  const required = ['schema', 'schemaVersion', 'documentName', 'figma', 'generatedAt', 'contentHash', 'fingerprint', 'validation', 'collections', 'policies']
  for (const key of required) {
    if (!(key in data) || data[key] === undefined) findings.push({ code: 'MISSING_TOP_LEVEL_KEY', pointer: '/' + key, detail: 'Required top-level key "' + key + '" is missing.' })
  }
  // 64-hex hashes
  const checkHex64 = (value: unknown, pointer: string, label: string): void => {
    if (typeof value !== 'string' || !/^[0-9a-f]{64}$/.test(value)) findings.push({ code: 'INVALID_HASH', pointer, detail: label + ' must be a 64-character lowercase hex string; got ' + JSON.stringify(String(value).slice(0, 72)) + '.' })
  }
  const fp = data.fingerprint as Record<string, unknown> | undefined
  if (fp) checkHex64(fp.designSystemStateHash, '/fingerprint/designSystemStateHash', 'designSystemStateHash')
  if (!skipContentHash) {
    checkHex64(data.contentHash, '/contentHash', 'contentHash')
    if (typeof data.contentHash === 'string' && /^[0-9a-f]{64}$/.test(data.contentHash)) {
      const expected = sha256(canonicalSerialize(data, CONTENT_HASH_EXCLUDED_KEYS))
      if (data.contentHash !== expected) findings.push({ code: 'CONTENT_HASH_MISMATCH', pointer: '/contentHash', detail: 'contentHash does not match the canonical final artifact payload.' })
    }
  }
  // WEB.value pattern: ^--[a-z0-9-]+$
  const webNamePattern = /^--[a-z0-9-]+$/
  const cols = data.collections as ExportCollection[] | undefined
  if (Array.isArray(cols)) {
    for (let ci = 0; ci < cols.length; ci += 1) {
      const col = cols[ci]
      if (!Array.isArray(col.variables)) continue
      for (let vi = 0; vi < col.variables.length; vi += 1) {
        const v = col.variables[vi]
        const webVal = v.codeSyntax?.WEB?.value
        if (typeof webVal === 'string' && !webNamePattern.test(webVal)) findings.push({ code: 'INVALID_WEB_CODE_NAME', pointer: '/collections/' + ci + '/variables/' + vi + '/codeSyntax/WEB/value', variable: v.name, detail: 'WEB code name "' + webVal + '" does not match ^--[a-z0-9-]+$.' })
        // Strategy enum
        if (v.responsiveBehavior && Array.isArray(v.responsiveBehavior.rules)) {
          const validStrategies = new Set(['fluid-clamp', 'mode-stepped', 'fixed', 'sample-only', 'unresolved', 'viewport-width', 'viewport-height'])
          for (let ri = 0; ri < v.responsiveBehavior.rules.length; ri += 1) {
            const rule = v.responsiveBehavior.rules[ri]
            if (!validStrategies.has(rule.strategy)) findings.push({ code: 'INVALID_STRATEGY', pointer: '/collections/' + ci + '/variables/' + vi + '/responsiveBehavior/rules/' + ri + '/strategy', variable: v.name, detail: 'Strategy "' + rule.strategy + '" is not in the allowed enum.' })
            // Viewport rules must have numeric fraction 0–1
            if ((rule.strategy === 'viewport-width' || rule.strategy === 'viewport-height') && (typeof rule.viewportFraction !== 'number' || rule.viewportFraction < 0 || rule.viewportFraction > 1)) findings.push({ code: 'INVALID_VIEWPORT_FRACTION', pointer: '/collections/' + ci + '/variables/' + vi + '/responsiveBehavior/rules/' + ri + '/viewportFraction', variable: v.name, detail: 'Viewport rule must have viewportFraction in [0,1]; got ' + JSON.stringify(rule.viewportFraction) + '.' })
            // Fluid CSS round-trip self-check: evaluate emitted expression at each sample width
            if (rule.strategy === 'fluid-clamp' && rule.preferred && rule.samples && rule.minRem !== undefined && rule.maxRem !== undefined) {
              const ROOT = 16
              const slopeVw = rounded(rule.preferred.slopeRemPerPx * ROOT * 100)
              for (let si = 0; si < rule.samples.length; si += 1) {
                const sample = rule.samples[si]
                if (sample.widthPx === null || sample.rawPx === null) continue
                const preferredRem = slopeVw / 100 * sample.widthPx / ROOT + rule.preferred.interceptRem
                const clampedRem = Math.max(rule.minRem, Math.min(rule.maxRem, preferredRem))
                const clampedPx = clampedRem * ROOT
                const errorPx = Math.abs(sample.rawPx - clampedPx)
                if (errorPx > FIT_TOLERANCE_REM * ROOT) findings.push({ code: 'FLUID_CSS_MISMATCH', pointer: '/collections/' + ci + '/variables/' + vi + '/responsiveBehavior/rules/' + ri + '/samples/' + si, variable: v.name, detail: 'Fluid CSS evaluates to ' + rounded(clampedPx) + 'px at ' + sample.widthPx + 'px viewport but sample is ' + sample.rawPx + 'px (error ' + rounded(errorPx) + 'px, tolerance ' + (FIT_TOLERANCE_REM * ROOT) + 'px).' })
              }
            }
          }
        }
      }
    }
  }
  // #7: Flag unresolved build cells whose inferred policy or description is font-relative.
  if (Array.isArray(cols)) {
    for (let ci = 0; ci < cols.length; ci += 1) {
      const col = cols[ci]
      if (!Array.isArray(col.variables)) continue
      for (let vi = 0; vi < col.variables.length; vi += 1) {
        const v = col.variables[vi]
        const description = typeof v.description === 'string' ? v.description : ''
        const viewportDescription = parseViewportDescription(description)
        const explicitEmDescription = /[-+]?(?:\d+(?:\.\d+)?|\.\d+)\s*em\b/i.test(description)
        const relativeDescription = explicitEmDescription || (!viewportDescription && /\b(?:font[- ]relative|relative\s+to\s+(?:the\s+)?font(?:[- ]size)?|percent(?:age)?\s+of\s+(?:the\s+)?(?:associated\s+)?font(?:[- ]size)?|unitless\s+(?:font[- ]relative|line[- ]?height|ratio)|(?:line[- ]?height|letter[- ]?spacing)[^.!\n]*(?:percent(?:age)?|unitless|em))\b/i.test(description))
        if (v.unitHint?.conversionStrategy === 'divide-by-associated-font-size' || relativeDescription) {
          if (Array.isArray(v.modes)) {
            for (let mi = 0; mi < v.modes.length; mi += 1) {
              const mode = v.modes[mi]
              if (mode.build?.status === 'unresolved') findings.push({ code: 'UNRESOLVED_RELATIVE_UNIT', pointer: '/collections/' + ci + '/variables/' + vi + '/modes/' + mi + '/build', variable: v.name, detail: (relativeDescription ? 'Description declares a font-relative value' : 'Variable requires divide-by-associated-font-size') + ', but the build cell is unresolved in mode "' + (mode.modeName ?? mode.modeId) + '". Check that a matching font-size variable and deterministic conversion are available.' })
            }
          }
        }
      }
    }
  }
  // #3: Flag dangling style→variable bindings (variable ID not found in any collection)
  if (Array.isArray(cols)) {
    const allVarIds = new Set<string>()
    for (const col of cols) if (Array.isArray(col.variables)) for (const v of col.variables) if (v.id) allVarIds.add(v.id)
    const allStyles = data.styles as Record<string, unknown[]> | undefined
    if (allStyles) {
      for (const [styleType, styleList] of Object.entries(allStyles)) {
        if (!Array.isArray(styleList)) continue
        for (let si = 0; si < styleList.length; si += 1) {
          const style = styleList[si] as Record<string, unknown>
          const records = style.rawStyleProperties as RawStyleProperty[] | undefined
          if (Array.isArray(records)) {
            for (let pi = 0; pi < records.length; pi += 1) {
              const binding = records[pi]
              if (binding.classification !== 'variable-bound' || !binding.variableId || allVarIds.has(binding.variableId)) continue
              findings.push({ code: 'DANGLING_VARIABLE_BINDING', pointer: '/styles/' + styleType + '/' + si + '/rawStyleProperties/' + pi + '/variableId', detail: 'Style "' + (style.name ?? '') + '" property "' + (binding.path || '(root)') + '" binds to variable ID ' + binding.variableId + ', which is absent from all exported collections.' })
            }
          } else {
            const visit = (value: unknown, pointer: string, propertyPath: string): void => {
              if (isAlias(value)) {
                if (!allVarIds.has(value.id)) findings.push({ code: 'DANGLING_VARIABLE_BINDING', pointer, detail: 'Style "' + (style.name ?? '') + '" property "' + (propertyPath || '(root)') + '" binds to variable ID ' + value.id + ', which is absent from all exported collections.' })
                return
              }
              if (Array.isArray(value)) { value.forEach((child, index) => visit(child, pointer + '/' + index, propertyPath + '[' + index + ']')); return }
              if (typeof value === 'object' && value !== null) for (const [key, child] of Object.entries(value)) { const escaped = key.replace(/~/g, '~0').replace(/\//g, '~1'); visit(child, pointer + '/' + escaped, propertyPath ? propertyPath + '.' + key : key) }
            }
            visit(style.properties, '/styles/' + styleType + '/' + si + '/properties', '')
          }
        }
      }
    }
  }
  // CSS var() fallbacks must match the same variable's exported default-mode build cell.
  if (Array.isArray(cols)) {
    const expectedByWebName = new Map<string, Set<string>>()
    const variablesByWebName = new Map<string, { id: string; name: string; collection: string; build: string }[]>()
    for (const col of cols) for (const variable of col.variables ?? []) {
      const mode = variable.modes?.find((item) => item.modeId === col.defaultModeId)
      const expected = mode?.build.status === 'resolved' ? mode.build.css ?? mode.build.literal : undefined
      if (expected) { const values = expectedByWebName.get(variable.codeSyntax.WEB.value) ?? new Set<string>(); values.add(String(expected)); expectedByWebName.set(variable.codeSyntax.WEB.value, values) }
      const owners = variablesByWebName.get(variable.codeSyntax.WEB.value) ?? []
      owners.push({ id: variable.id, name: variable.name, collection: col.name, build: expected === undefined ? 'unresolved' : String(expected) })
      variablesByWebName.set(variable.codeSyntax.WEB.value, owners)
    }
    for (const [name, owners] of [...variablesByWebName].sort(([left], [right]) => left.localeCompare(right))) {
      if (owners.length < 2) continue
      const conflicts = owners.sort((left, right) => left.collection.localeCompare(right.collection) || left.name.localeCompare(right.name) || left.id.localeCompare(right.id))
      findings.push({ code: 'DUPLICATE_WEB_CODE_NAME', pointer: '/collections', detail: 'WEB name ' + name + ' is ambiguous across: ' + conflicts.map((owner) => owner.collection + '/' + owner.name + ' (' + owner.id + ', build ' + owner.build + ')').join('; ') + '.' })
    }
    const allStyles = data.styles as Record<string, ExportStyle[]> | undefined
    if (allStyles) for (const [styleType, styleList] of Object.entries(allStyles)) for (let si = 0; si < styleList.length; si += 1) {
      const declarations = styleList[si].cssClass?.declarations
      if (!Array.isArray(declarations)) continue
      for (let di = 0; di < declarations.length; di += 1) {
        const declaration = String(declarations[di])
        for (const call of parseCssVarCalls(declaration)) {
          const expected = expectedByWebName.get(call.name)
          if (expected && !expected.has(call.fallback)) findings.push({ code: 'CSS_FALLBACK_MISMATCH', pointer: '/styles/' + styleType + '/' + si + '/cssClass/declarations/' + di, detail: 'Fallback for ' + call.name + ' is "' + call.fallback + '" but exported default-mode build cells allow: ' + [...expected].sort().join(', ') + '.' })
        }
      }
    }
  }
  // Viewport description cross-checks (already computed)
  const val = data.validation as Record<string, unknown> | undefined
  if (val) {
    const vv = (val.counts as Record<string, unknown>)?.viewportValidation as Record<string, unknown> | undefined
    if (vv && Array.isArray(vv.details)) {
      for (const d of vv.details as Array<Record<string, unknown>>) {
        if (d.status === 'mismatch') findings.push({ code: 'VIEWPORT_DESCRIPTION_MISMATCH', pointer: '/validation', variable: String(d.variable), detail: 'Description says ' + d.descPercent + '% of screen ' + d.descAxis + ' but derived fraction is ' + d.derivedFraction + '.' })
        if (d.status === 'no-derivation') findings.push({ code: 'VIEWPORT_DESCRIPTION_NO_DERIVATION', pointer: '/validation', variable: String(d.variable), detail: 'Description claims ' + d.descPercent + '% of screen ' + d.descAxis + ' but no viewport rule was derived.' })
      }
    }
  }
  return findings
}

function collectAliasIds(value: unknown, ids: Set<string>): void {
  if (isAlias(value)) { ids.add(value.id); return }
  if (Array.isArray(value)) { for (const child of value) collectAliasIds(child, ids); return }
  if (typeof value === 'object' && value !== null) for (const child of Object.values(value)) collectAliasIds(child, ids)
}

figma.root.setRelaunchData({ [TOOL_ID]: 'Export variables and styles for AI handoff' })
figma.showUI(__html__, { width: 360, height: 76, themeColors: true })
figma.ui.onmessage = (message: UiMessage): void => {
  if (message.type === 'resize') { figma.ui.resize(360, Math.max(76, Math.min(900, Math.round(message.height)))); return }
  if (message.type === 'scan' && !isExecuting) void scan(message.runId)
}
