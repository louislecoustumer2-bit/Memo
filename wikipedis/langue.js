/* Wikipedis : lecture en français, en anglais ou en espagnol.
   Les fiches restent écrites en français (dates.js, personnes.js…). traductions/en.js et traductions/es.js, chargés seulement si l'on choisit
   la langue, donnent la traduction de chaque texte français ; un texte sans traduction reste en français.
   Fichiers de traduction générés par wikipedis-langues/build.mjs (fichiers du projet) : ne pas les modifier à la main. */
(()=>{
'use strict';
const LS='wikipedis-langue',L=window.wkLang==='en'||window.wkLang==='es'?window.wkLang:'fr',TR=L!=='fr'&&window.wkTr||null;
/* Repère d'un texte français : cyrb53, en base 36. */
const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36)};
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),plain=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,'\u00a0').replace(/&amp;/g,'&');
/* Un segment lié à un article (3e élément) devient <a href="id">, que la traduction garde en place. */
const html=r=>r.map(([t,s,l])=>l?'<a href="'+l+'">'+esc(t)+'</a>':/b/.test(s)?'<b>'+esc(t)+'</b>':esc(t)).join('');
/* Visite tous les textes à traduire ; f(texte) rend le remplacement. */
function visit(W,f){
  const s=(o,k)=>{if(o&&typeof o[k]==='string'&&/\p{L}/u.test(o[k])&&!/^https?:/.test(o[k]))o[k]=f(o[k],k)};
  const blocks=B=>{for(const b of B||[]){if(Array.isArray(b.r)){const h=html(b.r),t=f(h,'r');if(t!==h){b.r=t.split(/(<b>[\s\S]*?<\/b>|<a href="[\w-]+">[\s\S]*?<\/a>)/).filter(Boolean).map(x=>{const m=/^<a href="([\w-]+)">([\s\S]*)<\/a>$/.exec(x);return m?[plain(m[2].replace(/<[^>]*>/g,'')),'',m[1]]:/^<b>/.test(x)?[plain(x.slice(3,-4).replace(/<[^>]*>/g,'')),'b']:[plain(x.replace(/<\/?(?:b|a)\b[^>]*>/g,'')),'']});b.x=b.r.map(x=>x[0]).join('')}}else s(b,'x');s(b,'cap')}};
  for(const d of Object.values(W.artCatalogue||{})){for(const k of ['anal','bio','ctx','expl','idee','insp','oscars','src','story','year'])s(d,k);for(const k of ['qsens','quotes','scenes'])if(Array.isArray(d[k]))d[k].forEach((_,i)=>s(d[k],i));for(const t of d.teach||[]){s(t,0);s(t,1)}if(d.stats)s(d.stats,'u')}
  for(const g of [W.wkEvents,W.wkInventions,W.wkAnimals,W.wkDishes,W.wkCustoms,W.wkPlaces,W.wkEmpires])for(const e of Object.values(g||{})){for(const k of ['title','date','lieu','fam','classe','menu','auj','org','moment','statut','taille','metier','pays','symb','car','amel','nobel','who','type','age','unesco'])s(e,k);s(e.img,'cap');for(const x of e.faces||[])s(x,'cap');for(const x of e.trajet||[]){s(x,0);s(x,4)}blocks(e.blocks)}
  for(const p of Object.values(W.wkPersons||{})){const t=String(p.title||p.name||'').split(' · ');if(t[1]){const o={x:t.slice(1).join(' · ')};s(o,'x');p.title=t[0]+' · '+o.x}s(p.portrait,'cap');blocks(p.blocks)}
  for(const p of Object.values(W.wkPortraits||{}))s(p,'cap');
  for(const l of Object.values(W.wkFilmPhotos||{}))for(const x of l)s(x,1);
}
// Conserver la correspondance avec le français avant de remplacer les blocs.
const originals=new Map();
const textOf=s=>plain(s.replace(/<\/?(?:b|a)\b[^>]*>/g,'')).trim();
if(TR){
  visit(window,(s,k)=>{
    const t=TR.t[hash(s)];
    if(t===undefined)return s;
    const front=k==='r'?textOf(t):t.trim(),back=k==='r'?textOf(s):s.trim();
    if(front&&back&&front!==back)originals.set(front,back);
    return t;
  });
  for(const w of window.wkIndex||[])if(TR.w[w[0]])w[1]=TR.w[w[0]];
  document.documentElement.lang=L}
/* Textes de l'interface. */
const UI=TR&&TR.ui||{},T=s=>UI[s]===undefined?s:UI[s];
/* Prix : « Nobel Physique 1903 », « 2 Oscars Acteur », « Médaille Fields 1966 (refusée) ». */
const prix=s=>{if(!TR)return s;const m=/^(?:(\d+) )?(.*?)( \d{4})?( \(.*\))?$/.exec(s);return T(m[2])===m[2]?s:(m[1]?m[1]+' ':'')+T(m[2])+(m[3]||'')+(m[4]?' '+T(m[4].trim()):'')};
/* Choix de la langue, dans la barre du haut. */
const menu=()=>'<label class="lg" title="'+T('Langue')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5.5 5 12.5 0 18M12 3c-5 5.5-5 12.5 0 18"/></svg><span aria-hidden="true">'+L.toUpperCase()+'</span><select data-langs aria-label="'+T('Langue')+'">'+[['fr','Français'],['en','English'],['es','Español']].map(([l,n])=>'<option value="'+l+'" lang="'+l+'"'+(l===L?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
document.addEventListener('change',e=>{if(!e.target.matches||!e.target.matches('[data-langs]')||e.target.value===L)return;try{localStorage.setItem(LS,e.target.value)}catch(x){}
  const u=new URL(location.href);u.searchParams.delete('l');history.replaceState(null,'',u);location.reload()});
window.wkL={lang:L,T,prix,menu,visit,hash,french:s=>originals.get(s.trim()),note:()=>TR?'<p class="note auto">'+T('Traduction automatique du français : il peut rester des erreurs.')+'</p>':''};
})();
