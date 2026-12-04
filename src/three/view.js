// Vue 3D d'un loader : moteur WebGL, caméra, boucle d'animation et
// synchronisation avec l'état du loader (préparation, niveau, prêt).
// Les mouvements sont animés avec Motion (ressorts, fondus) ; la boucle de
// rendu passe par l'horloge de Motion (frame.render) pour dessiner chaque
// image juste après ses mises à jour.
import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Vector3, WebGLRenderer } from "three";
import { animate, cancelFrame, frame } from "motion";
import { buildScene, TRAY_TOP } from "./scene.js";
import { readPalette } from "./palette.js";
import { createEnvironment } from "./environment.js";

const BASE_YAW = -0.32; // pose de 3/4 : on voit la façade et le flanc droit
const FOV = 24;
const TARGET = new Vector3(0, 1.7, 0.25);
const ELEVATION = 0.15; // radians
const FIT = { height: 4.4, width: 3.9 }; // zone à cadrer (unités de la scène)

const instant = { duration: 0 };
const springs = {
  level: { type: "spring", stiffness: 42, damping: 12, restDelta: 0.0005 },
  follow: { type: "spring", stiffness: 520, damping: 46 }, // suit le glissement sans retard ni rebond (amorti critique)
  release: { type: "spring", stiffness: 120, damping: 11 }, // retour en place, avec un léger rebond
  intro: { type: "spring", stiffness: 48, damping: 12 },
  cup: { type: "spring", stiffness: 230, damping: 14 },
};

// Rotation au glissement : largeur de la toile parcourue → angle (radians),
// avec des butées douces (la résistance augmente à l'approche des limites).
// La limite de rotation est symétrique autour de la vue de face (±60°),
// pour que la façade reste toujours en partie visible.
const DRAG = { limit: 1.05, up: 0.3, down: 0.1, perWidth: 2.2, perHeight: 0.9 };
const REST = Object.freeze({ yaw: 0, pitch: 0 });
const soft = (v, max) => max * Math.tanh(v / max);
const unsoft = (v, max) => max * Math.atanh(Math.max(-0.999, Math.min(0.999, v / max)));
const softPitch = (v) => (v >= 0 ? soft(v, DRAG.up) : soft(v, DRAG.down));
const unsoftPitch = (v) => (v >= 0 ? unsoft(v, DRAG.up) : unsoft(v, DRAG.down));

/**
 * Crée la vue (lance une erreur si WebGL est indisponible).
 * @returns {Promise<{ resume(): void, pause(): void, dispose(): void }>}
 */
export async function createView({ loader, root, scene: host, level, options, onLost }) {
  const canvas = document.createElement("canvas");
  canvas.className = "lcl-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "default" });

  let world = null;
  let env = null;
  try {
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = options.shadows;
    renderer.shadowMap.type = PCFShadowMap;
    host.append(canvas);

    world = buildScene({
      palette: readPalette(root),
      drink: root.dataset.drink || "espresso",
      shadows: options.shadows,
      anisotropy: renderer.capabilities.getMaxAnisotropy?.() ?? 1,
    });
    env = createEnvironment(renderer);
    world.scene.environment = env.texture;
  } catch (error) {
    world?.dispose();
    env?.dispose();
    renderer.dispose();
    canvas.remove();
    throw error;
  }

  const camera = new PerspectiveCamera(FOV, 0.8, 0.5, 60);

  // ── État animé (écrit uniquement par Motion) ─────────────────────
  // fall / wave : 0 → 1 (1 = goutte tombée, onde terminée : rien d'affiché)
  const fx = { level: 0, flow: 0, steam: 0, led: 0, cocoa: 0, fall: 1, wave: 1 };
  const pose = { yaw: BASE_YAW, lift: 0 };
  const cupPose = { drop: 0, scale: 1 };
  const turn = { yaw: 0, pitch: 0 }; // rotation donnée par l'utilisateur
  const running = new Set();
  const play = (target, values, transition) => {
    const controls = animate(target, values, transition);
    running.add(controls);
    controls.finished?.then(() => running.delete(controls), () => running.delete(controls));
    return controls;
  };
  const stopAll = () => {
    for (const c of running) c.stop();
    running.clear();
  };

  let reduce = root.dataset.motion === "reduce";
  let lastState = null;
  let lastTarget = -1;
  let grab = null; // glissement en cours : { id, x, y, yaw, pitch }
  let turnTarget = REST;
  let lastTurn = REST;
  let draggable = false;
  let distance = 10;
  let dirty = true;
  let active = false;
  let disposed = false;
  let dripTimer = null;

  // ── Cadrage ───────────────────────────────────────────────────────
  function frameCamera(aspect) {
    const t = Math.tan(((FOV / 2) * Math.PI) / 180);
    distance = Math.max(FIT.height / 2 / t, FIT.width / 2 / (t * aspect));
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    placeCamera(ELEVATION + turn.pitch);
  }

  /** Caméra sur son orbite autour de la machine (le glissement vertical la fait monter). */
  function placeCamera(elevation) {
    camera.position.set(0, TARGET.y + Math.sin(elevation) * distance, TARGET.z + Math.cos(elevation) * distance);
    camera.lookAt(TARGET);
  }

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, options.maxPixelRatio));
    renderer.setSize(w, h, false);
    frameCamera(w / h);
    dirty = true;
  }
  resize();
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  observer?.observe(host);

  // ── Rotation au glissement : seulement bouton (ou doigt) maintenu ──
  // Le simple survol ne fait rien. Au relâchement, la machine revient en place.
  function setDraggable(on) {
    draggable = on;
    canvas.classList.toggle("is-draggable", on);
    if (!on) release();
  }
  function release() {
    if (!grab) return;
    const { id } = grab;
    grab = null;
    canvas.classList.remove("is-dragging");
    turnTarget = REST;
    if (canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  const onDown = (e) => {
    if (!draggable || grab || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault(); // ni sélection de texte ni glisser-déposer natif
    canvas.setPointerCapture?.(e.pointerId);
    // Repart de la position actuelle (la machine peut être en train de revenir).
    // yaw : angle absolu (pose de repos + rotation), avant la butée douce.
    grab = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: unsoft(BASE_YAW + turn.yaw, DRAG.limit),
      pitch: unsoftPitch(turn.pitch),
    };
    canvas.classList.add("is-dragging");
  };
  const onMove = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const r = canvas.getBoundingClientRect();
    turnTarget = {
      yaw: soft(grab.yaw + ((e.clientX - grab.x) / (r.width || 1)) * DRAG.perWidth, DRAG.limit) - BASE_YAW,
      pitch: softPitch(grab.pitch + ((e.clientY - grab.y) / (r.height || 1)) * DRAG.perHeight),
    };
  };
  const onUp = (e) => {
    if (grab && e.pointerId === grab.id) release();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("lostpointercapture", onUp);

  // ── Perte du contexte WebGL : retour au SVG ───────────────────────
  const onContextLost = (e) => {
    e.preventDefault();
    onLost?.(new Error("WebGL context lost"));
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  // ── Réactions à l'état du loader ──────────────────────────────────
  function intro() {
    if (reduce) {
      play(pose, { yaw: BASE_YAW, lift: 0 }, instant);
      play(cupPose, { drop: 0, scale: 1 }, instant);
      return;
    }
    play(pose, { yaw: [BASE_YAW - 0.55, BASE_YAW], lift: [-0.12, 0] }, springs.intro);
    play(cupPose, { drop: [0.3, 0], scale: [0.65, 1] }, { ...springs.cup, delay: 0.3 });
  }

  /** Quelques gouttes après l'arrêt du filet, avec une onde à la surface. */
  function drips(count = 2, delay = 0.55) {
    clearTimeout(dripTimer);
    if (reduce || count <= 0) return;
    dripTimer = setTimeout(() => {
      play(fx, { fall: [0, 1] }, { duration: 0.42, ease: "easeIn" }).finished?.then(() => {
        if (disposed || reduce) return;
        play(fx, { fall: 1, wave: [0, 1] }, { duration: 0.9, ease: "easeOut" });
        drips(count - 1, 1.1);
      });
    }, delay * 1000);
  }

  function syncState() {
    const state = loader.state;
    if (state === lastState) return;
    const previous = lastState;
    lastState = state;
    dirty = true;
    const t = (o) => (reduce ? instant : o);
    if (state === "brewing") {
      clearTimeout(dripTimer);
      play(fx, { flow: 1, steam: 0.2, led: 0, cocoa: 0, fall: 1, wave: 1 }, t({ duration: 0.45 }));
      if (previous !== "brewing") intro();
    } else if (state === "ready") {
      play(fx, { flow: 0 }, t({ duration: 0.3, ease: "easeIn" }));
      play(fx, { steam: 1 }, t({ duration: 1.4, delay: 0.25 }));
      play(fx, { led: [0, 1] }, t({ duration: 0.6 }));
      play(fx, { cocoa: 1 }, t({ duration: 0.9, delay: 0.35 }));
      drips();
    }
  }

  function syncLevel() {
    const target = Math.min(Math.max(level(), 0), 1);
    if (Math.abs(target - lastTarget) < 1e-4) return;
    // Niveau qui baisse franchement (reset) : nouveau verre, pas de « vidange »
    const jump = reduce || target < lastTarget - 0.05;
    lastTarget = target;
    dirty = true;
    play(fx, { level: target }, jump ? instant : springs.level);
  }

  function syncTurn() {
    const next = draggable ? turnTarget : REST;
    if (lastTurn && next.yaw === lastTurn.yaw && next.pitch === lastTurn.pitch) return;
    lastTurn = next;
    play(turn, { yaw: next.yaw, pitch: next.pitch }, reduce ? instant : grab ? springs.follow : springs.release);
  }

  function apply(time) {
    // Immobile hors glissement : pas de balancement automatique
    world.rig.rotation.y = pose.yaw + turn.yaw;
    world.rig.position.y = pose.lift;
    placeCamera(ELEVATION + turn.pitch);
    world.cup.group.position.y = TRAY_TOP + cupPose.drop;
    world.cup.group.scale.setScalar(cupPose.scale);
    world.update(fx, time, reduce);
    if (world.panel?.draw(fx.level, loader.state === "ready")) dirty = true;
  }

  // ── Boucle ────────────────────────────────────────────────────────
  const tick = ({ timestamp }) => {
    if (disposed) return;
    const nowReduce = root.dataset.motion === "reduce";
    if (nowReduce !== reduce) {
      reduce = nowReduce;
      stopAll();
      lastState = null; // ré-applique l'état sans animation
      lastTarget = -1;
      lastTurn = null;
      setDraggable(options.drag && !reduce);
    }
    syncState();
    syncLevel();
    syncTurn();
    apply(timestamp / 1000);
    // Mouvement réduit : on ne redessine que lorsque quelque chose change
    if (!reduce || dirty || running.size > 0) {
      renderer.render(world.scene, camera);
      dirty = false;
    }
  };

  // Préparation : compile les shaders hors du fil d'affichage si possible,
  // puis dessine une première image (le fondu d'apparition part de là).
  setDraggable(options.drag && !reduce);
  syncState();
  syncLevel();
  apply(0);
  if (renderer.extensions?.has?.("KHR_parallel_shader_compile")) {
    await renderer.compileAsync(world.scene, camera);
  } else {
    renderer.compile(world.scene, camera);
  }
  if (!disposed) renderer.render(world.scene, camera);

  return {
    canvas,
    resume() {
      if (active || disposed) return;
      active = true;
      lastState = null; // chaque nouvel affichage rejoue l'entrée
      turnTarget = REST; // et repart de la pose de face
      lastTurn = REST;
      play(turn, REST, instant);
      dirty = true;
      frame.render(tick, true);
    },
    pause() {
      if (!active) return;
      active = false;
      release();
      cancelFrame(tick);
      clearTimeout(dripTimer);
      stopAll();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      active = false;
      release();
      cancelFrame(tick);
      clearTimeout(dripTimer);
      stopAll();
      observer?.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("lostpointercapture", onUp);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      world.dispose();
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
    },
  };
}
