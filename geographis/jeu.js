/* Géopolitis : le jeu. Chargé au premier appui sur « Jouer » ; carte.js lui prête la carte (A).
   Deux sortes de questions : « nom » (la carte montre un trajet ou un lieu, on écrit le nom) et « lieu » (on touche la carte au bon endroit).
   Textes des questions : questions-fr/en/es.json (fabriqués par quiz.js), id -> [question, précision, indice]. Une carte sans texte a une question simple. */
window.geoJeu=A=>{
'use strict';
const {T,esc,norm,G,U}=A,N=10,KEY='geopolitis-jeu',PERS=new Set(['person','artiste','musicien','ecrivain']);
const save=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}})();save.ok=save.ok||{};save.non=save.non||{};
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
const el=document.createElement('section');el.className='gm';el.setAttribute('aria-label',T('Le jeu'));document.body.append(el);
const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const MED='<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+A.SIGN.prix[1]+'M8 16.500l4 2 4-2V23l-4-2-4 2z"/></svg>';
let Q=window.geoQuestions||null,E=window.geoCamps||null,round=null,q=null,guess=null,sol=null;
/* ----- Choix de la partie : au départ, ce que montre la carte ----- */
const pr=save.choix||{};let theme=A.map(),kinds=null,type=pr.type||'tout';
const own=t=>A.MAPS[t][1].filter(k=>A.ORDER.includes(k)&&k!=='danse'&&k!=='resolu');
if(theme!=='monde'&&!A.full())kinds=new Set(own(theme).filter(k=>A.on.has(k)));
const kindOf=i=>i.k==='danse'?'tradition':i.k==='resolu'?'crime':i.k;
/* Une carte peut être sur deux thèmes (Voltaire : Histoire et Culture). */
const inTheme=i=>theme==='monde'||A.MAPS[theme][1].includes(i.k)||theme!=='hs'&&(G.aussi[i.id]||'')===theme[0];
const pool=()=>A.items.filter(i=>inTheme(i)&&(!kinds||kinds.has(kindOf(i))||theme==='histoire'&&PERS.has(i.k)&&kinds.has('person')||theme==='culture'&&i.k==='person'&&kinds.has('ecrivain')));
const done=l=>l.filter(i=>save.ok[i.id]).length;
const btn=(a,v,on,h)=>'<button data-'+a+'="'+v+'" aria-pressed="'+on+'">'+h+'</button>';
function menu(){round=q=guess=sol=null;A.era(null,null);api.hl.clear();A.show(null);const l=pool();
  el.innerHTML='<div class="gt"><h2 style="flex:1" id="gh">'+T('À toi de jouer !')+'</h2><button class="x" data-a="quit" aria-label="'+T('Quitter le jeu')+'">'+X+'</button></div>'
   +'<p class="gc" style="margin:0">'+T('{n} questions. Écris le nom qui se cache sur la carte, ou montre le bon endroit.',{n:N})+'</p>'
   +'<div class="gq">'+T('Thème')+'</div><div class="go3">'+['monde','histoire','nature','culture','hs'].map(m=>btn('m',m,m===theme,T(m==='monde'?'Tout':A.MAPS[m][0]))).join('')+'</div>'
   +(theme==='monde'?'':'<div class="go3" style="margin-top:8px">'+own(theme).map(k=>btn('k',k,!!kinds&&kinds.has(k),A.dot(k)+(k==='crime'?T('Affaires criminelles'):A.KIND[k].n))).join('')+'</div>')
   +'<div class="gq">'+T('Questions')+'</div><div class="go3">'+btn('t','tout',type==='tout',T('Les deux'))+btn('t','nom',type==='nom',T('Trouver le nom'))+btn('t','lieu',type==='lieu',T('Montrer sur la carte'))+'</div>'
   +'<div class="g2"><button class="gb" data-a="go">'+T('Commencer')+'</button></div><p class="gc" style="margin-bottom:0;color:var(--muted);font-size:.92rem">'+T('Cartes réussies : {a} sur {b}',{a:A.fmt(done(l)),b:A.fmt(l.length)})+(save.max?' · '+T('meilleur score : {n} sur 100',{n:save.max}):'')+'</p>'}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* D'abord les cartes jamais réussies ; trois au plus sont des cartes manquées une autre fois. */
function deal(){const l=shuffle(pool()),miss=l.filter(i=>save.non[i.id]&&!save.ok[i.id]).slice(0,3),neuf=l.filter(i=>!save.ok[i.id]&&!save.non[i.id]),rest=l.filter(i=>!miss.includes(i)&&!neuf.includes(i));
  return shuffle(miss.concat(neuf,rest).slice(0,N))}
async function go(){save.choix={type};store();
  if(!Q){el.querySelector('[data-a=go]').disabled=true;try{const r=await fetch('questions-'+A.LANG+'.json');Q=window.geoQuestions=r.ok?await r.json():{}}catch(e){Q={}}}
  if(!E)try{const r=await fetch('camps-'+A.LANG+'.json');E=window.geoCamps=r.ok?await r.json():{}}catch(e){E={}}
  if(api.off)return;const l=deal();if(!l.length)return;round={l,n:0,pts:0,log:[]};ask()}
/* ----- Une question ----- */
const low=t=>t.replace(/^(Le |La |Les |L’|Un |Une |Des |El |Los |Las |The )/,m=>m.toLowerCase()),plural=t=>/^(Les|Des|Los|Las) /.test(t);
/* La question sur le lieu vient des fichiers de questions : [texte, étape (0 = naissance, -1 = lieu de la carte), indice sous la question]. */
function where(i){const h=(Q[i.id]||[])[3],r=h&&h[1]>=0&&A.makeRoute(i),e=r&&r.p[h[1]];
  /* Un livre est placé là où il a été écrit ; la question, elle, porte souvent sur l'endroit de l'histoire. */
  const sc=h&&h[0]&&h[1]===-1&&(G.scene||{})[i.id];if(sc)return {q:h[0],x:A.px(sc[1]),y:A.py(sc[0]),n:T(sc[2]),sc:1};
  if(h&&h[0])return e?{q:h[0],x:((e.x%U)+U)%U,y:e.y,n:e.n}:{q:h[0],x:i.x,y:i.y,n:i.n};
  const o=place(i);if(h&&h[2]&&!o.c)o.c=h[2];return o}
function place(i){const t=low(i.t),a=i.s.split(' · ')[0],s=(x,y)=>T(plural(i.t)?y:x,{t,a});
  if(PERS.has(i.k))return {q:T('Où est le lieu de naissance de {t} ?',{t:i.t}),x:i.x,y:i.y,n:i.n};
  const o={x:i.x,y:i.y,n:i.n};
  o.q=i.k==='animal'&&G.zones[i.id]?s('Où vit {t} ?','Où vivent {t} ?'):i.k==='lieu'||i.k==='monument'?s('Où se trouve {t} ?','Où se trouvent {t} ?'):i.k==='date'?T('Où cela s’est-il passé : {t} ?',{t:i.t}):i.k==='invention'?T('Où cette invention est-elle née : {t} ?',{t:i.t}):i.k==='tradition'?T('Où vit-on cette tradition : {t} ?',{t:i.t}):i.k==='tableau'?T('Où ce tableau a-t-il été peint : « {t} » ({a}) ?',{t:i.t,a}):i.k==='livre'?T('Dans quelle ville ce livre a-t-il été écrit : « {t} » ({a}) ?',{t:i.t,a}):i.k==='perso'?T('Où commence l’histoire de {t} ?',{t:i.t}):s('D’où vient {t} ?','D’où viennent {t} ?');return o}
/* « Mort à Venise » : le titre donne déjà la réponse, on demande donc le nom. */
const given=i=>{const h=(Q[i.id]||[])[3];return !(h&&h[0])&&giv(i)};
/* Le nom de la carte, écrit au-dessus d'une question « où » qui ne le dit pas ; jamais quand il donnerait le lieu. */
const giv=i=>{const t=' '+norm(i.t)+' ';return [i.n.split(/[,(]/)[0],...i.c.map(c=>(G.pays[c]||[''])[0])].some(n=>norm(n).split(' ').some(x=>x.length>3&&t.includes(' '+x+' ')))};
const about=i=>{const h=(Q[i.id]||[])[3];if(!h||!h[0]||PERS.has(i.k)||i.k==='empire'||giv(i))return '';const n=' '+norm(h[0])+' ',w=norm(i.t).split(' ').filter(x=>x.length>3);
  return w.length&&w.every(x=>n.includes(' '+x.slice(0,Math.max(4,x.length-2))))?'':i.t+(i.k==='livre'||i.k==='tableau'?' · '+i.s.split(' · ')[0]:'')};
const asked=i=>type==='tout'?(Math.random()<.5||given(i)?'nom':'lieu'):type;
/* Batailles et dates (camps-*.json) : id -> [phrase d'ouverture, année de la carte, empires en présence, 1 = la phrase dirait où]. */
const TINT=['#E2572B','#2F6FD0','#3E9B4F','#8E4EC6','#C99700','#C2347F'];
function opening(i){const e=E&&E[i.id];if(!e){A.era(null,null);return}
  const hide=e[3]&&q.k==='lieu';q.o=hide?e[0].split(',')[0]+'.':e[0];q.e=true;A.era(e[1],new Map((hide?[]:e[2]).map((id,n)=>[id,TINT[n%TINT.length]])))}
function ask(){const i=round.l[round.n];guess=sol=null;api.hl.clear();q={i,k:asked(i),h:0};opening(i);const f=Q[i.id];
  if(q.k==='nom'){q.t=f&&f[0]||T('Qui, ou quoi, se cache ici ?');q.c=f?f[1]:i.k==='animal'?i.s:'';q.hint=f&&f[2]||'';
    if(i.k==='date'&&G.temps[i.id]&&!q.o)q.t+=' ('+dateOf(i)+')';A.show(i,!!G.trajets[i.id])}
  else{Object.assign(q,{w:where(i)});q.t=q.w.q;q.c=q.w.c||'';A.show(null)}
  card();frame()}
const dateOf=i=>i.s&&i.s.length<40?i.s:A.yr(G.temps[i.id][0]);
/* Le cadre d'une date : le lieu et le centre des empires, sauf ceux du bout du monde. */
const near=(x,c)=>x-c>U/2?x-U:c-x>U/2?x+U:x;
function frame(){const i=q.i;
  if(q.e&&!sol){const l=A.camps(i).filter(e=>e.p).map(e=>[near(e.p.x,i.x),e.p.y]).filter(p=>Math.abs(p[0]-i.x)<U*.3);if(l.length||q.k==='nom'){l.push([i.x,i.y]);const X=l.map(p=>p[0]),Y=l.map(p=>p[1]),m=q.k==='nom'?30:70;A.fit([Math.min(...X)-m,Math.min(...Y)-m,Math.max(...X)+m,Math.max(...Y)+m],4.8);return}}
  if(q.k==='lieu'&&!sol){const m=A.minZ();A.fly(A.px(15),A.py(25),Math.max(m,A.size()[0]<760?1.4:2));return}
  const b=[];if(q.k==='nom'&&G.trajets[i.id]){A.fitRoute();return}
  if(G.zones[i.id])for(const z of G.zones[i.id])for(const p of z)b.push([A.px(p[0]),A.py(p[1])]);
  if(sol)b.push([sol.x,sol.y]);else b.push([i.x,i.y]);
  if(guess){let x=guess.x;const c=sol.x;if(x-c>U/2)x-=U;if(c-x>U/2)x+=U;b.push([x,guess.y])}
  const v=[Math.min(...b.map(p=>p[0])),Math.min(...b.map(p=>p[1])),Math.max(...b.map(p=>p[0])),Math.max(...b.map(p=>p[1]))];A.fit(v,b.length>1?5:4.2)}
const head=()=>'<div class="gt"><span class="gs">'+(round.n+1)+'/'+round.l.length+'</span><span class="gp"><i style="width:'+(round.n+(sol?1:0))/round.l.length*100+'%"></i></span><span class="gs">'+T('{n} points',{n:round.pts})+'</span><button class="x" data-a="quit" aria-label="'+T('Quitter le jeu')+'">'+X+'</button></div>';
/* Première lettre de chaque mot, puis des tirets. */
const mask=t=>t.split(' ').map(w=>w.replace(/[\p{L}\p{N}]+/gu,m=>m.length<3&&/^\p{Ll}/u.test(m)?m:m[0]+'_'.repeat(m.length-1))).join('  ');
const legend=()=>A.camps().sort((a,b)=>TINT.indexOf(a.c)-TINT.indexOf(b.c)).map(e=>'<span><i style="background:'+e.c+'"></i>'+esc(e.n)+'</span>').join('');
function card(){const i=q.i;const ab=q.k==='lieu'?about(i):'';let h=head()+(q.o?'<p class="go1">'+esc(q.o)+'</p><div class="gk">'+legend()+'</div>':'')+'<h2 id="gq" tabindex="-1">'+(ab?'<small class="ga">'+esc(ab)+'</small>':'')+esc(q.t)+'</h2>'+(q.c?'<p class="gc">'+esc(q.c)+'</p>':'');
  if(q.k==='nom'){const c=clues();for(let n=0;n<q.h;n++)h+='<div class="gh">'+c[n]+'</div>';
    h+='<form class="gf"><input id="gi" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="'+T('Ta réponse')+'" aria-label="'+T('Ta réponse')+'"><button class="gb">'+T('Valider')+'</button></form><div class="gl">'+(q.h<c.length?'<button data-a="hint">'+T('Indice (−2 points)')+'</button>':'')+'<button data-a="skip">'+T('Je ne sais pas')+'</button></div>'}
  else h+='<div class="g2"><button class="gb" data-a="here"'+(guess?'':' disabled')+'>'+T(guess?'Valider cet endroit':'Touche la carte')+'</button></div><div class="gl"><button data-a="skip">'+T('Je ne sais pas')+'</button></div>';
  const v=el.querySelector('#gi'),old=v?v.value:'';el.innerHTML=h;const n=el.querySelector('#gi');if(n){n.value=q.typed==null?old:q.typed;if(matchMedia('(pointer:fine)').matches)n.focus({preventScroll:true})}}
/* Une photo de tableau ou de livre donnerait le titre du livre : elle vient en dernier. */
const clues=()=>{const i=q.i,o=[];if(q.hint)o.push(esc(q.hint));o.push('<b>'+esc(mask(i.t))+'</b>');if(i.im&&i.k!=='livre')o.push('<img src="'+esc(A.img(i,500))+'" alt="'+T('Photo de la carte cherchée')+'" referrerpolicy="no-referrer" onerror="this.parentNode.remove()">');return o};
/* ----- La réponse écrite : sans accents, avec quelques fautes, et un mot suffit s'il ne désigne qu'une carte ----- */
const STOP=new Set('le la les l de du des d un une et a au aux en the of and in to el los las del y al o von van'.split(' '));
const NUM=/^[ivx]+$/,ROM=n=>'x'.repeat(n/10|0)+['','i','ii','iii','iv','v','vi','vii','viii','ix'][n%10];
const words=t=>{const w=norm(t).split(' ').filter(Boolean).map(x=>/^\d\d?$/.test(x)&&+x&&+x<31?ROM(+x):x),k=w.filter(x=>!STOP.has(x));return k.length?k:w};
const lev=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]};
const like=(a,b)=>a===b||/^\d+$|^[ivx]+$/.test(a+b)===false&&lev(a,b)<=(Math.min(a.length,b.length)>7?2:Math.min(a.length,b.length)>3||Math.min(a.length,b.length)===3&&a.length!==b.length&&a[0]===b[0]?1:0);
const group=i=>PERS.has(i.k)?'p':i.k;let idx=null;
function right(i,s){const w=words(s);if(!w.length)return false;if(!idx)idx=A.items.map(j=>({g:group(j),w:new Set(words(j.t).concat(words(j.o)))}));
  for(const t of new Set([i.t,i.o])){const k=words(t);
    /* Louis XVI n'est pas Louis XIV. */
    if(w.some(x=>NUM.test(x)&&!k.includes(x)&&k.some(y=>NUM.test(y))))continue;
    if(like(w.join(''),k.join('')))return true;
    const m=k.filter(x=>w.some(y=>like(x,y)));if(!m.length||!w.some(y=>y.length>2&&k.some(x=>like(x,y))))continue;
    if(m.length===k.length)return true;
    /* La réponse contient surtout de bons mots, et ces mots ne vont qu'à très peu de cartes de la même sorte. */
    if(m.length*2<=w.filter(x=>x.length>2||NUM.test(x)).length)continue;const g=group(i);if(idx.filter(j=>j.g===g&&m.every(x=>j.w.has(x))).length<=(PERS.has(i.k)?3:2))return true}
  return false}
/* ----- L'endroit touché ----- */
const lon=x=>x/U*360-180,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/U)))*180/Math.PI,rad=Math.PI/180;
const km=(a,b)=>{const p=lat(a.y)*rad,r=lat(b.y)*rad,d=(lon(b.x)-lon(a.x))*rad;return 6371*Math.acos(Math.min(1,Math.sin(p)*Math.sin(r)+Math.cos(p)*Math.cos(r)*Math.cos(d)))};
function zoneKm(id,g){let best=1e9;for(const z of G.zones[id]){const P=z.map(p=>({x:A.px(p[0]),y:A.py(p[1])}));let inside=false;
    for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.y>g.y)!==(b.y>g.y)&&g.x<(b.x-a.x)*(g.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
      const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((g.x-a.x)*dx+(g.y-a.y)*dy)/(dx*dx+dy*dy||1)));best=Math.min(best,km(g,{x:a.x+t*dx,y:a.y+t*dy}))}
    if(inside)return 0}return best}
/* Juste : dans la zone ou le pays, ou à moins de 300 km. Presque : à moins de 1 000 km, ou dans le bon pays. */
const WIDE=new Set(['animal','plante','plat','boisson','danse','tradition']);
function judge(){const i=q.i,z=WIDE.has(i.k)&&G.zones[i.id]?zoneKm(i.id,guess):null,d=z==null?km(guess,q.w):z,c=guess.c&&i.c.includes(guess.c);
  return {d,r:d<=300||WIDE.has(i.k)&&c?2:d<=1000||c&&!PERS.has(i.k)?1:0}}
/* Une personne : l'épisode de la question. Pour « qui est-ce ? », le paragraphe qui partage le plus de mots rares avec la question ; à défaut, le premier. */
const deep=t=>new Set(norm(t).split(' ').filter(x=>x.length>4).map(x=>x.slice(0,6)));
const flat=b=>Array.isArray(b.r)?b.r.map(x=>x[0]).join(''):b.x||'';
function episode(i,n){const h=(Q[i.id]||[])[3];if(q.k==='lieu')return h&&h[0]&&h[1]>=0&&h[1]<n?h[1]:0;
  const P=[];for(let k=0;k<n;k++)P.push(deep(A.bioOf(i.id,k).map(flat).join(' ')));const own=deep(i.t+' '+i.o),w=[...deep(q.t)].filter(x=>!own.has(x));let best=0,top=.9;
  P.forEach((p,k)=>{const s=w.reduce((s,x)=>s+(p.has(x)?1/P.filter(z=>z.has(x)).length:0),0);if(s>top+(k?.01:0)){top=s;best=k}});return best}
/* Le paragraphe de l'étape k, tiré de la biographie ; sans paragraphe, le lieu, la date et l'étape. */
function step(k){const i=q.i,rt=A.route(),p=rt.p[k],B=A.bioOf(i.id,k),bx=el.querySelector('.ge');if(!bx)return;A.mark(k);
  bx.innerHTML='<h3><i style="--c:'+A.SIGN[p.s][0]+'">'+A.signSvg(p.s)+'</i><span>'+(k+1)+'. '+esc(p.n)+'<small>'+esc([A.yr(p.a),k?p.w:T('naissance')].filter(Boolean).join(' · '))+'</small></span></h3>'+B.map(b=>'<p>'+A.runs(b)+'</p>').join('')
    +(p.lk&&!B.some(b=>(b.r||[]).some(x=>x[2]===p.lk.id))?'<button class="gn" data-r="'+esc(p.lk.id)+'">'+A.dot(A.kk(p.lk))+esc(p.lk.t)+'</button>':'');bx.scrollTop=0}
function life(){const me=q;const go=()=>{if(q===me&&sol&&A.route()){step(episode(me.i,A.route().p.length));A.fitRoute()}};A.show(me.i,true);go();A.loadBios().then(go)}
/* Sous le nom : pour un roi ou un empereur, les dates de règne à la place des dates de vie ; pour un lauréat, ses prix. */
const qui=i=>{const k=(G.rois||{})[i.id],g=G.regnes[i.id];return k&&g?T(k===2?'Au pouvoir : {d}':'Règne : {d}',{d:A.span(g)})+' · '+i.s.split(' · ').slice(1).join(' · '):i.s};
const prix=i=>{const l=(G.prix||{})[i.id];return l?'<ul class="gx">'+l.map(s=>{const m=/^(?:(\d+) )?(.*?)( \d{4})?( \(.*\))?$/.exec(s);return '<li>'+MED+esc((m[1]>1?m[1]+' ':'')+T(m[2])+(m[3]||'')+(m[4]?' '+T(m[4].trim()):''))+'</li>'}).join('')+'</ul>':''};
function finish(r,d){const i=q.i,p=r===2?Math.max(4,10-2*q.h):r===1?5:0;const vie=PERS.has(i.k)&&!!G.trajets[i.id];sol={x:q.w?q.w.x:i.x,y:q.w?q.w.y:i.y,r,p,vie};round.pts+=p;round.log.push({i,p});
  if(r===2){save.ok[i.id]=1;delete save.non[i.id]}else save.non[i.id]=1;store();
  if(q.k==='lieu'){if(WIDE.has(i.k))for(const c of i.c)api.hl.add(c);if(!PERS.has(i.k)&&!q.w.sc)A.show(i)}
  const last=round.n+1===round.l.length,im=i.im?'<span class="th" style="--c:'+A.KIND[A.kk(i)].c+'"><img src="'+esc(A.img(i,250))+'" alt="" referrerpolicy="no-referrer" onerror="this.remove()"></span>':'';
  const ou=q.w?q.w.n:i.n,dist=q.k==='lieu'&&guess&&d>0&&r<2?T('Tu étais à {n} km.',{n:A.fmt(d<100?Math.round(d):Math.round(d/10)*10)})+' ':'';
  el.innerHTML=head()+'<div class="gr">'+im+'<div><h2 id="gq" tabindex="-1"><small class="'+(r===2?'bon':r?'pre':'non')+'">'+T(r===2?'Bravo !':r?'Presque !':guess||q.typed?'Raté !':'La réponse')+(p?' +'+p:'')+'</small>'+esc(i.t)+'</h2><p>'+dist+(vie?'':esc(ou))+(PERS.has(i.k)?(vie?'':' · ')+esc(qui(i)):q.k==='lieu'&&q.c?' · '+esc(q.c):q.k==='nom'&&i.s?' · '+esc(i.s):'')+'</p></div></div>'+prix(i)+(vie?'<div class="ge" tabindex="0"></div>':q.o?'<div class="gk">'+legend()+'</div>':'')
    +'<div class="g2"><button class="gb sec2" data-r="'+esc(i.id)+'">'+T('Lire l’article')+'</button><button class="gb" data-a="next">'+T(last?'Voir mon score':'Suivante')+'</button></div>';
  if(vie)life();else if(q.k==='lieu'||!G.trajets[i.id])frame();A.draw();el.querySelector('[data-a=next]').focus({preventScroll:true})}
function end(){A.era(null,null);const s=Math.round(round.pts/round.l.length*10),rec=s>(save.max||0);if(rec)save.max=s;store();q=guess=sol=null;api.hl.clear();A.show(null);
  el.innerHTML='<div class="gt"><h2 style="flex:1" id="gq" tabindex="-1">'+T('{n} points sur 100',{n:s})+(rec&&s?' · '+T('nouveau record !'):'')+'</h2><button class="x" data-a="quit" aria-label="'+T('Quitter le jeu')+'">'+X+'</button></div><p class="gc" style="margin:0">'+T('Cartes réussies : {a} sur {b}',{a:A.fmt(done(pool())),b:A.fmt(pool().length)})+'</p><ul class="gz">'
    +round.log.map(({i,p})=>'<li><button data-r="'+esc(i.id)+'">'+A.dot(A.kk(i))+'<b>'+esc(i.t)+'</b><i class="'+(p>5||p===4?'bon':p?'pre':'non')+'">'+(p?'+'+p:'0')+'</i></button></li>').join('')+'</ul><div class="g2"><button class="gb sec2" data-a="menu">'+T('Changer de thème')+'</button><button class="gb" data-a="go">'+T('Rejouer')+'</button></div>';A.fly(A.px(12),A.py(30),A.minZ())}
/* ----- Gestes ----- */
el.addEventListener('submit',e=>{e.preventDefault();if(sol)return;const v=el.querySelector('#gi').value.trim();if(!v)return;q.typed=v;
  const ok=right(q.i,v);el.querySelector('#gi').blur();finish(ok?2:0)});
el.addEventListener('click',e=>{const a=e.target.closest('a[data-read]');if(a){e.preventDefault();A.read(a.dataset.read,a.dataset.t);return}const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.r){A.read(d.r);return}
  if(d.m){theme=d.m;kinds=null;menu();el.querySelector('[data-m='+theme+']').focus()}
  else if(d.k){kinds=kinds||new Set();kinds.has(d.k)?kinds.delete(d.k):kinds.add(d.k);if(!kinds.size)kinds=null;menu();el.querySelector('[data-k='+d.k+']').focus()}
  else if(d.t){type=d.t;menu();el.querySelector('[data-t='+type+']').focus()}
  else if(d.a==='quit')api.quit();else if(d.a==='go')go();else if(d.a==='menu')menu();
  else if(d.a==='hint'){q.h++;q.typed=el.querySelector('#gi').value;card();q.typed=null;frame()}
  else if(d.a==='skip'){guess=null;q.typed=null;finish(0)}
  else if(d.a==='here'&&guess){const j=judge();finish(j.r,j.d)}
  else if(d.a==='next'){round.n++;round.n<round.l.length?ask():end()}});
const api={el,hl:new Set(),off:false,
  /* Les empires de l'époque viennent d'arriver. */
  era(){if(!q||!q.e)return;const b=el.querySelector('.gk');if(b)b.innerHTML=legend();frame()},
  stop(k){if(sol&&sol.vie)step(k)},
  quit(){api.off=true;el.remove();A.stop();document.querySelector('#play').focus({preventScroll:true})},
  tap(x,y){if(sol&&sol.vie){const k=A.stopAt(x,y);if(k>=0)step(k);return}if(!q||q.k!=='lieu'||sol)return;const w=A.toWorld(x,y),neuf=!guess;guess={x:((w[0]%U)+U)%U,y:Math.max(0,Math.min(U,w[1])),c:A.hitCountry(x,y)};if(neuf)card();A.draw()},
  /* L'endroit touché, le bon endroit, et l'écart entre les deux. */
  paint(ctx,from,to,s){if(sol&&sol.vie&&!guess)return;if(!guess&&!(sol&&q&&q.k==='lieu'))return;const [W,H]=A.size(),at=(p,n)=>[(p.x+n*U-A.cam.x)*s+W/2,(p.y-A.cam.y)*s+H/2];
    for(let n=from-1;n<=to+1;n++){const b=sol&&at(sol,n);let a=guess&&at(guess,n);
      if(a&&b){const w=U*s;if(a[0]-b[0]>w/2)a[0]-=w;if(b[0]-a[0]>w/2)a[0]+=w;ctx.setLineDash([7,6]);ctx.lineCap='round';ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.lineWidth=2.500;ctx.strokeStyle='#16292D';ctx.stroke();ctx.setLineDash([])}
      if(b&&!sol.vie){A.disc(b[0],b[1],11,'#fff');A.disc(b[0],b[1],8,'#1B7F3A');if(PERS.has(q.i.k))A.pin(b[0],b[1],q.i)}
      if(a){ctx.shadowColor='#16292d73';ctx.shadowBlur=7;A.disc(a[0],a[1],12,'#fff');ctx.shadowBlur=0;ctx.shadowColor='transparent';A.disc(a[0],a[1],9,sol&&sol.r===2?'#1B7F3A':sol&&sol.r===0?'#C2321F':'#0066FF');A.disc(a[0],a[1],3,'#fff')}}},
  /* Pour les tests. */
  state:()=>({round,q,guess,sol}),right,force:(l,k)=>{type=k;round={l,n:0,pts:0,log:[]};ask()}};
A.start(api);menu()};
