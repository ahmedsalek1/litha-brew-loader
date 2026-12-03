// Banc d'essai provisoire (étape 3) : manipule directement les classes d'état
// et la variable --lcl-progress, comme le fera la classe LithaCoffeeLoader.
// Paramètres d'URL (captures automatiques) : ?open&state=pouring&p=60&lang=en&motion=reduce
import "../src/styles/index.css";
import "./demo.css";
import { VERSION } from "../src/index.js";
import { createLoaderDOM } from "../src/ui/renderer.js";
import { getLabels } from "../src/i18n/index.js";
import { uid } from "../src/ui/uid.js";

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
$("#version").textContent = VERSION;

let refs = null;
let labels = null;

const resolveMotion = (v) =>
  v === "auto" ? (matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduce" : "full") : v;

function build() {
  const wasOpen = refs?.root.open;
  refs?.root.remove();
  labels = getLabels($("#lang").value);
  refs = createLoaderDOM({
    id: uid(),
    drink: "espresso",
    theme: "espresso",
    labels,
    motion: resolveMotion($("#motion").value),
  });
  document.body.append(refs.root);
  refs.closeBtn.addEventListener("click", () => refs.root.close());
  refs.actionBtn.addEventListener("click", () => refs.root.close());
  applyProgress();
  applyState();
  if (wasOpen) open();
}

function open() {
  refs.root.showModal();
  refs.root.focus();
}

function applyProgress() {
  const v = Number($("#progress").value);
  $("#pval").textContent = `${v} %`;
  refs.root.style.setProperty("--lcl-progress", String(v / 100));
  refs.progress.setAttribute("aria-valuenow", String(v));
  refs.percent.textContent = new Intl.NumberFormat($("#lang").value, { style: "percent" }).format(v / 100);
}

function applyState() {
  const state = document.querySelector('input[name="state"]:checked').value;
  const cl = refs.root.classList;
  cl.toggle("is-pouring", state === "pouring" || state === "indeterminate");
  cl.toggle("is-indeterminate", state === "indeterminate");
  cl.toggle("is-ready", state === "ready");
  refs.title.textContent = state === "ready" ? labels.titleReady : labels.titleBrewing;
  refs.message.textContent = state === "ready" ? labels.readyMessage : labels.message;
  if (state === "ready") {
    $("#progress").value = 100;
    applyProgress();
  }
}

$("#open").addEventListener("click", open);
$("#progress").addEventListener("input", applyProgress);
document.querySelectorAll('input[name="state"]').forEach((r) => r.addEventListener("change", applyState));
$("#lang").addEventListener("change", build);
$("#motion").addEventListener("change", build);

// Préréglages via l'URL
if (params.has("lang")) $("#lang").value = params.get("lang");
if (params.has("motion")) $("#motion").value = params.get("motion");
if (params.has("p")) $("#progress").value = params.get("p");
if (params.has("state")) {
  const radio = document.querySelector(`input[name="state"][value="${params.get("state")}"]`);
  if (radio) radio.checked = true;
}
build();
if (params.has("open")) open();
// Diagnostic pour les captures automatiques : élément ayant le focus.
if (params.has("debugfocus")) {
  const a = document.activeElement;
  document.title = `focus=${a.tagName.toLowerCase()}${a.className ? "." + a.className : ""}`;
}
