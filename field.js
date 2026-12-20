const Q=s=>document.querySelector(s), A=s=>[...document.querySelectorAll(s)];
const map=Q('#terrain-canvas'), panel=Q('#model'), data=window.TERRAIN;const ctx=map.getContext('2d');
let mode='3d',angle=-.71,zoom=1.09,tilt=.88,selected=-1,frame=0,stack=[],focusLayer='route';
const sat=new Image();let hasSat=false;sat.onload=()=>{hasSat=true;repaint()};sat.onerror=()=>repaint();sat.src='./satellite.jpg';
const min=data?Math.min(...data.e):0,max=data?Math.max(...data.e):0;
function tab(key){focusLayer=key;A('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===key));A('.route-unit').forEach(x=>x.hidden=key!=='route');A('.board').forEach(x=>x.hidden=key!=='species');Q('#species-find').hidden=key!=='species';Q('#model').hidden=key!=='route';if(key==='route')draw();if(key==='species')Q('#species-find').scrollIntoView({block:'start',behavior:'instant'});}
A('[data-tab]').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.tab)));
Q('#species-search').addEventListener('input',(ev)=>{const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');let q=norm(ev.target.value).trim(), hits=0;A('.spec').forEach(x=>{x.hidden=!norm(x.textContent).includes(q);if(!x.hidden)hits++});A('.board').forEach(b=>b.classList.toggle('no-results',!!q&&!b.querySelector('.spec:not([hidden])')));Q('#hits').textContent=hits+' fichas / entries';});
function canvasSize(){let box=map.getBoundingClientRect(),w=box.width,h=box.height,d=Math.min(2,window.devicePixelRatio||1);if(!w||!h)return null;if(map.width!==Math.round(w*d)||map.height!==Math.round(h*d)){map.width=Math.round(w*d);map.height=Math.round(h*d);}ctx.setTransform(d,0,0,d,0,0);return[w,h];}
function draw(){
 if(!data||panel.hidden)return;
 const wh=canvasSize();if(!wh)return;
 const [w,h]=wh, m=data.m,n=data.n,ratio=data.ratio,scale=Math.min(w*.84,h/Math.max(1,ratio)*.96)*zoom;
 const rot=mode==='2d'?0:angle,incl=mode==='2d'?0:tilt,zf=mode==='2d'?0:1.55;
 const sin=Math.sin(rot),cos=Math.cos(rot),f=Math.cos(incl),elev=Math.sin(incl);
 function proj(x,y,z){const nx=x*cos-y*sin,ny=x*sin+y*cos;const k=mode==='3d'?1/(1+ny*.52):1;return [w*.5+nx*scale*k,h*.49-(ny*scale*f+(z-(min+max)/2)*zf*scale/data.meters*elev)*k,-ny];}
 const palette=['#2b5341','#38644d','#477457','#577a58','#677f60','#848b6d','#9f9e82'];
 const grd=ctx.createLinearGradient(0,0,0,h);grd.addColorStop(0,'#172e26');grd.addColorStop(1,'#263d34');ctx.fillStyle=grd;ctx.fillRect(0,0,w,h);
 const p=data.e.map((z,i)=>proj((i%n)/(n-1)-.5,(Math.floor(i/n)/(m-1)-.5)*ratio,z));
 const cells=[];
 const step=mode==='2d'?2:drag?3:2;
 for(let j=0;j<m-1;j+=step)for(let i=0;i<n-1;i+=step){
  const ii=Math.min(n-1,i+step),jj=Math.min(m-1,j+step);
  const a=j*n+i,b=j*n+ii,c=jj*n+i,d=jj*n+ii;
  cells.push({a,b,c,d,i,j,ii,jj,z:(p[a][2]+p[d][2])/2});
 }
 cells.sort((a,b)=>a.z-b.z);
 function shape(a,b,c,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fill();}
 function texture(P,Q,R,X,Y,sw,sh,flip){
  let a,b,c,d,e,f;
  if(flip){a=(P[0]-Q[0])/sw;b=(P[1]-Q[1])/sw;c=(R[0]-P[0])/sh;d=(R[1]-P[1])/sh;e=Q[0];f=Q[1];}
  else{a=(Q[0]-P[0])/sw;b=(Q[1]-P[1])/sw;c=(P[0]-R[0])/sh;d=(P[1]-R[1])/sh;e=R[0];f=R[1];}
  const mx=(P[0]+Q[0]+R[0])/3,my=(P[1]+Q[1]+R[1])/3;
  ctx.save();ctx.beginPath();
  for(const [x,y] of [P,Q,R]){const k=.6/(Math.hypot(x-mx,y-my)||1);ctx.lineTo(x+(x-mx)*k,y+(y-my)*k);}
  ctx.closePath();ctx.clip();ctx.transform(a,b,c,d,e,f);ctx.drawImage(sat,X,Y,sw,sh,-.32,-.32,sw+.64,sh+.64);ctx.restore();
 }
 for(const {a,b,c,d,i,j,ii,jj} of cells){
  const z=(data.e[a]+data.e[d])/2;const k=Math.max(0,Math.min(6,Math.floor(7*(z-min)/(max-min+1))));
  if(!hasSat){shape(p[a],p[b],p[c],palette[k]);shape(p[b],p[d],p[c],palette[k]);continue;}
  const X=i/(n-1)*(sat.width-1), Y=(1-jj/(m-1))*(sat.height-1),sw=(ii-i)/(n-1)*(sat.width-1),sh=(jj-j)/(m-1)*(sat.height-1);
  texture(p[a],p[b],p[c],X,Y,sw,sh,false);
  texture(p[d],p[c],p[b],X,Y,sw,sh,true);
  if(mode==='3d'){
   const east=(data.e[b]+data.e[d]-data.e[a]-data.e[c])*.5,north=(data.e[c]+data.e[d]-data.e[a]-data.e[b])*.5;
   const light=Math.min(.24,Math.max(-.17,(north-east)*.008));
   if(Math.abs(light)>.025){const col=light>0?'rgba(13,25,24,'+light+')':'rgba(255,239,208,'+(-light)+')';shape(p[a],p[b],p[c],col);shape(p[b],p[d],p[c],col);}
  }
 }
 const trace=(col,l)=>{ctx.strokeStyle=col;ctx.lineWidth=l;ctx.lineJoin='round';ctx.lineCap='round';for(const line of data.lines){ctx.beginPath();for(const [x,y,z] of line){const pt=proj(x,y,z+4);ctx.lineTo(pt[0],pt[1]);}ctx.stroke();}};
 trace('#13251f',7.3);trace('#b8fbd1',3.9);
 stack=data.spots.map(([x,y,z],i)=>{const [a,b]=proj(x,y,z+7);ctx.beginPath();ctx.fillStyle=i===selected?'#e5bba3':'#fff2dc';ctx.arc(a,b,13,0,Math.PI*2);ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#183025';ctx.stroke();ctx.fillStyle='#15251f';ctx.font='800 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i+1,a,b);return[a,b];});
 ctx.fillStyle='#fff5df';ctx.font='700 12px system-ui';ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.fillText(mode==='2d'?(hasSat?'N ↑ · SATÉLITE / SATELLITE':'N ↑ · PLANO / FLAT'):(hasSat?'SATÉLITE / SATELLITE 3D':'RELIEVE / TERRAIN 3D'),15,21);
 Q('#model-mode').textContent=mode==='2d'?(hasSat?'2D · satélite, norte arriba / satellite, north up':'2D · norte arriba / north up'):(hasSat?'Satélite 3D · relieve 1.55× / Satellite 3D · relief 1.55×':'3D · relieve 1.55× / relief 1.55×');
}
function repaint(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;draw();});}
function setMode(m){mode=m;A('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m));Q('#turning').hidden=m==='2d';repaint();}
function setSpot(i){selected=i;const li=A('.spots li')[i];const b=li?.querySelector('b')?.textContent||'';const detail=li?.cloneNode(true);detail?.querySelector('b')?.remove();const t=Q('#terrain-spot');t.replaceChildren();const strong=document.createElement('strong');strong.textContent=(i+1)+'. '+b;t.append(strong,document.createElement('br'));if(detail)t.append(...detail.childNodes);repaint();}
A('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
A('[data-way]').forEach(b=>b.addEventListener('click',()=>setSpot(Number(b.dataset.way))));
Q('#closer').onclick=()=>{zoom=Math.min(2.05,zoom*1.20);repaint();};
Q('#farther').onclick=()=>{zoom=Math.max(.73,zoom/1.20);repaint();};
Q('#model-reset').onclick=()=>{angle=-.71;tilt=.88;zoom=1.09;Q('#turning').value=-41;repaint();};
Q('#turning').oninput=(ev)=>{angle=ev.target.value*Math.PI/180;repaint();};
let drag=null;
map.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,id:e.pointerId};map.setPointerCapture(e.pointerId);});
map.addEventListener('pointermove',e=>{if(!drag||mode!=='3d')return;angle+=(e.clientX-drag.lastX)*.011;tilt=Math.min(1.16,Math.max(.32,tilt+(e.clientY-drag.lastY)*.005));drag.lastX=e.clientX;drag.lastY=e.clientY;Q('#turning').value=(((angle*180/Math.PI+180)%360+360)%360)-180;repaint();});
map.addEventListener('pointercancel',()=>{drag=null;repaint();});
map.addEventListener('pointerup',e=>{if(!drag)return;if(Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<8){const box=map.getBoundingClientRect();let i=stack.findIndex(([x,y])=>Math.hypot(x-e.clientX+box.left,y-e.clientY+box.top)<17);if(i>=0)setSpot(i);}drag=null;repaint();});
if(data){new ResizeObserver(repaint).observe(map);draw();}else{panel.classList.add('no-terrain');}
Q('#open-alltrails').addEventListener('click',e=>{
 if(!navigator.onLine){Q('#trail-status').textContent='Necesitás conexión para AllTrails. / AllTrails requires internet.';return;}
 const frame=document.createElement('iframe');
 frame.src='https://www.alltrails.com/es/widget/trail/costa-rica/guanacaste/fumarolic-lagoon-and-water-pots-loop?u=m&sh=qd4vnr';
 frame.title='Mapa de referencia de Las Pailas en AllTrails / AllTrails reference map';
 frame.referrerPolicy='no-referrer';frame.loading='lazy';frame.allowFullscreen=true;Q('#trail-frame').replaceChildren(frame);
 Q('#trail-status').textContent='Vista en línea de un tercero. / Third-party online view.';e.target.hidden=true;
});
async function offline(){
 const label=Q('#offline-status');if(!('serviceWorker' in navigator)){label.textContent='Sin caché en este navegador. Guardá los PDF. / Offline cache unavailable. Save the PDFs.';return;}
 try{
   await navigator.serviceWorker.register('./worker.js',{scope:'./'});
   const reg=await navigator.serviceWorker.ready;
   const channel=new MessageChannel();
   channel.port1.onmessage=e=>{label.textContent=e.data.ok?'Mapa y fichas guardados. Probá el ícono en modo avión. / Map and entries cached. Test the icon in airplane mode.':'No se pudo guardar todo. Usá los PDF sin señal. / Save the PDFs for offline use.'};
   reg.active.postMessage({type:'ready'},[channel.port2]);
 }catch(e){label.textContent='No se pudo guardar. / Could not save offline.';}
}
offline();
