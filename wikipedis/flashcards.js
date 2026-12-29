/* Sélection native dans une fiche traduite. La position vient du Range,
   y compris quand le même mot apparaît plusieurs fois ou traverse du gras. */
(()=>{
  'use strict';
  const api=window.WikiSets, L=window.wkL;
  if(!api||!L)return;
  const deck=api.sets.find(d=>d.lang===L.lang);
  let client,uid='',sending=false,again=false,seeded=false;
  async function send(){
    if(!client||!navigator.onLine)return;
    if(sending){again=true;return}
    sending=true;
    try{
      const rows=api.pending(uid).filter(r=>r.owner===uid);
      if(!seeded||rows.length){
        await api.send(client,uid,rows);
        seeded=true;
        api.ack(rows);
      }
    }catch(error){console.warn('Wiki · synchronisation reportée',error)}
    finally{sending=false;if(again){again=false;send()}}
  }
  window.wkCards={connect(sb,id){client=sb;uid=id;send()}};
  addEventListener('online',send);
  addEventListener('pageshow',send);
  if(!deck||!window.wkTr)return;

  let hide;
  function notice(msg,saved=false){
    let box=document.querySelector('.wiki-saved');
    if(!box){
      box=document.createElement('div');box.className='wiki-saved';
      box.setAttribute('role','status');document.querySelector('header.top').append(box);
    }
    box.textContent=msg;
    if(saved){
      const a=document.createElement('a');
      a.href='../languis/?wiki='+L.lang;
      a.textContent='Réviser →';box.append(a);
    }
    box.hidden=false;clearTimeout(hide);
    hide=setTimeout(()=>box.hidden=true,saved?8000:4200);
  }
  const splitters=new Map();
  function sentences(text,lang){
    let parts;
    if(typeof Intl.Segmenter==='function'){
      if(!splitters.has(lang))splitters.set(lang,new Intl.Segmenter(lang,{granularity:'sentence'}));
      parts=Array.from(splitters.get(lang).segment(text),x=>[x.index,x.segment]);
    }else{
      parts=Array.from(text.matchAll(/.+?(?:[.!?…]+[»”"')]*?(?=\s|$)|$)/gs),m=>[m.index,m[0]]);
    }
    const out=[];
    for(const [index,str] of parts){
      const t=str.trim();if(!t)continue;
      const start=index+str.indexOf(t),end=start+t.length,last=out.at(-1);
      if(last&&/(?:^|\s)(?:Mr|Mrs|Ms|Dr|Prof|St|Sr|Sra|Srta|Dra|M|Mme|Mlle|Pr|av|J\.-C|[A-Z])\.$/u.test(last.t)){
        last.end=end;last.t=text.slice(last.start,end);
      }else out.push({start,end,t});
    }
    return out;
  }
  // Les traductions sont fournies par paragraphe. Si une phrase a été
  // fusionnée ou scindée, aligner les groupes par longueur et par nombres.
  function counterpart(a,b,index){
    const join=(list,i,j)=>list.slice(i,j).map(x=>x.t).join(' ');
    if(a.length===b.length)return b[index].t;
    if(a.length===1||b.length===1)return join(b,0,b.length);
    const ratio=join(a,0,a.length).length/join(b,0,b.length).length;
    const dp=Array.from({length:a.length+1},()=>[]);
    dp[0][0]={cost:0};
    for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
      for(const [m,n] of [[1,1],[1,2],[2,1],[1,3],[3,1]]){
        const prev=dp[i-m]?.[j-n];if(!prev)continue;
        const x=join(a,i-m,i),y=join(b,j-n,j);
        const digits=t=>t.replace(/\D/g,'');
        const cost=prev.cost+Math.abs(Math.log(x.length/(y.length*ratio)))+
          .55*(m+n-2)+(digits(x)===digits(y)?0:1.6);
        if(!dp[i][j]||cost<dp[i][j].cost)dp[i][j]={cost,back:i-m<=index&&index<i?y:prev.back};
      }
    }
    return dp[a.length][b.length]?.back;
  }
  function passage(range){
    const node=range.startContainer;
    const el=(node.nodeType===3?node.parentElement:node)?.closest('p,li,blockquote,figcaption,dd,h1,h2');
    if(!el?.closest('article.f-main')||!el.contains(range.endContainer)||
      el.closest('.mnote,.med,.cast,.note,.f-kind,#answer-text,[contenteditable]'))return;
    const raw=range.toString().trim();
    const clean=raw.replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu,'');
    const selected=api.wordRE.test(clean)?clean:raw;
    if(!/\p{L}/u.test(selected))return;
    const before=document.createRange();before.selectNodeContents(el);
    before.setEnd(node,range.startOffset);
    let at=before.toString().length+range.toString().indexOf(selected);
    let text=el.textContent,fr=L.french(text);
    if(!fr){
      // Les citations et certains éléments de liste ont un préfixe ajouté à l'affichage.
      const bounds=[0];let pos=0;
      for(const c of el.childNodes){pos+=c.textContent.length;bounds.push(pos)}
      const spans=bounds.slice(0,-1).flatMap((start,i)=>[[start,bounds[i+1]],[start,text.length]]);
      if(text.startsWith('« ')&&text.endsWith(' »'))spans.push([2,text.length-2]);
      for(const [start,end] of spans){
        if(at<start||at+selected.length>end)continue;
        const sub=text.slice(start,end);
        fr=L.french(sub);
        if(fr){text=sub;at-=start;break}
      }
    }
    if(!fr)return {error:'Texte français indisponible pour ce passage.'};
    const a=sentences(text,L.lang),french=sentences(fr,'fr');
    const i=a.findIndex(x=>at>=x.start&&at<x.end);
    if(i<0||!french.length||at+selected.length>a[i].end)return;
    const back=counterpart(a,french,i),front=a[i].t;
    if(!back)return {error:'Impossible d’identifier la phrase française.'};
    if(Math.max(front.length,back.length)>2000)return {error:'Phrase trop longue pour une carte.'};
    const p=at-a[i].start;
    const r=[[front.slice(0,p),''],[selected,'b'],[front.slice(p+selected.length),'']].filter(x=>x[0]);
    const now=Date.now(),single=api.wordRE.test(selected);
    let key=front.normalize('NFC').replace(/\s+/g,' '),b={t:back,img:''};
    if(single){
      // Deux mots différents dans la même phrase donnent deux cartes distinctes.
      key+='\n'+selected.normalize('NFC').toLowerCase();
      b=api.selectedBack(selected,back);
      if(b.t.length>2000)return {error:'Phrase trop longue pour une carte.'};
    }
    return {id:deck.id+(single?'-w-':'-')+L.hash(key),f:{t:front,r,img:''},b,c:now,o:now,fav:false};
  }
  let timer,last='',dragging=false;
  function capture(){
    const sel=getSelection();
    if(!sel?.rangeCount||sel.isCollapsed||dragging)return;
    const card=passage(sel.getRangeAt(0));
    if(!card)return;
    if(card.error){notice(card.error);return}
    if(card.id===last)return;
    try{
      const fresh=api.stage(uid,deck.id,card);
      last=card.id;
      notice((fresh?'Phrase ajoutée à ':'Phrase déjà dans ')+deck.title,true);
      send();
    }catch{notice('Stockage indisponible. La carte n’a pas été ajoutée.')}
  }
  function schedule(){
    clearTimeout(timer);
    if(getSelection()?.isCollapsed){last='';return}
    if(!dragging)timer=setTimeout(capture,320);
  }
  document.addEventListener('selectionchange',schedule);
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){dragging=true;clearTimeout(timer)}});
  for(const name of ['pointerup','pointercancel'])addEventListener(name,()=>{dragging=false;schedule()});
  addEventListener('pagehide',()=>{clearTimeout(timer);capture()});
})();
