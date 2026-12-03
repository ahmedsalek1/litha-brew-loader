import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { LithaCoffeeLoader, VERSION } from "../src/index.js";
import { CLOSE_DURATION } from "../src/core/LithaCoffeeLoader.js";
import { INDETERMINATE_CAP } from "../src/core/progress.js";

const dialogs = () => document.querySelectorAll("dialog.lcl");
const level = (l) => Number(l.element.style.getPropertyValue("--lcl-progress"));
const key = (el, k) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));

let loaders = [];
const create = (opts) => {
  const l = new LithaCoffeeLoader({ locale: "fr", ...opts });
  loaders.push(l);
  return l;
};
async function hidden(l) {
  const p = l.hide();
  vi.advanceTimersByTime(CLOSE_DURATION);
  await p;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  loaders.forEach((l) => l.destroy());
  loaders = [];
  vi.useRealTimers();
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("construction et validation", () => {
  it("n'ajoute rien au DOM avant show()", () => {
    const l = create();
    expect(l.state).toBe("idle");
    expect(l.element).toBeNull();
    expect(dialogs()).toHaveLength(0);
  });

  it.each([
    [null, /plain object/],
    [{ drnk: "espresso" }, /Unknown option "drnk"/],
    [{ Drink: "espresso" }, /Did you mean "drink"/],
    [{ drink: "thé" }, /Invalid "drink"/],
    [{ theme: "neon" }, /Invalid "theme"/],
    [{ mode: "auto" }, /Invalid "mode"/],
    [{ duration: 10 }, /"duration"/],
    [{ duration: "2s" }, /"duration"/],
    [{ closable: "yes" }, /"closable"/],
    [{ closable: { esc: true } }, /Unknown "closable" key "esc"/],
    [{ autoClose: -1 }, /"autoClose"/],
    [{ colors: { brown: "#000" } }, /Unknown color "brown"/],
    [{ colors: { accent: 42 } }, /Color "accent"/],
    [{ labels: { titel: "x" } }, /Unknown label "titel"/],
    [{ message: 12 }, /"message" must be a string/],
    [{ reducedMotion: "yes" }, /Invalid "reducedMotion"/],
    [{ container: "#app" }, /"container"/],
  ])("refuse %j", (opts, msg) => {
    expect(() => new LithaCoffeeLoader(opts)).toThrow(msg);
  });

  it("préfixe toutes les erreurs de configuration", () => {
    expect(() => new LithaCoffeeLoader({ drink: "x" })).toThrow(TypeError);
    expect(() => new LithaCoffeeLoader({ drink: "x" })).toThrow(/^\[litha-brew-loader\]/);
  });
});

describe("show / hide", () => {
  it("affiche un seul <dialog>, même si show() est appelé plusieurs fois", () => {
    const l = create();
    l.show().show().show();
    expect(dialogs()).toHaveLength(1);
    expect(l.element.open).toBe(true);
    expect(l.state).toBe("brewing");
    expect(l.isVisible).toBe(true);
    expect(l.element.getAttribute("aria-busy")).toBe("true");
    expect(l.element.classList.contains("is-pouring")).toBe(true);
  });

  it("injecte le CSS une seule fois pour plusieurs instances", () => {
    create().show();
    create().show();
    expect(document.querySelectorAll("style[data-litha-brew-loader]")).toHaveLength(1);
    expect(dialogs()).toHaveLength(2);
  });

  it("n'injecte pas de CSS avec injectStyles: false et applique le nonce sinon", () => {
    create({ injectStyles: false }).show();
    expect(document.querySelector("style[data-litha-brew-loader]")).toBeNull();
    create({ nonce: "abc123" }).show();
    expect(document.querySelector("style[data-litha-brew-loader]").nonce).toBe("abc123");
  });

  it("met le focus sur la modale puis le rend à l'élément d'origine", async () => {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    trigger.focus();
    const l = create();
    l.show();
    expect(document.activeElement).toBe(l.element);
    await hidden(l);
    expect(document.activeElement).toBe(trigger);
  });

  it("hide() anime, ferme, émet hide et renvoie une promesse", async () => {
    const l = create();
    const onHide = vi.fn();
    l.on("hide", onHide);
    l.show();
    const p = l.hide();
    expect(l.element.classList.contains("is-closing")).toBe(true);
    expect(l.hide()).toBe(p); // appel répété = même promesse
    vi.advanceTimersByTime(CLOSE_DURATION);
    await p;
    expect(l.element.open).toBe(false);
    expect(l.state).toBe("hidden");
    expect(onHide).toHaveBeenCalledWith({ reason: "api" });
  });

  it("ferme sans délai en mouvement réduit", async () => {
    const l = create({ reducedMotion: true });
    l.show();
    const p = l.hide();
    vi.advanceTimersByTime(0);
    await p;
    expect(l.state).toBe("hidden");
  });

  it("bloque le défilement de la page pendant l'affichage puis le restaure", async () => {
    document.documentElement.style.overflow = "scroll";
    const l = create();
    l.show();
    expect(document.documentElement.style.overflow).toBe("hidden");
    await hidden(l);
    expect(document.documentElement.style.overflow).toBe("scroll");
    document.documentElement.style.overflow = "";
  });

  it("show() après hide() repart de zéro, sans dupliquer le DOM", async () => {
    const l = create();
    l.show().setProgress(70);
    await hidden(l);
    l.show();
    expect(l.progress).toBeNull(); // mode initial : indéterminé
    expect(level(l)).toBe(0);
    expect(dialogs()).toHaveLength(1);
  });

  it("show() pendant l'animation de fermeture termine la fermeture puis rouvre", () => {
    const l = create();
    l.show();
    l.hide();
    l.show();
    expect(l.state).toBe("brewing");
    expect(l.element.open).toBe(true);
    expect(l.element.classList.contains("is-closing")).toBe(false);
  });
});

describe("progression déterminée", () => {
  it("met à jour le niveau, l'ARIA, le pourcentage et émet progress", () => {
    const l = create();
    const onProgress = vi.fn();
    l.on("progress", onProgress);
    l.show().setProgress(45);
    expect(l.mode).toBe("determinate");
    expect(l.progress).toBe(45);
    expect(level(l)).toBeCloseTo(0.45);
    expect(l.element.querySelector(".lcl-progress").getAttribute("aria-valuenow")).toBe("45");
    expect(l.element.querySelector(".lcl-percent").textContent).toMatch(/45\s?%/);
    expect(l.element.classList.contains("is-indeterminate")).toBe(false);
    expect(onProgress).toHaveBeenCalledWith({ value: 45 });
  });

  it("borne les valeurs entre 0 et 100", () => {
    const l = create({ completeOnFull: false });
    l.show().setProgress(-20);
    expect(l.progress).toBe(0);
    l.setProgress(250);
    expect(l.progress).toBe(100);
  });

  it.each([NaN, Infinity, "50", null, undefined])("refuse %s", (v) => {
    const l = create();
    expect(() => l.setProgress(v)).toThrow(/finite number/);
  });

  it("accepte une progression avant show() et la conserve", () => {
    const l = create();
    l.setProgress(30);
    l.show();
    expect(l.progress).toBe(30);
    expect(level(l)).toBeCloseTo(0.3);
  });

  it("parcourt 0 → 100 % puis passe à « prêt »", () => {
    const l = create();
    const onComplete = vi.fn();
    l.on("complete", onComplete);
    l.show();
    for (let v = 0; v <= 100; v += 10) l.setProgress(v);
    expect(l.state).toBe("ready");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(level(l)).toBe(1);
  });

  it("completeOnFull: false reste en préparation à 100 %", () => {
    const l = create({ completeOnFull: false });
    l.show().setProgress(100);
    expect(l.state).toBe("brewing");
  });
});

describe("mode indéterminé", () => {
  it("est le mode par défaut, sans aria-valuenow ni pourcentage", () => {
    const l = create();
    l.show();
    expect(l.mode).toBe("indeterminate");
    expect(l.progress).toBeNull();
    expect(l.element.classList.contains("is-indeterminate")).toBe(true);
    expect(l.element.querySelector(".lcl-progress").hasAttribute("aria-valuenow")).toBe(false);
    expect(l.element.querySelector(".lcl-percent").textContent).toBe("");
  });

  it("remplit progressivement le verre sans jamais atteindre le plafond", () => {
    const l = create();
    l.show();
    vi.advanceTimersByTime(2000);
    const a = level(l);
    vi.advanceTimersByTime(10000);
    const b = level(l);
    vi.advanceTimersByTime(600000);
    const c = level(l);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeLessThanOrEqual(INDETERMINATE_CAP);
    expect(l.state).toBe("brewing");
  });

  it("s'arrête quand le loader est masqué (aucune minuterie qui tourne)", async () => {
    const l = create();
    l.show();
    await hidden(l);
    vi.advanceTimersByTime(1); // événement "close" asynchrone de la simulation jsdom
    expect(vi.getTimerCount()).toBe(0);
  });

  it("bascule déterminé ↔ indéterminé", () => {
    const l = create();
    l.show().setProgress(40);
    l.setIndeterminate();
    expect(l.mode).toBe("indeterminate");
    vi.advanceTimersByTime(3000);
    expect(level(l)).toBeGreaterThan(0.4);
  });
});

describe("fin du chargement", () => {
  it("complete() affiche l'état prêt, annonce et donne le focus au bouton", () => {
    const l = create();
    l.show().complete();
    const el = l.element;
    expect(l.state).toBe("ready");
    expect(el.classList.contains("is-ready")).toBe(true);
    expect(el.classList.contains("is-pouring")).toBe(false);
    expect(el.getAttribute("aria-busy")).toBe("false");
    expect(el.querySelector(".lcl-title").textContent).toBe("Votre café est prêt");
    expect(el.querySelector('[data-lcl="live"]').textContent).toBe("Votre café est prêt");
    expect(document.activeElement).toBe(el.querySelector('[data-lcl="action"]'));
  });

  it("complete() sans préparation en cours est sans effet", () => {
    const l = create();
    l.complete();
    expect(l.state).toBe("idle");
  });

  it("le bouton « Savourer » ferme la modale", async () => {
    const l = create();
    const onHide = vi.fn();
    l.on("hide", onHide);
    l.show().complete();
    l.element.querySelector('[data-lcl="action"]').click();
    vi.advanceTimersByTime(CLOSE_DURATION);
    expect(onHide).toHaveBeenCalledWith({ reason: "action" });
  });

  it("autoClose ferme automatiquement après le délai", () => {
    const l = create({ autoClose: 1500 });
    l.show().complete();
    vi.advanceTimersByTime(1499);
    expect(l.state).toBe("ready");
    vi.advanceTimersByTime(1 + CLOSE_DURATION);
    expect(l.state).toBe("hidden");
  });

  it("ignore setProgress() une fois prêt", () => {
    const l = create();
    l.show().complete();
    l.setProgress(20);
    expect(l.progress).toBe(100);
  });
});

describe("fermeture par l'utilisateur", () => {
  it("bouton × et touche Échap ferment (par défaut)", () => {
    const a = create();
    a.show();
    a.element.querySelector('[data-lcl="close"]').click();
    vi.advanceTimersByTime(CLOSE_DURATION);
    expect(a.state).toBe("hidden");

    const b = create();
    const onHide = vi.fn();
    b.on("hide", onHide);
    b.show();
    key(b.element, "Escape");
    vi.advanceTimersByTime(CLOSE_DURATION);
    expect(onHide).toHaveBeenCalledWith({ reason: "escape" });
  });

  it("closable: false masque la croix et ignore Échap", () => {
    const l = create({ closable: false });
    l.show();
    expect(l.element.querySelector('[data-lcl="close"]').hidden).toBe(true);
    const notPrevented = key(l.element, "Escape");
    vi.advanceTimersByTime(CLOSE_DURATION);
    expect(notPrevented).toBe(false); // l'action par défaut du navigateur est bloquée
    expect(l.state).toBe("brewing");
  });

  it("le fond ne ferme que si closable.backdrop est activé", () => {
    const a = create();
    a.show();
    a.element.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    a.element.click();
    vi.advanceTimersByTime(CLOSE_DURATION);
    expect(a.state).toBe("brewing");

    const b = create({ closable: { backdrop: true } });
    b.show();
    b.element.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    b.element.click();
    vi.advanceTimersByTime(CLOSE_DURATION);
    expect(b.state).toBe("hidden");
  });

  it("un clic commencé dans la carte et relâché sur le fond ne ferme pas", () => {
    const l = create({ closable: { backdrop: true } });
    l.show();
    l.element.querySelector(".lcl-card").dispatchEvent(new Event("pointerdown", { bubbles: true }));
    l.element.click();
    vi.advanceTimersByTime(CLOSE_DURATION);
    expect(l.state).toBe("brewing");
  });

  it("reste cohérent si le navigateur ferme le dialog lui-même", () => {
    const a = create();
    a.show();
    a.element.close();
    vi.advanceTimersByTime(1);
    expect(a.state).toBe("hidden");

    const b = create({ closable: { escape: false } });
    b.show();
    b.element.close();
    vi.advanceTimersByTime(1);
    expect(b.state).toBe("brewing");
    expect(b.element.open).toBe(true); // rouvert
  });
});

describe("reset", () => {
  it("relance une préparation si le loader est visible", () => {
    const l = create();
    l.show().setProgress(100);
    l.reset();
    expect(l.state).toBe("brewing");
    expect(l.progress).toBeNull();
    expect(level(l)).toBe(0);
    expect(l.element.querySelector(".lcl-title").textContent).toBe("Votre café se prépare");
  });

  it("revient à l'état initial si le loader est masqué", async () => {
    const l = create();
    l.show();
    await hidden(l);
    l.reset();
    expect(l.state).toBe("idle");
  });

  it("restaure le message d'origine", () => {
    const l = create({ message: "Mouture…" });
    l.show().setMessage("Extraction…");
    l.reset();
    expect(l.element.querySelector(".lcl-message").textContent).toBe("Mouture…");
  });
});

describe("destroy", () => {
  it("retire le DOM, coupe les minuteries et émet hide puis destroy", () => {
    const l = create();
    const events = [];
    l.on("hide", (d) => events.push(`hide:${d.reason}`));
    l.on("destroy", () => events.push("destroy"));
    l.show();
    l.destroy();
    expect(dialogs()).toHaveLength(0);
    expect(l.element).toBeNull();
    expect(l.state).toBe("destroyed");
    vi.advanceTimersByTime(1); // événement "close" asynchrone de la simulation jsdom
    expect(vi.getTimerCount()).toBe(0);
    expect(events).toEqual(["hide:destroy", "destroy"]);
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("est idempotent et interdit tout appel ultérieur", async () => {
    const l = create();
    l.destroy();
    expect(() => l.destroy()).not.toThrow();
    expect(() => l.show()).toThrow(/destroyed/);
    expect(() => l.setProgress(10)).toThrow(/destroyed/);
    await expect(l.hide()).resolves.toBeUndefined();
  });

  it("résout une fermeture en cours", async () => {
    const l = create();
    l.show();
    const p = l.hide();
    l.destroy();
    await expect(p).resolves.toBeUndefined();
  });
});

describe("personnalisation", () => {
  it("applique couleurs et durée en variables CSS", () => {
    const l = create({ colors: { accent: "#123456", coffee: "rgb(10, 5, 0)" }, duration: 1200 });
    l.show();
    const s = l.element.style;
    expect(s.getPropertyValue("--lcl-accent")).toBe("#123456");
    expect(s.getPropertyValue("--lcl-coffee")).toBe("rgb(10, 5, 0)");
    expect(s.getPropertyValue("--lcl-cycle")).toBe("1200ms");
  });

  it("utilise la langue et les libellés personnalisés", () => {
    const l = create({ locale: "en-US", labels: { enjoy: "Cheers" }, message: "Grinding…" });
    l.show();
    expect(l.locale).toBe("en");
    expect(l.element.getAttribute("lang")).toBe("en");
    expect(l.element.querySelector(".lcl-title").textContent).toBe("Your coffee is brewing");
    expect(l.element.querySelector(".lcl-message").textContent).toBe("Grinding…");
    expect(l.element.querySelector('[data-lcl="action"]').textContent).toBe("Cheers");
  });

  it("monte le dialog dans le conteneur fourni", () => {
    const host = document.createElement("div");
    document.body.append(host);
    create({ container: host }).show();
    expect(host.querySelector("dialog.lcl")).not.toBeNull();
  });

  it("setMessage() affiche et annonce le texte, sans l'interpréter en HTML", () => {
    const l = create();
    l.show().setMessage("<b>Mouture</b>");
    expect(l.element.querySelector(".lcl-message").textContent).toBe("<b>Mouture</b>");
    expect(l.element.querySelector("b")).toBeNull();
    expect(l.element.querySelector('[data-lcl="live"]').textContent).toBe("<b>Mouture</b>");
  });

  it("reducedMotion force le mode réduit", () => {
    const l = create({ reducedMotion: true });
    l.show();
    expect(l.element.dataset.motion).toBe("reduce");
  });
});

describe("événements", () => {
  it("on() renvoie une fonction de désabonnement ; off() fonctionne aussi", () => {
    const l = create();
    const fn = vi.fn();
    const unsubscribe = l.on("show", fn);
    unsubscribe();
    l.on("reset", fn);
    l.off("reset", fn);
    l.show().reset();
    expect(fn).not.toHaveBeenCalled();
  });

  it("refuse un nom d'événement inconnu", () => {
    expect(() => create().on("finish", () => {})).toThrow(/Invalid "event"/);
  });

  it("une erreur dans un écouteur ne casse pas le loader", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const l = create();
    l.on("show", () => {
      throw new Error("boom");
    });
    expect(() => l.show()).not.toThrow();
    expect(l.state).toBe("brewing");
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("LithaCoffeeLoader.track()", () => {
  it("affiche le loader puis le passe à « prêt » quand la promesse réussit", async () => {
    let seen;
    const result = await LithaCoffeeLoader.track(async (loader) => {
      seen = loader;
      loader.setProgress(50);
      return 42;
    });
    expect(result).toBe(42);
    expect(seen.state).toBe("ready");
    seen.destroy();
  });

  it("ferme, détruit et relance l'erreur si la promesse échoue", async () => {
    let seen;
    const run = LithaCoffeeLoader.track((loader) => {
      seen = loader;
      return Promise.reject(new Error("réseau"));
    });
    const assertion = expect(run).rejects.toThrow("réseau");
    await vi.advanceTimersByTimeAsync(CLOSE_DURATION);
    await assertion;
    expect(seen.state).toBe("destroyed");
    expect(dialogs()).toHaveLength(0);
  });

  it("refuse autre chose qu'une promesse", async () => {
    const run = LithaCoffeeLoader.track(() => 42);
    const assertion = expect(run).rejects.toThrow(/Promise/);
    await vi.advanceTimersByTimeAsync(CLOSE_DURATION);
    await assertion;
  });
});

it("expose la version du paquet", () => {
  expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
});
