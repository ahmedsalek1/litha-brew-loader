// Page de démonstration : n'utilise que l'API publique.
// Raccourcis d'URL (captures) : ?run=indeterminate|simulate|ready[&p=60][&drink=lungo]
// [&theme=espresso-dark][&locale=en][&render=svg|3d][&machine=8e1b1b][&metal=laiton][&motion=reduce]
// (demo.css est lié dans le <head> d'index.html : chargé avant le premier affichage.)
import { animate, inView, press, stagger } from "motion";
import { LithaCoffeeLoader, VERSION } from "../src/index.js";

const $ = (s) => document.querySelector(s);
const DEFAULT_ACCENT = "#d98532";
const DEFAULT_MACHINE = "#2b221e";
const METALS = { laiton: "#c9a45c", cuivre: "#c27b52", noir: "#4a4b50" };

// Rendu 3D : module chargé à la demande (Three.js + Motion ne pèsent rien
// tant que la 3D n'est pas choisie).
let three = null;
const load3D = async () => (three ??= await import("../src/three/index.js"));
const prepare = () => ($("#render").value === "3d" ? load3D() : Promise.resolve());

$("#version").textContent = VERSION;

let loader = null;
let simulation = null;

// ───────────────────────── Animations de la page (Motion) ─────────────────────────
// Entrée de l'en-tête, apparition au défilement, retour à l'appui, journal.
// En-tête, sections et journal n'animent que transform et opacity, que le
// navigateur anime hors du fil principal (fluide même pendant le chargement
// de la 3D). Rien ne bouge au survol, et rien du tout en mouvement réduit.

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const calm = () => reducedMotion.matches;
const EASE_OUT = [0.22, 1, 0.36, 1];
const rise = (px) => [`translateY(${px}px)`, "translateY(0px)"];

/**
 * En-tête : le logo arrive sur un ressort, puis le texte monte en cascade.
 * La promesse se résout quand l'en-tête est en place.
 */
async function enterHero() {
  const html = document.documentElement;
  const items = [...document.querySelectorAll(".hero-inner > *")];
  const [logo, ...text] = items;
  if (calm()) return html.classList.add("motion-ready"); // rien n'a été caché
  // Le logo (8 ko) est en principe déjà chargé : on ne l'attend jamais plus de 300 ms.
  await Promise.race([logo.decode().catch(() => {}), new Promise((r) => setTimeout(r, 300))]);
  // Script arrivé tard : le repli CSS (0,8 s) affiche déjà l'en-tête. On le
  // laisse finir, puis on le retire : l'état final est le même.
  if (items.some((el) => getComputedStyle(el).opacity !== "0")) {
    setTimeout(() => html.classList.add("motion-ready"), 1000);
    return;
  }
  // Motion prend le relais du repli CSS, depuis le même état : aucun saut.
  for (const el of items) Object.assign(el.style, { opacity: "0", transform: "translateY(18px)" });
  html.classList.add("motion-ready");
  await Promise.all([
    animate(
      logo,
      {
        opacity: [0, 1],
        transform: ["translateY(18px) scale(0.4) rotate(-40deg)", "translateY(0px) scale(1) rotate(0deg)"],
      },
      { type: "spring", stiffness: 260, damping: 17, opacity: { duration: 0.35, ease: "easeOut" } },
    ),
    animate(
      text,
      { opacity: [0, 1], transform: rise(18) },
      { duration: 0.8, ease: EASE_OUT, delay: stagger(0.07, { startDelay: 0.15 }) },
    ),
  ]);
}

/** Éléments qui apparaissent au défilement. */
const REVEAL =
  ".section > h2, .section-lead, .pg-options, .pg-run > .panel, .features > li, .frameworks > .panel, .section > .panel, .footer p";

/**
 * Ce qui est encore sous l'écran au chargement apparaît en montant, une seule
 * fois, quand il y entre ; ce qui entre ensemble arrive en cascade. Ce qui est
 * déjà visible au chargement ne bouge pas.
 */
function revealOnScroll(selector) {
  if (calm()) return;
  const waiting = [...document.querySelectorAll(selector)].filter((el) => el.getBoundingClientRect().top > innerHeight);
  for (const el of waiting) el.classList.add("is-waiting");
  let batch = [];
  const reveal = () => {
    const group = batch;
    batch = [];
    const done = () => group.forEach((el) => el.classList.remove("is-waiting"));
    if (calm()) return done();
    animate(group, { opacity: [0, 1], transform: rise(28) }, { duration: 0.7, ease: EASE_OUT, delay: stagger(0.08) }).then(done);
  };
  inView(
    waiting,
    (el) => {
      if (!batch.length) queueMicrotask(reveal);
      batch.push(el);
    },
    { amount: 0.15 },
  );
}

/** Appui (souris, doigt ou touche Entrée) : le bouton s'enfonce, puis rebondit au relâchement. */
function pressFeedback(selector) {
  press(selector, (el) => {
    if (calm()) return; // la feuille de style garde un retour immédiat (:active)
    animate(el, { scale: el.classList.contains("swatch") ? 0.82 : 0.95 }, { type: "spring", stiffness: 700, damping: 30 });
    return () => animate(el, { scale: 1 }, { type: "spring", stiffness: 480, damping: 12 });
  });
}

/** Bouton « Copier » : petit rebond si la copie a réussi, secousse sinon. */
function copyFeedback(el, ok) {
  if (calm()) return;
  if (ok) animate(el, { scale: [null, 1.12, 1] }, { duration: 0.35, ease: "easeOut" });
  else animate(el, { x: [0, -5, 5, -3, 3, 0] }, { duration: 0.4 });
}

// ───────────────────────── Options ─────────────────────────

function readForm() {
  const motion = $("#motion").value;
  const accent = $("#accent").value.toLowerCase();
  const machine = $("#machine").value.toLowerCase();
  const metal = $("#metal").value;
  // Couleurs surchargées seulement si elles diffèrent du thème : sinon le
  // thème garde ses propres nuances (focus, survol…).
  const colors = {};
  if (accent !== DEFAULT_ACCENT) colors.accent = accent;
  if (machine !== DEFAULT_MACHINE) colors.machine = machine;
  if (metal) colors.chrome = metal;
  return {
    render: $("#render").value,
    drink: $("#drink").value,
    theme: $("#theme").value,
    locale: $("#locale").value,
    reducedMotion: motion === "auto" ? "auto" : motion === "true",
    duration: Number($("#duration").value),
    message: $("#message").value.trim() || undefined,
    readyMessage: $("#readyMessage").value.trim() || undefined,
    humor: $("#humor").checked,
    sound: $("#sound").checked,
    colors: Object.keys(colors).length ? colors : undefined,
    closable: {
      button: $("#c-button").checked,
      escape: $("#c-escape").checked,
      backdrop: $("#c-backdrop").checked,
    },
    autoClose: $("#autoclose").checked ? 1500 : false,
  };
}

/** Options passées au loader : l'état du formulaire + l'extension 3D. */
function loaderOptions(form) {
  const { render, ...options } = form;
  if (render === "3d" && three) {
    options.plugins = [
      three.machine3D({
        onReady: () => log("rendu 3D actif (WebGL)"),
        onFallback: (e) => log(`3D indisponible, rendu SVG conservé (${e?.message ?? e})`),
      }),
    ];
  }
  return options;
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
  const lines = Object.keys(opts).map((k) => `  ${k}: ${literal(opts[k])},`);
  if (o.render === "3d") lines.push("  plugins: [machine3D()],");
  if (!lines.length) return "";
  return `{\n${lines.join("\n")}\n}`;
}

let lastScenario = "simulate";

function renderCode() {
  const form = readForm();
  const opts = toCode(form);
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
  const imports = [`import { LithaCoffeeLoader } from "litha-brew-loader";`];
  if (form.render === "3d") imports.push(`import { machine3D } from "litha-brew-loader/3d";`);
  $("#code").textContent = `${imports.join("\n")}\n\n${snippets[lastScenario]}`;
}

// ───────────────────────── Journal ─────────────────────────

function log(text) {
  const li = document.createElement("li");
  const time = document.createElement("time");
  time.textContent = new Date().toLocaleTimeString();
  li.append(time, ` ${text}`);
  $("#log").prepend(li);
  while ($("#log").children.length > 40) $("#log").lastElementChild.remove();
  if (!calm()) {
    animate(li, { opacity: [0, 1], transform: ["translateX(-10px)", "translateX(0px)"] }, { duration: 0.35, ease: EASE_OUT });
  }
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

let loaderKey = "";

/**
 * Loader aux options courantes. Si rien n'a changé depuis la dernière
 * préparation, le même loader resservit : sa machine 3D est déjà prête et
 * s'affiche immédiatement (show() repart de zéro). Sinon, l'ancien est
 * détruit proprement et un nouveau est créé.
 */
function fresh() {
  clearTimeout(simulation);
  clearInterval(simulation);
  const form = readForm();
  const key = JSON.stringify(form);
  if (loader && key === loaderKey && !loader.isVisible && loader.state !== "destroyed") return loader;
  loader?.destroy();
  loader = new LithaCoffeeLoader(loaderOptions(form));
  loaderKey = key;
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
    const l = fresh().show().setProgress(start);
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
      }, loaderOptions(readForm()));
      log(`track() résolue avec « ${value} »`);
    } catch (e) {
      log(`track() rejetée : ${e.message}`);
    }
  },
};

document.querySelectorAll("[data-action]").forEach((btn) =>
  btn.addEventListener("click", async () => {
    lastScenario = btn.dataset.action;
    renderCode();
    try {
      await prepare();
    } catch (e) {
      log(`module 3D non chargé : ${e.message}`);
    }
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

// Pastilles de couleur de la machine
function syncSwatches() {
  const value = $("#machine").value.toLowerCase();
  document.querySelectorAll(".swatch").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.color === value)));
}
document.querySelectorAll(".swatch").forEach((btn) =>
  btn.addEventListener("click", () => {
    $("#machine").value = btn.dataset.color;
    syncSwatches();
    renderCode();
  }),
);
$("#machine").addEventListener("input", syncSwatches);
$("#render").addEventListener("change", () => prepare().catch(() => {}));
$("#log-clear").addEventListener("click", () => $("#log").replaceChildren());

document.querySelectorAll("[data-copy]").forEach((btn) =>
  btn.addEventListener("click", async () => {
    const text = $(btn.dataset.copy).textContent;
    const label = (btn.dataset.label ??= btn.textContent); // pas « Copié ! » si on clique deux fois
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copié !";
      copyFeedback(btn, true);
    } catch {
      btn.textContent = "Échec";
      copyFeedback(btn, false);
    }
    setTimeout(() => (btn.textContent = label), 1500);
  }),
);

pressFeedback(".btn, .copy, .swatch");

// ───────────────────────── Raccourcis d'URL ─────────────────────────

const params = new URLSearchParams(location.search);
if (params.has("locale")) $("#locale").value = params.get("locale");
if (params.has("theme")) $("#theme").value = params.get("theme");
if (params.has("drink")) $("#drink").value = params.get("drink");
if (params.has("humor")) $("#humor").checked = true;
if (params.has("render")) $("#render").value = params.get("render");
if (params.has("machine")) $("#machine").value = `#${params.get("machine").replace(/^#/, "")}`;
if (params.has("metal")) $("#metal").value = METALS[params.get("metal")] ?? "";
if (params.has("motion")) $("#motion").value = params.get("motion") === "reduce" ? "true" : "false";
syncSwatches();
renderCode();
// Après renderCode() : la page a sa hauteur définitive.
revealOnScroll(REVEAL);
// L'en-tête d'abord ; la 3D (si elle est choisie) se précharge ensuite, pour
// ne pas lui disputer les premières images. Un clic la charge à la demande.
enterHero()
  .catch(() => {})
  .then(prepare)
  .catch(() => {});

const run = params.get("run");
if (run) {
  prepare()
    .catch(() => {})
    .then(() => {
      if (run === "indeterminate") fresh().show();
      if (run === "simulate") fresh().show().setProgress(Number(params.get("p") ?? 60));
      if (run === "ready") fresh().show().complete();
    });
}
