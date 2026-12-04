import type { LithaPlugin } from "./index.js";

export interface Machine3DOptions {
  /**
   * On fait pivoter la machine en la faisant glisser (bouton ou doigt maintenu) ;
   * elle revient en place au relâchement. Jamais au survol, ni en mouvement réduit.
   * @default true
   */
  drag?: boolean;
  /** Ombres portées en temps réel (verre, tête de distribution). @default true */
  shadows?: boolean;
  /** Densité de pixels maximale du canvas, de 0.5 à 4. @default 2 */
  maxPixelRatio?: number;
  /** Appelé quand la machine 3D a remplacé le SVG. */
  onReady?: () => void;
  /** Appelé si WebGL est indisponible ou perdu : la machine SVG s'affiche à la place. */
  onFallback?: (error: unknown) => void;
}

/**
 * Machine espresso en 3D (Three.js), animée avec Motion.
 * À passer dans l'option plugins : new LithaCoffeeLoader({ plugins: [machine3D()] }).
 * Nécessite les paquets "three" et "motion".
 */
export declare function machine3D(options?: Machine3DOptions): LithaPlugin;
