// Doublure minimale de @angular/core pour les tests (Angular n'est pas installé).
export class DestroyRef {}
export const destroyCallbacks = [];
export function inject(token) {
  if (token !== DestroyRef) throw new Error("unexpected token");
  return { onDestroy: (fn) => destroyCallbacks.push(fn) };
}
