// Intégrations React, Vue et Angular (Angular : doublure de @angular/core).
import { describe, it, expect, afterEach, vi } from "vitest";
import { createElement, act } from "react";
import { createRoot } from "react-dom/client";
import { createApp, h, reactive, nextTick } from "vue";
import * as reactAdapter from "../src/adapters/react.js";
import * as vueAdapter from "../src/adapters/vue.js";
import { injectLithaLoader } from "../src/adapters/angular.js";
import { destroyCallbacks } from "./stubs/angular-core.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const dialogs = () => document.querySelectorAll("dialog.lcl");
const openDialogs = () => document.querySelectorAll("dialog.lcl[open]");

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("React", () => {
  it("<LithaLoader> suit open / progress / done et nettoie au démontage", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    const root = createRoot(container);
    const onComplete = vi.fn();
    const render = (props) =>
      act(() => root.render(createElement(reactAdapter.LithaLoader, { options: { locale: "fr" }, onComplete, ...props })));

    await render({ open: false });
    expect(openDialogs()).toHaveLength(0);

    await render({ open: true, progress: 40 });
    expect(openDialogs()).toHaveLength(1);
    expect(document.querySelector(".lcl-percent").textContent).toMatch(/40/);

    await render({ open: true, progress: 60, done: true });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(document.querySelector("dialog.lcl").classList.contains("is-ready")).toBe(true);

    await act(() => root.unmount());
    expect(dialogs()).toHaveLength(0);
  });

  it("useLithaLoader : contrôleur stable, loader créé à la demande puis détruit", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    const root = createRoot(container);
    let api;
    function Demo() {
      api = reactAdapter.useLithaLoader({ drink: "lungo", locale: "fr" });
      return null;
    }
    await act(() => root.render(createElement(Demo)));
    expect(dialogs()).toHaveLength(0); // rien avant le premier appel
    const first = api;
    await act(() => root.render(createElement(Demo)));
    expect(api).toBe(first); // stable entre deux rendus

    api.show().setProgress(50);
    expect(api.isVisible).toBe(true);
    expect(document.querySelector("dialog.lcl").dataset.drink).toBe("lungo");

    await act(() => root.unmount());
    expect(dialogs()).toHaveLength(0);
  });
});

describe("Vue", () => {
  it("<LithaLoader> réagit aux props et émet complete", async () => {
    const props = reactive({ open: false, progress: undefined, done: false });
    const onComplete = vi.fn();
    const app = createApp({
      render: () => h(vueAdapter.LithaLoader, { ...props, options: { locale: "fr" }, onComplete }),
    });
    app.mount(document.body.appendChild(document.createElement("div")));
    await nextTick();
    expect(openDialogs()).toHaveLength(0);

    props.open = true;
    props.progress = 30;
    await nextTick();
    expect(openDialogs()).toHaveLength(1);
    expect(document.querySelector(".lcl-percent").textContent).toMatch(/30/);

    props.done = true;
    await nextTick();
    expect(onComplete).toHaveBeenCalledTimes(1);

    app.unmount();
    expect(dialogs()).toHaveLength(0);
  });

  it("useLithaLoader : détruit au démontage", async () => {
    let api;
    const app = createApp({
      setup() {
        api = vueAdapter.useLithaLoader({ locale: "fr" });
        return () => null;
      },
    });
    app.mount(document.body.appendChild(document.createElement("div")));
    api.show();
    expect(openDialogs()).toHaveLength(1);
    app.unmount();
    expect(dialogs()).toHaveLength(0);
  });
});

describe("Angular", () => {
  it("injectLithaLoader : contrôleur lié au DestroyRef", () => {
    const api = injectLithaLoader({ drink: "cappuccino", locale: "fr" });
    expect(dialogs()).toHaveLength(0);
    api.show();
    expect(document.querySelector("dialog.lcl").dataset.drink).toBe("cappuccino");
    expect(destroyCallbacks).toHaveLength(1);
    destroyCallbacks.pop()(); // le composant Angular est détruit
    expect(dialogs()).toHaveLength(0);
    expect(api.state).toBe("idle");
  });
});
