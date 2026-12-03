// Récipients par boisson. Chaque récipient décrit :
//  - interior : forme intérieure (sert de clipPath au liquide)
//  - bottom : fond intérieur (y) — l'écoulement s'arrête là
//  - fillHeight : course du liquide entre vide et plein (en unités SVG)
//  - liquid(id) : couches du liquide, dessinées au niveau "plein"
//  - body(id) : verre translucide dessiné par-dessus le liquide
//  - rim : hauteur du bord (y), steamX : colonnes de vapeur au-dessus du bord
//  - dropFall : chute de la dernière goutte, du bec (y = 173) à la surface pleine
//  - shadowRx : demi-largeur de l'ombre portée sur le plateau
// Le niveau est piloté en CSS : translateY((1 - --lcl-progress) * fillHeight).
// Le bec (x = 115 et 125, bas à y = 171) et le plateau (y = 248) sont fixes
// (machine.js) : tous les récipients sont centrés sur x = 120 et posés à y = 250.

/** Surface ondulée (crème ou mousse), période 20 : l'animation la décale de -20px en boucle. */
function wavyTop(id, y, { h = 7, gradient = "crema", cls = "lcl-crema", from = 80, to = 180 } = {}) {
  let d = `M${from} ${y} q5 -2.5 10 0`;
  for (let x = from + 10; x < to; x += 10) d += " t10 0";
  return `<path class="${cls}" fill="url(#${id}-${gradient})" d="${d} V${y + h} H${from} Z"/>`;
}

const GLASSES = {
  espresso: {
    fillHeight: 36,
    bottom: 240,
    rim: 200,
    steamX: [110, 120, 130],
    dropFall: 32,
    shadowRx: 25,
    interior: "M96.3 201 L99.8 240 H140.2 L143.7 201 Z",
    // Le liquide est dessiné « plein » ; l'ondulation (lcl-ripple) marque
    // l'impact du filet et suit donc le niveau.
    liquid: (id) => `
      <rect x="80" y="206" width="80" height="44" fill="url(#${id}-coffee)"/>
      ${wavyTop(id, 206)}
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

  // Café long : grand verre droit, crème plus fine et plus claire.
  lungo: {
    fillHeight: 54,
    bottom: 240,
    rim: 179,
    steamX: [106, 120, 134],
    dropFall: 14,
    shadowRx: 22,
    interior: "M99.8 180 L102.8 240 H137.2 L140.2 180 Z",
    liquid: (id) => `
      <rect x="80" y="188" width="80" height="62" fill="url(#${id}-coffee)"/>
      ${wavyTop(id, 188, { h: 5 })}
      <g class="lcl-bubbles">
        <circle cx="108" cy="191" r=".8"/><circle cx="113" cy="192" r=".5"/>
        <circle cx="128" cy="191.2" r=".7"/><circle cx="133" cy="192.2" r=".5"/>
      </g>
      <ellipse class="lcl-ripple" cx="120" cy="189.5" rx="5.5" ry="1.3"/>`,
    body: (id) => `
      <path class="lcl-glass" fill="url(#${id}-glass)"
        d="M97 179 L100.6 244 Q101.2 250 107 250 H133 Q138.8 250 139.4 244 L143 179 Z"/>
      <path class="lcl-glass-inner" d="M99.8 180 L102.8 240 H137.2 L140.2 180"/>
      <path class="lcl-glass-foot" d="M102.8 240.6 H137.2 L136.8 247.4 Q136.4 248.6 134.8 248.6 H105.2 Q103.6 248.6 103.2 247.4 Z"/>
      <ellipse class="lcl-glass-rim" cx="120" cy="179" rx="23" ry="2"/>
      <path class="lcl-glass-rim-hi" d="M101 178.3 Q120 176.6 139 178.3"/>
      <path class="lcl-glass-shine" d="M102.6 186 L105.2 234"/>
      <path class="lcl-glass-shine is-thin" d="M137.4 188 L135.4 228"/>`,
  },

  // Cappuccino : tasse en verre avec anse. Espresso au fond, lait, puis
  // mousse ondulante ; saupoudrage de cacao quand la boisson est prête.
  cappuccino: {
    fillHeight: 42,
    bottom: 241,
    rim: 195,
    steamX: [108, 120, 132],
    dropFall: 27,
    shadowRx: 32,
    interior: "M90.4 196 C90.4 229 99.5 241 113 241 H127 C140.5 241 149.6 229 149.6 196 Z",
    liquid: (id) => `
      <rect x="80" y="201" width="80" height="49" fill="url(#${id}-coffee)"/>
      <rect x="80" y="208" width="80" height="18" fill="url(#${id}-milk)"/>
      ${wavyTop(id, 201, { h: 9, gradient: "foam", cls: "lcl-crema lcl-foam" })}
      <g class="lcl-foam-bubbles">
        <circle cx="101" cy="205" r="1"/><circle cx="106" cy="207" r=".6"/>
        <circle cx="117" cy="205.6" r=".7"/><circle cx="126" cy="206.8" r="1"/>
        <circle cx="135" cy="205.2" r=".6"/><circle cx="141" cy="207.2" r=".8"/>
      </g>
      <g class="lcl-cocoa">
        <circle cx="104" cy="202.2" r=".55"/><circle cx="109" cy="203.4" r=".4"/>
        <circle cx="114" cy="202.4" r=".6"/><circle cx="119" cy="203.6" r=".45"/>
        <circle cx="123" cy="202.3" r=".6"/><circle cx="128" cy="203.3" r=".4"/>
        <circle cx="133" cy="202.5" r=".55"/><circle cx="137" cy="203.5" r=".4"/>
        <circle cx="116.5" cy="204.4" r=".35"/><circle cx="125.5" cy="204.6" r=".35"/>
      </g>
      <ellipse class="lcl-ripple" cx="120" cy="202.5" rx="7" ry="1.5"/>`,
    body: (id) => `
      <path class="lcl-glass-handle" d="M151.6 204 C163.5 203 166 210.5 165 216.5 C164 223 158 227.5 149 228"/>
      <path class="lcl-glass-handle-hi" d="M153 205.6 C161.6 205.4 163.4 210.8 162.7 215.6"/>
      <path class="lcl-glass" fill="url(#${id}-glass)"
        d="M87 195 C87 232 97 250 113 250 H127 C143 250 153 232 153 195 Z"/>
      <path class="lcl-glass-inner" d="M90.4 196 C90.4 229 99.5 241 113 241 H127 C140.5 241 149.6 229 149.6 196"/>
      <ellipse class="lcl-glass-foot" cx="120" cy="245.6" rx="12.5" ry="2.2"/>
      <ellipse class="lcl-glass-rim" cx="120" cy="195" rx="33" ry="2.4"/>
      <path class="lcl-glass-rim-hi" d="M90 194.2 Q120 191.8 150 194.2"/>
      <path class="lcl-glass-shine" d="M92.6 202 C93 220 96 230 100.5 236"/>
      <path class="lcl-glass-shine is-thin" d="M147.4 204 C147 218 144.6 228 141 233"/>`,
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
    <linearGradient id="${id}-milk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="lcl-c-milk-light"/>
      <stop offset=".55" class="lcl-c-milk"/>
      <stop offset="1" class="lcl-c-coffee-light"/>
    </linearGradient>
    <linearGradient id="${id}-foam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="lcl-c-foam"/>
      <stop offset="1" class="lcl-c-foam-shade"/>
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
