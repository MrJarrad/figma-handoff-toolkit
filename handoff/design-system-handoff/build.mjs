// Build script: bundles the plugin main thread (src/code.ts) into a single
// code.js next to manifest.json. ui.html ships as static markup (no bundling
// needed — it has no separate TS entry point in this dev build).
import esbuild from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const baseDir = path.dirname(fileURLToPath(import.meta.url));
const abs = (...p) => path.join(baseDir, ...p);

const watch = process.argv.includes("--watch");

const ctx = await esbuild.context({
  // Figma's main-thread sandbox parser rejects modern syntax, so transpile down.
  absWorkingDir: baseDir,
  entryPoints: [abs("src/code.ts")],
  bundle: true,
  target: "es2017",
  format: "iife",
  outfile: abs("code.js"),
});

if (watch) {
  await ctx.watch();
  console.log("watching for changes...");
} else {
  await ctx.rebuild();
  await ctx.dispose();
  console.log(`[${new Date().toLocaleTimeString()}] built code.js`);
}
