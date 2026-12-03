// Machine à états : garantit qu'aucune séquence d'appels ne laisse le loader
// dans un état incohérent.
//
//   idle ──show──▶ brewing ──complete──▶ ready
//                    │  ▲                  │
//                  hide reset            hide / reset
//                    ▼  │                  ▼
//                   hidden ◀───────────────┘   (show → brewing, reset → idle)
//   tout état ──destroy──▶ destroyed (définitif)

export const STATES = Object.freeze({
  IDLE: "idle",
  BREWING: "brewing",
  READY: "ready",
  HIDDEN: "hidden",
  DESTROYED: "destroyed",
});

const TRANSITIONS = {
  idle: ["brewing", "destroyed"],
  brewing: ["brewing", "ready", "hidden", "destroyed"],
  ready: ["brewing", "hidden", "destroyed"],
  hidden: ["brewing", "idle", "destroyed"],
  destroyed: [],
};

export class StateMachine {
  #state = STATES.IDLE;

  get value() {
    return this.#state;
  }

  can(next) {
    return TRANSITIONS[this.#state].includes(next);
  }

  to(next) {
    if (!this.can(next)) {
      throw new Error(`[litha-brew-loader] Invalid state transition: ${this.#state} → ${next}.`);
    }
    this.#state = next;
  }
}
