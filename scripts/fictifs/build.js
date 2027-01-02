/* Personnages fictifs, albums de Tintin et ville d'écriture des livres : fabrique wikipedis/fictifs.js et geographis/fictifs.js,
   et recopie les titres des albums dans app.html (artSeed.livres).
   c*.txt : @id|nom|livres|accroche, puis P (portrait), les étapes « - signe|lieu@lat,lon|année|texte » (coordonnées écrites une seule fois par lieu), M (ce qu'il représente).
   tintin.txt : #titre|année|page Wikipédia en anglais, puis I (présentation), étapes, M. Les numéros (l2001…) suivent l'ordre du fichier.
   livres.txt : lieu d'écriture@lat,lon|numéros des livres ; « ~ » devant un numéro : lieu probable.   node scripts/fictifs/build.js */
'use strict';
const fs=require('fs'),path=require('path'),D=__dirname,R=path.join(D,'../..'),err=[];
const read=f=>fs.readFileSync(path.join(D,f),'utf8').split('\n').filter(l=>l.trim());
globalThis.window=globalThis;for(const f of ['wikipedis/personnes','wikipedis/oeuvres','wikipedis/philosophie','geographis/donnees','geographis/philosophie'])(0,eval)(fs.readFileSync(R+'/'+f+'.js','utf8'));
const G=window.geoData,books=new Map(window.wkIndex.filter(x=>x[0][0]==='l').map(x=>[x[0],x]));
const apo=s=>s.trim().replace(/'/g,'’').replace(/ ([;:!?»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
const SIG=new Set('naissance mort prison bataille traite prix couronne coeur foi etude musique film peinture livre science bateau avion voyage etat batir maison travail plante victime point'.split(' '));
/* ----- Pays d'un point (fond.json) ----- */
const pays=(()=>{const t=JSON.parse(fs.readFileSync(R+'/geographis/fond-fin.json','utf8')).pays,[sx,sy]=t.tr.scale,[tx,ty]=t.tr.translate,A=t.arcs.map(a=>{let x=0,y=0;return a.map(p=>{x+=p[0];y+=p[1];return [x*sx+tx,y*sy+ty]})});
  const L=t.g.map(g=>({id:g.p,rings:(g.t?g.a:[g.a]).flat().map(r=>r.flatMap(i=>i<0?A[~i].slice().reverse():A[i]))}));
  return (lat,lon)=>{for(const c of L){let n=0;for(const r of c.rings)for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[e,f]=r[j];if(b>lat!==f>lat&&lon<(e-a)*(lat-b)/(f-b)+a)n++}if(n%2)return c.id}
    let best='',bd=1;for(const c of L)for(const r of c.rings)for(const p of r){const d=Math.hypot((p[0]-lon)*Math.cos(lat*Math.PI/180),p[1]-lat);if(d<bd){bd=d;best=c.id}}return best}})();
/* ----- Lecture ----- */
const LIEU=new Map(),files=['c1','c2','c3','c4','tintin'].map(f=>[f,read(f+'.txt')]);
for(const [f,ls] of files)for(const l of ls)if(l.startsWith('- ')){const m=/\|([^|@]+)@(-?[\d.]+),(-?[\d.]+)\|/.exec(l);if(m){const n=apo(m[1]).replace(/\u00a0/g,' '),c=[+m[2],+m[3]],o=LIEU.get(n);if(!o)LIEU.set(n,c)}}
/* Un même nom peut désigner deux endroits (Kentucky, Océan Atlantique) : la position écrite dans l'histoire passe devant. */
let ICI=new Map();const etape=(l,f)=>{const [s,p,y,...t]=l.slice(2).split('|'),n=apo(p.split('@')[0]).replace(/\u00a0/g,' '),q=/@(-?[\d.]+),(-?[\d.]+)$/.exec(p);if(q)ICI.set(n,[+q[1],+q[2]]);const c=ICI.get(n)||LIEU.get(n);if(!c)err.push(f+' : lieu sans position : '+n);if(!SIG.has(s))err.push(f+' : signe '+s);if(y&&!/^-?\d+$/.test(y))err.push(f+' : année '+y);if(!t.join('|'))err.push(f+' : étape vide '+l);return [s,n,...(c||[0,0]),+y||0,apo(t.join('|'))]};
const F={};let c=null;
for(const [f,ls] of files.slice(0,4))for(const l of ls){
  if(l[0]==='@'){ICI=new Map();const [id,n,b,s]=l.slice(1).split('|');c=F['fic-'+id]={n:apo(n).replace(/\u00a0/g,' '),s:apo(s),l:b.split(','),e:[]};for(const x of c.l)if(!books.has(x))err.push(id+' : livre '+x)}
  else if(/^[PM] /.test(l))c[l[0].toLowerCase()]=apo(l.slice(2));else if(l.startsWith('- '))c.e.push(etape(l,f));else err.push(f+' : '+l.slice(0,60))}
for(const k in F)if(!F[k].p||!F[k].m||F[k].e.length<3)err.push(k+' incomplet');
const T=[];c=null;for(const l of files[4][1]){if(l[0]==='#'){ICI=new Map();const [t,y,w]=l.slice(1).split('|');c={id:'l'+(2001+T.length),t:apo(t).replace(/\u00a0/g,' '),y,w,e:[]};T.push(c)}else if(/^[IM] /.test(l))c[l[0].toLowerCase()]=apo(l.slice(2));else if(l.startsWith('- '))c.e.push(etape(l,'tintin'));else err.push('tintin : '+l.slice(0,60))}
/* Tintin : une étape par album, là où l'aventure l'emmène. */
const ou=[3,3,2,2,1,2,4,3,2,3,2,2,2,4,3,2,2,4,2,3,1,1,1,2];
F['fic-tintin']={n:'Tintin',s:'Le reporter à la houppette, vingt-quatre albums autour du monde',l:T.map(b=>b.id),p:apo('Jeune reporter belge que l’on ne voit presque jamais écrire, sans famille ni âge précis, il est loyal, curieux et têtu. Le fox-terrier Milou l’accompagne dès le premier jour, le 10 janvier 1929, puis viennent les Dupondt, le capitaine Haddock et le professeur Tournesol. Chaque étape ci-dessous est un album, avec son propre parcours sur la carte.'),
  m:apo('Hergé l’a fait grandir avec lui : des préjugés des premiers albums à l’amitié de « Tintin au Tibet ». Tintin ne change presque pas, c’est le regard posé sur le monde qui change. Vendus à plus de deux cents millions d’exemplaires, les albums sont traduits dans plus de cent langues.'),
  e:T.map((b,i)=>{const e=b.e[ou[i]]||b.e[1];return [e[0],e[1],e[2],e[3],+b.y,'«\u00a0'+b.t+'\u00a0» : '+b.i,b.id]})};
/* ----- Ville d'écriture ----- */
const ecrit={};for(const l of read('livres.txt')){const [p,ids]=l.split('|'),[n,ll]=p.split('@'),[a,b]=ll.split(',').map(Number),cc=pays(a,b);if(!cc)err.push('pays : '+n);for(const t of ids.trim().split(/\s+/)){const id='l'+t.replace('~','');if(ecrit[id])err.push('deux lieux : '+id);if(!books.has(id))err.push('livre inconnu : '+id);ecrit[id]=[a,b,apo(n).replace(/\u00a0/g,' ')+(t[0]==='~'?' (lieu probable)':''),cc]}}
for(const id of books.keys())if(!ecrit[id])err.push('sans ville d’écriture : '+id+' '+books.get(id)[1]);
/* ----- Reconnaître un personnage dans une carte : un prénom seul demande un indice (le titre du livre ou son auteur). ----- */
const FLOU=new Set('fic-richard-iii fic-hadrien-roman fic-reine-margot fic-petit-prince fic-vieux-santiago fic-santiago-berger fic-rodrigue fic-macbeth fic-hamlet fic-michael-berg fic-martin-eden fic-d-artagnan-vingt-ans fic-holmes-baskerville fic-cyrano fic-sherlock-holmes fic-harry-potter fic-monte-cristo'.split(' '));
const AL={'fic-monte-cristo':['Edmond Dantès','comte de Monte-Cristo','Monte-Cristo'],'fic-aureliano-buendia':['colonel Aureliano Buendía'],'fic-georges-duroy':['Georges Duroy','Bel-Ami'],'fic-rodrigue':['Rodrigue','Le Cid'],'fic-lorenzaccio':['Lorenzaccio'],'fic-dracula':['Dracula','comte Dracula'],'fic-jekyll-hyde':['Docteur Jekyll','Dr Jekyll','Mr Hyde','M. Hyde'],'fic-lennie-george':['Lennie','George et Lennie'],'fic-romeo-juliette':['Roméo','Juliette'],'fic-d-artagnan-vingt-ans':[],'fic-holmes-baskerville':[],'fic-elena-greco':['Elena Greco','Lenù'],'fic-pi-patel':['Pi Patel','Piscine Molitor Patel'],'fic-reine-margot':['reine Margot'],'fic-virginie':['Virginie'],'fic-albert-maillard':['Albert Maillard','Édouard Péricourt'],'fic-robbie-turner':['Robbie Turner'],'fic-erik-fantome':['Fantôme de l’Opéra','Erik'],'fic-cousine-bette':['cousine Bette','Lisbeth Fischer'],'fic-prince-mychkine':['Mychkine','prince Mychkine'],'fic-prince-salina':['prince de Salina','Don Fabrizio'],'fic-zenon':['Zénon Ligre'],'fic-don-quichotte':['Don Quichotte','Alonso Quichano'],'fic-vieux-santiago':['Santiago'],'fic-merteuil':['marquise de Merteuil','Merteuil'],'fic-capitaine-nemo':['capitaine Nemo','Nemo'],'fic-colonel-chabert':['colonel Chabert'],'fic-raskolnikov':['Raskolnikov','Rodion Raskolnikov'],'fic-j-trois-hommes':[],'fic-hadrien-roman':[],'fic-aschenbach':['Aschenbach','Gustav von Aschenbach'],'fic-humbert-humbert':['Humbert Humbert'],'fic-ivan-denissovitch':['Ivan Denissovitch','Choukhov'],'fic-iouri-jivago':['Jivago','Docteur Jivago'],'fic-oeil-de-faucon':['Œil-de-Faucon','Natty Bumppo'],'fic-nana':[],'fic-roi-lear':['roi Lear'],'fic-grenouille':['Jean-Baptiste Grenouille'],'fic-gervaise':['Gervaise','Gervaise Macquart'],'fic-tess':['Tess','Tess Durbeyfield'],'fic-werther':['Werther'],'fic-salammbo':['Salammbô'],'fic-creature-frankenstein':['créature de Frankenstein','monstre de Frankenstein']};
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),titre=id=>books.has(id)?books.get(id)[1]:T.find(b=>b.id===id).t,auteur=id=>books.has(id)?books.get(id)[2]:'Hergé';
for(const id in F){const f=F[id],base=f.n.split(',')[0],al=AL[id]||[];if(al.length)f.a=al;
  const ctx=[...new Set(f.l.slice(0,3).flatMap(x=>[fold(auteur(x)).split(' ').at(-1),fold(titre(x))]))].join('|')+'|personnage|heros|heroine|protagoniste';
  f.r=(al.length?al:/^(?:Le |La |Les |L’|Celui|J\.)/.test(base)||['fic-d-artagnan-vingt-ans','fic-holmes-baskerville','fic-hadrien-roman','fic-j-trois-hommes'].includes(id)?[]:[base]).map(n=>{const mots=n.split(/[ -]/).filter(x=>/^\p{Lu}/u.test(x)).length;return mots<2||FLOU.has(id)?n+' & '+ctx:n})}
F['fic-tintin'].r=['Tintin'];
const livreDe=x=>books.has(x)?books.get(x):null;
/* ----- Wikipedis ----- */
const rows=o=>Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n');
const cat={};for(const b of T){if(!b.i||!b.m||b.e.length<4)err.push(b.t+' incomplet');cat[b.id]={year:b.y,story:b.i+' '+b.e.map(e=>e[5]).join(' '),bio:b.m,imgw:'en:'+b.w,e:b.e}}
fs.writeFileSync(R+'/wikipedis/fictifs.js',`/* Wikipedis et Géopolitis : ${Object.keys(F).length} personnages fictifs et les ${T.length} albums de Tintin (à charger après oeuvres.js).
   Fichier fabriqué par scripts/fictifs/build.js à partir des textes du même dossier : modifier les textes, puis relancer.
   wkFictifs : n nom, s accroche, l livres, p portrait, m ce qu'il représente, a autres noms, r règles pour le reconnaître dans une carte,
   e étapes [signe, lieu, latitude, longitude, année (0 = sans), texte, article lié]. */
(()=>{const C=window.artCatalogue=window.artCatalogue||{},I=window.wkIndex=window.wkIndex||[],has=new Set(I.map(x=>x[0]));
const F=window.wkFictifs={
${rows(F)}
},c={
${rows(cat)}
},i=${JSON.stringify(T.map(b=>[b.id,b.t,'Hergé']))};
for(const k in F){const f=F[k];f.title=f.n;f.sub=f.s;f.blocks=[{t:'p',x:f.p},{t:'h',x:'Son histoire'},...f.e.flatMap((e,n)=>[{t:'h',x:e[1]+(e[4]?' · '+(e[4]<0?-e[4]+' av. J.-C.':e[4]):''),et:n+1,sg:e[0]},{t:'p',x:e[5]},...(e[6]?[{t:'ln',k:'art',v:e[6],x:'L’album et son parcours'}]:[])]),{t:'h',x:'Ce que dit ce personnage'},{t:'p',x:f.m}]}
const U=window.wkTr&&window.wkTr.ui,L={en:0,es:1}[window.wkLang];if(U&&L!==undefined)for(const [k,...v] of [['Personnage fictif','Fictional character','Personaje ficticio'],['Personnages fictifs','Fictional characters','Personajes ficticios'],['Voir son parcours sur la carte','See the journey on the map','Ver su recorrido en el mapa'],['Suivre l’histoire sur la carte','Follow the story on the map','Seguir la historia en el mapa'],['Ses livres','The books','Sus libros'],['Son livre','The book','Su libro'],['Les personnages','Characters','Los personajes']])U[k]=U[k]||v[L];
for(const k in c)if(!C[k])C[k]=c[k];for(const x of i)if(!has.has(x[0]))I.push(x)})();
`);
/* ----- Géopolitis ----- */
const art=[],heros={};
for(const b of T){const e=b.e[0],w=[50.847,4.352];art.push([b.id,'livre',b.t,'Hergé · '+b.y,...w,'Bruxelles','BEL',''])}
for(const id in F){const f=F[id],e=f.e[0];art.push([id,'perso',f.n,f.s+' · '+(id==='fic-tintin'?'Hergé':titre(f.l[0])),e[2],e[3],e[1],pays(e[2],e[3]),'']);if(id!=='fic-tintin')for(const l of f.l)(heros[l]=heros[l]||[]).push(id)}
fs.writeFileSync(R+'/geographis/fictifs.js',`/* Géopolitis : les livres dans la ville où ils ont été écrits, leurs personnages et leurs trajets (fichier fabriqué par scripts/fictifs/build.js).
   À charger après donnees.js, philosophie.js et ../wikipedis/fictifs.js. */
(()=>{const G=window.geoData,F=window.wkFictifs||{},C=window.artCatalogue||{},by=new Map(G.articles.map(a=>[a[0],a]));
const E={
${rows(ecrit)}
};
/* scene : l'endroit de l'histoire, gardé pour les questions du jeu. heros : les personnages d'un livre, le principal d'abord. */
G.scene={};for(const id in E){const a=by.get(id),e=E[id];if(!a)continue;G.scene[id]=[a[4],a[5],a[6]];a[4]=e[0];a[5]=e[1];a[6]=e[2];a[7]=e[3]}
for(const a of ${JSON.stringify(art)})if(!by.has(a[0]))G.articles.push(a);
G.heros=${JSON.stringify(heros)};
const put=(id,e)=>{const f=e[0];G.depart=G.depart||{};G.depart[id]=[f[1],f[2],f[3],f[4]||'',f[5]];G.trajets[id]=e.slice(1).map(x=>[x[1],x[2],x[3],x[4]||'',x[5]]);G.signes[id]=e.map(x=>x[0]+'|'+(x[6]||''))};
for(const id in F)put(id,F[id].e);
for(const id in G.heros)put(id,F[G.heros[id][0]].e);
for(const id in C)if(C[id].e)put(id,C[id].e);
/* Mots de la carte en anglais et en espagnol ; les histoires restent en français. */
const L={en:0,es:1}[window.geoLang];if(L!==undefined&&window.geoTr)for(const [k,...v] of [['Personnage fictif','Fictional character','Personaje ficticio'],['Personnages fictifs','Fictional characters','Personajes ficticios'],['Affaires criminelles','Criminal cases','Casos criminales'],['Ses personnages','Its characters','Sus personajes'],['Son personnage','Its character','Su personaje'],['Son parcours dans cet album','His journey in this album','Su recorrido en este álbum'],['Où il a été écrit','Where it was written','Dónde se escribió'],['Où commence son histoire','Where the story begins','Dónde empieza su historia'],['L’histoire, étape par étape','The story, step by step','La historia, paso a paso'],['Dans quelle ville ce livre a-t-il été écrit : « {t} » ({a}) ?','In which city was this book written: “{t}” ({a})?','¿En qué ciudad se escribió este libro: «{t}» ({a})?'],['Où commence l’histoire de {t} ?','Where does the story of {t} begin?','¿Dónde empieza la historia de {t}?']])window.geoTr[k]=window.geoTr[k]||v[L];
window.geoAlias=window.geoAlias||{};for(const id in F)if(F[id].a)window.geoAlias[id]=F[id].a})();
`);
{const f=R+'/app.html';let h=fs.readFileSync(f,'utf8');const a='  /* tintin : début (scripts/fictifs/build.js) */\n',z='  /* tintin : fin */\n',body=a+T.map(b=>'  '+JSON.stringify([b.id,b.t,'Hergé']).replace(/","/g,'", "')).join(',\n')+',\n'+z,k='  /* philosophie : début (scripts/philosophie/build.js) */\n';
  if(h.includes(a))h=h.slice(0,h.indexOf(a))+body+h.slice(h.indexOf(z)+z.length);else{if(h.split(k).length!==2)throw new Error('artSeed');h=h.replace(k,()=>body+k)}fs.writeFileSync(f,h)}
const sans=[...books.values()].filter(b=>!heros[b[0]]&&+b[0].slice(1)<1000).map(b=>b[1]);
console.log(Object.keys(F).length+' personnages, '+T.length+' albums, '+Object.keys(ecrit).length+' livres placés ; livres sans personnage : '+sans.length+(err.length?'\nÀ corriger :\n'+err.join('\n'):''));
if(process.argv[2])console.log(sans.join(' · '));
