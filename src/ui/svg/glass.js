// Récipients par boisson. Chaque récipient décrit :
//  - interior : forme intérieure (sert de clipPath au liquide)
//  - fillHeight : course du liquide entre vide et plein (en unités SVG)
//  - liquid(id) : couches du liquide, dessinées au niveau "plein"
//  - body(id) : verre translucide dessiné par-dessus le liquide
// Le niveau est piloté en CSS : translateY((1 - --lcl-progress) * fillHeight).

function crema(id, y, from = 80, to = 180) {
  // Crête ondulée de période 20 : l'animation la décale de -20px en boucle.
  let d = `M${from} ${y} q5 -2.5 10 0`;
  for (let x = from + 10; x < to; x += 10) d += " t10 0";
  return `<path class="lcl-crema" fill="url(#${id}-crema)" d="${d} V${y + 7} H${from} Z"/>`;
}

const GLASSES = {
  espresso: {
    fillHeight: 36,
    interior: "M96.3 201 L99.8 240 H140.2 L143.7 201 Z",
    // Le liquide est dessiné « plein » ; l'ondulation (lcl-ripple) marque
    // l'impact du filet et suit donc le niveau.
    liquid: (id) => `
      <rect x="80" y="206" width="80" height="44" fill="url(#${id}-coffee)"/>
      ${crema(id, 206)}
      <g class="lcl-bubbles">
        <circle cx="106" cy="209.5" r=".9"/><circle cx="111" cy="210.6" r=".6"/>
        <circle cx="131" cy="209.8" r=".8"/><circle cx="136" cy="210.8" r=".5"/>
      </g>
      <ellipse class="lcl-ripple" cx="120" cy="207.5" rx="6" ry="1.4"/>`,
    // Verre double paroi : paroi extérieure, paroi intérieure, fond épais.
    body: (id) => `
      <path class="lcl-glass" fill="url(#${id}-glass)"
        d="M93 200 L97.2 244 Q98 250 104 250 H136 Q142 250 142.8 244 L147 200 Z"/>
      <path class="lcl-glass-inner" d="M96.3 201 L99.8 240 H140.2 L143.7 201"/>
      <path class="lcl-glass-foot" d="M99.8 240.6 H140.2 L139.6 247.4 Q139.2 248.6 137.6 248.6 H102.4 Q100.8 248.6 100.4 247.4 Z"/>
      <ellipse class="lcl-glass-rim" cx="120" cy="200" rx="27" ry="2.2"/>
      <path class="lcl-glass-rim-hi" d="M98 199.2 Q120 197.4 142 199.2"/>
      <path class="lcl-glass-shine" d="M99.5 206 L102.4 236"/>
      <path class="lcl-glass-shine is-thin" d="M139.8 207 L137.6 232"/>`,
  },
};

export const SUPPORTED_DRINKS = Object.freeze(Object.keys(GLASSES));

export function getGlass(drink) {
  const glass = GLASSES[drink];
  if (!glass) {
    throw new TypeError(
      `[litha-brew-loader] Unknown drink "${drink}". Expected one of: ${SUPPORTED_DRINKS.join(", ")}.`,
    );
  }
  return glass;
}

export function glassDefs(id, glass) {
  return `
    <clipPath id="${id}-glass-clip"><path d="${glass.interior}"/></clipPath>
    <linearGradient id="${id}-coffee" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="lcl-c-coffee-light"/>
      <stop offset=".45" class="lcl-c-coffee"/>
      <stop offset="1" class="lcl-c-coffee"/>
    </linearGradient>
    <linearGradient id="${id}-crema" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="lcl-c-crema-light"/>
      <stop offset="1" class="lcl-c-crema"/>
    </linearGradient>
    <linearGradient id="${id}-glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" class="lcl-c-glass-hi"/>
      <stop offset=".3" class="lcl-c-glass"/>
      <stop offset=".75" class="lcl-c-glass"/>
      <stop offset="1" class="lcl-c-glass-hi"/>
    </linearGradient>`;
}

export function glassMarkup(id, glass) {
  return `
    <g clip-path="url(#${id}-glass-clip)">
      <g class="lcl-liquid">${glass.liquid(id)}</g>
    </g>
    ${glass.body(id)}`;
}
