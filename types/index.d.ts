export type Drink = "espresso" | "lungo" | "cappuccino";
export type Theme = "espresso" | "espresso-dark";
export type LoaderState = "idle" | "brewing" | "ready" | "hidden" | "destroyed";
export type ProgressMode = "indeterminate" | "determinate";
export type HideReason = "api" | "button" | "action" | "escape" | "backdrop" | "auto" | "destroy";

export interface Labels {
  titleBrewing: string;
  titleReady: string;
  message: string;
  readyMessage: string;
  close: string;
  enjoy: string;
  progressLabel: string;
  /** Nom accessible du bouton du son. */
  sound: string;
}

export interface Colors {
  surface?: string;
  text?: string;
  muted?: string;
  track?: string;
  accent?: string;
  accentStrong?: string;
  onAccent?: string;
  focus?: string;
  backdrop?: string;
  /** Couleur de la machine : reflets et bords sombres en sont dérivés (SVG et 3D). */
  machine?: string;
  machineShade?: string;
  /** Métal (chrome, laiton, cuivre…) : nuances claires et sombres dérivées. */
  chrome?: string;
  handle?: string;
  coffee?: string;
  coffeeLight?: string;
  crema?: string;
  milk?: string;
  foam?: string;
  ledReady?: string;
}

export interface Closable {
  /** Bouton « × » visible. @default true */
  button?: boolean;
  /** Touche Échap. @default true */
  escape?: boolean;
  /** Clic sur le fond. @default false */
  backdrop?: boolean;
}

export interface LithaCoffeeLoaderOptions {
  /** @default "espresso" */
  drink?: Drink;
  /** @default "espresso" */
  theme?: Theme;
  /** Mode initial. @default "indeterminate" */
  mode?: ProgressMode;
  /** Message pendant la préparation. */
  message?: string;
  /** Message quand le café est prêt. */
  readyMessage?: string;
  /** Messages humoristiques à tour de rôle pendant la préparation. @default false */
  humor?: boolean;
  /** Liste personnalisée de messages à faire défiler (prioritaire sur humor). */
  messages?: string[];
  /** Délai entre deux messages, en ms (1000 – 60000). @default 3500 */
  messageInterval?: number;
  /** Ambiance sonore (Web Audio, sans fichier). @default false */
  sound?: boolean | { volume?: number };
  /** "fr", "en"… @default <html lang>, puis langue du navigateur, puis "fr" */
  locale?: string;
  /** Surcharge partielle des libellés. */
  labels?: Partial<Labels>;
  /** Surcharge partielle des couleurs du thème (toute couleur CSS valide). */
  colors?: Colors;
  /** Durée d'un cycle d'animation en ms (300 – 20000). @default 2400 */
  duration?: number;
  /** @default true (= bouton + Échap, pas le fond) */
  closable?: boolean | Closable;
  /** Fermeture automatique N ms après complete(). @default false */
  autoClose?: false | number;
  /** setProgress(100) appelle complete(). @default true */
  completeOnFull?: boolean;
  /** "auto" suit prefers-reduced-motion. @default "auto" */
  reducedMotion?: "auto" | boolean;
  /** Parent du <dialog>. @default document.body */
  container?: Element;
  /** Injecte le CSS automatiquement. @default true */
  injectStyles?: boolean;
  /** Nonce CSP de la balise <style> injectée. */
  nonce?: string;
  /** Extensions, ex. [machine3D()] de "litha-brew-loader/3d". */
  plugins?: LithaPlugin[];
}

/** Ce qu'une extension reçoit au montage du loader (premier show()). */
export interface LithaPluginContext {
  loader: LithaCoffeeLoader;
  /** Le <dialog> du loader. */
  root: HTMLDialogElement;
  /** Conteneur de l'illustration (.lcl-scene). */
  scene: HTMLElement;
  /** Niveau visuel du liquide, 0 → 1 (y compris en mode indéterminé). */
  level: () => number;
}

/** Extension : renvoie éventuellement une fonction de nettoyage (appelée par destroy()). */
export type LithaPlugin = (context: LithaPluginContext) => void | (() => void);

export interface LoaderEvents {
  show: undefined;
  progress: { value: number };
  complete: undefined;
  hide: { reason: HideReason };
  reset: undefined;
  destroy: undefined;
}

export declare class LithaCoffeeLoader {
  constructor(options?: LithaCoffeeLoaderOptions);

  readonly state: LoaderState;
  /** 0-100, ou null en mode indéterminé. */
  readonly progress: number | null;
  readonly mode: ProgressMode;
  readonly isVisible: boolean;
  readonly element: HTMLDialogElement | null;
  readonly locale: string;
  /** Son coupé ? (true si l'option sound est désactivée) */
  readonly muted: boolean;

  show(): this;
  setProgress(value: number): this;
  setIndeterminate(): this;
  /** Remplace le message (arrête la rotation humoristique). */
  setMessage(text: string): this;
  /** Coupe ou rétablit le son (option sound). */
  setMuted(muted: boolean): this;
  complete(): this;
  hide(): Promise<void>;
  reset(): this;
  destroy(): void;

  on<K extends keyof LoaderEvents>(type: K, listener: (detail: LoaderEvents[K]) => void): () => void;
  off<K extends keyof LoaderEvents>(type: K, listener: (detail: LoaderEvents[K]) => void): this;

  static track<T>(
    task: Promise<T> | ((loader: LithaCoffeeLoader) => Promise<T>),
    options?: LithaCoffeeLoaderOptions,
  ): Promise<T>;
}

export declare function registerLocale(code: string, labels: Partial<Labels>, quips?: string[]): void;
export declare function availableLocales(): string[];
export declare const SUPPORTED_DRINKS: readonly Drink[];
export declare const THEMES: readonly Theme[];
export declare const VERSION: string;
