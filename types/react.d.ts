import type { LithaCoffeeLoaderOptions, HideReason } from "./index.js";
import type { LoaderController, DeclarativeProps } from "./adapter.js";

export type { LoaderController };

/** Hook impératif : contrôleur stable, loader détruit au démontage. */
export declare function useLithaLoader(options?: LithaCoffeeLoaderOptions): LoaderController;

export interface LithaLoaderProps extends DeclarativeProps {
  onHide?: (detail: { reason: HideReason }) => void;
  onComplete?: () => void;
}

/** Composant déclaratif (ne rend rien : la modale est ajoutée au <body>). */
export declare function LithaLoader(props: LithaLoaderProps): null;
