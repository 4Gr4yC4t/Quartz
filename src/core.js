"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let _uid=1; const uid=p=>(p||'id')+(_uid++)+'_'+Math.random().toString(36).slice(2,6);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const snap=v=>Math.round(v/10)*10;
const fmtT=t=>{const v=Math.round(t*100)/100;return (Number.isInteger(v)?v.toFixed(1):String(v))+' ns'};
const deepCopy=o=>JSON.parse(JSON.stringify(o));
const isIdent=s=>/^[A-Za-z_][A-Za-z0-9_]*$/.test(s);
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
const sigOf=p=>p&&p.sig||'node';
const widthOf=p=>p&&p.width||8;
const sigMatch=(a,b)=>sigOf(a)===sigOf(b)&&(sigOf(a)==='node'||widthOf(a)===widthOf(b));

const IC={
menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
open:'<path d="M3 8V6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1M3 8h18l-2.5 10a2 2 0 0 1-2 1.5H7a2 2 0 0 1-2-1.6L3 8Z"/>',
save:'<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M8 3v5h7V3M7 21v-7h10v7"/>',


help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5.1.7c0 1.7-2.6 2.2-2.6 3.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
sliders:'<path d="M4 8h10M18 8h2M4 16h4M12 16h8"/><circle cx="15" cy="8" r="2.4"/><circle cx="9" cy="16" r="2.4"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
code:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/>',
sch:'<path d="M4 9h4M4 15h4M16 12h4"/><path d="M8 6.5h4a5.5 5.5 0 0 1 0 11H8v-11Z"/>',
star:'<path d="m12 3 2.5 5.6 6 .6-4.5 4 1.3 5.9L12 16l-5.3 3.1L8 13.2l-4.5-4 6-.6L12 3Z"/>',
more:'<circle cx="6" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18" cy="12" r="1.4" fill="currentColor"/>',
cursor:'<path d="M6 3l12 9-5.5 1L15 19l-2.6 1.2L10 14.5 6 18V3Z"/>',
hand:'<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-5.5v-1a1.5 1.5 0 0 1 3 0V11m0-4.5a1.5 1.5 0 0 1 3 0V13m0-3a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1c-2.5 0-4-1-5.5-3L5 14.5a1.6 1.6 0 0 1 2.4-2L8 13"/>',
undo:'<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3"/>',
redo:'<path d="m16 5 5 5-5 5M21 10H10a6 6 0 0 0 0 12h3"/>',
flip:'<path d="M12 3v18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
zin:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6M11 8v6"/>',
zout:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6"/>',
fit:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><rect x="9" y="9" width="6" height="6"/>',
grid:'<circle cx="6" cy="6" r="1" fill="currentColor"/><circle cx="12" cy="6" r="1" fill="currentColor"/><circle cx="18" cy="6" r="1" fill="currentColor"/><circle cx="6" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="18" cy="12" r="1" fill="currentColor"/><circle cx="6" cy="18" r="1" fill="currentColor"/><circle cx="12" cy="18" r="1" fill="currentColor"/><circle cx="18" cy="18" r="1" fill="currentColor"/>',
theme:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16V4Z" fill="currentColor"/>',
live:'<path d="M3 12h4l2-6 4 12 2-6h6"/>',
cam:'<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.5"/>',
dl:'<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/>',
x:'<path d="M6 6l12 12M18 6 6 18"/>',
chevD:'<path d="m6 9 6 6 6-6"/>',up:'<path d="m6 15 6-6 6 6"/>',
check:'<path d="m4.5 12.5 5 5 10-11"/>',
file:'<path d="M6 3h8l5 5v13H6V3Z"/><path d="M14 3v5h5"/>',
};
const icon=(n,s=17)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+IC[n]+'</svg>';

function toast(msg,kind='info',action){
 const t=document.createElement('div');t.className='toast '+kind;
 t.innerHTML='<span>'+esc(msg)+'</span>'+(action?'<button class="ta">'+esc(action.label)+'</button>':'');
 $('#toastRoot').appendChild(t);
 const kill=()=>{t.classList.add('out');setTimeout(()=>t.remove(),260)};
 if(action)t.querySelector('.ta').onclick=()=>{action.fn();kill()};
 setTimeout(kill,action?6000:3400);

}
const CON={list:[],filter:'all',unreadErr:0};
function clog(kind,msg){
 CON.list.push({kind,msg,t:new Date()});if(CON.list.length>300)CON.list.shift();
 if(kind==='error'&&UI.bp!=='con'){CON.unreadErr++;const b=$('#conBadge');b.textContent=CON.unreadErr;b.classList.remove('hidden')}
 renderConsole();
}
function renderConsole(){
 if(UI.bp!=='con')return;
 const rows=CON.list.filter(e=>CON.filter==='all'||e.kind===CON.filter);
 $('#conList').innerHTML=rows.map(e=>'<div class="centry '+e.kind+'"><span class="ct">'+e.t.toTimeString().slice(0,8)+'</span><span class="ck">'+e.kind.toUpperCase()+'</span><span class="cm">'+esc(e.msg)+'</span></div>').join('')||'<div style="color:var(--faint);padding:14px">Console is clear.</div>';
 $('#conList').scrollTop=1e9;
}

let P=null;
const UI={
 tabs:[],active:null,sel:new Set(),selWire:null,
 placing:null,placeDrag:false,placeMoved:false,wiring:null,
 hoverPort:null,hoverNode:null,hoverWire:null,
 view:{x:40,y:40,k:1},views:{},
 tool:'select',space:false,grid:true,theme:'classic',live:true,
 gesture:null,rubber:null,clip:null,
 waveFile:null,waveSel:new Set(),waveRange:null,cursor:24,
 bp:'wave',codeDirty:false,codeView:'sch',
 flowT:0,canvasDirty:true,born:{},
 undo:{},redo:{},truth:null,sim:null,pinch:null,
};
const fileById=id=>P?P.files.find(f=>f.id===id):null;
const activeFile=()=>fileById(UI.active);
function getDoc(f){if(!f)return null;return f.type==='sch'?f.doc:(f.compiled?f.compiled.doc:null)}
function nodeById(doc,id){return doc.nodes.find(n=>n.id===id)}
const key=(n,p)=>n+':'+p;
function pinInfo(f,name){const d=getDoc(f);const n=d&&d.nodes.find(n=>(n.type==='INPUT'||n.type==='OUTPUT')&&n.props.name===name);return n?{sig:n.props.sig||'node',width:n.props.width||8}:{sig:'node',width:1}}

const GATE_TYPES=['AND','OR','NAND','NOR','XOR','XNOR'];
const FF_TYPES=['DFF','SRFF','JKFF','TFF'];
const TYPE_INFO={
 INPUT:{cat:'Pins & Power',desc:'Input pin'},OUTPUT:{cat:'Pins & Power',desc:'Output pin'},
 SPLIT:{cat:'Routing',desc:'Bus splitter'},
 VCC:{cat:'Pins & Power',desc:'Constant 1'},GND:{cat:'Pins & Power',desc:'Constant 0'},
 AND:{cat:'Gates',desc:'All inputs high'},OR:{cat:'Gates',desc:'Any input high'},NOT:{cat:'Gates',desc:'Inverter'},
 NAND:{cat:'Gates',desc:'NOT-AND'},NOR:{cat:'Gates',desc:'NOT-OR'},XOR:{cat:'Gates',desc:'Odd parity'},XNOR:{cat:'Gates',desc:'Even parity'},
 BUF:{cat:'Gates',desc:'Buffer'},TRI:{cat:'Gates',desc:'Tri-state buffer'},
 DFF:{cat:'Sequential',desc:'D flip-flop'},SRFF:{cat:'Sequential',desc:'Set/Reset flip-flop'},JKFF:{cat:'Sequential',desc:'J-K flip-flop'},TFF:{cat:'Sequential',desc:'Toggle flip-flop'},
 MUX:{cat:'Routing',desc:'Multiplexer'},DMUX:{cat:'Routing',desc:'Demultiplexer'},ENC:{cat:'Routing',desc:'Priority encoder'},DEC:{cat:'Routing',desc:'Binary decoder'},
 MODULE:{cat:'Project',desc:'Sub-circuit instance'},
};
function defaultProps(type){
 if(type==='SPLIT')return{width:2};
 if(GATE_TYPES.includes(type))return{inputs:2};
 if(type==='INPUT'||type==='OUTPUT')return{name:'pin',dir:'E',sig:'node',width:8};
 if(type==='MUX'||type==='DMUX')return{sel:1};
 if(type==='ENC'||type==='DEC')return{width:2};
 if(FF_TYPES.includes(type))return{async:type==='SRFF',init:0};
 if(type==='MODULE')return{file:null};
 return{};
}
function portsOf(f){
 const doc=getDoc(f);if(!doc)return[];
 const pins=doc.nodes.filter(n=>n.type==='INPUT'||n.type==='OUTPUT');
 pins.sort((a,b)=>f.type==='sch'?((a.y-b.y)||(a.x-b.x)):((a._ord||0)-(b._ord||0)));
 const seen=new Set(),out=[];
 for(const p of pins){let nm=p.props.name;if(seen.has(nm))continue;seen.add(nm);out.push({name:nm,dir:p.type==='INPUT'?'in':'out',nodeId:p.id,sig:p.props.sig||'node',width:p.props.width||8})}
 return out;
}
function nodeGeom(n){
 const t=n.type,pr=n.props||{};
 const mk=(name,kind,x,y,dir,def,sig,width)=>({name,kind,x,y,dir,def:def||0,sig:sig||'node',width:width||8});
 if(t==='SPLIT'){
  const width=clamp(pr.width||2,2,64),h=width*16+16;
  const ports=[mk('B','in',n.x,n.y+h/2,'W',0,'bus',width)];
  for(let i=0;i<width;i++)ports.push(mk('Y'+i,'out',n.x+80,n.y+16*(width-i),'E'));
  return {w:80,h,ports};
 }
 if(t==='INPUT'||t==='OUTPUT'){
  const d=pr.dir||'E',horiz=d==='E'||d==='W';
  const w=horiz?70:20,h=horiz?20:70;
  let px,py;
  if(t==='INPUT'){px=d==='E'?n.x+70:d==='W'?n.x:n.x+10;py=d==='S'?n.y+70:d==='N'?n.y:n.y+10}
  else{px=d==='E'?n.x:d==='W'?n.x+70:n.x+10;py=d==='S'?n.y:d==='N'?n.y+70:n.y+10}
  const dir=t==='INPUT'?d:({E:'W',W:'E',S:'N',N:'S'})[d];
  return{w,h,ports:[mk(t==='INPUT'?'OUT':'IN',t==='INPUT'?'out':'in',px,py,dir,0,pr.sig||'node',pr.width||8)]};
 }
 if(t==='VCC'||t==='GND')return{w:32,h:34,ports:[mk('Y','out',n.x+16,n.y+34,'S')]};
 if(t==='NOT'||t==='BUF')return{w:64,h:32,ports:[mk('A','in',n.x,n.y+16,'W'),mk('Y','out',n.x+64,n.y+16,'E')]};
 if(t==='TRI')return{w:64,h:48,ports:[mk('A','in',n.x,n.y+16,'W'),mk('Y','out',n.x+64,n.y+16,'E'),mk('OE','in',n.x+30,n.y+48,'S',0)]};
 if(GATE_TYPES.includes(t)){
  const cnt=clamp(pr.inputs||2,2,8),h=Math.max(40,cnt*16+8),w=80;
  const ports=[];const cy=n.y+h/2;
  for(let i=0;i<cnt;i++)ports.push(mk('I'+i,'in',n.x,cy+(i-(cnt-1)/2)*16,'W'));
  ports.push(mk('Y','out',n.x+w,cy,'E'));
  return{w,h,ports};
 }
 if(FF_TYPES.includes(t)){
  const L=t==='DFF'?['D']:t==='SRFF'?['S','R']:t==='JKFF'?['J','K']:['T'];
  const left=[...L,'CLK'];if(t==='DFF'&&pr.en)left.splice(1,0,'EN');
  const h=Math.max(64,left.length*16+24),w=88,cy=n.y+h/2;
  const ports=left.map((nm,i)=>mk(nm,'in',n.x,cy+(i-(left.length-1)/2)*16,'W'));
  ['Q','QN'].forEach((nm,i)=>ports.push(mk(nm,'out',n.x+w,cy+(i-.5)*16,'E')));
  if(pr.async){ports.push(mk('PRN','in',n.x+w/2,n.y,'N',1));ports.push(mk('CLRN','in',n.x+w/2,n.y+h,'S',1))}
  return{w,h,ports};
 }
 if(t==='MUX'||t==='DMUX'){
  const s=clamp(pr.sel||1,1,3),din=1<<s;
  const h=Math.max(64,din*16+16),w=72,cy=n.y+h/2;
  const ports=[];
  if(t==='MUX'){for(let i=0;i<din;i++)ports.push(mk('D'+i,'in',n.x,cy+(i-(din-1)/2)*16,'W'));ports.push(mk('Y','out',n.x+w,cy,'E'))}
  else{ports.push(mk('D','in',n.x,cy,'W'));for(let i=0;i<din;i++)ports.push(mk('Y'+i,'out',n.x+w,cy+(i-(din-1)/2)*16,'E'))}
  for(let i=0;i<s;i++)ports.push(mk('S'+i,'in',n.x+w/2+(i-(s-1)/2)*16,n.y+h,'S'));
  return{w,h,ports};
 }
 if(t==='ENC'||t==='DEC'){
  const wd=clamp(pr.width||2,1,3),n2=1<<wd;
  const nin=t==='ENC'?n2:wd,nout=t==='ENC'?wd+1:n2;
  const h=Math.max(52,Math.max(nin,nout)*16+18),w=88,cy=n.y+h/2;
  const ports=[];
  if(t==='ENC'){for(let i=0;i<n2;i++)ports.push(mk('I'+i,'in',n.x,cy+(i-(n2-1)/2)*16,'W'));
   for(let i=0;i<wd;i++)ports.push(mk('A'+i,'out',n.x+w,cy+(i-wd/2)*16,'E'));ports.push(mk('V','out',n.x+w,cy+(wd/2)*16,'E'))}
  else{for(let i=0;i<wd;i++)ports.push(mk('A'+i,'in',n.x,cy+(i-(wd-1)/2)*16,'W'));
   for(let i=0;i<n2;i++)ports.push(mk('Y'+i,'out',n.x+w,cy+(i-(n2-1)/2)*16,'E'))}
  return{w,h,ports};
 }
 if(t==='MODULE'){
  const f=fileById(pr.file),ps=f?portsOf(f):[];
  const ins=ps.filter(p=>p.dir==='in'),outs=ps.filter(p=>p.dir==='out');
  const maxIn=Math.max(2,...ins.map(p=>p.name.length)),maxOut=Math.max(2,...outs.map(p=>p.name.length));
  const w=Math.max(110,44+(maxIn+maxOut)*7.5),h=Math.max(52,Math.max(ins.length,outs.length,1)*16+22),cy=n.y+h/2;
  const ports=[];
  ins.forEach((p,i)=>ports.push(mk(p.name,'in',n.x,cy+(i-(ins.length-1)/2)*16,'W',0,p.sig,p.width)));
  outs.forEach((p,i)=>ports.push(mk(p.name,'out',n.x+w,cy+(i-(outs.length-1)/2)*16,'E',0,p.sig,p.width)));
  return{w,h,ports,missing:!f,childPorts:ps};
 }
 return{w:60,h:40,ports:[]};
}
function portOf(n,name){const g=nodeGeom(n);return g.ports.find(p=>p.name===name)}
function typeLabel(n){
 const t=n.type,pr=n.props||{};
 if(GATE_TYPES.includes(t))return t+(pr.inputs||2);
 if(t==='MUX')return 'MUX'+(1<<(pr.sel||1));
 if(t==='DMUX')return 'DMUX'+(1<<(pr.sel||1));
 if(t==='ENC')return 'ENC'+(1<<(pr.width||2));
 if(t==='DEC')return 'DEC'+(pr.width||2);
 if(t==='MODULE'){const f=fileById(pr.file);return f?f.name:'missing'}
 if(t==='INPUT'||t==='OUTPUT')return t+(pr.sig&&pr.sig!=='node'?(' · '+pr.sig+(pr.sig==='bus'?'['+(pr.width||8)+']':'')):'');
 return t;
}

function pushUndo(f){
 const st=UI.undo[f.id]||(UI.undo[f.id]=[]);
 st.push(JSON.stringify({doc:f.doc,waves:f.waves}));
 if(st.length>80)st.shift();
 UI.redo[f.id]=[];
}
function undoRedo(dir){
 const f=activeFile();if(!f||f.type!=='sch')return;
 const from=dir==='undo'?UI.undo[f.id]:UI.redo[f.id],to=dir==='undo'?UI.redo[f.id]:UI.undo[f.id];
 if(!from||!from.length){toast('Nothing to '+dir,'info');return}
 (to||(dir==='undo'?UI.redo[f.id]=[]:UI.undo[f.id]=[])).push(JSON.stringify({doc:f.doc,waves:f.waves}));
 const s=JSON.parse(from.pop());f.doc=s.doc;f.waves=s.waves;
 UI.sel.clear();UI.selWire=null;changed();
}
let saveSoonT=null;
function changed(structural){
 if(structural)UI.truth=null;
 UI.canvasDirty=true;scheduleRun();renderInspector();
 clearTimeout(saveSoonT);saveSoonT=setTimeout(saveLocal,900);
 if(structural){renderTabs();renderPalette()}
 updateStatus();
}
function nextInstLabel(doc){
 let i=0;const used=new Set(doc.nodes.map(n=>n.label));
 while(used.has('inst'+(i===0?'':i)))i++;
 return 'inst'+(i===0?'':i);
}
function nextPinName(doc,base){
 let i=1;const used=new Set(doc.nodes.filter(n=>n.type==='INPUT'||n.type==='OUTPUT').map(n=>n.props.name));
 while(used.has(base+i))i++;return base+i;
}
function addNode(f,type,x,y,props,label){
 const doc=f.doc;
 const n={id:uid('n'),type,x:snap(x),y:snap(y),props:Object.assign(defaultProps(type),props||{}),label:label||nextInstLabel(doc)};
 if(type==='INPUT'||type==='OUTPUT'){n.props.name=n.props.name==='pin'?nextPinName(doc,'pin_name'):n.props.name;n.label=''}
 doc.nodes.push(n);UI.born[n.id]=performance.now();
 return n;
}
function removeNodes(f,ids){
 const doc=f.doc,idset=new Set(ids);
 doc.nodes=doc.nodes.filter(n=>!idset.has(n.id));
 doc.wires=doc.wires.filter(w=>!idset.has(w.a.n)&&!idset.has(w.b.n));
 for(const d of doc.drafts||[])for(const e of d.ends)if(idset.has(e.n)){delete e.n;delete e.p}
}
function pruneWires(f){
 const doc=f.doc;
 doc.wires=doc.wires.filter(w=>{
  const na=nodeById(doc,w.a.n),nb=nodeById(doc,w.b.n);
  if(!na||!nb)return false;
  const pa=portOf(na,w.a.p),pb=portOf(nb,w.b.p);
  return pa&&pb&&sigMatch(pa,pb);
 });
}
function connect(f,from,to){
 const doc=f.doc;
 const na=nodeById(doc,from.n),nb=nodeById(doc,to.n);
 if(!na||!nb)return false;
 let pa=portOf(na,from.p),pb=portOf(nb,to.p);
 if(!pa||!pb)return false;
 if(from.n===to.n){toast('Cannot wire a node to itself','warn');return false}
 if(pa.kind===pb.kind){toast(pa.kind==='out'?'Wire output → input':'Both are inputs — start from an output port','warn');return false}
 if(pa.kind==='in'){[from,to]=[to,from];[pa,pb]=[pb,pa]}
 if(pa.sig==='bus'&&pb.sig==='node'){
  const sink=nodeById(doc,to.n),width=pa.width;
  let split=doc.wires.filter(w=>w.a.n===from.n&&w.a.p===from.p).map(w=>nodeById(doc,w.b.n)).find(n=>n?.type==='SPLIT');
  if(!split){
   const x=pb.x-pa.x>=120?(pa.x+pb.x-80)/2:pa.x+24;
   split=addNode(f,'SPLIT',x,pa.y-width*8-8,{width});
   connect(f,from,{n:split.id,p:'B'});
  }
  const group=nodeGeom(sink).ports.filter(p=>p.kind==='in'&&p.name[0]===to.p[0]);
  const all=/^[ADSI]\d+$/.test(to.p)&&group.length===width&&!doc.wires.some(w=>w.b.n===to.n&&group.some(p=>p.name===w.b.p));
  if(all)group.forEach((p,i)=>connect(f,{n:split.id,p:'Y'+(width-1-i)},{n:to.n,p:p.name}));
  else {
   const bit=Math.max(0,group.length-1-group.findIndex(p=>p.name===to.p));
   connect(f,{n:split.id,p:'Y'+Math.min(width-1,bit)},to);
  }
  toast('Bus split into bits. Drag any Y port to change a connection.','info');
  return true;
 }
 if(!sigMatch(pa,pb)){toast('Signal mismatch: '+sigOf(pa)+' cannot drive '+sigOf(pb)+(sigOf(pa)==='bus'&&sigOf(pb)==='bus'?' (width differs)':''),'error');return false}
 const existing=doc.wires.find(w=>w.b.n===to.n&&w.b.p===to.p);
 if(existing)doc.wires=doc.wires.filter(w=>w!==existing);
 doc.wires.push({id:uid('w'),a:{n:from.n,p:from.p},b:{n:to.n,p:to.p},sig:sigOf(pa),width:widthOf(pa)});
 
 return true;
}
function canPlaceModule(fid,intoId){
 const visit=(cur,path)=>{
  if(cur===intoId)return true;
  if(path.has(cur))return false;path.add(cur);
  const f=fileById(cur),doc=getDoc(f);if(!doc)return false;
  for(const n of doc.nodes)if(n.type==='MODULE'&&n.props.file&&visit(n.props.file,path))return true;
  return false;
 };
 return !visit(fid,new Set());
}

