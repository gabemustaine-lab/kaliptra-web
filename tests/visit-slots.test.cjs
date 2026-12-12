"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { slotsForDay } = require("../lib/visit-slots.js");
const today = Date.parse("2026-12-13T03:30:00Z"); // Saturday at 21:30 in Querétaro.
const tomorrow = "2026-12-13";
test("starts tomorrow in Querétaro, including Sundays", () => {
  assert.deepEqual(slotsForDay("2026-12-12", [], today), []);
  const slots = slotsForDay(tomorrow, [], today);
  assert.equal(slots.length, 9);
  assert.deepEqual(slots[0], {start:"2026-12-13T16:00:00.000Z",end:"2026-12-13T16:40:00.000Z"});
  assert.deepEqual(slots.at(-1), {start:"2026-12-14T00:00:00.000Z",end:"2026-12-14T00:40:00.000Z"});
});
test("honors the 20-minute break and day/partial blocks", () => {
  const booked = [{start:"2026-12-13T16:00:00Z",end:"2026-12-13T16:40:00Z"}];
  const available = slotsForDay(tomorrow, booked, today);
  assert.equal(available[0].start, "2026-12-13T17:00:00.000Z");
  assert.equal(slotsForDay(tomorrow,[{start:"2026-12-13T06:00:00Z",end:"2026-12-14T06:00:00Z"}],today).length,0);
  assert.equal(slotsForDay(tomorrow,[{start:"2026-12-13T16:50:00Z",end:"2026-12-13T17:00:00Z"}],today).length,8);
});
test("does not silently replace unverified availability with available slots", () => {
  assert.throws(() => slotsForDay(tomorrow,null,today),/not verified/);
  assert.throws(() => slotsForDay(tomorrow,[{start:"?",end:"?"}],today),/Invalid calendar range/);
  assert.deepEqual(slotsForDay("2027-02-30",[],today),[]);
});
