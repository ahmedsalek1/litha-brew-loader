// Résout la préférence de mouvement et suit ses changements en direct
// (l'utilisateur peut activer « réduire les animations » pendant l'affichage).
const noop = () => {};

/** @returns {() => void} fonction d'arrêt de l'écoute */
export function watchMotion(preference, apply) {
  if (preference === true) {
    apply("reduce");
    return noop;
  }
  if (preference === false) {
    apply("full");
    return noop;
  }
  const mq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const update = () => apply(mq?.matches ? "reduce" : "full");
  update();
  if (!mq?.addEventListener) return noop;
  mq.addEventListener("change", update);
  return () => mq.removeEventListener("change", update);
}
