import { mkdir, cp, rm } from "node:fs/promises";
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
await cp(at("public"), client, { recursive: true });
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
