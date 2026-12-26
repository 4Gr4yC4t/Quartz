
let menuEl=null,ctxEl=null;
function closeMenus(){if(menuEl){menuEl.remove();menuEl=null}$$('#menubar .mbtn').forEach(b=>b.classList.remove('open'))}
function closeCtx(){if(ctxEl){ctxEl.remove();ctxEl=null}}
function buildDropdown(items,x,y){
 const d=document.createElement('div');d.className='dropdown';
 for(const it of items){
  if(it.sep){const s=document.createElement('div');s.className='dsep';d.appendChild(s);continue}
  const b=document.createElement('button');b.className='ditem'+(it.danger?' danger':'');
  b.innerHTML='<span class="dicon">'+(it.icon?icon(it.icon,14):'')+'</span><span>'+esc(it.label)+'</span>'+(it.sc?'<span class="sc">'+esc(it.sc)+'</span>':'');
  if(it.disabled)b.disabled=true;
  b.addEventListener('click',()=>{closeMenus();closeCtx();it.fn()});
  d.appendChild(b);
 }
 document.body.appendChild(d);
 d.style.left=clamp(x,6,innerWidth-d.offsetWidth-6)+'px';
 d.style.top=clamp(y,6,innerHeight-d.offsetHeight-6)+'px';
 return d;
}
function openCtx(x,y,items){closeCtx();ctxEl=buildDropdown(items,x,y)}
document.addEventListener('pointerdown',e=>{
 if(menuEl&&!menuEl.contains(e.target)&&!e.target.closest('.mbtn')&&!e.target.closest('#btnTheme'))closeMenus();
 if(ctxEl&&!ctxEl.contains(e.target))closeCtx();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenus();closeCtx();closePop()}});
const UI_THEMES=[['dark','Dark'],['light','Light'],['dim','Dim']];
const uiTheme=()=>document.documentElement.dataset.theme||'dark';
function applyUiTheme(t){
 if(!UI_THEMES.some(x=>x[0]===t))t='dark';
 document.documentElement.dataset.theme=t;
 try{localStorage.setItem('quartz.lab.uitheme',t)}catch(e){}
 $('#btnTheme').innerHTML=icon('theme');
 $('#btnTheme').classList.toggle('on',t!=='dark');
 if(P){renderPalette();drawWave()}
 UI.canvasDirty=true;
}
const MENUS={
 File:()=>[
  {label:'New project…',icon:'file',fn:newProject},
  {label:'Open project…',icon:'open',fn:()=>$('#fileOpen').click()},
  {label:'Import Verilog…',icon:'code',fn:()=>$('#fileImport').click()},
  {sep:true},
  {label:'Save',icon:'save',sc:'Ctrl+S',fn:()=>{saveLocal();toast('Project saved to browser storage','ok')}},
  {label:'Save as file…',icon:'dl',fn:saveAs},
  {sep:true},
  {label:'Export Verilog (active)',icon:'code',fn:exportActiveV},
  {label:'Export all Verilog…',icon:'dl',fn:exportAllV},
  {sep:true},
  {label:'Copy schematic image',icon:'cam',fn:copySchImage},
  {label:'Copy waveform image',icon:'cam',fn:copyWaveImage},
 ],
 Edit:()=>[
  {label:'Undo',icon:'undo',sc:'Ctrl+Z',fn:()=>undoRedo('undo')},
  {label:'Redo',icon:'redo',sc:'Ctrl+Y',fn:()=>undoRedo('redo')},
  {sep:true},
  {label:'Cut',sc:'Ctrl+X',fn:cutSelection},
  {label:'Copy',icon:'dup',sc:'Ctrl+C',fn:copySelection},
  {label:'Paste',icon:'file',sc:'Ctrl+V',fn:pasteClip},
  {label:'Duplicate',icon:'dup',sc:'Ctrl+D',fn:duplicateSelection},
  {label:'Delete',icon:'trash',sc:'Del',danger:true,fn:deleteSelection},
  {label:'Select all',icon:'cursor',sc:'Ctrl+A',fn:()=>{const f=activeFile();if(f&&f.doc){UI.sel=new Set(f.doc.nodes.map(n=>n.id));renderInspector();UI.canvasDirty=true}}},
  {sep:true},
  {label:'Flip pin direction',icon:'flip',fn:flipSelection},
 ],
 View:()=>[
  {label:'Fit to window',icon:'fit',sc:'F',fn:fitView},
  {label:'Zoom in',icon:'zin',fn:()=>{const r=screenRect();zoomAt(r.width/2,r.height/2,1.25)}},
  {label:'Zoom out',icon:'zout',fn:()=>{const r=screenRect();zoomAt(r.width/2,r.height/2,.8)}},
  {sep:true},
  {label:(UI.grid?'✓ ':'')+'Dot grid',icon:'grid',sc:'G',fn:()=>{UI.grid=!UI.grid;UI.canvasDirty=true;renderSchToolbar()}},
  {label:'Canvas theme: '+(UI.theme==='classic'?'Classic paper':'Blueprint'),icon:'theme',fn:()=>{UI.theme=UI.theme==='classic'?'blueprint':'classic';UI.canvasDirty=true;renderSchToolbar()}},
  {label:(UI.live?'✓ ':'')+'Live simulation overlay',icon:'live',fn:()=>{UI.live=!UI.live;UI.canvasDirty=true;renderSchToolbar()}},
  {sep:true},
  ...UI_THEMES.map(([id,label])=>({label:(uiTheme()===id?'✓ ':'')+'UI theme: '+label,icon:'theme',fn:()=>applyUiTheme(id)})),
  {sep:true},
  {label:'Toggle bottom panel',icon:'sliders',fn:toggleBottom},
 ],
 Project:()=>{
  const f=activeFile();
  return[
   {label:'New schematic (.bdf)',icon:'sch',fn:()=>newFile('sch')},
   {label:'New Verilog file (.v)',icon:'code',fn:()=>newFile('v')},
   {sep:true},
   {label:'Set active as top-level',icon:'star',disabled:!f,fn:()=>{P.top=f.id;renderExplorer();saveSoon();toast(f.name+' is now top-level','ok')}},
   {label:'Rename active…',icon:'code',disabled:!f,fn:()=>renameFile(f)},
   {label:'Delete active…',icon:'trash',danger:true,disabled:!f,fn:()=>deleteFile(f)},
  ];
 },
 Help:()=>[
  {label:'Shortcuts, wire types & Verilog',icon:'help',sc:'?',fn:showHelp},
  {sep:true},

  {label:'Clear console',icon:'trash',fn:()=>{CON.list=[];renderConsole()}},
 ],
};
function renderMenubar(){
 const bar=$('#menubar');bar.innerHTML='';
 for(const name of Object.keys(MENUS)){
  const b=document.createElement('button');b.className='mbtn';b.textContent=name;
  b.addEventListener('click',e=>{
   e.stopPropagation();
   if(menuEl&&b.classList.contains('open')){closeMenus();return}
   closeMenus();b.classList.add('open');
   const r=b.getBoundingClientRect();
   menuEl=buildDropdown(MENUS[name](),r.left,r.bottom+4);
  });
  bar.appendChild(b);
 }
}
function openCanvasCtx(e,w){
 const f=activeFile();if(!f||f.type!=='sch')return;
 const doc=f.doc,hn=hitNode(doc,w.x,w.y),hw=hn?null:hitWire(doc,w.x,w.y);
 let items;
 if(hn){
  if(!UI.sel.has(hn.id)){UI.sel=new Set([hn.id]);renderInspector();UI.canvasDirty=true}
  items=[
   {label:'Duplicate',icon:'dup',sc:'Ctrl+D',fn:duplicateSelection},
   ...(hn.type==='MODULE'&&hn.props.file?[{label:'Open source file',icon:'open',fn:()=>openTab(hn.props.file)}]:[]),
   ...(hn.type==='INPUT'||hn.type==='OUTPUT'?[
    {label:'Flip direction',icon:'flip',fn:flipSelection},
    {sep:true},
    ...['node','bus','conduit'].map(s=>({label:((hn.props.sig||'node')===s?'✓ ':'')+'Signal: '+s,icon:'sch',fn:()=>{pushUndo(f);hn.props.sig=s;pruneWires(f);changed(true);renderInspector();drawWave()}})),
   ]:[]),
   {sep:true},
   {label:'Delete',icon:'trash',sc:'Del',danger:true,fn:deleteSelection},
  ];
 }else if(hw){
  UI.selWire=hw.w.id;UI.sel.clear();renderInspector();UI.canvasDirty=true;
  items=[{label:'Delete wire',icon:'trash',danger:true,fn:deleteSelection}];
 }else{
  items=[
   {label:'Paste',icon:'file',sc:'Ctrl+V',disabled:!UI.clip,fn:pasteClip},
   {label:'Select all',icon:'cursor',sc:'Ctrl+A',fn:()=>{UI.sel=new Set(doc.nodes.map(n=>n.id));renderInspector();UI.canvasDirty=true}},
   {label:'Fit to window',icon:'fit',sc:'F',fn:fitView},
   {sep:true},
   {label:'Copy image',icon:'cam',fn:copySchImage},
  ];
 }
 openCtx(e.clientX,e.clientY,items);
}
function modal(html,onClose){
 const root=$('#modalRoot');
 root.innerHTML='<div class="modal">'+html+'</div>';
 root.classList.add('show');
 const close=()=>{root.classList.remove('show');root.innerHTML='';if(onClose)onClose()};
 root.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',close));
 root.addEventListener('pointerdown',e=>{if(e.target===root)close()},{once:true});
 const escH=e=>{if(e.key==='Escape'){close();document.removeEventListener('keydown',escH)}};
 document.addEventListener('keydown',escH);
 return{root,close};
}
function confirmModal(title,body,yesLabel,fn){
 if(typeof yesLabel==='function'){fn=yesLabel;yesLabel='Confirm'}
 const m=modal('<div class="modal-h"><h3>'+esc(title)+'</h3><button class="ibtn x" data-close>'+icon('x')+'</button></div><div class="modal-b">'+body+'</div><div class="modal-f"><button class="btn" data-close>Cancel</button><button class="btn pri" id="mYes">'+esc(yesLabel||'Confirm')+'</button></div>');
 m.root.querySelector('#mYes').addEventListener('click',()=>{m.close();if(fn)fn()});
}
function promptModal(title,label,value,fn){
 const m=modal('<div class="modal-h"><h3>'+esc(title)+'</h3><button class="ibtn x" data-close>'+icon('x')+'</button></div><div class="modal-b"><div class="irow"><label style="width:auto">'+esc(label)+'</label><input class="ifield" id="mInput" value="'+esc(value)+'" spellcheck="false"></div></div><div class="modal-f"><button class="btn" data-close>Cancel</button><button class="btn pri" id="mOk">Apply</button></div>');
 const inp=m.root.querySelector('#mInput');inp.focus();inp.select();
 const ok=()=>{if(fn(inp.value)!==false)m.close()};
 m.root.querySelector('#mOk').addEventListener('click',ok);
 inp.addEventListener('keydown',e=>{if(e.key==='Enter')ok();e.stopPropagation()});
}
function showHelp(){
 modal('<div class="modal-h"><h3>QUARTZ Lab — Reference</h3><button class="ibtn x" data-close>'+icon('x')+'</button></div><div class="modal-b"><div class="helpcols"><div>'+
 '<h5>Wire types (node / bus / conduit)</h5><ul class="hintlist"><li><b>Node</b> — single bit, thin wire. Feeds all gates and flip-flops.</li><li><b>Bus</b> — N-bit vector, thick wire labelled <code>[n:0]</code>, hex values in waveforms and live chips.</li><li><b>Conduit</b> — opaque bundle drawn as a hollow double wire, labelled <code>{}</code>. Use it to pass grouped interfaces through hierarchy.</li><li>Select any <b>INPUT/OUTPUT pin</b> → <b>Wire type</b> + <b>Width</b>. Right-click a pin for a quick type switch.</li><li>Connect a bus directly to a decoder with the same address width. A splitter routes the highest bit to A0. For individual bits, wire the splitter outputs manually.</li><li><b>File-created elements inherit port types</b>: a sub-circuit with bus/conduit pins shows bus/conduit ports on its block, in both schematic and Verilog form.</li></ul>'+
 '<h5>Editing</h5><ul class="hintlist"><li>Pin names render <b>above the wire axis</b>, so wires never cross labels.</li><li>Use <b>Wire</b> to drag between empty points. Drag each square end to a port. Click the segment and press Delete to remove it. Start on an existing wire to branch. Esc returns to Select.</li><li>Drag <b>port → port</b> to wire; drag a vertical wire segment to reshape.</li><li>Multi-input gates: <b>Inputs</b> stepper (2–8). MUX/DMUX/ENC/DEC resize via steppers.</li><li>Waveforms: drag a range → <code>1</code>/<code>0</code>/<code>INV</code>; select rows → <b>Group</b> → <b>Count…</b>. Bus pins take full counter values.</li><li>Every schematic has a <b>Verilog view</b> — edit and <b>Apply to schematic</b>.</li></ul>'+
 '<h5>Shortcuts</h5><table><tr><td><kbd>Ctrl+S</kbd></td><td>save</td></tr><tr><td><kbd>Ctrl+Z / Y</kbd></td><td>undo / redo</td></tr><tr><td><kbd>Ctrl+X / C / V / D</kbd></td><td>cut / copy / paste / duplicate</td></tr><tr><td><kbd>Del</kbd></td><td>delete</td></tr><tr><td><kbd>F</kbd> / <kbd>G</kbd></td><td>fit / grid</td></tr><tr><td><kbd>Space</kbd>+drag</td><td>pan</td></tr><tr><td><kbd>Ctrl</kbd>+wheel</td><td>zoom</td></tr><tr><td><kbd>0</kbd> / <kbd>1</kbd></td><td>force wave range</td></tr><tr><td><kbd>Ctrl+↵</kbd></td><td>compile Verilog</td></tr></table>'+
 '</div><div>'+
 '<h5>Supported Verilog subset</h5><pre>module m(\n  input  a, b,\n  input  [7:0] din,   // bus\n  output [7:0] dout\n);\n  wire t;\n  assign t = a &amp; b;\n  assign dout = din;   // bus passthrough\n  and g1 (y, a, b);\n  bufif1 (y, a, oe);\n  ram_1x1 inst (.D(d), .Do(q));\n  always @(posedge clk)\n    q &lt;= d;\n  always @(posedge clk or negedge rn)\n    if (!rn) q &lt;= 1\'b0;\n    else q &lt;= d;\nendmodule</pre><ul class="hintlist"><li>Vector ports/wires become <b>bus</b> pins; conduits export as vectors.</li><li>Operators: <code>~ ! &amp; | ^ ~^ == != &amp;&amp; || ?:</code> (bit-level semantics for node nets).</li><li>Generated code carries <code>// @q</code> annotations so schematics round-trip exactly.</li><li>Bus/conduit nets propagate through pins and module boundaries; gates operate on node nets.</li></ul>'+
 '<h5>Storage & themes</h5><ul class="hintlist"><li>Autosaves to browser storage; <b>Save as file…</b> downloads portable <code>.json</code>.</li><li>Header theme button: <b>Dark / Light / Dim</b>. Canvas keeps its own Classic/Blueprint theme.</li></ul>'+
 '</div></div></div><div class="modal-f"><button class="btn pri" data-close>Close</button></div>');
}

const LS_KEY='quartz.lab.project.v1';
function serialize(){
 return JSON.stringify({app:'quartz-lab',version:2,name:P.name,top:P.top,
  files:P.files.map(f=>({id:f.id,name:f.name,type:f.type,doc:f.doc,code:f.code,waves:f.waves}))});
}
function saveLocal(){
 try{
  localStorage.setItem(LS_KEY,serialize());
  const chip=$('#saveChip');chip.textContent='Saved '+new Date().toTimeString().slice(0,5);
  chip.classList.add('flash');setTimeout(()=>chip.classList.remove('flash'),600);
 }catch(e){clog('warn','Autosave failed: '+e.message)}
}
function loadLocal(){
 try{const s=localStorage.getItem(LS_KEY);if(!s)return null;
  const p=JSON.parse(s);if(p.app!=='quartz-lab'||!Array.isArray(p.files)||!p.files.length)return null;
  return p;
 }catch(e){return null}
}
function saveAs(){download((P.name||'project')+'.qproj.json',new Blob([serialize()],{type:'application/json'}));toast('Project file downloaded','ok');}
$('#fileOpen').addEventListener('change',e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 const rd=new FileReader();
 rd.onload=()=>{
  try{
   const p=JSON.parse(rd.result);
   if(p.app!=='quartz-lab'||!Array.isArray(p.files)||!p.files.length)throw new Error('Not a QUARTZ project file');
   P={name:p.name||'project',top:p.top||p.files[0].id,files:p.files.map(f=>({id:f.id||uid('f'),name:f.name,type:f.type==='v'?'v':'sch',doc:f.doc||{nodes:[],wires:[]},code:f.code,waves:f.waves||{end:120,step:1,stim:{},patterns:{},groups:[]}}))};
   bootProject();
   clog('ok','Opened project "'+P.name+'" ('+P.files.length+' files)');
   toast('Project opened','ok');
  }catch(err){toast('Open failed: '+err.message,'error')}
 };
 rd.readAsText(file);
});
$('#fileImport').addEventListener('change',e=>{
 const files=[...e.target.files];e.target.value='';
 files.forEach(file=>{
  const rd=new FileReader();
  rd.onload=()=>{
   const base=file.name.replace(/\.(v|sv|txt)$/i,'').replace(/[^A-Za-z0-9_]/g,'_')||'imported';
   const f={id:uid('f'),name:uniqueFileName(base),type:'v',code:rd.result,waves:{end:120,step:1,stim:{},patterns:{},groups:[]}};
   P.files.push(f);compileVFile(f,true);
   renderExplorer();renderPalette();openTab(f.id);saveSoon();
   toast('Imported "'+file.name+'"','ok');
  };
  rd.readAsText(file);
 });
});
function exportActiveV(){
 const f=activeFile();if(!f)return;
 download(f.name+'.v',new Blob([f.type==='sch'?genVerilog(f):f.code],{type:'text/plain'}));
 toast('Exported '+f.name+'.v','ok');
}
function exportAllV(){
 const parts=P.files.map(f=>'// ===== '+f.name+' =====\n'+(f.type==='sch'?genVerilog(f):f.code));
 download(P.name+'_all.v',new Blob([parts.join('\n\n')],{type:'text/plain'}));
 toast('All modules exported','ok');
}
function newProject(){
 confirmModal('New project?','The current project stays autosaved until overwritten. Download it first if you need a copy.','Create',()=>{
  const f={id:uid('f'),name:'top',type:'sch',doc:{nodes:[],wires:[]},waves:{end:120,step:1,stim:{},patterns:{},groups:[]}};
  P={name:'untitled',top:f.id,files:[f]};
  bootProject();toast('New project created','ok');
 });
}
async function canvasToClipboard(canvas,fallbackName){
 try{
  const blob=await new Promise(res=>canvas.toBlob(res,'image/png'));
  if(!blob)throw new Error('render failed');
  await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
  toast('Image copied to clipboard','ok');
 }catch(e){
  try{
   const blob=await new Promise(res=>canvas.toBlob(res,'image/png'));
   download(fallbackName,blob);
   toast('Clipboard unavailable — PNG downloaded instead','warn');
  }catch(e2){toast('Image export failed','error')}
 }
}
function copySchImage(){
 const f=activeFile();
 if(!f||f.type!=='sch'){toast('Open a schematic tab first','warn');return}
 const bb=docBBox(f.doc)||{x:0,y:0,w:400,h:200};
 const k=2,W=Math.ceil(bb.w*k)+40,H=Math.ceil(bb.h*k)+40;
 const c=document.createElement('canvas');c.width=W;c.height=H;
 const ctx=c.getContext('2d'),th=THEMES[UI.theme];
 ctx.fillStyle=th.paper;ctx.fillRect(0,0,W,H);
 ctx.setTransform(k,0,0,k,20-bb.x*k,20-bb.y*k);
 const frame=UI.live&&UI.sim&&UI.sim.file===f.id?frameAtCursor():null,nl=frame?UI.sim.nl:null;
 const connected=new Set();
 for(const w of f.doc.wires){connected.add(key(w.a.n,w.a.p));connected.add(key(w.b.n,w.b.p))}
 for(const w of f.doc.wires){
  const pts=wirePoints(f.doc,w);if(!pts)continue;
  const st=wireStyle(w,th,frame,nl);
  ctx.strokeStyle=st.col;ctx.lineWidth=st.lw;ctx.lineJoin='round';ctx.setLineDash(st.dash||[]);
  strokePts(ctx,pts);
  if(st.sig==='conduit'){ctx.strokeStyle=th.paper;ctx.lineWidth=Math.max(.8,st.lw-2.2);strokePts(ctx,pts)}
  ctx.setLineDash([]);
 }
 for(const d of junctions(f.doc)){ctx.beginPath();ctx.arc(d.x,d.y,d.sig&&d.sig!=='node'?5:4,0,7);ctx.fillStyle=th.wire;ctx.fill()}
 const savedBorn=UI.born;UI.born={};
 for(const n of f.doc.nodes)drawNode(ctx,n,th,{frame,nl,live:UI.live&&!!frame,connected,mini:false});
 UI.born=savedBorn;
 canvasToClipboard(c,f.name+'.png');
}
function copyWaveImage(){
 const W=wbC.width,H=wbC.height+whC.height;
 const c=document.createElement('canvas');c.width=W;c.height=H;
 const ctx=c.getContext('2d');
 ctx.fillStyle=wavePal().body;ctx.fillRect(0,0,W,H);
 ctx.drawImage(whC,0,0);ctx.drawImage(wbC,0,whC.height);
 canvasToClipboard(c,(fileById(UI.waveFile)?.name||'wave')+'_timing.png');
}

function renderSchToolbar(){
 const t=$('#schToolbar');
 const b=(ic,title,on,fn)=>{const btn=document.createElement('button');btn.className='ibtn'+(on?' on':'');btn.title=title;btn.innerHTML=icon(ic);btn.addEventListener('click',fn);return btn};
 t.innerHTML='';
 t.appendChild(b('cursor','Select / move (drag ports to wire)',UI.tool==='select',()=>{UI.tool='select';renderSchToolbar()}));
 const wireButton=b('cursor','Wire • drag anywhere, then drag a square end to a port',UI.tool==='wire',()=>{cancelPlace();UI.wiring=null;UI.tool='wire';renderSchToolbar();updateStatus()});
 wireButton.textContent='Wire';wireButton.style.cssText='width:auto;padding:0 7px;font-size:12px';t.appendChild(wireButton);
 t.appendChild(b('hand','Pan tool (or hold Space)',UI.tool==='pan',()=>{UI.tool='pan';renderSchToolbar()}));
 t.appendChild(Object.assign(document.createElement('span'),{className:'tsep'}));
 t.appendChild(b('undo','Undo (Ctrl+Z)',false,()=>undoRedo('undo')));
 t.appendChild(b('redo','Redo (Ctrl+Y)',false,()=>undoRedo('redo')));
 t.appendChild(Object.assign(document.createElement('span'),{className:'tsep'}));
 t.appendChild(b('flip','Flip pin direction',false,flipSelection));
 t.appendChild(b('dup','Duplicate (Ctrl+D)',false,duplicateSelection));
 t.appendChild(b('trash','Delete selection',false,deleteSelection));
 t.appendChild(Object.assign(document.createElement('span'),{className:'tsep'}));
 t.appendChild(b('zout','Zoom out',false,()=>{const r=screenRect();zoomAt(r.width/2,r.height/2,.8)}));
 const zs=document.createElement('select');zs.id='zoomSel';
 zs.innerHTML=[50,75,100,125,150,200].map(p=>'<option value="'+p+'">'+p+'%</option>').join('');
 zs.value=String(Math.round(UI.view.k*100/25)*25);
 zs.addEventListener('change',()=>{const r=screenRect();zoomAt(r.width/2,r.height/2,(+zs.value/100)/UI.view.k);renderSchToolbar()});
 t.appendChild(zs);
 t.appendChild(b('zin','Zoom in',false,()=>{const r=screenRect();zoomAt(r.width/2,r.height/2,1.25)}));
 t.appendChild(b('fit','Fit to window (F)',false,fitView));
 t.appendChild(Object.assign(document.createElement('span'),{className:'tsep'}));
 t.appendChild(b('grid','Dot grid (G)',UI.grid,()=>{UI.grid=!UI.grid;UI.canvasDirty=true;renderSchToolbar()}));
 t.appendChild(b('theme','Canvas theme: '+(UI.theme==='classic'?'Classic paper':'Blueprint'),UI.theme==='blueprint',()=>{UI.theme=UI.theme==='classic'?'blueprint':'classic';UI.canvasDirty=true;renderSchToolbar()}));
 t.appendChild(b('live','Live simulation overlay',UI.live,()=>{UI.live=!UI.live;UI.canvasDirty=true;renderSchToolbar();}));
 t.appendChild(Object.assign(document.createElement('span'),{className:'tsep'}));
 t.appendChild(b('cam','Copy schematic image to clipboard',false,copySchImage));
 t.appendChild(b('code','Export Verilog',false,exportActiveV));
 const sp=document.createElement('span');sp.style.flex='1';t.appendChild(sp);
 const seg=document.createElement('div');seg.className='seg';
 const isCode=UI.codeView==='code';
 seg.innerHTML='<button class="'+(!isCode?'on':'')+'">'+icon('sch',13)+'</button><button class="'+(isCode?'on':'')+'">'+icon('code',13)+'</button>';
 seg.title='Toggle Schematic / Verilog view';
 seg.children[0].addEventListener('click',()=>{if(UI.codeView==='code')$('#codeModeSeg').children[0].click()});
 seg.children[1].addEventListener('click',()=>{if(UI.codeView!=='code'){UI.codeView='code';showEditor();renderTabs();renderSchToolbar()}});
 t.appendChild(seg);
}
function updateStatus(){
 const f=activeFile();
 $('#stZoom').textContent=Math.round(UI.view.k*100)+'%';
 $('#stCount').textContent=f&&f.doc?(f.doc.nodes.length+' el · '+f.doc.wires.length+' nets'):'—';
 const s=$('#stSim');
 if(UI.sim){s.textContent=UI.sim.unstable?'⚠ unstable':'● settled';s.className=UI.sim.unstable?'bad':'ok'}
 else{s.textContent='—';s.className=''}
 if(UI.placing)$('#stHint').textContent='Placing '+UI.placing.type+' — click canvas · Shift = multiple · Esc = cancel';
 else if(UI.wiring)$('#stHint').textContent='Wiring — click a matching port (node/bus/conduit) · Esc cancels';
 else if(UI.tool==='wire')$('#stHint').textContent='Drag anywhere to draw • connect square ends to ports • Esc selects';
 else if(UI.sel.size)$('#stHint').textContent=UI.sel.size+' selected · Del deletes · Ctrl+D duplicates · set wire type in the inspector';
 else $('#stHint').textContent='Drag port → port to wire · node / bus / conduit supported · Space+drag pans';
}
function toggleBottom(){
 $('#bottomPanel').classList.toggle('collapsed');
 $('#btnBpCollapse').innerHTML=icon($('#bottomPanel').classList.contains('collapsed')?'up':'chevD',14);
 requestAnimationFrame(()=>{drawWave();UI.canvasDirty=true});
}
$('#btnBpCollapse').innerHTML=icon('chevD',14);
$('#btnBpCollapse').addEventListener('click',toggleBottom);
$$('#bpTabs .bptab').forEach(b=>b.addEventListener('click',()=>{
 UI.bp=b.dataset.bp;
 $$('#bpTabs .bptab').forEach(x=>x.classList.toggle('on',x===b));
 $('#waveView').classList.toggle('hidden',UI.bp!=='wave');
 $('#truthView').classList.toggle('hidden',UI.bp!=='truth');
 $('#consoleView').classList.toggle('hidden',UI.bp!=='con');
 if(UI.bp==='con'){CON.unreadErr=0;$('#conBadge').classList.add('hidden');renderConsole()}
 if(UI.bp==='wave')drawWave();
 if(UI.bp==='truth')renderTruth();
 $('#bottomPanel').classList.remove('collapsed');
}));
$$('#conBar .cfilter').forEach(b=>b.addEventListener('click',()=>{
 CON.filter=b.dataset.cf;
 $$('#conBar .cfilter').forEach(x=>x.classList.toggle('on',x===b));
 renderConsole();
}));
$('#btnConClear').addEventListener('click',()=>{CON.list=[];renderConsole()});
(()=>{
 const h=$('#bottomResize');let drag=null;
 h.addEventListener('pointerdown',e=>{drag={y:e.clientY,h:$('#bottomPanel').offsetHeight};h.setPointerCapture(e.pointerId)});
 h.addEventListener('pointermove',e=>{if(!drag)return;
  document.documentElement.style.setProperty('--bottomH',clamp(drag.h+(drag.y-e.clientY),120,innerHeight*.7)+'px')});
 h.addEventListener('pointerup',()=>{drag=null;drawWave();UI.canvasDirty=true});
})();
function updateDrawers(){$('#scrim').classList.toggle('show',$('#left').classList.contains('open')||$('#right').classList.contains('open'))}
$('#btnLeft').innerHTML=icon('menu');
$('#btnLeft').addEventListener('click',()=>{if(innerWidth>940){$('#left').classList.toggle('folded');return}$('#left').classList.toggle('open');$('#right').classList.remove('open');updateDrawers()});
$('#btnRight').innerHTML=icon('sliders');
$('#btnRight').addEventListener('click',()=>{if(innerWidth>1230){$('#right').classList.toggle('folded');return}$('#right').classList.toggle('open');$('#left').classList.remove('open');updateDrawers()});
$('#scrim').addEventListener('click',()=>{$('#left').classList.remove('open');$('#right').classList.remove('open');updateDrawers()});
for(const side of ['left','right']){
 const panel=$('#'+side),grip=document.createElement('div'),left=side==='left';
 grip.className='grip '+side;grip.title='Drag to resize '+side+' panel';
 panel.insertAdjacentElement(left?'afterend':'beforebegin',grip);
 grip.onpointerdown=e=>grip.setPointerCapture(e.pointerId);
 grip.onpointermove=e=>{
  if(!grip.hasPointerCapture(e.pointerId))return;
  const size=clamp(left?e.clientX:innerWidth-e.clientX,200,innerWidth*.36);
  document.documentElement.style.setProperty('--'+side+'W',size+'px');
 };
}
$('#btnOpen').innerHTML=icon('open');$('#btnOpen').addEventListener('click',()=>$('#fileOpen').click());
$('#btnSave').innerHTML=icon('save');$('#btnSave').addEventListener('click',()=>{saveLocal();toast('Project saved','ok');});
$('#btnHelp').innerHTML=icon('help');$('#btnHelp').addEventListener('click',showHelp);
$('#btnTheme').innerHTML=icon('theme');
$('#btnTheme').addEventListener('click',e=>{
 if(menuEl){closeMenus();return}
 const r=e.currentTarget.getBoundingClientRect();
 menuEl=buildDropdown(UI_THEMES.map(([id,label])=>({label:(uiTheme()===id?'✓ ':'')+label,icon:'theme',fn:()=>applyUiTheme(id)})),r.left,r.bottom+4);
});

$('#btnNewSch').innerHTML=icon('plus');$('#btnNewSch').addEventListener('click',()=>newFile('sch'));
$('#btnNewV').innerHTML=icon('code');$('#btnNewV').addEventListener('click',()=>newFile('v'));
$('#projName').addEventListener('change',()=>{P.name=$('#projName').value.trim()||'untitled';saveSoon()});

document.addEventListener('keydown',e=>{
 const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveLocal();toast('Project saved','ok');return}
 if(typing)return;
 if(e.key===' '){UI.space=true;schC.style.cursor='grab';e.preventDefault();return}
 if(e.key==='Escape'){
  if(UI.placing)cancelPlace();
  UI.wiring=null;UI.rubber=null;UI.canvasDirty=true;if(UI.tool==='wire'){UI.tool='select';renderSchToolbar()}
  $('#left').classList.remove('open');$('#right').classList.remove('open');updateDrawers();
  return;
 }
 if(e.ctrlKey||e.metaKey){
  switch(e.key.toLowerCase()){
   case'z':e.preventDefault();undoRedo(e.shiftKey?'redo':'undo');return;
   case'y':e.preventDefault();undoRedo('redo');return;
   case'x':e.preventDefault();cutSelection();return;
   case'c':e.preventDefault();copySelection();return;
   case'v':e.preventDefault();pasteClip();return;
   case'd':e.preventDefault();duplicateSelection();return;
   case'a':e.preventDefault();{const f=activeFile();if(f&&f.doc){UI.sel=new Set(f.doc.nodes.map(n=>n.id));renderInspector();UI.canvasDirty=true}}return;
  }
  return;
 }
 switch(e.key){
  case'Delete':case'Backspace':e.preventDefault();deleteSelection();break;
  case'f':case'F':fitView();break;
  case'g':case'G':UI.grid=!UI.grid;UI.canvasDirty=true;renderSchToolbar();break;
  case'?':showHelp();break;
  case'0':if(UI.bp==='wave')waveFill(0);break;
  case'1':if(UI.bp==='wave')waveFill(1);break;
  case'ArrowLeft':case'ArrowRight':case'ArrowUp':case'ArrowDown':{
   const f=activeFile();if(!f||!f.doc||!UI.sel.size)break;
   e.preventDefault();
   const d=10,dx=e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0,dy=e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0;
   pushUndo(f);
   for(const id of UI.sel){const n=nodeById(f.doc,id);if(n){n.x+=dx;n.y+=dy}}
   changed();break;
  }
 }
});
document.addEventListener('keyup',e=>{if(e.key===' '){UI.space=false;schC.style.cursor='default'}});
window.addEventListener('beforeunload',()=>{try{saveLocal()}catch(e){}});

function seedProject(){const f={id:uid('f'),name:'top',type:'sch',doc:{nodes:[],wires:[]}};return {name:'untitled',top:f.id,files:[f]}}

function bootProject(){
 UI.tabs=[];UI.active=null;UI.sel.clear();UI.selWire=null;UI.wiring=null;UI.placing=null;
 UI.undo={};UI.redo={};UI.views={};UI.viewSaved={};UI.truth=null;UI.sim=null;
 UI.waveSel.clear();UI.waveRange=null;UI.cursor=24;UI.codeView='sch';UI.codeDirty=false;
 $('#projName').value=P.name;
 for(const f of P.files){
  if(f.type==='v')compileVFile(f,true);
  if(f.doc)for(const w of f.doc.wires){
   if(!w.sig){const na=nodeById(f.doc,w.a.n),pa=na&&portOf(na,w.a.p);w.sig=sigOf(pa);w.width=widthOf(pa)}
  }
 }
 renderExplorer();renderMenubar();renderSchToolbar();renderPalette();
 const openList=[P.top];


 UI.tabs=openList;
 openTab(P.top);
 const f=activeFile();
 if(f&&f.doc&&!REDUCED){const now=performance.now();f.doc.nodes.forEach((n,i)=>UI.born[n.id]=now+120+i*26)}
 saveSoon();
}
function boot(){
 try{
  P=loadLocal()||seedProject();
  let savedTheme='dark';try{savedTheme=localStorage.getItem('quartz.lab.uitheme')||'dark'}catch(e){}
  applyUiTheme(savedTheme);
  bootProject();
  clog('info','QUARTZ Lab ready — node / bus / conduit wiring, labels above wires');


  setTimeout(()=>document.body.classList.remove('boot'),1200);
 }catch(e){
  document.body.innerHTML='<div style="padding:40px;font-family:monospace;color:#ff5470"><h2>QUARTZ failed to start</h2><pre>'+esc(e.stack||e.message)+'</pre></div>';
  throw e;
 }
}
const ro=new ResizeObserver(()=>{UI.canvasDirty=true;if(P)drawWave()});
ro.observe($('#canvasWrap'));ro.observe($('#waveScroll'));ro.observe($('#waveWrap'));
window.addEventListener('resize',()=>{UI.canvasDirty=true;if(P)drawWave()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{UI.canvasDirty=true;if(P)drawWave()});
let lastT=performance.now();
function loop(now){
 const dt=Math.min(.05,(now-lastT)/1000);lastT=now;
 UI.flowT+=dt;
 const anim=needAnim()||!!UI.placing||!!UI.wiring||!!UI.rubber;
 if(UI.canvasDirty||anim){drawSch();UI.canvasDirty=false}
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.addEventListener('error',e=>{clog('error','[runtime] '+e.message)});
boot();
