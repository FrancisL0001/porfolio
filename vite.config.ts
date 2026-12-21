import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: "src/frontend",
  publicDir: `${repoRoot}public`,
  envDir: repoRoot,
  plugins: [react(), tailwindcss()],
  build: { outDir: `${repoRoot}dist`, emptyOutDir: true },
  server: {
    // Same-origin /api in dev, mirroring the planned Vercel rewrite in prod.
    proxy: { "/api": "http://localhost:8000" },
  },
  test: {
    root: repoRoot,
    environment: "jsdom",
    include: ["tests/frontend/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/frontend/setup.ts"],
    // Node >= 25 ships a built-in localStorage that shadows jsdom's and is
    // non-functional without --localstorage-file. Disable it in test workers.
    execArgv: ["--no-experimental-webstorage"],
  },
});
