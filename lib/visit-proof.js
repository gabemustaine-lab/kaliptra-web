"use strict";
const crypto=require("node:crypto");
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const ttl=48*60*60*1000;
function key(env=process.env){
  const hex=env.KALIPTRA_VISIT_LINK_KEY;
  return typeof hex==="string" && /^[0-9a-f]{64}$/i.test(hex) ? Buffer.from(hex,"hex") : null;
}
function valid(v){
  return v && uuid.test(v.folio) && /^[a-z0-9-]{1,80}$/.test(v.property) &&
    typeof v.email==="string" && v.email.length<=254 && email.test(v.email);
}
function issue(k,{id,propiedad_id,correo},now=Date.now()){
  const payload={folio:id,property:propiedad_id,email:correo,expiry:now+ttl};
  if(!k||!valid(payload))return null;
  const iv=crypto.randomBytes(12),c=crypto.createCipheriv("aes-256-gcm",k,iv);
  const data=Buffer.concat([c.update(JSON.stringify(payload),"utf8"),c.final()]);
  return Buffer.concat([iv,c.getAuthTag(),data]).toString("base64url");
}
function read(k,token,property,now=Date.now()){
  if(!k||typeof token!=="string"||token.length>900||!/^[A-Za-z0-9_-]+$/.test(token))return null;
  try {
    const b=Buffer.from(token,"base64url");
    if(b.toString("base64url")!==token || b.length<30)return null;
    const d=crypto.createDecipheriv("aes-256-gcm",k,b.subarray(0,12));
    d.setAuthTag(b.subarray(12,28));
    const v=JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString("utf8"));
    return valid(v)&&v.property===property&&Number.isSafeInteger(v.expiry)&&v.expiry>now ? v : null;
  } catch {return null}
}
module.exports={key,issue,read};
