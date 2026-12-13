import { defineConfig } from "vite";

export default defineConfig({
  // Relative base so the build works on Netlify, Vercel, or a GitHub Pages sub-path.
  base: "./",
  build: {
    target: "es2020",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
  server: { port: 5173 },
});
