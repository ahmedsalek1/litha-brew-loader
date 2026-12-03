// Serveur de dev + build de la DÉMO (demo-dist/) — déployée sur GitHub Pages.
import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  root: resolve(import.meta.dirname, "demo"),
  // GitHub Pages sert le site sous /<nom-du-depot>/ : chemins relatifs = fonctionne partout.
  base: "./",
  build: {
    outDir: resolve(import.meta.dirname, "demo-dist"),
    emptyOutDir: true,
  },
});
