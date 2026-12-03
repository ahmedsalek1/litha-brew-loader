// Génère dist/litha-brew-loader.css (pour les sites qui désactivent
// l'injection : injectStyles: false + import "litha-brew-loader/style.css").
// L'ordre des fichiers est lu dans src/styles/index.css (source unique).
// Le résultat est minifié (lightningcss) : même contenu que le CSS injecté.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { transform } from "lightningcss";

const root = resolve(import.meta.dirname, "..");
const stylesDir = resolve(root, "src/styles");
const index = readFileSync(resolve(stylesDir, "index.css"), "utf8");
const files = [...index.matchAll(/@import\s+"\.\/([^"]+)";/g)].map((m) => m[1]);

if (files.length === 0) {
  console.error("build-css: aucun @import trouvé dans src/styles/index.css");
  process.exit(1);
}

const source = files.map((f) => readFileSync(resolve(stylesDir, f), "utf8")).join("\n");
const { code } = transform({ filename: "litha-brew-loader.css", code: Buffer.from(source), minify: true });
const css = "/*! litha-brew-loader | MIT License */\n" + code.toString();

mkdirSync(resolve(root, "dist"), { recursive: true });
writeFileSync(resolve(root, "dist/litha-brew-loader.css"), css);
const kb = (n) => (n / 1024).toFixed(1);
console.log(`dist/litha-brew-loader.css  ${files.length} fichiers, ${kb(source.length)} kB → ${kb(css.length)} kB (minifié)`);
