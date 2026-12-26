function autoLayout(doc){
 const byId=new Map(doc.nodes.map(n=>[n.id,n]));
 const depth=new Map(),inNets=new Map();
 for(const n of doc.nodes){const g=nodeGeom(n);for(const p of g.ports)if(p.kind==='in')inNets.set(key(n.id,p.name),[])}
 for(const w of doc.wires){const k=key(w.b.n,w.b.p);if(inNets.has(k))inNets.get(k).push(w.a.n)}
 const calc=n=>{
  if(depth.has(n.id))return depth.get(n.id);
  depth.set(n.id,0);
  if(n.type==='INPUT'||n.type==='VCC'||n.type==='GND'){depth.set(n.id,0);return 0}
  const g=nodeGeom(n);let d=0;
  for(const p of g.ports)if(p.kind==='in')for(const id of(inNets.get(key(n.id,p.name))||[])){const dn=byId.get(id);if(dn&&dn.id!==n.id)d=Math.max(d,calc(dn)+1)}
  if(n.type==='OUTPUT'){let m=0;for(const id of(inNets.get(key(n.id,'IN'))||[])){const dn=byId.get(id);if(dn)m=Math.max(m,calc(dn))}depth.set(n.id,m);return m}
  depth.set(n.id,d);return d;
 };
 for(const n of doc.nodes)calc(n);
 let maxD=0;for(const n of doc.nodes)if(n.type!=='OUTPUT')maxD=Math.max(maxD,depth.get(n.id)||0);
 for(const n of doc.nodes)if(n.type==='OUTPUT')depth.set(n.id,maxD+1);
 const cols=new Map();
 for(const n of doc.nodes){const d=depth.get(n.id)||0;if(!cols.has(d))cols.set(d,[]);cols.get(d).push(n)}
 const rowY=new Map();
 for(const d of[...cols.keys()].sort((a,b)=>a-b)){
  const list=cols.get(d);
  list.sort((a,b)=>{
   const bary=n=>{const g=nodeGeom(n);const ys=[];
    for(const p of g.ports)if(p.kind==='in')for(const id of(inNets.get(key(n.id,p.name))||[]))if(rowY.has(id))ys.push(rowY.get(id));
    return ys.length?ys.reduce((s,v)=>s+v,0)/ys.length:(a.type==='INPUT'?0:1e6)};
   return bary(a)-bary(b);
  });
  let y=60;
  for(const n of list){const g=nodeGeom(n);n.x=60+d*190;n.y=snap(y);rowY.set(n.id,y+g.h/2);y+=g.h+42}
 }
 for(const w of doc.wires)delete w.mx;
}

const schC=$('#sch'),schCtx=schC.getContext('2d');
const THEMES={
 classic:{paper:'#fdfcf9',dot:'#c9c3da',stroke:'#2a2440',fill:'#ffffff',wire:'#a112a8',label:'#a112a8',port:'#2b3fd8',sel:'#1fb6b6',hi:'#d926e0',lo:'#8a86a0',sub:'#7c76a0'},
 blueprint:{paper:'#12101d',dot:'#2b2750',stroke:'#cfc8ee',fill:'#1a1730',wire:'#e34ff2',label:'#f06eff',port:'#7fb0ff',sel:'#2dd4bf',hi:'#ff5ff8',lo:'#5d5687',sub:'#8f87bd'},
 palette:{paper:'transparent',dot:'transparent',stroke:'#c6c9cf',fill:'rgba(255,255,255,0.03)',wire:'#7d9bd6',label:'#a6aab2',port:'#7d9bd6',sel:'#7d9bd6',hi:'#7d9bd6',lo:'#5d626c',sub:'#8a90a0'},
 paletteLight:{paper:'transparent',dot:'transparent',stroke:'#3a3f47',fill:'#ffffff',wire:'#3d66ad',label:'#4e5661',port:'#3d66ad',sel:'#3d66ad',hi:'#3d66ad',lo:'#9aa0a8',sub:'#7a828e'},
};
function drawGateBody(ctx,n,g,th){
 const t=n.type,x=n.x,y=n.y,h=g.h;
 ctx.strokeStyle=th.stroke;ctx.fillStyle=th.fill;ctx.lineWidth=1.6;ctx.lineJoin='round';
 const neg=t==='NAND'||t==='NOR'||t==='XNOR'||t==='NOT';
 if(t==='NOT'||t==='BUF'||t==='TRI'){
  const cy=y+16;
  ctx.beginPath();ctx.moveTo(x,cy);ctx.lineTo(x+12,cy);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x+12,cy-14);ctx.lineTo(x+12,cy+14);ctx.lineTo(x+42,cy);ctx.closePath();ctx.fill();ctx.stroke();
  let tip=x+42;
  if(t==='NOT'){ctx.beginPath();ctx.arc(x+47,cy,5,0,7);ctx.fill();ctx.stroke();tip=x+52}
  ctx.beginPath();ctx.moveTo(tip,cy);ctx.lineTo(x+64,cy);ctx.stroke();
  if(t==='TRI'){ctx.beginPath();ctx.moveTo(x+30,y+48);ctx.lineTo(x+30,cy+5);ctx.stroke()}
  return;
 }
 const cy=y+h/2,bx=x+12,r=h/2;
 for(const p of g.ports)if(p.kind==='in'){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(bx+(t==='AND'||t==='NAND'?0:7),p.y);ctx.stroke()}
 ctx.beginPath();
 if(t==='AND'||t==='NAND'){ctx.moveTo(bx,cy-r);ctx.lineTo(x+38,cy-r);ctx.arc(x+38,cy,r,-Math.PI/2,Math.PI/2);ctx.lineTo(bx,cy+r);ctx.closePath()}
 else{const nose=x+62;ctx.moveTo(bx,cy-r);ctx.quadraticCurveTo(x+40,cy-r,nose,cy);ctx.quadraticCurveTo(x+40,cy+r,bx,cy+r);ctx.quadraticCurveTo(bx+10,cy,bx,cy-r);ctx.closePath()}
 ctx.fill();ctx.stroke();
 if(t==='XOR'||t==='XNOR'){ctx.beginPath();ctx.moveTo(bx-6,cy-r);ctx.quadraticCurveTo(bx+4,cy,bx-6,cy+r);ctx.stroke()}
 let tip=x+62;if(t==='AND'||t==='NAND')tip=x+38+r;
 if(neg){ctx.beginPath();ctx.arc(tip+5,cy,5,0,7);ctx.fill();ctx.stroke();tip+=10}
 ctx.beginPath();ctx.moveTo(tip,cy);ctx.lineTo(x+80,cy);ctx.stroke();
}
/* Pin labels sit ABOVE the wire axis so incoming/outgoing wires never run through text */
function drawPin(ctx,n,g,th,val,live){
 const d=n.props.dir||'E',isIn=n.type==='INPUT';
 const cx=n.x+g.w/2,cy=n.y+g.h/2;
 ctx.save();ctx.translate(cx,cy);
 ctx.rotate({E:0,S:Math.PI/2,W:Math.PI,N:-Math.PI/2}[d]);
 ctx.lineWidth=1.5;ctx.strokeStyle=th.stroke;
 const hot=live&&isIn&&(val>0);
 ctx.fillStyle=hot?(th===THEMES.classic?'#e9fbe9':'rgba(61,220,132,.25)'):th.fill;
 ctx.beginPath();
 ctx.moveTo(-35,-8);ctx.lineTo(19,-8);ctx.lineTo(35,0);ctx.lineTo(19,8);ctx.lineTo(-35,8);ctx.closePath();
 ctx.fill();ctx.stroke();
 const sig=n.props.sig||'node';
 if(sig!=='node'){ctx.beginPath();ctx.moveTo(-30,-8);ctx.lineTo(-22,8);ctx.stroke()}
 ctx.textBaseline='alphabetic';
 ctx.fillStyle=th.label;ctx.font='600 12px "Space Grotesk",Arial';ctx.textAlign='left';
 ctx.fillText(n.props.name||'pin',-35,-13);
 ctx.font='600 10px "Space Grotesk",Arial';ctx.textAlign='left';
 ctx.fillText(isIn?'INPUT':'OUTPUT',-35,21);
 ctx.fillStyle=th.port;ctx.font='500 9px "IBM Plex Mono",monospace';ctx.textAlign='right';
 ctx.fillText(sig==='node'?(isIn?'VCC':''):sig==='bus'?('['+((n.props.width||8)-1)+':0]'):'conduit',35,21);
 ctx.restore();
}
function drawRectBlock(ctx,n,g,th){
 const t=n.type,x=n.x,y=n.y,w=g.w,h=g.h;
 ctx.lineWidth=1.6;ctx.strokeStyle=g.missing?'#ff5470':th.stroke;ctx.fillStyle=th.fill;
 if(g.missing)ctx.setLineDash([5,4]);
 if(t==='MUX'||t==='DMUX'){
  ctx.beginPath();
  if(t==='MUX'){ctx.moveTo(x+12,y);ctx.lineTo(x+58,y+12);ctx.lineTo(x+58,y+h-12);ctx.lineTo(x+12,y+h)}
  else{ctx.moveTo(x+12,y+12);ctx.lineTo(x+58,y);ctx.lineTo(x+58,y+h);ctx.lineTo(x+12,y+h-12)}
  ctx.closePath();ctx.fill();ctx.stroke();
 }else{ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h)}
 ctx.setLineDash([]);
 ctx.font='500 10px "IBM Plex Mono",monospace';ctx.textBaseline='middle';
 for(const p of g.ports){
  ctx.strokeStyle=th.stroke;ctx.beginPath();
  if(p.dir==='W'||p.dir==='E'){
   const edgeX=p.dir==='W'?x+12:x+(t==='MUX'||t==='DMUX'?58:w);
   ctx.moveTo(p.x,p.y);ctx.lineTo(edgeX,p.y);ctx.stroke();
   if(p.sig&&p.sig!=='node'){ctx.beginPath();ctx.moveTo(edgeX-(p.dir==='W'?6:-2),p.y-5);ctx.lineTo(edgeX-(p.dir==='W'?-2:6),p.y+5);ctx.stroke()}
   ctx.fillStyle=th.port;ctx.textAlign=p.dir==='W'?'left':'right';
   let lbl=p.name+(p.sig==='bus'?'['+(p.width-1)+':0]':p.sig==='conduit'?'{}':'');
   if(FF_TYPES.includes(t)&&p.name==='CLK'){ctx.beginPath();ctx.moveTo(x+12,p.y-5);ctx.lineTo(x+19,p.y);ctx.lineTo(x+12,p.y+5);ctx.stroke();lbl=''}
   if(lbl)ctx.fillText(lbl,p.dir==='W'?x+16+(FF_TYPES.includes(t)&&p.name==='CLK'?6:0):x+(t==='MUX'||t==='DMUX'?54:w-5),p.y);
   if(FF_TYPES.includes(t)&&p.name==='QN'){ctx.beginPath();ctx.arc(x+w-4,p.y,3.5,0,7);ctx.fillStyle=th.fill;ctx.fill();ctx.stroke()}
  }else{
   const edgeY=p.dir==='N'?y:y+h;
   ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,edgeY);ctx.stroke();
   if(FF_TYPES.includes(t)&&(p.name==='PRN'||p.name==='CLRN')){
    ctx.beginPath();ctx.arc(p.x,p.dir==='N'?y-4:y+h+4,4,0,7);ctx.fillStyle=th.fill;ctx.fill();ctx.stroke();
    ctx.fillStyle=th.port;ctx.textAlign='center';ctx.fillText(p.name,p.x+(p.name==='PRN'?24:26),p.dir==='N'?y+8:y+h-8);
   }else{ctx.fillStyle=th.port;ctx.textAlign='center';ctx.fillText(p.name,p.x,p.dir==='S'?y+h-9:y+9)}
  }
 }
 ctx.fillStyle=th.label;ctx.font='600 12px "Space Grotesk",Arial';ctx.textAlign='left';ctx.textBaseline='alphabetic';
 ctx.fillText(typeLabel(n),x,y-6);
 if(n.label)ctx.fillText(n.label,x,y+h+15);
 if(g.missing){ctx.fillStyle='#ff5470';ctx.font='600 10px "IBM Plex Mono"';ctx.fillText('missing module',x+8,y+h/2)}
}
function drawConst(ctx,n,g,th){
 const x=n.x+16,y=n.y;
 ctx.strokeStyle=th.stroke;ctx.lineWidth=1.6;
 ctx.beginPath();ctx.moveTo(x,y+34);ctx.lineTo(x,y+16);ctx.stroke();
 if(n.type==='VCC'){ctx.beginPath();ctx.moveTo(x-10,y+16);ctx.lineTo(x+10,y+16);ctx.stroke();ctx.beginPath();ctx.moveTo(x-6,y+10);ctx.lineTo(x+6,y+10);ctx.stroke()}
 else for(let i=0;i<3;i++){const w=12-i*4;ctx.beginPath();ctx.moveTo(x-w,y+16+i*5);ctx.lineTo(x+w,y+16+i*5);ctx.stroke()}
 ctx.fillStyle=th.label;ctx.font='600 10px "Space Grotesk",Arial';ctx.textAlign='center';
 ctx.fillText(n.type,x,n.type==='VCC'?y+5:y+46);
}
function drawNode(ctx,n,th,opts){
 const g=nodeGeom(n);
 const now=performance.now();let alpha=1,scale=1;
 const born=UI.born[n.id];
 if(born&&!REDUCED){const t=(now-born)/380;if(t<1){alpha=Math.max(0,t);scale=.9+.1*(1-Math.pow(1-t,3))}else delete UI.born[n.id]}
 ctx.save();
 if(alpha<1){ctx.globalAlpha=alpha;ctx.translate(n.x+g.w/2,n.y+g.h/2);ctx.scale(scale,scale);ctx.translate(-(n.x+g.w/2),-(n.y+g.h/2))}
 const t=n.type;
 let val;
 if(opts.frame&&opts.nl){const op=g.ports.find(p=>p.kind==='out');if(op)val=netVal(opts.nl,opts.frame,key(n.id,op.name))}
 if(t==='INPUT'||t==='OUTPUT')drawPin(ctx,n,g,th,val,opts.live);
 else if(t==='VCC'||t==='GND')drawConst(ctx,n,g,th);
 else if(GATE_TYPES.includes(t)||t==='NOT'||t==='BUF'||t==='TRI'){
  drawGateBody(ctx,n,g,th);
  ctx.fillStyle=th.label;ctx.font='600 11px "Space Grotesk",Arial';ctx.textAlign='left';
  ctx.fillText(typeLabel(n),n.x+12,n.y-6);
  if(n.label)ctx.fillText(n.label,n.x+12,n.y+g.h+14);
 }
 else drawRectBlock(ctx,n,g,th);
 if(!opts.mini){
  for(const p of g.ports){
   const connected=opts.connected&&opts.connected.has(key(n.id,p.name));
   const wide=p.sig&&p.sig!=='node';
   ctx.beginPath();ctx.arc(p.x,p.y,connected?(wide?3.2:2.4):(wide?3.8:3),0,7);
   if(connected){ctx.fillStyle=th.wire;ctx.fill()}else{ctx.strokeStyle=th.port;ctx.lineWidth=1.2;ctx.stroke()}
   if(opts.hoverPort&&opts.hoverPort.n===n.id&&opts.hoverPort.p===p.name){
    ctx.beginPath();ctx.arc(p.x,p.y,8,0,7);ctx.strokeStyle=opts.hoverPort.ok===false?'#ff5470':'#3ddc84';ctx.lineWidth=2;ctx.stroke();
   }

  }
 }
 ctx.restore();
 return g;
}
function wireStyle(w,th,frame,nl){
 const sig=w.sig||'node';
 let col=th.wire,lw=sig==='node'?1.6:3.2,dash=null,glow=false;
 if(frame){
  const val=netVal(nl,frame,key(w.a.n,w.a.p));
  const hot=sig==='node'?val===1:(val>0);
  if(hot){col=th.hi;glow=true;lw+=.4}
  else if(val===0||val===undefined)col=th.lo;
  else if(val===2){col='#f5a623';dash=[5,4]}
  else if(val===3){col='#ff5470';dash=[3,3]}
 }
 return{sig,col,lw,dash,glow};
}
function strokePts(ctx,pts){ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);ctx.stroke()}
function drawSch(){
 const wrap=$('#canvasWrap');
 const W=wrap.clientWidth,H=wrap.clientHeight;if(W<2||H<2)return;
 const dpr=Math.min(devicePixelRatio||1,2);
 if(schC.width!==Math.round(W*dpr)||schC.height!==Math.round(H*dpr)){schC.width=Math.round(W*dpr);schC.height=Math.round(H*dpr)}
 const th=THEMES[UI.theme],v=UI.view,ctx=schCtx;
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.fillStyle=th.paper;ctx.fillRect(0,0,W,H);
 if(UI.grid){
  const step=10*v.k;
  if(step>4){
   ctx.fillStyle=th.dot;
   const ox=((v.x%step)+step)%step,oy=((v.y%step)+step)%step,r=v.k>1.4?1.4:1;
   for(let x=ox;x<W;x+=step)for(let y=oy;y<H;y+=step)ctx.fillRect(x-r/2,y-r/2,r,r);
  }
 }
 ctx.setTransform(dpr*v.k,0,0,dpr*v.k,dpr*v.x,dpr*v.y);
 const f=activeFile();
 const doc=f&&f.type==='sch'?f.doc:null;
 $('#schHint').classList.toggle('hidden',!!(doc&&doc.nodes.length));
 if(!doc)return;
 const frame=UI.live&&UI.sim&&UI.sim.file===f.id?frameAtCursor():null;
 const nl=frame?UI.sim.nl:null;
 const connected=new Set();
 for(const w of doc.wires){connected.add(key(w.a.n,w.a.p));connected.add(key(w.b.n,w.b.p))}
 for(const d of doc.drafts||[]){
  const [a,b]=draftPoints(doc,d);
  ctx.strokeStyle=UI.selWire===d.id?th.sel:th.wire;ctx.lineWidth=d.bus?3.2:1.6;
  strokePts(ctx,[a,{x:b.x,y:a.y},b]);
  for(const p of [a,b])if(!p.kind)ctx.strokeRect(p.x-3,p.y-3,6,6);
 }
 for(const w of doc.wires){
  const pts=wirePoints(doc,w);if(!pts)continue;
  const st=wireStyle(w,th,frame,nl);
  if(UI.selWire===w.id){st.col=th.sel;st.lw+=.8}
  else if(UI.hoverWire===w.id)st.lw+=.8;
  ctx.strokeStyle=st.col;ctx.lineWidth=st.lw;ctx.lineJoin='round';ctx.lineCap='round';
  if(st.glow){ctx.shadowColor=st.col;ctx.shadowBlur=5}
  ctx.setLineDash(st.dash||[]);
  strokePts(ctx,pts);
  ctx.shadowBlur=0;
  if(st.sig==='conduit'){ctx.strokeStyle=th.paper;ctx.lineWidth=Math.max(.8,st.lw-2.2);strokePts(ctx,pts)}
  if(st.glow&&!REDUCED&&UI.live){
   ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1;ctx.setLineDash([5,11]);ctx.lineDashOffset=-UI.flowT*26;
   strokePts(ctx,pts);ctx.lineDashOffset=0;
  }
  ctx.setLineDash([]);
  if(st.sig!=='node'&&pts.length>2){
   const a=pts[1],b=pts[2],mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
   const lbl=st.sig==='bus'?'['+((w.width||8)-1)+':0]':'{}';
   ctx.font='600 9px "IBM Plex Mono",monospace';
   const tw=ctx.measureText(lbl).width+6;
   ctx.fillStyle=th.paper;ctx.fillRect(mx-tw/2,my-16,tw,12);
   ctx.fillStyle=st.col;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(lbl,mx,my-10);
  }
 }
 for(const d of junctions(doc)){ctx.beginPath();ctx.arc(d.x,d.y,d.sig&&d.sig!=='node'?5:4,0,7);ctx.fillStyle=th.wire;ctx.fill()}
 const opts={frame,nl,live:UI.live&&!!frame,connected,hoverPort:UI.hoverPort,mini:false};
 for(const n of doc.nodes){
  drawNode(ctx,n,th,opts);
  const g=nodeGeom(n);
  if(UI.sel.has(n.id)){ctx.strokeStyle=th.sel;ctx.lineWidth=1.2;ctx.setLineDash([4,3]);ctx.strokeRect(n.x-7,n.y-22,g.w+14,g.h+34);ctx.setLineDash([])}
  else if(UI.hoverNode===n.id&&!UI.gesture){ctx.strokeStyle=th.sel;ctx.globalAlpha=.4;ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.strokeRect(n.x-7,n.y-22,g.w+14,g.h+34);ctx.setLineDash([]);ctx.globalAlpha=1}
 }
 if(UI.wiring){
  const n=nodeById(doc,UI.wiring.n),p=UI.wiring.point||n&&portOf(n,UI.wiring.p);
  if(p){
   const cur=UI.wiring.cur;
   const d2=p.kind==='out'?(cur.x>=p.x?'W':'E'):(cur.x>=p.x?'E':'W');
   const pts=routeWire(p,p.dir,cur,d2,null);
   ctx.strokeStyle=th.sel;ctx.lineWidth=p.sig!=='node'?3.2:1.8;ctx.setLineDash([6,4]);
   strokePts(ctx,pts);ctx.setLineDash([]);
   ctx.beginPath();ctx.arc(cur.x,cur.y,3.5,0,7);ctx.fillStyle=th.sel;ctx.fill();
  }
 }
 if(UI.placing&&UI.placing.cur){
  const ghost={id:'__ghost',type:UI.placing.type,x:snap(UI.placing.cur.x-30),y:snap(UI.placing.cur.y-16),props:UI.placing.props,label:''};
  if(ghost.type==='INPUT'||ghost.type==='OUTPUT')ghost.props=Object.assign({},ghost.props,{name:'pin'});
  ctx.globalAlpha=.6;
  const g=drawNode(ctx,ghost,th,{mini:true});
  ctx.globalAlpha=1;
  ctx.strokeStyle=th.sel;ctx.lineWidth=1.2;ctx.setLineDash([4,3]);ctx.strokeRect(ghost.x-7,ghost.y-22,g.w+14,g.h+34);ctx.setLineDash([]);
 }
 if(UI.rubber){
  const r=UI.rubber;
  const x=Math.min(r.x0,r.x1),y=Math.min(r.y0,r.y1),w=Math.abs(r.x1-r.x0),h=Math.abs(r.y1-r.y0);
  ctx.fillStyle='rgba(31,182,182,.08)';ctx.fillRect(x,y,w,h);
  ctx.strokeStyle=th.sel;ctx.lineWidth=1.2;ctx.setLineDash([5,3]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([]);
 }
}
function needAnim(){
 if(REDUCED)return false;
 if(Object.keys(UI.born).length)return true;
 if(UI.live&&UI.sim){const f=activeFile();
  if(f&&UI.sim.file===f.id){const fr=frameAtCursor();if(fr)for(const v of fr.values())if(v===1)return true}}
 return false;
}
function worldFromScreen(sx,sy){const v=UI.view;return{x:(sx-v.x)/v.k,y:(sy-v.y)/v.k}}
function screenRect(){return schC.getBoundingClientRect()}
function zoomAt(sx,sy,factor){
 const v=UI.view,w=worldFromScreen(sx,sy);
 const k=clamp(v.k*factor,.2,3);
 v.k=k;v.x=sx-w.x*k;v.y=sy-w.y*k;
 UI.canvasDirty=true;updateStatus();
}
function docBBox(doc){
 if(!doc.nodes.length&&!doc.drafts?.length)return null;
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const n of doc.nodes){const g=nodeGeom(n);x0=Math.min(x0,n.x-80);y0=Math.min(y0,n.y-30);x1=Math.max(x1,n.x+g.w+40);y1=Math.max(y1,n.y+g.h+26)}
 for(const d of doc.drafts||[])for(const {x,y} of draftPoints(doc,d)){
  x0=Math.min(x0,x-10);y0=Math.min(y0,y-10);x1=Math.max(x1,x+10);y1=Math.max(y1,y+10);
 }
 return{x:x0,y:y0,w:x1-x0,h:y1-y0};
}
function fitView(){
 const f=activeFile();if(!f||f.type!=='sch')return;
 const wrap=$('#canvasWrap'),W=wrap.clientWidth,H=wrap.clientHeight;
 const bb=docBBox(f.doc);
 if(!bb){UI.view={x:60,y:60,k:1};UI.canvasDirty=true;return}
 const k=clamp(Math.min((W-60)/bb.w,(H-60)/bb.h),.2,1.5);
 UI.view={k,x:(W-bb.w*k)/2-bb.x*k,y:(H-bb.h*k)/2-bb.y*k};
 UI.canvasDirty=true;updateStatus();
}
function hitPort(doc,wx,wy){
 const r=9/UI.view.k;
 for(let i=doc.nodes.length-1;i>=0;i--){
  const n=doc.nodes[i],g=nodeGeom(n);
  if(wx<n.x-r-20||wx>n.x+g.w+r+20||wy<n.y-r-20||wy>n.y+g.h+r+20)continue;
  for(const p of g.ports){const dx=wx-p.x,dy=wy-p.y;if(dx*dx+dy*dy<=r*r)return{n:n.id,p:p.name,kind:p.kind,x:p.x,y:p.y,node:n,sig:p.sig}}
 }
 return null;
}
function hitNode(doc,wx,wy){
 for(let i=doc.nodes.length-1;i>=0;i--){
  const n=doc.nodes[i],g=nodeGeom(n);
  let x0=n.x,y0=n.y-20,x1=n.x+g.w,y1=n.y+g.h+14;
  if(n.type==='INPUT'||n.type==='OUTPUT'){const d=n.props.dir||'E';if(d==='E')x0-=10;if(d==='W')x1+=10}
  if(wx>=x0&&wx<=x1&&wy>=y0&&wy<=y1)return n;
 }
 return null;
}
function distSeg(px,py,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy;
 if(!l2)return Math.hypot(px-a.x,py-a.y);
 let t=clamp(((px-a.x)*dx+(py-a.y)*dy)/l2,0,1);
 return Math.hypot(px-(a.x+t*dx),py-(a.y+t*dy));
}
function hitWire(doc,wx,wy){
 const r=6/UI.view.k;
 for(let i=doc.wires.length-1;i>=0;i--){
  const w=doc.wires[i],pts=wirePoints(doc,w);if(!pts)continue;
  for(let j=0;j<pts.length-1;j++)if(distSeg(wx,wy,pts[j],pts[j+1])<=r)return{w,seg:j,pts};
 }
 return null;
}
const pointers=new Map();
function canvasPos(e){const r=screenRect();return{sx:e.clientX-r.left,sy:e.clientY-r.top}}
function draftPoints(doc,d){
 return d.ends.map(e=>{const n=e.n&&nodeById(doc,e.n);return n&&portOf(n,e.p)||e});
}
function finishDraft(w,hp){
 const f=activeFile(),doc=f.doc,start=UI.wiring;
 const end=hp?{n:hp.n,p:hp.p,x:hp.x,y:hp.y}:{x:snap(w.x),y:snap(w.y)};
 const first=start.n?{n:start.n,p:start.p,x:start.origin.x,y:start.origin.y}:{x:start.point.x,y:start.point.y};
 const d=start.draft;
 const ends=d?[...d.ends]:[first,end];
 if(d)ends[start.index]=end;
 pushUndo(f);
 if(ends.every(e=>e.n)){
  if(!connect(f,...ends)){UI.undo[f.id].pop();UI.wiring=null;UI.canvasDirty=true;return}
  doc.drafts=(doc.drafts||[]).filter(x=>x!==d);
 }else if(d)d.ends=ends;
 else (doc.drafts??=[]).push({id:uid('loose'),ends,bus:start.point?.sig==='bus'||start.origin?.sig==='bus'||hp?.sig==='bus'});
 UI.wiring=null;UI.selWire=null;changed();
}
function startDraft(w,d,index){
 const point=d?draftPoints(activeFile().doc,d)[1-index]:{x:snap(w.x),y:snap(w.y)};
 UI.wiring={point:{dir:'E',kind:'out',sig:d?.bus?'bus':'node',...point},cur:w,origin:w,draft:d,index};
 UI.gesture={type:'wire'};UI.canvasDirty=true;
}
schC.addEventListener('pointerdown',e=>{
 
 const f=activeFile();if(!f||f.type!=='sch')return;
 schC.setPointerCapture(e.pointerId);
 const{sx,sy}=canvasPos(e),w=worldFromScreen(sx,sy);
 pointers.set(e.pointerId,{sx,sy});
 if(pointers.size===2){
  const pts=[...pointers.values()];
  UI.pinch={d:Math.hypot(pts[0].sx-pts[1].sx,pts[0].sy-pts[1].sy),k:UI.view.k,cx:(pts[0].sx+pts[1].sx)/2,cy:(pts[0].sy+pts[1].sy)/2,vx:UI.view.x,vy:UI.view.y};
  UI.gesture=null;UI.wiring=null;UI.rubber=null;return;
 }
 closeCtx();
 if(e.button===1||UI.space||UI.tool==='pan'){UI.gesture={type:'pan',sx,sy,vx:UI.view.x,vy:UI.view.y};schC.style.cursor='grabbing';return}
 if(e.button===2)return;
 if(UI.placing){placeAt(w,e.shiftKey);return}
 const doc=f.doc,hp=hitPort(doc,w.x,w.y);
 if(UI.wiring&&!hp){
  const line=hitWire(doc,w.x,w.y)?.w;
  if(line&&UI.wiring.kind==='in'){finishWire(line.a);return}
  finishDraft(w);return
 }
 if(!hp){
  for(const d of doc.drafts||[]){
   const pts=draftPoints(doc,d),i=pts.findIndex(p=>!p.kind&&Math.hypot(w.x-p.x,w.y-p.y)<9/UI.view.k);
   if(i>=0){startDraft(w,d,i);return}
   const [u,v]=pts,c={x:v.x,y:u.y};
   if(Math.min(distSeg(w.x,w.y,u,c),distSeg(w.x,w.y,c,v))<6/UI.view.k){
    UI.sel.clear();UI.selWire=d.id;UI.canvasDirty=true;renderInspector();return;
   }
  }
  if(UI.tool==='wire'){
   const hw=hitWire(doc,w.x,w.y);
   if(hw){
    const src=hw.w.a,p=portOf(nodeById(doc,src.n),src.p);
    UI.wiring={...src,origin:p,cur:w,kind:'out'};UI.gesture={type:'wire'};return;
   }
   startDraft(w);return;
  }
 }
 if(hp){
  if(UI.wiring){finishWire(hp);return}
  UI.wiring={n:hp.n,p:hp.p,kind:hp.kind,origin:hp,cur:w};
  UI.gesture={type:'wire'};UI.canvasDirty=true;return;
 }
 if(UI.wiring){UI.wiring=null;UI.canvasDirty=true}
 const hn=hitNode(doc,w.x,w.y);
 if(hn){
  if(e.shiftKey){UI.sel.has(hn.id)?UI.sel.delete(hn.id):UI.sel.add(hn.id)}
  else if(!UI.sel.has(hn.id)){UI.sel.clear();UI.sel.add(hn.id)}
  UI.selWire=null;
  const orig=[...UI.sel].map(id=>{const n=nodeById(doc,id);return{id,x:n.x,y:n.y}});
  pushUndo(f);
  UI.gesture={type:'node',start:w,orig,moved:false};
  renderInspector();updateStatus();UI.canvasDirty=true;return;
 }
 const hw=hitWire(doc,w.x,w.y);
 if(hw){
  UI.sel.clear();UI.selWire=hw.w.id;pushUndo(f);
  UI.gesture={type:'wireDrag',wire:hw.w,seg:hw.seg,pts:hw.pts,start:w,moved:false};
  renderInspector();UI.canvasDirty=true;return;
 }
 UI.sel.clear();UI.selWire=null;
 UI.gesture={type:'rubber',start:w};
 UI.rubber={x0:w.x,y0:w.y,x1:w.x,y1:w.y};
 renderInspector();UI.canvasDirty=true;
});
schC.addEventListener('pointermove',e=>{
 const f=activeFile();
 const{sx,sy}=canvasPos(e),w=worldFromScreen(sx,sy);
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,{sx,sy});
 if(UI.pinch&&pointers.size===2){
  const pts=[...pointers.values()];
  const d=Math.hypot(pts[0].sx-pts[1].sx,pts[0].sy-pts[1].sy);
  const k=clamp(UI.pinch.k*d/Math.max(20,UI.pinch.d),.2,3);
  const cx=(pts[0].sx+pts[1].sx)/2,cy=(pts[0].sy+pts[1].sy)/2;
  const wx=(UI.pinch.cx-UI.pinch.vx)/UI.pinch.k,wy=(UI.pinch.cy-UI.pinch.vy)/UI.pinch.k;
  UI.view={k,x:cx-wx*k,y:cy-wy*k};UI.canvasDirty=true;updateStatus();return;
 }
 $('#stCoords').textContent=Math.round(w.x)+', '+Math.round(w.y);
 if(UI.placing){UI.placing.cur=w;UI.canvasDirty=true}
 if(UI.wiring)UI.wiring.cur=w;
 const g=UI.gesture;
 if(!g){
  if(f&&f.type==='sch'){
   const doc=f.doc,hp=hitPort(doc,w.x,w.y);
   UI.hoverPort=hp?{n:hp.n,p:hp.p}:null;
   const hn=hp?null:hitNode(doc,w.x,w.y);
   UI.hoverNode=hn?hn.id:null;
   const hw=hp||hn?null:hitWire(doc,w.x,w.y);
   UI.hoverWire=hw?hw.w.id:null;
   schC.style.cursor=UI.space||UI.tool==='pan'?'grab':hp?'crosshair':hn?'move':hw?'pointer':UI.placing?'copy':'default';
   UI.canvasDirty=true;
  }
  return;
 }
 if(g.type==='pan'){UI.view.x=g.vx+(sx-g.sx);UI.view.y=g.vy+(sy-g.sy);UI.canvasDirty=true}
 else if(g.type==='node'){
  const dx=w.x-g.start.x,dy=w.y-g.start.y;
  if(Math.abs(dx)+Math.abs(dy)>2)g.moved=true;
  const sdx=snap(dx),sdy=snap(dy),doc=activeFile().doc;
  for(const o of g.orig){const n=nodeById(doc,o.id);if(n){n.x=o.x+sdx;n.y=o.y+sdy}}
  UI.canvasDirty=true;
 }
 else if(g.type==='rubber'){UI.rubber.x1=w.x;UI.rubber.y1=w.y;UI.canvasDirty=true}
 else if(g.type==='wire')UI.canvasDirty=true;
 else if(g.type==='wireDrag'){
  const a=g.pts[g.seg],b=g.pts[g.seg+1];
  if(a&&b&&a.x===b.x){for(const line of f.doc.wires)if(line.a.n===g.wire.a.n&&line.a.p===g.wire.a.p)line.mx=snap(w.x);g.moved=true;UI.canvasDirty=true}
  else if(a&&b&&a.y===b.y)g.moved=true;
 }
});
schC.addEventListener('pointerup',e=>{
 pointers.delete(e.pointerId);
 if(pointers.size<2)UI.pinch=null;
 const f=activeFile(),g=UI.gesture;
 const{sx,sy}=canvasPos(e),w=worldFromScreen(sx,sy);
 if(e.button===2){
  if(UI.placing){cancelPlace();return}
  if(UI.wiring){UI.wiring=null;UI.canvasDirty=true;return}
  openCanvasCtx(e,w);return;
 }
 UI.gesture=null;schC.style.cursor='default';
 if(!f||f.type!=='sch')return;
 const doc=f.doc;
 if(g&&g.type==='wire'&&UI.wiring){
  const hp=hitPort(doc,w.x,w.y);
  if(hp&&(hp.n!==UI.wiring.n||hp.p!==UI.wiring.p))finishWire(hp);else if(!hp&&Math.hypot(w.x-UI.wiring.origin.x,w.y-UI.wiring.origin.y)>10/UI.view.k){
   const line=hitWire(doc,w.x,w.y)?.w;
   if(line&&UI.wiring.kind==='in')finishWire(line.a);else finishDraft(w);
  }else UI.canvasDirty=true;
 }
 else if(g&&g.type==='rubber'&&UI.rubber){
  const r=UI.rubber;
  const x0=Math.min(r.x0,r.x1),y0=Math.min(r.y0,r.y1),x1=Math.max(r.x0,r.x1),y1=Math.max(r.y0,r.y1);
  if(x1-x0>4||y1-y0>4){
   for(const n of doc.nodes){const gg=nodeGeom(n);if(n.x<x1&&n.x+gg.w>x0&&n.y-20<y1&&n.y+gg.h>y0)UI.sel.add(n.id)}
   
  }
  UI.rubber=null;renderInspector();UI.canvasDirty=true;updateStatus();
 }
 else if(g&&g.type==='node'){
  if(!g.moved){
   const id=[...UI.sel][0],n=id&&nodeById(doc,id);
   if(UI.live&&n&&n.type==='INPUT'&&UI.sim&&UI.sim.file===f.id)toggleInputAtCursor(f,n.props.name);
   UI.undo[f.id]&&UI.undo[f.id].pop();
  }else changed();
 }
 else if(g&&g.type==='wireDrag'){
  if(!g.moved)UI.undo[f.id]&&UI.undo[f.id].pop();else{changed();}
 }
});
schC.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);UI.pinch=null;UI.gesture=null;UI.rubber=null});
schC.addEventListener('dblclick',e=>{
 const f=activeFile();if(!f||f.type!=='sch')return;
 const{sx,sy}=canvasPos(e),w=worldFromScreen(sx,sy);
 const hn=hitNode(f.doc,w.x,w.y);
 if(hn&&hn.type==='MODULE'&&hn.props.file){openTab(hn.props.file);return}
 if(hn&&(hn.type==='INPUT'||hn.type==='OUTPUT')){renderInspector();const el=$('#insName');if(el){el.focus();el.select()}}
});
schC.addEventListener('wheel',e=>{
 e.preventDefault();
 if(e.ctrlKey||e.metaKey){const{sx,sy}=canvasPos(e);zoomAt(sx,sy,Math.pow(1.0015,-e.deltaY))}
 else{UI.view.x-=e.shiftKey?e.deltaY:e.deltaX;UI.view.y-=e.shiftKey?0:e.deltaY;UI.canvasDirty=true}
},{passive:false});
schC.addEventListener('contextmenu',e=>e.preventDefault());
function finishWire(hp){
 if(UI.wiring.point){finishDraft(hp,hp);return}
 const f=activeFile();pushUndo(f);
 const ok=connect(f,{n:UI.wiring.n,p:UI.wiring.p},{n:hp.n,p:hp.p});
 if(!ok)UI.undo[f.id].pop();
 UI.wiring=null;UI.hoverPort=null;UI.canvasDirty=true;
 if(ok)changed();
}
function toggleInputAtCursor(f,name){
 const w=wavesOf(f),i=clamp(Math.round(UI.cursor/w.step),0,samples(f)-1);
 const a=ensureStim(f,name);pushUndo(f);
 const info=pinInfo(f,name);
 const nv=info.sig==='node'?(a[i]?0:1):((a[i]||0)+1)% (2**Math.min(info.width,53));
 let j=i;const old=a[i];while(j<a.length&&a[j]===old){a[j]=nv;j++}
 delete w.patterns[name];
 changed();drawWave();
}
function placeAt(w,keep){
 const f=activeFile();if(!f||f.type!=='sch'){toast('Open a schematic tab to place elements','warn');cancelPlace();return}
 const pl=UI.placing;
 if(pl.type==='MODULE'&&!canPlaceModule(pl.props.file,f.id)){toast('Recursive instantiation is not allowed','error');cancelPlace();return}
 pushUndo(f);
 const n=addNode(f,pl.type,w.x-30,w.y-16,pl.props);
 UI.sel.clear();UI.selWire=null;UI.sel.add(n.id);
 
 if(!keep)cancelPlace();
 changed();renderInspector();
}
function cancelPlace(){UI.placing=null;UI.canvasDirty=true;renderPalette();updateStatus()}
function armPlace(type,props){
 const f=activeFile();
 UI.tool='select';renderSchToolbar();
 if(type==='MODULE'&&f&&f.type==='sch'&&props.file===f.id){toast('A module cannot contain itself','warn');return}
 UI.placing={type,props:Object.assign(defaultProps(type),props||{}),cur:null};
 UI.wiring=null;renderPalette();updateStatus();
}
function deleteSelection(){
 const f=activeFile();if(!f||f.type!=='sch')return;
 if(UI.selWire){pushUndo(f);f.doc.drafts=(f.doc.drafts||[]).filter(d=>d.id!==UI.selWire);f.doc.wires=f.doc.wires.filter(w=>w.id!==UI.selWire);UI.selWire=null;changed();return}
 if(!UI.sel.size)return;
 pushUndo(f);removeNodes(f,[...UI.sel]);UI.sel.clear();changed();renderInspector();
}
function duplicateSelection(){
 const f=activeFile();if(!f||f.type!=='sch'||!UI.sel.size)return;
 pushUndo(f);
 const map={},news=[];
 for(const id of UI.sel){
  const n=nodeById(f.doc,id);if(!n)continue;
  const c=deepCopy(n);c.id=uid('n');c.x+=30;c.y+=30;
  if(n.type==='INPUT'||n.type==='OUTPUT')c.props.name=nextPinName(f.doc,'pin_name');else c.label=nextInstLabel(f.doc);
  f.doc.nodes.push(c);map[id]=c.id;news.push(c.id);UI.born[c.id]=performance.now();
 }
 for(const w of[...f.doc.wires])if(map[w.a.n]&&map[w.b.n])f.doc.wires.push({id:uid('w'),a:{n:map[w.a.n],p:w.a.p},b:{n:map[w.b.n],p:w.b.p},mx:w.mx,sig:w.sig,width:w.width});
 UI.sel=new Set(news);changed();renderInspector();
}
function cutSelection(){
 if(activeFile()?.type!=='sch')return;
 if(UI.selWire){
  const doc=activeFile().doc,w=doc.wires.find(x=>x.id===UI.selWire);
  const draft=doc.drafts?.find(x=>x.id===UI.selWire);if(!draft&&!w)return;
  const pts=w?wirePoints(doc,w):draftPoints(doc,draft);
  UI.clip={ends:[pts[0],pts.at(-1)].map(p=>({x:p.x+40,y:p.y+40})),bus:draft?.bus||w?.sig==='bus'};
  deleteSelection();return;
 }
 if(!UI.sel.size)return;
 copySelection();deleteSelection();
}
function copySelection(){
 const f=activeFile();if(!f||f.type!=='sch'||!UI.sel.size)return;
 UI.clip={nodes:[...UI.sel].map(id=>deepCopy(nodeById(f.doc,id))).filter(Boolean),wires:f.doc.wires.filter(w=>UI.sel.has(w.a.n)&&UI.sel.has(w.b.n)).map(deepCopy)};
 toast(UI.clip.nodes.length+' element(s) copied','ok');
}
function pasteClip(){
 const f=activeFile();if(!f||f.type!=='sch'||!UI.clip)return;
 if(UI.clip.ends){
  pushUndo(f);const d={...deepCopy(UI.clip),id:uid('loose')};
  (f.doc.drafts??=[]).push(d);UI.sel.clear();UI.selWire=d.id;changed();return;
 }
 if(!UI.clip.nodes.length)return;
 pushUndo(f);
 const map={},news=[];
 for(const n of UI.clip.nodes){
  if(n.type==='MODULE'&&(!fileById(n.props.file)||!canPlaceModule(n.props.file,f.id))){toast('Skipped instance (cycle/missing)','warn');continue}
  const c=deepCopy(n);c.id=uid('n');c.x+=40;c.y+=40;
  if(n.type==='INPUT'||n.type==='OUTPUT')c.props.name=nextPinName(f.doc,'pin_name');else c.label=nextInstLabel(f.doc);
  f.doc.nodes.push(c);map[n.id]=c.id;news.push(c.id);UI.born[c.id]=performance.now();
 }
 for(const w of UI.clip.wires)if(map[w.a.n]&&map[w.b.n])f.doc.wires.push({id:uid('w'),a:{n:map[w.a.n],p:w.a.p},b:{n:map[w.b.n],p:w.b.p},sig:w.sig,width:w.width});
 UI.sel=new Set(news);changed();renderInspector();
}
function flipSelection(){
 const f=activeFile();if(!f||f.type!=='sch'||!UI.sel.size)return;
 pushUndo(f);
 for(const id of UI.sel){
  const n=nodeById(f.doc,id);if(!n)continue;
  if(n.type==='INPUT'||n.type==='OUTPUT')n.props.dir={E:'W',W:'E',S:'S',N:'N'}[n.props.dir||'E'];
  else{toast('Flip applies to input/output pins','info');break}
 }
 changed();
}
function alignSelection(mode){
 const f=activeFile();if(!f||f.type!=='sch'||UI.sel.size<2)return;
 pushUndo(f);
 const ns=[...UI.sel].map(id=>nodeById(f.doc,id)).filter(Boolean),gs=ns.map(n=>nodeGeom(n));
 if(mode==='left'){const x=Math.min(...ns.map(n=>n.x));ns.forEach(n=>n.x=x)}
 if(mode==='top'){const y=Math.min(...ns.map(n=>n.y));ns.forEach(n=>n.y=y)}
 if(mode==='right'){const x=Math.max(...ns.map((n,i)=>n.x+gs[i].w));ns.forEach((n,i)=>n.x=snap(x-gs[i].w))}
 if(mode==='bottom'){const y=Math.max(...ns.map((n,i)=>n.y+gs[i].h));ns.forEach((n,i)=>n.y=snap(y-gs[i].h))}
 if(mode==='disth'){ns.sort((a,b)=>a.x-b.x);const x0=ns[0].x,x1=ns[ns.length-1].x;ns.forEach((n,i)=>n.x=snap(x0+(x1-x0)*i/(ns.length-1)))}
 if(mode==='distv'){ns.sort((a,b)=>a.y-b.y);const y0=ns[0].y,y1=ns[ns.length-1].y;ns.forEach((n,i)=>n.y=snap(y0+(y1-y0)*i/(ns.length-1)))}
 changed();
}
