// Intégration Vue 3 : import { useLithaLoader, LithaLoader } from "litha-brew-loader/vue"
import { defineComponent, onBeforeUnmount, onMounted, watch } from "vue";
import { LithaCoffeeLoader } from "litha-brew-loader";
import { createLoaderController } from "./controller.js";

/**
 * Composable impératif (à appeler dans setup()) : renvoie un contrôleur
 * (show, setProgress, complete, hide…). Le loader est créé au premier appel
 * et détruit au démontage du composant.
 */
export function useLithaLoader(options) {
  const ctrl = createLoaderController(() => options);
  onBeforeUnmount(() => ctrl.destroy());
  return ctrl.api;
}

/**
 * Composant déclaratif : <LithaLoader :open :progress :done :message :options
 *   @hide @complete />. Ne rend rien : la modale est ajoutée au <body>.
 */
export const LithaLoader = defineComponent({
  name: "LithaLoader",
  props: {
    open: { type: Boolean, default: false },
    progress: { type: Number, default: undefined },
    done: { type: Boolean, default: false },
    message: { type: String, default: undefined },
    options: { type: Object, default: undefined },
  },
  emits: ["hide", "complete"],
  setup(props, { emit }) {
    let loader = null;

    const sync = () => {
      if (!loader) return;
      if (props.open && !loader.isVisible) loader.show();
      if (!props.open && loader.isVisible) loader.hide();
      if (!loader.isVisible) return;
      if (typeof props.progress === "number") loader.setProgress(props.progress);
      if (typeof props.message === "string") loader.setMessage(props.message);
      if (props.done && loader.state === "brewing") loader.complete();
    };

    const create = () => {
      loader?.destroy();
      loader = new LithaCoffeeLoader(props.options);
      loader.on("hide", (e) => emit("hide", e));
      loader.on("complete", () => emit("complete"));
      sync();
    };

    onMounted(create);
    watch(() => JSON.stringify(props.options ?? {}), create);
    watch(() => [props.open, props.progress, props.done, props.message], sync);
    onBeforeUnmount(() => {
      loader?.destroy();
      loader = null;
    });

    return () => null;
  },
});
