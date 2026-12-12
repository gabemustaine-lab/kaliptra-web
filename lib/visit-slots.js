"use strict";

const TIME_ZONE = "America/Mexico_City";
const VISIT_MINUTES = 40;
const BUFFER_MINUTES = 20;
const FIRST_HOUR = 10;
const LAST_HOUR = 18;
const MINUTE = 60_000;
const dates = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year:"numeric", month:"2-digit", day:"2-digit" });
const offset = new Intl.DateTimeFormat("en", { timeZone: TIME_ZONE, timeZoneName:"shortOffset" });
const isoDay = (t) => {
  const parts = Object.fromEntries(dates.formatToParts(new Date(t)).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};
function slotsForDay(day, busy, now = Date.now()) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return [];
  const noon = new Date(day + "T12:00:00Z");
  if (!Number.isFinite(noon.valueOf()) || noon.toISOString().slice(0, 10) !== day || day <= isoDay(now)) return [];
  if (!Array.isArray(busy)) throw new Error("Availability not verified");
  const blocks = busy.map(({ start, end }) => {
    const a = Date.parse(start), b = Date.parse(end);
    if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) throw new Error("Invalid calendar range");
    return [a, b];
  });
  const off = offset.formatToParts(noon).find(p => p.type === "timeZoneName")?.value.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
  if (!off) throw new Error("Unverified time-zone offset");
  const timeOffset = `${off[1]}${off[2].padStart(2,"0")}:${off[3] || "00"}`;
  const result = [];
  for (let hour = FIRST_HOUR; hour <= LAST_HOUR; hour++) {
    const start = Date.parse(`${day}T${String(hour).padStart(2,"0")}:00:00${timeOffset}`);
    const end = start + VISIT_MINUTES * MINUTE;
    const bufferEnd = end + BUFFER_MINUTES * MINUTE;
    if (blocks.some(([a,b]) => a < bufferEnd && start < b)) continue;
    result.push({ start: new Date(start).toISOString(), end: new Date(end).toISOString() });
  }
  return result;
}
module.exports = { TIME_ZONE, VISIT_MINUTES, BUFFER_MINUTES, slotsForDay };
