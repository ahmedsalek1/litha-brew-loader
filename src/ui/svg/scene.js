// Assemble la scène dans l'ordre de superposition :
// machine → grille → écoulement → liquide → verre → vapeur/gouttes.
import { machineDefs, machineBody, dripTray } from "./machine.js";
import { getGlass, glassDefs, glassMarkup } from "./glass.js";
import { streamDefs, stream, steamAndDrops } from "./effects.js";

export function sceneSVG(id, drink) {
  const glass = getGlass(drink);
  return `<svg class="lcl-svg" viewBox="0 0 240 300" xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true" focusable="false"
    style="--lcl-fill-height:${glass.fillHeight}px;--lcl-drop-fall:${glass.dropFall}px">
    <defs>${machineDefs(id)}${glassDefs(id, glass)}${streamDefs(id, glass)}</defs>
    ${machineBody(id)}
    ${dripTray(id, glass)}
    ${stream(id)}
    ${glassMarkup(id, glass)}
    ${steamAndDrops(id, glass)}
  </svg>`;
}
