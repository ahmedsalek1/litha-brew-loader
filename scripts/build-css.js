// Génère dist/litha-brew-loader.css (pour les sites qui désactivent
// l'injection : injectStyles: false + import "litha-brew-loader/style.css").
// L'ordre des fichiers est lu dans src/styles/index.css (source unique).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const stylesDir = resolve(root, "src/styles");
const index = readFileSync(resolve(stylesDir, "index.css"), "utf8");
const files = [...index.matchAll(/@import\s+"\.\/([^"]+)";/g)].map((m) => m[1]);

if (files.length === 0) {
  console.error("build-css: aucun @import trouvé dans src/styles/index.css");
  process.exit(1);
}

const css =
  "/*! litha-brew-loader | MIT License */\n" +
  files.map((f) => `/* ${f} */\n${readFileSync(resolve(stylesDir, f), "utf8")}`).join("\n");

mkdirSync(resolve(root, "dist"), { recursive: true });
writeFileSync(resolve(root, "dist/litha-brew-loader.css"), css);
console.log(`dist/litha-brew-loader.css  ${files.length} fichiers, ${(css.length / 1024).toFixed(1)} kB`);
