// Page de démonstration : n'utilise que l'API publique.
// Raccourcis d'URL (captures) : ?run=indeterminate|simulate|ready[&p=60][&drink=lungo][&theme=espresso-dark][&locale=en]
import "./demo.css";
import { LithaCoffeeLoader, VERSION } from "../src/index.js";

const $ = (s) => document.querySelector(s);
const DEFAULT_ACCENT = "#d98532";

$("#version").textContent = VERSION;

let loader = null;
let simulation = null;

// ───────────────────────── Options ─────────────────────────

function readForm() {
  const motion = $("#motion").value;
  const accent = $("#accent").value.toLowerCase();
  return {
    drink: $("#drink").value,
    theme: $("#theme").value,
    locale: $("#locale").value,
    reducedMotion: motion === "auto" ? "auto" : motion === "true",
    duration: Number($("#duration").value),
    message: $("#message").value.trim() || undefined,
    readyMessage: $("#readyMessage").value.trim() || undefined,
    humor: $("#humor").checked,
    sound: $("#sound").checked,
    // Accent surchargé seulement s'il diffère de l'ambre Litha : sinon le
    // thème garde ses propres couleurs (focus, survol).
    colors: accent === DEFAULT_ACCENT ? undefined : { accent },
    closable: {
      button: $("#c-button").checked,
      escape: $("#c-escape").checked,
      backdrop: $("#c-backdrop").checked,
    },
    autoClose: $("#autoclose").checked ? 1500 : false,
  };
}

/** Ne garde que les options différentes des valeurs par défaut (code affiché). */
function changedOptions(o) {
  const out = {};
  if (o.drink !== "espresso") out.drink = o.drink;
  if (o.theme !== "espresso") out.theme = o.theme;
  if (o.locale !== "fr") out.locale = o.locale;
  if (o.reducedMotion !== "auto") out.reducedMotion = o.reducedMotion;
  if (o.duration !== 2400) out.duration = o.duration;
  if (o.message) out.message = o.message;
  if (o.readyMessage) out.readyMessage = o.readyMessage;
  if (o.humor) out.humor = true;
  if (o.sound) out.sound = true;
  if (o.colors) out.colors = o.colors;
  const c = o.closable;
  if (!c.button || !c.escape || c.backdrop) out.closable = c;
  if (o.autoClose) out.autoClose = o.autoClose;
  return out;
}

/** Valeur → littéral JS lisible ({ clé: valeur }), sans toucher au contenu des chaînes. */
function literal(v) {
  if (v && typeof v === "object") {
    return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${literal(x)}`).join(", ")} }`;
  }
  return JSON.stringify(v);
}

function toCode(o) {
  const opts = changedOptions(o);
  const keys = Object.keys(opts);
  if (!keys.length) return "";
  const lines = keys.map((k) => `  ${k}: ${literal(opts[k])},`);
  return `{\n${lines.join("\n")}\n}`;
}

let lastScenario = "simulate";

function renderCode() {
  const opts = toCode(readForm());
  const args = opts ? opts : "";
  const snippets = {
    indeterminate: `const loader = new LithaCoffeeLoader(${args});
loader.show();

await maTache();     // durée inconnue
loader.complete();   // verre plein, état « prêt »`,
    simulate: `const loader = new LithaCoffeeLoader(${args});
loader.show();

// À chaque étape réelle de votre chargement :
loader.setProgress(42);
// À 100 %, complete() est appelé automatiquement.`,
    track: `const resultat = await LithaCoffeeLoader.track(async (loader) => {
  loader.setProgress(30);
  return maTache();
}${opts ? `, ${opts}` : ""});`,
  };
  $("#code").textContent = `import { LithaCoffeeLoader } from "litha-brew-loader";\n\n${snippets[lastScenario]}`;
}

// ───────────────────────── Journal ─────────────────────────

function log(text) {
  const li = document.createElement("li");
  const time = document.createElement("time");
  time.textContent = new Date().toLocaleTimeString();
  li.append(time, ` ${text}`);
  $("#log").prepend(li);
  while ($("#log").children.length > 40) $("#log").lastElementChild.remove();
}

function listen(l) {
  l.on("show", () => log("show"));
  l.on("progress", ({ value }) => log(`progress ${value}`));
  l.on("complete", () => log("complete"));
  l.on("hide", ({ reason }) => {
    log(`hide (raison : ${reason})`);
    clearTimeout(simulation);
    clearInterval(simulation);
  });
  l.on("reset", () => log("reset"));
  l.on("destroy", () => log("destroy"));
}

// ───────────────────────── Scénarios ─────────────────────────

/** Recrée le loader avec les options courantes (l'ancien est détruit proprement). */
function fresh() {
  clearTimeout(simulation);
  clearInterval(simulation);
  loader?.destroy();
  loader = new LithaCoffeeLoader(readForm());
  listen(loader);
  return loader;
}

const scenarios = {
  indeterminate() {
    fresh().show();
    // Fin simulée : en vrai, ce serait la fin d'une requête.
    simulation = setTimeout(() => loader.complete(), 6000);
  },
  simulate(start = 0) {
    const l = fresh().setProgress(start).show();
    let p = start;
    simulation = setInterval(() => {
      p = Math.min(100, p + 4 + Math.random() * 8);
      l.setProgress(Math.round(p));
      if (p >= 100) clearInterval(simulation);
    }, 400);
  },
  async track() {
    clearTimeout(simulation);
    clearInterval(simulation);
    loader?.destroy();
    loader = null;
    log("track() : tâche de 4 s");
    try {
      const value = await LithaCoffeeLoader.track(async (l) => {
        listen(l);
        for (let p = 0; p <= 90; p += 15) {
          l.setProgress(p);
          await new Promise((r) => setTimeout(r, 600));
        }
        return "données";
      }, readForm());
      log(`track() résolue avec « ${value} »`);
    } catch (e) {
      log(`track() rejetée : ${e.message}`);
    }
  },
};

document.querySelectorAll("[data-action]").forEach((btn) =>
  btn.addEventListener("click", () => {
    lastScenario = btn.dataset.action;
    renderCode();
    scenarios[btn.dataset.action]();
  }),
);

// ───────────────────────── Interface ─────────────────────────

$("#options").addEventListener("input", renderCode);
$("#options").addEventListener("change", renderCode);
$("#options").addEventListener("submit", (e) => e.preventDefault());
$("#accent-reset").addEventListener("click", () => {
  $("#accent").value = DEFAULT_ACCENT;
  renderCode();
});
$("#log-clear").addEventListener("click", () => $("#log").replaceChildren());

document.querySelectorAll("[data-copy]").forEach((btn) =>
  btn.addEventListener("click", async () => {
    const text = $(btn.dataset.copy).textContent;
    const label = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copié !";
    } catch {
      btn.textContent = "Échec";
    }
    setTimeout(() => (btn.textContent = label), 1500);
  }),
);

// ───────────────────────── Raccourcis d'URL ─────────────────────────

const params = new URLSearchParams(location.search);
if (params.has("locale")) $("#locale").value = params.get("locale");
if (params.has("theme")) $("#theme").value = params.get("theme");
if (params.has("drink")) $("#drink").value = params.get("drink");
if (params.has("humor")) $("#humor").checked = true;
renderCode();

const run = params.get("run");
if (run === "indeterminate") fresh().show();
if (run === "simulate") fresh().show().setProgress(Number(params.get("p") ?? 60));
if (run === "ready") fresh().show().complete();
