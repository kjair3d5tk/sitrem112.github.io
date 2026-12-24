(function(){
  const program=new URLSearchParams(location.search).get('app');
  if (!['sige','tas','intercom','resources','civil'].includes(program)||parent===window) return;
  const byId=id=>document.getElementById(id);
  const controller=()=>parent.mdtPhoneFor?.(program,window);
  let snapshot;
  let previousUid=null;
  function show(number='',label='') {controller()?.open(number,label);}
  function perform(action,value='',label='') {return controller()?.command(action,value,label);}
  function recall() {
    const number=byId('gest-telf')?.value.trim();
    if (number) return show(number,byId('gest-nombre')?.value);
    show();
    controller()?.press('redial');
  }
  function bind() {
    if (!controller()) return;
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
      return;
    }
    if (!byId('contenedor-lineas')||byId('mdt-open-phone')) return;
    const header=byId('contenedor-lineas').previousElementSibling;
    const open=document.createElement('button');
    open.id='mdt-open-phone';
    open.type='button';
    open.style.cssText='float:right;color:#11436b;background:#fff;padding:1px 5px;border:1px solid #879aac;border-radius:2px;letter-spacing:0;font:700 10px Arial';
    open.innerHTML='<i class="fa-solid fa-phone"></i> Teléfono';
    open.onclick=event=>{event.preventDefault();show();};
    header.prepend(open);
    const number=byId('gest-telf');
    if (number) {
      const shortcut=open.cloneNode(true);
      shortcut.id='mdt-dial-caller';
      shortcut.innerHTML='<i class="fa-solid fa-phone"></i>';
      shortcut.title='Abrir teléfono con el número del alertante';
      shortcut.setAttribute('aria-label',shortcut.title);
      shortcut.onclick=()=>show(number.value,byId('gest-nombre')?.value);
      number.previousElementSibling.prepend(shortcut);
    }
    const originalRefresh=window.actualizarInterfazCentralita;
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
      originalRefresh?.();
      for (const line of state.lines) {
        const button=byId('btn-linea-'+line.n);
        if (!button) continue;
        const label=button.lastElementChild;
        if (label) label.textContent=line.status.toUpperCase();
        if (line.status==='Entrante') button.style.backgroundColor='#dcfce7';
        button.title=line.label+' '+line.number;
      }
      const source=byId('gest-id-origen');
      if (source&&active.source) source.value=active.source;
      if (source&&!active.uid&&previousUid) source.value='';
      previousUid=active.uid;
      const waiting=byId('btn-espera');
      if (waiting) waiting.disabled=!active.start;
      const transfer=byId('btn-transferir');
      if (transfer) transfer.disabled=!active.start;
      const conf=byId('btn-conferencia');
      if (conf) conf.disabled=state.lines.filter(line=>line.start).length<2;
      const queue=byId('incoming-calls');
      if (queue) {
        for (const elem of queue.querySelectorAll('.desk-ring')) elem.remove();
        for (const line of state.lines.filter(row=>row.status==='Entrante')) {
          const card=document.createElement('button');
          card.type='button';
          card.className='desk-ring w-full bg-green-700 text-white p-2 mb-1 font-bold';
          card.textContent='L'+line.n+' · '+line.number+' · CONTESTAR';
          card.onclick=()=>perform('answer',line.n);
          queue.prepend(card);
        }
      }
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
    window.llamarIntercom=target=>controller()?.agency(target);
    window.colgarIntercom=n=>perform('hangup',n);
    window.tasRecallAlertante=(src,identifier,name)=>show(src||identifier,name);
    document.addEventListener('click',event=>{
      const control=event.target.closest('button');
      if (!control) return;
      if (control.matches('#tas-call-info-history button')) {
        const number=control.dataset.phone;
        if (number) {event.stopImmediatePropagation();show(number,control.dataset.caller);}
        return;
      }
      if (control.closest('.desk-ring')) return;
      if (control.matches('#gest-id-origen ~ button')) {
        event.stopImmediatePropagation();
        const keys=Array.from(control.parentElement.querySelectorAll('button'));
        const i=keys.indexOf(control);
        if (i===0) {
          const pending=snapshot.lines.find(row=>row.status==='Entrante');
          if (pending) perform('answer',pending.n);
          else if (snapshot.lines[snapshot.selected-1].uid) perform('select',snapshot.selected);
          else show();
        } else if (i===1) recall();
        else perform('hangup');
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
    if (!byId('mdt-open-phone')) window.addEventListener('sigeTasShellsReady',bind,{once:true});
  },{once:true});
})();
