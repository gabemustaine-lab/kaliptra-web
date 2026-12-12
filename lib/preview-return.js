"use strict";
const { createHash, createHmac, timingSafeEqual } = require("node:crypto");
const { properties } = require("../catalogo");
const TABLE="https://zhbhdudprfapxhvkiint.supabase.co/rest/v1/kaliptra_prospectos_preview";
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const HOUR=3_600_000, TTL=48*HOUR, MAX_AGE=7*24*HOUR;
function returnConfig(env=process.env) {
  const key=env.KALIPTRA_PREVIEW_INVITE_KEY, admin=env.KALIPTRA_PREVIEW_GESTOR_KEY, db=env.KALIPTRA_SUPABASE_SECRET_KEY;
  return env.VERCEL_ENV==="preview" && /^[a-f0-9]{64}$/.test(key||"") && /^[!-~]{32,128}$/.test(admin||"") &&
    db?.startsWith("sb_secret_") && env.KALIPTRA_SUPABASE_URL?.replace(/\/$/,"")==="https://zhbhdudprfapxhvkiint.supabase.co"
    ? { key, admin, db } : null;
}
function isOperator(c,supplied) {
  if(!c || typeof supplied!=="string" || supplied.length<32 || supplied.length>128) return false;
  const digest=x=>createHash("sha256").update(x).digest();
  return timingSafeEqual(digest(supplied),digest(c.admin));
}
const mac=(c,msg)=>createHmac("sha256",Buffer.from(c.key,"hex")).update(msg).digest("hex");
function sign(c,row,now=Date.now()) {
  const end=now+TTL;
  const stem=row.id+"."+end;
  return stem+"."+mac(c,"return-link:"+stem+":"+row.propiedad_id);
}
function read(c,token,property,now=Date.now()) {
  if(!c || typeof token!=="string" || !/^[0-9a-f-]{36}\.\d{13}\.[a-f0-9]{64}$/.test(token)) return null;
  const [id,expiry,sig]=token.split(".");
  if(!UUID.test(id)||Number(expiry)<now||Number(expiry)>now+TTL) return null;
  if(!timingSafeEqual(Buffer.from(sig,"hex"),Buffer.from(mac(c,"return-link:"+id+"."+expiry+":"+property),"hex")))return null;
  const h=mac(c,"return-folio:"+id);
  return {id, folio:h.slice(0,8)+"-"+h.slice(8,12)+"-4"+h.slice(13,16)+"-8"+h.slice(17,20)+"-"+h.slice(20,32)};
}
function store(c, fetcher=fetch) {
  async function req(q,opts={}) {
    return fetcher(TABLE+(q?"?"+q:""),{...opts,signal:AbortSignal.timeout(6500),
      headers:{ apikey:c.db,"Content-Type":"application/json",Prefer:"return=minimal" }});
  }
  async function rows(q) {
    const r=await req(q);
    if(!r.ok) throw new Error("Preview prospects unavailable");
    const data=await r.json();
    if(!Array.isArray(data)) throw new Error("Invalid prospects response");
    return data;
  }
  async function record({id,propiedad_id}) {
    const reference="QA-"+mac(c,"reference:"+id).slice(0,14).toUpperCase();
    const r=await req(null,{method:"POST",body:JSON.stringify({id,referencia:reference,propiedad_id})});
    if(r.ok) return reference;
    if(r.status===409) {
      const row=await one(reference);
      if(row?.id===id && row.propiedad_id===propiedad_id) return reference;
    }
    throw new Error("Preview prospect was not saved");
  }
  const base=now=>({select:"id,referencia,propiedad_id,creado_en",creado_en:"gte."+new Date(now-MAX_AGE).toISOString()});
  async function one(reference,now=Date.now()) {
    if(typeof reference!=="string" || !/^QA-[0-9A-F]{14}$/.test(reference))return null;
    return (await rows(new URLSearchParams({...base(now),referencia:"eq."+reference,limit:"1"})))[0]??null;
  }
  async function recent(now=Date.now()) {
    const data=await rows(new URLSearchParams({...base(now),order:"creado_en.desc",limit:"40"}));
    return data.flatMap(r=>{
      const p=properties.find(x=>x.id===r.propiedad_id);
      return p ? [{reference:r.referencia,property:p.name,date:r.creado_en}] : [];
    });
  }
  return { record, one, recent };
}
module.exports={returnConfig,isOperator,sign,read,store};
