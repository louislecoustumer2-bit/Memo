/* Géographis : la carte du monde des articles de Wikipedis.
   Données : donnees.js (window.geoData, fichier généré), fond.json (monde) et fond-fin.json (contours précis, chargés en zoomant).
   Adresses : #hist-mao (un article), #pays-CHN (un pays). Les articles s'ouvrent dans la page Wikipedis, par-dessus la carte. */
(()=>{
'use strict';
const G=window.geoData,$=s=>document.querySelector(s),cv=$('#map'),ctx=cv.getContext('2d');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const fmt=n=>Number(n).toLocaleString('fr-FR');
const calm=matchMedia('(prefers-reduced-motion:reduce)');

/* ----- Sortes d'articles : une couleur et un signe chacune ----- */
const KIND={
  person:{un:'Personne',n:'Personnes',c:'#2563B8',ou:'Lieu de naissance',d:'M12 12.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zM4 20.5c0-4 3.6-6.6 8-6.6s8 2.6 8 6.6z'},
  date:{un:'Date',n:'Dates',c:'#C4302B',ou:'Lieu',d:'M5 3h2.2v1.2C12 1.8 14 6.4 20 4.2v9.6c-6 2.2-8-2.4-12.8 0V21H5z'},
  invention:{un:'Invention',n:'Inventions',c:'#C77700',ou:'Lieu',d:'M12 2.5a6.7 6.7 0 0 0-3.8 12.2c.7.6 1 1.3 1 2.3h5.6c0-1 .3-1.7 1-2.3A6.7 6.7 0 0 0 12 2.5zM9.2 18.3h5.6v1.4c0 1-1.2 1.9-2.8 1.9s-2.8-.9-2.8-1.9z'},
  animal:{un:'Animal',n:'Animaux',c:'#2F8436',ou:'Où il vit, ou d’où il vient',d:'M12 11c3 0 6 3.2 6 6.2 0 2-1.5 3-3.2 3-1.1 0-1.8-.5-2.8-.5s-1.7.5-2.8.5C7.5 20.2 6 19.2 6 17.2 6 14.2 9 11 12 11zM5 8.2a1.9 2.5 0 1 1 0 5 1.9 2.5 0 0 1 0-5zM19 8.2a1.9 2.5 0 1 1 0 5 1.9 2.5 0 0 1 0-5zM9 3.3a1.9 2.7 0 1 1 0 5.4 1.9 2.7 0 0 1 0-5.4zM15 3.3a1.9 2.7 0 1 1 0 5.4 1.9 2.7 0 0 1 0-5.4z'},
  plante:{un:'Plante',n:'Plantes',c:'#8A7D00',ou:'Où elle pousse',d:'M20.5 3.5C11 3 4.5 7 4.5 13.5c0 1.6.4 3 1.1 4.1L3 20.3l1.6 1.4 2.6-2.8c1.1.6 2.4 1 3.8 1C17.500 19.900 21 13.500 20.500 3.500zM16.500 8c-3 2-6 4.900-8.200 8.300l-1.300-1.200C9.300 11.900 12.700 9.300 16.500 8z'},
  lieu:{un:'Lieu',n:'Lieux',c:'#0E8C99',ou:'Où il se trouve',d:'M2 20L9 7l4 7.2L15.4 10 22 20zM17.6 3.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z'},
  plat:{un:'Cuisine',n:'Cuisine',c:'#D1495B',ou:'Berceau',d:'M6 2.500h1.300v6h1v-6h1.400v6h1v-6H12v7.200c0 1.500-.9 2.500-2.100 2.900V21.500H8.100V12.600C6.900 12.200 6 11.200 6 9.700zM17.800 2.500v19h-1.900v-7h-2.100V8c0-3 1.600-5.200 4-5.500z'},
  livre:{un:'Livre',n:'Livres',c:'#7A4B2A',ou:'Lieu',d:'M11.2 6C9 4.4 6 4 3 4.4v13.8c3-.4 6 0 8.2 1.6zM12.8 6C15 4.4 18 4 21 4.4v13.8c-3-.4-6 0-8.2 1.6z'},
  tableau:{un:'Tableau',n:'Tableaux',c:'#8A3FA6',ou:'Lieu',d:'M3 4h18v16H3zM5.5 6.5v11h13v-11zM7 16l3.5-5 2.5 3 1.8-2L17.5 16z'},
  film:{un:'Film',n:'Films',c:'#2E3A44',ou:'Lieu',d:'M3 5h18v14H3zM5 7v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zM17 7v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zM10 8.8v6.4l5-3.2z'}
};
const ORDER=Object.keys(KIND).filter(k=>G.articles.some(a=>a[1]===k)),ICON={};
for(const k of ORDER)ICON[k]=new Path2D(KIND[k].d);
const svg=k=>'<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+KIND[k].d+'"/></svg>';
const dot=k=>'<span class="dot" style="--c:'+KIND[k].c+'">'+svg(k)+'</span>';

/* ----- Projection (Mercator) : le monde fait U unités de côté ----- */
const U=4096,TILE=256,rad=Math.PI/180,MAXLAT=84.5;
const px=lon=>(lon+180)/360*U;
const py=lat=>{const s=Math.sin(Math.max(-MAXLAT,Math.min(MAXLAT,lat))*rad);return (.5-Math.log((1+s)/(1-s))/(4*Math.PI))*U};
const items=G.articles.map(a=>({id:a[0],k:a[1],t:a[2],s:a[3],n:a[6],c:a[7]?a[7].split(' '):[],im:a[8],x:px(a[5]),y:py(a[4])}));
const byId=new Map(items.map(i=>[i.id,i]));
const byCountry=new Map();for(const i of items)for(const c of i.c){if(!byCountry.has(c))byCountry.set(c,[]);byCountry.get(c).push(i)}
const cities=G.villes.map(v=>({n:v[0],x:px(v[1]),y:py(v[2]),z:v[3],cap:v[4]}));

/* ----- Fond de carte ----- */
function decode(t){const [sx,sy]=t.tr.scale,[tx,ty]=t.tr.translate;return t.arcs.map(a=>{let x=0,y=0;return a.map(p=>{x+=p[0];y+=p[1];return [x*sx+tx,y*sy+ty]})})}
function shapes(t){
  const arcs=decode(t),pts=arcs.map(a=>a.map(p=>[px(p[0]),py(p[1])]));
  const list=t.g.map(g=>{const path=new Path2D(),polys=g.t?g.a:[g.a],parts=[];
    for(const poly of polys){const b=[1e9,1e9,-1e9,-1e9];
      for(const ring of poly){let first=true;for(const i of ring){const a=i<0?pts[~i].slice().reverse():pts[i];for(let j=first?0:1;j<a.length;j++){const p=a[j];if(first){path.moveTo(p[0],p[1]);first=false}else path.lineTo(p[0],p[1]);if(p[0]<b[0])b[0]=p[0];if(p[1]<b[1])b[1]=p[1];if(p[0]>b[2])b[2]=p[0];if(p[1]>b[3])b[3]=p[1]}}path.closePath()}
      parts.push(b)}
    const area=b=>(b[2]-b[0])*(b[3]-b[1]),main=parts.reduce((m,b)=>area(b)>area(m)?b:m,parts[0]);
    const box=parts.reduce((m,b)=>[Math.min(m[0],b[0]),Math.min(m[1],b[1]),Math.max(m[2],b[2]),Math.max(m[3],b[3])],parts[0].slice());
    return {id:g.p,path,box,main}});
  /* Frontières : chaque trait une seule fois, rangé par case, sans le bord de la carte (180°). */
  const cells=new Map(),E=U-.01;
  arcs.forEach((a,i)=>{const p=pts[i];let k='',c=null,pen=false;
    for(let j=1;j<p.length;j++){const u=p[j-1],v=p[j];if((u[0]<.01&&v[0]<.01)||(u[0]>E&&v[0]>E)||(a[j][1]<-84&&a[j-1][1]<-84)){pen=false;continue}
      const q=(u[0]>>8)+','+(u[1]>>8);if(q!==k||!c){k=q;c=cells.get(q);if(!c)cells.set(q,c={path:new Path2D(),box:[1e9,1e9,-1e9,-1e9]});pen=false}
      if(!pen){c.path.moveTo(u[0],u[1]);pen=true}c.path.lineTo(v[0],v[1]);
      for(const w of [u,v]){const b=c.box;if(w[0]<b[0])b[0]=w[0];if(w[1]<b[1])b[1]=w[1];if(w[0]>b[2])b[2]=w[0];if(w[1]>b[3])b[3]=w[1]}}});
  return {list,cells:[...cells.values()],by:new Map(list.map(l=>[l.id,l]))}}
let base=null,fine=null,lakes=null,fineAsked=false;
async function load(u){const r=await fetch(u);if(!r.ok)throw new Error(u);return r.json()}
function wantFine(){if(fineAsked)return;fineAsked=true;
  load('fond-fin.json').then(j=>{fine=shapes(j.pays);draw()}).catch(()=>{setTimeout(()=>{fineAsked=false},20000)})}

/* ----- Caméra ----- */
let W=0,H=0,dpr=1,dirty=false;
const cam={x:px(12),y:py(38),z:2};
const S=(z=cam.z)=>TILE*Math.pow(2,z)/U;          // pixels par unité
const MAXZ=12,minZ=()=>Math.max(0,Math.log2(route?W/TILE*.5:Math.max(W/TILE*.98,Math.min(H,900)/TILE*.62)));
function clamp(){cam.z=Math.max(minZ(),Math.min(MAXZ,cam.z));cam.x=((cam.x%U)+U)%U;
  /* Trajet affiché : la carte peut monter plus haut, au-dessus du panneau. */
  if(route){cam.y=Math.max(0,Math.min(U*1.25,cam.y));return}
  const h=H/2/S(),pad=h*.55;cam.y=2*(h-pad)>=U?U/2:Math.max(h-pad,Math.min(U-h+pad,cam.y))}
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(3,devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);clamp();draw()}
const toScreen=(x,y)=>[(x-cam.x)*S()+W/2,(y-cam.y)*S()+H/2];
const toWorld=(sx,sy)=>[(sx-W/2)/S()+cam.x,(sy-H/2)/S()+cam.y];
function zoomAt(sx,sy,z){const a=toWorld(sx,sy);cam.z=Math.max(minZ(),Math.min(MAXZ,z));const b=toWorld(sx,sy);cam.x+=a[0]-b[0];cam.y+=a[1]-b[1];clamp();draw()}
let anim=0;
function fly(x,y,z,ms=650){cancelAnimationFrame(anim);z=Math.max(minZ(),Math.min(MAXZ,z));
  let dx=x-cam.x;if(dx>U/2)dx-=U;if(dx<-U/2)dx+=U;
  const f={...cam},t0=performance.now();if(calm.matches)ms=0;
  const far=Math.hypot(dx,y-f.y)*S(Math.min(z,f.z))/Math.max(W,H),dip=ms&&far>1.2?Math.min(2.5,Math.log2(far)+.6):0;
  if(dip)ms=1000;
  const step=()=>{const k=ms?Math.min(1,(performance.now()-t0)/ms):1,e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    cam.z=f.z+(z-f.z)*e-dip*Math.sin(Math.PI*e);
    /* Le déplacement suit le zoom, pour ne pas filer trop vite de près. */
    const p=Math.abs(z-f.z)>.01&&!dip?(Math.pow(2,f.z-cam.z)-1)/(Math.pow(2,f.z-z)-1):e;
    cam.x=f.x+dx*p;cam.y=f.y+(y-f.y)*p;clamp();draw();if(k<1)anim=requestAnimationFrame(step)};
  step()}
/* Place libre à l'écran, une fois retirés la barre et le panneau. */
function room(){const p=$('#panel'),r={l:20,t:$('.top').getBoundingClientRect().bottom+6,r:W-20,b:H-24};
  if(!p.hidden){const b=p.getBoundingClientRect();if(b.width>W*.8)r.b=H-sheetH()-14;else r.l=b.right+14}
  if(r.b-r.t<90)r.b=r.t+90;return r}
function fit(b,max=8){const r=room(),w=Math.max(b[2]-b[0],.01),h=Math.max(b[3]-b[1],.01);
  const z=Math.min(max,Math.log2(Math.min((r.r-r.l-40)/w,(r.b-r.t-40)/h)*U/TILE)),zz=Math.max(minZ(),z),s=S(zz);
  fly((b[0]+b[2])/2-((r.l+r.r)/2-W/2)/s,(b[1]+b[3])/2-((r.t+r.b)/2-H/2)/s,zz)}

/* ----- Points : regroupés quand ils se touchent ----- */
const on=new Set(ORDER);
let cache=new Map();
function clusters(){const zi=Math.round(cam.z*2)/2;if(cache.has(zi))return cache.get(zi);
  const s=S(zi),R=(W<700?44:48)/s,cell=new Map(),list=items.filter(i=>on.has(i.k)),key=(a,b)=>a*100003+b;
  for(const i of list){const k=key(Math.floor(i.x/R),Math.floor(i.y/R));let c=cell.get(k);if(!c)cell.set(k,c=[]);c.push(i)}
  const used=new Set(),out=[];
  for(const i of list){if(used.has(i))continue;const gx=Math.floor(i.x/R),gy=Math.floor(i.y/R),m=[];
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const j of cell.get(key(gx+a,gy+b))||[])if(!used.has(j)&&(j.x-i.x)**2+(j.y-i.y)**2<=R*R){m.push(j);used.add(j)}
    let x=0,y=0;for(const j of m){x+=j.x;y+=j.y}
    out.push({x:x/m.length,y:y/m.length,m})}
  for(const c of out)if(c.m.length>1){c.k={};for(const j of c.m)c.k[j.k]=(c.k[j.k]||0)+1;c.r=c.m.length<10?15:c.m.length<100?19:24}else c.r=12;
  /* Deux groupes qui se chevauchent encore n'en font qu'un. */
  out.sort((a,b)=>b.m.length-a.m.length);
  const keep=[];for(const c of out){const h=keep.find(k=>Math.hypot(k.x-c.x,k.y-c.y)*s<k.r+c.r-2);
    if(!h){keep.push(c);continue}
    const n=h.m.length+c.m.length;h.x=(h.x*h.m.length+c.x*c.m.length)/n;h.y=(h.y*h.m.length+c.y*c.m.length)/n;h.m=h.m.concat(c.m);h.k={};for(const j of h.m)h.k[j.k]=(h.k[j.k]||0)+1;h.r=n<10?15:n<100?19:24}
  if(cache.size>12)cache.clear();cache.set(zi,keep);return keep}

/* ----- Dessin ----- */
let sel=null,pick=null;      // pays choisi, article choisi
let shown=[];                // points dessinés à l'écran : {sx,sy,c}
function draw(){if(dirty)return;dirty=true;requestAnimationFrame(paint)}
const seen=(b,v)=>b[2]>=v[0]&&b[0]<=v[2]&&b[3]>=v[1]&&b[1]<=v[3];
function paint(){dirty=false;if(!base)return;
  const s=S(),k=dpr*s;if(cam.z>=4)wantFine();
  const L=cam.z>=4&&fine?fine:base;
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#CFE2E6';ctx.fillRect(0,0,cv.width,cv.height);
  const hw=W/2/s,hh=H/2/s,from=Math.floor((cam.x-hw)/U),to=Math.floor((cam.x+hw)/U);
  for(let n=from;n<=to;n++){
    const v=[cam.x-hw-n*U,cam.y-hh,cam.x+hw-n*U,cam.y+hh];
    ctx.setTransform(k,0,0,k,(W/2-(cam.x-n*U)*s)*dpr,(H/2-cam.y*s)*dpr);
    for(const c of L.list)if(seen(c.box,v)){ctx.fillStyle=c.id===sel?'#FFE9A8':byCountry.has(c.id)?'#FBF6EA':'#EEEDE6';ctx.fill(c.path,'evenodd')}
    if(pick&&G.zones[pick.id]){ctx.save();const land=new Path2D();for(const c of L.list)if(seen(c.box,v))land.addPath(c.path);
      const zp=new Path2D();for(const z of G.zones[pick.id]){z.forEach((p,i)=>i?zp.lineTo(px(p[0]),py(p[1])):zp.moveTo(px(p[0]),py(p[1])));zp.closePath()}
      if(!G.mer.includes(pick.id))ctx.clip(land,'evenodd');ctx.fillStyle='#2F84364D';ctx.fill(zp);ctx.lineWidth=1.5/s;ctx.strokeStyle='#2F8436';ctx.stroke(zp);ctx.restore()}
    if(cam.z>2.6){ctx.fillStyle='#CFE2E6';for(const c of lakes.list)if(seen(c.box,v))ctx.fill(c.path,'evenodd')}
    ctx.lineJoin='round';ctx.lineWidth=(cam.z<3?.7:1)/s;ctx.strokeStyle='#A9B7B4';
    for(const c of L.cells)if(seen(c.box,v))ctx.stroke(c.path);
    const c=sel&&L.by.get(sel);if(c&&seen(c.box,v)){ctx.lineWidth=2.2/s;ctx.strokeStyle='#0E6A74';ctx.stroke(c.path)}
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  /* Points visibles */
  shown=[];const cl=clusters();
  for(let n=from;n<=to;n++)for(const c of cl){const sx=(c.x+n*U-cam.x)*s+W/2,sy=(c.y-cam.y)*s+H/2;if(sx>-30&&sx<W+30&&sy>-30&&sy<H+30)shown.push({sx,sy,c})}
  const rt=route?layRoute(s):null;
  labels(from,to,s,rt?rt.boxes:[]);
  if(rt)ctx.globalAlpha=.28;
  for(const p of shown)p.c.m.length>1?ring(p.sx,p.sy,p.c):point(p.sx,p.sy,p.c.m[0]);
  ctx.globalAlpha=1;
  if(rt)drawRoute(rt);
  else if(pick)for(let n=from;n<=to;n++){const sx=(pick.x+n*U-cam.x)*s+W/2,sy=(pick.y-cam.y)*s+H/2;pin(sx,sy,pick)}
}
function glyph(k,x,y,z,c){ctx.save();ctx.translate(x-z/2,y-z/2);ctx.scale(z/24,z/24);ctx.fillStyle=c;ctx.fill(ICON[k],'evenodd');ctx.restore()}
function disc(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=c;ctx.fill()}
function point(x,y,i){ctx.shadowColor='#16292d59';ctx.shadowBlur=4;ctx.shadowOffsetY=1;disc(x,y,12.5,'#fff');ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;disc(x,y,11,KIND[i.k].c);glyph(i.k,x,y,13.5,'#fff')}
function ring(x,y,c){const r=c.r;ctx.shadowColor='#16292d59';ctx.shadowBlur=5;ctx.shadowOffsetY=1;disc(x,y,r+1,'#fff');ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  let a=-Math.PI/2;for(const k of ORDER)if(c.k[k]){const b=a+c.k[k]/c.m.length*Math.PI*2;ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,a,b);ctx.closePath();ctx.fillStyle=KIND[k].c;ctx.fill();a=b}
  disc(x,y,r-4.5,'#fff');ctx.fillStyle='#16292D';ctx.font='700 '+(r<17?12:r<22?13:14)+'px system-ui,-apple-system,"Segoe UI",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.m.length,x,y+.5)}
function pin(x,y,i){ctx.save();ctx.shadowColor='#16292d73';ctx.shadowBlur=8;ctx.shadowOffsetY=2;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-6,y-12,x-18,y-18,x-18,y-31);ctx.arc(x,y-31,18,Math.PI,0);ctx.bezierCurveTo(x+18,y-18,x+6,y-12,x,y);ctx.fillStyle=KIND[i.k].c;ctx.fill();ctx.restore();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();glyph(i.k,x,y-31,21,'#fff')}
/* Noms des pays et des villes : seulement là où il y a la place. */
const wide=new Map();
function text(t,x,y,font,fill,boxes,dy=0,left=false){const key=font+t;let w=wide.get(key);ctx.font=font;if(w==null)wide.set(key,w=ctx.measureText(t).width);
  const h=+/(\d+(\.\d+)?)px/.exec(font)[1],x0=left?x:x-w/2,b=[x0-3,y+dy-h*.6,x0+w+3,y+dy+h*.6];
  if(b[2]<0||b[0]>W||b[3]<0||b[1]>H)return false;
  for(const o of boxes)if(b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1])return false;
  boxes.push(b);ctx.textAlign='left';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#FBF6EAE6';ctx.strokeText(t,x0,y+dy);ctx.fillStyle=fill;ctx.fillText(t,x0,y+dy);return true}
let names=null;
function labels(from,to,s,taken){const boxes=taken.concat(route?[]:shown.map(p=>[p.sx-p.c.r,p.sy-p.c.r,p.sx+p.c.r,p.sy+p.c.r]));
  if(!names)names=base.list.filter(c=>G.pays[c.id]).map(c=>{const p=G.pays[c.id];return {n:p[0],x:px(p[1]),y:py(p[2]),w:c.main[2]-c.main[0],h:c.main[3]-c.main[1]}}).sort((a,b)=>b.w*b.h-a.w*a.h);
  const sans='px system-ui,-apple-system,"Segoe UI",sans-serif';
  for(let n=from;n<=to;n++){
    if(cam.z<8)for(const c of names){const w=c.w*s;if(w<34)continue;const f=w>420?16:w>170?14:12;if(c.n.length*f*.5>w*1.15)continue;
      const x=(c.x+n*U-cam.x)*s+W/2,y=(c.y-cam.y)*s+H/2;if(x<-200||x>W+200||y<-40||y>H+40)continue;
      const font='650 '+f+sans;for(const d of [0,24,-24,40,-40])if(Math.abs(d)<c.h*s*.45+1&&text(c.n,x,y,font,'#40565A',boxes,d))break}
    if(cam.z>=4.2)for(const v of cities){if(v.z>cam.z-1.1)break;if(route&&route.p.some(q=>q.n===v.n))continue;const x=(v.x+n*U-cam.x)*s+W/2,y=(v.y-cam.y)*s+H/2;if(x<-60||x>W+60||y<0||y>H)continue;
      const free=!boxes.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]);
      if(text(v.n,free?x+7:x,y,(v.cap?'650 13':'500 12.5')+sans,'#5E6F72',boxes,free?0:32,free)&&free){disc(x,y,v.cap?3.2:2.4,'#fff');disc(x,y,v.cap?2.4:1.7,'#5E6F72')}}
  }}

/* ----- Trajet d'une vie : des flèches de la naissance à chaque étape, dans l'ordre ----- */
let route=null,stops=[];      // trajet affiché, étapes dessinées à l'écran : {sx,sy,r,i}
const RC='#1D3F87',yr=y=>!y?'':y<0?-y+' av. J.-C.':String(y);
/* La longitude avance d'une étape à l'autre par le chemin le plus court, quitte à passer la ligne des 180°. */
function makeRoute(i){const t=G.trajets[i.id];if(!t)return null;let x=i.x;
  const p=[{x,y:i.y,n:i.n}];for(const a of t){let u=px(a[2]);while(u-x>U/2)u-=U;while(u-x<-U/2)u+=U;x=u;p.push({x,y:py(a[1]),n:a[0],a:a[3],w:a[4]})}
  return {p,t0:performance.now()+(calm.matches?-1e6:750),ms:Math.max(200,Math.min(480,3200/t.length))}}
function routeBox(){const b=[1e9,1e9,-1e9,-1e9];for(const q of route.p){b[0]=Math.min(b[0],q.x);b[1]=Math.min(b[1],q.y);b[2]=Math.max(b[2],q.x);b[3]=Math.max(b[3],q.y)}return b}
const RF='650 12.5px system-ui,-apple-system,"Segoe UI",sans-serif';
/* Arrondie vers le haut quand on va vers l'est, vers le bas au retour : l'aller et le retour restent distincts. */
function curve(a,b){const dx=b.sx-a.sx,dy=b.sy-a.sy,d=Math.hypot(dx,dy),bow=Math.min(.2*d,90),mx=(a.sx+b.sx)/2+dy/d*bow,my=(a.sy+b.sy)/2-dx/d*bow;
  return {d,q:t=>[(1-t)*(1-t)*a.sx+2*t*(1-t)*mx+t*t*b.sx,(1-t)*(1-t)*a.sy+2*t*(1-t)*my+t*t*b.sy]}}
/* Place les étapes à l'écran : celles qui se touchent partagent une pastille, et chaque nom prend un côté libre. */
function layRoute(s){const out=[],boxes=[];ctx.font=RF;
  for(const e of [panel,$('.zoom')])if(!e.hidden){const b=e.getBoundingClientRect();boxes.push([b.left,b.top,b.right,b.bottom])}
  /* Quand le monde se répète à l'écran, le trajet n'est dessiné qu'une fois. */
  const rb=routeBox(),n=Math.round((cam.x-(rb[0]+rb[2])/2)/U);{const g=[],at=[];
    route.p.forEach((q,i)=>{const sx=(q.x+n*U-cam.x)*s+W/2,sy=(q.y-cam.y)*s+H/2;let c=g.find(c=>Math.hypot(c.sx-sx,c.sy-sy)<21);if(!c)g.push(c={sx,sy,l:[],n:q.n});c.l.push(i);at.push(c)});
    for(const c of g){const k=c.l.filter(i=>i);c.home=c.l[0]===0;c.t=k.length>3?k[0]+'…'+k[k.length-1]:k.join(' · ');
      c.w=k.length?Math.max(22,ctx.measureText(c.t).width+13):0;c.py=c.home?c.sy+15:c.sy;
      if(c.home)boxes.push([c.sx-20,c.sy-51,c.sx+20,c.sy+2]);if(c.w)boxes.push([c.sx-c.w/2,c.py-11,c.sx+c.w/2,c.py+11])}
    /* Un nom évite d'abord les flèches, puis se contente d'éviter les autres noms. */
    const way=[];for(let i=1;i<at.length;i++)if(at[i]!==at[i-1]){const v=curve(at[i-1],at[i]),m=Math.min(60,Math.ceil(v.d/9));for(let j=1;j<m;j++)way.push(v.q(j/m))}
    for(const c of g){const w=ctx.measureText(c.n).width,r=Math.max(c.w/2,c.home?6:0)+5,y=c.py,ok=[];
      for(const [x0,y0] of [[c.sx+r,y],[c.sx-r-w,y],[c.sx-w/2,y+21],[c.sx-w/2,c.home?c.sy-60:y-21]]){const b=[x0-2,y0-8,x0+w+2,y0+8];
        if(b[0]<2||b[2]>W-2||boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))continue;
        ok.push({b,x0,y0,n:way.filter(p=>p[0]>b[0]&&p[0]<b[2]&&p[1]>b[1]&&p[1]<b[3]).length})}
      const best=ok.sort((a,b)=>a.n-b.n)[0];if(best){boxes.push(best.b);c.lx=best.x0;c.ly=best.y0}}
    out.push({g,at})}
  return {out,boxes}}
function drawRoute(rt){const now=(performance.now()-route.t0)/route.ms,last=route.p.length-1;stops=[];ctx.lineCap=ctx.lineJoin='round';
  for(const {g,at} of rt.out){
    for(let i=1;i<=last;i++){const a=at[i-1],b=at[i],f=Math.max(0,Math.min(1,now-i+1));if(a===b||!f)continue;
      const {d,q}=curve(a,b),end=b.home?(b.w?13:5):Math.max(13,b.w/2+2),tb=1-Math.min(.45,end/d);
      const N=26,T=tb*f,pt=[];for(let j=0;j<=N;j++)pt.push(q(T*j/N));
      const e=pt[N],h=pt[N-3],an=Math.atan2(e[1]-h[1],e[0]-h[0]),z=Math.min(12,Math.max(7,d*.28));
      const line=()=>{ctx.beginPath();pt.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()};
      const head=()=>{ctx.beginPath();ctx.moveTo(e[0]+Math.cos(an)*2,e[1]+Math.sin(an)*2);for(const o of [.46,-.46])ctx.lineTo(e[0]-Math.cos(an+o)*z,e[1]-Math.sin(an+o)*z);ctx.closePath()};
      ctx.strokeStyle='#fff';ctx.lineWidth=5.5;line();ctx.lineWidth=3;head();ctx.stroke();
      ctx.strokeStyle=ctx.fillStyle=RC;ctx.lineWidth=2.6;line();head();ctx.fill()}
    for(const c of g){const show=c.l.some(i=>now>=i-.15);if(!show)continue;
      if(c.w&&c.l.some(i=>i&&now>=i-.15)){const x=c.sx-c.w/2,y=c.py-11;ctx.beginPath();ctx.moveTo(x+11,y);ctx.arc(x+c.w-11,y+11,11,-Math.PI/2,Math.PI/2);ctx.arc(x+11,y+11,11,Math.PI/2,Math.PI*1.5);ctx.closePath();ctx.fillStyle=RC;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();
        ctx.font=RF;ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.t,c.sx,c.py+.5);stops.push({sx:c.sx,sy:c.py,r:c.w/2,i:c.l.find(i=>i)})}
      if(c.home)pin(c.sx,c.sy,pick);
      if(c.lx!=null){ctx.font=RF;ctx.textAlign='left';ctx.textBaseline='middle';ctx.lineWidth=4;ctx.strokeStyle='#FFFFFFF2';ctx.strokeText(c.n,c.lx,c.ly);ctx.fillStyle='#16292D';ctx.fillText(c.n,c.lx,c.ly)}}}
  if(now<last+.2)draw()}
function goStop(i){const q=route.p[i];fit([q.x,q.y,q.x,q.y],Math.max(7,Math.min(9,cam.z)));markStop(i)}
function markStop(i){for(const b of panel.querySelectorAll('.st'))b.classList.toggle('on',+b.dataset.st===i);const b=panel.querySelector('.st.on');if(b)b.scrollIntoView({block:'nearest'})}

/* ----- Gestes ----- */
const ptr=new Map();let moved=0,vel=[0,0],lastT=0,pinch=null,tap0=null;
const hint=()=>$('#hint').classList.add('off');
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);cancelAnimationFrame(anim);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1){moved=0;vel=[0,0];lastT=e.timeStamp}pinch=null;hideRes();cv.classList.add('drag')});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p){hover(e);return}
  const o=[p[0],p[1]];p[0]=e.clientX;p[1]=e.clientY;
  if(ptr.size===1){const dx=p[0]-o[0],dy=p[1]-o[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved<7)return;hint();cam.x-=dx/S();cam.y-=dy/S();const dt=Math.max(1,e.timeStamp-lastT);lastT=e.timeStamp;vel=[vel[0]*.6+dx/dt*.4,vel[1]*.6+dy/dt*.4];clamp();draw()}
  else if(ptr.size===2){moved=99;hint();const [a,b]=[...ptr.values()],d=Math.max(12,Math.hypot(a[0]-b[0],a[1]-b[1])),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(pinch){cam.x-=(m[0]-pinch.m[0])/S();cam.y-=(m[1]-pinch.m[1])/S();zoomAt(m[0],m[1],cam.z+Math.log2(d/pinch.d))}pinch={d,m}}});
function up(e){if(!ptr.has(e.pointerId))return;const one=ptr.size===1;ptr.delete(e.pointerId);pinch=null;if(ptr.size)return;cv.classList.remove('drag');
  if(e.type==='pointercancel'||!one)return;
  if(moved<7){tapAt(e.clientX,e.clientY,e.timeStamp);return}
  if(e.timeStamp-lastT<60&&Math.hypot(...vel)>.15&&!calm.matches){let t=performance.now();const glide=()=>{const n=performance.now(),dt=n-t;t=n;cam.x-=vel[0]*dt/S();cam.y-=vel[1]*dt/S();const f=Math.pow(.9955,dt);vel[0]*=f;vel[1]*=f;clamp();draw();if(Math.hypot(...vel)>.02)anim=requestAnimationFrame(glide)};glide()}}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(anim);hint();const d=e.deltaMode===1?e.deltaY*18:e.deltaY;zoomAt(e.clientX,e.clientY,cam.z-Math.max(-120,Math.min(120,d))*(e.ctrlKey?.012:.0035))},{passive:false});
for(const t of ['gesturestart','gesturechange'])addEventListener(t,e=>e.preventDefault());
function hover(e){if(e.pointerType!=='mouse')return;cv.classList.toggle('hit',!!hitPoint(e.clientX,e.clientY,4)||!!hitCountry(e.clientX,e.clientY))}
cv.addEventListener('keydown',e=>{const d=80/S(),m={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,-d],ArrowDown:[0,d]}[e.key];
  if(m){cam.x+=m[0];cam.y+=m[1];clamp();draw()}else if(e.key==='+'||e.key==='=')zoomBy(1);else if(e.key==='-')zoomBy(-1);else if(e.key==='Enter')tapAt(W/2,H/2,0);else return;e.preventDefault();hint()});
function hitPoint(x,y,tol){let best=null,bd=1e9;for(const p of shown){const d=Math.hypot(p.sx-x,p.sy-y)-p.c.r;if(d<tol&&d<bd){bd=d;best=p}}return best}
function hitCountry(x,y){const w=toWorld(x,y),L=cam.z>=4&&fine?fine:base;if(!L)return null;const wx=((w[0]%U)+U)%U;ctx.setTransform(1,0,0,1,0,0);
  for(const c of L.list)if(wx>=c.box[0]&&wx<=c.box[2]&&w[1]>=c.box[1]&&w[1]<=c.box[3]&&ctx.isPointInPath(c.path,wx,w[1],'evenodd'))return c.id;return null}
function tapAt(x,y,t){hint();
  if(tap0&&t-tap0.t<320&&Math.hypot(x-tap0.x,y-tap0.y)<30&&!hitPoint(x,y,6)){tap0=null;const a=toWorld(x,y),z=cam.z+1.5;const k=S(z);fly(a[0]-(x-W/2)/k,a[1]-(y-H/2)/k,z,300);return}
  tap0={x,y,t};
  if(route){const h=stops.find(h=>Math.abs(h.sx-x)<h.r+6&&Math.abs(h.sy-y)<17);if(h){tap0=null;markStop(h.i);return}}
  const p=hitPoint(x,y,matchMedia('(pointer:coarse)').matches?9:4);
  if(p){tap0=null;openGroup(p.c);return}
  const c=hitCountry(x,y);if(c)showCountry(c);else close()}
function openGroup(c){if(c.m.length===1){showOne(c.m[0]);return}
  const b=[1e9,1e9,-1e9,-1e9];for(const i of c.m){b[0]=Math.min(b[0],i.x);b[1]=Math.min(b[1],i.y);b[2]=Math.max(b[2],i.x);b[3]=Math.max(b[3],i.y)}
  /* Un groupe étalé : on s'approche. Un même lieu, ou une même ville : on donne la liste. */
  if(Math.max(b[2]-b[0],b[3]-b[1])*S(MAXZ-1)<150||cam.z>MAXZ-.6||(c.m.length<=12&&cam.z>8)){showPlace(c.m);return}
  if(sel||pick)close();fit(b,Math.min(MAXZ,cam.z+3.2))}
const zoomBy=d=>{hint();fly(cam.x,cam.y,cam.z+d,260)};
$('#zin').onclick=()=>zoomBy(1);$('#zout').onclick=()=>zoomBy(-1);$('#zall').onclick=()=>{close();fly(px(12),py(30),minZ())};

/* ----- Panneau ----- */
const panel=$('#panel');let more={};
const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const img=(i,w)=>{const u=i.im;if(!u)return '';return u[0]==='~'?'https://commons.wikimedia.org/wiki/Special:FilePath/'+u.slice(1).replace(/width=\d+/,'width='+w):w>250?u.replace(/\/250px-/,'/500px-'):u};
const thumb=i=>'<span class="th" style="--c:'+KIND[i.k].c+'">'+(i.im?'<img src="'+esc(img(i,250))+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-k="'+i.k+'">':svg(i.k))+'</span>';
panel.addEventListener('error',e=>{const m=e.target;if(m.tagName!=='IMG')return;
  /* Vignette refusée : la taille au-dessus, puis l'image d'origine, puis le signe de la sorte. */
  const u=m.getAttribute('src'),n=/([?&]width=|\/)250(px-)?/.test(u)?u.replace(/([?&]width=)250/,'$1500').replace(/\/250px-/,'/500px-'):/\/thumb\/.*\/\d+px-[^/]+$/.test(u)?u.replace('thumb.wikimedia.org','upload.wikimedia.org').replace('/thumb/','/').replace(/\/[^/]+$/,''):'';
  if(n&&n!==u){m.src=n;return}
  if(m.closest('.big'))m.closest('.big').remove();else m.outerHTML=svg(m.dataset.k)},true);
const row=i=>'<button class="it" data-id="'+esc(i.id)+'">'+thumb(i)+'<span><b>'+esc(i.t)+'</b><small>'+esc(i.s)+'</small><small>'+esc(i.n)+'</small></span></button>';
function open(title,sub,body){hint();route=null;stops=[];panel.classList.remove('full');panel.hidden=false;panel.innerHTML='<button class="grab" aria-label="Agrandir ou réduire la liste"></button><div class="ph"><div><h2 id="pt" tabindex="-1">'+esc(title)+'</h2><p>'+sub+'</p></div><button class="x" aria-label="Fermer">'+X+'</button></div><div class="pb">'+body+'</div>';
  sheet()}
/* Hauteur du panneau sur téléphone, une fois son mouvement fini (mêmes valeurs que dans la feuille de style). */
function sheetH(){return H*(panel.classList.contains('full')?.86:.48)}
function sheet(){document.documentElement.style.setProperty('--sheet',!panel.hidden&&panel.offsetWidth>W*.8&&!panel.classList.contains('full')?Math.round(sheetH())+'px':'0px')}
/* Dans un pays, ses symboles (le quetzal au Guatemala) viennent en premier. */
const symb=(i,c)=>(G.symboles[i.id]||[]).includes(c);
function list(all,pays){let l=all.filter(i=>on.has(i.k));const sy=l.filter(i=>symb(i,pays));if(sy.length)l=l.filter(i=>!sy.includes(i));const g=ORDER.map(k=>[k,l.filter(i=>i.k===k)]).filter(x=>x[1].length);
  const top=sy.length?'<h3 class="sec"><span class="dot" style="--c:#B8860B"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.400 1.200 6.400L12 17.200l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z"/></svg></span><span>'+(sy.length>1?'Symboles du pays':'Symbole du pays')+'</span></h3>'+sy.map(row).join(''):'';
  if(!l.length&&!top)return '<p class="none">'+(all.length?'Aucun article de cette sorte ici. Touche « Tout » pour voir les '+fmt(all.length)+' articles.':'Aucun article de Wikipedis ici pour l’instant.')+'</p>';
  const cut=g.length>1?6:30;
  return top+g.map(([k,a])=>{const n=a.length<=cut+2?a.length:cut;more[k]=a;return '<h3 class="sec">'+dot(k)+'<span>'+KIND[k].n+'</span><span>'+fmt(a.length)+'</span></h3>'+a.slice(0,n).map(row).join('')+(n<a.length?'<button class="more" data-more="'+k+'" data-n="'+n+'">Voir les '+fmt(a.length-n)+' suivants</button>':'')}).join('')}
const count=n=>n?fmt(n)+(n>1?' articles':' article'):'Aucun article pour l’instant';
let view=null;
function showCountry(c,keep){const p=G.pays[c];if(!p)return;sel=c;pick=null;const all=byCountry.get(c)||[],l=all.filter(i=>on.has(i.k));
  view=()=>showCountry(c,true);more={};open(p[0],count(l.length)+(l.length<all.length?' sur '+fmt(all.length):''),list(all,c));
  if(!keep){const s=(fine||base).by.get(c);if(s)fit(s.main,6.5)}draw()}
function showPlace(m){sel=null;pick=null;const f={};for(const i of m)f[i.n]=(f[i.n]||0)+1;const top=Object.keys(f).sort((a,b)=>f[b]-f[a])[0].split(',')[0].split(' (')[0];
  view=null;more={};open(top,count(m.length)+(Object.keys(f).length>1?' ici et tout près':''),list(m));draw()}
function showOne(i,go){pick=i;sel=null;view=null;const c=i.c.length===1&&G.pays[i.c[0]];
  if(G.trajets[i.id]){showLife(i,c);return}
  open(i.t,'<span style="display:inline-flex;align-items:center;gap:7px;vertical-align:middle">'+dot(i.k)+KIND[i.k].un+'</span>','<div class="one">'+(i.im?'<div class="big"><img src="'+esc(img(i,500))+'" alt="" referrerpolicy="no-referrer"></div>':'')+(i.s?'<p style="margin:0 0 12px">'+esc(i.s)+'</p>':'')
    +'<p class="where"><svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 4.7 7 13 7 13s7-8.3 7-13a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z"/></svg><span><small>'+KIND[i.k].ou+'</small>'+esc(i.n)+'</span></p>'+(G.symboles[i.id]?'<p class="where sy"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.400 1.200 6.400L12 17.200l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z"/></svg><span><small>Symbole de</small>'+G.symboles[i.id].map(c=>esc(G.pays[c][0])).join(', ')+'</span></p>':'')+'<button class="go" data-read="'+esc(i.id)+'">Lire l’article</button>'+(c?'<button class="go2" data-pays="'+i.c[0]+'">Voir tous les articles : '+esc(c[0])+'</button>':'')+'</div>');
  if(go){const z=G.zones[i.id];if(z){const b=[1e9,1e9,-1e9,-1e9];for(const q of z)for(const p of q){const x=px(p[0]),y=py(p[1]);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}fit(b,5)}else fit([i.x,i.y,i.x,i.y],5.4)}
  else{const p=toScreen(i.x,i.y),r=room();let x=p[0];const wd=U*S();while(x<0)x+=wd;while(x>W)x-=wd;if(p[1]>r.b-10||p[1]<r.t+50||x<r.l||x>r.r)fit([i.x,i.y,i.x,i.y],cam.z)}
  draw()}
/* Une personne : son trajet sur la carte, et ses étapes dans le panneau. */
function showLife(i,c){const r=makeRoute(i),st=(k,n,a,w)=>'<li><button class="st" data-st="'+k+'"><i>'+(k||svg('person'))+'</i><span><b>'+esc(n)+'</b><small>'+esc([a,w].filter(Boolean).join(' · '))+'</small></span></button></li>';
  open(i.t,'<span class="kd">'+dot(i.k)+KIND[i.k].un+'</span>','<div class="one"><div class="who">'+thumb(i)+'<div>'+(i.s?'<p>'+esc(i.s)+'</p>':'')+'<button class="go" data-read="'+esc(i.id)+'">Lire l’article</button></div></div>'
    +'<div class="lh"><h3>Les étapes de sa vie</h3><button data-st="all">Tout le trajet</button></div><ol class="life">'+r.p.map((q,k)=>st(k,q.n,yr(q.a),k?q.w:'naissance')).join('')+'</ol>'
    +(c?'<button class="go2" data-pays="'+i.c[0]+'">Voir tous les articles : '+esc(c[0])+'</button>':'')+'</div>');
  route=r;fitRoute();draw()}
function fitRoute(){const b=routeBox(),m=46/S(Math.max(minZ(),2));fit([b[0],b[1]-Math.min(m,(b[3]-b[1])*.12),b[2],b[3]],7)}
function close(){if(panel.hidden&&!sel&&!pick)return;panel.hidden=true;sel=pick=view=route=null;stops=[];sheet();clamp();draw()}
panel.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
  if(t.classList.contains('x'))close();
  else if(t.dataset.st==='all'){markStop(-1);fitRoute()}
  else if(t.dataset.st)goStop(+t.dataset.st);
  else if(t.dataset.id)read(t.dataset.id);
  else if(t.dataset.read)read(t.dataset.read);
  else if(t.dataset.pays)showCountry(t.dataset.pays);
  else if(t.dataset.more){const a=more[t.dataset.more],n=+t.dataset.n,m=Math.min(a.length,n+40),h=a.slice(n,m).map(row).join('');t.insertAdjacentHTML('beforebegin',h);if(m<a.length){t.dataset.n=m;t.textContent='Voir les '+fmt(a.length-m)+' suivants'}else t.remove()}});
/* Téléphone : tirer la poignée agrandit, réduit ou ferme la liste. */
{let y0=null,h0=0;
  panel.addEventListener('pointerdown',e=>{if(!e.target.closest('.grab,.ph')||e.target.closest('.x')||panel.offsetWidth<W*.8)return;y0=e.clientY;h0=panel.offsetHeight;e.target.setPointerCapture(e.pointerId);panel.style.transition='none'});
  panel.addEventListener('pointermove',e=>{if(y0==null)return;panel.style.height=Math.max(80,Math.min(H*.88,h0+y0-e.clientY))+'px'});
  const end=e=>{if(y0==null)return;const d=y0-e.clientY,full=panel.classList.contains('full');y0=null;panel.style.height=panel.style.transition='';
    if(Math.abs(d)<6){if(e.target.closest('.grab'))panel.classList.toggle('full')}else if(d>50)panel.classList.add('full');else if(d<-50){if(full)panel.classList.remove('full');else{close();return}}
    setTimeout(sheet,260)};
  panel.addEventListener('pointerup',end);panel.addEventListener('pointercancel',end)}

/* ----- Lecture : la page Wikipedis, par-dessus la carte ----- */
const rd=$('#read');let fr=null,ret=null;
function read(id){const i=byId.get(id);if(!i)return;ret=document.activeElement;$('#rt').textContent=i.t;rd.hidden=false;
  if(!fr){fr=document.createElement('iframe');fr.title='Article de Wikipedis';fr.src='../wikipedis/#'+id;
    fr.onload=()=>{try{const d=fr.contentDocument,s=d.createElement('style');s.textContent='.top .home,.top .dbl{display:none!important}.top{padding-top:10px!important}';d.head.append(s);
      fr.contentWindow.addEventListener('hashchange',()=>{const j=byId.get(decodeURIComponent(fr.contentWindow.location.hash.slice(1)));$('#rt').textContent=j?j.t:'Wikipedis'});
      d.addEventListener('keydown',e=>{if(e.key==='Escape'&&!/INPUT|TEXTAREA/.test(e.target.tagName)&&!e.target.isContentEditable)leave()})}catch(x){}};
    $('#rf').append(fr)}
  else try{fr.contentWindow.location.replace(new URL('../wikipedis/#'+id,location.href).href);fr.contentWindow.scrollTo(0,0)}catch(x){fr.src='../wikipedis/#'+id}
  if(!(history.state&&history.state.lire))history.pushState({lire:id},'');
  $('#back').focus({preventScroll:true})}
function leave(){if(rd.hidden)return;rd.hidden=true;if(ret&&ret.isConnected)ret.focus({preventScroll:true})}
$('#back').onclick=leave;
addEventListener('popstate',e=>{if(!(e.state&&e.state.lire))leave()});
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!rd.hidden)leave();else if(!$('#res').hidden)hideRes();else close()});

/* ----- Filtres ----- */
const chips=$('#chips');
function drawChips(){const all=on.size===ORDER.length;
  chips.innerHTML='<button class="chip all" data-f="" aria-pressed="'+all+'">Tout</button>'+ORDER.map(k=>'<button class="chip" data-f="'+k+'" aria-pressed="'+on.has(k)+'">'+dot(k)+KIND[k].n+'</button>').join('')}
chips.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const k=b.dataset.f,x=chips.scrollLeft;
  if(!k)ORDER.forEach(i=>on.add(i));else if(on.size===ORDER.length){on.clear();on.add(k)}else{on.has(k)?on.delete(k):on.add(k);if(!on.size)ORDER.forEach(i=>on.add(i))}
  cache.clear();drawChips();chips.scrollLeft=x;const n=chips.querySelector('[data-f="'+k+'"]');if(n)n.focus({preventScroll:true});if(view)view();draw()});

/* ----- Recherche ----- */
const q=$('#q'),res=$('#res');
const bare=s=>norm(s).replace(/^(l|le|la|les|un|une) /,'');
const index=[...Object.keys(G.pays).map(c=>({c,h:bare(G.pays[c][0]),t:G.pays[c][0]})),...items.map(i=>({i,h:bare(i.t),f:norm(i.t+' '+i.s+' '+i.n)}))];
function hideRes(){res.hidden=true}
function search(){const s=bare(q.value);if(!s){hideRes();return}const w=s.split(' '),a=[];
  for(const e of index){const p=e.h===s?-1:(e.h+' ').startsWith(s+' ')?0:e.h.startsWith(s)?.6:(' '+e.h).includes(' '+s)?1:w.every(x=>e.h.includes(x))?2:e.f&&w.every(x=>e.f.includes(x))?3:9;if(p<9)a.push([p+(e.c?-.5:0),e])}
  a.sort((x,y)=>x[0]-y[0]);
  res.innerHTML=a.length?a.slice(0,30).map(([,e])=>e.c?'<button data-c="'+e.c+'"><span class="dot" style="--c:#0E6A74"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/></svg></span><span><b>'+esc(e.t)+'</b><small>Pays · '+count((byCountry.get(e.c)||[]).length)+'</small></span></button>':'<button data-i="'+esc(e.i.id)+'">'+dot(e.i.k)+'<span><b>'+esc(e.i.t)+'</b><small>'+esc(e.i.n)+'</small></span></button>').join(''):'<p>Aucun pays ni article ne correspond.</p>';
  res.hidden=false;res.scrollTop=0}
q.addEventListener('input',search);q.addEventListener('focus',search);
q.addEventListener('keydown',e=>{if(e.key==='Enter'){const b=res.querySelector('button');if(b&&!res.hidden)b.click()}else if(e.key==='ArrowDown'){const b=res.querySelector('button');if(b){b.focus();e.preventDefault()}}});
res.addEventListener('keydown',e=>{const b=document.activeElement;if(e.key==='ArrowDown'&&b.nextElementSibling){b.nextElementSibling.focus();e.preventDefault()}if(e.key==='ArrowUp'){(b.previousElementSibling||q).focus();e.preventDefault()}});
res.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;hideRes();q.value='';q.blur();hint();goTo(b.dataset.c?'pays-'+b.dataset.c:b.dataset.i)});
function goTo(h){if(h.startsWith('pays-'))showCountry(h.slice(5));else{const i=byId.get(h);if(!i)return;if(!on.has(i.k)){on.add(i.k);cache.clear();drawChips()}showOne(i,true)}}

/* ----- Démarrage ----- */
drawChips();addEventListener('resize',()=>{cache.clear();resize();sheet()});
load('fond.json').then(j=>{lakes=shapes(j.lacs);base=shapes(j.pays);cam.z=Math.max(minZ(),W<760?1.9:2.3);resize();
  const h=decodeURIComponent(location.hash.slice(1));if(h)goTo(h);
  addEventListener('hashchange',()=>{const n=decodeURIComponent(location.hash.slice(1));if(n)goTo(n)})})
.catch(()=>{$('#hint').hidden=true;document.body.insertAdjacentHTML('beforeend','<div class="err"><p>La carte n’a pas pu se charger. Vérifie ta connexion, puis recharge la page.</p></div>')});
W=innerWidth;H=innerHeight;
/* Pour les tests. */
window.geoTest={cam,route:()=>route,stops:()=>stops,shown:()=>shown,items,draw};
})();
