// Verres 3D : profils tournés (LatheGeometry) en verre transmissif, avec des
// couches de liquide (café, crème, lait, mousse) découpées à la hauteur du
// remplissage par des plans de coupe. Le liquide reste toujours exactement
// dans la forme du verre, quel que soit le niveau.
import {
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Plane,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { radiusAt, toPoints } from "./geometry.js";
import { toColor } from "./palette.js";

/**
 * Profils [rayon, hauteur] du pied vers le bord (unité ≈ 10 cm).
 * inner : paroi intérieure depuis le fond ; fill : hauteur maximale du liquide ;
 * layers : [couleur, début, fin] en fraction de la hauteur de liquide.
 */
export const CUPS = {
  espresso: {
    outer: [[0.17, 0], [0.195, 0.012], [0.205, 0.05], [0.225, 0.3], [0.24, 0.5]],
    inner: [[0.15, 0.07], [0.175, 0.085], [0.2, 0.3], [0.214, 0.5]],
    fill: 0.43,
    layers: [["coffee", 0, 0.84], ["crema", 0.84, 1]],
    surface: "crema",
  },
  lungo: {
    outer: [[0.16, 0], [0.18, 0.012], [0.185, 0.06], [0.2, 0.45], [0.215, 0.8]],
    inner: [[0.135, 0.08], [0.16, 0.095], [0.177, 0.45], [0.192, 0.8]],
    fill: 0.7,
    layers: [["coffee", 0, 0.9], ["crema", 0.9, 1]],
    surface: "crema",
  },
  cappuccino: {
    outer: [[0.16, 0], [0.19, 0.015], [0.22, 0.06], [0.28, 0.18], [0.325, 0.33], [0.35, 0.47], [0.36, 0.56]],
    inner: [[0.13, 0.06], [0.17, 0.075], [0.25, 0.18], [0.3, 0.33], [0.326, 0.47], [0.335, 0.56]],
    fill: 0.5,
    layers: [["coffee", 0, 0.34], ["milk", 0.34, 0.74], ["foam", 0.74, 1]],
    surface: "foam",
    handle: { y: 0.31, radius: 0.115, tube: 0.026 },
  },
};

/** Profil fermé du verre : pied, paroi extérieure, bord arrondi, paroi intérieure, fond. */
function glassProfile({ outer, inner }) {
  const pts = [[0, 0], ...outer];
  const [ro, top] = outer.at(-1);
  const [ri] = inner.at(-1);
  const cx = (ro + ri) / 2;
  const rr = (ro - ri) / 2;
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    pts.push([cx + Math.cos(a) * rr, top + Math.sin(a) * rr * 0.8]);
  }
  for (let i = inner.length - 1; i >= 0; i--) pts.push(inner[i]);
  pts.push([0, inner[0][1]]);
  return toPoints(pts);
}

/** Volume plein du liquide (jusqu'au niveau maximal), un peu en retrait de la paroi. */
function liquidProfile({ inner, fill }) {
  const base = inner[0][1] + 0.003;
  const pts = [new Vector2(0, base)];
  for (const [r, y] of inner) if (y < fill) pts.push(new Vector2(r - 0.004, Math.max(y, base)));
  pts.push(new Vector2(radiusAt(inner, fill) - 0.004, fill), new Vector2(0, fill));
  return { points: pts, base };
}

/**
 * @param {string} drink
 * @param {object} palette  couleurs lues dans le CSS (palette.js)
 * @param {{ crema?: object, foam?: object }} painters  surfaces peintes (textures.js)
 */
export function createCup(drink, palette, painters = {}) {
  const spec = CUPS[drink] ?? CUPS.espresso;
  const group = new Group();
  group.name = `cup-${drink}`;

  const glassMaterial = new MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.035,
    transmission: 1,
    thickness: 0.08,
    ior: 1.5,
    specularIntensity: 1,
    envMapIntensity: 1.4,
    attenuationColor: new Color(1, 0.96, 0.9),
    attenuationDistance: 3,
  });
  const glass = new Mesh(new LatheGeometry(glassProfile(spec), 64), glassMaterial);
  glass.name = "glass";
  group.add(glass);

  if (spec.handle) {
    const { y, radius, tube } = spec.handle;
    const handle = new Mesh(new TorusGeometry(radius, tube, 14, 40, Math.PI), glassMaterial);
    handle.name = "handle";
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(radiusAt(spec.outer, y) - 0.01, y, 0);
    group.add(handle);
  }

  const { points, base } = liquidProfile(spec);
  const liquid = new LatheGeometry(points, 48);
  const layers = spec.layers.map(([key, from, to]) => {
    const lower = new Plane(new Vector3(0, 1, 0), 0);
    const upper = new Plane(new Vector3(0, -1, 0), 0);
    const material = new MeshStandardMaterial({
      color: toColor(palette[key]),
      roughness: key === "coffee" ? 0.2 : 0.55,
      clippingPlanes: [lower, upper],
      clipShadows: true,
      side: DoubleSide,
    });
    const mesh = new Mesh(liquid, material);
    mesh.name = `liquid-${key}`;
    mesh.castShadow = true;
    group.add(mesh);
    return { mesh, from, to, lower, upper };
  });

  // Surface vue de dessus (crème ou mousse), à la hauteur du liquide
  const painter = spec.surface === "foam" ? painters.foam : painters.crema;
  const surface = new Mesh(
    new CircleGeometry(1, 48),
    new MeshStandardMaterial({
      color: painter ? 0xffffff : toColor(palette[spec.surface === "foam" ? "foam" : "cremaLight"]),
      map: painter?.texture ?? null,
      roughness: spec.surface === "foam" ? 0.8 : 0.35,
    }),
  );
  surface.name = "surface";
  surface.rotation.x = -Math.PI / 2;
  surface.visible = false;
  group.add(surface);

  const up = new Vector3();
  const down = new Vector3();
  const point = new Vector3();
  let surfaceY = base;

  /** Niveau 0…1 → plans de coupe et surface. À appeler après avoir placé le verre. */
  function setLevel(level) {
    const h = Math.min(Math.max(level, 0), 1) * (spec.fill - base);
    surfaceY = base + h;
    group.updateWorldMatrix(true, false);
    up.set(0, 1, 0).transformDirection(group.matrixWorld);
    down.copy(up).negate();
    for (const l of layers) {
      l.lower.setFromNormalAndCoplanarPoint(up, group.localToWorld(point.set(0, base + l.from * h, 0)));
      l.upper.setFromNormalAndCoplanarPoint(down, group.localToWorld(point.set(0, base + l.to * h, 0)));
    }
    surface.visible = h > 0.004;
    const r = radiusAt(spec.inner, surfaceY) - 0.004;
    surface.scale.set(r, r, 1);
    surface.position.y = surfaceY + 0.0006;
  }

  setLevel(0);

  return {
    group,
    spec,
    setLevel,
    setCocoa: (amount) => painter?.setCocoa?.(amount),
    /** Hauteur (repère du verre) de la surface du liquide. */
    get surfaceY() {
      return surfaceY;
    },
    rimY: spec.outer.at(-1)[1],
    rimRadius: spec.outer.at(-1)[0],
  };
}
