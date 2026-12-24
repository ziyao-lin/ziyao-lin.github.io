(() => {
  'use strict';
  // Fictional fixtures, generated independently of real infrastructure.
  const data = [
    [[23,34],[78,62],[46,53],[8,17]],
    [[65,72],[89,80],[31,42],[54,61]],
    [[10,12],[41,38],[72,84],[34,47]],
  ];
  function render(root, index) {
    const zh=root.dataset.lang==='zh';
    root.querySelectorAll('[data-node]').forEach(button=>{
      button.setAttribute('aria-pressed', String(Number(button.dataset.node)===index));
    });
    const list=root.querySelector('[data-device-list]');
    const values=data[index];
    list.replaceChildren(...values.map(([util,mem],i)=>{
      const item=document.createElement('div');item.className='demo-device';
      const title=document.createElement('h4');title.textContent='GPU '+String(i+1).padStart(2,'0');item.append(title);
      for (const [label,value,kind] of [[zh?'利用率':'Utilization',util,'util'],[zh?'显存占用':'Memory',mem,'mem']]){
        const row=document.createElement('div');row.className='demo-metric';
        const caption=document.createElement('div');caption.className='metric-caption';caption.textContent=label;
        const number=document.createElement('span');number.textContent=value+'%';caption.append(number);
        const bar=document.createElement('div');bar.className='metric-track';
        bar.setAttribute('role','meter');bar.setAttribute('aria-label',label);bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow',String(value));
        const fill=document.createElement('span');fill.className='metric-fill '+kind;fill.style.width=value+'%';bar.append(fill);
        row.append(caption,bar);item.append(row);
      }
      return item;
    }));
  }
  function init(){document.querySelectorAll('[data-gpu-demo]').forEach(root=>render(root,0));}
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-node]');
    if(!button)return;
    const root=button.closest('[data-gpu-demo]');if(!root)return;
    const index=Number(button.dataset.node);if(Number.isInteger(index)&&data[index])render(root,index);
  });
  document.addEventListener('senyao:navigate',init);init();
})();
