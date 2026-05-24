import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import logseqPlugin from "vite-plugin-logseq";

export default defineConfig({
  plugins: [logseqPlugin(), react()],
  build: {
    target: "esnext",
    minify: "esbuild",
    sourcemap: true,
  },
});
