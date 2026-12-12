"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createCalendarClient}=require("../lib/visit-calendar");
const cfg={calendarId:"test@group.calendar.google.com",clientId:"mock",clientSecret:"mock",refreshToken:"mock"};
const start="2026-12-13T16:00:00Z",end="2026-12-13T16:40:00Z";
const appt={appointmentId:"b0bd0796-1b79-4d4c-a7b1-dd70f10acd12",propertyName:"Casa Ficticia",start,end,guestEmail:"prueba@example.test"};
const id="kb0bd07961b794d4ca7b1dd70f10acd12";
const mock=(fn)=>async(url,init)=>url.startsWith("https://oauth2.")?Response.json({access_token:"mock",expires_in:3600}):fn(url,init);
test("reads busy intervals without listing event details and fails closed if Google reports an error",async()=>{
  const busy=[{start,end}];
  const client=createCalendarClient(cfg,mock((url,init)=>{
    assert.match(url,/\/freeBusy$/);assert.equal(JSON.parse(init.body).items[0].id,cfg.calendarId);
    return Response.json({calendars:{[cfg.calendarId]:{busy}}});
  }));
  assert.deepEqual(await client.busyBetween(start,end),busy);
  const denied=createCalendarClient(cfg,mock(()=>Response.json({calendars:{[cfg.calendarId]:{busy:[],errors:[{reason:"forbidden"}]}}})));
  await assert.rejects(denied.busyBetween(start,end),/unavailable/);
});
test("sends one private visit invite and verifies the event before reporting success",async()=>{
  const client=createCalendarClient(cfg,mock((url,init)=>{
    assert.match(url,/sendUpdates=all$/);const event=JSON.parse(init.body);
    assert.equal(event.id,id);assert.equal(event.visibility,"private");
    assert.equal(event.start.timeZone,"America/Mexico_City");
    return Response.json(event,{status:201});
  }));
  assert.deepEqual(await client.createVisit(appt),{id});
});
test("retries are safe and a different event is never accepted for the same ID",async()=>{
  const pick=(email)=>createCalendarClient(cfg,mock((url,init)=>init.method==="POST"?new Response(null,{status:409}):Response.json({id,start:{dateTime:start},end:{dateTime:end},attendees:[{email}]})));
  assert.deepEqual(await pick(appt.guestEmail).createVisit(appt),{id});
  await assert.rejects(pick("wrong@example.test").createVisit(appt),/could not verify/);
});
