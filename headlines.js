(() => {
  const bar = document.createElement('section');
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  bar.className = 'cb-newsline';
  bar.hidden = true;
  bar.innerHTML = '<strong></strong><div class="cb-window"><div class="cb-scroll"></div></div><button type="button"></button>';
  bar.querySelector('strong').textContent = en ? 'Latest' : 'ताज़ा खबर';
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
  bell.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 6-2.5 6-2.5 8h17C20.5 15 18 15 18 9ZM10 20q2 3 4 0"/></svg><span style="position:absolute;top:5px;right:4px;width:9px;height:9px;background:#ffc414;border-radius:50%"></span>';
  const caption=document.createElement('span');
  const indicator=bell.lastElementChild;
  bell.append(caption);
  bell.setAttribute('aria-haspopup','dialog');
  bell.style.cssText='display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px;min-height:34px;position:relative;border:0;border-radius:8px;background:#08215b;color:white;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer';
  const tabs=document.querySelector('#mobile .tabs');
  if(tabs){
    const actions=document.createElement('div');
    actions.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:5px;margin:6px 0';
    const ad=document.createElement('a');
    ad.href='/advertise?lang='+(en?'en':'hi');
    ad.textContent=en?'Advertise ›':'विज्ञापन दें ›';
    ad.style.cssText='display:inline-flex;align-items:center;padding:0 12px;min-height:34px;border-radius:8px;background:#ffc414;color:#08215b;font-weight:700;font-size:13px';
    actions.append(bell,ad);
    tabs.after(actions);
  }else{
    document.querySelector('.site-search')?.after(bell);
  }
  const dialog=document.createElement('dialog');
  dialog.style.cssText='margin:auto;padding:20px;border:none;border-radius:14px;max-width:min(360px,90vw);background:white;color:#06205f;box-shadow:0 8px 60px #00173555;line-height:1.55';
  dialog.innerHTML='<form method="dialog" style="display:block"><strong style="font-size:19px"></strong><p style="margin:10px 0 16px;font-size:15px"></p><button type="button" style="background:#ffc414;color:#06205f;font-weight:bold;padding:9px 14px;border:none;border-radius:7px;cursor:pointer"></button> <button style="padding:9px;border:none;background:transparent;color:#06205f;cursor:pointer"></button></form>';
  document.body.append(dialog);
  const alertBox=document.createElement('aside');
  alertBox.setAttribute('role','status');
  alertBox.style.cssText='position:fixed;z-index:99999;bottom:80px;left:50%;transform:translateX(-50%);width:min(430px,92vw);background:#06205f;border-left:5px solid #ffc414;padding:14px 40px 14px 16px;border-radius:10px;box-shadow:0 6px 30px #0003;font-size:15px;line-height:1.5';
  alertBox.innerHTML='<a style="color:white;display:block"></a><button style="position:absolute;right:0;top:0;padding:10px;color:white;background:none;border:none;font-size:20px;cursor:pointer">×</button>';
  alertBox.lastChild.onclick=()=>alertBox.remove();
  let latest='';
  function preference(){try{return localStorage.getItem(key)}catch{return null}}
  function sync(){
    const active=preference()!==null;
    indicator.hidden=!active;
    caption.textContent=active?(en?'My alerts':'मेरे अलर्ट'):(en?'Subscribe':'सब्सक्राइब करें');
    bell.title=en?'News alerts':'खबरों के अलर्ट';
    bell.setAttribute('aria-label',caption.textContent+' · '+bell.title);
    dialog.setAttribute('aria-label',bell.title);
    bell.setAttribute('aria-pressed',String(active));
    if(!active)alertBox.remove();
  }
  function settings(){
    sync();
    const active=preference()!==null;
    dialog.querySelector('strong').textContent=en?'Get the latest news':'ताज़ा खबरों के अलर्ट पाएँ';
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
  const pushButton=document.createElement('button');
  pushButton.type='button';
  pushButton.style.cssText='display:block;margin-top:14px;background:#06205f;border:none;color:white;border-radius:7px;padding:10px;cursor:pointer';
  const note=document.createElement('p');
  note.setAttribute('role','status');
  note.style.cssText='font-size:13px;margin-top:8px';
  dialog.append(pushButton,note);
  const supported='serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const endpoint=(document.querySelector('meta[name="kb24-api"]')?.content || '')+'/api/push/subscribe';
  async function post(action,subscription,publicKey){
    const r=await fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({action,subscription,publicKey,language:en?'en':'hi'})});
    if(!r.ok)throw Error();
    return r.json();
  }
  let current, busy=false;
  function label(){
    pushButton.textContent=current?(en?'Turn off push':'पुश बंद करें'):(en?'Enable push notifications':'पुश नोटिफिकेशन चालू करें');
    pushButton.disabled=busy;
    note.textContent=current?(en?'Push is on for this browser.':'इस ब्राउज़र में पुश चालू है।'):(en?'Get published news even when the tab is closed. Your browser subscription is saved on our server.':'टैब बंद होने पर भी प्रकाशित खबरों की सूचना पाएँ। ब्राउज़र की सदस्यता सर्वर पर सेव होगी।');
  }
  async function checkPush(){
    if(busy)return;
    if(!supported){
      pushButton.style.display='none';
      note.textContent=en?'Push unavailable. On iPhone open from Home Screen.':'पुश उपलब्ध नहीं है। iPhone पर होम स्क्रीन से साइट खोलें।';
      return;
    }
    pushButton.disabled=true;
    try{
      const reg=await navigator.serviceWorker.getRegistration('/');
      current=await reg?.pushManager.getSubscription();
      label();
    }catch{pushButton.disabled=true;note.textContent=en?'Push unavailable':'पुश उपलब्ध नहीं है।'}
  }
  bell.addEventListener('click',checkPush);
  document.addEventListener('click',e=>{if(e.target.closest('#footerNotifyBox .read-btn'))checkPush()});
  pushButton.onclick=async()=>{
    if(busy)return;
    busy=true;
    pushButton.disabled=true;
    note.textContent=en?'Connecting…':'कनेक्ट हो रहा है…';
    try{
      if(current){
        await post('remove',current);
        await current.unsubscribe();
        current=null;
      }else{
        if(await Notification.requestPermission()!=='granted')throw Error();
        const {publicKey}=await post('key');
        if(!publicKey)throw Error();
        await navigator.serviceWorker.register('/push-worker.js');
        const reg=await navigator.serviceWorker.ready;
        const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
        try{
          if(!(await post('add',sub,publicKey)).active)throw Error();
          current=sub;
        }catch(e){await sub.unsubscribe();throw e}
      }
      busy=false;
      label();
    }catch{
      busy=false;
      pushButton.disabled=false;
      note.textContent=Notification.permission==='denied'?(en?'Allow notifications in browser settings.':'ब्राउज़र सेटिंग में नोटिफिकेशन की अनुमति दें।'):(en?'Could not save. Try again.':'सेटिंग सेव नहीं हुई। दोबारा कोशिश करें।');
    }
  };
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
  const mobile=document.body.classList.contains('cb-mobile');
  const topics={sports:'खेल',crime:'अपराध',politics:'राजनीति',breaking:'ब्रेकिंग',health:'स्वास्थ्य',education:'शिक्षा',business:'कारोबार',entertainment:'मनोरंजन',technology:'टेक',india:'देश',world:'दुनिया',jobs:'नौकरी',local:'स्थानीय',astrology:'ज्योतिष'};
  function topic(row){
    return String(row.category||row.url?.split('/')[2]||'local').trim().toLowerCase();
  }
  function freshHeadlines(rows,now){
    const groups=new Map(),seen=new Set(),mixed=[];
    for(const row of [...rows].sort((a,b)=>b.publishedMs-a.publishedMs)){
      const age=now-row.publishedMs;
      if(!row.publishedMs||age<0||age>=6*3600000||seen.has(row.url))continue;
      seen.add(row.url);
      const key=topic(row);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(row);
    }
    // Keep each topic newest-first and take one per topic on each pass.
    while(groups.size){
      for(const [key,items] of groups){
        mixed.push(items.shift());
        if(!items.length)groups.delete(key);
      }
    }
    return mixed;
  }
  let last='',loading=false,cache=[],offset=0;
  async function refresh(){
    if (loading || document.hidden || lane.contains(document.activeElement)) return;
    loading=true;
    try{
      try{
        const response=await fetch(mobile?'/updates.json?mix=1':'/updates.json',{cache:'no-cache'});
        if(response.ok){
          const rows=await response.json();
          if(Array.isArray(rows)){
            cache=rows;
            const serverTime=Date.parse(response.headers.get('date'));
            if(Number.isFinite(serverTime))offset=serverTime-Date.now();
          }
        }
      }catch{/* Recheck expiry even when the connection drops. */}
      const data=mobile?freshHeadlines(cache,Date.now()+offset):cache;
      const signature=JSON.stringify(data);
      if(signature===last)return;
      const group=document.createElement('div');
      for(const item of data){
        const link=document.createElement('a');
        if(!item.url?.startsWith('/category/') || new URL(item.url,location.href).origin!==location.origin)continue;
        link.href=item.url+(en?'?lang=en':'');
        link.textContent=(en?([item.titleEn,item.title].find(v=>v&&!/[ऀ-ॿ]/.test(v))||"English translation pending"):(item.titleHi||item.title));
        if(!link.textContent)continue;
        if(mobile){
          const key=topic(item),label=document.createElement('span');
          label.textContent=(!en&&topics[key])||key.replace(/-/g,' ').replace(/^./,c=>c.toUpperCase());
          label.style.cssText='color:#ffcf42;margin-right:7px;font-weight:800';
          link.prepend(label);
        }
        group.append(link);
      }
      notify(group.firstElementChild);
      if(last && paused && !mobile)return;
      last=signature;
      bar.hidden=!group.childElementCount;
      const copy=group.cloneNode(true);
      copy.setAttribute('aria-hidden','true');
      copy.querySelectorAll('a').forEach(a=>a.tabIndex=-1);
      lane.replaceChildren(group,copy);
      lane.style.animationDuration=Math.max(10,group.scrollWidth/(mobile?38:45))+'s';
    }catch{}finally{loading=false}
  }
  refresh();
  setInterval(refresh,60000);
  document.addEventListener('visibilitychange',refresh);
})();
