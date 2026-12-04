// Panneau de commande de la machine 3D : le même dessin que le SVG (touches,
// écran, mot « LITHA »), peint sur un canvas utilisé comme texture. L'écran
// suit la préparation (barre de progression, puis coche quand c'est prêt).
// Le dessin se fait dans le repère du SVG (panneau : x 45→195, y 18→94).
import { CanvasTexture, SRGBColorSpace } from "three";
import { PANEL_TILES, SCREEN_CUP, SCREEN_CHECK, NAV, tileGlyph } from "../ui/svg/machine.js";
import { toCSS } from "./palette.js";

export const PANEL_BOX = Object.freeze({ x: 45, y: 18, w: 150, h: 76 });

const FONT = "600 5.2px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export function createPanel(palette, drink, anisotropy = 1) {
  if (typeof Path2D === "undefined") return null;
  const W = 1024;
  const H = Math.round((W * PANEL_BOX.h) / PANEL_BOX.w);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  let ctx = null;
  try {
    ctx = canvas.getContext("2d", { willReadFrequently: true });
  } catch {
    /* pas de canvas 2D */
  }
  if (!ctx) return null;

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  const s = W / PANEL_BOX.w;
  const C = (key, alpha) => toCSS(palette[key], alpha);
  const paths = new Map();
  const path = (d) => {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  };
  let drawn = "";

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Texte espacé centré (letter-spacing du SVG, sans dépendre du navigateur). */
  function spaced(text, cx, y, spacing) {
    const chars = [...text];
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    let x = cx - (widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1)) / 2;
    chars.forEach((ch, i) => {
      ctx.fillText(ch, x, y);
      x += widths[i] + spacing;
    });
  }

  /** Redessine si nécessaire. @returns {boolean} true si la texture a changé */
  function draw(level, ready) {
    const key = `${ready ? 1 : 0}:${Math.round(Math.min(Math.max(level, 0), 1) * 64)}`;
    if (key === drawn) return false;
    drawn = key;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(s, 0, 0, s, -PANEL_BOX.x * s, -PANEL_BOX.y * s);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Verre noir
    const bg = ctx.createLinearGradient(0, PANEL_BOX.y, 0, PANEL_BOX.y + PANEL_BOX.h);
    bg.addColorStop(0, C("panel", 1));
    bg.addColorStop(1, C("panelDeep", 1));
    ctx.fillStyle = bg;
    ctx.fillRect(PANEL_BOX.x, PANEL_BOX.y, PANEL_BOX.w, PANEL_BOX.h);

    // Mot « LITHA »
    ctx.font = FONT;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C("brand", 0.92);
    spaced("LITHA", 120, 28, 2.4);

    // Touches boisson : celle en préparation est cerclée d'ambre
    for (const [x, y, kind, d] of PANEL_TILES) {
      const on = Boolean(d) && d === drink;
      roundRect(x, y, 11, 11, 2);
      ctx.fillStyle = on ? C("panelEdge") : C("tile");
      ctx.fill();
      ctx.lineWidth = on ? 1 : 0.6;
      ctx.strokeStyle = on ? C("brand", 1) : C("tileEdge");
      ctx.stroke();
      const g = tileGlyph(x, y, kind);
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = C("glyph");
      ctx.stroke(path(g.cup));
      ctx.fillStyle = kind === "milk" ? C("cremaLight", 1) : C("coffeeLight", 1);
      ctx.fill(path(g.coffee));
      roundRect(x + 1, y + 13, 9, 1.2, 0.6);
      ctx.fillStyle = C("brand", 0.75);
      ctx.fill();
    }

    // Écran : lueur, cadre, contenu
    ctx.save();
    ctx.shadowColor = C("accent", 0.6);
    ctx.shadowBlur = 5 * s;
    roundRect(96.5, 32.5, 47, 29, 3.5);
    ctx.fillStyle = C("panelDeep", 1);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = C("panelEdge");
    ctx.stroke();

    ctx.save();
    roundRect(98, 34, 44, 26, 2.5);
    ctx.clip();
    const sg = ctx.createLinearGradient(0, 34, 0, 60);
    sg.addColorStop(0, C("screenHi", 1));
    sg.addColorStop(1, C("screen", 1));
    ctx.fillStyle = sg;
    ctx.fillRect(98, 34, 44, 26);
    ctx.strokeStyle = C("screenInk", 1);
    if (ready) {
      ctx.lineWidth = 1.8;
      ctx.stroke(path(SCREEN_CHECK));
    } else {
      ctx.lineWidth = 1.3;
      for (const d of SCREEN_CUP) ctx.stroke(path(d));
    }
    roundRect(104, 54, 32, 2.4, 1.2);
    ctx.fillStyle = C("screenInk", 0.3);
    ctx.fill();
    const bar = 32 * Math.min(Math.max(level, 0), 1);
    if (bar > 0.3) {
      roundRect(104, 54, Math.max(bar, 2.4), 2.4, 1.2);
      ctx.fillStyle = C("screenAccent", 1);
      ctx.fill();
    }
    ctx.restore();

    // Flèches de navigation et voyant marche (le voyant « prêt » est un objet 3D)
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = C("brand", 0.85);
    for (const d of NAV) ctx.stroke(path(d));
    ctx.fillStyle = C("ledPower", 1);
    ctx.beginPath();
    ctx.arc(58, 85, 2.4, 0, Math.PI * 2);
    ctx.fill();

    texture.needsUpdate = true;
    return true;
  }

  return { texture, draw, dispose: () => texture.dispose() };
}
