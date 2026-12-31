/* Même index en français pour les liens de Memoris et les arrivées dans Wikipedis. */
(()=>{
  'use strict';
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const bare=s=>s.replace(/^(?:le|la|les|l|un|une|des|du) /,'');
  const simple=s=>bare(norm(s.replace(/\s*\([^()]*\)\s*$/,'')));
  const titles=new Map(),aliases=new Map(),surnames=new Map(),kinds=new Map();
  function add(map,key,id){
    if(!key)return;
    if(!map.has(key))map.set(key,new Set());
    map.get(key).add(id);
  }
  function entry(id,kind,title,other=[]){
    kinds.set(id,kind);
    add(titles,norm(title),id);
    for(const text of [title,...other])if(text)add(aliases,simple(text),id);
    if(kind==='person'){
      const words=norm(title).split(' '),last=words.at(-1);
      if(words.length>1&&last.length>=5&&!/^[ivxl]+$/.test(last))add(surnames,last,id);
    }
  }
  let ready=false;
  function build(){
    if(ready)return;
    for(const [id,title] of window.wkIndex||[]){
      const w=window.artCatalogue?.[id];
      entry(id,({c:'film',p:'tableau',l:'livre'})[id[0]],title,[w?.wiki]);
    }
    for(const [kind,db] of [['person',window.wkPersons],['date',window.wkEvents],['invention',window.wkInventions],
      ['animal',window.wkAnimals],['lieu',window.wkPlaces],['plat',window.wkDishes],['coutume',window.wkCustoms],['empire',window.wkEmpires]]){
      for(const [id,x] of Object.entries(db||{})){
        entry(id,kind,String(x.title||x.name||'').split(' · ')[0],[x.name,x.sci,...(x.makers||[])]);
      }
    }
    if(kinds.has('hist-napoleon'))for(const t of ['napoleon','napoleon ier','napoleon 1er'])add(aliases,t,'hist-napoleon');
    ready=true;
  }
  function find(params){
    build();
    const id=params.get('id'),type=params.get('type');
    const q=params.get('q')||'',key=simple(q);
    let list=[...(titles.get(norm(q))||aliases.get(key)||surnames.get(key)||[])];
    if(type&&list.some(i=>kinds.get(i)===type))list=list.filter(i=>kinds.get(i)===type);
    if(list.includes(id)||(!list.length&&kinds.has(id)))return [id];
    return list;
  }
  window.wkAnswers={build,find};
})();
