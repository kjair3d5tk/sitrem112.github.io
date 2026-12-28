// Parques de referencia. Los indicativos y dotaciones proceden exclusivamente de la partida.
// © OpenStreetMap contributors · ODbL. Fuentes: ../data/madrid-v1.md
const referenceParks=[
  ['Alcorcón',40.334537,-3.831914],
  ['Navacerrada',40.740161,-4.004481],
  ['Tres Cantos',40.612845,-3.719594],
  ['Collado Villalba',40.641509,-4.004398],
  ['El Escorial',40.578317,-4.127268],
  ['Las Rozas',40.521074,-3.883946],
  ['Lozoyuela',40.933913,-3.627005],
  ['Valdemoro',40.174477,-3.670214],
  ['Aranjuez',40.025298,-3.612315],
  ['Alcalá de Henares',40.488447,-3.384361],
  ['Torrejón de Ardoz',40.444454,-3.486617],
  ['Alcobendas',40.534977,-3.620453],
  ['Pozuelo de Alarcón',40.42255,-3.804874],
  ['Leganés',40.337645,-3.766919],
  ['Móstoles',40.321879,-3.857915],
  ['Villaviciosa de Odón',40.349883,-3.906692],
  ['Getafe',40.314735,-3.740008],
  ['Parla',40.247518,-3.760628],
  ['Arganda del Rey',40.313915,-3.491853],
  ['Coslada',40.439809,-3.542404],
  ['Aldea del Fresno',40.319527,-4.19035],
  ['San Martín de Valdeiglesias',40.3582,-4.376266],
  ['Fuenlabrada',40.294603,-3.817617]
];

let desk;
const formatDistance=m=>m<1000?Math.round(m)+' m':(m/1000).toLocaleString('es-ES',{maximumFractionDigits:1,minimumFractionDigits:1})+' km';
const text=(tag,cls,value)=>{
  const el=document.createElement(tag);
  el.className=cls;
  el.textContent=value??'';
  return el;
};

export function openCecopGis(root,read) {
  if (!root) return;
  if (!desk||desk.root!==root) {
    desk?.dispose();
    desk=createDesk(root,read);
  }
  desk.show();
}
function createDesk(root,read) {
  const panel=document.createElement('section');
  panel.hidden=true;
  panel.className='fire-gis';
  panel.setAttribute('aria-label','GIS de Bomberos');
  panel.innerHTML='<header><button id="cecop-gis-close" type="button">‹ Volver a CECOP</button>'+
    '<strong>GIS · Bomberos C.M.</strong><span class="fire-live"></span>'+
    '<button type="button" class="fire-fit">Ver región</button></header>'+
    '<aside><nav><button data-fire-tab="unit">Recursos</button><button data-fire-tab="park">Parques</button>'+
    '<button data-fire-tab="case">Avisos</button></nav>'+
    '<input type="search" aria-label="Buscar en el GIS" placeholder="Buscar recurso o parque">'+
    '<div class="fire-rows"></div><div class="fire-footer"></div></aside>'+
    '<div class="fire-view"><div class="fire-map"></div><div class="fire-info" hidden></div></div>';
  root.appendChild(panel);
  const el=selector=>panel.querySelector(selector);
  const filter=el('input'),list=el('.fire-rows'),details=el('.fire-info');
  const map=L.map(el('.fire-map'),{minZoom:8,maxZoom:19,zoomSnap:.25,maxBounds:[[39.55,-4.95],[41.5,-2.61]]});
  const baseLayer=window.mdtMadridMap.addBase(map);
  const layers=L.layerGroup().addTo(map);
  const lines=L.layerGroup().addTo(map);
  const markers=new Map();
  const labels=new Map();
  let interval,tab='unit',selected='',follow=false,previous='',items=[];
  let summaryKey='';
  map.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · <a href="https://www.comunidad.madrid/seguridad-emergencias-asem-112/bomberos-comunidad-madrid" target="_blank" rel="noopener">Parques CM</a>');
  const bounds=()=>map.fitBounds(window.mdtMadridMap.bounds,{padding:[10,10],animate:false});
  let redraw=false;
  baseLayer.on('tileerror',()=>{
    if (redraw) return;
    redraw=true;
    window.mdtMadridCatalog.loadBoundaries().then(data=>L.geoJSON(data,{
      style:{color:'#95acb7',weight:1,fillOpacity:0,interactive:false}
    }).addTo(map)).catch(()=>{});
  });

  function hide() {
    clearInterval(interval);
    panel.hidden=true;
    root.querySelector('[data-cecop-menu=gis]').setAttribute('aria-expanded','false');
  }
  el('#cecop-gis-close').onclick=hide;
  el('.fire-fit').onclick=()=>{clearSelection();bounds();};
  function clearSelection() {
    selected='';
    follow=false;
    details.hidden=true;
    previous='';
    refresh();
  }
  function focus(item,trackVehicle=true) {
    selected=item.key;
    follow=trackVehicle&&item.category==='unit'&&item.track?.moving;
    const stops=item.track?.path;
    if (stops?.length>1) {
      map.fitBounds(stops.map(p=>[p[0],p[1]]),{maxZoom:16,paddingTopLeft:[32,35],paddingBottomRight:[35,125],animate:false});
    } else if(item.point) map.setView(item.point,15,{animate:false});
    previous='';
    refresh();
  }
  function setTab(key) {
    tab=key;
    filter.value='';
    filter.placeholder={unit:'Buscar recurso o parque',park:'Buscar parque o municipio',case:'Buscar aviso o dirección'}[key];
    for(const button of panel.querySelectorAll('[data-fire-tab]')) button.setAttribute('aria-pressed',String(button.dataset.fireTab===tab));
    list.scrollTop=0;
    previous='';
    refresh();
  }
  panel.querySelectorAll('[data-fire-tab]').forEach(button=>button.onclick=()=>setTab(button.dataset.fireTab));
  filter.oninput=()=>{previous='';refresh();};
  map.on('dragstart',()=>{follow=false;});
  map.on('click',clearSelection);

  function marker(item,mode,value,caption,z) {
    let entry=markers.get(item.key);
    if(!entry) {
      const pin=L.marker(item.point,{icon:L.divIcon({html:'',className:'fire-pin',iconSize:[24,24],iconAnchor:[12,12]}),
        keyboard:true,title:caption,bubblingMouseEvents:false}).addTo(layers);
      pin.on('click',()=>focus(entry.item));
      entry={pin};
      markers.set(item.key,entry);
      const element=pin.getElement();
      element.append(text('span','',value));
      pin.bindTooltip(text('div','',caption),{direction:'top',offset:[0,-13]});
    }
    entry.item=item;
    const element=entry.pin.getElement();
    element.className='leaflet-marker-icon fire-pin leaflet-zoom-animated leaflet-interactive fire-'+mode+(selected===item.key?' focused':'');
    element.firstChild.textContent=value;
    element.setAttribute('aria-label',caption);
    element.title=caption;
    entry.pin.getTooltip().getContent().textContent=caption;
    entry.pin.setLatLng(item.point).setZIndexOffset(z);
  }
  function drawRoutes(units) {
    const current=new Set();
    for(const unit of units) {
      const track=unit.track;
      if(!track?.path||track.path.length<2||!['route','return','turnout'].includes(unit.stage)&&unit.key!==selected) continue;
      const back=unit.stage==='return';
      const color=back?'#08735f':'#1567be';
      current.add(unit.key);
      let section=labels.get(unit.key);
      if(!section||section.path!==track.path) {
        if(section) lines.removeLayer(section.layer);
        const layer=L.layerGroup().addTo(lines);
        const points=track.path.map(p=>[p[0],p[1]]);
        L.polyline(points,{color:'#ffffff',weight:8,opacity:.94,interactive:false}).addTo(layer);
        L.polyline(points,{color,weight:5,opacity:.96,interactive:false}).addTo(layer);
        const trail=L.polyline([],{color:'#697e92',weight:4,interactive:false}).addTo(layer);
        section={path:track.path,points,layer,trail};
        labels.set(unit.key,section);
      }
      if(track.moving) section.trail.setLatLngs([...section.points.slice(0,track.index),track.point]);
    }
    for(const [key,section] of labels) if(!current.has(key)) {
      lines.removeLayer(section.layer);
      labels.delete(key);
    }
  }
  function selectRecord(item) {
    const btn=text('button','fire-record','Expediente '+item.number+' ›');
    btn.type='button';
    btn.onclick=()=>{hide();window.cecopV2OpenIncident(String(item.number));};
    return btn;
  }
  function describe(item,units) {
    if(!item) {details.hidden=true;return;}
    details.hidden=false;
    const track=item.track;
    const eta=()=>{
      if (!track?.path) return '';
      const parts=[formatDistance(track.total)+' por carretera'];
      if(track.moving) parts.push('faltan '+formatDistance(track.remaining));
      if(item.eta) parts.push('Llegada '+item.eta);
      return parts.join('  ·  ');
    };
    const signature=JSON.stringify([item.key,item.title,item.description,item.stage,follow,item.number,
      track?.pending,track?.error,track?.total,item.category==='park'&&units.filter(u=>u.baseId===item.id).map(u=>[u.id,u.status])]);
    if (signature===summaryKey) {
      const field=details.querySelector('.fire-eta');
      if(field) field.textContent=eta();
      return;
    }
    summaryKey=signature;
    const heading=text('strong','',item.title);
    const close=text('button','fire-unselect','×');
    close.setAttribute('aria-label','Quitar selección');
    close.onclick=clearSelection;
    const body=text('div','fire-description',item.description);
    const actions=text('div','fire-actions');
    if(track?.error) body.append(text('div','fire-alert','Ruta no disponible · '+track.error));
    if(track?.pending) body.append(text('div','','Calculando itinerario…'));
    if(track?.path) {
      body.append(text('div','fire-eta',eta()));
      if(track.access>60) body.append(text('div','','Acceso por carretera a '+formatDistance(track.access)+' del destino.'));
      if(track.moving) {
        const button=text('button','',follow?'Dejar de seguir':'Seguir vehículo');
        button.type='button';
        button.onclick=()=>{
          follow=!follow;
          if(follow) map.setView(items.find(row=>row.key===selected)?.point||item.point,Math.max(14,map.getZoom()));
          refresh();
        };
        actions.append(button);
      }
      const fit=text('button','','Ver itinerario');
      fit.onclick=()=>{focus(items.find(row=>row.key===selected)||item,false);};
      actions.append(fit);
    }
    if(item.number) actions.append(selectRecord(item));
    if(item.category==='park') {
      for(const unit of units.filter(unit=>unit.baseId===item.id)) {
        const button=text('button','',unit.id+' · '+unit.status);
        button.onclick=()=>{setTab('unit');focus(unit);};
        actions.append(button);
      }
    }
    details.replaceChildren(heading,close,body,actions);
  }
  function rows() {
    const term=window.mdtMadridCatalog.norm(filter.value);
    const shown=items.filter(item=>item.category===tab&&window.mdtMadridCatalog.norm([item.title,item.description,item.base].join(' ')).includes(term));
    const signature=JSON.stringify([selected,tab,term,shown.map(item=>[item.key,item.title,item.description,item.eta,item.track?.pending])]);
    if(previous===signature) return;
    previous=signature;
    const buttons=shown.map(item=>{
      const button=text('button',item.key===selected?'selected':'');
      button.dataset.key=item.key;
      button.type='button';
      button.append(text('span','fire-key '+item.color,item.tag),text('b','',item.title),text('small','',item.description));
      if(item.eta) button.append(text('small','arrival','Llegada '+item.eta));
      button.onclick=()=>focus(items.find(latest=>latest.key===item.key));
      return button;
    });
    if(!buttons.length) buttons.push(text('p','','Sin resultados'));
    list.replaceChildren(...buttons);
    el('.fire-footer').textContent=shown.length+' de '+items.filter(item=>item.category===tab).length+
      ' · '+({unit:'recursos',park:'parques',case:'avisos'}[tab]);
  }
  function refresh() {
    if (panel.hidden||!panel.isConnected||!panel.offsetWidth||document.hidden) return;
    const data=read();
    const seen=new Set();
    const show=(item,icon,value,z)=>{
      if(!item.point) return;
      seen.add(item.key);
      marker(item,icon,value,item.title+' · '+item.description,z);
    };
    const parks=data.parks.map(park=>({...park,assigned:true}));
    for(const [name,lat,lon] of referenceParks) {
      const point=[lat,lon];
      if(!parks.some(park=>park.assigned&&park.point&&map.distance(point,park.point)<450)) {
        parks.push({name:'Parque · '+name,point,id:'ref:'+name});
      }
    }
    for(const park of parks) {
      const based=data.units.filter(unit=>unit.baseId===park.id);
      const available=based.filter(u=>u.available).length;
      Object.assign(park,{key:'p:'+park.id,category:'park',title:park.name,color:park.assigned?'station':'reference',tag:park.assigned&&based.length?'P · '+available:'P',
        description:park.assigned?available+' disponibles de '+based.length+' asignados':'Parque de referencia'});
      show(park,park.color,park.tag,100);
    }
    const calls=data.cases.map(row=>({...row,category:'case',key:'c:'+row.id,tag:'!',title:'Aviso '+row.number+' · '+row.title,
      description:row.address,color:'case'}));
    for(const row of calls) show(row,'case','!',260);
    for(const unit of data.units) {
      unit.key='u:'+unit.id;
      unit.category='unit';
      unit.title=unit.id+' · '+(unit.label||unit.type);
      unit.description=unit.status+' · '+(unit.destination||unit.base||'Sin base');
      unit.color=unit.stage==='return'?'return':unit.stage?'dispatch':unit.available?'ready':'off';
      unit.tag=unit.id;
      if(unit.stage||unit.key===selected||!unit.baseId) show(unit,'unit '+unit.color,unit.id,500+(unit.key===selected?600:0));
    }
    items=[...data.units.sort((a,b)=>Number(!!b.stage)-Number(!!a.stage)),...parks,...calls];
    for(const [id,entry] of markers) if(!seen.has(id)) {layers.removeLayer(entry.pin);markers.delete(id);}
    const current=items.find(item=>item.key===selected);
    drawRoutes(data.units);
    if (!current) {selected='';follow=false;}
    if(follow&&current?.track?.moving&&!map.getBounds().pad(-.3).contains(current.point)) map.panTo(current.point,{animate:false});
    rows();
    describe(current,data.units);
    const moving=data.units.filter(unit=>unit.track?.moving).length;
    el('.fire-live').textContent=moving+' en marcha  ·  ×'+data.speed+'  ·  '+new Date(data.now).toLocaleTimeString('es-ES');
  }
  function show() {
    panel.hidden=false;
    root.querySelector('[data-cecop-menu=gis]').setAttribute('aria-expanded','true');
    map.invalidateSize({pan:false});
    if (map.getZoom()===undefined) bounds();
    refresh();
    clearInterval(interval);
    interval=setInterval(refresh,800);
  }
  const resize=new ResizeObserver(()=>map.invalidateSize());
  resize.observe(el('.fire-map'));
  window.addEventListener('mdt-preview-refresh',refresh);
  const dispose=()=>{
    clearInterval(interval);
    resize.disconnect();
    window.removeEventListener('mdt-preview-refresh',refresh);
    window.removeEventListener('pagehide',dispose);
    map.remove();
    panel.remove();
  };
  window.addEventListener('pagehide',dispose);
  setTab('unit');
  return {root,show,dispose};
}
