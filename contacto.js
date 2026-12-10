"use strict";
(() => {
  const dialog = document.getElementById("detail");
  const section = document.getElementById("property-contact");
  const form = document.getElementById("contact-form");
  const property = document.getElementById("contact-property");
  const button = document.getElementById("contact-submit");
  const status = document.getElementById("contact-status");
  let selection, generation = 0, pending = false, last = null;
  const show = (message, error = false) => {
    status.textContent = message;
    status.dataset.error = String(error);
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
    show("");
  };
  dialog.addEventListener("kaliptra:property", (event) => resetUI(event.detail));
  section.addEventListener("toggle", () => {
    if (!section.open || !dialog.open) return;
    form.focus({ preventScroll: true });
    const top = dialog.scrollTop + form.getBoundingClientRect().top - dialog.getBoundingClientRect().top - 16;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    dialog.scrollTo({ top, behavior });
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending || !selection || !form.reportValidity()) return;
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
      show("Gracias. Recibimos tu solicitud y te contactaremos pronto.");
      status.focus();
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
