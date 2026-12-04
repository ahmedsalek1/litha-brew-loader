// Couleurs de la scène 3D : lues dans les variables CSS du loader. Thèmes,
// option colors (ex. colors.machine) et surcharges CSS s'appliquent donc
// aussi à la machine 3D, exactement comme au rendu SVG.
import { Color, SRGBColorSpace } from "three";

const VARS = {
  machine: "--lcl-machine",
  chrome: "--lcl-chrome",
  handle: "--lcl-handle",
  bay: "--lcl-bay-top",
  panel: "--lcl-panel",
  panelDeep: "--lcl-panel-deep",
  panelEdge: "--lcl-panel-edge",
  tile: "--lcl-tile",
  tileEdge: "--lcl-tile-edge",
  glyph: "--lcl-glyph",
  brand: "--lcl-brand",
  accent: "--lcl-accent",
  screen: "--lcl-screen",
  screenHi: "--lcl-screen-hi",
  screenInk: "--lcl-screen-ink",
  screenAccent: "--lcl-screen-accent",
  ledOff: "--lcl-led-off",
  ledPower: "--lcl-led-power",
  ledReady: "--lcl-led-ready",
  coffee: "--lcl-coffee",
  coffeeLight: "--lcl-coffee-light",
  crema: "--lcl-crema",
  cremaLight: "--lcl-crema-light",
  milk: "--lcl-milk",
  milkLight: "--lcl-milk-light",
  foam: "--lcl-foam",
  foamShade: "--lcl-foam-shade",
  cocoa: "--lcl-cocoa",
};

/** Valeurs du thème clair : utilisées si une variable manque (CSS non chargé). */
const FALLBACK = {
  machine: "#2b221e",
  chrome: "#b9bdc3",
  handle: "#1a1412",
  bay: "#0b0807",
  panel: "#221a17",
  panelDeep: "#0c0908",
  panelEdge: "#4a3d36",
  tile: "#241c18",
  tileEdge: "#8a5a2e",
  glyph: "#e9dccb",
  brand: "#d98532",
  accent: "#d98532",
  screen: "#1a1310",
  screenHi: "#3a2a21",
  screenInk: "#f5efe5",
  screenAccent: "#d98532",
  ledOff: "#3d302a",
  ledPower: "#d98532",
  ledReady: "#f2b866",
  coffee: "#2e1a10",
  coffeeLight: "#6b3e22",
  crema: "#c27f45",
  cremaLight: "#e8b67e",
  milk: "#c49568",
  milkLight: "#e2c29c",
  foam: "#fbf6ee",
  foamShade: "#e9d8c1",
  cocoa: "#5b3622",
};

let probe; // contexte 2D partagé : convertit n'importe quelle couleur CSS en RGBA

function probeContext() {
  if (probe === undefined) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      probe = canvas.getContext("2d", { willReadFrequently: true }) ?? null;
    } catch {
      probe = null;
    }
  }
  return probe;
}

function parseHex(value) {
  const m = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value.trim());
  if (!m) return null;
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  const n = parseInt(hex, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
}

/** Couleur CSS (hex, rgb, hsl, oklch, color-mix…) → { r, g, b, a } ou null. */
export function parseColor(value) {
  if (!value) return null;
  const ctx = probeContext();
  if (!ctx) return parseHex(value);
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "rgba(0, 0, 0, 0)";
  ctx.fillStyle = value; // ignoré si la valeur n'est pas une couleur
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return a === 0 ? parseHex(value) : { r, g, b, a: a / 255 };
}

/** Lit toutes les couleurs utiles sur l'élément racine du loader. */
export function readPalette(root) {
  const style = getComputedStyle(root);
  const palette = {};
  for (const [key, name] of Object.entries(VARS)) {
    palette[key] = parseColor(style.getPropertyValue(name).trim()) ?? parseHex(FALLBACK[key]);
  }
  return palette;
}

/** { r, g, b } → THREE.Color (gestion des couleurs sRGB → linéaire). */
export const toColor = (c) => new Color().setRGB(c.r / 255, c.g / 255, c.b / 255, SRGBColorSpace);

/** { r, g, b, a } → chaîne CSS pour le canvas 2D. */
export const toCSS = (c, alpha = c.a) => `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`;
