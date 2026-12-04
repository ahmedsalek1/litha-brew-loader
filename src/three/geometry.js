// Outils de géométrie : boîtes aux arêtes arrondies et profils de révolution.
import { BoxGeometry, Vector2, Vector3 } from "three";

/**
 * Boîte aux arêtes arrondies (rayon r), centrée sur l'origine.
 * Même principe que RoundedBoxGeometry de three.js (MIT) : une BoxGeometry
 * découpée en 2n+1 tranches dont les tranches extrêmes sont projetées sur les
 * arrondis. Les normales sont exactes : faces planes nettes, arrondis lisses
 * (indispensable pour les reflets d'une carrosserie laquée).
 */
export function roundedBox(w, h, d, r = 0.05, segments = 4) {
  const n = segments * 2 + 1;
  r = Math.min(r, w / 2, h / 2, d / 2);
  const geometry = new BoxGeometry(1, 1, 1, n, n, n);
  const pos = geometry.attributes.position.array;
  const nor = geometry.attributes.normal.array;
  const inner = new Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const half = 0.5 / n;
  const p = new Vector3();
  const v = new Vector3();
  for (let i = 0; i < pos.length; i += 3) {
    p.fromArray(pos, i);
    v.set(p.x - Math.sign(p.x) * half, p.y - Math.sign(p.y) * half, p.z - Math.sign(p.z) * half).normalize();
    pos[i] = inner.x * Math.sign(p.x) + v.x * r;
    pos[i + 1] = inner.y * Math.sign(p.y) + v.y * r;
    pos[i + 2] = inner.z * Math.sign(p.z) + v.z * r;
    nor[i] = v.x;
    nor[i + 1] = v.y;
    nor[i + 2] = v.z;
  }
  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.normal.needsUpdate = true;
  geometry.computeBoundingSphere();
  return geometry;
}

/** Rayon d'un profil [[rayon, hauteur], …] à la hauteur y (interpolation linéaire). */
export function radiusAt(profile, y) {
  if (y <= profile[0][1]) return profile[0][0];
  for (let i = 1; i < profile.length; i++) {
    const [r1, y1] = profile[i];
    const [r0, y0] = profile[i - 1];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1);
  }
  return profile.at(-1)[0];
}

/** [[x, y], …] → Vector2[] (pour LatheGeometry). */
export const toPoints = (list) => list.map(([x, y]) => new Vector2(x, y));
