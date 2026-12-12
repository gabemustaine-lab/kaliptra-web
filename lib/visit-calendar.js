"use strict";

const { TIME_ZONE, VISIT_MINUTES } = require("./visit-slots");
const TOKEN = "https://oauth2.googleapis.com/token";
const API = "https://www.googleapis.com/calendar/v3";
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function createCalendarClient({ calendarId, clientId, clientSecret, refreshToken }, fetcher = fetch) {
  if (typeof calendarId !== "string" || !calendarId.endsWith("@group.calendar.google.com")) {
    throw new Error("A dedicated visits calendar is required");
  }
  if (![clientId, clientSecret, refreshToken].every(x => typeof x === "string" && x.trim())) {
    throw new Error("Calendar authorization is incomplete");
  }
  let accessToken = "", expiresAt = 0;
  const send = (url, init) => fetcher(url, { ...init, signal: AbortSignal.timeout(8000) });
  async function authorize() {
    if (accessToken && Date.now() < expiresAt) return accessToken;
    const response = await send(TOKEN, {
      method: "POST",
      body: new URLSearchParams({client_id:clientId,client_secret:clientSecret,refresh_token:refreshToken,grant_type:"refresh_token"}),
    });
    if (!response.ok) throw new Error("Calendar authorization failed");
    const body = await response.json();
    if (typeof body.access_token !== "string" || !body.access_token || !Number.isFinite(body.expires_in)) throw new Error("Invalid authorization response");
    accessToken = body.access_token;
    expiresAt = Date.now() + Math.max(0, body.expires_in - 60) * 1000;
    return accessToken;
  }
  const eventsUrl = `${API}/calendars/${encodeURIComponent(calendarId)}/events`;
  async function request(url, { method = "GET", body } = {}) {
    const headers = { Authorization: `Bearer ${await authorize()}` };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return send(url, {method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  }
  async function busyBetween(start, end) {
    if (!(Date.parse(end) > Date.parse(start))) throw new Error("Invalid availability window");
    const result = await request(`${API}/freeBusy`, {method:"POST",body:{timeMin:start,timeMax:end,timeZone:TIME_ZONE,items:[{id:calendarId}]}});
    if (!result.ok) throw new Error("Calendar availability unavailable");
    const item = (await result.json()).calendars?.[calendarId];
    if (!Array.isArray(item?.busy) || item.errors?.length) throw new Error("Calendar availability unavailable");
    return item.busy;
  }
  function eventDetails({ appointmentId, propertyName, start, end, guestEmail, preview = false }) {
    if (!uuid.test(appointmentId) || typeof propertyName !== "string" || !propertyName.trim() ||
        ((!preview || guestEmail) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) ||
        Date.parse(end) - Date.parse(start) !== VISIT_MINUTES * 60_000) throw new Error("Invalid visit");
    const id = "k" + appointmentId.replace(/-/g,"").toLowerCase();
    const summary = (preview ? "PRUEBA · Visita Kaliptra · " : "Visita Kaliptra · ") + propertyName;
    const verify = (event) => {
      if (event.id !== id || event.status === "cancelled" || (preview && event.summary !== summary) ||
          Date.parse(event.start?.dateTime) !== Date.parse(start) || Date.parse(event.end?.dateTime) !== Date.parse(end) ||
          (guestEmail && !event.attendees?.some(a => a.email?.toLowerCase() === guestEmail.toLowerCase())) ||
          (preview && (event.attendees?.length || 0) !== (guestEmail ? 1 : 0))) throw new Error("Calendar could not verify the visit");
      return { id: event.id };
    };
    return { id, summary, verify };
  }
  async function findVisit(visit) {
    const { id, verify } = eventDetails(visit);
    const response = await request(eventsUrl + "/" + id);
    if (response.status === 404 || response.status === 410) return null;
    if (!response.ok) throw new Error("Visit status unavailable");
    return verify(await response.json());
  }
  async function createVisit(visit) {
    const { id, summary, verify } = eventDetails(visit);
    const { start, end, guestEmail } = visit;
    const created = await request(eventsUrl + (guestEmail ? "?sendUpdates=all" : "?sendUpdates=none"), {method:"POST",body:{
      id, summary,
      start:{dateTime:start,timeZone:TIME_ZONE},end:{dateTime:end,timeZone:TIME_ZONE},
      ...(guestEmail ? {attendees:[{email:guestEmail}]} : {}), visibility:"private", transparency:"opaque",
      guestsCanInviteOthers:false,guestsCanSeeOtherGuests:false,
    }});
    if (created.ok) return verify(await created.json());
    if (created.status === 409) {
      const existing = await findVisit(visit);
      if (existing) return existing;
    }
    throw new Error("Calendar did not confirm the visit");
  }
  return { busyBetween, createVisit, findVisit };
}
module.exports = { createCalendarClient };
