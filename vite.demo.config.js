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
    // Le morceau 3D (Three.js, ~150 kB gzip) n'est chargé qu'à la demande,
    // quand le rendu 3D est choisi : on accepte sa taille. Motion, qui anime
    // aussi la page, est dans le script principal, partagé avec ce morceau.
    chunkSizeWarningLimit: 800,
  },
});
