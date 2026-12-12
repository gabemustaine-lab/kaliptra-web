"use strict";
const byId = (id) => document.getElementById(id);
const form = byId("filters"), grid = byId("grid"), detail = byId("detail");
const { properties, location: place } = KALIPTRA;
const normalize = (str) => str.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const money = (price) => price === null ? "Precio a consultar" : "$" + new Intl.NumberFormat("es-MX").format(price) + " MXN";
const baths = (n) => Number.isInteger(n) ? `${n} baños` : `${Math.floor(n)} baños + ½`;
const photoURL = (n) => `assets/DSC${n}.webp`;
const element = (tag, className, content) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content !== undefined) el.textContent = content;
  return el;
};
const photoTrack = byId("photo-track");
const propertyButton = new Map();
const setPropertyURL = (id) => {
  if (!/^https?:$/.test(location.protocol)) return;
  const url = new URL(location.href);
  if (id) url.searchParams.set("propiedad", id);
  else url.searchParams.delete("propiedad");
  if (url.href !== location.href) history.replaceState(history.state, "", url);
};
let shown, current = 0, opener, trackWidth = 0;
function display() {
  const { query, operation, location, budget } = Object.fromEntries(new FormData(form));
  const words = normalize(query).trim().split(/\s+/);
  const hits = properties.filter(p => {
    const text = normalize(`${p.name} ${p.type} ${p.note} ${place}`);
    return words.every(word => text.includes(word)) &&
      (!operation || operation === "venta") && (!location || location === "intercity") &&
      (!budget || (p.price !== null && p.price <= Number(budget)));
  });
  propertyButton.clear();
  grid.replaceChildren(...hits.map(p => {
    const card = element("article", "card");
    const cover = element("div", "cover");
    const image = element("img"); image.src = photoURL(p.photos[0]); image.alt = `Fachada de ${p.name}`; image.loading = "lazy";
    cover.append(image, element("span","badge","En venta"),element("span","photo-total",`${p.photos.length} fotos`));
    const body = element("div","card-body");
    const facts = element("div","features");
    facts.append(element("span","", `${p.beds} rec.`),element("span","",baths(p.baths)),element("span","",`${p.area} m² ref.`));
    const heading = element("h3");
    const button = element("button", "card-open", p.name); button.type = "button";
    button.setAttribute("aria-label", `Abrir ficha de ${p.name}`);
    button.setAttribute("aria-haspopup", "dialog");
    propertyButton.set(p.id, button);
    button.addEventListener("click", () => open(p, button));
    heading.append(button);
    body.append(element("p","location",place),heading,element("p","price",money(p.price)),facts);
    card.append(cover,body); return card;
  }));
  byId("count").textContent = hits.length === 1 ? "1 propiedad encontrada" : `${hits.length} propiedades encontradas`;
  byId("empty").hidden = hits.length !== 0;
  document.querySelectorAll("[data-mode]").forEach(link => {
    if (link.dataset.mode === operation) link.setAttribute("aria-current","true");
    else link.removeAttribute("aria-current");
  });
}
function updatePhoto(index) {
  current = index;
  byId("photo-count").textContent = `Foto ${current + 1} de ${shown.photos.length}`;
  [...byId("thumbs").children].forEach((thumb, i) => thumb.setAttribute("aria-pressed", String(i === current)));
}
function setPhoto(index) {
  const count = shown.photos.length;
  const next = (index + count) % count;
  photoTrack.scrollLeft = next * photoTrack.clientWidth;
  updatePhoto(next);
}
// Keep the existing photo counter and thumbnails in sync with touch scrolling.
photoTrack.addEventListener("scroll", () => {
  const width = photoTrack.clientWidth;
  if (!width || !detail.open) return;
  const index = Math.max(0, Math.min(shown.photos.length - 1, Math.round(photoTrack.scrollLeft / width)));
  if (index !== current) updatePhoto(index);
}, { passive: true });
new ResizeObserver(() => {
  const width = photoTrack.clientWidth;
  if (detail.open && width && width !== trackWidth) setPhoto(current);
  trackWidth = width;
}).observe(photoTrack);
function open(p, button) {
  shown = p; opener = button;
  setPropertyURL(p.id);
  byId("share-status").textContent = "";
  byId("detail-title").textContent = p.name; byId("detail-location").textContent = place;
  byId("detail-price").textContent = money(p.price); byId("description").textContent = p.note;
  byId("facts").replaceChildren(...[["Tipo",p.type],["Superficie",`${p.area} m² de referencia`],["Recámaras",p.beds],["Baños",baths(p.baths)]].map(([key,value]) => {
    const group = element("div"); group.append(element("dt","",key),element("dd","",value));return group;
  }));
  photoTrack.replaceChildren(...p.photos.map((n, index) => {
    const img = element("img");
    img.src = photoURL(n);
    img.alt = index === 0 ? `Fachada de ${p.name}` : `Interior de ${p.name}, foto ${index + 1}`;
    img.loading = index === 0 ? "eager" : "lazy";
    img.draggable = false;
    return img;
  }));
  byId("thumbs").replaceChildren(...p.photos.map((n,index) => {
    const thumb = element("button"); thumb.type="button";
    thumb.setAttribute("aria-label",`Ver foto ${index + 1}`);
    const img = element("img");img.src=photoURL(n);img.alt=""; thumb.append(img);
    thumb.addEventListener("click", () => setPhoto(index));return thumb;
  }));
  detail.dispatchEvent(new CustomEvent("kaliptra:property", { detail: p }));
  detail.showModal();
  detail.scrollTop = 0;
  setPhoto(0);
}
form.addEventListener("input", display);
form.addEventListener("submit", (event) => event.preventDefault());
document.querySelectorAll("[data-mode]").forEach(link => link.addEventListener("click",() => {
  form.reset(); byId("operation").value = link.dataset.mode; display();
}));
byId("reset").addEventListener("click",() => {form.reset();display();});
byId("prev").addEventListener("click",() => setPhoto(current-1));
byId("next").addEventListener("click",() => setPhoto(current+1));
byId("close").addEventListener("click",() => detail.close());
detail.addEventListener("close", () => {
  setPropertyURL(null);
  opener?.focus();
});
byId("share-property").addEventListener("click", async () => {
  const id = shown.id;
  try {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set("propiedad", id);
    await navigator.clipboard.writeText(url.href);
    if (detail.open && shown.id === id) byId("share-status").textContent = "Enlace copiado.";
  } catch {
    if (detail.open && shown.id === id) byId("share-status").textContent = "Copia el enlace de la barra de direcciones.";
  }
});
detail.addEventListener("keydown",(ev) => {
  if (ev.target.closest("#property-contact")) return;
  if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
    ev.preventDefault();setPhoto(current + (ev.key === "ArrowRight" ? 1 : -1));
  }
});
display();
const linkedProperty = properties.find(p => p.id === new URL(location.href).searchParams.get("propiedad"));
if (linkedProperty) {
  document.addEventListener("DOMContentLoaded", () => open(linkedProperty, propertyButton.get(linkedProperty.id)), { once: true });
}
