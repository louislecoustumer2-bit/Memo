/* Fabrique wikipedis/films.js à partir des textes de ce dossier, et recopie les titres dans app.html (artSeed.cinema).
   f*.txt : #rang|titre|réalisateurs|année|page Wikipédia en anglais (affiche)|autres titres|acteurs, puis S (synopsis), A (analyse),
   C (scènes, « || » entre deux), O (Oscars), R (œuvre d'origine). Le rang est celui du Top 500 de Letterboxd au 1er janvier 2027.
   Les numéros (c1001…) suivent films.json : un film déjà numéroté garde le sien.  node scripts/films500/build.js */
'use strict';
const fs=require('fs'),path=require('path'),D=__dirname,R=path.join(D,'../..');
globalThis.window=globalThis;for(const f of ['oeuvres','philosophie'])(0,eval)(fs.readFileSync(R+'/wikipedis/'+f+'.js','utf8'));
const err=[],apo=s=>s.trim().replace(/'/g,'’').replace(/ ([;:!?»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
const nums=fs.existsSync(D+'/films.json')?JSON.parse(fs.readFileSync(D+'/films.json','utf8')):{};let top=Math.max(1000,...Object.values(nums).map(x=>+x.slice(1)));
/* Oscars : « Six Oscars, dont meilleur film et meilleur réalisateur » devient un nombre et une liste, comme dans oeuvres.js. */
const N={Trois:3,Quatre:4,Cinq:5,Six:6,Sept:7,Huit:8};
function oscars(s){const m=s.match(/^(\S+) Oscars[^,:]*[,:]? ?(?:dont )?/),d={};if(m&&N[m[1]]){d.oscN=N[m[1]];s=s.slice(m[0].length)}
  if(/^Meilleurs seconds rôles \(Ben Johnson/.test(s))return {oscars:'Second rôle masculin (Ben Johnson), second rôle féminin (Cloris Leachman)'};
  const l=s.split(/, | et (?=meilleur|second|scénario|costumes|musique|acteur|actrice|réalisateur|«)/).map(x=>x.replace(/^meilleure?s? /i,'').replace(/^(actrice|acteur) dans un second rôle/,(z,a)=>'second rôle '+(a==='acteur'?'masculin':'féminin')).replace(/^second rôle(?= \(|$)/,'second rôle masculin').replace(/^réalisateur/,'réalisation'));
  d.oscars=apo(l.join(', ')).replace(/^./,x=>x.toUpperCase());return d}
const films=[];let c=null;
for(const f of ['f1','f2','f3','f4','f5'])for(const l of fs.readFileSync(D+'/'+f+'.txt','utf8').split('\n')){if(!l.trim())continue;
  if(l[0]==='#'){const [rang,t,a,y,wiki,al,cast]=l.slice(1).split('|');c={rang:+rang,t:apo(t).replace(/\u00a0/g,' '),a:a.replace(/'/g,'’'),y,wiki,cast:(cast||'').replace(/'/g,'’')};
    c.al=[...new Set((al||'').split(';').map(x=>x.replace(/'/g,'’')).filter(x=>x&&x!==c.t))];const k=c.t+'|'+c.a+'|'+y;c.id=nums[k]=nums[k]||'c'+(++top);films.push(c);
    if(!/^\d{4}$/.test(y)||!wiki||!cast)err.push('en-tête : '+l)}
  else if(/^[SACOR] /.test(l))c[l[0]]=l.slice(2);else err.push(f+' : '+l.slice(0,70))}
fs.writeFileSync(D+'/films.json',JSON.stringify(nums,null,1)+'\n');
const nz=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),I0=window.wkIndex,cin=new Map(I0.filter(x=>x[0][0]==='c').map(x=>[nz(x[1])+'|'+nz(x[2]),x[0]])),wk=new Map(Object.entries(window.artCatalogue).filter(x=>x[0][0]==='c'&&x[1].wiki).map(x=>[x[1].wiki,x[0]]));
/* Le livre d'origine, quand il a sa fiche : même titre (ou titre cité) et auteur nommé dans la ligne R. */
const livres=I0.filter(x=>x[0][0]==='l'),src=b=>{if(!b.R)return;const r=nz(b.R),l=livres.filter(x=>r.includes(nz(x[2]))&&x[2]!=='Anonyme'&&(nz(b.t)===nz(x[1])||r.includes(nz(x[1]))));return l.length===1?l[0][0]:''};
const cat={},idx=[],seen=new Set();
for(const b of films){if(!b.S||!b.A||!b.C)err.push('incomplet : '+b.t);const k=nz(b.t)+'|'+nz(b.a);if(cin.has(k)||wk.has(b.wiki)||seen.has(k)||seen.has(b.wiki)&&!/film series/.test(b.wiki))err.push('déjà au catalogue : '+b.t);seen.add(k);seen.add(b.wiki);
  const d=cat[b.id]={year:b.y,cast:b.cast,...(b.O?oscars(b.O):{}),story:apo(b.S),anal:apo(b.A),scenes:b.C.split('||').map(apo),wiki:b.wiki};
  if(b.R){d.src=apo(b.R);const s=src(b);if(s)d.srcId=s}
  idx.push([b.id,b.t,b.a,...(b.al.length?[b.al]:[])])}
const rows=o=>Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n');
fs.writeFileSync(R+'/wikipedis/films.js',`/* Wikipedis : ${films.length} films du Top 500 de Letterboxd (1er janvier 2027), ajoutés à oeuvres.js (à charger après lui).
   Fichier fabriqué par scripts/films500/build.js à partir des textes du même dossier : modifier les textes, puis relancer. */
(()=>{const C=window.artCatalogue=window.artCatalogue||{},I=window.wkIndex=window.wkIndex||[],has=new Set(I.map(x=>x[0]));
const c={
${rows(cat)}
},i=[
${idx.map(x=>JSON.stringify(x)).join(',\n')}
];
for(const k in c)if(!C[k])C[k]=c[k];for(const x of i)if(!has.has(x[0]))I.push(x)})();
`);
{const f=R+'/app.html';let h=fs.readFileSync(f,'utf8');const a='  /* films : début (scripts/films500/build.js) */\n',z='  /* films : fin */\n';
  const body=a+idx.map(x=>'  '+JSON.stringify(x.slice(0,3)).replace(/","/g,'", "')).join(',\n')+'\n'+z;
  if(h.includes(a))h=h.slice(0,h.indexOf(a))+body+h.slice(h.indexOf(z)+z.length);
  else{const k='  ["c319", "La vie est belle", "Frank Capra"]\n';if(h.split(k).length!==2)throw new Error('artSeed introuvable');h=h.replace(k,()=>k.trimEnd()+',\n'+body)}
  fs.writeFileSync(f,h)}
console.log(films.length+' films'+(err.length?'\nÀ corriger :\n'+err.join('\n'):''));
if(process.argv[2]){console.log(Object.values(cat).filter(d=>d.oscars).map(d=>(d.oscN||'')+' '+d.oscars).join('\n'));for(const b of films)if(cat[b.id].srcId)console.log(b.t,'<-',livres.find(x=>x[0]===cat[b.id].srcId).slice(1,3).join(' / '));
 const L=films.map(b=>b.S.split(' ').length);console.log('mots synopsis',Math.min(...L),L.reduce((a,b)=>a+b)/L.length)}
