/* Wikipedis : les notes personnelles et les textes modifiés par l'utilisateur.
   Rien n'est écrit dans les fiches d'origine : chaque changement est une entrée à part, posée par-dessus à l'affichage.
   Entrées : "<fiche>|n" (la note) et "<fiche>|s|<clé de section>" (texte d'une section, h = titre), u = date, del = effacée.
   Rangées dans le navigateur (wikipedis-mine-v1) et, si l'on est connecté, dans app_state (« wikipedis ») : l'entrée la plus récente gagne.
   Format du texte : une ligne par paragraphe, « • » pour une puce, **gras**. */
window.wkMine=(()=>{
'use strict';
const LS='wikipedis-mine-v1',URL_='https://hybxysgsfdrcslooyynk.supabase.co',KEY='sb_publishable_jIolORqVaBiN_-mlC6Reww_5F3yxao-';
const AUTH=['sb-hybxysgsfdrcslooyynk-auth-token','languis-sb-auth-v1','artis-sb-auth-v1'];
const {T,lang:LG}=window.wkL||{T:s=>s,lang:'fr'};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const PLUS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
let E={},open=null,redraw=()=>{},sb=null,user=null;

/* ----- Rangement ----- */
function clean(m){const o={};if(obj(m))for(const k in m){const e=m[k];if(!obj(e)||typeof e.u!=='number'||!/^[^|]+\|(n|s\|.+)$/.test(k))continue;
  o[k]=e.del?{del:1,u:e.u}:{x:String(e.x||''),u:e.u};if(!e.del&&typeof e.h==='string')o[k].h=e.h}return o}
function load(){try{E=clean(JSON.parse(localStorage.getItem(LS)||'{}'))}catch(e){E={}}}
function keep(){try{localStorage.setItem(LS,JSON.stringify(E));return true}catch(e){return false}}
/* Ajoute à E ce qui est plus récent dans m ; vrai si quelque chose a changé. */
function merge(m){let ch=false;for(const k in m)if(!E[k]||m[k].u>E[k].u){E[k]=m[k];ch=true}return ch}
const get=k=>E[k]&&!E[k].del?E[k]:null;
function put(k,v){merge(clean(readLS()));E[k]=Object.assign(v||{del:1},{u:Math.max(Date.now(),(E[k]?E[k].u:0)+1)});const ok=keep();sync();
  toast(!ok?'Enregistrement impossible : le stockage du navigateur est plein.':user?'Enregistré.':'Enregistré sur cet appareil. Connecte-toi dans Memoris ou Databasis pour le retrouver ailleurs.')}
function readLS(){try{return JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){return {}}}

/* ----- Synchronisation (compte commun aux applis) ----- */
let busy=false,again=false;
async function sync(){if(!sb||!user)return;if(busy){again=true;return}busy=true;
  try{const r=await sb.from('app_state').select('data').eq('user_id',user.id).eq('app','wikipedis').maybeSingle();if(r.error)throw r.error;
    const far=clean(r.data&&obj(r.data.data)?r.data.data.e:null),ch=merge(far);if(ch)keep();
    if(Object.keys(E).some(k=>!far[k]||far[k].u<E[k].u)){const w=await sb.from('app_state').upsert([{user_id:user.id,app:'wikipedis',data:{e:E}}],{onConflict:'user_id,app'});if(w.error)throw w.error}
    if(ch&&!open)redraw()}
  catch(e){console.warn('Wikipedis : synchronisation reportée',e)}
  finally{busy=false;if(again){again=false;sync()}}}
function connect(){let k='';try{k=AUTH.find(x=>localStorage.getItem(x))||''}catch(e){}if(!k)return;
  const s=document.createElement('script');s.src='../supabase.js';s.onload=async()=>{
    try{sb=window.supabase.createClient(URL_,KEY,{auth:{storageKey:k,flowType:'implicit',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,lock:async(n,t,fn)=>await fn()}});
      const r=await sb.auth.getSession();user=r&&r.data&&r.data.session&&r.data.session.user||null;sync();if(user){window.wkCards?.connect(sb,user.id);window.wkPics?.connect(sb,user);window.wkQuestions?.connect(sb,user)}}catch(e){sb=null}};
  document.head.append(s);
  addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()})}

/* ----- Texte <-> affichage ----- */
/* [[id|texte]] : lien vers un article de Wikipedis, gardé quand on modifie une section. */
const inline=l=>esc(l).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[\[([\w-]+)\|([^\]]+)\]\]/g,'<a class="il" href="#$1">$2</a>');
/* Affichage : paragraphes, listes à puces, et citations si la section en contenait. */
function html(x,quotes){let h='',ul=false;for(const l of String(x).split('\n')){const m=/^\s*•\s*(.*)$/.exec(l);
    if(m){if(!ul){h+='<ul class="mlist">';ul=true}h+='<li>'+inline(m[1])+'</li>';continue}
    if(ul){h+='</ul>';ul=false}if(!l.trim())continue;
    h+=quotes&&/^«.*»$/.test(l.trim())?'<blockquote>'+inline(l.trim())+'</blockquote>':'<p>'+inline(l)+'</p>'}
  return h+(ul?'</ul>':'')}
/* Lit un élément affiché ou l'éditeur, et rend le texte avec ses **gras**. */
function read(root){const L=[''];const add=(t,b)=>{const parts=t.replace(/\u00a0(?=$)/,' ').split('\n');parts.forEach((p,i)=>{if(i)L.push('');if(p)L[L.length-1]+=b?'\u0001'+p+'\u0002':p})};
  const block=/^(P|DIV|LI|BLOCKQUOTE|UL|OL|H[1-6])$/;
  const walk=(n,b)=>{for(const c of n.childNodes){
    if(c.nodeType===3){add(c.data,b);continue}if(c.nodeType!==1)continue;
    if(c.tagName==='A'&&/^#[\w-]+$/.test(c.getAttribute('href')||'')&&c.textContent.trim()){add('[['+c.getAttribute('href').slice(1)+'|'+c.textContent.replace(/[\[\]|]/g,'')+']]',b);continue}
    if(c.tagName==='BR'){if(c.nextSibling)L.push('');continue}
    const bl=block.test(c.tagName),w=c.style&&c.style.fontWeight,bb=(b||/^(B|STRONG)$/.test(c.tagName)||w==='bold'||+w>=600)&&w!=='normal';
    if(bl&&(L[L.length-1]||c.previousSibling))L.push('');
    if(c.tagName==='LI')add('• ',false);
    walk(c,bb);
    if(c.tagName==='B'&&c.parentNode.tagName==='LI'&&c.nextSibling)add(' ',false)}};
  walk(root,false);
  return L.map(l=>l.replace(/\u0002(\s*)\u0001/g,'$1').replace(/\u0001(\s*)(.*?)(\s*)\u0002/g,(m,a,t,z)=>t?a+'**'+t+'**'+z:a+z).replace(/\s+$/,'')).join('\n').replace(/\n{3,}/g,'\n\n').trim()}

/* ----- Éditeur ----- */
function lineOf(ed){const s=getSelection();if(!s.rangeCount)return null;let n=s.getRangeAt(0).startContainer;if(!ed.contains(n))return null;
  if(n===ed)n=ed.childNodes[Math.min(s.getRangeAt(0).startOffset,ed.childNodes.length-1)]||null;while(n&&n.parentNode!==ed)n=n.parentNode;return n}
function linesIn(ed){const s=getSelection();if(!s.rangeCount||!ed.contains(s.anchorNode))return [];const r=s.getRangeAt(0),a=[...ed.children].filter(d=>r.intersectsNode(d));if(a.length>1)return a;const l=lineOf(ed);return l?[l]:[]}
/* Chaque ligne de l'éditeur est un <div>. */
function tidy(ed){if(!ed.firstChild){ed.innerHTML='<div><br></div>';caret(ed.firstChild);return}
  for(const n of [...ed.childNodes])if(n.nodeType===3||!/^(DIV|P)$/.test(n.tagName)){const s=getSelection(),had=s.rangeCount&&(n===s.anchorNode||n.contains(s.anchorNode)),a=s.anchorNode,o=s.anchorOffset,d=document.createElement('div');n.replaceWith(d);d.append(n);if(had)try{s.collapse(a,o)}catch(e){}}}
function caret(n){const r=document.createRange(),s=getSelection();r.selectNodeContents(n);r.collapse(false);s.removeAllRanges();s.addRange(r)}
function firstText(n){const w=document.createTreeWalker(n,4);return w.nextNode()}
function bullet(ed){tidy(ed);if(!ed.contains(getSelection().anchorNode))caret(ed.lastChild);
  const ls=linesIn(ed);if(!ls.length)return;const all=ls.every(l=>/^\s*•/.test(l.textContent));
  for(const l of ls){if(all){let t=firstText(l);t.data=t.data.replace(/^\s*•\s*/,'');if(!l.textContent)l.innerHTML='<br>'}
    else if(!/^\s*•/.test(l.textContent)){if(!l.textContent)l.innerHTML='';l.prepend(document.createTextNode('• '))}}
  if(ls.length===1)caret(ls[0]);ed.dispatchEvent(new Event('input'))}
function editor(o){
  if(open)commit();
  const f=document.createElement('div');f.className='med'+(o.note?' med-n':'');
  f.innerHTML=(o.title!=null?'<input class="med-h" type="text" aria-label="Titre de la section" maxlength="120">':'')
    +'<div class="med-bar"><button type="button" data-b aria-label="Mettre en gras" aria-pressed="false"><b>'+T('Gras')[0]+'</b> '+T('Gras')+'</button><button type="button" data-l aria-label="Ajouter ou enlever une puce">• '+T('Puce')+'</button>'+(o.pic&&window.wkPics?'<button type="button" data-p>'+wkPics.icon+'Photo</button>':'')+'</div>'
    +'<div class="med-t" contenteditable="true" role="textbox" aria-multiline="true" aria-label="'+esc(o.label)+'" data-ph="'+esc(o.ph||'')+'"></div>'
    +'<div class="med-f"><button class="btn primary" type="button" data-ok>'+T('Enregistrer')+'</button><button class="btn" type="button" data-no>'+T('Annuler')+'</button>'+(o.reset?'<button class="btn med-r" type="button" data-reset>'+esc(o.reset)+'</button>':'')+'</div>';
  const ed=f.querySelector('.med-t'),hi=f.querySelector('.med-h'),bb=f.querySelector('[data-b]');if(hi)hi.value=o.title;
  ed.innerHTML=o.text?o.text.split('\n').map(l=>'<div>'+(inline(l)||'<br>')+'</div>').join(''):'<div><br></div>';
  const me=open={o,f,start:ed.innerHTML,value:()=>({x:read(ed),h:hi?hi.value.trim():null}),dirty:()=>ed.innerHTML!==me.start||(hi&&hi.value!==o.title)};
  const ph=()=>ed.classList.toggle('vide',!ed.textContent.trim());ph();
  try{document.execCommand('defaultParagraphSeparator',false,'div');document.execCommand('styleWithCSS',false,false)}catch(e){}
  ed.addEventListener('input',()=>{tidy(ed);ph()});
  let self=false;ed.addEventListener('beforeinput',e=>{if(self||e.inputType!=='insertParagraph')return;const l=lineOf(ed);if(!l||!/^\s*•/.test(l.textContent))return;
    if(/^\s*•\s*$/.test(l.textContent)){e.preventDefault();l.innerHTML='<br>';caret(l);return}
    e.preventDefault();self=true;document.execCommand('insertParagraph');document.execCommand('insertText',false,'• ');self=false});
  ed.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,(e.clipboardData.getData('text/plain')||'').replace(/\r/g,'').replace(/^[ \t]*[-*●▪][ \t]+/gm,'• '))});
  const st=()=>{if(!f.isConnected){document.removeEventListener('selectionchange',st);return}if(ed.contains(getSelection().anchorNode))bb.setAttribute('aria-pressed',String(document.queryCommandState('bold')))};document.addEventListener('selectionchange',st);
  f.querySelector('.med-bar').addEventListener('pointerdown',e=>e.preventDefault());f.querySelector('.med-bar').addEventListener('mousedown',e=>e.preventDefault());
  bb.onclick=()=>{ed.focus();document.execCommand('bold');st()};
  f.querySelector('[data-l]').onclick=()=>{ed.focus();bullet(ed)};
  const pb=f.querySelector('[data-p]');if(pb)pb.onclick=o.pic;
  f.querySelector('[data-ok]').onclick=()=>commit(true);
  f.querySelector('[data-no]').onclick=()=>{open=null;redraw()};
  const rs=f.querySelector('[data-reset]');if(rs)rs.onclick=()=>{if(rs.dataset.sure){open=null;o.del();redraw();return}rs.dataset.sure=1;rs.textContent=o.sure};
  ed.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();commit(true)}});
  return {f,focus:()=>{ed.focus();caret(ed.lastChild)}}}
/* Enregistre l'éditeur ouvert. Quitter la page enregistre aussi : rien n'est perdu. */
function commit(draw){const m=open;if(!m)return;open=null;if(m.dirty()){const v=m.value();m.o.save(v)}if(draw)redraw()}
let tT=0;function toast(t){let d=document.querySelector('.mtoast');if(!d){d=document.createElement('div');d.className='mtoast';d.setAttribute('role','status');document.body.append(d)}d.textContent=t;d.hidden=false;clearTimeout(tT);tT=setTimeout(()=>d.hidden=true,3800)}

/* ----- Fiche ----- */
function sections(art){const out=[],first={key:'intro',h:null,els:[]};let cur=first;out.push(first);
  for(const el of [...art.children]){if(el.matches('.f-kind,h1,.f-sub,.prix'))continue;
    if(el.tagName==='H2'){const n=el.textContent.trim();let key=n.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'section';while(out.some(s=>s.key===key))key+='-2';cur={key,h:el,name:n,els:[]};out.push(cur);continue}
    if(el.matches('p,ul,ol,blockquote'))cur.els.push(el)}
  return out.filter(s=>s.els.length)}
function decorate(id){
  const art=document.querySelector('.f-main');if(!art)return;/* Les textes modifiés sont en français : dans une autre langue, on montre la fiche d'origine traduite, avec la note seulement. */
  const secs=LG==='fr'?sections(art):[];
  const last=art.querySelector('.f-sub')||art.querySelector('h1');
  // Sections modifiées
  for(const s of secs){s.k=id+'|s|'+s.key;s.orig={h:s.name||null,quotes:s.els.some(e=>e.tagName==='BLOCKQUOTE')};const v=get(s.k);
    if(v){const t=document.createElement('div');t.className='msec';t.innerHTML=html(v.x,s.orig.quotes);s.els[0].before(t);s.els.forEach(e=>e.remove());s.els=[t];if(s.h&&v.h)s.h.textContent=s.name=v.h;s.mod=true}}
  // Note
  const nk=id+'|n',nv=get(nk),box=document.createElement('section');box.className='mnote';box.setAttribute('aria-label',T('Mes notes'));
  const edNote=()=>{const e=editor({note:true,pic:()=>wkPics.pick(id),label:T('Mes notes'),ph:T('Écris ta note ici…'),text:nv?nv.x:'',reset:nv?T('Effacer la note'):'',sure:T('Confirmer l’effacement'),del:()=>put(nk,null),save:v=>{if(v.x)put(nk,{x:v.x});else if(nv)put(nk,null)}});
    box.className='mnote';box.innerHTML='<div class="mnote-h"><b>'+T('Mes notes')+'</b></div>';box.append(e.f);e.focus()};
  if(nv){box.innerHTML='<div class="mnote-h"><b>'+T('Mes notes')+'</b><button class="mbtn sm" type="button">'+PEN+T('Modifier')+'</button></div><div class="mnote-t">'+html(nv.x)+'</div>';box.querySelector('button').onclick=edNote}
  else{box.className='mnote add';box.innerHTML='<button class="mbtn" type="button">'+PLUS+T('Ajouter une note')+'</button>';box.querySelector('button').onclick=edNote}
  last.after(box);
  window.wkPics?.decorate(id,box,toast);
  // Un bouton discret par section
  for(const s of secs){const b=document.createElement('button');b.type='button';b.className='msed';b.innerHTML=PEN+'Modifier';b.setAttribute('aria-label','Modifier '+(s.name?'la section « '+s.name+' »':'l’introduction'));
    window.wkPics?.decorate(id,s.els[s.els.length-1],toast,s.key);
    if(s.h){s.h.classList.add('mh');s.h.append(b)}else{b.classList.add('mi');s.els[0].before(b)}
    b.onclick=()=>{const text=s.els.map(e=>e.matches('p,blockquote')?read(e):read(e)).filter(Boolean).join('\n');
      const e=editor({pic:()=>wkPics.pick(id,s.key),label:'Texte de la section',title:s.h?s.name:null,text,reset:s.mod?'Revenir au texte d’origine':'',sure:'Confirmer : effacer ma version',del:()=>put(s.k,null),
        save:v=>put(s.k,Object.assign({x:v.x},v.h&&v.h!==s.orig.h?{h:v.h}:{}))});
      s.els[0].before(e.f);s.els.forEach(x=>x.hidden=true);if(s.h)s.h.hidden=true;else b.hidden=true;e.focus()}}
}
addEventListener('pagehide',()=>commit());
addEventListener('beforeunload',()=>commit());
addEventListener('storage',e=>{if(e.key===LS&&!open){load();redraw()}});
load();connect();
return {decorate,commit,on:f=>{redraw=f},text:id=>Object.keys(E).filter(k=>k.startsWith(id+'|')&&!E[k].del).map(k=>E[k].x).join(' '),has:id=>!!get(id+'|n')}
})();
