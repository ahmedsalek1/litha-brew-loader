// Validation des options et des arguments. Toute erreur est une TypeError
// préfixée, avec la valeur reçue et les valeurs attendues.
import {
  DEFAULTS,
  CLOSABLE_DEFAULTS,
  DURATION_RANGE,
  MESSAGE_INTERVAL_RANGE,
  DEFAULT_VOLUME,
  MODES,
  COLOR_VARS,
  EVENTS,
} from "./defaults.js";
import { THEMES } from "./themes.js";
import { SUPPORTED_DRINKS } from "../ui/svg/glass.js";
import { getLabels } from "../i18n/index.js";

const PREFIX = "[litha-brew-loader]";

export function fail(message) {
  throw new TypeError(`${PREFIX} ${message}`);
}

const show = (v) => (typeof v === "string" ? `"${v}"` : String(v));

function isPlainObject(v) {
  if (v === null || typeof v !== "object") return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function oneOf(name, value, allowed) {
  if (!allowed.includes(value)) {
    fail(`Invalid "${name}": ${show(value)}. Expected one of: ${allowed.join(", ")}.`);
  }
}

function optionalString(name, value) {
  if (value !== undefined && typeof value !== "string") {
    fail(`"${name}" must be a string, received ${show(value)}.`);
  }
}

function didYouMean(key, candidates) {
  const k = key.toLowerCase();
  const hit = candidates.find((c) => c.toLowerCase() === k);
  return hit ? ` Did you mean "${hit}"?` : "";
}

function normalizeClosable(value) {
  if (value === true) return { ...CLOSABLE_DEFAULTS };
  if (value === false) return { button: false, escape: false, backdrop: false };
  if (!isPlainObject(value)) fail(`"closable" must be a boolean or an object, received ${show(value)}.`);
  const out = { ...CLOSABLE_DEFAULTS };
  for (const [k, v] of Object.entries(value)) {
    if (!(k in CLOSABLE_DEFAULTS)) {
      fail(`Unknown "closable" key "${k}". Allowed: ${Object.keys(CLOSABLE_DEFAULTS).join(", ")}.`);
    }
    if (typeof v !== "boolean") fail(`"closable.${k}" must be a boolean, received ${show(v)}.`);
    out[k] = v;
  }
  return out;
}

function validateColors(colors) {
  if (!isPlainObject(colors)) fail(`"colors" must be an object, received ${show(colors)}.`);
  const keys = Object.keys(COLOR_VARS);
  const canCheck = typeof CSS !== "undefined" && typeof CSS.supports === "function";
  for (const [k, v] of Object.entries(colors)) {
    if (!(k in COLOR_VARS)) fail(`Unknown color "${k}". Allowed: ${keys.join(", ")}.${didYouMean(k, keys)}`);
    if (typeof v !== "string" || !v.trim()) fail(`Color "${k}" must be a non-empty string.`);
    if (canCheck && !CSS.supports("color", v)) fail(`Color "${k}" is not a valid CSS color: ${show(v)}.`);
  }
  return { ...colors };
}

function validateLabels(labels) {
  if (!isPlainObject(labels)) fail(`"labels" must be an object, received ${show(labels)}.`);
  const keys = Object.keys(getLabels("en"));
  for (const [k, v] of Object.entries(labels)) {
    if (!keys.includes(k)) fail(`Unknown label "${k}". Allowed: ${keys.join(", ")}.${didYouMean(k, keys)}`);
    if (typeof v !== "string") fail(`Label "${k}" must be a string.`);
  }
  return { ...labels };
}

/** Liste de messages : tableau non vide de chaînes non vides (copie figée). */
export function validateMessages(list, name = "messages") {
  if (!Array.isArray(list) || list.length === 0) fail(`"${name}" must be a non-empty array of strings.`);
  for (const m of list) {
    if (typeof m !== "string" || !m.trim()) fail(`"${name}" must only contain non-empty strings.`);
  }
  return Object.freeze([...list]);
}

/** Extensions : tableau de fonctions (copie figée). */
function validatePlugins(list) {
  if (!Array.isArray(list)) fail(`"plugins" must be an array of functions, received ${show(list)}.`);
  for (const p of list) {
    if (typeof p !== "function") fail(`"plugins" must only contain functions (e.g. machine3D()), received ${show(p)}.`);
  }
  return Object.freeze([...list]);
}

/** false | true | { volume } → false | { volume } */
function normalizeSound(sound) {
  if (sound === false) return false;
  if (sound === true) return Object.freeze({ volume: DEFAULT_VOLUME });
  if (!isPlainObject(sound)) fail(`"sound" must be a boolean or { volume }, received ${show(sound)}.`);
  for (const k of Object.keys(sound)) {
    if (k !== "volume") fail(`Unknown "sound" option "${k}". Allowed: volume.`);
  }
  const volume = sound.volume ?? DEFAULT_VOLUME;
  if (typeof volume !== "number" || !Number.isFinite(volume) || volume < 0 || volume > 1) {
    fail(`"sound.volume" must be a number between 0 and 1, received ${show(volume)}.`);
  }
  return Object.freeze({ volume });
}

/** Fusionne avec les valeurs par défaut, valide et renvoie des options figées. */
export function normalizeOptions(input = {}) {
  if (!isPlainObject(input)) fail("Options must be a plain object.");

  const known = Object.keys(DEFAULTS);
  for (const key of Object.keys(input)) {
    if (!known.includes(key)) fail(`Unknown option "${key}".${didYouMean(key, known)}`);
  }

  const o = { ...DEFAULTS };
  for (const [k, v] of Object.entries(input)) if (v !== undefined) o[k] = v;

  oneOf("drink", o.drink, SUPPORTED_DRINKS);
  oneOf("theme", o.theme, THEMES);
  oneOf("mode", o.mode, MODES);
  optionalString("message", o.message);
  optionalString("readyMessage", o.readyMessage);
  optionalString("locale", o.locale);
  optionalString("nonce", o.nonce);

  if (o.labels !== undefined) o.labels = validateLabels(o.labels);
  if (o.colors !== undefined) o.colors = validateColors(o.colors);

  const [min, max] = DURATION_RANGE;
  if (typeof o.duration !== "number" || !Number.isFinite(o.duration) || o.duration < min || o.duration > max) {
    fail(`"duration" must be a number of milliseconds between ${min} and ${max}, received ${show(o.duration)}.`);
  }

  o.closable = normalizeClosable(o.closable);

  if (typeof o.humor !== "boolean") fail(`"humor" must be a boolean.`);
  if (o.messages !== undefined) o.messages = validateMessages(o.messages);
  const [imin, imax] = MESSAGE_INTERVAL_RANGE;
  if (
    typeof o.messageInterval !== "number" ||
    !Number.isFinite(o.messageInterval) ||
    o.messageInterval < imin ||
    o.messageInterval > imax
  ) {
    fail(`"messageInterval" must be a number of milliseconds between ${imin} and ${imax}, received ${show(o.messageInterval)}.`);
  }
  o.sound = normalizeSound(o.sound);

  if (o.autoClose !== false && (typeof o.autoClose !== "number" || !Number.isFinite(o.autoClose) || o.autoClose < 0)) {
    fail(`"autoClose" must be false or a delay in ms (>= 0), received ${show(o.autoClose)}.`);
  }
  if (typeof o.completeOnFull !== "boolean") fail(`"completeOnFull" must be a boolean.`);
  oneOf("reducedMotion", o.reducedMotion, ["auto", true, false]);
  if (o.container !== undefined && !(o.container && o.container.nodeType === 1)) {
    fail(`"container" must be a DOM element.`);
  }
  if (typeof o.injectStyles !== "boolean") fail(`"injectStyles" must be a boolean.`);
  if (o.plugins !== undefined) o.plugins = validatePlugins(o.plugins);

  return Object.freeze(o);
}

export function validateProgress(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(`setProgress() expects a finite number between 0 and 100, received ${show(value)}.`);
  }
  return Math.min(100, Math.max(0, value));
}

export function assertEvent(type) {
  oneOf("event", type, EVENTS);
}
