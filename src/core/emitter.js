// Émetteur d'événements minimal. Une erreur dans un écouteur est journalisée
// mais n'interrompt ni les autres écouteurs ni le loader.
export class Emitter {
  #handlers = new Map();

  on(type, fn) {
    if (typeof fn !== "function") {
      throw new TypeError(`[litha-brew-loader] on("${type}") expects a function.`);
    }
    if (!this.#handlers.has(type)) this.#handlers.set(type, new Set());
    this.#handlers.get(type).add(fn);
    return () => this.off(type, fn);
  }

  off(type, fn) {
    this.#handlers.get(type)?.delete(fn);
  }

  emit(type, detail) {
    for (const fn of [...(this.#handlers.get(type) ?? [])]) {
      try {
        fn(detail);
      } catch (error) {
        console.error(`[litha-brew-loader] Error in "${type}" listener:`, error);
      }
    }
  }

  clear() {
    this.#handlers.clear();
  }
}
