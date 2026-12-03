// Intégration Angular (16+) : import { injectLithaLoader } from "litha-brew-loader/angular"
// Fonction d'injection (pas de décorateur, pas de compilation spécifique) :
//
//   @Component({ … })
//   export class SaveButton {
//     loader = injectLithaLoader({ drink: "cappuccino" });
//     async save() {
//       this.loader.show();
//       await this.api.save();
//       this.loader.complete();
//     }
//   }
import { DestroyRef, inject } from "@angular/core";
import { createLoaderController } from "./controller.js";

/**
 * À appeler dans un contexte d'injection (initialiseur de champ ou
 * constructeur). Le loader est créé au premier appel et détruit avec le
 * composant (ou le service).
 */
export function injectLithaLoader(options) {
  const ctrl = createLoaderController(() => options);
  inject(DestroyRef).onDestroy(() => ctrl.destroy());
  return ctrl.api;
}
