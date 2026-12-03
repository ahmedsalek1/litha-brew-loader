// Build des INTÉGRATIONS (dist/adapters/) : React, Vue, Angular.
// Le cœur ("litha-brew-loader") et les frameworks restent externes : chaque
// intégration ne pèse que quelques centaines d'octets.
import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    outDir: "dist/adapters",
    emptyOutDir: false,
    sourcemap: true,
    minify: true,
    lib: {
      entry: {
        react: resolve(import.meta.dirname, "src/adapters/react.js"),
        vue: resolve(import.meta.dirname, "src/adapters/vue.js"),
        angular: resolve(import.meta.dirname, "src/adapters/angular.js"),
      },
      formats: ["es", "cjs"],
      fileName: (format, name) => `${name}.${format === "es" ? "js" : "cjs"}`,
    },
    rolldownOptions: {
      external: ["litha-brew-loader", "react", "vue", "@angular/core"],
    },
  },
});
