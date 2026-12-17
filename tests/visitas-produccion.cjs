"use strict";
const assert=require("node:assert/strict"),{test}=require("node:test");
const proof=require("../lib/visit-proof"),{makeService,limits,config}=require("../lib/visit-live");
const k=Buffer.alloc(32,31);
const lead={id:"ad7c6c78-4d29-458c-bae8-973479351eb8",propiedad_id:"singapur",correo:"prueba@example.com"};
const now=Date.parse("2026-12-12T20:00:00Z"),day="2026-12-13",start="2026-12-13T16:00:00.000Z";
const token=proof.issue(k,lead,now);
test("enlace cifrado y limitado a propiedad y vencimiento",()=>{
  assert.ok(!token.includes("example"));
  assert.equal(proof.read(k,token,"singapur",now).email,lead.correo);
  assert.equal(proof.read(k,token,"sydney",now),null);
  assert.equal(proof.read(k,token,"singapur",now+172800000),null);
  assert.equal(proof.read(k,token.slice(0,10)+(token[10]==="X"?"Y":"X")+token.slice(11),"singapur",now),null);
});
test("agenda no habilita pruebas ni mismo día",()=>{
  assert.equal(config({VERCEL_ENV:"preview"}),null);
  assert.equal(limits(now).min,day);
});
const settings={linkKey:k,dbKey:"fake",clientId:"mock",clientSecret:"mock",refreshToken:"mock",calendarId:"mock@group.calendar.google.com"};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status});
function simulate(initialBusy=[]){
 const rows=new Map(),events=new Map();
 const mock=async (url,req)=>{
  const u=new URL(url);
  if(u.hostname==="oauth2.googleapis.com")return json({access_token:"fake",expires_in:3600});
  if(u.pathname.endsWith("/freeBusy"))return json({calendars:{[settings.calendarId]:{busy:initialBusy}}});
  if(u.pathname.endsWith("/events")){
   const v=JSON.parse(req.body);assert.equal(u.searchParams.get("sendUpdates"),"all");
   assert.equal(v.attendees[0].email,lead.correo);
   assert.equal(v.visibility,"private");
   const e={...v,status:"confirmed"};events.set(v.id,e);return json(e);
  }
  if(u.pathname.includes("/events/")){const e=events.get(u.pathname.split("/").at(-1));return e?json(e):json({},404);}
  assert.equal(u.pathname,"/rest/v1/kaliptra_visitas");
  if(req.method==="POST"){
   const v=JSON.parse(req.body);
   if(rows.has(v.inicio)||[...rows.values()].some(r=>r.folio===v.folio))return json({},409);
   rows.set(v.inicio,v);return json({},201);
  }
  const folio=u.searchParams.get("folio")?.slice(3);
  if(req.method==="DELETE"){for(const [id,r] of rows)if(r.folio===folio)rows.delete(id);return json({});}
  return json([...rows.values()].filter(r=>!folio||r.folio===folio));
 };
 return {svc:makeService(settings,mock),rows,events};
}
test("requiere enlace, reserva una sola vez y bloquea el horario",async()=>{
 const {svc,rows,events}=simulate();
 const v={day,start,propiedad_id:"singapur",returnProof:token};
 assert.equal((await svc.reserve({...v,returnProof:null},now)).status,403);
 assert.equal((await svc.reserve(v,now)).status,201);
 assert.equal((await svc.reserve(v,now)).status,200);
 assert.equal((await svc.reserve({...v,start:"2026-12-13T17:00:00.000Z"},now)).status,410);
 assert.equal(rows.size,1);assert.equal(events.size,1);
 assert.equal((await svc.availability(day,now)).some(s=>s.start===start),false);
});
test("bloqueo de calendario impide reservar y limpia su intento",async()=>{
 const {svc,rows,events}=simulate([{start,end:"2026-12-13T17:00:00.000Z"}]);
 assert.equal((await svc.reserve({day,start,propiedad_id:"singapur",returnProof:token},now)).status,409);
 assert.equal(rows.size,0);assert.equal(events.size,0);
});
