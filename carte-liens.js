/* Résolution au démarrage, avant la traduction des titres. Les liens ordinaires
   de Wikipedis et Géopolitis gardent leur fonctionnement habituel. */
(()=>{
  'use strict';
  if(!location.hash.startsWith('#carte?'))return;
  const params=new URLSearchParams(location.hash.slice(7));
  const q=(params.get('q')||'').trim().slice(0,150);
  const type=params.get('type'),id=params.get('id'),G=window.geoData;
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const bare=s=>s.replace(/^(?:le|la|les|l|un|une|des|du) /,'');
  const key=norm(q),subject=bare(norm(q.replace(/\s*\([^()]*\)\s*$/,'')));
  const canonical=h=>history.replaceState(history.state,'','#'+encodeURIComponent(h));
  const rows=[];
  if(G){
    for(const [id,k,t] of G.articles)rows.push({id,k,t});
  }else{
    for(const [id,t] of window.wkIndex||[])rows.push({id,k:({c:'film',p:'tableau',l:'livre'})[id[0]],t});
    for(const db of [window.wkPersons,window.wkEvents,window.wkInventions,window.wkAnimals,
      window.wkPlaces,window.wkDishes,window.wkCustoms]){
      for(const [id,x] of Object.entries(db||{})){
        rows.push({id,k:db===window.wkPersons?'person':db===window.wkEvents?'date':'',
          t:String(x.title||x.name||'').split(' · ')[0]});
      }
    }
  }
  if(id&&rows.some(r=>r.id===id))return canonical(id);
  if(!subject){window.memoSearch=q;return}
  // Conserver les homonymes dans la recherche, sauf si la question précise la catégorie.
  const matches=[],surnames=[];
  for(const r of rows){
    const t=norm(r.t);
    const also=(window.geoAlias?.[r.id]||[]).some(x=>bare(norm(x))===subject);
    if(t===key||bare(t)===subject||also)matches.push({...r,exact:t===key});
    else if(['person','artiste','ecrivain','musicien'].includes(r.k)&&subject.length>=5&&
      !subject.includes(' ')&&t.endsWith(' '+subject)&&(!window.geoRegles?.[r.id]||window.geoRegles[r.id].some(x=>norm(x)===subject)))surnames.push(r);
  }
  if(G){
    const country=Object.keys(G.pays).filter(code=>bare(norm(G.pays[code][0]))===subject);
    if(country.length===1&&!matches.some(r=>r.k===type))return canonical('pays-'+country[0]);
    const cities=G.villes.filter(v=>bare(norm(v[0]))===subject);
    if(cities.length===1&&!matches.length){
      window.memoCity=cities[0];
      return;
    }
    if(type==='date'&&/^-?\d{1,4}$/.test(q)&&+q>=-3000&&+q<=new Date().getFullYear())
      return canonical('histoire-'+Number(q));
  }
  // Un film peut avoir le même titre qu’un livre sans avoir de point sur la carte.
  if(G&&type==='film'&&matches.some(r=>['livre','tableau'].includes(r.k))){
    window.memoSearch=q;
    return;
  }
  /* « Hamlet » : la pièce passe devant le personnage, sauf si la question parle du personnage. */
  if(matches.some(r=>r.k==='perso')&&matches.some(r=>r.k!=='perso')){
    const ctx=norm([params.get('ctx'),params.get('question')].join(' ')),fic=/\b(?:quel|quelle|nom|prenom|qui)(?: \w+){0,4} (?:personnage|heros|heroine|protagoniste)\b/.test(ctx)&&!/\b(?:quel|quelle) (?:\w+ )?(?:livre|roman|conte|piece|oeuvre|tragedie|ouvrage)\b/.test(ctx);
    const keep=matches.filter(r=>(r.k==='perso')===fic);matches.length=0;matches.push(...keep);
  }
  let candidates=matches;
  if(type&&matches.some(r=>r.k===type))candidates=matches.filter(r=>r.k===type);
  if(candidates.some(r=>r.exact))candidates=candidates.filter(r=>r.exact);
  if(candidates.length===1)return canonical(candidates[0].id);
  if(!matches.length&&surnames.length===1)return canonical(surnames[0].id);
  if(!matches.length&&['napoleon','napoleon ier','napoleon 1er'].includes(subject)&&rows.some(r=>r.id==='hist-napoleon'))
    return canonical('hist-napoleon');
  /* Une phrase, ou un nom sans point sur la carte : la fiche citée dans la réponse, sinon dans la question (moteur de wikipedis/questions.js). */
  if(G&&!matches.length){
    const hit=cited();
    if(hit)return canonical(hit);
  }
  window.memoSearch=q;
  function cited(){
    const M=window.wkMatch;
    if(!M)return '';
    const W={wkPersons:{},wkEvents:{},wkInventions:{},wkAnimals:{},wkPlaces:{},wkDishes:{},wkCustoms:{},wkEmpires:{},wkFictifs:window.wkFictifs||{},wkIndex:[]};
    const db=[[/^(?:hist|pers|philo)-/,'wkPersons'],[/^ev-/,'wkEvents'],[/^inv-/,'wkInventions'],[/^(?:an|pl)-/,'wkAnimals'],[/^lieu-/,'wkPlaces'],
      [/^plat-/,'wkDishes'],[/^(?:dan|tra)-/,'wkCustoms'],[/^emp-/,'wkEmpires']];
    for(const [id,,t,s] of G.articles){
      if(/^[lpc]\d+$/.test(id)){W.wkIndex.push([id,t,String(s||'').split(' · ')[0],window.geoAlias?.[id]]);continue}
      const k=db.find(x=>x[0].test(id));
      if(k)W[k[1]][id]={title:t,name:t,regle:window.geoRegles?.[id]};
    }
    const known=new Set(rows.map(r=>r.id)),engine=M.build(W,window.wkQRules||{});
    const ask=params.get('ctx')||params.get('question')||'';
    const inA=[...M.match(engine,{q:'',a:q}).keys()],all=[...M.match(engine,{id:params.get('carte')||'',q:ask,a:q}).keys()];
    /* Un livre est placé dans la ville de son auteur : la personne, quand elle est citée aussi, passe devant. */
    const list=[...new Set([...all.filter(x=>inA.includes(x)),...all,params.get('recto')])].filter(x=>known.has(x));
    const book=list[0]&&/^l\d/.test(list[0]),by=book&&list.find(x=>/^(?:hist|pers|philo)-/.test(x));
    return by||list[0]||'';
  }
})();
