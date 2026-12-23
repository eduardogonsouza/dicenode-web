import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

process.chdir(process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase()));
await import(pathToFileURL(resolve("node_modules/vitest/vitest.mjs")).href);
