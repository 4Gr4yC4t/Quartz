const inv=v=>v===0?1:v===1?0:3;
const clean=v=>v===2?3:v;
function evalGate(type,pr,ins){
 const g=i=>ins[i]===undefined?3:ins[i];
 switch(type){
  case'SPLIT':return Array.from({length:pr.width},(_,i)=>Math.floor(g(0)/2**i)%2);
  case'VCC':return[1];case'GND':return[0];
  case'AND':return[ins.some(v=>v===0)?0:ins.some(v=>v>1)?3:1];
  case'NAND':return[ins.some(v=>v===0)?1:ins.some(v=>v>1)?3:0];
  case'OR':return[ins.some(v=>v===1)?1:ins.some(v=>v>1)?3:0];
  case'NOR':return[ins.some(v=>v===1)?0:ins.some(v=>v>1)?3:1];
  case'XOR':return[ins.some(v=>v>1)?3:ins.filter(v=>v===1).length%2];
  case'XNOR':return[ins.some(v=>v>1)?3:1-ins.filter(v=>v===1).length%2];
  case'NOT':return[inv(g(0))];
  case'BUF':return[clean(g(0))];
  case'TRI':{const oe=g(1);return[oe===1?g(0):oe===0?2:3]}
  case'MUX':{const s=pr.sel||1;let idx=0;for(let i=0;i<s;i++){const b=g((1<<s)+i);if(b>1)return[3];idx=idx*2+b}return[clean(g(idx))]}
  case'DMUX':{const s=pr.sel||1,n=1<<s;let idx=0;for(let i=0;i<s;i++){const b=g(1+i);if(b>1)return Array(n).fill(3);idx=idx*2+b}
   return Array.from({length:n},(_,i)=>i===idx?clean(g(0)):0)}
  case'ENC':{const wd=pr.width||2,n=1<<wd;let hi=-1,anyX=false;
   for(let i=0;i<n;i++){if(g(i)===1)hi=i;else if(g(i)>1)anyX=true}
   const out=[];if(hi<0){for(let i=0;i<wd;i++)out.push(anyX?3:0);out.push(anyX?3:0)}
   else{for(let i=0;i<wd;i++)out.push((hi>>(wd-1-i))&1);out.push(1)}return out}
  case'DEC':{const wd=pr.width||2,n=1<<wd;let idx=0;for(let i=0;i<wd;i++){const b=g(i);if(b>1)return Array(n).fill(3);idx=idx*2+b}
   return Array.from({length:n},(_,i)=>i===idx?1:0)}
  default:return[3];
 }
}
function ffInputNames(n){
 const t=n.type;
 const L=t==='DFF'?['D']:t==='SRFF'?['S','R']:t==='JKFF'?['J','K']:['T'];
 const left=[...L,'CLK'];if(t==='DFF'&&n.props.en)left.splice(1,0,'EN');
 return left;
}
function ffNext(n,q,ins){
 const t=n.type,c=v=>v===1;
 if(t==='DFF'){const d=clean(ins[0]);if(n.props.en&&!c(ins[1]))return q;return d}
 if(t==='SRFF'){const s=c(ins[0]),r=c(ins[1]);if(s&&r)return 3;if(s)return 1;if(r)return 0;return q}
 if(t==='JKFF'){const j=c(ins[0]),k=c(ins[1]);if(j&&k)return inv(q);if(j)return 1;if(k)return 0;return q}
 if(t==='TFF')return c(ins[0])?inv(q):q;
 return q;
}
function flatten(fid,prefix,path,out,errors){
 const f=fileById(fid);
 if(!f||!getDoc(f)){errors.push('Module "'+(f?f.name:fid)+'" has no compiled netlist');return}
 if(path.includes(fid)){errors.push('Recursive instantiation of "'+f.name+'" detected');return}
 const doc=getDoc(f),np=[...path,fid];
 for(const n of doc.nodes){
  if(n.type==='MODULE'){
   const child=fileById(n.props.file);
   const cps=child?portsOf(child):[];
   if(!child){errors.push('Instance '+n.label+' references a missing module');continue}
   flatten(child.id,prefix+n.id+'/',np,out,errors);
   for(const cp of cps)out.unions.push([key(prefix+n.id,cp.name),key(prefix+n.id+'/'+cp.nodeId,cp.dir==='in'?'OUT':'IN')]);
  }else if(n.type==='INPUT'||n.type==='OUTPUT'){
   if(prefix==='')out.nodes.push(Object.assign({},n,{id:prefix+n.id,pin:true}));
  }else out.nodes.push(Object.assign({},n,{id:prefix+n.id}));
 }
 for(const w of doc.wires)out.unions.push([key(prefix+w.a.n,w.a.p),key(prefix+w.b.n,w.b.p)]);
}
function buildNetlist(fid){
 const out={nodes:[],unions:[]},errors=[];
 flatten(fid,'',[],out,errors);
 const uf={m:new Map(),find(k){let r=this.m.get(k);if(r===undefined){this.m.set(k,k);return k}if(r===k)return k;r=this.find(r);this.m.set(k,r);return r},union(a,b){const ra=this.find(a),rb=this.find(b);if(ra!==rb)this.m.set(ra,rb)}};
 for(const[a,b]of out.unions)uf.union(a,b);
 const gates=[],ffs=[],inputPins=[],outputPins=[];
 const drivers=new Map();
 for(const n of out.nodes){
  if(n.pin){(n.type==='INPUT'?inputPins:outputPins).push(n);continue}
  const g=nodeGeom(n);
  const ins=g.ports.filter(p=>p.kind==='in').map(p=>({k:key(n.id,p.name),root:uf.find(key(n.id,p.name)),def:p.def,name:p.name,sig:p.sig}));
  const outs=g.ports.filter(p=>p.kind==='out').map(p=>({k:key(n.id,p.name),root:uf.find(key(n.id,p.name)),name:p.name,sig:p.sig}));
  const desc={id:n.id,type:n.type,props:n.props,ins,outs,label:n.label};
  if(FF_TYPES.includes(n.type)){desc.q=n.props.init?1:0;ffs.push(desc)}else gates.push(desc);
  for(const o of outs){
   if(drivers.has(o.root))errors.push('Net has multiple drivers near '+n.label+'.'+o.name);
   else drivers.set(o.root,desc);
  }
 }
 for(const p of inputPins){const root=uf.find(key(p.id,'OUT'));
  if(drivers.has(root))errors.push('Input pin '+p.props.name+' is driven by a gate');
  else drivers.set(root,{input:p.props.name})}
 const floaters=[];const floSeen=new Set();
 for(const g of[...gates,...ffs])for(const i of g.ins){
  if(i.sig&&i.sig!=='node')continue;
  if(!drivers.has(i.root)&&!floSeen.has(i.root)){floSeen.add(i.root);floaters.push(g.label+'.'+i.name)}
 }
 const rows=[];
 for(const p of inputPins)rows.push({name:p.props.name,kind:'in',nodeId:p.id,sig:p.props.sig||'node',width:p.props.width||8});
 for(const p of outputPins)rows.push({name:p.props.name,kind:'out',root:uf.find(key(p.id,'IN')),nodeId:p.id,driven:drivers.has(uf.find(key(p.id,'IN'))),sig:p.props.sig||'node',width:p.props.width||8});
 return{uf,gates,ffs,inputPins,outputPins,drivers,floaters,rows,errors};
}
function makeSimState(nl){return{values:new Map(),prevClk:new Map(),q:new Map(nl.ffs.map(f=>[f.id,f.q]))}}
function settle(nl,st){
 const read=i=>{const v=st.values.get(i.root);return v===undefined?i.def:v};
 const maxIter=Math.max(40,nl.gates.length*3+nl.ffs.length*3);
 let it=0,stable=false;
 for(;it<maxIter;it++){
  let ch=false;
  for(const f of nl.ffs){
   let q=st.q.get(f.id);
   if(f.props.async){
    const prn=read(f.ins.find(i=>i.name==='PRN')||{def:1,root:'_'}),clrn=read(f.ins.find(i=>i.name==='CLRN')||{def:1,root:'_'});
    if(clrn===0)q=0;else if(prn===0)q=1;
   }
   st.q.set(f.id,q);
   const qo=f.outs.find(o=>o.name==='Q'),qno=f.outs.find(o=>o.name==='QN');
   if(qo&&st.values.get(qo.root)!==q){st.values.set(qo.root,q);ch=true}
   if(qno&&st.values.get(qno.root)!==inv(q)){st.values.set(qno.root,inv(q));ch=true}
  }
  for(const g of nl.gates){
   if(g.type!=='SPLIT'&&g.ins.some(i=>i.sig!=='node'))continue;
   const ins=g.ins.map(read);
   const outs=evalGate(g.type,g.props,ins);
   g.outs.forEach((o,i)=>{const v=outs[i]===undefined?3:outs[i];if(st.values.get(o.root)!==v){st.values.set(o.root,v);ch=true}});
  }
  if(!ch){stable=true;break}
 }
 return{stable,iters:it};
}
function stepSim(nl,st,stimAt){
 for(const p of nl.inputPins)st.values.set(nl.uf.find(key(p.id,'OUT')),stimAt(p.props.name));
 let res=settle(nl,st);
 for(let round=0;round<8;round++){
  let any=false;
  for(const f of nl.ffs){
   const clkIn=f.ins.find(i=>i.name==='CLK');
   const c=clkIn?(()=>{const v=st.values.get(clkIn.root);return v===undefined?0:v})():0;
   const pc=st.prevClk.get(f.id)||0;
   if(pc===0&&c===1){
    const ins=f.ins.map(i=>{const v=st.values.get(i.root);return v===undefined?i.def:v});
    const nq=ffNext(f,st.q.get(f.id),ins);
    if(nq!==st.q.get(f.id)){st.q.set(f.id,nq);any=true}
   }
   st.prevClk.set(f.id,c);
  }
  if(!any)break;
  res=settle(nl,st);
 }
 return res;
}

function wavesOf(f){if(!f.waves)f.waves={end:120,step:1,stim:{},patterns:{},groups:[]};return f.waves}
function samples(f){const w=wavesOf(f);return Math.round(w.end/w.step)+1}
function ensureStim(f,name){
 const w=wavesOf(f),N=samples(f);
 let a=w.stim[name];
 if(!a){a=new Array(N).fill(0);w.stim[name]=a}
 if(a.length!==N){const b=new Array(N);for(let i=0;i<N;i++)b[i]=a[Math.min(a.length-1,Math.round(i*N/a.length))]||0;w.stim[name]=b}
 return w.stim[name];
}
function genPattern(kind,prm,N,step){
 const a=new Array(N);
 const width=prm.width||1,max=(2**Math.min(width,53))-1;
 let seed=(prm.seed||12345)>>>0;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<N;i++){
  const t=i*step;
  if(kind==='const')a[i]=clamp(Number(prm.v)||0,0,max);
  else if(kind==='clock'){const p=Math.max(step,prm.period||20),ph=((t-(prm.offset||0))%p+p)%p;const hi=ph<p*(prm.duty||50)/100;a[i]=width>1?(hi?max:0):(hi?1:0)}
  else if(kind==='count'){const p=Math.max(step,prm.period||20);const c=Math.floor(Math.max(0,t-(prm.offset||0))/p);a[i]=width>1?(c%(max+1)):((c>>(prm.bit||0))&1)}
  else a[i]=0;
 }
 if(kind==='random'){const p=Math.max(step,prm.period||20);let v=0;
  for(let i=0;i<N;i++){const chunk=Math.floor((i*step-(prm.offset||0))/p);if(i===0||chunk!==Math.floor(((i-1)*step-(prm.offset||0))/p))v=width>1?Math.floor(rnd()*(max+1)):(rnd()<.5?1:0);a[i]=v}}
 return a;
}
function applyPattern(f,names,kind,prm){
 pushUndo(f);
 const w=wavesOf(f),N=samples(f);
 names.forEach((nm,idx)=>{
  const info=pinInfo(f,nm);
  const p=Object.assign({},prm);p.width=info.sig==='node'?1:info.width;
  if(kind==='count'&&info.sig==='node')p.bit=prm.bit!=null?prm.bit:idx;
  w.stim[nm]=genPattern(kind,p,N,w.step);
  w.patterns[nm]={kind,prm:p};
 });
 changed();drawWave();
}
function resizeWaves(f,end,step){
 const w=wavesOf(f);const oldN=Math.round(w.end/w.step)+1,oldStep=w.step;
 const N=Math.round(end/step)+1;
 if(N>8001){toast('Too many samples — increase resolution','warn');return false}
 for(const nm in w.stim){const a=w.stim[nm],b=new Array(N);
  for(let i=0;i<N;i++)b[i]=a[clamp(Math.round(i*step/oldStep),0,oldN-1)]||0;w.stim[nm]=b}
 w.end=end;w.step=step;return true;
}
function groupValue(f,g,idx){
 let v=0,anyX=false;
 g.members.forEach(nm=>{const a=ensureStim(f,nm);const b=a[idx];if(b>1&&b<4)anyX=true;v=(v<<1)|(b===1?1:0)});
 return anyX?-1:v;
}
let runT=null;
function scheduleRun(){clearTimeout(runT);runT=setTimeout(runSim,110)}
function runSim(){
 const f=fileById(UI.waveFile)||activeFile();if(!f)return;
 if(!getDoc(f)){UI.sim=null;drawWave();updateStatus();return}
 const nl=buildNetlist(f.id);
 nl.errors.forEach(e=>clog('error','[sim] '+e));
 const w=wavesOf(f),N=samples(f);
 nl.inputPins.forEach(p=>ensureStim(f,p.props.name));
 const st=makeSimState(nl);
 const frames=new Array(N),outs={};
 nl.rows.filter(r=>r.kind==='out').forEach(r=>outs[r.name]=new Array(N));
 let unstable=false,maxIt=0;
 for(let i=0;i<N;i++){
  const res=stepSim(nl,st,nm=>{const a=w.stim[nm];return a?a[i]:0});
  if(!res.stable)unstable=true;maxIt=Math.max(maxIt,res.iters);
  frames[i]=new Map(st.values);
  for(const r of nl.rows)if(r.kind==='out')outs[r.name][i]=r.driven?(st.values.get(r.root)??2):2;
 }
 UI.sim={file:f.id,nl,frames,outs,N,unstable,maxIt};
 if(unstable)clog('warn','[sim] Combinational loop did not settle — showing last values');
 if(nl.floaters.length)clog('warn','[sim] '+nl.floaters.length+' floating input(s): '+nl.floaters.slice(0,6).join(', ')+(nl.floaters.length>6?' …':''));
 UI.canvasDirty=true;drawWave();renderInspector(true);updateStatus();
 if(UI.bp==='truth'&&UI.truth&&UI.truth.file===f.id)renderTruth();
}
function frameAtCursor(){
 if(!UI.sim)return null;
 const f=fileById(UI.sim.file);if(!f)return null;
 const w=wavesOf(f);const i=clamp(Math.round(UI.cursor/w.step),0,UI.sim.N-1);
 return UI.sim.frames[i];
}
function netVal(nl,frame,k){if(!nl||!frame)return undefined;return frame.get(nl.uf.find(k))}

