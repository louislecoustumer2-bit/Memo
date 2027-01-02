/* Géopolitis (Géographis jusqu'en décembre 2026, d'où l'adresse) : la carte du monde des articles de Wikipedis.
   Données : donnees.js (window.geoData, fichier généré), fond.json (monde) et fond-fin.json (contours précis, chargés en zoomant).
   Trois cartes (histoire, nature, culture) ; aucune choisie : tous les articles. Histoire et Culture ont une petite frise, qui ouvre le curseur du temps.
   Langues : textes-en.js ou textes-es.js (window.geoTr, texte français -> traduction), chargés seulement si la langue est choisie.
   Adresses : #hist-mao (un article), #pays-CHN (un pays), #arts (une carte), #histoire-1812 (une année). Les articles s'ouvrent dans la page Wikipedis, par-dessus la carte. */
(()=>{
'use strict';
const G=window.geoData,$=s=>document.querySelector(s),cv=$('#map'),ctx=cv.getContext('2d');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/* Langue : le même choix que dans Wikipedis. */
const LANG=window.geoLang||'fr',TR=window.geoTr||{},T=(s,v)=>{let t=TR[s]===undefined?s:TR[s];if(v)for(const k in v)t=t.replace('{'+k+'}',()=>v[k]);return t};
const fmt=n=>Number(n).toLocaleString({fr:'fr-FR',en:'en-GB',es:'es-ES'}[LANG]);
document.documentElement.lang=LANG;
for(const a of G.articles)a[9]=a[2];   // titre français, accepté aussi dans le jeu
if(LANG!=='fr'){
  for(const e of document.querySelectorAll('[data-t]'))e.textContent=T(e.textContent);
  for(const a of ['aria-label','title','placeholder'])for(const e of document.querySelectorAll('['+a+']'))e.setAttribute(a,T(e.getAttribute(a)));
  const TI=window.geoTi||{},PA=window.geoPays||{};   // titres identiques en français pour deux œuvres ; noms des pays
  for(const a of G.articles){for(const k of [3,6])a[k]=T(a[k]);a[2]=TI[a[0]]||T(a[2])}
  for(const c in G.pays)G.pays[c][0]=PA[c]||T(G.pays[c][0]);
  for(const v of G.villes)v[0]=T(v[0]);
  for(const i in G.trajets)for(const e of G.trajets[i]){e[0]=T(e[0]);e[4]=T(e[4])}
  for(const i in G.depart)for(const k of [0,4])G.depart[i][k]=T(G.depart[i][k]);
  for(const i in G.musees)G.musees[i]=T(G.musees[i]);
  for(const i in G.regnes){G.regnes[i][2]=T(G.regnes[i][2]);if(G.regnes[i][4])G.regnes[i][4]=T(G.regnes[i][4])}}
const calm=matchMedia('(prefers-reduced-motion:reduce)');

/* ----- Sortes d'articles : une couleur et un signe chacune ----- */
const KIND={
  person:{un:'Personnage historique',n:'Personnages',c:'#2563B8',ou:'Lieu de naissance',d:'M12 12.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zM4 20.5c0-4 3.6-6.6 8-6.6s8 2.6 8 6.6z'},
  monument:{un:'Lieu construit par l’homme',n:'Monuments',c:'#6B5B45',ou:'Où il se trouve',d:'M12 2.500L22 8v2H2V8zM4.500 11.500H7v6H4.500zM10.700 11.500h2.600v6h-2.600zM17 11.500h2.500v6H17zM3 18.800h18v2.700H3z'},
  empire:{un:'Empire ou civilisation',n:'Empires',c:'#A0660A',ou:'Son cœur',d:'M3 7.500l4.700 3.800L12 4l4.300 7.300L21 7.500 19.200 17H4.800zM4.800 18.700h14.400v2.300H4.800z'},
  date:{un:'Date',n:'Dates',c:'#C4302B',ou:'Lieu',d:'M5 3h2.2v1.2C12 1.8 14 6.4 20 4.2v9.6c-6 2.2-8-2.4-12.8 0V21H5z'},
  invention:{un:'Invention',n:'Inventions',c:'#C77700',ou:'Lieu',d:'M12 2.5a6.7 6.7 0 0 0-3.8 12.2c.7.6 1 1.3 1 2.3h5.6c0-1 .3-1.7 1-2.3A6.7 6.7 0 0 0 12 2.5zM9.2 18.3h5.6v1.4c0 1-1.2 1.9-2.8 1.9s-2.8-.9-2.8-1.9z'},
  tableau:{un:'Tableau',n:'Tableaux',c:'#8A3FA6',ou:'Où il a été peint',d:'M3 4h18v16H3zM5.5 6.5v11h13v-11zM7 16l3.5-5 2.5 3 1.8-2L17.5 16z'},
  artiste:{un:'Artiste',n:'Artistes',c:'#C2347F',ou:'Lieu de naissance',d:'M12 3C6.500 3 2.500 6.800 2.500 11.500S6.500 20 11 20c1.500 0 2-.9 1.700-2-.5-1.600.3-2.800 2-2.800h2.800c2.400 0 4-1.500 4-4C21.500 6.500 17.500 3 12 3zM7 9.200a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3zM10.500 5.800a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3zM15.500 6.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3z'},
  musicien:{un:'Musicien',n:'Musiciens',c:'#5B4BD6',ou:'Lieu de naissance',d:'M9 4.500l11-2v13.300a3.200 2.600 0 1 1-2-2.400V7l-7 1.300v9.500a3.200 2.600 0 1 1-2-2.400z'},
  ecrivain:{un:'Écrivain',n:'Écrivains',c:'#A0522D',ou:'Lieu de naissance',d:'M20.500 3C13 3.500 7.500 8 6 15l-2.500 6h2l1.700-4c6.300.2 11.300-4.500 13.300-14z'},
  livre:{un:'Livre',n:'Livres',c:'#7A4B2A',ou:'Où il a été écrit',d:'M11.2 6C9 4.4 6 4 3 4.4v13.8c3-.4 6 0 8.2 1.6zM12.8 6C15 4.4 18 4 21 4.4v13.8c-3-.4-6 0-8.2 1.6z'},
  perso:{un:'Personnage fictif',n:'Personnages fictifs',c:'#C2571A',ou:'Où commence son histoire',d:'M3 4.500c3-1.700 6-1.700 9-.2 3-1.500 6-1.500 9 .2v7.300c0 5-4 8.700-9 9.700-5-1-9-4.700-9-9.700zM6.300 9.300c1 1.500 2.700 1.700 4 .5-.9-1.400-2.700-1.600-4-.5zM17.700 9.300c-1.300-1.100-3.100-.9-4 .5 1.300 1.200 3 1 4-.5zM7.800 13.700c.9 2.200 2.400 3.200 4.200 3.200s3.300-1 4.200-3.200c-2.700.9-5.700.9-8.400 0z'},
  lieu:{un:'Lieu naturel',n:'Lieux naturels',c:'#0E8C99',ou:'Où il se trouve',d:'M2 20L9 7l4 7.2L15.4 10 22 20zM17.6 3.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z'},
  animal:{un:'Animal',n:'Animaux',c:'#2F8436',ou:'Où il vit, ou d’où il vient',d:'M12 11c3 0 6 3.2 6 6.2 0 2-1.5 3-3.2 3-1.1 0-1.8-.5-2.8-.5s-1.7.5-2.8.5C7.5 20.2 6 19.2 6 17.2 6 14.2 9 11 12 11zM5 8.2a1.9 2.5 0 1 1 0 5 1.9 2.5 0 0 1 0-5zM19 8.2a1.9 2.5 0 1 1 0 5 1.9 2.5 0 0 1 0-5zM9 3.3a1.9 2.7 0 1 1 0 5.4 1.9 2.7 0 0 1 0-5.4zM15 3.3a1.9 2.7 0 1 1 0 5.4 1.9 2.7 0 0 1 0-5.4z'},
  plante:{un:'Plante',n:'Plantes',c:'#8A7D00',ou:'Où elle pousse',d:'M20.5 3.5C11 3 4.5 7 4.5 13.5c0 1.6.4 3 1.1 4.1L3 20.3l1.6 1.4 2.6-2.8c1.1.6 2.4 1 3.8 1C17.500 19.900 21 13.500 20.500 3.500zM16.500 8c-3 2-6 4.900-8.200 8.300l-1.300-1.200C9.300 11.900 12.700 9.300 16.500 8z'},
  plat:{un:'Plat',n:'Plats',c:'#D1495B',ou:'Berceau',d:'M6 2.500h1.300v6h1v-6h1.400v6h1v-6H12v7.200c0 1.500-.9 2.500-2.100 2.900V21.500H8.100V12.600C6.900 12.200 6 11.200 6 9.700zM17.800 2.500v19h-1.900v-7h-2.100V8c0-3 1.600-5.200 4-5.500z'},
  boisson:{un:'Boisson',n:'Boissons',c:'#0F7F6E',ou:'Berceau',d:'M3.500 3h17l-7.300 8.700v6.800H17v2.500H7v-2.500h3.800v-6.800zM7.700 5l1.700 2h5.200l1.700-2z'},
  danse:{un:'Danse',n:'Danses',c:'#7B4FC9',ou:'Berceau',d:'M13 2.200a2.100 2.100 0 1 1 0 4.200 2.100 2.100 0 0 1 0-4.200zM4 6.500l1.500-1.300 4.300 2.600 4.700-.2 4.800-3.200 1.200 1.500-5.200 4-1 4.600 3.200 6.800-2 1-3.700-6.600-4.600 5.600-1.600-1.500 3.700-5.400.7-4.500z'},
  tradition:{un:'Tradition',n:'Traditions',c:'#B87A00',ou:'Où la vivre',d:'M3 5c3 1 6 1 9-.5C15 6 18 6 21 5c.5 7-2 14-9 15.500C5 19 2.500 12 3 5zM6 9.500c1 1.800 3 2 4.300.8C9.300 8.800 7.300 8.500 6 9.500zM18 9.500c-1.300-1-3.300-.7-4.300.8 1.300 1.200 3.300 1 4.300-.8zM8 14c1 2.500 2.500 3.300 4 3.300s3-.8 4-3.300c-2.500 1-5.500 1-8 0z'},
/* Affaires criminelles : même tête de mort, noire si l'affaire est résolue, rouge si elle ne l'est pas. */
  crime:{un:'Affaire criminelle non résolue',n:'Affaires non résolues',c:'#C5161D',ou:'Lieu',d:'M12 2C6.800 2 3 5.600 3 10.300c0 2.900 1.400 5.200 3.600 6.600V20c0 .9.700 1.600 1.600 1.600h1.300v-2.400h1.700v2.400h1.600v-2.400h1.700v2.400h1.300c.9 0 1.600-.7 1.600-1.600v-3.100c2.200-1.400 3.600-3.700 3.600-6.600C21 5.600 17.200 2 12 2zM8.300 8.700a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800zM15.700 8.700a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800zM12 13.600l1.500 2.900h-3z'},
  resolu:{un:'Affaire criminelle résolue',n:'Affaires résolues',c:'#1B1B1F',ou:'Lieu',d:'M12 2C6.800 2 3 5.600 3 10.300c0 2.900 1.400 5.200 3.600 6.600V20c0 .9.700 1.600 1.600 1.600h1.300v-2.400h1.700v2.400h1.600v-2.400h1.700v2.400h1.300c.9 0 1.600-.7 1.600-1.600v-3.100c2.200-1.400 3.600-3.700 3.600-6.600C21 5.600 17.200 2 12 2zM8.300 8.700a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800zM15.700 8.700a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800zM12 13.600l1.500 2.900h-3z'}
};
for(const k in KIND)for(const a of ['un','n','ou'])KIND[k][a]=T(KIND[k][a]);
const ORDER=Object.keys(KIND).filter(k=>G.articles.some(a=>a[1]===k)),ICON={};
for(const k of ORDER)ICON[k]=new Path2D(KIND[k].d);
const svg=k=>'<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+KIND[k].d+'"/></svg>';
const dot=k=>'<span class="dot" style="--c:'+KIND[k].c+'">'+svg(k)+'</span>';

/* ----- Les cartes : chacune ses sortes d'articles. « monde » : aucun bouton choisi, tout est montré ----- */
const MAPS={monde:['',ORDER],histoire:['Histoire',['person','empire','monument','date','invention']],nature:['Nature',['lieu','animal','plante']],culture:['Culture',['plat','boisson','danse','tradition','tableau','artiste','musicien','ecrivain']],hs:['HS',['livre','crime','resolu']]};
for(const m in MAPS)MAPS[m][1]=MAPS[m][1].filter(k=>ORDER.includes(k)||k==='person');
/* Sans bouton de filtre : les danses vont avec les traditions, les tableaux se lisent en touchant un lieu. Les livres sont sur la carte HS ; leurs personnages n'apparaissent qu'en touchant le livre (Louis, 2 janvier 2027). */
const QUIET=new Set(['tableau']),TIMED=new Set(['histoire','culture']);
let map='monde';
const PERS=new Set(['person','artiste','musicien','ecrivain']),CRIME=new Set(['crime','resolu']),FIC=new Set(['livre','perso']);
/* Voltaire est à la fois sur la carte Culture et sur la carte Histoire (G.aussi) ; il y prend la couleur de la carte. */
const inMap=(i,m=map)=>MAPS[m][1].includes(i.k)||m!=='hs'&&!!G.aussi[i.id]&&G.aussi[i.id]===m[0];
const kk=i=>map==='histoire'&&PERS.has(i.k)?'person':map==='culture'&&i.k==='person'?'ecrivain':i.k==='danse'?'tradition':i.k;
const kinds=()=>MAPS[map][1].filter(k=>k!=='danse'&&k!=='resolu'&&!(map==='culture'&&QUIET.has(k))),full=()=>kinds().every(k=>on.has(k));
/* Article à lister dans un pays ou un lieu ; mute : sur la carte Culture, il n'a pas de point. */
const mute=i=>map==='culture'&&QUIET.has(i.k),listed=i=>inMap(i)&&(mute(i)?full():on.has(kk(i)));

/* ----- Projection (Mercator) : le monde fait U unités de côté ----- */
const U=4096,TILE=256,rad=Math.PI/180,MAXLAT=84.5;
const px=lon=>(lon+180)/360*U;
const py=lat=>{const s=Math.sin(Math.max(-MAXLAT,Math.min(MAXLAT,lat))*rad);return (.5-Math.log((1+s)/(1-s))/(4*Math.PI))*U};
const items=G.articles.map(a=>({id:a[0],k:a[1],t:a[2],s:a[3],n:a[6],c:a[7]?a[7].split(' '):[],im:a[8],o:a[9],x:px(a[5]),y:py(a[4])}));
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
/* Les victimes de Jack l'Éventreur sont à quelques rues les unes des autres : on s'approche plus près. */
/* Un roman qui tient dans une ville (Ulysse à Dublin) aussi. */
const tight=()=>{if(!route||!pick||!FIC.has(pick.k))return false;const b=routeBox(),d=Math.max(b[2]-b[0],b[3]-b[1]);return d>.01&&d<8};
const MAXZ=12,maxZ=()=>route&&pick&&(CRIME.has(pick.k)||tight())?17:MAXZ,minZ=()=>Math.max(0,Math.log2(route?W/TILE*.5:Math.max(W/TILE*.98,Math.min(H,900)/TILE*.62)));
function clamp(){cam.z=Math.max(minZ(),Math.min(maxZ(),cam.z));cam.x=((cam.x%U)+U)%U;
  /* Trajet affiché : la carte peut monter plus haut, au-dessus du panneau. */
  if(route){cam.y=Math.max(0,Math.min(U*1.25,cam.y));return}
  const h=H/2/S(),pad=h*.55;cam.y=2*(h-pad)>=U?U/2:Math.max(h-pad,Math.min(U-h+pad,cam.y))}
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(3,devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);clamp();draw()}
const toScreen=(x,y)=>[(x-cam.x)*S()+W/2,(y-cam.y)*S()+H/2];
const toWorld=(sx,sy)=>[(sx-W/2)/S()+cam.x,(sy-H/2)/S()+cam.y];
function zoomAt(sx,sy,z){const a=toWorld(sx,sy);cam.z=Math.max(minZ(),Math.min(maxZ(),z));const b=toWorld(sx,sy);cam.x+=a[0]-b[0];cam.y+=a[1]-b[1];clamp();draw()}
let anim=0;
function fly(x,y,z,ms=650){cancelAnimationFrame(anim);z=Math.max(minZ(),Math.min(maxZ(),z));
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
function room(){const p=$('#panel'),r={l:20,t:(game?game.el:$('.top')).getBoundingClientRect().bottom+6,r:W-20,b:H-Math.max(24,tlH()+8)};
  /* Écran large : la fiche du jeu est à gauche, la carte se cadre à sa droite. */
  if(game){const b=game.el.getBoundingClientRect();if(W-b.right>W*.42){r.t=20;r.l=b.right+14}}
  if(!p.hidden){const b=p.getBoundingClientRect();if(b.width>W*.8)r.b=H-sheetH()-(own?tlH()+4:14);else r.l=b.right+14}
  if(r.b-r.t<90)r.b=r.t+90;return r}
function fit(b,max=8){const r=room(),w=Math.max(b[2]-b[0],.01),h=Math.max(b[3]-b[1],.01);
  const z=Math.min(max,Math.log2(Math.min((r.r-r.l-40)/w,(r.b-r.t-40)/h)*U/TILE)),zz=Math.max(minZ(),z),s=S(zz);
  fly((b[0]+b[2])/2-((r.l+r.r)/2-W/2)/s,(b[1]+b[3])/2-((r.t+r.b)/2-H/2)/s,zz)}

/* ----- Points : regroupés quand ils se touchent ----- */
/* « resolu » suit « crime » : un seul bouton pour les affaires criminelles, deux logos sur la carte. « perso » n'est jamais montré seul. */
const on=new Set(ORDER.filter(k=>k!=='perso')),nom=k=>k==='crime'?T('Affaires criminelles'):KIND[k].n;
let cache=new Map();
function clusters(){const zi=Math.round(cam.z*2)/2;if(cache.has(zi))return cache.get(zi);
  const s=S(zi),R=(W<700?44:48)/s,cell=new Map(),list=visible(),key=(a,b)=>a*100003+b;
  for(const i of list){const k=key(Math.floor(i.x/R),Math.floor(i.y/R));let c=cell.get(k);if(!c)cell.set(k,c=[]);c.push(i)}
  const used=new Set(),out=[];
  for(const i of list){if(used.has(i))continue;/* les personnes au pouvoir d'abord */const gx=Math.floor(i.x/R),gy=Math.floor(i.y/R),m=[];
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const j of cell.get(key(gx+a,gy+b))||[])if(!used.has(j)&&(j.x-i.x)**2+(j.y-i.y)**2<=R*R){m.push(j);used.add(j)}
    let x=0,y=0;for(const j of m){x+=j.x;y+=j.y}
    out.push({x:x/m.length,y:y/m.length,m})}
  for(const c of out)if(c.m.length>1){c.k={};for(const j of c.m)c.k[kk(j)]=(c.k[kk(j)]||0)+1;c.r=c.m.length<10?15:c.m.length<100?19:24}else c.r=12;
  /* Deux groupes qui se chevauchent encore n'en font qu'un. */
  out.sort((a,b)=>b.m.length-a.m.length);
  const keep=[];for(const c of out){const h=keep.find(k=>Math.hypot(k.x-c.x,k.y-c.y)*s<k.r+c.r-2);
    if(!h){keep.push(c);continue}
    const n=h.m.length+c.m.length;h.x=(h.x*h.m.length+c.x*c.m.length)/n;h.y=(h.y*h.m.length+c.y*c.m.length)/n;h.m=h.m.concat(c.m);h.k={};for(const j of h.m)h.k[kk(j)]=(h.k[kk(j)]||0)+1;h.r=n<10?15:n<100?19:24}
  if(cache.size>12)cache.clear();cache.set(zi,keep);return keep}

/* ----- Dessin ----- */
let sel=null,pick=null;      // pays choisi, article choisi
let game=null;               // partie en cours (jeu.js) : tap, paint, el, hl
let shown=[];                // points dessinés à l'écran : {sx,sy,c}
function draw(){if(dirty)return;dirty=true;requestAnimationFrame(paint)}
const seen=(b,v)=>b[2]>=v[0]&&b[0]<=v[2]&&b[3]>=v[1]&&b[1]<=v[3];
function paint(){dirty=false;if(!base)return;
  const s=S(),k=dpr*s;if(cam.z>=4)wantFine();
  const L=cam.z>=4&&fine?fine:base;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
  const hw=W/2/s,hh=H/2/s,from=Math.floor((cam.x-hw)/U),to=Math.floor((cam.x+hw)/U);
  const place=n=>{ctx.setTransform(k,0,0,k,(W/2-(cam.x-n*U)*s)*dpr,(H/2-cam.y*s)*dpr);return [cam.x-hw-n*U,cam.y-hh,cam.x+hw-n*U,cam.y+hh]};
  const old=an!=null&&reigns,cp=old&&game&&camps;
  for(let n=from;n<=to;n++){const v=place(n);
    for(const c of L.list)if(seen(c.box,v)){ctx.fillStyle=old?'#F6F2E8':c.id===sel||game&&game.hl.has(c.id)?'#FFE9A8':byCountry.has(c.id)?'#FBF6EA':'#EEEDE6';ctx.fill(c.path,'evenodd')}
    /* Les empires se peignent seulement sur la terre déjà dessinée ; la mer vient dessous, après. */
    if(old){ctx.globalCompositeOperation='source-atop';ctx.lineJoin='round';
      for(const e of cp?inCamps():empires())for(const p of e.paths(L))if(seen(p.box,v)){const cc=cp&&cp.get(e.id);if(cp&&!cc&&e.k==='k')continue;
        /* Le jeu : les empires de la question ressortent, les autres pâlissent. */
        if(cp&&cp.size){ctx.globalAlpha=1;ctx.fillStyle='#F6F2E8';ctx.fill(p.path,'evenodd');ctx.globalAlpha=cc?.78:.13;ctx.fillStyle=cc||e.c;ctx.fill(p.path,'evenodd');ctx.globalAlpha=cc?1:.3;ctx.lineWidth=(cc?3:1)/s;ctx.strokeStyle=cc||e.c;ctx.stroke(p.path);continue}
        if(e.k==='k'){if(e===emp){ctx.globalAlpha=.4;ctx.fillStyle='#fff';ctx.fill(p.path,'evenodd')}ctx.globalAlpha=.75;ctx.lineWidth=1.2/s;ctx.strokeStyle='#fff';ctx.stroke(p.path);continue}
        if(ep){ctx.globalAlpha=1;ctx.fillStyle='#F6F2E8';ctx.fill(p.path,'evenodd')}
        ctx.globalAlpha=e===emp?.8:e.k==='c'?.26:e.k==='s'?.45:.6;ctx.fillStyle=e.c;ctx.fill(p.path,'evenodd');ctx.globalAlpha=e.k==='c'?.55:.9;ctx.lineWidth=(e===emp?5:e.k==='c'?1.2:ep?1.8:2.4)/s;ctx.strokeStyle=e.c;ctx.stroke(p.path)}
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      /* Terres émergées pendant la glaciation, sous les terres d'aujourd'hui ; calottes de glace par-dessus. */
      if(ep&&rep)for(const z of rep.zones)if(an>=z.a&&an<z.b&&seen(z.box,v)){const ice=z.k==='glace';ctx.globalCompositeOperation=ice?'source-over':'destination-over';ctx.globalAlpha=ice?.82:1;ctx.fillStyle=ice?'#F7FBFF':'#E6DBBE';ctx.fill(z.path);
        if(ice){ctx.globalAlpha=.7;ctx.lineWidth=1.4/s;ctx.strokeStyle='#8FB6CF';ctx.stroke(z.path)}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}}}
  ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#D2E2F6';ctx.fillRect(0,0,cv.width,cv.height);ctx.globalCompositeOperation='source-over';
  for(let n=from;n<=to;n++){const v=place(n);
    if(pick&&G.zones[pick.id]){ctx.save();const land=new Path2D();for(const c of L.list)if(seen(c.box,v))land.addPath(c.path);
      const zp=new Path2D();for(const z of G.zones[pick.id]){z.forEach((p,i)=>i?zp.lineTo(px(p[0]),py(p[1])):zp.moveTo(px(p[0]),py(p[1])));zp.closePath()}
      if(!G.mer.includes(pick.id))ctx.clip(land,'evenodd');ctx.fillStyle='#2F84364D';ctx.fill(zp);ctx.lineWidth=1.5/s;ctx.strokeStyle='#2F8436';ctx.stroke(zp);ctx.restore()}
    if(cam.z>2.6){ctx.fillStyle='#D2E2F6';for(const c of lakes.list)if(seen(c.box,v))ctx.fill(c.path,'evenodd')}
    ctx.lineJoin='round';ctx.lineWidth=(cam.z<3?.7:1)/s;ctx.strokeStyle=old?'#8C9A973D':'#A9B7B4';
    for(const c of L.cells)if(seen(c.box,v))ctx.stroke(c.path);
    const c=!old&&sel&&L.by.get(sel);if(c&&seen(c.box,v)){ctx.lineWidth=2.2/s;ctx.strokeStyle='#0066FF';ctx.stroke(c.path)}
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  /* Points visibles */
  shown=[];const cl=pick?[]:clusters();/* Une fiche ouverte : rien que ses propres bulles. */
  for(let n=from;n<=to;n++)for(const c of cl){const sx=(c.x+n*U-cam.x)*s+W/2,sy=(c.y-cam.y)*s+H/2;if(sx>-30&&sx<W+30&&sy>-30&&sy<H+30)shown.push({sx,sy,c})}
  const rt=route?layRoute(s):null;
  const rl=ep&&rep&&an!=null&&!route&&!game?drawRoutes(from,to,s):[];
  labels(from,to,s,rt?rt.boxes:[],rl);
  if(rt)ctx.globalAlpha=.28;
  for(const p of shown)p.c.m.length>1?ring(p.sx,p.sy,p.c):point(p.sx,p.sy,p.c.m[0]);
  ctx.globalAlpha=1;
  if(rt)drawRoute(rt);else bub.hidden=true;
  if(rt);else if(pick)for(let n=from;n<=to;n++){const sx=(pick.x+n*U-cam.x)*s+W/2,sy=(pick.y-cam.y)*s+H/2;pin(sx,sy,pick)}
  if(game)game.paint(ctx,from,to,s);
}
function glyph(k,x,y,z,c){ctx.save();ctx.translate(x-z/2,y-z/2);ctx.scale(z/24,z/24);ctx.fillStyle=c;ctx.fill(ICON[k],'evenodd');ctx.restore()}
function disc(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=c;ctx.fill()}
function point(x,y,i){ctx.shadowColor='#16292d59';ctx.shadowBlur=4;ctx.shadowOffsetY=1;disc(x,y,12.5,'#fff');ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;if(ruler(i))disc(x,y,14,'#E8A900');disc(x,y,11,KIND[kk(i)].c);glyph(kk(i),x,y,13.5,'#fff')}
function ring(x,y,c){const r=c.r;ctx.shadowColor='#16292d59';ctx.shadowBlur=5;ctx.shadowOffsetY=1;disc(x,y,r+1,'#fff');if(c.m.some(ruler))disc(x,y,r+3,'#E8A900');ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  let a=-Math.PI/2;for(const k of ORDER)if(c.k[k]){const b=a+c.k[k]/c.m.length*Math.PI*2;ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,a,b);ctx.closePath();ctx.fillStyle=KIND[k].c;ctx.fill();a=b}
  disc(x,y,r-4.5,'#fff');ctx.fillStyle='#16292D';ctx.font='700 '+(r<17?12:r<22?13:14)+'px system-ui,-apple-system,"Segoe UI",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.m.length,x,y+.5)}
function pin(x,y,i){ctx.save();ctx.shadowColor='#16292d73';ctx.shadowBlur=8;ctx.shadowOffsetY=2;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-6,y-12,x-18,y-18,x-18,y-31);ctx.arc(x,y-31,18,Math.PI,0);ctx.bezierCurveTo(x+18,y-18,x+6,y-12,x,y);ctx.fillStyle=KIND[kk(i)].c;ctx.fill();ctx.restore();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();glyph(kk(i),x,y-31,21,'#fff')}
/* Noms des pays et des villes : seulement là où il y a la place. */
const wide=new Map();
function text(t,x,y,font,fill,boxes,dy=0,left=false){const key=font+t;let w=wide.get(key);ctx.font=font;if(w==null)wide.set(key,w=ctx.measureText(t).width);
  const h=+/(\d+(\.\d+)?)px/.exec(font)[1],x0=left?x:x-w/2,b=[x0-3,y+dy-h*.6,x0+w+3,y+dy+h*.6];
  if(b[2]<0||b[0]>W||b[3]<0||b[1]>H)return false;
  for(const o of boxes)if(b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1])return false;
  boxes.push(b);ctx.textAlign='left';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#FBF6EAE6';ctx.strokeText(t,x0,y+dy);ctx.fillStyle=fill;ctx.fillText(t,x0,y+dy);return true}
let names=null;
/* Routes, voyages et migrations de l'époque : un trait et une flèche. */
function drawRoutes(from,to,s){const out=[];ctx.lineCap=ctx.lineJoin='round';
  for(const r of rep.routes){if(an<r.a||an>r.b)continue;
    for(let n=from-1;n<=to+1;n++){const p=r.p.map(q=>[(q[0]+n*U-cam.x)*s+W/2,(q[1]-cam.y)*s+H/2]);
      if(p.every(q=>q[0]<0)||p.every(q=>q[0]>W)||p.every(q=>q[1]<0)||p.every(q=>q[1]>H))continue;
      const go=()=>{ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length-1;i++)ctx.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);ctx.lineTo(...p[p.length-1])};
      go();ctx.lineWidth=4.5;ctx.strokeStyle='#FFFFFFB3';ctx.stroke();ctx.setLineDash([7,5]);ctx.lineWidth=2;ctx.strokeStyle='#8A2F1B';ctx.stroke();ctx.setLineDash([]);
      const e=p[p.length-1],h=p[p.length-2],a=Math.atan2(e[1]-h[1],e[0]-h[0]);ctx.beginPath();ctx.moveTo(...e);for(const o of [.45,-.45])ctx.lineTo(e[0]-Math.cos(a+o)*11,e[1]-Math.sin(a+o)*11);ctx.closePath();ctx.fillStyle='#8A2F1B';ctx.fill();
      const w=Math.max(...p.map(q=>q[0]))-Math.min(...p.map(q=>q[0]))+Math.max(...p.map(q=>q[1]))-Math.min(...p.map(q=>q[1]));if(w>70)for(const k of [Math.floor(p.length/2),1,p.length-2])if(p[k])out.push([r,p[k][0],p[k][1]])}}
  return out}
function labels(from,to,s,taken,routes=[]){const boxes=taken.concat(route?[]:shown.map(p=>[p.sx-p.c.r,p.sy-p.c.r,p.sx+p.c.r,p.sy+p.c.r]));
  if(!names)names=base.list.filter(c=>G.pays[c.id]).map(c=>{const p=G.pays[c.id];return {n:p[0],x:px(p[1]),y:py(p[2]),w:c.main[2]-c.main[0],h:c.main[3]-c.main[1]}}).sort((a,b)=>b.w*b.h-a.w*a.h);
  const sans='px system-ui,-apple-system,"Segoe UI",sans-serif',old=an!=null&&reigns;
  /* À une date : les noms des dirigeants, puis ceux des empires, à la place des pays d'aujourd'hui. */
  if(old){
    if(!route)for(const p of shown){const m=p.c.m.filter(ruler);if(m.length)text(m[0].t+(m.length>1?' +'+(m.length-1):''),p.sx,p.sy,'700 12.5'+sans,'#5A4100',boxes,p.c.r+13)}
    if(ep&&!route){const done=new Set();for(const [r,x,y] of routes)if(!done.has(r)&&(text(r.n,x,y,'italic 650 12'+sans,'#8A2F1B',boxes,-11)||text(r.n,x,y,'italic 650 12'+sans,'#8A2F1B',boxes,13)))done.add(r);
      if(rep)for(let n=from;n<=to;n++)for(const z of rep.zones)if(an>=z.a&&an<z.b&&(z.box[2]-z.box[0])*s>60)for(const [u,w] of z.l.slice(0,2))text(z.n,(u+n*U-cam.x)*s+W/2,(w-cam.y)*s+H/2,'italic 650 12.5'+sans,z.k==='glace'?'#3E6E8C':'#7B6A3C',boxes)}
    if(game&&camps&&camps.size)for(let n=from;n<=to;n++)for(const e of inCamps()){const q=camps.has(e.id)&&(pick&&closest(e,pick)||e.spot(L=>L,fine||base));if(!q)continue;const x=(q.x+n*U-cam.x)*s+W/2,y=(q.y-cam.y)*s+H/2;
      for(const d of [0,22,-22,44,-44])if(text(e.n,x,y,'800 15'+sans,'#16292D',boxes,d))break}
    for(let n=from;n<=to;n++)for(const e of game&&camps&&camps.size?[]:ep?empires().slice().sort((a,b)=>LAB[a.k]-LAB[b.k]||b.area-a.area):empires()){const q=e.spot(L=>L,fine||base);if(!q)continue;const w=q.w*s,f=e.k==='c'||e.k==='k'?(w>300?13:11.5):w>420?17:w>170?14:12.5;if(w<(ep?22:30)||e.n.length*f*.46>Math.max(w*1.5,60))continue;
      const x=(q.x+n*U-cam.x)*s+W/2,y=(q.y-cam.y)*s+H/2;if(x<-200||x>W+200||y<-40||y>H+40)continue;
      for(const d of [0,24,-24,42,-42])if(Math.abs(d)<q.h*s*.5+14&&text(e.n,x,y,(e.k==='c'?'italic 600 ':e.k==='k'?'650 ':'750 ')+f+sans,e.k==='c'?'#5B5A4C':'#2B3A3D',boxes,d))break}}
  /* Villes et sites de l'époque, sous leur nom d'alors. */
  if(old&&ep&&rep&&!game)for(let n=from;n<=to;n++)for(const v of rep.villes){if(cam.z<v.z||an<v.a||an>v.b)continue;if(route&&route.p.some(q=>q.n===v.n))continue;const x=(v.x+n*U-cam.x)*s+W/2,y=(v.y-cam.y)*s+H/2;if(x<-60||x>W+60||y<0||y>H)continue;
    const free=!boxes.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]);
    if(text(v.n,free?x+8:x,y,'650 12.5'+sans,'#3D4C4F',boxes,free?0:30,free)&&free){ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle='#fff';ctx.fillRect(-4.5,-4.5,9,9);ctx.fillStyle='#8A2F1B';ctx.fillRect(-3,-3,6,6);ctx.restore()}}
  for(let n=from;n<=to;n++){
    if(!old&&cam.z<8)for(const c of names){const w=c.w*s;if(w<34)continue;const f=w>420?16:w>170?14:12;if(c.n.length*f*.5>w*1.15)continue;
      const x=(c.x+n*U-cam.x)*s+W/2,y=(c.y-cam.y)*s+H/2;if(x<-200||x>W+200||y<-40||y>H+40)continue;
      const font='650 '+f+sans;for(const d of [0,24,-24,40,-40])if(Math.abs(d)<c.h*s*.45+1&&text(c.n,x,y,font,'#40565A',boxes,d))break}
    if(cam.z>=(old?5.4:4.2)&&!(old&&ep&&ep!=='epoque-contemporaine'))for(const v of cities){if(v.z>cam.z-1.1)break;if(route&&route.p.some(q=>q.n===v.n))continue;const x=(v.x+n*U-cam.x)*s+W/2,y=(v.y-cam.y)*s+H/2;if(x<-60||x>W+60||y<0||y>H)continue;
      const free=!boxes.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]);
      if(text(v.n,free?x+7:x,y,(v.cap?'650 13':'500 12.5')+sans,'#5E6F72',boxes,free?0:32,free)&&free){disc(x,y,v.cap?3.2:2.4,'#fff');disc(x,y,v.cap?2.4:1.7,'#5E6F72')}}
  }}

/* ----- Trajet d'une vie : des flèches de la naissance à chaque étape, dans l'ordre ----- */
/* Pour une plante : son voyage depuis son pays d'origine. Une flèche peut partir d'une étape plus ancienne (f). */
let route=null,stops=[];      // trajet affiché, étapes dessinées à l'écran : {sx,sy,r,i}
/* Logo de chaque étape (G.signes) : couleur et dessin. */
const SIGN={
  naissance:['#D6457A','M9 2.500h6v2l-1 1.200v1.800c2 .8 3.500 2.600 3.500 5V20a1.800 1.800 0 0 1-1.800 1.800H8.300A1.800 1.800 0 0 1 6.500 20v-7.500c0-2.400 1.500-4.200 3.500-5V5.700L9 4.500zM8.500 13v1.800h3V16.500h-3V18.300h3V20h4V13z'],
  mort:['#4A5560','M10 2.500h4V7h4.500v4H14v10.500h-4V11H5.500V7H10z'],
  prison:['#6A4C93','M3 3h18v2.500h-1.500V18.500H21V21H3v-2.500h1.500V5.500H3zM6.500 5.500v13H8.300v-13zM11 5.500v13h2v-13zM15.700 5.500v13h1.800v-13z'],
  bataille:['#B3261E','M3 2.500l4.500 1 5 6.300 4.800-6.300 3.700-1-.9 4.300-6 6 2.600 2.900 1.800-1.400 1.300 1.500-1.900 1.900 2.600 2.600-1.900 1.900-2.600-2.700-1.700 1.700-1.300-1.400 1.200-1.700-2.700-2.700-2.700 2.700 1.200 1.700L8.700 21 7 19.300 4.400 22l-1.900-1.900 2.600-2.600L3.200 15.600l1.300-1.500 1.800 1.400L9 12.700 3.900 7z'],
  traite:['#3D6B8C','M6 2.500h9l4.500 4.500v14.500H6zM14 4.500V8h3.500zM8.500 10.500V12h8.500v-1.500zM8.500 13.700v1.500h8.500v-1.500zM8.500 17v1.500h5V17z'],
  prix:['#B8860B','M12 2l2.200 2 3-.2.6 2.900 2.500 1.600-1.200 2.700 1.200 2.700-2.500 1.600-.6 2.900-3-.2-2.200 2-2.200-2-3 .2-.6-2.900-2.500-1.600 1.200-2.700L3.700 8.300l2.500-1.600.6-2.900 3 .2zM12 7.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z'],
  couronne:['#C08A00','M2.500 7l5 4L12 4l4.500 7 5-4-2 10.500h-15zM4.500 19h15v2.200h-15z'],
  coeur:['#D6336C','M12 21C5 15.500 2.500 12 2.500 8.300A4.900 4.900 0 0 1 12 6.500a4.900 4.900 0 0 1 9.500 1.800C21.500 12 19 15.500 12 21z'],
  foi:['#7C5CBF','M11 1.500h2v2.300h2.300v2H13V8.200l5 4.300V21h-4v-4a2 2 0 0 0-4 0v4H6v-8.500l5-4.300V5.800H8.700v-2H11zM2 15l3-2v8H2zM22 15l-3-2v8h3z'],
  etude:['#2F6F4F','M12 3.500L23 9l-11 5.500L3.500 10.200V16H1.700V9zM5.500 13l6.500 3.300 6.500-3.300v4.200c-1.700 1.900-4 2.800-6.500 2.800s-4.800-.9-6.500-2.800z'],
  musique:['#5B4BD6',KIND.musicien.d],film:['#444B9E','M3 5h2v2h2V5h10v2h2V5h2v14h-2v-2h-2v2H7v-2H5v2H3zM5 9v2h2V9zM5 13v2h2v-2zM17 9v2h2V9zM17 13v2h2v-2zM10 9v6l5-3z'],
  peinture:['#C2347F',KIND.artiste.d],livre:['#8A4B22',KIND.livre.d],
  science:['#0F7F6E','M8.500 2.500h7v2h-1.200v5l5.500 9.300a1.800 1.800 0 0 1-1.600 2.700H5.800a1.800 1.800 0 0 1-1.600-2.700l5.500-9.300v-5H8.500zM11.500 4.500v5.600L9 14.500h6l-2.500-4.400V4.500z'],
  bateau:['#1F6FA8','M11 2h1.800v2l6 8H12.800v2H21l-2.500 5.500c-1 0-1.700-.8-2.200-.8-.8 0-1.300 1.300-2.800 1.300s-1.700-1.300-2.700-1.300S9.500 20 8 20s-1.700-1.300-2.500-1.300L3 14h8v-2H5z'],
  avion:['#2B7BB9','M10.300 3.500c0-1 .7-2 1.700-2s1.700 1 1.700 2v5l8 5v2.200l-8-2.400v4.600l2.300 1.800v1.800L12 20.400l-4 1.100v-1.800l2.300-1.800v-4.600l-8 2.400v-2.200l8-5z'],
  voyage:['#C2621B','M8.500 3h7v3.500H20v13.800H4V6.500h4.500zM10.300 4.800v1.700h3.400V4.800zM6.500 9v8.800h1.700V9zM15.800 9v8.800h1.700V9z'],
  etat:['#33568A',KIND.monument.d],
  batir:['#7A6A3A','M3 21V9h4V3h10v7h4v11h-7.500v-4h-3v4zM9.500 5.500v2h1.800v-2zM12.800 5.500v2h1.800v-2zM9.500 9.500v2h1.800v-2zM12.800 9.500v2h1.800v-2zM9.500 13.500v2h1.800v-2zM12.800 13.500v2h1.800v-2zM17.500 13v2H19v-2zM5 13v2h1.500v-2z'],
  maison:['#4C8C4A','M12 3l10 8.500-1.300 1.500L19 11.600V21h-5v-6h-4v6H5v-9.400L3.300 13 2 11.500z'],
  travail:['#8C5A3C','M9 3.500h6V7h6v5.500H3V7h6zM10.800 5.300V7h2.400V5.300zM3 14h7.500v1.800h3V14H21v6.500H3z'],
  perso:[KIND.perso.c,KIND.perso.d],plante:['#8A7D00',KIND.plante.d],victime:['#1B1B1F',KIND.crime.d],point:['#1D3F87','M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z']};
for(const k in SIGN)SIGN[k][2]=new Path2D(SIGN[k][1]);
const signOf=(i,k)=>{if(CRIME.has(i.k))return {s:'victime',a:null};const [s,a]=((G.signes[i.id]||[])[k]||(k?'point':'naissance')+'|').split('|');return {s:SIGN[s]?s:'point',a:byId.get(a)||null}};
const signSvg=s=>'<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+SIGN[s][1]+'"/></svg>';
/* Le texte d'une étape : la première est la naissance, sauf pour une plante ou une affaire criminelle. */
const said=(i,q,k)=>k||q.w?q.w:T(i.k==='plante'?'origine':'naissance');
const RC='#1D3F87',yr=y=>!y?'':y<0?-y+' '+T('av. J.-C.'):String(y);
/* La longitude avance d'une étape à l'autre par le chemin le plus court, quitte à passer la ligne des 180°. */
const link=o=>({s:o.s,lk:o.a});
function makeRoute(i){const t=G.trajets[i.id];if(!t)return null;
  const o=(G.depart||{})[i.id],p=[o?{x:px(o[2]),y:py(o[1]),n:o[0],a:o[3],w:o[4],...link(signOf(i,0))}:{x:i.x,y:i.y,n:i.n,...link(signOf(i,0))}];t.forEach((a,k)=>{const f=a[5]===undefined?k:a[5],x=p[f].x;let u=px(a[2]);while(u-x>U/2)u-=U;while(u-x<-U/2)u+=U;p.push({x:u,y:py(a[1]),n:a[0],a:a[3],w:a[4],f,...link(signOf(i,k+1))})});
  return {p,t0:performance.now()+(calm.matches?-1e6:750),ms:Math.max(200,Math.min(480,3200/t.length))}}
function routeBox(){const b=[1e9,1e9,-1e9,-1e9];for(const q of route.p){b[0]=Math.min(b[0],q.x);b[1]=Math.min(b[1],q.y);b[2]=Math.max(b[2],q.x);b[3]=Math.max(b[3],q.y)}return b}
const DW=31;                   // largeur d'une pastille
const RF='650 12.5px system-ui,-apple-system,"Segoe UI",sans-serif';
/* Arrondie vers le haut quand on va vers l'est, vers le bas au retour : l'aller et le retour restent distincts. */
function curve(a,b){const dx=b.sx-a.sx,dy=b.sy-a.sy,d=Math.hypot(dx,dy),bow=Math.min(.2*d,90),mx=(a.sx+b.sx)/2+dy/d*bow,my=(a.sy+b.sy)/2-dx/d*bow;
  return {d,q:t=>[(1-t)*(1-t)*a.sx+2*t*(1-t)*mx+t*t*b.sx,(1-t)*(1-t)*a.sy+2*t*(1-t)*my+t*t*b.sy]}}
/* Place les étapes à l'écran : celles qui se touchent partagent une pastille, et chaque nom prend un côté libre. */
function layRoute(s){const out=[],boxes=[];ctx.font=RF;
  for(const e of [panel,$('.zoom'),game?game.el:null])if(e&&!e.hidden){const b=e.getBoundingClientRect();boxes.push([b.left,b.top,b.right,b.bottom])}
  /* Quand le monde se répète à l'écran, le trajet n'est dessiné qu'une fois. */
  const rb=routeBox(),n=Math.round((cam.x-(rb[0]+rb[2])/2)/U);{const g=[],at=[];
    route.p.forEach((q,i)=>{const sx=(q.x+n*U-cam.x)*s+W/2,sy=(q.y-cam.y)*s+H/2;let c=g.find(c=>Math.hypot(c.sx-sx,c.sy-sy)<24);if(!c)g.push(c={sx,sy,l:[],ns:[]});c.l.push(i);if(!c.ns.includes(q.n))c.ns.push(q.n);at.push(c)});
    /* Trois logos au plus au même endroit ; les autres sont comptés. */
    for(const c of g){c.v=c.l.length>3?[c.l[0],c.l[1]]:c.l;c.p=c.l.length-c.v.length;c.w=(c.v.length+(c.p?1:0))*DW;c.n=c.ns.slice(0,2).join(', ');boxes.push([c.sx-c.w/2-2,c.sy-20,c.sx+c.w/2+2,c.sy+16])}
    /* Un nom évite d'abord les flèches, puis se contente d'éviter les autres noms. */
    const way=[];for(let i=1;i<at.length&&!route.cast;i++)if(at[i]!==at[route.p[i].f]){const v=curve(at[route.p[i].f],at[i]),m=Math.min(60,Math.ceil(v.d/9));for(let j=1;j<m;j++)way.push(v.q(j/m))}
    for(const c of g){const w=ctx.measureText(c.n).width,r=c.w/2+6,y=c.sy,ok=[];
      for(const [x0,y0] of [[c.sx+r,y],[c.sx-r-w,y],[c.sx-w/2,y+26],[c.sx-w/2,y-30]]){const b=[x0-2,y0-8,x0+w+2,y0+8];
        if(b[0]<2||b[2]>W-2||boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))continue;
        ok.push({b,x0,y0,n:way.filter(p=>p[0]>b[0]&&p[0]<b[2]&&p[1]>b[1]&&p[1]<b[3]).length})}
      const best=ok.sort((a,b)=>a.n-b.n)[0];if(best){boxes.push(best.b);c.lx=best.x0;c.ly=best.y0}}
    out.push({g,at})}
  return {out,boxes}}
function drawRoute(rt){const now=(performance.now()-route.t0)/route.ms,last=route.p.length-1,nums=[];stops=[];ctx.lineCap=ctx.lineJoin='round';
  for(const {g,at} of rt.out){
    for(let i=1;i<=last&&!route.cast;i++){const a=at[route.p[i].f],b=at[i],f=Math.max(0,Math.min(1,now-i+1));if(a===b||!f)continue;
      const {d,q}=curve(a,b),end=Math.max(17,b.w/2+2),tb=1-Math.min(.45,end/d);
      const N=26,T=tb*f,pt=[];for(let j=0;j<=N;j++)pt.push(q(T*j/N));
      const e=pt[N],h=pt[N-3],an=Math.atan2(e[1]-h[1],e[0]-h[0]),z=Math.min(12,Math.max(7,d*.28));
      const line=()=>{ctx.beginPath();pt.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()};
      const head=()=>{ctx.beginPath();ctx.moveTo(e[0]+Math.cos(an)*2,e[1]+Math.sin(an)*2);for(const o of [.46,-.46])ctx.lineTo(e[0]-Math.cos(an+o)*z,e[1]-Math.sin(an+o)*z);ctx.closePath()};
      ctx.strokeStyle='#fff';ctx.lineWidth=5.5;line();ctx.lineWidth=3;head();ctx.stroke();
      ctx.strokeStyle=ctx.fillStyle=RC;ctx.lineWidth=2.6;line();head();ctx.fill()}
    for(const c of g){if(!c.l.some(i=>now>=i-.15))continue;
      let x=c.sx-c.w/2+DW/2;for(const i of c.v){if(now>=i-.15){badge(x,c.sy,i,i===route.on);if(!route.cast)nums.push([x,c.sy,i]);stops.push({sx:x,sy:c.sy,r:DW/2,i})}x+=DW}
      if(c.p&&now>=c.l[2]-.15){disc(x,c.sy,14.5,'#fff');disc(x,c.sy,12.5,RC);ctx.font='700 12px system-ui,-apple-system,"Segoe UI",sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('+'+c.p,x,c.sy+.5);stops.push({sx:x,sy:c.sy,r:DW/2,i:c.l[2]})}
      if(c.lx!=null){ctx.font=RF;ctx.textAlign='left';ctx.textBaseline='middle';ctx.lineWidth=4;ctx.strokeStyle='#FFFFFFF2';ctx.strokeText(c.n,c.lx,c.ly);ctx.fillStyle='#16292D';ctx.fillText(c.n,c.lx,c.ly)}}}
  /* Les numéros par-dessus tous les logos, le 1 en dernier : il reste toujours lisible. */
  for(const p of nums.sort((a,b)=>b[2]-a[2]))number(...p);
  tip();if(now<last+.2)draw()}
/* Une étape : son logo, et son numéro en haut à gauche. La naissance est toujours le numéro 1. */
function badge(x,y,i,on){const q=route.p[i],[c,,d]=SIGN[q.s];ctx.shadowColor='#16292d66';ctx.shadowBlur=5;ctx.shadowOffsetY=1;disc(x,y,on?17.5:15.5,on?'#FFC83D':'#fff');ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;disc(x,y,13.5,c);
  ctx.save();ctx.translate(x-8.5,y-8.5);ctx.scale(17/24,17/24);ctx.fillStyle='#fff';ctx.fill(d,'evenodd');ctx.restore()}
function number(x,y,i){const t=String(i+1),w=Math.max(16,t.length*7+8),u=x-11,v=y-13;ctx.beginPath();ctx.roundRect(u-w/2-1.500,v-9.500,w+3,19,9.500);ctx.fillStyle='#fff';ctx.fill();ctx.beginPath();ctx.roundRect(u-w/2,v-8,w,16,8);ctx.fillStyle=RC;ctx.fill();
  ctx.font='750 11px system-ui,-apple-system,"Segoe UI",sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,u,v+.5)}
/* Dans le jeu, une bulle nomme l'étape touchée. Hors du jeu, son paragraphe s'ouvre dans le panneau (showStep). */
const bub=$('#bub');
function tip(){const i=null,h=i==null?null:stops.find(s=>s.i===i);if(!h){bub.hidden=true;return}
  if(+bub.dataset.i!==i||bub.dataset.p!==pick.id){const q=route.p[i];bub.dataset.i=i;bub.dataset.p=pick.id;bub.style.setProperty('--c',SIGN[q.s][0]);
    bub.innerHTML='<b>'+(i+1)+'. '+esc(q.n)+'</b><small>'+esc([yr(q.a),said(pick,q,i)].filter(Boolean).join(' · '))+'</small>'}
  bub.hidden=false;const w=bub.offsetWidth,k=bub.offsetHeight,up=h.sy-k-28>(game?game.el:$('.top')).getBoundingClientRect().bottom;bub.style.transform='translate('+Math.round(Math.max(8,Math.min(W-w-8,h.sx-w/2)))+'px,'+Math.round(up?h.sy-k-26:h.sy+24)+'px)'}
function goStop(i){const q=route.p[i];fit([q.x,q.y,q.x,q.y],Math.max(7,Math.min(CRIME.has(pick.k)?17:tight()?15:9,cam.z)));markStop(i);if(!game)showStep(i);else game.stop(i)}
function markStop(i){if(route){route.on=i<0?null:i;draw()}for(const b of panel.querySelectorAll('.st'))b.classList.toggle('on',+b.dataset.st===i);const b=panel.querySelector('.st.on');if(b)b.scrollIntoView({block:'nearest'})}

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
  if(game){game.tap(x,y);return}
  if(tap0&&t-tap0.t<320&&Math.hypot(x-tap0.x,y-tap0.y)<30&&!hitPoint(x,y,6)){tap0=null;const a=toWorld(x,y),z=cam.z+1.5;const k=S(z);fly(a[0]-(x-W/2)/k,a[1]-(y-H/2)/k,z,300);return}
  tap0={x,y,t};
  if(route){const h=stops.find(h=>Math.abs(h.sx-x)<h.r+6&&Math.abs(h.sy-y)<22);if(h&&route.cast){tap0=null;meet(route.cast[h.i]);return}if(h){tap0=null;markStop(h.i);showStep(h.i);return}}
  const p=hitPoint(x,y,matchMedia('(pointer:coarse)').matches?9:4);
  if(p){tap0=null;openGroup(p.c);return}
  if(an!=null&&reigns){const e=hitEmpire(x,y);if(e)showEmpire(e);else close();return}
  const c=hitCountry(x,y);if(c)showCountry(c);else close()}
function openGroup(c){if(c.m.length===1){showOne(c.m[0]);return}
  const b=[1e9,1e9,-1e9,-1e9];for(const i of c.m){b[0]=Math.min(b[0],i.x);b[1]=Math.min(b[1],i.y);b[2]=Math.max(b[2],i.x);b[3]=Math.max(b[3],i.y)}
  /* Un groupe étalé : on s'approche. Un même lieu, ou une même ville : on donne la liste. */
  if(Math.max(b[2]-b[0],b[3]-b[1])*S(MAXZ-1)<150||cam.z>MAXZ-.6||(c.m.length<=12&&cam.z>8)){showPlace(c.m);return}
  if(sel||pick)close();fit(b,Math.min(MAXZ,cam.z+3.2))}
const zoomBy=d=>{hint();fly(cam.x,cam.y,cam.z+d,260)};
$('#zin').onclick=()=>zoomBy(1);$('#zout').onclick=()=>zoomBy(-1);$('#zall').onclick=()=>{if(!game)close();fly(px(12),py(30),minZ())};

/* ----- Panneau ----- */
const panel=$('#panel');let more={};
const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const img=(i,w)=>{const u=i.im;if(!u)return '';return u[0]==='~'?'https://commons.wikimedia.org/wiki/Special:FilePath/'+u.slice(1).replace(/width=\d+/,'width='+w):w>250?u.replace(/\/250px-/,'/500px-'):u};
const thumb=i=>'<span class="th" style="--c:'+KIND[kk(i)].c+'">'+(i.im?'<img src="'+esc(img(i,250))+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-k="'+kk(i)+'">':svg(kk(i)))+'</span>';
panel.addEventListener('error',e=>{const m=e.target;if(m.tagName!=='IMG')return;
  /* Vignette refusée : la taille au-dessus, puis l'image d'origine, puis le signe de la sorte. */
  const u=m.getAttribute('src'),n=/([?&]width=|\/)250(px-)?/.test(u)?u.replace(/([?&]width=)250/,'$1500').replace(/\/250px-/,'/500px-'):/\/thumb\/.*\/\d+px-[^/]+$/.test(u)?u.replace('thumb.wikimedia.org','upload.wikimedia.org').replace('/thumb/','/').replace(/\/[^/]+$/,''):'';
  if(n&&n!==u){m.src=n;return}
  if(m.closest('.big'))m.closest('.big').remove();else m.outerHTML=m.dataset.lk?'<em>'+m.dataset.lk+'</em>':svg(m.dataset.k)},true);
const row=i=>'<button class="it" data-id="'+esc(i.id)+'">'+thumb(i)+'<span><b>'+esc(i.t)+'</b><small>'+esc(i.s)+'</small><small>'+esc(i.n)+'</small></span></button>';
/* Livres, tableaux et films associés (wikipedis/liens.js) : une liste dans le panneau, jamais de point sur la carte. */
const LK=window.wkLiens||{o:{},r:[],a:{}},LKT=window.wkLiensTr||{o:{},r:[]},LKK={C:'Film',T:'Tableau',L:'Livre',O:'Musique et scène'};
function lien(i){const r=LK.r[i],o=LK.o[r[0]],t=LKT.o[r[0]]||[],n=LKT.r[i]||[],own=!/^x:/.test(r[0]),title=t[0]||o[1],who=n[1]||r[2],l=LANG==='fr'&&o[6]?'fr':LANG==='es'&&o[7]?'es':o[5]?'en':'fr';
  const im=r[3]||(own&&byId.get(r[0])&&byId.get(r[0]).im?img(byId.get(r[0]),250):o[4]),u=l==='fr'?o[6]:l==='es'?o[7]:o[5];
  return (own?'<button class="it lk" data-oe="'+esc(r[0])+'" data-t="'+esc(title)+'">':'<a class="it lk" href="https://'+l+'.wikipedia.org/wiki/'+encodeURIComponent(u.replace(/ /g,'_'))+'" target="_blank" rel="noopener">')
    +'<span class="th'+(r[3]&&/ytimg/.test(r[3])?' ws':'')+'">'+(im?'<img src="'+esc(im)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-lk="'+esc(T(LKK[o[0]]))+'">':'<em>'+T(LKK[o[0]])+'</em>')+'</span><span><b>'+esc(who?who+' · '+title:title)+'</b><small>'+esc([T(LKK[o[0]]),t[1]||o[2],t[2]||o[3]].filter(Boolean).join(' · '))+(own?'':' ↗')+'</small><small class="pn">'+esc(n[0]||r[1])+'</small></span>'+(own?'</button>':'</a>')}
/* k : combien en montrer d'abord. */
function liens(id,k){const a=LK.a[id];if(!a||!a.length)return '';more.lk=a;const n=a.length<=k+2?a.length:k;
  return '<h3 class="sec"><svg class="bk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20"/></svg><span>'+T('Livres, tableaux et films')+'</span><span>'+fmt(a.length)+'</span></h3>'+a.slice(0,n).map(lien).join('')+(n<a.length?'<button class="more" data-more="lk" data-n="'+n+'">'+T('Voir les {n} suivants',{n:fmt(a.length-n)})+'</button>':'')}
function open(title,sub,body){hint();if(own&&!opening){keepSheet();body='<button class="bk0" data-own="1">← '+esc(own.n)+'</button>'+body}route=null;emp=null;stops=[];panel.classList.remove('full');panel.hidden=false;panel.innerHTML='<button class="grab" aria-label="'+T('Agrandir ou réduire la liste')+'"></button><div class="ph"><div><h2 id="pt" tabindex="-1">'+esc(title)+'</h2><p>'+sub+'</p></div><button class="x" aria-label="'+T('Fermer')+'">'+X+'</button></div><div class="pb">'+body+'</div>';
  sheet()}
/* Hauteur du panneau sur téléphone, une fois son mouvement fini (mêmes valeurs que dans la feuille de style). */
function sheetH(){return H*(panel.classList.contains('full')?.86:.48)}
function sheet(){document.documentElement.style.setProperty('--sheet',!panel.hidden&&panel.offsetWidth>W*.8&&!panel.classList.contains('full')?Math.round(sheetH())+'px':'0px')}
/* Dans un pays, ses symboles (le quetzal au Guatemala) viennent en premier. */
const symb=(i,c)=>(G.symboles[i.id]||[]).includes(c);
function list(all,pays){let l=all.filter(i=>listed(i));const sy=l.filter(i=>symb(i,pays));if(sy.length)l=l.filter(i=>!sy.includes(i));const g=ORDER.map(k=>[k,l.filter(i=>kk(i)===k)]).filter(x=>x[1].length);
  const top=sy.length?'<h3 class="sec"><span class="dot" style="--c:#B8860B"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.400 1.200 6.400L12 17.200l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z"/></svg></span><span>'+T(sy.length>1?'Symboles du pays':'Symbole du pays')+'</span></h3>'+sy.map(row).join(''):'';
  if(!l.length&&!top)return '<p class="none">'+(all.length?T('Rien ici sur cette carte. Touche encore son bouton, en haut, pour voir les {n} articles du pays.',{n:fmt(all.length)}):T('Aucun article de Wikipedis ici pour l’instant.'))+'</p>';
  const cut=g.length>1?6:30;
  return top+g.map(([k,a])=>{const n=a.length<=cut+2?a.length:cut;more[k]=a;return '<h3 class="sec">'+dot(k)+'<span>'+KIND[k].n+'</span><span>'+fmt(a.length)+'</span></h3>'+a.slice(0,n).map(row).join('')+(n<a.length?'<button class="more" data-more="'+k+'" data-n="'+n+'">'+T('Voir les {n} suivants',{n:fmt(a.length-n)})+'</button>':'')}).join('')}
/* ----- Les régimes d'un pays (regimes.json) : chacun regroupe ses dirigeants, ce qui s'y est passé et ses autres figures ----- */
let regs=null;const PAST=new Set(['person','ecrivain','artiste','musicien','date','invention','monument','empire']);
const inPast=i=>PAST.has(i.k)&&!!G.temps[i.id];
/* Les régimes d'une personne au pouvoir dans ce pays : par les années notées à la main, sinon par ses années de règne. */
function rules(i,g){const t=G.regnes[i.id];if(!t)return [];const n=g.r.length,end=k=>k+1<n?g.r[k+1][0]:1e9,o=[],x=g.x[i.id];
  if(!x&&!t[3].split(' ').some(e=>e&&g.e.includes(e)))return o;
  for(let k=0;k<n;k++){const a=k?g.r[k][0]:-1e9,b=end(k);if(x?x.some(y=>y>=a&&y<b):t[0]===t[1]?t[0]>=a&&t[0]<b:t[0]<b&&t[1]>a&&!brief(Math.min(t[1],b)-Math.max(t[0],a),t[1]-t[0]))o.push(k)}return o}
/* Un an ou deux d'un long règne ne comptent pas : Charles Quint va dans l'Allemagne de la Réforme seulement. */
const brief=(d,all)=>d<=2&&all>=d*4;
const regimeOf=(g,y)=>{let k=0;while(k+1<g.r.length&&g.r[k+1][0]<=y)k++;return k};
/* Une personne se range à l'époque de sa vie active, autour de 35 ans. */
const activeAt=i=>{const t=G.temps[i.id];return PERS.has(i.k)?Math.min(t[0]+35,t[1]||1e9):t[0]};
/* near : événements et personnes à ranger ; at : année du bloc à ouvrir ; a, b : ne garder que ces années. */
function regimes(c,near,at,a,b){const g=regs&&regs[c];if(!g)return null;const seen=new Set(),B=g.r.map(()=>({o:[],d:[],v:[],m:[],p:[],g:[],a:[]})),last=g.r.length-1;
  for(const i of items){if(!G.regnes[i.id]||!listed(i))continue;for(const k of rules(i,g)){B[k].o.push(i);seen.add(i.id)}}
  for(const i of near){if(seen.has(i.id)||!inPast(i))continue;seen.add(i.id);const q=kk(i);B[regimeOf(g,activeAt(i))][PERS.has(i.k)?arts(i)?'a':'v':GUERRES.has(i.id)?'g':q==='monument'?'m':q==='empire'?'p':'d'].push(i)}
  const by=f=>(x,y)=>f(x)-f(y),now=at==null?last:regimeOf(g,at),L=[];
  for(let k=last;k>=0;k--){const A=k?g.r[k][0]:-1e9,Z=k<last?g.r[k+1][0]:1e9;if(a!=null&&!(A<b&&Z>a))continue;const q=B[k],n=q.o.length+q.d.length+q.v.length+q.m.length+q.p.length+q.g.length+q.a.length;if(n)L.push([k,q,n])}
  if(at!=null){const j=L.findIndex(x=>x[0]===now);if(j>0)L.unshift(...L.splice(j,1))}
  const h=L.map(([k,q,n],j)=>{const u=g.r[k],e=k<last?g.r[k+1][0]:null;q.o.sort(by(i=>G.regnes[i.id][0]));q.d.sort(by(activeAt));q.v.sort(by(activeAt));q.m.sort(by(activeAt));q.g.sort(by(activeAt));q.a.sort(by(activeAt));
    const part=(t,key,l,f)=>l.length?'<h4>'+T(t)+'</h4>'+some('r'+k+':'+key,l,f):'';
    return '<details class="rgm"'+(j?'':' open')+'><summary><span><b>'+esc(u[LANG==='en'?2:LANG==='es'?3:1])+'</b><small>'+(k?e==null?T('depuis {a}',{a:yy(u[0])}):yy(u[0])+' – '+yy(e):T(e>=0&&e<1000?'jusqu’à l’{a}':'jusqu’en {a}',{a:yy(e)}))+'</small></span><i>'+fmt(n)+'</i></summary>'
      +part('Empires et civilisations','p',q.p.sort(by(activeAt)))+part('Les dirigeants','o',q.o,who)+part('Les autres figures clés','v',q.v)+part('Les guerres et batailles','g',q.g)+part('Les penseurs et artistes','a',q.a)+part('Les autres grandes dates','d',q.d)+part('Les monuments','m',q.m)+'</details>'}).join('');
  return h&&{h,seen}}
const count=n=>n?T(n>1?'{n} articles':'{n} article',{n:fmt(n)}):T('Aucun article pour l’instant');
let view=null;
function showCountry(c,keep){const p=G.pays[c];if(!p)return;sel=c;pick=null;const all=byCountry.get(c)||[],l=all.filter(i=>listed(i));
  view=()=>showCountry(c,true);more={};const g=regimes(c,l.filter(i=>!symb(i,c))),rest=g?all.filter(i=>!g.seen.has(i.id)):all,sup=g?[...g.seen].filter(i=>!l.some(x=>x.id===i)).length:0,h=!g||rest.some(i=>listed(i))?list(rest,c):'';
  const lk=liens(LK.a['pays-'+c]?'pays-'+c:'emp-p'+c,6);
  const cut=g&&/^<h3 class="sec"><span class="dot" style="--c:#B8860B">/.test(h)?h.indexOf('<h3 class="sec">',5):0;/* Le symbole du pays reste en premier. */
  open(p[0],count(l.length+sup)+(l.length<all.length&&l.length?' '+T('sur {n}',{n:fmt(all.length+sup)}):''),g?(cut>0?h.slice(0,cut)+g.h+lk+h.slice(cut):cut<0?h+g.h+lk:g.h+lk+h):h+lk);
  if(!keep){const s=(fine||base).by.get(c);if(s)fit(s.main,6.5)}draw()}
function showPlace(m){/* Carte Culture : les tableaux et les livres d'ici viennent avec. */
  if(map==='culture'&&an==null){const R=Math.max(26/S(),.35),has=new Set(m.map(i=>i.id));m=m.concat(items.filter(i=>mute(i)&&listed(i)&&!has.has(i.id)&&m.some(j=>Math.abs(j.x-i.x)<R&&Math.abs(j.y-i.y)<R)))}
  sel=null;pick=null;const f={};for(const i of m)f[i.n]=(f[i.n]||0)+1;const top=Object.keys(f).sort((a,b)=>f[b]-f[a])[0].split(',')[0].split(' (')[0];
  view=null;more={};open(top,count(m.length)+(Object.keys(f).length>1?' '+T('ici et tout près'):''),list(m));draw()}
function showOne(i,go){i=byId.get(i.id);pick=i;sel=null;view=null;const c=i.c.length===1&&G.pays[i.c[0]];
  {const C=castOf(i);if(C.length){showCast(i,C);return}}
  if(G.trajets[i.id]){showLife(i,c);return}
  open(i.t,'<span style="display:inline-flex;align-items:center;gap:7px;vertical-align:middle">'+dot(kk(i))+KIND[i.k==='danse'?'danse':kk(i)].un+'</span>','<div class="one">'+(i.im?'<div class="big"><img src="'+esc(img(i,500))+'" alt="" referrerpolicy="no-referrer"></div>':'')+(i.s?'<p style="margin:0 0 12px">'+esc(i.s)+'</p>':'')
    +'<p class="where"><svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 4.7 7 13 7 13s7-8.3 7-13a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z"/></svg><span><small>'+KIND[i.k].ou+'</small>'+esc(i.n)+'</span></p>'+(G.musees[i.id]?'<p class="where"><svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+KIND.monument.d+'"/></svg><span><small>'+T('Où le voir aujourd’hui')+'</small>'+esc(G.musees[i.id])+'</span></p>':'')+(G.symboles[i.id]?'<p class="where sy"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.400 1.200 6.400L12 17.200l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z"/></svg><span><small>'+T('Symbole de')+'</small>'+G.symboles[i.id].map(c=>esc(G.pays[c][0])).join(', ')+'</span></p>':'')+'<button class="go" data-read="'+esc(i.id)+'">'+T('Lire l’article')+'</button>'+(c?'<button class="go2" data-pays="'+i.c[0]+'">'+T('Voir tous les articles : {p}',{p:esc(c[0])})+'</button>':'')+liens(i.id,4)+'</div>');
  if(go){const z=G.zones[i.id];if(z){const b=[1e9,1e9,-1e9,-1e9];for(const q of z)for(const p of q){const x=px(p[0]),y=py(p[1]);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}fit(b,5)}else fit([i.x,i.y,i.x,i.y],5.4)}
  else{const p=toScreen(i.x,i.y),r=room();let x=p[0];const wd=U*S();while(x<0)x+=wd;while(x>W)x-=wd;if(p[1]>r.b-10||p[1]<r.t+50||x<r.l||x>r.r)fit([i.x,i.y,i.x,i.y],cam.z)}
  draw()}
/* Une personne : son trajet sur la carte, et ses étapes dans le panneau. */
/* Toucher un livre : ses personnages sur la carte, chacun là où commence son histoire. Toucher un personnage : sa fiche et son trajet.
   Un album de Tintin n'a que Tintin, avec le parcours de cet album. */
const castOf=b=>b.k!=='livre'?[]:((G.heros||{})[b.id]||[]).map(h=>byId.get(h)).filter(Boolean).map(j=>({j,t:j.t,s:j.s.split(' · ')[0],n:j.n,x:j.x,y:j.y})).concat(
  !(G.heros||{})[b.id]&&G.trajets[b.id]&&G.depart[b.id]?[{j:b,t:'Tintin',s:T('Son parcours dans cet album'),n:G.depart[b.id][0],x:px(G.depart[b.id][2]),y:py(G.depart[b.id][1])}]:[]);
const meet=m=>m.j.k==='livre'?(pick=m.j,sel=null,showLife(m.j,null)):showOne(m.j);
function showCast(i,C){open(i.t,'<span class="kd">'+dot(i.k)+KIND[i.k].un+'</span>','<div class="one"><div class="who">'+thumb(i)+'<div>'+(i.s?'<p>'+esc(i.s)+'</p>':'')+'<button class="go" data-read="'+esc(i.id)+'">'+T('Lire l’article')+'</button></div></div>'
    +'<p class="where"><svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+SIGN.livre[1]+'"/></svg><span><small>'+KIND.livre.ou+'</small>'+esc(i.n)+'</span></p>'
    +'<div class="lh"><h3>'+T(C.length>1?'Ses personnages':'Son personnage')+'</h3></div>'
    +C.map((m,k)=>'<button class="it" data-cast="'+k+'"><span class="th" style="--c:'+KIND.perso.c+'">'+svg('perso')+'</span><span><b>'+esc(m.t)+'</b><small>'+esc(m.s)+'</small><small>'+esc(m.n)+'</small></span></button>').join('')+liens(i.id,4)+'</div>');
  route={cast:C,p:C.map(m=>({x:m.x,y:m.y,n:m.t,s:'perso'})),t0:performance.now()-1e6,ms:200};fitRoute();draw()}
/* Depuis un personnage : revenir à son livre, ou à ses livres. */
function story(i){if(!FIC.has(i.k))return '';const H=i.k==='livre'?[i.id]:Object.keys(G.heros||{}).filter(b=>G.heros[b].includes(i.id));
  return H.map(h=>byId.get(h)).filter(Boolean).map(j=>'<button class="sl" data-one="'+esc(j.id)+'" style="--c:'+KIND[j.k].c+'">'+svg(j.k)+'<span>'+esc(j.t)+'</span></button>').join('')}
function showLife(i,c){const r=makeRoute(i),st=(k,q,w)=>'<li><button class="st" data-st="'+k+'"><i style="--c:'+SIGN[q.s][0]+'">'+signSvg(q.s)+'<em>'+(k+1)+'</em></i><span><b>'+esc(q.n)+'</b><small>'+esc([yr(q.a),w].filter(Boolean).join(' · '))+'</small></span></button>'+(q.lk?'<button class="sl" data-read="'+esc(q.lk.id)+'" style="--c:'+KIND[kk(q.lk)].c+'">'+svg(kk(q.lk))+'<span>'+esc(q.lk.t)+'</span></button>':'')+'</li>';
  open(i.k==='livre'?'Tintin':i.t,'<span class="kd">'+dot(i.k==='livre'?'perso':kk(i))+KIND[i.k==='livre'?'perso':kk(i)].un+'</span>','<div class="one"><div class="who">'+thumb(i)+'<div>'+(i.s?'<p>'+esc(i.k==='livre'?i.t+' · '+i.s:i.s)+'</p>':'')+'<button class="go" data-read="'+esc(i.id)+'">'+T('Lire l’article')+'</button></div></div>'+(G.regnes[i.id]?'<p class="rg"><span class="cr"></span><span><b>'+esc(G.regnes[i.id][2])+'</b><small>'+span(G.regnes[i.id])+'</small></span></p>':'')
    +story(i)+'<div class="lh"><h3>'+T(i.k==='plante'?'Son voyage':CRIME.has(i.k)?'Les victimes, dans l’ordre':FIC.has(i.k)?'L’histoire, étape par étape':'Les étapes de sa vie')+'</h3><button data-st="all">'+T('Tout le trajet')+'</button></div><ol class="life">'+r.p.map((q,k)=>st(k,q,said(i,q,k))).join('')+'</ol>'
    +(c?'<button class="go2" data-pays="'+i.c[0]+'">'+T('Voir tous les articles : {p}',{p:esc(c[0])})+'</button>':'')+liens(i.id,4)+'</div>');
  route=r;fitRoute();draw();loadBios()}
/* Biographies par étapes (wikipedis/bios.js, généré), chargées avec la première personne touchée. Bloc « et » : numéro de l'étape, 0 = introduction et naissance. */
let bios=null,biosOk=false;
function loadBios(){if(!bios)bios=new Promise(ok=>{const s=document.createElement('script');s.src='../wikipedis/bios'+(LANG==='fr'?'':'-'+LANG)+'.js';s.onload=s.onerror=()=>{biosOk=true;ok()};document.head.append(s)});return bios}
const bioOf=(id,k)=>((window.wkBios&&window.wkBios[id]||{}).blocks||[]).filter(b=>b.t==='p'&&b.et===k);
const runs=b=>Array.isArray(b.r)?b.r.map(([t,s,id])=>{const x=/b/.test(s||'')?'<strong>'+esc(t)+'</strong>':esc(t);return id?'<a href="../wikipedis/#'+esc(id)+'" data-read="'+esc(id)+'" data-t="'+esc(t)+'">'+x+'</a>':x}).join(''):esc(b.x);
/* Une étape seule : son paragraphe, puis les liens vers la biographie complète, la bataille ou l'œuvre (les personnes citées sont déjà des liens dans le texte). */
function showStep(k){const i=pick,rt=route,n=rt.p.length,q=rt.p[k],fic=FIC.has(i.k),B=fic?[{x:said(i,q,k)}]:bioOf(i.id,k),lk=new Map();if(q.lk)lk.set(q.lk.id,q.lk.t);
  for(const b of B)for(const [t,,id] of b.r||[])if(id&&id!==i.id&&!lk.has(id)&&!/^(hist|pers|philo)-/.test(id))lk.set(id,(byId.get(id)||{t}).t);
  open(q.n,'<span class="kd"><i class="sg" style="--c:'+SIGN[q.s][0]+'">'+signSvg(q.s)+'<em>'+(k+1)+'</em></i><span>'+esc([yr(q.a),fic?'':said(i,q,k)].filter(Boolean).join(' · '))+'<small>'+esc(i.t)+'</small></span></span>',
    '<div class="one stp">'+B.map(b=>'<p>'+runs(b)+'</p>').join('')+'<button class="go" data-read="'+esc(i.id)+'">'+T(i.k==='plante'?'Lire l’article':CRIME.has(i.k)||fic?'Lire l’article complet':'Lire la biographie complète')+'</button>'
    +[...lk].map(([id,t])=>{const j=byId.get(id);return '<button class="sl" data-read="'+esc(id)+'" data-t="'+esc(t)+'" style="--c:'+(j?KIND[kk(j)].c:'#6E5B4B')+'">'+(j?svg(kk(j)):'')+'<span>'+esc(t)+'</span></button>'}).join('')
    +'<div class="sn"><button data-go="'+(k-1)+'"'+(k?'':' disabled')+'>'+T('← Avant')+'</button><button data-life>'+T('Toutes les étapes')+'</button><button data-go="'+(k+1)+'"'+(k<n-1?'':' disabled')+'>'+T('Après →')+'</button></div></div>');
  route=rt;route.on=k;draw();
  if(!biosOk&&!fic)loadBios().then(()=>{if(route===rt&&rt.on===k&&!panel.hidden&&panel.querySelector('.stp'))showStep(k)})}
function fitRoute(){const b=routeBox(),m=46/S(Math.max(minZ(),2));/* Sur téléphone, on laisse la place des boutons de zoom, à droite. */
  const d=W<700?Math.min(m*1.3,(b[2]-b[0])*.2):0;fit([b[0],b[1]-Math.min(m,(b[3]-b[1])*.12),b[2]+d,b[3]],CRIME.has(pick.k)||tight()?15:route.cast?5.5:7)}
function close(){if(panel.hidden&&!sel&&!pick&&!emp&&!own)return;panel.hidden=true;sel=pick=view=route=emp=null;stops=[];unown();sheet();clamp();draw()}
panel.addEventListener('click',e=>{const t=e.target.closest('button,a[data-read]');if(!t)return;if(t.tagName==='A')e.preventDefault();
  if(t.classList.contains('x'))close();
  else if(t.dataset.st==='all'){markStop(-1);fitRoute()}
  else if(t.dataset.st)goStop(+t.dataset.st);
  else if(t.dataset.own)back();
  else if(t.dataset.id){moveTo(t.dataset.id);read(t.dataset.id)}
  else if(t.dataset.oe){moveTo(t.dataset.oe);read(t.dataset.oe,t.dataset.t)}
  else if(t.dataset.read)read(t.dataset.read,t.dataset.t);
  else if(t.dataset.go)goStop(+t.dataset.go);
  else if(t.dataset.cast)meet(route.cast[+t.dataset.cast]);
  else if('life' in t.dataset)pick.k==='livre'?showLife(pick,null):showOne(pick);
  else if(t.dataset.one){moveTo(t.dataset.one);showOne({id:t.dataset.one},true)}
  else if(t.dataset.emp)showEmpire(reigns.by.get(t.dataset.emp),true);
  else if(t.dataset.an)showYear();
  else if(t.dataset.pays){if(an!=null)setYear(null);showCountry(t.dataset.pays)}
  else if(t.dataset.more){const a=more[t.dataset.more],n=+t.dataset.n,m=Math.min(a.length,n+40),h=a.slice(n,m).map(a.f||(t.dataset.more==='lk'?lien:'euk'.includes(t.dataset.more)?swatch:/(^|:)o$/.test(t.dataset.more)?who:row)).join('');t.insertAdjacentHTML('beforebegin',h);if(m<a.length){t.dataset.n=m;t.textContent=T('Voir les {n} suivants',{n:fmt(a.length-m)})}else t.remove()}});
/* Téléphone : tirer la poignée agrandit, réduit ou ferme la liste. */
{let y0=null,h0=0;
  panel.addEventListener('pointerdown',e=>{if(!e.target.closest('.grab,.ph')||e.target.closest('.x')||panel.offsetWidth<W*.8)return;y0=e.clientY;h0=panel.offsetHeight;e.target.setPointerCapture(e.pointerId);panel.style.transition='none'});
  panel.addEventListener('pointermove',e=>{if(y0==null)return;panel.style.height=Math.max(80,Math.min(H*.88,h0+y0-e.clientY))+'px'});
  const end=e=>{if(y0==null)return;const d=y0-e.clientY,full=panel.classList.contains('full');y0=null;panel.style.height=panel.style.transition='';
    if(Math.abs(d)<6){if(e.target.closest('.grab'))panel.classList.toggle('full')}else if(d>50)panel.classList.add('full');else if(d<-50){if(full)panel.classList.remove('full');else{close();return}}
    setTimeout(sheet,260)};
  panel.addEventListener('pointerup',end);panel.addEventListener('pointercancel',end)}

/* ----- Lecture : l'article dans une fenêtre de Géopolitis -----
   La page Wikipedis est dans un cadre, sans son en-tête ni ses boutons. Ses liens restent dans la fenêtre : chaque article ouvert
   est une étape de l'historique, donc « Retour » (ou le retour du téléphone) revient à l'article d'avant, puis à la carte. */
const rd=$('#read'),RCSS=':root{--accent:#0066FF;--accent-2:#1F7CFF;--bg:#F3F7FB}.top,.crumb,.msed,.mnote.add{display:none!important}body{padding-top:0!important}';
let fr=null,ret=null,ready=false;
const page=id=>new URL('../wikipedis/#'+(id.startsWith('auteur/')?'auteur/'+encodeURIComponent(id.slice(7)):id),location.href).href;
const lire=()=>history.state&&history.state.lire?history.state:null;
function title(){const s=lire();if(!s)return;const j=byId.get(s.lire);$('#rt').textContent=j?j.t:s.t||(ready?fr.contentDocument.title.replace(/ · Wikipedis$/,''):'')}
/* Montre l'article de l'étape courante de l'historique. */
function turn(){const s=lire();if(!s)return;rd.hidden=false;$('#map0').hidden=s.n<2;title();
  if(!fr){fr=document.createElement('iframe');fr.title=T('Article');fr.style.opacity=0;fr.src=page(s.lire);fr.onload=dress;$('#rf').append(fr);return}
  if(!ready)return;
  const w=fr.contentWindow,go=()=>{title();w.scrollTo(0,s.y||0)};
  if(w.location.href===page(s.lire))go();else{w.addEventListener('hashchange',()=>setTimeout(go),{once:true});w.location.replace(page(s.lire))}}
function dress(){let d;try{d=fr.contentDocument;const s=d.createElement('style');s.textContent=RCSS;d.head.append(s)}catch(x){fr.style.opacity=1;return}
  ready=true;fr.style.opacity=1;
  d.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href'),m=/^\.\.\/geographis\/#(.+)/.exec(h);
    if(m){e.preventDefault();const id=decodeURIComponent(m[1]);shut(()=>{location.hash='#'+id});return}
    if(h[0]!=='#')return;e.preventDefault();e.stopPropagation();const id=decodeURIComponent(h.slice(1));if(id)read(id,a.textContent.trim())},true);
  d.addEventListener('keydown',e=>{if(e.key==='Escape'&&!/INPUT|TEXTAREA/.test(e.target.tagName)&&!e.target.isContentEditable)history.back()});
  turn()}
function read(id,t){const s=rd.hidden?null:lire();
  if(s){if(s.lire===id)return;if(ready)history.replaceState({...s,y:fr.contentWindow.scrollY},'')}else ret=document.activeElement;
  history.pushState({lire:id,t:byId.has(id)||id.startsWith('auteur/')?'':t||'',n:s?s.n+1:1},'');turn();if(!s)$('#back').focus({preventScroll:true})}
function leave(){if(rd.hidden)return;rd.hidden=true;if(ret&&ret.isConnected)ret.focus({preventScroll:true})}
/* Retour direct à la carte, quel que soit le nombre d'articles ouverts. */
let after=null;
if(lire())history.replaceState(null,'');/* page rechargée pendant une lecture */
function shut(f){const s=lire();after=f||null;if(s)history.go(-s.n);else leave()}
$('#back').onclick=()=>lire()?history.back():leave();$('#map0').onclick=()=>shut();
rd.addEventListener('click',e=>{if(e.target===rd)shut()});
addEventListener('popstate',()=>{if(lire())turn();else{leave();const f=after;after=null;if(f)f()}});
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!rd.hidden)$('#back').click();else if(!$('#res').hidden)hideRes();else if(game)game.quit();else close()});

/* ----- Filtres ----- */
const chips=$('#chips');
let sub=false;                 // sous-menu ouvert
let fold=false,choix=null;     // menu replié sur le bouton choisi ; sous-thème choisi
function choose(k){choix=k;kinds().forEach(i=>!k||i===k?on.add(i):on.delete(i));on.has('crime')?on.add('resolu'):on.delete('resolu');cache.clear()}
function drawChips(){const all=!choix;chips.hidden=map==='monde'||!sub;drawMaps();
  chips.innerHTML='<button class="chip all" data-f="" aria-pressed="'+all+'">'+T('Tout')+'</button>'+kinds().map(k=>'<button class="chip" data-f="'+k+'" aria-pressed="'+(all||k===choix)+'">'+dot(k)+nom(k)+'</button>').join('')}
chips.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;choose(b.dataset.f||null);
  /* Un sous-thème choisi : le menu se replie, il reste le thème et le sous-thème. */
  sub=false;fold=true;drawChips();top_();maps.querySelector(choix?'.sk':'[aria-pressed=true]').focus({preventScroll:true});if(view)view();draw()});

/* ----- Choix de la carte ----- */
const maps=$('#maps');
/* Sablier, feuille, masque. */
const MI={histoire:'M6 2.500h12v2h-1.200v2.700c0 1.900-1.300 3.300-2.900 4.800 1.600 1.500 2.900 2.900 2.900 4.800v2.700H18v2H6v-2h1.200v-2.700c0-1.900 1.300-3.300 2.900-4.800-1.600-1.500-2.900-2.900-2.900-4.800V4.500H6z',nature:KIND.plante.d,culture:KIND.tradition.d,hs:''};
const AR='<span class="ar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.500l6 6 6-6"/></svg></span>';
function drawMaps(){
  if(!maps.firstChild)maps.innerHTML=Object.keys(MI).map(m=>'<button data-m="'+m+'"'+(m==='hs'?' aria-label="'+T('Hors sujet')+'"':'')+'>'+(MI[m]?'<svg class="mi" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+MI[m]+'"/></svg>':'')+'<span class="ml">'+T(MAPS[m][0])+'</span>'+AR+'</button>').join('')+'<button class="sk" hidden></button>';
  for(const b of maps.querySelectorAll('[data-m]')){const o=b.dataset.m===map;b.setAttribute('aria-pressed',o);b.setAttribute('aria-expanded',o&&sub);b.classList.toggle('fil',o&&!!choix&&!fold);b.title=o&&fold?T('Revoir la recherche et les autres boutons'):b.dataset.m==='hs'?T('Hors sujet'):T('Flèche : choisir ce qui est montré')}
  const s=maps.lastChild;s.hidden=!(fold&&choix);s.setAttribute('aria-expanded',sub);if(choix)s.innerHTML=dot(choix)+'<span class="ml">'+nom(choix)+'</span>'+AR;
  $('.top').classList.toggle('fold',fold);if(fold)hideRes()}
/* Changer de carte. La date choisie reste quand les deux cartes ont une frise. */
function setMap(m,keep){if(!MAPS[m])return;map=m;fold=m!=='monde';choix=null;ORDER.forEach(k=>k!=='perso'&&on.add(k));people=null;cache.clear();
  if(!TIMED.has(m)){an=null;bar='';setEp(null);sub=sub&&m!=='monde'}else wantEmpires();
  drawTime();drawChips();chips.scrollLeft=0;top_();if(!keep)close();address();draw()}
function toggleSub(m){if(map!==m){sub=true;setMap(m)}else{sub=!sub;fold=true;drawChips();top_()}}
maps.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;hint();stop();const m=b.dataset.m;
  if(!m||e.target.closest('.ar'))toggleSub(m||map);
  else if(map===m&&fold){fold=sub=false;drawChips();top_()}   // le menu se redéploie
  else if(map===m)setMap('monde');else{sub=false;setMap(m)}});
maps.addEventListener('keydown',e=>{const b=e.target.closest('[data-m]');if(b&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();if(e.key==='ArrowDown'?!(sub&&map===b.dataset.m):sub&&map===b.dataset.m)toggleSub(b.dataset.m)}});
let wait=0;
function address(now){clearTimeout(wait);const f=()=>{try{history.replaceState(history.state,'',map==='monde'?location.pathname+location.search:'#'+(map==='histoire'&&ep||map)+(an!=null?'-'+an:''))}catch(e){}};now?f():wait=setTimeout(f,300)}
function top_(){document.documentElement.style.setProperty('--top',Math.round($('.top').getBoundingClientRect().bottom)+'px');document.documentElement.style.setProperty('--tl',tlH()+'px')}

/* ----- Le temps : cartes Histoire et Culture ----- */
let an=null,reigns=null,emp=null,playing=0;
const NOW=new Date().getFullYear(),SCALE=[[-3000,0],[-1000,.13],[0,.28],[500,.36],[1000,.45],[1500,.6],[1800,.77],[1900,.88],[NOW,1]];
/* Les cinq époques : chacune son curseur, ses contours fins, ses peuples, ses villes et ses routes (epoque-*.json, reperes.json).
   at : année montrée à l'ouverture  s : échelle du curseur  tk : repères écrits dessous */
const EPOQUES={
  prehistoire:{n:'Préhistoire',at:-20000,s:[[-300000,0],[-60000,.26],[-20000,.45],[-10000,.65],[-5000,.85],[-3000,1]],tk:[-300000,-60000,-20000,-10000,-5000,-3000]},
  antiquite:{n:'Antiquité',at:117,s:[[-3000,0],[-1000,.3],[476,1]],tk:[-3000,-1000,-500,1,476]},
  'moyen-age':{n:'Moyen Âge',at:800,s:[[476,0],[1492,1]],tk:[476,800,1000,1200,1492]},
  'temps-modernes':{n:'Temps modernes',at:1600,s:[[1492,0],[1789,1]],tk:[1492,1550,1600,1650,1700,1789]},
  'epoque-contemporaine':{n:'Époque contemporaine',at:1914,s:[[1789,0],[NOW,1]],tk:[1789,1850,1900,1950,2000]}};
let ep=null,rep=null;         // époque choisie, repères (villes, routes, glaces)
/* La petite frise : trois époques, et « tout » pour la frise complète. Le Moyen Âge et les Temps modernes partagent un curseur ; les contours changent en 1492. */
const FRISE={
  antiquite:{n:'Antiquité',at:117,d:'M12 2.500L22 8v2H2V8zM4.500 11.500H7v6H4.500zM10.700 11.500h2.600v6h-2.600zM17 11.500h2.500v6H17zM3 18.800h18v2.700H3z'},
  milieu:{n:'Moyen Âge et Temps modernes',at:1250,s:[[476,0],[1492,.55],[1789,1]],tk:[476,800,1100,1492,1650,1789],d:'M3 3h3v2.500h2.500V3h7v2.500H18V3h3v6l-2 1.500V21h-4.500v-4.500a2.500 2.500 0 0 0-5 0V21H5V10.500L3 9z'},
  'epoque-contemporaine':{n:'Époque contemporaine',at:1914,d:'M3 21V10l5.500 3.500V10l5.500 3.500V3h4.500l1 10.500H21V21zM6.500 16v2.500h2.500V16zM11 16v2.500h2.500V16zM15.500 16v2.500H18V16z'}};
let bar='';                   // '' : petite frise seule ; une clé de FRISE ; 'tout'
/* Un empire ouvert a sa propre frise, de son début à sa fin (own) : {id, n, a, z, s, tk, fix, dom, more, top}. fix : garder les contours choisis (frise complète, ou peuple connu d'une seule époque). */
let own=null;
const epoque=y=>y<-3000?'prehistoire':y<476?'antiquite':y<1492?'moyen-age':y<1789?'temps-modernes':'epoque-contemporaine';
function owned(e){const fix=/^x/.test(e.id)||bar==='tout'&&!ep;let a=e.a,z=Math.min(e.b-1,NOW);if(/^x/.test(e.id)&&ep){a=Math.max(a,EPOQUES[ep].s[0][0]);z=Math.min(z,EPOQUES[ep].s.at(-1)[0])}z=Math.max(z,a+1);
  const n=z-a,w=[1,2,5,10,20,25,50,100,200,250,500,1000,2000,5000,10000,50000].find(w=>n/w<=4)||1e5,tk=[a];for(let y=Math.ceil((a+n*.13)/w)*w;y<z-n*.13;y+=w)tk.push(y);tk.push(e.b>NOW?NOW:e.b);
  return {id:e.id,n:e.n,a,z,s:[[a,0],[z,1]],tk,fix}}
/* Fermer la fiche d'un empire : la frise de l'époque revient, à la même date. */
function unown(){if(!own)return;own=null;if(an==null)return;const k=epoque(an);bar=k==='prehistoire'?'tout':FRISE[k]?k:'milieu';people=null;setEp(k);wantEmpires();drawTime();top_();address()}
const sc=()=>own?own.s:bar==='milieu'?FRISE.milieu.s:ep?EPOQUES[ep].s:SCALE,first=()=>sc()[0][0],last=()=>sc()[sc().length-1][0];
const toYear=f=>{const Q=sc();let i=1;while(i<Q.length-1&&f>Q[i][1])i++;const [a,u]=Q[i-1],[b,v]=Q[i];return Math.round(a+(b-a)*(f-u)/(v-u))};
const toPos=y=>{const Q=sc();let i=1;while(i<Q.length-1&&y>Q[i][0])i++;const [a,u]=Q[i-1],[b,v]=Q[i];return u+(v-u)*(y-a)/(b-a)};
const yy=y=>y<=-10000?T('{y} av. J.-C.',{y:fmt(-y)}):y<0?T('{y} av. J.-C.',{y:-y}):y===0?T('an {y}',{y:1}):y<1000?T('an {y}',{y}):String(y);
const span=r=>r[0]===r[1]?yy(r[0]):r[1]>new Date().getFullYear()?T('depuis {a}',{a:yy(r[0])}):(r[0]<0&&r[1]<0?-r[0]+' – '+yy(r[1]):yy(r[0])+' – '+yy(r[1]));
function tlH(){const t=$('#tl');return t.hidden?0:t.offsetHeight}
/* Revenus au pouvoir après une pause : les années où ils ne gouvernaient pas. */
const PAUSE={'hist-de-gaulle':[1947,1957],'hist-churchill':[1946,1950],'hist-clemenceau':[1910,1916],'hist-daladier':[1935,1937],'pers-rabin':[1978,1991]};
const reignsIn=(i,y)=>{const r=G.regnes[i.id],p=PAUSE[i.id];return !!r&&r[0]<=y&&y<=r[1]&&!(p&&p[0]<=y&&y<=p[1])};
const ruler=i=>an!=null&&reignsIn(i,an);
/* Où se trouve quelqu'un à une date : la dernière étape connue de sa vie. Les étapes sans année suivent celle d'avant. */
function whereAt(i,y){const t=G.temps[i.id];let p={x:i.x,y:i.y,n:i.n};const st=G.trajets[i.id]||[];let k=-1;
  for(let j=0;j<st.length;j++){if(st[j][3]&&st[j][3]>y)break;if(st[j][3]||y>=t[0]+25)k=j}
  if(k>=0)p={x:px(((st[k][2]+540)%360)-180),y:py(st[k][1]),n:st[k][0]};return p}
/* Batailles, grandes dates et inventions : visibles de 25 ans avant à 25 ans après (Louis, 31 décembre 2026). Tableaux et livres : quelques années autour. */
const near=y=>y<-3000?300:y<0?50:y<1000?25:y<1500?12:y<1800?6:y<1900?4:2;
const around=(i,w,y)=>i.k==='date'?(y<-3000?300:25):i.k==='invention'?Math.max(25,w):w;
const LASTS=new Set(['monument','plat','boisson','danse','tradition']);   // existe encore après sa date
function atYear(y){const o=[],w=near(y);
  for(const i of items){if(!inMap(i,TIMED.has(map)?map:'histoire'))continue;const t=G.temps[i.id];if(!t)continue;
    if(i.k==='empire'){if(t[2]&&t[0]<=y&&y<=t[1])o.push(i);continue}   // ceux de la carte ont déjà leur contour et leur nom
    if(PERS.has(i.k)){const r=G.regnes[i.id],top=reignsIn(i,y);if(top||t[0]+16<=y&&y<=(t[1]||NOW)){const p=top&&r[4]?{x:px(r[6]),y:py(r[5]),n:r[4]}:whereAt(i,y),c=Object.create(i);c.x=p.x;c.y=p.y;c.n=p.n;c.top=!!top;o.push(c)}}
    else if(LASTS.has(i.k)?t[0]<=y:Math.abs(t[0]-y)<=around(i,w,y))o.push(i)}
  return o.sort((a,b)=>(b.top?1:0)-(a.top?1:0))}
let people=null;
function visible(){if(game)return [];if(an==null)return items.filter(i=>listed(i)&&!mute(i));if(!people)people=atYear(an);return people.filter(i=>mute(i)?full():on.has(kk(i)))}
/* Empires : contours dessinés à la demande. */
const HUE=['#4E8FD0','#E08A3C','#5FAE5B','#C95B6B','#9A73C9','#3FA9A0','#D3B12F','#8B7355','#D877A8','#7C9A3A','#5C6FC0','#C46A3A'];
const sets={};
function useSet(k){const o=sets[k||'']||null;reigns=o;emps=null}
function wantEmpires(){const k=ep||'';if(ep&&!rep){rep={villes:[],routes:[],zones:[]};load('reperes.json').then(j=>{const n=LANG==='en'?1:LANG==='es'?2:0;
    rep={villes:j.villes.map(v=>({n:v[n],x:px(v[4]),y:py(v[3]),a:v[5],b:v[6],z:[0,2.1,3.5,4.7][v[7]]})),
      routes:j.routes.map(v=>{const p=[];for(let i=0;i<v[5].length;i+=2)p.push([(v[5][i]+180)/360*U,py(v[5][i+1])]);return {n:v[n],a:v[3],b:v[4],p}}),
      zones:j.zones.map(z=>{const path=new Path2D(),b=[1e9,1e9,-1e9,-1e9];for(const q of z[6]){const m=q.length,at=i=>[px(q[i%m]),py(q[(i+1)%m])];for(let i=0;i<m;i+=2){const [x,y]=at(i),[c,d]=at(i+2);if(!i)path.moveTo((x+at(m-2)[0])/2,(y+at(m-2)[1])/2);path.quadraticCurveTo(x,y,(x+c)/2,(y+d)/2);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}path.closePath()}return {k:z[0],n:z[1+n],a:z[4],b:z[5],path,box:b,l:z[6].map(q=>{let u=0,w=0,m=q.length/2;for(let i=0;i<q.length;i+=2){u+=px(q[i])/m;w+=py(q[i+1])/m}return [u,w]})}})};draw()}).catch(()=>{rep=null})}
  if(sets[k]!==undefined){if(sets[k]&&reigns!==sets[k])useSet(k);return}useSet(k);loadSet(k)}
function loadSet(k){sets[k]=null;load(k?'epoque-'+k+'.json':'empires.json').then(j=>{
  const F=j.f.map(f=>{let o=null;return ()=>{if(o)return o;const path=new Path2D(),box=[1e9,1e9,-1e9,-1e9],rs=[],parts=[];let area=0;
    for(const r of f){const q=[];let u=0,w=0;for(let k=0;k<r.length;k+=2){/* fichiers d'époque : centièmes de degré, en écarts */if(j.d){u+=r[k];w+=r[k+1]}else{u=r[k]*10;w=r[k+1]*10}const x=px(u/100),y=py(w/100);q.push([x,y]);k?path.lineTo(x,y):path.moveTo(x,y);box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y)}path.closePath();rs.push(q);parts.push([Math.min(...q.map(p=>p[0])),Math.min(...q.map(p=>p[1])),Math.max(...q.map(p=>p[0])),Math.max(...q.map(p=>p[1]))])}
    /* Place du nom : le plus large passage du plus grand morceau. */
    const size=q=>Math.abs(q.reduce((s,p,k)=>{const n=q[(k+1)%q.length];return s+p[0]*n[1]-n[0]*p[1]},0))/2,big=rs.reduce((m,q)=>size(q)>size(m)?q:m,rs[0]);for(const q of rs)area+=size(q);
    let y0=1e9,y1=-1e9;for(const p of big){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
    let best={w:0};for(let k=2;k<=8;k++){const y=y0+(y1-y0)*k/10,xs=[];big.forEach((p,n)=>{const m=big[(n+1)%big.length];if((p[1]>y)!==(m[1]>y))xs.push(p[0]+(m[0]-p[0])*(y-p[1])/(m[1]-p[1]))});xs.sort((a,b)=>a-b);
      for(let n=0;n+1<xs.length;n+=2){const w=(xs[n+1]-xs[n])*(1-Math.abs(k-5)*.04);if(w>best.w)best={w,x:(xs[n]+xs[n+1])/2,y,h:y1-y0}}}
    return o={path,box,parts,area,spot:best}}});
  const n=LANG==='en'?4:LANG==='es'?5:3;
  const list=j.e.map(e=>({id:e[0],a:e[1],b:e[2],n:e[n]||(G.pays[e[6][0][2].split(' ')[0]]||[''])[0],c:HUE[e[7]],t:e[6],k:e[8]||'e',v:e[9]===undefined?null:[e[9],e[10]]}));
  sets[k]={list,by:new Map(list.map(e=>[e.id,e])),F};if(k===(ep||''))useSet(k);if(game&&an!=null)game.era();drawTime();if(own)k?refresh():refresh(true);else if(view)view();draw()}).catch(()=>{setTimeout(()=>{delete sets[k]},15000)})}
let emps=null;
function empires(){if(emps)return emps;emps=[];
  for(const e of reigns.list){if(an<e.a||an>=e.b)continue;const t=e.t.find(t=>an>=t[0]&&an<t[1]);if(!t)continue;
    const ids=typeof t[2]==='string'?t[2].split(' '):null,f=ids?null:reigns.F[t[2]]();
    e.paths=L=>ids?ids.map(c=>L.by.get(c)).filter(Boolean):[f];
    e.spot=(_,L)=>{if(!ids)return f.spot;const c=L.by.get(ids[0]),p=G.pays[ids[0]];return c&&p?{x:px(p[1]),y:py(p[2]),w:c.main[2]-c.main[0],h:c.main[3]-c.main[1]}:null};
    e.area=ids?ids.reduce((s,c)=>{const g=base.by.get(c);return s+(g?(g.main[2]-g.main[0])*(g.main[3]-g.main[1])*.5:0)},0):f.area;emps.push(e)}
  /* Dessous : peuples et cultures, puis petits États, puis grands États ; dessus : colonies et provinces. */
  return emps.sort((a,b)=>RANK[a.k]-RANK[b.k]||b.area-a.area)}
const RANK={c:0,s:1,e:2,k:3},LAB={e:0,s:1,k:2,c:3};
/* Le jeu montre la carte de l'époque : camps = identifiant -> couleur (vide : carte de l'époque seule). */
let camps=null;const inCamps=()=>empires().slice().sort((a,b)=>camps.has(a.id)-camps.has(b.id));
function era(y,l){camps=l;an=y;emps=people=null;cache.clear();const k=y==null?null:Object.keys(EPOQUES).find((k,n,a)=>n===a.length-1||y<EPOQUES[a[n+1]].s[0][0]);ep=k;if(y==null)useSet(null);else wantEmpires();draw()}
/* Le morceau d'un empire le plus proche d'un lieu (les Britanniques à Waterloo : la Grande-Bretagne, pas le Canada). */
function closest(e,i){const l=e.paths(base).flatMap(p=>p.parts||[p.main||p.box]).map(b=>({x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,a:(b[2]-b[0])*(b[3]-b[1])})),m=Math.max(...l.map(p=>p.a));
  return l.filter(p=>p.a>m*.004).reduce((o,p)=>{const x=Math.abs(p.x-i.x),d=Math.hypot(Math.min(x,U-x),p.y-i.y);return !o||d<o.d?{...p,d}:o},null)}
const inEmpire=(e,x,y)=>e.paths(base).some(p=>x>=p.box[0]&&x<=p.box[2]&&y>=p.box[1]&&y<=p.box[3]&&(ctx.setTransform(1,0,0,1,0,0),ctx.isPointInPath(p.path,x,y,'evenodd')));
function hitEmpire(x,y){if(!hitCountry(x,y))return null;const w=toWorld(x,y),wx=((w[0]%U)+U)%U;return empires().slice().reverse().find(e=>inEmpire(e,wx,w[1]))||null}
const tl=$('#tl'),rg=$('#yr'),fz=$('#fz');
function drawTime(){const o=an==null;tl.hidden=!TIMED.has(map);tl.classList.toggle('off',o);document.body.classList.toggle('own',!!own);tl.classList.toggle('mini',!bar);tl.classList.toggle('tout',bar==='tout');$('#ya').textContent=o?T('Toutes les dates'):yy(an);
  $('#yb').textContent=own?own.n:o?T('Fais glisser pour remonter le temps'):!reigns?T('Chargement des empires…'):ep==='prehistoire'?(empires().length?T('{n} peuples et cultures',{n:empires().length}):T('Dernière période glaciaire')):map==='culture'?T('{e} États · {p} articles de culture',{e:empires().filter(e=>e.k!=='c'&&e.k!=='k').length,p:(people=people||atYear(an)).length}):T('{e} États · {p} au pouvoir',{e:empires().filter(e=>e.k!=='c'&&e.k!=='k').length,p:(people=people||atYear(an)).filter(i=>i.top).length});
  drawFrise();drawEps();rg.value=o?1000:Math.round(toPos(an)*1000);rg.setAttribute('aria-valuetext',$('#ya').textContent);rg.style.setProperty('--f',rg.value/10+'%')}
function drawFrise(){if(!fz.firstChild)fz.innerHTML=Object.keys(FRISE).map(k=>'<button data-z="'+k+'"><i><svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+FRISE[k].d+'"/></svg></i><span>'+T(FRISE[k].n)+'</span></button>').join('')+'<button data-z="tout" aria-label="'+T('Toute la frise')+'"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></i><span>'+T('Tout')+'</span></button>';
  for(const b of fz.children)b.setAttribute('aria-pressed',b.dataset.z===bar)}
let ticks=null;
function drawTicks(){const k=own?'own'+own.id+own.a+own.z:bar==='milieu'?bar:ep||'';if(ticks===k)return;ticks=k;$('#tk').innerHTML=(own?own.tk:bar==='milieu'?FRISE.milieu.tk:ep?EPOQUES[ep].tk:[-3000,0,1000,1500,1800,1900]).map((y,i,a)=>'<span'+(k&&i===a.length-1?' class="z"':k&&!i?' class="a"':'')+' style="left:'+Math.round(Math.min(1,toPos(y))*100)+'%">'+(y<0?'−'+(y<=-10000?fmt(-y):-y):y)+'</span>').join('')}
function setEp(k){if(ep!==k){ep=k;emps=people=null;cache.clear();useSet(k)}drawTicks()}
const eps=$('#eps');let epd=0;
function drawEps(){if(epd===(ep||''))return;epd=ep||'';eps.innerHTML='<button data-e="" aria-pressed="'+!ep+'">'+T('Toute l’histoire')+'</button>'+Object.keys(EPOQUES).map(k=>'<button data-e="'+k+'" aria-pressed="'+(k===ep)+'">'+T(EPOQUES[k].n)+'</button>').join('');
  const b=eps.querySelector('[aria-pressed=true]');if(b)eps.scrollLeft=b.offsetLeft-(eps.clientWidth-b.offsetWidth)/2}
/* Ouvrir le curseur : une des trois époques, ou la frise complète (k : une de ses cinq époques). Chaque époque s'ouvre sur son année la plus parlante. */
function openBar(b,y,k){if(!TIMED.has(map))setMap('histoire',true);stop();close();bar=b;
  if(b==='tout'){setEp(k||null);setYear(y==null&&k?EPOQUES[k].at:y==null?null:y)}else{if(b!=='milieu')setEp(b);setYear(y==null?FRISE[b].at:y)}
  top_()}
function openEp(k,y){openBar('tout',y,k)}
function closeBar(){stop();bar='';setYear(null);top_()}
fz.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;hint();b.dataset.z===bar?closeBar():openBar(b.dataset.z)});
eps.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;hint();openEp(b.dataset.e||null);const n=eps.querySelector('[aria-pressed=true]');if(n)n.focus({preventScroll:true})});
function setYear(y,keep){if(y!=null&&!TIMED.has(map))setMap('histoire',true);
  if(y==null){own=null;if(bar!=='tout')bar='';setEp(null)}else{if(!bar)bar='tout';y=Math.max(first(),Math.min(last(),y));if(own){if(!own.fix)setEp(epoque(y))}else if(bar==='milieu')setEp(y<1492?'moyen-age':'temps-modernes')}
  an=y;people=emps=null;cache.clear();wantEmpires();const old=emp;if(!panel.hidden&&!keep&&view!==showYear&&!old&&!own)close();
  drawTime();if(own)refresh();else if(old)close();else if(view===showYear&&y!=null)showYear();else if(view===showYear)close();
  top_();address();draw()}
const stop=()=>{clearInterval(playing);playing=0;tl.classList.remove('play');$('#yp').setAttribute('aria-label',T('Faire défiler le temps'))};
rg.addEventListener('input',()=>{stop();hint();setYear(toYear(rg.value/1000))});
const step=d=>{const y=an==null?NOW:an,w=y<-20000?10000:y<-10000?1000:y<-3000?250:y<-1000?50:y<0?25:y<1000?10:y<1500?5:1;return d>0?(Math.floor(y/w)+1)*w:(Math.ceil(y/w)-1)*w};
$('#ym').onclick=()=>{stop();hint();setYear(step(-1))};$('#yn').onclick=()=>{stop();hint();setYear(step(1))};
$('#yx').onclick=()=>own?close():closeBar();$('#yt').onclick=()=>{stop();hint();if(an==null)setYear(NOW);showYear()};
$('#yp').onclick=()=>{hint();if(playing){stop();return}if(an==null||an>=last())setYear(first());tl.classList.add('play');$('#yp').setAttribute('aria-label',T('Arrêter'));
  playing=setInterval(()=>{if(an==null||an>=last()){stop();return}setYear(Math.max(an+1,toYear(toPos(an)+.0035)))},160)};
const who=i=>{const r=G.regnes[i.id];return '<button class="it" data-one="'+esc(i.id)+'">'+thumb(i)+'<span><b>'+esc(i.t)+'</b><small>'+esc(r?r[2]:i.s)+'</small><small>'+(r?span(r):esc(i.n))+'</small></span></button>'};
const sec=(t,h,n)=>h?'<h3 class="sec"><span>'+t+'</span>'+(n?'<span></span><span>'+fmt(n)+'</span>':'')+'</h3>'+h:'';
const some=(k,a,f=row,m=8)=>{more[k]=a;a.f=f;const n=a.length<=m+2?a.length:m;return a.slice(0,n).map(f).join('')+(n<a.length?'<button class="more" data-more="'+k+'" data-n="'+n+'">'+T('Voir les {n} suivants',{n:fmt(a.length-n)})+'</button>':'')};
const swatch=e=>'<button class="it em" data-emp="'+e.id+'"><span class="sw" style="--c:'+e.c+'"></span><span><b>'+esc(e.n)+'</b><small>'+when(e)+'</small></span></button>';
/* Les peuples et petits États ne sont datés que par les cartes d'origine : « vers ». */
const when=e=>e.v?(e.v[0]===e.v[1]?T('vers {a}',{a:yy(e.v[0])}):T('de {a} à {b} environ',{a:yy(e.v[0]),b:yy(e.v[1])})):span([e.a,e.b]);
const note=()=>'<p class="src">'+T('Frontières approximatives, surtout avant 1800. Contours : historical-basemaps (A. Ourednik, licence GPL-3), simplifiés et complétés.')+'</p>';
function showYear(){if(an==null)return;unown();const LL=reigns?empires().slice().sort((a,b)=>LAB[a.k]-LAB[b.k]||b.area-a.area):[],L1=LL.filter(e=>e.k==='e'||e.k==='s'),L2=LL.filter(e=>e.k==='c'),L3=LL.filter(e=>e.k==='k');sel=pick=null;more={};const l=people=people||atYear(an),t=l.filter(i=>i.top),v=l.filter(i=>PERS.has(i.k)&&!i.top),d=l.filter(i=>!PERS.has(i.k)&&!LASTS.has(i.k)).sort((a,b)=>Math.abs(G.temps[a.id][0]-an)-Math.abs(G.temps[b.id][0]-an)||G.temps[a.id][0]-G.temps[b.id][0]),c=map==='culture'?l.filter(i=>LASTS.has(i.k)).sort((a,b)=>G.temps[b.id][0]-G.temps[a.id][0]):[];
  open(yy(an),T('Le monde à cette date'),sec(T('Au pouvoir'),t.map(who).join(''),t.length)+(reigns?sec(T('Empires et États'),some('e',L1,swatch),L1.length)+sec(T('Peuples et cultures'),some('u',L2,swatch),L2.length)+sec(T('Colonies et provinces'),some('k',L3,swatch),L3.length):'')+sec(T('Autour de cette date'),some('d',d),d.length)+sec(T('Ils vivent à cette époque'),some('v',v),v.length)+sec(T('Plats et traditions qui existent déjà'),some('c',c),c.length)+note());view=showYear;draw()}
/* ----- La fiche d'un empire, d'une république ou d'un peuple -----
   Tout ce qui s'est passé chez lui pendant qu'il existait, dans l'ordre demandé par Louis ; seuls « Au pouvoir à cette date » et le sous-titre suivent la frise. */
const PENS=new Set(G.pens||[]),GUERRES=new Set(G.guerres||[]);
const arts=i=>i.k!=='person'&&PERS.has(i.k)||PENS.has(i.id);
let opening=false,fights=null;
/* Batailles et dates : les empires en présence (camps-*.json, le même fichier que le jeu), pour Austerlitz dans la fiche de la France. */
function loadFights(){if(fights)return;fights=window.geoCamps||{};if(window.geoCamps)return;load('camps-'+LANG+'.json').then(j=>{fights=j;if(own)refresh(true)}).catch(()=>{})}
const mine=(i,e)=>(G.regnes[i.id]||['','','',''])[3].split(' ').includes(e.id);
/* L'empire tel que la frise complète le connaît : ses contours à toutes ses dates. */
function land(e){const S=sets['']&&sets[''].by.has(e.id)?sets['']:reigns,q=S.by.get(e.id)||e;
  return y=>{const t=q.t.find(t=>y>=t[0]&&y<t[1])||q.t[y<q.t[0][0]?0:q.t.length-1],P=typeof t[2]==='string'?t[2].split(' ').map(c=>base.by.get(c)).filter(Boolean):[S.F[t[2]]()];
    return (x,v)=>P.some(p=>x>=p.box[0]&&x<=p.box[2]&&v>=p.box[1]&&v<=p.box[3]&&(ctx.setTransform(1,0,0,1,0,0),ctx.isPointInPath(p.path,x,v,'evenodd')))}}
const holds=(o,y,i)=>{const S=sets['']||reigns,q=S&&S.by.get(o);return !!q&&y>=q.a&&y<q.b&&land(q)(y)(i.x,i.y)};
/* Un visiteur compte s'il a au moins deux étapes ici, ou s'il y est mort : Picasso oui, Truman à Potsdam non. */
const lives=(i,q)=>{const l=(G.trajets[i.id]||[]).filter(s=>q(px(((s[2]+540)%360)-180),py(s[1])));return l.length>1||l.some(s=>/\b(mort|meurt|assassin|exécut|fin de vie|enterr)|\b(death|dies|died)|\b(muerte|muere)/i.test(s.slice(3).join(' ')))};
function inside(e){const L=land(e),memo=new Map(),at=y=>memo.get(y)||(memo.set(y,L(y)),memo.get(y)),a=own.a,z=own.z,now=e.b>NOW,R={chefs:[],fig:[],guerre:[],pens:[],livre:[],tableau:[],plat:[],date:[],invention:[],monument:[]};
  for(const i of items){const t=G.temps[i.id];if(mine(i,e)){const r=G.regnes[i.id];if(r[0]<=z&&r[1]>=a)R.chefs.push(i);continue}if(!t)continue;
    if(PERS.has(i.k)){/* Adulte ici pendant au moins dix ans (ou la moitié du régime) ; né ici, ou venu y vivre la plus grande partie de ce temps (Pol Pot étudiant à Paris ne compte pas). */
      const u=t[0]+18,v=Math.max(t[1]||(t[0]<1900?t[0]+70:NOW),u),o=Math.min(v,z)-Math.max(u,a),act=activeAt(i);if(o<0||!(act>=a&&act<=z)&&o<Math.min(10,(z-a)/2))continue;
      const f=Math.max(u,a),l=Math.min(v,z),q=at(Math.max(a,Math.min(z,act)));if(!G.regnes[i.id]&&q(i.x,i.y)||[0,.25,.5,.75,1].filter(k=>{const w=whereAt(i,Math.round(f+(l-f)*k));return q(w.x,w.y)}).length>2&&lives(i,q))R[arts(i)?'pens':'fig'].push(i);continue}
    const y=t[0],f=i.k==='date'&&fights&&fights[i.id],w=LASTS.has(i.k)&&i.k!=='monument',k=i.k==='date'?GUERRES.has(i.id)?'guerre':'date':w?'plat':i.k;if(!R[k])continue;
    if(y>z||y<a&&!(w&&now))continue;const c=f&&f[2]||[],q=at(Math.max(a,y));
    /* Contours grossiers : Crécy est à la France et à l'Angleterre, pas au Saint-Empire voisin. */
    if((k==='guerre'?c.includes(e.id)||e.id==='saintempire'&&q(i.x,i.y)&&c.some(o=>o==='habsbourg'||o==='prusse'):c[0]===e.id)||q(i.x,i.y)&&!(c.length>1&&(k==='guerre'&&e.k==='e'||c.some(o=>holds(o,y,i)))))R[k].push(i)}
  const by=(f,l)=>l.sort((x,y)=>f(x)-f(y));by(i=>G.regnes[i.id][0],R.chefs);for(const k in R)if(k!=='chefs')by(activeAt,R[k]);return R}
const bloc=(t,h,n)=>h?'<h3 class="sec rub"><span>'+T(t)+'</span><span></span><span>'+fmt(n)+'</span></h3>'+h:'';
/* Les dirigeants, sous le nom de leur régime (France actuelle : 5e République). */
function chefs(l,pc){const g=pc&&regs[pc];if(g){const B=g.r.map(()=>[]);for(const i of l){const k=rules(i,g).find(k=>(k<g.r.length-1?g.r[k+1][0]:1e9)>own.a&&(k?g.r[k][0]:-1e9)<=own.z);if(k==null){B.no=true;break}B[k].push(i)}
    if(!B.no)return B.map((b,k)=>b.length?'<h4 class="rh">'+esc(g.r[k][LANG==='en'?2:LANG==='es'?3:1])+'</h4>'+some('c'+k+':o',b,who):'').join('')}
  return some('o',l,who)}
const sous=(t,key,l,f)=>l.length?'<h4 class="rh">'+T(t)+'</h4>'+some(key,l,f):'';
const power=e=>sec(T('Au pouvoir à cette date'),(people=people||atYear(an)).filter(i=>i.top&&mine(i,e)).map(who).join('')),under=e=>when(e)+' · '+T('ici en {y}',{y:yy(an)});
function showEmpire(e,go){if(!e)return;sel=pick=null;more={};
  if(an==null||an<e.a||an>=e.b){own=null;emp=null;setYear(e.a)}if(!reigns)return;own=owned(e);bar=bar||'tout';drawTicks();drawTime();loadFights();if(sets['']===undefined)loadSet('');
  empires();const up=e.k==='k'&&e.spot&&empires().find(x=>x.k==='e'&&e.spot()&&inEmpire(x,e.spot().x,e.spot().y)),pc=regs&&Object.keys(regs).find(c=>regs[c].e.includes(e.id)),art=byId.get('emp-'+e.id),R=inside(e);
  const has=new Set([...R.livre,...R.tableau].map(i=>i.id)),lk=(LK.a['emp-'+e.id]||[]).filter(n=>!has.has(LK.r[n][0])),K=k=>lk.filter(n=>LK.o[LK.r[n][0]][0]===k),mix=x=>typeof x==='number'?lien(x):row(x),L=R.livre.concat(K('L')),Tb=R.tableau.concat(K('T')),C=K('C'),O=K('O');
  const n=R.chefs.length+Object.values(R).reduce((s,l)=>s+l.length,0)+lk.length;
  opening=true;open(e.n,under(e),'<div class="emp">'+(art?'<button class="go" data-read="'+esc(art.id)+'">'+T('Lire l’article')+'</button>':'')+(up?sec(T('Fait partie de'),swatch(up)):'')+'<div id="now">'+power(e)+'</div>'
    +bloc('Les dirigeants',R.chefs.length?chefs(R.chefs,pc):'',R.chefs.length)+bloc('Les autres figures clés',some('fig',R.fig,row,12),R.fig.length)+bloc('Les guerres et batailles',some('gue',R.guerre),R.guerre.length)+bloc('Les penseurs et artistes',some('pen',R.pens),R.pens.length)
    +bloc('Les œuvres',sous('Livres','ol',L,mix)+sous('Tableaux','ot',Tb,mix)+sous('Films','oc',C,mix)+sous('Musique et scène','om',O,mix),L.length+Tb.length+C.length+O.length)+bloc('Les plats et traditions',some('pla',R.plat),R.plat.length)
    +bloc('Les autres grandes dates',some('dat',R.date),R.date.length)+bloc('Les inventions',some('inv',R.invention),R.invention.length)+bloc('Les monuments',some('mon',R.monument),R.monument.length)
    +(n?'':'<p class="none">'+T(e.k==='e'?'Wikipedis n’a pas encore d’article sur cet empire.':'Wikipedis n’a pas encore d’article ici à cette époque.')+'</p>')+(pc?'<button class="go2" data-pays="'+pc+'">'+T('Voir tous les articles : {p}',{p:esc(G.pays[pc][0])})+'</button>':'')+'<button class="go2" data-an="1">'+T('Voir tout le monde en {y}',{y:yy(an)})+'</button>'+note()+'</div>');opening=false;
  emp=e;view=null;top_();sheet();address();if(go&&e.paths){const b=[1e9,1e9,-1e9,-1e9];for(const p of e.paths(base)){const x=p.main||p.box;b[0]=Math.min(b[0],x[0]);b[1]=Math.min(b[1],x[1]);b[2]=Math.max(b[2],x[2]);b[3]=Math.max(b[3],x[3])}fit(b,6)}draw()}
/* La frise bouge : la fiche reste où elle est, seule la partie « à cette date » change. all : tout refaire (contours ou camps arrivés). */
function refresh(all){if(!own)return;if(!reigns)return;let e=reigns.by.get(own.id);
  if(!e){own.fix=true;setEp(null);wantEmpires();if(!reigns)return;e=reigns.by.get(own.id);if(!e){close();return}}
  if(!panel.querySelector('.emp')){if(all){own.dom=null;return}if(own.dom){sel=pick=route=null;stops=[];panel.replaceChildren(...own.dom);more=own.more;panel.querySelector('.pb').scrollTop=own.top;own.dom=null;panel.hidden=false;sheet()}else all=true}
  const fix=own.fix,top=all&&panel.querySelector('.emp')?panel.querySelector('.pb').scrollTop:0,full=panel.classList.contains('full');
  if(all){showEmpire(e);if(own){own.fix=fix;if(top)panel.querySelector('.pb').scrollTop=top;panel.classList.toggle('full',full);sheet()}return}
  empires();emp=e;panel.querySelector('.ph p').innerHTML=under(e);$('#now').innerHTML=power(e);const b=panel.querySelector('[data-an]');if(b)b.textContent=T('Voir tout le monde en {y}',{y:yy(an)});draw()}
/* Avant de montrer une fiche ouverte depuis l'empire, garder la sienne pour y revenir au même endroit. */
function keepSheet(){if(!panel.querySelector('.emp'))return;own.top=panel.querySelector('.pb').scrollTop;own.more=more;own.dom=[...panel.childNodes];panel.replaceChildren()}
function back(){refresh();draw()}
/* Toucher un lien de la fiche règle la frise : début du règne, année de l'événement, vie active d'une personne. */
function moveTo(id){if(!own||!panel.querySelector('.emp'))return;const i=byId.get(id),t=i&&G.temps[id],r=i&&G.regnes[id];if(!i||!t&&!r)return;
  let y=r&&mine(i,own)?r[0]:t?activeAt(i):r[0];if(y<own.a||y>own.z){if(!PERS.has(i.k))return;y=Math.max(own.a,Math.min(own.z,y))}
  if(y!==an){stop();setYear(y)}address(true)}/* tout de suite : l'article qui s'ouvre ajoute une étape à l'historique */

/* ----- Recherche ----- */
const q=$('#q'),res=$('#res');
const bare=s=>norm(s).replace(/^(l|le|la|les|un|une|the|el|los|las) /,'');
const index=[...Object.keys(G.pays).map(c=>({c,h:bare(G.pays[c][0]),t:G.pays[c][0]})),...items.map(i=>({i,h:bare(i.t),f:norm(i.t+' '+i.s+' '+i.n)}))];
function hideRes(){res.hidden=true}
function search(){const s=bare(q.value);if(!s){hideRes();return}const w=s.split(' '),a=[];
  for(const e of index){const p=e.h===s?-1:(e.h+' ').startsWith(s+' ')?0:e.h.startsWith(s)?.6:(' '+e.h).includes(' '+s)?1:w.every(x=>e.h.includes(x))?2:e.f&&w.every(x=>e.f.includes(x))?3:9;if(p<9)a.push([p+(e.c?-.5:0),e])}
  a.sort((x,y)=>x[0]-y[0]);
  res.innerHTML=a.length?a.slice(0,30).map(([,e])=>e.c?'<button data-c="'+e.c+'"><span class="dot" style="--c:#0066FF"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/></svg></span><span><b>'+esc(e.t)+'</b><small>'+T('Pays')+' · '+count((byCountry.get(e.c)||[]).length)+'</small></span></button>':'<button data-i="'+esc(e.i.id)+'">'+dot(kk(e.i))+'<span><b>'+esc(e.i.t)+'</b><small>'+esc(e.i.n)+'</small></span></button>').join(''):'<p>'+T('Aucun pays ni article ne correspond.')+'</p>';
  res.hidden=false;res.scrollTop=0}
q.addEventListener('input',search);q.addEventListener('focus',search);
q.addEventListener('keydown',e=>{if(e.key==='Enter'){const b=res.querySelector('button');if(b&&!res.hidden)b.click()}else if(e.key==='ArrowDown'){const b=res.querySelector('button');if(b){b.focus();e.preventDefault()}}});
res.addEventListener('keydown',e=>{const b=document.activeElement;if(e.key==='ArrowDown'&&b.nextElementSibling){b.nextElementSibling.focus();e.preventDefault()}if(e.key==='ArrowUp'){(b.previousElementSibling||q).focus();e.preventDefault()}});
res.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;hideRes();q.value='';q.blur();hint();goTo(b.dataset.c?'pays-'+b.dataset.c:b.dataset.i)});
function goTo(h){const m=/^(monde|histoire|arts|nature|culture|hs)(?:-(-?\d+))?$/.exec(h);
  {const k=/^(prehistoire|antiquite|moyen-age|temps-modernes|epoque-contemporaine)(?:-(-?\d+))?$/.exec(h);
    if(k){const y=k[2]==null?EPOQUES[k[1]].at:+k[2];setMap('histoire');FRISE[k[1]]?openBar(k[1],y):k[1]==='prehistoire'?openEp(k[1],y):openBar('milieu',y);return}}
  if(m){const c=m[1]==='arts'?'culture':m[1],y=m[2]==null?null:+m[2];if(y==null&&bar)closeBar();setMap(c);
    if(y!=null&&TIMED.has(c)){if(c==='culture'&&y>=-3000)openBar(y<476?'antiquite':y<1789?'milieu':'epoque-contemporaine',y);else openBar('tout',y)}return}
  if(h.startsWith('pays-')){if(an!=null)setYear(null);showCountry(h.slice(5));return}
  const i=byId.get(h);if(!i)return;if(i.k!=='perso'&&!inMap(i))setMap('monde',true);if(i.k!=='perso'&&!on.has(kk(i))&&!mute(i)){choose(null);drawChips()}showOne(i,true)}

/* ----- Démarrage ----- */
{const l=$('#lang');l.value=LANG;l.onchange=()=>{try{localStorage.setItem('wikipedis-langue',l.value)}catch(e){}location.reload()}}
drawMaps();drawChips();drawTime();top_();addEventListener('resize',()=>{cache.clear();resize();sheet();top_()});
load('regimes.json').then(j=>{regs=j;if(emp)showEmpire(emp);else if(view)view()}).catch(()=>{});
load('fond.json').then(j=>{lakes=shapes(j.lacs);base=shapes(j.pays);cam.z=Math.max(minZ(),W<760?1.9:2.3);resize();
  if(window.memoCity){
    const [name,lon,lat]=window.memoCity;
    hint();q.value=name;
    const x=px(lon),y=py(lat);
    fit([x,y,x,y],7);
  }else if(window.memoSearch){
    q.value=window.memoSearch;search();
  }else{
    const h=decodeURIComponent(location.hash.slice(1));if(h)goTo(h);
  }
  addEventListener('hashchange',()=>{const n=decodeURIComponent(location.hash.slice(1));if(n)goTo(n)})})
.catch(()=>{$('#hint').hidden=true;document.body.insertAdjacentHTML('beforeend','<div class="err"><p>'+T('La carte n’a pas pu se charger. Vérifie ta connexion, puis recharge la page.')+'</p></div>')});
W=innerWidth;H=innerHeight;
/* Le jeu : jeu.js se charge au premier appui sur « Jouer », et pilote la carte par ces fonctions. */
$('#play').onclick=()=>{const go=()=>window.geoJeu({G,T,LANG,fmt,esc,norm,KIND,MAPS,ORDER,items,byId,svg,dot,img,kk,px,py,U,S,cam,cv,toScreen,toWorld,fit,fly,minZ,draw,disc,pin,makeRoute,fitRoute,yr,read,hitCountry,TILE,map:()=>map,on,full,size:()=>[W,H],
    start:g=>{hint();if(bar)closeBar();close();hideRes();game=g;cache.clear();document.body.classList.add('jeu');top_();draw()},
    era,eraOn:()=>an!=null&&!!reigns,camps:i=>an!=null&&reigns?empires().filter(e=>camps.has(e.id)).map(e=>({id:e.id,n:e.n,c:camps.get(e.id),p:i?closest(e,i):null})):[],
    bioOf,runs,loadBios,span,signSvg,SIGN,route:()=>route,stopAt:(x,y)=>{const h=stops.find(h=>Math.abs(h.sx-x)<h.r+6&&Math.abs(h.sy-y)<22);return h?h.i:-1},mark:k=>{if(route){route.on=k;draw()}},
    stop:()=>{game=null;era(null,null);route=pick=sel=null;stops=[];bub.hidden=true;cache.clear();document.body.classList.remove('jeu');top_();clamp();draw()},
    show:(i,trajet)=>{sel=null;pick=i;route=i&&trajet?makeRoute(i):null;stops=[];if(!route)clamp();draw()}});
  if(window.geoJeu)go();else{const e=document.createElement('script');e.src='jeu.js';e.onload=go;document.body.append(e)}};
/* Pour les tests. */
window.geoTest={cam,openEp,ep:()=>ep,rep:()=>rep,route:()=>route,stops:()=>stops,shown:()=>shown,items,draw,setMap,setYear,showYear,year:()=>an,empires:()=>reigns&&an!=null?empires():[],visible,map:()=>map,openBar,bar:()=>bar,kinds,full,SIGN,game:()=>game,emp:()=>emp,own:()=>own};
})();
