
const ta=$('#codeTa'),hl=$('#codeHl'),gutter=$('#gutter');
function highlightV(src){
 const primitives=new Set(['and','or','not','nand','nor','xor','xnor','buf','bufif1','notif1']);
 const tokens=/\/\/[^\n]*|\/\*[\s\S]*?\*\/|[a-zA-Z_$][\w$]*|\d+(?:'[bBhHdDoO][\w]+)?|\s+|./g;
 return (src.match(tokens)||[]).map(t=>{
  const c=t.startsWith('// @q')?'a':t.startsWith('//')||t.startsWith('/*')?'c':
   primitives.has(t)?'p':VKW.has(t)?'k':/^\d/.test(t)?'n':/^[^\w\s$]/.test(t)?'o':'';
  return c?'<span class="tk-'+c+'">'+esc(t)+'</span>':esc(t);
 }).join('');
}
function syncCodeScroll(){hl.scrollTop=ta.scrollTop;hl.scrollLeft=ta.scrollLeft;gutter.scrollTop=ta.scrollTop}
ta.addEventListener('scroll',syncCodeScroll);
function updateGutter(){
 const n=ta.value.split('\n').length;
 let h='';for(let i=1;i<=n;i++)h+='<div>'+i+'</div>';
 gutter.innerHTML=h;
}
function loadCodeEditor(f){
 if(f.type==='sch'&&!UI.codeDirty)ta.value=genVerilog(f);
 else if(f.type!=='sch')ta.value=f.code||'';
 hl.innerHTML=highlightV(ta.value)+'\n';
 updateGutter();syncCodeScroll();renderCodeToolbar(f);
}
function setCodeStatus(state){
 const el=$('#codeStatus');
 el.className=state==='ok'?'ok':state==='err'?'err':state==='dirty'?'dirty':'';
 el.textContent=state==='ok'?'✓ compiled':state==='err'?'✕ errors — see console':state==='dirty'?'● edited':'—';
}
function renderCodeToolbar(f){
 const seg=$('#codeModeSeg');
 if(f.type==='sch'){
  seg.innerHTML='<button data-cv="sch" class="'+(UI.codeView==='sch'?'on':'')+'">Schematic</button><button data-cv="code" class="'+(UI.codeView==='code'?'on':'')+'">Verilog</button>';
  seg.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
   if(UI.codeView===b.dataset.cv)return;
   if(b.dataset.cv==='sch'&&UI.codeDirty){
    confirmModal('Discard code edits?','The Verilog text was modified. Switching back regenerates it from the schematic.','Discard',()=>{UI.codeDirty=false;UI.codeView='sch';showEditor();renderTabs();renderSchToolbar()});
    return;
   }
   UI.codeView=b.dataset.cv;showEditor();renderTabs();renderSchToolbar();
  }));
  $('#btnCompile').innerHTML=icon('check',13)+' Check syntax';
  $('#btnApplySch').classList.toggle('hidden',UI.codeView!=='code');
  $('#btnApplySch').innerHTML=icon('sch',13)+' Apply to schematic';
  $('#btnRegen').classList.toggle('hidden',UI.codeView!=='code');
  $('#btnRegen').innerHTML=icon('undo',13)+' Regenerate';
  setCodeStatus(UI.codeView==='code'?(UI.codeDirty?'dirty':'ok'):'ok');
 }else{
  seg.innerHTML='<button class="on">Verilog</button>';
  $('#btnCompile').innerHTML=icon('check',13)+' Compile (Ctrl+↵)';
  $('#btnApplySch').classList.add('hidden');$('#btnRegen').classList.add('hidden');
  setCodeStatus(f.compileErrors&&f.compileErrors.length?'err':'ok');
 }
}
let autoCompileT=null;
ta.addEventListener('input',()=>{
 const f=activeFile();if(!f)return;
 hl.innerHTML=highlightV(ta.value)+'\n';updateGutter();
 if(f.type==='v'){
  f.code=ta.value;setCodeStatus('dirty');
  clearTimeout(autoCompileT);autoCompileT=setTimeout(()=>{compileVFile(f,true);changed(true);saveSoon()},700);
 }else{UI.codeDirty=true;setCodeStatus('dirty');renderTabs()}
});
ta.addEventListener('keydown',e=>{
 if(e.key==='Tab'){
  e.preventDefault();
  const s=ta.selectionStart,ep=ta.selectionEnd;
  ta.value=ta.value.slice(0,s)+'  '+ta.value.slice(ep);
  ta.selectionStart=ta.selectionEnd=s+2;
  ta.dispatchEvent(new Event('input'));
 }
 if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();compileAction()}
 e.stopPropagation();
});
function compileAction(){
 const f=activeFile();if(!f)return;
 if(f.type==='v'){
  f.code=ta.value;
  if(compileVFile(f)){toast(f.name+' compiled','ok')}
  changed(true);saveSoon();
 }else{
  try{
   parseVerilog(ta.value,(idOrName,byName)=>byName?P.files.find(x=>x.name===idOrName):fileById(idOrName));
   setCodeStatus('dirty');clog('ok','[verilog] Syntax OK — press "Apply to schematic" to rebuild');
  }catch(e){setCodeStatus('err');clog('error','[verilog] line '+(e.line||'?')+': '+e.message);}
 }
}
$('#btnCompile').addEventListener('click',compileAction);
$('#btnApplySch').addEventListener('click',()=>{
 const f=activeFile();if(!f||f.type!=='sch')return;
 if(ta.value===genVerilog(f)){UI.codeDirty=false;UI.codeView='sch';showEditor();renderSchToolbar();return}
 try{
  const r=parseVerilog(ta.value,(idOrName,byName)=>byName?P.files.find(x=>x.name===idOrName&&x.id!==f.id):fileById(idOrName));
  if(f.doc.drafts?.length)toast('Verilog omits unfinished wires. Undo restores the previous drawing.','info');
  pushUndo(f);autoLayout(r.doc);f.doc=r.doc;
  UI.codeDirty=false;UI.codeView='sch';UI.sel.clear();
  showEditor();fitView();changed(true);renderTabs();renderSchToolbar();
  clog('ok','[verilog] Schematic rebuilt from code — '+r.doc.nodes.length+' elements');
  toast('Schematic updated from Verilog','ok');
 }catch(e){setCodeStatus('err');clog('error','[verilog] line '+(e.line||'?')+': '+e.message);toast('Cannot apply: '+e.message,'error')}
});
$('#btnRegen').addEventListener('click',()=>{
 const f=activeFile();if(!f||f.type!=='sch')return;
 UI.codeDirty=false;ta.value=genVerilog(f);hl.innerHTML=highlightV(ta.value)+'\n';updateGutter();
 setCodeStatus('ok');renderTabs();toast('Regenerated from schematic','info');
});
$('#btnCodeCopy').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(ta.value);toast('Verilog copied to clipboard','ok')}
 catch(e){download((activeFile()?.name||'module')+'.v',new Blob([ta.value],{type:'text/plain'}));toast('Clipboard blocked — downloaded instead','warn')}
});
$('#btnCodeDl').addEventListener('click',()=>{
 download((activeFile()?.name||'module')+'.v',new Blob([ta.value],{type:'text/plain'}));toast('Verilog file downloaded','ok');
});
