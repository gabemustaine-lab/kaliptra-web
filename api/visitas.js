"use strict";
const {config, limits, makeService} = require("../lib/visit-preview");
const {inviteConfig} = require("../lib/preview-invite");
const {returnConfig} = require("../lib/preview-return");
module.exports = async function visitas(req,res) {
  res.setHeader("Cache-Control","no-store");
  if (process.env.VERCEL_ENV !== "preview") return res.status(404).json({ok:false});
  if (!["GET","POST"].includes(req.method)) {
    res.setHeader("Allow","GET, POST");
    return res.status(405).json({ok:false});
  }
  const settings = config();
  if (!settings) return res.status(503).json({ok:false});
  const now = Date.now();
  if (req.method === "GET" && !req.query?.dia) return res.status(200).json({ok:true,...limits(now)});
  try {
    const service = makeService({...settings,invite:inviteConfig(),returnLinks:returnConfig()});
    if (req.method === "GET") {
      const slots = await service.availability(req.query.dia,now);
      return slots ? res.status(200).json({ok:true,slots}) : res.status(400).json({ok:false});
    }
    if (req.headers.origin !== "https://"+req.headers.host || req.headers["sec-fetch-site"] === "cross-site")
      return res.status(403).json({ok:false});
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"]||"") ||
        Number(req.headers["content-length"])>1536 || !req.body || typeof req.body!=="object")
      return res.status(400).json({ok:false});
    const {status,...data} = await service.reserve(req.body,now);
    return res.status(status).json({ok:status===200||status===201,...data});
  } catch {
    return res.status(502).json({ok:false});
  }
};
