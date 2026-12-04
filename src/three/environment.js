// Éclairage d'ambiance : un petit studio photo (pièce chaude + boîtes à
// lumière), pré-filtré par PMREMGenerator. Ce sont ses reflets qui donnent
// leur réalisme au chrome, à la laque et au verre. Aucune image téléchargée.
import { BackSide, BoxGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene } from "three";

/** @returns {import("three").WebGLRenderTarget} target.texture → scene.environment */
export function createEnvironment(renderer) {
  const scene = new Scene();
  const box = new BoxGeometry(1, 1, 1);
  const plane = new PlaneGeometry(1, 1);
  const materials = [];
  const material = (color, side = DoubleSide) => {
    const m = new MeshBasicMaterial({ color, side });
    materials.push(m);
    return m;
  };

  const room = new Mesh(box, material(new Color(0.15, 0.12, 0.105), BackSide));
  room.scale.set(16, 11, 16);
  room.position.y = 3.5;
  scene.add(room);

  // Boîtes à lumière : [largeur, hauteur, intensité, position]
  const warm = new Color(1, 0.93, 0.84);
  const softboxes = [
    [6, 4, 7, [4.5, 6, 6.5]], // principale, devant à droite
    [2.4, 6, 2.6, [-7, 3, 2.5]], // appoint à gauche
    [9, 2.2, 3.4, [0, 8.5, -1]], // plafond
    [2.2, 5, 2.2, [6.5, 3, -5.5]], // contre-jour
  ];
  for (const [w, h, k, [x, y, z]] of softboxes) {
    const light = new Mesh(plane, material(warm.clone().multiplyScalar(k)));
    light.scale.set(w, h, 1);
    light.position.set(x, y, z);
    light.lookAt(0, 1.6, 0);
    scene.add(light);
  }
  // Sol chaud : léger rebond ambré sur le bas des objets
  const floor = new Mesh(plane, material(new Color(0.32, 0.2, 0.11)));
  floor.scale.set(16, 16, 1);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.8;
  scene.add(floor);

  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();
  box.dispose();
  plane.dispose();
  for (const m of materials) m.dispose();
  return target;
}
