(() => {
  const bar = document.createElement('section');
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  bar.className = 'cb-newsline';
  bar.hidden = true;
  bar.innerHTML = '<strong></strong><div class="cb-window"><div class="cb-scroll"></div></div><button type="button"></button>';
  bar.querySelector('strong').textContent = en ? 'Latest' : 'ताज़ा अपडेट';
  document.body.prepend(bar);
  const lane = bar.querySelector('.cb-scroll');
  const control = bar.querySelector('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  function applyPause() {
    bar.classList.toggle('paused',paused);
    control.textContent = paused ? '▶' : 'Ⅱ';
    control.setAttribute('aria-label',paused ? (en?'Play':'चलाएँ') : (en?'Pause':'रोकें'));
  }
  applyPause();
  control.onclick=()=>{paused=!paused;applyPause()};
  let last='',loading=false;
  async function refresh(){
    if (loading || document.hidden || lane.contains(document.activeElement)) return;
    loading=true;
    try{
      const response=await fetch('/updates.json',{cache:'no-cache'});
      if(!response.ok)return;
      const data=await response.json();
      if(!Array.isArray(data))return;
      const signature=JSON.stringify(data);
      if(signature===last || (last && paused))return;
      const group=document.createElement('div');
      for(const item of data){
        const link=document.createElement('a');
        if(!item.url?.startsWith('/category/') || new URL(item.url,location.href).origin!==location.origin)continue;
        link.href=item.url+(en?'?lang=en':'');
        link.textContent=(en?item.titleEn:item.titleHi)||item.title;
        if(link.textContent)group.append(link);
      }
      last=signature;
      bar.hidden=!group.childElementCount;
      const copy=group.cloneNode(true);
      copy.setAttribute('aria-hidden','true');
      copy.querySelectorAll('a').forEach(a=>a.tabIndex=-1);
      lane.replaceChildren(group,copy);
      lane.style.animationDuration=Math.max(10,group.scrollWidth/45)+'s';
    }catch{}finally{loading=false}
  }
  refresh();
  setInterval(refresh,60000);
  document.addEventListener('visibilitychange',refresh);
})();
