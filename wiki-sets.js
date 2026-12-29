/* Pont entre Wikipedis, Languis et Databasis. Une entrée par phrase en attente,
   pour qu'une autre fenêtre ne remplace jamais toute la bibliothèque. */
window.WikiSets=(()=>{
  'use strict';
  const prefix='wiki-phrase-v1:';
  const sets=['en','es'].map(lang=>({
    id:'wiki-'+lang,lang,title:'Wiki '+(lang==='en'?'🇬🇧':'🇪🇸'),
    desc:'Dans Wikipedis, sélectionne un mot en '+(lang==='en'?'anglais':'espagnol')+' pour ajouter sa phrase et sa traduction.',
    access:['languis:flashcards']
  }));
  function pending(uid){
    const rows=[];
    for(const key of Object.keys(localStorage)){
      if(!key.startsWith(prefix))continue;
      try{
        const row=JSON.parse(localStorage.getItem(key));
        if((!row.owner||row.owner===uid)&&sets.some(d=>d.id===row.deck)&&
          key===prefix+(row.owner||'')+':'+row.card.id&&/^wiki-(en|es)-[a-z0-9]+$/.test(row.card.id))
          rows.push({...row,key});
      }catch{}
    }
    return rows.sort((a,b)=>a.card.c-b.card.c);
  }
  function stage(owner,deck,card){
    const key=prefix+(owner||'')+':'+card.id;
    if(localStorage.getItem(key))return false;
    localStorage.setItem(key,JSON.stringify({owner,deck,card}));
    return true;
  }
  function ack(rows){
    for(const {key,card} of rows){
      const raw=localStorage.getItem(key);
      if(raw&&JSON.parse(raw).card.c===card.c)localStorage.removeItem(key);
    }
  }
  // Ne pas écraser les favoris, le texte modifié ou les accès d'un set existant.
  async function send(sb,uid,rows){
    const now=Date.now(),base={user_id:uid,app:'languis',deleted:false};
    const decks=sets.map(({desc,...d})=>({...base,...d,descr:desc,created:now,touched:now}));
    const opts={onConflict:'user_id,id',ignoreDuplicates:true};
    const created=await sb.from('decks').upsert(decks,opts);
    if(created.error)throw created.error;
    if(!rows.length)return;
    const cards=rows.map(({deck,card:{id,...data}})=>({...base,deck,id,data}));
    // Une nouvelle sélection explicite permet de reprendre une carte supprimée.
    for(const [table,list] of [['decks',decks.filter(d=>rows.some(r=>r.deck===d.id))],['cards',cards]]){
      const ids=[...new Set(list.map(x=>x.id))];
      for(let i=0;i<ids.length;i+=100){
        const del=await sb.from(table).select('id').eq('user_id',uid).eq('deleted',true).in('id',ids.slice(i,i+100));
        if(del.error)throw del.error;
        for(const {id} of del.data){
          const row=list.find(x=>x.id===id);
          const r=await sb.from(table).update(row).eq('user_id',uid).eq('id',id).eq('deleted',true);
          if(r.error)throw r.error;
        }
      }
    }
    for(let i=0;i<cards.length;i+=100){
      const result=await sb.from('cards').upsert(cards.slice(i,i+100),opts);
      if(result.error)throw result.error;
    }
  }
  return {sets,prefix,pending,stage,ack,send};
})();
