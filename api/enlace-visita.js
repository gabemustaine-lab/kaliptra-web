"use strict";
const proof=require("../lib/visit-proof");
module.exports=function(req,res){
  res.setHeader("Cache-Control","no-store");
  if(process.env.VERCEL_ENV!=="production")return res.status(404).json({ok:false});
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({ok:false});}
  if(req.headers.origin!=="https://"+req.headers.host||req.headers["sec-fetch-site"]==="cross-site")return res.status(403).json({ok:false});
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"]||"")||Number(req.headers["content-length"])>1536)return res.status(400).json({ok:false});
  const v=proof.read(proof.key(),req.body?.token,req.body?.property);
  return v ? res.status(200).json({ok:true}) : res.status(410).json({ok:false});
};
