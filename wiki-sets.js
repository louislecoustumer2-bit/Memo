/* Pont entre Wikipedis, Languis et Databasis. Une entrée par phrase en attente,
   pour qu'une autre fenêtre ne remplace jamais toute la bibliothèque. */
window.WikiSets=(()=>{
  'use strict';
  const prefix='wiki-phrase-v1:';
  const sets=['en','es'].map(lang=>({
    id:'wiki-'+lang,lang,title:'Wiki '+(lang==='en'?'🇬🇧':'🇪🇸'),
    desc:'Dans Wikipedis, sélectionne un mot en '+(lang==='en'?'anglais':'espagnol')+', puis touche « Ajouter à Wiki '+(lang==='en'?'🇬🇧':'🇪🇸')+' » pour enregistrer sa phrase et sa traduction.',
    access:['languis:flashcards']
  }));
  // Un mot seul, y compris les contractions et les mots composés.
  const wordRE=/^\p{L}[\p{L}\p{M}]*(?:['’‐‑-]\p{L}[\p{L}\p{M}]*)*$/u;
  const norm=s=>s.normalize('NFC').toLowerCase().replace(/’/g,"'");
  function inSentence(sentence,tr){
    const text=norm(sentence),needle=norm(tr);
    let at=text.indexOf(needle);
    while(at!==-1){
      if(!/[\p{L}\p{M}]/u.test(text[at-1]||'')&&!/[\p{L}\p{M}]/u.test(text[at+needle.length]||''))return true;
      at=text.indexOf(needle,at+1);
    }
    return false;
  }
  function wordBack(word,sentence,tr=''){
    const r=tr?[[word,'b'],[' (',''],[tr,'b'],[')\n\n'+sentence,'']]:[[word,'b'],['\n\n'+sentence,'']];
    return {t:r.map(x=>x[0]).join(''),r,img:''};
  }
  function selectedBack(word,sentence){
    // Certains mots ont déjà leur propre entrée dans le lexique de la fiche.
    const direct=window.wkL?.french(word)||window.wkL?.french(word[0].toUpperCase()+word.slice(1));
    if(direct&&direct.length<=80&&inSentence(sentence,direct)){
      const b=wordBack(word,sentence,direct);
      if(b.t.length<=2000)return b;
    }
    return wordBack(word,sentence);
  }
  function pendingWord(card){
    const r=card.b?.r,word=r?.[0]?.[0];
    return /^wiki-(en|es)-w-/.test(card.id)&&r?.length===2&&r[0][1]==='b'&&
      wordRE.test(word)&&r[1][1]===''&&r[1][0].startsWith('\n\n')&&
      card.f.r?.some(([t,style])=>style==='b'&&t===word)?word:'';
  }
  const translations=new Map();
  async function lookup(lang,word){
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),4500);
    try{
      // Comme pour les indices de Languis, seul le mot est envoyé.
      const res=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(word)+'&langpair='+lang+'|fr',
        {signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!res.ok)return [];
      const data=await res.json();
      if(Number(data?.responseStatus)!==200)return [];
      const values=[data.responseData?.translatedText,...(data.matches||[]).map(x=>x.translation)];
      return [...new Set(values.filter(x=>typeof x==='string').map(x=>x.replace(/&(?:amp|apos|quot|#39|nbsp);/g,
        s=>({'&amp;':'&','&apos;':"'",'&quot;':'"','&#39;':"'",'&nbsp;':' '})[s]).replace(/\s+/g,' ').trim())
        .filter(x=>x.length<=80&&/\p{L}/u.test(x)&&!/[<>]|MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID (SOURCE|TARGET)|PLEASE SELECT|https?:/i.test(x)))];
    }catch{return []}
    finally{clearTimeout(timer)}
  }
  async function translate(card){
    const word=pendingWord(card);
    if(!word)return;
    const lang=card.id.split('-')[1],sentence=card.b.r[1][0].slice(2);
    const key='lgtr:'+lang+':'+word.toLowerCase();
    let cached='';
    try{cached=localStorage.getItem(key)||''}catch{}
    let tr=cached&&inSentence(sentence,cached)?cached:'';
    if(!tr&&navigator.onLine){
      let request=translations.get(key);
      if(!request){
        request=lookup(lang,word);
        translations.set(key,request);
        request.then(list=>{if(!list.length)translations.delete(key)});
      }
      const list=await request;
      tr=list.find(x=>inSentence(sentence,x))||list.find(x=>norm(x)!==norm(word))||'';
      if(tr&&!cached&&norm(tr)!==norm(word))try{localStorage.setItem(key,tr)}catch{}
    }
    tr=tr||cached;
    if(!tr)return;
    const b=wordBack(word,sentence,tr);
    return b.t.length<=2000?b:null;
  }
  async function prepare(rows){
    await Promise.all(rows.map(async({card})=>{
      const b=await translate(card);
      if(b)card.b=b;
    }));
  }
  function pending(uid){
    const rows=[];
    for(const key of Object.keys(localStorage)){
      if(!key.startsWith(prefix))continue;
      try{
        const row=JSON.parse(localStorage.getItem(key));
        if((!row.owner||row.owner===uid)&&sets.some(d=>d.id===row.deck)&&
          key===prefix+(row.owner||'')+':'+row.card.id&&/^wiki-(en|es)-(?:w-)?[a-z0-9]+$/.test(row.card.id))
          rows.push({...row,key});
      }catch{}
    }
    return rows.sort((a,b)=>a.card.c-b.card.c);
  }
  function stage(owner,deck,card){
    const key=prefix+(owner||'')+':'+card.id;
    if(localStorage.getItem(key))return false;
    const raw=JSON.stringify({owner,deck,card});
    localStorage.setItem(key,raw);
    // Sans session, préparer la carte dès la lecture même si Languis est fermé.
    if(!owner&&pendingWord(card))translate(card).then(b=>{
      if(b&&localStorage.getItem(key)===raw)localStorage.setItem(key,JSON.stringify({owner,deck,card:{...card,b}}));
    }).catch(()=>{});
    return true;
  }
  function ack(rows){
    for(const {key,card} of rows){
      const raw=localStorage.getItem(key);
      if(raw&&JSON.parse(raw).card.c===card.c)localStorage.removeItem(key);
    }
  }
  // Ne pas écraser les favoris, le texte modifié ou les accès d'un set existant.
  async function deletedRows(sb,uid){
    const out=[];
    for(let i=0;;i+=250){
      const r=await sb.from('cards').select('id,deck,data,deleted').eq('user_id',uid).eq('deleted',true).not('data','is',null).order('id').range(i,i+249);
      if(r.error)throw r.error;
      out.push(...r.data);
      if(r.data.length<250)return out;
    }
  }
  function wordKey(c,lang){
    const f=c.f||{},word=f.r?.find(r=>r[1]?.startsWith('b'))?.[0]||f.t||'';
    return norm(word.trim()).replace(lang==='es'?/^(?:el|la|los|las|un|una|unos|unas) /:/^(?:a|an|the) /,'');
  }
  async function send(sb,uid,rows){
    const now=Date.now(),base={user_id:uid,app:'languis',deleted:false};
    const decks=sets.map(({desc,...d})=>({...base,...d,descr:desc,created:now,touched:now}));
    const opts={onConflict:'user_id,id',ignoreDuplicates:true};
    const created=await sb.from('decks').upsert(decks,opts);
    if(created.error)throw created.error;
    if(!rows.length)return;
    const deleted=await deletedRows(sb,uid),blocked=new Set();
    rows=rows.filter(({card,deck})=>{
      const lang=sets.find(x=>x.id===deck)?.lang;
      if(deleted.some(r=>r.id===card.id||r.data?.trash?.lang===lang&&wordKey(r.data,lang)===wordKey(card,lang))){
        blocked.add(card.id);return false;
      }
      return true;
    });
    if(!rows.length)return blocked;
    for(const d of decks.filter(d=>rows.some(r=>r.deck===d.id))){
      const result=await sb.from('decks').update(d).eq('user_id',uid).eq('id',d.id).eq('deleted',true);
      if(result.error)throw result.error;
    }
    await prepare(rows);
    const cards=rows.map(({deck,card:{id,...data}})=>({...base,deck,id,data}));
    for(let i=0;i<cards.length;i+=100){
      const result=await sb.from('cards').upsert(cards.slice(i,i+100),opts);
      if(result.error)throw result.error;
    }
    return blocked;
  }
  return {deletedRows,sets,prefix,pending,stage,ack,send,wordRE,selectedBack,pendingWord,translate,prepare};
})();
