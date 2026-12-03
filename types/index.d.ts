export type Drink = "espresso";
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
  machine?: string;
  machineShade?: string;
  chrome?: string;
  handle?: string;
  coffee?: string;
  coffeeLight?: string;
  crema?: string;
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
}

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

  show(): this;
  setProgress(value: number): this;
  setIndeterminate(): this;
  setMessage(text: string): this;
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

export declare function registerLocale(code: string, labels: Partial<Labels>): void;
export declare function availableLocales(): string[];
export declare const SUPPORTED_DRINKS: readonly Drink[];
export declare const THEMES: readonly Theme[];
export declare const VERSION: string;
