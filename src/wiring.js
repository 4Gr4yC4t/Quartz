const stub=(p,d,l)=>({x:p.x+(d==='E'?l:d==='W'?-l:0),y:p.y+(d==='S'?l:d==='N'?-l:0)});
function routeWire(p1,d1,p2,d2,mx){
 const s1=stub(p1,d1,14),s2=stub(p2,d2,14);
 const h1=d1==='E'||d1==='W',h2=d2==='E'||d2==='W';
 const pts=[{x:p1.x,y:p1.y},{x:s1.x,y:s1.y}];
 if(h1&&h2){
  const forward=d1==='E'?s2.x>s1.x+14:s2.x<s1.x-14;
  if(mx!=null&&forward){pts.push({x:mx,y:s1.y},{x:mx,y:s2.y})}
  else if(forward){const m=(s1.x+s2.x)/2;pts.push({x:m,y:s1.y},{x:m,y:s2.y})}
  else{const my=(s1.y+s2.y)/2+(s1.y<=s2.y?26:-26);const ox=d1==='E'?18:-18;
   pts.push({x:s1.x+ox,y:s1.y},{x:s1.x+ox,y:my},{x:s2.x-ox,y:my},{x:s2.x-ox,y:s2.y})}
 }else if(!h1&&!h2){const my=(s1.y+s2.y)/2;pts.push({x:s1.x,y:my},{x:s2.x,y:my})}
 else if(h1){pts.push({x:s2.x,y:s1.y})}
 else{pts.push({x:s1.x,y:s2.y})}
 pts.push({x:s2.x,y:s2.y},{x:p2.x,y:p2.y});
 const out=[];for(const p of pts){const l=out[out.length-1];if(!l||l.x!==p.x||l.y!==p.y)out.push(p)}
 return out;
}
function wirePoints(doc,w){
 const na=nodeById(doc,w.a.n),nb=nodeById(doc,w.b.n);if(!na||!nb)return null;
 const pa=portOf(na,w.a.p),pb=portOf(nb,w.b.p);if(!pa||!pb)return null;
 const family=doc.wires.filter(x=>x.a.n===w.a.n&&x.a.p===w.a.p);
 if(family.length===1)return routeWire(pa,pa.dir,pb,pb.dir,w.mx);
 const h='EW'.includes(pa.dir),join=stub(pa,pa.dir,24),end=stub(pb,pb.dir,14);
 if(h)join.x=family.find(x=>x.mx!=null)?.mx??join.x;
 const turn=h?{x:join.x,y:end.y}:{x:end.x,y:join.y};
 return [pa,join,turn,end,pb];
}
function junctions(doc){
 const groups=new Map(),dots=[];
 for(const w of doc.wires){
  const k=key(w.a.n,w.a.p);
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(w);
 }
 for(const ws of groups.values()){
  if(ws.length<2)continue;
  const paths=ws.map(w=>wirePoints(doc,w)).filter(Boolean);
  if(!paths.length)continue;
  const candidates=new Map();
  for(const path of paths)for(const p of path.slice(1,-1))candidates.set(p.x+','+p.y,p);
  for(const p of candidates.values()){
   const dirs=new Set();
   for(const path of paths)for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    if(distSeg(p.x,p.y,a,b)>.01)continue;
    for(const q of [a,b])if(q.x!==p.x||q.y!==p.y)dirs.add(Math.sign(q.x-p.x)+','+Math.sign(q.y-p.y));
   }
   if(dirs.size>=3)dots.push({...p,sig:ws[0].sig});
  }
 }
 return dots;
}

