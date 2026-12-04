// Classe publique. Coordonne : options → état → progression → rendu DOM.
// Le DOM est créé paresseusement au premier show() et réutilisé ensuite :
// une instance = un seul <dialog>, jamais de doublon.
import { normalizeOptions, validateProgress, assertEvent, fail } from "../config/validate.js";
import { COLOR_VARS } from "../config/defaults.js";
import { Emitter } from "./emitter.js";
import { StateMachine, STATES } from "./state.js";
import { ProgressController } from "./progress.js";
import { SoundEngine } from "./sound.js";
import { createLoaderDOM } from "../ui/renderer.js";
import { openDialog, closeDialog, lockScroll, unlockScroll } from "../ui/modal.js";
import { watchMotion } from "../ui/motion.js";
import { injectStyles } from "../ui/styles.js";
import { getLabels, resolveLocale } from "../i18n/index.js";
import { getQuips } from "../i18n/quips.js";
import { uid } from "../ui/uid.js";

/** Durée de l'animation de fermeture (doit correspondre à animations.css). */
export const CLOSE_DURATION = 220;

export class LithaCoffeeLoader {
  #o;
  #id = uid();
  #locale;
  #labels;
  #percentFormat;
  #message;
  #state = new StateMachine();
  #events = new Emitter();
  #progress;
  #refs = null;
  #stopMotionWatch = null;
  #returnFocus = null;
  #autoCloseTimer = null;
  #closing = null; // { promise, resolve, timer, reason }
  #backdropPress = false;
  #quips = null; // messages à faire défiler (humor / messages), ou null
  #quipTimer = null;
  #sound = null; // SoundEngine si l'option sound est active
  #pluginCleanups = []; // fonctions de nettoyage renvoyées par les extensions

  /** @param {import("../../types/index.d.ts").LithaCoffeeLoaderOptions} [options] */
  constructor(options = {}) {
    if (typeof document === "undefined") {
      throw new Error("[litha-brew-loader] A browser environment (document) is required.");
    }
    this.#o = normalizeOptions(options);
    this.#locale = resolveLocale(
      this.#o.locale || document.documentElement.lang || globalThis.navigator?.language,
    );
    this.#labels = { ...getLabels(this.#locale), ...this.#o.labels };
    this.#percentFormat = new Intl.NumberFormat(this.#locale, { style: "percent", maximumFractionDigits: 0 });
    this.#message = this.#o.message ?? this.#labels.message;
    this.#quips = this.#o.messages ?? (this.#o.humor ? getQuips(this.#locale) : null);
    if (this.#o.sound) this.#sound = new SoundEngine(this.#o.sound.volume);
    this.#progress = new ProgressController({
      mode: this.#o.mode,
      onLevel: (level) => this.#refs?.root.style.setProperty("--lcl-progress", level.toFixed(4)),
    });
  }

  // ───────────────────────── Lecture de l'état ─────────────────────────

  /** "idle" | "brewing" | "ready" | "hidden" | "destroyed" */
  get state() {
    return this.#state.value;
  }

  /** Progression réelle 0-100, ou null en mode indéterminé. */
  get progress() {
    return this.#progress.value;
  }

  /** "indeterminate" | "determinate" */
  get mode() {
    return this.#progress.mode;
  }

  get isVisible() {
    const s = this.#state.value;
    return s === STATES.BREWING || s === STATES.READY;
  }

  /** Le <dialog> (null avant le premier show() et après destroy()). */
  get element() {
    return this.#refs?.root ?? null;
  }

  get locale() {
    return this.#locale;
  }

  /** Son coupé ? (toujours true si l'option sound est désactivée) */
  get muted() {
    return this.#sound ? this.#sound.muted : true;
  }

  // ───────────────────────── Événements ─────────────────────────

  /** @returns {() => void} fonction de désabonnement */
  on(type, listener) {
    assertEvent(type);
    return this.#events.on(type, listener);
  }

  off(type, listener) {
    this.#events.off(type, listener);
    return this;
  }

  // ───────────────────────── Cycle de vie ─────────────────────────

  /** Affiche le loader. Sans effet s'il est déjà visible. Après hide(), repart de zéro. */
  show() {
    this.#assertAlive("show");
    if (this.#closing) this.#finishHide();
    if (this.isVisible) return this;

    if (this.#state.value === STATES.HIDDEN) this.#resetData();
    this.#mount();
    this.#state.to(STATES.BREWING);
    this.#render();

    const active = document.activeElement;
    this.#returnFocus = active && active !== document.body && typeof active.focus === "function" ? active : null;
    lockScroll(document);
    openDialog(this.#refs.root);
    this.#progress.start();
    this.#startQuips();
    this.#sound?.startPour();
    this.#events.emit("show");
    return this;
  }

  /** Progression réelle (0-100). Passe en mode déterminé. 100 → complete() (option completeOnFull). */
  setProgress(value) {
    this.#assertAlive("setProgress");
    const v = validateProgress(value);
    if (this.#state.value === STATES.READY) return this;
    this.#progress.set(v);
    this.#render();
    this.#events.emit("progress", { value: v });
    if (v >= 100 && this.#o.completeOnFull && this.#state.value === STATES.BREWING) this.complete();
    return this;
  }

  /** Repasse en mode indéterminé (durée inconnue). */
  setIndeterminate() {
    this.#assertAlive("setIndeterminate");
    if (this.#state.value === STATES.READY) return this;
    this.#progress.indeterminate();
    if (this.#state.value === STATES.BREWING) this.#progress.start();
    this.#render();
    return this;
  }

  /** Change le message affiché pendant la préparation (annoncé aux lecteurs d'écran). */
  setMessage(text) {
    this.#assertAlive("setMessage");
    if (typeof text !== "string") fail(`setMessage() expects a string, received ${String(text)}.`);
    this.#stopQuips(); // un message explicite remplace la rotation
    this.#message = text;
    if (this.#state.value === STATES.BREWING) {
      this.#render();
      this.#announce(text);
    }
    return this;
  }

  /** Fin du chargement : verre plein, état « prêt ». Sans effet si rien n'est en préparation. */
  complete() {
    this.#assertAlive("complete");
    if (this.#state.value !== STATES.BREWING) return this;
    this.#progress.fill();
    this.#stopQuips();
    this.#sound?.stopPour();
    this.#sound?.ding();
    this.#state.to(STATES.READY);
    this.#render();
    this.#announce(this.#labels.titleReady);
    this.#refs.actionBtn.focus({ preventScroll: true });
    this.#events.emit("complete");
    if (this.#o.autoClose !== false) {
      this.#autoCloseTimer = setTimeout(() => this.#hide("auto"), this.#o.autoClose);
    }
    return this;
  }

  /** Coupe (true) ou rétablit (false) le son. Sans effet si l'option sound est désactivée. */
  setMuted(muted) {
    this.#assertAlive("setMuted");
    if (typeof muted !== "boolean") fail(`setMuted() expects a boolean, received ${String(muted)}.`);
    this.#sound?.setMuted(muted);
    this.#render();
    return this;
  }

  /** Ferme la modale (avec animation). @returns {Promise<void>} résolue une fois fermée. */
  hide() {
    return this.#hide("api");
  }

  /** Remet la progression à zéro. Visible → nouvelle préparation ; masqué → état initial. */
  reset() {
    this.#assertAlive("reset");
    if (this.#closing) this.#finishHide();
    clearTimeout(this.#autoCloseTimer);
    this.#resetData();
    const s = this.#state.value;
    if (s === STATES.READY || s === STATES.BREWING) {
      this.#state.to(STATES.BREWING);
      this.#progress.start();
      this.#startQuips();
      this.#sound?.startPour();
    } else if (s === STATES.HIDDEN) {
      this.#state.to(STATES.IDLE);
    }
    this.#render();
    this.#events.emit("reset");
    return this;
  }

  /** Retire tout (DOM, minuteries, écouteurs). Définitif ; un second appel est sans effet. */
  destroy() {
    if (this.#state.value === STATES.DESTROYED) return;
    const wasVisible = this.isVisible;
    clearTimeout(this.#autoCloseTimer);
    this.#progress.pause();
    this.#stopQuips();
    this.#sound?.destroy();
    this.#sound = null;
    const closing = this.#closing;
    if (closing) clearTimeout(closing.timer);
    this.#closing = null;

    for (const cleanup of this.#pluginCleanups.splice(0)) {
      try {
        cleanup();
      } catch (error) {
        console.error("[litha-brew-loader] A plugin failed to clean up:", error);
      }
    }

    if (this.#refs) {
      this.#stopMotionWatch?.();
      closeDialog(this.#refs.root);
      if (wasVisible || closing) unlockScroll(document);
      this.#refs.root.remove();
      this.#refs = null;
    }
    if (wasVisible || closing) {
      this.#restoreFocus();
      this.#events.emit("hide", { reason: "destroy" });
    }
    closing?.resolve();
    this.#state.to(STATES.DESTROYED);
    this.#events.emit("destroy");
    this.#events.clear();
  }

  /**
   * Affiche un loader pendant une tâche asynchrone.
   * @param {Promise|((loader: LithaCoffeeLoader) => Promise)} task
   */
  static async track(task, options) {
    const loader = new LithaCoffeeLoader(options);
    loader.on("hide", () => queueMicrotask(() => loader.destroy()));
    loader.show();
    try {
      const pending = typeof task === "function" ? task(loader) : task;
      if (!pending || typeof pending.then !== "function") {
        fail("track() expects a Promise or a function returning a Promise.");
      }
      const result = await pending;
      loader.complete();
      return result;
    } catch (error) {
      await loader.hide();
      loader.destroy();
      throw error;
    }
  }

  // ───────────────────────── Interne ─────────────────────────

  #assertAlive(method) {
    if (this.#state.value === STATES.DESTROYED) {
      throw new Error(`[litha-brew-loader] Cannot call ${method}() on a destroyed loader.`);
    }
  }

  #hide(reason) {
    if (this.#state.value === STATES.DESTROYED) return Promise.resolve();
    if (this.#closing) return this.#closing.promise;
    if (!this.isVisible) return Promise.resolve();

    clearTimeout(this.#autoCloseTimer);
    this.#progress.pause();
    this.#stopQuips();
    this.#sound?.stopPour();
    const root = this.#refs.root;
    root.classList.add("is-closing");
    const delay = root.dataset.motion === "reduce" ? 0 : CLOSE_DURATION;

    let resolve;
    const promise = new Promise((r) => (resolve = r));
    this.#closing = { promise, resolve, reason, timer: setTimeout(() => this.#finishHide(), delay) };
    return promise;
  }

  #finishHide() {
    const closing = this.#closing;
    if (!closing) return;
    clearTimeout(closing.timer);
    this.#closing = null;

    const root = this.#refs.root;
    root.classList.remove("is-closing");
    this.#state.to(STATES.HIDDEN);
    closeDialog(root);
    unlockScroll(document);
    this.#render();
    this.#restoreFocus();
    this.#events.emit("hide", { reason: closing.reason });
    closing.resolve();
  }

  #restoreFocus() {
    const target = this.#returnFocus;
    this.#returnFocus = null;
    if (target?.isConnected) target.focus({ preventScroll: true });
  }

  /**
   * Fait défiler les messages (humor / messages) pendant la préparation.
   * Le premier affiché reste le message de base ; la liste « humor » démarre
   * à un endroit aléatoire. Pas d'annonce aux lecteurs d'écran : la rotation
   * serait trop bavarde (le message reste lisible dans la modale).
   */
  #startQuips() {
    this.#stopQuips();
    const list = this.#quips;
    if (!list?.length || this.#state.value !== STATES.BREWING) return;
    let i = this.#o.messages ? 0 : Math.floor(Math.random() * list.length);
    this.#quipTimer = setInterval(() => {
      this.#message = list[i];
      i = (i + 1) % list.length;
      this.#render();
    }, this.#o.messageInterval);
  }

  #stopQuips() {
    if (this.#quipTimer !== null) clearInterval(this.#quipTimer);
    this.#quipTimer = null;
  }

  #resetData() {
    this.#progress.reset(this.#o.mode);
    this.#message = this.#o.message ?? this.#labels.message;
  }

  #mount() {
    if (this.#refs) return;
    const o = this.#o;
    if (o.injectStyles) injectStyles(document, o.nonce);

    const refs = createLoaderDOM({
      id: this.#id,
      drink: o.drink,
      theme: o.theme,
      labels: this.#labels,
      message: this.#message,
      closeButton: o.closable.button,
      soundButton: Boolean(o.sound),
    });
    const root = refs.root;
    root.setAttribute("lang", this.#locale);
    root.style.setProperty("--lcl-cycle", `${o.duration}ms`);
    for (const [key, value] of Object.entries(o.colors ?? {})) {
      root.style.setProperty(COLOR_VARS[key], value);
    }
    this.#stopMotionWatch = watchMotion(o.reducedMotion, (m) => (root.dataset.motion = m));

    refs.closeBtn.addEventListener("click", () => this.#hide("button"));
    refs.soundBtn.addEventListener("click", () => this.setMuted(!this.muted));
    refs.actionBtn.addEventListener("click", () => this.#hide("action"));

    // Échap : on intercepte nous-mêmes (le « cancel » natif n'est pas toujours annulable).
    root.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (o.closable.escape) this.#hide("escape");
    });
    root.addEventListener("cancel", (e) => e.preventDefault());

    // Fond : il faut que l'appui ET le relâchement aient lieu sur le fond
    // (évite de fermer après une sélection de texte qui déborde de la carte).
    root.addEventListener("pointerdown", (e) => (this.#backdropPress = e.target === root));
    root.addEventListener("click", (e) => {
      const onBackdrop = e.target === root && this.#backdropPress;
      this.#backdropPress = false;
      if (onBackdrop && o.closable.backdrop) this.#hide("backdrop");
    });

    // Filet de sécurité : si le navigateur ferme le dialog sans passer par nous.
    root.addEventListener("close", () => {
      if (!this.isVisible || this.#closing) return;
      if (o.closable.escape) {
        this.#closing = { promise: Promise.resolve(), resolve: () => {}, reason: "escape", timer: null };
        this.#finishHide();
      } else {
        openDialog(root);
      }
    });

    (o.container ?? document.body).append(root);
    this.#refs = refs;
    this.#startPlugins(root);
  }

  /**
   * Démarre les extensions (option plugins) une fois le DOM en place. Une
   * extension qui échoue est signalée en console sans casser le loader : le
   * rendu SVG reste disponible.
   */
  #startPlugins(root) {
    const context = {
      loader: this,
      root,
      scene: root.querySelector(".lcl-scene"),
      level: () => this.#progress.level,
    };
    for (const plugin of this.#o.plugins ?? []) {
      try {
        const cleanup = plugin(context);
        if (typeof cleanup === "function") this.#pluginCleanups.push(cleanup);
      } catch (error) {
        console.error("[litha-brew-loader] A plugin failed to start:", error);
      }
    }
  }

  #render() {
    const r = this.#refs;
    if (!r) return;
    const s = this.#state.value;
    const ready = s === STATES.READY;
    const brewing = s === STATES.BREWING;
    const indeterminate = this.#progress.mode === "indeterminate";

    r.root.classList.toggle("is-pouring", brewing);
    r.root.classList.toggle("is-indeterminate", indeterminate && !ready);
    r.root.classList.toggle("is-ready", ready);
    r.root.setAttribute("aria-busy", String(brewing));
    r.soundBtn.setAttribute("aria-pressed", String(!this.muted));
    r.root.style.setProperty("--lcl-progress", this.#progress.level.toFixed(4));

    r.title.textContent = ready ? this.#labels.titleReady : this.#labels.titleBrewing;
    r.message.textContent = ready ? (this.#o.readyMessage ?? this.#labels.readyMessage) : this.#message;

    if (indeterminate) {
      r.progress.removeAttribute("aria-valuenow");
      r.percent.textContent = "";
    } else {
      const v = this.#progress.value;
      r.progress.setAttribute("aria-valuenow", String(Math.round(v)));
      r.percent.textContent = this.#percentFormat.format(v / 100);
    }
  }

  #announce(text) {
    if (this.#refs) this.#refs.live.textContent = text;
  }
}
