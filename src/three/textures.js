// Textures peintes au canvas 2D (aucune image à télécharger) : halo doux pour
// la vapeur, ombre de contact, surface de crème et de mousse saupoudrée de
// cacao. Sans canvas 2D (environnement de test), chaque fonction renvoie null
// et la scène se contente de couleurs unies.
import { CanvasTexture, SRGBColorSpace } from "three";
import { toCSS } from "./palette.js";

function canvas2d(size) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    return ctx ? { canvas, ctx } : null;
  } catch {
    return null;
  }
}

function texture(canvas) {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Pseudo-aléatoire déterministe : le même décor à chaque affichage. */
function random(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Tache blanche aux bords fondus (vapeur, lueur des voyants). */
export function softSpot() {
  const c = canvas2d(128);
  if (!c) return null;
  const g = c.ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255, 255, 255, 1)");
  g.addColorStop(0.35, "rgba(255, 255, 255, 0.55)");
  g.addColorStop(1, "rgba(255, 255, 255, 0)");
  c.ctx.fillStyle = g;
  c.ctx.fillRect(0, 0, 128, 128);
  return texture(c.canvas);
}

/** Ombre de contact douce sous la machine. */
export function contactShadow() {
  const c = canvas2d(128);
  if (!c) return null;
  const g = c.ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(0, 0, 0, 0.55)");
  g.addColorStop(0.55, "rgba(0, 0, 0, 0.28)");
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  c.ctx.fillStyle = g;
  c.ctx.fillRect(0, 0, 128, 128);
  return texture(c.canvas);
}

/**
 * Surface du café vue de dessus : crème « tigrée » (espresso, lungo) ou
 * mousse de lait (cappuccino). setCocoa(0…1) saupoudre le cacao sur la mousse.
 */
export function surfacePainter(kind, palette) {
  const size = 256;
  const c = canvas2d(size);
  if (!c) return null;
  const { ctx, canvas } = c;
  const tex = texture(canvas);
  const mid = size / 2;
  let cocoa = -1;

  function base() {
    const rand = random(kind === "foam" ? 7 : 3);
    const g = ctx.createRadialGradient(mid * 0.92, mid * 0.9, 0, mid, mid, mid);
    if (kind === "foam") {
      g.addColorStop(0, toCSS(palette.foam, 1));
      g.addColorStop(0.75, toCSS(palette.foam, 1));
      g.addColorStop(1, toCSS(palette.foamShade, 1));
    } else {
      g.addColorStop(0, toCSS(palette.cremaLight, 1));
      g.addColorStop(0.6, toCSS(palette.crema, 1));
      g.addColorStop(1, toCSS(palette.coffeeLight, 1));
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    // Texture fine : mouchetures de crème ou petites bulles de mousse
    for (let i = 0; i < 90; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * mid * 0.92;
      const x = mid + Math.cos(a) * d;
      const y = mid + Math.sin(a) * d;
      const r = 1.5 + rand() * (kind === "foam" ? 4 : 7);
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.5 + rand() * 0.5), a, 0, Math.PI * 2);
      if (kind === "foam") {
        ctx.strokeStyle = "rgba(160, 120, 80, 0.22)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else {
        ctx.fillStyle = rand() > 0.5 ? "rgba(255, 236, 205, 0.18)" : "rgba(90, 48, 22, 0.14)";
        ctx.fill();
      }
    }
  }

  function setCocoa(amount) {
    const a = Math.round(Math.max(0, Math.min(1, amount)) * 20) / 20;
    if (a === cocoa) return;
    cocoa = a;
    base();
    if (kind === "foam" && a > 0) {
      const rand = random(11);
      ctx.fillStyle = toCSS(palette.cocoa, 0.85 * a);
      for (let i = 0; i < 260; i++) {
        const ang = rand() * Math.PI * 2;
        const d = Math.pow(rand(), 0.75) * mid * 0.7;
        ctx.beginPath();
        ctx.arc(mid + Math.cos(ang) * d, mid + Math.sin(ang) * d, 0.8 + rand() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    tex.needsUpdate = true;
  }

  setCocoa(0);
  return { texture: tex, setCocoa };
}
