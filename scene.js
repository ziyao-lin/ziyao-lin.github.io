(() => {
  'use strict';
  const canvas = document.getElementById('graph-world');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let sections=[], anchors=[], tops=[], stages=[], navlinks=[], header=null, active=-1;
  function measure(){
    sections=[...document.querySelectorAll('[data-scene]')];
    stages=sections.map(el=>Number(el.dataset.scene)||0);
    tops=sections.map(el=>el.offsetTop);
    header=document.querySelector(".site-header");
    const limit=Math.max(0,document.documentElement.scrollHeight-innerHeight);
    anchors=sections.map((el,i)=>i===0?0:Math.min(limit,Math.max(0,el.offsetTop-Math.min(innerHeight*.23,el.offsetHeight*.24))));
    navlinks=[...document.querySelectorAll('nav a[data-nav]')];
  }
  function syncNav(){
    const isHome=document.body.dataset.page==='home';
    if(isHome){
      const marker=scrollY+innerHeight*.44;
      let index=0;
      for(let i=1;i<sections.length;i++)if(marker>=tops[i])index=i;
      if(index!==active){
        active=index;
        navlinks.forEach(a=>a.dataset.nav===sections[index]?.id?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
      }
    }
    header?.classList.toggle('scrolled',scrollY>24);
  }
  const ctx=canvas.getContext('2d',{alpha:false});
  const perf=window.__portalPerf;
  if(!ctx){const sync=()=>{active=-1;measure();syncNav()};addEventListener('resize',sync);addEventListener('scroll',sync,{passive:true});document.addEventListener('senyao:navigate',sync);sync();return;}
  const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const rnd=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const rand=rnd(412627);
  const N=156;
  const phi=Math.PI*(3-Math.sqrt(5));
  const forms=[[],[],[],[]];
  const variants={paper:[],delay:[],gpu:[],smart:[],emo:[],liar:[]};
  const variantKeys=Object.keys(variants);
  const details=[];
  for(let i=0;i<N;i++){
    const v=1-2*(i+.5)/N,angle=i*phi,r=Math.sqrt(1-v*v);
    const fold=1+.22*Math.sin(angle*3+v*2.4)+.085*Math.cos(v*9)+.06*Math.sin(angle*5);
    const x=Math.cos(angle)*r*fold,y=v*.96,z=Math.sin(angle)*r*fold;
    forms[0].push([x,y,z]);
    // Continuous, conceptual shapes, not empirical node positions.
    const layer=i%6,k=Math.floor(i/6),a=k*phi+(layer%2)*.19;
    const rr=.20+.66*Math.sqrt((k+.6)/(N/6));
    forms[1].push([(layer-2.5)*.38+.08*Math.sin(a*3),Math.cos(a)*rr,Math.sin(a)*rr]);
    const floor=i%4,j=Math.floor(i/4),gx=(j%7-3)*.267,gz=(Math.floor(j/7)-2.5)*.31;
    forms[2].push([gx+.055*Math.sin(j*2), (floor-1.5)*.39,gz+.065*Math.cos(j)]);
    forms[3].push([x*.76,y*.76,z*.76]);
    const cluster=i<N/2?-1:1,ci=i%(N/2),cv=1-2*(ci+.5)/(N/2),cr=Math.sqrt(1-cv*cv),ca=ci*phi;
    variants.paper.push([cluster*.63+Math.cos(ca)*cr*.47,cv*.69,Math.sin(ca)*cr*.5]);
    const rr2=.22+.82*Math.sqrt((i+.5)/N);
    variants.delay.push([(i%52-25.5)*.041,((Math.floor(i/52)-1)*.39)+.10*Math.sin(i*.43)+.32*Math.exp(-Math.pow((i%52-30)/5,2)),.10*Math.sin(i*.5)]);
    const plane=i%3,k2=Math.floor(i/3);
    variants.gpu.push([((k2%8)-3.5)*.26,(plane-1)*.51,(Math.floor(k2/8)-3)*.25]);
    // Two extra historical-project shapes, prepared once at startup; no per-hover geometry creation.
    const panel=i%2,cell=Math.floor(i/2);
    variants.smart.push([(panel?0.54:-0.57)+(cell%6-2.5)*.145,(Math.floor(cell/6)-6)*.12,(panel?-.08:.08)+.065*Math.sin(cell)]);
    const flow=i%3,point=Math.floor(i/3),theta=point*phi,flowr=.12+.55*Math.sqrt((point+.5)/52);
    variants.emo.push([(flow-1)*.77,Math.cos(theta)*flowr,Math.sin(theta)*flowr*.67]);
    // Two compact dice shells; the geometry is built once like the other project forms.
    const die=i<78?-1:1,di=i%78,face=Math.floor(di/13),p=di%13;
    const du=(p%4-1.5)*.22,dv=(Math.floor(p/4)-1.5)*.22,dh=.40;
    const xyz=[[dh,du,dv],[-dh,du,dv],[du,dh,dv],[du,-dh,dv],[du,dv,dh],[du,dv,-dh]][face];
    variants.liar.push([die*.57+xyz[0],xyz[1]+die*.06,xyz[2]]);
    details.push({radius:.83+rand()*1.05,kind:i%13===0?2:i%5===0?1:0,twinkle:rand()});
  }
  const edgesFor=(pts,maxDistance)=>{
    const set=new Set(),edges=[];
    for(let i=0;i<pts.length;i++){
      const distance=pts.map((n,j)=>({j,d:Math.hypot(pts[i][0]-n[0],pts[i][1]-n[1],pts[i][2]-n[2])})).filter(x=>x.j!==i&&x.d<maxDistance).sort((a,b)=>a.d-b.d).slice(0,4);
      for(const item of distance){const a=Math.min(i,item.j),b=Math.max(i,item.j),key=a*N+b;if(!set.has(key)){set.add(key);edges.push([a,b])}}
    }
    return edges;
  };
  const baseEdges=forms.map((f,i)=>edgesFor(f,[.57,.58,.49,.48][i]));
  const alternateEdges={paper:edgesFor(variants.paper,.4),delay:edgesFor(variants.delay,.38),gpu:edgesFor(variants.gpu,.43),smart:edgesFor(variants.smart,.31),emo:edgesFor(variants.emo,.36),liar:edgesFor(variants.liar,.34)};
  const stars=Array.from({length:175},()=>[rand(),rand(),rand()]);
  const sky=document.createElement('canvas'),skyCtx=sky.getContext('2d');
  const pos=Array.from({length:N},(_,i)=>({x:0,y:0,z:0,f:1,i,...details[i]}));
  const sorted=pos.slice();
  const scratch={x:0,y:0,z:0,f:1};
  const buckets=Array.from({length:6},()=>[]);
  let frameCost=0,frameSamples=0,intervalSum=0,intervalCount=0,maxGap=0;
  const sprite=(colors)=>{
    const image=document.createElement('canvas');image.width=image.height=64;
    const c=image.getContext('2d');
    const g=c.createRadialGradient(23,19,1,32,32,32);
    colors.forEach(([p,cl])=>g.addColorStop(p,cl));
    c.fillStyle=g;c.beginPath();c.arc(32,32,31.5,0,Math.PI*2);c.fill();return image;
  };
  const sprites=[
    sprite([[0,'#f5fbff'],[.14,'#dbe9f3'],[.43,'#a5c1d7'],[.75,'#42637f'],[1,'#162b40']]),
    sprite([[0,'#ffffff'],[.17,'#c2eaff'],[.45,'#76b6d7'],[.78,'#2b648a'],[1,'#142a43']]),
    sprite([[0,'#ffffff'],[.2,'#edf9f1'],[.48,'#a5e3d6'],[.80,'#4a9e9e'],[1,'#183b4c']])
  ];
  const glowSprite=document.createElement('canvas');glowSprite.width=glowSprite.height=128;
  {const c=glowSprite.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(165,220,255,.45)');g.addColorStop(.23,'rgba(120,181,245,.2)');g.addColorStop(1,'rgba(83,158,231,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}
  let w=0,h=0,dpr=1,small=false,raf=0,last=0,current=0,target=0,px=0,py=0,tx=0,ty=0,artTarget="",drag=0,dragTarget=0,touch=null;
  const weights=Object.fromEntries(variantKeys.map(key=>[key,0]));
  const artOpacity=Object.fromEntries(variantKeys.map(key=>[key,0]));
  const artCache={};
  let spotTarget="";
  const desktopPointer=matchMedia('(hover:hover) and (pointer:fine)');
  // Rasterize the original illustrations once, before the interactive transition.
  // No CSS filter, layer promotion or SVG rasterization on hover.
  function cacheArt(img){
    const key=img.dataset.art;if(!key||!img.naturalWidth||artCache[key])return;
    const bitmap=document.createElement('canvas');bitmap.width=1024;bitmap.height=640;
    const c=bitmap.getContext('2d');
    if(!c)return;
    if('filter' in c)c.filter='brightness(1.42) contrast(1.08)';
    c.drawImage(img,0,0,bitmap.width,bitmap.height);artCache[key]=bitmap;
    if(spotTarget===key)schedule();
  }
  for(const img of document.querySelectorAll('.stage-art')){
    if(img.complete&&img.naturalWidth)cacheArt(img);
    else img.addEventListener('load',()=>cacheArt(img),{once:true});
    if(img.decode)img.decode().then(()=>cacheArt(img)).catch(()=>{});
  }
  let pointerTile=null,keyTile=null;
  function resize(){
    w=innerWidth;h=innerHeight;small=w<=600;dpr=Math.min(devicePixelRatio||1,small?1.35:1.65,Math.sqrt(2500000/Math.max(1,w*h)));
    dpr=Math.max(.8,dpr);
    canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
    if(skyCtx){
      sky.width=canvas.width;sky.height=canvas.height;
      skyCtx.setTransform(dpr,0,0,dpr,0,0);
      for(const p of stars){skyCtx.fillStyle='rgba(163,190,215,'+(.045+p[2]*.17)+')';skyCtx.beginPath();skyCtx.arc(p[0]*w,p[1]*h,.3+p[2]*.75,0,2*Math.PI);skyCtx.fill()}
    }
    measure();schedule();
  }
  function stageAtScroll(){
    const y=scrollY;
    if(stages.length<=1)return stages[0]??Number(document.body.dataset.stage??0);
    if(motion.matches){
      let stage=stages[0];for(let i=1;i<anchors.length;i++)if(y>=anchors[i])stage=stages[i];return stage;
    }
    for(let i=0;i<anchors.length-1;i++){
      if(y<anchors[i+1]){const t=(y-anchors[i])/Math.max(1,anchors[i+1]-anchors[i]);return lerp(stages[i],stages[i+1],clamp(t))}
    }
    return stages[stages.length-1];
  }
  function routeArt(){
    const art=document.body.dataset.art;return variantKeys.includes(art)?art:"";
  }
  const desktop=[{cx:.74,cy:.48,sx:.274,sy:.414,rot:.65,tilt:.19,light:1},{cx:.74,cy:.49,sx:.29,sy:.39,rot:-.75,tilt:.49,light:1},{cx:.77,cy:.49,sx:.242,sy:.385,rot:.76,tilt:.46,light:.92},{cx:.77,cy:.43,sx:.21,sy:.31,rot:1.1,tilt:.2,light:.68}];
  const mobile=[{cx:.69,cy:.48,sx:.48,sy:.32,rot:.75,tilt:.25,light:.83},{cx:.68,cy:.36,sx:.45,sy:.28,rot:-.67,tilt:.38,light:.95},{cx:.53,cy:.26,sx:.42,sy:.24,rot:.7,tilt:.5,light:.85},{cx:.56,cy:.24,sx:.37,sy:.245,rot:1.2,tilt:.19,light:.65}];
  function dimFor(form){return (small?mobile:desktop)[form]}
  const pal=[[29,56,86],[24,57,83],[35,48,81],[19,37,59]];
  const wash=pal.map(rgb=>{
    const image=document.createElement('canvas');image.width=image.height=384;
    const c=image.getContext('2d'),color=rgb.join(',');
    const g=c.createRadialGradient(192,192,0,192,192,192);
    g.addColorStop(0,'rgba('+color+',.9)');g.addColorStop(.43,'rgba('+color+',.48)');g.addColorStop(1,'rgba(8,11,16,0)');
    c.fillStyle=g;c.fillRect(0,0,384,384);return image;
  });
  const orbit=Array.from({length:101},(_,j)=>{const u=j/100*Math.PI*2;return [Math.cos(u),Math.sin(u)]});
  function draw() {
    if(!(w>0&&h>0))return;
    const st=clamp(current,0,3),a=Math.min(3,Math.floor(st)),b=Math.min(3,a+1),t=st-a;
    const d0=dimFor(a),d1=dimFor(b);
    const cx=lerp(d0.cx,d1.cx,t)*w+(motion.matches?0:px*7),cy=lerp(d0.cy,d1.cy,t)*h+(motion.matches?0:py*5);
    const scale=Math.min(w*lerp(d0.sx,d1.sx,t),h*lerp(d0.sy,d1.sy,t));
    const rot=lerp(d0.rot,d1.rot,t)+px*.44+drag,tilt=lerp(d0.tilt,d1.tilt,t)-py*.28;
    const intensity=lerp(d0.light,d1.light,t);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#080b10';ctx.fillRect(0,0,w,h);
    const fieldR=Math.max(scale*1.9,100);
    ctx.globalAlpha=1-t;ctx.drawImage(wash[a],cx-fieldR,cy-fieldR,fieldR*2,fieldR*2);
    if(t>.001&&a!==b){ctx.globalAlpha=t;ctx.drawImage(wash[b],cx-fieldR,cy-fieldR,fieldR*2,fieldR*2)}
    ctx.globalAlpha=1;
    if(skyCtx)ctx.drawImage(sky,0,0,w,h);
    const cos=Math.cos(rot),sin=Math.sin(rot),ct=Math.cos(tilt),sn=Math.sin(tilt);
    function project(x,y,z,out=scratch){
      const X=x*cos+z*sin;let Z=-x*sin+z*cos;const Y=y*ct-Z*sn;Z=y*sn+Z*ct;
      const f=3.6/(3.6-Z*.68);
      out.x=cx+X*scale*f;out.y=cy+Y*scale*f;out.z=Z;out.f=f;return out;
    }
    const workWeight=Math.max(0,1-Math.abs(st-2)),variantWeight=clamp(variantKeys.reduce((sum,key)=>sum+weights[key],0));
    for(let i=0;i<N;i++){
      const p=forms[a][i],q=forms[b][i];
      let x=lerp(p[0],q[0],t),y=lerp(p[1],q[1],t),z=lerp(p[2],q[2],t);
      if(variantWeight>.001){
        x*=1-variantWeight;y*=1-variantWeight;z*=1-variantWeight;
        for(const key of variantKeys){const v=variants[key][i],a=weights[key];x+=v[0]*a;y+=v[1]*a;z+=v[2]*a}
      }
      project(x,y,z,pos[i]);
    }
    // Soft orbit-lines sit behind the main graph and change with the scene.
    const ringVisibility=intensity*(1-.61*workWeight);
    for(let ring=0;ring<3;ring++){
      ctx.beginPath();for(let j=0;j<=100;j++){const [cu,su]=orbit[j],r=1.1+ring*.15;const p=project(cu*r,su*r*.17+(ring-1)*.31,su*r);if(j===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y)}
      ctx.strokeStyle='rgba(154,191,225,'+(.12-ring*.025)*ringVisibility+')';ctx.lineWidth=.7;ctx.stroke();
    }
    function edges(list,weight){
      if(weight<.018)return;
      for(const bucket of buckets)bucket.length=0;
      for(const edge of list){
        const p=pos[edge[0]],q=pos[edge[1]];
        const front=clamp(((p.z+q.z)*.5+1.25)/2.5);
        buckets[Math.min(5,Math.floor(front*6))].push(edge);
      }
      for(let i=0;i<buckets.length;i++){
        if(!buckets[i].length)continue;
        const front=(i+.5)/6;
        ctx.strokeStyle='rgba(159,207,240,'+((.075+front*.25)*weight*intensity)+')';ctx.lineWidth=.48+front*.75;
        ctx.beginPath();
        for(const edge of buckets[i]){const p=pos[edge[0]],q=pos[edge[1]];ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y)}
        ctx.stroke();
      }
    }
    edges(baseEdges[a],(1-t)*(1-variantWeight));if(b!==a)edges(baseEdges[b],t*(1-variantWeight));for(const key of variantKeys)if(weights[key]>.001)edges(alternateEdges[key],weights[key]);
    sorted.sort((p,q)=>p.z-q.z);
    // Render far-to-near; pre-rendered spheres add material and depth without per-node gradients.
    const unit=clamp(scale/235,.67,1.68);
    for(const p of sorted){
      const near=clamp((p.z+1.5)/3),rr=(p.kind===2?3.7:p.kind===1?2.35:1.63)*p.radius*p.f*unit;
      if(p.kind>0&&near>.43){const g=rr*(p.kind===2?6.4:3.5);ctx.globalAlpha=near*.66*intensity;ctx.drawImage(glowSprite,p.x-g,p.y-g,g*2,g*2)}
      ctx.globalAlpha=(.43+near*.57)*intensity;ctx.drawImage(sprites[p.kind],p.x-rr,p.y-rr,rr*2,rr*2);
    }
    ctx.globalAlpha=1;
    // Keep backdrop darkening and all artwork in the same compositing surface.
    const showArt=w>=1120&&desktopPointer.matches;
    const visibleArt=showArt?clamp(variantKeys.reduce((sum,key)=>sum+(artCache[key]?artOpacity[key]:0),0)):0;
    const ambient=.57*smooth(st/.85),shade=lerp(ambient,.94,visibleArt);
    if(shade>.001){ctx.fillStyle='#06090e';ctx.globalAlpha=shade;ctx.fillRect(0,0,w,h)}
    if(showArt&&visibleArt>.001){
      const aw=Math.min(w*.39,620),ah=aw*5/8,right=clamp(w*.013,6,36);
      for(const key of variantKeys){
        const alpha=artOpacity[key],image=artCache[key];if(!image||alpha<.004)continue;
        const ss=.95+.05*alpha;ctx.globalAlpha=alpha;
        ctx.drawImage(image,w-right-aw+(1-ss)*aw/2,(h-ah)/2+(1-ss)*ah/2,aw*ss,ah*ss);
      }
    }
    ctx.globalAlpha=1;
  }
  // Time is never clipped: a delayed callback advances according to actual elapsed time.
  // On idle, no raster work occurs until an input/resize; assets and context stay resident.
  function schedule(kind,event){
    if(kind)perf?.input(kind,event?.timeStamp);
    if(!raf){if(!last)last=performance.now();raf=requestAnimationFrame(frame)}
  }
  function frame(now){
    raf=0;const elapsed=Math.max(0,now-last),delta=Math.max(8,elapsed);last=now;
    perf?.begin(now,elapsed);
    if(elapsed>0){intervalSum+=elapsed;intervalCount++;maxGap=Math.max(maxGap,elapsed)}
    target=stageAtScroll();const calm=motion.matches;
    const k=calm?1:1-Math.exp(-delta/65),pointerK=calm?1:1-Math.exp(-delta/43),artK=calm?1:1-Math.exp(-delta/72);
    current=lerp(current,target,k);px=lerp(px,tx,pointerK);py=lerp(py,ty,pointerK);
    for(const key of variantKeys){weights[key]=lerp(weights[key],key===artTarget?1:0,artK);artOpacity[key]=lerp(artOpacity[key],key===spotTarget?1:0,artK)}
    drag=lerp(drag,dragTarget,pointerK);
    const before=performance.now();
    draw();syncNav();
    const cost=performance.now()-before;
    perf?.end(cost);
    frameCost+=cost;frameSamples++;
    if(frameSamples>=20){canvas.dataset.meanDrawMs=(frameCost/frameSamples).toFixed(2);if(intervalCount)canvas.dataset.meanFrameIntervalMs=(intervalSum/intervalCount).toFixed(2);canvas.dataset.maxFrameGapMs=maxGap.toFixed(2);frameCost=frameSamples=intervalSum=intervalCount=maxGap=0;}
    if(Math.abs(current-target)+Math.abs(px-tx)+Math.abs(py-ty)+variantKeys.reduce((sum,key)=>sum+Math.abs(weights[key]-(key===artTarget?1:0))+Math.abs(artOpacity[key]-(key===spotTarget?1:0)),0)+Math.abs(drag-dragTarget)>.002)schedule();else last=0;
  }
  const onScroll=e=>{schedule('scroll',e)};
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',resize,{passive:true});
  addEventListener('pointermove',e=>{if(motion.matches||e.pointerType==='touch')return;tx=(e.clientX-w/2)/Math.max(1,w/2);ty=(e.clientY-h/2)/Math.max(1,h/2);schedule('pointer',e)},{passive:true});
  document.addEventListener('pointerleave',e=>{tx=0;ty=0;schedule('pointer leave',e)});
  // Only horizontal motion modifies the art; native vertical scrolling remains intact.
  addEventListener('touchstart',e=>{if(motion.matches||e.touches.length!==1||e.target.closest('a,button'))return;const q=e.touches[0];touch={x:q.clientX,y:q.clientY,base:dragTarget}},{passive:true});
  addEventListener('touchmove',e=>{if(motion.matches||!touch||e.touches.length!==1)return;const q=e.touches[0],dx=q.clientX-touch.x,dy=q.clientY-touch.y;if(Math.abs(dx)>Math.abs(dy)*1.5&&Math.abs(dx)>8){dragTarget=touch.base+dx/Math.max(w,1)*2.2;schedule()}},{passive:true});
  addEventListener('touchend',()=>{touch=null;dragTarget=0;schedule()},{passive:true});
  addEventListener('touchcancel',()=>{touch=null;dragTarget=0;schedule()},{passive:true});
  function updateSpotlight(event){
    const tile=pointerTile?.isConnected?pointerTile:keyTile?.isConnected?keyTile:null;
    const key=tile?.dataset.art;
    document.querySelectorAll('.spotlight-selected').forEach(el=>{if(el!==tile)el.classList.remove('spotlight-selected')});
    if(tile&&variantKeys.includes(key)){
      tile.classList.add('spotlight-selected');document.body.dataset.spotlight=key;
    }else delete document.body.dataset.spotlight;
    spotTarget=tile&&variantKeys.includes(key)?key:'';
    artTarget=spotTarget||routeArt();
    schedule(spotTarget?'spotlight enter '+spotTarget:'spotlight exit',event);
  }
  const tileOf=el=>el?.closest?.('.work-tile[data-art]')||null;
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch')return;
    const tile=tileOf(e.target);if(tile&&tile!==pointerTile){pointerTile=tile;updateSpotlight(e)}
  });
  document.addEventListener('pointerout',e=>{
    if(e.pointerType==='touch')return;
    const tile=tileOf(e.target);if(tile&&tile===pointerTile&&!tile.contains(e.relatedTarget)){
      pointerTile=tileOf(e.relatedTarget);updateSpotlight(e)
    }
  });
  document.addEventListener('pointerleave',()=>{pointerTile=null;updateSpotlight()});
  document.addEventListener('focusin',e=>{
    const tile=tileOf(e.target);keyTile=tile?.matches(':focus-visible')?tile:null;updateSpotlight()
  });
  document.addEventListener('focusout',e=>{if(tileOf(e.target)===keyTile){keyTile=null;updateSpotlight()}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){pointerTile=keyTile=null;updateSpotlight()}});
  document.addEventListener('senyao:navigate',()=>{measure();active=-1;pointerTile=keyTile=null;updateSpotlight();if(motion.matches)current=stageAtScroll();schedule();syncNav()});
  motion.addEventListener('change',()=>{if(motion.matches){tx=ty=dragTarget=0;current=target=stageAtScroll()}schedule()});
  if('ResizeObserver'in window)new ResizeObserver(()=>{measure();schedule()}).observe(document.body);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){resize();schedule()}});
  measure();current=target=stageAtScroll();artTarget=routeArt();for(const key of variantKeys)weights[key]=key===artTarget?1:0;resize();syncNav();
})();
