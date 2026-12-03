// Plugin de build : compacte le balisage SVG/HTML écrit dans les templates
// (`…`) des fichiers src/ui/** — retire les commentaires HTML, l'indentation
// et les retours à la ligne. Les sources restent lisibles ; seul le paquet
// publié est allégé. Le code est analysé (AST) : seules les parties
// littérales des templates sont modifiées, jamais le code JavaScript.

const COMMENT = /<!--[\s\S]*?-->/g;

function compact(raw) {
  return raw
    .replace(COMMENT, "")
    .replace(/>\s+</g, "><") // entre deux balises
    .replace(/\s*\n\s*/g, " ") // retours à la ligne + indentation
    .replace(/ {2,}/g, " ");
}

/** Parcourt l'AST ESTree et collecte les TemplateElement. */
function collect(node, out) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const n of node) collect(n, out);
    return;
  }
  if (node.type === "TemplateElement") out.push(node);
  for (const key in node) {
    if (key !== "parent") collect(node[key], out);
  }
}

export default function compactMarkup({ include = /[\\/]src[\\/]ui[\\/].*\.js$/ } = {}) {
  return {
    name: "litha:compact-markup",
    apply: "build",
    transform(code, id) {
      if (!include.test(id) || !code.includes("`")) return null;
      const elements = [];
      collect(this.parse(code), elements);
      // Remplacement de la fin vers le début : les positions restent valides.
      elements.sort((a, b) => b.start - a.start);
      let out = code;
      for (const el of elements) {
        const raw = code.slice(el.start, el.end);
        // Prudence : seulement du balisage, ou des blancs entre deux expressions.
        if (raw !== el.value.raw || !(raw.includes("<") || raw.trim() === "")) continue;
        out = out.slice(0, el.start) + compact(raw) + out.slice(el.end);
      }
      return out === code ? null : { code: out, map: null };
    },
  };
}
