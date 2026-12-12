"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {makeService,config,limits}=require("../lib/visit-preview");
const now=Date.parse("2026-12-12T20:00:00Z"), day="2026-12-13", start=day+"T16:00:00.000Z";
const first="10000000-0000-4000-a000-000000000000";
const other="20000000-0000-4000-a000-000000000000";
const creds={calendarId:"kaliptra@group.calendar.google.com",clientId:"sample",clientSecret:"sample2",refreshToken:"sample3",dbKey:"sb_secret_fake"};
const attempt={day,start,folio:first,propiedad_id:"singapur"};
function fixture({block=false, loseResponse=false}={}) {
  const claims=new Map(), events=new Map();
  let inserts=0;
  const json=(status, data)=>Response.json(data,{status});
  const fetcher=async (url,init)=>{
    const a=new URL(url),method=init.method||"GET";
    if(a.hostname.endsWith(".supabase.co")){
      if(method==="POST"){
        const row=JSON.parse(init.body);
        if(claims.has(row.inicio)||[...claims.values()].some(r=>r.folio===row.folio))return json(409,{});
        claims.set(row.inicio,row);
        return new Response(null,{status:201});
      }
      const f=a.searchParams.get("folio");
      if(method==="DELETE"){
        for(const [k,v] of claims)if("eq."+v.folio===f)claims.delete(k);
        return new Response(null,{status:204});
      }
      return json(200,[...claims.values()].filter(r=>!f||f==="eq."+r.folio));
    }
    if(a.pathname.endsWith("/token")) return json(200,{access_token:"token",expires_in:3600});
    if(a.pathname.endsWith("/freeBusy"))return json(200,{calendars:{[creds.calendarId]:{busy:block?[{start,end:day+"T16:40:00Z"}]:[]}}});
    if(method==="POST"){
      inserts++;
      const e=JSON.parse(init.body);
      assert.equal(a.searchParams.get("sendUpdates"),"none");
      assert.equal(e.attendees,undefined);
      assert.match(e.summary,/^PRUEBA/);
      events.set(e.id,e);
      if(loseResponse) throw new Error("network");
      return json(200,e);
    }
    const event=events.get(a.pathname.split("/").at(-1));
    return json(event?200:404,event??{});
  };
  return {setup:makeService(creds,fetcher),claims,events,inserts:()=>inserts};
}
test("only Preview can use the calendar settings; starts tomorrow in Querétaro",()=>{
  assert.equal(config({VERCEL_ENV:"production"}),null);
  assert.equal(config({VERCEL_ENV:"preview"}),null);
  assert.equal(limits(now).min,day);
});
test("two clients competing for the same time produce only one private event",async()=>{
  const f=fixture();
  assert.equal((await f.setup.availability(day,now)).length,9);
  const outcomes=await Promise.all([f.setup.reserve(attempt,now),f.setup.reserve({...attempt,folio:other,propiedad_id:"sydney"},now)]);
  assert.deepEqual(outcomes.map(r=>r.status).sort(),[201,409]);
  assert.equal(f.inserts(),1);
  assert.equal((await f.setup.availability(day,now)).some(s=>s.start===start),false);
  assert.equal((await f.setup.reserve(attempt,now)).status,200);
  assert.equal(f.inserts(),1);
});
test("a manual calendar block hides the slot and prevents creation at confirmation",async()=>{
  const f=fixture({block:true});
  assert.equal((await f.setup.availability(day,now)).some(s=>s.start===start),false);
  assert.equal((await f.setup.reserve(attempt,now)).status,409);
  assert.equal(f.inserts(),0);
  assert.equal(f.claims.size,0);
});
test("an uncertain response is reconciled without creating a duplicate",async()=>{
  const f=fixture({loseResponse:true});
  assert.equal((await f.setup.reserve(attempt,now)).status,201);
  assert.equal((await f.setup.reserve(attempt,now)).status,200);
  assert.equal(f.inserts(),1);
});
