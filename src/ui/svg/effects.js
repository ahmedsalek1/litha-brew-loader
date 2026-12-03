// Effets animés : écoulement, vapeur, dernières gouttes.

export function streamDefs(id, glass) {
  // Fenêtre de l'écoulement : du bec au fond intérieur du récipient (au-dessus
  // du fond épais). Le filet y entre par le haut au démarrage et en sort par
  // le bas à la fin (translateY seul).
  const bottom = glass?.bottom ?? 240;
  return `<clipPath id="${id}-stream-clip"><rect x="100" y="171" width="40" height="${bottom - 171}"/></clipPath>
    <linearGradient id="${id}-stream" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" class="lcl-c-coffee"/>
      <stop offset=".45" class="lcl-c-coffee-light"/>
      <stop offset="1" class="lcl-c-coffee"/>
    </linearGradient>
    <filter id="${id}-steam-blur" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation=".9"/>
    </filter>`;
}

/**
 * Deux jets fuselés (plus épais à la sortie du bec, affinés par la chute) qui
 * se rejoignent au centre du verre. Un reflet en pointillés défile dessus pour
 * donner l'impression du flux, et le groupe « ondule » légèrement en largeur.
 */
export function stream(id) {
  const fill = `url(#${id}-stream)`;
  return `
    <g clip-path="url(#${id}-stream-clip)">
      <g class="lcl-stream">
        <g class="lcl-stream-body">
          <path fill="${fill}" d="M113.5 171 C113.6 186 118.2 206 119.1 250 H120.5 C120 206 116.7 186 116.5 171 Z"/>
          <path fill="${fill}" d="M123.5 171 C123.3 186 120 206 119.5 250 H120.9 C121.8 206 126.4 186 126.5 171 Z"/>
          <path class="lcl-stream-line" d="M114.6 172 C114.8 190 118.6 210 119.6 250"/>
          <path class="lcl-stream-line" d="M124.6 172 C124.4 190 121 210 120.2 250"/>
        </g>
      </g>
    </g>`;
}

export function steamAndDrops(id, glass) {
  // Vapeur juste au-dessus du bord du récipient ; la colonne centrale part
  // un peu plus haut pour un panache irrégulier.
  const rim = glass?.rim ?? 200;
  const [a, b, c] = glass?.steamX ?? [110, 120, 130];
  return `
    <circle class="lcl-drop" cx="120" cy="173" r="1.8"/>
    <g class="lcl-steam-group" filter="url(#${id}-steam-blur)">
      <path class="lcl-steam" d="M${a} ${rim - 4} q-4 -5 0 -9 t0 -9"/>
      <path class="lcl-steam" d="M${b} ${rim - 7} q-4 -5 0 -9 t0 -9"/>
      <path class="lcl-steam" d="M${c} ${rim - 4} q-4 -5 0 -9 t0 -9"/>
    </g>`;
}
