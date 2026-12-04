// Effets 3D : double filet de café sous les buses, vapeur au-dessus du verre,
// gouttes et ondes à la surface. Chaque effet expose update(...) appelé à
// chaque image ; les intensités (flow, steam…) sont animées par Motion.
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
} from "three";
import { toColor } from "./palette.js";

/** Deux filets de café, des buses jusqu'à la surface du liquide. */
export function createStream(palette, xs, z) {
  const group = new Group();
  group.name = "stream";
  const geometry = new CylinderGeometry(1, 1, 1, 12, 1, true);
  geometry.translate(0, -0.5, 0); // haut du filet à l'origine (sortie de la buse)
  const color = toColor(palette.coffeeLight);
  const material = new MeshStandardMaterial({
    color,
    emissive: color.clone().multiplyScalar(0.25),
    roughness: 0.18,
  });
  const jets = xs.map((x) => {
    const jet = new Mesh(geometry, material);
    jet.position.set(x, 0, z);
    jet.castShadow = true;
    group.add(jet);
    return jet;
  });

  /** flow 0…1 : épaisseur du filet (0 = coupé). */
  function update(time, flow, fromY, toY, reduce) {
    const length = fromY - toY;
    jets.forEach((jet, i) => {
      jet.visible = flow > 0.02 && length > 0.002;
      if (!jet.visible) return;
      const wobble = reduce ? 1 : 1 + 0.14 * Math.sin(time * 31 + i * 1.9);
      const r = 0.0125 * flow * wobble;
      jet.position.y = fromY;
      jet.position.x = xs[i] + (reduce ? 0 : Math.sin(time * 19 + i) * 0.0012);
      jet.scale.set(r, length, r);
    });
  }
  return { group, update };
}

/** Panaches de vapeur (sprites aux bords fondus) qui montent en ondulant. */
export function createSteam(texture, count = 9) {
  const group = new Group();
  group.name = "steam";
  if (!texture) return { group, update() {} };
  const puffs = Array.from({ length: count }, (_, i) => {
    const sprite = new Sprite(
      new SpriteMaterial({ map: texture, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 }),
    );
    sprite.userData.offset = ((i * 7) % count) / count - 0.5;
    group.add(sprite);
    return sprite;
  });

  /** intensity 0…1 ; en mouvement réduit, les panaches restent immobiles. */
  function update(time, intensity, rimY, radius, reduce) {
    group.visible = intensity > 0.01;
    if (!group.visible) return;
    puffs.forEach((p, i) => {
      const phase = reduce ? (i + 0.5) / count : (time * 0.26 + i / count) % 1;
      const sway = Math.sin(phase * 5.5 + i * 1.3) * 0.06 * (0.3 + phase);
      p.position.set(p.userData.offset * radius * 1.1 + sway, rimY + 0.03 + phase * 0.62, 0);
      const s = 0.11 + phase * 0.34;
      p.scale.set(s, s, 1);
      p.material.opacity = intensity * Math.sin(Math.PI * phase) * (reduce ? 0.22 : 0.34);
    });
  }
  return { group, update };
}

/** Goutte qui tombe des buses et onde qu'elle crée à la surface. */
export function createDrip(palette, x, z) {
  const group = new Group();
  group.name = "drip";
  const drop = new Mesh(
    new SphereGeometry(1, 12, 10),
    new MeshStandardMaterial({ color: toColor(palette.coffeeLight), roughness: 0.15 }),
  );
  drop.scale.set(0.016, 0.022, 0.016);
  drop.position.set(x, 0, z);
  drop.visible = false;
  const ripple = new Mesh(
    new RingGeometry(0.82, 1, 40),
    new MeshBasicMaterial({
      color: toColor(palette.cremaLight).lerp(new Color(1, 1, 1), 0.3),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.set(x, 0, z);
  ripple.visible = false;
  group.add(drop, ripple);

  /** fall et wave vont de 0 à 1 ; 1 = goutte tombée / onde terminée (rien d'affiché). */
  function update(fall, wave, fromY, toY) {
    drop.visible = fall > 0 && fall < 1;
    if (drop.visible) drop.position.y = fromY + (toY - fromY) * fall;
    ripple.visible = wave > 0 && wave < 1;
    if (ripple.visible) {
      const s = 0.02 + wave * 0.13;
      ripple.scale.set(s, s, 1);
      ripple.position.y = toY + 0.002;
      ripple.material.opacity = 0.55 * (1 - wave);
    }
  }
  return { group, update };
}
