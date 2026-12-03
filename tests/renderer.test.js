import { describe, it, expect, afterEach } from "vitest";
import { createLoaderDOM } from "../src/ui/renderer.js";
import { getLabels } from "../src/i18n/index.js";
import { uid } from "../src/ui/uid.js";
import { SUPPORTED_DRINKS } from "../src/ui/svg/glass.js";

const make = (over = {}) =>
  createLoaderDOM({ id: uid(), drink: "espresso", theme: "espresso", labels: getLabels("fr"), ...over });

afterEach(() => {
  document.body.innerHTML = "";
});

describe("renderer — structure et ARIA", () => {
  it("crée un <dialog> nommé et décrit par son titre et son message", () => {
    const { root, title, message } = make();
    expect(root.tagName).toBe("DIALOG");
    expect(root.getAttribute("aria-labelledby")).toBe(title.id);
    expect(root.getAttribute("aria-describedby")).toBe(message.id);
    expect(title.textContent).toBe("Votre café se prépare");
  });

  it("rend la modale focalisable par script (focus initial sur le dialog)", () => {
    expect(make().root.tabIndex).toBe(-1);
  });

  it("expose une barre de progression accessible (0-100)", () => {
    const { progress } = make();
    expect(progress.getAttribute("role")).toBe("progressbar");
    expect(progress.getAttribute("aria-valuemin")).toBe("0");
    expect(progress.getAttribute("aria-valuemax")).toBe("100");
    expect(progress.getAttribute("aria-label")).toBeTruthy();
  });

  it("cache l'illustration aux lecteurs d'écran", () => {
    const { root } = make();
    const svg = root.querySelector("svg.lcl-svg");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("focusable")).toBe("false");
  });

  it("donne un nom accessible au bouton de fermeture et peut le masquer", () => {
    expect(make().closeBtn.getAttribute("aria-label")).toBe("Fermer");
    expect(make({ closeButton: false }).closeBtn.hidden).toBe(true);
  });

  it("contient une région live polie pour les annonces", () => {
    expect(make().live.getAttribute("aria-live")).toBe("polite");
  });

  it("pose les attributs de thème, boisson, mouvement et la progression initiale", () => {
    const { root } = make({ motion: "reduce" });
    expect(root.dataset.theme).toBe("espresso");
    expect(root.dataset.drink).toBe("espresso");
    expect(root.dataset.motion).toBe("reduce");
    expect(root.style.getPropertyValue("--lcl-progress")).toBe("0");
  });
});

describe("renderer — sécurité et unicité", () => {
  it("n'interprète jamais un message personnalisé comme du HTML", () => {
    const { root, message } = make({ message: '<img src=x onerror="alert(1)">' });
    expect(message.textContent).toBe('<img src=x onerror="alert(1)">');
    expect(root.querySelector("img")).toBeNull();
  });

  it("génère des id uniques entre deux instances (ARIA + SVG)", () => {
    const a = make();
    const b = make();
    document.body.append(a.root, b.root);
    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("référence uniquement des dégradés/clipPath de sa propre instance", () => {
    const { root } = make();
    const refs = [...root.innerHTML.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) {
      expect(ref.startsWith(root.id + "-")).toBe(true);
      expect(root.querySelector(`[id="${ref}"]`)).not.toBeNull();
    }
  });

  it("refuse une boisson inconnue avec un message explicite", () => {
    expect(() => make({ drink: "thé" })).toThrow(/Unknown drink "thé".*espresso/);
    expect(SUPPORTED_DRINKS).toContain("espresso");
  });
});

describe("renderer — boissons", () => {
  it("propose espresso, café long et cappuccino", () => {
    expect([...SUPPORTED_DRINKS]).toEqual(["espresso", "lungo", "cappuccino"]);
  });

  it.each(["espresso", "lungo", "cappuccino"])("%s : scène complète, références SVG internes valides", (drink) => {
    const { root } = make({ drink });
    expect(root.dataset.drink).toBe(drink);
    for (const sel of [".lcl-liquid", ".lcl-stream", ".lcl-steam-group", ".lcl-drop", ".lcl-glass"]) {
      expect(root.querySelector(sel), sel).not.toBeNull();
    }
    const refs = [...root.innerHTML.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
    for (const ref of refs) {
      expect(ref.startsWith(root.id + "-")).toBe(true);
      expect(root.querySelector(`[id="${ref}"]`), ref).not.toBeNull();
    }
    // La touche de la boisson existe sur le panneau (allumée par le CSS)
    expect(root.querySelector(`.lcl-tile.is-${drink}`)).not.toBeNull();
  });

  it("adapte la course du liquide et la chute de la goutte au récipient", () => {
    // jsdom n'analyse pas les propriétés personnalisées d'un style SVG : on lit l'attribut.
    const fill = (drink) => {
      const style = make({ drink }).root.querySelector(".lcl-svg").getAttribute("style");
      return [style.match(/--lcl-fill-height:\s*([^;]+)/)[1], style.match(/--lcl-drop-fall:\s*([^;]+)/)[1]];
    };
    expect(fill("espresso")).toEqual(["36px", "32px"]);
    expect(fill("lungo")).toEqual(["54px", "14px"]);
    expect(fill("cappuccino")).toEqual(["42px", "27px"]);
  });

  it("dessine la mousse, le lait et le cacao du cappuccino uniquement", () => {
    const capp = make({ drink: "cappuccino" }).root;
    expect(capp.querySelector(".lcl-foam")).not.toBeNull();
    expect(capp.querySelector(".lcl-cocoa")).not.toBeNull();
    expect(capp.querySelector(".lcl-glass-handle")).not.toBeNull();
    const esp = make({ drink: "espresso" }).root;
    expect(esp.querySelector(".lcl-foam")).toBeNull();
    expect(esp.querySelector(".lcl-cocoa")).toBeNull();
  });
});
