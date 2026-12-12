"use strict";
(() => {
  const dialog = document.getElementById("detail");
  const section = document.getElementById("property-contact");
  const form = document.getElementById("contact-form");
  const property = document.getElementById("contact-property");
  const button = document.getElementById("contact-submit");
  const status = document.getElementById("contact-status");
  const options = document.getElementById("contact-options");
  const saved = new Map();
  let selection, generation = 0, pending = false, last = null;
  const show = (message, error = false) => {
    status.textContent = message;
    status.dataset.error = String(error);
  };
  const scrollInside = (target) => {
    const top = dialog.scrollTop + target.getBoundingClientRect().top - dialog.getBoundingClientRect().top - 16;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    dialog.scrollTo({ top, behavior });
  };
  const showOptions = ({ visit, whatsapp, visitPreview, inviteProof, reference }) => {
    const previewButton = document.getElementById("visit-preview-open");
    previewButton.hidden = !visitPreview;
    previewButton.dataset.inviteProof = inviteProof || "";
    for (const [id, url] of [["visit", visit], ["whatsapp", whatsapp]]) {
      const link = document.getElementById(id + "-link");
      if (url) link.href = url;
      else link.removeAttribute("href");
      link.hidden = !url;
      document.getElementById(id + "-unavailable").hidden = Boolean(url || (id === "visit" && visitPreview));
    }
    form.hidden = true;
    options.hidden = false;
    show(visitPreview ? "Solicitud de prueba recibida."+(reference ? " Referencia: "+reference+"." : " No se guardó como prospecto real.") : "Gracias. Ya recibimos tu solicitud.");
  };
  const resetUI = (p) => {
    selection = p.id;
    generation++;
    pending = false;
    last = null;
    form.reset();
    section.open = false;
    property.value = p.name;
    button.disabled = false;
    button.textContent = "Enviar solicitud";
    form.hidden = false;
    options.hidden = true;
    if (saved.has(selection)) showOptions(saved.get(selection));
    else show("");
  };
  dialog.addEventListener("kaliptra:property", (event) => resetUI(event.detail));
  section.addEventListener("toggle", () => {
    if (!section.open || !dialog.open) return;
    const target = options.hidden ? form : status;
    target.focus({ preventScroll: true });
    scrollInside(target);
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending || !selection || saved.has(selection) || !form.reportValidity()) return;
    const get = (key) => form.elements.namedItem(key).value.trim();
    const datos = { propiedad_id: selection, nombre: get("nombre"), telefono: get("telefono"), correo: get("correo"), website: get("website") };
    const signature = JSON.stringify(datos);
    if (last?.signature !== signature) last = { signature, id: crypto.randomUUID() };
    const at = generation;
    pending = true;
    button.disabled = true;
    button.textContent = "Enviando…";
    show("");
    try {
      const response = await fetch("/api/contacto", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...datos, id: last.id }), signal: AbortSignal.timeout(12000),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok) saved.set(datos.propiedad_id, result.actions || {});
      if (at !== generation) return;
      if (!response.ok || !result.ok) {
        const invalid = response.status === 400;
        show(invalid ? "Revisa tu nombre, teléfono y correo antes de enviar." : "No pudimos enviar tu solicitud. Inténtalo de nuevo.", true);
        return;
      }
      const title = property.value;
      form.reset();
      property.value = title;
      last = null;
      showOptions(saved.get(selection));
      status.focus({ preventScroll: true });
      scrollInside(status);
    } catch {
      if (at === generation) show("No pudimos enviar tu solicitud. Inténtalo de nuevo.", true);
    } finally {
      if (at === generation) {
        pending = false;
        button.disabled = false;
        button.textContent = "Enviar solicitud";
      }
    }
  });
})();
