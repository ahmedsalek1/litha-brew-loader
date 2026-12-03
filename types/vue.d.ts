import type { DefineComponent } from "vue";
import type { LithaCoffeeLoaderOptions } from "./index.js";
import type { LoaderController, DeclarativeProps } from "./adapter.js";

export type { LoaderController };

/** Composable impératif (dans setup()) : loader détruit au démontage. */
export declare function useLithaLoader(options?: LithaCoffeeLoaderOptions): LoaderController;

/** <LithaLoader :open :progress :done :message :options @hide @complete /> */
export declare const LithaLoader: DefineComponent<DeclarativeProps>;
