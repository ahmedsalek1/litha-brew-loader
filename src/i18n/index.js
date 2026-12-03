// Registre des langues. Ajouter une langue = créer un fichier et l'enregistrer
// ici, ou appeler registerLocale() depuis l'application hôte.
import fr from "./fr.js";
import en from "./en.js";
import { setQuips } from "./quips.js";

export const DEFAULT_LOCALE = "fr";

const locales = new Map([
  ["fr", fr],
  ["en", en],
]);

/**
 * Enregistre (ou complète) une langue. Les clés manquantes retombent sur l'anglais.
 * `quips` (facultatif) : messages humoristiques de cette langue (option humor).
 */
export function registerLocale(code, labels, quips) {
  if (typeof code !== "string" || !code.trim()) {
    throw new TypeError("[litha-brew-loader] registerLocale(): the locale code must be a non-empty string.");
  }
  if (!labels || typeof labels !== "object") {
    throw new TypeError("[litha-brew-loader] registerLocale(): labels must be an object.");
  }
  if (quips !== undefined && (!Array.isArray(quips) || !quips.length || quips.some((q) => typeof q !== "string" || !q.trim()))) {
    throw new TypeError("[litha-brew-loader] registerLocale(): quips must be a non-empty array of strings.");
  }
  const key = code.trim().toLowerCase();
  locales.set(key, { ...en, ...locales.get(key), ...labels });
  if (quips) setQuips(key, quips);
}

/** "fr-FR" → "fr" ; langue inconnue → langue par défaut. */
export function resolveLocale(code) {
  if (typeof code !== "string" || !code) return DEFAULT_LOCALE;
  const key = code.toLowerCase();
  if (locales.has(key)) return key;
  const base = key.split("-")[0];
  return locales.has(base) ? base : DEFAULT_LOCALE;
}

/** Copie des libellés d'une langue (jamais l'objet interne). */
export function getLabels(code) {
  return { ...locales.get(resolveLocale(code)) };
}

export function availableLocales() {
  return [...locales.keys()];
}
