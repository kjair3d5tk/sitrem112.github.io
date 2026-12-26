(function () {
  'use strict';

  const dataRoot = new URL('../data/', document.currentScript.src);
  const bounds = [[39.86,-4.59],[41.18,-3.04]];
  const norm = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu,'')
    .toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const streetKey = value => norm(value).replace(/\bavda\b/g,'avenida').replace(/\bctra\b/g,'carretera');
  const munKey = value => norm(value).replace(/^boadilla$/,'boadilla del monte');
  const capitalCode = '28079';
  const capitalDistricts = Object.freeze(['', 'Centro', 'Arganzuela', 'Retiro', 'Salamanca', 'Chamartín', 'Tetuán', 'Chamberí',
    'Fuencarral-El Pardo', 'Moncloa-Aravaca', 'Latina', 'Carabanchel', 'Usera', 'Puente de Vallecas', 'Moratalaz',
    'Ciudad Lineal', 'Hortaleza', 'Villaverde', 'Villa de Vallecas', 'Vicálvaro', 'San Blas-Canillejas', 'Barajas']);
  const capitalNames = new Set([capitalCode, 'madrid', ...capitalDistricts.filter(Boolean).map(munKey)]);
  function isCapital(name,code) {
    const area=munKey(name);
    const id=String(code??'').trim();
    return (!id||id===capitalCode)&&(area?capitalNames.has(area):id===capitalCode);
  }
  const streetReference = value => streetKey(value).replace(/\b(?:de|del|la|las|los|el)\b/g,'').replace(/\s+/g,' ').trim();
  let state;
  let pending;
  let boundaries;

  function read(name) {
    return fetch(new URL(name,dataRoot)).then(response=>{
      if (!response.ok) throw new Error('No se pudo cargar '+name);
      return response.json();
    });
  }
  function load() {
    if (!pending) pending=read('madrid-viales.json').then(data=>{
      const municipalities=data.municipalities.map(([code,name,lat,lng])=>({code,name,point:[lat,lng],search:munKey(name)}));
      const byCode=new Map(municipalities.map(item=>[item.code,item]));
      const byName=new Map(municipalities.map(item=>[item.search,item]));
      const streets=data.streets.map(([code,type,name,lat,lng])=>{
        const label=data.types[type]||type;
        const municipality=byCode.get(code);
        const fullname=[label,name].filter(Boolean).join(' ');
        return {code,type:label,name,fullname,municipality,point:[lat,lng],query:streetKey(fullname),bare:streetKey(name)};
      });
      const byMunicipality=new Map(municipalities.map(item=>[item.code,[]]));
      for (const street of streets) byMunicipality.get(street.code).push(street);
      state={data,municipalities,streets,byCode,byName,byMunicipality};
      return state;
    }).catch(error=>{pending=null;throw error;});
    return pending;
  }
  function loadBoundaries() {
    if (!boundaries) boundaries=read('madrid-limites.geojson').catch(error=>{boundaries=null;throw error;});
    return boundaries;
  }
  function municipality(name) {
    return state?.byCode.get(name) || state?.byName.get(munKey(name));
  }
  function resolve(address,area) {
    const place=municipality(area);
    if (!place||!state) return null;
    const raw=streetKey(address);
    const withoutPortal=raw.replace(/\s+(?:num\s+)?\d+[a-z]?$/,'');
    const options=state.byMunicipality.get(place.code);
    return options.find(street=>street.query===raw||street.query===withoutPortal)
      || options.find(street=>street.bare===raw||street.bare===withoutPortal)||null;
  }
  function resolveStreet(name,kind,area) {
    const place=municipality(area);
    if (!place||!name||!state) return null;
    const raw=streetReference(name);
    const full=streetReference([kind,name].filter(Boolean).join(' '));
    const options=state.byMunicipality.get(place.code);
    const exact=options.filter(street=>streetReference(street.fullname)===raw||streetReference(street.fullname)===full);
    if (exact.length===1) return exact[0];
    if (kind) return null;
    const bare=options.filter(street=>streetReference(street.name)===raw);
    return bare.length===1?bare[0]:null;
  }
  function matches(word,code='',limit=35) {
    if (!state) return [];
    const query=streetKey(word);
    if (!query) return [];
    const terms=query.split(' ');
    const pool=code?state.byMunicipality.get(code)||[]:state.streets;
    const rows=[];
    for (const street of pool) {
      const reference=code?street.query:street.query+' '+street.municipality.search;
      if (!terms.every(term=>reference.includes(term))) continue;
      const score=street.query===query?0:street.bare===query?1:street.query.startsWith(query)?2:street.bare.startsWith(query)?3:4;
      rows.push({street,score});
    }
    return rows.sort((a,b)=>a.score-b.score).slice(0,limit).map(row=>row.street);
  }
  function point(coords) {
    if (!coords) return null;
    const lat=Number(coords.lat??coords.y??coords[0]);
    const lng=Number(coords.lng??coords.x??coords[1]);
    if (lat<bounds[0][0]||lat>bounds[1][0]||lng<bounds[0][1]||lng>bounds[1][1]) return null;
    return Number.isFinite(lat)&&Number.isFinite(lng)?[lat,lng]:null;
  }
  function portalNumber(value) {
    const parsed=String(value??'').trim().match(/^(\d+(?:[.,]\d+)?)(?:\s*[-/]?\s*([a-z]+))?$/i);
    return parsed?{number:Number(parsed[1].replace(',','.')),extension:(parsed[2]||'').toUpperCase()}:null;
  }
  async function findPortals(query,place,street=null) {
    const url=new URL('https://www.cartociudad.es/geocoder/api/geocoder/candidates');
    url.search=new URLSearchParams({q:query+(place?', '+place.name:''),limit:'12',provincia_filter:'Madrid'});
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),8000);
    try {
      const response=await fetch(url,{signal:controller.signal});
      if (!response.ok) throw new Error('CartoCiudad no disponible');
      const rows=await response.json();
      return rows.flatMap(row=>{
        const coordinates=point(row);
        if (row.type!=='portal'||row.provinceCode!=='28'||!coordinates||row.noNumber||!Number.isFinite(Number(row.portalNumber))) return [];
        if (place&&String(row.muniCode)!==place.code) return [];
        const address=String(row.address||'');
        const name=address.split(',')[0].replace(/\s+\d+(?:[.,]\d+)?(?:\s*[-/]?\s*[a-z]+)?$/i,'');
        if (street&&streetReference(name)!==streetReference(street.fullname)) return [];
        const extension=String(row.extension||'').toUpperCase();
        return [{fullname:address,municipality:{name:row.muni},point:coordinates,
          number:Number(row.portalNumber),extension,label:String(row.portalNumber)+(extension?' '+extension:'')}];
      });
    } finally {clearTimeout(timeout);}
  }
  function attach(street,municipalityField,typeField) {
    if (!street || street.dataset.regionalStreet) return;
    street.dataset.regionalStreet='1';
    const list=document.createElement('datalist');
    list.id=street.id+'-regional-choices';
    street.setAttribute('list',list.id);
    street.after(list);
    let revision=0;
    async function update() {
      const current=++revision;
      try { await load(); } catch { return; }
      if (current!==revision||!street.isConnected) return;
      const place=municipality(municipalityField?.value);
      const query=street.value.trim();
      const search=typeField?.value?typeField.value+' '+query:query;
      const rows=query.length>=2?matches(search,place?.code,18):[];
      list.replaceChildren(...rows.map(item=>{
        const itemOption=new Option(item.fullname+' · '+item.municipality.name,typeField?item.name:item.fullname);
        return itemOption;
      }));
    }
    street.addEventListener('focus',update);
    street.addEventListener('input',update);
  }
  function attachMunicipalities(field) {
    if (!field||!state||field.dataset.regionalMunicipalities) return;
    field.dataset.regionalMunicipalities='1';
    const selected=field.value;
    if (field.tagName==='SELECT') {
      const value=municipality(selected)?.name.toUpperCase()||'';
      const initial=Array.from(field.options).find(option=>!option.value);
      field.replaceChildren(...(initial?[initial]:[]),...state.municipalities.map(item=>new Option(item.name,item.name.toUpperCase())));
      if (value) field.value=value;
      return;
    }
    const list=document.createElement('datalist');
    list.id=field.id+'-regional-municipalities';
    list.replaceChildren(...state.municipalities.map(item=>new Option(item.name,item.name.toUpperCase())));
    field.setAttribute('list',list.id);
    field.after(list);
  }
  window.mdtMadridCatalog={load,loadBoundaries,municipality,resolve,resolveStreet,matches,point,portalNumber,findPortals,attach,attachMunicipalities,bounds,norm,
    capitalCode,capitalDistricts,isCapital};
})();
