// Ouverture / fermeture du <dialog> et blocage du défilement de la page.
// Le verrou de défilement est compté : plusieurs loaders ouverts ne se
// marchent pas dessus et le style d'origine est restauré au dernier.

let scrollLocks = 0;
let savedOverflow = "";

export function lockScroll(doc) {
  if (scrollLocks === 0) {
    savedOverflow = doc.documentElement.style.overflow;
    doc.documentElement.style.overflow = "hidden";
  }
  scrollLocks += 1;
}

export function unlockScroll(doc) {
  if (scrollLocks === 0) return;
  scrollLocks -= 1;
  if (scrollLocks === 0) doc.documentElement.style.overflow = savedOverflow;
}

export function openDialog(dialog) {
  if (!dialog.open) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", ""); // navigateurs très anciens : pas de piège de focus natif
  }
  dialog.focus({ preventScroll: true });
}

export function closeDialog(dialog) {
  if (!dialog.open) return;
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
}
