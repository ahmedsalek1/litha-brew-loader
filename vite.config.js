// Build de la BIBLIOTHÈQUE (dist/) — publié sur npm.
import { defineConfig } from "vite";
import { resolve } from "node:path";
import compactMarkup from "./scripts/compact-markup.js";

export default defineConfig({
  plugins: [compactMarkup()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true,
    minify: true, // en mode bibliothèque, la sortie ES n'est pas minifiée par défaut
    rolldownOptions: {
      // Vite garde les espaces de la sortie ES en mode bibliothèque : on force
      // la minification complète (espaces + noms + simplifications).
      output: { minify: true },
    },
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
    alias: {
      // Les intégrations importent le paquet par son nom : en test, on pointe vers les sources.
      "litha-brew-loader": resolve(import.meta.dirname, "src/index.js"),
      "@angular/core": resolve(import.meta.dirname, "tests/stubs/angular-core.js"),
    },
  },
});
