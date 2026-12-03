// Préfixe unique par instance : évite les collisions d'id (ARIA, dégradés et
// clipPath SVG) quand plusieurs loaders coexistent dans la même page.
let counter = 0;

export function uid() {
  counter += 1;
  return `lcl-${counter.toString(36)}`;
}
