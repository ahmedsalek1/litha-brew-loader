// Effets animés : écoulement, vapeur, dernières gouttes.

export function streamDefs(id) {
  // Fenêtre de l'écoulement : du bec au fond intérieur du verre (y = 240,
  // au-dessus du fond épais). Le filet y entre par le haut au démarrage et en
  // sort par le bas à la fin (translateY seul).
  return `<clipPath id="${id}-stream-clip"><rect x="100" y="171" width="40" height="69"/></clipPath>`;
}

export function stream(id) {
  return `
    <g clip-path="url(#${id}-stream-clip)">
      <g class="lcl-stream">
        <path class="lcl-stream-line" d="M115 171 C115 190 118.5 210 119.2 249"/>
        <path class="lcl-stream-line" d="M125 171 C125 190 121.5 210 120.8 249"/>
      </g>
    </g>`;
}

export function steamAndDrops() {
  return `
    <circle class="lcl-drop" cx="120" cy="173" r="1.8"/>
    <g class="lcl-steam-group">
      <path class="lcl-steam" d="M110 196 q-4 -5 0 -9 t0 -9"/>
      <path class="lcl-steam" d="M120 193 q-4 -5 0 -9 t0 -9"/>
      <path class="lcl-steam" d="M130 196 q-4 -5 0 -9 t0 -9"/>
    </g>`;
}
