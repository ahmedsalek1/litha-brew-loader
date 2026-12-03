// Registre des langues. Ajouter une langue = créer un fichier et l'enregistrer
// ici, ou appeler registerLocale() depuis l'application hôte.
import fr from "./fr.js";
import en from "./en.js";

export const DEFAULT_LOCALE = "fr";

const locales = new Map([
  ["fr", fr],
  ["en", en],
]);

/** Enregistre (ou complète) une langue. Les clés manquantes retombent sur l'anglais. */
export function registerLocale(code, labels) {
  if (typeof code !== "string" || !code.trim()) {
    throw new TypeError("registerLocale: le code de langue doit être une chaîne non vide.");
  }
  if (!labels || typeof labels !== "object") {
    throw new TypeError("registerLocale: les libellés doivent être un objet.");
  }
  const key = code.trim().toLowerCase();
  locales.set(key, { ...en, ...locales.get(key), ...labels });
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
