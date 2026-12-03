// Base commune des intégrations (React, Vue, Angular) : un contrôleur qui crée
// le loader au premier appel (jamais pendant le rendu, donc compatible SSR) et
// le détruit quand le composant disparaît.
import { LithaCoffeeLoader } from "litha-brew-loader";

const CHAINABLE = ["show", "setProgress", "setIndeterminate", "setMessage", "complete", "reset", "setMuted", "off"];

/**
 * @param {() => object | undefined} getOptions options lues à la création du loader
 * @returns {{ api: object, destroy: () => void }}
 */
export function createLoaderController(getOptions) {
  let loader = null;
  const get = () => {
    if (!loader || loader.state === "destroyed") loader = new LithaCoffeeLoader(getOptions());
    return loader;
  };

  const api = {
    /** L'instance LithaCoffeeLoader (créée à la demande). */
    get loader() {
      return get();
    },
    get state() {
      return loader ? loader.state : "idle";
    },
    get progress() {
      return loader ? loader.progress : null;
    },
    get isVisible() {
      return loader ? loader.isVisible : false;
    },
    hide: () => (loader ? loader.hide() : Promise.resolve()),
    on: (type, listener) => get().on(type, listener),
  };
  for (const name of CHAINABLE) {
    api[name] = (...args) => {
      get()[name](...args);
      return api;
    };
  }

  return {
    api,
    destroy() {
      loader?.destroy();
      loader = null;
    },
  };
}
