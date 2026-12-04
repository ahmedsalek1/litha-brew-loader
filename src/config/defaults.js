// Options par défaut et tables de correspondance.

export const DEFAULTS = Object.freeze({
  drink: "espresso",
  theme: "espresso",
  mode: "indeterminate", // "indeterminate" | "determinate"
  message: undefined, // message pendant la préparation (sinon libellé de la langue)
  readyMessage: undefined, // message quand le café est prêt
  humor: false, // messages humoristiques à tour de rôle pendant la préparation
  messages: undefined, // liste personnalisée de messages à faire défiler
  messageInterval: 3500, // délai entre deux messages, en ms
  sound: false, // false | true | { volume } — ambiance sonore facultative
  locale: undefined, // "fr", "en"… (défaut : <html lang>, puis navigateur, puis "fr")
  labels: undefined, // surcharge partielle des libellés
  colors: undefined, // surcharge partielle des couleurs du thème
  duration: 2400, // durée d'un cycle d'animation, en ms
  closable: true, // true | false | { button, escape, backdrop }
  autoClose: false, // false | délai en ms après complete()
  completeOnFull: true, // setProgress(100) déclenche complete()
  reducedMotion: "auto", // "auto" | true | false
  container: undefined, // élément parent (défaut : document.body)
  injectStyles: true, // injecte le CSS automatiquement
  nonce: undefined, // nonce CSP pour la balise <style> injectée
  plugins: undefined, // extensions, ex. [machine3D()] de "litha-brew-loader/3d"
});

export const CLOSABLE_DEFAULTS = Object.freeze({ button: true, escape: true, backdrop: false });

export const DURATION_RANGE = Object.freeze([300, 20000]);

export const MESSAGE_INTERVAL_RANGE = Object.freeze([1000, 60000]);

export const DEFAULT_VOLUME = 0.4;

export const MODES = Object.freeze(["indeterminate", "determinate"]);

/** Clés acceptées par l'option `colors` → variable CSS correspondante. */
export const COLOR_VARS = Object.freeze({
  surface: "--lcl-surface",
  text: "--lcl-text",
  muted: "--lcl-muted",
  track: "--lcl-track",
  accent: "--lcl-accent",
  accentStrong: "--lcl-accent-strong",
  onAccent: "--lcl-on-accent",
  focus: "--lcl-focus",
  backdrop: "--lcl-backdrop",
  machine: "--lcl-machine",
  machineShade: "--lcl-machine-shade",
  chrome: "--lcl-chrome",
  handle: "--lcl-handle",
  coffee: "--lcl-coffee",
  coffeeLight: "--lcl-coffee-light",
  crema: "--lcl-crema",
  milk: "--lcl-milk",
  foam: "--lcl-foam",
  ledReady: "--lcl-led-ready",
});

export const EVENTS = Object.freeze(["show", "progress", "complete", "hide", "reset", "destroy"]);
