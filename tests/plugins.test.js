// Option plugins (extensions) et couleur de machine personnalisable.
import { describe, it, expect, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { LithaCoffeeLoader } from "../src/index.js";

let loaders = [];
const create = (opts) => {
  const l = new LithaCoffeeLoader({ locale: "fr", ...opts });
  loaders.push(l);
  return l;
};

afterEach(() => {
  loaders.forEach((l) => l.destroy());
  loaders = [];
  vi.restoreAllMocks();
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("plugins", () => {
  it("valide l'option", () => {
    expect(() => create({ plugins: "3d" })).toThrow(/"plugins" must be an array/);
    expect(() => create({ plugins: [{}] })).toThrow(/only contain functions/);
    expect(() => create({ plugins: [] })).not.toThrow();
  });

  it("démarre chaque extension au premier show(), avec le contexte du loader", () => {
    const plugin = vi.fn();
    const l = create({ plugins: [plugin], reducedMotion: true });
    expect(plugin).not.toHaveBeenCalled(); // DOM paresseux : rien avant show()
    l.show().setProgress(40);
    l.hide();
    l.show();
    expect(plugin).toHaveBeenCalledTimes(1);
    const ctx = plugin.mock.calls[0][0];
    expect(ctx.loader).toBe(l);
    expect(ctx.root).toBe(l.element);
    expect(ctx.scene).toBe(l.element.querySelector(".lcl-scene"));
    expect(ctx.level()).toBe(0); // nouvel affichage après hide() : on repart de zéro
  });

  it("le niveau visuel suit la progression", () => {
    let ctx;
    const l = create({ plugins: [(c) => void (ctx = c)] });
    l.show().setProgress(50);
    expect(ctx.level()).toBeCloseTo(0.5);
    l.complete();
    expect(ctx.level()).toBe(1);
  });

  it("appelle la fonction de nettoyage à destroy(), une seule fois", () => {
    const cleanup = vi.fn();
    const l = create({ plugins: [() => cleanup] });
    l.show();
    l.destroy();
    l.destroy();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("une extension qui échoue ne casse pas le loader", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const after = vi.fn();
    const l = create({
      plugins: [
        () => {
          throw new Error("boom");
        },
        after,
      ],
    });
    expect(() => l.show()).not.toThrow();
    expect(l.isVisible).toBe(true);
    expect(after).toHaveBeenCalledTimes(1); // les suivantes démarrent quand même
    expect(error).toHaveBeenCalledWith(expect.stringMatching(/plugin failed to start/), expect.any(Error));
  });
});

describe("couleur de la machine", () => {
  it("colors.machine et colors.chrome passent par les variables CSS", () => {
    const l = create({ colors: { machine: "#8e1b1b", chrome: "#c9a45c" } }).show();
    expect(l.element.style.getPropertyValue("--lcl-machine")).toBe("#8e1b1b");
    expect(l.element.style.getPropertyValue("--lcl-chrome")).toBe("#c9a45c");
  });

  it("les nuances de la carrosserie et du métal sont dérivées d'une seule couleur", () => {
    // (vitest ne traite pas le CSS importé : on lit la feuille des thèmes)
    const css = readFileSync("src/styles/themes.css", "utf8");
    expect(css).toMatch(/@supports \(color: ?color-mix\(/);
    expect(css).toMatch(/--lcl-machine-shade: ?color-mix\([^)]*var\(--lcl-machine\)/);
    expect(css).toMatch(/--lcl-chrome-dark: ?color-mix\([^)]*var\(--lcl-chrome\)/);
    expect(css).toMatch(/--lcl-bay: ?var\(--lcl-machine\)/); // la niche suit la machine
  });

  it("le décor et la machine SVG sont deux groupes distincts", () => {
    const l = create().show();
    const svg = l.element.querySelector(".lcl-svg");
    expect(svg.querySelector(".lcl-art .lcl-beans")).not.toBeNull();
    expect(svg.querySelector(".lcl-art .lcl-halo")).not.toBeNull();
    expect(svg.querySelector(".lcl-machine .lcl-glass")).not.toBeNull();
    expect(svg.querySelector(".lcl-machine .lcl-steam-group")).not.toBeNull();
    expect(svg.querySelectorAll(".lcl-machine .lcl-tile")).toHaveLength(8);
  });
});
