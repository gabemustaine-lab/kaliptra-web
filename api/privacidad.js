"use strict";
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);

module.exports = function privacidad(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  if (!["GET", "HEAD"].includes(req.method)) {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end();
  }
  const responsable = process.env.KALIPTRA_AVISO_RESPONSABLE?.trim();
  const domicilio = process.env.KALIPTRA_AVISO_DOMICILIO?.trim();
  if (!responsable || !domicilio) return res.status(404).end();
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (req.method === "HEAD") return res.status(200).end();
  return res.status(200).send(`<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aviso de privacidad | Kaliptra</title>
<style>@font-face{font-family:"Cormorant Garamond";src:url("/assets/fonts/cormorant-garamond.woff2") format("woff2");font-style:normal;font-weight:300 700;font-display:swap}
@font-face{font-family:Manrope;src:url("/assets/fonts/manrope.woff2") format("woff2");font-style:normal;font-weight:200 800;font-display:swap}
h1,h2{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;letter-spacing:-.02em}body{margin:0;background:#f8f7f4;color:#242721;font:1rem/1.65 Manrope,system-ui,sans-serif}main{max-width:46rem;margin:auto;padding:2.5rem 1.25rem 4rem}h1{font-size:clamp(2rem,6vw,3.2rem);line-height:1.1;margin:1.25rem 0}h2{font-size:1.5rem;margin:1.8rem 0 .3rem}p{margin:.25rem 0 1rem}a{color:#31523a;overflow-wrap:anywhere}a:focus-visible{outline:2px solid currentColor;outline-offset:4px}</style></head>
<body><main><a href="/">Volver a Kaliptra</a><h1>Aviso de privacidad</h1>
<h2>Responsable</h2><p>${escapeHtml(responsable)}, con domicilio en ${escapeHtml(domicilio)}, es responsable del tratamiento de los datos de Kaliptra. Contacto: <a href="mailto:kaliptraem@gmail.com">kaliptraem@gmail.com</a>.</p>
<h2>Datos que usamos y para qué</h2><p>Cuando solicitas información, registramos tu nombre, teléfono, correo electrónico y la propiedad que te interesa. Los usamos para responderte y dar seguimiento a tu solicitud. Cuando esté disponible la agenda y reserves una visita, también usaremos la fecha y hora elegidas para coordinarla y enviarte la invitación.</p>
<h2>Herramientas</h2><p>Usamos Vercel para alojar el sitio y Supabase para guardar las solicitudes. Cuando se habilite la agenda, Kaliptra usará los horarios ocupados de su propio calendario de Google para mostrar disponibilidad y, si reservas, registrará la cita y usará tu correo para invitarte por Google Calendar. Kaliptra no solicita acceso a tu calendario. Si eliges WhatsApp, la conversación se realiza en ese servicio.</p>
<h2>Tus derechos</h2><p>Para acceder a tus datos, rectificarlos, pedir su cancelación u oponerte a su tratamiento, escribe a <a href="mailto:kaliptraem@gmail.com">kaliptraem@gmail.com</a>. Por esa vía también puedes pedir que limitemos el uso o divulgación de tus datos o solicitar la revocación de tu consentimiento. Indica qué solicitas y un medio de contacto. Te indicaremos cómo acreditar tu identidad cuando corresponda.</p>
<h2>Cambios al aviso</h2><p>Publicaremos los cambios en esta misma página.</p>
</main></body></html>`);
};