(() => {
  'use strict';
  if(!window.fetch||!window.DOMParser||!history.pushState)return;
  const root=document.documentElement;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let controller=null,serial=0,timer=0,busy=false;
  history.scrollRestoration='manual';
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function saveScroll(){
    if(busy)return;
    try{history.replaceState({...history.state,scroll:Y()},'',location.href)}catch{}
  }
  const Y=()=>window.scrollY;
  function jump(y){
    const previous=root.style.scrollBehavior;
    root.style.scrollBehavior='auto';window.scrollTo(0,y||0);root.style.scrollBehavior=previous;
  }
  function hashScroll(url){
    if(!url.hash)return false;
    try{const target=document.getElementById(decodeURIComponent(url.hash.slice(1)));if(target){target.scrollIntoView({behavior:'instant'});return true}}catch{}
    return false;
  }
  function updatePage(next){
    const main=next.querySelector('main#main'), header=next.querySelector('.site-header'),footer=next.querySelector('footer');
    if(!main||!header||!footer)throw Error('Missing page content');
    document.getElementById('main').replaceChildren(...Array.from(main.childNodes).map(n=>document.importNode(n,true)));
    document.querySelector('.site-header').replaceChildren(...Array.from(header.childNodes).map(n=>document.importNode(n,true)));
    document.querySelector('footer').replaceChildren(...Array.from(footer.childNodes).map(n=>document.importNode(n,true)));
    document.querySelector('.skip').textContent=next.querySelector('.skip')?.textContent||'Skip to content';
    root.lang=next.documentElement.lang;
    document.title=next.title;
    document.querySelector('meta[name="description"]').content=next.querySelector('meta[name="description"]')?.content||'';
    // Keep the address metadata accurate during progressive navigation, too.
    const routeMeta='link[rel="canonical"],link[rel="alternate"][hreflang],meta[property^="og:"],script[type="application/ld+json"]';
    document.head.querySelectorAll(routeMeta).forEach(el=>el.remove());
    next.head.querySelectorAll(routeMeta).forEach(el=>document.head.append(document.importNode(el,true)));
    for(const key of ['stage','page','art'])document.body.dataset[key]=next.body.dataset[key]||'';
  }
  async function navigate(url,{pop=false,restore=0}={}){
    const id=++serial;
    controller?.abort();
    controller=new AbortController();
    if(!pop)saveScroll();
    busy=true;
    clearTimeout(timer);
    try{
      const response=await fetch(url.pathname+url.search,{credentials:'same-origin',signal:controller.signal,headers:{Accept:'text/html'}});
      if(!response.ok)throw Error('Page request failed');
      const next=new DOMParser().parseFromString(await response.text(),'text/html');
      if(!next.querySelector('main#main')||!next.querySelector('.world'))throw Error('Not a portal page');
      if(id!==serial)return;
      if(!motion.matches){root.classList.add('page-leaving');await sleep(150)}
      if(id!==serial)return;
      updatePage(next);
      if(!pop)history.pushState({scroll:0},'',url.pathname+url.search+url.hash);
      jump(pop?restore:0);
      if(!pop)hashScroll(url);
      document.dispatchEvent(new CustomEvent('senyao:navigate'));
      root.classList.remove('page-leaving');
      if(!motion.matches){root.classList.add('page-entering');await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);if(id===serial)root.classList.remove('page-entering')}
      if(id!==serial)return;
      busy=false;saveScroll();
      if(!pop)document.getElementById('main').focus({preventScroll:true});
    }catch(error){
      if(error.name==='AbortError'||id!==serial)return;
      busy=false;root.classList.remove('page-leaving','page-entering');
      if(pop)location.reload();else location.assign(url.href);
    }
  }
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const anchor=event.target.closest('a[href]');
    if(!anchor||anchor.target||anchor.hasAttribute('download'))return;
    const url=new URL(anchor.href,location.href);
    if(url.origin!==location.origin||url.pathname===location.pathname&&url.search===location.search)return;
    if(!url.pathname.endsWith('/'))return;
    event.preventDefault();navigate(url);
  });
  let loadedPath=location.pathname;
  document.addEventListener('senyao:navigate',()=>{loadedPath=location.pathname});
  window.addEventListener('popstate',event=>{
    const url=new URL(location.href);
    if(url.pathname===loadedPath){jump(event.state?.scroll??0);if(url.hash)hashScroll(url);return;}
    navigate(url,{pop:true,restore:event.state?.scroll??0});
  });
  window.addEventListener('scroll',()=>{if(busy)return;clearTimeout(timer);timer=setTimeout(saveScroll,120)},{passive:true});
  saveScroll();
})();
