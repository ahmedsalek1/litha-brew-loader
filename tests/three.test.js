// Extension 3D (litha-brew-loader/3d). jsdom n'a pas WebGL : le moteur de
// rendu de three est remplacé par une doublure qui enregistre ses appels ;
// toute la scène (géométries, matériaux, couleurs, niveaux) est bien réelle.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const fake = vi.hoisted(() => ({ fail: false, renderers: [] }));

vi.mock("three", async (importOriginal) => {
  const THREE = await importOriginal();
  class FakeRenderer {
    constructor({ canvas }) {
      if (fake.fail) throw new Error("Error creating WebGL context.");
      this.domElement = canvas;
      this.capabilities = { getMaxAnisotropy: () => 4 };
      this.extensions = { has: () => false };
      this.shadowMap = { enabled: false, type: 0 };
      this.renders = 0;
      this.scene = null;
      this.disposed = false;
      this.contextLost = false;
      fake.renderers.push(this);
    }
    setClearColor() {}
    setPixelRatio() {}
    setSize() {}
    compile(scene) {
      this.scene = scene;
    }
    async compileAsync(scene) {
      this.scene = scene;
    }
    render(scene) {
      this.scene = scene;
      this.renders += 1;
    }
    dispose() {
      this.disposed = true;
    }
    forceContextLoss() {
      this.contextLost = true;
    }
  }
  class FakePMREM {
    fromScene() {
      return { texture: new THREE.Texture(), dispose() {} };
    }
    dispose() {}
  }
  return { ...THREE, WebGLRenderer: FakeRenderer, PMREMGenerator: FakePMREM };
});

const { LithaCoffeeLoader } = await import("../src/index.js");
const { machine3D } = await import("../src/three/index.js");
const { CUPS } = await import("../src/three/cups.js");

const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));
let loaders = [];
const create = (opts, plugin = machine3D()) => {
  const l = new LithaCoffeeLoader({ locale: "fr", reducedMotion: true, plugins: [plugin], ...opts });
  loaders.push(l);
  return l;
};
const renderer = () => fake.renderers.at(-1);
const object = (name) => renderer().scene.getObjectByName(name);

beforeEach(() => {
  fake.fail = false;
  fake.renderers = [];
  // jsdom n'a pas de canvas 2D : la scène se contente alors de couleurs unies.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => {
  loaders.forEach((l) => l.destroy());
  loaders = [];
  vi.restoreAllMocks();
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("machine3D() : options", () => {
  it("valide les options", () => {
    expect(() => machine3D({ tilted: true })).toThrow(/Unknown option "tilted"/);
    expect(() => machine3D({ drag: "oui" })).toThrow(/"drag" must be a boolean/);
    expect(() => machine3D({ maxPixelRatio: 9 })).toThrow(/maxPixelRatio/);
    expect(() => machine3D({ onReady: 1 })).toThrow(/"onReady" must be a function/);
    expect(() => machine3D(null)).toThrow(/plain object/);
  });

  it("se sérialise (les intégrations comparent les options en JSON)", () => {
    expect(JSON.stringify({ plugins: [machine3D({ drag: false })] })).toBe(
      '{"plugins":[{"machine3D":{"drag":false,"shadows":true,"maxPixelRatio":2}}]}',
    );
  });
});

describe("rendu 3D", () => {
  it("ne montre que la 3D : machine SVG cachée pendant la préparation, puis toile décorative", async () => {
    const onReady = vi.fn();
    const l = create({}, machine3D({ onReady })).show();
    // Dès l'ouverture, avant que la 3D soit prête : pas de machine SVG
    expect(l.element.classList.contains("is-3d-pending")).toBe(true);
    expect(l.element.classList.contains("is-3d")).toBe(false);
    await wait();
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(l.element.classList.contains("is-3d")).toBe(true);
    expect(l.element.classList.contains("is-3d-pending")).toBe(false);
    const canvas = l.element.querySelector(".lcl-scene > canvas.lcl-canvas");
    expect(canvas).not.toBeNull();
    expect(canvas.getAttribute("aria-hidden")).toBe("true");
    expect(l.element.querySelector(".lcl-svg")).not.toBeNull();
    expect(renderer().renders).toBeGreaterThan(0);
  });

  it("la couleur de la machine et du métal vient de l'option colors", async () => {
    create({ colors: { machine: "#8e1b1b", chrome: "#c9a45c" } }).show();
    await wait();
    expect(object("body").material.color.getHexString()).toBe("8e1b1b");
    expect(object("leg").material.color.getHexString()).toBe("8e1b1b");
    expect(object("lid").material.color.getHexString()).toBe("c9a45c");
  });

  it("sans option, garde les couleurs du thème", async () => {
    create().show();
    await wait();
    expect(object("body").material.color.getHexString()).toBe("2b221e");
  });

  it("construit le verre de la boisson choisie", async () => {
    create({ drink: "cappuccino" }).show();
    await wait();
    expect(object("cup-cappuccino")).toBeDefined();
    expect(object("handle")).toBeDefined();
    for (const layer of ["coffee", "milk", "foam"]) expect(object(`liquid-${layer}`)).toBeDefined();

    create({ drink: "lungo" }).show();
    await wait();
    expect(object("cup-lungo")).toBeDefined();
    expect(object("handle")).toBeUndefined();
  });

  it("le liquide suit la progression, le filet coule puis s'arrête", async () => {
    const l = create({ drink: "espresso" }).show().setProgress(50);
    await wait();
    const spec = CUPS.espresso;
    const base = spec.inner[0][1] + 0.003;
    const surface = object("surface");
    expect(surface.visible).toBe(true);
    expect(surface.position.y).toBeCloseTo(base + 0.5 * (spec.fill - base), 2);
    const jets = object("stream").children;
    expect(jets.every((j) => j.visible)).toBe(true);

    l.complete();
    await wait();
    expect(surface.position.y).toBeCloseTo(spec.fill, 2);
    expect(jets.some((j) => j.visible)).toBe(false);
    expect(object("led-ready").material.color.getHexString()).toBe("f2b866"); // voyant « prêt » allumé
  });

  it("met la boucle en pause quand la modale est fermée", async () => {
    const l = create({ reducedMotion: false }).show(); // animation complète : une image par frame
    await wait();
    await l.hide();
    const frozen = renderer().renders;
    await wait();
    expect(renderer().renders).toBe(frozen);
    l.show(); // réaffichage : la boucle repart
    await wait();
    expect(renderer().renders).toBeGreaterThan(frozen);
  });

  it("destroy() libère le moteur WebGL et retire la toile", async () => {
    const l = create().show();
    await wait();
    const r = renderer();
    const root = l.element;
    l.destroy();
    expect(r.disposed).toBe(true);
    expect(r.contextLost).toBe(true);
    expect(root.querySelector("canvas")).toBeNull();
    expect(root.classList.contains("is-3d")).toBe(false);
    expect(root.classList.contains("is-3d-pending")).toBe(false);
  });
});

describe("rotation au glissement", () => {
  const BASE_YAW = -0.32;
  const pointer = (target, type, x, y = 100) =>
    target.dispatchEvent(
      new PointerEvent(type, { pointerId: 7, pointerType: "mouse", button: 0, clientX: x, clientY: y, bubbles: true, cancelable: true }),
    );

  it("ne bouge pas au survol, tourne au glissement, revient en place au relâchement", async () => {
    const l = create({ reducedMotion: false }).show();
    await wait(1800); // entrée terminée
    const rig = object("rig");
    const canvas = l.element.querySelector(".lcl-canvas");
    expect(canvas.classList.contains("is-draggable")).toBe(true);
    expect(rig.rotation.y).toBeCloseTo(BASE_YAW, 4); // immobile : aucun balancement

    // Survol sans bouton pressé : rien ne bouge
    pointer(canvas, "pointermove", 40);
    pointer(l.element, "pointermove", 300);
    await wait(250);
    expect(rig.rotation.y).toBeCloseTo(BASE_YAW, 4);

    // Bouton maintenu + glissement vers la droite : la machine suit
    pointer(canvas, "pointerdown", 100);
    pointer(canvas, "pointermove", 180);
    expect(canvas.classList.contains("is-dragging")).toBe(true);
    await wait(350);
    expect(rig.rotation.y).toBeGreaterThan(BASE_YAW + 0.5);
    expect(rig.rotation.y).toBeLessThan(1.05 + 1e-6); // butée douce : ±60° autour de la vue de face

    // Toujours appuyé, loin vers la gauche : même butée, de l'autre côté
    pointer(canvas, "pointermove", -400);
    await wait(350);
    expect(rig.rotation.y).toBeLessThan(BASE_YAW - 0.3);
    expect(rig.rotation.y).toBeGreaterThan(-1.05 - 1e-6);

    // Relâchement : retour à la pose de départ
    pointer(canvas, "pointerup", -400);
    expect(canvas.classList.contains("is-dragging")).toBe(false);
    await wait(1500);
    expect(rig.rotation.y).toBeCloseTo(BASE_YAW, 2);
  }, 10000);

  it("un clic droit ne fait pas tourner la machine", async () => {
    const l = create({ reducedMotion: false }).show();
    await wait(1800);
    const canvas = l.element.querySelector(".lcl-canvas");
    canvas.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 3, pointerType: "mouse", button: 2, clientX: 100, bubbles: true }));
    canvas.dispatchEvent(new PointerEvent("pointermove", { pointerId: 3, pointerType: "mouse", buttons: 2, clientX: 200, bubbles: true }));
    await wait(250);
    expect(canvas.classList.contains("is-dragging")).toBe(false);
    expect(object("rig").rotation.y).toBeCloseTo(BASE_YAW, 4);
  }, 10000);

  it("désactivée en mouvement réduit, ou avec drag: false", async () => {
    for (const [opts, plugin] of [
      [{ reducedMotion: true }, machine3D()],
      [{ reducedMotion: false }, machine3D({ drag: false })],
    ]) {
      const l = create(opts, plugin).show();
      await wait();
      const canvas = l.element.querySelector(".lcl-canvas");
      expect(canvas.classList.contains("is-draggable")).toBe(false);
      pointer(canvas, "pointerdown", 100);
      pointer(canvas, "pointermove", 220);
      expect(canvas.classList.contains("is-dragging")).toBe(false);
      l.destroy();
    }
  });
});

describe("repli sur le SVG", () => {
  it("sans WebGL : le SVG reste affiché et onFallback est appelé", async () => {
    fake.fail = true;
    const onFallback = vi.fn();
    const l = create({}, machine3D({ onFallback })).show();
    await wait();
    expect(onFallback).toHaveBeenCalledWith(expect.any(Error));
    expect(l.element.classList.contains("is-3d")).toBe(false);
    expect(l.element.classList.contains("is-3d-pending")).toBe(false); // la machine SVG revient
    expect(l.element.querySelector("canvas")).toBeNull();
    expect(l.isVisible).toBe(true);
  });

  it("perte du contexte WebGL : retour au SVG", async () => {
    const onFallback = vi.fn();
    const l = create({}, machine3D({ onFallback })).show();
    await wait();
    const canvas = l.element.querySelector("canvas");
    const r = renderer();
    canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    expect(onFallback).toHaveBeenCalledTimes(1);
    expect(l.element.classList.contains("is-3d")).toBe(false);
    expect(l.element.classList.contains("is-3d-pending")).toBe(false);
    expect(r.disposed).toBe(true);
    expect(l.element.querySelector("canvas")).toBeNull();
  });

  it("destroy() pendant la préparation : aucune fuite", async () => {
    const l = create().show();
    l.destroy(); // avant la fin du démarrage asynchrone
    await wait();
    expect(fake.renderers.every((r) => r.disposed)).toBe(true);
    expect(document.querySelector("canvas")).toBeNull();
  });
});
