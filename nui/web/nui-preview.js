(function () {
  'use strict';

  const id = new URLSearchParams(location.search).get('app');
  const api = window.parent !== window ? window.parent.mdtDesktopPreview?.connect(id,window) : null;
  if (!api) return;
  const {context} = api;
  const resource='mdt-browser-demo.invalid';
  const originalFetch=window.fetch.bind(window);
  const send=(action,fields={})=>window.dispatchEvent(new MessageEvent('message',{data:JSON.parse(JSON.stringify({action,...fields})),origin:location.origin}));
  window.GetParentResourceName=()=>resource;
  window.fetch=async (input,init)=>{
    const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.href);
    if (url.hostname!==resource) return originalFetch(input,init);
    let data={};
    try { if (typeof init?.body==='string') data=JSON.parse(init.body)||{}; } catch { /* Algunos callbacks solo envían texto. */ }
    const reply=await api.request(decodeURIComponent(url.pathname.slice(1)),data,send);
    return new Response(JSON.stringify(reply),{status:200,headers:{'Content-Type':'application/json; charset=utf-8'}});
  };
  window.addEventListener('pointerdown',()=>api.active());
  function records() {
    send('cargar_registro_112',{datos:api.records()});
    send('sync_units',{units:api.units()});
  }
  function regionalFields() {
    const catalog=window.mdtMadridCatalog;
    const byId=id=>document.getElementById(id);
    for (const id of ['gest-municipio','civil-municipio','sitrem-new-municipality']) catalog.attachMunicipalities(byId(id));
    for (const [street,municipality,type] of [
      ['civil-ubicacion','civil-municipio','civil-tipo-via'],
      ['sitrem-call-street-name','sitrem-call-municipality','sitrem-call-street-type']
    ]) catalog.attach(byId(street),byId(municipality),byId(type));
    if (byId('gest-calle')) window.mdtSigeAddress?.mount();
    document.addEventListener('focusin',event=>{
      if (['sucede-new-address','sucede-new-district'].includes(event.target.id)) {
        catalog.attachMunicipalities(byId('sucede-new-district'));
        catalog.attach(byId('sucede-new-address'),byId('sucede-new-district'));
      }
    });
  }
  function setWindowBehavior() {
    const originalChange=window.changeTab;
    window.mdtAppManagerHasAccess=tab=>api.mayUseTab(tab);
    window.mdtAppManagerCanOpen=tab=>api.mayUseTab(tab);
    window.changeTab=function(tab) {
      if (tab==='home'&&context.route.tab!=='home'&&window.lastTabletTab&&window.lastTabletTab!=='home') {
        api.window('min');
        return;
      }
      return originalChange?.(tab);
    };
    window.mdtMinimizeDesktopWindow=()=>api.window('min');
    window.mdtToggleDesktopWindowMaximize=()=>api.window('max');
    window.closeMDT=()=>api.window('close');
    window.minimizarSige=window.minimizarTas=()=>api.window('min');
    window.maximizarSige=window.maximizarTas=()=>api.window('max');
    document.addEventListener('click',event=>{
      if (!event.target.closest('.mdt-desktop-window-close,.tas-window-close')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      api.window('close');
    },true);
    window.addEventListener('keydown',event=>{
      if (event.key==='Escape'&&['summaMobile','civil'].includes(id)) api.window('close');
    });
    if (context.route.nativeFrame) {
      document.addEventListener('pointerdown',event=>{
        const title=event.target.closest('.mdt-desktop-titlebar,.tas-main-titlebar');
        if (!title||event.button!==0||event.target.closest('button,input,select')) return;
        api.dragStart(event.screenX,event.screenY);
        title.setPointerCapture(event.pointerId);
        title.onpointermove=move=>api.drag(move.screenX,move.screenY);
        title.onlostpointercapture=()=>{title.onpointermove=null;api.dragEnd();};
      });
      document.addEventListener('dblclick',event=>{
        if (event.target.closest('.mdt-desktop-titlebar,.tas-main-titlebar')&&!event.target.closest('button')) api.window('max');
      });
    }
  }
  async function program() {
    document.body.classList.add('mdt-browser-program');
    document.body.dataset.mdtProgram=id;
    const route=context.route;
    const opening=route.action;
    setWindowBehavior();
    if (opening) {
      const attendant=Object.values(api.units())[0]?.callsign;
      const startup={};
      if (id==='summaMobile') Object.assign(startup,{authenticated:false,resource:attendant||'SUMMA-08'});
      send(opening,startup);
      records();
    } else {
      send('open',{nombre:context.name,rango:9,rangoLabel:'Puesto de prueba',job:context.job});
      if (id==='originalManager') window.openMdtAppManager?.();
      else window.changeTab(route.tab);
      if (id==='tas'||id==='sige'||id==='intercom') {
        await window.ensureSigeTasShells?.();
        if (route.tab==='tas') {
          window.sigeSession.profile=context.profile;
          window.sigeSession.application='TAS';
          window.aplicarSesionTAS?.(context.profile);
        }
        if (id==='intercom'&&route.tab==='gestion112') {
          await window.sigePrepararAcceso?.('SIGE');
          window.seleccionarPosicion?.('OPERADOR');
        }
      }
      if (id==='staff') window.cargarPlantilla?.();
      if (id==='history') window.cargarHistorialTab?.();
      if (id==='resources') {
        window.recursosLateralToggle?.();
        const close=document.querySelector('#recursos-side-panel .rl-titlebar button');
        if (close) close.onclick=()=>api.window('close');
      }
      records();
    }
    if (route.regional) {
      const loaded=await Promise.allSettled([api.regionalData(),window.mdtMadridCatalog.load()]);
      if (loaded[1].status==='fulfilled') regionalFields();
      records();
    }
    window.addEventListener('mdt-preview-refresh',records);
  }
  window.addEventListener('DOMContentLoaded',async ()=>{
    try {
      await program();
      window.mdtNativeReady=true;
      api.ready();
    } catch (error) {
      console.error('Error al montar el programa',id,error);
    }
  },{once:true});
})();
