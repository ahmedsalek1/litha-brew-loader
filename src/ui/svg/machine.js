// Machine espresso automatique — dessin original (aucun logo de fabricant ;
// « LITHA » est un simple mot en texte, pas un logo officiel).
// Repère : viewBox 0 0 240 300. Les couleurs viennent des variables CSS (thèmes).
// Disposition (de haut en bas) : couvercles, panneau de commande avec écran,
// bandeau métallique, tête de distribution, niche à tasse, bac d'égouttage.
// Le bec (deux sorties, x = 115 et 125, bas à y = 171) et le plateau (y = 248)
// sont alignés sur le verre et l'écoulement (glass.js, effects.js).

/**
 * Panneau de commande : touches [x, y, type de tasse, boisson reliée].
 * Partagé avec le rendu 3D (litha-brew-loader/3d), qui redessine le même
 * panneau sur une texture : les deux rendus restent identiques.
 */
export const PANEL_TILES = [
  [58, 34, "cup", "espresso"],
  [76, 34, "tall", "lungo"],
  [58, 56, "milk", "cappuccino"],
  [76, 56, "cup"],
  [153, 34, "tall"],
  [171, 34, "milk"],
  [153, 56, "cup"],
  [171, 56, "milk"],
];

/** Tracés de l'écran (tasse, coche) et des flèches de navigation. */
export const SCREEN_CUP = [
  "M112.5 39.5 h13 v5.5 q0 5 -5 5 h-3 q-5 0 -5 -5 z",
  "M125.5 41.5 h1.6 q2.4 0 2.4 2.2 q0 2.2 -2.4 2.2 h-1.9",
];
export const SCREEN_CHECK = "M113 45 l4.6 4.4 l9.4 -9";
export const NAV = ["M106 72 l2.5 -2.5 l2.5 2.5", "M117 69.5 h6 M117 71.5 h6 M117 73.5 h6", "M129 70 l2.5 2.5 l2.5 -2.5"];

/** Pictogramme d'une touche : contour de la tasse + café (tracés SVG). */
export function tileGlyph(x, y, kind) {
  const cx = x + 5.5;
  return kind === "tall"
    ? { cup: `M${cx - 2} ${y + 2.6} h4 l-.5 6 h-3 z`, coffee: `M${cx - 1.4} ${y + 5.6} h2.8 v2.6 h-2.8 z` }
    : {
        cup: `M${cx - 2.8} ${y + 4.4} h5.6 v2 q0 2.4 -2.4 2.4 h-.8 q-2.4 0 -2.4 -2.4 z`,
        coffee: `M${cx - 2.2} ${y + 5} h4.4 v1.2 q0 1.9 -1.9 1.9 h-.6 q-1.9 0 -1.9 -1.9 z`,
      };
}

/**
 * Petites touches « boisson » du panneau : tuile + tasse miniature.
 * `drink` (facultatif) relie la touche à une boisson : elle s'allume en ambre
 * quand cette boisson est préparée (voir .lcl[data-drink] dans scene.css).
 */
function drinkTile(x, y, kind, drink) {
  const g = tileGlyph(x, y, kind);
  const coffee = kind === "milk" ? "lcl-glyph-coffee is-milk" : "lcl-glyph-coffee";
  const sel = drink ? ` is-${drink}` : "";
  return `<rect class="lcl-tile${sel}" x="${x}" y="${y}" width="11" height="11" rx="2"/>
    <path class="lcl-glyph" d="${g.cup}"/><path class="${coffee}" d="${g.coffee}"/>
    <rect class="lcl-tile-label" x="${x + 1}" y="${y + 13}" width="9" height="1.2" rx=".6"/>`;
}

/** Grains de café décoratifs autour du cercle : [x, y, rotation, échelle]. */
const BEANS = [
  [19, 74, -28, 1.35],
  [13, 148, 16, 1.15],
  [23, 222, -52, 1.4],
  [221, 92, 34, 1.3],
  [226, 182, -14, 1.1],
];

function beans(id) {
  return `<g class="lcl-beans">${BEANS.map(
    ([x, y, r, s]) =>
      `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><use class="lcl-bean" href="#${id}-bean"/></g>`,
  ).join("")}</g>`;
}

function grille() {
  let out = "";
  for (let x = 52; x <= 188; x += 6) {
    out += `<line x1="${x}" y1="251.5" x2="${x}" y2="259.5"/>`;
  }
  return out;
}

export function machineDefs(id) {
  return `
    <radialGradient id="${id}-halo" cx=".42" cy=".38" r=".7">
      <stop offset="0" class="lcl-c-halo-hi"/>
      <stop offset="1" class="lcl-c-halo"/>
    </radialGradient>
    <radialGradient id="${id}-bean-fill" cx=".35" cy=".3" r=".8">
      <stop offset="0" class="lcl-c-bean-hi"/>
      <stop offset="1" class="lcl-c-bean"/>
    </radialGradient>
    <g id="${id}-bean">
      <ellipse rx="4.4" ry="6" fill="url(#${id}-bean-fill)"/>
      <path class="lcl-bean-groove" d="M.2 -5.2 C-1.8 -2.4 1.8 2.4 -.2 5.2"/>
    </g>
    <filter id="${id}-soft" x="-30%" y="-200%" width="160%" height="500%">
      <feGaussianBlur stdDeviation="4"/>
    </filter>
    <filter id="${id}-glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="3"/>
    </filter>
    <linearGradient id="${id}-body" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" class="lcl-c-machine-shade"/>
      <stop offset=".12" class="lcl-c-machine"/>
      <stop offset=".5" class="lcl-c-machine-mid"/>
      <stop offset=".88" class="lcl-c-machine"/>
      <stop offset="1" class="lcl-c-machine-shade"/>
    </linearGradient>
    <linearGradient id="${id}-chrome" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" class="lcl-c-chrome-dark"/>
      <stop offset=".3" class="lcl-c-chrome-light"/>
      <stop offset=".55" class="lcl-c-chrome"/>
      <stop offset=".8" class="lcl-c-chrome-light"/>
      <stop offset="1" class="lcl-c-chrome-dark"/>
    </linearGradient>
    <linearGradient id="${id}-steel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="lcl-c-chrome-light"/>
      <stop offset=".45" class="lcl-c-chrome"/>
      <stop offset="1" class="lcl-c-chrome-dark"/>
    </linearGradient>
    <linearGradient id="${id}-panel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="lcl-c-panel"/>
      <stop offset="1" class="lcl-c-panel-deep"/>
    </linearGradient>
    <linearGradient id="${id}-gloss" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" class="lcl-c-gloss"/>
      <stop offset=".6" class="lcl-c-gloss-none"/>
    </linearGradient>
    <linearGradient id="${id}-bay" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="lcl-c-bay-top"/>
      <stop offset="1" class="lcl-c-bay"/>
    </linearGradient>
    <linearGradient id="${id}-screen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="lcl-c-screen-hi"/>
      <stop offset="1" class="lcl-c-screen"/>
    </linearGradient>
    <linearGradient id="${id}-shine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" class="lcl-c-gloss-none"/>
      <stop offset=".5" class="lcl-c-shine"/>
      <stop offset="1" class="lcl-c-gloss-none"/>
    </linearGradient>
    <clipPath id="${id}-screen-clip"><rect x="98" y="34" width="44" height="26" rx="2.5"/></clipPath>`;
}

/** Décor derrière la machine : cercle ambré, pointillés, grains de café. */
export function machineArt(id) {
  return `
    <circle class="lcl-halo" cx="120" cy="150" r="112" fill="url(#${id}-halo)"/>
    <circle class="lcl-halo-ring" cx="120" cy="150" r="118"/>
    ${beans(id)}`;
}

/** Ombre, carrosserie, panneau de commande, écran, buse vapeur, distribution. */
export function machineBody(id) {
  const chrome = `url(#${id}-chrome)`;
  return `
    <ellipse class="lcl-shadow" cx="120" cy="289" rx="96" ry="7" filter="url(#${id}-soft)"/>
    <ellipse class="lcl-shadow-contact" cx="120" cy="287" rx="84" ry="2.4"/>

    <rect x="40" y="5" width="74" height="10" rx="4" fill="${chrome}"/>
    <rect x="126" y="5" width="74" height="10" rx="4" fill="${chrome}"/>
    <rect class="lcl-lid-seam" x="40" y="12" width="160" height="2"/>

    <rect x="36" y="12" width="168" height="262" rx="14" fill="url(#${id}-body)"/>

    <!-- Panneau de commande (verre noir) -->
    <rect class="lcl-panel-edge" x="43" y="16" width="154" height="80" rx="9"/>
    <rect x="45" y="18" width="150" height="76" rx="7.5" fill="url(#${id}-panel)"/>
    <text class="lcl-wordmark" x="120" y="28" text-anchor="middle">LITHA</text>

    ${PANEL_TILES.map((t) => drinkTile(...t)).join("")}

    <rect class="lcl-screen-glow" x="96" y="32" width="48" height="30" rx="4" filter="url(#${id}-glow)"/>
    <rect class="lcl-screen-bezel" x="96.5" y="32.5" width="47" height="29" rx="3.5"/>
    <g clip-path="url(#${id}-screen-clip)">
      <rect x="98" y="34" width="44" height="26" fill="url(#${id}-screen)"/>
      <g class="lcl-screen-cup">${SCREEN_CUP.map((d) => `<path class="lcl-screen-ink" d="${d}"/>`).join("")}</g>
      <path class="lcl-screen-check" d="${SCREEN_CHECK}"/>
      <rect class="lcl-screen-track" x="104" y="54" width="32" height="2.4" rx="1.2"/>
      <rect class="lcl-screen-bar" x="104" y="54" width="32" height="2.4" rx="1.2"/>
      <rect class="lcl-screen-shine" x="92" y="30" width="12" height="34" fill="url(#${id}-shine)"/>
    </g>
    <g class="lcl-nav">${NAV.map((d) => `<path d="${d}"/>`).join("")}</g>

    <circle class="lcl-led lcl-led-power" cx="58" cy="85" r="2.4"/>
    <circle class="lcl-led-halo" cx="182" cy="85" r="6"/>
    <circle class="lcl-led lcl-led-ready" cx="182" cy="85" r="2.4"/>
    <path d="M47 20 H150 L108 92 H47 Z" fill="url(#${id}-gloss)"/>

    <!-- Bandeau métallique, niche à tasse, joues chromées biseautées -->
    <rect x="36" y="98" width="168" height="4.5" fill="${chrome}"/>
    <rect class="lcl-brand-line" x="36" y="96.6" width="168" height="1.2"/>
    <rect x="64" y="112" width="112" height="140" rx="6" fill="url(#${id}-bay)"/>
    <rect class="lcl-bay-light" x="66" y="214" width="108" height="36" rx="5"/>
    <path d="M37 102.5 H86 V116 L69 148 H37 Z" fill="${chrome}"/>
    <path d="M203 102.5 H154 V116 L171 148 H203 Z" fill="${chrome}"/>
    <path class="lcl-edge-hi" d="M86 116 L69 148 M154 116 L171 148"/>
    <rect class="lcl-side-hi" x="40" y="152" width="2.5" height="94" rx="1.2"/>
    <rect class="lcl-side-hi" x="197.5" y="152" width="2.5" height="94" rx="1.2"/>

    <!-- Buse vapeur (à gauche) -->
    <rect class="lcl-wand-grip" x="52" y="106" width="12" height="16" rx="3"/>
    <path class="lcl-wand" d="M58 122 V176"/>
    <path class="lcl-wand-hi" d="M57 124 V174"/>
    <rect x="55.2" y="174" width="5.6" height="12" rx="2.2" fill="${chrome}"/>

    <!-- Tête de distribution -->
    <rect class="lcl-housing" x="88" y="102.5" width="64" height="38" rx="3"/>
    <rect class="lcl-housing-face" x="96" y="110" width="48" height="22" rx="3"/>
    <path class="lcl-edge-hi" d="M98 111.5 H142"/>
    <g class="lcl-outlet">
      <path class="lcl-housing" d="M100 138 H140 L135 160 H105 Z"/>
      <path class="lcl-edge-hi" d="M101 139.5 H139"/>
      <rect x="108" y="158" width="24" height="7" rx="2" fill="${chrome}"/>
      <rect x="113" y="163" width="4" height="8" rx="1.6" fill="${chrome}"/>
      <rect x="123" y="163" width="4" height="8" rx="1.6" fill="${chrome}"/>
    </g>`;
}

/** Bac d'égouttage inox, posé devant la niche, sous le verre. */
export function dripTray(id, glass) {
  return `
    <rect x="34" y="264" width="172" height="22" rx="6" fill="url(#${id}-body)"/>
    <rect class="lcl-plinth-hi" x="40" y="265" width="160" height="1.2" rx=".6"/>
    <rect x="44" y="248" width="152" height="15" rx="3" fill="url(#${id}-steel)"/>
    <g class="lcl-grille">${grille()}</g>
    <rect class="lcl-tray-lip" x="44" y="261" width="152" height="4" rx="1.5"/>
    <ellipse class="lcl-cup-shadow" cx="120" cy="250" rx="${glass?.shadowRx ?? 25}" ry="2.4"/>`;
}
