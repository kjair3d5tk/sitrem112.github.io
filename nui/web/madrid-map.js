(function () {
  'use strict';

  const catalog=window.mdtMadridCatalog;
  const area='Comunidad de Madrid';
  const tiles='https://www.ign.es/wmts/ign-base?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=IGNBaseTodo&STYLE=default&FORMAT=image%2Fjpeg&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
  const streetService='https://idem.comunidad.madrid/geoidem/RedesTransporte/wms';
  const credits='<a href="https://www.ign.es/web/ide-area-nodo-ide-ign" target="_blank" rel="noopener">© IGN</a> · <a href="https://idem.comunidad.madrid/catalogocartografia/catalogocartografia/api/records/spacm_callescm" target="_blank" rel="noopener">Comunidad de Madrid · IDEM</a>';
  const text=(tag,content)=>{const node=document.createElement(tag);node.textContent=content;return node;};

  async function findPortal(query,selected) {
    const url=new URL('https://www.cartociudad.es/geocoder/api/geocoder/candidates');
    url.search=new URLSearchParams({q:query+(selected?' '+selected.name:''),limit:'12',provincia_filter:'Madrid'});
    const response=await fetch(url);
    if (!response.ok) throw new Error('CartoCiudad no disponible');
    const rows=await response.json();
    return rows.filter(row=>row.type==='portal'&&row.province==='Madrid'&&catalog.point(row))
      .filter(row=>!selected||catalog.municipality(row.muni)?.code===selected.code)
      .map(row=>({fullname:row.address,municipality:{name:row.muni},point:catalog.point(row)}));
  }
  function finder(map,boundary,streetLayer) {
    let data;
    let pin;
    let activeResults=0;
    let timer;
    const control=L.control({position:'topright'});
    control.onAdd=()=>{
      const box=L.DomUtil.create('div','mdt-map-finder');
      L.DomEvent.disableClickPropagation(box);
      L.DomEvent.disableScrollPropagation(box);
      const panel=document.createElement('details');
      const heading=text('summary','Buscar en Madrid');
      panel.append(heading);
      box.append(panel);
      const form=document.createElement('form');
      const municipality=document.createElement('select');
      municipality.setAttribute('aria-label','Municipio del mapa');
      municipality.append(new Option('Todos los municipios',''));
      form.append(municipality);
      const search=document.createElement('input');
      search.type='search';
      search.placeholder='Vía, portal o municipio';
      search.setAttribute('aria-label','Buscar vía, portal o municipio');
      const searchButton=text('button','Buscar');
      form.append(search,searchButton);
      const actions=document.createElement('div');
      actions.className='mdt-map-actions';
      const options=document.createElement('div');
      const limits=document.createElement('input');
      limits.type='checkbox';
      limits.checked=true;
      const label=text('label','Límites municipales');
      label.prepend(limits);
      const streetsCheck=document.createElement('input');
      streetsCheck.type='checkbox';
      const streetsLabel=text('label','Viales oficiales');
      streetsLabel.prepend(streetsCheck);
      options.append(label,streetsLabel);
      const reset=text('button',area);
      reset.type='button';
      actions.append(options,reset);
      const result=document.createElement('div');
      result.className='mdt-map-results';
      const status=text('p','');
      status.setAttribute('role','status');
      panel.append(form,actions,status,result);
      limits.addEventListener('change',()=>limits.checked?boundary.addTo(map):map.removeLayer(boundary));
      streetsCheck.addEventListener('change',()=>{
        if (!streetsCheck.checked) map.removeLayer(streetLayer);
        else {
          if (map.getZoom()<13) map.setZoom(13);
          streetLayer.addTo(map);
        }
      });
      reset.addEventListener('click',()=>map.fitBounds(catalog.bounds));
      municipality.addEventListener('change',()=>{
        const code=municipality.value;
        const matching=boundary.getLayers().filter(layer=>layer.feature?.properties?.id===code);
        if (matching.length) map.fitBounds(L.featureGroup(matching).getBounds(),{maxZoom:13});
        else if (catalog.municipality(code)) map.setView(catalog.municipality(code).point,13);
        else map.fitBounds(catalog.bounds);
        void searchFor(false);
      });
      const locate=(point,title,z=16)=>{
        if (pin) map.removeLayer(pin);
        pin=L.marker(point).bindPopup(text('span',title)).addTo(map);
        map.setView(point,Math.max(map.getZoom(),z));
        pin.openPopup();
        panel.open=false;
      };
      function row(label,detail,action) {
        const button=text('button',label);
        button.type='button';
        button.append(text('small',detail));
        button.addEventListener('click',action);
        result.append(button);
      }
      async function searchFor(lookupPortal) {
        const current=++activeResults;
        result.replaceChildren();
        status.textContent='';
        const query=search.value.trim();
        if (!data || query.length<2) return;
        const place=catalog.municipality(municipality.value);
        const towns=data.municipalities.filter(item=>(!place||item.code===place.code)&&item.search.includes(catalog.norm(query))).slice(0,8);
        let streets=catalog.matches(query,municipality.value,30);
        let portalError=false;
        if (lookupPortal&&/\d/.test(query)) {
          try { streets=[...await findPortal(query,place),...streets]; }
          catch { portalError=true; }
        }
        if (current!==activeResults) return;
        for (const town of towns) row(town.name,'Municipio',()=>{
          municipality.value=town.code;
          municipality.dispatchEvent(new Event('change'));
          panel.open=false;
        });
        for (const street of streets) row(street.fullname,street.municipality.name,()=>locate(street.point,street.fullname+' · '+street.municipality.name));
        status.textContent=portalError?'CartoCiudad no está disponible. Puedes buscar por nombre de vía.':
          result.childElementCount?'':'No hay coincidencias en la Comunidad de Madrid.';
      }
      form.addEventListener('submit',event=>{
        event.preventDefault();
        clearTimeout(timer);
        void searchFor(true);
      });
      search.addEventListener('input',()=>{
        activeResults++;
        clearTimeout(timer);
        timer=setTimeout(()=>void searchFor(false),110);
      });
      panel.addEventListener('toggle',async ()=>{
        if (!panel.open||data) return;
        try {
          status.textContent='Cargando el callejero de la Comunidad…';
          data=await catalog.load();
          municipality.append(...data.municipalities.map(item=>new Option(item.name,item.code)));
          status.textContent='179 municipios y '+data.streets.length.toLocaleString('es-ES')+' viales oficiales';
          search.focus();
        } catch { status.textContent='No se pudo cargar el callejero. Cierra y vuelve a abrir el buscador.'; }
      });
      return box;
    };
    control.addTo(map);
  }
  function create(element,options={}) {
    const map=L.map(element,{minZoom:8,maxZoom:20,maxBounds:L.latLngBounds([39.56,-4.92],[41.48,-2.70]),maxBoundsViscosity:.85,...options});
    L.tileLayer(tiles,{attribution:credits,maxNativeZoom:19,maxZoom:20,keepBuffer:2,noWrap:true}).addTo(map);
    const boundaries=L.geoJSON(null,{
      style:{color:'#47769b',weight:1.2,opacity:.76,fillOpacity:0,interactive:false},
      onEachFeature:(feature,layer)=>layer.bindTooltip(feature.properties.name,{sticky:true})
    }).addTo(map);
    const streetLayer=L.tileLayer.wms(streetService,{
      layers:'IDEM_GDIE_G_CALLES',format:'image/png',transparent:true,version:'1.1.1',minZoom:13,maxZoom:20
    });
    catalog.loadBoundaries().then(data=>boundaries.addData(data)).catch(()=>{});
    finder(map,boundaries,streetLayer);
    map.fitBounds(catalog.bounds);
    return map;
  }
  window.mdtMadridMap={create,point:catalog.point,bounds:catalog.bounds};
})();
