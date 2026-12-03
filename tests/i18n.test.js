import { describe, it, expect } from "vitest";
import { getLabels, resolveLocale, registerLocale, availableLocales, DEFAULT_LOCALE } from "../src/i18n/index.js";

describe("i18n", () => {
  it("fournit le français et l'anglais avec les mêmes clés", () => {
    expect(Object.keys(getLabels("fr")).sort()).toEqual(Object.keys(getLabels("en")).sort());
  });

  it("résout les variantes régionales et retombe sur la langue par défaut", () => {
    expect(resolveLocale("en-GB")).toBe("en");
    expect(resolveLocale("FR")).toBe("fr");
    expect(resolveLocale("xx")).toBe(DEFAULT_LOCALE);
    expect(resolveLocale(undefined)).toBe(DEFAULT_LOCALE);
  });

  it("renvoie une copie (les libellés internes ne sont pas modifiables)", () => {
    getLabels("fr").close = "piraté";
    expect(getLabels("fr").close).toBe("Fermer");
  });

  it("permet d'ajouter une langue partielle (repli sur l'anglais)", () => {
    registerLocale("es", { titleBrewing: "Tu café se está preparando" });
    expect(availableLocales()).toContain("es");
    expect(getLabels("es").titleBrewing).toBe("Tu café se está preparando");
    expect(getLabels("es").close).toBe("Close");
  });

  it("refuse un enregistrement invalide", () => {
    expect(() => registerLocale("", {})).toThrow(TypeError);
    expect(() => registerLocale("de", null)).toThrow(TypeError);
  });
});
