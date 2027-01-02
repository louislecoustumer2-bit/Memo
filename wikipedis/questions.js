/* Wikipedis : rapprochement entre les fiches et les questions de Memoris.
   Aucun texte de carte n'est écrit ici : les cartes viennent du compte de l'utilisateur, les règles de questions-regles.js.
   Règle : « phrase » ou « phrase & mot|mot » (un de ces débuts de mot doit aussi figurer dans la carte), « phrase ~ mot|mot » (aucun ne doit y figurer). Une majuscule dans la phrase est exigée dans la carte. */
window.wkMatch=(()=>{
'use strict';
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/ø/g,'o').replace(/ł/g,'l').replace(/đ/g,'d').replace(/ß/g,'ss');
const up=w=>/^\p{Lu}/u.test(w),NUM=/^(?:[ivx]+|ier|iere|ire|1er|1ere|2e)$/,ART=/^(?:le|la|les|l|un|une|des|du|de|d)$/;
/* Mots d'un texte : [mot simplifié, majuscule, début de phrase, collé au précédent]. */
function words(s){const out=[];let end=0;const t=String(s||'');
  for(const m of t.matchAll(/[\p{L}\p{M}\p{N}]+/gu)){const gap=t.slice(end,m.index);
    out.push([fold(m[0]),up(m[0]),!out.length||/[.!?:;\n«"“(]/.test(gap),/^[\s’'‐‑-]*$/.test(gap)&&out.length>0,gap,m[0].toLowerCase().normalize('NFC')]);end=m.index+m[0].length}
  return out}
const bare=s=>String(s).replace(/^(?:Le |La |Les |L[’'])/,'');
/* Une règle compilée : {w:[mots], c:[majuscule exigée], x:contexte, k:sorte} */
function rule(text,k=''){const [h,z]=text.split('~'),[p,x]=h.split('&').map(y=>y.trim()),re=y=>y?new RegExp('(?:^| )(?:'+y.split('|').map(q=>fold(q.trim()).replace(/[^a-z0-9]+/g,' ')).join('|')+')'):null;const w=words(p);if(!w.length)return null;
  return {w:w.map(y=>y[0]),c:w.map(y=>y[1]),raw:w.map(y=>y[5]),x:re(x),z:re(z),k}}
const plural=(a,b)=>a===b||a===b+'s'||a===b+'x'||(b.length>3&&b===a+'s');
const FILM='film|cinema|realis|acteur|actrice|oscar|cesar|incarn|palme|tourn|long metrage|personnage|role|scene',BOOK='roman|livre|ecri|auteur|autrice|oeuvre|piece|poem|recueil|litter|conte|personnage|heros|nouvelle|tragedie|comedie|fable|essai|publi',ART_='tableau|pein|toile|fresque|artiste|musee|oeuvre|portrait|realis|expos|museum|galerie';
/* Mots qui ouvrent une phrase sans être un prénom. */
const LOW=/^(?:que|quel|quelle|quels|quelles|qui|comment|dans|en|pour|par|avec|selon|comme|si|sur|apres|avant|depuis|a|au|aux|et|ou|mais|son|sa|ses|c|est|roi|reine|president|general|empereur|contre|avait|quand|lorsque|chez|combien|pourquoi|tsar|pape|saint)$/;
const PLANT=/ (?:variete|fruit|plante|botani|espece|legume|arbre|agrume|fleur|feuille|recolt|cultiv|culture|produc|graine|famille|tubercule|pollen|champ|cepage|vigne|racine|epice|jardin|bulbe|taxon|genre)/;
function build(W,R){
  const idx=new Map(),add=(id,r)=>{if(!r)return;r.id=id;const h=r.w[0];if(!idx.has(h))idx.set(h,[]);idx.get(h).push(r)};
  const A=R.alias||{},own={};
  /* L'étoile « ! » en tête : pas de règle automatique pour cette fiche. */
  for(const id in A){let a=A[id];if(a[0]==='!'){own[id]=1;a=a.slice(1)}for(const t of a.split(';')){const r=rule(t,/\p{Lu}/u.test(t.split(/[&~]/)[0])?'n':'g');if(r&&r.k==='n'&&r.w.length===1&&/^(?:hist|pers|philo)-/.test(id))r.k='m';add(id,r)}}
  const title=x=>String(x.title||x.name||'').split(' · ')[0];
  /* Personnes : nom entier, puis nom de famille s'il n'appartient qu'à une seule fiche. */
  const last=new Map();
  for(const [id,x] of Object.entries(W.wkPersons||{})){const w=words(title(x));const l=w.at(-1);if(w.length>1&&l){if(!last.has(l[0]))last.set(l[0],[]);last.get(l[0]).push(id)}}
  for(const [id,x] of Object.entries(W.wkPersons||{})){if(own[id])continue;
    /* Fiches de philosophie.js : leurs règles sont écrites avec elles. */
    if(x.regle){for(const t of x.regle){const r=rule(t,'n');if(r){if(r.w.length===1)r.k='m';add(id,r)}}continue}
    for(const n of new Set([title(x),x.name,...(x.makers||[])])){if(!n)continue;const w=words(n.replace(/\s*\(.*$/,''));if(!w.length)continue;
      if(w.length===1){add(id,rule(n,'m'));continue}
      add(id,rule(n.replace(/\s*\(.*$/,''),'n'));
      const l=w.at(-1);if(l[1]&&l[0].length>3&&!NUM.test(l[0])&&!w.some(y=>NUM.test(y[0]))&&(last.get(l[0])||[id]).length===1&&!/^(?:grand|ancien|jeune|bref|bel|pieux|conquerant|terrible|catholique|magnifique)$/.test(l[0])&&!(R.noms||'').split(' ').includes(l[0])){
        const r=rule(n.match(/[\p{L}\p{M}\p{N}]+$/u)?.[0]||l[0],'s');if(r){r.first=w.slice(0,-1).map(y=>y[0]);add(id,r)}}}}
  /* Personnages fictifs (fictifs.js) : leurs règles sont écrites avec eux. */
  for(const [id,x] of Object.entries(W.wkFictifs||{}))for(const t of x.r||[]){const r=rule(t,'n');if(r){if(r.w.length===1)r.k='m';add(id,r)}}
  /* Œuvres : un titre court ou banal demande l'auteur, ou le titre en réponse avec le bon genre de question. */
  const same=new Map();for(const [id,t] of W.wkIndex||[]){const k=words(bare(t)).map(y=>y[0]).join(' ');same.set(k,(same.get(k)||0)+1)}
  for(const [id,t,maker,also] of W.wkIndex||[]){if(own[id])continue;const mk=String(maker||'').split(/\s*(?:,|&|\set\s)\s*/).map(n=>words(n).at(-1)?.[0]).filter(y=>y&&y.length>2);
    const kind=new RegExp('(?:^| )(?:'+({c:FILM,l:BOOK,p:ART_})[id[0]]+')');
    for(const n of new Set([t,...(also||[])])){const w=words(bare(n.replace(/\s*\([^()]*\)\s*$/,'')));if(!w.length)continue;const k=w.map(y=>y[0]).join(' ');
      const big=w.filter(y=>y[0].length>3).length;const r=rule(bare(n.replace(/\s*\([^()]*\)\s*$/,'')),'o');if(!r)continue;
      r.mk=mk;r.kind=kind;r.weak=big<2||k.length<11||same.get(k)>1||id==='p433';/* Films de films.js : beaucoup de titres sont aussi des chansons ou des livres, la carte doit parler de cinéma. */r.twin=same.get(k)>1||/^c1\d{3}$/.test(id);r.art=/^(?:Le |La |Les |L[’'])/.test(n)?fold(n.split(/[ ’']/)[0]):'';r.cat=id[0];r.c=r.c.map((c,i)=>i===0);add(id,r)}}
  /* Dates et empires : titre, et ce qui précède la virgule s'il y a au moins deux mots. */
  for(const db of [W.wkEvents,W.wkEmpires])for(const [id,x] of Object.entries(db||{})){if(own[id])continue;const t=bare(title(x).replace(/[«»]/g,'').trim());
    const seen=new Set([t,t.split(/,| : /)[0]]);/* « Égypte : … » : le nom du pays seul serait trop large. */if(db===W.wkEmpires&&/ : /.test(t))seen.delete(t.split(' : ')[0]);for(const n of seen)if(words(n).length>1){const r=rule(n,'n');if(r){r.c[0]=false;add(id,r)}}else if(db===W.wkEmpires)add(id,rule(n,'n'))}
  /* Noms communs et noms propres du reste : « ou », « et » séparent des noms. */
  for(const db of [W.wkAnimals,W.wkDishes,W.wkInventions,W.wkCustoms,W.wkPlaces])for(const [id,x] of Object.entries(db||{})){if(own[id])continue;
    for(let n of new Set([...title(x).split(/,? ou | et |, /),x.sci])){if(!n)continue;n=bare(n.trim()).replace(/^(?:parc de|lac|îles|glacier|cratère du|chutes du) /,'');const w=words(n);if(w.length)add(id,rule(n,up(n)?'n':'g'))}}
  return {idx,not:R.not||{},plus:R.plus||{}}}
/* Les fiches d'une carte : Map(fiche → façon) */
function match(M,card){
  const Q=words(card.q),Z=words(card.a),res=new Map();const all=' '+Q.concat(Z).map(y=>y[0]).join(' ')+' ';
  const ans=Z.map(y=>y[0]).join(' ').replace(/^(?:le|la|les|l|un|une|des|du) /,'');
  for(const [T,isA] of [[Q,false],[Z,true]])for(let i=0;i<T.length;i++){
    const h=T[i][0],L=[];for(const k of new Set([h,h.replace(/[sx]$/,'')]))for(const r of M.idx.get(k)||[])L.push(r);
    for(const r of L){const n=r.w.length;if(i+n>T.length)continue;let ok=true;
      for(let j=0;j<n&&ok;j++){const t=T[i+j];if(j&&!t[3]&&r.k!=='o')ok=false;
        else if(r.k==='g'?!plural(t[5],r.raw[j]):t[0]!==r.w[j])ok=false;
        else if(r.c[j]&&!t[1]&&!(isA&&Z.length<=n+1)&&!(r.k==='o'&&!isA&&false))ok=false}
      if(!ok)continue;
      if(r.x&&!r.x.test(all)||r.z&&r.z.test(all))continue;
      const pv=T[i-1],nx=T[i+n],solo=isA&&T.length<=n+1;
      if(r.k==='g'){if(T[i][1]&&!isA&&(!T[i][2]||/["«“'‘]/.test(T[i][4])))continue;
        if(pv&&/^[-‐‑]$/.test(T[i][4])||nx&&/^[-‐‑]$/.test(nx[4]))continue;
        /* Un ingrédient cité en passant ne suffit pas : la question doit parler de la plante. */
        if(r.id.startsWith('pl-')&&!isA&&!PLANT.test(all))continue}
      if((r.k==='n'||r.k==='m'||r.k==='s')&&nx&&nx[3]&&/^(?:[ivx]{1,5}|ier|ire|1er)$/.test(nx[0])&&nx[1]!==false&&!NUM.test(r.w[n-1])&&r.c[0])continue;
      if(r.k==='m'&&!(isA&&T.length===n)){if(pv&&T[i][3]&&pv[1]&&!ART.test(pv[0])&&!(pv[2]&&LOW.test(pv[0])))continue;if(nx&&nx[3]&&nx[1]&&!/-/.test(nx[4]))continue;if(/-/.test(T[i][4])||nx&&/^-$/.test(nx[4]))continue}
      if(r.k==='s'&&!(isA&&T.length===n)){if(pv&&T[i][3]&&pv[1]&&!r.first.includes(pv[0])&&!(pv[2]&&(ART.test(pv[0])||LOW.test(pv[0]))))continue;if(nx&&nx[3]&&nx[1])continue;if(/-/.test(T[i][4])||nx&&/^-$/.test(nx[4]))continue;
        if(pv&&/^(?:rue|place|avenue|boulevard|station|lycee|stade|prix|aeroport|metro)$/.test(pv[0]))continue}
      if(r.k==='o'){const by=r.mk.some(m=>all.includes(' '+m+' ')),exact=isA&&ans===r.w.join(' ')&&!(n===1&&r.art&&Z.length===1);
        if(r.cat==='c'&&r.twin&&!/ (?:film|cinema|realis\w*|oscars?|cesars?|acteurs?|actrices?|palme)\b/.test(all))continue;
        if(r.cat!=='c'&&r.twin&&!by&&/ (?:film|realisateur|oscars?)\b/.test(all))continue;
        if(r.weak){if(!(by||exact&&r.kind.test(all)&&r.cat!=='p'))continue;if(!exact&&r.art&&(!pv||pv[0]!==r.art))continue}
        else if(r.cat==='p'&&!by&&!r.kind.test(all))continue}
      if(!res.has(r.id))res.set(r.id,r)}}
  for(const id of M.not[card.id]||[])res.delete(id);
  for(const id of M.plus[card.id]||[])if(!res.has(id))res.set(id,{k:'+'});
  return res}
return {build,match,words,fold};
})();
/* fin du moteur */

/* ----- Les questions de Memoris, dans chaque fiche -----
   Les cartes sont lues dans le compte connecté (les mêmes que dans Memoris), reliées aux fiches sur l'appareil, puis rangées dans le
   navigateur (IndexedDB « wikipedis-questions ») : ensuite, seules les cartes changées sont relues. Rien ne s'affiche sans connexion. */
window.wkQuestions=(()=>{
'use strict';
if(window.geoData)return null;/* Géopolitis n'utilise que le moteur. */
const AUTH=['sb-hybxysgsfdrcslooyynk-auth-token','languis-sb-auth-v1','artis-sb-auth-v1'],STAR='pemm9hyijh2q',FIRST=10;
const LG=window.wkLang||'fr',W={fr:{h:'Questions',all:'Voir toutes les questions',pic:'Quelle est cette œuvre ?'},en:{h:'Questions',all:'See all questions',pic:'What is this artwork?'},es:{h:'Preguntas',all:'Ver todas las preguntas',pic:'¿Qué obra es esta?'}}[LG];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Les titres français, gardés avant que langue.js ne les traduise. */
const DBS=['wkPersons','wkEvents','wkInventions','wkAnimals','wkPlaces','wkDishes','wkCustoms','wkEmpires','wkFictifs'];
const SN={wkIndex:(window.wkIndex||[]).map(x=>x.slice(0,4))};window.wkFrench=SN;let size=SN.wkIndex.length;
for(const k of DBS){const o=SN[k]={};for(const id in window[k]||{}){const x=window[k][id];o[id]={title:x.title,name:x.name,makers:x.makers,sci:x.sci,regle:x.regle,r:x.r};size++}}
const VER=(window.wkQRules||{}).v+'.2.'+size;
let S=null,sb=null,user=null,cur='',idx=null,M=null;/* S = {uid,v,last,decks,c:{carte:{d,q,a,i,j,m:[fiches]}}} */

/* ----- Rangement : IndexedDB peut ne jamais répondre sur certains iPhone, chaque demande a un délai. */
const limit=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('délai dépassé')),ms))]);
let dbP=null;
const db=()=>dbP||(dbP=limit(new Promise((ok,no)=>{const r=indexedDB.open('wikipedis-questions',1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),5000).catch(e=>{dbP=null;throw e}));
async function box(mode,f){const d=await db();return limit(new Promise((ok,no)=>{const t=d.transaction('b',mode),r=f(t.objectStore('b'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)}),8000)}

/* ----- Rapprochement, par petits paquets pour ne pas bloquer la page. */
const pause=()=>new Promise(r=>setTimeout(r,0));
async function link(c,ids){if(!ids.length)return;M=M||window.wkMatch.build(SN,window.wkQRules||{});
  for(let i=0;i<ids.length;i++){const x=c[ids[i]];if(x)x.m=[...window.wkMatch.match(M,{id:ids[i],q:x.q,a:x.a})].map(([id,r])=>[id,inAnswer(x.a,r)?1:0]);if(i%150===149)await pause()}}
/* La fiche est la réponse : ces questions passent devant. */
const inAnswer=(a,r)=>!!(r&&r.w)&&(' '+window.wkMatch.words(a).map(y=>y[0]).join(' ')+' ').includes(' '+r.w.join(' ')+' ');

/* ----- Lecture du compte. */
const COLS='id,deck,deleted,updated_at,ft:data->f->>t,bt:data->b->>t,fi:data->f->>img,bi:data->b->>img,df:data->>definitionFirst';
function card(r){const sw=r.deck===STAR&&r.df!=='true',f=[r.ft||'',r.fi||''],b=[r.bt||'',r.bi||''],[q,a]=sw?[b,f]:[f,b];return {d:r.deck,q:q[0].trim(),a:a[0].trim(),i:q[1],j:a[1]}}
let busy=false;
async function sync(){if(!sb||!user||busy||!navigator.onLine)return;busy=true;
  try{const uid=user.id,d=await sb.from('decks').select('id').eq('user_id',uid).eq('deleted',false).contains('access',['memoris:flashcards']);if(d.error)throw d.error;
    const ds=d.data.map(x=>x.id).sort(),key=ds.join(' ');let old=S&&S.uid===uid?S:null;const full=!old||old.decks!==key;
    const c=full?{}:{...old.c};let last=full?'':old.last,ch=full&&!!old;const todo=[];
    if(ds.length)for(let from='';;){let q=sb.from('cards').select(COLS).eq('user_id',uid).order('id').limit(1000);
      if(full)q=q.in('deck',ds).eq('deleted',false);else q=q.gt('updated_at',old.last);if(from)q=q.gt('id',from);
      const r=await q;if(r.error)throw r.error;
      for(const x of r.data){from=x.id;if(x.updated_at>last)last=x.updated_at;
        if(x.deleted||!ds.includes(x.deck)){if(c[x.id]){delete c[x.id];ch=true}continue}
        const n=card(x),o=old&&old.v===VER&&old.c[x.id];ch=true;c[x.id]=n;if(o&&o.q===n.q&&o.a===n.a)n.m=o.m;else todo.push(x.id)}
      if(r.data.length<1000)break}
    if(!user||user.id!==uid||!ch&&old)return;
    await link(c,todo);S={uid,v:VER,last,decks:key,c};idx=null;draw();
    box('readwrite',s=>s.put(S,'s')).catch(()=>{})}
  catch(e){console.warn('Wikipedis : questions à relire plus tard',e)}
  finally{busy=false}}
/* Affichage immédiat depuis le navigateur, sans attendre le réseau. */
function who(){for(const k of AUTH)try{const v=JSON.parse(localStorage.getItem(k)||'null');const u=v&&(v.user||v.currentSession&&v.currentSession.user);if(u&&u.id)return u.id}catch(e){}return ''}
const ready=(async()=>{const uid=who();if(!uid)return;try{const s=await box('readonly',b=>b.get('s'));if(!s||s.uid!==uid)return;
    if(s.v!==VER){await link(s.c,Object.keys(s.c));s.v=VER;box('readwrite',b=>b.put(s,'s')).catch(()=>{})}
    S=s;draw()}catch(e){}})();
function connect(c,u){sb=c;user=u;ready.then(()=>{if(S&&S.uid!==u.id){S=null;idx=null;draw()}sync()})}
addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});

/* ----- Affichage. */
function of(id){if(!S)return [];if(!idx){idx=new Map();for(const k in S.c)for(const [f,a] of S.c[k].m||[]){if(!idx.has(f))idx.set(f,[]);idx.get(f).push([a,k])}}
  const seen=new Set();return (idx.get(id)||[]).slice().sort((x,y)=>y[0]-x[0]||(x[1]<y[1]?-1:1)).map(x=>S.c[x[1]]).filter(x=>{const k=(x.q||x.i)+'|'+x.a;if(seen.has(k)||!x.q&&!x.i)return false;seen.add(k);return true})}
/* Liens Markdown et gras : seul le texte reste. */
const txt=s=>esc(String(s).replace(/\[([^\]]+)\]\([^)]*\)?/g,'$1').replace(/\*\*|__/g,'')).replace(/\s*\n\s*/g,'<br>');
const img=v=>/^https:\/\//.test(v)?'<img src="'+esc(v)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">':/^(?:sb:|wiki:(?:fr|en|es):[^#]+$)/.test(v)?'<img data-v="'+esc(v)+'" alt="" hidden>':'';
const item=x=>'<details class="wq"><summary>'+(x.q?'<span>'+txt(x.q)+'</span>':'<span>'+esc(W.pic)+img(x.i)+'</span>')+'</summary><div class="wq-a">'+(x.a?'<p>'+txt(x.a)+'</p>':'')+img(x.j||(x.q?x.i:''))+'</div></details>';
const urls=new Map();
async function show(i){const v=i.dataset.v;delete i.dataset.v;try{
    if(!urls.has(v)){let u='';if(v.startsWith('sb:')){if(!sb)return;const r=await sb.storage.from('images').createSignedUrl(v.slice(3),3600);u=r.data&&r.data.signedUrl||''}
      else{const m=/^wiki:(\w+):(.+)$/.exec(v);let t=m[2];try{t=decodeURIComponent(t)}catch(e){}const r=await fetch('https://'+m[1]+'.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(t));u=r.ok?((await r.json()).thumbnail||{}).source||'':''}
      if(!u)return;urls.set(v,u)}
    i.onerror=()=>i.remove();i.src=urls.get(v);i.hidden=false}catch(e){}}
function draw(){const art=document.querySelector('.f-main');document.querySelector('.wqs')?.remove();if(!art||!cur||decodeURIComponent(location.hash.slice(1))!==cur)return;
  const L=of(cur);if(!L.length)return;
  const {T=s=>s,french:fr=()=>''}=window.wkL||{},s=document.createElement('section');s.className='wqs';s.lang='fr';
  s.innerHTML='<h2 lang="'+LG+'">'+W.h+'</h2>'+L.slice(0,FIRST).map(item).join('')+(L.length>FIRST?'<details class="lkm"><summary class="btn" lang="'+LG+'">'+W.all+' ('+L.length+')</summary>'+L.slice(FIRST).map(item).join('')+'</details>':'');
  const hs=[...art.querySelectorAll(':scope > h2')],nm=h=>(h.firstChild&&h.firstChild.textContent||'').trim(),at=n=>hs.find(h=>nm(h)===T(n)||fr(nm(h))===n);
  const to=at('Voir aussi')||at('Pour aller plus loin')||at('À lire aussi');
  if(to)to.before(s);else{const n=[...art.children].filter(e=>!e.matches('.note,.auto')).at(-1);n?n.after(s):art.append(s)}
  s.addEventListener('toggle',e=>{if(e.target.open)e.target.querySelectorAll(':scope > .wq-a img[data-v]').forEach(show)},true);
  s.querySelectorAll('summary img[data-v]').forEach(show)}
return {connect,show:id=>{cur=id;draw()}}
})();
