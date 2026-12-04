// Point d'entrée "litha-brew-loader/3d" : machine espresso en 3D (Three.js),
// animée avec Motion. Extension facultative du loader :
//
//   import { LithaCoffeeLoader } from "litha-brew-loader";
//   import { machine3D } from "litha-brew-loader/3d";
//   new LithaCoffeeLoader({ plugins: [machine3D()] }).show();
//
// Seule la machine 3D est montrée : pendant sa préparation, la machine SVG
// reste cachée (le décor reste affiché), puis la 3D apparaît en fondu. Sans
// WebGL (ou si le contexte est perdu), la machine SVG prend le relais.
import { createView } from "./view.js";

const PREFIX = "[litha-brew-loader/3d]";
const DEFAULTS = Object.freeze({ drag: true, shadows: true, maxPixelRatio: 2, onReady: undefined, onFallback: undefined });

function fail(message) {
  throw new TypeError(`${PREFIX} ${message}`);
}

function normalize(input) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) fail("Options must be a plain object.");
  const known = Object.keys(DEFAULTS);
  for (const key of Object.keys(input)) {
    if (!known.includes(key)) fail(`Unknown option "${key}". Allowed: ${known.join(", ")}.`);
  }
  const o = { ...DEFAULTS };
  for (const [k, v] of Object.entries(input)) if (v !== undefined) o[k] = v;
  for (const key of ["drag", "shadows"]) {
    if (typeof o[key] !== "boolean") fail(`"${key}" must be a boolean.`);
  }
  if (typeof o.maxPixelRatio !== "number" || !(o.maxPixelRatio >= 0.5 && o.maxPixelRatio <= 4)) {
    fail(`"maxPixelRatio" must be a number between 0.5 and 4.`);
  }
  for (const key of ["onReady", "onFallback"]) {
    if (o[key] !== undefined && typeof o[key] !== "function") fail(`"${key}" must be a function.`);
  }
  return Object.freeze(o);
}

const nextFrame = () =>
  new Promise((resolve) =>
    typeof requestAnimationFrame === "function" ? requestAnimationFrame(() => resolve()) : setTimeout(resolve, 16),
  );

/**
 * Extension « machine 3D » pour l'option plugins du loader.
 * @param {import("../../types/3d.d.ts").Machine3DOptions} [options]
 */
export function machine3D(options = {}) {
  const o = normalize(options);
  const plugin = (context) => attach(context, o);
  // Pour les intégrations (React…) qui comparent les options sérialisées.
  Object.defineProperty(plugin, "toJSON", {
    value: () => ({ machine3D: { drag: o.drag, shadows: o.shadows, maxPixelRatio: o.maxPixelRatio } }),
  });
  return plugin;
}

function attach(context, o) {
  const { loader, root } = context;
  let view = null;
  let booting = false;
  let failed = false;
  let dead = false;

  // Machine SVG cachée dès le premier affichage : on ne montre que la 3D.
  root.classList.add("is-3d-pending");

  function fallback(error) {
    failed = true;
    root.classList.remove("is-3d", "is-3d-pending"); // la machine SVG prend le relais
    view?.dispose();
    view = null;
    o.onFallback?.(error);
  }

  async function boot() {
    booting = true;
    await nextFrame(); // laisse d'abord la modale s'afficher
    if (dead) return;
    let created;
    try {
      created = await createView({ ...context, options: o, onLost: fallback });
    } catch (error) {
      if (!dead) fallback(error);
      return;
    } finally {
      booting = false;
    }
    if (dead || failed) {
      created.dispose();
      return;
    }
    view = created;
    if (loader.isVisible) view.resume();
    root.classList.add("is-3d");
    root.classList.remove("is-3d-pending");
    o.onReady?.();
  }

  const offShow = loader.on("show", () => {
    if (dead || failed) return;
    if (view) view.resume();
    else if (!booting) boot();
  });
  const offHide = loader.on("hide", () => view?.pause());

  return () => {
    dead = true;
    offShow();
    offHide();
    view?.dispose();
    view = null;
    root.classList.remove("is-3d", "is-3d-pending");
  };
}
