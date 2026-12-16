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
  // Reuse the public ticker feed. Keep preferences on this device.
  const key='cb-headline-alerts-v1';
  const bell=document.createElement('button');
  bell.type='button';
  bell.id='cb-alerts';
  bell.style.cssText='display:inline-grid;place-items:center;min-width:32px;height:36px;border:0;border-radius:50%;position:relative;background:transparent;color:inherit;cursor:pointer';
  bell.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 6-2.5 6-2.5 8h17C20.5 15 18 15 18 9ZM10 20q2 3 4 0"/></svg><span style="position:absolute;top:5px;right:4px;width:9px;height:9px;background:#ffb500;border-radius:50%"></span>';
  (document.querySelector('.mast #find')||document.querySelector('.site-search'))?.before(bell);
  const dialog=document.createElement('dialog');
  dialog.style.cssText='margin:auto;padding:20px;border:none;border-radius:14px;max-width:min(360px,90vw);background:white;color:#061c44;box-shadow:0 8px 60px #00173555;line-height:1.55';
  dialog.innerHTML='<form method="dialog" style="display:block"><strong style="font-size:19px"></strong><p style="margin:10px 0 16px;font-size:15px"></p><button type="button" style="background:#ffc400;color:#061c44;font-weight:bold;padding:9px 14px;border:none;border-radius:7px;cursor:pointer"></button> <button style="padding:9px;border:none;background:transparent;color:#061c44;cursor:pointer"></button></form>';
  document.body.append(dialog);
  const alertBox=document.createElement('aside');
  alertBox.setAttribute('role','status');
  alertBox.style.cssText='position:fixed;z-index:99999;bottom:80px;left:50%;transform:translateX(-50%);width:min(430px,92vw);background:#061c44;border-left:5px solid #ffc400;padding:14px 40px 14px 16px;border-radius:10px;box-shadow:0 6px 30px #0003;font-size:15px;line-height:1.5';
  alertBox.innerHTML='<a style="color:white;display:block"></a><button style="position:absolute;right:0;top:0;padding:10px;color:white;background:none;border:none;font-size:20px;cursor:pointer">×</button>';
  alertBox.lastChild.onclick=()=>alertBox.remove();
  let latest='';
  function preference(){try{return localStorage.getItem(key)}catch{return null}}
  function sync(){
    const active=preference()!==null;
    bell.lastChild.hidden=!active;
    bell.title=en?'News alerts':'खबरों के अलर्ट';
    bell.setAttribute('aria-label',bell.title);
    bell.setAttribute('aria-pressed',String(active));
    if(!active)alertBox.remove();
  }
  function settings(){
    sync();
    const active=preference()!==null;
    dialog.querySelector('strong').textContent=bell.title;
    dialog.querySelector('p').textContent=en?'See new headlines on this device while viewing the homepage or when you return.':'इस डिवाइस पर होमपेज खुला रहने या दोबारा खोलने पर नई खबर का अलर्ट दिखेगा।';
    const [toggle,close]=dialog.querySelectorAll('button');
    close.textContent=en?'Close':'बंद करें';
    toggle.textContent=active?(en?'Unsubscribe':'अलर्ट बंद करें'):(en?'Subscribe':'सब्सक्राइब करें');
    toggle.onclick=()=>{
      try{
        if(active)localStorage.removeItem(key);
        else localStorage.setItem(key,latest);
      }catch{dialog.querySelector('p').textContent=en?'Storage unavailable':'ब्राउज़र में सेटिंग सेव नहीं हुई।';return}
      sync();
      dialog.close();
    };
    dialog.showModal();
  }
  bell.onclick=settings;
  document.addEventListener('click',event=>{if(event.target.closest('#footerNotifyBox .read-btn'))settings()});
  window.addEventListener('storage',sync);
  sync();
  function notify(link){
    if(!link)return;
    latest=link.pathname;
    const previous=preference();
    if(previous===null||previous===latest)return;
    try{localStorage.setItem(key,latest)}catch{return}
    if(!previous)return;
    alertBox.firstChild.href=link.href;
    alertBox.firstChild.textContent=(en?'New · ':'नई खबर · ')+link.textContent.slice(0,140);
    alertBox.lastChild.setAttribute('aria-label',en?'Dismiss':'हटाएँ');
    document.body.append(alertBox);
  }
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
      if(signature===last)return;
      const group=document.createElement('div');
      for(const item of data){
        const link=document.createElement('a');
        if(!item.url?.startsWith('/category/') || new URL(item.url,location.href).origin!==location.origin)continue;
        link.href=item.url+(en?'?lang=en':'');
        link.textContent=(en?item.titleEn:item.titleHi)||item.title;
        if(link.textContent)group.append(link);
      }
      notify(group.firstElementChild);
      if(last && paused)return;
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
