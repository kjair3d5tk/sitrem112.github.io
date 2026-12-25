(function () {
  'use strict';
  const byId = id=>document.getElementById(id);
  const bridge = parent !== window && parent.mdtSigeModeFor?.('sigeMap',window);
  const status = byId('gis-status');
  if (!bridge) {
    status.textContent = 'Abre este visor desde Modo 2 en SIGE.';
    return;
  }

  const catalog=window.mdtMadridCatalog;
  const regional=window.mdtMadridMap;
  const states={incoming:'Recepción / tipificación',open:'Agencias pendientes',closed:'Finalizado'};
  const main=regional.create(byId('gis-map'),{zoomSnap:.25});
  L.control.scale({imperial:false}).addTo(main);
  const overview=L.map(byId('gis-overview'),{zoomControl:false,attributionControl:false,dragging:false,scrollWheelZoom:false,
    doubleClickZoom:false,boxZoom:false,keyboard:false,touchZoom:false,zoomSnap:.25});
  const nearby=L.map(byId('gis-proximity'),{minZoom:6,zoomSnap:.25,zoomControl:false,dragging:false,scrollWheelZoom:false,
    doubleClickZoom:false,boxZoom:false,keyboard:false,touchZoom:false});
  regional.addBase(nearby);
  overview.fitBounds(regional.bounds);
  nearby.fitBounds(regional.bounds);
  catalog.loadBoundaries().then(data=>L.geoJSON(data,{
    style:{color:'#62819b',weight:1,fillColor:'#93abc1',fillOpacity:.4,interactive:false}
  }).addTo(overview)).catch(()=>{});
  const viewport=L.rectangle(main.getBounds(),{color:'#245e8c',weight:2,fillOpacity:.07,interactive:false}).addTo(overview);
  main.on('moveend',()=>viewport.setBounds(main.getBounds()));
  overview.on('click',event=>main.panTo(event.latlng));

  const pins=L.layerGroup().addTo(main);
  const proximityPin=L.layerGroup().addTo(nearby);
  const rows=byId('gis-rows');
  const search=byId('gis-search');
  const discard=byId('gis-discard');
  const filters=Array.from(document.querySelectorAll('[data-filter]'));
  let filter='all';
  let snapshot={selected:'',incidents:[]};
  let lastLocation='';
  let pending='';
  let message='';
  let firstLayout=true;
  const dateFormat=new Intl.DateTimeFormat('es-ES',{dateStyle:'short',timeZone:'Europe/Madrid'});

  function locate(row) {
    if (row?.point) main.setView(row.point,Math.max(15,main.getZoom()),{animate:false});
  }

  function pinFor(row,layer,interactive) {
    const marker=L.marker(row.point,{
      icon:L.divIcon({className:'gis-marker',html:'<span></span>',iconSize:[15,15],iconAnchor:[7,7]}),
      title:'Expediente '+row.id,alt:'Abrir expediente '+row.id,
      keyboard:interactive,interactive,zIndexOffset:row.id===snapshot.selected?1000:0
    }).addTo(layer);
    const element=marker.getElement();
    element.dataset.state=row.status;
    element.dataset.current=String(row.id===snapshot.selected);
    element.dataset.incident=row.id;
    if (interactive) {
      element.setAttribute('role','button');
      element.setAttribute('aria-label','Abrir expediente '+row.id);
      const label=document.createElement('span');
      label.textContent=row.id+' · '+row.title+' · '+states[row.status];
      marker.bindTooltip(label,{direction:'top',offset:[0,-8]}).on('click',()=>select(row.id));
    }
  }

  function tickMap() {
    const row=snapshot.incidents.find(item=>item.id===snapshot.selected);
    const label=row ? (row.area || row.address || 'Expediente '+row.id) : 'Selecciona un aviso';
    byId('gis-location').textContent=label+(row&&!row.point?' · Sin ubicación':'');
    byId('gis-location').title=byId('gis-location').textContent;
    byId('gis-locate').disabled=!row?.point;
    const location=row?.point ? row.id+':'+row.point.join(',') : '';
    if (location===lastLocation) return;
    lastLocation=location;
    proximityPin.clearLayers();
    if (row?.point) {
      pinFor(row,proximityPin,false);
      nearby.setView(row.point,16);
      locate(row);
    } else nearby.fitBounds(regional.bounds);
  }

  function render() {
    const focus=document.activeElement?.dataset.case;
    const query=catalog.norm(search.value);
    const matches=snapshot.incidents.filter(row=>!query
      || catalog.norm([row.id,row.title,row.area,row.address,...row.groups].join(' ')).includes(query));
    const visible=matches.filter(row=>filter==='all'||row.status===filter);
    for (const button of filters) {
      const mode=button.dataset.filter;
      button.setAttribute('aria-pressed',String(mode===filter));
      button.querySelector('span').textContent=mode==='all'?matches.length:matches.filter(row=>row.status===mode).length;
    }
    const fragment=document.createDocumentFragment();
    for (const row of visible) {
      const line=document.createElement('tr');
      line.dataset.id=row.id;
      line.dataset.state=row.status;
      line.dataset.current=String(row.id===snapshot.selected);
      const day=new Date(row.date);
      const time=[!Number.isNaN(day.getTime())?dateFormat.format(day):'',row.time].filter(Boolean).join(' ');
      const cells=[time,row.id,row.operator,row.title,row.priority===''?'—':'P'+String(row.priority).replace(/^P/i,''),row.area,row.address,row.groups.join(' · '),states[row.status]];
      cells.forEach((value,index)=>{
        const cell=line.insertCell();
        if (index!==1) cell.textContent=value||'—';
        else {
          const button=document.createElement('button');
          button.type='button';
          button.dataset.case=row.id;
          button.textContent=row.id;
          button.setAttribute('aria-label','Abrir expediente '+row.id);
          if (row.id===snapshot.selected) button.setAttribute('aria-current','true');
          cell.append(button);
        }
      });
      fragment.append(line);
    }
    if (!visible.length) {
      const line=document.createElement('tr');
      const cell=line.insertCell();
      cell.colSpan=9;
      cell.className='gis-empty';
      cell.textContent='Sin incidentes con estos filtros.';
      fragment.append(line);
    }
    rows.replaceChildren(fragment);
    if (focus) Array.from(rows.querySelectorAll('button')).find(button=>button.dataset.case===focus)?.focus({preventScroll:true});
    pins.clearLayers();
    for (const row of visible) if (row.point) pinFor(row,pins,true);
    tickMap();
    status.textContent=message || (visible.length+' avisos · '+visible.filter(row=>!row.point).length+' sin ubicación en el mapa');
  }

  function refresh() {
    const current=bridge.data();
    if (!current) {
      status.textContent='SIGE se ha desconectado.';
      return;
    }
    if (current.selected!==snapshot.selected && message && !message.startsWith('Expediente '+current.selected+' ')) message='';
    snapshot=current;
    render();
  }

  function select(id,confirmed=false) {
    bridge.active();
    const result=bridge.select(id,confirmed);
    if (result?.confirm) {
      pending=id;
      discard.returnValue='cancel';
      if (!discard.open) discard.showModal();
      return;
    }
    message=result?.opened?'Expediente '+id+' abierto en SIGE.':result?.message||'No se pudo abrir el expediente en SIGE.';
    refresh();
    if (result?.opened) locate(snapshot.incidents.find(row=>row.id===id));
  }

  rows.addEventListener('click',event=>{
    const row=event.target.closest('tr[data-id]');
    if (row) select(row.dataset.id);
  });
  discard.addEventListener('close',()=>{
    if (discard.returnValue==='open'&&pending) select(pending,true);
    pending='';
  });
  for (const button of filters) button.addEventListener('click',()=>{
    filter=button.dataset.filter;
    message='';
    render();
  });
  search.addEventListener('input',()=>{message='';render();});
  byId('gis-region').addEventListener('click',()=>main.fitBounds(regional.bounds));
  byId('gis-locate').addEventListener('click',()=>locate(snapshot.incidents.find(row=>row.id===snapshot.selected)));
  window.addEventListener('mdt-preview-refresh',refresh);
  window.addEventListener('pointerdown',bridge.active);
  new ResizeObserver(()=>{
    for (const map of [main,overview,nearby]) map.invalidateSize({pan:false});
    if (overview.getContainer().clientWidth) overview.fitBounds(regional.bounds);
    if (firstLayout && main.getContainer().clientHeight) {
      firstLayout=false;
      if (!lastLocation) {
        main.fitBounds(regional.bounds);
        nearby.fitBounds(regional.bounds);
      }
    }
  }).observe(document.querySelector('.gis-maps'));
  refresh();
  window.mdtNativeReady=true;
  bridge.ready();
})();
