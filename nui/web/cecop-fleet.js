// Geometría efímera: los expedientes guardan los tiempos y los puntos, nunca el grafo ni miles de vértices.
const cecopRoads=(()=>{
  let worker;
  const paths=new Map(),pending=new Map();
  const keyOf=run=>JSON.stringify([run.origin||run.base,run.point,run.base,run.speed]);
  const pathFor=run=>paths.get(keyOf(run));
  function finish(key,result) {
    const done=pending.get(key);
    if (!done) return;
    pending.delete(key);
    clearTimeout(done.timeout);
    done.resolve(result);
  }
  function calculate(key) {
    if (!worker) {
      worker=new Worker('nui/web/cecop-roads.js?v=1');
      worker.onmessage=({data})=>finish(data.key,data);
      worker.onerror=()=>{
        worker.terminate();
        worker=null;
        for (const key of pending.keys()) finish(key,{error:'No se pudo abrir la red viaria'});
      };
    }
    const [origin,scene,base,speed]=JSON.parse(key);
    return new Promise(resolve=>{
      const timeout=setTimeout(()=>finish(key,{error:'Se agotó el tiempo de cálculo'}),30000);
      pending.set(key,{resolve,timeout});
      worker.postMessage({key,points:[origin,scene,base],kmh:Number(speed)||45});
    });
  }
  function active(run) {
    return run.agency==='cbcm'&&run.base&&run.point&&!run.hospital;
  }
  function request(run) {
    if (!active(run)) return;
    const key=keyOf(run);
    const cached=paths.get(key);
    if (pending.has(key)||cached&&(!cached.retry||cached.retry>Date.now())) return;
    Promise.resolve().then(()=>calculate(key)).catch(error=>({error:error.message})).then(result=>{
      if (result.error) {
        paths.set(key,{error:result.error,retry:Date.now()+30000});
        return;
      }
      const legs=result.paths.map(path=>Math.max(30,Math.round(path.at(-1)[2])));
      paths.set(key,{paths:result.paths,legs});
      return withPreviewCases(()=>{
        let changed=false;
        for(const current of opsState().runs) {
          if (!active(current)||keyOf(current)!==key||current.routing==='Red viaria de Madrid'&&current.legs?.every((t,i)=>t===legs[i])) continue;
          current.legs=legs;
          current.routing='Red viaria de Madrid';
          const index=current.stage==='route'?0:current.stage==='return'?1:-1;
          if (index!==-1) current.due=(current.timerStart??current.started)+resourceDuration(legs[index]);
          const record=opsCase(current.caseId)?.dispatches?.find(record=>record.id===current.id);
          if(record) Object.assign(record,current);
          changed=true;
        }
        if(changed) persist();
      });
    });
  }
  function sync(runs) {
    const used=new Set();
    for(const run of runs) if(active(run)) {
      used.add(keyOf(run));
      request(run);
    }
    for (const key of paths.keys()) if (!used.has(key)) paths.delete(key);
  }
  function track(run,now) {
    const result=pathFor(run);
    const back=run.stage==='return';
    const path=result?.paths?.[back?1:0];
    const moving=back||run.stage==='route';
    const waiting=run.stage==='radio'||run.stage==='turnout';
    const start=run.timerStart??run.started??run.at;
    const fraction=moving?Math.max(0,Math.min(1,(now-start)/Math.max(1,run.due-start))):waiting?0:1;
    if (!path) {
      const point=waiting||run.stage==='route'?run.origin||run.base:run.point;
      return {point,error:result?.error,pending:!result?.error};
    }
    const end=path.at(-1);
    const elapsed=fraction*end[2];
    let low=0,high=path.length-1;
    while (high-low>1) {
      const mid=(low+high)>>1;
      if (path[mid][2]<=elapsed) low=mid; else high=mid;
    }
    const a=path[low],b=path[high];
    const t=(elapsed-a[2])/(b[2]-a[2]||1);
    const point=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    const meters=a[3]+(b[3]-a[3])*t;
    const stop=back?run.base:run.point;
    const access=Math.hypot((end[0]-stop[0])*111200,(end[1]-stop[1])*84600);
    return {path,index:high,point,meters,remaining:end[3]-meters,total:end[3],moving,access};
  }
  const calculating=run=>!paths.has(keyOf(run));
  return {request,active,sync,track,calculating};
})();

function cecopMapFeed() {
  const state=opsState();
  const now=Date.now();
  const parks=state.bases.filter(base=>base.agency==='cbcm').map(base=>({
    id:base.id,name:base.name,area:base.area,point:opsPoint(base)
  }));
  const cases=new Map();
  for(const row of nativeScope('cecop')) {
    if (['Finalizado','Archivado'].includes(row.status)||isAgencyFinished(previewAgencyState(row,'cbcm'))) continue;
    const point=casePosition(row);
    if(point) cases.set(row.id,{id:row.id,number:nativeNumber(row),address:row.address,
      title:row.legacyType||type(row.type)?.name||row.type,point});
  }
  const units=[];
  for(const unit of db.units) {
    if(unit.agency!=='cbcm') continue;
    const run=opsRun(unit);
    const incident=run&&opsCase(run.caseId);
    const track=run&&cecopRoads.active(run)?cecopRoads.track(run,now):null;
    const back=run?.stage==='return';
    const base=opsBase(unit);
    const destination=back?base?.name:incident?.address;
    const due=run?.stage==='turnout'&&run.legs?run.due+resourceDuration(run.legs[0]):run?.due;
    units.push({id:unit.id,label:unit.label,type:unit.resourceType,baseId:base?.id,base:base?.name,
      point:track&&!['radio','turnout'].includes(run.stage)?track.point:fleetPosition(unit,now),available:fleetAvailable(unit),status:run?dispatchRunStatus(run):fleetStatus(unit),
      incident:incident?.id,number:incident&&nativeNumber(incident),destination,track,
      stage:run?.stage,eta:track&&(track.moving||run.stage==='turnout'&&run.legs)?opsStamp(due):''});
  }
  return {parks,units,cases:[...cases.values()],now,speed:resourceSpeed()};
}
