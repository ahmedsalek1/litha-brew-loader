// Banc d'essai provisoire (étape 4) : n'utilise que l'API publique.
// Raccourci pour les captures : ?run=indeterminate|simulate|ready[&p=60]
import "./demo.css";
import { LithaCoffeeLoader, VERSION } from "../src/index.js";

const $ = (s) => document.querySelector(s);
$("#version").textContent = VERSION;

let loader = null;
let simulation = null;

function log(text) {
  const li = document.createElement("li");
  li.textContent = `${new Date().toLocaleTimeString()} — ${text}`;
  $("#log").prepend(li);
}

function options() {
  const motion = $("#motion").value;
  return {
    locale: $("#locale").value,
    message: $("#message").value.trim() || undefined,
    colors: { accent: $("#accent").value, focus: $("#accent").value },
    reducedMotion: motion === "auto" ? "auto" : motion === "true",
    closable: {
      button: $("#c-button").checked,
      escape: $("#c-escape").checked,
      backdrop: $("#c-backdrop").checked,
    },
    autoClose: $("#autoclose").checked ? 1500 : false,
  };
}

function listen(l) {
  l.on("show", () => log("show"));
  l.on("progress", ({ value }) => log(`progress ${value}`));
  l.on("complete", () => log("complete"));
  l.on("hide", ({ reason }) => {
    log(`hide (raison : ${reason})`);
    clearInterval(simulation);
  });
  l.on("reset", () => log("reset"));
  l.on("destroy", () => log("destroy"));
}

/** Recrée le loader avec les options courantes (l'ancien est détruit proprement). */
function fresh() {
  clearInterval(simulation);
  loader?.destroy();
  loader = new LithaCoffeeLoader(options());
  listen(loader);
  return loader;
}

const scenarios = {
  indeterminate() {
    fresh().show();
    // Fin simulée après 6 s : en vrai, ce serait la fin d'une requête.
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
      }, options());
      log(`track() résolue avec « ${value} »`);
    } catch (e) {
      log(`track() rejetée : ${e.message}`);
    }
  },
};

document.querySelectorAll("[data-action]").forEach((btn) =>
  btn.addEventListener("click", () => scenarios[btn.dataset.action]()),
);

// Raccourcis d'URL (captures automatiques)
const params = new URLSearchParams(location.search);
if (params.has("locale")) $("#locale").value = params.get("locale");
const run = params.get("run");
if (run === "indeterminate") fresh().show();
if (run === "simulate") {
  fresh().show().setProgress(Number(params.get("p") ?? 60));
}
if (run === "ready") fresh().show().complete();
