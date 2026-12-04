// Scène 3D : la machine espresso automatique Litha (même dessin que le SVG :
// couvercles, panneau de verre noir avec écran, bandeau chromé, tête de
// distribution à deux buses, buse vapeur, niche éclairée, bac d'égouttage),
// le verre de la boisson, les effets, les lumières et les ombres.
// Unité ≈ 10 cm ; sol en y = 0 ; la façade regarde +z.
import {
  AdditiveBlending,
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Scene,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
} from "three";
import { roundedBox } from "./geometry.js";
import { toColor } from "./palette.js";
import { createPanel, PANEL_BOX } from "./panel.js";
import { createCup } from "./cups.js";
import { createStream, createSteam, createDrip } from "./effects.js";
import { softSpot, contactShadow, surfacePainter } from "./textures.js";

// Gabarit de la machine
const W = 2.4; // largeur
const D = 2.7; // profondeur
const FRONT = D / 2; // z de la façade
const PLINTH = 0.2; // hauteur du socle
const TOP = 3.36; // haut de la carrosserie
const NICHE = { x: 0.78, top: 2.0, depth: 1.05 }; // demi-largeur, plafond, profondeur
const LEG = W / 2 - NICHE.x; // largeur des montants de part et d'autre de la niche
export const TRAY_TOP = 0.46; // dessus de la grille : pied du verre
export const CUP_Z = FRONT - 0.45;
export const NOZZLE_TIP = 1.38; // bas des buses
const NOZZLE_X = 0.055;
const PANEL = { w: 2.1, cy: 2.68 }; // panneau de verre (proportions du SVG)
PANEL.h = (PANEL.w * PANEL_BOX.h) / PANEL_BOX.w;

/** Repère du SVG (x 0→240, y 0→300) → position sur le panneau 3D. */
function panelPoint(x, y) {
  const cx = PANEL_BOX.x + PANEL_BOX.w / 2;
  const cy = PANEL_BOX.y + PANEL_BOX.h / 2;
  return [((x - cx) / PANEL_BOX.w) * PANEL.w, PANEL.cy - ((y - cy) / PANEL_BOX.h) * PANEL.h];
}

/**
 * @param {object} o
 * @param {object} o.palette  couleurs (palette.js)
 * @param {string} o.drink
 * @param {boolean} [o.shadows]
 * @param {number} [o.anisotropy]
 */
export function buildScene({ palette, drink, shadows = true, anisotropy = 1 }) {
  const scene = new Scene();
  const rig = new Group(); // la machine et son verre (pivote quand on la fait glisser)
  rig.name = "rig";
  scene.add(rig);

  // ── Matériaux ─────────────────────────────────────────────────────
  const metal = toColor(palette.chrome);
  const mats = {
    // Laque : la couleur de la machine (personnalisable), vernis brillant
    paint: new MeshPhysicalMaterial({
      color: toColor(palette.machine),
      metalness: 0.15,
      roughness: 0.4,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
    }),
    chrome: new MeshStandardMaterial({ color: metal.clone().lerp(new Color(1, 1, 1), 0.25), metalness: 1, roughness: 0.13 }),
    steel: new MeshStandardMaterial({ color: metal, metalness: 1, roughness: 0.34 }),
    plastic: new MeshStandardMaterial({ color: toColor(palette.handle), metalness: 0.05, roughness: 0.5 }),
    niche: new MeshStandardMaterial({ color: toColor(palette.bay), metalness: 0, roughness: 0.75 }),
    brand: new MeshBasicMaterial({ color: toColor(palette.brand) }),
    light: new MeshBasicMaterial({ color: toColor(palette.ledReady).lerp(new Color(1, 1, 1), 0.55) }),
  };

  const meshes = [];
  const add = (geometry, material, [x, y, z] = [0, 0, 0], name, parent = rig) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    if (name) mesh.name = name;
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  // ── Carrosserie ───────────────────────────────────────────────────
  add(roundedBox(W + 0.06, PLINTH, D + 0.08, 0.07), mats.paint, [0, PLINTH / 2, 0], "plinth");
  add(roundedBox(W, TOP - NICHE.top, D, 0.13), mats.paint, [0, (TOP + NICHE.top) / 2, 0], "body");
  const legH = NICHE.top - PLINTH + 0.1;
  for (const side of [-1, 1]) {
    add(roundedBox(LEG, legH, D, 0.13), mats.paint, [side * (NICHE.x + LEG / 2), PLINTH + legH / 2, 0], "leg");
  }
  // Fond de la niche, sombre (la lumière de la niche éclaire le verre)
  const backD = D - NICHE.depth;
  add(roundedBox(2 * NICHE.x + 0.1, legH, backD, 0.04), mats.niche, [0, PLINTH + legH / 2, FRONT - NICHE.depth - backD / 2]);

  // Couvercles (réservoir à grains, réservoir d'eau) et bandeau chromé
  for (const side of [-1, 1]) {
    add(roundedBox(1.12, 0.06, D - 0.24, 0.025), mats.steel, [side * 0.585, TOP + 0.02, -0.04], "lid");
  }
  add(roundedBox(W - 0.06, 0.07, 0.07, 0.03), mats.chrome, [0, NICHE.top + 0.075, FRONT - 0.005], "band");
  add(new BoxGeometry(W - 0.5, 0.012, 0.012), mats.brand, [0, NICHE.top + 0.128, FRONT + 0.001], "brand-line");

  // ── Panneau de commande (verre noir + écran) ──────────────────────
  const panelPainter = createPanel(palette, drink, anisotropy);
  const panelMat = new MeshPhysicalMaterial({
    color: panelPainter ? 0xffffff : toColor(palette.panel),
    map: panelPainter?.texture ?? null,
    emissive: panelPainter ? 0xffffff : 0x000000,
    emissiveMap: panelPainter?.texture ?? null,
    emissiveIntensity: 0.5,
    roughness: 0.32,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  const panel = add(new PlaneGeometry(PANEL.w, PANEL.h), panelMat, [0, PANEL.cy, FRONT + 0.004], "panel");
  const bezel = add(new PlaneGeometry(PANEL.w + 0.05, PANEL.h + 0.05), mats.plastic, [0, PANEL.cy, FRONT + 0.0015], "bezel");
  panel.castShadow = bezel.castShadow = false;

  // Voyant « prêt » : objet à part pour pouvoir l'allumer en douceur
  const [ledX, ledY] = panelPoint(182, 85);
  const ledOff = toColor(palette.ledOff);
  const ledOn = toColor(palette.ledReady);
  const led = add(new CircleGeometry(0.034, 24), new MeshBasicMaterial({ color: ledOff.clone() }), [ledX, ledY, FRONT + 0.006], "led-ready");
  led.castShadow = false;
  const spot = softSpot();
  const ledGlow = new Sprite(
    new SpriteMaterial({ map: spot, color: ledOn, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }),
  );
  ledGlow.position.set(ledX, ledY, FRONT + 0.02);
  ledGlow.scale.set(0.2, 0.2, 1);
  if (spot) rig.add(ledGlow);

  // ── Tête de distribution (deux buses) ─────────────────────────────
  add(roundedBox(0.66, 0.44, 0.72, 0.1), mats.plastic, [0, NICHE.top - 0.2, FRONT - 0.37], "outlet");
  add(roundedBox(0.52, 0.028, 0.03, 0.012), mats.chrome, [0, NICHE.top - 0.09, FRONT - 0.01]);
  add(roundedBox(0.36, 0.16, 0.42, 0.06), mats.plastic, [0, NICHE.top - 0.47, CUP_Z]);
  const nozzle = new CylinderGeometry(0.028, 0.034, 0.08, 20);
  for (const x of [-NOZZLE_X, NOZZLE_X]) add(nozzle, mats.chrome, [x, NOZZLE_TIP + 0.04, CUP_Z], "nozzle");

  // ── Buse vapeur (montant gauche) ──────────────────────────────────
  const wandX = -(NICHE.x + LEG / 2);
  const mount = add(new CylinderGeometry(0.045, 0.045, 0.16, 20), mats.chrome, [wandX, 1.93, FRONT + 0.06]);
  mount.rotation.x = Math.PI / 2;
  add(new CylinderGeometry(0.066, 0.06, 0.26, 24), mats.plastic, [wandX, 1.8, FRONT + 0.14], "wand-grip");
  const wandPath = new CatmullRomCurve3([
    new Vector3(wandX, 1.68, FRONT + 0.14),
    new Vector3(wandX, 1.36, FRONT + 0.15),
    new Vector3(wandX + 0.01, 1.02, FRONT + 0.2),
  ]);
  add(new TubeGeometry(wandPath, 40, 0.024, 12), mats.chrome, [0, 0, 0], "wand");
  add(new CylinderGeometry(0.03, 0.022, 0.07, 16), mats.chrome, [wandX + 0.01, 0.99, FRONT + 0.205]);

  // ── Éclairage de la niche (bandeaux LED de part et d'autre de la tête) ─
  for (const side of [-1, 1]) {
    const strip = add(new BoxGeometry(0.34, 0.012, 0.03), mats.light, [side * 0.56, NICHE.top - 0.008, FRONT - 0.18]);
    strip.castShadow = false;
  }
  const nicheLight = new PointLight(toColor(palette.ledReady).lerp(new Color(1, 1, 1), 0.4), 0.55, 2.4, 1.6);
  nicheLight.position.set(0, NICHE.top - 0.06, FRONT - 0.15);
  rig.add(nicheLight);

  // ── Bac d'égouttage : tiroir, grille inox, lèvre chromée ──────────
  add(roundedBox(2.28, 0.2, 1.36, 0.06), mats.plastic, [0, PLINTH + 0.1, FRONT - 0.38], "tray");
  add(roundedBox(2.12, 0.03, 1.2, 0.015), mats.niche, [0, 0.415, FRONT - 0.38]);
  const bars = 21;
  const grille = new InstancedMesh(new BoxGeometry(0.048, 0.03, 1.12), mats.steel, bars);
  grille.name = "grille";
  const m = new Matrix4();
  for (let i = 0; i < bars; i++) grille.setMatrixAt(i, m.makeTranslation(-0.95 + i * 0.095, TRAY_TOP - 0.015, FRONT - 0.38));
  grille.receiveShadow = shadows;
  rig.add(grille);
  meshes.push(grille);
  add(roundedBox(2.2, 0.05, 0.04, 0.02), mats.chrome, [0, PLINTH + 0.16, FRONT + 0.3], "tray-lip");

  // ── Verre, filets, vapeur, gouttes ────────────────────────────────
  const painters = { crema: surfacePainter("crema", palette), foam: surfacePainter("foam", palette) };
  const cup = createCup(drink, palette, painters);
  cup.group.position.set(0, TRAY_TOP, CUP_Z);
  cup.group.rotation.y = -0.45; // anse (cappuccino) vue de profil, à droite
  rig.add(cup.group);
  const stream = createStream(palette, [-NOZZLE_X, NOZZLE_X], CUP_Z);
  rig.add(stream.group);
  const steam = createSteam(spot);
  steam.group.position.set(0, TRAY_TOP, CUP_Z + 0.05);
  rig.add(steam.group);
  const drip = createDrip(palette, NOZZLE_X * 0.5, CUP_Z);
  rig.add(drip.group);

  // ── Lumières et ombres ────────────────────────────────────────────
  scene.add(new HemisphereLight(new Color(1, 0.96, 0.9), new Color(0.32, 0.22, 0.15), 0.45));
  const key = new DirectionalLight(new Color(1, 0.95, 0.88), 2.1);
  key.position.set(4.5, 7.5, 6.5);
  key.target.position.set(0, 1.3, 0.3);
  scene.add(key, key.target);
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3.2, bottom: -2.6, near: 2, far: 20 });
    key.shadow.radius = 5;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.015;
  }
  const rim = new DirectionalLight(new Color(1, 0.86, 0.68), 1.1);
  rim.position.set(-5, 4, -4);
  scene.add(rim);

  // Ombre de contact douce sous la machine (le fond de la carte reste visible ;
  // les ombres portées ne s'appliquent qu'à la machine et au verre)
  const contact = contactShadow();
  if (contact) {
    const blob = new Mesh(
      new PlaneGeometry(W + 1.4, D + 1.2),
      new MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.002;
    rig.add(blob);
  }

  /**
   * Met la scène à jour pour une image.
   * @param {object} s  état animé : level, flow, steam, led, cocoa, fall, wave
   */
  function update(s, time, reduce) {
    rig.updateMatrixWorld(true);
    cup.setLevel(s.level);
    cup.setCocoa(s.cocoa);
    const surface = cup.group.position.y + cup.surfaceY * cup.group.scale.y;
    stream.update(time, s.flow, NOZZLE_TIP, surface, reduce);
    steam.update(time, s.steam, cup.rimY, cup.rimRadius, reduce);
    drip.update(s.fall, s.wave, NOZZLE_TIP, surface);
    led.material.color.copy(ledOff).lerp(ledOn, s.led);
    ledGlow.material.opacity = 0.85 * s.led;
  }

  function dispose() {
    const seen = new Set();
    scene.traverse((o) => {
      for (const res of [o.geometry, ...(Array.isArray(o.material) ? o.material : [o.material])]) {
        if (!res || seen.has(res)) continue;
        seen.add(res);
        for (const v of Object.values(res)) if (v?.isTexture) v.dispose();
        res.dispose?.();
      }
    });
    panelPainter?.dispose();
    spot?.dispose();
    contact?.dispose();
  }

  return { scene, rig, cup, panel: panelPainter, update, dispose, meshes, materials: mats };
}
