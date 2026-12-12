"use strict";
const { properties } = require("../catalogo.js");
const { config } = require("../lib/visit-preview");
const { inviteConfig, issueInvite } = require("../lib/preview-invite");
const {returnConfig,store}=require("../lib/preview-return");

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const clean = (v) => typeof v === "string" ? v.trim() : "";
const parse = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const id = clean(body.id);
  const nombre = clean(body.nombre);
  const telefono = clean(body.telefono);
  const correo = clean(body.correo);
  const propiedad = properties.find((p) => p.id === body.propiedad_id);
  const num = telefono.replace(/\D/g, "");
  if (!uuid.test(id) || !nombre || nombre.length > 100 || /[\u0000-\u001f\u007f]/u.test(nombre) ||
      telefono.length < 7 || telefono.length > 32 || num.length < 7 || num.length > 15 ||
      !/^\+?[0-9\s().-]+$/u.test(telefono) ||
      correo.length < 5 || correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(correo) ||
      !propiedad) return null;
  return { id, nombre, telefono, correo, propiedad_id: propiedad.id, propiedad_nombre: propiedad.name };
};

function nextActions(propertyName) {
  let visit = null;
  try {
    const url = new URL(process.env.KALIPTRA_VISIT_BOOKING_URL);
    const google = url.hostname === "calendar.app.google" && url.pathname.length > 1;
    const full = url.hostname === "calendar.google.com" && /^\/calendar\/(?:u\/\d+\/)?appointments\/schedules\/[^/]+/.test(url.pathname);
    if (url.protocol === "https:" && !url.username && !url.password && !url.port && (google || full)) visit = url.href;
  } catch { /* No booking page configured. */ }
  const number = (process.env.KALIPTRA_WHATSAPP_NUMBER || "").trim();
  const message = `Hola, soy prospecto de Kaliptra. Me interesa ${propertyName} y tengo unas dudas.`;
  const whatsapp = /^[1-9]\d{7,14}$/.test(number) ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
  return { visit, whatsapp };
}

module.exports = async function contacto(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false });
  }
  const host = req.headers.host;
  if (typeof host !== "string" || req.headers.origin !== `https://${host}` ||
      req.headers["sec-fetch-site"] === "cross-site") return res.status(403).json({ ok: false });
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || ""))
    return res.status(415).json({ ok: false });
  if (Number(req.headers["content-length"]) > 4096) return res.status(413).json({ ok: false });

  const body = req.body;
  if (body && typeof body.website === "string" && body.website.trim()) return res.status(400).json({ ok: false });
  const row = parse(body);
  if (!row) return res.status(400).json({ ok: false });

  if (config()) {
    // Preview uses fictitious submissions. Never pollute the live prospect list.
    const inviteProof = issueInvite(inviteConfig(),row.correo,row.propiedad_id);
    const ret = returnConfig();
    let reference = null;
    if(ret){
      try { reference = await store(ret).record(row); }
      catch { return res.status(502).json({ok:false}); }
    }
    const actions=nextActions(row.propiedad_nombre);
    if(reference && actions.whatsapp) {
      const link=new URL(actions.whatsapp);
      link.searchParams.set("text",link.searchParams.get("text")+" Referencia: "+reference+".");
      actions.whatsapp=link.href;
    }
    return res.status(201).json({ ok: true, preview: true,
      actions: { ...actions, visit: null, visitPreview: true, inviteProof, reference } });
  }

  if (process.env.VERCEL_ENV === "preview") return res.status(503).json({ ok:false });

  const url = process.env.KALIPTRA_SUPABASE_URL;
  const key = process.env.KALIPTRA_SUPABASE_SECRET_KEY;
  if (!url || !key?.startsWith("sb_secret_")) return res.status(503).json({ ok: false });
  try {
    const base = new URL(url);
    if (base.origin !== "https://zhbhdudprfapxhvkiint.supabase.co") return res.status(503).json({ ok: false });
    const endpoint = new URL("/rest/v1/solicitudes_contacto", base);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(7500),
    });
    if (!response.ok) {
      const error = response.status === 409 ? await response.json().catch(() => ({})) : {};
      if (error.code !== "23505") return res.status(502).json({ ok: false });
    }
    return res.status(201).json({ ok: true, actions: nextActions(row.propiedad_nombre) });
  } catch {
    return res.status(502).json({ ok: false });
  }
};
