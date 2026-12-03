// Construit le DOM du loader : un <dialog> accessible contenant la scène SVG.
// Aucun texte fourni par l'utilisateur n'est injecté en HTML : tout passe par
// textContent / setAttribute (pas de risque XSS via un message personnalisé).
import { sceneSVG } from "./svg/scene.js";

// Haut-parleur ; les ondes ou la barre s'affichent selon aria-pressed (CSS).
const SOUND_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="lcl-ico-speaker" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="lcl-ico-on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="lcl-ico-off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';

const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/**
 * @param {object} o
 * @param {string} o.id      préfixe unique (voir uid.js)
 * @param {string} o.drink   boisson ("espresso"…)
 * @param {string} o.theme   nom du thème (attribut data-theme)
 * @param {object} o.labels  libellés de la langue (voir i18n)
 * @param {string} [o.message]  message personnalisé
 * @param {"full"|"reduce"} [o.motion]
 * @param {boolean} [o.closeButton]
 * @param {boolean} [o.soundButton]
 */
export function createLoaderDOM({
  id,
  drink,
  theme,
  labels,
  message,
  motion = "full",
  closeButton = true,
  soundButton = false,
}) {
  const root = document.createElement("dialog");
  root.className = "lcl";
  root.id = id;
  root.dataset.theme = theme;
  root.dataset.drink = drink;
  root.dataset.motion = motion;
  root.setAttribute("aria-labelledby", `${id}-title`);
  root.setAttribute("aria-describedby", `${id}-message`);
  // À l'ouverture, le focus doit aller sur la modale elle-même (pas sur la
  // croix) : le lecteur d'écran annonce titre + message, Tab mène ensuite aux
  // boutons. L'attribut autofocus sur <dialog> n'est pas fiable selon les
  // navigateurs : on rend le dialog focalisable et on appelle focus() après
  // showModal().
  root.tabIndex = -1;
  root.style.setProperty("--lcl-progress", "0");

  root.innerHTML = `
    <div class="lcl-card">
      <button type="button" class="lcl-close" data-lcl="close">${CLOSE_ICON}</button>
      <button type="button" class="lcl-sound" data-lcl="sound" aria-pressed="true">${SOUND_ICON}</button>
      <div class="lcl-scene">${sceneSVG(id, drink)}</div>
      <div class="lcl-text">
        <h2 class="lcl-title" id="${id}-title"></h2>
        <p class="lcl-message" id="${id}-message"></p>
        <div class="lcl-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <div class="lcl-progress-bar"></div>
        </div>
        <p class="lcl-percent" aria-hidden="true"></p>
        <div class="lcl-actions">
          <button type="button" class="lcl-btn" data-lcl="action"></button>
        </div>
        <p class="lcl-sr" aria-live="polite" data-lcl="live"></p>
      </div>
    </div>`;

  const q = (sel) => root.querySelector(sel);
  const refs = {
    root,
    title: q(".lcl-title"),
    message: q(".lcl-message"),
    progress: q(".lcl-progress"),
    percent: q(".lcl-percent"),
    closeBtn: q('[data-lcl="close"]'),
    soundBtn: q('[data-lcl="sound"]'),
    actionBtn: q('[data-lcl="action"]'),
    live: q('[data-lcl="live"]'),
  };

  refs.title.textContent = labels.titleBrewing;
  refs.message.textContent = message ?? labels.message;
  refs.progress.setAttribute("aria-label", labels.progressLabel);
  refs.closeBtn.setAttribute("aria-label", labels.close);
  refs.closeBtn.hidden = !closeButton;
  refs.soundBtn.setAttribute("aria-label", labels.sound);
  refs.soundBtn.hidden = !soundButton;
  refs.actionBtn.textContent = labels.enjoy;

  return refs;
}
