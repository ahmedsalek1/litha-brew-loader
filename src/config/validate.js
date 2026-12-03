// Validation des options et des arguments. Toute erreur est une TypeError
// préfixée, avec la valeur reçue et les valeurs attendues.
import { DEFAULTS, CLOSABLE_DEFAULTS, DURATION_RANGE, MODES, COLOR_VARS, EVENTS } from "./defaults.js";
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

  if (o.autoClose !== false && (typeof o.autoClose !== "number" || !Number.isFinite(o.autoClose) || o.autoClose < 0)) {
    fail(`"autoClose" must be false or a delay in ms (>= 0), received ${show(o.autoClose)}.`);
  }
  if (typeof o.completeOnFull !== "boolean") fail(`"completeOnFull" must be a boolean.`);
  oneOf("reducedMotion", o.reducedMotion, ["auto", true, false]);
  if (o.container !== undefined && !(o.container && o.container.nodeType === 1)) {
    fail(`"container" must be a DOM element.`);
  }
  if (typeof o.injectStyles !== "boolean") fail(`"injectStyles" must be a boolean.`);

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
