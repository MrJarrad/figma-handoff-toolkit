// A starting handoff-css config. Copy it to your project root as handoff.config.mjs, then change the
// collection names, attributes and breakpoints to match your own Figma file. Every key is required:
// handoff-css has no defaults, so nothing in your tokens comes from a value you did not choose.
// What each key does: handoff-css/README.md (Config) and handoff-css/docs/POLICIES.md.
//
// Then generate your tokens:
//
//   node <toolkit>/handoff-css/bin/handoff-css.mjs --config handoff.config.mjs
export default {
  // Which export this project reads. Add a version once you have read what it changed.
  schema: {
    name: 'design-system-handoff',
    versions: ['17', '18', '19'],
  },

  // Relative to your project root. `input` takes the Design System Handoff .zip (or its .json); a
  // design system split across several Figma files lists every file's export here.
  paths: {
    input: 'design/handoff/latest/design-system-handoff.zip',
    out: 'src/tokens.generated.css',
    theme: 'src/theme.generated.css',
    styles: 'src/styles.generated.css',
    report: 'design/generated/handoff-report.md',
    // Your own stylesheet. It must exist, even empty: create src/styles.css before the first run, or point this at yours.
    handAuthored: 'src/styles.css',
    exclusions: 'design/generated/exclusions.json',
  },

  // Figma variable paths ("<collection>/<group>/") that are never emitted.
  exclude: { paths: [] },

  color: { format: 'rgb-slash-percent' },

  // Durations in ms. delayAliasOf points delay tokens at the duration steps they share.
  motion: {
    timingUnit: 'ms',
    delayAliasOf: { delay: 'motion/delay/', duration: 'motion/duration/' },
  },

  // Where aspect ratios live as STRING variables ("3:2"), and how a ratio is described.
  aspect: {
    ratioPaths: ['core/aspect/'],
    descriptionGroup: 'layout/grid/aspect/',
    descriptionPattern: '^Ratio\\s*[–—-]\\s*(\\d+(?:\\.\\d+)?)\\s*/\\s*(\\d+(?:\\.\\d+)?)',
  },

  // Your responsive collection: its modes become min-width media queries at these widths (px).
  layout: {
    collection: 'layout',
    variantAttribute: 'data-layout-variant',
    baseMode: 'smallest-default-variant',
    breakpoints: { md: 768, lg: 1024, xl: 1440 },
  },

  // Any other multi-mode collection switches mode through this attribute.
  modes: { collectionModeAttribute: 'data-{collection}-mode' },

  // The collection whose modes are colour themes; `total` lists themes that replace every token.
  themes: { collection: 'color', total: [] },

  // The Tailwind v4 @theme bridge: which collection fills which Tailwind namespace. Add one line per
  // namespace you want, for example { ns: 'ease', collection: 'motion', group: 'easing' }.
  tailwind: {
    namespaces: [
      { ns: 'color', collection: 'color', group: null },
      { ns: 'radius', collection: 'core', group: 'radius' },
      { ns: 'breakpoint', collection: null, from: 'breakpoints' },
    ],
    held: [],
    rootFontSizePx: null,
  },

  responsive: { honourClasses: ['viewport-height', 'viewport-width', 'fluid-clamp', 'fixed'] },

  viewport: { heightUnit: 'dvh', widthUnit: 'vw', descriptionFallback: true, groups: ['device/'] },

  aliases: {},

  // 'utility' writes each Figma style as a Tailwind @utility; 'class' as a plain CSS class.
  styles: { emit: 'utility' },

  report: {
    title: 'Handoff report',
    policyRef: 'handoff.config.mjs',
    parity: { title: 'core/dimension parity', namePrefix: '--dimension-' },
    colourCollections: ['color'],
    notes: {},
  },

  // Printed at the top of every generated file.
  header: { regenerateCommand: 'npm run tokens' },
}
