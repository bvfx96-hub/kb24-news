(()=>{
 const stylesheet=document.createElement('link');
 stylesheet.rel='stylesheet';stylesheet.href='/mobile.css?v=home70';
 const styled=new Promise(resolve=>stylesheet.addEventListener('load',resolve,{once:true}));
 document.head.append(stylesheet);
 const root=document.createElement('div');root.id='mobile';
 document.body.className='cb-mobile';
 const intro=document.querySelector('#cb-intro');
 document.body.replaceChildren(...(intro?[intro]:[]),root);
 const paths={
 search:'M18 18l4 4 M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 moon:'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
 home:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
 city:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 video:'M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3 M10 8l6 4-6 4Z',
 saved:'M5 4q0-2 2-2h10q2 0 2 2v18l-7-5-7 5Z',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
 share:'M12 15V2m-5 5 5-5 5 5M5 11H3v10h18V11h-2'
 };
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
 const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
 const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const english=new URLSearchParams(location.search).get('lang')==='en';
 document.documentElement.lang=english?'en':'hi';
 const tr=(hi,en)=>english?en:hi;
 const cities={bhilai:'भिलाई',raipur:'रायपुर',durg:'दुर्ग',bilaspur:'बिलासपुर',rajnandgaon:'राजनांदगांव',korba:'कोरबा',raigarh:'रायगढ़',jagdalpur:'जगदलपुर',ambikapur:'अंबिकापुर',kawardha:'कवर्धा',khairagarh:'खैरागढ़'};
 const labels={home:tr('होम','Home'),...Object.fromEntries(Object.entries(cities).map(([k,v])=>[k,tr(v,k[0].toUpperCase()+k.slice(1))])),india:tr('देश','India'),sports:tr('खेल','Sports'),technology:tr('टेक','Tech'),jobs:tr('नौकरी','Jobs'),education:tr('शिक्षा','Education'),city:tr('शहर','City'),video:tr('वीडियो','Videos'),saved:tr('सेव','Saved')};
 const tabs=['home','bhilai','raipur','india','sports','durg','technology','jobs','education'];
 const button=k=>'<button data-go="'+k+'">'+labels[k]+'</button>';
 root.innerHTML='<header class="mast"><a class="identity" href="/"><img src="/assets/Comment_Baaz_Premium.svg" alt=""><div class="word"><strong>Comment <b>बाज़</b></strong><small>'+tr('हर खबर पर आपकी राय','Your voice on every story')+'</small></div></a><div class="mast-lang">'+['hi','en'].map(lang=>'<a data-language="'+lang+'" class="'+(lang===(english?'en':'hi')?'active':'')+'" href="?lang='+lang+'">'+(lang==='hi'?'हिंदी':'English')+'</a>').join('')+'</div><button id="find" aria-label="खोजें">'+icon('search')+'</button><button id="mode" aria-label="थीम बदलें"></button></header><form hidden><input type="search" required maxlength="90" placeholder="'+tr('खबर खोजें','Search news')+'" aria-label="Search"></form><nav class="tabs">'+tabs.map(button).join('')+'</nav><main aria-live="polite"></main><footer class="links"><a href="/web-stories">Web Stories</a><a href="/about">'+tr('परिचय','About')+'</a><a href="/advertise">'+tr('विज्ञापन','Advertise')+'</a><a href="/contact">'+tr('संपर्क','Contact')+'</a><a href="/transparency">'+tr('AI नीति','AI policy')+'</a><a href="/privacy-policy">Privacy</a><a href="/editorial-policy">'+tr('संपादकीय नीति','Editorial policy')+'</a><a href="/correction-policy">'+tr('सुधार नीति','Corrections')+'</a><a href="/fact-check-policy">'+tr('तथ्य जाँच','Fact checks')+'</a><a href="/cookie-policy">'+tr('कुकी नीति','Cookie policy')+'</a><a href="https://www.commentbaaz.com/admin">Admin Login</a><a href="https://www.commentbaaz.com/admin?login=report">Reporter Login</a></footer><nav class="nav" lang="en" aria-label="Main">'+Object.entries({home:'Home',city:'City',video:'Videos',saved:'Saved'}).map(([key,name])=>'<button data-go="'+key+'">'+icon(key)+name+'</button>').join('')+'</nav>';
 root.querySelectorAll('.mast-lang a').forEach(link=>{
   function updateLink(){
     const dest=new URL(location.href);
     dest.searchParams.set('lang',link.dataset.language);
     link.href=dest.href;
   }
   updateLink();
   window.addEventListener('hashchange',updateLink);
   link.addEventListener('click',updateLink);
 });
 const $=q=>root.querySelector(q),main=$('main');
 let dismissed=false;
 function sponsorBar(markup){
  $('#cbSponsorBar')?.remove();
  root.classList.remove('with-sponsor');
  if(!markup||dismissed)return;
  const tmp=document.createElement('template');
  tmp.innerHTML=markup;
  const photo=tmp.content.querySelector('img');
  if(!photo)return;
  let src;
  try{src=new URL(photo.getAttribute('src'),location.origin)}catch{return}
  if((src.protocol!=='https:'&&src.origin!==location.origin)||src.hostname==='share.google')return;
  const bar=document.createElement('aside');
  bar.id='cbSponsorBar';bar.hidden=true;
  bar.innerHTML='<small></small><button aria-label="Close ad" type="button">×</button>';
  bar.firstChild.textContent=tr('विज्ञापन','Ad');
  const img=new Image();
  img.alt=photo.alt||bar.firstChild.textContent;
  const link=photo.closest('a')?.getAttribute('href');
  const box=document.createElement(/^https?:\/\//i.test(link)?'a':'span');
  if(box.tagName==='A'){box.href=link;box.rel='sponsored noopener noreferrer';box.target='_blank'}
  const id=tmp.content.querySelector('[data-campaign]')?.dataset.campaign;
  if(id)bar.dataset.campaign=id;
  box.append(img);
  bar.lastChild.onclick=()=>{dismissed=true;sponsorBar('')};
  bar.insertBefore(box,bar.lastChild);
  root.append(bar);
  img.onload=()=>{if(bar.isConnected){bar.style.bottom=$(".nav").offsetHeight+"px";bar.hidden=false;root.classList.add('with-sponsor')}};
  img.onerror=()=>bar.remove();
  img.src=src.href;
 }
 function theme(mode){
  document.body.dataset.mode=mode;
  $('#mode').innerHTML=icon(mode==='dark'?'moon':'sun');
  $('#mode').setAttribute('aria-pressed',String(mode==='dark'));
  document.querySelector('meta[name=theme-color]').content=mode==='dark'?'#17181a':'#ffffff';
 }
 theme(read('cb-mode',matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));
 $('#mode').onclick=()=>{theme(document.body.dataset.mode==='dark'?'light':'dark');write('cb-mode',document.body.dataset.mode)};
 $('#find').onclick=()=>{$('form').hidden=!$('form').hidden;if(!$('form').hidden)$('input').focus()};
 $('form').onsubmit=e=>{e.preventDefault();if($('input').value.trim())go('search',$('input').value.trim())};
 const get=async url=>{const r=await fetch(url,{signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(12000):undefined});if(!r.ok)throw Error();return r.json()};
 let saved=read('cb-books',[]),items=[],view,serial=0;
 const when=d=>{
  const mins=Math.max(0,Math.floor((Date.now()-Date.parse(d))/60000));
  if(!Number.isFinite(mins))return '';
  if(!mins)return tr('अभी','Now');
  const [n,unit]=mins>=1440?[Math.floor(mins/1440),'day']:mins>=60?[Math.floor(mins/60),'hour']:[mins,'minute'];
  return new Intl.RelativeTimeFormat(tr('hi','en'),{numeric:'auto'}).format(-n,unit);
 };
 const local=u=>typeof u==='string'&&/^\/[a-z0-9_-]+\//i.test(u)&&!u.includes('\\');
 const url=a=>esc(a.articleUrl)+(english?'?lang=en':'');
 const image=a=>/^(https?:\/\/|\/|data:image\/)/i.test(a.image||'')?a.image:'/assets/Comment_Baaz_Premium.svg';
 // Limit concurrent thumbnails and retry transient failures before showing the logo.
 const fallback='/assets/Comment_Baaz_Premium.svg';
 const photoOrigin=document.querySelector('meta[name="kb24-api"]')?.content||location.origin;
 const uploadPath=/^\/api\/uploads\/[a-f0-9]{24}$/i;
 const pendingPhotos=new Set();
 const photoObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting)pendingPhotos.add(target);
   else pendingPhotos.delete(target);
  }
  pumpPhotos();
 },{rootMargin:'550px 120px'}):null;
 const activePhotos=new Set();
 function pumpPhotos(){
  for(const img of pendingPhotos){
   if(activePhotos.size>=4)break;
   pendingPhotos.delete(img);
   if(!img.isConnected||!img.dataset.photo)continue;
   photoObserver?.unobserve(img);
   activePhotos.add(img);
   const finish=()=>{
    img.removeEventListener('error',finish);
    img.removeEventListener('load',finish);
    activePhotos.delete(img);
    pumpPhotos();
   };
   img.addEventListener('error',finish);
   img.addEventListener('load',finish);
   img.src=img.dataset.photo;
  }
 }
 function watchPhotos(){
  photoObserver?.disconnect();
  pendingPhotos.clear();
  for(const img of root.querySelectorAll('img[data-photo]')){
   const src=URL.canParse?.(img.dataset.photo,location.href)?new URL(img.dataset.photo,location.href):null;
   if(src&&uploadPath.test(src.pathname)&&['www.commentbaaz.com','commentbaaz.com',location.hostname].includes(src.hostname)){
    img.dataset.photo=photoOrigin+src.pathname+src.search;
   }
   if(img.fetchPriority==='high'||!photoObserver)pendingPhotos.add(img);
   else photoObserver.observe(img);
  }
  pumpPhotos();
 }
 root.addEventListener('error',e=>{
  const img=e.target;
  if(img.tagName!=='IMG'||img.src.endsWith(fallback))return;
  const attempt=Number(img.dataset.retry||0);
  const u=new URL(img.src,location.href);
  if(/^\/api\/uploads\/[a-f0-9]{24}$/i.test(u.pathname)&&attempt<2){
   img.dataset.retry=String(attempt+1);
   u.searchParams.set('retry',String(attempt+1));
   img.dataset.photo=u.origin!==location.origin && u.origin===photoOrigin
    ? location.origin+u.pathname+u.search : u.href;
   setTimeout(()=>{
    if(!img.isConnected)return;
    if(photoObserver)photoObserver.observe(img);
    else {pendingPhotos.add(img);pumpPhotos()}
   },attempt?6500:2200);
  }else img.src=fallback;
 },true);
 const isSaved=a=>saved.some(b=>b.articleUrl===a.articleUrl);
 function card(a,i,hero){
  const title=esc(a.title),place=esc(labels[a.districtSlug]||a.district||a.city||a.category);
  const photo='<a href="'+url(a)+'"><img decoding="async" class="photo" '+(hero&&i===0?'fetchpriority="high"':'loading="eager"')+' data-photo="'+esc(window.cbPhoto?.(image(a),hero?960:480)||image(a))+'" alt="'+title+'"></a>';
  const detail='<div class="details">'+icon(hero?'clock':'city')+(hero?'':place)+'<time>'+when(a.publishedAt||a.createdAt)+'</time><button aria-label="सेव करें" data-save="'+i+'" aria-pressed="'+isSaved(a)+'">'+icon('saved')+'</button>'+(hero?'<button aria-label="शेयर करें" data-share="'+i+'">'+icon('share')+'</button>':'')+'</div>';
  const cta=hero?'<a class="hero-cta" href="'+url(a)+'">'+tr('पूरी खबर पढ़ें','Read full story')+' ›</a>':'';
  return hero?'<article>'+photo+'<div class="byline">'+place+(a.breaking?'<span>● '+tr('ब्रेकिंग','Breaking')+'</span>':'')+'</div><h1><a href="'+url(a)+'">'+title+'</a></h1>'+detail+cta+'</article>':'<article class="row"><div><a href="'+url(a)+'"><strong>'+title+'</strong></a>'+detail+'</div>'+photo+'</article>';
 }
 let heroTimer=null,heroPause=null;
 function setupHeroCarousel(heroCount){
  clearInterval(heroTimer);clearTimeout(heroPause);heroTimer=null;
  const track=$('.hero-track');
  if(!track||heroCount<2)return;
  const dots=[...root.querySelectorAll('.hero-dots button')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const current=()=>Math.round(track.scrollLeft/track.clientWidth);
  const go=i=>track.scrollTo({left:track.clientWidth*i,behavior:'smooth'});
  const sync=()=>{const i=current();dots.forEach((d,j)=>j===i?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'))};
  const next=()=>go((current()+1)%heroCount);
  const resume=()=>{clearInterval(heroTimer);if(!reduced)heroTimer=setInterval(next,5000)};
  const pause=()=>{clearInterval(heroTimer);heroTimer=null;clearTimeout(heroPause);heroPause=setTimeout(resume,9000)};
  dots.forEach((d,i)=>d.onclick=()=>{go(i);pause()});
  track.addEventListener('scroll',sync,{passive:true});
  track.addEventListener('pointerdown',pause,{passive:true});
  resume();
 }
 function route(){
  const [k,q]=location.hash.slice(1).split('/');
  let query='';try{query=decodeURIComponent(q||'')}catch{}
  return render(Object.hasOwn(labels,k)||k==='search'?k:'home',query);
 }
 function go(k,q=''){const next='#'+k+(q?'/'+encodeURIComponent(q):'');if(location.hash===next)route();else location.hash=next}
 async function render(k,q){
  view=k;const id=++serial;
  clearInterval(heroTimer);clearTimeout(heroPause);heroTimer=null;
  sponsorBar("");
  root.querySelectorAll('[data-go]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.go===k||(b.dataset.go==='city'&&!!cities[k]))));
  $('.tabs [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  $('form').hidden=k!=='search';
  if(k==='search')$('input').value=q;
  window.scrollTo(0,0);
  if(k==='city'){main.innerHTML='<h2>'+tr('शहर चुनें','Select city')+'</h2><div class="cities">'+Object.keys(cities).map(button).join('')+'</div>';return}
  main.innerHTML='<p class="note">'+tr('लोड हो रहा है…','Loading…')+'</p>';
  try{
   const settings=(k==='home'||k==='video')?get('/api/site-settings?device=mobile').catch(()=>({})):Promise.resolve({});
   const filter=cities[k]?'&city='+k:k==='india'||k==='search'?'&q='+encodeURIComponent(k==='india'?'भारत':q):k==='home'?'&recent=1':'&categorySlug='+k;
   const first=k==='home'?window.cbFirstFeed:null;
   if(first)window.cbFirstFeed=null;
   let raw=k==='saved'?saved:k==='video'?[]:(await first)||await get('/api/news?status=published&limit=50'+filter);
   let sectionHeading='';
   if(!raw.length && (cities[k] || ['india','sports','technology','jobs','education'].includes(k))){
     const recent=await get('/api/news?status=published&limit=60&recent=1');
     if(id!==serial)return;
     const selected=editorial.section(recent,k);
     raw=selected.articles;
     if(selected.mode==='related')sectionHeading=tr('संबंधित खबरें','Related stories');
     if(selected.mode==='latest')sectionHeading=tr('यहाँ अभी कोई खबर नहीं है। अन्य सेक्शन की ताज़ा खबरें','No matches yet. Latest from other sections');
   }
   const config=k==='video'?await settings:{};
   if(id!==serial)return;
   if(k==='video'){
    const movies=(config.videos||[]).filter(v=>/^https?:\/\//i.test(v.url)).map(v=>'<a class="movie" href="'+esc(v.url)+'">'+(v.thumbnail?'<img loading="lazy" decoding="async" src="'+esc(v.thumbnail)+'" alt="">':'')+esc(v.title)+'</a>').join('');main.innerHTML=movies+'<a class="movie" href="/web-stories">Web Stories →</a>';return;
   }
   if(k!=='saved')raw=editorial.uniqueStories(raw.filter(n=>!(Date.parse(n.publishedAt)>Date.now())));
   items=raw.filter(a=>local(a.articleUrl)).map(a=>({...a,title:(english?([a.titleEn,a.title].find(v=>v&&!/[ऀ-ॿ]/.test(v))||"English translation pending"):(a.titleHi||a.title))}));
   if(!items.length){main.innerHTML='<p class="note">'+(k==='saved'?tr('बुकमार्क दबाकर खबर यहाँ सेव करें।','Bookmark a story to save it here.'):tr('अभी कोई खबर नहीं मिली।','No stories found.'))+'</p>';return}
   const lead=k==='home';
   const staleAt=lead?items.findIndex(a=>Date.now()-Date.parse(a.publishedAt||a.createdAt)>=6*3600000):0;
   const heroCount=lead?(Math.min(staleAt<0?items.length:staleAt,12)||1):0;
   const heroMarkup=lead?'<div class="hero-carousel"><div class="hero-track">'+items.slice(0,heroCount).map((a,i)=>card(a,i,true)).join('')+'</div>'+(heroCount>1?'<div class="hero-dots">'+Array.from({length:heroCount},(_,i)=>'<button aria-label="स्लाइड '+(i+1)+'" data-slide="'+i+'"'+(i?'':' aria-current="true"')+'></button>').join('')+'</div>':'')+'</div><div id="sponsor"></div>':'';
   const highlights=lead && typeof window.newsHighlights==='function'
     ? window.newsHighlights(items.map(a=>({...a,image:a.image?(window.cbPhoto?.(image(a),480)||image(a)):''})),english)
     : '';
   main.innerHTML=heroMarkup+highlights+
    (items.length>heroCount?'<h2>'+esc(lead?tr('ताज़ा खबरें','Latest news'):labels[k]||q)+'</h2>':'')+
    (sectionHeading?'<p class="note">'+esc(sectionHeading)+'</p>':'')+
    items.slice(heroCount).map((a,i)=>card(a,i+heroCount,false)).join('');
   watchPhotos();
   if(lead)settings.then(cfg=>{
     if(id!==serial)return;
     sponsorBar(cfg.ads?.["mobile-sticky"]);
     const ad=cfg.ads?.homepage||cfg.ads?.header;
     if(ad?.trim() && $('#sponsor'))$('#sponsor').innerHTML=ad;
   });
   if(lead) setupHeroCarousel(heroCount);
  }catch{if(id===serial)main.innerHTML='<p class="note">'+tr('अभी खबरें लोड नहीं हो पाईं।','News is temporarily unavailable.')+' <button id="retry">'+tr('फिर कोशिश करें','Try again')+'</button></p>'}
 }
 root.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.go)go(b.dataset.go);
  if(b.id==='retry')route();
  if(b.hasAttribute('data-save')){
   const a=items[+b.dataset.save],{articleUrl,title,titleHi,titleEn,city,districtSlug,publishedAt,category}=a;
   saved=isSaved(a)?saved.filter(x=>x.articleUrl!==articleUrl):[{articleUrl,title,titleHi,titleEn,city,districtSlug,publishedAt,category,image:a.image?.length<3000?a.image:''},...saved].slice(0,100);
   if(!write('cb-books',saved))alert('सिर्फ इस सत्र में सेव हुआ।');
   b.setAttribute('aria-pressed',String(isSaved(a)));if(view==='saved')route();
  }
  if(b.hasAttribute('data-share')){
   const {title,articleUrl}=items[+b.dataset.share],link=new URL(articleUrl,location.origin).href;
   if(navigator.share){try{await navigator.share({title,url:link})}catch{}}
   else window.open('https://wa.me/?text='+encodeURIComponent(title+' '+link),'_blank','noopener');
  }
 };
 window.addEventListener('hashchange',route);route().finally(()=>window.cbReady(styled));
})();