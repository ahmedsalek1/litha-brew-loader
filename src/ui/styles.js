// Injection du CSS (une seule fois par document, même avec plusieurs loaders).
// Désactivable (option injectStyles: false) pour les sites à CSP stricte, qui
// importent alors "litha-brew-loader/style.css".
import css from "../styles/index.css?inline";

const MARK = "data-litha-brew-loader";

export function injectStyles(doc, nonce) {
  if (doc.querySelector(`style[${MARK}]`)) return;
  const style = doc.createElement("style");
  style.setAttribute(MARK, "");
  if (nonce) style.nonce = nonce;
  style.textContent = css;
  doc.head.append(style);
}
