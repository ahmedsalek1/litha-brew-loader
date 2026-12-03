import type { LithaCoffeeLoaderOptions } from "./index.js";
import type { LoaderController } from "./adapter.js";

export type { LoaderController };

/** À appeler dans un contexte d'injection ; loader détruit avec le composant. */
export declare function injectLithaLoader(options?: LithaCoffeeLoaderOptions): LoaderController;
