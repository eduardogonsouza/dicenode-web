import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Plugin, Rolldown } from "vite";

const WORKER = "src/serviceWorker/worker.js";
const OFFLINE_MODULES = [
  /\/src\/screens\/GuestTabletop\/index\.tsx$/,
  /\/src\/screens\/Players\/[^/]+\.tsx$/,
  /virtual:stamp-icons\/0$/,
];
const HEAVY_FONT = /\.woff$|\.woff2$/;
const LATIN_FONT = /-latin(?!-ext)[\w-]*\.woff2$/;

const isOffline = (chunk: Rolldown.OutputChunk) =>
  (chunk.isEntry && chunk.facadeModuleId?.endsWith("index.html")) ||
  chunk.moduleIds.some((id) =>
    OFFLINE_MODULES.some((pattern) => pattern.test(id.replaceAll("\\", "/"))),
  );

function filesOf(bundle: Rolldown.OutputBundle) {
  const files = new Set<string>();
  const add = (name: string) => {
    const chunk = bundle[name];
    if (chunk?.type !== "chunk" || files.has(name)) return;
    files.add(name);
    chunk.viteMetadata?.importedCss.forEach((css) => files.add(css));
    chunk.viteMetadata?.importedAssets.forEach((asset) => files.add(asset));
    chunk.imports.forEach(add);
  };
  for (const output of Object.values(bundle)) {
    if (output.type === "chunk" && isOffline(output)) add(output.fileName);
  }
  return [...files].filter((file) => !HEAVY_FONT.test(file) || LATIN_FONT.test(file)).sort();
}

export function offlinePages(): Plugin {
  return {
    name: "dicenode-offline-pages",
    apply: "build",
    enforce: "post",
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const files = ["/", ...filesOf(bundle).map((file) => `/${file}`)];
        const worker = readFileSync(WORKER, "utf8");
        const version = createHash("sha256")
          .update(worker + files.join())
          .digest("hex")
          .slice(0, 12);
        const source = worker
          .replace("__VERSION__", version)
          .replace("__FILES__", JSON.stringify(files));
        this.emitFile({ type: "asset", fileName: "sw.js", source });
      },
    },
  };
}
