(function () {
  'use strict';

  const dataRoot = new URL('../data/', document.currentScript.src);
  const bounds = [[39.86,-4.59],[41.18,-3.04]];
  const norm = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu,'')
    .toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const streetKey = value => norm(value).replace(/\bavda\b/g,'avenida').replace(/\bctra\b/g,'carretera');
  const munKey = value => norm(value).replace(/^boadilla$/,'boadilla del monte');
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
  window.mdtMadridCatalog={load,loadBoundaries,municipality,resolve,matches,point,attach,attachMunicipalities,bounds,norm};
})();
