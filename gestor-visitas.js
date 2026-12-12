"use strict";
(() => {
  const get=x=>document.getElementById("gestor-"+x);
  const form=get("form"), key=get("key"), list=get("prospects"), submit=get("submit"),
    status=get("status"), filter=get("filter"), result=get("result");
  let rows=[], secret="";
  async function action(action, reference) {
    const response=await fetch("/api/enlaces-visita",{method:"POST",headers:{"Content-Type":"application/json","X-Kaliptra-Gestor":secret},
      body:JSON.stringify({action,reference}),signal:AbortSignal.timeout(11_000)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok || !data.ok)throw new Error(response.status===401?"La clave no coincide.":response.status===503?"El gestor todavía no está configurado.":"No se pudo completar. Inténtalo de nuevo.");
    return data;
  }
  function render() {
    list.replaceChildren();
    const query=filter.value.trim().toLowerCase();
    for(const row of rows.filter(r=>r.reference.toLowerCase().includes(query)||r.property.toLowerCase().includes(query))){
      const card=document.createElement("section");
      card.className="visit-panel";
      const title=document.createElement("h2"); title.textContent=row.property;
      const ref=document.createElement("p"); ref.textContent=row.reference;
      const copy=document.createElement("button"); copy.type="button"; copy.className="primary"; copy.textContent="Copiar enlace para agendar";
      const fallback=document.createElement("input"); fallback.hidden=true; fallback.readOnly=true; fallback.setAttribute("aria-label","Enlace de agenda");
      copy.addEventListener("click",async()=>{
        copy.disabled=true;
        try {
          const data=await action("issue",row.reference);
          const url=new URL(data.path,location.origin);
          if(url.origin!==location.origin||!url.hash.startsWith("#agenda="))throw new Error("No se pudo preparar el enlace.");
          try {await navigator.clipboard.writeText(url.href); status.textContent="Enlace copiado. Ya puedes pegarlo en WhatsApp.";}
          catch {fallback.hidden=false;fallback.value=url.href;fallback.focus();fallback.select();status.textContent="Selecciona y copia el enlace."; }
        } catch(e){status.textContent=e.message;}
        finally{copy.disabled=false;}
      });
      card.append(title,ref,copy,fallback);
      list.append(card);
    }
    if(!list.children.length){const p=document.createElement("p");p.textContent="No hay prospectos de prueba que coincidan.";list.append(p);}
  }
  filter.addEventListener("input",render);
  form.addEventListener("submit",async e=>{
    e.preventDefault(); submit.disabled=true; result.hidden=true; list.replaceChildren();
    if(key.value)secret=key.value;
    key.value="";
    status.textContent="Cargando…";
    try {const data=await action("list"); rows=data.items; result.hidden=false; render(); status.textContent="";}
    catch(e){secret=""; status.textContent=e.message;}
    finally{submit.disabled=false;}
  });
})();
