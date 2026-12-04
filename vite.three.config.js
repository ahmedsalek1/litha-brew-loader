// Build de l'EXTENSION 3D (dist/3d/) : machine espresso Three.js + Motion.
// Three.js et Motion restent externes (dépendances facultatives installées
// par le site) : seuls ceux qui activent la 3D les téléchargent.
import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    outDir: "dist/3d",
    emptyOutDir: false,
    sourcemap: true,
    minify: true,
    rolldownOptions: {
      external: ["three", "motion", "litha-brew-loader"],
      output: { minify: true },
    },
    lib: {
      entry: resolve(import.meta.dirname, "src/three/index.js"),
      formats: ["es", "cjs"],
      fileName: (format) => `litha-3d.${format === "es" ? "js" : "cjs"}`,
    },
  },
});
