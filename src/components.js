
function paletteIcon(type,props){
 const c=document.createElement('canvas'),ctx=c.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2);
 c.width=44*dpr;c.height=34*dpr;c.style.width='44px';c.style.height='34px';
 const n={id:'__p',type,x:0,y:0,props:Object.assign(defaultProps(type),props||{}),label:''};
 if(type==='INPUT'||type==='OUTPUT')n.props.name='';
 const g=nodeGeom(n),pad=6;
 const k=Math.min((44-pad*2)/Math.max(g.w,40),(34-pad*2)/Math.max(g.h+18,30),.62);
 ctx.setTransform(dpr*k,0,0,dpr*k,dpr*(44-g.w*k)/2,dpr*(34-g.h*k)/2+5);
 drawNode(ctx,n,document.documentElement.dataset.theme==='light'?THEMES.paletteLight:THEMES.palette,{mini:true});
 return c;
}
function renderPalette(){
 const list=$('#palList'),q=($('#palSearch').value||'').toLowerCase();
 list.innerHTML='';
 const cats=['Pins & Power','Gates','Sequential','Routing','Project modules'],items=[];
 const add=(type,props,name,desc)=>items.push({cat:TYPE_INFO[type]?TYPE_INFO[type].cat:'Project modules',type,props,name:name||type,desc:desc||(TYPE_INFO[type]||{}).desc});
 add('INPUT');add('OUTPUT');add('VCC');add('GND');
 for(const t of['AND','OR','NOT','NAND','NOR','XOR','XNOR','BUF','TRI'])add(t);
 for(const t of['DFF','SRFF','JKFF','TFF'])add(t);
 add('MUX');add('DMUX');add('ENC');add('DEC'); add('SPLIT');
 add('INPUT',{sig:'bus',width:2},'BUS IN','2-bit input bus');
 add('OUTPUT',{sig:'bus',width:2},'BUS OUT','2-bit output bus');
 add('INPUT',{sig:'conduit',width:8},'CONDUIT IN','Bundled conduit input');
 add('OUTPUT',{sig:'conduit',width:8},'CONDUIT OUT','Bundled conduit output');
 const af=activeFile();
 for(const f of P.files){
  if(af&&f.id===af.id)continue;
  const ok=af&&af.type==='sch'?canPlaceModule(f.id,af.id):true;
  const ps=portsOf(f);
  const kinds=[...new Set(ps.map(p=>p.sig))].join('/');
  items.push({cat:'Project modules',type:'MODULE',props:{file:f.id},name:f.name,desc:ps.length+' ports ('+kinds+') · '+(f.type==='sch'?'bdf':'v'),disabled:!ok||!getDoc(f)});
 }
 for(const cat of cats){
  const its=items.filter(i=>i.cat===cat&&(!q||i.name.toLowerCase().includes(q)||(i.desc||'').toLowerCase().includes(q)));
  if(!its.length)continue;
  const h=document.createElement('div');h.className='pgroup';h.textContent=cat;list.appendChild(h);
  for(const it of its){
   const d=document.createElement('div');
   d.className='pitem'+(it.disabled?' disabled':'')+(UI.placing&&UI.placing.type===it.type&&JSON.stringify(UI.placing.props)===JSON.stringify(Object.assign(defaultProps(it.type),it.props||{}))?' armed':'');
   d.title=it.desc||'';
   d.appendChild(paletteIcon(it.type,it.props));
   const tx=document.createElement('div');tx.innerHTML='<div class="pn">'+esc(it.name)+'</div><div class="pd">'+esc(it.desc||'')+'</div>';
   d.appendChild(tx);
   if(!it.disabled){
    d.addEventListener('pointerdown',e=>{
     e.preventDefault();armPlace(it.type,it.props);
     UI.placeMoved=false;
     const startX=e.clientX,startY=e.clientY;
     const move=ev=>{
      if(Math.hypot(ev.clientX-startX,ev.clientY-startY)>6)UI.placeMoved=true;
      const r=screenRect();
      UI.placing.cur=(ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom)?worldFromScreen(ev.clientX-r.left,ev.clientY-r.top):null;
      UI.canvasDirty=true;
     };
     const up=ev=>{
      document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);
      const r=screenRect();
      const over=ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom;
      if(UI.placeMoved&&over&&UI.placing)placeAt(worldFromScreen(ev.clientX-r.left,ev.clientY-r.top),ev.shiftKey);
     };
     document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);
    });
   }
   list.appendChild(d);
  }
 }
}
$('#palSearch').addEventListener('input',renderPalette);
function fileIcon(f){return '<span class="ficon" style="color:'+(f.type==='sch'?'var(--mag)':'var(--teal)')+'">'+icon(f.type==='sch'?'sch':'code',15)+'</span>'}
function renderExplorer(){
 const t=$('#fileTree');t.innerHTML='';
 for(const f of P.files){
  const d=document.createElement('div');
  d.className='fitem'+(f.id===UI.active?' active':'');
  d.innerHTML=fileIcon(f)+'<span class="fname">'+esc(f.name)+'</span>'+(P.top===f.id?'<span class="topstar" title="Top-level module">★</span>':'')+'<span class="ftype">'+(f.type==='sch'?'bdf':'v')+'</span><button class="fmore">'+icon('more',14)+'</button>';
  d.addEventListener('click',e=>{if(e.target.closest('.fmore'))return;openTab(f.id);});
  d.querySelector('.fmore').addEventListener('click',e=>{e.stopPropagation();openFileMenu(f,e.currentTarget)});
  d.addEventListener('contextmenu',e=>{e.preventDefault();openFileMenu(f,null,e)});
  t.appendChild(d);
 }
 $('#waveFile').innerHTML=P.files.map(f=>'<option value="'+f.id+'"'+(f.id===UI.waveFile?' selected':'')+'>'+esc(f.name)+'</option>').join('');
}
function renderTabs(){
 const t=$('#tabbar');t.innerHTML='';
 for(const id of UI.tabs){
  const f=fileById(id);if(!f)continue;
  const d=document.createElement('div');
  d.className='tab'+(id===UI.active?' active':'');
  d.innerHTML=fileIcon(f)+'<span>'+esc(f.name)+'</span>'+(f.type==='sch'&&UI.codeView==='code'&&id===UI.active&&UI.codeDirty?'<span class="dirty"></span>':'')+'<button class="tx">'+icon('x',11)+'</button>';
  d.addEventListener('click',e=>{if(e.target.closest('.tx'))return;openTab(id)});
  d.querySelector('.tx').addEventListener('click',()=>closeTab(id));
  t.appendChild(d);
 }
}
function openTab(id){
 const f=fileById(id);if(!f)return;
 if(!UI.tabs.includes(id))UI.tabs.push(id);
 UI.active=id;UI.sel.clear();UI.selWire=null;UI.wiring=null;cancelPlace();
 UI.waveFile=id;UI.waveSel.clear();UI.waveRange=null;UI.codeDirty=false;
 if(f.type==='sch'){
  if(!UI.views[id]){UI.views[id]=true;requestAnimationFrame(()=>fitView())}
  else if(UI.viewSaved&&UI.viewSaved[id])UI.view=UI.viewSaved[id];
  showEditor('sch');
 }else{
  if(!f.compiled&&!f.compileErrors)compileVFile(f,true);
  showEditor('code');
 }
 UI.truth=null;
 renderExplorer();renderTabs();renderPalette();renderInspector();
 syncWaveControls();runSim();UI.canvasDirty=true;updateStatus();
}
function closeTab(id){
 const i=UI.tabs.indexOf(id);if(i<0)return;
 if(UI.active===id)(UI.viewSaved||(UI.viewSaved={}))[id]=Object.assign({},UI.view);
 UI.tabs.splice(i,1);
 if(UI.active===id){const next=UI.tabs[Math.min(i,UI.tabs.length-1)]||P.top;if(next)openTab(next)}
 renderTabs();
}
function showEditor(){
 const f=activeFile();if(!f)return;
 const isCode=f.type==='v'||UI.codeView==='code';
 $('#schWrap').classList.toggle('hidden',isCode);
 $('#codeWrap').classList.toggle('hidden',!isCode);
 if(isCode)loadCodeEditor(f);else UI.canvasDirty=true;
 renderCodeToolbar(f);
}
function uniqueFileName(base){let nm=base,i=1;while(P.files.some(f=>f.name===nm))nm=base+'_'+(i++);return nm}
function newFile(type,name){
 const nm=uniqueFileName(name||(type==='sch'?'module':'mod_v'));
 const f={id:uid('f'),name:nm,type,
  doc:type==='sch'?{nodes:[],wires:[]}:undefined,
  code:type==='v'?'// New Verilog module\nmodule '+nm+' (\n  input  a, b,\n  output y\n);\n  assign y = a & b;\nendmodule\n':undefined,
  waves:{end:120,step:1,stim:{},patterns:{},groups:[]}};
 P.files.push(f);
 if(type==='v')compileVFile(f,true);
 renderExplorer();renderPalette();openTab(f.id);
 clog('ok','Created '+(type==='sch'?'schematic':'Verilog file')+' "'+f.name+'"');
 saveSoon();
 return f;
}
function saveSoon(){clearTimeout(saveSoonT);saveSoonT=setTimeout(saveLocal,700)}
function deleteFile(f){
 if(P.files.length<=1){toast('A project needs at least one file','warn');return}
 const users=[];
 for(const other of P.files){const doc=getDoc(other);if(doc)for(const n of doc.nodes)if(n.type==='MODULE'&&n.props.file===f.id)users.push(other.name+'.'+n.label)}
 confirmModal('Delete "'+f.name+'"?',
  users.length?'This module is instantiated in: <b>'+esc(users.join(', '))+'</b>. Those instances will become invalid (outputs X).':'The file and its waveforms will be removed.',
  'Delete',
  ()=>{
   const idx=P.files.indexOf(f),snapshot=deepCopy(f);
   P.files.splice(idx,1);closeTab(f.id);
   if(P.top===f.id)P.top=P.files[0].id;
   renderExplorer();renderPalette();runSim();saveSoon();
   toast('Deleted "'+f.name+'"','warn',{label:'Undo',fn:()=>{
    P.files.splice(Math.min(idx,P.files.length),0,snapshot);
    if(snapshot.type==='v')compileVFile(snapshot,true);
    renderExplorer();renderPalette();openTab(snapshot.id);saveSoon();
   }});
  });
}
function renameFile(f){
 promptModal('Rename module','Module name (valid Verilog identifier)',f.name,val=>{
  if(!isIdent(val)){toast('Invalid identifier','error');return false}
  if(P.files.some(x=>x!==f&&x.name===val)){toast('Name already used','error');return false}
  f.name=val;renderExplorer();renderTabs();renderPalette();changed();saveSoon();
  clog('ok','Renamed module to "'+val+'"');
 });
}
function openFileMenu(f,anchor,ev){
 const items=[
  {label:'Open',icon:'open',fn:()=>openTab(f.id)},
  {label:'Rename…',icon:'code',fn:()=>renameFile(f)},
  {label:'Duplicate',icon:'dup',fn:()=>{const c=deepCopy(f);c.id=uid('f');c.name=uniqueFileName(f.name+'_copy');delete c.compiled;P.files.push(c);if(c.type==='v')compileVFile(c,true);renderExplorer();renderPalette();saveSoon();toast('Duplicated as "'+c.name+'"','ok')}},
  {label:P.top===f.id?'Top-level module ★':'Set as top-level',icon:'star',fn:()=>{P.top=f.id;renderExplorer();saveSoon();toast(f.name+' is now the top-level module','ok')}},
  {label:'Use in current schematic',icon:'sch',fn:()=>{
   const af=activeFile();
   if(!af||af.type!=='sch'){toast('Open a schematic tab first','warn');return}
   if(f.id===af.id||!canPlaceModule(f.id,af.id)){toast('Cannot place here (self-reference or cycle)','error');return}
   armPlace('MODULE',{file:f.id});
  }},
  {sep:true},
  {label:'Delete…',icon:'trash',danger:true,fn:()=>deleteFile(f)},
 ];
 if(ev)openCtx(ev.clientX,ev.clientY,items);
 else{const r=anchor.getBoundingClientRect();openCtx(r.left,r.bottom+4,items)}
}

function vchip(v,sig){
 const wide=sig&&sig!=='node';
 const lbl=v===undefined?'·':wide?('h'+v.toString(16).toUpperCase()):(v===2?'Z':v===3?'X':String(v));
 const cls=v===undefined?0:wide?(v>0?1:0):(v===1?1:v===2?2:v===3?3:0);
 return '<span class="vchip v'+cls+'">'+lbl+'</span>';
}
function renderInspector(simOnly){
 const ins=$('#inspector');
 if(simOnly&&ins.contains(document.activeElement))return;
 const f=activeFile();if(!f){ins.innerHTML='';return}
 let html='';
 const selNodes=[...UI.sel].map(id=>f.doc?nodeById(f.doc,id):null).filter(Boolean);
 const sim=UI.sim&&UI.sim.file===f.id?UI.sim:null;
 const frame=sim?frameAtCursor():null;
 if(selNodes.length===1){
  const n=selNodes[0],t=n.type,g=nodeGeom(n);
  html+='<div class="isec"><h4>Selection</h4><span class="typechip">'+esc(typeLabel(n))+'</span></div><div class="isec"><h4>Properties</h4>';
  if(t==='INPUT'||t==='OUTPUT'){
   html+='<div class="irow"><label>Name</label><input class="ifield" id="insName" value="'+esc(n.props.name)+'" spellcheck="false"></div>';
   html+='<div class="irow"><label>Direction</label><select class="ifield" id="insDir">'+['E','S','W','N'].map(d=>'<option value="'+d+'"'+(n.props.dir===d?' selected':'')+'>'+({E:'East →',S:'South ↓',W:'West ←',N:'North ↑'})[d]+'</option>').join('')+'</select></div>';
   html+='<div class="irow"><label>Wire type</label><select class="ifield" id="insSig">'+['node','bus','conduit'].map(s=>'<option value="'+s+'"'+((n.props.sig||'node')===s?' selected':'')+'>'+s+'</option>').join('')+'</select></div>';
   if((n.props.sig||'node')!=='node')html+='<div class="irow"><label>Width</label><div class="stepper"><button id="insWDec">−</button><span class="sv">'+(n.props.width||8)+' bit</span><button id="insWInc">+</button></div></div>';
   const pk=t==='INPUT'?'OUT':'IN';
   const val=frame?netVal(sim.nl,frame,key(n.id,pk)):undefined;
   html+='<div class="irow"><label>Value @cursor</label>'+vchip(val,n.props.sig)+'</div>';
   if(t==='INPUT')html+='<div class="irow"><button class="btn sm" id="insToggle">'+((n.props.sig||'node')==='node'?'Toggle at cursor':'Increment')+'</button><button class="btn sm" id="insClock">Clock…</button><button class="btn sm" id="insCount">Count…</button></div>';
  }else{
   html+='<div class="irow"><label>Instance</label><input class="ifield" id="insLabel" value="'+esc(n.label||'')+'" spellcheck="false"></div>';
   if(GATE_TYPES.includes(t))html+='<div class="irow"><label>Inputs</label><div class="stepper"><button id="insDec">−</button><span class="sv">'+(n.props.inputs||2)+'</span><button id="insInc">+</button></div></div>';
   if(t==='MUX'||t==='DMUX')html+='<div class="irow"><label>Select lines</label><div class="stepper"><button id="insDec">−</button><span class="sv">'+(n.props.sel||1)+' → '+(1<<(n.props.sel||1))+' ch</span><button id="insInc">+</button></div></div>';
   if(t==='ENC'||t==='DEC')html+='<div class="irow"><label>Code width</label><div class="stepper"><button id="insDec">−</button><span class="sv">'+(n.props.width||2)+' bit → '+(1<<(n.props.width||2))+'</span><button id="insInc">+</button></div></div>'; 
   if(t==='SPLIT')html+='<div class="irow"><label>Width</label><div class="stepper"><button id="insWDec">−</button><span>'+n.props.width+'</span><button id="insWInc">+</button></div></div>';
   if(FF_TYPES.includes(t)){
    html+='<div class="irow"><label>PRN / CLRN</label><div class="toggle'+(n.props.async?' on':'')+'" id="insAsync"></div></div>';
    html+='<div class="irow"><label>Initial Q</label><select class="ifield" id="insInit"><option value="0"'+(!n.props.init?' selected':'')+'>0</option><option value="1"'+(n.props.init?' selected':'')+'>1</option></select></div>';
   }
   if(t==='MODULE'){
    const child=fileById(n.props.file);
    html+='<div class="irow"><label>Source</label><span style="font:600 12px var(--mono);color:var(--teal)">'+esc(child?child.name:'missing')+'</span></div>';
    if(child)html+='<div class="irow"><button class="btn sm" id="insOpenSrc">'+icon('open',13)+' Open source</button></div>';
    if(child){
     html+='<table class="itable"><tr><th>Port</th><th>Type</th><th class="o">Val</th></tr>';
     for(const p of g.ports){const v=frame?netVal(sim.nl,frame,key(n.id,p.name)):undefined;
      html+='<tr><td>'+esc(p.name)+'</td><td style="color:var(--faint)">'+p.sig+(p.sig!=='node'?'['+p.width+']':'')+'</td><td>'+vchip(v,p.sig)+'</td></tr>'}
     html+='</table>';
    }
   }
  }
  html+='</div>';
  if(sim&&frame&&(GATE_TYPES.includes(t)||t==='NOT')&&t!=='BUF'){
   const cnt=t==='NOT'?1:Math.min(n.props.inputs||2,8);
   html+='<div class="isec"><h4>Live truth table</h4>';
   const curIns=g.ports.filter(p=>p.kind==='in').map(p=>netVal(sim.nl,frame,key(n.id,p.name)));
   if(cnt<=3){
    html+='<table class="itable"><tr>'+g.ports.filter(p=>p.kind==='in').map(p=>'<th>'+p.name+'</th>').join('')+'<th class="o">Y</th></tr>';
    for(let m=0;m<(1<<cnt);m++){
     const bits=Array.from({length:cnt},(_,i)=>(m>>(cnt-1-i))&1);
     const ov=evalGate(t,n.props,bits)[0];
     html+='<tr'+(curIns.every((v,i)=>v===bits[i])?' class="cur"':'')+'>'+bits.map(b=>'<td>'+b+'</td>').join('')+'<td class="'+(ov===1?'v1':'')+'">'+ov+'</td></tr>';
    }
    html+='</table>';
   }else html+='<div class="irow"><label>Now</label><span style="font:600 12px var(--mono)">'+curIns.map(v=>v===undefined?'·':v).join('')+' → </span>'+vchip(netVal(sim.nl,frame,key(n.id,'Y')))+'</div>';
   html+='</div>';
  }
  html+='<div class="isec"><h4>Actions</h4><div class="alignrow"><button class="btn sm" id="insDup">'+icon('dup',13)+' Duplicate</button><button class="btn sm danger" id="insDel">'+icon('trash',13)+' Delete</button></div></div>';
 }
 else if(selNodes.length>1){
  html+='<div class="isec"><h4>'+selNodes.length+' elements selected</h4><div class="alignrow">'+[['left','Align left'],['top','Align top'],['right','Align right'],['bottom','Align bottom'],['disth','Distribute H'],['distv','Distribute V']].map(([m,l])=>'<button class="btn sm" data-align="'+m+'">'+l+'</button>').join('')+'</div></div>';
  html+='<div class="isec"><div class="alignrow"><button class="btn sm" id="insDup">'+icon('dup',13)+' Duplicate</button><button class="btn sm danger" id="insDel">'+icon('trash',13)+' Delete</button></div></div>';
 }
 else if(UI.selWire&&f.doc){
  const w=f.doc.wires.find(x=>x.id===UI.selWire);
  if(w){
   const na=nodeById(f.doc,w.a.n),nb=nodeById(f.doc,w.b.n);
   const val=sim&&frame?netVal(sim.nl,frame,key(w.a.n,w.a.p)):undefined;
   html+='<div class="isec"><h4>Wire</h4><span class="typechip">'+esc((w.sig||'node').toUpperCase())+(w.sig!=='node'?' '+(w.width||8)+'b':'')+'</span></div>';
   html+='<div class="isec"><div class="irow"><label>Type</label><select class="ifield" id="insWSig">'+['node','bus','conduit'].map(s=>'<option value="'+s+'"'+((w.sig||'node')===s?' selected':'')+'>'+s+'</option>').join('')+'</select></div>';
   html+='<div class="irow"><label>From</label><span style="font:500 11px var(--mono);color:var(--dim)">'+esc((na?(na.label||na.props.name||na.type):'?')+'.'+w.a.p)+'</span></div>';
   html+='<div class="irow"><label>To</label><span style="font:500 11px var(--mono);color:var(--dim)">'+esc((nb?(nb.label||nb.props.name||nb.type):'?')+'.'+w.b.p)+'</span></div>';
   html+='<div class="irow"><label>Value</label>'+vchip(val,w.sig)+'</div>';
   html+='<div class="irow" style="color:var(--faint);font-size:10.5px">Drag a vertical segment to reshape. Type must match both ports.</div>';
   html+='<button class="btn sm danger" id="insDel">'+icon('trash',13)+' Delete wire</button></div>';
  }
 }
 else{
  const doc=getDoc(f);
  const nIn=doc?doc.nodes.filter(n=>n.type==='INPUT').length:0,nOut=doc?doc.nodes.filter(n=>n.type==='OUTPUT').length:0,nInst=doc?doc.nodes.filter(n=>n.type==='MODULE').length:0;
  const typed=doc?doc.nodes.filter(n=>(n.type==='INPUT'||n.type==='OUTPUT')&&n.props.sig&&n.props.sig!=='node').length:0;
  html+='<div class="isec"><h4>Module</h4><span class="typechip">'+esc(f.name)+'</span>'+(P.top===f.id?' <span class="typechip" style="color:var(--amber)">★ TOP</span>':'')+'</div>';
  html+='<div class="isec"><div class="statgrid"><div class="statbox"><div class="n">'+(doc?doc.nodes.length:0)+'</div><div class="l">Elements</div></div><div class="statbox"><div class="n">'+(doc?doc.wires.length:0)+'</div><div class="l">Wires</div></div><div class="statbox"><div class="n">'+nIn+' / '+nOut+'</div><div class="l">In / Out</div></div><div class="statbox"><div class="n">'+typed+'</div><div class="l">Bus / conduit</div></div></div></div>';
  if(sim)html+='<div class="isec"><h4>Simulation</h4><div class="irow"><label>Status</label><span style="font:600 11px var(--mono);color:'+(sim.unstable?'var(--amber)':'var(--green)')+'">'+(sim.unstable?'UNSTABLE':'SETTLED')+'</span></div><div class="irow"><label>Samples</label><span style="font:500 11px var(--mono);color:var(--dim)">'+sim.N+' × '+wavesOf(f).step+' ns</span></div><div class="irow"><label>Floating</label><span style="font:500 11px var(--mono);color:'+(sim.nl.floaters.length?'var(--amber)':'var(--dim)')+'">'+sim.nl.floaters.length+'</span></div></div>';
  html+='<div class="isec"><h4>Quick guide</h4><ul class="hintlist"><li><b>Node</b> = 1 bit (thin wire), <b>bus</b> = N bits (thick wire + [n:0]), <b>conduit</b> = bundle (hollow wire).</li><li>Select a pin → <b>Wire type</b> to make it bus/conduit. File-created blocks inherit these port types automatically.</li><li>Connect a bus to a decoder to split its bits. Match the bus and code widths for automatic wiring. Use Wire to draw loose ends.</li><li>Scrub the timing cursor to light up nets; click input pins to toggle/increment.</li><li><b>Double-click</b> a block to open its source file.</li></ul></div>';
 }
 ins.innerHTML=html;
 const n=selNodes.length===1?selNodes[0]:null;
 const bind=(id,fn)=>{const el=ins.querySelector('#'+id);if(el)el.addEventListener('click',fn)};
 bind('insDup',duplicateSelection);bind('insDel',deleteSelection);
 ins.querySelectorAll('[data-align]').forEach(b=>b.addEventListener('click',()=>alignSelection(b.dataset.align)));
 const ws=ins.querySelector('#insWSig');
 if(ws)ws.addEventListener('change',()=>{
  const w=f.doc.wires.find(x=>x.id===UI.selWire);if(!w)return;
  pushUndo(f);w.sig=ws.value;
  const na=nodeById(f.doc,w.a.n),nb=nodeById(f.doc,w.b.n);
  const pa=portOf(na,w.a.p),pb=portOf(nb,w.b.p);
  w.sig=sigOf(pa);if(ws.value!==w.sig)toast('Change the pin type in its properties','warn');
  changed();renderInspector();
 });
 if(n){
  const nameEl=ins.querySelector('#insName');
  if(nameEl)nameEl.addEventListener('change',()=>{
   const val=nameEl.value.trim();
   if(!isIdent(val)){toast('Pin name must be a valid identifier','error');nameEl.value=n.props.name;return}
   if(f.doc.nodes.some(x=>x!==n&&(x.type==='INPUT'||x.type==='OUTPUT')&&x.props.name===val)){toast('Pin name already used','error');nameEl.value=n.props.name;return}
   pushUndo(f);
   const old=n.props.name,w=wavesOf(f);
   if(w.stim[old]){w.stim[val]=w.stim[old];delete w.stim[old]}
   if(w.patterns[old]){w.patterns[val]=w.patterns[old];delete w.patterns[old]}
   w.groups.forEach(g=>g.members=g.members.map(m=>m===old?val:m));
   n.props.name=val;changed();drawWave();
  });
  const dirEl=ins.querySelector('#insDir');
  if(dirEl)dirEl.addEventListener('change',()=>{pushUndo(f);n.props.dir=dirEl.value;changed()});
  const sigEl=ins.querySelector('#insSig');
  if(sigEl)sigEl.addEventListener('change',()=>{
   pushUndo(f);n.props.sig=sigEl.value;
   const before=f.doc.wires.length;pruneWires(f);
   if(f.doc.wires.length<before)toast((before-f.doc.wires.length)+' incompatible wire(s) removed','warn');
   changed(true);renderInspector();drawWave();
  });
  const wstep=d=>{pushUndo(f);n.props.width=clamp((n.props.width||8)+d,2,64);pruneWires(f);changed(true);renderInspector()};
  bind('insWInc',()=>wstep(1));bind('insWDec',()=>wstep(-1));
  const labEl=ins.querySelector('#insLabel');
  if(labEl)labEl.addEventListener('change',()=>{pushUndo(f);n.label=labEl.value.trim();changed()});
  const step=d=>{
   pushUndo(f);
   if(GATE_TYPES.includes(n.type))n.props.inputs=clamp((n.props.inputs||2)+d,2,8);
   else if(n.type==='MUX'||n.type==='DMUX')n.props.sel=clamp((n.props.sel||1)+d,1,3);
   else if(n.type==='ENC'||n.type==='DEC')n.props.width=clamp((n.props.width||2)+d,1,3);
   pruneWires(f);changed();renderInspector();
  };
  bind('insInc',()=>step(1));bind('insDec',()=>step(-1));
  bind('insAsync',()=>{pushUndo(f);n.props.async=!n.props.async;pruneWires(f);changed();renderInspector()});
  const initEl=ins.querySelector('#insInit');
  if(initEl)initEl.addEventListener('change',()=>{pushUndo(f);n.props.init=+initEl.value;changed()});
  bind('insOpenSrc',()=>{if(n.props.file)openTab(n.props.file)});
  bind('insToggle',()=>{if(UI.sim&&UI.sim.file===f.id)toggleInputAtCursor(f,n.props.name);else toast('Run simulation first','warn')});
  bind('insClock',ev=>{UI.waveSel=new Set([n.props.name]);openPatternPop('clock',ev.currentTarget)});
  bind('insCount',ev=>{UI.waveSel=new Set([n.props.name]);openPatternPop('count',ev.currentTarget)});
 }
}

const whC=$('#waveHead'),wbC=$('#waveBody');
const whCtx=whC.getContext('2d'),wbCtx=wbC.getContext('2d');
const WROW=26,WRULER=26,WNAME=118,WVAL=52;
function wavePal(){
 const t=document.documentElement.dataset.theme||'dark';
 const base={paper:'#fdfcf9',grid:'#d9dce1',ink:'#22252b',z:'#b07f2e',x:'#c25064',bus:'#4f74b8',busFill:'rgba(79,116,184,.10)',xFill:'rgba(194,80,100,.12)',rangeLine:'#4f74b8',conduit:'#6aa39c',conduitFill:'rgba(106,163,156,.12)'};
 if(t==='light')return Object.assign(base,{head:'#f8f9fa',body:'#eef0f2',nameBg:'#f8f9fa',nameSel:'rgba(61,102,173,.12)',line:'#d5d9de',headTxt:'#4e5661',tick:'#8b929c',nameTxt:'#21252b',val1:'#1e7a4a',val0:'#8b929c',cursor:'#3d66ad',range:'rgba(61,102,173,.14)',chipIn:'#3d66ad',chipOut:'#4e5661',chipBus:'#2f7d74',out:'#35599c'});
 if(t==='dim')return Object.assign(base,{head:'#1f2227',body:'#191b1f',nameBg:'#1f2227',nameSel:'rgba(139,163,199,.15)',line:'#32373f',headTxt:'#9aa0a9',tick:'#6e747e',nameTxt:'#d8dade',val1:'#5aa87e',val0:'#6e747e',cursor:'#8ba3c7',range:'rgba(139,163,199,.15)',chipIn:'#8ba3c7',chipOut:'#9aa0a9',chipBus:'#6aa39c',out:'#5a7aa8'});
 return Object.assign(base,{head:'#191a1e',body:'#121316',nameBg:'#191a1e',nameSel:'rgba(125,155,214,.15)',line:'#2b2e35',headTxt:'#a6aab2',tick:'#71757e',nameTxt:'#d8dade',val1:'#57b380',val0:'#71757e',cursor:'#7d9bd6',range:'rgba(125,155,214,.15)',chipIn:'#7d9bd6',chipOut:'#a6aab2',chipBus:'#6aa39c',out:'#4f74b8'});
}
function waveRows(f){
 const w=wavesOf(f);
 let ins=[],outs=[];
 const doc=getDoc(f);
 if(doc){
  ins=doc.nodes.filter(n=>n.type==='INPUT').map(n=>({name:n.props.name,sig:n.props.sig||'node',width:n.props.width||8}));
  outs=doc.nodes.filter(n=>n.type==='OUTPUT').map(n=>({name:n.props.name,sig:n.props.sig||'node',width:n.props.width||8}));
 }
 const seenI=new Set(),seenO=new Set();
 ins=ins.filter(p=>!seenI.has(p.name)&&seenI.add(p.name));
 outs=outs.filter(p=>!seenO.has(p.name)&&seenO.add(p.name));
 const byName=new Map(ins.map(p=>[p.name,p]));
 const rows=[],inGroup=new Set();
 w.groups=w.groups.filter(g=>{g.members=g.members.filter(m=>byName.has(m));return g.members.length>0});
 for(const g of w.groups){
  rows.push({kind:'group',g,name:g.name,id:g.id});
  g.members.forEach(m=>inGroup.add(m));
  if(!g.collapsed)for(const m of g.members)rows.push(Object.assign({kind:'in',child:true},byName.get(m)));
 }
 for(const p of ins)if(!inGroup.has(p.name))rows.push(Object.assign({kind:'in'},p));
 for(const p of outs)rows.push(Object.assign({kind:'out'},p));
 return rows;
}
function waveGeom(){const W=$('#waveScroll').clientWidth;return{W,timeX:WNAME+WVAL,timeW:Math.max(40,W-WNAME-WVAL-10)}}
function tickStep(end,timeW){
 const target=end/Math.max(3,Math.floor(timeW/86));
 for(const p of[0.25,0.5,1,2,5,10,20,50,100,200,500,1000,2000])if(p>=target)return p;
 return 2000;
}
function drawBusTrace(ctx,arr,N,w,tx,top,bot,mid,pal,color,fill,width){
 let segs=[],start=0,prev=arr[0];
 for(let i=1;i<N;i++){if(arr[i]!==prev){segs.push({i0:start,i1:i,v:prev});start=i;prev=arr[i]}}
 segs.push({i0:start,i1:N-1,v:prev});
 for(const s of segs){
  const x0=tx(s.i0*w.step),x1=tx(Math.min(w.end,s.i1*w.step+w.step));
  const bad=s.v<0||s.v==null;
  ctx.fillStyle=bad?pal.xFill:fill;
  ctx.fillRect(x0+1,top,Math.max(0,x1-x0-2),bot-top);
  ctx.strokeStyle=bad?pal.x:color;ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(x0,mid);ctx.lineTo(x0+3,top);ctx.lineTo(x1-3,top);ctx.lineTo(x1,mid);ctx.lineTo(x1-3,bot);ctx.lineTo(x0+3,bot);ctx.closePath();ctx.stroke();
  if(x1-x0>26){ctx.fillStyle=bad?pal.x:color;ctx.font='600 9px "IBM Plex Mono"';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(bad?(s.v===2?'Z':'X'):s.v.toString(16).toUpperCase(),(x0+x1)/2,mid)}
 }
}
function drawWave(){
 const f=fileById(UI.waveFile),wrap=$('#waveScroll');
 const W=wrap.clientWidth;if(W<10)return;
 const pal=wavePal(),dpr=Math.min(devicePixelRatio||1,2);
 const rows=f?waveRows(f):[];
 const w=f?wavesOf(f):{end:120,step:1};
 const G=waveGeom(),bodyH=Math.max(wrap.clientHeight,rows.length*WROW+8);
 whC.width=W*dpr;whC.height=WRULER*dpr;whC.style.height=WRULER+'px';
 wbC.width=W*dpr;wbC.height=bodyH*dpr;wbC.style.height=bodyH+'px';
 const scale=G.timeW/w.end,tx=t=>G.timeX+t*scale;
 const N=samples(f||{waves:w});
 const curIdx=clamp(Math.round(UI.cursor/w.step),0,N-1);
 let ctx=whCtx;ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.fillStyle=pal.head;ctx.fillRect(0,0,W,WRULER);
 ctx.strokeStyle=pal.line;ctx.beginPath();ctx.moveTo(0,WRULER-.5);ctx.lineTo(W,WRULER-.5);ctx.stroke();
 ctx.fillStyle=pal.headTxt;ctx.font='600 10px "Space Grotesk"';ctx.textAlign='left';ctx.textBaseline='middle';
 ctx.fillText('Name',10,WRULER/2);ctx.fillText('Value at',WNAME+2,7);
 ctx.fillStyle=pal.cursor;ctx.font='600 9.5px "IBM Plex Mono"';ctx.fillText(fmtT(UI.cursor),WNAME+2,18);
 ctx.strokeStyle=pal.line;ctx.beginPath();ctx.moveTo(WNAME-.5,0);ctx.lineTo(WNAME-.5,WRULER);ctx.moveTo(G.timeX-.5,0);ctx.lineTo(G.timeX-.5,WRULER);ctx.stroke();
 const ts=tickStep(w.end,G.timeW);
 ctx.font='500 9.5px "IBM Plex Mono"';ctx.fillStyle=pal.tick;ctx.textAlign='center';
 for(let t=0;t<=w.end+1e-9;t+=ts){const x=tx(t);if(x>W-4)break;ctx.fillText(fmtT(t),x,9);ctx.strokeStyle=pal.tick;ctx.beginPath();ctx.moveTo(x,17);ctx.lineTo(x,22);ctx.stroke()}
 const cx=tx(UI.cursor);
 ctx.fillStyle=pal.cursor;ctx.beginPath();ctx.moveTo(cx-5,14);ctx.lineTo(cx+5,14);ctx.lineTo(cx,23);ctx.closePath();ctx.fill();
 ctx=wbCtx;ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.fillStyle=pal.body;ctx.fillRect(0,0,W,bodyH);
 ctx.fillStyle=pal.paper;ctx.fillRect(G.timeX,0,G.timeW+10,rows.length*WROW+2);
 ctx.strokeStyle=pal.grid;ctx.setLineDash([2,3]);
 for(let t=ts;t<w.end;t+=ts){const x=tx(t);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,rows.length*WROW);ctx.stroke()}
 ctx.setLineDash([]);
 const sim=f&&UI.sim&&UI.sim.file===f.id?UI.sim:null;
 rows.forEach((row,ri)=>{
  const y=ri*WROW,cy=y+WROW/2;
  const selected=UI.waveSel.has(row.kind==='group'?row.id:row.name);
  ctx.fillStyle=selected?pal.nameSel:pal.nameBg;ctx.fillRect(0,y,G.timeX-1,WROW);
  ctx.strokeStyle=pal.line;ctx.beginPath();ctx.moveTo(0,y+WROW-.5);ctx.lineTo(G.timeX,y+WROW-.5);ctx.stroke();
  const indent=row.child?14:0;
  const wide=row.sig&&row.sig!=='node';
  const chip=row.kind==='group'?'bus':wide?(row.sig==='bus'?'bus':'cnd'):row.kind;
  const chipCol=row.kind==='in'?pal.chipIn:row.kind==='out'?pal.chipOut:pal.chipBus;
  ctx.font='700 8px "IBM Plex Mono"';ctx.fillStyle=chipCol;ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText(chip,8+indent,cy);
  if(row.kind==='group'){ctx.fillStyle=pal.headTxt;ctx.fillText(row.g.collapsed?'▸':'▾',28,cy)}
  ctx.fillStyle=pal.nameTxt;ctx.font='500 11px "IBM Plex Mono"';
  let nm=row.name;if(nm.length>11)nm=nm.slice(0,10)+'…';
  ctx.fillText(nm,(row.kind==='group'?38:30)+indent,cy);
  let val,txt,col;
  if(row.kind==='group'){val=groupValue(f,row.g,curIdx);txt=val<0?'X':'h'+val.toString(16).toUpperCase();col=val<0?pal.x:pal.chipBus}
  else if(row.kind==='in'){const a=ensureStim(f,row.name);val=a[curIdx];txt=wide?('h'+val.toString(16).toUpperCase()):String(val);col=wide?(val>0?pal.val1:pal.val0):(val===1?pal.val1:pal.val0)}
  else{val=sim?sim.outs[row.name]?.[curIdx]:undefined;txt=val===undefined?'·':wide?('h'+val.toString(16).toUpperCase()):(val===2?'Z':val===3?'X':String(val));col=val===undefined?pal.val0:wide?(val>0?pal.val1:pal.val0):(val===1?pal.val1:val===2?pal.z:val===3?pal.x:pal.val0)}
  ctx.fillStyle=col;ctx.font='700 11px "IBM Plex Mono"';ctx.fillText(txt,WNAME+8,cy);
  ctx.strokeStyle=pal.line;ctx.beginPath();ctx.moveTo(WNAME-.5,y);ctx.lineTo(WNAME-.5,y+WROW);ctx.moveTo(G.timeX-.5,y);ctx.lineTo(G.timeX-.5,y+WROW);ctx.stroke();
  const top=y+6,bot=y+WROW-6,mid=y+WROW/2;
  if(row.kind==='group'){
   const arr=new Array(N);for(let i=0;i<N;i++){const v=groupValue(f,row.g,i);arr[i]=v}
   drawBusTrace(ctx,arr,N,w,tx,top,bot,mid,pal,pal.bus,pal.busFill);
   return;
  }
  const arr=row.kind==='in'?ensureStim(f,row.name):(sim?sim.outs[row.name]:null);
  if(!arr){ctx.fillStyle=pal.tick;ctx.font='500 9px "IBM Plex Mono"';ctx.textAlign='left';ctx.fillText('no simulation',G.timeX+8,mid);return}
  if(wide){drawBusTrace(ctx,arr,N,w,tx,top,bot,mid,pal,row.sig==='bus'?pal.bus:pal.conduit,row.sig==='bus'?pal.busFill:pal.conduitFill,row.width);return}
  ctx.strokeStyle=row.kind==='in'?pal.ink:pal.out;ctx.lineWidth=1.5;ctx.lineJoin='round';
  ctx.beginPath();
  let prevY=null;
  for(let i=0;i<N;i++){
   const v=arr[i],x=tx(i*w.step),yy=v===1?top:v===0?bot:mid;
   if(prevY===null)ctx.moveTo(x,yy);else if(yy!==prevY){ctx.lineTo(x,prevY);ctx.lineTo(x,yy)}
   if(v===2||v===3){
    ctx.stroke();ctx.beginPath();
    ctx.strokeStyle=v===2?pal.z:pal.x;ctx.lineWidth=v===3?4:1.5;
    const x1=tx(Math.min(w.end,(i+1)*w.step));
    ctx.moveTo(x,yy);ctx.lineTo(x1,yy);ctx.stroke();
    ctx.beginPath();ctx.strokeStyle=row.kind==='in'?pal.ink:pal.out;ctx.lineWidth=1.5;ctx.moveTo(x1,yy);
   }
   prevY=yy;
  }
  ctx.lineTo(tx(w.end),prevY===null?bot:prevY);ctx.stroke();
 });
 if(UI.waveRange){
  const r=UI.waveRange,x0=tx(Math.min(r.t0,r.t1)),x1=tx(Math.max(r.t0,r.t1));
  ctx.fillStyle=pal.range;
  const idxs=rows.map((row,i)=>({row,i})).filter(o=>r.names.has(o.row.kind==='group'?o.row.id:o.row.name)&&o.row.kind!=='out');
  if(idxs.length)for(const o of idxs)ctx.fillRect(x0,o.i*WROW,x1-x0,WROW);else ctx.fillRect(x0,0,x1-x0,rows.length*WROW);
  ctx.strokeStyle=pal.rangeLine;ctx.setLineDash([4,3]);ctx.strokeRect(x0,0,x1-x0,rows.length*WROW);ctx.setLineDash([]);
 }
 ctx.strokeStyle=pal.cursor;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(cx,0);ctx.lineTo(cx,rows.length*WROW);ctx.stroke();
 $('#mtb').value=Math.round(UI.cursor*100)/100;
 $('#wPointer').textContent=fmtT(UI.cursor);
 if(UI.waveRange){const a=Math.min(UI.waveRange.t0,UI.waveRange.t1),b=Math.max(UI.waveRange.t0,UI.waveRange.t1);
  $('#wInterval').textContent=fmtT(b-a);$('#wStart').textContent=fmtT(a);$('#wEndF').textContent=fmtT(b)}
 else{$('#wInterval').textContent='—';$('#wStart').textContent='—';$('#wEndF').textContent='—'}
 const chip=$('#waveSimChip');
 if(sim){chip.textContent=sim.unstable?'⚠ UNSTABLE':'✓ SETTLED · '+sim.N+' samples';chip.className=sim.unstable?'bad':'ok'}
 else{chip.textContent='no netlist';chip.className=''}
 updateWaveButtons();
}
function updateWaveButtons(){
 const f=fileById(UI.waveFile);if(!f)return;
 const w=wavesOf(f),selNames=[...UI.waveSel],groups=w.groups.filter(g=>UI.waveSel.has(g.id));
 const inputNames=new Set();
 for(const nm of selNames){const g=w.groups.find(x=>x.id===nm);if(g)g.members.forEach(m=>inputNames.add(m));else if(getDoc(f)?.nodes.some(n=>n.type==='INPUT'&&n.props.name===nm))inputNames.add(nm)}
 ['wSet1','wSet0','wInv','wClock','wCount','wRand'].forEach(id=>$('#'+id).disabled=!inputNames.size);
 $('#wGroup').disabled=selNames.filter(n=>!w.groups.some(g=>g.id===n)).length<2;
 $('#wUngroup').disabled=!groups.length;
}
function selectedInputNames(){
 const f=fileById(UI.waveFile);if(!f)return[];
 const w=wavesOf(f),names=[],doc=getDoc(f),ins=doc?doc.nodes.filter(n=>n.type==='INPUT').map(n=>n.props.name):[];
 for(const nm of UI.waveSel){const g=w.groups.find(x=>x.id===nm);if(g)names.push(...g.members);else if(ins.includes(nm))names.push(nm)}
 return[...new Set(names)];
}
function waveFill(v){
 const f=fileById(UI.waveFile),names=selectedInputNames();if(!f||!names.length)return;
 pushUndo(f);
 const w=wavesOf(f),N=samples(f);
 let i0=0,i1=N-1;
 if(UI.waveRange){i0=clamp(Math.round(Math.min(UI.waveRange.t0,UI.waveRange.t1)/w.step),0,N-1);i1=clamp(Math.round(Math.max(UI.waveRange.t0,UI.waveRange.t1)/w.step),0,N-1)}
 for(const nm of names){
  const a=ensureStim(f,nm),info=pinInfo(f,nm),max=(2**Math.min(info.width,53))-1;
  for(let i=i0;i<=i1;i++)a[i]=v==='inv'?(info.sig==='node'?(a[i]?0:1):(max-(a[i]||0))):(v===1&&info.sig!=='node'?max:v);
  delete w.patterns[nm];
 }
 changed();drawWave();
}
$('#wSet1').addEventListener('click',()=>waveFill(1));
$('#wSet0').addEventListener('click',()=>waveFill(0));
$('#wInv').addEventListener('click',()=>waveFill('inv'));
$('#wGroup').addEventListener('click',()=>{
 const f=fileById(UI.waveFile);if(!f)return;
 const w=wavesOf(f),names=[...UI.waveSel].filter(n=>!w.groups.some(g=>g.id===n));
 if(names.length<2)return;
 pushUndo(f);
 const g={id:uid('g'),name:'bus'+w.groups.length,members:names,collapsed:false};
 w.groups.push(g);UI.waveSel=new Set([g.id]);
 changed();drawWave();
 toast('Grouped '+names.length+' signals — try Count…','ok');
});
$('#wUngroup').addEventListener('click',()=>{
 const f=fileById(UI.waveFile);if(!f)return;
 pushUndo(f);const w=wavesOf(f);
 w.groups=w.groups.filter(g=>!UI.waveSel.has(g.id));
 UI.waveSel.clear();changed();drawWave();
});
let popEl=null;
function closePop(){if(popEl){popEl.remove();popEl=null}}
function openPatternPop(kind,anchor){
 closePop();
 const f=fileById(UI.waveFile);if(!f)return;
 const names=selectedInputNames();if(!names.length){toast('Select input signals first','warn');return}
 const titles={clock:'Overwrite Clock',count:'Overwrite Count',random:'Overwrite Random'};
 const div=document.createElement('div');div.className='pop';
 let fields='';
 if(kind==='clock')fields='<div class="irow"><label>Period</label><input class="ifield" id="ppPeriod" value="20"><span class="pv">ns</span></div><div class="irow"><label>Duty</label><input type="range" id="ppDuty" min="5" max="95" value="50"><span class="pv" id="ppDutyV">50%</span></div><div class="irow"><label>Offset</label><input class="ifield" id="ppOffset" value="0"><span class="pv">ns</span></div>';
 if(kind==='count')fields='<div class="irow"><label>Step every</label><input class="ifield" id="ppPeriod" value="20"><span class="pv">ns</span></div><div class="irow"><label>Offset</label><input class="ifield" id="ppOffset" value="0"><span class="pv">ns</span></div><div class="irow" style="color:var(--faint);font-size:10.5px">Node pins → counter bits; bus pins → full counter value.</div>';
 if(kind==='random')fields='<div class="irow"><label>New value</label><input class="ifield" id="ppPeriod" value="20"><span class="pv">ns</span></div><div class="irow"><label>Seed</label><input class="ifield" id="ppSeed" value="'+Math.floor(Math.random()*99999)+'"></div>';
 div.innerHTML='<h4>'+titles[kind]+' · '+names.length+' signal(s)</h4>'+fields+'<div class="irow" style="margin-top:10px;justify-content:flex-end"><button class="btn sm" id="ppCancel">Cancel</button><button class="btn sm pri" id="ppApply">Apply</button></div>';
 document.body.appendChild(div);popEl=div;
 const r=anchor.getBoundingClientRect();
 div.style.left=clamp(r.left,8,innerWidth-260)+'px';
 div.style.top=clamp(r.bottom+6,8,innerHeight-div.offsetHeight-8)+'px';
 const duty=div.querySelector('#ppDuty');
 if(duty)duty.addEventListener('input',()=>div.querySelector('#ppDutyV').textContent=duty.value+'%');
 div.querySelector('#ppCancel').addEventListener('click',closePop);
 div.querySelector('#ppApply').addEventListener('click',()=>{
  const period=Math.max(wavesOf(f).step,parseFloat(div.querySelector('#ppPeriod').value)||20);
  const offset=parseFloat(div.querySelector('#ppOffset')?.value)||0;
  const prm={period,offset};
  if(kind==='clock')prm.duty=+duty.value;
  if(kind==='random')prm.seed=parseInt(div.querySelector('#ppSeed').value)||1;
  applyPattern(f,names,kind,prm);closePop();
  toast(titles[kind]+' applied','ok');
 });
 setTimeout(()=>document.addEventListener('pointerdown',function h(e){if(popEl&&!popEl.contains(e.target)){closePop();document.removeEventListener('pointerdown',h)}}),10);
}
$('#wClock').addEventListener('click',e=>openPatternPop('clock',e.currentTarget));
$('#wCount').addEventListener('click',e=>openPatternPop('count',e.currentTarget));
$('#wRand').addEventListener('click',e=>openPatternPop('random',e.currentTarget));
let waveGesture=null;
function wavePos(e){const r=wbC.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function waveTimeAt(x){
 const f=fileById(UI.waveFile);if(!f)return 0;
 const G=waveGeom(),w=wavesOf(f);
 return clamp(Math.round(((x-G.timeX)/G.timeW*w.end)/w.step)*w.step,0,w.end);
}
function waveHandleDown(e,isHeader){
 const f=fileById(UI.waveFile);if(!f)return;
 const r=(isHeader?whC:wbC).getBoundingClientRect();
 const x=e.clientX-r.left,y=e.clientY-r.top,G=waveGeom();
 (isHeader?whC:wbC).setPointerCapture(e.pointerId);
 const rows=waveRows(f);
 if(isHeader){waveGesture={type:'cursor'};UI.cursor=waveTimeAt(x);UI.canvasDirty=true;drawWave();return}
 const row=rows[Math.floor(y/WROW)];
 if(x<WNAME){
  if(!row)return;
  const id=row.kind==='group'?row.id:row.name;
  if(row.kind==='group'&&x<38){pushUndo(f);row.g.collapsed=!row.g.collapsed;changed();drawWave();return}
  if(e.shiftKey||e.ctrlKey||e.metaKey)UI.waveSel.has(id)?UI.waveSel.delete(id):UI.waveSel.add(id);
  else UI.waveSel=new Set([id]);
  drawWave();return;
 }
 if(x<G.timeX||!row){waveGesture={type:'cursor'};UI.cursor=waveTimeAt(x);UI.canvasDirty=true;drawWave();return}
 if(row.kind==='in'||row.kind==='group'){
  const id=row.kind==='group'?row.id:row.name;
  if(!UI.waveSel.has(id)&&!e.shiftKey)UI.waveSel=new Set([id]);
  const t=waveTimeAt(x),names=new Set(UI.waveSel);names.add(id);
  waveGesture={type:'range',t0:t};
  UI.waveRange={t0:t,t1:t,names};
  pushUndo(f);drawWave();
 }else{waveGesture={type:'cursor'};UI.cursor=waveTimeAt(x);UI.canvasDirty=true;drawWave()}
}
function waveHandleMove(e,isHeader){
 if(!waveGesture)return;
 const r=(isHeader?whC:wbC).getBoundingClientRect(),x=e.clientX-r.left;
 if(waveGesture.type==='cursor'){UI.cursor=waveTimeAt(x);UI.canvasDirty=true;drawWave();renderInspector(true)}
 else{UI.waveRange.t1=waveTimeAt(x);drawWave()}
}
function waveHandleUp(){
 if(waveGesture&&waveGesture.type==='range'){
  const f=fileById(UI.waveFile);
  if(f&&Math.abs(UI.waveRange.t1-UI.waveRange.t0)<wavesOf(f).step/2)UI.waveRange.t1=wavesOf(f).end;
  if(f&&UI.undo[f.id])UI.undo[f.id].pop();
  drawWave();
 }
 waveGesture=null;
}
wbC.addEventListener('pointerdown',e=>waveHandleDown(e,false));
wbC.addEventListener('pointermove',e=>waveHandleMove(e,false));
wbC.addEventListener('pointerup',waveHandleUp);
whC.addEventListener('pointerdown',e=>waveHandleDown(e,true));
whC.addEventListener('pointermove',e=>waveHandleMove(e,true));
whC.addEventListener('pointerup',waveHandleUp);
whC.style.cursor='ew-resize';whC.style.touchAction='none';
wbC.addEventListener('dblclick',e=>{
 const f=fileById(UI.waveFile);if(!f)return;
 const{x,y}=wavePos(e);if(x>WNAME)return;
 const row=waveRows(f)[Math.floor(y/WROW)];if(!row)return;
 if(row.kind==='group')promptModal('Rename bus','Bus label',row.g.name,val=>{if(!val.trim())return false;pushUndo(f);row.g.name=val.trim();changed();drawWave()});
 else{
  const doc=getDoc(f),n=doc&&doc.nodes.find(n=>(n.type==='INPUT'||n.type==='OUTPUT')&&n.props.name===row.name);
  if(n&&f.type==='sch'){openTab(f.id);UI.sel=new Set([n.id]);renderInspector();UI.canvasDirty=true}
 }
});
$('#mtb').addEventListener('change',()=>{
 const f=fileById(UI.waveFile);if(!f)return;
 const v=parseFloat($('#mtb').value);if(isNaN(v)){drawWave();return}
 UI.cursor=clamp(v,0,wavesOf(f).end);UI.canvasDirty=true;drawWave();renderInspector(true);
});
function jumpTransition(dir){
 const f=fileById(UI.waveFile);if(!f)return;
 const w=wavesOf(f),names=selectedInputNames();
 const arrs=names.length?names.map(n=>ensureStim(f,n)):[...Object.values(w.stim)];
 const cur=Math.round(UI.cursor/w.step);
 let best=null;
 for(const a of arrs)for(let i=1;i<a.length;i++)if(a[i]!==a[i-1]){
  if(dir>0&&i>cur&&(best===null||i<best))best=i;
  if(dir<0&&i<cur&&(best===null||i>best))best=i;
 }
 if(best!==null){UI.cursor=best*w.step;UI.canvasDirty=true;drawWave();renderInspector(true);}
}
$('#btnTPrev').addEventListener('click',()=>jumpTransition(-1));
$('#btnTNext').addEventListener('click',()=>jumpTransition(1));
function syncWaveControls(){
 const f=fileById(UI.waveFile);if(!f)return;
 const w=wavesOf(f);
 $('#waveEnd').value=w.end;$('#waveRes').value=String(w.step);$('#waveFile').value=f.id;
}
$('#waveEnd').addEventListener('change',()=>{
 const f=fileById(UI.waveFile);if(!f)return;
 const v=clamp(parseFloat($('#waveEnd').value)||120,10,4000);
 pushUndo(f);
 if(resizeWaves(f,v,wavesOf(f).step)){UI.cursor=clamp(UI.cursor,0,v);changed();drawWave()}
 syncWaveControls();
});
$('#waveRes').addEventListener('change',()=>{
 const f=fileById(UI.waveFile);if(!f)return;
 pushUndo(f);
 if(resizeWaves(f,wavesOf(f).end,parseFloat($('#waveRes').value))){changed();drawWave()}
 syncWaveControls();
});
$('#waveFile').addEventListener('change',()=>{
 UI.waveFile=$('#waveFile').value;UI.waveSel.clear();UI.waveRange=null;
 const f=fileById(UI.waveFile);UI.cursor=clamp(UI.cursor,0,wavesOf(f).end);
 syncWaveControls();runSim();
});
$('#wCopy').addEventListener('click',()=>copyWaveImage());

function fieldValue({start,width},bits){
 return bits.slice(start,start+width).reduce((v,b)=>v*2+b,0);
}
function genTruth(){
 const f=fileById(UI.waveFile);if(!f||!getDoc(f)){toast('Nothing to analyze','warn');return}
 const nl=buildNetlist(f.id);
 const fields=[],ins=[],outs=nl.outputPins.map(p=>p.props.name);
 for(const {props:p} of nl.inputPins){
  if(p.sig==='conduit')continue;
  const width=p.sig==='bus'?p.width:1;
  if(ins.length+width>12){toast('Maximum 12 input bits for truth tables','warn');return}
  fields.push({name:p.name,width,start:ins.length});
  for(let i=width-1;i>=0;i--)ins.push(width===1?p.name:p.name+'['+i+']');
 }
 const wide=nl.outputPins.map(p=>p.props.sig==='bus');
 const rows=[],N=1<<ins.length,hasFF=nl.ffs.length>0;
 for(let m=0;m<N;m++){
  const st=makeSimState(nl);
  const bits=ins.map((_,i)=>(m>>(ins.length-1-i))&1);
  for(const p of nl.inputPins){
   const root=nl.uf.find(key(p.id,'OUT'));
   const field=fields.find(x=>x.name===p.props.name);
   st.values.set(root,field?fieldValue(field,bits):0);
  }
  settle(nl,st);
  const ov=outs.map(nm=>{const r=nl.rows.find(r=>r.kind==='out'&&r.name===nm);return r.driven?(st.values.get(r.root)??2):2});
  rows.push({bits,ov});
 }
 UI.truth={file:f.id,fields,wide,ins,outs,rows,hasFF};
 renderTruth();
 clog('ok','[analysis] Truth table: '+N+' rows × '+ins.length+' input bits');
 
}
function renderTruth(){
 const t=UI.truth,el=$('#truthScroll');
 if(!t){el.innerHTML='<div style="padding:20px;color:var(--faint)">Press <b style="color:var(--acc)">Generate</b> to enumerate input bit combinations of <b>'+esc(fileById(UI.waveFile)?.name||'')+'</b>. Conduit inputs are held at 0.</div>';return}
 const f=fileById(t.file),w=f?wavesOf(f):null;
 const curIdx=w?clamp(Math.round(UI.cursor/w.step),0,samples(f)-1):0;
 let curM=0;
 if(f)for(const {name,width} of t.fields)curM=(curM<<width)|((w.stim[name]?.[curIdx]||0)&((1<<width)-1));
 let html='<table><tr>'+t.ins.map(n=>'<th>'+esc(n)+'</th>').join('')+t.outs.map((n,i)=>'<th class="out'+(i===0?' sep':'')+'">'+esc(n)+'</th>').join('')+'</tr>';
 t.rows.forEach((r,m)=>{
  html+='<tr data-m="'+m+'"'+(m===curM?' class="cur"':'')+'>'+r.bits.map(b=>'<td class="'+(b?'v1':'')+'">'+b+'</td>').join('')+r.ov.map((v,i)=>{
   const lbl=t.wide[i]?v:v===2?'Z':v===3?'X':v>3?('h'+v.toString(16).toUpperCase()):v;
   return '<td class="'+(v===1||v>3?'v1':v===2?'vz':v===3?'vx':'')+(i===0?' sep':'')+'">'+lbl+'</td>';
  }).join('')+'</tr>';
 });
 el.innerHTML=html+'</table>';
 $('#truthInfo').textContent=t.rows.length+' rows · '+t.ins.length+' input bits · '+t.outs.length+' outputs · click a row to apply as stimulus';
 el.querySelectorAll('tr[data-m]').forEach(tr=>tr.addEventListener('click',()=>{
  const m=+tr.dataset.m,row=t.rows[m],ff=fileById(t.file);if(!ff)return;
  pushUndo(ff);
  for(const field of t.fields){
   const v=fieldValue(field,row.bits);
   ensureStim(ff,field.name).fill(v);ff.waves.patterns[field.name]={kind:'const',prm:{v,width:field.width}};
  }
  changed();drawWave();renderTruth();
  toast('Row '+m+' applied as constant stimulus','ok');
 }));
 const cur=el.querySelector('tr.cur');if(cur)cur.scrollIntoView({block:'nearest'});
}
$('#btnTruthGen').addEventListener('click',genTruth);
$('#btnTruthCsv').addEventListener('click',()=>{
 const t=UI.truth;if(!t){toast('Generate the table first','warn');return}
 const csv=[[...t.ins,...t.outs].join(',')].concat(t.rows.map(r=>[...r.bits,...r.ov.map((v,i)=>t.wide[i]?v:v===2?'Z':v===3?'X':v)].join(','))).join('\n');
 download((fileById(t.file)?.name||'truth')+'_truth.csv',new Blob([csv],{type:'text/csv'}));
 toast('CSV exported','ok');
});
