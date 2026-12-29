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
  var TOOL_ID = "b363c2e7-ed4d-4d76-bee7-c1b3d871fb5b";
  var SHARED_NAMESPACE = "designhandoff";
  var EXPORT_SCHEMA_VERSION = 17;
  var EXPORT_SCHEMA_VERSION_WITH_SPECS = 18;
  var EXPORT_SCHEMA_VERSION_WITH_ANNOTATIONS = 19;
  var EXPORT_SCHEMA_VERSION_WITH_COMPONENTS = 20;
  var COMPONENTS_SCHEMA_CHANGE_NOTE = "Adds components[]: every component and component set this file defines, once each (variants are not listed), with id, name, kind (set or component), page and property definitions, so the component profile can report N of a known total. Library components this file only places are not listed. Present only when the file defines at least one; counts.components says how many. In contentHash, not in designSystemStateHash.";
  var ANNOTATIONS_SCHEMA_CHANGE_NOTE = "Adds what the REST API cannot read, by node id, for the link-run Design handoff script: annotations ({ categories: [{ id, label, color }], nodes: { [nodeId]: [{ label, labelMarkdown, categoryId, properties: [{ type }] }] } }; REST gives the label only) and mixedStrokeCaps[] (ids of nodes whose strokeCap is figma.mixed; REST gives one cap per node). Each present only when the file has them; specs[] and builtReference[] as in v18 when the file has them.";
  var SPECS_SCHEMA_CHANGE_NOTE = 'Adds specs[] ({ id, name, markdown | null, markdownUnavailable? }, from figma.spec.getContent; markdownUnavailable is "api-absent" or "error: <message>" when markdown is null) and builtReference[] ({ id, name, type }, nodes outside the known design node types, e.g. code layers). Present only when the file has them.';
  var SCHEMA_CHANGE_NOTE = "Validates exported style bindings and unresolved font-relative build cells, reports derived code-name changes on rename, and derives CSS class fallbacks from exported variable build cells.";
  var NAMING_POLICY_VERSION = "3";
  var UNITS_POLICY_VERSION = "6";
  var TYPE_RAMP_POLICY_VERSION = "3";
  var RESPONSIVE_POLICY_VERSION = "4";
  var FIT_TOLERANCE_REM = 0.125;
  var MODE_POLICY_VERSION = "3";
  var FINGERPRINT_POLICY_VERSION = "1";
  var SNAPSHOT_META_KEY = "diffSnapshotMeta";
  var SNAPSHOT_CHUNK_PREFIX = "diffSnapshotChunk.";
  var SNAPSHOT_CHUNK_SIZE = 8e3;
  var CONTENT_HASH_EXCLUDED_KEYS = /* @__PURE__ */ new Set(["contentHash", "generatedAt", "changes", "exportVersion"]);
  var isExecuting = false;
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
    rules: ["Opacity and explicit percentage semantics infer one scale from every concrete terminal value in their collection/group cohort.", "Every classified FLOAT mode emits a deterministic build cell; unresolved cells fabricate no value.", "Effect blur radii remain px and integral grid column counts remain unitless.", "Aliases inherit terminal variable type, scopes, name, collection, and cohort semantics.", "Font size and dimensions use rem at a 16px root; contextual pixel line height and letter spacing use unitless and em ratios.", "Letter-spacing and line-height variables resolve their associated font-size divisor from sibling variables: same-step size/<n> for primitives; text/<fam>/font-size-<step> for layout collections. The divisor is never invented; unresolvable associations emit status:unresolved.", "Breakpoints remain px in unitHint. Device dimensions that are viewport fractions carry a viewport-width or viewport-height responsive rule; consumers emit vw/dvh. Fractions are derived from value \xF7 designer-designated reference variable, not from names."]
  };
  var typeRampPolicy = { version: TYPE_RAMP_POLICY_VERSION, statement: "Text styles preserve exact Figma values and variable binding provenance while exposing build-ready CSS properties: font-size (rem), line-height (unitless), letter-spacing (em), font-weight (numeric from style name), and font-family. Each build field carries cssProperty, css, and buildReady:true so generators emit one class per text style with no hand-typing. STRING weight/* variables also carry fontWeightNumeric with the CSS-usable numeric value." };
  var responsivePolicy = { version: RESPONSIVE_POLICY_VERSION, rootFontSizePx: 16, fitToleranceRem: FIT_TOLERANCE_REM, statement: "Figma mode values remain source samples. Viewport fractions are derived from value \xF7 designer-designated reference variable; only variables in a reference-variable group or with a screen-percentage description are eligible. Fractions snap to the nearest whole percent within 0.005. The preferred vw coefficient is slopeRemPerPx \xD7 rootFontSizePx \xD7 100 (1 vw = viewport/100 px; slope is rem/px so \xD716 converts to rem-per-vw-unit, then \xD7100 for the CSS multiplier). A fluid-clamp fit is valid only if: (1) every sample is within tolerance of the fitted line, AND (2) a round-trip self-check evaluating the emitted CSS expression at each sample width (root 16 px) reproduces rawPx within tolerance. Any miss beyond tolerance downgrades the rule to mode-stepped and emits a FLUID_CSS_MISMATCH validation finding. Variables with only 2 distinct values across 3+ samples are inherently step functions and classified mode-stepped before fitting. Affected variables are listed in changes.strategyChanged." };
  var expressionsPolicy = { version: "1", statement: "Supported variable expressions are resolved into developer-ready build cells while the raw expression remains auditable.", supportedFunctions: ["COMPOSE_COLOR"], COMPOSE_COLOR: { arguments: ["COLOR variable alias", "FLOAT opacity variable alias"], css: "Relative CSS color syntax retaining both variable references.", literal: "Eight-digit hexadecimal fallback resolved for the active mode." } };
  var modePolicy = {
    version: MODE_POLICY_VERSION,
    ordering: "Preserve Figma collection mode order and IDs exactly.",
    layoutCollection: "For the local collection named layout, sm/md/lg/xl and their flush/sidebar-main variants are responsive layout variants, never themes. Widths come from the file device/width variable in the corresponding mode.",
    layoutVariants: { sm: "default", md: "default", lg: "default", xl: "default", "sm-flush": "flush", "md-flush": "flush", "lg-flush": "flush", "xl-flush": "flush", "lg-sidebar-main": "sidebar-main", "lg-sidebar-main-flush": "sidebar-main-flush" },
    dynamicWidths: "Read numeric device/width values dynamically. If unavailable, retain the explicit semantic family and an unresolved null width rather than a stale hardcoded breakpoint.",
    colorCollection: "Every mode in the local color collection is a theme. Theme identity is the normalized mode name, including light and dark.",
    genericCollections: "Other collections only parse explicit numeric widths and whole-word mobile/tablet/desktop/wide families; unknown values remain null and no theme is invented."
  };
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
  var contentHashPolicy = { version: "1", hashAlgorithm: "SHA-256", encoding: "UTF-8", serialization: "The same canonical serializer as fingerprint.policy.", exclusions: ["Every object property named contentHash.", "Every object property named generatedAt.", "Every object property named changes.", "Every object property named exportVersion."], stability: "Identical design-system state and policy inputs produce identical contentHash values across successive exports regardless of baseline or run count." };
  function pathParts(name) {
    var _a;
    const parts = name.split("/").map((part) => part.trim()).filter(Boolean);
    return { group: parts.slice(0, -1), leafName: (_a = parts[parts.length - 1]) != null ? _a : name };
  }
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
    if (scopes.includes("STROKE_FLOAT") || has("stroke", "border", "outline")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "px", conversionStrategy: "identity" }), withValue(rawValue)), { confidence: scopes.includes("STROKE_FLOAT") ? "high" : "medium", source: source(scopes.includes("STROKE_FLOAT") ? "scope" : "name"), policy: "Border and stroke widths remain px." });
    if (scopes.includes("EFFECT_FLOAT") || has("blur") && (has("radius") || terms.length <= 2)) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "px", conversionStrategy: "identity" }), withValue(rawValue)), { confidence: "high", source: source(scopes.includes("EFFECT_FLOAT") ? "scope" : "name"), policy: "Effect blur radius remains px." });
    const columnCount = has("grid") && has("columns") || has("column") && has("count") || has("columncount");
    if (columnCount && (rawValue === void 0 || Number.isInteger(rawValue))) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "raw-number", buildUnit: "unitless", conversionStrategy: "identity" }), withValue(rawValue)), { confidence: "high", source: source("name"), policy: "Integral grid column counts are unitless." });
    if (has("breakpoint", "device", "viewport", "screen")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "px", conversionStrategy: "identity" }), withValue(rawValue)), { confidence: "high", source: "name", policy: "Breakpoints remain px. Device dimensions that are viewport fractions carry a responsive rule; consumers emit viewport units." });
    if (scopes.includes("FONT_SIZE") || has("font") && has("size")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "rem", conversionStrategy: "divide-by-root-font-size", rootFontSizePx: 16 }), withValue(rawValue === void 0 ? void 0 : rawValue / 16)), { confidence: scopes.includes("FONT_SIZE") ? "high" : "medium", source: scopes.includes("FONT_SIZE") ? "scope" : "name", policy: "Font size is recommended in rem relative to the root font size." });
    if (has("line") && has("height") || has("lineheight")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "unitless", conversionStrategy: "divide-by-associated-font-size" }), withValue(rawValue === void 0 || !associatedFontSizePx ? void 0 : rawValue / associatedFontSizePx)), { confidence: associatedFontSizePx ? "high" : "medium", source: associatedFontSizePx ? "context" : "name", policy: "Line height is unitless; conversion requires an associated font size." });
    if (has("letter") && has("spacing") || has("letterspacing")) return __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "px", buildUnit: "em", conversionStrategy: "divide-by-associated-font-size" }), withValue(rawValue === void 0 || !associatedFontSizePx ? void 0 : rawValue / associatedFontSizePx)), { confidence: associatedFontSizePx ? "high" : "medium", source: associatedFontSizePx ? "context" : "name", policy: "Letter spacing is recommended in em; conversion requires an associated font size." });
    const opacity = scopes.includes("OPACITY") || has("opacity", "alpha");
    const percentage = has("percent", "percentage", "pct", "proportion");
    if (opacity || percentage) {
      const normalization = scale != null ? scale : inferScale(rawValue === void 0 ? [] : [rawValue]);
      const fraction = normalization.status === "resolved" && rawValue !== void 0 ? rounded(normalization.sourceScale === "percent-0-100" ? rawValue / 100 : rawValue) : void 0;
      return __spreadProps(__spreadValues(__spreadValues(__spreadProps(__spreadValues({}, base), { sourceUnit: "raw-number", buildUnit: opacity ? "unitless" : "%", conversionStrategy: normalization.conversionStrategy, sourceScale: normalization.sourceScale, normalizationStatus: normalization.status }), opacity && fraction !== void 0 ? { normalizedValue: fraction, convertedValue: fraction } : {}), !opacity && fraction !== void 0 ? { normalizedFraction: fraction, percentageValue: rounded(fraction * 100), convertedValue: rounded(fraction * 100) } : {}), { confidence: normalization.status === "resolved" ? scopes.includes("OPACITY") ? "high" : "medium" : "none", source: source(normalization.status === "resolved" ? scopes.includes("OPACITY") ? "scope" : "name" : "unresolved"), policy: normalization.status === "resolved" ? "Scale inferred from all concrete terminal mode values." : "Scale is ambiguous; raw value is preserved without normalization." });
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
  function cohortKey(collection, name) {
    return identity(collection) + ":" + cohortFamily(name);
  }
  function buildCell(raw, hint) {
    if (hint.buildUnit === null || hint.conversionStrategy === null || hint.convertedValue === void 0) return __spreadValues({ status: "unresolved", raw, confidence: hint.confidence, source: hint.source }, hint.inheritedFrom ? { aliasTerminal: hint.inheritedFrom } : {});
    const value = hint.convertedValue;
    const suffix = hint.buildUnit === "unitless" ? "" : hint.buildUnit === "%" ? "%" : hint.buildUnit;
    return __spreadValues(__spreadProps(__spreadValues({ status: "resolved", raw, value, unit: hint.buildUnit, css: String(value) + suffix, conversionStrategy: hint.conversionStrategy }, hint.sourceScale ? { sourceScale: hint.sourceScale } : {}), { confidence: hint.confidence, source: hint.source }), hint.inheritedFrom ? { aliasTerminal: hint.inheritedFrom } : {});
  }
  function fixedRule(layoutVariant, samples, rem) {
    return { layoutVariant, strategy: "fixed", samples, minRem: rem, maxRem: rem, css: String(rem) + "rem" };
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
          rules.push(fixedRule(layoutVariant, group, s.buildRem));
        } else {
          rules.push({ layoutVariant, strategy: "sample-only", samples: group });
        }
        continue;
      }
      const numericBuildRems = group.filter((s) => s.buildRem !== null).map((s) => s.buildRem);
      if (numericBuildRems.length > 0 && new Set(numericBuildRems).size === 1) {
        rules.push(fixedRule(layoutVariant, group, numericBuildRems[0]));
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
        rules.push(fixedRule(layoutVariant, group, values[0]));
        continue;
      }
      if (new Set(values).size === 2 && values.length >= 3) {
        rules.push({ layoutVariant, strategy: "mode-stepped", samples: group });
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
      const minRem = Math.min(...values);
      const maxRem = Math.max(...values);
      const clampErrors = group.map((sample) => {
        const fitted = slope * sample.widthPx + intercept;
        const clamped = Math.max(minRem, Math.min(maxRem, fitted));
        return Math.abs(sample.buildRem - clamped);
      });
      const maxErrorRem = rounded(Math.max(...clampErrors));
      if (maxErrorRem > FIT_TOLERANCE_REM) {
        rules.push({ layoutVariant, strategy: "mode-stepped", samples: group, fit: { maxErrorRem, toleranceRem: FIT_TOLERANCE_REM } });
        continue;
      }
      const ROOT = unitsPolicy.rootFontSizePx;
      const slopeVw = rounded(slope * ROOT * 100);
      const expression = slopeVw + "vw + " + intercept + "rem";
      const cssErrors = group.map((sample) => {
        const preferredRem = slopeVw / 100 * sample.widthPx / ROOT + intercept;
        const clampedRem = Math.max(minRem, Math.min(maxRem, preferredRem));
        return Math.abs(sample.buildRem - clampedRem);
      });
      const maxCssErrorRem = rounded(Math.max(...cssErrors));
      if (maxCssErrorRem > FIT_TOLERANCE_REM) {
        rules.push({ layoutVariant, strategy: "mode-stepped", samples: group, fit: { maxErrorRem: maxCssErrorRem, toleranceRem: FIT_TOLERANCE_REM } });
        continue;
      }
      rules.push({ layoutVariant, strategy: "fluid-clamp", samples: group, minRem, maxRem, preferred: { slopeRemPerPx: slope, interceptRem: intercept, expression }, css: "clamp(" + minRem + "rem, " + expression + ", " + maxRem + "rem)", anchors: { min: first, max: last }, fit: { maxErrorRem: maxCssErrorRem, toleranceRem: FIT_TOLERANCE_REM } });
    }
    return rules;
  }
  var policyFixtures = {
    opacity50: inferUnitHint("FLOAT", ["OPACITY"], "opacity", 50, void 0, inferScale([50])),
    opacityPoint5: inferUnitHint("FLOAT", ["OPACITY"], "opacity", 0.5, void 0, inferScale([0.5])),
    percentagePoint5: inferUnitHint("FLOAT", [], "percentage", 0.5, void 0, inferScale([0.5])),
    font16: inferUnitHint("FLOAT", ["FONT_SIZE"], "font-size", 16),
    gap24: inferUnitHint("FLOAT", ["GAP"], "gap", 24),
    lineHeight24Over16: inferUnitHint("FLOAT", [], "line-height", 24, 16),
    letterSpacingPoint32Over16: inferUnitHint("FLOAT", [], "letter-spacing", 0.32, 16),
    fluidGap: responsiveRules([{ modeId: "sm", modeName: "sm", family: "sm", widthPx: 320, heightPx: null, layoutVariant: "default", rawPx: 16, buildRem: 1 }, { modeId: "lg", modeName: "lg", family: "lg", widthPx: 1280, heightPx: null, layoutVariant: "default", rawPx: 32, buildRem: 2 }])[0]
  };
  function modeMappings(collectionName, modes, deviceWidths, deviceHeights) {
    const isLayout = words(collectionName).join("-") === "layout";
    const isColor = words(collectionName).join("-") === "color";
    const heights = deviceHeights != null ? deviceHeights : /* @__PURE__ */ new Map();
    return modes.map((mode, order) => {
      var _a, _b, _c, _d, _e, _f;
      const normalized = words(mode.name).join("-");
      const match = isLayout ? normalized.match(/^(sm|md|lg|xl)(?:-(flush|sidebar-main|sidebar-main-flush))?$/) : null;
      if (match) {
        const family2 = match[1];
        const layoutVariant = (_a = match[2]) != null ? _a : "default";
        const widthPx2 = (_c = (_b = deviceWidths.get(mode.modeId)) != null ? _b : deviceWidths.get(family2)) != null ? _c : null;
        const heightPx2 = (_e = (_d = heights.get(mode.modeId)) != null ? _d : heights.get(family2)) != null ? _e : null;
        return { modeId: mode.modeId, modeName: mode.name, order, family: family2, widthPx: widthPx2, heightPx: heightPx2, layoutVariant, isResponsiveLayout: true, isTheme: false, theme: null, source: widthPx2 === null ? "semantic-name" : "device-width-variable", confidence: widthPx2 === null ? "medium" : "high" };
      }
      if (isColor) return { modeId: mode.modeId, modeName: mode.name, order, family: null, widthPx: null, heightPx: null, layoutVariant: null, isResponsiveLayout: false, isTheme: true, theme: normalized, source: "theme-name", confidence: "high" };
      const widthMatch = mode.name.match(/(?:^|\D)(\d{2,5})(?:\D|$)/);
      const semanticMatch = mode.name.toLowerCase().match(/(?:^|[^a-z])(mobile|tablet|desktop|wide)(?:[^a-z]|$)/);
      const widthPx = widthMatch ? Number(widthMatch[1]) : null;
      const heightPx = (_f = heights.get(mode.modeId)) != null ? _f : null;
      const family = semanticMatch ? semanticMatch[1] : null;
      return { modeId: mode.modeId, modeName: mode.name, order, family, widthPx, heightPx, layoutVariant: null, isResponsiveLayout: widthPx !== null || family !== null, isTheme: false, theme: null, source: widthPx !== null ? "explicit-name" : family ? "semantic-name" : "unresolved", confidence: widthPx !== null ? "high" : family ? "medium" : "none" };
    });
  }
  function nodeKind(type) {
    if (type === "SPEC_BLOCK") return "spec";
    const known = ["SLICE", "FRAME", "GROUP", "COMPONENT_SET", "COMPONENT", "INSTANCE", "BOOLEAN_OPERATION", "VECTOR", "STAR", "LINE", "ELLIPSE", "POLYGON", "RECTANGLE", "TEXT", "TEXT_PATH", "TRANSFORM_GROUP", "STICKY", "CONNECTOR", "SHAPE_WITH_TEXT", "CODE_BLOCK", "STAMP", "WIDGET", "EMBED", "LINK_UNFURL", "MEDIA", "SECTION", "HIGHLIGHT", "WASHI_TAPE", "TABLE", "SLIDE", "SLIDE_ROW", "SLIDE_GRID", "SLOT", "INTERACTIVE_SLIDE_ELEMENT"];
    return known.indexOf(type) !== -1 ? "design" : "builtReference";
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
  function componentEntry(node, pageName) {
    var _a;
    if (node.type === "COMPONENT" && node.parent && node.parent.type === "COMPONENT_SET") return null;
    if (node.type !== "COMPONENT" && node.type !== "COMPONENT_SET") return null;
    const definitions = (_a = node.componentPropertyDefinitions) != null ? _a : {};
    const properties = Object.keys(definitions).map((key) => {
      var _a2;
      return { name: key.replace(/#\d+:\d+$/, ""), type: definitions[key].type, defaultValue: (_a2 = definitions[key].defaultValue) != null ? _a2 : null, options: definitions[key].variantOptions ? [...definitions[key].variantOptions] : [] };
    });
    return { id: node.id, name: node.name, kind: node.type === "COMPONENT_SET" ? "set" : "component", page: pageName, properties };
  }
  function annotationEntries(node) {
    var _a;
    return ((_a = node.annotations) != null ? _a : []).map((annotation) => {
      var _a2, _b, _c, _d;
      return { label: (_a2 = annotation.label) != null ? _a2 : "", labelMarkdown: (_b = annotation.labelMarkdown) != null ? _b : null, categoryId: (_c = annotation.categoryId) != null ? _c : null, properties: ((_d = annotation.properties) != null ? _d : []).map((property) => ({ type: property.type })) };
    });
  }
  function groupNodes(items, typeFor) {
    const roots = [];
    const ensure = (siblings, name, path) => {
      let node = siblings.find((item) => item.name === name);
      if (!node) {
        node = { name, path, directTypes: /* @__PURE__ */ new Set(), directCount: 0, children: [] };
        siblings.push(node);
      }
      return node;
    };
    for (const item of items) {
      if (!item.group.length) {
        const node2 = ensure(roots, "Ungrouped", []);
        node2.directCount += 1;
        node2.directTypes.add(typeFor(item));
        continue;
      }
      let siblings = roots;
      let node;
      const path = [];
      for (const part of item.group) {
        path.push(part);
        node = ensure(siblings, part, [...path]);
        siblings = node.children;
      }
      if (node) {
        node.directCount += 1;
        node.directTypes.add(typeFor(item));
      }
    }
    return roots;
  }
  function variableGroupSummaries(variables) {
    const summarize = (node) => {
      const children = node.children.map(summarize);
      const variableTypes = new Set(node.directTypes);
      for (const child of children) for (const type of child.variableTypes) variableTypes.add(type);
      return { name: node.name, path: node.path, ungrouped: node.path.length === 0, directVariableCount: node.directCount, totalDescendantVariableCount: node.directCount + children.reduce((sum, child) => sum + child.totalDescendantVariableCount, 0), variableTypes: [...variableTypes].sort(), children };
    };
    return groupNodes(variables, (variable) => variable.type).map(summarize);
  }
  function styleGroupSummaries(styles) {
    const summarize = (node) => {
      const children = node.children.map(summarize);
      return { name: node.name, path: node.path, ungrouped: node.path.length === 0, directStyleCount: node.directCount, totalDescendantStyleCount: node.directCount + children.reduce((sum, child) => sum + child.totalDescendantStyleCount, 0), children };
    };
    return groupNodes(styles, () => "STRING").map(summarize);
  }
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
  function contextualTypography(fontSize, lineHeight, letterSpacing) {
    const size = typeof fontSize === "number" && Number.isFinite(fontSize) ? fontSize : null;
    const result = { fontSize: size === null ? { raw: safeValue(fontSize), status: "mixed-or-unresolved" } : { raw: fontSize, px: size, rem: rounded(size / 16), conversion: { strategy: "divide-by-root-font-size", rootFontSizePx: 16, source: "text-style-context" } } };
    if (lineHeight && typeof lineHeight === "object" && "unit" in lineHeight) {
      const value = lineHeight;
      result.lineHeight = value.unit === "AUTO" ? { raw: safeValue(lineHeight), unit: "AUTO", preserved: true } : value.unit === "PIXELS" && typeof value.value === "number" ? __spreadValues({ raw: safeValue(lineHeight), unit: "PIXELS", px: value.value }, size === null ? { status: "context-unresolved" } : { unitlessRatio: rounded(value.value / size), conversion: { strategy: "divide-by-associated-font-size", fontSizePx: size, source: "text-style-context" } }) : value.unit === "PERCENT" && typeof value.value === "number" ? { raw: safeValue(lineHeight), unit: "PERCENT", percentageValue: value.value, normalizedFraction: rounded(value.value / 100), conversion: { strategy: "divide-by-100", source: "figma-percent-semantics" } } : { raw: safeValue(lineHeight), status: "mixed-or-unresolved" };
    } else result.lineHeight = { raw: safeValue(lineHeight), status: "mixed-or-unresolved" };
    if (letterSpacing && typeof letterSpacing === "object" && "unit" in letterSpacing) {
      const value = letterSpacing;
      result.letterSpacing = value.unit === "PIXELS" && typeof value.value === "number" ? __spreadValues({ raw: safeValue(letterSpacing), unit: "PIXELS", px: value.value }, size === null ? { status: "context-unresolved" } : { em: rounded(value.value / size), conversion: { strategy: "divide-by-associated-font-size", fontSizePx: size, source: "text-style-context" } }) : value.unit === "PERCENT" && typeof value.value === "number" ? { raw: safeValue(letterSpacing), unit: "PERCENT", percentageValue: value.value, em: rounded(value.value / 100), conversion: { strategy: "percent-of-font-size-to-em", source: "figma-percent-semantics" } } : { raw: safeValue(letterSpacing), status: "mixed-or-unresolved" };
    } else result.letterSpacing = { raw: safeValue(letterSpacing), status: "mixed-or-unresolved" };
    return result;
  }
  function isAlias(value) {
    return typeof value === "object" && value !== null && "type" in value && value.type === "VARIABLE_ALIAS" && "id" in value && typeof value.id === "string";
  }
  function composeColorArguments(value) {
    if (typeof value !== "object" || value === null) return null;
    const expression = value;
    if (expression.type === "VARIABLE_EXPRESSION" && expression.expressionFunction === "COMPOSE_COLOR" && Array.isArray(expression.expressionArguments) && expression.expressionArguments.length === 2 && isAlias(expression.expressionArguments[0]) && isAlias(expression.expressionArguments[1])) {
      return [expression.expressionArguments[0], expression.expressionArguments[1]];
    }
    if (isAlias(expression.color) && isAlias(expression.opacity)) return [expression.color, expression.opacity];
    return null;
  }
  function isComposeColorExpression(value) {
    return composeColorArguments(value) !== null;
  }
  function sanitizeFilePart(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "untitled";
  }
  async function publishStatus(item) {
    try {
      return await item.getPublishStatusAsync();
    } catch (e) {
      return "UNKNOWN";
    }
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
  function parseCssVarCalls(input) {
    const calls = [];
    for (let start = 0; start < input.length - 4; start += 1) {
      if (input.slice(start, start + 4) !== "var(") continue;
      let depth = 0;
      let comma = -1;
      let end = -1;
      for (let index = start + 4; index < input.length; index += 1) {
        const character = input[index];
        if (character === "(") depth += 1;
        else if (character === ")") {
          if (depth === 0) {
            end = index;
            break;
          }
          depth -= 1;
        } else if (character === "," && depth === 0 && comma < 0) comma = index;
      }
      if (comma < 0 || end < 0) continue;
      const name = input.slice(start + 4, comma).trim();
      if (/^--[a-z0-9-]+$/.test(name)) calls.push({ name, fallback: input.slice(comma + 1, end).trim() });
    }
    return calls;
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
  function withoutAliases(value) {
    if (isAlias(value)) return { type: "VARIABLE_ALIAS" };
    if (Array.isArray(value)) return value.map(withoutAliases);
    if (typeof value !== "object" || value === null) return safeValue(value);
    const result = {};
    for (const [key, child] of Object.entries(value)) result[key] = withoutAliases(child);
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
  function collectAliasTargets(value, path, targets) {
    if (isAlias(value)) {
      targets.push(`${path}:${value.id}`);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((child, index) => collectAliasTargets(child, `${path}[${index}]`, targets));
      return;
    }
    if (typeof value === "object" && value !== null) for (const key of Object.keys(value).sort()) collectAliasTargets(value[key], path ? `${path}.${key}` : key, targets);
  }
  function rawStyleProperties(value) {
    const result = [];
    const visit = (item, path) => {
      if (isAlias(item)) {
        result.push({ path, classification: "variable-bound", variableId: item.id });
        return;
      }
      if (Array.isArray(item)) {
        if (!item.length) result.push({ path, classification: "raw", value: [] });
        else item.forEach((child, index) => visit(child, `${path}[${index}]`));
        return;
      }
      if (typeof item === "object" && item !== null && !("r" in item && "g" in item && "b" in item)) {
        const entries = Object.entries(item);
        if (!entries.length) result.push({ path, classification: "raw", value: {} });
        else entries.forEach(([key, child]) => visit(child, path ? `${path}.${key}` : key));
        return;
      }
      result.push({ path, classification: "raw", value: safeValue(item) });
    };
    visit(value, "");
    return result.sort((left, right) => left.path.localeCompare(right.path));
  }
  function findPage(node) {
    let current = node;
    while (current && current.type !== "PAGE") current = current.parent;
    return (current == null ? void 0 : current.type) === "PAGE" ? current : null;
  }
  function addConsumer(target, node, occurrences) {
    var _a, _b;
    const page = findPage(node);
    const existing = target.get(node.id);
    if (existing) existing.occurrenceCount += occurrences;
    else target.set(node.id, { nodeId: node.id, nodeName: node.name, pageId: (_a = page == null ? void 0 : page.id) != null ? _a : "", pageName: (_b = page == null ? void 0 : page.name) != null ? _b : "", occurrenceCount: occurrences });
  }
  function rankedConsumers(...maps) {
    const combined = /* @__PURE__ */ new Map();
    for (const map of maps) for (const item of map.values()) {
      const existing = combined.get(item.nodeId);
      if (existing) existing.occurrenceCount += item.occurrenceCount;
      else combined.set(item.nodeId, __spreadValues({}, item));
    }
    return [...combined.values()].sort((left, right) => right.occurrenceCount - left.occurrenceCount || left.pageName.localeCompare(right.pageName) || left.nodeName.localeCompare(right.nodeName) || left.nodeId.localeCompare(right.nodeId)).slice(0, 5);
  }
  function summarizeChanges(variables, styles, policyChanges, strategyChanges, descriptionChanges) {
    return {
      added: variables.added.length + styles.added.length,
      removed: variables.removed.length + styles.removed.length,
      renamed: variables.renamed.length + styles.renamed.length,
      codeNameChanged: variables.codeNameChanged.length + styles.codeNameChanged.length,
      valueChanged: variables.valueChanged.length + styles.valueChanged.length,
      aliasRetargeted: variables.aliasRetargeted.length + styles.aliasRetargeted.length,
      policyChanged: policyChanges.length,
      strategyChanged: strategyChanges.length,
      descriptionChanged: descriptionChanges.length
    };
  }
  function compareItems(previous, current) {
    var _a;
    const before = new Map(previous.map((item) => [item.identity, item]));
    const after = new Map(current.map((item) => [item.identity, item]));
    const added = [];
    const removed = [];
    const renamed = [];
    const codeNameChanged = [];
    const valueChanged = [];
    const aliasRetargeted = [];
    const detail = (item) => __spreadProps(__spreadValues({ identity: item.identity }, item.key ? { key: item.key } : {}), { id: item.id, name: item.name });
    for (const item of current) {
      const old = before.get(item.identity);
      if (!old) {
        added.push(detail(item));
        continue;
      }
      if (old.name !== item.name) renamed.push(__spreadProps(__spreadValues({}, detail(item)), { previousName: old.name }));
      const oldCodeNames = (_a = old.derivedCodeNames) != null ? _a : old.name !== item.name && item.collectionName ? (() => {
        const names = deriveCodeSyntax(old.name, item.collectionName, {});
        return { WEB: names.WEB.value, ANDROID: names.ANDROID.value, iOS: names.iOS.value };
      })() : void 0;
      if (oldCodeNames && item.derivedCodeNames && canonicalSerialize(oldCodeNames) !== canonicalSerialize(item.derivedCodeNames)) codeNameChanged.push(__spreadProps(__spreadValues({}, detail(item)), { class: "NAME-CHANGED", before: oldCodeNames, after: item.derivedCodeNames }));
      if (old.valueSignature !== item.valueSignature) valueChanged.push(__spreadProps(__spreadValues({}, detail(item)), { before: old.valueSignature, after: item.valueSignature }));
      if (old.aliasSignature !== item.aliasSignature) aliasRetargeted.push(__spreadProps(__spreadValues({}, detail(item)), { before: old.aliasSignature, after: item.aliasSignature }));
    }
    for (const item of previous) if (!after.has(item.identity)) removed.push(detail(item));
    const sort = (items) => items.sort((left, right) => left.identity.localeCompare(right.identity));
    return { added: sort(added), removed: sort(removed), renamed: sort(renamed), codeNameChanged: sort(codeNameChanged), valueChanged: sort(valueChanged), aliasRetargeted: sort(aliasRetargeted) };
  }
  function loadSnapshot() {
    try {
      const metadata = JSON.parse(figma.root.getPluginData(SNAPSHOT_META_KEY) || "null");
      if (!(metadata == null ? void 0 : metadata.chunks) || metadata.chunks < 1) return null;
      let json = "";
      for (let index = 0; index < metadata.chunks; index += 1) json += figma.root.getPluginData(`${SNAPSHOT_CHUNK_PREFIX}${index}`);
      const parsed = JSON.parse(json);
      return parsed.version === 1 || parsed.version === 2 || parsed.version === 3 ? parsed : null;
    } catch (e) {
      return null;
    }
  }
  function persistSnapshot(snapshot) {
    var _a, _b;
    const previousMetaText = figma.root.getPluginData(SNAPSHOT_META_KEY);
    let previousChunks = 0;
    try {
      previousChunks = (_b = (_a = JSON.parse(previousMetaText || "null")) == null ? void 0 : _a.chunks) != null ? _b : 0;
    } catch (e) {
      previousChunks = 0;
    }
    const json = JSON.stringify(snapshot);
    const chunks = Math.ceil(json.length / SNAPSHOT_CHUNK_SIZE);
    for (let index = 0; index < chunks; index += 1) figma.root.setPluginData(`${SNAPSHOT_CHUNK_PREFIX}${index}`, json.slice(index * SNAPSHOT_CHUNK_SIZE, (index + 1) * SNAPSHOT_CHUNK_SIZE));
    for (let index = chunks; index < previousChunks; index += 1) figma.root.setPluginData(`${SNAPSHOT_CHUNK_PREFIX}${index}`, "");
    figma.root.setPluginData(SNAPSHOT_META_KEY, JSON.stringify({ version: snapshot.version, chunks, generatedAt: snapshot.generatedAt, designSystemStateHash: snapshot.designSystemStateHash }));
  }
  async function scan(runId) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q;
    if (isExecuting) return;
    isExecuting = true;
    figma.ui.postMessage({ type: "status", runId, status: "scanning", message: "Reading variables and styles..." });
    try {
      let parseHexColor2 = function(value) {
        if (typeof value !== "string" || !/^#[0-9A-Fa-f]{8}$/.test(value)) return null;
        return { r: Number.parseInt(value.slice(1, 3), 16), g: Number.parseInt(value.slice(3, 5), 16), b: Number.parseInt(value.slice(5, 7), 16), a: Number.parseInt(value.slice(7, 9), 16) / 255 };
      }, rgbaBytesToHex2 = function(color) {
        const byte = (value) => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, "0").toUpperCase();
        return `#${byte(color.r)}${byte(color.g)}${byte(color.b)}${byte(color.a * 255)}`;
      }, recordDependencies2 = function(value) {
        if (isAlias(value)) {
          usageFor(value.id).dependencies += 1;
          return;
        }
        if (Array.isArray(value)) {
          for (const child of value) recordDependencies2(child);
          return;
        }
        if (typeof value === "object" && value !== null) for (const child of Object.values(value)) recordDependencies2(child);
      }, resolveNumericWeight2 = function(styleName) {
        const cleaned = styleName.replace(/\b(italic|oblique)\b/gi, "").trim().toLowerCase();
        if (FONT_WEIGHT_MAP[cleaned] !== void 0) return { numeric: FONT_WEIGHT_MAP[cleaned], confidence: "high" };
        for (const [key, value] of Object.entries(FONT_WEIGHT_MAP)) {
          if (cleaned.includes(key)) return { numeric: value, confidence: "medium" };
        }
        return { numeric: 400, confidence: "low" };
      }, textCaseBuild2 = function(value) {
        const css = TEXT_CASE_MAP[value];
        if (!css || css === "none") return { status: "resolved", value, unit: "enum" };
        const prop = value === "SMALL_CAPS" || value === "SMALL_CAPS_FORCED" ? "font-variant" : "text-transform";
        return { status: "resolved", value: css, unit: "enum", css, cssProperty: prop, buildReady: true };
      }, textDecorationBuild2 = function(value) {
        const css = TEXT_DECORATION_MAP[value];
        if (!css || css === "none") return { status: "resolved", value, unit: "enum" };
        return { status: "resolved", value: css, unit: "enum", css, cssProperty: "text-decoration", buildReady: true };
      }, textDecorationLengthCss2 = function(field) {
        if (!field) return void 0;
        if (field.unit === "AUTO") return "auto";
        if (field.unit === "PERCENT" && typeof field.value === "number") return rounded(field.value / 100) + "em";
        if (field.unit === "PIXELS" && typeof field.value === "number") return rounded(field.value) + "px";
        return void 0;
      }, buildTextDecorationDetail2 = function(source) {
        const decoration = source.textDecoration;
        if (decoration !== "UNDERLINE" && decoration !== "STRIKETHROUGH") return { status: "resolved", value: null, unit: "detail" };
        const unresolved = [];
        const has = (key) => key in source;
        const style = has("textDecorationStyle") ? source.textDecorationStyle : (unresolved.push("style"), null);
        const offset = has("textDecorationOffset") ? source.textDecorationOffset : (unresolved.push("offset"), null);
        const thickness = has("textDecorationThickness") ? source.textDecorationThickness : (unresolved.push("thickness"), null);
        const skipInk = has("textDecorationSkipInk") ? source.textDecorationSkipInk : (unresolved.push("skipInk"), null);
        const color = has("textDecorationColor") ? source.textDecorationColor : (unresolved.push("color"), null);
        const value = {};
        if (style) value.style = style.toLowerCase();
        if (thickness) value.thickness = thickness;
        if (offset) value.offset = offset;
        if (skipInk !== null && skipInk !== void 0) value.skipInk = skipInk;
        if (color) value.color = color.value === "AUTO" ? "auto" : color.value;
        const css = {};
        if (style) css["text-decoration-style"] = style.toLowerCase();
        const thicknessCss = textDecorationLengthCss2(thickness);
        if (thicknessCss) css["text-decoration-thickness"] = thicknessCss;
        const offsetCss = textDecorationLengthCss2(offset);
        if (offsetCss) css["text-underline-offset"] = offsetCss;
        if (skipInk !== null && skipInk !== void 0) css["text-decoration-skip-ink"] = skipInk ? "auto" : "none";
        if (color) css["text-decoration-color"] = color.value === "AUTO" ? "currentColor" : "rgba-paint";
        const buildReady = Object.keys(css).length > 0;
        return __spreadValues({
          status: unresolved.length > 0 && Object.keys(value).length === 0 ? "unresolved" : "resolved",
          value,
          unit: "detail",
          css,
          cssProperties: Object.keys(css),
          buildReady
        }, unresolved.length > 0 ? { unresolved } : {});
      }, fontStackFor2 = function(family) {
        if (FONT_STACK_FALLBACKS[family]) return FONT_STACK_FALLBACKS[family];
        const lower = family.toLowerCase();
        if (lower.includes("mono") || lower.includes("code") || lower.includes("consola")) return ['"' + family + '"'].concat(GENERIC_FAMILIES.monospace);
        if (lower.includes("serif") && !lower.includes("sans")) return ['"' + family + '"'].concat(GENERIC_FAMILIES.serif);
        return ['"' + family + '"'].concat(GENERIC_FAMILIES.sansSerif);
      }, deriveStyleClassName2 = function(styleName, typePrefix) {
        const parts = styleName.split("/").map((part) => part.trim()).filter(Boolean);
        const allWords = [];
        if (typePrefix) allWords.push(typePrefix);
        for (const part of parts) for (const w of words(part)) allWords.push(w);
        return "." + allWords.join("-");
      }, assembleTextCssClass2 = function(styleName, ramp, fallbackCssByVariableId2 = /* @__PURE__ */ new Map()) {
        var _a2;
        const selector = deriveStyleClassName2(styleName);
        const declarations = [];
        const variableReferences = [];
        for (const key of ["fontSize", "lineHeight", "letterSpacing", "fontWeight", "fontFamily", "textCase", "textDecoration", "textDecorationDetail"]) {
          const entry = ramp[key];
          if (!entry) continue;
          const build = entry.build;
          if (!build || !build.buildReady) continue;
          if (key === "textDecorationDetail") {
            const css2 = build.css;
            if (css2) for (const [prop, val] of Object.entries(css2)) declarations.push(prop + ": " + val);
            continue;
          }
          if (!build.cssProperty || !build.css) continue;
          const binding = entry.binding;
          if (binding && binding.codeSyntax) {
            const cs = binding.codeSyntax;
            const webName = (_a2 = cs == null ? void 0 : cs.WEB) == null ? void 0 : _a2.value;
            if (webName) {
              const variableId = binding.variableId;
              const fallback = variableId ? fallbackCssByVariableId2.get(variableId) : void 0;
              declarations.push(String(build.cssProperty) + ": var(" + webName + ", " + String(fallback != null ? fallback : build.css) + ")");
              variableReferences.push(webName);
              continue;
            }
          }
          if (key === "fontFamily" && typeof build.value === "string") {
            const varName = familyVarLookup.get(build.value);
            if (varName) {
              declarations.push(String(build.cssProperty) + ": var(" + varName + ", " + String(build.css) + ")");
              variableReferences.push(varName);
              continue;
            }
          }
          declarations.push(String(build.cssProperty) + ": " + String(build.css));
        }
        const css = selector + " {\n" + declarations.map((d) => "  " + d + ";").join("\n") + "\n}";
        return { selector, declarations, variableReferences, css, buildReady: declarations.length > 0 };
      }, effectToCss2 = function(effect, tokens, fallbackCssByVariableId2 = /* @__PURE__ */ new Map()) {
        var _a2, _b2;
        if (!effect.visible) return null;
        const refs = [];
        if (effect.type === "DROP_SHADOW" || effect.type === "INNER_SHADOW") {
          const c = effect.color || { r: 0, g: 0, b: 0, a: 1 };
          const ox = effect.offset ? Math.round(effect.offset.x) : 0;
          const oy = effect.offset ? Math.round(effect.offset.y) : 0;
          const r = Math.round(effect.radius);
          const s = typeof effect.spread === "number" ? Math.round(effect.spread) : 0;
          const alpha = typeof c.a === "number" ? c.a : 1;
          const rawColor = alpha < 1 ? "rgba(" + Math.round(c.r * 255) + ", " + Math.round(c.g * 255) + ", " + Math.round(c.b * 255) + ", " + rounded(alpha) + ")" : colorToHex({ r: c.r, g: c.g, b: c.b });
          const ref = (token, raw) => {
            var _a3;
            refs.push(token.name);
            return "var(" + token.name + ", " + ((_a3 = fallbackCssByVariableId2.get(token.variableId)) != null ? _a3 : raw) + ")";
          };
          const colorStr = tokens.color ? ref(tokens.color, rawColor) : rawColor;
          const oxStr = tokens.offsetX ? ref(tokens.offsetX, ox + "px") : ox + "px";
          const oyStr = tokens.offsetY ? ref(tokens.offsetY, oy + "px") : oy + "px";
          const rStr = tokens.radius ? ref(tokens.radius, r + "px") : r + "px";
          const inset = effect.type === "INNER_SHADOW" ? "inset " : "";
          let value = inset + oxStr + " " + oyStr + " " + rStr;
          if (s !== 0 || tokens.spread) {
            const sStr = tokens.spread ? ref(tokens.spread, s + "px") : s + "px";
            value += " " + sStr;
          }
          value += " " + colorStr;
          return { cssProperty: "box-shadow", css: value, variableReferences: refs };
        }
        if (effect.type === "LAYER_BLUR") {
          const rStr = tokens.radius ? (refs.push(tokens.radius.name), "var(" + tokens.radius.name + ", " + ((_a2 = fallbackCssByVariableId2.get(tokens.radius.variableId)) != null ? _a2 : Math.round(effect.radius) + "px") + ")") : Math.round(effect.radius) + "px";
          return { cssProperty: "filter", css: "blur(" + rStr + ")", variableReferences: refs };
        }
        if (effect.type === "BACKGROUND_BLUR") {
          const rStr = tokens.radius ? (refs.push(tokens.radius.name), "var(" + tokens.radius.name + ", " + ((_b2 = fallbackCssByVariableId2.get(tokens.radius.variableId)) != null ? _b2 : Math.round(effect.radius) + "px") + ")") : Math.round(effect.radius) + "px";
          return { cssProperty: "backdrop-filter", css: "blur(" + rStr + ")", variableReferences: refs };
        }
        return null;
      }, detectStyleInheritance2 = function(textStyles2) {
        var _a2, _b2, _c2, _d2;
        const inheritance = {};
        const families = {};
        for (const s of textStyles2) {
          const familyKey = s.group.join("/");
          if (!families[familyKey]) families[familyKey] = [];
          families[familyKey].push(s);
        }
        for (const familyKey of Object.keys(families)) {
          const family = families[familyKey];
          if (family.length < 2) continue;
          const base = family.find((s) => /^(default|regular|base|normal)$/i.test(s.leafName)) || family.sort((a, b) => a.name.localeCompare(b.name))[0];
          if (!base || !base.typeRamp) continue;
          const baseRamp = base.typeRamp;
          for (const s of family) {
            if (s.id === base.id || !s.typeRamp) continue;
            const ramp = s.typeRamp;
            const diff = {};
            for (const prop of ["fontSize", "lineHeight", "letterSpacing", "fontWeight", "fontFamily", "fontStyle", "textCase", "textDecoration", "textDecorationDetail"]) {
              const baseBuild = (_a2 = baseRamp[prop]) == null ? void 0 : _a2.build;
              const thisBuild = (_b2 = ramp[prop]) == null ? void 0 : _b2.build;
              if (!baseBuild || !thisBuild) continue;
              const baseVal = (_c2 = baseBuild.css) != null ? _c2 : baseBuild.value;
              const thisVal = (_d2 = thisBuild.css) != null ? _d2 : thisBuild.value;
              const changed = typeof baseVal === "object" && baseVal !== null ? JSON.stringify(baseVal) !== JSON.stringify(thisVal) : baseVal !== thisVal;
              if (changed) diff[prop] = { from: baseVal, to: thisVal };
            }
            if (Object.keys(diff).length > 0 && Object.keys(diff).length < 6) {
              inheritance[s.name] = { basedOn: base.name, diff };
            }
          }
        }
        return inheritance;
      }, recordAliases2 = function(value, node) {
        if (isAlias(value)) {
          const item = usageFor(value.id);
          item.directOccurrences += 1;
          addConsumer(item.directNodes, node, 1);
          return;
        }
        if (Array.isArray(value)) {
          for (const child of value) recordAliases2(child, node);
          return;
        }
        if (typeof value === "object" && value !== null) for (const child of Object.values(value)) recordAliases2(child, node);
      }, findAssociatedFontSizeVar2 = function(varName, collectionId) {
        var _a2, _b2, _c2, _d2, _e2;
        const nameMap = collectionVarByName.get(collectionId);
        if (!nameMap) return null;
        const parts = varName.split("/");
        const leafIdx = parts.length - 1;
        const leaf = parts[leafIdx];
        const lsMatch = leaf.match(/^letter-spacing-(.+)$/);
        if (lsMatch) {
          const candidate = [...parts.slice(0, leafIdx), "font-size-" + lsMatch[1]].join("/");
          return (_a2 = nameMap.get(candidate)) != null ? _a2 : null;
        }
        const lhMatch = leaf.match(/^line-height-(.+)$/);
        if (lhMatch) {
          const candidate = [...parts.slice(0, leafIdx), "font-size-" + lhMatch[1]].join("/");
          return (_b2 = nameMap.get(candidate)) != null ? _b2 : null;
        }
        if (parts[0] === "letter-spacing" && parts.length === 2) return (_c2 = nameMap.get("size/" + parts[1])) != null ? _c2 : null;
        if (parts[0] === "line-height" && parts.length === 3) return (_d2 = nameMap.get("size/" + parts[2])) != null ? _d2 : null;
        if (parts[0] === "line-height" && parts.length === 2) return (_e2 = nameMap.get("size/" + parts[1])) != null ? _e2 : null;
        return null;
      };
      var parseHexColor = parseHexColor2, rgbaBytesToHex = rgbaBytesToHex2, recordDependencies = recordDependencies2, resolveNumericWeight = resolveNumericWeight2, textCaseBuild = textCaseBuild2, textDecorationBuild = textDecorationBuild2, textDecorationLengthCss = textDecorationLengthCss2, buildTextDecorationDetail = buildTextDecorationDetail2, fontStackFor = fontStackFor2, deriveStyleClassName = deriveStyleClassName2, assembleTextCssClass = assembleTextCssClass2, effectToCss = effectToCss2, detectStyleInheritance = detectStyleInheritance2, recordAliases = recordAliases2, findAssociatedFontSizeVar = findAssociatedFontSizeVar2;
      const variableCache = /* @__PURE__ */ new Map();
      const collectionCache = /* @__PURE__ */ new Map();
      const usage = /* @__PURE__ */ new Map();
      const usageFor = (id) => {
        let item = usage.get(id);
        if (!item) {
          item = { directOccurrences: 0, directNodes: /* @__PURE__ */ new Map(), dependencies: 0, styleBindings: 0, styleNodes: /* @__PURE__ */ new Map() };
          usage.set(id, item);
        }
        return item;
      };
      const getVariable = async (id) => {
        var _a2;
        if (!variableCache.has(id)) variableCache.set(id, await figma.variables.getVariableByIdAsync(id));
        return (_a2 = variableCache.get(id)) != null ? _a2 : null;
      };
      const getCollection = async (id) => {
        var _a2;
        if (!collectionCache.has(id)) collectionCache.set(id, await figma.variables.getVariableCollectionByIdAsync(id));
        return (_a2 = collectionCache.get(id)) != null ? _a2 : null;
      };
      async function resolveAlias(alias, requestedModes) {
        var _a2;
        const chain = [];
        const resolutionContext = [];
        const visited = /* @__PURE__ */ new Set();
        let currentAlias = alias;
        while (true) {
          if (visited.has(currentAlias.id)) return { rawAlias: { type: "VARIABLE_ALIAS", id: alias.id }, chain, terminalValue: null, resolutionContext, status: "cycle" };
          visited.add(currentAlias.id);
          const variable = await getVariable(currentAlias.id);
          if (!variable) return { rawAlias: { type: "VARIABLE_ALIAS", id: alias.id }, chain, terminalValue: null, resolutionContext, status: "broken" };
          const collection = await getCollection(variable.variableCollectionId);
          if (!collection) return { rawAlias: { type: "VARIABLE_ALIAS", id: alias.id }, chain, terminalValue: null, resolutionContext, status: "broken" };
          const requestedModeId = requestedModes.get(collection.id);
          const selectedMode = (_a2 = collection.modes.find((mode) => mode.modeId === requestedModeId)) != null ? _a2 : collection.modes.find((mode) => mode.modeId === collection.defaultModeId);
          if (!selectedMode) return { rawAlias: { type: "VARIABLE_ALIAS", id: alias.id }, chain, terminalValue: null, resolutionContext, status: "missing-mode-value" };
          chain.push({ variableId: variable.id, variableKey: variable.key, variableName: variable.name, collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, variableType: variable.resolvedType, scopes: [...variable.scopes], modeId: selectedMode.modeId, modeName: selectedMode.name, remote: variable.remote });
          resolutionContext.push({ collectionId: collection.id, collectionName: collection.name, modeId: selectedMode.modeId, modeName: selectedMode.name, source: requestedModeId === selectedMode.modeId ? "requested" : "default" });
          const value = variable.valuesByMode[selectedMode.modeId];
          if (value === void 0) return { rawAlias: { type: "VARIABLE_ALIAS", id: alias.id }, chain, terminalValue: null, resolutionContext, status: "missing-mode-value" };
          if (!isAlias(value)) return { rawAlias: { type: "VARIABLE_ALIAS", id: alias.id }, chain, terminalValue: safeValue(value), resolutionContext, status: "resolved" };
          currentAlias = value;
        }
      }
      async function codeNameFor(alias) {
        var _a2;
        const variable = await getVariable(alias.id);
        if (!variable) return null;
        const collection = await getCollection(variable.variableCollectionId);
        return deriveCodeSyntax(variable.name, (_a2 = collection == null ? void 0 : collection.name) != null ? _a2 : "", __spreadValues({}, variable.codeSyntax)).WEB.value;
      }
      async function composeColorBuild(expression, requestedModes) {
        const raw = safeValue(expression);
        const args = composeColorArguments(expression);
        if (!args) return { status: "unresolved", raw, confidence: "none", source: "expression" };
        const [colorAlias, opacityAlias] = args;
        const [colorResolution, opacityResolution, colorName, opacityName] = await Promise.all([resolveAlias(colorAlias, requestedModes), resolveAlias(opacityAlias, requestedModes), codeNameFor(colorAlias), codeNameFor(opacityAlias)]);
        const color = parseHexColor2(colorResolution.terminalValue);
        const opacityTerminal = opacityResolution.chain[opacityResolution.chain.length - 1];
        const opacityScale = opacityTerminal ? cohortScales.get(cohortKey({ key: opacityTerminal.collectionKey, id: opacityTerminal.collectionId }, opacityTerminal.variableName)) : void 0;
        const opacityRaw = opacityResolution.terminalValue;
        const opacity = typeof opacityRaw === "number" && (opacityScale == null ? void 0 : opacityScale.status) === "resolved" ? rounded(opacityScale.sourceScale === "percent-0-100" ? opacityRaw / 100 : opacityRaw) : null;
        if (colorResolution.status !== "resolved" || opacityResolution.status !== "resolved" || !color || opacity === null || !colorName || !opacityName) return { status: "unresolved", raw, confidence: "none", source: "expression" };
        return __spreadProps(__spreadValues({ status: "resolved", raw, css: `rgb(from var(${colorName}) r g b / var(${opacityName}))`, literal: rgbaBytesToHex2(__spreadProps(__spreadValues({}, color), { a: color.a * opacity })), conversionStrategy: "compose-color" }, (opacityScale == null ? void 0 : opacityScale.sourceScale) ? { sourceScale: opacityScale.sourceScale } : {}), { confidence: "high", source: "expression" });
      }
      async function colorBuild(rawValue, alias, requestedModes) {
        var _a2;
        const terminal = (_a2 = alias == null ? void 0 : alias.terminalValue) != null ? _a2 : safeValue(rawValue);
        if (isComposeColorExpression(terminal)) return composeColorBuild(terminal, requestedModes);
        const literal = parseHexColor2(terminal);
        if (!literal) return { status: "unresolved", raw: safeValue(rawValue), confidence: "none", source: "unresolved" };
        if (isAlias(rawValue)) {
          const name = await codeNameFor(rawValue);
          if (!name || (alias == null ? void 0 : alias.status) !== "resolved") return { status: "unresolved", raw: safeValue(rawValue), confidence: "none", source: "unresolved" };
          return { status: "resolved", raw: safeValue(rawValue), css: `var(${name})`, literal: rgbaBytesToHex2(literal), conversionStrategy: "variable-reference", confidence: "high", source: "inherited" };
        }
        return { status: "resolved", raw: safeValue(rawValue), css: rgbaBytesToHex2(literal), literal: rgbaBytesToHex2(literal), confidence: "high", source: "type" };
      }
      async function enrichAliases(value) {
        if (isAlias(value)) {
          usageFor(value.id).styleBindings += 1;
          return __spreadProps(__spreadValues({}, value), { resolution: await resolveAlias(value, /* @__PURE__ */ new Map()) });
        }
        if (Array.isArray(value)) return Promise.all(value.map(enrichAliases));
        if (typeof value !== "object" || value === null || "r" in value && "g" in value && "b" in value) return safeValue(value);
        const result = {};
        for (const [key, child] of Object.entries(value)) result[key] = await enrichAliases(child);
        return result;
      }
      async function bindingRecord(alias) {
        var _a2;
        if (!alias) return void 0;
        const variable = await getVariable(alias.id);
        const collection = variable ? await getCollection(variable.variableCollectionId) : null;
        const resolution = await resolveAlias(alias, /* @__PURE__ */ new Map());
        return __spreadProps(__spreadValues(__spreadValues({
          variableId: alias.id
        }, variable ? { variableKey: variable.key, variableName: variable.name, codeSyntax: deriveCodeSyntax(variable.name, (_a2 = collection == null ? void 0 : collection.name) != null ? _a2 : "", __spreadValues({}, variable.codeSyntax)) } : {}), collection ? { collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name } : {}), {
          resolution
        });
      }
      const FONT_WEIGHT_MAP = {
        thin: 100,
        hairline: 100,
        extralight: 200,
        "extra light": 200,
        ultralight: 200,
        "ultra light": 200,
        light: 300,
        regular: 400,
        normal: 400,
        book: 400,
        roman: 400,
        medium: 500,
        semibold: 600,
        "semi bold": 600,
        demibold: 600,
        "demi bold": 600,
        bold: 700,
        extrabold: 800,
        "extra bold": 800,
        ultrabold: 800,
        "ultra bold": 800,
        black: 900,
        heavy: 900,
        extrablack: 950,
        "extra black": 950,
        ultrablack: 950,
        "ultra black": 950
      };
      async function textStyleTypeRamp(style) {
        const bindings = style.boundVariables;
        const size = typeof style.fontSize === "number" && Number.isFinite(style.fontSize) ? style.fontSize : null;
        const property = async (name, raw, build) => {
          const binding = await bindingRecord(bindings == null ? void 0 : bindings[name]);
          return __spreadProps(__spreadValues({ developerName: name, status: binding ? "bound" : "raw" }, binding ? { binding } : {}), { rawFigma: safeValue(raw), build });
        };
        const fontSizeBuild = size === null ? { status: "unresolved" } : { status: "resolved", value: rounded(size / 16), unit: "rem", css: rounded(size / 16) + "rem", sourcePx: size, conversionStrategy: "divide-by-root-font-size", rootFontSizePx: 16 };
        let lineHeightBuild = { status: "unresolved" };
        {
          const value = style.lineHeight;
          if (value.unit === "AUTO") lineHeightBuild = { status: "resolved", value: "AUTO", unit: "AUTO", css: "normal", cssProperty: "line-height", conversionStrategy: "preserve-auto", buildReady: true };
          else if (value.unit === "PERCENT") lineHeightBuild = __spreadProps(__spreadValues({ status: "resolved", value: rounded(value.value / 100), unit: "unitless", css: String(rounded(value.value / 100)), cssProperty: "line-height", percentageValue: value.value }, size === null ? {} : { computedPx: rounded(size * value.value / 100) }), { conversionStrategy: "divide-by-100", buildReady: true });
          else if (value.unit === "PIXELS") lineHeightBuild = size === null ? { status: "unresolved", sourcePx: value.value } : { status: "resolved", value: rounded(value.value / size), unit: "unitless", css: String(rounded(value.value / size)), cssProperty: "line-height", sourcePx: value.value, conversionStrategy: "divide-by-associated-font-size", associatedFontSizePx: size, buildReady: true };
        }
        let letterSpacingBuild = { status: "unresolved" };
        {
          const value = style.letterSpacing;
          if (value.unit === "PIXELS") letterSpacingBuild = size === null ? { status: "unresolved", sourcePx: value.value } : { status: "resolved", value: rounded(value.value / size), unit: "em", css: rounded(value.value / size) + "em", cssProperty: "letter-spacing", sourcePx: value.value, conversionStrategy: "divide-by-associated-font-size", associatedFontSizePx: size, buildReady: true };
          else if (value.unit === "PERCENT") letterSpacingBuild = { status: "resolved", value: value.value, unit: "%", css: value.value + "%", cssProperty: "letter-spacing", conversionStrategy: "preserve-percent", buildReady: true };
        }
        const weightResolution = resolveNumericWeight2(style.fontName.style);
        const fontWeightBuild = {
          status: "resolved",
          value: weightResolution.numeric,
          unit: "numeric",
          css: String(weightResolution.numeric),
          cssProperty: "font-weight",
          sourceStyleName: style.fontName.style,
          confidence: weightResolution.confidence,
          buildReady: true
        };
        return {
          policyVersion: TYPE_RAMP_POLICY_VERSION,
          fontSize: await property("fontSize", style.fontSize, __spreadValues(__spreadValues({}, fontSizeBuild), fontSizeBuild.status === "resolved" ? { cssProperty: "font-size", buildReady: true } : {})),
          lineHeight: await property("lineHeight", style.lineHeight, lineHeightBuild),
          letterSpacing: await property("letterSpacing", style.letterSpacing, letterSpacingBuild),
          fontFamily: { developerName: "fontFamily", status: "raw", rawFigma: style.fontName.family, build: { status: "resolved", value: style.fontName.family, unit: "font-family", css: '"' + style.fontName.family + '"', cssProperty: "font-family", buildReady: true } },
          fontStyle: { developerName: "fontStyle", status: "raw", rawFigma: style.fontName.style, build: { status: "resolved", value: style.fontName.style, unit: "font-style" } },
          fontWeight: { developerName: "fontWeight", status: "raw", rawFigma: style.fontName.style, build: fontWeightBuild },
          paragraphSpacing: await property("paragraphSpacing", style.paragraphSpacing, { status: "resolved", value: rounded(style.paragraphSpacing / 16), unit: "rem", css: rounded(style.paragraphSpacing / 16) + "rem", conversionStrategy: "divide-by-root-font-size" }),
          paragraphIndent: await property("paragraphIndent", style.paragraphIndent, { status: "resolved", value: rounded(style.paragraphIndent / 16), unit: "rem", css: rounded(style.paragraphIndent / 16) + "rem", conversionStrategy: "divide-by-root-font-size" }),
          textCase: await property("textCase", style.textCase, textCaseBuild2(style.textCase)),
          textDecoration: await property("textDecoration", style.textDecoration, textDecorationBuild2(style.textDecoration)),
          textDecorationDetail: await property("textDecorationDetail", style.textDecoration, buildTextDecorationDetail2(style))
        };
      }
      const TEXT_CASE_MAP = { UPPER: "uppercase", LOWER: "lowercase", TITLE: "capitalize", SMALL_CAPS: "small-caps", SMALL_CAPS_FORCED: "small-caps", ORIGINAL: "none" };
      const TEXT_DECORATION_MAP = { UNDERLINE: "underline", STRIKETHROUGH: "line-through", NONE: "none" };
      const FONT_STACK_FALLBACKS = {
        // Sans-serif families
        "Inter": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "Roboto", '"Helvetica Neue"', "Arial", "sans-serif"],
        "Roboto": ["Roboto", "system-ui", "-apple-system", '"Segoe UI"', '"Helvetica Neue"', "Arial", "sans-serif"],
        "SF Pro": ['"SF Pro"', "system-ui", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "Roboto", "sans-serif"],
        "Helvetica Neue": ['"Helvetica Neue"', "Helvetica", "Arial", "sans-serif"],
        "Arial": ["Arial", '"Helvetica Neue"', "Helvetica", "sans-serif"]
      };
      const GENERIC_FAMILIES = {
        sansSerif: ["system-ui", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "Roboto", '"Helvetica Neue"', "Arial", "sans-serif"],
        serif: ["Georgia", '"Times New Roman"', '"Noto Serif"', "serif"],
        monospace: ['"SF Mono"', '"Fira Code"', '"Cascadia Code"', "Consolas", '"Courier New"', "monospace"]
      };
      const familyVarLookup = /* @__PURE__ */ new Map();
      async function resolveEffectTokens(effect) {
        var _a2;
        const bv = effect.boundVariables;
        if (!bv) return {};
        const tokens = {};
        for (const [key, alias] of Object.entries(bv)) {
          if (!isAlias(alias)) continue;
          const variable = await getVariable(alias.id);
          if (!variable) continue;
          const collection = await getCollection(variable.variableCollectionId);
          const webName = deriveCodeSyntax(variable.name, (_a2 = collection == null ? void 0 : collection.name) != null ? _a2 : "", __spreadValues({}, variable.codeSyntax)).WEB.value;
          const token = { name: webName, variableId: variable.id };
          if (key === "color") tokens.color = token;
          else if (key === "radius") tokens.radius = token;
          else if (key === "spread") tokens.spread = token;
          else if (key === "offsetX") tokens.offsetX = token;
          else if (key === "offsetY") tokens.offsetY = token;
        }
        return tokens;
      }
      async function assembleEffectCssClass(styleName, effects, fallbackCssByVariableId2 = /* @__PURE__ */ new Map()) {
        const selector = deriveStyleClassName2(styleName, "effect");
        const grouped = {};
        const allDeclarations = [];
        const allRefs = [];
        for (const effect of effects) {
          const tokens = await resolveEffectTokens(effect);
          const result = effectToCss2(effect, tokens, fallbackCssByVariableId2);
          if (!result) continue;
          if (!grouped[result.cssProperty]) grouped[result.cssProperty] = [];
          grouped[result.cssProperty].push(result.css);
          for (const ref of result.variableReferences) allRefs.push(ref);
        }
        for (const prop of Object.keys(grouped)) {
          const separator = prop === "box-shadow" ? ", " : " ";
          allDeclarations.push(prop + ": " + grouped[prop].join(separator));
        }
        const css = allDeclarations.length > 0 ? selector + " {\n" + allDeclarations.map((d) => "  " + d + ";").join("\n") + "\n}" : "";
        const effectDetails = [];
        for (const e of effects) {
          if (e.visible) {
            const t = await resolveEffectTokens(e);
            effectDetails.push(effectToCss2(e, t, fallbackCssByVariableId2));
          }
        }
        return { selector, declarations: allDeclarations, variableReferences: allRefs, css, buildReady: allDeclarations.length > 0, effects: effectDetails.filter(Boolean) };
      }
      async function resolveGridTokens(grid) {
        var _a2;
        const bv = grid.boundVariables;
        if (!bv) return {};
        const tokens = {};
        for (const [key, alias] of Object.entries(bv)) {
          if (!isAlias(alias)) continue;
          const variable = await getVariable(alias.id);
          if (!variable) continue;
          const collection = await getCollection(variable.variableCollectionId);
          const webName = deriveCodeSyntax(variable.name, (_a2 = collection == null ? void 0 : collection.name) != null ? _a2 : "", __spreadValues({}, variable.codeSyntax)).WEB.value;
          const token = { name: webName, variableId: variable.id };
          if (key === "gutterSize") tokens.gutterSize = token;
          else if (key === "count") tokens.count = token;
          else if (key === "offset") tokens.offset = token;
          else if (key === "sectionSize") tokens.sectionSize = token;
        }
        return tokens;
      }
      async function assembleGridCssClass(styleName, grids, fallbackCssByVariableId2 = /* @__PURE__ */ new Map()) {
        var _a2, _b2, _c2, _d2, _e2, _f2, _g2, _h2, _i2, _j2;
        const selector = deriveStyleClassName2(styleName, "grid");
        const declarations = [];
        const allRefs = [];
        const gridSpecs = [];
        for (const grid of grids) {
          if (!grid.visible) continue;
          const tokens = await resolveGridTokens(grid);
          if (grid.pattern === "COLUMNS") {
            const count = grid.count > 0 ? grid.count : "auto-fill";
            const colWidth = grid.sectionSize > 0 ? grid.sectionSize + "px" : "1fr";
            const template = typeof count === "number" ? "repeat(" + count + ", 1fr)" : "repeat(" + count + ", minmax(" + colWidth + ", 1fr))";
            declarations.push("display: grid");
            declarations.push("grid-template-columns: " + template);
            if (grid.gutterSize > 0 || tokens.gutterSize) {
              const fallback = grid.gutterSize + "px";
              if (tokens.gutterSize) {
                allRefs.push(tokens.gutterSize.name);
                declarations.push("column-gap: var(" + tokens.gutterSize.name + ", " + ((_a2 = fallbackCssByVariableId2.get(tokens.gutterSize.variableId)) != null ? _a2 : fallback) + ")");
              } else declarations.push("column-gap: " + fallback);
            }
            if (grid.offset > 0 || tokens.offset) {
              if (grid.alignment !== "STRETCH") {
                const fallback = grid.offset + "px";
                if (tokens.offset) {
                  allRefs.push(tokens.offset.name);
                  declarations.push("padding-inline: var(" + tokens.offset.name + ", " + ((_b2 = fallbackCssByVariableId2.get(tokens.offset.variableId)) != null ? _b2 : fallback) + ")");
                } else declarations.push("padding-inline: " + fallback);
              }
            }
            gridSpecs.push({ pattern: "columns", count: grid.count, gutter: grid.gutterSize, gutterToken: ((_c2 = tokens.gutterSize) == null ? void 0 : _c2.name) || null, offset: grid.offset, offsetToken: ((_d2 = tokens.offset) == null ? void 0 : _d2.name) || null, sectionSize: grid.sectionSize, alignment: grid.alignment.toLowerCase(), cssProperty: "grid-template-columns", css: template });
          } else if (grid.pattern === "ROWS") {
            const count = grid.count > 0 ? grid.count : "auto-fill";
            const template = typeof count === "number" ? "repeat(" + count + ", 1fr)" : "repeat(" + count + ", auto)";
            declarations.push("grid-template-rows: " + template);
            if (grid.gutterSize > 0 || tokens.gutterSize) {
              const fallback = grid.gutterSize + "px";
              if (tokens.gutterSize) {
                allRefs.push(tokens.gutterSize.name);
                declarations.push("row-gap: var(" + tokens.gutterSize.name + ", " + ((_e2 = fallbackCssByVariableId2.get(tokens.gutterSize.variableId)) != null ? _e2 : fallback) + ")");
              } else declarations.push("row-gap: " + fallback);
            }
            if (grid.offset > 0 || tokens.offset) {
              const fallback = grid.offset + "px";
              if (tokens.offset) {
                allRefs.push(tokens.offset.name);
                declarations.push("padding-block: var(" + tokens.offset.name + ", " + ((_f2 = fallbackCssByVariableId2.get(tokens.offset.variableId)) != null ? _f2 : fallback) + ")");
              } else declarations.push("padding-block: " + fallback);
            }
            gridSpecs.push({ pattern: "rows", count: grid.count, gutter: grid.gutterSize, gutterToken: ((_g2 = tokens.gutterSize) == null ? void 0 : _g2.name) || null, offset: grid.offset, offsetToken: ((_h2 = tokens.offset) == null ? void 0 : _h2.name) || null, alignment: grid.alignment.toLowerCase(), cssProperty: "grid-template-rows", css: template });
          } else if (grid.pattern === "GRID") {
            if (grid.sectionSize > 0) {
              declarations.push("display: grid");
              declarations.push("grid-template-columns: repeat(auto-fill, " + grid.sectionSize + "px)");
              if (grid.gutterSize > 0 || tokens.gutterSize) {
                const fallback = grid.gutterSize + "px";
                if (tokens.gutterSize) {
                  allRefs.push(tokens.gutterSize.name);
                  declarations.push("gap: var(" + tokens.gutterSize.name + ", " + ((_i2 = fallbackCssByVariableId2.get(tokens.gutterSize.variableId)) != null ? _i2 : fallback) + ")");
                } else declarations.push("gap: " + fallback);
              }
            }
            gridSpecs.push({ pattern: "grid", cellSize: grid.sectionSize, gutter: grid.gutterSize, gutterToken: ((_j2 = tokens.gutterSize) == null ? void 0 : _j2.name) || null, cssProperty: "grid-template-columns", css: "repeat(auto-fill, " + grid.sectionSize + "px)" });
          }
        }
        const css = declarations.length > 0 ? selector + " {\n" + declarations.map((d) => "  " + d + ";").join("\n") + "\n}" : "";
        return { selector, declarations, variableReferences: allRefs, css, buildReady: declarations.length > 0, grids: gridSpecs };
      }
      const [localCollections, paintStyles, textStyles, effectStyles, gridStyles] = await Promise.all([
        figma.variables.getLocalVariableCollectionsAsync(),
        figma.getLocalPaintStylesAsync(),
        figma.getLocalTextStylesAsync(),
        figma.getLocalEffectStylesAsync(),
        figma.getLocalGridStylesAsync()
      ]);
      for (const collection of localCollections) collectionCache.set(collection.id, collection);
      let loadedPages = 0;
      const specEntries = [];
      const builtReferenceEntries = [];
      const annotationsByNode = {};
      const mixedStrokeCaps = [];
      const componentEntries = [];
      for (const page of figma.root.children) {
        await page.loadAsync();
        const nodes = page.findAll();
        loadedPages += 1;
        const builtReferenceIds = /* @__PURE__ */ new Set();
        for (const node of nodes) {
          let inReference = false;
          for (let up = node.parent; up && up.type !== "PAGE"; up = up.parent) if (builtReferenceIds.has(up.id)) {
            inReference = true;
            break;
          }
          if (inReference) continue;
          const kind = nodeKind(node.type);
          if (kind === "spec") {
            specEntries.push(await readSpec(node, figma.spec));
            continue;
          }
          if (kind === "builtReference") {
            builtReferenceEntries.push({ id: node.id, name: node.name, type: node.type });
            builtReferenceIds.add(node.id);
            continue;
          }
          const componentItem = componentEntry(node, page.name);
          if (componentItem) componentEntries.push(componentItem);
          if ("boundVariables" in node && node.boundVariables) recordAliases2(node.boundVariables, node);
          if ("annotations" in node && node.annotations.length > 0) annotationsByNode[node.id] = annotationEntries(node);
          if ("strokeCap" in node && node.strokeCap === figma.mixed) mixedStrokeCaps.push(node.id);
        }
        figma.ui.postMessage({ type: "progress", runId, current: loadedPages, total: figma.root.children.length, pageName: page.name });
      }
      const hasSpecsOrBuiltReference = specEntries.length + builtReferenceEntries.length > 0;
      const hasAnnotations = Object.keys(annotationsByNode).length > 0;
      const hasComponents = componentEntries.length > 0;
      const exportSchemaVersion = hasComponents ? EXPORT_SCHEMA_VERSION_WITH_COMPONENTS : hasAnnotations || mixedStrokeCaps.length > 0 ? EXPORT_SCHEMA_VERSION_WITH_ANNOTATIONS : hasSpecsOrBuiltReference ? EXPORT_SCHEMA_VERSION_WITH_SPECS : EXPORT_SCHEMA_VERSION;
      const otherSchemaChangeNote = hasAnnotations || mixedStrokeCaps.length > 0 ? ANNOTATIONS_SCHEMA_CHANGE_NOTE : hasSpecsOrBuiltReference ? SPECS_SCHEMA_CHANGE_NOTE : SCHEMA_CHANGE_NOTE;
      const schemaChangeNote = hasComponents ? otherSchemaChangeNote + " " + COMPONENTS_SCHEMA_CHANGE_NOTE : otherSchemaChangeNote;
      for (const collection of localCollections) {
        for (const variableId of collection.variableIds) {
          const variable = await getVariable(variableId);
          if (!variable || variable.resolvedType !== "STRING") continue;
          const groupLower = variable.name.split("/").slice(0, -1).map((g) => g.toLowerCase());
          if (!groupLower.includes("family")) continue;
          const vals = collection.isExtension ? await variable.valuesByModeForCollectionAsync(collection) : variable.valuesByMode;
          const defaultVal = vals[collection.defaultModeId];
          if (typeof defaultVal === "string" && defaultVal.trim()) {
            const webName = deriveCodeSyntax(variable.name, collection.name, __spreadValues({}, variable.codeSyntax)).WEB.value;
            familyVarLookup.set(defaultVal.trim(), webName);
          }
        }
      }
      const styleGroups = { PAINT: paintStyles, TEXT: textStyles, EFFECT: effectStyles, GRID: gridStyles };
      const styleConsumers = /* @__PURE__ */ new Map();
      const rawStyleValues = /* @__PURE__ */ new Map();
      const rawStyleObjects = /* @__PURE__ */ new Map();
      const styles = { PAINT: [], TEXT: [], EFFECT: [], GRID: [] };
      for (const type of ["PAINT", "TEXT", "EFFECT", "GRID"]) for (const style of styleGroups[type]) {
        const consumers = await style.getStyleConsumersAsync();
        styleConsumers.set(style.id, consumers);
        let rawProperties;
        if (style.type === "PAINT") rawProperties = { paints: style.paints, boundVariables: style.boundVariables };
        else if (style.type === "TEXT") rawProperties = { fontFamily: style.fontName.family, fontStyle: style.fontName.style, fontSize: style.fontSize, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing, paragraphSpacing: style.paragraphSpacing, paragraphIndent: style.paragraphIndent, textCase: style.textCase, textDecoration: style.textDecoration, textDecorationDetail: buildTextDecorationDetail2(style).value, boundVariables: style.boundVariables };
        else if (style.type === "EFFECT") rawProperties = { effects: style.effects, boundVariables: style.boundVariables };
        else rawProperties = { layoutGrids: style.layoutGrids, boundVariables: style.boundVariables };
        rawStyleValues.set(style.id, rawProperties);
        rawStyleObjects.set(style.id, style);
        const path = pathParts(style.name);
        const consumerMap = /* @__PURE__ */ new Map();
        for (const consumer of consumers) addConsumer(consumerMap, consumer.node, 1);
        const pages = new Set([...consumerMap.values()].map((consumer) => consumer.pageId).filter(Boolean));
        const properties = await enrichAliases(rawProperties);
        const typeRamp = style.type === "TEXT" ? await textStyleTypeRamp(style) : void 0;
        if (style.type === "TEXT") properties.typography = contextualTypography(style.fontSize, style.lineHeight, style.letterSpacing);
        let cssClass;
        let fontStack;
        let fontStackCss;
        const typePrefix = style.type === "EFFECT" ? "effect" : style.type === "GRID" ? "grid" : void 0;
        const styleCodeSyntax = { className: deriveStyleClassName2(style.name, typePrefix) };
        if (style.type === "TEXT" && typeRamp) {
          cssClass = assembleTextCssClass2(style.name, typeRamp);
          fontStack = fontStackFor2(style.fontName.family);
          fontStackCss = fontStack.join(", ");
        } else if (style.type === "EFFECT") {
          cssClass = await assembleEffectCssClass(style.name, style.effects);
        } else if (style.type === "GRID") {
          cssClass = await assembleGridCssClass(style.name, style.layoutGrids);
        }
        styles[type].push(__spreadProps(__spreadValues(__spreadProps(__spreadValues(__spreadValues({ id: style.id, key: style.key, name: style.name, group: path.group, leafName: path.leafName, description: style.description, descriptionMarkdown: style.descriptionMarkdown, remote: style.remote, publishStatus: await publishStatus(style), properties }, typeRamp ? { typeRamp } : {}), cssClass ? { cssClass } : {}), { codeSyntax: styleCodeSyntax }), fontStack ? { fontStack, fontStackCss } : {}), { rawStyleProperties: rawStyleProperties(rawProperties), consumerCount: consumerMap.size, consumerPageCount: pages.size, topConsumers: rankedConsumers(consumerMap) }));
      }
      const collections = [];
      const variableState = [];
      const variableSnapshots = [];
      const deviceWidths = /* @__PURE__ */ new Map();
      const deviceHeights = /* @__PURE__ */ new Map();
      let widthRefVar = null;
      let heightRefVar = null;
      for (const candidateCollection of localCollections) {
        for (const variableId of candidateCollection.variableIds) {
          const candidate = await getVariable(variableId);
          if (!candidate) continue;
          const nameWords = words(candidate.name);
          const lastTwo = nameWords.slice(-2).join("/");
          const isWidth = lastTwo === "device/width";
          const isHeight = (nameWords.includes("device") || nameWords.includes("screen")) && nameWords.includes("height") && nameWords.includes("full");
          if (!isWidth && !isHeight) continue;
          if (isWidth) widthRefVar = candidate;
          if (isHeight) heightRefVar = candidate;
          const values = candidateCollection.isExtension ? await candidate.valuesByModeForCollectionAsync(candidateCollection) : candidate.valuesByMode;
          for (const mode of candidateCollection.modes) {
            const raw = values[mode.modeId];
            const resolved = isAlias(raw) ? (await resolveAlias(raw, /* @__PURE__ */ new Map([[candidateCollection.id, mode.modeId]]))).terminalValue : raw;
            if (typeof resolved !== "number" || !Number.isFinite(resolved)) continue;
            const target = isWidth ? deviceWidths : deviceHeights;
            target.set(mode.modeId, resolved);
            const family = words(mode.name)[0];
            if (family === "sm" || family === "md" || family === "lg" || family === "xl") target.set(family, resolved);
          }
        }
      }
      const viewportEligibleGroups = /* @__PURE__ */ new Map();
      const viewportEligibleNames = /* @__PURE__ */ new Set();
      if (widthRefVar) viewportEligibleNames.add(widthRefVar.name);
      if (heightRefVar) {
        const p = heightRefVar.name.split("/").slice(0, -1).join("/");
        if (p) viewportEligibleGroups.set(p, "height");
        viewportEligibleNames.add(heightRefVar.name);
      }
      const viewportDescriptionValidation = [];
      for (const col of localCollections) {
        for (const vid of col.variableIds) {
          const v = await getVariable(vid);
          if (!(v == null ? void 0 : v.description)) continue;
          const vp = parseViewportDescription(v.description);
          if (vp) {
            const prefix = v.name.split("/").slice(0, -1).join("/");
            if (prefix && !viewportEligibleGroups.has(prefix)) viewportEligibleGroups.set(prefix, vp.axis);
          }
        }
      }
      const cohortValues = /* @__PURE__ */ new Map();
      const addCohortValue = (key, value) => {
        var _a2;
        if (typeof value !== "number" || !Number.isFinite(value)) return;
        const values = (_a2 = cohortValues.get(key)) != null ? _a2 : [];
        values.push(value);
        cohortValues.set(key, values);
      };
      for (const candidateCollection of localCollections) for (const variableId of candidateCollection.variableIds) {
        const variable = await getVariable(variableId);
        if (!variable || variable.resolvedType !== "FLOAT") continue;
        const values = candidateCollection.isExtension ? await variable.valuesByModeForCollectionAsync(candidateCollection) : variable.valuesByMode;
        for (const mode of candidateCollection.modes) {
          const raw = values[mode.modeId];
          if (isAlias(raw)) {
            const resolution = await resolveAlias(raw, /* @__PURE__ */ new Map([[candidateCollection.id, mode.modeId]]));
            const terminal = resolution.chain[resolution.chain.length - 1];
            if (terminal) addCohortValue(cohortKey({ key: terminal.collectionKey, id: terminal.collectionId }, terminal.variableName), resolution.terminalValue);
          } else addCohortValue(cohortKey(candidateCollection, variable.name), raw);
        }
      }
      const cohortScales = new Map([...cohortValues].map(([key, values]) => [key, inferScale(values)]));
      const collectionVarByName = /* @__PURE__ */ new Map();
      for (const coll of localCollections) {
        const nameMap = /* @__PURE__ */ new Map();
        for (const vid of coll.variableIds) {
          const v = await getVariable(vid);
          if (v && v.resolvedType === "FLOAT") nameMap.set(v.name, v);
        }
        collectionVarByName.set(coll.id, nameMap);
      }
      async function resolveFontSizeForMode(fsVar, collection, modeId) {
        const ext = collection.isExtension ? collection : null;
        const values = ext ? await fsVar.valuesByModeForCollectionAsync(collection) : fsVar.valuesByMode;
        const raw = values[modeId];
        if (typeof raw === "number") return raw;
        if (isAlias(raw)) {
          const resolution = await resolveAlias(raw, /* @__PURE__ */ new Map([[collection.id, modeId]]));
          if (typeof resolution.terminalValue === "number") return resolution.terminalValue;
        }
        return void 0;
      }
      for (const collection of localCollections) {
        const extension = collection.isExtension ? collection : null;
        const collectionModeMapping = modeMappings(collection.name, collection.modes, deviceWidths, deviceHeights);
        const modes = collection.modes.map((mode) => {
          var _a2;
          const parentModeId = (_a2 = extension == null ? void 0 : extension.modes.find((item) => item.modeId === mode.modeId)) == null ? void 0 : _a2.parentModeId;
          return __spreadValues({ id: mode.modeId, name: mode.name }, parentModeId ? { parentModeId } : {});
        });
        const exportVariables = [];
        for (const variableId of collection.variableIds) {
          const variable = await getVariable(variableId);
          if (!variable) continue;
          const effectiveValues = collection.isExtension ? await variable.valuesByModeForCollectionAsync(collection) : variable.valuesByMode;
          const drafts = [];
          for (const mode of collection.modes) {
            const raw = effectiveValues[mode.modeId];
            const overridden = extension !== null && Object.prototype.hasOwnProperty.call((_a = extension.variableOverrides[variable.id]) != null ? _a : {}, mode.modeId);
            const inherited = extension !== null && !overridden;
            let alias;
            recordDependencies2(raw);
            if (isAlias(raw)) alias = await resolveAlias(raw, /* @__PURE__ */ new Map([[collection.id, mode.modeId]]));
            const parentModeId = (_b = extension == null ? void 0 : extension.modes.find((item) => item.modeId === mode.modeId)) == null ? void 0 : _b.parentModeId;
            const terminalValue = alias ? alias.terminalValue : raw;
            drafts.push(__spreadProps(__spreadValues(__spreadValues(__spreadValues({ mode, raw }, alias ? { alias } : {}), typeof terminalValue === "number" ? { numericValue: terminalValue } : {}), parentModeId ? { parentModeId } : {}), { inherited, overridden }));
          }
          const associatedFontSizeVar = findAssociatedFontSizeVar2(variable.name, collection.id);
          const fontSizePerMode = /* @__PURE__ */ new Map();
          if (associatedFontSizeVar) {
            for (const draft of drafts) {
              fontSizePerMode.set(draft.mode.modeId, await resolveFontSizeForMode(associatedFontSizeVar, collection, draft.mode.modeId));
            }
          }
          const hintFor = (draft, value) => {
            var _a2, _b2, _c2;
            const terminal = (_a2 = draft.alias) == null ? void 0 : _a2.chain[draft.alias.chain.length - 1];
            const inheritedFrom = terminal ? { variableId: terminal.variableId, variableKey: terminal.variableKey, variableName: terminal.variableName, collectionId: terminal.collectionId, collectionKey: terminal.collectionKey, collectionName: terminal.collectionName, resolutionStatus: draft.alias.status } : void 0;
            const scaleKey = terminal ? cohortKey({ key: terminal.collectionKey, id: terminal.collectionId }, terminal.variableName) : cohortKey(collection, variable.name);
            const scale = cohortScales.get(scaleKey);
            const fontSize = fontSizePerMode.get(draft.mode.modeId);
            return inferUnitHint((_b2 = terminal == null ? void 0 : terminal.variableType) != null ? _b2 : variable.resolvedType, (_c2 = terminal == null ? void 0 : terminal.scopes) != null ? _c2 : variable.scopes, terminal ? terminal.variableName + "/" + terminal.collectionName : variable.name, value, fontSize, scale, inheritedFrom);
          };
          const modeValues = [];
          for (const draft of drafts) {
            const unitHint = hintFor(draft, draft.numericValue);
            const raw = safeValue(draft.raw);
            const requestedModes = /* @__PURE__ */ new Map([[collection.id, draft.mode.modeId]]);
            (_c = draft.alias) == null ? void 0 : _c.resolutionContext.forEach((context) => requestedModes.set(context.collectionId, context.modeId));
            const build = variable.resolvedType === "COLOR" ? await colorBuild(draft.raw, draft.alias, requestedModes) : buildCell((_d = draft.numericValue) != null ? _d : raw, unitHint);
            modeValues.push(__spreadProps(__spreadValues(__spreadProps(__spreadValues({ modeId: draft.mode.modeId, modeName: draft.mode.name }, draft.parentModeId ? { parentModeId: draft.parentModeId } : {}), { raw }), draft.alias ? { alias: draft.alias } : {}), { unitHint, build, effective: true, inherited: draft.inherited, overridden: draft.overridden }));
          }
          const comparison = modeValues.map((item) => {
            var _a2, _b2;
            return canonicalSerialize((_b2 = (_a2 = item.alias) == null ? void 0 : _a2.terminalValue) != null ? _b2 : item.raw);
          });
          const path = pathParts(variable.name);
          const itemUsage = usageFor(variable.id);
          const codeSyntax = deriveCodeSyntax(variable.name, collection.name, __spreadValues({}, variable.codeSyntax));
          const derivedCodeNames = deriveCodeSyntax(variable.name, collection.name, {});
          const exported = {
            id: variable.id,
            key: variable.key,
            name: variable.name,
            group: path.group,
            leafName: path.leafName,
            type: variable.resolvedType,
            description: variable.description,
            scopes: [...variable.scopes],
            hiddenFromPublishing: variable.hiddenFromPublishing,
            effectivelyHiddenFromPublishing: collection.hiddenFromPublishing || variable.hiddenFromPublishing,
            remote: variable.remote,
            publishStatus: await publishStatus(variable),
            codeSyntax,
            unitHint: hintFor(drafts[0]),
            modes: modeValues,
            differsAcrossModes: new Set(comparison).size > 1,
            usage: { variableId: variable.id, variableName: variable.name, directBindingOccurrences: itemUsage.directOccurrences, directBindingUniqueConsumerNodes: 0, directBindingPageCount: 0, dependencyReferences: itemUsage.dependencies, styleDefinitionBindings: itemUsage.styleBindings, styleMediatedUniqueConsumerNodes: 0, styleMediatedPageCount: 0, topConsumers: [] }
          };
          const isDimensional = variable.resolvedType === "FLOAT" && (variable.scopes.some((s) => ["GAP", "WIDTH_HEIGHT", "FONT_SIZE", "LINE_HEIGHT", "LETTER_SPACING", "CORNER_RADIUS"].includes(s)) || /gap|grid|spacing|padding|margin|size|font|radius|dimension|device|viewport/i.test(variable.name));
          const numericModeValues = drafts.map((d) => d.numericValue).filter((v) => v !== void 0);
          const modeValuesVary = numericModeValues.length > 1 && numericModeValues.some((v) => Math.abs(v - numericModeValues[0]) > 1e-4);
          const hasViewportContext = collectionModeMapping.some((m) => m.widthPx !== null || m.heightPx !== null);
          const varGroupPrefix = variable.name.split("/").slice(0, -1).join("/");
          const isViewportEligible = viewportEligibleNames.has(variable.name) || viewportEligibleGroups.has(varGroupPrefix);
          if (isDimensional && drafts.length > 1) {
            if (!modeValuesVary) {
              const fixedRem = numericModeValues.length > 0 ? rounded(numericModeValues[0] / 16) : null;
              exported.responsiveBehavior = { policyVersion: RESPONSIVE_POLICY_VERSION, rules: [fixedRem !== null ? fixedRule("default", [], fixedRem) : { layoutVariant: "default", strategy: "fixed", samples: [] }] };
            } else if (hasViewportContext) {
              const samples = drafts.map((draft, index) => {
                var _a2, _b2, _c2, _d2, _e2;
                const mapping = collectionModeMapping[index];
                return { modeId: draft.mode.modeId, modeName: draft.mode.name, family: (_a2 = mapping == null ? void 0 : mapping.family) != null ? _a2 : null, widthPx: (_b2 = mapping == null ? void 0 : mapping.widthPx) != null ? _b2 : null, heightPx: (_c2 = mapping == null ? void 0 : mapping.heightPx) != null ? _c2 : null, layoutVariant: (_d2 = mapping == null ? void 0 : mapping.layoutVariant) != null ? _d2 : "default", rawPx: (_e2 = draft.numericValue) != null ? _e2 : null, buildRem: draft.numericValue === void 0 ? null : rounded(draft.numericValue / 16) };
              });
              const rules = responsiveRules(samples, isViewportEligible);
              if (rules.some((r) => r.strategy !== "fixed" && r.strategy !== "sample-only")) {
                exported.responsiveBehavior = { policyVersion: RESPONSIVE_POLICY_VERSION, rules };
              }
            }
            const descVp = parseViewportDescription(variable.description);
            if (descVp) {
              const vpRule = (_e = exported.responsiveBehavior) == null ? void 0 : _e.rules.find((r) => r.strategy === "viewport-width" || r.strategy === "viewport-height");
              if (vpRule && vpRule.viewportFraction !== void 0) {
                const derivedPercent = Math.round(vpRule.viewportFraction * 100);
                viewportDescriptionValidation.push({ variable: variable.name, descAxis: descVp.axis, descPercent: descVp.percent, derivedFraction: vpRule.viewportFraction, derivedStrategy: vpRule.strategy, status: derivedPercent === descVp.percent ? "match" : "mismatch" });
              } else {
                viewportDescriptionValidation.push({ variable: variable.name, descAxis: descVp.axis, descPercent: descVp.percent, derivedFraction: null, derivedStrategy: null, status: "no-derivation" });
              }
            }
          }
          if (variable.resolvedType === "STRING") {
            const groupLower = path.group.map((g) => g.toLowerCase());
            if (groupLower.includes("weight") || path.leafName.toLowerCase().includes("weight")) {
              const defaultModeValue = modeValues.find((m) => m.modeId === collection.defaultModeId);
              const styleName = typeof (defaultModeValue == null ? void 0 : defaultModeValue.raw) === "string" ? defaultModeValue.raw : path.leafName;
              const wr = resolveNumericWeight2(styleName);
              exported.fontWeightNumeric = __spreadValues({ numeric: wr.numeric, confidence: wr.confidence, sourceStyleName: styleName, css: String(wr.numeric), cssProperty: "font-weight" }, wr.confidence === "low" ? { unresolved: true } : {});
            }
          }
          exportVariables.push(exported);
          const manualCodeSyntax = __spreadValues({}, variable.codeSyntax);
          const stateModes = collection.modes.map((mode) => {
            var _a2, _b2;
            return { id: mode.modeId, name: mode.name, parentModeId: (_b2 = (_a2 = extension == null ? void 0 : extension.modes.find((item) => item.modeId === mode.modeId)) == null ? void 0 : _a2.parentModeId) != null ? _b2 : null, raw: aliasesAsIds(effectiveValues[mode.modeId]) };
          });
          variableState.push({ identity: identity(variable), id: variable.id, key: variable.key, name: variable.name, collection: { identity: identity(collection), id: collection.id, key: collection.key, name: collection.name }, type: variable.resolvedType, scopes: [...variable.scopes].sort(), codeSyntax: manualCodeSyntax, modes: stateModes });
          const aliasTargets = [];
          stateModes.forEach((mode, index) => collectAliasTargets(effectiveValues[collection.modes[index].modeId], `modes.${mode.id}`, aliasTargets));
          const responsiveStrategySig = exported.responsiveBehavior ? sha256(canonicalSerialize(exported.responsiveBehavior.rules.map((r) => ({ lv: r.layoutVariant, s: r.strategy })).sort((a, b) => {
            var _a2, _b2;
            return ((_a2 = a.lv) != null ? _a2 : "").localeCompare((_b2 = b.lv) != null ? _b2 : "");
          }))) : void 0;
          variableSnapshots.push(__spreadProps(__spreadValues({ identity: identity(variable), id: variable.id, key: variable.key, name: variable.name, collectionName: collection.name, valueSignature: sha256(canonicalSerialize(stateModes.map((mode, index) => ({ modeId: mode.id, raw: withoutAliases(effectiveValues[collection.modes[index].modeId]) })))), aliasSignature: sha256(canonicalSerialize(aliasTargets.sort())), descriptionSignature: sha256(variable.description || "") }, responsiveStrategySig ? { responsiveStrategySig } : {}), { derivedCodeNames: { WEB: derivedCodeNames.WEB.value, ANDROID: derivedCodeNames.ANDROID.value, iOS: derivedCodeNames.iOS.value } }));
        }
        collections.push(__spreadProps(__spreadValues({ id: collection.id, key: collection.key, name: collection.name, modes, defaultModeId: collection.defaultModeId, hiddenFromPublishing: collection.hiddenFromPublishing, remote: collection.remote, publishStatus: await publishStatus(collection), isExtension: collection.isExtension }, extension ? { parentVariableCollectionId: extension.parentVariableCollectionId, rootVariableCollectionId: extension.rootVariableCollectionId } : {}), { modeMapping: collectionModeMapping, groups: variableGroupSummaries(exportVariables), variables: exportVariables }));
      }
      for (const type of ["PAINT", "TEXT", "EFFECT", "GRID"]) for (const style of styles[type]) {
        const boundIds = /* @__PURE__ */ new Set();
        collectAliasIds(style.properties, boundIds);
        const consumers = (_f = styleConsumers.get(style.id)) != null ? _f : [];
        for (const variableId of boundIds) {
          const item = usageFor(variableId);
          for (const consumer of consumers) addConsumer(item.styleNodes, consumer.node, 1);
        }
      }
      for (const collection of collections) for (const variable of collection.variables) {
        const item = usageFor(variable.id);
        variable.usage = { variableId: variable.id, variableName: variable.name, directBindingOccurrences: item.directOccurrences, directBindingUniqueConsumerNodes: item.directNodes.size, directBindingPageCount: new Set([...item.directNodes.values()].map((consumer) => consumer.pageId).filter(Boolean)).size, dependencyReferences: item.dependencies, styleDefinitionBindings: item.styleBindings, styleMediatedUniqueConsumerNodes: item.styleNodes.size, styleMediatedPageCount: new Set([...item.styleNodes.values()].map((consumer) => consumer.pageId).filter(Boolean)).size, topConsumers: rankedConsumers(item.directNodes, item.styleNodes) };
      }
      const fallbackCssByVariableId = /* @__PURE__ */ new Map();
      for (const collection of collections) for (const variable of collection.variables) {
        const mode = variable.modes.find((item) => item.modeId === collection.defaultModeId);
        const css = (mode == null ? void 0 : mode.build.status) === "resolved" ? (_g = mode.build.css) != null ? _g : mode.build.literal : void 0;
        if (css) fallbackCssByVariableId.set(variable.id, String(css));
      }
      for (const style of styles.TEXT) if (style.typeRamp) style.cssClass = assembleTextCssClass2(style.name, style.typeRamp, fallbackCssByVariableId);
      for (const style of styles.EFFECT) {
        const raw = rawStyleValues.get(style.id);
        style.cssClass = await assembleEffectCssClass(style.name, (_h = raw == null ? void 0 : raw.effects) != null ? _h : [], fallbackCssByVariableId);
      }
      for (const style of styles.GRID) {
        const raw = rawStyleValues.get(style.id);
        style.cssClass = await assembleGridCssClass(style.name, (_i = raw == null ? void 0 : raw.layoutGrids) != null ? _i : [], fallbackCssByVariableId);
      }
      const styleState = [];
      const styleSnapshots = [];
      for (const type of ["PAINT", "TEXT", "EFFECT", "GRID"]) for (const style of styles[type]) {
        const raw = rawStyleValues.get(style.id);
        const rawStyleObject = rawStyleObjects.get(style.id);
        styleState.push({ identity: identity(style), id: style.id, key: style.key, type, name: style.name, properties: aliasesAsIds(fingerprintStyleProperties(type, rawStyleObject != null ? rawStyleObject : style, raw)) });
        const aliasTargets = [];
        collectAliasTargets(raw, "properties", aliasTargets);
        styleSnapshots.push({ identity: identity(style), id: style.id, key: style.key, name: style.name, valueSignature: sha256(canonicalSerialize(withoutAliases(raw))), aliasSignature: sha256(canonicalSerialize(aliasTargets.sort())) });
      }
      variableState.sort((left, right) => String(left.identity).localeCompare(String(right.identity)));
      styleState.sort((left, right) => String(left.identity).localeCompare(String(right.identity)));
      variableSnapshots.sort((left, right) => left.identity.localeCompare(right.identity));
      styleSnapshots.sort((left, right) => left.identity.localeCompare(right.identity));
      const designSystemStateHash = sha256(canonicalSerialize({ variables: variableState, styles: styleState }));
      const generatedAt = (/* @__PURE__ */ new Date()).toISOString();
      const previousSnapshot = loadSnapshot();
      const variableChanges = compareItems((_j = previousSnapshot == null ? void 0 : previousSnapshot.variables) != null ? _j : [], variableSnapshots);
      const styleChanges = compareItems((_k = previousSnapshot == null ? void 0 : previousSnapshot.styles) != null ? _k : [], styleSnapshots);
      const policyChanges = [];
      if (previousSnapshot) {
        if (previousSnapshot.namingPolicyVersion && previousSnapshot.namingPolicyVersion !== NAMING_POLICY_VERSION) policyChanges.push({ field: "naming", before: previousSnapshot.namingPolicyVersion, after: NAMING_POLICY_VERSION });
        if (previousSnapshot.unitsPolicyVersion && previousSnapshot.unitsPolicyVersion !== UNITS_POLICY_VERSION) policyChanges.push({ field: "units", before: previousSnapshot.unitsPolicyVersion, after: UNITS_POLICY_VERSION });
        if (previousSnapshot.modePolicyVersion && previousSnapshot.modePolicyVersion !== MODE_POLICY_VERSION) policyChanges.push({ field: "mode", before: previousSnapshot.modePolicyVersion, after: MODE_POLICY_VERSION });
        if (previousSnapshot.responsivePolicyVersion && previousSnapshot.responsivePolicyVersion !== RESPONSIVE_POLICY_VERSION) policyChanges.push({ field: "responsive", before: previousSnapshot.responsivePolicyVersion, after: RESPONSIVE_POLICY_VERSION });
        if (previousSnapshot.typeRampPolicyVersion && previousSnapshot.typeRampPolicyVersion !== TYPE_RAMP_POLICY_VERSION) policyChanges.push({ field: "typeRamp", before: previousSnapshot.typeRampPolicyVersion, after: TYPE_RAMP_POLICY_VERSION });
      }
      const strategyChanges = [];
      if (previousSnapshot) {
        const prevByIdentity = new Map(previousSnapshot.variables.map((v) => [v.identity, v]));
        for (const curr of variableSnapshots) {
          const prev = prevByIdentity.get(curr.identity);
          if (prev && (prev.responsiveStrategySig || curr.responsiveStrategySig) && prev.responsiveStrategySig !== curr.responsiveStrategySig) {
            strategyChanges.push({ identity: curr.identity, name: curr.name, before: prev.responsiveStrategySig || "none", after: curr.responsiveStrategySig || "none" });
          }
        }
      }
      const descriptionChanges = [];
      if (previousSnapshot) {
        const prevByIdentity = new Map(previousSnapshot.variables.map((v) => [v.identity, v]));
        for (const curr of variableSnapshots) {
          const prev = prevByIdentity.get(curr.identity);
          if (prev && prev.descriptionSignature && curr.descriptionSignature && prev.descriptionSignature !== curr.descriptionSignature) {
            descriptionChanges.push({ identity: curr.identity, name: curr.name, before: prev.descriptionSignature, after: curr.descriptionSignature });
          }
        }
      }
      const changes = { baseline: { available: previousSnapshot !== null, generatedAt: (_l = previousSnapshot == null ? void 0 : previousSnapshot.generatedAt) != null ? _l : null, designSystemStateHash: (_m = previousSnapshot == null ? void 0 : previousSnapshot.designSystemStateHash) != null ? _m : null }, variables: variableChanges, styles: styleChanges, policyChanges, strategyChanged: strategyChanges, descriptionChanges, summary: summarizeChanges(variableChanges, styleChanges, policyChanges, strategyChanges, descriptionChanges) };
      if (!previousSnapshot) {
        changes.variables.added = [];
        changes.styles.added = [];
        changes.strategyChanged = [];
        changes.summary = summarizeChanges(changes.variables, changes.styles, policyChanges, [], descriptionChanges);
      }
      changes.summary.schemaVersion = exportSchemaVersion;
      changes.summary.schemaChangeNote = schemaChangeNote;
      let companion = { expectedLastKnownContentHash: null, generatedAt: null, schema: null };
      try {
        const shared = JSON.parse(figma.root.getSharedPluginData(SHARED_NAMESPACE, "designLatest") || "null");
        if (shared) companion = { expectedLastKnownContentHash: (_n = shared.contentHash) != null ? _n : null, generatedAt: (_o = shared.generatedAt) != null ? _o : null, schema: (_p = shared.schema) != null ? _p : null };
      } catch (e) {
      }
      const variableCount = collections.reduce((sum, collection) => sum + collection.variables.length, 0);
      const styleCount = Object.values(styles).reduce((sum, items) => sum + items.length, 0);
      const allDirectNodes = /* @__PURE__ */ new Map();
      const allStyleNodes = /* @__PURE__ */ new Map();
      for (const item of usage.values()) {
        for (const consumer of item.directNodes.values()) allDirectNodes.set(consumer.nodeId, consumer);
        for (const consumer of item.styleNodes.values()) allStyleNodes.set(consumer.nodeId, consumer);
      }
      const globalUsage = {
        semantics: { directBindings: "Alias occurrences in node boundVariables; counts bindings, unique consumer nodes, and pages, not rendered pixels.", dependencyReferences: "Alias references from variable definitions.", styleDefinitionBindings: "Alias occurrences embedded in style definitions.", styleMediatedConsumers: "Unique nodes/pages consuming styles whose definitions bind variables, from getStyleConsumersAsync." },
        totals: {
          directBindingOccurrences: [...usage.values()].reduce((sum, item) => sum + item.directOccurrences, 0),
          directBindingUniqueConsumerNodes: allDirectNodes.size,
          directBindingPageCount: new Set([...allDirectNodes.values()].map((item) => item.pageId).filter(Boolean)).size,
          dependencyReferences: [...usage.values()].reduce((sum, item) => sum + item.dependencies, 0),
          styleDefinitionBindings: [...usage.values()].reduce((sum, item) => sum + item.styleBindings, 0),
          styleMediatedUniqueConsumerNodes: allStyleNodes.size,
          styleMediatedPageCount: new Set([...allStyleNodes.values()].map((item) => item.pageId).filter(Boolean)).size,
          pagesTraversed: loadedPages
        }
      };
      const previousExportVersion = parseInt(figma.root.getPluginData("exportVersion") || "0", 10);
      const exportVersion = previousExportVersion + 1;
      figma.root.setPluginData("exportVersion", String(exportVersion));
      const artifactFilename = `${sanitizeFilePart(figma.root.name)}-design-system-handoff`;
      const styleSummaries = ["PAINT", "TEXT", "EFFECT", "GRID"].map((type) => ({ type, styleCount: styles[type].length, groups: styleGroupSummaries(styles[type]) }));
      const compactModeMappings = collections.map((collection) => ({ collectionIdentity: identity(collection), collectionName: collection.name, mappings: collection.modeMapping }));
      const breakpointEntries = collections.reduce((entries, collection) => {
        var _a2;
        for (const mapping of collection.modeMapping) {
          if (mapping.isTheme) entries.push({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, modeId: mapping.modeId, modeName: mapping.modeName, family: null, widthPx: null, layoutVariant: null, isTheme: true, theme: mapping.theme, source: mapping.source, confidence: mapping.confidence });
          else if (mapping.isResponsiveLayout && mapping.widthPx !== null && (mapping.family === "sm" || mapping.family === "md" || mapping.family === "lg" || mapping.family === "xl")) entries.push({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, modeId: mapping.modeId, modeName: mapping.modeName, family: mapping.family, widthPx: mapping.widthPx, layoutVariant: (_a2 = mapping.layoutVariant) != null ? _a2 : "default", isTheme: false, source: mapping.source, confidence: mapping.confidence });
        }
        return entries;
      }, []);
      const breakpoints = {
        entries: breakpointEntries,
        base: breakpointEntries.filter((item) => item.isTheme === false && item.layoutVariant === "default").reduce((result, item) => {
          result[String(item.family)] = item;
          return result;
        }, {}),
        variants: breakpointEntries.filter((item) => item.isTheme === false && item.layoutVariant !== "default").reduce((result, item) => {
          var _a2;
          const variant = String(item.layoutVariant);
          ((_a2 = result[variant]) != null ? _a2 : result[variant] = {})[String(item.family)] = item;
          return result;
        }, {})
      };
      const allVariables = collections.reduce((items, collection) => items.concat(collection.variables), []);
      const allModeValues = allVariables.reduce((items, variable) => items.concat(variable.modes), []);
      const unitModeValues = allVariables.filter((variable) => variable.type === "FLOAT").reduce((items, variable) => items.concat(variable.modes), []);
      const unitResolved = unitModeValues.filter((mode) => mode.build.status === "resolved").length;
      const expressionCells = allModeValues.filter((mode) => {
        var _a2, _b2;
        return isComposeColorExpression((_b2 = (_a2 = mode.alias) == null ? void 0 : _a2.terminalValue) != null ? _b2 : mode.raw);
      });
      const allBuildResolved = allModeValues.filter((mode) => mode.build.status === "resolved").length;
      const responsiveCounts = { "fluid-clamp": 0, "mode-stepped": 0, fixed: 0, "sample-only": 0, unresolved: 0, "viewport-width": 0, "viewport-height": 0 };
      let fluidDowngrades = 0;
      const fluidDowngradeNames = [];
      allVariables.forEach((variable) => {
        var _a2;
        return (_a2 = variable.responsiveBehavior) == null ? void 0 : _a2.rules.forEach((rule) => {
          responsiveCounts[rule.strategy] += 1;
          if (rule.strategy === "mode-stepped" && rule.fit) {
            fluidDowngrades += 1;
            fluidDowngradeNames.push(variable.name);
          }
        });
      });
      const aliasStatuses = { resolved: 0, broken: 0, cycle: 0, "missing-mode-value": 0 };
      allModeValues.forEach((mode) => {
        if (mode.alias) aliasStatuses[mode.alias.status] += 1;
      });
      const blurCells = unitModeValues.filter((mode) => mode.unitHint.policy === "Effect blur radius remains px.");
      const countCells = unitModeValues.filter((mode) => mode.unitHint.policy === "Integral grid column counts are unitless.");
      const opacityCells = unitModeValues.filter((mode) => mode.unitHint.sourceScale !== void 0);
      const typeRamps = styles.TEXT.filter((style) => style.typeRamp);
      const fontWeightVars = [];
      for (const c of collections) for (const v of c.variables) if (v.fontWeightNumeric) fontWeightVars.push(v);
      const fontWeightUnresolved = fontWeightVars.filter((v) => {
        var _a2;
        return (_a2 = v.fontWeightNumeric) == null ? void 0 : _a2.unresolved;
      });
      const viewportValidationSummary = { checked: viewportDescriptionValidation.length, matched: viewportDescriptionValidation.filter((v) => v.status === "match").length, mismatched: viewportDescriptionValidation.filter((v) => v.status === "mismatch").length, noDerivation: viewportDescriptionValidation.filter((v) => v.status === "no-derivation").length, eligibleGroups: [...viewportEligibleGroups.entries()].map(([prefix, axis]) => ({ prefix, axis })), eligibleNames: [...viewportEligibleNames], details: viewportDescriptionValidation };
      const validation = { schema: { name: "design-system-handoff", version: exportSchemaVersion, supportedVariableValueKinds: ["BOOLEAN", "COLOR", "FLOAT", "STRING", "VARIABLE_ALIAS", "VARIABLE_EXPRESSION"], supportedExpressionFunctions: ["COMPOSE_COLOR"], supportedStyleValueKinds: ["PAINT", "TEXT", "EFFECT", "GRID"] }, canonicalHash: { policyVersion: FINGERPRINT_POLICY_VERSION, algorithm: "SHA-256", fingerprintProduced: designSystemStateHash.length === 64, contentHashProduced: true }, counts: { unitConversions: { resolved: unitResolved, unresolved: unitModeValues.length - unitResolved }, buildCells: { total: allModeValues.length, resolved: allBuildResolved, unresolved: allModeValues.length - allBuildResolved }, expressions: { resolved: expressionCells.filter((mode) => mode.build.status === "resolved").length, unresolved: expressionCells.filter((mode) => mode.build.status === "unresolved").length, total: expressionCells.length }, blurPx: { resolved: blurCells.filter((mode) => mode.build.status === "resolved").length, total: blurCells.length }, unitlessCounts: { resolved: countCells.filter((mode) => mode.build.status === "resolved").length, total: countCells.length }, opacityCohort: { resolved: opacityCells.filter((mode) => mode.build.status === "resolved").length, total: opacityCells.length }, typeRamps: { resolved: typeRamps.length, total: styles.TEXT.length }, fontWeightNumeric: { resolved: fontWeightVars.length - fontWeightUnresolved.length, unresolved: fontWeightUnresolved.length, total: fontWeightVars.length, unresolvedNames: fontWeightUnresolved.map((v) => v.name) }, breakpoints: { resolved: breakpointEntries.length }, aliasResolutions: aliasStatuses, responsiveBehaviors: responsiveCounts, fluidClampDowngrades: { count: fluidDowngrades, names: fluidDowngradeNames }, viewportValidation: viewportValidationSummary }, policyVersions: { naming: NAMING_POLICY_VERSION, units: UNITS_POLICY_VERSION, typeRamp: TYPE_RAMP_POLICY_VERSION, mode: MODE_POLICY_VERSION, responsive: RESPONSIVE_POLICY_VERSION, fingerprint: FINGERPRINT_POLICY_VERSION } };
      const cssCustomPropertySheets = [];
      for (const collection of collections) {
        for (const mapping of collection.modeMapping) {
          const isDefault = mapping.modeId === collection.defaultModeId;
          const selector = mapping.isTheme ? mapping.theme === "light" || isDefault ? ":root" : '[data-theme="' + (mapping.theme || mapping.modeName) + '"]' : isDefault ? ":root" : "/* mode: " + mapping.modeName + " */";
          const declarations = [];
          for (const variable of collection.variables) {
            if (variable.effectivelyHiddenFromPublishing) continue;
            const webName = variable.codeSyntax.WEB.value;
            const modeValue = variable.modes.find((m) => m.modeId === mapping.modeId);
            if (!modeValue) continue;
            let cssValue;
            if (modeValue.build.status === "resolved" && modeValue.build.css) {
              cssValue = String(modeValue.build.css);
            } else if (modeValue.build.status === "resolved" && modeValue.build.literal) {
              cssValue = String(modeValue.build.literal);
            } else if (modeValue.alias && modeValue.alias.status === "resolved" && modeValue.alias.terminalValue !== void 0) {
              const tv = modeValue.alias.terminalValue;
              if (typeof tv === "string") cssValue = tv;
              else if (typeof tv === "number") cssValue = String(tv);
              else if (typeof tv === "boolean") cssValue = tv ? "1" : "0";
              else if (tv !== null && typeof tv === "object" && "r" in tv) cssValue = colorToHex(tv);
              else cssValue = JSON.stringify(safeValue(tv));
            } else if (typeof modeValue.raw === "string") {
              cssValue = modeValue.raw;
            } else if (typeof modeValue.raw === "number") {
              cssValue = String(modeValue.raw);
            } else if (typeof modeValue.raw === "boolean") {
              cssValue = modeValue.raw ? "1" : "0";
            } else if (modeValue.raw !== null && typeof modeValue.raw === "object") {
              const safe = safeValue(modeValue.raw);
              cssValue = typeof safe === "string" ? safe : JSON.stringify(safe);
            } else {
              cssValue = String((_q = modeValue.raw) != null ? _q : "");
            }
            if (variable.fontWeightNumeric && !variable.fontWeightNumeric.unresolved) cssValue = String(variable.fontWeightNumeric.numeric);
            declarations.push(webName + ": " + cssValue);
          }
          if (declarations.length > 0) {
            const css = selector + " {\n" + declarations.map((d) => "  " + d + ";").join("\n") + "\n}";
            cssCustomPropertySheets.push({ selector, theme: mapping.theme, modeId: mapping.modeId, modeName: mapping.modeName, collectionName: collection.name, declarations, css });
          }
        }
      }
      const textStyleInheritance = detectStyleInheritance2(styles.TEXT);
      for (const s of styles.TEXT) {
        if (textStyleInheritance[s.name]) s.inheritance = textStyleInheritance[s.name];
      }
      const data = {
        schema: "design-system-handoff",
        schemaVersion: exportSchemaVersion,
        schemaChangeNote,
        artifact: { contract: "layer-brief/1", lane: "design-system", filenameBase: artifactFilename },
        compatibility: { contract: "layer-brief/1", lane: "design-system", sharedNamespace: SHARED_NAMESPACE, sharedKey: "designSystemLatest", companionDesignKey: "designLatest", companion },
        documentName: figma.root.name,
        figma: { pageCount: figma.root.children.length },
        generatedAt,
        exportVersion,
        artifactFilename,
        counts: __spreadValues({ collections: collections.length, variables: variableCount, styles: styleCount }, hasComponents ? { components: componentEntries.length } : {}),
        fingerprint: { designSystemStateHash, policy: fingerprintPolicy },
        contentHash: "",
        contentHashPolicy,
        policies: { naming: namingPolicy, units: unitsPolicy, expressions: expressionsPolicy, typeRamp: typeRampPolicy, mode: modePolicy, responsive: responsivePolicy, fixtures: policyFixtures },
        naming: { policy: namingPolicy },
        units: { policy: unitsPolicy },
        expressions: { policy: expressionsPolicy },
        mode: { policy: modePolicy, collections: collections.map((collection) => ({ collectionId: collection.id, collectionKey: collection.key, collectionName: collection.name, mappings: collection.modeMapping })) },
        breakpoints,
        validation,
        changes: __spreadProps(__spreadValues({}, changes), { schema: [{ version: 7, description: "Adds VARIABLE_EXPRESSION support, resolves COMPOSE_COLOR to live CSS variable references plus literal fallbacks, and publishes color modes as themes." }, { version: 8, description: "Explicit fixed classification for constant dimensional tokens; height reference uses designer-named full-height variable; floating-point tolerance for identity comparison." }, { version: 9, description: "Viewport-relative classification: viewport-width and viewport-height strategies gated by designer signal (reference-variable group membership or screen-percentage description convention); fractions snapped to nearest whole percent within 0.005; isDimensional broadened to device/viewport names; unit policy updated for viewport rules; description cross-check validation." }, { version: 10, description: "Type ramp v2: each TEXT style typeRamp build field carries cssProperty and buildReady:true for direct CSS class generation (font-size, line-height, letter-spacing, font-weight, font-family). fontWeight added with numeric resolution from font style name. STRING variables in weight/* groups carry fontWeightNumeric with CSS-usable numeric value. Unresolvable style names flagged with confidence:low." }, { version: 11, description: "Production CSS class generation: pre-assembled cssClass per TEXT style with selector/declarations/css; style codeSyntax with derived CSS class name; text-transform and text-decoration mapped to CSS values with buildReady; font stack fallbacks per family; CSS custom property sheets per theme/mode; text style inheritance detection (basedOn/diff)." }, { version: 12, description: "EFFECT and GRID style CSS classes: effect styles emit box-shadow/filter/backdrop-filter with multi-effect compositing; grid styles emit grid-template-columns/rows, gap, and padding from column/row/grid patterns. All style types now carry codeSyntax with derived CSS class name." }, { version: 13, description: "Variable token bindings in effect and grid CSS classes: bound variables resolve to var(--token, fallback) matching text class behavior. Grid and effect class names scoped with type prefix (grid-*, effect-*) to prevent collisions." }, { version: 14, description: "Responsive policy v3: fluid-clamp ceiling and floor guards. A fluid fit is valid only if the fitted line reaches maxRem within the largest sampled viewport width AND starts at or below minRem at the smallest sampled viewport width; otherwise classified mode-stepped. Prevents false fluid-clamp on nearly-flat slopes that never leave the floor. Downgraded variables reported in validation.counts.fluidClampDowngrades." }, { version: 15, description: "Three fixes: (1) fluid-clamp now checks error against clamp() output not raw fitted line \u2014 catches slopes that technically pass per-sample tolerance but clamp-floor the output; (2) TEXT cssClass binds font-family to STRING variables in family/* groups via cross-reference lookup; (3) cssCustomPropertySheets resolves alias terminal values and object raws instead of [object Object]." }, { version: 16, description: "Responsive policy v4: (1) vw coefficient fixed \u2014 slopeRemPerPx \xD7 rootFontSizePx \xD7 100 (was missing \xD716, producing 16\xD7 too-small vw terms that never left the clamp floor); (2) round-trip CSS self-check evaluates each fluid expression at every sample width and downgrades to mode-stepped on any miss beyond tolerance, with FLUID_CSS_MISMATCH validation finding; (3) 2-distinct-values step-function detection \u2014 variables with only 2 unique sample values across 3+ modes classified mode-stepped before fitting; (4) changes.strategyChanged lists every variable whose responsive strategy flipped between snapshots." }, { version: 17, description: "Units policy v6: letter-spacing and line-height variables now resolve their associated font-size divisor from sibling variables by naming convention (primitives: size/<step>; layout: text/<fam>/font-size-<step>). Previously-unresolved relative-unit build cells now emit em/unitless CSS. codeNameChanged classification fires on rename (not just code-syntax edits). New validation findings: UNRESOLVED_RELATIVE_UNIT (variable needs divide-by-associated-font-size but build cell unresolved) and DANGLING_VARIABLE_BINDING (style binds to variable ID absent from all collections)." }] }),
        collections,
        styles,
        styleSummaries,
        cssCustomPropertySheets,
        textStyleInheritance,
        globalUsage
      };
      if (specEntries.length > 0) data.specs = specEntries;
      if (hasComponents) data.components = componentEntries;
      if (builtReferenceEntries.length > 0) data.builtReference = builtReferenceEntries;
      if (mixedStrokeCaps.length > 0) data.mixedStrokeCaps = mixedStrokeCaps;
      if (hasAnnotations) data.annotations = { categories: (await figma.annotations.getAnnotationCategoriesAsync()).map((category) => ({ id: category.id, label: category.label, color: category.color })), nodes: annotationsByNode };
      data.changes.schema = [{ version: exportSchemaVersion, description: schemaChangeNote }];
      const preHashFindings = validateExport(data, true);
      data.validation.findings = preHashFindings;
      data.contentHash = sha256(canonicalSerialize(data, CONTENT_HASH_EXCLUDED_KEYS));
      const contentHash = String(data.contentHash);
      const postHashFindings = validateExport(data, false);
      data.validation.findings = postHashFindings;
      const bridge = { schema: "design-system-handoff", schemaVersion: exportSchemaVersion, contract: "layer-brief/1", lane: "design-system", artifactFilename, contentHash, designSystemStateHash, fingerprintPolicyVersion: FINGERPRINT_POLICY_VERSION, namingPolicyVersion: NAMING_POLICY_VERSION, unitsPolicyVersion: UNITS_POLICY_VERSION, typeRampPolicyVersion: TYPE_RAMP_POLICY_VERSION, modePolicyVersion: MODE_POLICY_VERSION, responsivePolicyVersion: RESPONSIVE_POLICY_VERSION, modeMappings: compactModeMappings, breakpoints, figma: { pageCount: figma.root.children.length }, counts: data.counts, generatedAt, companionExpectedLastKnownContentHash: companion.expectedLastKnownContentHash };
      figma.root.setSharedPluginData(SHARED_NAMESPACE, "designSystemLatest", JSON.stringify(bridge));
      persistSnapshot({ version: 3, generatedAt, designSystemStateHash, namingPolicyVersion: NAMING_POLICY_VERSION, unitsPolicyVersion: UNITS_POLICY_VERSION, modePolicyVersion: MODE_POLICY_VERSION, responsivePolicyVersion: RESPONSIVE_POLICY_VERSION, typeRampPolicyVersion: TYPE_RAMP_POLICY_VERSION, modeMappings: compactModeMappings, variables: variableSnapshots, styles: styleSnapshots });
      if (postHashFindings.length > 0) {
        figma.ui.postMessage({ type: "status", runId, status: "warning", message: postHashFindings.length + " validation finding(s) \u2014 see validation.findings in the export JSON." });
      }
      figma.ui.postMessage({ type: "result", runId, data });
    } catch (error) {
      figma.ui.postMessage({ type: "status", runId, status: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      isExecuting = false;
    }
  }
  function validateExport(data, skipContentHash = false) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m;
    const findings = [];
    const required = ["schema", "schemaVersion", "documentName", "figma", "generatedAt", "contentHash", "fingerprint", "validation", "collections", "policies"];
    for (const key of required) {
      if (!(key in data) || data[key] === void 0) findings.push({ code: "MISSING_TOP_LEVEL_KEY", pointer: "/" + key, detail: 'Required top-level key "' + key + '" is missing.' });
    }
    const checkHex64 = (value, pointer, label) => {
      if (typeof value !== "string" || !/^[0-9a-f]{64}$/.test(value)) findings.push({ code: "INVALID_HASH", pointer, detail: label + " must be a 64-character lowercase hex string; got " + JSON.stringify(String(value).slice(0, 72)) + "." });
    };
    const fp = data.fingerprint;
    if (fp) checkHex64(fp.designSystemStateHash, "/fingerprint/designSystemStateHash", "designSystemStateHash");
    if (!skipContentHash) {
      checkHex64(data.contentHash, "/contentHash", "contentHash");
      if (typeof data.contentHash === "string" && /^[0-9a-f]{64}$/.test(data.contentHash)) {
        const expected = sha256(canonicalSerialize(data, CONTENT_HASH_EXCLUDED_KEYS));
        if (data.contentHash !== expected) findings.push({ code: "CONTENT_HASH_MISMATCH", pointer: "/contentHash", detail: "contentHash does not match the canonical final artifact payload." });
      }
    }
    const webNamePattern = /^--[a-z0-9-]+$/;
    const cols = data.collections;
    if (Array.isArray(cols)) {
      for (let ci = 0; ci < cols.length; ci += 1) {
        const col = cols[ci];
        if (!Array.isArray(col.variables)) continue;
        for (let vi = 0; vi < col.variables.length; vi += 1) {
          const v = col.variables[vi];
          const webVal = (_b = (_a = v.codeSyntax) == null ? void 0 : _a.WEB) == null ? void 0 : _b.value;
          if (typeof webVal === "string" && !webNamePattern.test(webVal)) findings.push({ code: "INVALID_WEB_CODE_NAME", pointer: "/collections/" + ci + "/variables/" + vi + "/codeSyntax/WEB/value", variable: v.name, detail: 'WEB code name "' + webVal + '" does not match ^--[a-z0-9-]+$.' });
          if (v.responsiveBehavior && Array.isArray(v.responsiveBehavior.rules)) {
            const validStrategies = /* @__PURE__ */ new Set(["fluid-clamp", "mode-stepped", "fixed", "sample-only", "unresolved", "viewport-width", "viewport-height"]);
            for (let ri = 0; ri < v.responsiveBehavior.rules.length; ri += 1) {
              const rule = v.responsiveBehavior.rules[ri];
              if (!validStrategies.has(rule.strategy)) findings.push({ code: "INVALID_STRATEGY", pointer: "/collections/" + ci + "/variables/" + vi + "/responsiveBehavior/rules/" + ri + "/strategy", variable: v.name, detail: 'Strategy "' + rule.strategy + '" is not in the allowed enum.' });
              if ((rule.strategy === "viewport-width" || rule.strategy === "viewport-height") && (typeof rule.viewportFraction !== "number" || rule.viewportFraction < 0 || rule.viewportFraction > 1)) findings.push({ code: "INVALID_VIEWPORT_FRACTION", pointer: "/collections/" + ci + "/variables/" + vi + "/responsiveBehavior/rules/" + ri + "/viewportFraction", variable: v.name, detail: "Viewport rule must have viewportFraction in [0,1]; got " + JSON.stringify(rule.viewportFraction) + "." });
              if (rule.strategy === "fluid-clamp" && rule.preferred && rule.samples && rule.minRem !== void 0 && rule.maxRem !== void 0) {
                const ROOT = 16;
                const slopeVw = rounded(rule.preferred.slopeRemPerPx * ROOT * 100);
                for (let si = 0; si < rule.samples.length; si += 1) {
                  const sample = rule.samples[si];
                  if (sample.widthPx === null || sample.rawPx === null) continue;
                  const preferredRem = slopeVw / 100 * sample.widthPx / ROOT + rule.preferred.interceptRem;
                  const clampedRem = Math.max(rule.minRem, Math.min(rule.maxRem, preferredRem));
                  const clampedPx = clampedRem * ROOT;
                  const errorPx = Math.abs(sample.rawPx - clampedPx);
                  if (errorPx > FIT_TOLERANCE_REM * ROOT) findings.push({ code: "FLUID_CSS_MISMATCH", pointer: "/collections/" + ci + "/variables/" + vi + "/responsiveBehavior/rules/" + ri + "/samples/" + si, variable: v.name, detail: "Fluid CSS evaluates to " + rounded(clampedPx) + "px at " + sample.widthPx + "px viewport but sample is " + sample.rawPx + "px (error " + rounded(errorPx) + "px, tolerance " + FIT_TOLERANCE_REM * ROOT + "px)." });
                }
              }
            }
          }
        }
      }
    }
    if (Array.isArray(cols)) {
      for (let ci = 0; ci < cols.length; ci += 1) {
        const col = cols[ci];
        if (!Array.isArray(col.variables)) continue;
        for (let vi = 0; vi < col.variables.length; vi += 1) {
          const v = col.variables[vi];
          const description = typeof v.description === "string" ? v.description : "";
          const viewportDescription = parseViewportDescription(description);
          const explicitEmDescription = /[-+]?(?:\d+(?:\.\d+)?|\.\d+)\s*em\b/i.test(description);
          const relativeDescription = explicitEmDescription || !viewportDescription && /\b(?:font[- ]relative|relative\s+to\s+(?:the\s+)?font(?:[- ]size)?|percent(?:age)?\s+of\s+(?:the\s+)?(?:associated\s+)?font(?:[- ]size)?|unitless\s+(?:font[- ]relative|line[- ]?height|ratio)|(?:line[- ]?height|letter[- ]?spacing)[^.!\n]*(?:percent(?:age)?|unitless|em))\b/i.test(description);
          if (((_c = v.unitHint) == null ? void 0 : _c.conversionStrategy) === "divide-by-associated-font-size" || relativeDescription) {
            if (Array.isArray(v.modes)) {
              for (let mi = 0; mi < v.modes.length; mi += 1) {
                const mode = v.modes[mi];
                if (((_d = mode.build) == null ? void 0 : _d.status) === "unresolved") findings.push({ code: "UNRESOLVED_RELATIVE_UNIT", pointer: "/collections/" + ci + "/variables/" + vi + "/modes/" + mi + "/build", variable: v.name, detail: (relativeDescription ? "Description declares a font-relative value" : "Variable requires divide-by-associated-font-size") + ', but the build cell is unresolved in mode "' + ((_e = mode.modeName) != null ? _e : mode.modeId) + '". Check that a matching font-size variable and deterministic conversion are available.' });
              }
            }
          }
        }
      }
    }
    if (Array.isArray(cols)) {
      const allVarIds = /* @__PURE__ */ new Set();
      for (const col of cols) if (Array.isArray(col.variables)) {
        for (const v of col.variables) if (v.id) allVarIds.add(v.id);
      }
      const allStyles = data.styles;
      if (allStyles) {
        for (const [styleType, styleList] of Object.entries(allStyles)) {
          if (!Array.isArray(styleList)) continue;
          for (let si = 0; si < styleList.length; si += 1) {
            const style = styleList[si];
            const records = style.rawStyleProperties;
            if (Array.isArray(records)) {
              for (let pi = 0; pi < records.length; pi += 1) {
                const binding = records[pi];
                if (binding.classification !== "variable-bound" || !binding.variableId || allVarIds.has(binding.variableId)) continue;
                findings.push({ code: "DANGLING_VARIABLE_BINDING", pointer: "/styles/" + styleType + "/" + si + "/rawStyleProperties/" + pi + "/variableId", detail: 'Style "' + ((_f = style.name) != null ? _f : "") + '" property "' + (binding.path || "(root)") + '" binds to variable ID ' + binding.variableId + ", which is absent from all exported collections." });
              }
            } else {
              const visit = (value, pointer, propertyPath) => {
                var _a2;
                if (isAlias(value)) {
                  if (!allVarIds.has(value.id)) findings.push({ code: "DANGLING_VARIABLE_BINDING", pointer, detail: 'Style "' + ((_a2 = style.name) != null ? _a2 : "") + '" property "' + (propertyPath || "(root)") + '" binds to variable ID ' + value.id + ", which is absent from all exported collections." });
                  return;
                }
                if (Array.isArray(value)) {
                  value.forEach((child, index) => visit(child, pointer + "/" + index, propertyPath + "[" + index + "]"));
                  return;
                }
                if (typeof value === "object" && value !== null) for (const [key, child] of Object.entries(value)) {
                  const escaped = key.replace(/~/g, "~0").replace(/\//g, "~1");
                  visit(child, pointer + "/" + escaped, propertyPath ? propertyPath + "." + key : key);
                }
              };
              visit(style.properties, "/styles/" + styleType + "/" + si + "/properties", "");
            }
          }
        }
      }
    }
    if (Array.isArray(cols)) {
      const expectedByWebName = /* @__PURE__ */ new Map();
      const variablesByWebName = /* @__PURE__ */ new Map();
      for (const col of cols) for (const variable of (_g = col.variables) != null ? _g : []) {
        const mode = (_h = variable.modes) == null ? void 0 : _h.find((item) => item.modeId === col.defaultModeId);
        const expected = (mode == null ? void 0 : mode.build.status) === "resolved" ? (_i = mode.build.css) != null ? _i : mode.build.literal : void 0;
        if (expected) {
          const values = (_j = expectedByWebName.get(variable.codeSyntax.WEB.value)) != null ? _j : /* @__PURE__ */ new Set();
          values.add(String(expected));
          expectedByWebName.set(variable.codeSyntax.WEB.value, values);
        }
        const owners = (_k = variablesByWebName.get(variable.codeSyntax.WEB.value)) != null ? _k : [];
        owners.push({ id: variable.id, name: variable.name, collection: col.name, build: expected === void 0 ? "unresolved" : String(expected) });
        variablesByWebName.set(variable.codeSyntax.WEB.value, owners);
      }
      for (const [name, owners] of [...variablesByWebName].sort(([left], [right]) => left.localeCompare(right))) {
        if (owners.length < 2) continue;
        const conflicts = owners.sort((left, right) => left.collection.localeCompare(right.collection) || left.name.localeCompare(right.name) || left.id.localeCompare(right.id));
        findings.push({ code: "DUPLICATE_WEB_CODE_NAME", pointer: "/collections", detail: "WEB name " + name + " is ambiguous across: " + conflicts.map((owner) => owner.collection + "/" + owner.name + " (" + owner.id + ", build " + owner.build + ")").join("; ") + "." });
      }
      const allStyles = data.styles;
      if (allStyles) for (const [styleType, styleList] of Object.entries(allStyles)) for (let si = 0; si < styleList.length; si += 1) {
        const declarations = (_l = styleList[si].cssClass) == null ? void 0 : _l.declarations;
        if (!Array.isArray(declarations)) continue;
        for (let di = 0; di < declarations.length; di += 1) {
          const declaration = String(declarations[di]);
          for (const call of parseCssVarCalls(declaration)) {
            const expected = expectedByWebName.get(call.name);
            if (expected && !expected.has(call.fallback)) findings.push({ code: "CSS_FALLBACK_MISMATCH", pointer: "/styles/" + styleType + "/" + si + "/cssClass/declarations/" + di, detail: "Fallback for " + call.name + ' is "' + call.fallback + '" but exported default-mode build cells allow: ' + [...expected].sort().join(", ") + "." });
          }
        }
      }
    }
    const val = data.validation;
    if (val) {
      const vv = (_m = val.counts) == null ? void 0 : _m.viewportValidation;
      if (vv && Array.isArray(vv.details)) {
        for (const d of vv.details) {
          if (d.status === "mismatch") findings.push({ code: "VIEWPORT_DESCRIPTION_MISMATCH", pointer: "/validation", variable: String(d.variable), detail: "Description says " + d.descPercent + "% of screen " + d.descAxis + " but derived fraction is " + d.derivedFraction + "." });
          if (d.status === "no-derivation") findings.push({ code: "VIEWPORT_DESCRIPTION_NO_DERIVATION", pointer: "/validation", variable: String(d.variable), detail: "Description claims " + d.descPercent + "% of screen " + d.descAxis + " but no viewport rule was derived." });
        }
      }
    }
    return findings;
  }
  function collectAliasIds(value, ids) {
    if (isAlias(value)) {
      ids.add(value.id);
      return;
    }
    if (Array.isArray(value)) {
      for (const child of value) collectAliasIds(child, ids);
      return;
    }
    if (typeof value === "object" && value !== null) for (const child of Object.values(value)) collectAliasIds(child, ids);
  }
  figma.root.setRelaunchData({ [TOOL_ID]: "Export variables and styles for AI handoff" });
  figma.showUI(__html__, { width: 360, height: 76, themeColors: true });
  figma.ui.onmessage = (message) => {
    if (message.type === "resize") {
      figma.ui.resize(360, Math.max(76, Math.min(900, Math.round(message.height))));
      return;
    }
    if (message.type === "scan" && !isExecuting) void scan(message.runId);
  };
})();
