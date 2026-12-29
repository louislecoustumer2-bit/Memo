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

  const header=document.querySelector('header.top');
  const box=document.createElement('div');
  box.className='wiki-saved';box.hidden=true;
  box.setAttribute('role','status');header.append(box);
  let hide;
  function notice(msg){
    box.textContent=msg;box.hidden=false;
    clearTimeout(hide);hide=setTimeout(()=>box.hidden=true,2600);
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
  const add=document.createElement('button');
  add.type='button';add.className='wiki-add';add.hidden=true;
  add.textContent='Ajouter à '+deck.title;
  document.body.append(add);
  const viewport=window.visualViewport;
  let choice=null,timer,frame,dragging=false,pressing=false;
  function dismiss(){
    clearTimeout(timer);
    choice=null;pressing=false;add.hidden=true;
  }
  function position(){
    frame=0;
    if(!choice||pressing)return;
    const {range}=choice;
    if(!range.startContainer.isConnected||range.collapsed){dismiss();return}
    const rect=range.getBoundingClientRect();
    const x=viewport?.offsetLeft||0,y=viewport?.offsetTop||0;
    const w=viewport?.width||document.documentElement.clientWidth;
    const h=viewport?.height||innerHeight;
    const top=Math.max(y,header.getBoundingClientRect().bottom)+8;
    const bottom=y+h-12;
    if(rect.bottom<top||rect.top>bottom||rect.right<x||rect.left>x+w){
      add.hidden=true;return;
    }
    add.hidden=false;
    add.style.maxWidth=Math.max(1,w-20)+'px';
    const {width,height}=add.getBoundingClientRect();
    // Android ne communique pas la taille du menu Copier. Lui laisser une
    // rangée libre, et prévoir les poignées si le bouton passe en dessous.
    const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
    const scale=viewport?.scale||1;
    const above=rect.top-height-(touch?80/scale:10);
    const below=rect.bottom+(touch?100/scale:12);
    const limit=bottom-height;
    const left=rect.left+(rect.width-width)/2;
    add.style.left=Math.max(x+10,Math.min(left,x+w-width-10))+'px';
    add.style.top=(above>=top?above:below<=limit?below:
      rect.top-top>=bottom-rect.bottom?top:Math.max(top,limit))+'px';
  }
  function reposition(){
    if(choice&&!frame)frame=requestAnimationFrame(position);
  }
  function suggest(){
    const sel=getSelection();
    if(!sel?.rangeCount||sel.isCollapsed||dragging)return;
    const range=sel.getRangeAt(0).cloneRange();
    const card=passage(range);
    if(!card)return;
    box.hidden=true;
    choice={range,card};position();
  }
  function schedule(){
    if(pressing)return;
    dismiss();
    if(!dragging&&!getSelection()?.isCollapsed)timer=setTimeout(suggest,160);
  }
  // Conserver la sélection au toucher. Seul un clic abouti valide la carte.
  add.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    pressing=true;e.preventDefault();
  });
  add.addEventListener('pointercancel',()=>{pressing=false;schedule()});
  addEventListener('pointerup',()=>{
    if(!pressing)return;
    // Certains navigateurs masquent la sélection avant d'envoyer le clic.
    timer=setTimeout(()=>{pressing=false;if(getSelection()?.isCollapsed)dismiss()},350);
  });
  add.addEventListener('mousedown',e=>e.preventDefault());
  add.addEventListener('click',()=>{
    pressing=false;clearTimeout(timer);
    if(!choice||add.hidden)return;
    const {card}=choice;
    if(card.error){notice(card.error);return}
    try{
      card.c=card.o=Date.now();
      const fresh=api.stage(uid,deck.id,card);
      dismiss();getSelection()?.removeAllRanges();
      notice((fresh?'Phrase ajoutée à ':'Phrase déjà dans ')+deck.title);
      send();
    }catch{notice('Stockage indisponible. La carte n’a pas été ajoutée.')}
  });
  document.addEventListener('selectionchange',schedule);
  document.addEventListener('pointerdown',e=>{
    if(e.target===add)return;
    if(e.pointerType==='mouse'){dragging=true;dismiss()}
  });
  for(const name of ['pointerup','pointercancel'])addEventListener(name,()=>{
    if(dragging){dragging=false;schedule()}
  });
  for(const name of ['scroll','resize']){
    addEventListener(name,reposition,{passive:true});
    viewport?.addEventListener(name,reposition,{passive:true});
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
  addEventListener('hashchange',dismiss);
  addEventListener('pagehide',()=>{dragging=false;dismiss()});
})();
