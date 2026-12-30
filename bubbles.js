// Ordres locaux indépendants, identifiés par les données plutôt que les libellés traduits.
(()=>{
  'use strict';
  const app=document.currentScript.dataset.app||appId;
  const selector={
    geographis:'#chips,#eps,#maps',
    wikipedis:'.chips,div.lang[role=group]',
    cookis:'nav[aria-label="Sections"]'
  }[app]||'.lr-sets,.lg-topics,.dbfor,.aseg';
  const cache=new Map();
  const id=b=>JSON.stringify(Object.entries(b.dataset).filter(([k])=>
    ['act','id','topic','lang','f','g','pz','m','e','v','tab'].includes(k)).sort());
  function key(g){
    let name=g.id||'videos';
    if(g.matches('.lg-topics'))name='topics-'+g.dataset.lang;
    else if(g.matches('.lg-pins'))name='pins';
    else if(g.matches('.set-chips'))name='cards';
    else if(g.matches('.chips.sub'))name=g.querySelector('[data-g]')?'food':g.querySelector('[data-pz]')?'awards':'sub';
    else if(g.matches('.chips,.lang,.dbfor,.aseg'))name=g.classList[0]+(g.classList[1]||'');
    return 'memo.bubbles.1.'+app+'.'+name;
  }
  function load(k){
    if(!cache.has(k)){
      let a;
      try{a=JSON.parse(localStorage.getItem(k))}catch{}
      cache.set(k,Array.isArray(a)?a:[]);
    }
    return cache.get(k);
  }
  // L’ordre enregistré alterne les deux rangées, même quand leurs largeurs diffèrent.
  function buttons(g){
    if(!g.matches('.lg-topics')||!g.firstElementChild?.matches('.lg-row'))return Array.from(g.querySelectorAll('button'));
    const [top,bottom]=g.children,items=[];
    for(let i=0;i<top.children.length;i++){
      items.push(top.children[i]);
      if(bottom?.children[i])items.push(bottom.children[i]);
    }
    return items;
  }
  // Réutiliser les boutons conserve leurs événements, leurs états et les deux rangées.
  function arrange(g,items){
    if(g.matches('.lg-topics'))items.forEach((b,i)=>b.style.setProperty('--slot',i));
    const old=buttons(g);
    if(old.every((b,i)=>b===items[i]))return;
    const left=g.scrollLeft,top=g.scrollTop,focus=document.activeElement;
    const slots=old.map(b=>{const s=document.createComment('');b.replaceWith(s);return s});
    slots.forEach((s,i)=>s.replaceWith(items[i]));
    if(items.includes(focus))focus.focus({preventScroll:true});
    g.scrollLeft=left;g.scrollTop=top;
  }
  function move(g,from,to){
    const list=buttons(g),i=list.indexOf(from),j=list.indexOf(to);
    if(i<0||j<0||i===j)return;
    list.splice(i,1);list.splice(j,0,from);
    const k=key(g),ids=list.map(id),visible=new Set(ids);
    // Garder les places des filtres momentanément masqués.
    let p=0;
    const order=load(k).map(x=>visible.has(x)?ids[p++]:x).concat(ids.slice(p));
    cache.set(k,order);
    try{localStorage.setItem(k,JSON.stringify(order))}catch{}
    arrange(g,list);
    from.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function restore(g){
    if(!g.isConnected)return;
    const list=buttons(g);
    if(list.length<2||new Set(list.map(id)).size!==list.length)return;
    if(!g.hasAttribute('data-bubbles')){
      g.setAttribute('data-bubbles','');
      g.addEventListener('touchmove',e=>{if(e.touches.length===1)update(e,e.touches[0],true)},{passive:false});
    }
    const order=load(key(g));
    if(!order.length)arrange(g,list);
    else{
      const rank=new Map(order.map((x,i)=>[x,i]));
      const pos=b=>rank.get(id(b))??Infinity;
      arrange(g,list.sort((a,b)=>pos(a)-pos(b)));
    }
  }
  const style=document.createElement('style');
  style.textContent=`
    [data-bubbles] button,[data-bubbles] button *{-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;-webkit-user-drag:none}
    [data-bubbles] button:not(:disabled){cursor:grab}
    [data-bubbles] button.drag-source{opacity:.32}
    [data-bubbles] button.drag-target{outline:2px solid var(--accent,currentColor);outline-offset:-2px;filter:brightness(.91)}
    .bubble-preview{position:fixed;z-index:2147483646;top:0;left:0;pointer-events:none;filter:drop-shadow(0 5px 7px #0004);opacity:.95}
    html.drag-bubble,html.drag-bubble *{cursor:grabbing!important;user-select:none!important}
  `;
  document.head.append(style);
  // Les barres sont recréées à chaque changement de carte, de langue ou de filtre.
  const observer=new MutationObserver(records=>{
    const groups=new Set();
    for(const r of records){
      const g=r.target.closest?.(selector);
      if(g)groups.add(g);
      for(const n of r.addedNodes)if(n.nodeType===1){
        if(n.matches(selector))groups.add(n);
        n.querySelectorAll(selector).forEach(x=>groups.add(x));
      }
    }
    groups.forEach(restore);
  });
  document.querySelectorAll(selector).forEach(restore);
  observer.observe(document.body,{subtree:true,childList:true});
  let drag=null,ignore=0;
  const find=e=>e.target.closest?.('[data-bubbles] button');
  function start(d){
    if(!d.b.isConnected)return end(false);
    const r=d.b.getBoundingClientRect();
    const ghost=d.b.cloneNode(true);
    ghost.classList.add('bubble-preview');
    ghost.setAttribute('aria-hidden','true');ghost.inert=true;
    const css=getComputedStyle(d.b);
    for(const k of ['boxSizing','font','color','background','border','borderRadius','padding','display','alignItems','justifyContent','gap','--tone','--ink','--surface','--accent']){
      if(k.startsWith('--'))ghost.style.setProperty(k,css.getPropertyValue(k));
      else ghost.style[k]=css[k];
    }
    Object.assign(ghost.style,{width:r.width+'px',height:r.height+'px',margin:'0',position:'fixed',pointerEvents:'none',transition:'none'});
    document.body.append(ghost);d.ghost=ghost;
    d.b.classList.add('drag-source');document.documentElement.classList.add('drag-bubble');
    d.dx=r.left-d.x0;d.dy=r.top-d.y0;
    frame();
  }
  function frame(){
    const d=drag;
    if(!d||!d.ghost)return;
    if(!d.b.isConnected)return end(false);
    const {x,y,g}=d,r=g.getBoundingClientRect();
    d.ghost.style.transform='translate3d('+(x+d.dx)+'px,'+(y+d.dy-5)+'px,0) scale(1.05)';
    let target=null,best=Infinity;
    if(y>=r.top-28&&y<=r.bottom+28&&x>=r.left-30&&x<=r.right+30){
      const speed=t=>Math.max(0,Math.min(12,(38-t)*.34));
      if(g.scrollWidth>g.clientWidth)g.scrollLeft+=speed(r.right-x)-speed(x-r.left);
      for(const b of buttons(g)){
        const box=b.getBoundingClientRect();
        if(!box.width||box.right<=r.left||box.left>=r.right)continue;
        const dist=Math.hypot(Math.max(box.left-x,0,x-box.right),Math.max(box.top-y,0,y-box.bottom));
        if(dist<best){best=dist;target=b}
      }
    }
    if(d.target!==target){
      d.target?.classList.remove('drag-target');
      if(target&&target!==d.b)target.classList.add('drag-target');
      d.target=target;
    }
    d.raf=requestAnimationFrame(frame);
  }
  function end(save){
    const d=drag;if(!d)return;
    drag=null;clearTimeout(d.timer);
    if(!d.ghost)return;
    cancelAnimationFrame(d.raf);ignore=performance.now()+500;
    d.ghost.remove();d.target?.classList.remove('drag-target');d.b.classList.remove('drag-source');
    document.documentElement.classList.remove('drag-bubble');
    if(save&&d.target&&d.b.isConnected&&Math.hypot(d.x-d.x0,d.y-d.y0)>4)move(d.g,d.b,d.target);
  }
  function down(e,p,touch){
    end(false);ignore=0;
    const b=find(e);
    if(!b||b.disabled)return;
    const g=b.closest('[data-bubbles]');
    const d=drag={g,b,x:p.clientX,y:p.clientY,x0:p.clientX,y0:p.clientY,touch};
    if(touch)d.timer=setTimeout(()=>start(d),340);
  }
  function update(e,p,touch){
    const d=drag;if(!d||d.touch!==touch)return;
    d.x=p.clientX;d.y=p.clientY;
    if(!d.ghost&&Math.hypot(d.x-d.x0,d.y-d.y0)>(touch?9:5)){
      if(touch)return end(false);
      start(d);
    }
    if(d.ghost&&e.cancelable)e.preventDefault();
  }
  addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'&&e.button===0)down(e,e,false)},true);
  addEventListener('pointermove',e=>update(e,e,false),true);
  addEventListener('pointerup',e=>{
    if(!drag||drag.touch)return;
    if(drag.ghost){drag.x=e.clientX;drag.y=e.clientY;cancelAnimationFrame(drag.raf);frame()}
    end(true);
  },true);
  addEventListener('pointercancel',()=>{if(!drag?.touch)end(false)},true);
  addEventListener('touchstart',e=>e.touches.length===1?down(e,e.touches[0],true):end(false),{capture:true,passive:true});
  addEventListener('touchend',e=>{
    if(!drag?.touch)return;
    if(drag.ghost){if(e.cancelable)e.preventDefault();cancelAnimationFrame(drag.raf);frame()}
    end(true);
  },{capture:true,passive:false});
  for(const name of ['touchcancel','blur','pagehide'])addEventListener(name,()=>end(false));
  addEventListener('contextmenu',e=>{if(drag&&find(e))e.preventDefault()},true);
  addEventListener('dragstart',e=>{if(find(e))e.preventDefault()},true);
  addEventListener('click',e=>{if(e.detail&&performance.now()<ignore&&e.target.closest?.('[data-bubbles]')){e.preventDefault();e.stopImmediatePropagation()}},true);
  addEventListener('keydown',e=>{
    if(e.key==='Escape')return end(false);
    const b=find(e);
    if(!b||!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();e.stopImmediatePropagation();
    const g=b.closest('[data-bubbles]'),list=buttons(g);
    move(g,b,list[list.indexOf(b)+(e.key==='ArrowLeft'?-1:1)]);
  },true);
})();
