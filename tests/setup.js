// jsdom n'implémente pas (ou partiellement) showModal()/close() : on les
// remplace toujours par une simulation déterministe, proche du comportement
// réel (attribut open + événement "close" asynchrone).
const proto = HTMLDialogElement.prototype;

proto.showModal = function showModal() {
  this.setAttribute("open", "");
};

proto.close = function close() {
  if (!this.hasAttribute("open")) return;
  this.removeAttribute("open");
  setTimeout(() => this.dispatchEvent(new Event("close")), 0);
};
