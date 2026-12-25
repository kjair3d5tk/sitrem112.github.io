(function(){
  const program=new URLSearchParams(location.search).get('app');
  if (!['sige','tas','civil'].includes(program)||parent===window) return;
  const byId=id=>document.getElementById(id);
  const controller=()=>parent.mdtPhoneFor?.(program,window);
  let snapshot;
  let previousUid=null;
  let bound=false;
  function show(number='',label='') {controller()?.open(number,label);}
  function perform(action,value='',label='') {return controller()?.command(action,value,label);}
  function recall() {
    const number=byId('gest-telf')?.value.trim();
    if (number) return show(number,byId('gest-nombre')?.value);
    show();
    controller()?.press('redial');
  }
  function bind() {
    const bridge=controller();
    if (!bridge||bound) return;
    if (program==='civil') {
      const header=byId('panel-civil')?.querySelector('h2');
      if (!header||byId('mdt-civil-call')) return;
      const call=document.createElement('button');
      call.type='button';
      call.id='mdt-civil-call';
      call.style.cssText='font-size:13px;font-weight:700;background:white;color:#174266;padding:6px 12px;border-radius:4px;margin-left:20px;';
      call.textContent='Probar llamada entrante';
      call.onclick=()=>{
        const phone=byId('civil-telefono').value.trim();
        const name=byId('civil-nombre').value.trim();
        perform('incoming',phone||'600112112',name||'Alertante de prueba');
      };
      header.after(call);
      bound=true;
      return;
    }
    if (!byId('contenedor-lineas')) return;
    if (bridge.offline) {
      bound=Boolean(window.mdtSigeSidebar?.mount(bridge));
      return;
    }
    bound=true;
    const sidebar=window.mdtSigeSidebar?.mount(bridge);
    if (sidebar) window.actualizarInterfazCentralita=()=>controller()?.sync();
    const number=byId('gest-telf');
    if (number) {
      const shortcut=document.createElement('button');
      shortcut.type='button';
      shortcut.id='mdt-dial-caller';
      shortcut.style.cssText='float:right;color:#11436b;background:#fff;padding:1px 5px;border:1px solid #879aac;border-radius:2px;font:700 10px Arial';
      shortcut.innerHTML='<i class="fa-solid fa-phone"></i>';
      shortcut.title='Abrir teléfono con el número del alertante';
      shortcut.setAttribute('aria-label',shortcut.title);
      shortcut.onclick=()=>show(number.value,byId('gest-nombre')?.value);
      number.previousElementSibling.prepend(shortcut);
    }
    const originalAnswer=window.contestarLlamada;
    let boundCall=null;
    function includeCaller(line) {
      if (program!=='sige'||!line?.start||line.kind!=='civil'||boundCall===line.uid) return;
      const telephone=byId('gest-telf');
      const incident=byId('gest-incidente-id');
      if (!telephone||!incident||!/^\d+$/.test(incident.textContent.trim())||telephone.value.trim()) return;
      boundCall=line.uid;
      telephone.value=line.source;
      const name=byId('gest-nombre');
      if (name&&!name.value) name.value=line.label;
      const source=byId('gest-id-origen');
      if (source) source.value=line.source;
      telephone.dispatchEvent(new Event('input',{bubbles:true}));
      window.sigePendingIncludedCall={
        callId:line.uid,sourceId:line.source,ani:line.source,name:line.label,
        operator:byId('lbl-operador-activo')?.textContent.trim()||'Operador',
        dateTime:new Date(line.start).toLocaleString('es-ES'),ap:'N',en:'N'
      };
      window.sigeRenderIncludedCalls?.();
    }
    const incident=byId('gest-incidente-id');
    if (incident&&program==='sige') new MutationObserver(()=>{
      if (snapshot) includeCaller(snapshot.lines[snapshot.selected-1]);
    }).observe(incident,{childList:true,subtree:true,characterData:true});
    window.mdtDeskLines=state=>{
      sidebar?.display(state);
      const last=snapshot;
      snapshot=state;
      if (last&&last.selected===state.selected&&JSON.stringify(last.lines)===JSON.stringify(state.lines)) return;
      window.lineaActiva=state.selected;
      const active=state.lines[state.selected-1];
      for (const line of state.lines) {
        const status=!line.uid?'libre':line.status==='Espera'?'espera':line.status==='Entrante'?'entrante':'activa';
        window.estadoLineas[line.n]={estado:status,tipo:line.kind||null,idLlamada:line.source||null,destinoIntercom:line.label};
      }
      window.currentCallSource=active.source||null;
      const source=byId('gest-id-origen');
      if (source&&active.source) source.value=active.source;
      if (source&&!active.uid&&previousUid) source.value='';
      previousUid=active.uid;
      if (program==='sige'&&active.start&&active.kind==='civil') {
        window.lastCallSource=active.source;
        includeCaller(active);
      }
    };
    window.seleccionarLinea=n=>perform('select',n);
    window.toggleEspera=()=>perform('hold');
    window.ponerLineaEnEspera=n=>{if(snapshot.lines[n-1]?.status!=='Espera') perform('hold',n);};
    window.retomarLinea=n=>perform('select',n);
    window.conferenciaLineas23=()=>perform('conference');
    window.transferirLinea=()=>{show();controller()?.press('transfer');};
    window.colgarLlamada=n=>perform('hangup',n);
    window.rechazarLlamada=(id,source)=>{
      const pending=snapshot.lines.find(item=>item.status==='Entrante'&&item.source===String(source));
      if (pending) perform('hangup',pending.n);
    };
    window.rellamada=recall;
    window.iniciarLlamadaEnLinea=(kind,source)=>{
      const pending=snapshot.lines.find(row=>row.status==='Entrante'&&(!source||row.source===String(source)));
      if (pending) perform('answer',pending.n);
      else if (source) perform('dial',source);
      else show();
      return true;
    };
    window.contestarLlamada=(id,source)=>{
      if (snapshot.lines.some(row=>row.status==='Entrante'&&row.source===String(source))) return perform('answer',snapshot.lines.find(row=>row.source===String(source)).n);
      return originalAnswer?.(id,source);
    };
    window.tasRecallAlertante=(src,identifier,name)=>show(src||identifier,name);
    document.addEventListener('click',event=>{
      const control=event.target.closest('button');
      if (!control) return;
      if (control.matches('#tas-call-info-history button')) {
        const number=control.dataset.phone;
        if (number) {event.stopImmediatePropagation();show(number,control.dataset.caller);}
        return;
      }
    },true);
    if (program==='tas') {
      const recallBtn=byId('tas-recall');
      const refresh=()=>{
        const tel=byId('tas-caller-phone')?.textContent.trim();
        if (tel&&/^\+?[0-9][0-9 -]{2,}$/.test(tel)) {
          recallBtn.disabled=false;
          recallBtn.onclick=()=>show(tel,byId('tas-caller-name').textContent);
        }
      };
      if (recallBtn) {
        new MutationObserver(refresh).observe(byId('tas-caller-phone'),{childList:true});
        refresh();
      }
    }
    controller()?.sync();
  }
  window.addEventListener('DOMContentLoaded',async()=>{
    await window.ensureSigeTasShells?.();
    bind();
    if (!bound) window.addEventListener('sigeTasShellsReady',bind,{once:true});
  },{once:true});
})();
