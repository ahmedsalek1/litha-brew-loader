// Fonctionnalités « pour aller plus loin » : grains de café, messages
// humoristiques, ambiance sonore.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { LithaCoffeeLoader, registerLocale } from "../src/index.js";
import { getQuips } from "../src/i18n/quips.js";

let loaders = [];
const create = (opts) => {
  const l = new LithaCoffeeLoader({ locale: "fr", ...opts });
  loaders.push(l);
  return l;
};
const messageText = (l) => l.element.querySelector(".lcl-message").textContent;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  loaders.forEach((l) => l.destroy());
  loaders = [];
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("grains de café", () => {
  it("dessine des grains qui référencent le motif de leur propre instance", () => {
    const a = create().show();
    const b = create().show();
    for (const l of [a, b]) {
      const uses = l.element.querySelectorAll(".lcl-beans use");
      expect(uses.length).toBeGreaterThanOrEqual(4);
      for (const u of uses) {
        const ref = u.getAttribute("href").slice(1);
        expect(ref).toBe(`${l.element.id}-bean`);
        expect(l.element.querySelector(`[id="${ref}"]`)).not.toBeNull();
      }
    }
  });
});

describe("messages humoristiques", () => {
  it("désactivés par défaut : le message reste fixe", () => {
    const l = create().show();
    const first = messageText(l);
    vi.advanceTimersByTime(20000);
    expect(messageText(l)).toBe(first);
  });

  it("humor: true fait défiler les messages de la langue", () => {
    const l = create({ humor: true, messageInterval: 2000 }).show();
    expect(messageText(l)).toBe("Préparation de votre café…");
    const seen = new Set();
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(2000);
      seen.add(messageText(l));
    }
    expect(seen.size).toBe(5);
    for (const m of seen) expect(getQuips("fr")).toContain(m);
  });

  it("messages: liste personnalisée, dans l'ordre, en boucle", () => {
    const l = create({ messages: ["A", "B"], messageInterval: 1000 }).show();
    const got = [];
    for (let i = 0; i < 4; i++) {
      vi.advanceTimersByTime(1000);
      got.push(messageText(l));
    }
    expect(got).toEqual(["A", "B", "A", "B"]);
  });

  it("s'arrête à complete(), à setMessage() et à hide()", async () => {
    const l = create({ messages: ["A", "B"], messageInterval: 1000 }).show();
    l.setMessage("fixe");
    vi.advanceTimersByTime(5000);
    expect(messageText(l)).toBe("fixe");

    l.reset(); // nouvelle préparation : la rotation reprend
    vi.advanceTimersByTime(1000);
    expect(messageText(l)).toBe("A");

    l.complete();
    const ready = messageText(l);
    vi.advanceTimersByTime(5000);
    expect(messageText(l)).toBe(ready);
  });

  it("ne bavarde pas avec les lecteurs d'écran", () => {
    const l = create({ messages: ["A", "B"], messageInterval: 1000 }).show();
    const live = l.element.querySelector('[data-lcl="live"]');
    vi.advanceTimersByTime(3000);
    expect(live.textContent).toBe("");
  });

  it("valide les options", () => {
    expect(() => create({ humor: "oui" })).toThrow(/"humor" must be a boolean/);
    expect(() => create({ messages: [] })).toThrow(/non-empty array/);
    expect(() => create({ messages: ["ok", ""] })).toThrow(/non-empty strings/);
    expect(() => create({ messageInterval: 10 })).toThrow(/"messageInterval"/);
  });

  it("registerLocale accepte une liste de messages pour une nouvelle langue", () => {
    registerLocale("xx", { message: "…" }, ["Uno", "Dos"]);
    expect(getQuips("xx")).toEqual(["Uno", "Dos"]);
    expect(() => registerLocale("yy", {}, [""])).toThrow(/quips/);
  });
});

/** Faux Web Audio : enregistre les nœuds créés et les démarrages. */
function fakeAudio() {
  const log = { contexts: [], started: [], stopped: 0, closed: 0 };
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime(v) {
      this.value = v;
    },
    cancelScheduledValues() {},
  });
  const node = (type) => ({
    type,
    gain: param(),
    frequency: param(),
    connect(n) {
      return n;
    },
    start() {
      log.started.push(type);
    },
    stop() {
      log.stopped += 1;
    },
  });
  class FakeAudioContext {
    constructor() {
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.state = "running";
      this.destination = {};
      log.contexts.push(this);
    }
    createGain() {
      return node("gain");
    }
    createOscillator() {
      return node("osc");
    }
    createBiquadFilter() {
      return node("filter");
    }
    createBufferSource() {
      return node("noise");
    }
    createBuffer(_c, length) {
      return { getChannelData: () => new Float32Array(length) };
    }
    resume() {
      return Promise.resolve();
    }
    suspend() {
      return Promise.resolve();
    }
    close() {
      log.closed += 1;
      return Promise.resolve();
    }
  }
  vi.stubGlobal("AudioContext", FakeAudioContext);
  return log;
}

describe("ambiance sonore", () => {
  it("désactivée par défaut : aucun contexte audio, pas de bouton", () => {
    const log = fakeAudio();
    const l = create().show();
    l.complete();
    expect(log.contexts).toHaveLength(0);
    expect(l.element.querySelector(".lcl-sound").hidden).toBe(true);
    expect(l.muted).toBe(true);
  });

  it("sound: true joue l'écoulement puis le carillon, et libère le contexte", () => {
    const log = fakeAudio();
    const l = create({ sound: true });
    expect(log.contexts).toHaveLength(0); // rien avant show()
    l.show();
    expect(log.contexts).toHaveLength(1);
    expect(log.started).toEqual(expect.arrayContaining(["noise", "osc"]));
    const before = log.started.length;
    l.complete();
    expect(log.started.length).toBe(before + 2); // deux notes
    l.destroy();
    expect(log.closed).toBe(1);
  });

  it("le bouton coupe et rétablit le son (aria-pressed)", () => {
    fakeAudio();
    const l = create({ sound: { volume: 0.5 } }).show();
    const btn = l.element.querySelector(".lcl-sound");
    expect(btn.hidden).toBe(false);
    expect(btn.getAttribute("aria-label")).toBe("Son");
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    btn.click();
    expect(l.muted).toBe(true);
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    l.setMuted(false);
    expect(btn.getAttribute("aria-pressed")).toBe("true");
  });

  it("fonctionne sans Web Audio (aucune erreur)", () => {
    vi.stubGlobal("AudioContext", undefined);
    const l = create({ sound: true });
    expect(() => l.show().complete()).not.toThrow();
  });

  it("valide les options", () => {
    expect(() => create({ sound: "fort" })).toThrow(/"sound"/);
    expect(() => create({ sound: { volume: 2 } })).toThrow(/sound.volume/);
    expect(() => create({ sound: { vol: 1 } })).toThrow(/Unknown "sound" option/);
    expect(() => create().setMuted("non")).toThrow(/setMuted/);
  });
});
