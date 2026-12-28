(()=>{
  const en=new URLSearchParams(location.search).get('lang')==='en';
  if(en){
    document.addEventListener('click',event=>{
      const a=event.target.closest('a[href]');
      if(!a||a.origin!==location.origin)return;
      if(/^\/(?:$|index\.html$|category\/|district\/|search$)/.test(a.pathname)){
        const u=new URL(a.href);
        if(!u.searchParams.has('lang')){u.searchParams.set('lang','en');a.href=u.href}
      }
    },true);
    const form=document.querySelector('.site-search');
    if(form)form.insertAdjacentHTML('beforeend','<input type="hidden" name="lang" value="en">');
  }
  const send=async data=>{
    const r=await fetch('/cb/event',{method:'POST',headers:{'Content-Type':'application/json','X-CB':'1'},body:JSON.stringify(data),keepalive:true});
    if(!r.ok)throw Error(en?'Could not save. Please try again.':'अभी सेव नहीं हुआ। फिर प्रयास करें।');
  };
  const observer=new IntersectionObserver(list=>{
    for(const {target,intersectionRatio} of list)if(intersectionRatio>=.5){
      observer.unobserve(target);
      send({kind:'impressions',key:target.dataset.campaign}).catch(()=>{});
    }
  },{threshold:.5});
  function scan(){
    document.querySelectorAll('[data-campaign]:not([data-bound])').forEach(n=>{
      n.dataset.bound='1';
      if(!n.dataset.campaign)return;
      observer.observe(n);
      n.querySelector('a')?.addEventListener('click',()=>send({kind:'clicks',key:n.dataset.campaign}).catch(()=>{}));
    });
  }
  scan(); new MutationObserver(scan).observe(document.body,{subtree:true,childList:true});
  const box=document.querySelector('#cb-feedback');
  if(!box)return;
  const key=box.dataset.key;
  const viewPayload=JSON.stringify({id:key,source:box.dataset.source});
  if(navigator.sendBeacon)navigator.sendBeacon('/api/news-analytics/view',new Blob([viewPayload],{type:'application/json'}));
  else fetch('/api/news-analytics/view',{method:'POST',headers:{'Content-Type':'application/json'},body:viewPayload,keepalive:true}).catch(()=>{});
  const msg=box.querySelector('[role=status]');
  const refresh=async()=>{
    const data=await (await fetch('/cb/comments/'+key,{cache:'no-store'})).json();
    box.querySelector('#cb-result').textContent=(en?'Yes ':'हाँ ')+data.yes+(en?'  •  No ':'  •  नहीं ')+data.no;
    box.querySelector('#cb-list').replaceChildren(...data.comments.map(c=>{const p=document.createElement('p');p.textContent=c;return p;}));
  };
  refresh().catch(()=>{});
  const buttons=box.querySelectorAll('[data-vote]');
  for(const b of buttons){
    b.disabled=!!localStorage.getItem('cbPoll'+key);
    b.onclick=async()=>{
      buttons.forEach(n=>n.disabled=true);
      try{await send({kind:'vote',key,answer:b.dataset.vote});localStorage.setItem('cbPoll'+key,'1');await refresh();}
      catch(e){msg.textContent=e.message;}
    };
  }
  box.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const input=box.querySelector('textarea');
    if(!input.value.trim())return;
    try{await send({kind:'comment',key,message:input.value});input.value='';msg.textContent=en?'Thank you! Your feedback will appear after review.':'धन्यवाद! समीक्षा के बाद आपकी राय दिखेगी।';}
    catch(err){msg.textContent=err.message;}
  };
})();

// Only load optional Google services after an explicit choice.
(async()=>{
  // Hide only Google inventory, never a local sponsor in the same placement.
  const sheet=document.createElement('style');
  sheet.textContent=`
    html:not(.cb-ad-consent) .managed-ad-code:has(ins[data-cb-unit]),
    .managed-ad-code:has(ins[data-ad-status="unfilled"]),
    html:not(.cb-ad-consent) :is(.ad-slot,.portal-side-ad,#sponsor):has(ins[data-cb-unit]):not(:has(img,video,iframe)),
    :is(.ad-slot,.portal-side-ad,#sponsor):has(ins[data-ad-status="unfilled"]):not(:has(img,video,ins:not([data-ad-status="unfilled"]))) {display:none!important}
  `;
  document.head.append(sheet);
  if(navigator.globalPrivacyControl||navigator.doNotTrack==='1')return;
  const {measurement}=await fetch('/cb/metrics.json').then(r=>r.json()).catch(()=>({}));
  const ga=/^G-[A-Z0-9]{6,15}$/.test(measurement||'');
  let analytics=false,ads=false;
  const autoClient=document.querySelector('meta[name="cb-auto-ads"]')?.content;
  function loadAds(client){
    if(ads||!/^ca-pub-\d{16}$/.test(client))return;
    ads=true;
    load('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+client);
  }
  const load=url=>{
    const tag=document.createElement('script');
    tag.async=true;tag.crossOrigin='anonymous';tag.src=url;document.head.append(tag);
  };
  const preference=key=>{try{return localStorage.getItem('cb-opt-'+key)}catch{return 'no'}};
  function start(){
    if(ga&&!analytics&&preference('analytics')==='yes'){
      analytics=true;
      window.dataLayer=window.dataLayer||[];
      function gtag(){window.dataLayer.push(arguments)}
      gtag('js',new Date());
      gtag('config',measurement,{allow_google_signals:false,allow_ad_personalization_signals:false});
      load('https://www.googletagmanager.com/gtag/js?id='+measurement);
    }
    document.documentElement.classList.toggle('cb-ad-consent',preference('ads')!=='no');
    if(preference('ads')==='no')return;
    if(document.getElementById('kb24-empty')&&!document.body.dataset.feedReady)return;
    loadAds(autoClient);
    for(const unit of document.querySelectorAll('ins[data-cb-unit]:not([data-started])')){
      const client=unit.dataset.adClient;
      if(!/^ca-pub-\d{16}$/.test(client)||!unit.offsetWidth)continue;
      loadAds(client);
      unit.dataset.started='1';unit.classList.add('adsbygoogle');
      (window.adsbygoogle=window.adsbygoogle||[]).push({});
    }
  }
  const en=document.documentElement.lang==='en';
  const panel=document.createElement('dialog');
  panel.style.cssText='margin:auto;padding:20px;border:0;border-radius:14px;width:min(90vw,380px);background:white;color:#17181a;font:16px/1.6 system-ui';
  panel.innerHTML=en
    ?'<form method="dialog"><strong>Cookie Options</strong><p>These services may share your browser and page information with Google. You can keep both turned off. <a href="/cookie-policy?lang=en">Read policy</a></p><label><input name="analytics" type="checkbox"> Google Analytics reader statistics</label><br><label><input name="ads" type="checkbox"> Google ads</label><p><button value="no">Keep both off</button> <button value="save">Save choices</button></p></form>'
    :'<form method="dialog"><strong>कुकी विकल्प</strong><p>इन सेवाओं से Google को ब्राउज़र और पेज की जानकारी मिल सकती है। आप दोनों बंद रख सकते हैं। <a href="/cookie-policy">नीति पढ़ें</a></p><label><input name="analytics" type="checkbox"> Google Analytics से पाठक आँकड़े</label><br><label><input name="ads" type="checkbox"> Google के विज्ञापन</label><p><button value="no">दोनों बंद रखें</button> <button value="save">चुनाव सहेजें</button></p></form>';
  const button=document.createElement('button');
  button.textContent=en?'Cookie Options':'कुकी विकल्प';
  const form=panel.querySelector('form');
  const keys=['analytics','ads'];
  const defaultOn={analytics:false,ads:true};
  const isOn=key=>defaultOn[key]?preference(key)!=='no':preference(key)==='yes';
  button.onclick=()=>{
    for(const key of keys)form.elements[key].checked=isOn(key);
    panel.showModal();
  };
  form.onsubmit=e=>{
    let reload=false;
    for(const key of keys){
      const choice=e.submitter?.value==='save'&&form.elements[key].checked?'yes':'no';
      if(isOn(key)&&choice==='no')reload=true;
      try{localStorage.setItem('cb-opt-'+key,choice)}catch{return}
    }
    if(reload)location.reload();else start();
  };
  function scan(){
    const units=document.querySelector('ins[data-cb-unit]');
    if(!ga&&!units&&!autoClient)return;
    if(!button.isConnected){
      document.body.append(panel);
      const footerBar=document.querySelector('.portal-footer, footer.links, .footer-bottom');
      const mobileLinks=footerBar?.classList.contains('links');
      button.style.cssText=!footerBar
        ?'display:block;margin:12px auto 85px;padding:6px 10px;background:#ffb000;color:#111;border:0;border-radius:6px'
        :mobileLinks
          ?'padding:4px 9px;background:#ffb000;color:#111;border:0;border-radius:6px;font-size:13px'
          :'flex:0 0 auto;padding:6px 10px;background:#ffb000;color:#111;border:0;border-radius:6px;font-size:13px';
      if(footerBar){
        if(!mobileLinks)footerBar.classList.add('has-cookie-btn');
        footerBar.append(button);
      } else document.body.append(button);
      form.elements.analytics.disabled=!ga;
    }
    start();
  }
  new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('resize',scan);
  scan();
})().catch(()=>{});

(()=>{
  const slot=document.querySelector('.mobile-sticky-ad.banner-loading');
  const image=slot?.querySelector('img');
  if(!image)return;
  const show=()=>{
    if(!image.naturalWidth){slot.remove();return}
    slot.classList.remove('banner-loading');
    const close=document.createElement('button');
    close.type='button';
    close.className='dismiss-banner';
    close.setAttribute('aria-label',document.documentElement.lang==='en'?'Close ad':'विज्ञापन बंद करें');
    close.textContent='×';
    close.onclick=()=>slot.remove();
    slot.append(close);
  };
  if(image.complete)show();
  else{
    image.addEventListener('load',show,{once:true});
    image.addEventListener('error',()=>slot.remove(),{once:true});
  }
})();

// Fullscreen zoom for in-body photos and graphics.
(()=>{
  let overlay=null;
  function close(){
    overlay?.remove();
    overlay=null;
    document.body.classList.remove('cb-lightbox-open');
  }
  function open(src,alt){
    close();
    overlay=document.createElement('div');
    overlay.className='cb-lightbox';
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    const img=document.createElement('img');
    img.src=src;img.alt=alt||'';
    const closeBtn=document.createElement('button');
    closeBtn.type='button';closeBtn.className='cb-lightbox-close';
    closeBtn.setAttribute('aria-label','बंद करें');closeBtn.textContent='×';
    overlay.append(img,closeBtn);
    overlay.addEventListener('click',e=>{if(e.target===overlay||e.target===closeBtn)close()});
    document.body.append(overlay);
    document.body.classList.add('cb-lightbox-open');
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[data-cb-zoom]');
    if(!link)return;
    const img=link.querySelector('img');
    if(!img)return;
    e.preventDefault();
    open(img.currentSrc||img.src,img.alt);
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
})();

// Copy-link share button.
(()=>{
  const isEnglish=document.documentElement.lang==='en';
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-copy-link]');
    if(!button)return;
    const url=button.dataset.copyLink;
    const original=button.textContent;
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);
      else{
        const input=document.createElement('textarea');
        input.value=url;input.style.position='fixed';input.style.opacity='0';
        document.body.append(input);input.select();document.execCommand('copy');input.remove();
      }
      button.textContent=isEnglish?'Copied!':'लिंक कॉपी हो गया';
      button.classList.add('is-copied');
    }catch{
      button.textContent=isEnglish?'Copy failed':'कॉपी नहीं हो पाया';
    }
    window.setTimeout(()=>{button.textContent=original;button.classList.remove('is-copied')},2500);
  });
})();

// A failed banner should never leave an empty frame over the news.
(()=>{
  function discard(img){
    if(!(img instanceof HTMLImageElement))return;
    const slot=img.closest('.ad-slot,.portal-side-ad,#sponsor');
    if(!slot)return;
    if(slot.querySelector('ins[data-cb-unit]'))(img.closest('.managed-ad-media')||img).remove();
    else {slot.replaceChildren();delete slot.dataset.filled}
  }
  document.addEventListener('error',e=>discard(e.target),true);
  document.querySelectorAll('.ad-slot img,.portal-side-ad img,#sponsor img').forEach(img=>{
    if(img.complete&&!img.naturalWidth)discard(img);
  });
})();
