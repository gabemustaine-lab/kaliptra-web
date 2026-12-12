"use strict";
const { createCalendarClient } = require("./visit-calendar");
const { slotsForDay, TIME_ZONE } = require("./visit-slots");
const { properties } = require("../catalogo");
const { readInvite, singleFolio } = require("./preview-invite");
const {read:readReturn}=require("./preview-return");
const SUPABASE = "https://zhbhdudprfapxhvkiint.supabase.co";
const rest = SUPABASE + "/rest/v1/kaliptra_visitas_preview";
const DAY_MS = 86_400_000;
const localDay = new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE, year:"numeric", month:"2-digit", day:"2-digit" });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function config(env = process.env) {
  if (env.VERCEL_ENV !== "preview") return null;
  const c = {calendarId:env.KALIPTRA_GOOGLE_CALENDAR_ID, clientId:env.KALIPTRA_GOOGLE_CLIENT_ID,
    clientSecret:env.KALIPTRA_GOOGLE_CLIENT_SECRET, refreshToken:env.KALIPTRA_GOOGLE_REFRESH_TOKEN};
  return Object.values(c).every(v => typeof v === "string" && v.trim()) &&
    env.KALIPTRA_SUPABASE_URL?.replace(/\/$/, "") === SUPABASE &&
    env.KALIPTRA_SUPABASE_SECRET_KEY?.startsWith("sb_secret_") ? { ...c, dbKey:env.KALIPTRA_SUPABASE_SECRET_KEY } : null;
}
function limits(now) {
  const today = localDay.format(new Date(now));
  const midnight = Date.parse(today + "T00:00:00Z");
  return { min:new Date(midnight+DAY_MS).toISOString().slice(0,10), max:new Date(midnight+30*DAY_MS).toISOString().slice(0,10) };
}
function windowFor(day, now) {
  const l = limits(now);
  if (typeof day !== "string" || day < l.min || day > l.max) return null;
  const slots = slotsForDay(day, [], now);
  if (!slots.length) return null;
  return { slots, start:slots[0].start, end:new Date(Date.parse(slots.at(-1).start)+3_600_000).toISOString() };
}
function makeService(c, fetcher = fetch) {
  const calendar = createCalendarClient(c, fetcher);
  async function db(search, init = {}) {
    return fetcher(rest + (search ? "?" + search : ""), { ...init, signal:AbortSignal.timeout(6500),
      headers:{ apikey:c.dbKey, "Content-Type":"application/json", Prefer:"return=minimal" } });
  }
  async function claims(q) {
    const r = await db(q);
    if (!r.ok) throw new Error("Preview locks unavailable");
    return r.json();
  }
  async function availability(day, now) {
    const w = windowFor(day,now);
    if (!w) return null;
    const [busy, occupied] = await Promise.all([
      calendar.busyBetween(w.start,w.end),
      claims(new URLSearchParams([["select","inicio"],["inicio","gte."+w.start],["inicio","lt."+w.end]]))
    ]);
    const taken = new Set(occupied.map(r => Date.parse(r.inicio)));
    return slotsForDay(day,busy,now).filter(s => !taken.has(Date.parse(s.start)));
  }
  async function reserve({ day, start, folio, propiedad_id, inviteProof, returnProof }, now) {
    const w = windowFor(day,now);
    const slot = w?.slots.find(x=>x.start===start);
    const property = properties.find(x=>x.id===propiedad_id);
    if (!slot || !property || typeof folio!=="string" || !uuid.test(folio)) return { status:400 };
    const link = returnProof ? readReturn(c.returnLinks,returnProof,propiedad_id,now) : null;
    if (returnProof && (!link || inviteProof)) return {status:403};
    const invite = inviteProof ? readInvite(c.invite,inviteProof,propiedad_id,now) : null;
    if (inviteProof && !invite) return {status:403};
    if (invite) folio = invite.folio;
    else if (link) folio = link.folio;
    else if (c.invite && singleFolio(c.invite)===folio) return {status:400};
    const visit = {...slot,appointmentId:folio,propertyName:property.name,preview:true,guestEmail:invite?.guestEmail};
    const added = await db(null,{method:"POST",body:JSON.stringify({inicio:start,folio,propiedad_id})});
    if (added.status === 409) {
      const existing = await claims(new URLSearchParams({select:"inicio,propiedad_id",folio:"eq."+folio}));
      if (existing.length !== 1) return {status:409};
      if (Date.parse(existing[0].inicio) !== Date.parse(start) || existing[0].propiedad_id!==propiedad_id) return {status:invite||link?410:409};
      const event = await calendar.findVisit(visit);
      return event ? {status:200, start, end:slot.end, invited:Boolean(invite)} : {status:202};
    }
    if (!added.ok) throw new Error("Could not claim slot");
    const endOfSlot = new Date(Date.parse(start)+3_600_000).toISOString();
    let busy;
    try {
      busy = await calendar.busyBetween(start,endOfSlot);
    } catch (e) {
      await db(new URLSearchParams({folio:"eq."+folio}),{method:"DELETE"}).catch(()=>{});
      throw e;
    }
    if (!slotsForDay(day,busy,now).some(s=>s.start===start)) {
      const released = await db(new URLSearchParams({folio:"eq."+folio}),{method:"DELETE"});
      if (!released.ok) throw new Error("Could not release slot");
      return {status:409};
    }
    try {
      await calendar.createVisit(visit);
    } catch {
      // Do not retry or free an ambiguous write: it may already be in Google.
      const event = await calendar.findVisit(visit).catch(()=>null);
      if (!event) return {status:202};
    }
    return {status:201,start,end:slot.end,invited:Boolean(invite)};
  }
  return { availability, reserve };
}
module.exports = { config, limits, makeService };
