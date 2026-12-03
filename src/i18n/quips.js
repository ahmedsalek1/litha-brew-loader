// Messages humoristiques affichés à tour de rôle pendant la préparation
// (option humor: true). Une langue sans liste utilise l'anglais.

const QUIPS = new Map([
  [
    "fr",
    [
      "Mouture des octets en cours…",
      "Tassage des données… pas trop fort.",
      "Le serveur prend son temps, comme un bon espresso.",
      "Préchauffage des tasses et des processeurs…",
      "Extraction lente, arômes intenses.",
      "On ajoute une pincée de caféine au code…",
      "Pas de panique : un bon café ne se presse pas.",
      "Calibrage de la crème… presque parfait.",
      "Négociation en cours avec la machine…",
      "Un sucre ou deux kilo-octets ?",
    ],
  ],
  [
    "en",
    [
      "Grinding the bytes…",
      "Tamping the data… not too hard.",
      "Good things brew slowly.",
      "Warming up cups and CPUs…",
      "Slow extraction, rich aroma.",
      "Adding a pinch of caffeine to the code…",
      "Don't rush the coffee. Or the server.",
      "Calibrating the crema… almost perfect.",
      "Negotiating with the espresso machine…",
      "One sugar or two kilobytes?",
    ],
  ],
]);

/** Copie de la liste d'une langue (code déjà résolu, ex. "fr"). */
export function getQuips(locale) {
  return [...(QUIPS.get(locale) ?? QUIPS.get("en"))];
}

/** Ajoute ou remplace la liste d'une langue (appelé par registerLocale). */
export function setQuips(locale, list) {
  QUIPS.set(locale, [...list]);
}
