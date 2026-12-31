/* Wikipedis : les photos ajoutées par l'utilisateur, sur n'importe quel article.
   Description de chaque photo : navigateur (wikipedis-photos-v1) et, si l'on est connecté, app_state (« wikipedisphotos »).
   { <id> : {a: article, s: section (vide : en haut de l'article), h: empreinte du fichier, c: légende, t: date d'ajout, u: dernière modification, del: effacée, loc: pas encore envoyée} }
   Images : IndexedDB sur l'appareil, et le dossier privé du compte dans le stockage « images ». L'entrée la plus récente gagne. */
window.wkPics=(()=>{
'use strict';
const LS='wikipedis-photos-v1',ROW='wikipedisphotos',MAX=1600;
const LG=(window.wkL||{}).lang||'fr';
const W={
fr:{add:'Ajouter une photo',more:'Ajouter',mine:'Mes photos',cap:'Écrire une légende',edit:'Modifier la légende',del:'Retirer',sure:'Confirmer',ok:'Enregistrer',no:'Annuler',one:'Photo ajoutée.',many:' photos ajoutées.',
  dev:' Elle reste sur cet appareil : connecte-toi dans Memoris ou Databasis pour la retrouver ailleurs.',bad:'Cette image est illisible. Essaie en JPG ou en PNG.',full:'La photo n’a pas pu être enregistrée sur cet appareil.',wait:'Photo en cours de chargement…',gone:'Photo indisponible pour l’instant.',alt:'Ma photo'},
en:{add:'Add a photo',more:'Add',mine:'My photos',cap:'Write a caption',edit:'Edit caption',del:'Remove',sure:'Confirm',ok:'Save',no:'Cancel',one:'Photo added.',many:' photos added.',
  dev:' It stays on this device: sign in to Memoris or Databasis to find it elsewhere.',bad:'This image cannot be read. Try a JPG or PNG file.',full:'The photo could not be saved on this device.',wait:'Loading photo…',gone:'Photo not available right now.',alt:'My photo'},
es:{add:'Añadir una foto',more:'Añadir',mine:'Mis fotos',cap:'Escribir un pie de foto',edit:'Modificar el pie de foto',del:'Quitar',sure:'Confirmar',ok:'Guardar',no:'Cancelar',one:'Foto añadida.',many:' fotos añadidas.',
  dev:' Se queda en este dispositivo: inicia sesión en Memoris o Databasis para encontrarla en otros.',bad:'No se puede leer esta imagen. Prueba con JPG o PNG.',full:'No se pudo guardar la foto en este dispositivo.',wait:'Cargando la foto…',gone:'Foto no disponible por ahora.',alt:'Mi foto'}}[LG]||{};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CAM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.500"/></svg>';
let P={},sb=null,user=null,say=()=>{},here=[];

/* ----- Descriptions ----- */
function clean(m){const o={};if(obj(m))for(const k in m){const e=m[k];if(!/^[a-z0-9]{6,40}$/.test(k)||!obj(e)||typeof e.u!=='number')continue;
  if(e.del){o[k]={del:1,u:e.u};continue}if(typeof e.a!=='string'||!/^[0-9a-f]{40}$/.test(e.h||''))continue;
  o[k]={a:e.a,h:e.h,c:String(e.c||'').slice(0,300),t:+e.t||e.u,u:e.u};if(typeof e.s==='string'&&e.s)o[k].s=e.s.slice(0,120);if(e.loc)o[k].loc=1}return o}
function stored(){try{return clean(JSON.parse(localStorage.getItem(LS)||'{}'))}catch(e){return {}}}
function merge(m){let ch=false;for(const k in m)if(!P[k]||m[k].u>P[k].u){P[k]=m[k];ch=true}return ch}
function keep(){try{localStorage.setItem(LS,JSON.stringify(P));return true}catch(e){return false}}
function put(k,v){merge(stored());P[k]={...v,u:Math.max(Date.now(),(P[k]?P[k].u:0)+1)};return keep()}
const of=id=>Object.keys(P).filter(k=>!P[k].del&&P[k].a===id).sort((a,b)=>P[a].t-P[b].t||(a<b?-1:1));

/* ----- Images ----- */
/* IndexedDB peut ne jamais répondre sur certains iPhone : chaque demande a un délai, puis la mémoire prend le relais. */
const mem=new Map(),urls=new Map();let dbP=null;
const limit=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('délai dépassé')),ms))]);
function db(){return dbP||(dbP=limit(new Promise((ok,no)=>{const r=indexedDB.open('wikipedis-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),5000).catch(e=>{dbP=null;throw e}))}
async function box(mode,f){const d=await db();return limit(new Promise((ok,no)=>{const t=d.transaction('b',mode),r=f(t.objectStore('b'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)}),8000)}
/* Octets plutôt que Blob : certaines versions de Safari perdent les Blob rangés. */
async function save(h,b){mem.set(h,b);const a=await b.arrayBuffer();await box('readwrite',s=>s.put(a,h))}
async function local(h){if(mem.has(h))return mem.get(h);try{const a=await box('readonly',s=>s.get(h));if(a){const b=new Blob([a],{type:'image/jpeg'});mem.set(h,b);return b}}catch(e){}return null}
async function blob(h){const l=await local(h);if(l)return l;if(!sb||!user)return null;
  const r=await sb.storage.from('images').download(user.id+'/'+h+'.jpg');if(r.error||!r.data)return null;save(h,r.data).catch(()=>{});return r.data}
async function url(h){if(!urls.has(h)){const b=await blob(h);if(!b)return '';if(!urls.has(h))urls.set(h,URL.createObjectURL(b))}return urls.get(h)}
async function shrink(file){const u=URL.createObjectURL(file);
  try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(W.bad));i.src=u});
    const w=im.naturalWidth||1200,h=im.naturalHeight||900;
    for(const [m,q] of [[MAX,.85],[MAX,.7],[1200,.7]]){const r=Math.min(1,m/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*r));c.height=Math.max(1,Math.round(h*r));
      const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
      const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',q));if(!b)break;if(b.size<2.9e6)return b}
    throw new Error(W.bad)}
  finally{URL.revokeObjectURL(u)}}
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-1',await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');

/* ----- Synchronisation ----- */
let busy=false,again=false;
async function sync(){if(!sb||!user)return;if(busy){again=true;return}busy=true;
  try{const r=await sb.from('app_state').select('data').eq('user_id',user.id).eq('app',ROW).maybeSingle();if(r.error)throw r.error;
    const far=clean(r.data&&obj(r.data.data)?r.data.data.p:null);let ch=merge(stored());ch=merge(far)||ch;
    // L'image part avant sa description : un autre appareil ne voit jamais une photo sans fichier.
    for(const k in P){const e=P[k];if(!e.loc||e.del)continue;const b=await local(e.h);if(!b)continue;
      const w=await sb.storage.from('images').upload(user.id+'/'+e.h+'.jpg',b,{upsert:true,contentType:'image/jpeg',cacheControl:'31536000'});
      if(w.error&&!/exists|Duplicate/i.test(w.error.message||''))throw w.error;if(P[k].h===e.h)delete P[k].loc}
    keep();
    const out={};let need=false;for(const k in P){if(P[k].loc)continue;out[k]=P[k];if(!far[k]||far[k].u<P[k].u)need=true}
    if(need){const w=await sb.from('app_state').upsert([{user_id:user.id,app:ROW,data:{p:out}}],{onConflict:'user_id,app'});if(w.error)throw w.error}
    if(ch)draw()}
  catch(e){console.warn('Wikipedis : photos à envoyer plus tard',e)}
  finally{busy=false;if(again){again=false;sync()}}}
function connect(c,u){sb=c;user=u;sync();draw()}

/* ----- Affichage ----- */
async function add(id,sec,files){let n=0,err='',kept=true;
  for(const f of files)try{const b=await shrink(f),h=await sha(b);if(of(id).some(k=>P[k].h===h&&(P[k].s||'')===sec))continue;
      try{await save(h,b)}catch(e){kept=false}
      const k=Date.now().toString(36)+Math.random().toString(36).slice(2,8);if(!put(k,{a:id,...(sec?{s:sec}:{}),h,c:'',t:Date.now()+n,loc:1}))kept=false;n++}
    catch(e){err=W.bad}
  draw();if(n)sync();
  if(err&&!n)say(err);else if(!kept&&!user)say(W.full);else if(n)say((n>1?n+W.many:W.one)+(user?'':W.dev))}
function pick(id,sec=''){const i=document.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.hidden=true;document.body.append(i);
  i.onchange=()=>{const f=[...i.files];i.remove();if(f.length)add(id,sec,f)};i.addEventListener('cancel',()=>i.remove());i.click()}
function draw(){here=here.filter(m=>m.el.isConnected);const secs=new Set(here.map(m=>m.sec).filter(Boolean));
  for(const {id,sec,el} of here){if(el.querySelector('input'))continue;
  /* Une photo dont la section n'est pas affichée (autre langue, titre changé) va avec celles du haut. */
  const L=of(id).filter(k=>sec?P[k].s===sec:!secs.has(P[k].s));
  el.hidden=!!sec&&!L.length;el.className='mpics'+(sec||L.length?'':' add');
  el.innerHTML=(sec?'':L.length?'<div class="mpics-h"><b>'+W.mine+'</b><button class="mbtn sm" type="button" data-add>'+CAM+W.more+'</button></div>':'<button class="mbtn" type="button" data-add>'+CAM+W.add+'</button>')
    +L.map(k=>'<figure data-k="'+k+'"><div class="mpics-i">'+W.wait+'</div><figcaption>'+(P[k].c?'<span>'+esc(P[k].c)+'</span>':'')+'<span class="mpics-b"><button type="button" data-cap>'+(P[k].c?W.edit:W.cap)+'</button><button type="button" data-del>'+W.del+'</button></span></figcaption></figure>').join('');
  for(const f of el.querySelectorAll('figure')){const e=P[f.dataset.k],i=f.querySelector('.mpics-i');
    url(e.h).catch(()=>'').then(u=>{if(!u){i.textContent=W.gone;return}const m=new Image();m.alt=e.c||W.alt;m.src=u;i.replaceWith(m)})}}}
function caption(f){const k=f.dataset.k,c=f.querySelector('figcaption');c.innerHTML='<input type="text" maxlength="300" aria-label="'+W.cap+'" placeholder="'+W.cap+'"><span class="mpics-b"><button type="button" data-ok>'+W.ok+'</button><button type="button" data-no>'+W.no+'</button></span>';
  const i=c.querySelector('input');i.value=P[k].c;i.focus();
  const end=ok=>{const v=i.value.trim();i.remove();if(ok&&P[k]&&!P[k].del&&v!==P[k].c){put(k,{...P[k],c:v});sync()}draw()};
  c.querySelector('[data-ok]').onclick=()=>end(true);c.querySelector('[data-no]').onclick=()=>end(false);
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();end(true)}else if(e.key==='Escape'){e.stopPropagation();end(false)}}}
/* Pose les photos d'un article (avec le bouton d'ajout) ou d'une de ses sections après l'élément donné. */
function decorate(id,after,toast,sec=''){say=toast;const el=document.createElement('section');el.setAttribute('aria-label',W.mine);after.after(el);if(!sec)here=[];here.push({id,sec,el});
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const f=b.closest('figure');
    if('add' in b.dataset)pick(id);else if('cap' in b.dataset)caption(f);
    else if('del' in b.dataset){if(!b.dataset.sure){b.dataset.sure=1;b.textContent=W.sure;return}put(f.dataset.k,{del:1});draw();sync()}});
  draw()}
P=stored();
addEventListener('storage',e=>{if(e.key===LS){merge(stored());draw()}});
addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});
return {decorate,connect,pick,icon:CAM}
})();
