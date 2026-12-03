// Progression : valeur réelle (0-100) et niveau visuel du liquide (0-1).
// En mode indéterminé, le verre se remplit lentement vers CAP sans jamais
// l'atteindre (courbe asymptotique) : on montre que « ça avance » sans mentir
// sur un pourcentage. Mises à jour toutes les TICK ms ; la transition CSS lisse
// le mouvement (pas de requestAnimationFrame = pas de travail à chaque image).

export const INDETERMINATE_CAP = 0.9;
const TAU = 9000; // ms : ~63 % du chemin vers CAP après TAU
const TICK = 250;

export class ProgressController {
  #mode;
  #value = 0;
  #level = 0;
  #timer = null;
  #simStart = 0;
  #simFrom = 0;
  #onLevel;

  constructor({ mode, onLevel }) {
    this.#mode = mode;
    this.#onLevel = onLevel;
  }

  get mode() {
    return this.#mode;
  }

  /** Valeur réelle 0-100, ou null en mode indéterminé. */
  get value() {
    return this.#mode === "indeterminate" ? null : this.#value;
  }

  get level() {
    return this.#level;
  }

  get running() {
    return this.#timer !== null;
  }

  set(value) {
    this.pause();
    this.#mode = "determinate";
    this.#value = value;
    this.#setLevel(value / 100);
  }

  indeterminate() {
    this.#mode = "indeterminate";
  }

  /** Démarre la simulation si le mode est indéterminé (appelé à l'affichage). */
  start() {
    if (this.#mode !== "indeterminate" || this.#timer !== null) return;
    this.#simStart = Date.now();
    this.#simFrom = Math.min(this.#level, INDETERMINATE_CAP);
    this.#timer = setInterval(() => this.#tick(), TICK);
  }

  pause() {
    if (this.#timer !== null) clearInterval(this.#timer);
    this.#timer = null;
  }

  /** Fin du chargement : verre plein. */
  fill() {
    this.pause();
    this.#mode = "determinate";
    this.#value = 100;
    this.#setLevel(1);
  }

  reset(mode) {
    this.pause();
    this.#mode = mode;
    this.#value = 0;
    this.#setLevel(0);
  }

  #tick() {
    const t = Date.now() - this.#simStart;
    const from = this.#simFrom;
    this.#setLevel(from + (INDETERMINATE_CAP - from) * (1 - Math.exp(-t / TAU)));
  }

  #setLevel(level) {
    this.#level = level;
    this.#onLevel(level);
  }
}
