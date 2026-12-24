/* Owner-only local diagnostics. Nothing is sent to any server. */
(() => {
  'use strict';
  if(new URLSearchParams(location.search).get('perf')!=='1')return;
  const events=[],frames=[],longTasks=[],longAnimationFrames=[];let pending=[],lastByKind={},drawStart=0;
  const round=n=>Math.round(n*10)/10;
  const cap=(a,max)=>{if(a.length>max)a.splice(0,a.length-max)};
  const stats=a=>{const z=a.slice().sort((a,b)=>a-b);return z.length?{count:z.length,p50:round(z[Math.floor((z.length-1)*.5)]),p99:round(z[Math.max(0,Math.ceil(z.length*.99)-1)]),max:round(z[z.length-1]),over50:z.filter(v=>v>50).length}:null};
  window.__portalPerf={
    input(kind,stamp){
      const now=performance.now(),burst=kind==='pointer'||kind==='scroll';
      if(burst&&now-(lastByKind[kind]||-Infinity)<180)return;
      lastByKind[kind]=now;
      // Event timestamps can precede delivery when the main thread is blocked.
      const start=Number.isFinite(stamp)&&stamp>0&&stamp<=now?stamp:now;
      const item={kind,t:round(now),inputQueue:round(now-start),firstCallback:null,drawMs:null,_start:start};
      events.push(item);pending.push(item);cap(events,100);cap(pending,100);
    },
    begin(now,gap){
      drawStart=performance.now();
      for(const e of pending)e.firstCallback=round(drawStart-e._start);
      frames.push({t:round(drawStart),gap:round(gap),drawMs:0});cap(frames,700);
    },
    end(ms){
      const f=frames[frames.length-1];if(f)f.drawMs=round(ms);
      for(const e of pending){e.drawMs=round(ms);delete e._start}
      pending=[];
    }
  };
  try{new PerformanceObserver(list=>{for(const t of list.getEntries())longTasks.push({t:round(t.startTime),duration:round(t.duration)});cap(longTasks,80)}).observe({type:'longtask',buffered:true})}catch{}
  try{new PerformanceObserver(list=>{for(const t of list.getEntries())longAnimationFrames.push({t:round(t.startTime),duration:round(t.duration),blocking:round(t.blockingDuration||0),renderStart:round(t.renderStart||0),styleAndLayoutStart:round(t.styleAndLayoutStart||0)});cap(longAnimationFrames,80)}).observe({type:'long-animation-frame',buffered:true})}catch{}
  const panel=document.createElement('aside');panel.id='perf-diagnostics';panel.setAttribute('aria-label','Local performance diagnostics');
  panel.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><strong>Graph V3.1 · Local diagnostics</strong><button type="button" data-copy>复制报告</button><button type="button" data-clear>清空</button><button type="button" data-close>关闭</button></div><p style="font-size:12px;margin:7px 0">移动、滚动及反复悬停；只记录本机帧间隔与响应耗时，不上传。</p><pre style="white-space:pre-wrap;margin:0;max-height:160px;overflow:auto;font:12px/1.4 monospace"></pre>';
  Object.assign(panel.style,{position:'fixed',bottom:'12px',right:'12px',zIndex:'10000',background:'#101820',color:'#eff3f8',width:'min(480px,calc(100% - 24px))',padding:'12px',border:'1px solid #64809a',borderRadius:'8px',boxShadow:'0 8px 30px #0008',font:'13px/1.4 system-ui'});
  for(const b of panel.querySelectorAll('button'))Object.assign(b.style,{font:'12px system-ui',border:'1px solid #526b80',borderRadius:'4px',padding:'5px',background:'#233447',color:'#eff3f8',cursor:'pointer'});
  document.body.append(panel);
  const pre=panel.querySelector('pre'),copy=panel.querySelector('[data-copy]');
  function report(){return {version:'V3.1',viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,visibility:document.visibilityState,callbackLatencyMs:stats(events.filter(e=>e.firstCallback!==null).map(e=>e.firstCallback)),frameGapMs:stats(frames.map(f=>f.gap)),drawSubmitMs:stats(frames.map(f=>f.drawMs)),events:events.map(({_start,...e})=>e),frames,longTasks,longAnimationFrames}}
  function update(){let r=report();pre.textContent=JSON.stringify({callbackLatencyMs:r.callbackLatencyMs,frameGapMs:r.frameGapMs,drawSubmitMs:r.drawSubmitMs,last:r.events.at(-1),longTaskCount:r.longTasks.length,longAnimationFrameCount:r.longAnimationFrames.length},null,1)}
  const timer=setInterval(update,500);update();
  panel.querySelector('[data-clear]').onclick=()=>{events.length=frames.length=longTasks.length=longAnimationFrames.length=0;pending=[];lastByKind={};update()};
  panel.querySelector('[data-close]').onclick=()=>{clearInterval(timer);window.__portalPerf.input=window.__portalPerf.begin=window.__portalPerf.end=()=>{};delete window.__portalPerf;panel.remove()};
  copy.onclick=async()=>{const value=JSON.stringify(report(),null,2);try{await navigator.clipboard.writeText(value);copy.textContent='已复制';setTimeout(()=>copy.textContent='复制报告',1200)}catch{pre.textContent=value;const r=document.createRange();r.selectNodeContents(pre);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);copy.textContent='请手动复制'}};
})();
