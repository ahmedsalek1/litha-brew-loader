// Ambiance sonore facultative (option sound), désactivée par défaut.
// Tout est synthétisé avec Web Audio : aucun fichier audio à télécharger.
//  - écoulement : bruit brun filtré, légèrement modulé (gargouillis) + ronron de pompe
//  - prêt : petit carillon à deux notes
// Sans Web Audio (ancien navigateur, tests), chaque méthode est sans effet.
// Le contexte audio n'est créé qu'au premier son, après le geste de
// l'utilisateur qui a ouvert le loader (politique d'autoplay des navigateurs).

const FADE = 0.35; // s

export class SoundEngine {
  #volume;
  #muted = false;
  #ctx = null;
  #master = null;
  #pour = null; // { nodes, gain }
  #onVisibility = null;

  /** @param {number} volume 0-1 */
  constructor(volume) {
    this.#volume = volume;
  }

  get muted() {
    return this.#muted;
  }

  setMuted(muted) {
    this.#muted = muted;
    if (this.#master && this.#ctx) {
      this.#master.gain.setTargetAtTime(muted ? 0 : this.#volume, this.#ctx.currentTime, 0.05);
    }
  }

  /** Démarre la boucle d'écoulement (sans effet si elle tourne déjà). */
  startPour() {
    const ctx = this.#context();
    if (!ctx || this.#pour) return;
    const t = ctx.currentTime;

    // Bruit brun (graves doux, comme un liquide qui coule)
    const seconds = 2;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 850;

    // Gargouillis : le volume du bruit oscille doucement
    const wobble = ctx.createGain();
    wobble.gain.value = 0.7;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 4.5;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.25;
    lfo.connect(lfoDepth).connect(wobble.gain);

    // Ronron de pompe, très bas
    const hum = ctx.createOscillator();
    hum.type = "sine";
    hum.frequency.value = 58;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.18;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.5, t + FADE);

    noise.connect(filter).connect(wobble).connect(gain);
    hum.connect(humGain).connect(gain);
    gain.connect(this.#master);

    const sources = [noise, lfo, hum];
    for (const s of sources) s.start(t);
    this.#pour = { sources, gain };
  }

  /** Arrête la boucle d'écoulement en fondu. */
  stopPour() {
    const pour = this.#pour;
    if (!pour || !this.#ctx) return;
    this.#pour = null;
    const t = this.#ctx.currentTime;
    pour.gain.gain.cancelScheduledValues(t);
    pour.gain.gain.setValueAtTime(pour.gain.gain.value, t);
    pour.gain.gain.linearRampToValueAtTime(0, t + FADE);
    for (const s of pour.sources) s.stop(t + FADE + 0.05);
  }

  /** Carillon « café prêt ». */
  ding() {
    const ctx = this.#context();
    if (!ctx) return;
    const t = ctx.currentTime;
    [
      [1318.5, 0],
      [1975.5, 0.12],
    ].forEach(([freq, delay]) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t + delay);
      g.gain.linearRampToValueAtTime(0.35, t + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 1.2);
      osc.connect(g).connect(this.#master);
      osc.start(t + delay);
      osc.stop(t + delay + 1.25);
    });
  }

  /** Libère le contexte audio (définitif). */
  destroy() {
    this.stopPour();
    if (this.#onVisibility) document.removeEventListener("visibilitychange", this.#onVisibility);
    this.#onVisibility = null;
    this.#ctx?.close?.().catch?.(() => {});
    this.#ctx = null;
    this.#master = null;
  }

  #context() {
    if (this.#ctx) {
      if (this.#ctx.state === "suspended" && !document.hidden) this.#ctx.resume?.().catch?.(() => {});
      return this.#ctx;
    }
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (typeof AC !== "function") return null;
    try {
      this.#ctx = new AC();
    } catch {
      return null;
    }
    this.#master = this.#ctx.createGain();
    this.#master.gain.value = this.#muted ? 0 : this.#volume;
    this.#master.connect(this.#ctx.destination);
    // Onglet caché : on suspend le son (et donc le travail audio).
    this.#onVisibility = () => {
      if (!this.#ctx) return;
      if (document.hidden) this.#ctx.suspend?.().catch?.(() => {});
      else this.#ctx.resume?.().catch?.(() => {});
    };
    document.addEventListener("visibilitychange", this.#onVisibility);
    this.#ctx.resume?.().catch?.(() => {});
    return this.#ctx;
  }
}
