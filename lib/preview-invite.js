"use strict";
const {createHmac,timingSafeEqual}=require("node:crypto");
function inviteConfig(env=process.env) {
  const email=env.KALIPTRA_PREVIEW_GUEST_EMAIL?.trim().toLowerCase(), key=env.KALIPTRA_PREVIEW_INVITE_KEY;
  return env.VERCEL_ENV==="preview" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email||"") && /^[a-f0-9]{64}$/.test(key||"") ? {email,key} : null;
}
const sign=(cfg,payload)=>createHmac("sha256",Buffer.from(cfg.key,"hex")).update(payload).digest("hex");
function issueInvite(cfg,email,property,now=Date.now()) {
  if(!cfg || typeof email!=="string" || email.trim().toLowerCase()!==cfg.email) return null;
  const expiry=String(now+45*60_000);
  return expiry+"."+sign(cfg,"grant:"+property+":"+expiry);
}
function readInvite(cfg,proof,property,now=Date.now()) {
  if(!cfg || typeof proof!=="string" || !/^\d{13}\.[a-f0-9]{64}$/.test(proof))return null;
  const [expiry,digest]=proof.split(".");
  if(Number(expiry)<now || Number(expiry)>now+45*60_000 ||
     !timingSafeEqual(Buffer.from(digest,"hex"),Buffer.from(sign(cfg,"grant:"+property+":"+expiry),"hex")))return null;
  return {guestEmail:cfg.email,folio:singleFolio(cfg)};
}
function singleFolio(cfg) {
  const h=sign(cfg,"single-kaliptra-preview-invite:"+cfg.email);
  return h.slice(0,8)+"-"+h.slice(8,12)+"-4"+h.slice(13,16)+"-8"+h.slice(17,20)+"-"+h.slice(20,32);
}
module.exports={inviteConfig,issueInvite,readInvite,singleFolio};
