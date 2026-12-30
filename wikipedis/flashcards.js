/* Sur mobile, le mot touché est surligné sans sélection système.
   À la souris et au clavier, conserver la sélection native. */
(()=>{
  'use strict';
  const api=window.WikiSets, L=window.wkL;
  if(!api||!L)return;
  const deck=api.sets.find(d=>d.lang===L.lang);
  let client,uid='',sending=false,again=false,seeded=false;
  // Une pression peut précéder la restauration de session par notes.js.
  // Ne rattacher que les ajouts faits sur cette page, jamais ceux d'un autre compte.
  const early=new Map();
  let lastAdded=null;
  async function send(){
    if(!client||!navigator.onLine)return;
    if(sending){again=true;return}
    sending=true;
    try{
      const rows=api.pending(uid).filter(r=>r.owner===uid||(!r.owner&&early.get(r.card.id)===r.card.c));
      if(!seeded||rows.length){
        const blocked=await api.send(client,uid,rows);
        seeded=true;
        api.ack(rows);
        for(const {card} of rows)early.delete(card.id);
        if(lastAdded&&rows.some(r=>r.key===lastAdded.key&&r.card.c===lastAdded.c)){
          lastAdded=null;
          if(!choice)notice(blocked?.size?'Mot déjà supprimé · ajout ignoré':deck.title+' · Carte synchronisée ✓');
        }
      }
    }catch(error){
      if(lastAdded&&!choice)notice('Carte conservée sur cet appareil. Synchronisation en attente.');
      console.warn('Wiki · synchronisation reportée',error);
    }
    finally{sending=false;if(again){again=false;send()}}
  }
  window.wkCards={connect(sb,id){client=sb;uid=id;send()}};
  addEventListener('online',send);
  addEventListener('pageshow',send);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)send()});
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
  const blocks='p,li,blockquote,figcaption,dd,h1,h2';
  const excluded='.mnote,.med,.cast,.note,.f-kind,#answer-text,[contenteditable]';
  function passage(range){
    const node=range.startContainer;
    const el=(node.nodeType===3?node.parentElement:node)?.closest(blocks);
    if(!el?.closest('article.f-main')||!el.contains(range.endContainer)||
      el.closest(excluded))return;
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
    if(choice?.touch)marks.replaceChildren();
    CSS.highlights?.delete('wiki-word');
    choice=null;pressing=false;add.hidden=true;
  }
  function position(){
    frame=0;
    if(!choice||pressing)return;
    const {range}=choice;
    if(!range.startContainer.isConnected||range.collapsed){dismiss();return}
    if(choice.touch&&!CSS.highlights){
      marks.replaceChildren();
      for(const r of range.getClientRects()){
        const mark=document.createElement('span');
        mark.className='wiki-mark';
        Object.assign(mark.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
        marks.append(mark);
      }
    }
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
    const touch=!choice.touch&&(matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0);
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
  // Un Range indépendant de getSelection() reste valide même si Android
  // ferme son menu ou déplace le focus au moment de toucher le bouton.
  const marks=document.createElement('div');
  marks.setAttribute('aria-hidden','true');document.body.append(marks);
  function blockFor(target){
    if(target.closest('a,button,input,textarea,select,'+excluded))return;
    const block=target.closest(blocks);
    if(block?.closest('article.f-main'))return block;
  }
  function wordAt(block,x,y){
    const caret=document.caretPositionFromPoint?.(x,y)||document.caretRangeFromPoint?.(x,y);
    const node=caret?.offsetNode||caret?.startContainer;
    if(node?.nodeType!==3||!block.contains(node)||!blockFor(node.parentElement))return;
    const at=caret.offset??caret.startOffset;
    for(const m of node.data.matchAll(/\p{L}[\p{L}\p{M}]*(?:['’‐‑-]\p{L}[\p{L}\p{M}]*)*/gu)){
      if(m.index>at)break;
      if(m.index+m[0].length<at)continue;
      const r=document.createRange();
      r.setStart(node,m.index);r.setEnd(node,m.index+m[0].length);
      // Un point dans la marge donne aussi un curseur. Écarter ces faux positifs.
      if([...r.getClientRects()].some(b=>x>=b.left-2&&x<=b.right+2&&y>=b.top-4&&y<=b.bottom+4))return r;
    }
  }
  if(navigator.maxTouchPoints>0&&(document.caretPositionFromPoint||document.caretRangeFromPoint)){
    document.documentElement.classList.add('wiki-touch');
    // Un ordinateur hybride doit aussi pouvoir sélectionner à la souris.
    document.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'||e.pointerType==='mouse')
        document.documentElement.classList.toggle('wiki-touch',e.pointerType==='touch');
    },true);
    let gesture=null;
    document.addEventListener('contextmenu',e=>{
      if(blockFor(e.target)&&e.pointerType!=='mouse')e.preventDefault();
    });
    document.addEventListener('touchstart',e=>{
      if(gesture)dismiss();
      gesture=null;
      if(add.contains(e.target))return;
      dismiss();
      if(e.touches.length!==1)return;
      const block=blockFor(e.target);
      if(!block)return;
      const {clientX:x,clientY:y}=e.touches[0];
      const first=wordAt(block,x,y);
      if(first)gesture={block,first,x,y,start:e.timeStamp};
    },{passive:true});
    // Défilement normal, ou sélection de plusieurs mots après un appui long.
    document.querySelector('main').addEventListener('touchmove',e=>{
      if(!gesture)return;
      const {x,y,start,block,first}=gesture,t=e.touches[0];
      if(Math.hypot(t.clientX-x,t.clientY-y)<10&&!gesture.range)return;
      if(e.timeStamp-start<400||!e.cancelable||e.touches.length!==1){gesture=null;return}
      e.preventDefault();
      const last=wordAt(block,t.clientX,t.clientY);
      if(!last)return;
      const range=first.cloneRange();
      if(last.compareBoundaryPoints(Range.START_TO_START,first)<0)range.setStart(last.startContainer,last.startOffset);
      else range.setEnd(last.endContainer,last.endOffset);
      gesture.range=range;
      if(CSS.highlights)CSS.highlights.set('wiki-word',new Highlight(range));
    },{passive:false});
    document.addEventListener('touchcancel',()=>{gesture=null;dismiss()});
    document.addEventListener('touchend',e=>{
      const g=gesture;gesture=null;
      if(!g||e.touches.length)return;
      if(e.cancelable)e.preventDefault();
      const range=g.range||g.first;
      CSS.highlights?.delete('wiki-word');
      if(!g.block.isConnected)return;
      const card=passage(range);
      if(!card||card.error){notice(card?.error||'Sélectionne un mot ou une expression dans une seule phrase.');return}
      box.hidden=true;
      choice={range,card,touch:true};
      if(CSS.highlights)CSS.highlights.set('wiki-word',new Highlight(range));
      position();
    },{passive:false});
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
    if(pressing||choice?.touch)return;
    dismiss();
    if(!dragging&&!getSelection()?.isCollapsed)timer=setTimeout(suggest,160);
  }
  // Conserver la sélection au toucher. Seul un clic abouti valide la carte.
  add.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    pressing=true;if(!choice?.touch)e.preventDefault();
  });
  add.addEventListener('pointercancel',()=>{pressing=false;schedule()});
  addEventListener('pointerup',()=>{
    if(!pressing)return;
    // Certains navigateurs masquent la sélection avant d'envoyer le clic.
    timer=setTimeout(()=>{pressing=false;if(!choice?.touch&&getSelection()?.isCollapsed)dismiss()},350);
  });
  add.addEventListener('mousedown',e=>{if(!choice?.touch)e.preventDefault()});
  add.addEventListener('click',()=>{
    pressing=false;clearTimeout(timer);
    if(!choice||add.hidden||!choice.range.startContainer.isConnected){dismiss();return}
    const {card}=choice;
    if(card.error){notice(card.error);return}
    try{
      card.c=card.o=Date.now();
      const fresh=api.stage(uid,deck.id,card);
      if(fresh){
        if(!uid)early.set(card.id,card.c);
        lastAdded={key:api.prefix+uid+':'+card.id,c:card.c};
      }
      dismiss();getSelection()?.removeAllRanges();
      notice(!fresh?'Carte déjà en attente dans '+deck.title:
        !uid||!navigator.onLine?'Carte enregistrée sur cet appareil · '+deck.title:
        'Ajout à '+deck.title+' en cours…');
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
