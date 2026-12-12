"use strict";
(() => {
  const get = id => document.getElementById("visit-preview-"+id);
  const dialog = document.getElementById("detail");
  const open = get("open"), form = get("panel"), day = get("day"), hour = get("hour"), submit = get("submit"), status = get("status");
  const time = new Intl.DateTimeFormat("es-MX",{hour:"numeric",minute:"2-digit",timeZone:"America/Mexico_City"});
  const date = new Intl.DateTimeFormat("es-MX",{weekday:"long",day:"numeric",month:"long",timeZone:"America/Mexico_City"});
  let property, version=0, loading=false, requestId=null, pendingVisit=null, returnProof=null;
  const fromLink = location.hash.startsWith("#agenda=") ? location.hash.slice(8) : null;
  let resolving = Boolean(fromLink);
  if (fromLink) history.replaceState(history.state,"",location.pathname+location.search);
  const show = message => { status.textContent=message; };
  const ready = () => { submit.disabled=loading || !hour.value; };
  const clearHours = () => {
    hour.replaceChildren(new Option("Selecciona una hora",""));
    hour.disabled=true; ready();
  };
  const scrollToForm = () => form.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  dialog.addEventListener("kaliptra:property", e=>{
    version++; property=e.detail.id; loading=false; requestId=null; pendingVisit=null; returnProof=null;
    document.getElementById("next-step-title").textContent="¿Cómo quieres continuar?";
    form.hidden=true; open.setAttribute("aria-expanded","false");
    form.reset(); day.min=""; day.max=""; day.disabled=false; submit.textContent="Confirmar visita de prueba"; clearHours(); show("");
  });
  async function request(url, init) {
    const response=await fetch(url,{...init,signal:AbortSignal.timeout(32000)});
    return {response, data:await response.json().catch(()=>({}))};
  }
  async function hours() {
    const at=++version, value=day.value;
    loading=false; requestId=null; pendingVisit=null; clearHours();
    if (!value) { show("Selecciona un día."); return; }
    show("Consultando horarios…");
    try {
      const {response,data}=await request("/api/visitas?dia="+encodeURIComponent(value));
      if (at!==version) return;
      if (!response.ok || !Array.isArray(data.slots)) throw new Error();
      for (const s of data.slots) hour.add(new Option(time.format(new Date(s.start)),s.start));
      hour.disabled=!data.slots.length;
      show(data.slots.length ? "Selecciona una hora disponible." : "No hay horarios libres para este día.");
    } catch {
      if (at===version) show("No pudimos consultar el calendario. Elige el día de nuevo.");
    }
  }
  async function toggleAgenda(){
    form.hidden=!form.hidden;
    open.setAttribute("aria-expanded",String(!form.hidden));
    if (form.hidden) return;
    get("notice").textContent = !returnProof && open.dataset.inviteProof
      ? "Prueba privada. Al confirmar, Google Calendar enviará una invitación a tu correo. La visita dura 40 min (hora de Querétaro)."
      : "Prueba privada. La visita dura 40 min (hora de Querétaro). No se enviarán correos ni mensajes.";
    scrollToForm(); day.focus({preventScroll:true});
    if(day.min) return;
    const at=version;
    show("Abriendo agenda…");
    try {
      const {response,data}=await request("/api/visitas");
      if (at!==version) return;
      if (!response.ok || !data.min || !data.max) throw new Error();
      day.min=data.min; day.max=data.max; day.value=data.min;
      await hours();
    } catch {
      if (at===version) show("No pudimos abrir la agenda. Cierra y vuelve a abrir.");
    }
  }
  open.addEventListener("click",toggleAgenda);
  dialog.addEventListener("kaliptra:property",async e=>{
    if(!resolving)return;
    resolving=false;
    const at=version;
    const contact=document.getElementById("property-contact");
    const message=document.getElementById("contact-status");
    try {
      const {response}=await request("/api/enlaces-visita",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"resolve",property:e.detail.id,token:fromLink})});
      if(version!==at||!dialog.open)return;
      contact.open=true;
      if(!response.ok) {
        message.textContent=response.status===410?"Este enlace no es válido o caducó. Pide uno nuevo a Kaliptra.":"No pudimos abrir el enlace. Intenta de nuevo desde WhatsApp.";
        return;
      }
      returnProof=fromLink;
      document.getElementById("contact-form").hidden=true;
      document.getElementById("contact-options").hidden=false;
      document.getElementById("next-step-title").textContent="Agenda tu visita";
      for(const element of document.querySelectorAll("#contact-options .contact-options > :not(#visit-preview-open)")) element.hidden=true;
      open.hidden=false;
      message.textContent="Tus datos ya están registrados. Elige el horario.";
      await toggleAgenda();
      if(returnProof===fromLink && dialog.open && !form.hidden) {scrollToForm(); day.focus({preventScroll:true});}
    } catch {if(at===version && dialog.open){contact.open=true;message.textContent="No pudimos abrir el enlace. Intenta de nuevo desde WhatsApp.";}}
  });
  day.addEventListener("change",hours);
  hour.addEventListener("change",()=>{requestId=null;pendingVisit=null;ready();});
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    if(loading||!property||!hour.value||!form.reportValidity()) return;
    const at=version;
    requestId ||= crypto.randomUUID();
    const dataToSend=pendingVisit||{day:day.value,start:hour.value,propiedad_id:property,folio:requestId,inviteProof:returnProof?null:(open.dataset.inviteProof||null),returnProof};
    loading=true; ready(); day.disabled=true; hour.disabled=true;
    show("Confirmando con Google Calendar…");
    try {
      const {response,data}=await request("/api/visitas",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(dataToSend)});
      if (at!==version) return;
      if(response.status===202){
        pendingVisit=dataToSend;
        submit.textContent="Consultar el estado de la cita";
        show("Estamos verificando la cita. Consulta el estado sin volver a reservar.");
        return;
      }
      if(response.status===410){
        show(returnProof?"Este enlace ya se usó para reservar una visita.":"La invitación de prueba ya se generó. Revisa tu correo y calendario.");
        pendingVisit=null; clearHours(); day.value=""; return;
      }
      if(response.status===403){
        show(returnProof?"El enlace venció. Pide uno nuevo a Kaliptra.":"Vuelve a abrir la ficha y registra otra vez el correo de prueba para renovar el acceso.");
        pendingVisit=null; clearHours(); day.value=""; return;
      }
      if(response.status===409) { day.disabled=false; await hours(); if(version===at+1 && day.value===dataToSend.day) show("Ese horario ya no está disponible. Elige otro."); return; }
      if(!response.ok||!data.ok||!data.start) throw new Error();
      show("Visita de prueba confirmada: "+date.format(new Date(data.start))+", "+time.format(new Date(data.start))+(data.invited?" Revisa tu correo para aceptar la invitación.":""));
      pendingVisit=null; clearHours(); day.value="";
    } catch {
      if(at===version){
        pendingVisit=dataToSend;
        show("No pudimos confirmar todavía. Vuelve a consultar sin crear otra reserva.");
      }
    } finally {
      if(at===version){
        loading=false; ready();
        day.disabled=Boolean(pendingVisit);
        hour.disabled=Boolean(pendingVisit)||!hour.value;
        submit.textContent=pendingVisit?"Consultar el estado de la cita":"Confirmar visita de prueba";
      }
    }
  });
})();
