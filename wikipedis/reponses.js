/* Même index en français pour les liens de Memoris et les arrivées dans Wikipedis. */
(()=>{
  'use strict';
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const bare=s=>s.replace(/^(?:le|la|les|l|un|une|des|du) /,'');
  const simple=s=>bare(norm(s.replace(/\s*\([^()]*\)\s*$/,'')));
  const titles=new Map(),aliases=new Map(),surnames=new Map(),kinds=new Map(),banal=new Map(),indice=new Map(),filmSeul=new Map(),author=new Map();
  function add(map,key,id){
    if(!key)return;
    if(!map.has(key))map.set(key,new Set());
    map.get(key).add(id);
  }
  function entry(id,kind,title,other=[],regle){
    kinds.set(id,kind);
    add(titles,norm(title),id);
    for(const text of [title,...other])if(text)add(aliases,simple(text),id);
    if(regle){
      for(const r of regle)if(!/[&~]/.test(r))add(surnames,simple(r),id);
      /* « Francis Bacon » ou « Lucrèce » : quelqu'un d'autre porte ce nom, la question doit donner un indice. */
      const r=regle.find(r=>r.includes('&')&&simple(r.split('&')[0])===simple(title));
      if(r)indice.set(id,new RegExp('\\b(?:'+r.split('&')[1].split('|').map(norm).join('|')+')'));
    }
    else if(kind==='person'){
      const words=norm(title).split(' '),last=words.at(-1);
      if(words.length>1&&last.length>=5&&!/^[ivxl]+$/.test(last))add(surnames,last,id);
    }
  }
  let ready=false;
  function build(){
    if(ready)return;
    for(const [id,title,maker,also] of window.wkIndex||[]){
      const w=window.artCatalogue?.[id];
      entry(id,({c:'film',p:'tableau',l:'livre'})[id[0]],title,[w?.wiki,...(also||[])]);
      if(id[0]==='l')author.set(id,maker);
      /* « Magnolia », « Napoléon » ou « Jersey » : un titre de film d'un seul mot demande une question de cinéma ou son réalisateur. */
      if(/^c1\d{3}$/.test(id)&&!simple(title).includes(' '))filmSeul.set(id,norm(maker).split(' ').at(-1));
      if(w?.philo&&!simple(title).includes(' '))banal.set(id,norm(maker).split(' ').at(-1));
    }
    for(const [kind,db] of [['person',window.wkPersons],['date',window.wkEvents],['invention',window.wkInventions],
      ['animal',window.wkAnimals],['lieu',window.wkPlaces],['plat',window.wkDishes],['coutume',window.wkCustoms],['empire',window.wkEmpires],['fictif',window.wkFictifs]]){
      for(const [id,x] of Object.entries(db||{})){
        entry(id,kind,String(x.title||x.name||'').split(' · ')[0],[x.name,x.sci,...(x.makers||[]),...(kind==='fictif'&&x.a||[])],x.regle);
      }
    }
    if(kinds.has('hist-napoleon'))for(const t of ['napoleon','napoleon ier','napoleon 1er'])add(aliases,t,'hist-napoleon');
    ready=true;
  }
  function find(params){
    build();
    const id=params.get('id'),type=params.get('type');
    const q=params.get('q')||'',key=simple(q);
    const ctx=norm([params.get('ctx'),params.get('question')].join(' ')),film=type==='film'||!ctx||/\b(?:fill?ms?|cinema|realis\w*|palme|oscars?|long metrage|cineaste)\b/.test(ctx);
    const pick=s=>{const l=[...(s||[])].filter(i=>!filmSeul.has(i)||film||params.get('id')===i||ctx.includes(filmSeul.get(i)));return l.length?l:null};
    let list=pick(titles.get(norm(q)))||pick(aliases.get(key))||pick(surnames.get(key))||[];
    if(type&&list.some(i=>kinds.get(i)===type))list=list.filter(i=>kinds.get(i)===type);
    /* « Aurore » ou « Éthique » : un titre d'un seul mot ne suffit pas, la question doit parler du livre ou de son auteur. */
    list=list.filter(i=>!banal.has(i)||type==='livre'||ctx.includes(banal.get(i))||/\b(?:livres?|ouvrages?|traites?|essais?|oeuvres?|philosoph\w*)\b/.test(ctx));
    /* Un personnage fictif : la pièce « Hamlet » passe devant lui, sauf si la question parle du personnage ; un prénom seul demande un indice. */
    const heros=/\b(?:quel|quelle|nom|prenom|qui)(?: \w+){0,4} (?:personnage|heros|heroine|protagoniste)\b/.test(ctx)&&!/\b(?:quel|quelle) (?:\w+ )?(?:livre|roman|conte|piece|oeuvre|tragedie|ouvrage)\b/.test(ctx),fic=i=>kinds.get(i)==='fictif';
    if(list.some(fic)&&!list.every(fic))list=list.filter(i=>fic(i)===heros);
    if(ctx)list=list.filter(i=>!fic(i)||heros||(window.wkFictifs[i].r||[]).some(r=>!r.includes('&')||r.split('&')[1].split('|').some(w=>(' '+ctx+' ').includes(' '+norm(w)+' '))));
    if(ctx)list=list.filter(i=>!indice.has(i)||indice.get(i).test(ctx));
    if(list.includes(id)||(!list.length&&kinds.has(id)))return [id];
    return list;
  }
  /* Sans fiche au nom exact : les fiches citées dans la réponse, puis dans la question (même moteur que la section « Questions » des fiches). */
  let engine;
  function related(params){
    if(!window.wkMatch)return [];
    engine=engine||window.wkMatch.build(window.wkFrench||window,window.wkQRules||{});
    const a=params.get('q')||'',q=params.get('ctx')||params.get('question')||'';
    const inA=window.wkMatch.match(engine,{q:'',a}),all=window.wkMatch.match(engine,{id:params.get('carte')||'',q,a});
    const list=new Set([...[...all.keys()].filter(id=>inA.has(id)),...all.keys(),...(kinds.has(params.get('recto'))?[params.get('recto')]:[])]);
    /* Un livre cité amène son auteur. */
    for(const id of [...list])for(const a of String(author.get(id)||'').split(/ et |, /))for(const p of titles.get(norm(a))||[])if(kinds.get(p)==='person')list.add(p);
    return [...list].slice(0,8);
  }
  window.wkAnswers={build,find,related};
})();
