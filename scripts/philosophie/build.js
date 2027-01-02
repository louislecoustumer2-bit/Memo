/* Fabrique wikipedis/philosophie.js et geographis/philosophie.js à partir des textes de ce dossier, et recopie les titres dans app.html (artSeed).
   p*.txt : @id|nom|accroche|métier|naissance|mort|dates|lieu|pays|page Wikipédia|autres noms, puis B (vie), I (idées), R (rôle), A (anecdote).
   w*.txt : #titre|auteur|année|page Wikipédia|autres titres, puis S (résumé), T (idées, « titre: texte || … »), Q (citation || … => sens || …), B (contexte).
   Les numéros des livres (l1001…) suivent livres.json : un livre déjà numéroté garde le sien.  node scripts/philosophie/build.js */
'use strict';
const fs=require('fs'),path=require('path'),D=__dirname,R=path.join(D,'../..');
const read=f=>fs.readFileSync(path.join(D,f),'utf8');
globalThis.window=globalThis;for(const f of ['personnes','musiciens','prix','oeuvres'])(0,eval)(fs.readFileSync(path.join(R,'wikipedis',f+'.js'),'utf8'));
(0,eval)(fs.readFileSync(path.join(R,'geographis/donnees.js'),'utf8'));
const P0=window.wkPersons,G=window.geoData,err=[];
const apo=s=>s.replace(/'/g,'’').replace(/ ([;:!?»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
/* Comment reconnaître ces personnes dans une carte : les noms trop courants demandent un indice. */
const REGLE={'francis-bacon':['Francis Bacon & philosoph|novum|chancelier|empiris|idole|induction'],'roger-bacon':['Roger Bacon'],hobbes:['Hobbes ~ tigre|watterson|bande dessinee|comic|calvin'],
 alain:['Alain & propos sur|emile chartier|emile-auguste','Émile Chartier'],'charles-taylor-philosophe':['Charles Taylor & philosoph|canad|multicultur'],'saint-simon-philosophe':['Saint-Simon & socialis|utopi|industri|auguste comte'],
 'fourier-philosophe':['Charles Fourier','Fourier & phalanst|utopi'],'william-james':['William James'],austin:['John Langshaw Austin','John Austin','Austin & philosoph'],mill:['John Stuart Mill','Stuart Mill'],
 'max-weber':['Max Weber'],'gabriel-marcel':['Gabriel Marcel'],'leo-strauss':['Leo Strauss'],'georges-bataille':['Georges Bataille'],'michel-serres':['Michel Serres'],bodin:['Jean Bodin'],dewey:['John Dewey'],
 'judith-butler':['Judith Butler'],'peter-singer':['Peter Singer'],'thomas-nagel':['Thomas Nagel'],'philon':['Philon d’Alexandrie'],'hildegarde':['Hildegarde de Bingen'],anselme:['Anselme de Cantorbéry','saint Anselme'],
 'zenon-elee':['Zénon d’Élée'],'zenon-citium':['Zénon de Citium','Zénon de Kition'],'thomas-paine':['Thomas Paine'],burke:['Edmund Burke'],spencer:['Herbert Spencer'],'rene-girard':['René Girard'],'carl-schmitt':['Carl Schmitt'],
 'raymond-aron':['Raymond Aron'],'hans-jonas':['Hans Jonas'],'gunther-anders':['Günther Anders'],'walter-benjamin':['Walter Benjamin'],'michael-sandel':['Michael Sandel'],'byung-chul-han':['Byung-Chul Han'],'ayn-rand':['Ayn Rand'],
 ockham:['Guillaume d’Ockham','Ockham','Occam'],'han-fei':['Han Fei'],kuhn:['Thomas Kuhn'],'gilbert-ryle':['Gilbert Ryle'],'joseph-de-maistre':['Joseph de Maistre'],'giordano-bruno':['Giordano Bruno'],
 gorgias:['Gorgias'],diogene:['Diogène ~ laerce|syndrome'],hume:['David Hume','Hume & philosoph|empiris|kant|scepti'],'john-searle':['John Searle'],ficin:['Marsile Ficin'],gracian:['Baltasar Gracián'],scheler:['Max Scheler'],
 'la-boetie':['La Boétie'],'la-bruyere':['La Bruyère'],'la-rochefoucauld':['La Rochefoucauld'],'la-mettrie':['La Mettrie'],'pic-de-la-mirandole':['Pic de la Mirandole'],'d-alembert':['d’Alembert'],'d-holbach':['d’Holbach'],'duns-scot':['Duns Scot'],
 'albert-le-grand':['Albert le Grand'],'ortega-y-gasset':['Ortega y Gasset'],'merleau-ponty':['Merleau-Ponty'],'comte-sponville':['Comte-Sponville'],eckhart:['Maître Eckhart'],'clement-rosset':['Clément Rosset'],'edgar-morin':['Edgar Morin'],'bruno-latour':['Bruno Latour'],
 lucrece:['Lucrèce & poete|philosoph|epicur|atom|de la nature|rerum natura','Titus Lucretius Carus'],fanon:['Frantz Fanon'],emerson:['Ralph Waldo Emerson','Emerson & philosoph|thoreau|transcendant'],'erich-fromm':['Erich Fromm'],'pierre-hadot':['Pierre Hadot'],'ibn-arabi':['Ibn Arabi'],rawls:['John Rawls','Rawls'],croce:['Benedetto Croce'],feuerbach:['Feuerbach','Feuerback'],
 'alain-badiou':['Alain Badiou'],'jacques-ellul':['Jacques Ellul'],berkeley:['George Berkeley'],vico:['Giambattista Vico'],'sextus-empiricus':['Sextus Empiricus'],malebranche:['Malebranche'],anaximandre:['Anaximandre']};
/* ----- Personnes ----- */
const LIEUX=Object.fromEntries(read('lieux.txt').trim().split('\n').map(l=>{const [n,c]=l.split('|');return [n,c.split(',').map(Number)]}));
const pers=[];let c=null;
for(const f of ['p1','p2','p3','p4'])for(const l of read(f+'.txt').split('\n')){if(!l.trim())continue;
  if(l[0]==='@'){const [id,nom,acc,met,n,m,dates,lieu,pays,wiki,al]=l.slice(1).split('|');c={id,nom,acc,met,n:+n,m:m?+m:0,dates,lieu,pays,wiki,al:al?al.split(';'):[]};pers.push(c)}
  else if(/^[BIRA] /.test(l))c[l[0]]=apo(l.slice(2));else err.push(f+' : '+l.slice(0,60))}
for(const p of pers)for(const k of 'BIRA')if(!p[k])err.push(p.id+' sans '+k);
/* ----- Livres ----- */
const nums=fs.existsSync(D+'/livres.json')?JSON.parse(read('livres.json')):{};let top=Math.max(1000,...Object.values(nums).map(x=>+x.slice(1)));
const livres=[];c=null;
for(const f of ['w1','w2','w3','w4'])for(const l of read(f+'.txt').split('\n')){if(!l.trim())continue;
  if(l[0]==='#'){const [t,a,y,wiki,al]=l.slice(1).split('|');c={t:apo(t).replace(/\u00a0/g,' '),a:a.replace(/'/g,'’'),y,wiki,al:al?al.split(';'):[]};const k=c.t+'|'+c.a;c.id=nums[k]=nums[k]||'l'+(++top);livres.push(c)}
  else if(/^[STQB] /.test(l))c[l[0]]=l.slice(2);else err.push(f+' : '+l.slice(0,60))}
fs.writeFileSync(D+'/livres.json',JSON.stringify(nums,null,1)+'\n');
const made=new Set(window.wkIndex.map(x=>x[1]+'|'+x[2]));for(const b of livres){if(made.has(b.t+'|'+b.a))err.push('déjà au catalogue : '+b.t);if(!b.S||!b.T||!b.B)err.push('incomplet : '+b.t)}
/* ----- Liens entre les fiches : le premier nom de chaque personne, et le premier titre entre guillemets. ----- */
const names=new Map();const nm=(n,id)=>{if(names.has(n)&&names.get(n)!==id)names.set(n,'');else names.set(n,id)};
for(const p of pers){nm(p.nom.replace(/ \(.*/,''),'philo-'+p.id);for(const a of p.al)if(!/\(/.test(a))nm(a.replace(/'/g,'’'),'philo-'+p.id)}
for(const id in P0){const n=P0[id].name;if(n&&n.includes(' ')&&!names.has(n))names.set(n,id)}
for(const [n,id] of Object.entries({Platon:'hist-platon',Aristote:'hist-aristote',Socrate:'hist-socrate',Descartes:'hist-descartes',Spinoza:'hist-spinoza',Kant:'hist-kant',Hegel:'hist-hegel',Marx:'hist-marx','Karl Marx':'hist-marx',Engels:'hist-engels',Nietzsche:'philo-nietzsche',Sartre:'pers-sartre',Foucault:'hist-foucault',Leibniz:'hist-leibniz',Locke:'hist-locke',Rousseau:'pers-rousseau',Voltaire:'pers-voltaire',Diderot:'hist-diderot',Montaigne:'pers-montaigne',Schopenhauer:'philo-schopenhauer',Kierkegaard:'philo-kierkegaard','Épictète':'philo-epictete','Marc Aurèle':'philo-marc-aurele','Épicure':'hist-epicure',Averroès:'hist-averroes',Avicenne:'hist-avicenne','Thomas d’Aquin':'hist-thomas-d-aquin','Lao Tseu':'hist-lao-tseu',Confucius:'hist-confucius','Bertrand Russell':'pers-russell',Russell:'pers-russell','Hannah Arendt':'hist-arendt',Arendt:'hist-arendt',Bergson:'hist-bergson',Freud:'hist-freud','Auguste Comte':'hist-comte','Adam Smith':'hist-adam-smith','Simone Weil':'hist-simone-weil',Heidegger:'philo-heidegger',Husserl:'philo-husserl',Hobbes:'philo-hobbes',Hume:'philo-hume',Wittgenstein:'philo-wittgenstein',Deleuze:'philo-deleuze',Derrida:'philo-derrida',Levinas:'philo-levinas',Ricœur:'philo-ricoeur','Merleau-Ponty':'philo-merleau-ponty',Adorno:'philo-adorno',Popper:'philo-popper',Althusser:'philo-althusser',Lacan:'philo-lacan',Bachelard:'philo-bachelard',Canguilhem:'philo-canguilhem',Bentham:'philo-bentham',Feuerbach:'philo-feuerbach',Plotin:'philo-plotin',Rawls:'philo-rawls',Frege:'philo-frege',Erasme:'hist-erasme'}))names.set(n,id);
for(const [n,id] of [...names])if(!id||!P0[id]&&!pers.some(p=>'philo-'+p.id===id))names.delete(n);
const titles=new Map();for(const [id,t] of window.wkIndex)if(id[0]==='l'&&t.length>5)titles.set(t,titles.has(t)?'':id);
for(const b of livres)for(const t of [b.t.replace(/ \(.*/,''),...b.al])titles.set(t.replace(/'/g,'’'),b.id);
for(const t of ['Les Confessions','Poésies','Phèdre'])titles.delete(t);
const reN=new RegExp('(?<![\\p{L}-])(?:'+[...names.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}-])','gu');
function runs(txt,self,seen){const r=[];const push=(t,s,l)=>{if(!t)return;const z=r.at(-1);if(z&&!l&&!z[2]&&z[1]===s)z[0]+=t;else r.push(l?[t,s,l]:[t,s])};
  txt.split(/(\*\*[^*]+\*\*)/).forEach(part=>{if(/^\*\*/.test(part)){push(part.slice(2,-2),'b');return}
    const hits=[];for(const m of part.matchAll(/«\u00a0([^»]+)\u00a0»/g)){const id=titles.get(m[1].trim());if(id)hits.push([m.index+2,m.index+2+m[1].length,id])}
    for(const m of part.matchAll(reN))if(!hits.some(h=>m.index<h[1]+2&&m.index+m[0].length>h[0]-2))hits.push([m.index,m.index+m[0].length,names.get(m[0])]);
    hits.sort((a,b)=>a[0]-b[0]);let at=0;for(const [a,b,id] of hits){if(a<at||id===self||seen.has(id))continue;seen.add(id);push(part.slice(at,a),'');push(part.slice(a,b),'',id);at=b}
    push(part.slice(at),'')});return r}
const para=(txt,self,seen)=>{const r=runs(txt,self,seen),x=r.map(y=>y[0]).join('');return r.length>1||r[0][1]||r[0][2]?{t:'p',x,r}:{t:'p',x}};
const out={};pers.forEach((p,i)=>{const id='philo-'+p.id,seen=new Set(),H=x=>({t:'h',x}),sub=' · '+p.met;
  out[id]={name:p.nom,makers:[...new Set([p.nom,...p.al.map(a=>a.replace(/'/g,'’'))])],title:p.nom+' · '+p.acc.replace(/'/g,'’'),o:3000+i,u:0,wiki:p.wiki,
    regle:REGLE[p.id]||[...new Set([p.nom.replace(/ \(.*/,''),...p.al.filter(a=>!/\(/.test(a)).map(a=>a.replace(/'/g,'’')),...(/ (?:de|d’|le)/.test(p.nom)||!p.nom.includes(' ')||p.nom.split(' ').at(-1).length<5?[]:[p.nom.split(' ').at(-1)])])],
    blocks:[{t:'p',x:p.dates+sub,r:[[p.dates,'b'],[sub,'']]},H('Biographie'),para(p.B,id,seen),H('Ses idées'),
      ...p.I.split(/ (?=\*\*)/).map(t=>para(t,id,seen)),H('Son rôle dans l’histoire'),para(p.R,id,seen),H('Le saviez-vous ?'),para(p.A,id,seen),
      H('Voir aussi'),{t:'ln',k:'wp',v:'https://fr.wikipedia.org/wiki/'+encodeURI(p.wiki.replace(/ /g,'_')).replace(/'/g,'%27').replace(/\(/g,'%28').replace(/\)/g,'%29').replace(/\?/g,'%3F'),x:p.nom+' sur Wikipédia'}]}});
const cat={},idx=[];for(const b of livres){const d=cat[b.id]={year:b.y,story:apo(b.S),teach:b.T.split('||').map(s=>{const k=s.indexOf(':');return [apo(s.slice(0,k).trim()),apo(s.slice(k+1).trim()).replace(/^./u,x=>x.toUpperCase())]}),bio:apo(b.B)};
  if(b.Q){const [q,s]=b.Q.split('=>');d.quotes=q.split('||').map(x=>apo(x.trim()));d.qsens=s.split('||').map(x=>apo(x.trim()));if(d.quotes.length!==d.qsens.length)err.push('citations : '+b.t);
    if(!/Voltaire|Rousseau|Pascal|Bergson|Montesquieu|Proudhon|La Bruyère|Diderot|Lafargue|Tocqueville|Sartre|Camus|Weil|Foucault|Debord|Lévi|Alain|Merleau|Ric|Derrida|Bourdieu|Bachelard|Fanon|La Boétie/.test(b.a))d.translated=true}
  d.imgw='fr:'+b.wiki;if(!/Ayn Rand/.test(b.a))d.philo=1;idx.push([b.id,b.t,b.a,b.al.map(a=>a.replace(/'/g,'’'))])}
/* Les auteurs des livres doivent avoir une fiche. */
const auteurs=new Map();for(const db of [P0,out])for(const id in db)for(const m of db[id].makers||[db[id].name])auteurs.set(m,id);
for(const b of livres)for(const a of b.a.split(' et '))if(a!=='Anonyme'&&!auteurs.has(a))err.push('auteur sans fiche : '+a+' ('+b.t+')');
const ids=new Set([...Object.keys(P0),...Object.keys(out),...window.wkIndex.map(x=>x[0]),...idx.map(x=>x[0])]);
const rows=o=>Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n');
fs.writeFileSync(R+'/wikipedis/philosophie.js',`/* Wikipedis : ${pers.length} philosophes et ${livres.length} ouvrages de philosophie, ajoutés à personnes.js et à oeuvres.js (à charger après eux).
   Fichier fabriqué par scripts/philosophie/build.js à partir des textes du même dossier : modifier les textes, puis relancer.
   wkIndex : [id, titre, auteur, autres titres]. wiki, imgw : page Wikipédia dont l’image sert de portrait ou de couverture. regle : comment reconnaître la personne dans une carte. */
(()=>{const P=window.wkPersons=window.wkPersons||{},C=window.artCatalogue=window.artCatalogue||{},I=window.wkIndex=window.wkIndex||[],has=new Set(I.map(x=>x[0]));
const p={
${rows(out)}
},c={
${rows(cat)}
},i=[
${idx.map(x=>JSON.stringify(x)).join(',\n')}
];
for(const k in p)if(!P[k])P[k]=p[k];for(const k in c)if(!C[k])C[k]=c[k];for(const x of i)if(!has.has(x[0]))I.push(x)})();
`);
/* ----- Géopolitis ----- */
const pays=new Set(Object.keys(G.pays)),g=[],temps={},where={};
for(const a of G.articles)if(P0[a[0]])where[a[0]]=[a[4],a[5],a[6],a[7]];
for(const p of pers){const id='philo-'+p.id,l=LIEUX[p.lieu];if(!l){if(p.lieu!=='lieu inconnu')err.push('lieu sans position : '+p.lieu);continue}if(!pays.has(p.pays))err.push('pays inconnu : '+p.pays);
  where[id]=[l[0],l[1],p.lieu,p.pays];g.push([id,'person',p.nom,p.dates.replace(/^vers/,'Vers')+' · '+p.met,...where[id],'']);temps[id]=[p.n,p.m]}
for(const b of livres){const a=b.a.split(' et ')[0],w=b.t==='Bhagavad-Gita'?[29.97,76.88,'Kurukshetra, où se passe l’histoire','IND']:where[auteurs.get(a)];if(!w){err.push('livre sans lieu : '+b.t);continue}
  g.push([b.id,'livre',b.t,b.a+' · '+b.y,w[0],w[1],b.a==='Anonyme'?w[2]:w[2]+(/^(?:Région|Royaume|État|Près|Sud|Comté)|,/.test(w[2])?' (naissance de l’auteur)':', ville natale de l’auteur'),w[3],''])}
fs.writeFileSync(R+'/geographis/philosophie.js',`/* Géopolitis : les philosophes et les ouvrages de wikipedis/philosophie.js (fichier fabriqué par scripts/philosophie/build.js). À charger après donnees.js. */
(()=>{const G=window.geoData,has=new Set(G.articles.map(a=>a[0]));
for(const a of [
${g.map(x=>JSON.stringify(x)).join(',\n')}
])if(!has.has(a[0]))G.articles.push(a);
Object.assign(G.temps,${JSON.stringify(temps)});
G.pens=(G.pens||[]).concat(${JSON.stringify(Object.keys(temps))});
window.geoAlias=${JSON.stringify(Object.fromEntries([...idx.filter(x=>x[3].length).map(x=>[x[0],x[3]]),...Object.entries(out).map(([k,v])=>[k,v.makers.slice(1)]).filter(x=>x[1].length)]))};
window.geoRegles=${JSON.stringify(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.regle])))}})();
`);
/* ----- artSeed, dans app.html : les titres que montrent Artis et Memoris ----- */
{const f=R+'/app.html';let h=fs.readFileSync(f,'utf8');const a='  /* philosophie : début (scripts/philosophie/build.js) */\n',z='  /* philosophie : fin */\n';
  const body=a+idx.map(x=>'  '+JSON.stringify(x.slice(0,3)).replace(/","/g,'", "')).join(',\n')+'\n'+z;
  if(h.includes(a))h=h.slice(0,h.indexOf(a))+body+h.slice(h.indexOf(z)+z.length);
  else{const k='  ["l414", "Antifragile", "Nassim Nicholas Taleb"]\n';if(h.split(k).length!==2)throw new Error('artSeed introuvable');h=h.replace(k,()=>k.trimEnd()+',\n'+body)}
  fs.writeFileSync(f,h)}
console.log(pers.length+' philosophes, '+livres.length+' ouvrages, '+g.length+' points sur la carte'+(err.length?'\nÀ corriger :\n'+err.join('\n'):''));
for(const id in out)for(const b of out[id].blocks)for(const r of b.r||[])if(r[2]&&!ids.has(r[2]))console.log('lien mort',id,r[2]);
