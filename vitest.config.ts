import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ["src/domain/**/*.test.ts"],
      environment: "node",
      passWithNoTests: true,
    },
  }),
);
