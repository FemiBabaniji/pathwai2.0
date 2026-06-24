import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const extensionRoot = path.join(repoRoot, "src", "browser-extension");
const outdir = path.join(repoRoot, "tmp", "browser-extension");

async function copyStaticAssets() {
  const staticFiles = [
    "manifest.json",
    "popup.html",
    "sidepanel.html",
  ];

  await Promise.all(staticFiles.map((fileName) => (
    cp(path.join(extensionRoot, fileName), path.join(outdir, fileName))
  )));
}

async function main() {
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });

  await build({
    entryPoints: [
      path.join(extensionRoot, "background.ts"),
      path.join(extensionRoot, "popup.ts"),
      path.join(extensionRoot, "sidepanel.ts"),
      path.join(extensionRoot, "content-script.ts"),
    ],
    outdir,
    bundle: true,
    format: "esm",
    platform: "browser",
    target: ["chrome120"],
    sourcemap: false,
    minify: false,
    jsx: "automatic",
    loader: {
      ".ts": "ts",
    },
    define: {
      "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV ?? "production"),
    },
  });

  await copyStaticAssets();
  console.log(`Built unpacked Chrome extension to ${outdir}`);
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
