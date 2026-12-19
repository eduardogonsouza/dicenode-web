import { publicPages } from "./publicPages";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const fileEnv = loadEnv("", process.cwd(), "VITE_API_URL_");
const apiBaseUrl =
  process.env.VITE_API_BASE_URL ?? fileEnv[`VITE_API_URL_${process.env.API_TARGET}`] ?? "";

export default defineConfig({
  plugins: [publicPages(), react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  define: { "import.meta.env.VITE_API_BASE_URL": JSON.stringify(apiBaseUrl) },
});
