(function () {
  'use strict';

  const id = new URLSearchParams(location.search).get('app');
  const api = window.parent !== window ? window.parent.mdtDesktopPreview?.connect(id,window) : null;
  if (!api) return;
  const {context} = api;
  const resource='mdt-browser-demo.invalid';
  const originalFetch=window.fetch.bind(window);
  const send=(action,fields={})=>window.dispatchEvent(new MessageEvent('message',{data:structuredClone({action,...fields}),origin:location.origin}));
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
  function board() {
    const states=['Pendiente','Asignado','En intervención','Finalizado'];
    let current=0,currentState=0;
    function boardIncidents() {
      const incidents=api.board();
      return id==='fireBoard'?incidents.filter(row=>!['Finalizado','Archivado'].includes(row.status)):incidents;
    }
    function render() {
      const incidents=boardIncidents();
      current=Math.min(current,Math.max(0,incidents.length-1));
      send('tas_board_render',{
        profile:id==='fireBoard'?'BOMBEROS C.M':context.profile,
        incidents,
        states,selectedIncident:current+1,selectedState:currentState+1,interactive:true
      });
    }
    window.addEventListener('mdt-preview-refresh',render);
    document.addEventListener('keydown',event=>{
      const incidents=boardIncidents();
      if (event.key==='ArrowDown') current=Math.max(0,Math.min(incidents.length-1,current+1));
      else if (event.key==='ArrowUp') current=Math.max(0,current-1);
      else if (event.key==='ArrowRight') currentState=(currentState+1)%states.length;
      else if (event.key==='ArrowLeft') currentState=(currentState+states.length-1)%states.length;
      else if (event.key==='Enter'&&incidents[current]) api.updateBoard(incidents[current].id,states[currentState],send);
      else return;
      event.preventDefault();
      render();
    });
    document.querySelector('#incident-rows')?.addEventListener('click',event=>{
      const row=event.target.closest('tr');
      if (!row) return;
      const number=Number(row.querySelector('td')?.textContent);
      const incidents=boardIncidents();
      const index=incidents.findIndex(item=>item.id===number);
      if (index>=0) {current=index;render();}
    });
    render();
  }
  function crews() {
    const park=document.querySelector('#crew-park');
    const title=document.querySelector('#crew-heading');
    const lists=[...document.querySelectorAll('[data-crew-list]')];
    function update() {
      title.textContent='ASIGNACIÓN DE DOTACIÓN - '+park.value;
      const assignments=api.crews().filter(row=>row.park===park.value);
      for (const list of lists) {
        list.replaceChildren();
        const members=assignments.filter(row=>row.group===list.dataset.crewList);
        for (const member of members.length?members:[{plate:'---',rank:'SIN ASIGNAR'}]) {
          const label=document.createElement('strong');
          label.textContent=member.plate;
          const rank=document.createElement('small');
          rank.textContent=member.rank;
          list.append(label,rank);
        }
      }
    }
    park.addEventListener('change',update);
    document.querySelector('#crew-tools').addEventListener('click',event=>{
      const button=event.target.closest('button');
      if (button) api.setCrew(park.value,button.value);
    });
    window.addEventListener('mdt-preview-refresh',update);
    update();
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
      if (event.key==='Escape'&&['onSamur','onSumma','onFire','summaMobile','civil','medicalConfig'].includes(id)) api.window('close');
    });
  }
  async function program() {
    document.body.classList.add('mdt-browser-program');
    const route=context.route;
    const opening=route.action;
    setWindowBehavior();
    if (opening) {
      const attendant=Object.values(api.units())[0]?.callsign;
      const startup={};
      if (route.service) Object.assign(startup,{service:route.service,callsign:attendant||(route.service==='samur'?'SAMUR-21':'SUMMA-08')});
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
      if (id==='resources') window.recursosLateralToggle?.();
      records();
    }
    window.addEventListener('mdt-preview-refresh',records);
  }
  window.addEventListener('DOMContentLoaded',async ()=>{
    try {
      if (id==='crewsBoard') crews();
      else if (context.route.page==='tas_board.html') board();
      else await program();
      window.mdtNativeReady=true;
      api.ready();
    } catch (error) {
      console.error('Error al montar el programa',id,error);
    }
  },{once:true});
})();
