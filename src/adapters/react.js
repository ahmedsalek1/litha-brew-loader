// Intégration React (16.8+) : import { useLithaLoader, LithaLoader } from "litha-brew-loader/react"
import { useEffect, useRef, useState } from "react";
import { LithaCoffeeLoader } from "litha-brew-loader";
import { createLoaderController } from "./controller.js";

/**
 * Hook impératif : renvoie un contrôleur stable (show, setProgress, complete,
 * hide…). Le loader est créé au premier appel et détruit au démontage.
 * Les options sont lues à la création du loader.
 */
export function useLithaLoader(options) {
  const opts = useRef(options);
  opts.current = options;
  const [ctrl] = useState(() => createLoaderController(() => opts.current));
  useEffect(() => () => ctrl.destroy(), [ctrl]);
  return ctrl.api;
}

/**
 * Composant déclaratif (ne rend rien dans l'arbre React : la modale est
 * ajoutée au <body>).
 *  - open : affiche / masque
 *  - progress : 0-100 (absent = durée inconnue)
 *  - done : true → verre plein, état « prêt »
 *  - message : message courant (remplace la rotation humoristique)
 *  - options : options du loader (un changement recrée le loader)
 *  - onHide({ reason }), onComplete()
 */
export function LithaLoader({ open = false, progress, done = false, message, options, onHide, onComplete }) {
  const ref = useRef(null);
  const handlers = useRef({});
  handlers.current = { onHide, onComplete };
  const key = JSON.stringify(options ?? {});

  useEffect(() => {
    const loader = new LithaCoffeeLoader(options);
    ref.current = loader;
    loader.on("hide", (e) => handlers.current.onHide?.(e));
    loader.on("complete", () => handlers.current.onComplete?.());
    return () => {
      loader.destroy();
      ref.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recréé quand les options changent (key)
  }, [key]);

  useEffect(() => {
    const loader = ref.current;
    if (!loader) return;
    if (open && !loader.isVisible) loader.show();
    if (!open && loader.isVisible) loader.hide();
  }, [open, key]);

  useEffect(() => {
    const loader = ref.current;
    if (loader?.isVisible && typeof progress === "number") loader.setProgress(progress);
  }, [progress, open, key]);

  useEffect(() => {
    const loader = ref.current;
    if (loader?.isVisible && typeof message === "string") loader.setMessage(message);
  }, [message, open, key]);

  useEffect(() => {
    const loader = ref.current;
    if (done && loader?.state === "brewing") loader.complete();
  }, [done, open, key]);

  return null;
}
