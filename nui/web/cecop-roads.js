// Grafo de circulación de Madrid · © OpenStreetMap contributors (ODbL).
// Formato, tratamiento y procedencia: ../data/madrid-v1.md
'use strict';
let graph;
async function loadNetwork() {
  const response=await fetch('../data/madrid-v1.bin');
  if (!response.ok) throw Error('Red no disponible');
  let bytes=new Uint8Array(await response.arrayBuffer());
  if (bytes[0]===31&&bytes[1]===139) {
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const header=new DataView(bytes.buffer);
  const nodes=header.getUint32(0,true),links=header.getUint32(4,true),roads=header.getUint32(8,true);
  if (!nodes||nodes>2000000||!links||links>5000000||roads>links) throw Error('Red no válida');
  let offset=12;
  function delta() {
    let n=0,shift=0,byte;
    do {
      byte=bytes[offset++];
      n|=(byte&127)<<shift;
      shift+=7;
    } while (byte&128);
    return (n>>>1)^-(n&1);
  }
  const lat=new Int32Array(nodes),lon=new Int32Array(nodes);
  let y=0,x=0;
  for (let i=0;i<nodes;i++) {
    lat[i]=y+=delta();
    x+=delta();
    lon[i]=x-5000000;
  }
  const distance=(a,b)=>Math.hypot((lat[a]-lat[b])*.1112,(lon[a]-lon[b])*.0846);
  const head=new Int32Array(nodes).fill(-1),next=new Int32Array(links),target=new Int32Array(links);
  const speed=new Uint8Array(links),length=new Float32Array(links);
  let edge=0;
  function link(from,to,limit) {
    target[edge]=to;
    speed[edge]=limit;
    length[edge]=distance(from,to);
    next[edge]=head[from];
    head[from]=edge++;
  }
  // Cuadrícula para encontrar el acceso por carretera más próximo a cada portal.
  const cells=new Map();
  const cell=(y,x)=>y*2048+x;
  let previous=0;
  for (let i=0;i<roads;i++) {
    const from=previous+delta();
    const to=from+delta(),mode=bytes[offset++];
    if (from<0||to<0||from>=nodes||to>=nodes||!(mode&127)) throw Error('Enlace no válido');
    previous=to;
    link(from,to,mode&127);
    if (!(mode&128)) link(to,from,mode);
    const y0=Math.floor(Math.min(lat[from],lat[to])/5000),y1=Math.floor(Math.max(lat[from],lat[to])/5000);
    const x0=Math.floor(Math.min(lon[from],lon[to])/5000),x1=Math.floor(Math.max(lon[from],lon[to])/5000);
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
      const key=cell(y,x);
      if (!cells.has(key)) cells.set(key,[]);
      cells.get(key).push(from,to,mode);
    }
  }
  if (edge!==links||offset!==bytes.length) throw Error('Red incompleta');
  function snap(point) {
    const y=point[0]*1e6,x=point[1]*1e6;
    const cy=Math.floor(y/5000),cx=Math.floor(x/5000);
    let best=null,score=Infinity;
    for(let ring=0;ring<=20&&score>=(ring-1)*420;ring++) {
      for(let j=-ring;j<=ring;j++) for(let k=-ring;k<=ring;k++) {
        if (Math.max(Math.abs(j),Math.abs(k))!==ring) continue;
        const list=cells.get(cell(cy+j,cx+k));
        if (!list) continue;
        for(let i=0;i<list.length;i+=3) {
          const u=list[i],v=list[i+1],mode=list[i+2];
          const dx=(lon[v]-lon[u])*.0846,dy=(lat[v]-lat[u])*.1112;
          const px=(x-lon[u])*.0846,py=(y-lat[u])*.1112;
          const t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
          const gap=Math.hypot(px-dx*t,py-dy*t);
          const penalty=(mode&127)>85?55:0;
          if (gap+penalty>=score) continue;
          score=gap+penalty;
          best={u,v,t,both:!(mode&128),limit:mode&127,meters:Math.hypot(dx,dy),
            point:[(lat[u]+(lat[v]-lat[u])*t)/1e6,(lon[u]+(lon[v]-lon[u])*t)/1e6]};
        }
      }
    }
    if (!best) throw Error('El punto queda fuera de la red de Madrid');
    return best;
  }
  // A* sobre aristas dirigidas. La vuelta se calcula por separado por los sentidos únicos.
  const cost=new Float64Array(nodes),parent=new Int32Array(nodes);
  const limitAt=new Uint8Array(nodes);
  function route(a,b,kmh) {
    const seconds=(meters,limit)=>3.6*meters/Math.min(kmh,limit);
    const path=[];
    function append(point,limit) {
      const last=path.at(-1);
      const meters=last?Math.hypot((last[0]-point[0])*111200,(last[1]-point[1])*84600):0;
      if (last&&meters<.01) return;
      path.push([point[0],point[1],(last?.[2]||0)+seconds(meters,limit),(last?.[3]||0)+meters]);
    }
    append(a.point,a.limit);
    if (a.u===b.u&&a.v===b.v&&(a.both||a.t<=b.t)) {
      append(b.point,a.limit);
      return path;
    }
    cost.fill(Infinity);
    const heap=[];
    function relax(node,time,via,limit) {
      if (time>=cost[node]) return;
      cost[node]=time;
      parent[node]=via;
      limitAt[node]=limit;
      const rank=time+seconds(distance(node,b.u)-b.meters,kmh);
      let i=heap.length;
      while(i>0) {
        const p=(i-1)>>1;
        if(heap[p].rank<=rank) break;
        heap[i]=heap[p];
        i=p;
      }
      heap[i]={node,time,rank};
    }
    relax(a.v,seconds(a.meters*(1-a.t),a.limit),-1,a.limit);
    if(a.both) relax(a.u,seconds(a.meters*a.t,a.limit),-1,a.limit);
    let end=-1,best=Infinity;
    while(heap.length) {
      const {node,time,rank}=heap[0];
      if(rank>=best) break;
      const last=heap.pop();
      if(heap.length) {
        let i=0;
        while(2*i+1<heap.length) {
          let child=2*i+1;
          if(child+1<heap.length&&heap[child+1].rank<heap[child].rank) child++;
          if(heap[child].rank>=last.rank) break;
          heap[i]=heap[child];
          i=child;
        }
        heap[i]=last;
      }
      if(time!==cost[node]) continue;
      if(node===b.u||b.both&&node===b.v) {
        const total=time+seconds(b.meters*(node===b.u?b.t:1-b.t),b.limit);
        if (total<best) {best=total;end=node;}
      }
      for(let e=head[node];e!==-1;e=next[e]) relax(target[e],time+seconds(length[e],speed[e]),node,speed[e]);
    }
    if(end<0) throw Error('Sin conexión por carretera');
    const order=[];
    for(let v=end;v>=0;v=parent[v]) order.push(v);
    for(const v of order.reverse()) append([lat[v]/1e6,lon[v]/1e6],limitAt[v]);
    append(b.point,b.limit);
    return path;
  }
  return (points,kmh)=>{
    const stops=points.map(snap);
    return stops.slice(1).map((stop,i)=>route(stops[i],stop,kmh*(i ? .78 : 1)));
  };
}
self.onmessage=async({data:{key,points,kmh}})=>{
  try {
    graph??=loadNetwork().catch(error=>{graph=null;throw error;});
    const calculate=await graph;
    self.postMessage({key,paths:calculate(points,kmh)});
  } catch (error) {
    self.postMessage({key,error:error.message});
  }
};
