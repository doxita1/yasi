import { mkdir, cp, readFile, rm, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url)),
  at = (...parts) => path.join(root, ...parts);
await mkdir(at("dist", "server"), { recursive: true });
await mkdir(at("dist", ".openai"), { recursive: true });
const client = at("dist", "client");
if (path.relative(root, client) !== path.join("dist", "client"))
  throw Error("Unexpected build path");
await rm(client, { recursive: true, force: true });
const source = at("public");
const html = await readFile(at("public", "index.html"), "utf8");
const stylesheet = /<link\s+rel="stylesheet"\s+href="\/([^"]+)"[^>]*>/g;
const styles = [...html.matchAll(stylesheet)].map(match => match[1]);
if (!styles.length) throw Error("No stylesheets found in public/index.html");
const bundledStyles = new Set(styles);
await cp(source, client, {
  recursive: true,
  filter(file) {
    const name = path.relative(source, file);
    return name !== "index.html" && !/^[^/\\]+\.js$/.test(name) && !bundledStyles.has(name);
  },
});
const options = {
  absWorkingDir: root,
  outdir: client,
  entryNames: "assets/[name]-[hash]",
  bundle: true,
  minify: true,
  charset: "utf8",
  target: "es2022",
  metafile: true,
};
async function bundleApp() {
  const entry = "public/app.js";
  const js = {
    ...options,
    entryPoints: [entry],
    splitting: true,
    format: "esm",
    chunkNames: "assets/chunk-[hash]",
  };
  // esbuild groups modules by which entries reach them. Each lazy boundary shares
  // the running shell, so make that reachability explicit without duplicating it.
  const { metafile } = await build({ ...js, minify: false, write: false });
  const shellImports = metafile.inputs[entry].imports
    .filter(dep => dep.kind === "import-statement" && !dep.external)
    .map(dep => "import " + JSON.stringify(at(dep.path)) + ";");
  const defaults = new Set(Object.values(metafile.outputs)
    .filter(output => output.entryPoint && output.exports.includes("default"))
    .map(output => at(output.entryPoint)));
  return build({ ...js, plugins: [{
    name: "share-app-shell",
    setup(builder) {
      builder.onResolve({ filter: /^\.{1,2}\/.*\.js$/ }, args => {
        if (args.kind === "dynamic-import")
          return { path: path.resolve(args.resolveDir, args.path), namespace: "lazy-entry" };
      });
      builder.onLoad({ filter: /.*/, namespace: "lazy-entry" }, ({ path: file }) => {
        const target = JSON.stringify(file);
        const imports = [...shellImports, "export * from " + target + ";"];
        if (defaults.has(file)) imports.push("export { default } from " + target + ";");
        return { contents: imports.join("\n"), resolveDir: path.dirname(file) };
      });
    },
  }] });
}
const [script, css] = await Promise.all([
  bundleApp(),
  build({
    ...options,
    stdin: {
      contents: styles.map(name => '@import "./' + name + '";').join("\n"),
      resolveDir: source,
      loader: "css",
      sourcefile: "app.css",
    },
    entryNames: "assets/app-[hash]",
    external: ["/assets/*"],
  }),
]);
const outputs = script.metafile.outputs;
const entry = Object.keys(outputs).find(key => outputs[key].entryPoint === "public/app.js");
const webPath = output => "/" + path.relative(client, at(output)).split(path.sep).join("/");
const preloads = new Set();
function preloadImports(file) {
  for (const dep of outputs[file].imports) {
    if (dep.kind !== "import-statement" || dep.external || preloads.has(dep.path)) continue;
    preloads.add(dep.path);
    preloadImports(dep.path);
  }
}
preloadImports(entry);
const links = [
  '<link rel="stylesheet" href="' + webPath(Object.keys(css.metafile.outputs)[0]) + '" data-core-words data-input-lab="1" />',
  ...Array.from(preloads, file => '<link rel="modulepreload" href="' + webPath(file) + '" />'),
].join("\n    ");
await writeFile(at("dist", "client", "index.html"), html
  .replace(stylesheet, (tag, name) => name === styles[0] ? links : "")
  .replace(/^\s*\r?\n/gm, "")
  .replace('src="/app.js"', 'src="' + webPath(entry) + '"'));
await cp(at(".openai", "hosting.json"), at("dist", ".openai", "hosting.json"));
await cp(at("drizzle"), at("dist", ".openai", "drizzle"), { recursive: true });
await build({
  entryPoints: [at("server", "worker.js")],
  outfile: at("dist", "server", "index.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
});
console.log("Built Sites Worker, client assets and hosted migrations.");
