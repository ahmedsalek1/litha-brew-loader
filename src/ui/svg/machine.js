// Machine à espresso — dessin original (aucun logo ni élément de marque).
// Repère : viewBox 0 0 240 300. Les couleurs viennent des variables CSS (thèmes).

const GAUGE = { cx: 120, cy: 56 };

function gaugeTicks() {
  let out = "";
  for (let i = 0; i < 9; i++) {
    const a = ((-120 + i * 30) * Math.PI) / 180;
    const r1 = i % 2 ? 15.5 : 13.5;
    const r2 = 18;
    const p = (r) => [
      (GAUGE.cx + r * Math.sin(a)).toFixed(2),
      (GAUGE.cy - r * Math.cos(a)).toFixed(2),
    ];
    const [x1, y1] = p(r1);
    const [x2, y2] = p(r2);
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  }
  return out;
}

function grille() {
  let out = "";
  for (let x = 64; x <= 176; x += 8) {
    out += `<line x1="${x}" y1="253" x2="${x}" y2="261"/>`;
  }
  return out;
}

export function machineDefs(id) {
  return `
    <linearGradient id="${id}-body" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" class="lcl-c-machine-shade"/>
      <stop offset=".14" class="lcl-c-machine"/>
      <stop offset=".86" class="lcl-c-machine"/>
      <stop offset="1" class="lcl-c-machine-shade"/>
    </linearGradient>
    <linearGradient id="${id}-chrome" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" class="lcl-c-chrome-dark"/>
      <stop offset=".35" class="lcl-c-chrome-light"/>
      <stop offset=".6" class="lcl-c-chrome"/>
      <stop offset="1" class="lcl-c-chrome-dark"/>
    </linearGradient>
    <linearGradient id="${id}-bay" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="lcl-c-bay-top"/>
      <stop offset=".5" class="lcl-c-bay"/>
      <stop offset="1" class="lcl-c-bay"/>
    </linearGradient>`;
}

/** Corps, manomètre, voyants, niche, lance vapeur, groupe et porte-filtre. */
export function machineBody(id) {
  const chrome = `url(#${id}-chrome)`;
  return `
    <ellipse class="lcl-shadow" cx="120" cy="291" rx="96" ry="6"/>
    <rect x="46" y="6" width="148" height="10" rx="4" fill="${chrome}"/>
    <rect x="30" y="12" width="180" height="276" rx="20" fill="url(#${id}-body)"/>
    <rect class="lcl-accent-fill" x="30" y="100" width="180" height="5"/>

    <circle cx="${GAUGE.cx}" cy="${GAUGE.cy}" r="25" fill="${chrome}"/>
    <circle class="lcl-gauge-face" cx="${GAUGE.cx}" cy="${GAUGE.cy}" r="20.5"/>
    <g class="lcl-gauge-ticks">${gaugeTicks()}</g>
    <path class="lcl-gauge-zone" d="M134.72 47.5 A17 17 0 0 1 134.72 64.5"/>
    <g class="lcl-needle"><g class="lcl-needle-jitter">
      <line x1="120" y1="59" x2="120" y2="40"/>
    </g></g>
    <circle class="lcl-needle-hub" cx="120" cy="56" r="2.6"/>

    <circle class="lcl-led lcl-led-power" cx="66" cy="50" r="4"/>
    <circle class="lcl-led-halo" cx="174" cy="50" r="8"/>
    <circle class="lcl-led lcl-led-ready" cx="174" cy="50" r="4"/>
    <circle cx="66" cy="76" r="7" fill="${chrome}"/>
    <circle cx="174" cy="76" r="7" fill="${chrome}"/>

    <rect x="48" y="118" width="144" height="152" rx="12" fill="url(#${id}-bay)"/>

    <path class="lcl-wand" d="M48 132 H32 Q24 132 24 140 V212"/>
    <rect x="21" y="210" width="6" height="9" rx="2" fill="${chrome}"/>

    <rect x="92" y="118" width="56" height="18" rx="3" fill="${chrome}"/>
    <rect class="lcl-collar" x="88" y="134" width="64" height="8" rx="3"/>
    <path class="lcl-handle" d="M142 146 L198 154 Q206 156 204 162 Q202 167 195 166 L140 158 Z"/>
    <path d="M96 142 H144 V150 Q144 158 136 158 H104 Q96 158 96 150 Z" fill="${chrome}"/>
    <rect class="lcl-collar" x="111" y="157" width="18" height="6" rx="2"/>
    <rect x="113" y="162" width="4" height="9" rx="1.5" fill="${chrome}"/>
    <rect x="123" y="162" width="4" height="9" rx="1.5" fill="${chrome}"/>`;
}

/** Grille d'égouttage, posée devant la niche, sous le verre. */
export function dripTray() {
  return `
    <rect class="lcl-tray" x="56" y="250" width="128" height="14" rx="4"/>
    <g class="lcl-grille">${grille()}</g>`;
}
