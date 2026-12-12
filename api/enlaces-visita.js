"use strict";
const {returnConfig,isOperator,sign,read,store}=require("../lib/preview-return");
const {properties}=require("../catalogo.js");
module.exports=async function enlaces(req,res) {
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Robots-Tag","noindex");
  if(req.method!=="POST"||process.env.VERCEL_ENV!=="preview") return res.status(404).json({ok:false});
  const host=req.headers.host;
  if(!host||req.headers.origin!=="https://"+host||req.headers["sec-fetch-site"]==="cross-site")
    return res.status(403).json({ok:false});
  const c=returnConfig();
  if(!c) return res.status(503).json({ok:false});
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"]||"")||Number(req.headers["content-length"])>2048)
    return res.status(400).json({ok:false});
  const {action,reference,token,property}=req.body||{};
  if(action==="resolve"){
    const allow=properties.some(p=>p.id===property) && read(c,token,property);
    return res.status(allow?200:410).json({ok:Boolean(allow)});
  }
  if(!isOperator(c,req.headers["x-kaliptra-gestor"])) return res.status(401).json({ok:false});
  try {
    const db=store(c);
    if(action==="list") return res.status(200).json({ok:true,items:await db.recent()});
    if(action!=="issue")return res.status(400).json({ok:false});
    const row=await db.one(reference);
    if(!row||!properties.some(p=>p.id===row.propiedad_id))return res.status(404).json({ok:false});
    const url="/?propiedad="+encodeURIComponent(row.propiedad_id)+"#agenda="+sign(c,row);
    return res.status(200).json({ok:true,path:url});
  } catch {return res.status(502).json({ok:false});}
};
