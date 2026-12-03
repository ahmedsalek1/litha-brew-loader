// Build de la BIBLIOTHÈQUE (dist/) — publié sur npm.
import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true,
    minify: true, // en mode bibliothèque, la sortie ES n'est pas minifiée par défaut
    lib: {
      entry: resolve(import.meta.dirname, "src/index.js"),
      name: "LithaBrewLoader", // variable globale pour l'usage <script> (UMD)
      formats: ["es", "umd"],
      fileName: (format) =>
        format === "es" ? "litha-brew-loader.js" : "litha-brew-loader.umd.cjs",
      cssFileName: "litha-brew-loader",
    },
  },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.js"],
    setupFiles: ["tests/setup.js"],
  },
});
