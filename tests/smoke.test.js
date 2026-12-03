import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { VERSION } from "../src/index.js";

describe("initialisation du projet", () => {
  it("expose une version alignée sur package.json", () => {
    const pkg = JSON.parse(readFileSync(resolve(process.cwd(), "package.json"), "utf8"));
    expect(VERSION).toBe(pkg.version);
  });

  it("dispose d'un DOM simulé (jsdom)", () => {
    expect(typeof document.createElement).toBe("function");
  });
});
