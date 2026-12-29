"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __objRest = (source, exclude) => {
    var target = {};
    for (var prop in source)
      if (__hasOwnProp.call(source, prop) && exclude.indexOf(prop) < 0)
        target[prop] = source[prop];
    if (source != null && __getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(source)) {
        if (exclude.indexOf(prop) < 0 && __propIsEnum.call(source, prop))
          target[prop] = source[prop];
      }
    return target;
  };

  // src/code.ts
  var TOOL_ID = "dc3ab240-0835-4446-958a-66d242c837b3";
  var DISPLAY_NAME = "Design handoff";
  var SHARED_NAMESPACE = "designhandoff";
  var HANDOFF_SCHEMA_VERSION = 13;
  var HANDOFF_SCHEMA_VERSION_WITH_SPECS = 14;
  var HANDOFF_SCHEMA_VERSION_WITH_MEDIA = 15;
  var HANDOFF_SCHEMA_VERSION_WITH_MEASUREMENTS = 16;
  var HANDOFF_SCHEMA_VERSION_WITH_COMPONENT_PROPERTIES = 17;
  var HANDOFF_SCHEMA_VERSION_WITH_PLACED_INSTANCES = 18;
  function measurementEntries(node) {
    const page = figma.currentPage;
    if (typeof page.getMeasurementsForNode !== "function") return [];
    try {
      return page.getMeasurementsForNode(node).filter((m) => m.start.node.id === node.id).map((m) => ({
        id: m.id,
        start: { nodeId: m.start.node.id, side: m.start.side },
        end: { nodeId: m.end.node.id, name: m.end.node.name, side: m.end.side },
        offset: m.offset.type === "INNER" ? { type: "INNER", relative: m.offset.relative } : { type: "OUTER", fixed: m.offset.fixed },
        freeText: m.freeText || null
      }));
    } catch (e) {
      return [];
    }
  }
  var NAMING_POLICY_VERSION = "3";
  var UNITS_POLICY_VERSION = "5";
  var TYPE_RAMP_POLICY_VERSION = "1";
  var MODE_POLICY_VERSION = "3";
  var RESPONSIVE_POLICY_VERSION = "1";
  var FINGERPRINT_POLICY_VERSION = "1";
  var SNAPSHOT_META_KEY = "diffSnapshotMeta";
  var SNAPSHOT_CHUNK_PREFIX = "diffSnapshotChunk.";
  var SNAPSHOT_CHUNK_SIZE = 8e3;
  function mediaEntries(node, nodePath) {
    if (!("fills" in node)) return [];
    const fills = node.fills;
    if (!Array.isArray(fills)) return [];
    const entries = [];
    for (const fill of fills) {
      if (fill.visible === false || fill.type !== "IMAGE" && fill.type !== "VIDEO") continue;
      const media = fill;
      const entry = { nodeId: node.id, layerName: node.name, nodePath, kind: fill.type === "IMAGE" ? "image" : "video", hash: fill.type === "IMAGE" ? media.imageHash : null, scaleMode: media.scaleMode, renderedSize: { width: node.width, height: node.height } };
      if (media.scaleMode === "CROP" && media.imageTransform) entry.imageTransform = media.imageTransform.map((row) => [...row]);
      if (media.scaleMode === "TILE" && typeof media.scalingFactor === "number") entry.scalingFactor = media.scalingFactor;
      if (media.rotation) entry.rotation = media.rotation;
      entries.push(entry);
    }
    return entries;
  }
  function mediaBriefLines(media) {
    if (media.length === 0) return [];
    const lines = ["## Media", "", "Every image and video fill, with its size on screen and crop. Listed only: the files are not in this export.", ""];
    for (const entry of media) {
      const px = (value) => String(Math.round(value * 100) / 100);
      const details = [entry.kind, entry.scaleMode, px(entry.renderedSize.width) + "\xD7" + px(entry.renderedSize.height)];
      if (entry.imageTransform) details.push("crop " + JSON.stringify(entry.imageTransform));
      if (entry.scalingFactor !== void 0) details.push("tile \xD7" + entry.scalingFactor);
      if (entry.rotation) details.push("rotated " + entry.rotation + "\xB0");
      lines.push("- **" + entry.layerName + "** \u2014 " + entry.nodePath + " (" + details.join(", ") + ")" + (entry.hash ? " `" + entry.hash + "`" : "") + " #" + entry.nodeId);
    }
    lines.push("");
    return lines;
  }
  var PROPERTY_STATE_NAMES = /^(state|status|hover|hovered|pressed|focus|focused|active|disabled)$/i;
  var PROPERTY_STATE_VALUES = /^(default|hover|hovered|pressed|focus|focused|active|disabled|selected|activated|deactivated)$/i;
  var PROPERTY_RESPONSIVE_NAMES = /^(device|breakpoint|viewport|screen|size-class)$/i;
  var PROPERTY_RESPONSIVE_VALUES = /^(xs|sm|md|lg|xl|xxl|mobile|tablet|desktop)$/i;
  function classifyComponentProperty(ownerLeaf, name, type, options) {
    if (type === "VARIANT" && (PROPERTY_STATE_NAMES.test(name) || options && options.length > 1 && options.every((option) => PROPERTY_STATE_VALUES.test(option) || /^(hover|press|focus)/i.test(option)))) {
      return { buildClass: { proposed: "state", basis: "the property switches interaction states" }, cms: { proposed: "no", basis: "a state is set by the visitor, not an editor" }, open: false };
    }
    if (type === "VARIANT" && (PROPERTY_RESPONSIVE_NAMES.test(name) || options && options.length > 1 && options.every((option) => PROPERTY_RESPONSIVE_VALUES.test(option)))) {
      return { buildClass: { proposed: "responsive", basis: "the property switches device or breakpoint" }, cms: { proposed: "no", basis: "built as breakpoints, not chosen per entry" }, open: false };
    }
    if (/spacer/i.test(ownerLeaf)) {
      return { buildClass: { proposed: "build prop", basis: "a spacer property is spacing (margin or gap on the block it edges)" }, cms: { proposed: "no", basis: "spacing is a design decision, not editor content" }, open: false };
    }
    if (type === "TEXT") {
      return { buildClass: { proposed: "build prop", basis: "a text property is the block's copy" }, cms: { proposed: "yes", basis: "copy is filled per use" }, open: false };
    }
    return { buildClass: { proposed: "build prop", basis: "no state, breakpoint or spacer reading; the Props-by-default default" }, cms: { proposed: "yes", basis: "an option a designer sets per use; whether an editor may is a ruling" }, open: true };
  }
  function collectComponentProperties(roots) {
    const rows = [];
    const clean = (key) => key.replace(/#\d+:\d+$/, "");
    const add = (owner, ownerPath, nodeId, property, source, entry) => {
      const leaf = ownerPath.split(" \u203A ").pop();
      const row = __spreadValues({ key: nodeId + ":" + property, owner, ownerPath, nodeId, property, type: entry.type, value: entry.value, componentDefault: entry.componentDefault, source }, classifyComponentProperty(leaf, property, entry.type, entry.options));
      if (entry.options) row.options = entry.options;
      rows.push(row);
    };
    const exposedInside = (node, owner, path) => {
      var _a;
      for (const child of (_a = node.children) != null ? _a : []) {
        if (child.component) {
          if (!child.component.exposed) continue;
          const childPath = path + " \u203A " + child.name;
          for (const [key, prop] of Object.entries(child.component.props)) add(owner, childPath, child.id, clean(key), "exposed", { type: prop.type, value: prop.value, componentDefault: prop.default, options: prop.options });
          exposedInside(child, owner, childPath);
        } else exposedInside(child, owner, path);
      }
    };
    const walk = (node) => {
      var _a, _b, _c;
      if (node.type === "COMPONENT_SET" || node.type === "COMPONENT" && node.componentPropertyDefinitions) {
        for (const [key, definition] of Object.entries((_a = node.componentPropertyDefinitions) != null ? _a : {})) add(node.name, node.name, node.id, clean(key), "own", { type: definition.type, value: definition.defaultValue, componentDefault: definition.defaultValue, options: definition.variantOptions });
        const holder = node.type === "COMPONENT_SET" ? ((_b = node.children) != null ? _b : [])[0] : node;
        if (holder) exposedInside(holder, node.name, node.name);
        return;
      }
      for (const child of (_c = node.children) != null ? _c : []) walk(child);
    };
    roots.forEach(walk);
    return rows;
  }
  function componentPropertyBriefLines(rows) {
    if (rows.length === 0) return [];
    const show = showPropertyValue;
    const lines = [
      "### Component Properties",
      "",
      "Every property the Figma properties panel shows, nested exposed instances included, as the block ships it. Being in this table is what says a property is shown in the panel; Source says whether it is the component's own (own) or exposed from a nested instance (exposed). Build class (Props by default) and CMS follow-through are proposed from the property, not decided: an open one is an ask in the link-run notes, and a build takes the proposal until it is answered.",
      "",
      "| Owner | Node | Property | Type | Value | Component default | Options | Source | Build class | Follows to CMS |",
      "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |"
    ];
    for (const row of rows) lines.push("| " + row.ownerPath + " | #" + row.nodeId + " | " + row.property + " | " + row.type + " | " + show(row.value) + " | " + show(row.componentDefault) + " | " + (row.options ? row.options.map((option) => "`" + option + "`").join(", ") : "\u2014") + " | " + row.source + " | " + row.buildClass.proposed + (row.open ? " (open)" : "") + " | " + row.cms.proposed + (row.open ? " (open)" : "") + " |");
    lines.push("");
    return lines;
  }
  function showPropertyValue(value) {
    return value === void 0 ? "\u2014" : typeof value === "string" ? "`" + value.replace(/\|/g, "\\|") + "`" : String(value);
  }
  function blockNodeId(placedId) {
    const parts = placedId.replace(/^I/, "").split(";");
    if (parts.length < 2) return null;
    const tail = parts.slice(1);
    return tail.length === 1 ? tail[0] : "I" + tail.join(";");
  }
  async function collectPlacedInstances(roots, lookup) {
    const rows = [];
    const placements = [];
    const clean = (key) => key.replace(/#\d+:\d+$/, "");
    const visit = async (node, path, placement) => {
      var _a;
      if (node.type === "COMPONENT" || node.type === "COMPONENT_SET") return;
      let next = path;
      let current = placement;
      if (node.component) {
        const nested = placement !== null;
        next = nested ? [...path, node.name] : [node.name];
        if (!placement) {
          current = { nodeId: node.id, name: node.name, component: node.component.setName || node.component.sourceName || node.name, changed: 0, unknown: 0 };
          placements.push(current);
        }
        const target = current;
        const ownMain = node.id.indexOf(";") === -1;
        const block = ownMain ? null : await lookup(node.id);
        const swapped = block !== null && block.sourceId !== node.component.sourceId;
        for (const [key, prop] of Object.entries(node.component.props)) {
          const property = clean(key);
          let blockValue = null;
          let blockKnown = true;
          let changed = false;
          if (ownMain) {
            blockKnown = prop.default !== void 0;
            blockValue = blockKnown ? prop.default : null;
            changed = blockKnown && String(prop.value) !== String(prop.default);
          } else if (block === null) {
            blockKnown = false;
          } else if (swapped) {
            changed = true;
          } else if (property in block.props) {
            blockValue = block.props[property];
            changed = String(prop.value) !== String(blockValue);
          } else blockKnown = false;
          if (changed) target.changed += 1;
          if (!blockKnown) target.unknown += 1;
          const row = {
            key: node.id + ":" + property,
            instancePath: next.join(" \u203A "),
            nodeId: node.id,
            placementId: target.nodeId,
            component: node.component.setName || node.component.sourceName || node.name,
            property,
            type: prop.type,
            value: prop.value,
            blockValue,
            blockKnown,
            swappedHere: swapped,
            componentDefault: prop.default,
            source: !nested ? "own" : node.component.exposed ? "exposed" : "nested",
            changedHere: changed
          };
          if (prop.options) row.options = prop.options;
          rows.push(row);
        }
      }
      for (const child of (_a = node.children) != null ? _a : []) await visit(child, next, current);
    };
    for (const root of roots) await visit(root, [], null);
    return { rows, placements };
  }
  function placedInstanceBriefLines(placed) {
    if (placed.placements.length === 0) return [];
    const lines = ["### Placed Instances", "", "Where a component is placed in this layout it uses the component's own settings: every setting not listed here uses the component's own. Listed is only what a placement changes, the value here against the component's. The complete list is `placedInstances[]` in the JSON.", ""];
    const changed = placed.rows.filter((row) => row.changedHere);
    if (changed.length > 0) {
      lines.push("| Placement | Node | Property | Type | Value here | Component value | Source |", "| --- | --- | --- | --- | --- | --- | --- |");
      for (const row of changed) lines.push("| " + row.instancePath + " | #" + row.nodeId + " | " + row.property + " | " + row.type + " | " + showPropertyValue(row.value) + " | " + (row.swappedHere ? "(swapped here)" : showPropertyValue(row.blockValue)) + " | " + row.source + " |");
      lines.push("");
    }
    const byComponent = /* @__PURE__ */ new Map();
    for (const placement of placed.placements) {
      const entry = byComponent.get(placement.component) || { unchanged: 0, unknown: 0 };
      if (placement.changed === 0) entry.unchanged += 1;
      entry.unknown += placement.unknown;
      byComponent.set(placement.component, entry);
    }
    byComponent.forEach((entry, component) => {
      if (entry.unchanged > 0) lines.push("- " + component + ": " + entry.unchanged + (entry.unchanged === 1 ? " placement uses" : " placements use") + " the component's settings unchanged.");
      if (entry.unknown > 0) lines.push("- " + component + ": " + entry.unknown + (entry.unknown === 1 ? " setting" : " settings") + " could not be compared with the component's own (the component, or the one it sits in, is in a library this export cannot read).");
    });
    lines.push("");
    return lines;
  }
  function nodeKind(type) {
    if (type === "SPEC_BLOCK") return "spec";
    const known = ["SLICE", "FRAME", "GROUP", "COMPONENT_SET", "COMPONENT", "INSTANCE", "BOOLEAN_OPERATION", "VECTOR", "STAR", "LINE", "ELLIPSE", "POLYGON", "RECTANGLE", "TEXT", "TEXT_PATH", "TRANSFORM_GROUP", "STICKY", "CONNECTOR", "SHAPE_WITH_TEXT", "CODE_BLOCK", "STAMP", "WIDGET", "EMBED", "LINK_UNFURL", "MEDIA", "SECTION", "HIGHLIGHT", "WASHI_TAPE", "TABLE", "SLIDE", "SLIDE_ROW", "SLIDE_GRID", "SLOT", "INTERACTIVE_SLIDE_ELEMENT"];
    return known.indexOf(type) !== -1 ? "design" : "builtReference";
  }
  function designChildren(node) {
    return "children" in node ? node.children.filter((child) => nodeKind(child.type) === "design") : [];
  }
  async function readSpec(node, specApi) {
    var _a;
    if (!specApi || typeof specApi.getContent !== "function") return { id: node.id, name: node.name, markdown: null, markdownUnavailable: "api-absent" };
    try {
      let content = await specApi.getContent({ specNodeId: node.id });
      if (!content || typeof content.markdown !== "string") return { id: node.id, name: node.name, markdown: null, markdownUnavailable: "error: getContent returned no markdown" };
      let markdown = content.markdown;
      while (content.hasMore && typeof content.linesReturned === "number" && content.linesReturned > 0) {
        const offset = ((_a = content.offset) != null ? _a : 0) + content.linesReturned;
        content = await specApi.getContent({ specNodeId: node.id, offset });
        if (!content || typeof content.markdown !== "string") break;
        markdown += (markdown === "" || markdown.endsWith("\n") ? "" : "\n") + content.markdown;
      }
      return { id: node.id, name: node.name, markdown };
    } catch (e) {
      return { id: node.id, name: node.name, markdown: null, markdownUnavailable: "error: " + (e && typeof e.message === "string" ? e.message : String(e)) };
    }
  }
  function specUnavailableLine(spec, file) {
    const why = spec.markdownUnavailable && spec.markdownUnavailable.startsWith("error: ") ? "figma.spec.getContent failed: " + spec.markdownUnavailable.slice("error: ".length) : "Figma doesn't give plugins spec text";
    const where = "Read it from the spec index entry for node " + spec.id + " in file " + file.name + (file.key ? " (key " + file.key + ")" : "") + ".";
    return "_Spec text not exported (" + why + "). " + where + "_";
  }
  function specBriefLines(specs, builtReference, file = { name: "" }) {
    const lines = [];
    if (specs.length > 0) {
      lines.push("## Specs", "");
      for (const spec of specs) {
        lines.push("### " + spec.name + " #" + spec.id, "", spec.markdown !== null ? spec.markdown : specUnavailableLine(spec, file), "");
      }
    }
    if (builtReference.length > 0) {
      lines.push("## Built reference", "", "Code layers and other non-design node kinds. Listed for context; not read as design.", "");
      for (const item of builtReference) lines.push("- **" + item.name + "** (" + item.type + ") #" + item.id);
      lines.push("");
    }
    return lines;
  }
  var namingPolicy = {
    version: NAMING_POLICY_VERSION,
    input: "Full slash-delimited variable name plus its collection family/name.",
    transformations: ["Split on slash.", "Trim segments.", "Split camelCase and acronym boundaries.", "Replace non-alphanumeric runs with separators.", "Lowercase all words.", "Drop one leading segment when its normalized value is core.", "After normalization, drop a leading variable path segment when it equals the normalized collection family/name.", "Collapse an immediately preceding normalized segment when the next segment is identical or begins with the preceding segment plus a hyphen."],
    manualPrecedence: "A non-empty variable.codeSyntax value is emitted unchanged with source manual; otherwise the derived value is emitted.",
    examples: [{ collection: "color", input: "color/background/default/primary", WEB: "--background-default-primary", ANDROID: "background_default_primary", iOS: "backgroundDefaultPrimary" }]
  };
  var unitsPolicy = {
    version: UNITS_POLICY_VERSION,
    statement: "Figma stores numeric values, not responsive CSS or platform units. storedUnit/sourceUnit describe the raw design value; buildUnit is a recommendation.",
    rootFontSizePx: 16,
    rules: ["Opacity and explicit percentage semantics infer one scale per collection/group cohort.", "Classified FLOAT modes carry deterministic build cells.", "Effect blur radii remain px and integral grid column counts remain unitless.", "Aliases inherit terminal type, scope, name, collection, and cohort semantics.", "Contextual pixel line height and letter spacing convert using the known font size."]
  };
  var typeRampPolicy = { version: TYPE_RAMP_POLICY_VERSION, statement: "Typography preserves exact Figma values and binding provenance while exposing contextual developer-ready values." };
  var responsivePolicy = { version: RESPONSIVE_POLICY_VERSION, rootFontSizePx: 16, fitToleranceRem: 0.125, statement: "Figma mode values remain source samples; endpoint clamps are recommendations only when every sample fits." };
  var fingerprintPolicy = {
    version: FINGERPRINT_POLICY_VERSION,
    hashAlgorithm: "SHA-256",
    encoding: "UTF-8",
    fieldsInScope: {
      variables: ["identity(key, fallback id)", "id", "key", "name", "collection identity/name", "type", "scopes", "manual codeSyntax", "ordered mode IDs/names/parent IDs/raw values; aliases represented by target variable IDs"],
      styles: ["identity(key, fallback id)", "id", "key", "type", "name", "properties including variable alias target IDs"]
    },
    volatileExclusions: ["generatedAt", "usage", "diff/changes", "publish status", "descriptions", "derived naming", "unit hints", "responsive behavior", "contextual typography", "consumer data", "contentHash"],
    objectKeys: "Recursively sorted lexicographically.",
    numbers: "Finite numbers use decimal form rounded to at most 12 fractional places with trailing zeroes removed; negative zero is 0.",
    identityAndSorting: "Identity and primary sort use key, falling back to id only when key is absent; id and key remain fingerprint values.",
    arrays: "Collection modes retain Figma order; scopes and top-level variable/style state records are sorted lexicographically; all other arrays retain semantic source order."
  };
  var contentHashPolicy = { version: "1", hashAlgorithm: "SHA-256", encoding: "UTF-8", serialization: "The same canonical serializer as fingerprint.policy.", stablePayload: "Schema/contract/lane, document and page identity, selected node IDs/names, options, current design-system state hash, policy metadata, companion identity excluding generation time, and the structured selected layer tree.", exclusions: ["Every object property named contentHash.", "Every object property named generatedAt.", "Every object property named changes.", "Changelog Markdown and time-derived export filenames."] };
  var isExecuting = false;
  function words(value) {
    return value.trim().replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").split(/[^A-Za-z0-9]+/).filter(Boolean).map((word) => word.toLowerCase());
  }
  function deriveCodeSyntax(fullName, collectionName, manual) {
    var _a;
    const normalized = fullName.split("/").map(words).filter((segment) => segment.length > 0);
    let segments = ((_a = normalized[0]) == null ? void 0 : _a.join("-")) === "core" ? normalized.slice(1) : normalized;
    const collectionSegments = collectionName.split("/").map((part) => words(part).join("-")).filter(Boolean);
    const collectionWithoutCore = collectionSegments[0] === "core" ? collectionSegments.slice(1) : collectionSegments;
    const families = new Set([collectionWithoutCore.join("-"), collectionWithoutCore[collectionWithoutCore.length - 1]].filter(Boolean));
    if (segments.length > 1 && families.has(segments[0].join("-"))) segments = segments.slice(1);
    const collapsed = segments.reduce((result, segment) => {
      var _a2;
      const previous = (_a2 = result[result.length - 1]) == null ? void 0 : _a2.join("-");
      const current = segment.join("-");
      if (previous && (current === previous || current.startsWith(previous + "-"))) result[result.length - 1] = segment;
      else result.push(segment);
      return result;
    }, []);
    const allWords = collapsed.reduce((result, segment) => result.concat(segment), []);
    const web = "--" + collapsed.map((segment) => segment.join("-")).join("-");
    const android = allWords.join("_");
    const ios = allWords.map((word, index) => index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)).join("");
    return { WEB: manual.WEB ? { value: manual.WEB, source: "manual" } : { value: web || "--token", source: "derived" }, ANDROID: manual.ANDROID ? { value: manual.ANDROID, source: "manual" } : { value: android || "token", source: "derived" }, iOS: manual.iOS ? { value: manual.iOS, source: "manual" } : { value: ios || "token", source: "derived" } };
  }
  function rounded(value) {
    return Math.round(value * 1e6) / 1e6;
  }
  function snapToPercent(fraction) {
    const nearest = Math.round(fraction * 100) / 100;
    return Math.abs(fraction - nearest) <= 5e-3 ? nearest : Math.round(fraction * 1e3) / 1e3;
  }
  function parseViewportDescription(description) {
    const m = description.match(/(\d+)\s*%\s+of\s+screen\s+(width|height)/i);
    return m ? { axis: m[2].toLowerCase(), percent: Number(m[1]) } : null;
  }
  function inferScale(values) {
    if (!values.length || values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) return { status: "ambiguous", sourceScale: null, conversionStrategy: null };
    return values.every((value) => value <= 1) ? { status: "resolved", sourceScale: "fraction-0-1", conversionStrategy: "identity" } : { status: "resolved", sourceScale: "percent-0-100", conversionStrategy: "divide-by-100" };
  }
  function inferUnitHint(type, scopes, name, rawValue, associatedFontSizePx, scale, inheritedFrom) {
    if (type !== "FLOAT") return { storedUnit: null, sourceUnit: null, buildUnit: null, conversionStrategy: null, confidence: "none", source: "unresolved", policy: "Units do not apply to this variable type." };
    const terms = words(name);
    const has = (...values) => values.some((value) => terms.includes(value));
    const withValue = (value) => value === void 0 || !Number.isFinite(value) ? {} : { convertedValue: rounded(value) };
    const base = __spreadValues(__spreadValues({ storedUnit: "raw-number" }, rawValue === void 0 ? {} : { rawValue: rounded(rawValue) }), inheritedFrom ? { inheritedFrom } : {});
    const source = (fallback) => inheritedFrom ? "inherited" : fallback;
    if (scopes.includes("STROKE_FLOAT") || has("stroke", "border", "outline")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "px", conversionStrategy: "identity" }), withValue(rawValue)), { confidence: scopes.includes("STROKE_FLOAT") ? "high" : "medium", source: scopes.includes("STROKE_FLOAT") ? "scope" : "name", policy: "Border and stroke widths remain px." });
    if (scopes.includes("EFFECT_FLOAT") || has("blur") && (has("radius") || terms.length <= 2)) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "px", conversionStrategy: "identity" }), withValue(rawValue)), { confidence: "high", source: source(scopes.includes("EFFECT_FLOAT") ? "scope" : "name"), policy: "Effect blur radius remains px." });
    const columnCount = has("grid") && has("columns") || has("column") && has("count") || has("columncount");
    if (columnCount && (rawValue === void 0 || Number.isInteger(rawValue))) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "raw-number", buildUnit: "unitless", conversionStrategy: "identity" }), withValue(rawValue)), { confidence: "high", source: source("name"), policy: "Integral grid column counts are unitless." });
    if (has("breakpoint", "device", "viewport", "screen")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "px", conversionStrategy: "identity" }), withValue(rawValue)), { confidence: "high", source: "name", policy: "Breakpoint and device/viewport/screen dimensions remain px." });
    if (scopes.includes("FONT_SIZE") || has("font") && has("size")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "rem", conversionStrategy: "divide-by-root-font-size", rootFontSizePx: 16 }), withValue(rawValue === void 0 ? void 0 : rawValue / 16)), { confidence: scopes.includes("FONT_SIZE") ? "high" : "medium", source: scopes.includes("FONT_SIZE") ? "scope" : "name", policy: "Font size is recommended in rem relative to the root font size." });
    if (has("line") && has("height") || has("lineheight")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "unitless", conversionStrategy: "divide-by-associated-font-size" }), withValue(rawValue === void 0 || !associatedFontSizePx ? void 0 : rawValue / associatedFontSizePx)), { confidence: associatedFontSizePx ? "high" : "medium", source: associatedFontSizePx ? "context" : "name", policy: "Line height is unitless; conversion requires an associated font size." });
    if (has("letter") && has("spacing") || has("letterspacing")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "em", conversionStrategy: "divide-by-associated-font-size" }), withValue(rawValue === void 0 || !associatedFontSizePx ? void 0 : rawValue / associatedFontSizePx)), { confidence: associatedFontSizePx ? "high" : "medium", source: associatedFontSizePx ? "context" : "name", policy: "Letter spacing is recommended in em; conversion requires an associated font size." });
    const opacity = scopes.includes("OPACITY") || has("opacity", "alpha");
    const percentage = has("percent", "percentage", "pct", "proportion");
    if (opacity || percentage) {
      const normalization = scale != null ? scale : inferScale(rawValue === void 0 ? [] : [rawValue]);
      const fraction = normalization.status === "resolved" && rawValue !== void 0 ? rounded(normalization.sourceScale === "percent-0-100" ? rawValue / 100 : rawValue) : void 0;
      return __spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "raw-number", buildUnit: opacity ? "unitless" : "%", conversionStrategy: normalization.conversionStrategy, sourceScale: normalization.sourceScale, normalizationStatus: normalization.status }), opacity && fraction !== void 0 ? { normalizedValue: fraction, convertedValue: fraction } : {}), !opacity && fraction !== void 0 ? { normalizedFraction: fraction, percentageValue: rounded(fraction * 100), convertedValue: rounded(fraction * 100) } : {}), { confidence: normalization.status === "resolved" ? "high" : "none", source: source(normalization.status === "resolved" ? scopes.includes("OPACITY") ? "scope" : "name" : "unresolved"), policy: normalization.status === "resolved" ? "Scale inferred from all concrete terminal mode values." : "Scale is ambiguous; raw value is preserved without normalization." });
    }
    const dimensionalScope = scopes.find((scope) => scope === "WIDTH_HEIGHT" || scope === "GAP" || scope === "CORNER_RADIUS");
    if (dimensionalScope || has("spacing", "space", "gap", "gutter", "padding", "margin", "radius", "width", "height", "size", "dimension")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "rem", conversionStrategy: "divide-by-root-font-size", rootFontSizePx: 16 }), withValue(rawValue === void 0 ? void 0 : rawValue / 16)), { confidence: dimensionalScope ? "high" : "medium", source: dimensionalScope ? "scope" : "name", policy: "Spacing, gaps, dimensions, and radii are recommended in rem relative to the root font size." });
    return __spreadProps(__spreadValues({}, base), { sourceUnit: "raw-number", buildUnit: null, conversionStrategy: null, confidence: "none", source: "unresolved", policy: "No deterministic build-unit signal." });
  }
  function cohortFamily(name) {
    var _a;
    const parts = name.split("/").map((part) => words(part).join("-")).filter(Boolean);
    return parts.length > 1 ? parts[0] : ((_a = parts[0]) == null ? void 0 : _a.replace(/-?\d+$/, "")) || "ungrouped";
  }
  function buildValue(raw, hint) {
    if (hint.buildUnit === null || hint.conversionStrategy === null || hint.convertedValue === void 0) return { status: "unresolved", raw, confidence: hint.confidence, source: hint.source };
    const suffix = hint.buildUnit === "unitless" ? "" : hint.buildUnit === "%" ? "%" : hint.buildUnit;
    return { status: "resolved", raw, value: hint.convertedValue, unit: hint.buildUnit, css: String(hint.convertedValue) + suffix, conversionStrategy: hint.conversionStrategy, sourceScale: hint.sourceScale, confidence: hint.confidence, source: hint.source, inheritedFrom: hint.inheritedFrom };
  }
  function textDecorationLengthCss(field) {
    if (!field) return void 0;
    if (field.unit === "AUTO") return "auto";
    if (field.unit === "PERCENT") return rounded(field.value / 100) + "em";
    if (field.unit === "PIXELS") return rounded(field.value) + "px";
    return void 0;
  }
  function buildTextDecorationDetail(source) {
    const decoration = source.textDecoration;
    if (decoration !== "UNDERLINE" && decoration !== "STRIKETHROUGH") return void 0;
    const unresolved = [];
    const has = (key) => key in source;
    const style = has("textDecorationStyle") ? source.textDecorationStyle : (unresolved.push("style"), null);
    const offset = has("textDecorationOffset") ? source.textDecorationOffset : (unresolved.push("offset"), null);
    const thickness = has("textDecorationThickness") ? source.textDecorationThickness : (unresolved.push("thickness"), null);
    const skipInk = has("textDecorationSkipInk") ? source.textDecorationSkipInk : (unresolved.push("skipInk"), null);
    const color = has("textDecorationColor") ? source.textDecorationColor : (unresolved.push("color"), null);
    const detail = { decoration: decoration.toLowerCase() };
    if (style) detail.style = style.toLowerCase();
    if (thickness) detail.thickness = thickness;
    if (offset) detail.offset = offset;
    if (skipInk !== null && skipInk !== void 0) detail.skipInk = skipInk;
    if (color) detail.color = color.value === "AUTO" ? "auto" : color.value;
    const css = {};
    if (style) css.textDecorationStyle = style.toLowerCase();
    const thicknessCss = textDecorationLengthCss(thickness);
    if (thicknessCss) css.textDecorationThickness = thicknessCss;
    const offsetCss = textDecorationLengthCss(offset);
    if (offsetCss) css.textUnderlineOffset = offsetCss;
    if (skipInk !== null && skipInk !== void 0) css.textDecorationSkipInk = skipInk ? "auto" : "none";
    if (color) css.textDecorationColor = color.value === "AUTO" ? "currentColor" : "rgba-paint";
    if (Object.keys(css).length > 0) detail.css = css;
    if (unresolved.length > 0) detail.unresolved = unresolved;
    return detail;
  }
  function contextualTypography(fontSize, lineHeight, letterSpacing, sourceContext) {
    const size = typeof fontSize === "number" && Number.isFinite(fontSize) ? fontSize : null;
    const result = { fontSize: size === null ? { raw: String(fontSize), status: "mixed-or-unresolved" } : { raw: size, px: size, rem: rounded(size / 16), conversion: { strategy: "divide-by-root-font-size", rootFontSizePx: 16, source: sourceContext } } };
    if (lineHeight && typeof lineHeight === "object" && "unit" in lineHeight) {
      const value = lineHeight;
      result.lineHeight = value.unit === "AUTO" ? { raw: lineHeight, unit: "AUTO", preserved: true } : value.unit === "PIXELS" && typeof value.value === "number" ? __spreadValues({ raw: lineHeight, unit: "PIXELS", px: value.value }, size === null ? { status: "context-unresolved" } : { unitlessRatio: rounded(value.value / size), conversion: { strategy: "divide-by-associated-font-size", fontSizePx: size, source: sourceContext } }) : value.unit === "PERCENT" && typeof value.value === "number" ? { raw: lineHeight, unit: "PERCENT", percentageValue: value.value, normalizedFraction: rounded(value.value / 100), conversion: { strategy: "divide-by-100", source: "figma-percent-semantics" } } : { raw: String(lineHeight), status: "mixed-or-unresolved" };
    }
    if (letterSpacing && typeof letterSpacing === "object" && "unit" in letterSpacing) {
      const value = letterSpacing;
      result.letterSpacing = value.unit === "PIXELS" && typeof value.value === "number" ? __spreadValues({ raw: letterSpacing, unit: "PIXELS", px: value.value }, size === null ? { status: "context-unresolved" } : { em: rounded(value.value / size), conversion: { strategy: "divide-by-associated-font-size", fontSizePx: size, source: sourceContext } }) : value.unit === "PERCENT" && typeof value.value === "number" ? { raw: letterSpacing, unit: "PERCENT", percentageValue: value.value, em: rounded(value.value / 100), conversion: { strategy: "percent-of-font-size-to-em", source: "figma-percent-semantics" } } : { raw: String(letterSpacing), status: "mixed-or-unresolved" };
    }
    return result;
  }
  function responsiveRules(samples, allowViewport = true) {
    const RATIO_TOLERANCE = 5e-3;
    const constantRatio = (group, ref) => {
      const pairs = group.filter((s) => s.rawPx !== null && s[ref] !== null && s[ref] > 0);
      if (pairs.length < 2) return null;
      const ratios = pairs.map((s) => s.rawPx / s[ref]);
      const first = ratios[0];
      if (ratios.every((r) => Math.abs(r - first) <= RATIO_TOLERANCE)) return snapToPercent(first);
      return null;
    };
    const variants = ["default", "flush", "sidebar-main", "sidebar-main-flush"];
    const rules = [];
    for (const layoutVariant of variants) {
      const group = samples.filter((sample) => sample.layoutVariant === layoutVariant).sort((a, b) => {
        var _a, _b;
        return ((_a = a.widthPx) != null ? _a : Infinity) - ((_b = b.widthPx) != null ? _b : Infinity) || a.modeId.localeCompare(b.modeId);
      });
      if (!group.length) continue;
      if (group.length === 1) {
        const s = group[0];
        if (s.buildRem !== null) {
          rules.push({ layoutVariant, strategy: "fixed", samples: group, minRem: s.buildRem, maxRem: s.buildRem });
        } else {
          rules.push({ layoutVariant, strategy: "sample-only", samples: group });
        }
        continue;
      }
      const numericBuildRems = group.filter((s) => s.buildRem !== null).map((s) => s.buildRem);
      if (numericBuildRems.length > 0 && new Set(numericBuildRems).size === 1) {
        rules.push({ layoutVariant, strategy: "fixed", samples: group, minRem: numericBuildRems[0], maxRem: numericBuildRems[0] });
        continue;
      }
      if (allowViewport) {
        const vwFraction = constantRatio(group, "widthPx");
        if (vwFraction !== null) {
          rules.push({ layoutVariant, strategy: "viewport-width", samples: group, viewportFraction: vwFraction, css: String(rounded(vwFraction * 100)) + "vw" });
          continue;
        }
        const vhFraction = constantRatio(group, "heightPx");
        if (vhFraction !== null) {
          rules.push({ layoutVariant, strategy: "viewport-height", samples: group, viewportFraction: vhFraction, css: String(rounded(vhFraction * 100)) + "dvh" });
          continue;
        }
      }
      if (group.some((sample) => sample.widthPx === null || sample.buildRem === null)) {
        rules.push({ layoutVariant, strategy: "unresolved", samples: group });
        continue;
      }
      const values = group.map((sample) => sample.buildRem);
      if (new Set(values).size === 1) {
        rules.push({ layoutVariant, strategy: "fixed", samples: group, minRem: values[0], maxRem: values[0] });
        continue;
      }
      if (!group.every((sample, index) => index === 0 || sample.widthPx > group[index - 1].widthPx) || !values.every((value, index) => index === 0 || value >= values[index - 1])) {
        rules.push({ layoutVariant, strategy: "mode-stepped", samples: group });
        continue;
      }
      const first = group[0];
      const last = group[group.length - 1];
      const slope = rounded((last.buildRem - first.buildRem) / (last.widthPx - first.widthPx));
      const intercept = rounded(first.buildRem - slope * first.widthPx);
      const maxErrorRem = rounded(Math.max(...group.map((sample) => Math.abs(sample.buildRem - (slope * sample.widthPx + intercept)))));
      if (maxErrorRem > 0.125) {
        rules.push({ layoutVariant, strategy: "mode-stepped", samples: group, fit: { maxErrorRem, toleranceRem: 0.125 } });
        continue;
      }
      const minRem = Math.min(...values);
      const maxRem = Math.max(...values);
      rules.push({ layoutVariant, strategy: "fluid-clamp", samples: group, minRem, maxRem, css: "clamp(" + minRem + "rem, " + rounded(slope * 100) + "vw + " + intercept + "rem, " + maxRem + "rem)", fit: { maxErrorRem, toleranceRem: 0.125 } });
    }
    return rules;
  }
  var policyFixtures = { opacity50: inferUnitHint("FLOAT", ["OPACITY"], "opacity", 50, void 0, inferScale([50])), opacityPoint5: inferUnitHint("FLOAT", ["OPACITY"], "opacity", 0.5, void 0, inferScale([0.5])), percentagePoint5: inferUnitHint("FLOAT", [], "percentage", 0.5, void 0, inferScale([0.5])), font16: inferUnitHint("FLOAT", ["FONT_SIZE"], "font-size", 16), gap24: inferUnitHint("FLOAT", ["GAP"], "gap", 24), lineHeight24Over16: inferUnitHint("FLOAT", [], "line-height", 24, 16), letterSpacingPoint32Over16: inferUnitHint("FLOAT", [], "letter-spacing", 0.32, 16), fluidGap: responsiveRules([{ modeId: "sm", modeName: "sm", family: "sm", widthPx: 320, heightPx: null, layoutVariant: "default", rawPx: 16, buildRem: 1 }, { modeId: "lg", modeName: "lg", family: "lg", widthPx: 1280, heightPx: null, layoutVariant: "default", rawPx: 32, buildRem: 2 }])[0] };
  function colorToHex(value) {
    const channel = (number) => Math.round(Math.max(0, Math.min(1, number)) * 255).toString(16).padStart(2, "0").toUpperCase();
    return `#${channel(value.r)}${channel(value.g)}${channel(value.b)}${"a" in value ? channel(value.a) : "FF"}`;
  }
  function safeValue(value) {
    if (typeof value !== "object" || value === null) return value;
    if ("r" in value && "g" in value && "b" in value) return colorToHex(value);
    if (Array.isArray(value)) return value.map(safeValue);
    const result = {};
    for (const [key, child] of Object.entries(value)) result[key] = safeValue(child);
    return result;
  }
  function isAlias(value) {
    return typeof value === "object" && value !== null && "type" in value && value.type === "VARIABLE_ALIAS" && "id" in value && typeof value.id === "string";
  }
  function composeColorArguments(value) {
    if (typeof value !== "object" || value === null) return null;
    const expression = value;
    if ("type" in expression && expression.type === "VARIABLE_EXPRESSION" && expression.expressionFunction === "COMPOSE_COLOR" && Array.isArray(expression.expressionArguments) && expression.expressionArguments.length === 2 && isAlias(expression.expressionArguments[0]) && isAlias(expression.expressionArguments[1])) {
      return [expression.expressionArguments[0], expression.expressionArguments[1]];
    }
    if ("color" in expression && "opacity" in expression && isAlias(expression.color) && isAlias(expression.opacity)) return [expression.color, expression.opacity];
    return null;
  }
  function isComposeColorExpression(value) {
    return composeColorArguments(value) !== null;
  }
  function identity(item) {
    return item.key || item.id;
  }
  function normalizeNumber(value) {
    if (!Number.isFinite(value)) return JSON.stringify(String(value));
    if (Object.is(value, -0)) return "0";
    if (Number.isInteger(value)) return String(value);
    return value.toFixed(12).replace(/0+$/, "").replace(/\.$/, "");
  }
  function canonicalSerialize(value, excludedKeys = /* @__PURE__ */ new Set()) {
    if (value === null) return "null";
    if (typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
    if (typeof value === "number") return normalizeNumber(value);
    if (value === void 0) return "null";
    if (Array.isArray(value)) return `[${value.map((item) => canonicalSerialize(item, excludedKeys)).join(",")}]`;
    if (typeof value === "object") {
      const object = value;
      const keys = Object.keys(object).filter((key) => !excludedKeys.has(key) && object[key] !== void 0).sort();
      return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalSerialize(object[key], excludedKeys)}`).join(",")}}`;
    }
    return JSON.stringify(String(value));
  }
  function sha256(text) {
    const source = unescape(encodeURIComponent(text));
    const byteLength = source.length;
    const paddedLength = Math.ceil((byteLength + 9) / 64) * 64;
    const bytes = new Uint8Array(paddedLength);
    for (let index = 0; index < byteLength; index += 1) bytes[index] = source.charCodeAt(index);
    bytes[byteLength] = 128;
    const bitLength = byteLength * 8;
    for (let index = 0; index < 8; index += 1) bytes[paddedLength - 1 - index] = Math.floor(bitLength / Math.pow(256, index)) & 255;
    const constants = [
      1116352408,
      1899447441,
      3049323471,
      3921009573,
      961987163,
      1508970993,
      2453635748,
      2870763221,
      3624381080,
      310598401,
      607225278,
      1426881987,
      1925078388,
      2162078206,
      2614888103,
      3248222580,
      3835390401,
      4022224774,
      264347078,
      604807628,
      770255983,
      1249150122,
      1555081692,
      1996064986,
      2554220882,
      2821834349,
      2952996808,
      3210313671,
      3336571891,
      3584528711,
      113926993,
      338241895,
      666307205,
      773529912,
      1294757372,
      1396182291,
      1695183700,
      1986661051,
      2177026350,
      2456956037,
      2730485921,
      2820302411,
      3259730800,
      3345764771,
      3516065817,
      3600352804,
      4094571909,
      275423344,
      430227734,
      506948616,
      659060556,
      883997877,
      958139571,
      1322822218,
      1537002063,
      1747873779,
      1955562222,
      2024104815,
      2227730452,
      2361852424,
      2428436474,
      2756734187,
      3204031479,
      3329325298
    ];
    const hash = [1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225];
    const rotate = (value, amount) => value >>> amount | value << 32 - amount;
    const schedule = new Array(64);
    for (let offset = 0; offset < paddedLength; offset += 64) {
      for (let index = 0; index < 16; index += 1) {
        const position = offset + index * 4;
        schedule[index] = bytes[position] << 24 | bytes[position + 1] << 16 | bytes[position + 2] << 8 | bytes[position + 3];
      }
      for (let index = 16; index < 64; index += 1) {
        const s0 = rotate(schedule[index - 15], 7) ^ rotate(schedule[index - 15], 18) ^ schedule[index - 15] >>> 3;
        const s1 = rotate(schedule[index - 2], 17) ^ rotate(schedule[index - 2], 19) ^ schedule[index - 2] >>> 10;
        schedule[index] = schedule[index - 16] + s0 + schedule[index - 7] + s1 | 0;
      }
      let a = hash[0];
      let b = hash[1];
      let c = hash[2];
      let d = hash[3];
      let e = hash[4];
      let f = hash[5];
      let g = hash[6];
      let h = hash[7];
      for (let index = 0; index < 64; index += 1) {
        const sum1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
        const choice = e & f ^ ~e & g;
        const temp1 = h + sum1 + choice + constants[index] + schedule[index] | 0;
        const sum0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
        const majority = a & b ^ a & c ^ b & c;
        const temp2 = sum0 + majority | 0;
        h = g;
        g = f;
        f = e;
        e = d + temp1 | 0;
        d = c;
        c = b;
        b = a;
        a = temp1 + temp2 | 0;
      }
      hash[0] = hash[0] + a | 0;
      hash[1] = hash[1] + b | 0;
      hash[2] = hash[2] + c | 0;
      hash[3] = hash[3] + d | 0;
      hash[4] = hash[4] + e | 0;
      hash[5] = hash[5] + f | 0;
      hash[6] = hash[6] + g | 0;
      hash[7] = hash[7] + h | 0;
    }
    return hash.map((value) => (value >>> 0).toString(16).padStart(8, "0")).join("");
  }
  function aliasesAsIds(value) {
    if (isAlias(value)) return { type: "VARIABLE_ALIAS", id: value.id };
    if (Array.isArray(value)) return value.map(aliasesAsIds);
    if (typeof value !== "object" || value === null) return safeValue(value);
    const result = {};
    for (const [key, child] of Object.entries(value)) result[key] = aliasesAsIds(child);
    return result;
  }
  function fingerprintStyleProperties(type, styleInput, raw) {
    var _b, _c, _d, _e, _f;
    const style = styleInput;
    if (type !== "TEXT" || typeof raw !== "object" || raw === null) return raw;
    const _a = raw, { textDecorationDetail: _drop } = _a, rest = __objRest(_a, ["textDecorationDetail"]);
    return __spreadProps(__spreadValues({}, rest), {
      textDecorationStyle: "textDecorationStyle" in style ? (_b = style.textDecorationStyle) != null ? _b : null : null,
      textDecorationOffset: "textDecorationOffset" in style ? (_c = style.textDecorationOffset) != null ? _c : null : null,
      textDecorationThickness: "textDecorationThickness" in style ? (_d = style.textDecorationThickness) != null ? _d : null : null,
      textDecorationColor: "textDecorationColor" in style ? (_e = style.textDecorationColor) != null ? _e : null : null,
      textDecorationSkipInk: "textDecorationSkipInk" in style ? (_f = style.textDecorationSkipInk) != null ? _f : null : null
    });
  }
  function subjectSnapshotKeys(subjectKey) {
    return { meta: SNAPSHOT_META_KEY + "." + subjectKey, chunks: SNAPSHOT_CHUNK_PREFIX + subjectKey + "." };
  }
  function readFrameSnapshot(metaKey, chunkPrefix) {
    try {
      const metadata = JSON.parse(figma.root.getPluginData(metaKey) || "null");
      if (!(metadata == null ? void 0 : metadata.chunks) || metadata.chunks < 1) return null;
      let json = "";
      for (let index = 0; index < metadata.chunks; index += 1) json += figma.root.getPluginData(`${chunkPrefix}${index}`);
      const parsed = JSON.parse(json);
      return parsed.version === 1 || parsed.version === 2 || parsed.version === 3 ? parsed : null;
    } catch (e) {
      return null;
    }
  }
  function loadFrameSnapshot(subjectKey, rootNodeIds) {
    var _a, _b, _c;
    const keys = subjectSnapshotKeys(subjectKey);
    const subjectSnapshot = readFrameSnapshot(keys.meta, keys.chunks);
    const expected = [...rootNodeIds].sort().join("|");
    if (subjectSnapshot && [...(_a = subjectSnapshot.rootNodeIds) != null ? _a : subjectSnapshot.frames.map((frame) => frame.nodeId)].sort().join("|") === expected) return subjectSnapshot;
    const legacy = readFrameSnapshot(SNAPSHOT_META_KEY, SNAPSHOT_CHUNK_PREFIX);
    const legacyIds = [...(_c = (_b = legacy == null ? void 0 : legacy.rootNodeIds) != null ? _b : legacy == null ? void 0 : legacy.frames.map((frame) => frame.nodeId)) != null ? _c : []].sort().join("|");
    return legacy && legacyIds === expected ? legacy : null;
  }
  function persistFrameSnapshot(subjectKey, snapshot) {
    var _a, _b;
    const keys = subjectSnapshotKeys(subjectKey);
    const previousMetaText = figma.root.getPluginData(keys.meta);
    let previousChunks = 0;
    try {
      previousChunks = (_b = (_a = JSON.parse(previousMetaText || "null")) == null ? void 0 : _a.chunks) != null ? _b : 0;
    } catch (e) {
      previousChunks = 0;
    }
    const json = JSON.stringify(snapshot);
    const chunks = Math.ceil(json.length / SNAPSHOT_CHUNK_SIZE);
    for (let index = 0; index < chunks; index += 1) figma.root.setPluginData(`${keys.chunks}${index}`, json.slice(index * SNAPSHOT_CHUNK_SIZE, (index + 1) * SNAPSHOT_CHUNK_SIZE));
    for (let index = chunks; index < previousChunks; index += 1) figma.root.setPluginData(`${keys.chunks}${index}`, "");
    figma.root.setPluginData(keys.meta, JSON.stringify({ version: snapshot.version, subjectKey, chunks, generatedAt: snapshot.generatedAt, contentHash: snapshot.contentHash }));
  }
  function compareFrames(previous, current) {
    var _a, _b, _c, _d;
    const before = new Map(previous.map((item) => [item.nodeId, item]));
    const after = new Map(current.map((item) => [item.nodeId, item]));
    const added = [];
    const removed = [];
    const renamed = [];
    const contentChanged = [];
    const hasOverlap = current.some((item) => before.has(item.nodeId));
    for (const item of current) {
      const old = before.get(item.nodeId);
      if (!old) {
        if (hasOverlap) added.push({ nodeId: item.nodeId, name: item.name });
        continue;
      }
      if (old.name !== item.name) renamed.push({ nodeId: item.nodeId, name: item.name, previousName: old.name });
      if (old.contentSignature !== item.contentSignature) {
        const entry = { nodeId: item.nodeId, name: item.name, before: old.contentSignature, after: item.contentSignature };
        const oldTexts = (_a = old.textStrings) != null ? _a : {};
        const newTexts = (_b = item.textStrings) != null ? _b : {};
        const textDiffs = [];
        for (const [id, newVal] of Object.entries(newTexts)) {
          const oldVal = oldTexts[id];
          if (oldVal !== void 0 && oldVal !== newVal) textDiffs.push(id + ': "' + oldVal.slice(0, 40) + '" \u2192 "' + newVal.slice(0, 40) + '"');
          else if (oldVal === void 0) textDiffs.push(id + ': added "' + newVal.slice(0, 40) + '"');
        }
        for (const id of Object.keys(oldTexts)) {
          if (!(id in newTexts)) textDiffs.push(id + ": removed");
        }
        const oldTokens = (_c = old.tokenBindings) != null ? _c : {};
        const newTokens = (_d = item.tokenBindings) != null ? _d : {};
        const tokenDiffs = [];
        for (const [id, newVal] of Object.entries(newTokens)) {
          const oldVal = oldTokens[id];
          if (oldVal !== void 0 && oldVal !== newVal) tokenDiffs.push(id + ": " + oldVal + " \u2192 " + newVal);
          else if (oldVal === void 0) tokenDiffs.push(id + ": bound to " + newVal);
        }
        for (const id of Object.keys(oldTokens)) {
          if (!(id in newTokens)) tokenDiffs.push(id + ": unbound");
        }
        if (textDiffs.length > 0 || tokenDiffs.length > 0) {
          entry.textDiffs = textDiffs;
          entry.tokenDiffs = tokenDiffs;
        }
        contentChanged.push(entry);
      }
    }
    for (const item of previous) if (!after.has(item.nodeId) && hasOverlap) removed.push({ nodeId: item.nodeId, name: item.name });
    return { added, removed, renamed, contentChanged };
  }
  function compareSnapshotNodes(previous, current) {
    var _a, _b;
    const oldNodes = /* @__PURE__ */ new Map();
    const newNodes = /* @__PURE__ */ new Map();
    for (const frame of previous) for (const node of (_a = frame.nodes) != null ? _a : []) oldNodes.set(node.nodeId, node);
    for (const frame of current) for (const node of (_b = frame.nodes) != null ? _b : []) newNodes.set(node.nodeId, node);
    const result = { available: true, added: [], removed: [], renamed: [], moved: [], reordered: [], changed: [] };
    for (const node of newNodes.values()) {
      const old = oldNodes.get(node.nodeId);
      if (!old) {
        result.added.push({ nodeId: node.nodeId, name: node.name });
        continue;
      }
      if (old.name !== node.name) result.renamed.push({ nodeId: node.nodeId, name: node.name, previousName: old.name });
      if (old.parentId !== node.parentId) result.moved.push({ nodeId: node.nodeId, name: node.name, beforeParentId: old.parentId, afterParentId: node.parentId });
      else if (old.siblingIndex !== node.siblingIndex) result.reordered.push({ nodeId: node.nodeId, name: node.name, parentId: node.parentId, beforeIndex: old.siblingIndex, afterIndex: node.siblingIndex });
      const categories = ["geometry", "layout", "bindings", "annotations", "descriptions", "text", "component"];
      let categorized = false;
      for (const category of categories) {
        if (old[category] === node[category]) continue;
        categorized = true;
        result.changed.push({ nodeId: node.nodeId, name: node.name, category, before: old[category], after: node[category] });
      }
      if (!categorized && old.emitted !== node.emitted) result.changed.push({ nodeId: node.nodeId, name: node.name, category: "contentChanged", before: old.emitted, after: node.emitted });
    }
    for (const node of oldNodes.values()) if (!newNodes.has(node.nodeId)) result.removed.push({ nodeId: node.nodeId, name: node.name });
    return result;
  }
  async function computeDesignSystemFingerprint() {
    const hosted = figma.designSystemFingerprint;
    if (hosted) return hosted;
    const [localCollections, paintStyles, textStyles, effectStyles, gridStyles] = await Promise.all([
      figma.variables.getLocalVariableCollectionsAsync(),
      figma.getLocalPaintStylesAsync(),
      figma.getLocalTextStylesAsync(),
      figma.getLocalEffectStylesAsync(),
      figma.getLocalGridStylesAsync()
    ]);
    const variableState = [];
    let variableCount = 0;
    for (const collection of localCollections) {
      const extension = collection.isExtension ? collection : null;
      for (const variableId of collection.variableIds) {
        const variable = await figma.variables.getVariableByIdAsync(variableId);
        if (!variable) continue;
        variableCount += 1;
        const effectiveValues = collection.isExtension ? await variable.valuesByModeForCollectionAsync(collection) : variable.valuesByMode;
        const manualCodeSyntax = __spreadValues({}, variable.codeSyntax);
        const stateModes = collection.modes.map((mode) => {
          var _a, _b;
          return { id: mode.modeId, name: mode.name, parentModeId: (_b = (_a = extension == null ? void 0 : extension.modes.find((item) => item.modeId === mode.modeId)) == null ? void 0 : _a.parentModeId) != null ? _b : null, raw: aliasesAsIds(effectiveValues[mode.modeId]) };
        });
        variableState.push({ identity: identity(variable), id: variable.id, key: variable.key, name: variable.name, collection: { identity: identity(collection), id: collection.id, key: collection.key, name: collection.name }, type: variable.resolvedType, scopes: [...variable.scopes].sort(), codeSyntax: manualCodeSyntax, modes: stateModes });
      }
    }
    const styleGroups = { PAINT: paintStyles, TEXT: textStyles, EFFECT: effectStyles, GRID: gridStyles };
    const styleState = [];
    for (const type of ["PAINT", "TEXT", "EFFECT", "GRID"]) for (const style of styleGroups[type]) {
      let rawProperties;
      if (style.type === "PAINT") rawProperties = { paints: style.paints, boundVariables: style.boundVariables };
      else if (style.type === "TEXT") rawProperties = { fontFamily: style.fontName.family, fontStyle: style.fontName.style, fontSize: style.fontSize, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing, paragraphSpacing: style.paragraphSpacing, paragraphIndent: style.paragraphIndent, textCase: style.textCase, textDecoration: style.textDecoration, textDecorationDetail: buildTextDecorationDetail(style), boundVariables: style.boundVariables };
      else if (style.type === "EFFECT") rawProperties = { effects: style.effects, boundVariables: style.boundVariables };
      else rawProperties = { layoutGrids: style.layoutGrids, boundVariables: style.boundVariables };
      styleState.push({ identity: identity(style), id: style.id, key: style.key, type, name: style.name, properties: aliasesAsIds(fingerprintStyleProperties(type, style, rawProperties)) });
    }
    variableState.sort((left, right) => String(left.identity).localeCompare(String(right.identity)));
    styleState.sort((left, right) => String(left.identity).localeCompare(String(right.identity)));
    return { designSystemStateHash: sha256(canonicalSerialize({ variables: variableState, styles: styleState })), counts: { collections: localCollections.length, variables: variableCount, styles: styleState.length } };
  }
  function collectScreenshotTargets(selection, sortFn) {
    const raw = [];
    function walk(nodes, prefix) {
      for (const node of sortFn(nodes.slice())) {
        if (node.type === "SECTION" || node.type === "COMPONENT_SET") {
          const label = prefix ? prefix + " / " + node.name : node.name;
          walk(node.children, node.type === "SECTION" ? prefix : label);
        } else if (nodeKind(node.type) === "design") {
          raw.push({ node, name: prefix ? prefix + " / " + node.name : node.name });
        }
      }
    }
    walk(selection, "");
    const counts = /* @__PURE__ */ new Map();
    for (const t of raw) counts.set(t.name, (counts.get(t.name) || 0) + 1);
    return raw.map((t) => ({ node: t.node, name: (counts.get(t.name) || 0) > 1 ? t.name + " [" + t.node.id + "]" : t.name }));
  }
  async function exportScreenshots(targets, encode) {
    const screenshots = [];
    const failures = [];
    for (const t of targets) {
      let reason = "";
      let done = false;
      for (const scale of [1, 0.5, 0.25, 0.125]) {
        try {
          const bytes = await t.node.exportAsync({ format: "PNG", constraint: { type: "SCALE", value: scale } });
          screenshots.push({ name: t.name, nodeId: t.node.id, base64: encode(bytes), scale });
          done = true;
          break;
        } catch (e) {
          if (!reason) reason = e instanceof Error ? e.message : String(e);
        }
      }
      if (!done) failures.push({ name: t.name, nodeId: t.node.id, reason });
    }
    return { screenshots, failures };
  }
  function uint8ToBase64(bytes) {
    const lookup = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let result = "";
    const len = bytes.length;
    const remainder = len % 3;
    const mainLen = len - remainder;
    for (let i = 0; i < mainLen; i += 3) {
      const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
      result += lookup[a >> 2] + lookup[(a & 3) << 4 | b >> 4] + lookup[(b & 15) << 2 | c >> 6] + lookup[c & 63];
    }
    if (remainder === 1) {
      const a = bytes[mainLen];
      result += lookup[a >> 2] + lookup[(a & 3) << 4] + "==";
    } else if (remainder === 2) {
      const a = bytes[mainLen], b = bytes[mainLen + 1];
      result += lookup[a >> 2] + lookup[(a & 3) << 4 | b >> 4] + lookup[(b & 15) << 2] + "=";
    }
    return result;
  }
  function layoutGaps(f, bv) {
    const isGrid = f.layoutMode === "GRID";
    const gap = isGrid ? { value: typeof f.gridColumnGap === "number" ? f.gridColumnGap : 0, alias: bv == null ? void 0 : bv.gridColumnGap } : { value: typeof f.itemSpacing === "number" ? f.itemSpacing : 0, alias: bv == null ? void 0 : bv.itemSpacing };
    const counter = isGrid ? { value: f.gridRowGap, alias: bv == null ? void 0 : bv.gridRowGap } : { value: f.layoutWrap === "WRAP" ? f.counterAxisSpacing : 0, alias: bv == null ? void 0 : bv.counterAxisSpacing };
    if (typeof counter.value === "number" && counter.value > 0) return { gap, counterAxisGap: { value: counter.value, alias: counter.alias } };
    return { gap };
  }
  function uniqueSceneNodes(nodes) {
    return [...new Set(nodes)].filter((node) => !node.removed);
  }
  function textDecorationName(value) {
    if (value === figma.mixed) return "mixed";
    if (typeof value !== "string" || value === "" || value === "NONE") return null;
    return value.toLowerCase();
  }
  async function inNodeStep(node, step, fn) {
    try {
      return await fn();
    } catch (error) {
      const message = typeof (error == null ? void 0 : error.message) === "string" ? error.message : String(error);
      if (/ failed on ".*" \(.*\): /.test(message)) throw error;
      throw new Error(step + ' failed on "' + node.name + '" (' + node.id + ", " + node.type + "): " + message);
    }
  }
  function attachRelaunch(nodes) {
    const unique = uniqueSceneNodes(nodes);
    if (unique.length > 0) {
      for (const node of unique) node.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME });
    } else {
      figma.root.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME });
    }
  }
  function evaluateEnabled(selection) {
    return selection.length >= 1;
  }
  function actionTarget() {
    var _a;
    const selection = figma.currentPage.selection;
    if (!evaluateEnabled(selection)) return null;
    return (_a = selection[0]) != null ? _a : null;
  }
  async function runBrief(useVariables = true, runId = 0) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _A;
    const target = actionTarget();
    if (!target) return;
    isExecuting = true;
    try {
      let colorBytes2 = function(value) {
        if (typeof value === "object" && value !== null && "r" in value && "g" in value && "b" in value) {
          const color = value;
          return { r: color.r * 255, g: color.g * 255, b: color.b * 255, a: "a" in color ? color.a : 1 };
        }
        if (typeof value === "string" && /^#[0-9A-Fa-f]{8}$/.test(value)) return { r: Number.parseInt(value.slice(1, 3), 16), g: Number.parseInt(value.slice(3, 5), 16), b: Number.parseInt(value.slice(5, 7), 16), a: Number.parseInt(value.slice(7, 9), 16) / 255 };
        return null;
      }, colorHex2 = function(value) {
        const byte = (channel) => Math.round(Math.max(0, Math.min(255, channel))).toString(16).padStart(2, "0").toUpperCase();
        return `#${byte(value.r)}${byte(value.g)}${byte(value.b)}${byte(value.a * 255)}`;
      }, nodeLink2 = function(node) {
        return "https://figma.com/design/" + fk + "?node-id=" + node.id.replace(":", "-");
      }, findInstanceAncestor2 = function(node) {
        let current = node.parent;
        while (current && "parent" in current) {
          if (current.type === "INSTANCE") return current;
          current = current.parent;
        }
        return null;
      }, getSourceNodeId2 = function(node) {
        const id = node.id;
        if (id.startsWith("I")) {
          const parts = id.split(";");
          if (parts.length >= 2) return parts[parts.length - 1];
        }
        return id;
      }, isInsideSection2 = function(node) {
        return node.type === "SECTION";
      }, getDirectBoundVariables2 = function(node) {
        const bv = "boundVariables" in node ? node.boundVariables : void 0;
        return bv && Object.keys(bv).length > 0 ? bv : void 0;
      }, isComponentSetContainer2 = function(node) {
        return node.type === "COMPONENT_SET";
      }, isVariantFrame2 = function(node) {
        return !!(node.parent && node.parent.type === "COMPONENT_SET");
      }, fmtVal2 = function(varName, raw) {
        if (varName) return "$" + varName;
        if (raw === 0) return "0";
        return useVariables ? "\u26A0" + String(raw) : String(raw);
      }, isAbsolute2 = function(node) {
        return "layoutPositioning" in node && node.layoutPositioning === "ABSOLUTE";
      }, collectAnnotations2 = function(node) {
        if (!("annotations" in node)) return;
        const annotations = node.annotations;
        if (!annotations || annotations.length === 0) return;
        for (const ann of annotations) {
          const label = ann.label || "";
          if (!label.trim()) continue;
          const catLabel = ann.categoryId ? annotationCategoryCache.get(ann.categoryId) || null : null;
          allAnnotations.push({
            nodeName: node.name,
            nodeId: node.id,
            link: nodeLink2(node),
            category: catLabel,
            label: label.trim()
          });
        }
      }, getVisibilityInfo2 = function(node) {
        if ("visible" in node && !node.visible) return " \u{1F441}hidden";
        return "";
      }, getOpacityInfo2 = function(node) {
        if (!("opacity" in node)) return "";
        const op = node.opacity;
        if (typeof op === "number" && op < 1) return " opacity(" + Math.round(op * 100) + "%)";
        return "";
      }, getMediaFillInfo2 = function(node) {
        if (!("fills" in node)) return "";
        const fills = node.fills;
        if (!Array.isArray(fills)) return "";
        const parts = [];
        for (const f of fills) {
          if (f.visible === false) continue;
          if (f.type === "IMAGE") {
            const ip = f;
            const details = ["image"];
            if (ip.scaleMode) details.push(ip.scaleMode.toLowerCase());
            if (ip.imageHash) {
              details.push("#" + ip.imageHash.substring(0, 8));
            }
            parts.push("\u{1F5BC}" + details.join(" "));
          } else if (f.type === "VIDEO") {
            const vp = f;
            const details = ["video"];
            if (vp.scaleMode) details.push(vp.scaleMode.toLowerCase());
            parts.push("\u{1F3AC}" + details.join(" "));
          }
        }
        return parts.length > 0 ? " " + parts.join(" ") : "";
      }, getColSpanInfo2 = function(node) {
        const parent = node.parent;
        if (!parent || !("layoutMode" in parent) || parent.layoutMode !== "GRID") return "";
        const f = parent;
        const colCount = typeof f.gridColumnCount === "number" ? f.gridColumnCount : 0;
        if (colCount <= 0) return "";
        const colAnchor = "gridColumnAnchorIndex" in node ? node.gridColumnAnchorIndex : -1;
        const colSpan = "gridColumnSpan" in node ? node.gridColumnSpan : -1;
        const rowAnchor = "gridRowAnchorIndex" in node ? node.gridRowAnchorIndex : -1;
        const rowSpan = "gridRowSpan" in node ? node.gridRowSpan : -1;
        if (colSpan <= 0) return "";
        const colStart = colAnchor >= 0 ? colAnchor + 1 : 1;
        let result = " col(" + colStart + "/" + colSpan + " of " + colCount + ")";
        const rowCount = typeof f.gridRowCount === "number" ? f.gridRowCount : 0;
        if (rowCount > 1 && rowAnchor >= 0 && rowSpan > 0) {
          result += " row(" + (rowAnchor + 1) + "/" + rowSpan + ")";
        }
        const hAlign = "gridChildHorizontalAlign" in node ? node.gridChildHorizontalAlign : "AUTO";
        const vAlign = "gridChildVerticalAlign" in node ? node.gridChildVerticalAlign : "AUTO";
        const cellAlignMap = { MIN: "start", CENTER: "center", MAX: "end", AUTO: "auto", STRETCH: "stretch" };
        result += " justifySelf:" + (cellAlignMap[hAlign] || hAlign.toLowerCase());
        result += " alignSelf:" + (cellAlignMap[vAlign] || vAlign.toLowerCase());
        return result;
      }, matchCommonRatio2 = function(w, h) {
        if (w <= 0 || h <= 0) return null;
        const ratio = w / h;
        for (const [rw, rh, label] of COMMON_RATIOS) {
          const target2 = rw / rh;
          if (Math.abs(ratio - target2) / target2 <= RATIO_TOLERANCE) return label;
        }
        return null;
      }, aspectDisplayLabel2 = function(ratioLabel) {
        return ratioLabel;
      }, getAspectRatioInfo2 = function(node) {
        if (!("width" in node) || !("height" in node)) return "";
        const hSizing = "layoutSizingHorizontal" in node ? node.layoutSizingHorizontal : "FIXED";
        const vSizing = "layoutSizingVertical" in node ? node.layoutSizingVertical : "FIXED";
        if (hSizing !== "FIXED" || vSizing !== "FIXED") return "";
        const bvNode = "boundVariables" in node ? node.boundVariables : void 0;
        if ((bvNode == null ? void 0 : bvNode.width) || (bvNode == null ? void 0 : bvNode.height)) return "";
        const w = node.width;
        const h = node.height;
        const locked = "constrainProportions" in node && node.constrainProportions;
        const label = matchCommonRatio2(w, h);
        if (label) return " aspect(" + aspectDisplayLabel2(label) + (locked ? ", locked" : "") + ")";
        if (locked) return " aspectLocked";
        return "";
      }, getMeasurementInfo2 = function(node) {
        const parts = measurementEntries(node).map((m) => "to " + m.end.name + " #" + m.end.nodeId + " (" + m.start.side.toLowerCase() + "\u2192" + m.end.side.toLowerCase() + ", " + (m.offset.type === "INNER" ? "inner " + m.offset.relative : "outer " + m.offset.fixed) + (m.freeText ? ', "' + m.freeText + '"' : "") + ")");
        return parts.length > 0 ? " \u{1F4CF}" + parts.join(" \xB7 ") : "";
      }, getAnnotationInfo2 = function(node) {
        if (!("annotations" in node)) return "";
        const annotations = node.annotations;
        if (!annotations || annotations.length === 0) return "";
        const parts = [];
        for (const ann of annotations) {
          const label = ann.label || "";
          if (!label.trim()) continue;
          const catLabel = ann.categoryId ? annotationCategoryCache.get(ann.categoryId) : null;
          const prefix = catLabel ? catLabel + ": " : "";
          const props = ann.properties && ann.properties.length > 0 ? " [" + ann.properties.map((p) => p.type).join(", ") + "]" : "";
          parts.push(prefix + label.trim() + props);
        }
        if (parts.length === 0) return "";
        return " \u{1F4DD}" + parts.join(" \xB7 ");
      }, getConstraintsInfo2 = function(node) {
        if (!("constraints" in node)) return "";
        const parent = node.parent;
        if (parent && "layoutMode" in parent && parent.layoutMode !== "NONE") return "";
        const c = node.constraints;
        if (!c) return "";
        if (c.horizontal === "MIN" && c.vertical === "MIN") return "";
        return " constraints(" + c.horizontal.toLowerCase() + ", " + c.vertical.toLowerCase() + ")";
      }, getClipInfo2 = function(node) {
        if (!("clipsContent" in node)) return "";
        const f = node;
        const clips = f.clipsContent;
        let result = "";
        if (clips) result += " clip";
        if ("overflowDirection" in f) {
          const od = f.overflowDirection;
          if (od === "HORIZONTAL") result += " scrollX";
          else if (od === "VERTICAL") result += " scrollY";
          else if (od === "BOTH") result += " scrollXY";
        }
        return result;
      }, getMaskInfo2 = function(node) {
        if (!("isMask" in node)) return "";
        if (!node.isMask) return "";
        const maskType = "maskType" in node ? node.maskType : "VECTOR";
        const typeMap = { VECTOR: "clip-path", ALPHA: "alpha-mask", LUMINANCE: "luminance-mask" };
        return " \u{1F3AD}mask(" + (typeMap[maskType] || maskType) + ")";
      }, getRotationInfo2 = function(node) {
        if (!("rotation" in node)) return "";
        const r = node.rotation;
        if (typeof r !== "number" || r === 0) return "";
        return " rotate(" + Math.round(r * 100) / 100 + "\xB0)";
      }, getBlendModeInfo2 = function(node) {
        if (!("blendMode" in node)) return "";
        const bm = node.blendMode;
        if (!bm || bm === "NORMAL" || bm === "PASS_THROUGH") return "";
        return " blend(" + bm.toLowerCase().replace(/_/g, "-") + ")";
      }, getAbsoluteBoundsInfo2 = function(node) {
        if (!isAbsolute2(node)) return "";
        if (!("absoluteBoundingBox" in node)) return "";
        const box = node.absoluteBoundingBox;
        if (!box) return "";
        return " bounds(" + Math.round(box.x) + "," + Math.round(box.y) + " " + Math.round(box.width) + "\xD7" + Math.round(box.height) + ")";
      }, trackSpacing2 = function(value, property, nodeName) {
        if (value <= 0) return;
        const rounded2 = Math.round(value);
        const existing = spacingValues.get(rounded2);
        if (existing) {
          existing.properties.add(property);
          existing.nodes.add(nodeName);
        } else {
          spacingValues.set(rounded2, { properties: /* @__PURE__ */ new Set([property]), nodes: /* @__PURE__ */ new Set([nodeName]) });
        }
      }, auditSpacing2 = function(node) {
        if (!("layoutMode" in node)) return;
        const f = node;
        if (f.layoutMode === "NONE") return;
        if (f.layoutMode === "GRID") {
          trackSpacing2(typeof f.gridColumnGap === "number" ? f.gridColumnGap : 0, "colGap", node.name);
          trackSpacing2(typeof f.gridRowGap === "number" ? f.gridRowGap : 0, "rowGap", node.name);
        } else {
          trackSpacing2(typeof f.itemSpacing === "number" ? f.itemSpacing : 0, "gap", node.name);
          if (f.layoutWrap === "WRAP") {
            trackSpacing2(typeof f.counterAxisSpacing === "number" ? f.counterAxisSpacing : 0, "crossGap", node.name);
          }
        }
        trackSpacing2(typeof f.paddingTop === "number" ? f.paddingTop : 0, "padding", node.name);
        trackSpacing2(typeof f.paddingRight === "number" ? f.paddingRight : 0, "padding", node.name);
        trackSpacing2(typeof f.paddingBottom === "number" ? f.paddingBottom : 0, "padding", node.name);
        trackSpacing2(typeof f.paddingLeft === "number" ? f.paddingLeft : 0, "padding", node.name);
      }, collectTypography2 = function(node) {
        if (node.type !== "TEXT") return;
        const t = node;
        const family = t.fontName === figma.mixed ? "mixed" : t.fontName.family;
        const style = t.fontName === figma.mixed ? "mixed" : t.fontName.style;
        const size = t.fontSize === figma.mixed ? null : t.fontSize;
        const lh = t.lineHeight;
        let lhStr = t.lineHeight === figma.mixed ? "mixed" : "auto";
        if (lh && typeof lh === "object" && "value" in lh && lh.unit !== "AUTO") {
          lhStr = lh.unit === "PERCENT" ? Math.round(lh.value) + "%" : String(Math.round(lh.value));
        }
        const ls = t.letterSpacing;
        let lsStr = t.letterSpacing === figma.mixed ? "mixed" : "0";
        if (ls && typeof ls === "object" && "value" in ls && ls.value !== 0) {
          lsStr = ls.unit === "PERCENT" ? Math.round(ls.value * 100) / 100 + "%" : String(Math.round(ls.value * 100) / 100);
        }
        let role = "body";
        if (size === null) role = "mixed";
        else if (size >= 32) role = "display";
        else if (size >= 24) role = "heading";
        else if (size >= 18) role = "subheading";
        else if (size < 14) role = "caption";
        const key = family + "|" + style + "|" + size + "|" + lhStr;
        const metadata = contextualTypography(size, t.lineHeight, t.letterSpacing, "text-node-context");
        const existing = typographyIndex.get(key);
        if (existing) {
          existing.count++;
        } else {
          typographyIndex.set(key, { family, style, size, lineHeight: lhStr, letterSpacing: lsStr, metadata, count: 1, role });
        }
      }, getEffectiveBgColor2 = function(node) {
        var _a2;
        let current = node.parent;
        while (current) {
          if ("fills" in current) {
            const fills = current.fills;
            if (Array.isArray(fills)) {
              for (let i = fills.length - 1; i >= 0; i--) {
                const f = fills[i];
                if (f.type === "SOLID" && f.visible !== false && ((_a2 = f.opacity) != null ? _a2 : 1) > 0.5) {
                  return { r: Math.round(f.color.r * 255), g: Math.round(f.color.g * 255), b: Math.round(f.color.b * 255) };
                }
              }
            }
          }
          current = "parent" in current ? current.parent : null;
        }
        return { r: 255, g: 255, b: 255 };
      }, srgbLuminance2 = function(r, g, b) {
        const [rs, gs, bs] = [r, g, b].map((c) => {
          const s = c / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
      }, checkTextContrast2 = function(node) {
        if (node.type !== "TEXT") return;
        const t = node;
        if (t.fontName === figma.mixed || t.fontSize === figma.mixed) return;
        if ("visible" in t && !t.visible) return;
        const fills = t.fills;
        if (!Array.isArray(fills) || fills.length === 0) return;
        const fg = fills[0];
        if (fg.type !== "SOLID" || fg.visible === false) return;
        const fgR = Math.round(fg.color.r * 255);
        const fgG = Math.round(fg.color.g * 255);
        const fgB = Math.round(fg.color.b * 255);
        const bg = getEffectiveBgColor2(node);
        const fgL = srgbLuminance2(fgR, fgG, fgB);
        const bgL = srgbLuminance2(bg.r, bg.g, bg.b);
        const ratio = (Math.max(fgL, bgL) + 0.05) / (Math.min(fgL, bgL) + 0.05);
        const size = t.fontSize;
        const fontStyle = t.fontName.style.toLowerCase();
        const isBold = fontStyle.includes("bold") || fontStyle.includes("black") || fontStyle.includes("heavy") || fontStyle.includes("semibold");
        const isLarge = size >= 24 || size >= 18.67 && isBold;
        const required = isLarge ? 3 : 4.5;
        if (ratio < required) {
          const fgHex = "#" + [fgR, fgG, fgB].map((v) => v.toString(16).padStart(2, "0")).join("");
          const bgHex = "#" + [bg.r, bg.g, bg.b].map((v) => v.toString(16).padStart(2, "0")).join("");
          contrastIssues.push({
            nodeName: node.name,
            nodeId: node.id,
            link: nodeLink2(node),
            ratio: Math.round(ratio * 100) / 100,
            required,
            fontSize: size,
            fgHex,
            bgHex
          });
        }
      }, formatTransition2 = function(transition) {
        if (!transition) return null;
        const parts = [];
        parts.push(String(transition.type || "").toLowerCase().replace(/_/g, "-"));
        if ("direction" in transition && transition.direction) {
          parts.push(String(transition.direction).toLowerCase());
        }
        if (transition.duration !== void 0) {
          parts.push(Math.round(transition.duration * 1e3) + "ms");
        }
        if (transition.easing) {
          const e = transition.easing;
          const easingName = String(e.type || "").toLowerCase().replace(/_/g, "-");
          if (e.type === "CUSTOM_CUBIC_BEZIER" && e.easingFunctionCubicBezier) {
            const b = e.easingFunctionCubicBezier;
            parts.push("cubic-bezier(" + [b.x1, b.y1, b.x2, b.y2].map((v) => Number(v.toFixed(3))).join(", ") + ")");
          } else if (e.type === "CUSTOM_SPRING" && e.easingFunctionSpring) {
            const s = e.easingFunctionSpring;
            parts.push("spring(mass:" + s.mass + " stiffness:" + s.stiffness + " damping:" + s.damping + ")");
          } else {
            parts.push(easingName);
          }
        }
        if ("matchLayers" in transition && transition.matchLayers) {
          parts.push("match-layers");
        }
        return parts.join(" ");
      }, easingToCSS2 = function(easing) {
        if (!easing) return "linear";
        const t = easing.type;
        if (t === "CUSTOM_CUBIC_BEZIER" && easing.easingFunctionCubicBezier) {
          const b = easing.easingFunctionCubicBezier;
          return "cubic-bezier(" + [b.x1, b.y1, b.x2, b.y2].map((v) => Number(v.toFixed(4))).join(", ") + ")";
        }
        if (t === "CUSTOM_SPRING" && easing.easingFunctionSpring) {
          const s = easing.easingFunctionSpring;
          return "spring(mass:" + s.mass + " stiffness:" + s.stiffness + " damping:" + s.damping + " velocity:" + s.initialVelocity + ")";
        }
        const cssMap = {
          "LINEAR": "linear",
          "EASE_IN": "cubic-bezier(0.42, 0, 1, 1)",
          "EASE_OUT": "cubic-bezier(0, 0, 0.58, 1)",
          "EASE_IN_AND_OUT": "cubic-bezier(0.42, 0, 0.58, 1)",
          "EASE_IN_BACK": "cubic-bezier(0.36, 0, 0.66, -0.56)",
          "EASE_OUT_BACK": "cubic-bezier(0.34, 1.56, 0.64, 1)",
          "EASE_IN_AND_OUT_BACK": "cubic-bezier(0.68, -0.6, 0.32, 1.6)",
          "GENTLE": "cubic-bezier(0.4, 0, 0.2, 1)",
          "QUICK": "cubic-bezier(0.11, 0, 0.5, 0)",
          "BOUNCY": "cubic-bezier(0.68, -0.55, 0.265, 1.55)",
          "SLOW": "cubic-bezier(0.5, 0, 0.1, 1)"
        };
        return cssMap[t] || t.toLowerCase().replace(/_/g, "-");
      }, easingLabel2 = function(easing) {
        if (!easing) return "linear";
        return String(easing.type).toLowerCase().replace(/_/g, "-");
      }, formatKeyframeValue2 = function(kv) {
        if (!kv) return "?";
        switch (kv.type) {
          case "FLOAT":
            return String(rounded(kv.value));
          case "BOOL":
            return String(kv.value);
          case "COLOR": {
            const c = kv.value;
            const toHex = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
            const hex = "#" + toHex(c.r) + toHex(c.g) + toHex(c.b);
            return c.a < 1 ? hex + toHex(c.a) : hex;
          }
          case "VECTOR": {
            const v = kv.value;
            return "(" + rounded(v.x) + ", " + rounded(v.y) + ")";
          }
          case "TEXT_DATA":
            return '"' + String(kv.value).slice(0, 40) + '"';
          default:
            return String(kv.value);
        }
      }, collectMotion2 = function(node) {
        if (!("animationStyles" in node)) return;
        const motionNode = node;
        const styles = motionNode.animationStyles;
        const animations = motionNode.animations;
        const timelines = motionNode.timelines;
        const hasStyles = styles && styles.length > 0;
        const animKeys = animations ? Object.keys(animations) : [];
        const hasPropertyKeyframes = animKeys.some((k) => k !== "fills" && k !== "strokes" && k !== "effects");
        const hasFillStrokeEffectKeyframes = animKeys.some((k) => k === "fills" || k === "strokes" || k === "effects");
        if (!hasStyles && !hasPropertyKeyframes && !hasFillStrokeEffectKeyframes) return;
        const styleEntries = (styles || []).map((s) => {
          const props = {};
          if (s.props) {
            for (const [k, v] of Object.entries(s.props)) {
              if (v && typeof v === "object" && "type" in v) {
                const mv = v;
                props[k] = mv.type === "CUSTOM_CUBIC_BEZIER" && mv.easingFunctionCubicBezier ? "cubic-bezier(" + [mv.easingFunctionCubicBezier.x1, mv.easingFunctionCubicBezier.y1, mv.easingFunctionCubicBezier.x2, mv.easingFunctionCubicBezier.y2].map((n) => Number(n.toFixed(3))).join(",") + ")" : String(mv.type).toLowerCase().replace(/_/g, "-");
              } else {
                props[k] = String(v);
              }
            }
          }
          return { name: s.name, styleId: s.styleId, duration: s.duration, timelineOffset: s.timelineOffset, props };
        });
        const propertyTracks = [];
        if (animations) {
          for (const [prop, binding] of Object.entries(animations)) {
            if (prop === "fills" || prop === "strokes" || prop === "effects") continue;
            if (!binding || typeof binding !== "object") continue;
            const b = binding;
            if (b.timelineDuration === void 0) continue;
            const tracks = b.tracks || [];
            for (const track of tracks) {
              const keyframes = (track.keyframes || []).map((kf) => ({
                position: rounded(kf.timelinePosition),
                value: formatKeyframeValue2(kf.value),
                easing: easingLabel2(kf.easing),
                easingCSS: easingToCSS2(kf.easing)
              }));
              propertyTracks.push({
                property: prop,
                baseValue: b.baseValue ? formatKeyframeValue2(b.baseValue) : "?",
                duration: b.timelineDuration,
                keyframes,
                keyframeOperation: track.keyframeOperation
              });
            }
          }
        }
        const fillStrokeTracks = [];
        if (animations) {
          for (const collection of ["fills", "strokes"]) {
            const indexed = animations[collection];
            if (!indexed) continue;
            for (const [indexStr, binding] of Object.entries(indexed)) {
              if (!binding || typeof binding !== "object") continue;
              const b = binding;
              if (b.timelineDuration === void 0) continue;
              const tracks = b.tracks || [];
              for (const track of tracks) {
                fillStrokeTracks.push({
                  collection,
                  index: parseInt(indexStr, 10),
                  baseValue: b.baseValue ? formatKeyframeValue2(b.baseValue) : "?",
                  duration: b.timelineDuration,
                  keyframes: (track.keyframes || []).map((kf) => ({
                    position: rounded(kf.timelinePosition),
                    value: formatKeyframeValue2(kf.value),
                    easing: easingLabel2(kf.easing),
                    easingCSS: easingToCSS2(kf.easing)
                  }))
                });
              }
            }
          }
        }
        const effectTracks = [];
        if (animations) {
          const effectsIndexed = animations["effects"];
          if (effectsIndexed) {
            for (const [indexStr, fieldBindings] of Object.entries(effectsIndexed)) {
              if (!fieldBindings || typeof fieldBindings !== "object") continue;
              for (const [field, binding] of Object.entries(fieldBindings)) {
                if (field === "properties") continue;
                if (!binding || typeof binding !== "object") continue;
                const b = binding;
                if (b.timelineDuration === void 0) continue;
                const tracks = b.tracks || [];
                for (const track of tracks) {
                  effectTracks.push({
                    collection: "effects",
                    index: parseInt(indexStr, 10),
                    field,
                    baseValue: b.baseValue ? formatKeyframeValue2(b.baseValue) : "?",
                    duration: b.timelineDuration,
                    keyframes: (track.keyframes || []).map((kf) => ({
                      position: rounded(kf.timelinePosition),
                      value: formatKeyframeValue2(kf.value),
                      easing: easingLabel2(kf.easing),
                      easingCSS: easingToCSS2(kf.easing)
                    }))
                  });
                }
              }
            }
          }
        }
        const isClip = motionNode.isClip === true;
        const isClipBackedInstance = motionNode.isClipBackedComponentInstance === true;
        let nestedTimelineOffset = null;
        if (isClipBackedInstance && motionNode.getNestedTimelineOffset) {
          try {
            nestedTimelineOffset = motionNode.getNestedTimelineOffset();
          } catch (e) {
          }
        }
        const timelineDuration = timelines && timelines.length > 0 ? timelines[0].duration : null;
        motionEntries.push({
          nodeName: node.name,
          nodeId: node.id,
          link: nodeLink2(node),
          isClip,
          isClipBackedInstance,
          nestedTimelineOffset,
          animationStyles: styleEntries,
          propertyTracks,
          fillStrokeTracks,
          effectTracks,
          timelineDuration
        });
      }, semanticInvalidReason2 = function(tag, ancestors) {
        const parent = ancestors[ancestors.length - 1];
        if (parent && listTags.has(parent) && tag !== "li") return "<" + parent + "> direct children must be <li>";
        if (tag === "li" && (!parent || !listTags.has(parent))) return "<li> requires a direct <ul>, <ol>, or <menu> parent";
        const voidParent = [...ancestors].reverse().find((ancestor) => voidTags.has(ancestor));
        if (voidParent) return "void element <" + voidParent + "> cannot have semantic children";
        const restrictedTextParent = [...ancestors].reverse().find((ancestor) => ancestor === "p" || /^h[1-6]$/.test(ancestor));
        if (restrictedTextParent && blockTags.has(tag)) return "<" + restrictedTextParent + "> cannot contain block descendant <" + tag + ">";
        const interactiveParent = [...ancestors].reverse().find((ancestor) => interactiveTags.has(ancestor));
        if (interactiveParent && interactiveTags.has(tag)) return "interactive control <" + tag + "> cannot be nested inside <" + interactiveParent + ">";
        return null;
      }, getSemanticHintStructured2 = function(node, semanticAncestors = []) {
        if ("description" in node) {
          const desc = (node.description || "").trim();
          const authoredMatch = desc.match(/\bsemantic\s*\(\s*<?(\w+)>?\s*\)/i);
          if (authoredMatch) {
            const hint2 = { tag: authoredMatch[1].toLowerCase(), source: "authored" };
            const reason2 = semanticInvalidReason2(hint2.tag, semanticAncestors);
            return reason2 ? { hint: hint2, issue: __spreadProps(__spreadValues({}, hint2), { reason: reason2 }) } : { hint: hint2 };
          }
        }
        const parentSemanticTag = semanticAncestors[semanticAncestors.length - 1];
        let hint = listTags.has(parentSemanticTag) ? { tag: "li", source: "inferred" } : null;
        const name = node.name.toLowerCase().replace(/[-_]/g, " ");
        const type = node.type;
        if (!hint && type === "TEXT") {
          const t = node;
          const fs = typeof t.fontSize === "number" ? t.fontSize : 0;
          const hl = t.hyperlink;
          if (hl && typeof hl === "object" && "type" in hl && hl.type === "URL") hint = { tag: "a", source: "inferred" };
          else if (/^h[1-6]\b/.test(name) || /heading|title/.test(name)) {
            const level = /^h([1-6])/.exec(name);
            hint = { tag: level ? "h" + level[1] : fs >= 32 ? "h1" : fs >= 24 ? "h2" : fs >= 20 ? "h3" : "h2", source: "inferred" };
          } else if (fs >= 32) hint = { tag: "h1", source: "inferred" };
          else if (fs >= 24) hint = { tag: "h2", source: "inferred" };
          else if (/paragraph|body|description|caption/.test(name)) hint = { tag: "p", source: "inferred" };
        }
        if (!hint && (type === "FRAME" || type === "COMPONENT" || type === "INSTANCE" || type === "SECTION")) {
          if (/\bnav\b|navigation|navbar|nav bar|breadcrumb/.test(name)) hint = { tag: "nav", source: "inferred" };
          else if (/\bheader\b|site.?header|page.?header|top.?bar/.test(name)) hint = { tag: "header", source: "inferred" };
          else if (/\bfooter\b|site.?footer|page.?footer/.test(name)) hint = { tag: "footer", source: "inferred" };
          else if (/\bmain\b|main.?content/.test(name)) hint = { tag: "main", source: "inferred" };
          else if (/\baside\b|sidebar|side.?bar|side.?panel/.test(name)) hint = { tag: "aside", source: "inferred" };
          else if (/\barticle\b|blog.?post|news.?item|card.?content/.test(name)) hint = { tag: "article", source: "inferred" };
          else if (/\bsection\b|content.?section|page.?section/.test(name) && type !== "SECTION") hint = { tag: "section", source: "inferred" };
          if (!hint && "children" in node) {
            const isAutoLayout = "layoutMode" in node && node.layoutMode !== "NONE";
            const isGrid = "layoutGrids" in node && Array.isArray(node.layoutGrids) && node.layoutGrids.length > 0;
            if ((isAutoLayout || isGrid) && designChildren(node).length >= 2) {
              const children = designChildren(node);
              const firstType = children[0].type;
              const firstName = children[0].name;
              const allSame = children.every((c) => c.type === firstType && c.name === firstName);
              if (allSame && (firstType === "INSTANCE" || firstType === "FRAME" || firstType === "COMPONENT")) {
                hint = { tag: "ul", source: "inferred" };
              }
            }
          }
          if (!hint && /\bform\b/.test(name)) hint = { tag: "form", source: "inferred" };
          if (!hint && /\binput\b|text.?field|text.?input|search.?field/.test(name)) hint = { tag: "input", source: "inferred" };
          if (!hint && /\bselect\b|dropdown|combobox/.test(name)) hint = { tag: "select", source: "inferred" };
          if (!hint && /\btextarea\b|text.?area|multi.?line/.test(name)) hint = { tag: "textarea", source: "inferred" };
          if (!hint && /\bbtn\b|\bbutton\b|cta\b/.test(name)) hint = { tag: "button", source: "inferred" };
          if (!hint && /\bimg\b|\bimage\b|photo|thumbnail|avatar|logo/.test(name)) hint = { tag: "img", source: "inferred" };
          if (!hint && /\bdialog\b|\bmodal\b|popup|popover|overlay/.test(name)) hint = { tag: "dialog", source: "inferred" };
        }
        if (!hint) return { hint: null };
        const reason = semanticInvalidReason2(hint.tag, semanticAncestors);
        return reason ? { hint: null, rejected: __spreadProps(__spreadValues({}, hint), { reason }) } : { hint };
      }, getSemanticHint2 = function(node, semanticAncestors = []) {
        const decision = getSemanticHintStructured2(node, semanticAncestors);
        if (decision.rejected) return " ~semantic-rejected(<" + decision.rejected.tag + ">; " + decision.rejected.reason + ")";
        if (!decision.hint) return "";
        const display = decision.hint.source === "authored" ? " semantic(<" + decision.hint.tag + ">)" : " ~semantic(<" + decision.hint.tag + ">)";
        return display + (decision.issue ? " \u26A0semantic-invalid(" + decision.issue.reason + ")" : "");
      }, getVariantStateInfo2 = function(node) {
        if (node.type !== "COMPONENT_SET") return "";
        const csNode = node;
        const defs = csNode.componentPropertyDefinitions || {};
        const stateKeywords = ["hover", "active", "pressed", "focus", "focused", "disabled", "selected", "checked", "error", "loading", "visited"];
        const cssPseudoMap = {
          hover: ":hover",
          active: ":active",
          pressed: ":active",
          focus: ":focus",
          focused: ":focus-visible",
          disabled: ":disabled",
          "[disabled]": ":disabled",
          selected: "[aria-selected]",
          checked: ":checked",
          error: "[aria-invalid]",
          visited: ":visited"
        };
        const stateEntries = [];
        for (const [key, def] of Object.entries(defs)) {
          if (def.type !== "VARIANT") continue;
          const cleanKey = key.replace(/#\d+:\d+$/, "").toLowerCase();
          if (/state|status|interaction|mode/.test(cleanKey)) {
            const values = def.variantOptions || [];
            for (const val of values) {
              const valLower = val.toLowerCase();
              if (stateKeywords.includes(valLower)) {
                const css = cssPseudoMap[valLower] || valLower;
                stateEntries.push(css);
              }
            }
          }
          if (stateKeywords.includes(cleanKey)) {
            const css = cssPseudoMap[cleanKey] || cleanKey;
            stateEntries.push(css);
          }
        }
        if (stateEntries.length === 0) return "";
        const unique = [...new Set(stateEntries)];
        return " states(" + unique.join(", ") + ")";
      }, getInteractiveRoleInfo2 = function(node) {
        if (!("reactions" in node)) return "";
        const reactions = node.reactions;
        if (!reactions || reactions.length === 0) return "";
        const triggers = [];
        for (const reaction of reactions) {
          if (!reaction.trigger) continue;
          const t = reaction.trigger.type;
          if (t === "ON_CLICK" || t === "ON_PRESS") triggers.push("click");
          else if (t === "ON_HOVER" || t === "MOUSE_ENTER") triggers.push("hover");
          else if (t === "ON_DRAG") triggers.push("drag");
          else if (t === "ON_KEY_DOWN") triggers.push("keyboard");
        }
        if (triggers.length === 0) return "";
        const unique = [...new Set(triggers)];
        return " interactive(" + unique.join(", ") + ")";
      }, getDescriptionHints2 = function(node) {
        if (!("description" in node)) return "";
        const desc = (node.description || "").trim();
        if (!desc) return "";
        const hints = [];
        if (/\bsticky\b/i.test(desc)) hints.push("position(sticky)");
        if (/\bfixed\b/i.test(desc) && !/\bfixed.?width\b/i.test(desc) && !/\bfixed.?height\b/i.test(desc)) hints.push("position(fixed)");
        if (/@container\b/i.test(desc)) hints.push("@container");
        if (/\bcontainer.?query\b/i.test(desc)) hints.push("@container");
        const ariaMatches = desc.match(/aria-[\w-]+\s*[:=]\s*"[^"]*"|aria-[\w-]+\s*[:=]\s*\S+/gi);
        if (ariaMatches) {
          for (const m of ariaMatches) {
            const cleaned = m.replace(/\s*[:=]\s*/, ": ").trim();
            hints.push("a11y(" + cleaned + ")");
          }
        }
        const roleMatch = desc.match(/\brole\s*[:=]\s*"?(\w+)"?/i);
        if (roleMatch) hints.push("a11y(role: " + roleMatch[1] + ")");
        if (/\blabel\s*[:=]\s*"([^"]*)"/i.test(desc) && !(ariaMatches == null ? void 0 : ariaMatches.some((m) => /aria-label/i.test(m)))) {
          const labelMatch = desc.match(/\blabel\s*[:=]\s*"([^"]*)"/i);
          if (labelMatch) hints.push('a11y(aria-label: "' + labelMatch[1] + '")');
        }
        const remainder = desc.replace(/\bsticky\b/gi, "").replace(/\bfixed\b/gi, "").replace(/@container\b/gi, "").replace(/\bcontainer.?query\b/gi, "").replace(/aria-[\w-]+\s*[:=]\s*"[^"]*"|aria-[\w-]+\s*[:=]\s*\S+/gi, "").replace(/\brole\s*[:=]\s*"?\w+"?/gi, "").replace(/\blabel\s*[:=]\s*"[^"]*"/gi, "").replace(/\bsemantic\s*\(\s*<?[^>)]+>?\s*\)/gi, "").replace(/[,;·\s]+/g, " ").trim();
        if (remainder.length > 0 && remainder.length < 200) {
          hints.push('desc("' + remainder + '")');
        }
        if (hints.length === 0) return "";
        return " " + hints.join(" ");
      }, sortSpatially2 = function(children) {
        return children.sort((a, b) => {
          const ay = "y" in a ? a.y : 0;
          const by = "y" in b ? b.y : 0;
          const rowThreshold = 50;
          if (Math.abs(ay - by) > rowThreshold) return ay - by;
          const ax = "x" in a ? a.x : 0;
          const bx = "x" in b ? b.x : 0;
          return ax - bx;
        });
      }, snapshotNodes2 = function(root) {
        const result = [];
        const visit = (node) => {
          var _a2, _b2, _c2;
          const geometry = { absoluteBounds: node.absoluteBounds, dimensions: node.dimensions, gridPlacement: node.gridPlacement, aspectRatio: node.aspectRatio, rotation: node.rotation };
          const layout = { visible: node.visible, absolute: node.absolute, layout: node.layout, overflow: node.overflow, constraints: node.constraints, clip: node.clip, mask: node.mask, blendMode: node.blendMode, cornerRadius: node.cornerRadius };
          const bindings = { tokenBindings: node.tokenBindings, variableBindings: node.variableBindings, styleBindings: node.styleBindings, fills: node.fills, strokes: node.strokes, modes: node.modes, textStyle: node.textStyle, effectStyle: node.effectStyle, gridStyle: node.gridStyle, effects: node.effects, spacer: node.spacer };
          const descriptions = { description: node.description, descriptionHints: node.descriptionHints, semantic: node.semantic, semanticSource: node.semanticSource, semanticValidation: node.semanticValidation, semanticRejected: node.semanticRejected };
          const emitted = __spreadProps(__spreadValues({}, node), { children: void 0, link: void 0, depth: void 0 });
          result.push({ nodeId: node.id, name: node.name, type: node.type, parentId: node.parentId, siblingIndex: node.siblingIndex, geometry: canonicalSerialize(geometry), layout: canonicalSerialize(layout), bindings: canonicalSerialize(bindings), annotations: canonicalSerialize((_a2 = node.annotations) != null ? _a2 : []), descriptions: canonicalSerialize(descriptions), text: canonicalSerialize((_b2 = node.text) != null ? _b2 : null), component: canonicalSerialize({ component: node.component, componentPropertyDefinitions: node.componentPropertyDefinitions, variantStates: node.variantStates, interactive: node.interactive }), emitted: canonicalSerialize(emitted) });
          for (const child of (_c2 = node.children) != null ? _c2 : []) visit(child);
        };
        visit(root);
        return result;
      }, collectMedia2 = function(node) {
        const names = [];
        for (let at = node; at; at = at === mediaRoot ? null : at.parent) names.unshift(at.name);
        media.push(...mediaEntries(node, names.join(" \u203A ")));
      }, collectSnapshotText2 = function(node) {
        if (node.type === "TEXT") {
          _snapTexts[node.id] = node.characters;
        }
      }, parseFrameName2 = function(name) {
        var _a2;
        const parts = name.split(/\s[-–]\s/);
        if (parts.length === 0) return { device: null, view: name, states: [] };
        let device = null;
        let startIdx = 0;
        const firstLower = ((_a2 = parts[0]) == null ? void 0 : _a2.trim().toLowerCase()) || "";
        if (DEVICE_MAP[firstLower]) {
          device = DEVICE_MAP[firstLower];
          startIdx = 1;
        }
        const states = [];
        let endIdx = parts.length;
        for (let i = parts.length - 1; i >= startIdx + 1; i--) {
          if (KNOWN_STATES.has(parts[i].trim().toLowerCase())) {
            states.unshift(parts[i].trim());
            endIdx = i;
          } else break;
        }
        const view = parts.slice(startIdx, endIdx).map((p) => p.trim()).join(" - ") || name;
        return { device, view, states };
      }, getStructureSignature2 = function(node, depth) {
        if (depth > 2) return node.type;
        if (!("children" in node)) return node.type;
        const ch = designChildren(node);
        return node.type + "[" + ch.map((c) => {
          if (c.type === "INSTANCE") {
            const inst = c;
            return "I:" + inst.name;
          }
          if (c.type === "TEXT") return "T";
          return getStructureSignature2(c, depth + 1);
        }).join(",") + "]";
      }, findCommonPrefix2 = function(names) {
        if (names.length === 0) return "";
        const words0 = names[0].split(/[\s_-]+/);
        let common = 0;
        outer: for (let w = 0; w < words0.length; w++) {
          for (const name of names) {
            const words2 = name.split(/[\s_-]+/);
            if (w >= words2.length || words2[w] !== words0[w]) break outer;
          }
          common = w + 1;
        }
        return common > 0 ? words0.slice(0, common).join(" ") : "";
      }, extractSectionContent2 = function(node) {
        const texts = [];
        function walk(n) {
          if (texts.length >= 5) return;
          if (n.type === "TEXT") {
            const t = n.characters.trim();
            if (t) texts.push('"' + t + '"');
          }
          if ("children" in n) {
            for (const child of designChildren(n)) {
              walk(child);
              if (texts.length >= 5) return;
            }
          }
        }
        walk(node);
        return texts;
      }, countImages2 = function(node) {
        let count = 0;
        function walk(n) {
          if ("fills" in n) {
            const fills = n.fills;
            if (Array.isArray(fills)) {
              for (const f of fills) {
                if ((f.type === "IMAGE" || f.type === "VIDEO") && f.visible !== false) count++;
              }
            }
          }
          if ("children" in n) {
            for (const child of designChildren(n)) walk(child);
          }
        }
        walk(node);
        return count;
      };
      var colorBytes = colorBytes2, colorHex = colorHex2, nodeLink = nodeLink2, findInstanceAncestor = findInstanceAncestor2, getSourceNodeId = getSourceNodeId2, isInsideSection = isInsideSection2, getDirectBoundVariables = getDirectBoundVariables2, isComponentSetContainer = isComponentSetContainer2, isVariantFrame = isVariantFrame2, fmtVal = fmtVal2, isAbsolute = isAbsolute2, collectAnnotations = collectAnnotations2, getVisibilityInfo = getVisibilityInfo2, getOpacityInfo = getOpacityInfo2, getMediaFillInfo = getMediaFillInfo2, getColSpanInfo = getColSpanInfo2, matchCommonRatio = matchCommonRatio2, aspectDisplayLabel = aspectDisplayLabel2, getAspectRatioInfo = getAspectRatioInfo2, getMeasurementInfo = getMeasurementInfo2, getAnnotationInfo = getAnnotationInfo2, getConstraintsInfo = getConstraintsInfo2, getClipInfo = getClipInfo2, getMaskInfo = getMaskInfo2, getRotationInfo = getRotationInfo2, getBlendModeInfo = getBlendModeInfo2, getAbsoluteBoundsInfo = getAbsoluteBoundsInfo2, trackSpacing = trackSpacing2, auditSpacing = auditSpacing2, collectTypography = collectTypography2, getEffectiveBgColor = getEffectiveBgColor2, srgbLuminance = srgbLuminance2, checkTextContrast = checkTextContrast2, formatTransition = formatTransition2, easingToCSS = easingToCSS2, easingLabel = easingLabel2, formatKeyframeValue = formatKeyframeValue2, collectMotion = collectMotion2, semanticInvalidReason = semanticInvalidReason2, getSemanticHintStructured = getSemanticHintStructured2, getSemanticHint = getSemanticHint2, getVariantStateInfo = getVariantStateInfo2, getInteractiveRoleInfo = getInteractiveRoleInfo2, getDescriptionHints = getDescriptionHints2, sortSpatially = sortSpatially2, snapshotNodes = snapshotNodes2, collectMedia = collectMedia2, collectSnapshotText = collectSnapshotText2, parseFrameName = parseFrameName2, getStructureSignature = getStructureSignature2, findCommonPrefix = findCommonPrefix2, extractSectionContent = extractSectionContent2, countImages = countImages2;
      const selection = figma.currentPage.selection;
      const fk = figma.fileKey || "FILEKEY";
      const varNameCache = /* @__PURE__ */ new Map();
      const collectionCache = /* @__PURE__ */ new Map();
      const styleCache = /* @__PURE__ */ new Map();
      const localCollections = await figma.variables.getLocalVariableCollectionsAsync();
      const localCollectionIds = new Set(localCollections.map((collection) => collection.id));
      const tokenValidationFindings = [];
      const annotationCategoryCache = /* @__PURE__ */ new Map();
      const categories = await figma.annotations.getAnnotationCategoriesAsync();
      for (const cat of categories) {
        annotationCategoryCache.set(cat.id, cat.label);
      }
      const zIndexTokens = [];
      const motionTokens = [];
      if (useVariables) {
        for (const collection of localCollections) {
          const defaultModeId = (_a = collection.modes[0]) == null ? void 0 : _a.modeId;
          if (!defaultModeId) continue;
          for (const varId of collection.variableIds) {
            const v = await figma.variables.getVariableByIdAsync(varId);
            if (!v) continue;
            const nameParts = v.name.split("/");
            const nameLower = v.name.toLowerCase();
            if (nameParts.some((p) => /^z[-_]?index$/i.test(p) || p.toLowerCase() === "z" && nameParts.length > 1)) {
              const val = v.valuesByMode[defaultModeId];
              const strVal = typeof val === "number" ? String(val) : typeof val === "string" ? val : null;
              if (strVal !== null) {
                zIndexTokens.push({ name: v.name, value: strVal });
              }
            }
            if (/motion|transition|animation|duration|easing|timing|delay/.test(nameLower)) {
              const val = v.valuesByMode[defaultModeId];
              const strVal = typeof val === "number" ? String(val) : typeof val === "string" ? val : null;
              if (strVal !== null) {
                let kind = "other";
                if (/duration|time/.test(nameLower)) kind = "duration";
                else if (/easing|ease|timing|curve|bezier/.test(nameLower)) kind = "easing";
                else if (/delay/.test(nameLower)) kind = "delay";
                motionTokens.push({ name: v.name, value: strVal, kind });
              }
            }
          }
        }
      }
      async function resolveVarName(alias) {
        if (!alias) return null;
        if (!useVariables) return null;
        if (varNameCache.has(alias.id)) {
          const cachedName = varNameCache.get(alias.id);
          const existing = variableIndex.get(alias.id);
          if (existing) {
            existing.count++;
          } else {
            variableIndex.set(alias.id, { name: cachedName, aliasId: alias.id, count: 1 });
          }
          return cachedName;
        }
        const v = await figma.variables.getVariableByIdAsync(alias.id);
        const collection = v ? await getCollection(v.variableCollectionId) : null;
        const name = v && collection ? v.name : null;
        if (name) {
          varNameCache.set(alias.id, name);
          const existing = variableIndex.get(alias.id);
          if (existing) {
            existing.count++;
          } else {
            variableIndex.set(alias.id, { name, aliasId: alias.id, count: 1 });
          }
        }
        return name;
      }
      async function resolveValue(val, visited = /* @__PURE__ */ new Set(), requestedModes = /* @__PURE__ */ new Map()) {
        var _a2;
        if (typeof val === "number") return String(Math.round(val * 100) / 100);
        if (typeof val === "string") return val;
        if (typeof val === "boolean") return String(val);
        if (val && typeof val === "object" && "r" in val) {
          const c = val;
          return "#" + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
        }
        if (isComposeColorExpression(val)) {
          const names = await Promise.all(composeColorArguments(val).map(async (alias) => {
            var _a3;
            const variable = await figma.variables.getVariableByIdAsync(alias.id);
            if (!variable) return null;
            const collection = await getCollection(variable.variableCollectionId);
            return deriveCodeSyntax(variable.name, (_a3 = collection == null ? void 0 : collection.name) != null ? _a3 : "", __spreadValues({}, variable.codeSyntax)).WEB.value;
          }));
          return names[0] && names[1] ? `rgb(from var(${names[0]}) r g b / var(${names[1]}))` : null;
        }
        if (val && typeof val === "object" && "type" in val && val.type === "VARIABLE_ALIAS") {
          const aliasId = val.id;
          if (visited.has(aliasId)) return "[cycle:" + aliasId + "]";
          const aliasVar = await figma.variables.getVariableByIdAsync(aliasId);
          if (!aliasVar) return "[broken alias:" + aliasId + "]";
          const collection = await getCollection(aliasVar.variableCollectionId);
          if (!collection) return "$" + aliasVar.name + "\u2192[missing collection]";
          const requestedModeId = requestedModes.get(collection.id);
          const mode = (_a2 = collection.modes.find((item) => item.modeId === requestedModeId)) != null ? _a2 : collection.modes.find((item) => item.modeId === collection.defaultModeId);
          if (!mode) return "$" + aliasVar.name + "\u2192[missing default mode]";
          const next = aliasVar.valuesByMode[mode.modeId];
          if (next === void 0) return "$" + aliasVar.name + "\u2192[missing mode value]";
          const nextVisited = new Set(visited);
          nextVisited.add(aliasId);
          const terminal = await resolveValue(next, nextVisited, requestedModes);
          return "$" + aliasVar.name + (terminal === null ? "" : "\u2192" + terminal);
        }
        return null;
      }
      async function terminalValue(val, visited = /* @__PURE__ */ new Set(), requestedModes = /* @__PURE__ */ new Map()) {
        var _a2;
        if (!isAlias(val)) return { value: val, variable: null, collection: null, status: "resolved" };
        if (visited.has(val.id)) return { value: val, variable: null, collection: null, status: "cycle" };
        const variable = await figma.variables.getVariableByIdAsync(val.id);
        if (!variable) return { value: val, variable: null, collection: null, status: "broken" };
        const collection = await getCollection(variable.variableCollectionId);
        if (!collection) return { value: val, variable, collection: null, status: "broken" };
        const requestedModeId = requestedModes.get(collection.id);
        const mode = (_a2 = collection.modes.find((item) => item.modeId === requestedModeId)) != null ? _a2 : collection.modes.find((item) => item.modeId === collection.defaultModeId);
        if (!mode || variable.valuesByMode[mode.modeId] === void 0) return { value: val, variable, collection, status: "missing-mode-value" };
        const nextVisited = new Set(visited);
        nextVisited.add(val.id);
        const terminal = await terminalValue(variable.valuesByMode[mode.modeId], nextVisited, requestedModes);
        return terminal.variable ? terminal : __spreadProps(__spreadValues({}, terminal), { variable, collection });
      }
      async function cohortScaleFor(variable, collection) {
        const family = cohortFamily(variable.name);
        const values = [];
        for (const id of collection.variableIds) {
          const candidate = await figma.variables.getVariableByIdAsync(id);
          if (!candidate || candidate.resolvedType !== "FLOAT" || cohortFamily(candidate.name) !== family) continue;
          for (const mode of collection.modes) {
            const terminal = await terminalValue(candidate.valuesByMode[mode.modeId]);
            if (typeof terminal.value === "number" && Number.isFinite(terminal.value)) values.push(terminal.value);
          }
        }
        return inferScale(values);
      }
      async function variableCssName(alias) {
        var _a2;
        const variable = await figma.variables.getVariableByIdAsync(alias.id);
        if (!variable) return null;
        const collection = await getCollection(variable.variableCollectionId);
        return deriveCodeSyntax(variable.name, (_a2 = collection == null ? void 0 : collection.name) != null ? _a2 : "", __spreadValues({}, variable.codeSyntax)).WEB.value;
      }
      async function composeColorBuild(expression, requestedModes) {
        const [colorAlias, opacityAlias] = composeColorArguments(expression);
        const [colorTerminal, opacityTerminal, colorName, opacityName] = await Promise.all([terminalValue(colorAlias, /* @__PURE__ */ new Set(), requestedModes), terminalValue(opacityAlias, /* @__PURE__ */ new Set(), requestedModes), variableCssName(colorAlias), variableCssName(opacityAlias)]);
        const color = colorBytes2(colorTerminal.value);
        const scale = opacityTerminal.variable && opacityTerminal.collection ? await cohortScaleFor(opacityTerminal.variable, opacityTerminal.collection) : inferScale([]);
        const opacityRaw = opacityTerminal.value;
        const opacity = typeof opacityRaw === "number" && scale.status === "resolved" ? rounded(scale.sourceScale === "percent-0-100" ? opacityRaw / 100 : opacityRaw) : null;
        if (!color || opacity === null || !colorName || !opacityName || colorTerminal.status !== "resolved" || opacityTerminal.status !== "resolved") return { status: "unresolved", raw: safeValue(expression), confidence: "none", source: "expression" };
        return { status: "resolved", raw: safeValue(expression), css: `rgb(from var(${colorName}) r g b / var(${opacityName}))`, literal: colorHex2(__spreadProps(__spreadValues({}, color), { a: color.a * opacity })), conversionStrategy: "compose-color", sourceScale: scale.sourceScale, confidence: "high", source: "expression" };
      }
      async function buildModeValue(raw, variable, collection, modeId, scale, inheritedFrom) {
        var _a2, _b2, _c2, _d2, _e2, _f2;
        const requestedModes = /* @__PURE__ */ new Map([[collection.id, modeId]]);
        const terminal = await terminalValue(raw, /* @__PURE__ */ new Set(), requestedModes);
        if (isComposeColorExpression(terminal.value)) return composeColorBuild(terminal.value, requestedModes);
        if (variable.resolvedType === "COLOR") {
          const literal = colorBytes2(terminal.value);
          if (!literal) return { status: "unresolved", raw: safeValue(raw), confidence: "none", source: "unresolved" };
          const cssName = isAlias(raw) ? await variableCssName(raw) : null;
          return { status: "resolved", raw: safeValue(raw), css: cssName ? `var(${cssName})` : colorHex2(literal), literal: colorHex2(literal), conversionStrategy: cssName ? "variable-reference" : "identity", confidence: "high", source: cssName ? "inherited" : "type" };
        }
        const hint = inferUnitHint((_b2 = (_a2 = terminal.variable) == null ? void 0 : _a2.resolvedType) != null ? _b2 : variable.resolvedType, (_d2 = (_c2 = terminal.variable) == null ? void 0 : _c2.scopes) != null ? _d2 : variable.scopes, terminal.variable ? terminal.variable.name + "/" + ((_f2 = (_e2 = terminal.collection) == null ? void 0 : _e2.name) != null ? _f2 : "") : variable.name, typeof terminal.value === "number" ? terminal.value : void 0, void 0, scale, inheritedFrom);
        return buildValue(terminal.value, hint);
      }
      async function buildBreakpoints() {
        var _a2;
        const entries = [];
        const collections = await figma.variables.getLocalVariableCollectionsAsync();
        for (const collection of collections) {
          const normalizedCollection = words(collection.name).join("-");
          if (normalizedCollection === "color") {
            for (const mode of collection.modes) entries.push({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, modeId: mode.modeId, modeName: mode.name, family: null, widthPx: null, layoutVariant: null, isTheme: true, theme: words(mode.name).join("-"), source: "theme-name", confidence: "high" });
            continue;
          }
          if (normalizedCollection !== "layout") continue;
          let deviceWidth = null;
          for (const id of collection.variableIds) {
            const candidate = await figma.variables.getVariableByIdAsync(id);
            if (candidate && words(candidate.name).slice(-2).join("/") === "device/width") {
              deviceWidth = candidate;
              break;
            }
          }
          if (!deviceWidth) continue;
          for (const mode of collection.modes) {
            const match = words(mode.name).join("-").match(/^(sm|md|lg|xl)(?:-(flush|sidebar-main|sidebar-main-flush))?$/);
            if (!match) continue;
            const terminal = await terminalValue(deviceWidth.valuesByMode[mode.modeId]);
            if (typeof terminal.value !== "number" || !Number.isFinite(terminal.value)) continue;
            entries.push({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, modeId: mode.modeId, modeName: mode.name, family: match[1], widthPx: terminal.value, layoutVariant: (_a2 = match[2]) != null ? _a2 : "default", isTheme: false, source: "device-width-variable", confidence: "high" });
          }
        }
        const base = entries.filter((item) => item.isTheme === false && item.layoutVariant === "default").reduce((result, item) => {
          result[String(item.family)] = item;
          return result;
        }, {});
        const variants = entries.filter((item) => item.isTheme === false && item.layoutVariant !== "default").reduce((result, item) => {
          var _a3;
          const variant = String(item.layoutVariant);
          ((_a3 = result[variant]) != null ? _a3 : result[variant] = {})[String(item.family)] = item;
          return result;
        }, {});
        return { entries, base, variants };
      }
      async function resolveVarValues(aliasId) {
        const v = await figma.variables.getVariableByIdAsync(aliasId);
        if (!v) return "";
        const coll = await getCollection(v.variableCollectionId);
        if (!coll) return "";
        const modes = coll.modes;
        if (modes.length <= 1) {
          const val = v.valuesByMode[modes[0].modeId];
          const resolved = await resolveValue(val);
          if (resolved !== null) return "(=" + resolved + ")";
          return "";
        }
        const parts = [];
        for (const mode of modes) {
          const val = v.valuesByMode[mode.modeId];
          const resolved = await resolveValue(val);
          if (resolved !== null) parts.push(resolved + " @" + mode.name);
        }
        return parts.length > 0 ? "(=" + parts.join(" / ") + ")" : "";
      }
      async function resolveStyleName(styleId) {
        if (!styleId || styleId === "") return null;
        if (styleCache.has(styleId)) return styleCache.get(styleId);
        const s = await figma.getStyleByIdAsync(styleId);
        const name = s ? s.name : null;
        styleCache.set(styleId, name);
        return name;
      }
      async function getCollection(id) {
        if (collectionCache.has(id)) return collectionCache.get(id);
        const c = await figma.variables.getVariableCollectionByIdAsync(id);
        collectionCache.set(id, c);
        return c;
      }
      async function resolveTokenBinding(alias, nodeId, propertyPath) {
        if (!alias || !useVariables) return { token: null, provenance: null };
        const pointer = "/validation/findings/" + tokenValidationFindings.length;
        const variable = await figma.variables.getVariableByIdAsync(alias.id);
        if (!variable) {
          tokenValidationFindings.push({ code: "MISSING_VARIABLE", pointer, nodeId, propertyPath, detail: "Binding references missing variable " + alias.id + "." });
          return { token: null, provenance: null };
        }
        const collection = await getCollection(variable.variableCollectionId);
        if (!collection) {
          tokenValidationFindings.push({ code: "MISSING_COLLECTION", pointer, nodeId, propertyPath, detail: 'Variable "' + variable.name + '" references missing collection ' + variable.variableCollectionId + "." });
          return { token: null, provenance: null };
        }
        const present = localCollectionIds.has(collection.id);
        if (!present) tokenValidationFindings.push({ code: "COLLECTION_ABSENT_FROM_LOCAL_EXPORT", pointer, nodeId, propertyPath, detail: 'Collection "' + collection.name + '" is not among the local collections exported by Design System Handoff.' });
        return { token: variable.name, provenance: { variableId: variable.id, variableName: variable.name, collectionId: collection.id, collectionName: collection.name, collectionPresentInLocalExport: present, source: "direct" } };
      }
      const warnings = [];
      const warningKeys = /* @__PURE__ */ new Set();
      const sourceBvCache = /* @__PURE__ */ new Map();
      async function getUnverifiedSourceBoundVariables(node) {
        const sourceId = getSourceNodeId2(node);
        if (sourceId === node.id) return void 0;
        if (sourceBvCache.has(sourceId)) {
          const cached = sourceBvCache.get(sourceId);
          return cached;
        }
        const sourceNode = await figma.getNodeByIdAsync(sourceId);
        if (sourceNode && "boundVariables" in sourceNode) {
          const sBv = sourceNode.boundVariables;
          sourceBvCache.set(sourceId, sBv || null);
          return sBv;
        }
        sourceBvCache.set(sourceId, null);
        return void 0;
      }
      const VARIANT_CHROME_PROPS = /* @__PURE__ */ new Set([
        "cornerRadius",
        "topLeftRadius",
        "topRightRadius",
        "bottomLeftRadius",
        "bottomRightRadius",
        "strokeWeight",
        "strokeTopWeight",
        "strokeBottomWeight",
        "strokeLeftWeight",
        "strokeRightWeight",
        "stroke"
      ]);
      const remoteInstanceCache = /* @__PURE__ */ new Map();
      async function isRemoteInstance(inst) {
        const id = inst.id;
        if (remoteInstanceCache.has(id)) return remoteInstanceCache.get(id);
        try {
          const mc = await inst.getMainComponentAsync();
          const remote = mc ? mc.remote : false;
          remoteInstanceCache.set(id, remote);
          return remote;
        } catch (e) {
          remoteInstanceCache.set(id, false);
          return false;
        }
      }
      async function trackWarning(node, property, value) {
        if (!useVariables) return;
        if (isInsideSection2(node)) return;
        if (isComponentSetContainer2(node)) return;
        if (isVariantFrame2(node) && VARIANT_CHROME_PROPS.has(property)) return;
        if (node.type === "INSTANCE" && await isRemoteInstance(node)) return;
        const instAncestor = findInstanceAncestor2(node);
        let targetId = node.id;
        let targetName = node.name;
        let targetLink = nodeLink2(node);
        if (instAncestor) {
          if (await isRemoteInstance(instAncestor)) return;
          const sourceId = getSourceNodeId2(node);
          const sourceNode = await figma.getNodeByIdAsync(sourceId);
          if (sourceNode && "id" in sourceNode) {
            targetId = sourceNode.id;
            targetName = sourceNode.name;
            targetLink = nodeLink2(sourceNode);
          }
        }
        const key = targetId + ":" + property;
        if (warningKeys.has(key)) return;
        warningKeys.add(key);
        warnings.push({ nodeId: targetId, node: targetName, link: targetLink, property, value });
      }
      async function getModesInfo(node) {
        if (!useVariables) return "";
        if (!("explicitVariableModes" in node)) return "";
        const modes = node.explicitVariableModes;
        const entries = Object.entries(modes);
        if (entries.length === 0) return "";
        const parts = [];
        for (const [collId, modeId] of entries) {
          const coll = await getCollection(collId);
          if (!coll) continue;
          const mode = coll.modes.find((m) => m.modeId === modeId);
          parts.push(coll.name + ":" + (mode ? mode.name : modeId));
        }
        return parts.length > 0 ? " modes(" + parts.join(", ") + ")" : "";
      }
      const allAnnotations = [];
      const variableIndex = /* @__PURE__ */ new Map();
      let currentFrameName = "";
      const componentIndex = /* @__PURE__ */ new Map();
      const typographyIndex = /* @__PURE__ */ new Map();
      const spacingValues = /* @__PURE__ */ new Map();
      const contrastIssues = [];
      const prototypeFlows = [];
      const motionEntries = [];
      async function getComponentInfo(node) {
        var _a2, _b2, _c2;
        if (node.type !== "INSTANCE") return "";
        const inst = node;
        const main = await inst.getMainComponentAsync();
        if (!main) return "";
        const linkTarget = ((_a2 = main.parent) == null ? void 0 : _a2.type) === "COMPONENT_SET" ? main.parent : main;
        const compLink = nodeLink2(linkTarget);
        const compId = linkTarget.id;
        const setName = ((_b2 = main.parent) == null ? void 0 : _b2.type) === "COMPONENT_SET" ? main.parent.name : null;
        const label = setName ? setName + "/" + main.name : main.name;
        const indexKey = compId;
        const existing = componentIndex.get(indexKey);
        if (existing) {
          existing.count++;
          if (currentFrameName) {
            existing.perFrame.set(currentFrameName, (existing.perFrame.get(currentFrameName) || 0) + 1);
          }
        } else {
          const indexLabel = setName || main.name;
          const perFrame = /* @__PURE__ */ new Map();
          if (currentFrameName) perFrame.set(currentFrameName, 1);
          componentIndex.set(indexKey, { label: indexLabel, link: compLink, id: compId, count: 1, perFrame });
        }
        let result = " \u25C6instance of [" + label + "](" + compLink + ") #" + compId;
        const props = inst.componentProperties;
        if (props) {
          const defSource = ((_c2 = main.parent) == null ? void 0 : _c2.type) === "COMPONENT_SET" ? main.parent : main;
          const defs = defSource.componentPropertyDefinitions || {};
          const propParts = [];
          for (const [key, prop] of Object.entries(props)) {
            const cleanKey = key.replace(/#\d+:\d+$/, "");
            const def = defs[key];
            if (prop.type === "VARIANT") {
              propParts.push(cleanKey + "=" + String(prop.value));
            } else if (prop.type === "BOOLEAN") {
              const isOverride = def && def.type === "BOOLEAN" && def.defaultValue !== prop.value;
              propParts.push((isOverride ? "*" : "") + cleanKey + "=" + String(prop.value));
            } else if (prop.type === "TEXT") {
              const isOverride = def && def.type === "TEXT" && def.defaultValue !== prop.value;
              propParts.push((isOverride ? "*" : "") + cleanKey + '="' + String(prop.value) + '"');
            } else if (prop.type === "INSTANCE_SWAP") {
              const isOverride = def && def.type === "INSTANCE_SWAP" && def.defaultValue !== prop.value;
              propParts.push((isOverride ? "*" : "") + cleanKey + "=" + String(prop.value));
            }
          }
          if (propParts.length > 0) result += " props(" + propParts.join(", ") + ")";
        }
        return result;
      }
      async function getLayoutInfo(node) {
        if (isComponentSetContainer2(node)) return "";
        if (!("layoutMode" in node)) return "";
        const f = node;
        if (f.layoutMode === "NONE") return "";
        const bv = f.boundVariables;
        const isGrid = f.layoutMode === "GRID";
        const dir = isGrid ? "Grid" : f.layoutMode === "HORIZONTAL" ? "H" : "V";
        const parts = [dir];
        if (isGrid) {
          const bvRecord = bv;
          const colGapVar = await resolveVarName(bvRecord == null ? void 0 : bvRecord.gridColumnGap);
          const rowGapVar = await resolveVarName(bvRecord == null ? void 0 : bvRecord.gridRowGap);
          const colGapRaw = typeof f.gridColumnGap === "number" ? f.gridColumnGap : 0;
          const rowGapRaw = typeof f.gridRowGap === "number" ? f.gridRowGap : 0;
          if (colGapVar || colGapRaw > 0) {
            parts.push("colGap:" + fmtVal2(colGapVar, colGapRaw));
            if (!colGapVar && colGapRaw > 0) await trackWarning(node, "gridColumnGap", String(colGapRaw));
          }
          if (rowGapVar || rowGapRaw > 0) {
            parts.push("rowGap:" + fmtVal2(rowGapVar, rowGapRaw));
            if (!rowGapVar && rowGapRaw > 0) await trackWarning(node, "gridRowGap", String(rowGapRaw));
          }
          const rowCount = typeof f.gridRowCount === "number" ? f.gridRowCount : 0;
          if (rowCount > 1 && "children" in f) {
            const rowBuckets = {};
            for (const child of designChildren(f)) {
              const rIdx = "gridRowAnchorIndex" in child ? child.gridRowAnchorIndex : 0;
              const cSpan = "gridColumnSpan" in child ? child.gridColumnSpan : 1;
              if (!rowBuckets[rIdx]) rowBuckets[rIdx] = [];
              rowBuckets[rIdx].push(child.name + " " + cSpan);
            }
            const sortedRows = Object.keys(rowBuckets).map(Number).sort((a, b) => a - b);
            if (sortedRows.length > 1) {
              const rowDescs = sortedRows.map((rIdx) => "row " + (rIdx + 1) + ": " + rowBuckets[rIdx].join(" + ")).join(", ");
              parts.push("\u2020 row-wrap (" + rowDescs + ")");
            }
          }
          const gridAlignMap = { MIN: "start", CENTER: "center", MAX: "end", SPACE_BETWEEN: "space-between", BASELINE: "baseline" };
          const gPrimary = f.primaryAxisAlignItems;
          const gCounter = f.counterAxisAlignItems;
          parts.push("justify-items:" + (gridAlignMap[gPrimary] || (gPrimary == null ? void 0 : gPrimary.toLowerCase()) || "start"));
          parts.push("align-items:" + (gridAlignMap[gCounter] || (gCounter == null ? void 0 : gCounter.toLowerCase()) || "start"));
          const gAlignContent = f.counterAxisAlignContent;
          if (gAlignContent && gAlignContent !== "AUTO") parts.push("align-content:" + (gridAlignMap[gAlignContent] || gAlignContent.toLowerCase()));
        } else {
          const gapVar = await resolveVarName(bv == null ? void 0 : bv.itemSpacing);
          const gapRaw = typeof f.itemSpacing === "number" ? f.itemSpacing : 0;
          if (gapVar || gapRaw > 0) {
            parts.push("gap:" + fmtVal2(gapVar, gapRaw));
            if (!gapVar && gapRaw > 0) await trackWarning(node, "gap", String(gapRaw));
          }
          if (f.layoutWrap === "WRAP") {
            const crossGapVar = await resolveVarName(bv == null ? void 0 : bv.counterAxisSpacing);
            const crossGapRaw = typeof f.counterAxisSpacing === "number" ? f.counterAxisSpacing : 0;
            if (crossGapVar || crossGapRaw > 0) {
              parts.push("crossGap:" + fmtVal2(crossGapVar, crossGapRaw));
              if (!crossGapVar && crossGapRaw > 0) await trackWarning(node, "counterAxisSpacing", String(crossGapRaw));
            }
          }
        }
        const ptVar = await resolveVarName(bv == null ? void 0 : bv.paddingTop);
        const prVar = await resolveVarName(bv == null ? void 0 : bv.paddingRight);
        const pbVar = await resolveVarName(bv == null ? void 0 : bv.paddingBottom);
        const plVar = await resolveVarName(bv == null ? void 0 : bv.paddingLeft);
        const ptRaw = typeof f.paddingTop === "number" ? f.paddingTop : 0;
        const prRaw = typeof f.paddingRight === "number" ? f.paddingRight : 0;
        const pbRaw = typeof f.paddingBottom === "number" ? f.paddingBottom : 0;
        const plRaw = typeof f.paddingLeft === "number" ? f.paddingLeft : 0;
        if (!ptVar && ptRaw > 0) await trackWarning(node, "paddingTop", String(ptRaw));
        if (!prVar && prRaw > 0) await trackWarning(node, "paddingRight", String(prRaw));
        if (!pbVar && pbRaw > 0) await trackWarning(node, "paddingBottom", String(pbRaw));
        if (!plVar && plRaw > 0) await trackWarning(node, "paddingLeft", String(plRaw));
        const pt = fmtVal2(ptVar, ptRaw);
        const pr = fmtVal2(prVar, prRaw);
        const pb = fmtVal2(pbVar, pbRaw);
        const pl = fmtVal2(plVar, plRaw);
        const hasPad = ptRaw > 0 || prRaw > 0 || pbRaw > 0 || plRaw > 0 || ptVar || prVar || pbVar || plVar;
        if (hasPad) {
          if (pt === pr && pr === pb && pb === pl) parts.push("pad:" + pt);
          else parts.push("pad:" + pt + "/" + pr + "/" + pb + "/" + pl);
        }
        if (f.layoutWrap === "WRAP") parts.push("wrap");
        if (!isGrid) {
          const pAlign = f.primaryAxisAlignItems;
          const cAlign = f.counterAxisAlignItems;
          const alignMap = { MIN: "start", CENTER: "center", MAX: "end", SPACE_BETWEEN: "space-between", BASELINE: "baseline" };
          if (pAlign && pAlign !== "MIN") parts.push("justify:" + (alignMap[pAlign] || pAlign));
          if (cAlign && cAlign !== "MIN") parts.push("align:" + (alignMap[cAlign] || cAlign));
          const jcVal = alignMap[pAlign] || "start";
          const aiVal = alignMap[cAlign] || "start";
          parts.push("justify-content:" + jcVal);
          parts.push("align-items:" + aiVal);
          if (f.layoutWrap === "WRAP") {
            const caContent = f.counterAxisAlignContent;
            if (caContent && caContent !== "AUTO") parts.push("align-content:" + (alignMap[caContent] || caContent));
          }
        }
        if (f.itemReverseZIndex) parts.push("reverseZ");
        const minW = "minWidth" in f ? f.minWidth : null;
        const maxW = "maxWidth" in f ? f.maxWidth : null;
        const minH = "minHeight" in f ? f.minHeight : null;
        const maxH = "maxHeight" in f ? f.maxHeight : null;
        const bvSize = bv;
        async function resolveSizeVar(direct, prop) {
          const own = await resolveVarName(direct);
          if (own) return own;
          if (!node.id.startsWith("I")) return null;
          const sourceBv = await getUnverifiedSourceBoundVariables(node);
          return resolveVarName(sourceBv == null ? void 0 : sourceBv[prop]);
        }
        const minWVar = await resolveSizeVar(bvSize == null ? void 0 : bvSize.minWidth, "minWidth");
        const maxWVar = await resolveSizeVar(bvSize == null ? void 0 : bvSize.maxWidth, "maxWidth");
        const minHVar = await resolveSizeVar(bvSize == null ? void 0 : bvSize.minHeight, "minHeight");
        const maxHVar = await resolveSizeVar(bvSize == null ? void 0 : bvSize.maxHeight, "maxHeight");
        const constraints = [];
        if (typeof minW === "number" && minW > 0) {
          constraints.push("min-w:" + fmtVal2(minWVar, Math.round(minW)));
          if (!minWVar) await trackWarning(node, "minWidth", String(Math.round(minW)));
        }
        if (typeof maxW === "number" && maxW > 0 && maxW < 1e5) {
          constraints.push("max-w:" + fmtVal2(maxWVar, Math.round(maxW)));
          if (!maxWVar) await trackWarning(node, "maxWidth", String(Math.round(maxW)));
        }
        if (typeof minH === "number" && minH > 0) {
          constraints.push("min-h:" + fmtVal2(minHVar, Math.round(minH)));
          if (!minHVar) await trackWarning(node, "minHeight", String(Math.round(minH)));
        }
        if (typeof maxH === "number" && maxH > 0 && maxH < 1e5) {
          constraints.push("max-h:" + fmtVal2(maxHVar, Math.round(maxH)));
          if (!maxHVar) await trackWarning(node, "maxHeight", String(Math.round(maxH)));
        }
        let cqSignal = "";
        if (f.layoutWrap === "WRAP" && "children" in f) {
          const fNode = f;
          const childrenWithMin = fNode.children.filter((c) => {
            if (!("minWidth" in c)) return false;
            const mw = c.minWidth;
            return typeof mw === "number" && mw > 0;
          });
          if (childrenWithMin.length > 0) cqSignal = " \u{1F4A1} @container candidate (wrap + child min-widths)";
        }
        return " [" + parts.join(", ") + "]" + (constraints.length > 0 ? " " + constraints.join(" ") : "") + cqSignal;
      }
      async function getCornerRadiusInfo(node) {
        if (isComponentSetContainer2(node) || isVariantFrame2(node)) return "";
        if (!("cornerRadius" in node)) return "";
        const n = node;
        const bv = getDirectBoundVariables2(node);
        const tlVar = await resolveVarName(bv == null ? void 0 : bv.topLeftRadius);
        const trVar = await resolveVarName(bv == null ? void 0 : bv.topRightRadius);
        const blVar = await resolveVarName(bv == null ? void 0 : bv.bottomLeftRadius);
        const brVar = await resolveVarName(bv == null ? void 0 : bv.bottomRightRadius);
        const hasAnyCornerBinding = !!(tlVar || trVar || blVar || brVar);
        const smoothSuffix = "cornerSmoothing" in n && typeof n.cornerSmoothing === "number" && n.cornerSmoothing > 0 ? " smooth(" + Math.round(n.cornerSmoothing * 100) + "%)" : "";
        if (n.cornerRadius !== figma.mixed) {
          if (n.cornerRadius === 0) return smoothSuffix ? smoothSuffix : "";
          const uniformVar = await resolveVarName(bv == null ? void 0 : bv.cornerRadius);
          if (uniformVar) return " radius($" + uniformVar + ")" + smoothSuffix;
          if (hasAnyCornerBinding) {
            const varName = tlVar || trVar || blVar || brVar;
            return " radius($" + varName + ")" + smoothSuffix;
          }
          await trackWarning(node, "cornerRadius", String(n.cornerRadius));
          return " radius(" + (useVariables ? "\u26A0" : "") + String(n.cornerRadius) + ")" + smoothSuffix;
        }
        const tl = n.topLeftRadius || 0;
        const tr = n.topRightRadius || 0;
        const bl = n.bottomLeftRadius || 0;
        const br = n.bottomRightRadius || 0;
        if (tl === 0 && tr === 0 && bl === 0 && br === 0) return "";
        if (!tlVar && tl > 0) await trackWarning(node, "topLeftRadius", String(tl));
        if (!trVar && tr > 0) await trackWarning(node, "topRightRadius", String(tr));
        if (!blVar && bl > 0) await trackWarning(node, "bottomLeftRadius", String(bl));
        if (!brVar && br > 0) await trackWarning(node, "bottomRightRadius", String(br));
        return " radius(" + fmtVal2(tlVar, tl) + "/" + fmtVal2(trVar, tr) + "/" + fmtVal2(brVar, br) + "/" + fmtVal2(blVar, bl) + ")" + smoothSuffix;
      }
      async function getStrokeInfo(node) {
        if (isComponentSetContainer2(node) || isVariantFrame2(node)) return "";
        if (!("strokes" in node)) return "";
        if ("strokeStyleId" in node) {
          let ssid = node.strokeStyleId;
          if (typeof ssid === "string" && ssid !== "") {
            const styleName = await resolveStyleName(ssid);
            if (styleName) return " stroke(style:" + styleName + ")";
          }
          if ((!ssid || ssid === "") && node.id.startsWith("I")) {
            const sourceId = getSourceNodeId2(node);
            if (sourceId !== node.id) {
              const sourceNode = await figma.getNodeByIdAsync(sourceId);
              if (sourceNode && "strokeStyleId" in sourceNode) {
                ssid = sourceNode.strokeStyleId;
                if (typeof ssid === "string" && ssid !== "") {
                  const styleName = await resolveStyleName(ssid);
                  if (styleName) return " stroke(style:" + styleName + ")";
                }
              }
            }
          }
        }
        const n = node;
        const strokes = n.strokes;
        if (!Array.isArray(strokes) || strokes.length === 0) return "";
        const first = strokes[0];
        if (first.visible === false) return "";
        const bv = getDirectBoundVariables2(node);
        const parts = [];
        if ("strokeWeight" in n) {
          const sw = n.strokeWeight;
          if (typeof sw === "number" && sw > 0) {
            const swVar = await resolveVarName(bv == null ? void 0 : bv.strokeWeight);
            if (swVar) {
              parts.push("$" + swVar);
            } else {
              const stVar = await resolveVarName(bv == null ? void 0 : bv.strokeTopWeight);
              const sbVar = await resolveVarName(bv == null ? void 0 : bv.strokeBottomWeight);
              const slVar = await resolveVarName(bv == null ? void 0 : bv.strokeLeftWeight);
              const srVar = await resolveVarName(bv == null ? void 0 : bv.strokeRightWeight);
              const anySideVar = stVar || sbVar || slVar || srVar;
              if (anySideVar) {
                parts.push("$" + anySideVar);
              } else {
                parts.push((useVariables ? "\u26A0" : "") + String(sw));
                await trackWarning(node, "strokeWeight", String(sw));
              }
            }
          }
        }
        if (first.type === "SOLID") {
          let strokeColorVar = null;
          const strokesBv = bv == null ? void 0 : bv.strokes;
          if (strokesBv && strokesBv.length > 0) {
            strokeColorVar = await resolveVarName(strokesBv[0]);
          }
          if (strokeColorVar) {
            parts.push("$" + strokeColorVar);
          } else {
            const c = first.color;
            const hex = "#" + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
            await trackWarning(node, "stroke", hex);
            parts.push((useVariables ? "\u26A0" : "") + hex);
          }
        }
        if ("strokeAlign" in n) {
          const sa = n.strokeAlign;
          if (typeof sa === "string" && sa !== "INSIDE") parts.push(sa.toLowerCase());
        }
        if ("dashPattern" in n) {
          const dp = n.dashPattern;
          if (Array.isArray(dp) && dp.length > 0) parts.push("dashed(" + dp.join("-") + ")");
        }
        if ("strokeCap" in n) {
          const sc = n.strokeCap;
          if (typeof sc === "string" && sc !== "NONE") parts.push("cap:" + sc.toLowerCase());
          else if (sc === figma.mixed) parts.push("cap:mixed");
        }
        if ("strokeJoin" in n) {
          const sj = n.strokeJoin;
          if (typeof sj === "string" && sj !== "MITER") parts.push("join:" + sj.toLowerCase());
          else if (sj === figma.mixed) parts.push("join:mixed");
        }
        if ("strokesIncludedInLayout" in n && !n.strokesIncludedInLayout) {
          parts.push("outside-layout");
        }
        return parts.length > 0 ? " stroke(" + parts.join(", ") + ")" : "";
      }
      async function getFillInfo(node) {
        if (isComponentSetContainer2(node)) return "";
        if (!("fills" in node)) return "";
        if ("fillStyleId" in node) {
          let fsid = node.fillStyleId;
          if (typeof fsid === "string" && fsid !== "") {
            const styleName = await resolveStyleName(fsid);
            if (styleName) return " fill(style:" + styleName + ")";
          }
          if ((!fsid || fsid === "") && node.id.startsWith("I")) {
            const sourceId = getSourceNodeId2(node);
            if (sourceId !== node.id) {
              const sourceNode = await figma.getNodeByIdAsync(sourceId);
              if (sourceNode && "fillStyleId" in sourceNode) {
                fsid = sourceNode.fillStyleId;
                if (typeof fsid === "string" && fsid !== "") {
                  const styleName = await resolveStyleName(fsid);
                  if (styleName) return " fill(style:" + styleName + ")";
                }
              }
            }
          }
        }
        const fills = node.fills;
        if (!Array.isArray(fills) || fills.length === 0) return "";
        const visibleFills = fills.filter((f) => f.visible !== false);
        if (visibleFills.length === 0) return "";
        const first = visibleFills[0];
        if (first.type === "SOLID") {
          const bv = getDirectBoundVariables2(node);
          if ((bv == null ? void 0 : bv.fills) && bv.fills.length > 0) {
            const varName = await resolveVarName(bv.fills[0]);
            if (varName) {
              const extra2 = visibleFills.length > 1 ? " +" + (visibleFills.length - 1) + " fills" : "";
              return " fill($" + varName + ")" + extra2;
            }
          }
          const c = first.color;
          const a = typeof first.opacity === "number" && first.opacity < 1 ? Math.round(first.opacity * 100) + "%" : "";
          const hex = "#" + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
          await trackWarning(node, "fill", hex);
          const extra = visibleFills.length > 1 ? " +" + (visibleFills.length - 1) + " fills" : "";
          return " fill(" + (useVariables ? "\u26A0" : "") + hex + (a ? " " + a : "") + ")" + extra;
        } else if (first.type === "GRADIENT_LINEAR" || first.type === "GRADIENT_RADIAL" || first.type === "GRADIENT_ANGULAR" || first.type === "GRADIENT_DIAMOND") {
          const gp = first;
          const typeMap = { GRADIENT_LINEAR: "linear", GRADIENT_RADIAL: "radial", GRADIENT_ANGULAR: "conic", GRADIENT_DIAMOND: "diamond" };
          const stopCount = gp.gradientStops ? gp.gradientStops.length : 0;
          const stopDesc = stopCount > 0 ? gp.gradientStops.map((s) => {
            const sc = s.color;
            const sh = "#" + [sc.r, sc.g, sc.b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
            return sh + (sc.a < 1 ? "/" + Math.round(sc.a * 100) + "%" : "") + " " + Math.round(s.position * 100) + "%";
          }).join(", ") : "";
          return " fill(" + typeMap[first.type] + "-gradient(" + stopDesc + "))";
        }
        return "";
      }
      async function getTextStyleInfo(node) {
        if (node.type !== "TEXT") return "";
        const sid = node.textStyleId;
        if (typeof sid !== "string" || sid === "") return "";
        const name = await resolveStyleName(sid);
        return name ? " textStyle(" + name + ")" : "";
      }
      async function getEffectStyleInfo(node) {
        if (!("effectStyleId" in node)) return "";
        const sid = node.effectStyleId;
        if (typeof sid !== "string" || sid === "") return "";
        const name = await resolveStyleName(sid);
        return name ? " effectStyle(" + name + ")" : "";
      }
      async function getGridStyleInfo(node) {
        const isStructuralGrid = "layoutMode" in node && node.layoutMode === "GRID";
        let styleStr = "";
        if ("gridStyleId" in node) {
          const gsid = node.gridStyleId;
          if (typeof gsid === "string" && gsid !== "") {
            const styleName = await resolveStyleName(gsid);
            if (styleName) styleStr = " gridStyle(" + styleName + ")";
          }
        }
        if (!("layoutGrids" in node)) return styleStr;
        const grids = node.layoutGrids;
        if (!Array.isArray(grids) || grids.length === 0) return styleStr;
        const parts = [];
        for (const g of grids) {
          if (g.visible === false) continue;
          if (g.pattern === "COLUMNS" || g.pattern === "ROWS") {
            const rg = g;
            const countStr = rg.count === Infinity ? "auto" : String(rg.count);
            const bvg = rg.boundVariables;
            const gutterVar = (bvg == null ? void 0 : bvg.gutterSize) ? await resolveVarName(bvg.gutterSize) : null;
            const gutterStr = gutterVar ? "$" + gutterVar : String(rg.gutterSize);
            const marginVar = (bvg == null ? void 0 : bvg.offset) ? await resolveVarName(bvg.offset) : null;
            const marginStr = marginVar ? "$" + marginVar : rg.offset ? String(rg.offset) : null;
            let overlayDesc = g.pattern.toLowerCase() + ":" + countStr + " gutter:" + gutterStr + " " + rg.alignment.toLowerCase();
            if (marginStr) overlayDesc += " margin:" + marginStr;
            parts.push(overlayDesc);
          } else {
            parts.push("grid:" + g.sectionSize);
          }
        }
        if (parts.length === 0) return styleStr;
        const overlayTag = isStructuralGrid ? "overlay" : "grid";
        return styleStr + " " + overlayTag + "(" + parts.join(", ") + ")";
      }
      const COMMON_RATIOS = [
        [16, 9, "16:9"],
        [9, 16, "9:16"],
        [4, 3, "4:3"],
        [3, 4, "3:4"],
        [4, 5, "4:5"],
        [5, 4, "5:4"],
        [3, 2, "3:2"],
        [2, 3, "2:3"],
        [1, 1, "1:1"],
        [21, 9, "21:9"]
      ];
      const RATIO_TOLERANCE = 0.02;
      async function getDimensionsInfo(node, warn = false) {
        if (!("width" in node) || !("height" in node)) return "";
        if (isComponentSetContainer2(node) || isVariantFrame2(node)) warn = false;
        const frameTypes = ["FRAME", "COMPONENT", "INSTANCE", "SECTION", "COMPONENT_SET"];
        if (!frameTypes.includes(node.type)) return "";
        const bvNode = "boundVariables" in node ? node.boundVariables : void 0;
        const wVar = await resolveVarName(bvNode == null ? void 0 : bvNode.width);
        const hVar = await resolveVarName(bvNode == null ? void 0 : bvNode.height);
        const hSizing = "layoutSizingHorizontal" in node ? node.layoutSizingHorizontal : "FIXED";
        const vSizing = "layoutSizingVertical" in node ? node.layoutSizingVertical : "FIXED";
        if (warn && hSizing === "FIXED") {
          if (!wVar && Math.round(node.width) > 0) await trackWarning(node, "width", String(Math.round(node.width)));
        }
        if (warn && vSizing === "FIXED") {
          if (!hVar && Math.round(node.height) > 0) await trackWarning(node, "height", String(Math.round(node.height)));
        }
        const wStr = hSizing === "FIXED" ? wVar ? "$" + wVar : String(Math.round(node.width)) : hSizing.toLowerCase();
        const hStr = vSizing === "FIXED" ? hVar ? "$" + hVar : String(Math.round(node.height)) : vSizing.toLowerCase();
        return " " + wStr + "\xD7" + hStr;
      }
      async function getEffectDetailsInfo(node) {
        var _a2;
        if (!("effects" in node)) return "";
        if ("effectStyleId" in node) {
          const sid = node.effectStyleId;
          if (typeof sid === "string" && sid !== "") return "";
        }
        const effects = node.effects;
        if (!Array.isArray(effects) || effects.length === 0) return "";
        const parts = [];
        for (const e of effects) {
          if (e.visible === false) continue;
          if (e.type === "DROP_SHADOW" || e.type === "INNER_SHADOW") {
            const s = e;
            const c = s.color;
            const a = Math.round(((_a2 = c.a) != null ? _a2 : 1) * 100);
            const hex = "#" + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
            const label = e.type === "DROP_SHADOW" ? "shadow" : "inner-shadow";
            const spreadVal = "spread" in s ? s.spread : 0;
            const spread = spreadVal ? " spread:" + spreadVal : "";
            parts.push(label + "(" + s.offset.x + "," + s.offset.y + " blur:" + s.radius + spread + " " + hex + "@" + a + "%)");
          } else if (e.type === "LAYER_BLUR") {
            parts.push("blur(" + e.radius + ")");
          } else if (e.type === "BACKGROUND_BLUR") {
            parts.push("backdrop-blur(" + e.radius + ")");
          }
        }
        return parts.length > 0 ? " effects(" + parts.join(", ") + ")" : "";
      }
      async function collectPrototypeFlows(node) {
        if (!("reactions" in node)) return;
        const reactions = node.reactions;
        if (!reactions || reactions.length === 0) return;
        for (const reaction of reactions) {
          if (!reaction.trigger) continue;
          const triggerType = reaction.trigger;
          let triggerStr = String(triggerType.type || "unknown").toLowerCase().replace(/_/g, "-");
          if (triggerType.type === "AFTER_TIMEOUT" && triggerType.timeout !== void 0) {
            triggerStr += "(" + Math.round(triggerType.timeout * 1e3) + "ms)";
          } else if (triggerType.delay !== void 0 && triggerType.delay > 0) {
            triggerStr += "(delay:" + Math.round(triggerType.delay * 1e3) + "ms)";
          }
          const actions = reaction.actions || (reaction.action ? [reaction.action] : []);
          for (const action of actions) {
            if (!action) continue;
            let actionStr = "";
            let destName = "";
            let destId = null;
            let transitionStr = null;
            if (action.type === "NODE") {
              actionStr = String(action.navigation || "NAVIGATE").toLowerCase().replace(/_/g, "-");
              destId = action.destinationId || null;
              if (action.destinationId) {
                try {
                  const destNode = await figma.getNodeByIdAsync(action.destinationId);
                  destName = destNode ? destNode.name : action.destinationId;
                } catch (e) {
                  destName = action.destinationId;
                }
              }
              transitionStr = formatTransition2(action.transition);
            } else if (action.type === "BACK") {
              actionStr = "back";
            } else if (action.type === "CLOSE") {
              actionStr = "close-overlay";
            } else if (action.type === "URL") {
              actionStr = "open-url";
              destName = action.url || "";
            } else {
              actionStr = String(action.type || "").toLowerCase().replace(/_/g, "-");
            }
            prototypeFlows.push({
              sourceName: node.name,
              sourceId: node.id,
              link: nodeLink2(node),
              trigger: triggerStr,
              action: actionStr,
              destination: destName,
              destinationId: destId,
              transition: transitionStr
            });
          }
        }
      }
      const listTags = /* @__PURE__ */ new Set(["ul", "ol", "menu"]);
      const voidTags = /* @__PURE__ */ new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
      const blockTags = /* @__PURE__ */ new Set(["address", "article", "aside", "blockquote", "div", "dl", "fieldset", "footer", "form", "header", "hr", "main", "nav", "ol", "p", "pre", "section", "table", "ul", "menu", "h1", "h2", "h3", "h4", "h5", "h6"]);
      const interactiveTags = /* @__PURE__ */ new Set(["a", "button", "input", "select", "textarea"]);
      async function getSpacerInfo(node) {
        var _a2;
        if (node.type !== "INSTANCE") return "";
        if ("visible" in node && !node.visible) return "";
        const main = await node.getMainComponentAsync();
        const spacerName = ((((_a2 = main == null ? void 0 : main.parent) == null ? void 0 : _a2.type) === "COMPONENT_SET" ? main.parent.name + "/" : "") + ((main == null ? void 0 : main.name) || node.name)).toLowerCase();
        if (!/(^|[\s/_-])spacer([\s/_-]|$)/.test(spacerName)) return "";
        const parent = node.parent && "children" in node.parent ? node.parent : null;
        const relevant = parent ? parent.children.filter((child) => !("visible" in child) || child.visible) : [node];
        const index = relevant.indexOf(node);
        const marker = relevant.length <= 1 ? "edge:both" : index <= 0 ? "edge:start" : index === relevant.length - 1 ? "edge:end" : "mid";
        const bv = getDirectBoundVariables2(node);
        const parentMode = parent && "layoutMode" in parent ? parent.layoutMode : "NONE";
        const alias = parentMode === "HORIZONTAL" ? bv == null ? void 0 : bv.width : parentMode === "VERTICAL" ? bv == null ? void 0 : bv.height : (bv == null ? void 0 : bv.width) || (bv == null ? void 0 : bv.height) || (bv == null ? void 0 : bv.itemSpacing);
        const token = await resolveVarName(alias);
        return " spacer(" + marker + ")" + (token ? " spacing($" + token + ")" : "");
      }
      async function getNodeLine(node, indent, semanticAncestors = []) {
        const prefix = "  ".repeat(indent) + "- ";
        let line = prefix + "**" + node.name + "** (" + node.type + ") #" + node.id;
        line += getVisibilityInfo2(node);
        if (isAbsolute2(node)) line += " \u22B9absolute";
        line += getAbsoluteBoundsInfo2(node);
        line += await getComponentInfo(node);
        line += await getSpacerInfo(node);
        line += await getDimensionsInfo(node);
        line += getColSpanInfo2(node);
        line += getAspectRatioInfo2(node);
        line += await getLayoutInfo(node);
        line += await getModesInfo(node);
        line += getConstraintsInfo2(node);
        line += getClipInfo2(node);
        line += getMaskInfo2(node);
        line += getRotationInfo2(node);
        line += getBlendModeInfo2(node);
        line += await getCornerRadiusInfo(node);
        line += await getFillInfo(node);
        line += getMediaFillInfo2(node);
        line += await getStrokeInfo(node);
        line += getOpacityInfo2(node);
        line += await getTextStyleInfo(node);
        line += await getEffectStyleInfo(node);
        line += await getEffectDetailsInfo(node);
        line += await getGridStyleInfo(node);
        line += getAnnotationInfo2(node);
        line += getMeasurementInfo2(node);
        line += getSemanticHint2(node, semanticAncestors);
        line += getVariantStateInfo2(node);
        line += getInteractiveRoleInfo2(node);
        line += getDescriptionHints2(node);
        if (node.type === "TEXT") {
          const t = node;
          const hAlign = t.textAlignHorizontal;
          if (hAlign && hAlign !== "LEFT") {
            const hMap = { CENTER: "center", RIGHT: "right", JUSTIFIED: "justify" };
            if (hMap[hAlign]) line += " text-align:" + hMap[hAlign];
          }
          const vAlign = t.textAlignVertical;
          if (vAlign && vAlign !== "TOP") {
            const vMap = { CENTER: "middle", BOTTOM: "bottom" };
            if (vMap[vAlign]) line += " vertical-align:" + vMap[vAlign];
          }
          const tc = t.textCase;
          if (tc && tc !== "ORIGINAL") {
            const caseMap = { UPPER: "uppercase", LOWER: "lowercase", TITLE: "capitalize", SMALL_CAPS: "small-caps", SMALL_CAPS_FORCED: "all-small-caps" };
            if (caseMap[tc]) line += " case:" + caseMap[tc];
          }
          const td = textDecorationName(t.textDecoration);
          if (td) {
            line += " decoration:" + td;
            const decorationDetail = buildTextDecorationDetail(t);
            if (decorationDetail) {
              const parts = [];
              if (typeof decorationDetail.style === "string") parts.push("style:" + decorationDetail.style);
              const thickness = decorationDetail.thickness;
              if (thickness) parts.push("thickness:" + (thickness.unit === "PERCENT" ? thickness.value + "%" : thickness.unit === "PIXELS" ? thickness.value + "px" : "auto"));
              const offset = decorationDetail.offset;
              if (offset) parts.push("offset:" + (offset.unit === "PERCENT" ? offset.value + "%" : offset.unit === "PIXELS" ? offset.value + "px" : "auto"));
              if (typeof decorationDetail.skipInk === "boolean") parts.push("skipInk:" + decorationDetail.skipInk);
              if (decorationDetail.color !== void 0) parts.push("color:" + (decorationDetail.color === "auto" ? "auto" : "custom"));
              if (parts.length > 0) line += "(" + parts.join(" ") + ")";
            }
          }
          const autoResize = t.textAutoResize;
          if (autoResize === "NONE") line += " textFixed";
          else if (autoResize === "HEIGHT") line += " textAutoH";
          const trunc = t.textTruncation;
          if (trunc === "ENDING") {
            const ml = t.maxLines;
            line += " truncate" + (ml !== null ? "(" + ml + " lines)" : "");
          }
          const textChars = t.characters;
          line += ' \u2014 "' + textChars + '"';
          const lc = textChars.trim().toLowerCase();
          const PLACEHOLDER_PATTERNS = ["title", "subtitle", "description", "heading", "subheading", "label", "placeholder", "your text here", "lorem ipsum", "body text", "text", "enter text", "add text", "caption", "paragraph"];
          if (PLACEHOLDER_PATTERNS.includes(lc) || /^lorem ipsum/i.test(textChars.trim())) {
            line += " \u26A0 placeholder";
          }
          const hl = t.hyperlink;
          if (hl && typeof hl === "object" && "type" in hl) {
            if (hl.type === "URL") line += " link(" + hl.value + ")";
            else if (hl.type === "NODE") line += " link(#" + hl.value + ")";
          }
          const pSpacing = t.paragraphSpacing;
          if (typeof pSpacing === "number" && pSpacing > 0) {
            line += " paragraphGap:" + Math.round(pSpacing);
          }
          const pIndent = t.paragraphIndent;
          if (typeof pIndent === "number" && pIndent > 0) {
            line += " indent:" + Math.round(pIndent);
          }
          const otf = t.openTypeFeatures;
          if (otf && typeof otf === "object") {
            const enabled = Object.keys(otf).filter((k) => otf[k]);
            if (enabled.length > 0) line += " opentype(" + enabled.join(",") + ")";
          }
          const tws = t.textWrapStyle;
          if (tws && tws !== "AUTO") line += " textWrap:" + tws.toLowerCase();
          const lt = t.leadingTrim;
          if (lt && lt !== "NONE") line += " leadingTrim:" + lt.toLowerCase();
          const lsp = t.listSpacing;
          if (typeof lsp === "number" && lsp > 0) line += " listGap:" + Math.round(lsp);
          const hp = t.hangingPunctuation;
          if (hp) line += " hangingPunct";
          const hlst = t.hangingList;
          if (hlst) line += " hangingList";
          if (t.fontName === figma.mixed || t.fontSize === figma.mixed || t.fills === figma.mixed) {
            line += " \u26A0mixed-styles";
          }
        }
        if (node.type !== "TEXT" && "hyperlink" in node) {
          const fhl = node.hyperlink;
          if (fhl && typeof fhl === "object" && "type" in fhl) {
            if (fhl.type === "URL") line += " link(" + fhl.value + ")";
            else if (fhl.type === "NODE") line += " link(#" + fhl.value + ")";
          }
        }
        if ("visible" in node && !node.visible && "children" in node) {
          const childCount = node.children.length;
          if (childCount > 0) {
            line += " (" + childCount + " children \u2014 not rendered)";
          }
        }
        line += " [\u2192](" + nodeLink2(node) + ")";
        return line;
      }
      async function generateResponsiveGridSummary(csNode, indent) {
        var _a2;
        const variants = csNode.children;
        if (variants.length < 2) return [];
        const defs = csNode.componentPropertyDefinitions || {};
        const devicePropName = Object.keys(defs).find((k) => {
          const def = defs[k];
          return def.type === "VARIANT" && /device|breakpoint|screen|size|layout|viewport/i.test(k);
        });
        const variantInfos = [];
        for (const variant of variants) {
          if (variant.type !== "COMPONENT") continue;
          const vBv = variant.boundVariables;
          const vwVar = await resolveVarName(vBv == null ? void 0 : vBv.width);
          const vhVar = await resolveVarName(vBv == null ? void 0 : vBv.height);
          const vhSizing = "layoutSizingHorizontal" in variant ? variant.layoutSizingHorizontal : "FIXED";
          const vvSizing = "layoutSizingVertical" in variant ? variant.layoutSizingVertical : "FIXED";
          const wStr = vhSizing === "FIXED" ? vwVar ? "$" + vwVar : String(Math.round(variant.width)) : vhSizing.toLowerCase();
          const hStr = vvSizing === "FIXED" ? vhVar ? "$" + vhVar : String(Math.round(variant.height)) : vvSizing.toLowerCase();
          const variantDimStr = wStr + "\xD7" + hStr;
          let gridFrame = null;
          if ("children" in variant) {
            for (const child of variant.children) {
              if ("layoutMode" in child && child.layoutMode === "GRID") {
                gridFrame = child;
                break;
              }
            }
          }
          if (!gridFrame) continue;
          const bvRecord = gridFrame.boundVariables;
          const colGapToken = await resolveVarName(bvRecord == null ? void 0 : bvRecord.gridColumnGap);
          const rowGapToken = await resolveVarName(bvRecord == null ? void 0 : bvRecord.gridRowGap);
          const colGapRaw = typeof gridFrame.gridColumnGap === "number" ? gridFrame.gridColumnGap : 0;
          const rowGapRaw = typeof gridFrame.gridRowGap === "number" ? gridFrame.gridRowGap : 0;
          const ptVar = await resolveVarName(bvRecord == null ? void 0 : bvRecord.paddingTop);
          const prVar = await resolveVarName(bvRecord == null ? void 0 : bvRecord.paddingRight);
          const pbVar = await resolveVarName(bvRecord == null ? void 0 : bvRecord.paddingBottom);
          const plVar = await resolveVarName(bvRecord == null ? void 0 : bvRecord.paddingLeft);
          const ptRaw = typeof gridFrame.paddingTop === "number" ? gridFrame.paddingTop : 0;
          const prRaw = typeof gridFrame.paddingRight === "number" ? gridFrame.paddingRight : 0;
          const pbRaw = typeof gridFrame.paddingBottom === "number" ? gridFrame.paddingBottom : 0;
          const plRaw = typeof gridFrame.paddingLeft === "number" ? gridFrame.paddingLeft : 0;
          const colCount2 = typeof gridFrame.gridColumnCount === "number" ? gridFrame.gridColumnCount : 0;
          const gridChildren = [];
          if (colCount2 > 0) {
            for (const child of gridFrame.children) {
              const colStart = "gridColumnAnchorIndex" in child ? child.gridColumnAnchorIndex + 1 : 1;
              const colSpan = "gridColumnSpan" in child ? child.gridColumnSpan : 1;
              const rowStart = "gridRowAnchorIndex" in child ? child.gridRowAnchorIndex + 1 : 1;
              const rowSpan = "gridRowSpan" in child ? child.gridRowSpan : 1;
              const hAlign = "gridChildHorizontalAlign" in child ? child.gridChildHorizontalAlign : "AUTO";
              const vAlign = "gridChildVerticalAlign" in child ? child.gridChildVerticalAlign : "AUTO";
              const cw = "width" in child ? child.width : 0;
              const ch = "height" in child ? child.height : 0;
              const aspectLabel = matchCommonRatio2(cw, ch);
              gridChildren.push({ name: child.name, colStart, colSpan, rowStart, rowSpan, colCount: colCount2, hAlign, vAlign, width: cw, height: ch, aspectLabel });
            }
          }
          const rowBuckets = {};
          for (const gc of gridChildren) {
            if (!rowBuckets[gc.rowStart]) rowBuckets[gc.rowStart] = [];
            rowBuckets[gc.rowStart].push(gc.name);
          }
          const sortedRowKeys = Object.keys(rowBuckets).map(Number).sort((a, b) => a - b);
          const rowLayout = sortedRowKeys.map((k) => rowBuckets[k]);
          variantInfos.push({
            variantName: variant.name,
            variantDimStr,
            gridChildren,
            colGapToken,
            colGapRaw,
            rowGapToken,
            rowGapRaw,
            padTokens: { top: ptVar || "", right: prVar || "", bottom: pbVar || "", left: plVar || "" },
            padRaw: { top: ptRaw, right: prRaw, bottom: pbRaw, left: plRaw },
            colCount: colCount2,
            hasRowWrap: rowLayout.length > 1,
            rowLayout
          });
        }
        if (variantInfos.length < 2) return [];
        if (!variantInfos.some((v) => v.colCount > 0)) return [];
        const pad = "  ".repeat(indent);
        const summaryLines2 = [];
        if (devicePropName) {
          summaryLines2.push(pad + "  **Responsive via:** `" + devicePropName + "` property (" + variantInfos.map((v) => v.variantName.replace(/^.*=/, "")).join(" \u2192 ") + ")");
        }
        const colCount = ((_a2 = variantInfos[0]) == null ? void 0 : _a2.colCount) || 0;
        summaryLines2.push(pad + "  **Responsive grid:** " + colCount + "-col");
        summaryLines2.push(pad + "");
        const allChildNames = [];
        for (const vi of variantInfos) {
          for (const gc of vi.gridChildren) {
            if (!allChildNames.includes(gc.name)) allChildNames.push(gc.name);
          }
        }
        const headerCols = variantInfos.map((v) => v.variantName.replace(/^.*=/, ""));
        summaryLines2.push(pad + "  | Child | " + headerCols.join(" | ") + " | Notes |");
        summaryLines2.push(pad + "  |" + "---|".repeat(headerCols.length + 2));
        const sizeCells = variantInfos.map((v) => v.variantDimStr);
        summaryLines2.push(pad + "  | size (w\xD7h) | " + sizeCells.join(" | ") + " | |");
        for (const childName of allChildNames) {
          const cells = variantInfos.map((vi) => {
            const gc = vi.gridChildren.find((c) => c.name === childName);
            if (!gc) return "\u2014";
            let cell = "col(" + gc.colStart + "/" + gc.colSpan + " of " + gc.colCount + ")";
            if (gc.rowSpan > 1 || gc.rowStart > 1) cell += " row(" + gc.rowStart + "/" + gc.rowSpan + ")";
            const cellAlignMap = { MIN: "start", CENTER: "center", MAX: "end", AUTO: "auto", STRETCH: "stretch" };
            cell += " justifySelf:" + (cellAlignMap[gc.hAlign] || gc.hAlign.toLowerCase());
            cell += " alignSelf:" + (cellAlignMap[gc.vAlign] || gc.vAlign.toLowerCase());
            return cell;
          });
          const childAspects = variantInfos.map((vi) => {
            const gc = vi.gridChildren.find((c) => c.name === childName);
            return gc ? gc.aspectLabel : null;
          });
          const nonNullAspects = childAspects.filter((a) => a !== null);
          let aspectNote = "";
          if (nonNullAspects.length > 0) {
            const uniqueAspects = [...new Set(nonNullAspects)];
            if (uniqueAspects.length === 1 && nonNullAspects.length === variantInfos.length) {
              aspectNote = "aspect: " + aspectDisplayLabel2(uniqueAspects[0]) + " (stable)";
            } else if (uniqueAspects.length === 1 && nonNullAspects.length < variantInfos.length) {
              aspectNote = "aspect: " + aspectDisplayLabel2(uniqueAspects[0]) + " (partial)";
            } else if (uniqueAspects.length > 1) {
              const progression = childAspects.map((a) => a ? aspectDisplayLabel2(a) : "\u2014").join("\u2192");
              aspectNote = "aspect: varies (" + progression + ")";
            }
          }
          summaryLines2.push(pad + "  | " + childName + " | " + cells.join(" | ") + " | " + aspectNote + " |");
        }
        const colGapCells = variantInfos.map((v) => v.colGapToken ? "$" + v.colGapToken : String(v.colGapRaw));
        const colGapTokens = new Set(variantInfos.map((v) => v.colGapToken || ""));
        const colGapNote = colGapTokens.size > 1 ? "\u2020 token-swap" : "";
        summaryLines2.push(pad + "  | colGap | " + colGapCells.join(" | ") + " | " + colGapNote + " |");
        if (variantInfos.some((v) => v.rowGapToken || v.rowGapRaw > 0)) {
          const rowGapCells = variantInfos.map((v) => {
            if (v.rowGapToken) return "$" + v.rowGapToken;
            if (v.rowGapRaw > 0) return String(v.rowGapRaw);
            return "\u2014";
          });
          const rowGapTokens = new Set(variantInfos.filter((v) => v.rowGapToken || v.rowGapRaw > 0).map((v) => v.rowGapToken || ""));
          const rowGapNote = rowGapTokens.size > 1 ? "\u2020 token-swap" : "";
          const hasVariantOnly = variantInfos.some((v) => !v.rowGapToken && v.rowGapRaw === 0) && variantInfos.some((v) => v.rowGapToken || v.rowGapRaw > 0);
          summaryLines2.push(pad + "  | rowGap | " + rowGapCells.join(" | ") + " | " + (rowGapNote || (hasVariantOnly ? "\u2020 variant-only" : "")) + " |");
        }
        const padCells = variantInfos.map((v) => {
          const t = v.padTokens.top ? "$" + v.padTokens.top : String(v.padRaw.top);
          const r = v.padTokens.right ? "$" + v.padTokens.right : String(v.padRaw.right);
          return t + " / " + r;
        });
        const padTokenSets = new Set(variantInfos.map((v) => (v.padTokens.top || "") + "|" + (v.padTokens.right || "")));
        const padNote = padTokenSets.size > 1 ? "\u2020 token-swap" : "";
        summaryLines2.push(pad + "  | padding (v/h) | " + padCells.join(" | ") + " | " + padNote + " |");
        for (const vi of variantInfos) {
          if (vi.hasRowWrap) {
            const rowDescs = vi.rowLayout.map((row, i) => "row " + (i + 1) + ": " + row.join(" + ")).join(", ");
            const emptyCells = variantInfos.map(() => "").join(" | ");
            summaryLines2.push(pad + "  | " + vi.variantName.replace(/^.*=/, "") + " | " + emptyCells + " | \u2020 row-wrap: " + vi.rowLayout.length + " rows (" + rowDescs + ") |");
          }
        }
        summaryLines2.push(pad + "");
        return summaryLines2;
      }
      let measurementCount = 0;
      async function annotationPropertyValue(node, type) {
        try {
          if (type === "padding" && "paddingTop" in node) return { top: node.paddingTop, right: node.paddingRight, bottom: node.paddingBottom, left: node.paddingLeft };
          if (type === "alignItems" && "primaryAxisAlignItems" in node) return { primary: node.primaryAxisAlignItems, counter: node.counterAxisAlignItems };
          if ((type === "fontFamily" || type === "fontStyle") && node.type === "TEXT") {
            if (node.fontName === figma.mixed) return "[mixed]";
            return type === "fontFamily" ? node.fontName.family : node.fontName.style;
          }
          if (type === "fontWeight" && node.type === "TEXT") return typeof node.fontWeight === "number" && Number.isFinite(node.fontWeight) ? node.fontWeight : void 0;
          if (type === "mainComponent" && node.type === "INSTANCE") {
            const component = await node.getMainComponentAsync();
            return component ? { id: component.id, name: component.name } : null;
          }
          if (type in node) {
            const value = node[type];
            return value === figma.mixed ? "[mixed]" : aliasesAsIds(value);
          }
        } catch (e) {
          return "[unavailable]";
        }
        return null;
      }
      async function collectNodeJson(node, depth, semanticAncestors = []) {
        var _a2, _b2, _c2, _d2, _e2, _f2;
        const nj = {
          id: node.id,
          name: node.name,
          type: node.type,
          depth,
          link: nodeLink2(node),
          parentId: node.parent && node.parent.type !== "PAGE" && node.parent.type !== "DOCUMENT" ? node.parent.id : null,
          siblingIndex: node.parent && "children" in node.parent ? node.parent.children.indexOf(node) : 0,
          visible: !("visible" in node) || node.visible,
          absolute: isAbsolute2(node)
        };
        if ("locked" in node && node.locked) nj.locked = true;
        if ("description" in node && node.description) nj.description = node.description;
        const ownsPropertyDefinitions = node.type === "COMPONENT_SET" || node.type === "COMPONENT" && ((_a2 = node.parent) == null ? void 0 : _a2.type) !== "COMPONENT_SET";
        if (ownsPropertyDefinitions) {
          try {
            const defs = node.componentPropertyDefinitions;
            if (defs) nj.componentPropertyDefinitions = aliasesAsIds(defs);
          } catch (_e3) {
          }
        }
        const authoredBindings = getDirectBoundVariables2(node);
        if (authoredBindings && Object.keys(authoredBindings).length > 0) nj.variableBindings = aliasesAsIds(authoredBindings);
        const sourceBindings = await getUnverifiedSourceBoundVariables(node);
        const unverifiedSourceProperties = sourceBindings ? Object.keys(sourceBindings).filter((property) => !authoredBindings || !(property in authoredBindings)) : [];
        if (unverifiedSourceProperties.length > 0) {
          tokenValidationFindings.push({ code: "INHERITED_BINDING_UNVERIFIED", pointer: "/validation/findings/" + tokenValidationFindings.length, nodeId: node.id, propertyPath: unverifiedSourceProperties.join(","), detail: "Component-definition bindings for " + unverifiedSourceProperties.join(", ") + " were omitted because an instance raw override may mask them and rendered equivalence was not proven." });
        }
        const styleBindings = {};
        for (const property of ["fillStyleId", "strokeStyleId", "textStyleId", "effectStyleId", "gridStyleId"]) {
          if (property in node) {
            const value = node[property];
            if (typeof value === "string" && value) styleBindings[property] = value;
          }
        }
        if (Object.keys(styleBindings).length > 0) nj.styleBindings = styleBindings;
        if ("absoluteBoundingBox" in node) {
          const b = node.absoluteBoundingBox;
          if (b) nj.absoluteBounds = { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) };
        }
        if (node.type === "INSTANCE") {
          const inst = node;
          const main = await inst.getMainComponentAsync();
          if (main) {
            const linkTarget = ((_b2 = main.parent) == null ? void 0 : _b2.type) === "COMPONENT_SET" ? main.parent : main;
            const setName = ((_c2 = main.parent) == null ? void 0 : _c2.type) === "COMPONENT_SET" ? main.parent.name : null;
            const propEntries = {};
            const props = inst.componentProperties;
            if (props) {
              const defSource = ((_d2 = main.parent) == null ? void 0 : _d2.type) === "COMPONENT_SET" ? main.parent : main;
              const defs = defSource.componentPropertyDefinitions || {};
              for (const [key, prop] of Object.entries(props)) {
                const cleanKey = key.replace(/#\d+:\d+$/, "");
                const def = defs[key];
                const overridden = def ? String(prop.value) !== String(def.defaultValue) : false;
                propEntries[cleanKey] = { type: prop.type, value: prop.value, overridden };
                if (def) {
                  if ("defaultValue" in def) propEntries[cleanKey].default = def.defaultValue;
                  if ("variantOptions" in def && def.variantOptions) propEntries[cleanKey].options = def.variantOptions;
                }
              }
            }
            nj.component = { sourceId: linkTarget.id, sourceName: setName ? setName + "/" + main.name : main.name, sourceLink: nodeLink2(linkTarget), setName, description: main.description || "", props: propEntries, exposed: inst.isExposedInstance === true, exposedInstances: (inst.exposedInstances || []).map((exposed) => exposed.id) };
          }
        }
        const bindToken = async (propertyPath, alias) => {
          var _a3;
          const resolved = await resolveTokenBinding(alias, node.id, propertyPath);
          if (resolved.provenance) ((_a3 = nj.tokenBindings) != null ? _a3 : nj.tokenBindings = {})[propertyPath] = resolved.provenance;
          return resolved.token;
        };
        if ("width" in node && "height" in node) {
          const frameTypes = ["FRAME", "COMPONENT", "INSTANCE", "SECTION", "COMPONENT_SET"];
          if (frameTypes.includes(node.type)) {
            const bvNode = getDirectBoundVariables2(node);
            const wVar = await bindToken("dimensions.widthToken", bvNode == null ? void 0 : bvNode.width);
            const hVar = await bindToken("dimensions.heightToken", bvNode == null ? void 0 : bvNode.height);
            const hSizing = "layoutSizingHorizontal" in node ? node.layoutSizingHorizontal : "FIXED";
            const vSizing = "layoutSizingVertical" in node ? node.layoutSizingVertical : "FIXED";
            nj.dimensions = { width: Math.round(node.width), height: Math.round(node.height), widthToken: wVar, heightToken: hVar, hSizing, vSizing };
            const minWNode = "minWidth" in node ? node.minWidth : null;
            const maxWNode = "maxWidth" in node ? node.maxWidth : null;
            const minHNode = "minHeight" in node ? node.minHeight : null;
            const maxHNode = "maxHeight" in node ? node.maxHeight : null;
            if (typeof minWNode === "number" && minWNode > 0) {
              nj.dimensions.minWidth = Math.round(minWNode);
              nj.dimensions.minWidthToken = await bindToken("dimensions.minWidthToken", bvNode == null ? void 0 : bvNode.minWidth);
            }
            if (typeof maxWNode === "number" && maxWNode > 0 && maxWNode < 1e5) {
              nj.dimensions.maxWidth = Math.round(maxWNode);
              nj.dimensions.maxWidthToken = await bindToken("dimensions.maxWidthToken", bvNode == null ? void 0 : bvNode.maxWidth);
            }
            if (typeof minHNode === "number" && minHNode > 0) {
              nj.dimensions.minHeight = Math.round(minHNode);
              nj.dimensions.minHeightToken = await bindToken("dimensions.minHeightToken", bvNode == null ? void 0 : bvNode.minHeight);
            }
            if (typeof maxHNode === "number" && maxHNode > 0 && maxHNode < 1e5) {
              nj.dimensions.maxHeight = Math.round(maxHNode);
              nj.dimensions.maxHeightToken = await bindToken("dimensions.maxHeightToken", bvNode == null ? void 0 : bvNode.maxHeight);
            }
          }
        }
        const isGridChild = node.parent && "layoutMode" in node.parent && node.parent.layoutMode === "GRID";
        if (isGridChild && "gridColumnAnchorIndex" in node) {
          const parentColCount = node.parent && "gridColumnCount" in node.parent ? node.parent.gridColumnCount : 0;
          if (parentColCount > 0) {
            const gp = {
              colStart: node.gridColumnAnchorIndex + 1,
              colSpan: "gridColumnSpan" in node ? node.gridColumnSpan : 1,
              colCount: parentColCount
            };
            if ("gridRowAnchorIndex" in node) {
              const rs = node.gridRowAnchorIndex + 1;
              const rsp = "gridRowSpan" in node ? node.gridRowSpan : 1;
              if (rs > 1 || rsp > 1) {
                gp.rowStart = rs;
                gp.rowSpan = rsp;
              }
            }
            const hA = "gridChildHorizontalAlign" in node ? node.gridChildHorizontalAlign : "AUTO";
            const vA = "gridChildVerticalAlign" in node ? node.gridChildVerticalAlign : "AUTO";
            const cellAlignMap = { MIN: "start", CENTER: "center", MAX: "end", AUTO: "auto", STRETCH: "stretch" };
            gp.justifySelf = cellAlignMap[hA] || hA.toLowerCase();
            gp.alignSelf = cellAlignMap[vA] || vA.toLowerCase();
            nj.gridPlacement = gp;
          }
        }
        if ("width" in node && "height" in node && node.width > 0 && node.height > 0) {
          const label = matchCommonRatio2(node.width, node.height);
          const locked = "constrainProportions" in node && node.constrainProportions;
          if (label || locked) {
            nj.aspectRatio = { label: label || Math.round(node.width) + ":" + Math.round(node.height), token: null, locked: !!locked };
          }
        }
        if ("layoutMode" in node) {
          const f = node;
          if (f.layoutMode !== "NONE") {
            const bv = getDirectBoundVariables2(node);
            const lo = { mode: f.layoutMode === "GRID" ? "grid" : f.layoutMode === "HORIZONTAL" ? "row" : "column" };
            if ("layoutWrap" in f && f.layoutWrap === "WRAP") lo.wrap = true;
            const gaps = layoutGaps(f, bv);
            lo.gap = { value: gaps.gap.value, token: await bindToken("layout.gap.token", gaps.gap.alias) };
            if (gaps.counterAxisGap) lo.counterAxisGap = { value: gaps.counterAxisGap.value, token: await bindToken("layout.counterAxisGap.token", gaps.counterAxisGap.alias) };
            const ptToken = await bindToken("layout.padding.topToken", bv == null ? void 0 : bv.paddingTop);
            const prToken = await bindToken("layout.padding.rightToken", bv == null ? void 0 : bv.paddingRight);
            const pbToken = await bindToken("layout.padding.bottomToken", bv == null ? void 0 : bv.paddingBottom);
            const plToken = await bindToken("layout.padding.leftToken", bv == null ? void 0 : bv.paddingLeft);
            lo.padding = { top: f.paddingTop || 0, right: f.paddingRight || 0, bottom: f.paddingBottom || 0, left: f.paddingLeft || 0, topToken: ptToken, rightToken: prToken, bottomToken: pbToken, leftToken: plToken };
            const jMap = { MIN: "start", CENTER: "center", MAX: "end", SPACE_BETWEEN: "space-between" };
            const aMap = { MIN: "start", CENTER: "center", MAX: "end", BASELINE: "baseline" };
            if (f.primaryAxisAlignItems !== "MIN") lo.justify = jMap[f.primaryAxisAlignItems] || f.primaryAxisAlignItems;
            if (f.counterAxisAlignItems !== "MIN") lo.align = aMap[f.counterAxisAlignItems] || f.counterAxisAlignItems;
            lo.justifyContent = jMap[f.primaryAxisAlignItems] || "start";
            lo.alignItems = aMap[f.counterAxisAlignItems] || "start";
            if ("counterAxisAlignContent" in f) {
              const ac = f.counterAxisAlignContent;
              if (ac && ac !== "AUTO") lo.alignContent = ac.toLowerCase().replace(/_/g, "-");
            }
            if ("itemReverseZIndex" in f && f.itemReverseZIndex) lo.reverseZ = true;
            nj.layout = lo;
          }
        }
        if ("overflowDirection" in node) {
          const od = String(node.overflowDirection);
          if (od === "HORIZONTAL_SCROLLING") nj.overflow = { scrollX: true, scrollY: false };
          else if (od === "VERTICAL_SCROLLING") nj.overflow = { scrollX: false, scrollY: true };
          else if (od === "HORIZONTAL_AND_VERTICAL_SCROLLING") nj.overflow = { scrollX: true, scrollY: true };
        }
        if ("explicitVariableModes" in node) {
          const evm = node.explicitVariableModes;
          if (evm && typeof evm === "object" && Object.keys(evm).length > 0) {
            const modeMap = {};
            for (const [collectionId, modeId] of Object.entries(evm)) {
              try {
                const coll = await figma.variables.getVariableCollectionByIdAsync(collectionId);
                if (!coll) continue;
                const mode = coll.modes.find((m) => m.modeId === modeId);
                if (mode) modeMap[coll.name] = mode.name;
              } catch (e) {
              }
            }
            if (Object.keys(modeMap).length > 0) nj.modes = modeMap;
          }
        }
        if ("constraints" in node) {
          const c = node.constraints;
          if (c && !isAbsolute2(node)) {
            if (c.horizontal !== "MIN" || c.vertical !== "MIN") {
              nj.constraints = { horizontal: c.horizontal, vertical: c.vertical };
            }
          }
        }
        if ("clipsContent" in node && node.clipsContent) nj.clip = true;
        if ("isMask" in node && node.isMask) {
          const maskType = "maskType" in node ? node.maskType : "ALPHA";
          nj.mask = maskType === "VECTOR" ? "clip-path" : maskType === "LUMINANCE" ? "luminance-mask" : "alpha-mask";
        }
        if ("rotation" in node && typeof node.rotation === "number") {
          const r = Math.round(node.rotation * 100) / 100;
          if (r !== 0) nj.rotation = r;
        }
        if ("blendMode" in node) {
          const bm = node.blendMode;
          if (bm && bm !== "PASS_THROUGH" && bm !== "NORMAL") nj.blendMode = bm.toLowerCase().replace(/_/g, "-");
        }
        if ("cornerRadius" in node) {
          const f = node;
          const bv = getDirectBoundVariables2(node);
          const tl = typeof f.topLeftRadius === "number" ? f.topLeftRadius : 0;
          const tr = typeof f.topRightRadius === "number" ? f.topRightRadius : 0;
          const bl = typeof f.bottomLeftRadius === "number" ? f.bottomLeftRadius : 0;
          const br = typeof f.bottomRightRadius === "number" ? f.bottomRightRadius : 0;
          if (tl > 0 || tr > 0 || bl > 0 || br > 0) {
            const cr = {
              topLeft: tl,
              topRight: tr,
              bottomLeft: bl,
              bottomRight: br,
              uniform: tl === tr && tr === bl && bl === br,
              tokens: { topLeft: await bindToken("cornerRadius.tokens.topLeft", (bv == null ? void 0 : bv.topLeftRadius) || (bv == null ? void 0 : bv.cornerRadius)), topRight: await bindToken("cornerRadius.tokens.topRight", (bv == null ? void 0 : bv.topRightRadius) || (bv == null ? void 0 : bv.cornerRadius)), bottomLeft: await bindToken("cornerRadius.tokens.bottomLeft", (bv == null ? void 0 : bv.bottomLeftRadius) || (bv == null ? void 0 : bv.cornerRadius)), bottomRight: await bindToken("cornerRadius.tokens.bottomRight", (bv == null ? void 0 : bv.bottomRightRadius) || (bv == null ? void 0 : bv.cornerRadius)) }
            };
            if ("cornerSmoothing" in f && typeof f.cornerSmoothing === "number" && f.cornerSmoothing > 0) {
              cr.smooth = Math.round(f.cornerSmoothing * 100);
            }
            nj.cornerRadius = cr;
          }
        }
        if ("fills" in node && !isComponentSetContainer2(node)) {
          const fills = node.fills;
          if (fills && typeof fills !== "symbol" && Array.isArray(fills) && fills.length > 0) {
            const bv = getDirectBoundVariables2(node);
            const fillArr = [];
            for (let i = 0; i < fills.length; i++) {
              const fill = fills[i];
              if (!fill.visible) continue;
              const entry = { type: fill.type };
              if (fill.type === "SOLID") {
                entry.color = colorToHex(fill.color);
                if (fill.opacity !== void 0 && fill.opacity < 1) entry.opacity = Math.round(fill.opacity * 100);
                const fbv = bv == null ? void 0 : bv.fills;
                if (fbv && fbv[i]) entry.token = await bindToken("fills[" + i + "].token", fbv[i]) || void 0;
              } else if (fill.type === "GRADIENT_LINEAR" || fill.type === "GRADIENT_RADIAL" || fill.type === "GRADIENT_ANGULAR" || fill.type === "GRADIENT_DIAMOND") {
                entry.gradient = fill.type.replace("GRADIENT_", "").toLowerCase();
              }
              fillArr.push(entry);
            }
            if (fillArr.length > 0) nj.fills = fillArr;
          }
        }
        if ("fills" in node) {
          const fills = node.fills;
          if (fills && typeof fills !== "symbol" && Array.isArray(fills)) {
            for (const fill of fills) {
              if (fill.type === "IMAGE") {
                nj.mediaFill = { type: "image", scaleMode: fill.scaleMode };
                break;
              }
              if (fill.type === "VIDEO") {
                nj.mediaFill = { type: "video" };
                break;
              }
            }
          }
        }
        if ("strokes" in node && !isComponentSetContainer2(node)) {
          const strokes = node.strokes;
          if (strokes && Array.isArray(strokes) && strokes.length > 0) {
            const bv = getDirectBoundVariables2(node);
            const visibleStrokes = strokes.filter((s) => s.visible !== false);
            if (visibleStrokes.length > 0) {
              const s = visibleStrokes[0];
              const rawAlign = node.strokeAlign;
              const entry = {
                color: s.type === "SOLID" ? colorToHex(s.color) : void 0,
                weight: typeof node.strokeWeight === "number" ? node.strokeWeight : 0,
                align: (typeof rawAlign === "string" ? rawAlign : "INSIDE").toLowerCase()
              };
              const sbv = bv == null ? void 0 : bv.strokes;
              if (sbv && sbv[0]) entry.token = await bindToken("strokes[0].token", sbv[0]) || void 0;
              if ("dashPattern" in node) {
                const dp = node.dashPattern;
                if (dp && dp.length > 0) entry.dash = dp.join("-");
              }
              if ("strokeCap" in node) {
                const sc = node.strokeCap;
                if (typeof sc === "string" && sc !== "NONE") entry.cap = sc.toLowerCase();
                else if (sc === figma.mixed) entry.cap = "mixed";
              }
              if ("strokeJoin" in node) {
                const sj = node.strokeJoin;
                if (typeof sj === "string" && sj !== "MITER") entry.join = sj.toLowerCase();
                else if (sj === figma.mixed) entry.join = "mixed";
              }
              nj.strokes = [entry];
            }
          }
        }
        if ("opacity" in node && typeof node.opacity === "number") {
          const o = node.opacity;
          if (o < 1) nj.opacity = Math.round(o * 100) / 100;
        }
        if ("annotations" in node) {
          const annotations = node.annotations;
          if (annotations && annotations.length > 0) {
            const parts = [];
            for (const ann of annotations) {
              const label = ann.label || "";
              if (label.trim()) {
                const properties = [];
                for (const property of ann.properties || []) {
                  const value = await annotationPropertyValue(node, property.type);
                  if (value !== void 0) properties.push({ type: property.type, value });
                }
                parts.push({ label: label.trim(), labelMarkdown: ann.labelMarkdown || null, categoryId: ann.categoryId || null, category: ann.categoryId ? annotationCategoryCache.get(ann.categoryId) || null : null, properties });
              }
            }
            if (parts.length > 0) nj.annotations = parts;
          }
        }
        const measured = measurementEntries(node);
        if (measured.length > 0) {
          nj.measurements = measured;
          measurementCount += measured.length;
        }
        if (node.type === "INSTANCE" && (!("visible" in node) || node.visible)) {
          const main = await node.getMainComponentAsync();
          const spacerName = ((((_e2 = main == null ? void 0 : main.parent) == null ? void 0 : _e2.type) === "COMPONENT_SET" ? main.parent.name + "/" : "") + ((main == null ? void 0 : main.name) || node.name)).toLowerCase();
          if (/(^|[\s/_-])spacer([\s/_-]|$)/.test(spacerName)) {
            const parent = node.parent && "children" in node.parent ? node.parent : null;
            const relevant = parent ? parent.children.filter((child) => !("visible" in child) || child.visible) : [node];
            const index = relevant.indexOf(node);
            const marker = relevant.length <= 1 ? "edge:both" : index <= 0 ? "edge:start" : index === relevant.length - 1 ? "edge:end" : "mid";
            const bv = getDirectBoundVariables2(node);
            const parentMode = parent && "layoutMode" in parent ? parent.layoutMode : "NONE";
            const spacingAlias = parentMode === "HORIZONTAL" ? bv == null ? void 0 : bv.width : parentMode === "VERTICAL" ? bv == null ? void 0 : bv.height : (bv == null ? void 0 : bv.width) || (bv == null ? void 0 : bv.height) || (bv == null ? void 0 : bv.itemSpacing);
            const resolved = await resolveTokenBinding(spacingAlias, node.id, "spacer.spacingToken");
            if (resolved.provenance) ((_f2 = nj.tokenBindings) != null ? _f2 : nj.tokenBindings = {})["spacer.spacingToken"] = resolved.provenance;
            nj.spacer = { marker, spacingToken: resolved.token, spacingBinding: resolved.provenance };
          }
        }
        const semDecision = getSemanticHintStructured2(node, semanticAncestors);
        if (semDecision.hint) {
          nj.semantic = semDecision.hint.tag;
          nj.semanticSource = semDecision.hint.source;
        }
        if (semDecision.issue) nj.semanticValidation = { status: "invalid-authored", reason: semDecision.issue.reason };
        if (semDecision.rejected) nj.semanticRejected = { tag: semDecision.rejected.tag, source: "inferred", reason: semDecision.rejected.reason };
        if (node.type === "COMPONENT_SET") {
          const vs = getVariantStateInfo2(node).trim();
          if (vs) {
            const m = vs.match(/states\(([^)]+)\)/);
            if (m) nj.variantStates = m[1].split(",").map((s) => s.trim());
          }
        }
        const ir = getInteractiveRoleInfo2(node).trim();
        if (ir) {
          const m = ir.match(/interactive\(([^)]+)\)/);
          if (m) nj.interactive = m[1].split(",").map((s) => s.trim());
        }
        if ("description" in node) {
          const desc = (node.description || "").trim();
          if (desc) {
            const dh = {};
            if (/\bsticky\b/i.test(desc)) dh.position = "sticky";
            else if (/\bfixed\b/i.test(desc) && !/\bfixed.?width\b/i.test(desc) && !/\bfixed.?height\b/i.test(desc)) dh.position = "fixed";
            if (/@container\b/i.test(desc) || /\bcontainer.?query\b/i.test(desc)) dh.container = true;
            const ariaMatches = desc.match(/aria-[\w-]+\s*[:=]\s*"[^"]*"|aria-[\w-]+\s*[:=]\s*\S+/gi);
            if (ariaMatches) dh.a11y = ariaMatches.map((m) => m.replace(/\s*[:=]\s*/, ": ").trim());
            const roleMatch = desc.match(/\brole\s*[:=]\s*"?(\w+)"?/i);
            if (roleMatch) {
              if (!dh.a11y) dh.a11y = [];
              dh.a11y.push("role: " + roleMatch[1]);
            }
            const remainder = desc.replace(/\bsticky\b/gi, "").replace(/\bfixed\b/gi, "").replace(/@container\b/gi, "").replace(/\bcontainer.?query\b/gi, "").replace(/aria-[\w-]+\s*[:=]\s*"[^"]*"|aria-[\w-]+\s*[:=]\s*\S+/gi, "").replace(/\brole\s*[:=]\s*"?\w+"?/gi, "").replace(/[,;·\s]+/g, " ").trim();
            if (remainder.length > 0 && remainder.length < 200) dh.description = remainder;
            if (Object.keys(dh).length > 0) nj.descriptionHints = dh;
          }
        }
        if (node.type === "TEXT") {
          const t = node;
          const textData = { characters: t.characters };
          const hAlign = t.textAlignHorizontal;
          if (hAlign && hAlign !== "LEFT") {
            const m = { CENTER: "center", RIGHT: "right", JUSTIFIED: "justify" };
            if (m[hAlign]) textData.align = m[hAlign];
          }
          const vAlign = t.textAlignVertical;
          if (vAlign && vAlign !== "TOP") {
            const m = { CENTER: "middle", BOTTOM: "bottom" };
            if (m[vAlign]) textData.verticalAlign = m[vAlign];
          }
          const tc = t.textCase;
          if (tc && tc !== "ORIGINAL") {
            const m = { UPPER: "uppercase", LOWER: "lowercase", TITLE: "capitalize", SMALL_CAPS: "small-caps", SMALL_CAPS_FORCED: "all-small-caps" };
            if (m[tc]) textData.case = m[tc];
          }
          const td = textDecorationName(t.textDecoration);
          if (td) {
            textData.decoration = td;
            const decorationDetail = buildTextDecorationDetail(t);
            if (decorationDetail) textData.decorationDetail = decorationDetail;
          }
          const autoResize = t.textAutoResize;
          if (autoResize === "NONE") textData.autoResize = "fixed";
          else if (autoResize === "HEIGHT") textData.autoResize = "autoHeight";
          const trunc = t.textTruncation;
          if (trunc === "ENDING") textData.truncate = t.maxLines !== null ? t.maxLines : null;
          const lc = t.characters.trim().toLowerCase();
          const PLACEHOLDER_PATTERNS = ["title", "subtitle", "description", "heading", "subheading", "label", "placeholder", "your text here", "lorem ipsum", "body text", "text", "enter text", "add text", "caption", "paragraph"];
          if (PLACEHOLDER_PATTERNS.includes(lc) || /^lorem ipsum/i.test(t.characters.trim())) textData.placeholder = true;
          const hl = t.hyperlink;
          if (hl && typeof hl === "object" && "type" in hl) {
            textData.hyperlink = hl.type === "URL" ? hl.value : hl.type === "NODE" ? "#" + hl.value : void 0;
          }
          const pSpacing = t.paragraphSpacing;
          if (typeof pSpacing === "number" && pSpacing > 0) textData.paragraphGap = Math.round(pSpacing);
          const pIndent = t.paragraphIndent;
          if (typeof pIndent === "number" && pIndent > 0) textData.indent = Math.round(pIndent);
          const otf = t.openTypeFeatures;
          if (otf && typeof otf === "object") {
            const enabled = Object.keys(otf).filter((k) => otf[k]);
            if (enabled.length > 0) textData.openType = enabled;
          }
          const tws = t.textWrapStyle;
          if (tws && tws !== "AUTO") textData.textWrap = tws.toLowerCase();
          const lt = t.leadingTrim;
          if (lt && lt !== "NONE") textData.leadingTrim = lt.toLowerCase();
          const lsp = t.listSpacing;
          if (typeof lsp === "number" && lsp > 0) textData.listGap = Math.round(lsp);
          const hp = t.hangingPunctuation;
          if (hp) textData.hangingPunct = true;
          const hlst = t.hangingList;
          if (hlst) textData.hangingList = true;
          if (t.fontName === figma.mixed || t.fontSize === figma.mixed || t.fills === figma.mixed) textData.mixedStyles = true;
          nj.text = textData;
        }
        if (node.type !== "TEXT" && "hyperlink" in node) {
          const fhl = node.hyperlink;
          if (fhl && typeof fhl === "object" && "type" in fhl) {
            nj.hyperlink = fhl.type === "URL" ? fhl.value : fhl.type === "NODE" ? "#" + fhl.value : void 0;
          }
        }
        return nj;
      }
      const jsonNodes = [];
      const specEntries = [];
      const builtReferenceEntries = [];
      const media = [];
      let mediaRoot = null;
      async function setAside(node) {
        const kind = nodeKind(node.type);
        if (kind === "spec") specEntries.push(await readSpec(node, figma.spec));
        else if (kind === "builtReference") builtReferenceEntries.push({ id: node.id, name: node.name, type: node.type });
        return kind !== "design";
      }
      async function walkNode(node, depth, lines2, semanticAncestors = []) {
        lines2.push(await inNodeStep(node, "layer line", () => getNodeLine(node, depth, semanticAncestors)));
        const nj = await inNodeStep(node, "layer data", () => collectNodeJson(node, depth, semanticAncestors));
        await inNodeStep(node, "snapshot and audits", async () => {
          collectSnapshotText2(node);
          await collectSnapshotTokens(node);
          collectAnnotations2(node);
          collectTypography2(node);
          auditSpacing2(node);
          checkTextContrast2(node);
          await collectPrototypeFlows(node);
          collectMotion2(node);
          collectMedia2(node);
        });
        if (node.type === "COMPONENT_SET") {
          const gridSummary = await generateResponsiveGridSummary(node, depth);
          for (const summaryLine of gridSummary) {
            lines2.push(summaryLine);
          }
        }
        if ("visible" in node && !node.visible) {
          jsonNodes.push(nj);
          return nj;
        }
        if ("children" in node) {
          const children = [...node.children];
          if (node.type === "SECTION") {
            sortSpatially2(children);
          } else {
            children.sort((a, b) => {
              const aAbs = isAbsolute2(a) ? 0 : 1;
              const bAbs = isAbsolute2(b) ? 0 : 1;
              return aAbs - bAbs;
            });
          }
          nj.children = [];
          const childSemanticAncestors = nj.semantic ? [...semanticAncestors, nj.semantic] : semanticAncestors;
          for (const child of children) {
            if (await setAside(child)) continue;
            const childNj = await walkNode(child, depth + 1, lines2, childSemanticAncestors);
            nj.children.push(childNj);
          }
        }
        jsonNodes.push(nj);
        return nj;
      }
      const now = /* @__PURE__ */ new Date();
      const generatedAt = now.toISOString();
      const timestamp = now.toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
      const treeLines = [];
      const frameSnapshots = [];
      let _snapTexts = {};
      let _snapTokens = {};
      async function collectSnapshotTokens(node) {
        const bv = node.boundVariables;
        if (!bv) return;
        for (const [prop, alias] of Object.entries(bv)) {
          if (alias && typeof alias === "object" && "id" in alias && "type" in alias) {
            const vName = await resolveVarName(alias);
            if (vName) _snapTokens[node.id + ":" + prop] = vName;
          }
        }
      }
      const jsonRootFrames = [];
      for (const sel of selection) {
        if (await setAside(sel)) continue;
        const frameLineStart = treeLines.length;
        _snapTexts = {};
        _snapTokens = {};
        currentFrameName = sel.name;
        mediaRoot = sel;
        let header = "### " + sel.name + " (" + sel.type + ") #" + sel.id;
        header += getVisibilityInfo2(sel);
        header += await getDimensionsInfo(sel, true);
        header += " [\u2192](" + nodeLink2(sel) + ")";
        header += await getLayoutInfo(sel);
        header += await getModesInfo(sel);
        header += getClipInfo2(sel);
        header += getRotationInfo2(sel);
        header += getBlendModeInfo2(sel);
        header += await getCornerRadiusInfo(sel);
        header += await getFillInfo(sel);
        header += getMediaFillInfo2(sel);
        header += await getStrokeInfo(sel);
        header += getOpacityInfo2(sel);
        header += await getTextStyleInfo(sel);
        header += await getEffectStyleInfo(sel);
        header += await getEffectDetailsInfo(sel);
        header += await getGridStyleInfo(sel);
        header += getAnnotationInfo2(sel);
        header += getMeasurementInfo2(sel);
        header += getSemanticHint2(sel);
        const rootNj = await inNodeStep(sel, "layer data", () => collectNodeJson(sel, -1));
        await inNodeStep(sel, "snapshot and audits", async () => {
          collectAnnotations2(sel);
          collectTypography2(sel);
          auditSpacing2(sel);
          checkTextContrast2(sel);
          await collectPrototypeFlows(sel);
          collectMotion2(sel);
          collectMedia2(sel);
        });
        treeLines.push(header);
        treeLines.push("");
        if ("children" in sel) {
          const children = [...sel.children];
          if (sel.type === "SECTION") sortSpatially2(children);
          rootNj.children = [];
          const rootSemanticAncestors = rootNj.semantic ? [rootNj.semantic] : [];
          for (const child of children) {
            if (await setAside(child)) continue;
            const childNj = await walkNode(child, 0, treeLines, rootSemanticAncestors);
            rootNj.children.push(childNj);
          }
        }
        jsonRootFrames.push(rootNj);
        treeLines.push("");
        const frameLines = treeLines.slice(frameLineStart);
        frameSnapshots.push({ nodeId: sel.id, name: sel.name, contentSignature: sha256(frameLines.join("\n")), textStrings: Object.keys(_snapTexts).length > 0 ? __spreadValues({}, _snapTexts) : void 0, tokenBindings: Object.keys(_snapTokens).length > 0 ? __spreadValues({}, _snapTokens) : void 0, nodes: snapshotNodes2(rootNj) });
      }
      const componentProperties = collectComponentProperties(jsonRootFrames);
      const readBlockInstance = async (placedId) => {
        const at = blockNodeId(placedId);
        if (!at) return null;
        const found = await figma.getNodeByIdAsync(at);
        if (!found || found.type !== "INSTANCE") return null;
        const main = await found.getMainComponentAsync();
        if (!main) return null;
        const props = {};
        for (const [key, prop] of Object.entries(found.componentProperties)) props[key.replace(/#\d+:\d+$/, "")] = prop.value;
        return { sourceId: main.parent && main.parent.type === "COMPONENT_SET" ? main.parent.id : main.id, props };
      };
      const placedInstances = await collectPlacedInstances(jsonRootFrames, readBlockInstance);
      const KNOWN_STATES = /* @__PURE__ */ new Set([
        "landing",
        "scrolled",
        "scrolled up",
        "scrolled down",
        "end",
        "hovered",
        "hover",
        "pressed",
        "active",
        "focused",
        "focus",
        "default",
        "open",
        "closed",
        "loading",
        "empty",
        "error",
        "disabled",
        "expanded",
        "collapsed",
        "selected"
      ]);
      const DEVICE_MAP = { "m": "Mobile", "d": "Desktop", "t": "Tablet" };
      async function buildDesignSummary(sel) {
        const lines2 = [];
        if (sel.length < 1) return lines2;
        const parsed = [];
        for (const node of sel) {
          const p = parseFrameName2(node.name);
          const w = "width" in node ? Math.round(node.width) : 0;
          const h = "height" in node ? Math.round(node.height) : 0;
          const dimStr = (await getDimensionsInfo(node)).trim();
          parsed.push({ node, device: p.device, view: p.view, states: p.states, width: w, height: h, dimStr });
        }
        const viewGroups = /* @__PURE__ */ new Map();
        for (const pf of parsed) {
          if (!viewGroups.has(pf.view)) viewGroups.set(pf.view, []);
          viewGroups.get(pf.view).push(pf);
        }
        lines2.push("---");
        lines2.push("");
        lines2.push("## Design Summary");
        lines2.push("");
        lines2.push(...componentPropertyBriefLines(componentProperties));
        lines2.push(...placedInstanceBriefLines(placedInstances));
        const hasGroups = [...viewGroups.values()].some((g) => g.length > 1) || parsed.some((p) => p.device);
        if (hasGroups && parsed.length > 1) {
          lines2.push("### Frame Groups");
          lines2.push("");
          for (const [view, frames] of viewGroups) {
            const byDevice = /* @__PURE__ */ new Map();
            for (const f of frames) {
              const dev = f.device || "General";
              if (!byDevice.has(dev)) byDevice.set(dev, []);
              byDevice.get(dev).push(f);
            }
            for (const [device, devFrames] of byDevice) {
              const label = device !== "General" ? device + " \u2014 " + view : view;
              lines2.push("**" + label + "** (" + devFrames.length + " frame" + (devFrames.length > 1 ? "s" : "") + ", " + devFrames[0].dimStr + ")");
              const fullPageFrames = devFrames.filter((f) => f.height > 1200);
              const viewportFrames = devFrames.filter((f) => f.height <= 1200);
              if (fullPageFrames.length > 0 && viewportFrames.length > 0) {
                for (const fp of fullPageFrames) {
                  lines2.push("- **Full page:** " + fp.node.name + " (" + fp.dimStr + ") \u2014 scrollable content");
                }
                lines2.push("- **Viewport states** (" + viewportFrames[0].dimStr + "):");
                for (const vf of viewportFrames) {
                  const stateLabel = vf.states.length > 0 ? vf.states.join(" \u2192 ") : vf.node.name;
                  lines2.push("  - " + stateLabel);
                }
              } else if (devFrames.length > 1 && devFrames.every((f) => f.states.length > 0)) {
                for (const f of devFrames) {
                  lines2.push("- **" + f.states.join(" \u2192 ") + ":** " + f.node.name + " (" + f.dimStr + ")");
                }
              } else {
                for (const f of devFrames) {
                  lines2.push("- " + f.node.name + " (" + f.dimStr + ")");
                }
              }
              lines2.push("");
            }
          }
        }
        const viewDevices = /* @__PURE__ */ new Map();
        for (const pf of parsed) {
          if (!pf.device) continue;
          if (!viewDevices.has(pf.view)) viewDevices.set(pf.view, /* @__PURE__ */ new Map());
          const devMap = viewDevices.get(pf.view);
          if (!devMap.has(pf.device)) devMap.set(pf.device, pf.dimStr);
        }
        const multiDeviceViews = [...viewDevices.entries()].filter(([_, devs]) => devs.size > 1);
        if (multiDeviceViews.length > 0) {
          lines2.push("### Responsive Variants");
          lines2.push("");
          for (const [view, devs] of multiDeviceViews) {
            const pairs = [...devs.entries()].map(([d, dim]) => d + " (" + dim + ")");
            lines2.push("- **" + view + ":** " + pairs.join(" \u2194 "));
          }
          lines2.push("");
        }
        const mainFrame = [...parsed].sort((a, b) => b.height - a.height)[0];
        if (mainFrame && "children" in mainFrame.node) {
          const children = designChildren(mainFrame.node);
          if (children.length > 0) {
            let sortOutlineChildren2 = function(nodes) {
              const sorted = [...nodes];
              sorted.sort((a, b) => {
                const aAbs = isAbsolute2(a) ? 0 : 1;
                const bAbs = isAbsolute2(b) ? 0 : 1;
                return aAbs - bAbs;
              });
              return sorted;
            }, outlineChild2 = function(child, indent) {
              const texts = extractSectionContent2(child);
              const imgCount = countImages2(child);
              const parts = [];
              if (texts.length > 0) parts.push(texts.join(", "));
              if (imgCount > 0) parts.push(imgCount + " image" + (imgCount > 1 ? "s" : ""));
              const pad = "  ".repeat(indent);
              if (parts.length > 0) {
                lines2.push(pad + "- **" + child.name + ":** " + parts.join(" \xB7 "));
              } else {
                lines2.push(pad + "- **" + child.name + "**");
              }
              if ("children" in child && indent === 0) {
                const subChildren = designChildren(child);
                if (subChildren.length > 2) {
                  const sortedSub = sortOutlineChildren2(subChildren);
                  for (const sub of sortedSub) {
                    outlineChild2(sub, indent + 1);
                  }
                }
              }
            };
            var sortOutlineChildren = sortOutlineChildren2, outlineChild = outlineChild2;
            lines2.push("### Content Outline");
            lines2.push("_From " + mainFrame.node.name + ":_");
            lines2.push("");
            const sortedChildren = sortOutlineChildren2(children);
            for (const child of sortedChildren) {
              outlineChild2(child, 0);
            }
            lines2.push("");
          }
        }
        if (mainFrame && "children" in mainFrame.node) {
          const children = designChildren(mainFrame.node);
          const sigMap = /* @__PURE__ */ new Map();
          for (const child of children) {
            if (designChildren(child).length === 0) continue;
            const sig = getStructureSignature2(child, 0);
            if (!sigMap.has(sig)) sigMap.set(sig, []);
            sigMap.get(sig).push(child);
          }
          const patterns = [];
          for (const [_sig, nodes] of sigMap) {
            if (nodes.length >= 2) {
              const prefix = findCommonPrefix2(nodes.map((n) => n.name));
              patterns.push({
                count: nodes.length,
                label: prefix || nodes[0].name,
                names: nodes.map((n) => n.name)
              });
            }
          }
          if (patterns.length > 0) {
            lines2.push("### Repeated Patterns");
            lines2.push("");
            for (const p of patterns) {
              lines2.push("- " + p.count + "\xD7 **" + p.label + "** pattern (" + p.names.join(", ") + ")");
            }
            lines2.push("");
          }
        }
        if (contrastIssues.length > 0) {
          lines2.push("### Accessibility");
          lines2.push("_" + contrastIssues.length + " contrast issue" + (contrastIssues.length === 1 ? "" : "s") + " (WCAG AA):_");
          lines2.push("");
          for (const issue of contrastIssues) {
            lines2.push("- \u26A0 **" + issue.nodeName + "** \u2014 " + issue.ratio + ":1 (needs " + issue.required + ":1) " + issue.fgHex + " on " + issue.bgHex + " at " + issue.fontSize + "px [\u2192](" + issue.link + ")");
          }
          lines2.push("");
        }
        if (spacingValues.size > 0) {
          const sorted = [...spacingValues.keys()].sort((a, b) => a - b);
          const allMul8 = sorted.every((v) => v % 8 === 0);
          const allMul4 = sorted.every((v) => v % 4 === 0);
          const baseUnit = allMul8 ? 8 : allMul4 ? 4 : 0;
          const onScale = [];
          const offScale = [];
          if (baseUnit > 0) {
            for (const v of sorted) {
              if (v % baseUnit === 0) {
                onScale.push(v);
              } else {
                const info = spacingValues.get(v);
                const nodes = [...info.nodes].slice(0, 3).join(", ");
                offScale.push({ value: v, usage: [...info.properties][0] + " in " + nodes });
              }
            }
          }
          lines2.push("### Spacing Scale");
          lines2.push("_" + sorted.length + " unique value" + (sorted.length === 1 ? "" : "s") + ":_ " + sorted.join(", "));
          if (baseUnit > 0) {
            lines2.push("- Base unit: **" + baseUnit + "px**" + (offScale.length === 0 ? " (all values on scale)" : ""));
            for (const o of offScale) {
              lines2.push("- \u26A0 Off-scale: **" + o.value + "** (" + o.usage + ")");
            }
          }
          lines2.push("");
        }
        if (prototypeFlows.length > 0) {
          lines2.push("### Prototype Flows");
          lines2.push("");
          for (const flow of prototypeFlows) {
            const dest = flow.destination ? ' \u2192 "' + flow.destination + '"' : "";
            const trans = flow.transition ? " `" + flow.transition + "`" : "";
            lines2.push("- **" + flow.sourceName + "** " + flow.trigger + " \u2192 " + flow.action + dest + trans + " [\u2192](" + flow.link + ")");
          }
          lines2.push("");
        }
        if (zIndexTokens.length > 0) {
          lines2.push("### Z-Index Scale");
          lines2.push("");
          const sorted = [...zIndexTokens].sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0));
          for (const t of sorted) {
            lines2.push("- `$" + t.name + "` = " + t.value + " \u2192 `z-index: " + t.value + "`");
          }
          lines2.push("");
        }
        if (motionTokens.length > 0) {
          lines2.push("### Motion & Transition Tokens");
          lines2.push("");
          const durations = motionTokens.filter((t) => t.kind === "duration");
          const easings = motionTokens.filter((t) => t.kind === "easing");
          const delays = motionTokens.filter((t) => t.kind === "delay");
          const others = motionTokens.filter((t) => t.kind === "other");
          if (durations.length > 0) {
            lines2.push("**Durations:**");
            for (const t of durations) {
              const numVal = Number(t.value);
              const cssVal = !isNaN(numVal) && numVal < 10 ? Math.round(numVal * 1e3) + "ms" : t.value;
              lines2.push("- `$" + t.name + "` = " + t.value + " \u2192 `" + cssVal + "`");
            }
          }
          if (easings.length > 0) {
            lines2.push("**Easings:**");
            for (const t of easings) {
              lines2.push("- `$" + t.name + "` = `" + t.value + "`");
            }
          }
          if (delays.length > 0) {
            lines2.push("**Delays:**");
            for (const t of delays) {
              const numVal = Number(t.value);
              const cssVal = !isNaN(numVal) && numVal < 10 ? Math.round(numVal * 1e3) + "ms" : t.value;
              lines2.push("- `$" + t.name + "` = " + t.value + " \u2192 `" + cssVal + "`");
            }
          }
          if (others.length > 0) {
            lines2.push("**Other:**");
            for (const t of others) {
              lines2.push("- `$" + t.name + "` = `" + t.value + "`");
            }
          }
          lines2.push("");
        }
        if (motionEntries.length > 0) {
          lines2.push("### Motion & Animations");
          lines2.push("");
          for (const entry of motionEntries) {
            let header = "#### " + entry.nodeName + " #" + entry.nodeId;
            if (entry.isClip) header += " \u{1F3AC}clip-root";
            if (entry.isClipBackedInstance) header += " \u{1F3AC}clip-instance";
            if (entry.timelineDuration !== null) header += " timeline:" + entry.timelineDuration + "s";
            if (entry.nestedTimelineOffset !== null) header += " nested-offset:" + entry.nestedTimelineOffset + "s";
            header += " [\u2192](" + entry.link + ")";
            lines2.push(header);
            lines2.push("");
            for (const style of entry.animationStyles) {
              let styleLine = "- \u{1F39E} **" + style.name + "**";
              if (style.duration !== void 0) styleLine += " " + Math.round(style.duration * 1e3) + "ms";
              if (style.timelineOffset !== void 0 && style.timelineOffset > 0) styleLine += " offset:" + rounded(style.timelineOffset) + "s";
              const propKeys = Object.keys(style.props);
              if (propKeys.length > 0) {
                styleLine += " \u2014 " + propKeys.map((k) => "`" + k + ":" + style.props[k] + "`").join(" ");
              }
              lines2.push(styleLine);
            }
            if (entry.propertyTracks.length > 0) {
              const byProp = /* @__PURE__ */ new Map();
              for (const t of entry.propertyTracks) {
                if (!byProp.has(t.property)) byProp.set(t.property, []);
                byProp.get(t.property).push(t);
              }
              for (const [prop, tracks] of byProp) {
                for (const track of tracks) {
                  const opLabel = track.keyframeOperation && track.keyframeOperation !== "SET" ? " (" + track.keyframeOperation.toLowerCase() + ")" : "";
                  lines2.push("- \u23F1 **" + prop + "**" + opLabel + " \u2014 base: `" + track.baseValue + "` duration: " + track.duration + "s");
                  if (track.keyframes.length > 0) {
                    lines2.push("  | time | value | easing | css |");
                    lines2.push("  |------|-------|--------|-----|");
                    for (const kf of track.keyframes) {
                      lines2.push("  | " + kf.position + "s | `" + kf.value + "` | " + kf.easing + " | `" + kf.easingCSS + "` |");
                    }
                  }
                }
              }
            }
            for (const fst of entry.fillStrokeTracks) {
              lines2.push("- \u23F1 **" + fst.collection + "[" + fst.index + "]** \u2014 base: `" + fst.baseValue + "` duration: " + fst.duration + "s");
              if (fst.keyframes.length > 0) {
                lines2.push("  | time | value | easing | css |");
                lines2.push("  |------|-------|--------|-----|");
                for (const kf of fst.keyframes) {
                  lines2.push("  | " + kf.position + "s | `" + kf.value + "` | " + kf.easing + " | `" + kf.easingCSS + "` |");
                }
              }
            }
            for (const et of entry.effectTracks) {
              lines2.push("- \u23F1 **effects[" + et.index + "]." + et.field + "** \u2014 base: `" + et.baseValue + "` duration: " + et.duration + "s");
              if (et.keyframes.length > 0) {
                lines2.push("  | time | value | easing | css |");
                lines2.push("  |------|-------|--------|-----|");
                for (const kf of et.keyframes) {
                  lines2.push("  | " + kf.position + "s | `" + kf.value + "` | " + kf.easing + " | `" + kf.easingCSS + "` |");
                }
              }
            }
            lines2.push("");
          }
          const motionNodeIds = new Set(motionEntries.map((e) => e.nodeId));
          const flowsWithMotion = prototypeFlows.filter((f) => f.destinationId && motionNodeIds.has(f.destinationId));
          if (flowsWithMotion.length > 0) {
            lines2.push("#### Interaction \u2192 Motion Map");
            lines2.push("_Prototype flows whose destinations have motion animations:_");
            lines2.push("");
            for (const flow of flowsWithMotion) {
              const motionEntry = motionEntries.find((e) => e.nodeId === flow.destinationId);
              if (!motionEntry) continue;
              let interLine = "- **" + flow.sourceName + "** " + flow.trigger + " \u2192 " + flow.action + ' \u2192 "' + flow.destination + '"';
              if (flow.transition) interLine += " `" + flow.transition + "`";
              lines2.push(interLine);
              for (const style of motionEntry.animationStyles) {
                lines2.push("  - entry animation: **" + style.name + "**" + (style.duration !== void 0 ? " " + Math.round(style.duration * 1e3) + "ms" : ""));
              }
              for (const track of motionEntry.propertyTracks) {
                lines2.push("  - animates: **" + track.property + "** over " + track.duration + "s");
              }
            }
            lines2.push("");
          }
        }
        if (!useVariables) return lines2;
        const collectionModeMap = /* @__PURE__ */ new Map();
        for (const pf of parsed) {
          if (!("explicitVariableModes" in pf.node)) continue;
          const evModes = pf.node.explicitVariableModes;
          for (const [collId, modeId] of Object.entries(evModes)) {
            if (!collectionModeMap.has(collId)) collectionModeMap.set(collId, /* @__PURE__ */ new Map());
            const modeMap = collectionModeMap.get(collId);
            if (!modeMap.has(modeId)) modeMap.set(modeId, /* @__PURE__ */ new Set());
            modeMap.get(modeId).add(pf.node.name);
          }
        }
        const diffCollections = [];
        for (const [collId, modeMap] of collectionModeMap) {
          if (modeMap.size > 1) {
            diffCollections.push({ collId, modeIds: [...modeMap.keys()] });
          }
        }
        if (diffCollections.length > 0) {
          const diffLines = [];
          for (const { collId, modeIds } of diffCollections) {
            const coll = await getCollection(collId);
            if (!coll) continue;
            const modeNames = [];
            for (const mId of modeIds) {
              const mode = coll.modes.find((m) => m.modeId === mId);
              modeNames.push(mode ? mode.name : mId);
            }
            const varDiffs = [];
            for (const varId of coll.variableIds) {
              const variable = await figma.variables.getVariableByIdAsync(varId);
              if (!variable) continue;
              const modeValues = [];
              let allSame = true;
              let firstResolved = null;
              for (const mId of modeIds) {
                const val = variable.valuesByMode[mId];
                const resolved = await resolveValue(val);
                modeValues.push(resolved);
                if (firstResolved === null) {
                  firstResolved = resolved;
                } else if (resolved !== firstResolved) {
                  allSame = false;
                }
              }
              if (!allSame && modeValues.length > 1) {
                const valuesStr = modeValues.map((v) => v != null ? v : "?").join(" \u2192 ");
                varDiffs.push("- $" + variable.name + ": " + valuesStr);
              }
            }
            if (varDiffs.length > 0) {
              diffLines.push("**" + coll.name + "** (" + modeNames.join(" \u2192 ") + "):");
              diffLines.push(...varDiffs);
              diffLines.push("");
            }
          }
          if (diffLines.length > 0) {
            lines2.push("### Responsive Changes");
            lines2.push("_Variables that change between modes:_");
            lines2.push("");
            lines2.push(...diffLines);
          }
          if (variableIndex.size > 0) {
            const refLines = [];
            for (const { collId, modeIds } of diffCollections) {
              const coll = await getCollection(collId);
              if (!coll) continue;
              const modeNames = [];
              for (const mId of modeIds) {
                const mode = coll.modes.find((m) => m.modeId === mId);
                modeNames.push(mode ? mode.name : mId);
              }
              const usedInColl = [];
              for (const [aliasId, varInfo] of variableIndex) {
                const variable = await figma.variables.getVariableByIdAsync(aliasId);
                if (!variable || variable.variableCollectionId !== collId) continue;
                const vals = [];
                for (const mId of modeIds) {
                  const val = variable.valuesByMode[mId];
                  const resolved = await resolveValue(val);
                  vals.push(resolved != null ? resolved : "?");
                }
                usedInColl.push("- $" + varInfo.name + ": " + vals.join(" / "));
              }
              if (usedInColl.length > 0) {
                refLines.push("**" + coll.name + "** (" + modeNames.join(" / ") + "):");
                refLines.push(...usedInColl);
                refLines.push("");
              }
            }
            if (refLines.length > 0) {
              lines2.push("### Multi-Mode Reference");
              lines2.push("_All referenced variables with values per mode:_");
              lines2.push("");
              lines2.push(...refLines);
            }
          }
        }
        return lines2;
      }
      const summaryLines = await buildDesignSummary(selection);
      const screenshotTargets = collectScreenshotTargets(selection, sortSpatially2);
      const { screenshots, failures: screenshotFailures } = await exportScreenshots(screenshotTargets, uint8ToBase64);
      const fileName_ = figma.root.name || "Untitled";
      const pageName = figma.currentPage.name || "Page";
      const fileLink = "https://figma.com/design/" + fk;
      const pageLink = fileLink + "?node-id=" + figma.currentPage.id.replace(":", "-");
      const sanitize = (s) => s.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
      const selNames = selection.map((s) => sanitize(s.name)).join("-");
      const previousExportVersion = parseInt(figma.root.getPluginData("exportVersion") || "0", 10);
      const exportVersion = previousExportVersion + 1;
      figma.root.setPluginData("exportVersion", String(exportVersion));
      const artifactFileName = "design-handoff-" + sanitize(fileName_) + "-" + sanitize(pageName) + "-" + selNames;
      const downloadFileName = artifactFileName + "-" + generatedAt.replace(/\.\d+Z$/, "Z").replace(/[:.]/g, "-").replace(/T/, "-").replace(/Z$/, "");
      const fileName = artifactFileName;
      const designSystemMetadata = readDesignSystemMetadata();
      const designSystemFingerprint = await computeDesignSystemFingerprint();
      const breakpoints = await buildBreakpoints();
      const subjectNodeIds = selection.map((node) => node.id).sort();
      const subjectKey = sha256(subjectNodeIds.join("|")).slice(0, 32);
      const previousSnapshot = loadFrameSnapshot(subjectKey, subjectNodeIds);
      const frameChanges = compareFrames((_b = previousSnapshot == null ? void 0 : previousSnapshot.frames) != null ? _b : [], frameSnapshots);
      const nodeChanges = compareSnapshotNodes((_c = previousSnapshot == null ? void 0 : previousSnapshot.frames) != null ? _c : [], frameSnapshots);
      const structuredBaselineAvailable = !!(previousSnapshot == null ? void 0 : previousSnapshot.frames.every((frame) => Array.isArray(frame.nodes)));
      nodeChanges.available = structuredBaselineAvailable;
      if (structuredBaselineAvailable) frameChanges.contentChanged = [];
      else {
        nodeChanges.added = [];
        nodeChanges.removed = [];
        nodeChanges.renamed = [];
        nodeChanges.moved = [];
        nodeChanges.reordered = [];
        nodeChanges.changed = [];
      }
      const framePolicyChanges = [];
      if (previousSnapshot) {
        if (previousSnapshot.unitsPolicyVersion && previousSnapshot.unitsPolicyVersion !== UNITS_POLICY_VERSION) framePolicyChanges.push({ field: "units", before: previousSnapshot.unitsPolicyVersion, after: UNITS_POLICY_VERSION });
        if (previousSnapshot.namingPolicyVersion && previousSnapshot.namingPolicyVersion !== NAMING_POLICY_VERSION) framePolicyChanges.push({ field: "naming", before: previousSnapshot.namingPolicyVersion, after: NAMING_POLICY_VERSION });
        if (previousSnapshot.modePolicyVersion && previousSnapshot.modePolicyVersion !== MODE_POLICY_VERSION) framePolicyChanges.push({ field: "mode", before: previousSnapshot.modePolicyVersion, after: MODE_POLICY_VERSION });
        if (previousSnapshot.responsivePolicyVersion && previousSnapshot.responsivePolicyVersion !== RESPONSIVE_POLICY_VERSION) framePolicyChanges.push({ field: "responsive", before: previousSnapshot.responsivePolicyVersion, after: RESPONSIVE_POLICY_VERSION });
      }
      const categoryCount = (category) => nodeChanges.changed.filter((item) => item.category === category).length;
      const changeSummary = { added: structuredBaselineAvailable ? nodeChanges.added.length : frameChanges.added.length, removed: structuredBaselineAvailable ? nodeChanges.removed.length : frameChanges.removed.length, renamed: structuredBaselineAvailable ? nodeChanges.renamed.length : frameChanges.renamed.length, moved: nodeChanges.moved.length, reordered: nodeChanges.reordered.length, geometryChanged: categoryCount("geometry"), layoutChanged: categoryCount("layout"), bindingChanged: categoryCount("bindings"), annotationChanged: categoryCount("annotations"), descriptionChanged: categoryCount("descriptions"), textChanged: categoryCount("text"), componentChanged: categoryCount("component"), contentChanged: categoryCount("contentChanged") + frameChanges.contentChanged.length, policyChanged: framePolicyChanges.length };
      const changes = {
        baseline: { available: previousSnapshot !== null, generatedAt: (_d = previousSnapshot == null ? void 0 : previousSnapshot.generatedAt) != null ? _d : null, contentHash: (_e = previousSnapshot == null ? void 0 : previousSnapshot.contentHash) != null ? _e : null },
        frames: frameChanges,
        nodes: nodeChanges,
        policyChanges: framePolicyChanges,
        summary: changeSummary
      };
      if (!previousSnapshot) {
        changes.frames.added = [];
        changes.nodes.added = [];
        changes.summary.added = 0;
      }
      const legendParts = [
        "`\u25C6instance of` = component instance (with #nodeId of source)",
        "`props()` = component property values (`*` = overridden from default)",
        "`#id` = node ID for Plugin API",
        "`\u22B9absolute` = absolute positioned",
        "`constraints()` = pinning (when not in auto-layout)",
        "`col(S/N of M)` = grid-column: S / span N on M-col grid",
        "`row(S/N)` = grid-row: S / span N",
        "`aspect: $token (stable)` = same aspect-ratio across all breakpoints \u2192 use CSS `aspect-ratio`; `$token` references an aspect variable when available",
        "`aspect: varies ($t1\u2192$t2)` = ratio shifts across breakpoints \u2192 implement per-breakpoint dimensions",
        "`justify:X` / `align:X` = flex/grid alignment",
        "`scrollX` / `scrollY` / `scrollXY` = overflow scroll direction",
        "`text-align:X` = text-align \xB7 `case:X` = text-transform \xB7 `decoration:X` = text-decoration",
        "`decoration:X(style:\u2026 thickness:\u2026 offset:\u2026 skipInk:\u2026 color:\u2026)` = full underline/strikethrough config \u2014 thickness/offset percentages are of font size (10% \u2192 0.1em); percentages are the operator-authored contract, not token-bound",
        "`truncate(N lines)` = text-overflow: ellipsis with max lines",
        "`link(url)` = hyperlink destination",
        "`\u{1F3AD}mask(type)` = clipping mask (clip-path / alpha-mask / luminance-mask)",
        "`\u26A0mixed-styles` = text node with mixed inline formatting (needs `<span>` sub-ranges)",
        "`\u{1F441}hidden` = not visible",
        "`\u{1F5BC}` = image fill (with scaleMode)",
        "`\u{1F3AC}` = video fill",
        "`\u{1F4DD}` = annotation",
        ...measurementCount > 0 ? ["`\u{1F4CF}` = measurement (to the end node, its sides, offset and note)"] : [],
        "`spacer(edge:start|edge:end|edge:both|mid)` = Spacer position among visible siblings",
        "`\u{1F39E}` = animation style",
        "`\u23F1` = keyframe track",
        "`[\u2192]` = node link",
        "`semantic(<tag>)` = authored HTML element (designer wrote `semantic(<tag>)` in description) \xB7 `~semantic(<tag>)` = inferred HTML element (from naming, structure, or interactions)",
        "`\u26A0semantic-invalid(reason)` = authored directive with invalid nesting \xB7 `~semantic-rejected(<tag>; reason)` = rejected inference; do not use that tag",
        "`states(:hover, :focus, \u2026)` = CSS pseudo-class states available as component variants",
        "`interactive(click, hover)` = node has prototype interactions \u2192 needs interactive HTML element",
        "`position(sticky)` / `position(fixed)` = positioning hint from description",
        "`@container` = container query hint from description",
        "`a11y(\u2026)` = accessibility attribute from description (aria-*, role)",
        '`desc("\u2026")` = designer description note'
      ];
      if (useVariables) {
        legendParts.unshift("`$name` = variable", "`\u26A0raw value` = unbound raw value", "`\u26A0 placeholder` = placeholder copy", "`\u2020` = table note (token-swap, variant-only, row-wrap)");
      }
      const hasSpecsOrBuiltReference = specEntries.length + builtReferenceEntries.length > 0;
      const schemaVersion = placedInstances.rows.length > 0 ? HANDOFF_SCHEMA_VERSION_WITH_PLACED_INSTANCES : componentProperties.length > 0 ? HANDOFF_SCHEMA_VERSION_WITH_COMPONENT_PROPERTIES : measurementCount > 0 ? HANDOFF_SCHEMA_VERSION_WITH_MEASUREMENTS : media.length > 0 ? HANDOFF_SCHEMA_VERSION_WITH_MEDIA : hasSpecsOrBuiltReference ? HANDOFF_SCHEMA_VERSION_WITH_SPECS : HANDOFF_SCHEMA_VERSION;
      const schemaNote = "Schema v13 additive fields: dimensions.minWidth/minWidthToken/maxWidth/maxWidthToken/minHeight/minHeightToken/maxHeight/maxHeightToken (min/max size variable bindings)." + (hasSpecsOrBuiltReference ? ' Schema v14 additive fields: specs[] ({ id, name, markdown | null, markdownUnavailable? }, from figma.spec.getContent; markdownUnavailable is "api-absent" or "error: <message>" when markdown is null) and builtReference[] ({ id, name, type }, nodes outside the known design node types, e.g. code layers).' : "") + (media.length > 0 ? " Schema v15 additive fields: media[] ({ nodeId, layerName, nodePath, kind, hash, scaleMode, imageTransform?, scalingFactor?, rotation?, renderedSize }, one per visible image or video fill; no file bytes, no alt text)." : "") + (measurementCount > 0 ? " Schema v16 additive fields: layerTree[].measurements[] ({ id, start: { nodeId, side }, end: { nodeId, name, side }, offset, freeText | null }, Dev Mode measurements listed on the node they start from)." : "") + (componentProperties.length > 0 ? " Schema v17 additive fields: componentProperties[] ({ key, owner, ownerPath, nodeId, property, type, value, componentDefault, options?, source: own | exposed, buildClass: { proposed, basis }, cms: { proposed, basis }, open }, every property the Figma properties panel shows, nested exposed instances included) and, on each instance, component.exposed, component.exposedInstances[] and component.props[].default/options." : "") + (placedInstances.rows.length > 0 ? " Schema v18 additive fields: placedInstances[] ({ key, instancePath, nodeId, placementId, component, property, type, value, blockValue, blockKnown, swappedHere, componentDefault, options?, source: own | exposed | nested, changedHere }, every setting of every instance placed outside a component definition, compared with what the component ships at the same place) and placements[] ({ nodeId, name, component, changed, unknown }, one per outermost placed instance)." : "");
      const frontMatter = ["---"];
      frontMatter.push("schema: design-handoff");
      frontMatter.push("schemaVersion: " + schemaVersion);
      frontMatter.push("contract: layer-brief/1");
      frontMatter.push("lane: selection/design");
      frontMatter.push('generatedAt: "' + generatedAt + '"');
      frontMatter.push("exportVersion: " + exportVersion);
      frontMatter.push('documentName: "' + fileName_.replace(/"/g, '\\"') + '"');
      frontMatter.push('pageName: "' + pageName.replace(/"/g, '\\"') + '"');
      frontMatter.push("figma:");
      frontMatter.push("  pageCount: " + figma.root.children.length);
      frontMatter.push("policies:");
      frontMatter.push("  fingerprint: " + FINGERPRINT_POLICY_VERSION);
      frontMatter.push("  naming: " + NAMING_POLICY_VERSION);
      frontMatter.push("  units: " + UNITS_POLICY_VERSION);
      frontMatter.push("  mode: " + MODE_POLICY_VERSION);
      frontMatter.push("  responsive: " + RESPONSIVE_POLICY_VERSION);
      frontMatter.push("  typeRamp: " + TYPE_RAMP_POLICY_VERSION);
      frontMatter.push("  contentHash: " + contentHashPolicy.version);
      frontMatter.push("fingerprint:");
      frontMatter.push('  designSystemStateHash: "' + designSystemFingerprint.designSystemStateHash + '"');
      if (designSystemMetadata) {
        frontMatter.push("companion:");
        frontMatter.push('  artifactFilename: "' + designSystemMetadata.artifactFilename + '"');
        frontMatter.push('  schema: "' + designSystemMetadata.schema + '"');
        frontMatter.push("  schemaVersion: " + designSystemMetadata.schemaVersion);
        frontMatter.push('  contentHash: "' + designSystemMetadata.contentHash + '"');
        frontMatter.push('  designSystemStateHash: "' + designSystemMetadata.designSystemStateHash + '"');
        frontMatter.push("  stale: " + (designSystemMetadata.designSystemStateHash !== designSystemFingerprint.designSystemStateHash ? "true" : "false"));
      }
      if (breakpoints.entries.length) {
        frontMatter.push("breakpoints:");
        for (const bp of breakpoints.entries.filter((item) => item.isTheme === false)) {
          frontMatter.push("  - family: " + String(bp.family));
          frontMatter.push("    layoutVariant: " + String(bp.layoutVariant));
          frontMatter.push("    widthPx: " + String(bp.widthPx));
        }
      }
      frontMatter.push("selectedNodes:");
      for (const sel of selection) {
        frontMatter.push('  - id: "' + sel.id + '"');
        frontMatter.push('    name: "' + sel.name.replace(/"/g, '\\"') + '"');
      }
      frontMatter.push("---");
      const lines = [
        ...frontMatter,
        "",
        "## Design handoff",
        "",
        "**Artifact:** `design-handoff` schema v" + schemaVersion + " \xB7 compatibility `layer-brief/1` \xB7 lane `selection/design` \xB7 filename `" + fileName + ".md`",
        "",
        "**Fingerprint:** current design-system state `" + designSystemFingerprint.designSystemStateHash + "` \xB7 SHA-256 policy v" + FINGERPRINT_POLICY_VERSION + " \xB7 naming v" + NAMING_POLICY_VERSION + " \xB7 units v" + UNITS_POLICY_VERSION + " \xB7 mode v" + MODE_POLICY_VERSION + " \xB7 responsive v" + RESPONSIVE_POLICY_VERSION,
        "",
        "**File:** [" + fileName_ + "](" + fileLink + ") \xB7 " + figma.root.children.length + " pages \xB7 **Page:** [" + pageName + "](" + pageLink + ")",
        "",
        "_Generated: " + timestamp + "_",
        "",
        "**Legend:** " + legendParts.join(" \xB7 "),
        "",
        "**How to use this brief:**",
        "1. **Screenshots are visual ground truth** \u2014 match them before consulting the layer tree",
        "2. **Understand frame groups** \u2014 full-page frames contain the complete design; viewport-state frames show scroll positions for reference only",
        "3. **Use components, don't rebuild them** \u2014 instantiate from the component index by name with the right props"
      ];
      if (tokenValidationFindings.length > 0) lines.push("**Warning:** " + tokenValidationFindings.length + " token binding validation finding(s); see `validation.findings` in JSON.", "");
      if (useVariables) {
        lines.push("4. **Follow variable bindings** \u2014 use `$token` values, never hardcode a matching raw value; `\u26A0raw` flags values that should be bound; `\u26A0 placeholder` flags placeholder copy");
      }
      const nextRule = useVariables ? 5 : 4;
      lines.push(
        nextRule + ". **Recreate top-down** \u2014 frame \u2192 auto-layout sections \u2192 component instances \u2192 details",
        nextRule + 1 + ". **Ignore** \u2014 viewport state frames (reference only), `\u{1F441}hidden` layers, computed fill/hug dimensions",
        nextRule + 2 + ". **Cite by node ID** \u2014 use `#id` references (stable across exports), not line numbers (which drift)",
        nextRule + 3 + ". **Responsive implementation** \u2014 pixel dimensions are reference only; implement using grid placement (`col(start/span of total)`), flex/fill sizing, and aspect ratios. When the grid table Notes column shows `aspect: R (stable)`, use `aspect-ratio: R` in CSS and let height be intrinsic. When it shows `aspect: varies`, set explicit dimensions per breakpoint instead" + (useVariables ? ". The Variable Tokens section shows how values change across modes" : ""),
        nextRule + 4 + ". **Semantic HTML** \u2014 `semantic(<tag>)` is an authored directive (designer-specified in description); `~semantic(<tag>)` is an inferred hint (from naming or structure \u2014 treat as guidance, not requirement). When `~semantic(<ul>)` is inferred, its children carry `~semantic(<li>)`. Use `interactive()` to identify elements that need event handling; use `states()` to implement CSS pseudo-class variants",
        nextRule + 5 + ". **Accessibility** \u2014 honour `a11y()` attributes from designer descriptions; use `semantic()` and `~semantic()` tags for correct ARIA roles; interactive elements without `semantic(<button>)` or `semantic(<a>)` still need `role` and keyboard handling",
        nextRule + 6 + ". **Description conventions** \u2014 `position(sticky/fixed)` and `@container` hints come from designer descriptions and should be implemented directly; `desc()` is a designer note for build context",
        ""
      );
      lines.push("**Design system handoff:**");
      if (designSystemMetadata) {
        const counts = designSystemMetadata.counts;
        const matches = designSystemMetadata.designSystemStateHash === designSystemFingerprint.designSystemStateHash;
        lines.push("- Last-known companion `" + designSystemMetadata.artifactFilename + "` \xB7 `" + designSystemMetadata.schema + "` v" + designSystemMetadata.schemaVersion + " \xB7 content `" + designSystemMetadata.contentHash + "` \xB7 state `" + designSystemMetadata.designSystemStateHash + "`");
        lines.push("- Policies: fingerprint v" + designSystemMetadata.fingerprintPolicyVersion + " \xB7 naming v" + designSystemMetadata.namingPolicyVersion + " \xB7 units v" + ((_f = designSystemMetadata.unitsPolicyVersion) != null ? _f : "unavailable") + " \xB7 mode v" + designSystemMetadata.modePolicyVersion + " \xB7 " + counts.collections + " collections \xB7 " + counts.variables + " variables \xB7 " + counts.styles + " styles");
        lines.push("- Generated: " + designSystemMetadata.generatedAt + " \xB7 independent state hash " + (matches ? "\u2713 matches" : "**\u26A0 companion stale** \u2014 design system has changed since the companion was generated") + ".");
        lines.push("- Hash references identify the last-known companion only; they do not claim simultaneous export.");
      } else {
        lines.push("- No last-known companion metadata found. Generate a Design system handoff to provide variables, modes, aliases, styles, diagnostics, and usage context.");
        lines.push("- Independent current state hash: `" + designSystemFingerprint.designSystemStateHash + "` (fingerprint policy v" + FINGERPRINT_POLICY_VERSION + ").");
      }
      lines.push("");
      if (breakpoints.entries.length) {
        const responsiveBreakpoints = breakpoints.entries.filter((item) => item.isTheme === false);
        if (responsiveBreakpoints.length) lines.push("**Breakpoints:** " + responsiveBreakpoints.map((item) => String(item.family) + "/" + String(item.layoutVariant) + "=" + String(item.widthPx) + "px").join(" \xB7 "), "");
        const themes = breakpoints.entries.filter((item) => item.isTheme === true);
        if (themes.length) lines.push("**Themes:** " + themes.map((item) => String(item.theme) + " (`" + String(item.modeId) + "`)").join(" \xB7 "), "");
      }
      let bsNum = 1;
      lines.push("**Build standards:**");
      lines.push(bsNum++ + ". **Repeated property combinations become a class** \u2014 when the same combination of properties appears on more than one node, implement it as one named class/utility applied by name, never re-declared per surface or inlined. Inline `style=` only for truly per-instance computed values. Name the role (`.blend-ink`), not the properties.");
      lines.push(bsNum++ + ". **Semantic structure** \u2014 use elements that describe what content *is*, not how it looks. Navigation is `<nav>`, a list of items is `<ul>`/`<ol>`, a page region is a landmark (`<header>`, `<main>`, `<footer>`, `<aside>`). Heading levels follow document outline, not visual size.");
      if (useVariables) {
        lines.push(bsNum++ + ". **Token-first values** \u2014 every `$token` in this brief must resolve to a variable/token in code (CSS custom property, Tailwind theme value, or equivalent), never a hardcoded literal that happens to match. If the design says `$spacing/lg`, code says `var(--spacing-lg)` or the framework equivalent \u2014 not `24px`.");
      }
      lines.push(bsNum++ + ". **Component boundaries match the design** \u2014 if this brief shows a `\u25C6instance of`, it is a component in code with the same name, same props, same boundary. Do not flatten instances into inline markup or split one instance across multiple components.");
      lines.push(bsNum++ + ". **Grid frames are CSS Grid containers** \u2014 a `[Grid]` frame is a CSS `display: grid` container in code; children are placed by `grid-column: start / span N`, never by widths computed from column maths. `col(S/N of M)` maps to `grid-column: S / span N` on an M-column grid. When `row()` is present, also set `grid-row`.");
      lines.push("");
      const totalChanges = Object.values(changes.summary).reduce((sum, value) => sum + value, 0);
      if (changes.baseline.available) {
        lines.push("**Changelog** _(since " + ((_g = changes.baseline.generatedAt) != null ? _g : "unknown") + "):_");
        if (!changes.nodes.available) lines.push("- Structured per-node categories are unavailable for this legacy baseline; this migration uses frame-level comparison.");
        if (totalChanges === 0) {
          lines.push("- No changes detected.");
        } else {
          if (changes.nodes.added.length > 0) for (const item of changes.nodes.added) lines.push("- **Structure / added:** " + item.name + " #" + item.nodeId);
          if (changes.nodes.removed.length > 0) for (const item of changes.nodes.removed) lines.push("- **Structure / removed:** " + item.name + " #" + item.nodeId);
          if (changes.nodes.renamed.length > 0) for (const item of changes.nodes.renamed) lines.push("- **Structure / renamed:** " + item.previousName + " -> " + item.name + " #" + item.nodeId);
          if (changes.nodes.moved.length > 0) for (const item of changes.nodes.moved) lines.push("- **Structure / moved:** " + item.name + " #" + item.nodeId + " from " + (item.beforeParentId || "root") + " to " + (item.afterParentId || "root"));
          if (changes.nodes.reordered.length > 0) for (const item of changes.nodes.reordered) lines.push("- **Structure / reordered:** " + item.name + " #" + item.nodeId + " from " + item.beforeIndex + " to " + item.afterIndex);
          for (const item of changes.nodes.changed) lines.push("- **" + (item.category === "contentChanged" ? "Content changed" : item.category.charAt(0).toUpperCase() + item.category.slice(1) + " changed") + ":** " + item.name + " #" + item.nodeId + " (`" + item.before.slice(0, 120) + "` -> `" + item.after.slice(0, 120) + "`)");
          if (changes.frames.contentChanged.length > 0) {
            for (const item of changes.frames.contentChanged) {
              const rec = item;
              const textDiffs = rec.textDiffs;
              const tokenDiffs = rec.tokenDiffs;
              const hasDiffs = textDiffs && textDiffs.length > 0 || tokenDiffs && tokenDiffs.length > 0;
              if (!hasDiffs) {
                lines.push("- **" + item.name + "** #" + item.nodeId + " \u2014 content changed");
              } else {
                lines.push("- **" + item.name + "** #" + item.nodeId + " \u2014 content changed:");
                if (textDiffs && textDiffs.length > 0) {
                  for (const td of textDiffs.slice(0, 5)) lines.push("  - \u{1F4DD} " + td);
                  if (textDiffs.length > 5) lines.push("  - \u2026 and " + (textDiffs.length - 5) + " more text changes");
                }
                if (tokenDiffs && tokenDiffs.length > 0) {
                  for (const td of tokenDiffs.slice(0, 5)) lines.push("  - \u{1F517} " + td);
                  if (tokenDiffs.length > 5) lines.push("  - \u2026 and " + (tokenDiffs.length - 5) + " more token changes");
                }
              }
            }
          }
          if (changes.frames.added.length > 0) {
            for (const item of changes.frames.added) lines.push("- **" + item.name + "** #" + item.nodeId + " \u2014 new frame (not in previous export)");
          }
          if (changes.frames.removed.length > 0) {
            for (const item of changes.frames.removed) lines.push("- **" + item.name + "** #" + item.nodeId + " \u2014 removed (was in previous export)");
          }
          if (changes.frames.renamed.length > 0) {
            for (const item of changes.frames.renamed) lines.push("- **" + item.name + "** #" + item.nodeId + ' \u2014 renamed from "' + ((_h = item.previousName) != null ? _h : "") + '"');
          }
          if (changes.policyChanges.length > 0) {
            for (const pc of changes.policyChanges) lines.push("- Policy **" + pc.field + "** changed: v" + pc.before + " \u2192 v" + pc.after);
          }
        }
        lines.push("");
      } else {
        lines.push("**Changelog:** _No prior export for this subject._");
        lines.push("");
      }
      if (allAnnotations.length > 0) {
        lines.push("**Development notes:**");
        for (const ann of allAnnotations) {
          const catStr = ann.category ? " (" + ann.category + ")" : "";
          lines.push("- **" + ann.nodeName + "**" + catStr + ": " + ann.label + " [\u2192](" + ann.link + ")");
        }
        lines.push("");
      }
      if (screenshots.length > 0) {
        lines.push("**Screenshots (" + screenshots.length + "):**");
        lines.push("");
        for (const ss of screenshots) {
          lines.push("![" + ss.name + (ss.scale < 1 ? " (exported at " + ss.scale + "x \u2014 too large at 1x)" : "") + "](data:image/png;base64," + ss.base64 + ")");
          lines.push("");
        }
      }
      if (screenshotFailures.length > 0) {
        lines.push("**Screenshots not exported (" + screenshotFailures.length + "):**");
        for (const f of screenshotFailures) {
          lines.push("- " + f.name + " (" + f.nodeId + "): " + f.reason);
        }
        lines.push("");
      }
      if (summaryLines.length > 0) {
        lines.push(...summaryLines);
      }
      if (componentIndex.size > 0) {
        const sorted = [...componentIndex.values()].sort((a, b) => b.count - a.count);
        lines.push("**Components used (" + sorted.length + "):**");
        for (const comp of sorted) {
          const plural = comp.count === 1 ? "instance" : "instances";
          let perFrameStr = "";
          if (comp.perFrame.size > 0) {
            const frameParts = [];
            for (const [frameName, count] of comp.perFrame) {
              frameParts.push(frameName + ": " + count);
            }
            perFrameStr = " (" + frameParts.join(", ") + ")";
          }
          lines.push("- [" + comp.label + "](" + comp.link + ") #" + comp.id + " \u2014 " + comp.count + " " + plural + perFrameStr);
        }
        lines.push("");
      }
      if (typographyIndex.size > 0) {
        const sortedTypo = [...typographyIndex.values()].sort((a, b) => {
          var _a2, _b2, _c2, _d2;
          const roleOrder = { display: 0, heading: 1, subheading: 2, body: 3, caption: 4 };
          const ro = ((_a2 = roleOrder[a.role]) != null ? _a2 : 5) - ((_b2 = roleOrder[b.role]) != null ? _b2 : 5);
          if (ro !== 0) return ro;
          return ((_c2 = b.size) != null ? _c2 : -1) - ((_d2 = a.size) != null ? _d2 : -1);
        });
        lines.push("**Typography (" + sortedTypo.length + " unique style" + (sortedTypo.length === 1 ? "" : "s") + "):**");
        for (const t of sortedTypo) {
          const lsNote = t.letterSpacing !== "0" ? " ls:" + t.letterSpacing : "";
          const m = t.metadata;
          const fsRem = (_i = m.fontSize) == null ? void 0 : _i.rem;
          const lhRatio = (_j = m.lineHeight) == null ? void 0 : _j.normalizedFraction;
          const lsEm = (_k = m.letterSpacing) == null ? void 0 : _k.em;
          const cssHint = " \u2192 CSS: " + (fsRem ? fsRem + "rem" : ((_l = t.size) != null ? _l : "mixed") + "px") + "/" + (lhRatio != null ? lhRatio : t.lineHeight) + (lsEm ? " ls:" + lsEm + "em" : "");
          lines.push("- **" + t.role + "** \u2014 " + t.family + " " + t.style + " " + ((_m = t.size) != null ? _m : "mixed") + "/" + t.lineHeight + lsNote + cssHint + " (" + t.count + "\xD7)");
          lines.push("  build `" + JSON.stringify(t.metadata) + "`");
        }
        lines.push("");
      }
      if (useVariables && variableIndex.size > 0) {
        const sortedVars = [...variableIndex.values()].sort((a, b) => b.count - a.count);
        lines.push("**Variable tokens (" + sortedVars.length + " unique):**");
        lines.push("_Naming v" + NAMING_POLICY_VERSION + " preserves manual syntax and existing collection/core rules. Units v" + UNITS_POLICY_VERSION + " infers opacity/percentage scale across terminal mode values and inherits alias units. Responsive v" + RESPONSIVE_POLICY_VERSION + " treats layout gap modes as unchanged samples._");
        for (const v of sortedVars) {
          const resolved = await resolveVarValues(v.aliasId);
          const variable = await figma.variables.getVariableByIdAsync(v.aliasId);
          if (!variable) {
            lines.push("- $" + v.name + (resolved ? " " + resolved : ""));
            continue;
          }
          const collection = await getCollection(variable.variableCollectionId);
          const codeSyntax = deriveCodeSyntax(variable.name, (_n = collection == null ? void 0 : collection.name) != null ? _n : "", __spreadValues({}, variable.codeSyntax));
          const terminals = collection ? await Promise.all(collection.modes.map((mode) => terminalValue(variable.valuesByMode[mode.modeId]))) : [];
          const scale = collection ? await cohortScaleFor(variable, collection) : inferScale([]);
          const terminal = (_p = (_o = terminals.find((item) => item.variable)) == null ? void 0 : _o.variable) != null ? _p : null;
          const terminalCollection = (_r = (_q = terminals.find((item) => item.collection)) == null ? void 0 : _q.collection) != null ? _r : null;
          const inheritedFrom = terminal && terminalCollection ? { variableId: terminal.id, variableKey: terminal.key, variableName: terminal.name, collectionId: terminalCollection.id, collectionKey: terminalCollection.key, collectionName: terminalCollection.name, resolutionStatus: (_t = (_s = terminals.find((item) => item.variable)) == null ? void 0 : _s.status) != null ? _t : "resolved" } : void 0;
          const unitHint = inferUnitHint((_u = terminal == null ? void 0 : terminal.resolvedType) != null ? _u : variable.resolvedType, (_v = terminal == null ? void 0 : terminal.scopes) != null ? _v : variable.scopes, terminal ? terminal.name + "/" + ((_w = terminalCollection == null ? void 0 : terminalCollection.name) != null ? _w : "") : variable.name, void 0, void 0, scale, inheritedFrom);
          const scopeText = variable.scopes.length > 0 ? variable.scopes.join(", ") : "ALL_SCOPES";
          const unitText = unitHint.buildUnit === null ? "build unit unresolved" : "stored " + ((_x = unitHint.storedUnit) != null ? _x : "n/a") + " / source " + ((_y = unitHint.sourceUnit) != null ? _y : "n/a") + " / build " + unitHint.buildUnit + " via " + unitHint.conversionStrategy + (unitHint.rootFontSizePx ? " (root " + unitHint.rootFontSizePx + "px)" : "") + " (" + unitHint.confidence + ")";
          const modeBuilds = [];
          if (collection) for (const mode of collection.modes) modeBuilds.push({ modeId: mode.modeId, modeName: mode.name, build: await buildModeValue(variable.valuesByMode[mode.modeId], variable, collection, mode.modeId, scale, inheritedFrom) });
          const descText = variable.description ? " \xB7 \u{1F4DD} " + variable.description.replace(/\n/g, " ").trim() : "";
          const cssQuick = modeBuilds.map((mb) => {
            const b = mb.build;
            if (!b) return String(mb.modeName) + "=?";
            const css = b.css;
            const literal = b.literal;
            return String(mb.modeName) + "=" + (css || literal || "?");
          }).join(" \xB7 ");
          lines.push("- $" + v.name + " \u2192 CSS `" + codeSyntax.WEB.value + "` \xB7 " + cssQuick);
          lines.push("  scopes " + scopeText + " \xB7 " + unitText + (inheritedFrom ? " \xB7 alias\u2192`" + inheritedFrom.variableName + "`" : "") + descText);
          if (modeBuilds.length > 0) lines.push("  modes `" + JSON.stringify(modeBuilds) + "`");
          if (resolved) lines.push("  " + resolved);
          const isDimensional = variable.resolvedType === "FLOAT" && (variable.scopes.some((s) => ["GAP", "WIDTH_HEIGHT", "FONT_SIZE", "LINE_HEIGHT", "LETTER_SPACING", "CORNER_RADIUS"].includes(s)) || /gap|grid|spacing|padding|margin|size|font|radius|device|viewport/i.test(variable.name));
          const modeValues = collection ? collection.modes.map((_, idx) => {
            var _a2;
            return (_a2 = terminals[idx]) == null ? void 0 : _a2.value;
          }) : [];
          const distinctValues = new Set(modeValues.filter((v2) => typeof v2 === "number"));
          const valuesDiffer = distinctValues.size > 1;
          if (isDimensional && valuesDiffer && collection && collection.modes.length > 1) {
            let deviceWidth = null;
            let deviceHeight = null;
            for (const id of collection.variableIds) {
              const candidate = await figma.variables.getVariableByIdAsync(id);
              if (!candidate) continue;
              const cWords = words(candidate.name);
              if (cWords.slice(-2).join("/") === "device/width") {
                deviceWidth = candidate;
              } else if ((cWords.includes("device") || cWords.includes("screen")) && cWords.includes("height") && cWords.includes("full")) {
                deviceHeight = candidate;
              }
            }
            if (deviceWidth || deviceHeight) {
              const heightRefPrefix = deviceHeight ? deviceHeight.name.split("/").slice(0, -1).join("/") : null;
              const varGroupPrefix = variable.name.split("/").slice(0, -1).join("/");
              const descVp = parseViewportDescription(variable.description);
              const isViewportEligible = deviceWidth !== null && variable.name === deviceWidth.name || heightRefPrefix !== null && varGroupPrefix === heightRefPrefix || descVp !== null;
              const widthTerminals = deviceWidth ? await Promise.all(collection.modes.map((mode) => terminalValue(deviceWidth.valuesByMode[mode.modeId]))) : [];
              const heightTerminals = deviceHeight ? await Promise.all(collection.modes.map((mode) => terminalValue(deviceHeight.valuesByMode[mode.modeId]))) : [];
              const samples = collection.modes.map((mode, index) => {
                var _a2, _b2, _c2, _d2;
                const parts = words(mode.name);
                const family = ["sm", "md", "lg", "xl"].includes((_a2 = parts[0]) != null ? _a2 : "") ? parts[0] : null;
                const normalized = parts.join("-");
                const variant = normalized.includes("sidebar-main-flush") ? "sidebar-main-flush" : normalized.includes("sidebar-main") ? "sidebar-main" : normalized.includes("flush") ? "flush" : "default";
                const raw = (_b2 = terminals[index]) == null ? void 0 : _b2.value;
                const width = (_c2 = widthTerminals[index]) == null ? void 0 : _c2.value;
                const height = (_d2 = heightTerminals[index]) == null ? void 0 : _d2.value;
                return { modeId: mode.modeId, modeName: mode.name, family, widthPx: typeof width === "number" ? width : null, heightPx: typeof height === "number" ? height : null, layoutVariant: variant, rawPx: typeof raw === "number" ? raw : null, buildRem: typeof raw === "number" ? rounded(raw / 16) : null };
              });
              const rules = responsiveRules(samples, isViewportEligible);
              const hasResponsive = rules.some((rule) => rule.strategy !== "fixed" && rule.strategy !== "sample-only");
              if (hasResponsive) {
                const isFontScope = variable.scopes.includes("FONT_SIZE") || variable.scopes.includes("LINE_HEIGHT") || variable.scopes.includes("LETTER_SPACING") || /font.size|line.height|letter.spacing/i.test(variable.name);
                const label = isFontScope ? "Responsive typography" : "Responsive behavior";
                lines.push("  " + label + ": " + rules.map((rule) => {
                  var _a2;
                  return rule.layoutVariant + "=" + ((_a2 = rule.css) != null ? _a2 : rule.strategy === "fixed" ? rule.minRem + "rem" : rule.strategy);
                }).join("; "));
              }
            }
          }
        }
        lines.push("");
      }
      lines.push(...treeLines);
      lines.push(...specBriefLines(specEntries, builtReferenceEntries, { name: figma.root.name, key: figma.fileKey }));
      lines.push(...mediaBriefLines(media));
      const selectedNodes = selection.map((node) => ({ id: node.id, name: node.name }));
      const frontMatterEnd = frontMatter.length;
      const artifactPayload = {
        schema: "design-handoff",
        schemaVersion,
        schemaNote,
        contract: "layer-brief/1",
        lane: "selection/design",
        documentName: fileName_,
        pageName,
        figma: { pageCount: figma.root.children.length },
        breakpoints,
        selectedNodes,
        options: { useVariables },
        designSystemStateHash: designSystemFingerprint.designSystemStateHash,
        fingerprintPolicyVersion: FINGERPRINT_POLICY_VERSION,
        policies: { fingerprint: fingerprintPolicy, naming: namingPolicy, units: unitsPolicy, typeRamp: typeRampPolicy, mode: { version: MODE_POLICY_VERSION }, responsive: responsivePolicy, fixtures: policyFixtures, contentHash: contentHashPolicy },
        companion: designSystemMetadata,
        validation: { findings: tokenValidationFindings },
        layerTree: jsonRootFrames,
        componentProperties: componentProperties.length > 0 ? componentProperties : void 0,
        placedInstances: placedInstances.rows.length > 0 ? placedInstances.rows : void 0,
        placements: placedInstances.rows.length > 0 ? placedInstances.placements : void 0,
        specs: specEntries.length > 0 ? specEntries : void 0,
        builtReference: builtReferenceEntries.length > 0 ? builtReferenceEntries : void 0,
        media: media.length > 0 ? media : void 0
      };
      const contentHash = sha256(canonicalSerialize(artifactPayload, /* @__PURE__ */ new Set(["contentHash", "generatedAt", "changes", "exportVersion"])));
      lines.splice(frontMatterEnd - 1, 0, 'contentHash: "' + contentHash + '"');
      lines.splice(frontMatterEnd + 5, 0, "**Content hash:** `" + contentHash + "` \xB7 SHA-256 \xB7 policy v" + contentHashPolicy.version + " \xB7 canonical structured payload excludes generation metadata and changelog state", "");
      const fullText = lines.join("\n");
      const displayText = lines.map((line) => {
        var _a2;
        if (line.startsWith("![") && line.includes("data:image/png;base64,")) {
          const name = ((_a2 = line.match(/!\[([^\]]*)\]/)) == null ? void 0 : _a2[1]) || "Screenshot";
          return "\u{1F4F8} " + name + " (embedded in exported file)";
        }
        return line;
      }).join("\n");
      const jsonCompanion = {
        schema: "design-handoff",
        schemaVersion,
        schemaNote,
        contract: "layer-brief/1",
        lane: "selection/design",
        generatedAt,
        exportVersion,
        contentHash,
        documentName: fileName_,
        pageName,
        figma: { pageCount: figma.root.children.length },
        breakpoints,
        selectedNodes,
        options: { useVariables },
        designSystemStateHash: designSystemFingerprint.designSystemStateHash,
        fingerprintPolicyVersion: FINGERPRINT_POLICY_VERSION,
        policies: { fingerprint: fingerprintPolicy, naming: namingPolicy, units: unitsPolicy, typeRamp: typeRampPolicy, mode: { version: MODE_POLICY_VERSION }, responsive: responsivePolicy, contentHash: contentHashPolicy },
        companion: designSystemMetadata,
        screenshots: { exported: screenshots.map((x) => ({ name: x.name, nodeId: x.nodeId, scale: x.scale })), failed: screenshotFailures },
        validation: { findings: tokenValidationFindings },
        changes,
        // Structured layer tree — one root per selected frame, with nested children
        layerTree: jsonRootFrames,
        componentProperties: componentProperties.length > 0 ? componentProperties : void 0,
        placedInstances: placedInstances.rows.length > 0 ? placedInstances.rows : void 0,
        placements: placedInstances.rows.length > 0 ? placedInstances.placements : void 0,
        specs: specEntries.length > 0 ? specEntries : void 0,
        builtReference: builtReferenceEntries.length > 0 ? builtReferenceEntries : void 0,
        media: media.length > 0 ? media : void 0,
        // Non-tree sections
        componentIndex: Array.from(componentIndex.entries()).map(([id, entry]) => ({
          id,
          label: entry.label,
          link: entry.link,
          count: entry.count,
          perFrame: (() => {
            const o = {};
            entry.perFrame.forEach((v, k) => {
              o[k] = v;
            });
            return o;
          })()
        })),
        variableTokens: Array.from(variableIndex.entries()).map(([id, entry]) => ({
          id,
          name: entry.name,
          aliasId: entry.aliasId,
          count: entry.count
        })),
        prototypeFlows: prototypeFlows.map((f) => ({
          sourceName: f.sourceName,
          sourceId: f.sourceId,
          trigger: f.trigger,
          action: f.action,
          destination: f.destination,
          destinationId: f.destinationId,
          transition: f.transition
        })),
        motionEntries: motionEntries.map((e) => ({
          nodeId: e.nodeId,
          nodeName: e.nodeName,
          isClip: e.isClip,
          isClipBackedInstance: e.isClipBackedInstance,
          timelineDuration: e.timelineDuration,
          animationStyles: e.animationStyles,
          propertyTracks: e.propertyTracks,
          fillStrokeTracks: e.fillStrokeTracks,
          effectTracks: e.effectTracks
        })),
        zIndexScale: zIndexTokens.map((t) => ({ name: t.name, value: t.value })),
        motionTransitionTokens: motionTokens.map((t) => ({ name: t.name, value: t.value, kind: t.kind }))
      };
      const jsonText = JSON.stringify(jsonCompanion, null, 2);
      figma.ui.postMessage({ type: "set-output", runId, text: fullText, displayText, fileName: downloadFileName, screenshots, screenshotFailures, jsonText, jsonFileName: downloadFileName });
      figma.ui.postMessage({ type: "set-warnings", runId, warnings: useVariables ? warnings : [] });
      figma.root.setSharedPluginData(SHARED_NAMESPACE, "designLatest", JSON.stringify({
        schema: "design-handoff",
        schemaVersion,
        handoffSchemaVersion: schemaVersion,
        contract: "layer-brief/1",
        lane: "selection/design",
        generatedAt,
        artifactFilename: fileName + ".md",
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
        expectedCompanionContentHash: (_z = designSystemMetadata == null ? void 0 : designSystemMetadata.contentHash) != null ? _z : null,
        expectedCompanionStateHash: (_A = designSystemMetadata == null ? void 0 : designSystemMetadata.designSystemStateHash) != null ? _A : null
      }));
      persistFrameSnapshot(subjectKey, { version: 3, subjectKey, rootNodeIds: subjectNodeIds, generatedAt, contentHash, unitsPolicyVersion: UNITS_POLICY_VERSION, namingPolicyVersion: NAMING_POLICY_VERSION, modePolicyVersion: MODE_POLICY_VERSION, responsivePolicyVersion: RESPONSIVE_POLICY_VERSION, frames: frameSnapshots });
      attachRelaunch([target]);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      figma.ui.postMessage({ type: "set-output", runId, error: true, text: "Error: " + message, displayText: "Error: " + message, fileName: "error", screenshots: [] });
    } finally {
      isExecuting = false;
    }
  }
  function readDesignSystemMetadata() {
    const raw = figma.root.getSharedPluginData(SHARED_NAMESPACE, "designSystemLatest");
    if (!raw) return null;
    try {
      const value = JSON.parse(raw);
      if (typeof value.schema !== "string" || typeof value.generatedAt !== "string" || typeof value.schemaVersion !== "number" || typeof value.artifactFilename !== "string") return null;
      if (typeof value.contentHash !== "string" || typeof value.designSystemStateHash !== "string" || typeof value.fingerprintPolicyVersion !== "string" || typeof value.namingPolicyVersion !== "string" || typeof value.modePolicyVersion !== "string") return null;
      if (!value.counts || typeof value.counts.collections !== "number" || typeof value.counts.variables !== "number" || typeof value.counts.styles !== "number") return null;
      return value;
    } catch (e) {
      return null;
    }
  }
  function pushActionStates() {
    const selection = figma.currentPage.selection;
    const enabled = evaluateEnabled(selection);
    figma.ui.postMessage({
      type: "action-state",
      actions: {
        "brief": { enabled }
      }
    });
  }
  figma.root.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME });
  figma.showUI(__html__, { width: 360, height: 52, themeColors: true });
  pushActionStates();
  figma.on("selectionchange", () => {
    if (!isExecuting) pushActionStates();
  });
  figma.ui.onmessage = (msg) => {
    if (msg.type === "resize") {
      figma.ui.resize(360, Math.max(52, Math.min(900, Math.round(msg.height))));
      return;
    }
    if (msg.type === "action" && msg.id === "brief") {
      if (!isExecuting) void runBrief(msg.variables !== false, msg.runId);
      return;
    }
    if (msg.type === "navigate") {
      void (async () => {
        const node = await figma.getNodeByIdAsync(msg.nodeId);
        if (!node || node.type === "DOCUMENT" || node.type === "PAGE") return;
        let current = node;
        while (current && current.type !== "PAGE") {
          current = current.parent;
        }
        if (current && current.type === "PAGE" && current.id !== figma.currentPage.id) {
          await figma.setCurrentPageAsync(current);
        }
        const sceneNode = node;
        figma.currentPage.selection = [sceneNode];
        figma.viewport.scrollAndZoomIntoView([sceneNode]);
      })();
      return;
    }
  };
})();
