(function () {
  'use strict';

  const catalog=window.mdtMadridCatalog;
  const byId=id=>document.getElementById(id);
  let mounted;
  let lookup;
  let manual;
  let verified;
  let timer;
  let version=0;
  let editingMap=false;
  const connectedMaps=new WeakSet();

  function formAddress() {
    const area=catalog.municipality(byId('gest-municipio')?.value);
    const streetName=byId('gest-calle')?.value.trim()||'';
    const type=byId('gest-street-type')?.value||'';
    const numberType=byId('gest-number-type')?.value||'NUM.';
    const number=byId('gest-numero')?.value.trim()||'';
    const street=catalog.resolveStreet(streetName,type,area?.code);
    const caseId=byId('gest-incidente-id')?.textContent.trim()||'';
    const key=[area?.code,catalog.norm(street?.fullname||[type,streetName].filter(Boolean).join(' ')),numberType,catalog.norm(number)].join('|');
    return {area,street,streetName,type,number,numberType,caseId,key};
  }
  function message(text,kind='') {
    if (!mounted) return;
    mounted.status.textContent=text;
    mounted.status.dataset.kind=kind;
  }
  function location(address,point,source) {
    return {x:point[1],y:point[0],lat:point[0],lng:point[1],number:address.number,street:address.street?.fullname||[address.type,address.streetName].filter(Boolean).join(' '),
      municipality:address.area.name,code:address.area.code,kind:source,addressKey:address.key};
  }
  function currentLocation(address) {
    if (manual?.caseId===address.caseId&&manual.position?.addressKey===address.key) return manual.position;
    if (verified?.caseId===address.caseId&&verified.position?.addressKey===address.key) return verified.position;
    const saved=window.registro112Local?.find(row=>String(row.id)===address.caseId);
    try {
      const notes=typeof saved?.notas==='string'?JSON.parse(saved.notas):saved?.notas;
      const point=catalog.point(notes?.direccion_regional);
      if (point&&notes.direccion_regional.addressKey===address.key) return notes.direccion_regional;
    } catch { /* Una ficha anterior puede no tener dirección cartográfica. */ }
    return null;
  }
  function setStreetType(street) {
    const input=byId('gest-street-type');
    const kind=street.type.toUpperCase();
    if (![...input.options].some(option=>option.value===kind)) input.add(new Option(kind,kind));
    input.value=kind;
  }
  function suggestStreets() {
    const address=formAddress();
    const fullMatches=address.area&&address.streetName.length>=2?catalog.matches(address.streetName,address.area.code,22):[];
    mounted.streets.replaceChildren(...fullMatches.map(street=>new Option(street.fullname,street.fullname)));
    if (!address.street||catalog.norm(address.streetName)!==catalog.norm(address.street.fullname)) return;
    setStreetType(address.street);
    mounted.street.value=address.street.name;
  }
  function proposals(address) {
    if (lookup?.key===address.key) return lookup.promise;
    const search=address.street.fullname+' '+(address.numberType==='KM'?'KM ':'')+address.number;
    const promise=catalog.findPortals(search,address.area,address.street)
      .then(rows=>[...new Map(rows.map(row=>[row.label,row])).values()])
      .catch(error=>{if(lookup?.key===address.key)lookup=null;throw error;});
    lookup={key:address.key,promise};
    return promise;
  }
  function exactPortal(address,rows) {
    const selected=catalog.portalNumber(address.number);
    return rows.find(row=>row.number===selected?.number&&row.extension===selected.extension);
  }
  async function numberSuggestions() {
    const address=formAddress();
    const revision=++version;
    const parsed=catalog.portalNumber(address.number);
    if (!address.area||!address.street||!parsed||currentLocation(address)) return;
    message('Buscando el número en CartoCiudad…');
    try {
      const rows=await proposals(address);
      if (revision!==version || address.key!==formAddress().key) return;
      mounted.numbers.replaceChildren(...rows.map(row=>new Option(row.fullname,row.label)));
      const portal=exactPortal(address,rows);
      if (portal) {
        const position=location(address,portal.point,'cartociudad');
        verified={caseId:address.caseId,position};
        window.dispatchEvent(new Event('mdt-sige-position'));
        if (editingMap&&!manual&&!byId('modal-gps-mapa')?.classList.contains('hidden')) window.sigePintarChinchetaPersona(position);
        if (!manual) message('Número localizado en CartoCiudad.','ok');
      }
      else message('Ese número no se ha localizado. Elige un portal sugerido o marca el punto en el GPS.','warn');
    } catch {
      if (revision===version) message('CartoCiudad no está disponible. Puedes marcar el punto en el GPS.','warn');
    }
  }
  async function confirm(caseId) {
    const address=formAddress();
    if (!address.area||!address.streetName||!address.number) {
      message('Indica el municipio, la calle y el número. Para una vía sin número, escribe S/N y marca el punto en el GPS.','warn');
      return null;
    }
    let position=currentLocation(address);
    if (!position&&address.street&&catalog.portalNumber(address.number)) {
      message('Comprobando el portal antes de emitir…');
      try {
        const rows=await proposals(address);
        const portal=exactPortal(address,rows);
        if (portal) position=location(address,portal.point,'cartociudad');
      } catch {
        if (address.key!==formAddress().key||address.caseId!==formAddress().caseId) return null;
        if (!currentLocation(address)) {
          message('CartoCiudad no está disponible. Marca el punto en el GPS para poder emitir.','warn');
          return null;
        }
      }
    }
    const current=formAddress();
    if (address.key!==current.key||String(caseId)!==current.caseId) return null;
    position=currentLocation(current)||position;
    if (!position) {
      message('Localiza un portal válido o marca el punto de este aviso en el GPS.','warn');
      return null;
    }
    message(position.kind==='mapa'?'Punto marcado en el GPS.':'Número localizado en CartoCiudad.','ok');
    return position;
  }
  function bindMap(map,hasDirectCoordinates=false) {
    if (!mounted) return;
    const address=formAddress();
    const instructions=byId('gps-sige-address-hint');
    editingMap=!hasDirectCoordinates&&!!(address.area&&address.streetName&&address.number);
    if (instructions) instructions.hidden=!editingMap;
    if (!editingMap) return;
    if (!connectedMaps.has(map)) {
      connectedMaps.add(map);
      map.on('click',event=>{
        if (!editingMap) return;
        const input=formAddress();
        const point=catalog.point(event.latlng);
        if (!input.area||!input.streetName||!input.number||!point||!input.caseId||input.caseId==='---') return;
        const position=location(input,point,'mapa');
        version++;
        clearTimeout(timer);
        manual={caseId:input.caseId,position};
        window.dispatchEvent(new Event('mdt-sige-position'));
        window.sigePintarChinchetaPersona(position);
        message('Punto marcado en el GPS.','ok');
        if (instructions) instructions.textContent='Punto guardado para este aviso. Puedes volver a la ficha.';
      });
    }
    if (instructions) instructions.textContent='Pulsa sobre el mapa para fijar la ubicación del aviso.';
    const position=currentLocation(address);
    if (!position&&window.marcadorAlertante) {
      map.removeLayer(window.marcadorAlertante);
      window.marcadorAlertante=null;
    }
    return position;
  }
  function mount() {
    const street=byId('gest-calle');
    const number=byId('gest-numero');
    if (!street||!number||mounted) return;
    street.setAttribute('aria-label','Calle');
    number.setAttribute('aria-label','Número del portal');
    byId('gest-municipio').setAttribute('aria-label','Municipio');
    byId('gest-street-type').setAttribute('aria-label','Tipo de vía');
    const streets=document.createElement('datalist');
    streets.id='sige-regional-streets';
    const numbers=document.createElement('datalist');
    numbers.id='sige-regional-portals';
    for (const [input,list] of [[street,streets],[number,numbers]]) {
      input.after(list);
      input.setAttribute('list',list.id);
      input.setAttribute('autocomplete','off');
    }
    const status=document.createElement('div');
    status.id='sige-regional-address-status';
    status.className='sige-regional-address-status';
    status.setAttribute('role','status');
    number.closest('label').parentElement.after(status);
    number.setAttribute('aria-describedby',status.id);
    street.setAttribute('aria-describedby',status.id);
    mounted={street,number,streets,numbers,status};
    const hint=document.createElement('div');
    hint.id='gps-sige-address-hint';
    hint.className='sige-regional-map-hint';
    hint.setAttribute('role','status');
    hint.hidden=true;
    byId('gps-map-container')?.before(hint);

    function update() {
      version++;
      clearTimeout(timer);
      mounted.numbers.replaceChildren();
      manual=null;
      verified=null;
      const address=formAddress();
      if (!address.area) message('Elige el municipio para buscar sus calles.');
      else if (!address.streetName) message('Escribe parte del nombre de la calle para elegirla.');
      else if (!address.number) message('Introduce el número del portal.');
      else if (!address.street) message('Elige una vía del callejero o marca la dirección en el GPS.','warn');
      else if (!catalog.portalNumber(address.number)) message('Para esta dirección, marca el punto en el GPS.','warn');
      else {
        message('Puedes consultar el portal en el mapa.');
        timer=setTimeout(()=>void numberSuggestions(),300);
      }
    }
    street.addEventListener('input',()=>{suggestStreets();update();window.validarUbicacion?.();});
    street.addEventListener('focus',suggestStreets);
    number.addEventListener('input',update);
    for (const id of ['gest-municipio','gest-street-type','gest-number-type']) {
      byId(id).addEventListener('change',()=>{suggestStreets();update();});
    }
    const label=byId('gest-incidente-id');
    if (label) new MutationObserver(()=>{
      if (manual?.caseId!==label.textContent.trim()) manual=null;
      if (verified?.caseId!==label.textContent.trim()) verified=null;
      const saved=currentLocation(formAddress());
      message(saved?(saved.kind==='mapa'?'Punto marcado en el GPS.':'Número localizado en CartoCiudad.'):'',saved?'ok':'');
    }).observe(label,{childList:true,characterData:true,subtree:true});
  }
  window.mdtSigeAddress={mount,confirm,bindMap,position:()=>currentLocation(formAddress())};
})();
