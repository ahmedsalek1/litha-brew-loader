import type { LithaCoffeeLoader, LithaCoffeeLoaderOptions, LoaderEvents, LoaderState } from "./index.js";

/** Contrôleur renvoyé par useLithaLoader / injectLithaLoader. Le loader est créé au premier appel. */
export interface LoaderController {
  readonly loader: LithaCoffeeLoader;
  readonly state: LoaderState;
  readonly progress: number | null;
  readonly isVisible: boolean;
  show(): this;
  setProgress(value: number): this;
  setIndeterminate(): this;
  setMessage(text: string): this;
  setMuted(muted: boolean): this;
  complete(): this;
  reset(): this;
  hide(): Promise<void>;
  on<K extends keyof LoaderEvents>(type: K, listener: (detail: LoaderEvents[K]) => void): () => void;
  off<K extends keyof LoaderEvents>(type: K, listener: (detail: LoaderEvents[K]) => void): this;
}

export interface DeclarativeProps {
  /** Affiche / masque la modale. */
  open?: boolean;
  /** Progression 0-100 (absent = durée inconnue). */
  progress?: number;
  /** true : verre plein, état « prêt ». */
  done?: boolean;
  /** Message courant (remplace la rotation humoristique). */
  message?: string;
  /** Options du loader ; un changement recrée le loader. */
  options?: LithaCoffeeLoaderOptions;
}
