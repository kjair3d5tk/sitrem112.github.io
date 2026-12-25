(function () {
  'use strict';
  if (new URLSearchParams(location.search).get('app') !== 'sige' || parent === window) return;

  const bridge = parent.mdtSigeModeFor?.('sige',window);
  if (!bridge) return;
  const byId = id=>document.getElementById(id);
  const currentId = ()=>byId('gest-incidente-id')?.textContent.trim() || '';
  const sessionActive = ()=>Boolean(window.sigeSession?.profile && window.sigeSession.application === 'SIGE');
  const field = id=>byId(id)?.value.trim() || '';
  const formOpen = ()=>!byId('seneca-area-crear')?.classList.contains('hidden');
  let dirty = false;
  let refresh;

  function update() {
    const button = byId('btn-sige-mode');
    if (!button) return;
    button.disabled = !sessionActive();
    const active = sessionActive() && bridge.active();
    button.setAttribute('aria-pressed',String(active));
    button.title = active ? 'Cerrar el GIS y salir de Modo 2' : 'Abrir GIS en una segunda pantalla';
  }

  function view() {
    if (!sessionActive()) return null;
    const id = formOpen() && /^\d+$/.test(currentId()) ? currentId() : '';
    if (!id || !window.sigeDraftToken) return {id,draft:null};
    const catalog = window.mdtMadridCatalog;
    const area = field('gest-municipio');
    const street = [field('gest-street-type'),field('gest-calle')].filter(Boolean).join(' ');
    const address = [street,field('gest-numero')].filter(Boolean).join(', ');
    const title = window.tipificacionActual;
    return {id,draft:{
      id,title:title && title !== 'PULSE PARA TIPIFICAR' ? title : 'Pendiente de tipificar',
      area,address,time:byId('gest-creacion-fecha')?.textContent.trim().split(/\s+/).pop(),
      operator:byId('lbl-operador-activo')?.textContent.trim(),priority:window.prioridadActual || '',
      groups:[],status:'incoming',point:catalog.point(window.mdtSigeAddress?.position())
        || catalog.resolve(street,area)?.point || null
    }};
  }

  function open(id,discard) {
    if (formOpen() && currentId() === id) return {opened:true};
    if (formOpen() && (dirty || window.sigeDraftToken) && !discard) return {confirm:true};
    if (!window.registro112Local?.some(row=>String(row.id) === id)) {
      window.dispatchEvent(new Event('mdt-preview-refresh'));
    }
    if (!window.registro112Local?.some(row=>String(row.id) === id)) return {message:'No se pudo cargar la ficha.'};
    window.abrirEdicionAviso(id,true);
    dirty = false;
    return {opened:true};
  }

  function sync() {
    clearTimeout(refresh);
    if (bridge.active()) refresh = setTimeout(()=>bridge.refresh(),100);
  }

  window.mdtSigeMode = {signedIn:sessionActive,update,view,open};
  window.addEventListener('DOMContentLoaded',async ()=>{
    await window.ensureSigeTasShells?.();
    const button = byId('btn-sige-mode');
    if (!button) return;
    button.addEventListener('click',()=>bridge.toggle());
    const session = byId('status-posicion');
    if (session) new MutationObserver(()=>{
      if (!sessionActive()) bridge.signOut();
      update();
    }).observe(session,{childList:true,subtree:true,characterData:true});
    const idLabel = byId('gest-incidente-id');
    new MutationObserver(()=>{dirty=false;sync();})
      .observe(idLabel,{childList:true,subtree:true,characterData:true});
    new MutationObserver(sync).observe(byId('seneca-area-crear'),{attributes:true,attributeFilter:['class']});
    new MutationObserver(sync).observe(byId('wizard-header-title'),{childList:true,subtree:true,characterData:true});
    const change = ()=>{dirty=true;sync();};
    byId('seneca-area-crear').addEventListener('input',change);
    byId('seneca-area-crear').addEventListener('change',change);
    window.addEventListener('mdt-sige-position',sync);
    window.addEventListener('mdt-sige-saved',()=>{dirty=false;sync();});
    window.addEventListener('mdt-preview-refresh',sync);
    update();
  },{once:true});
})();
