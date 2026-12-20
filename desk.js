function panelHeader(d,title){
  const bar=document.createElement('header');
  bar.className='panel-bar';
  const close=d.querySelector(':scope>button:first-child')||document.createElement('button');
  const heading=d.querySelector('h2,b')||document.createElement('h2');
  if(title)heading.textContent=title;
  d.setAttribute('aria-label',heading.textContent);
  close.type='button';close.textContent='×';close.setAttribute('aria-label','बंद करें');
  close.onclick=()=>d.close();
  bar.append(heading,close);d.prepend(bar);
  return bar;
}
function panelAsk(message,notice=false){
  return new Promise(resolve=>{
    const d=document.createElement('dialog');
    d.className='cb-modal panel-ask';
    panelHeader(d,notice?'सूचना':'पुष्टि करें');
    const p=document.createElement('p');p.textContent=message;d.append(p);
    const cancel=document.createElement('button');cancel.textContent=notice?'ठीक है':'रद्द करें';
    cancel.autofocus=true;cancel.onclick=()=>d.close();d.append(cancel);
    if(!notice){
      const ok=document.createElement('button');ok.textContent='हाँ, आगे बढ़ें';
      if(/हटा|डिलीट|Delete|बंद करें/.test(message))ok.className='danger-action';
      ok.onclick=()=>d.close('yes');d.append(ok);
    }
    d.onclose=()=>{d.remove();resolve(d.returnValue==='yes')};
    document.body.append(d);d.showModal();
  });
}
function panelNotice(message){return panelAsk(message,true)}
const cbField=id=>document.getElementById(id);
const campaignFields=['clientName','fee','paid','startDay','endDay'];
function setCampaign(ad){
  for(const key of campaignFields) cbField(key)[key==='paid'?'checked':'value']=ad[key]??(key==='paid'?false:'');
}
function readCampaign(){
  return Object.fromEntries(campaignFields.map(k=>[k,cbField(k)[k==='paid'?'checked':'value']]));
}
function checkArticle(item,original={}){
  return new Promise((resolve,reject)=>{
    const d=document.createElement('dialog');
    d.className='cb-modal';
    d.innerHTML='<form><h2>प्रकाशन से पहले जाँच</h2><strong></strong><label>मूल स्रोत का लिंक या अपनी रिपोर्ट का विवरण<input name="source" required maxlength="600"></label><label>फोटो क्रेडिट और लाइसेंस या AI सूचना<input name="credit" required maxlength="200"></label><label><input type="checkbox" required> मैंने तथ्य, तारीख और दावे जाँचे हैं</label><label><input type="checkbox" required> तस्वीर के उपयोग की अनुमति जाँची है</label><label>बाद में प्रकाशित करें (स्थानीय समय, अभी के लिए खाली रखें)<input type="datetime-local" name="when"></label><button>मंज़ूरी दें</button> <button type="button">रद्द करें</button></form>';
    document.body.append(d);
    d.querySelector('strong').textContent=item.titleHi||item.title||'';
    const form=d.querySelector('form');
    const report=document.createElement('section');
    form.querySelector('strong').after(report);
    const note=(text,tag='p')=>{
      const node=document.createElement(tag);node.textContent=text;report.append(node);return node;
    };
    if(original.sourceTitle)note('मूल शीर्षक • '+original.sourceTitle);
    const stamp=Date.parse(original.sourcePublishedAt);
    if(Number.isFinite(stamp))note('स्रोत का समय • '+new Date(stamp).toLocaleString('hi-IN',{timeZone:'Asia/Kolkata'})+' IST'+
      (stamp>Date.now()+300000?' • भविष्य की तारीख':Date.now()-stamp>43200000?' • 12 घंटे से पुरानी खबर':''));
    if(/^https?:\/\//i.test(item.sourceUrl||'')){
      const link=note('मूल खबर खोलें ↗','a');
      link.href=item.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';
    }else if(original.automated)note('मूल लिंक नहीं मिला। स्रोत का विवरण दर्ज करें।');
    const copy=[item.titleHi,item.summaryHi,item.bodyHi,item.title,item.summary,item.body].join(' ');
    if(Array.isArray(original.sourceNumbers)){
      const extra=deskNumbers(copy).filter(n=>!original.sourceNumbers.includes(n));
      if(extra.length)note('स्रोत के शीर्षक या सारांश में ये संख्याएँ नहीं मिलीं। मिलान करें • '+extra.slice(0,15).join(', '));
    }else if(original.automated)note('इस पुराने ड्राफ्ट के लिए संख्याओं का मिलान उपलब्ध नहीं है।');
    if(/हत्या|मौत|इलाज|आरोप|चुनाव|दंग|murder|death|election|alleged|treatment/i.test(copy))
      note('संवेदनशील खबर • दूसरे विश्वसनीय स्रोत से भी पुष्टि करें।');
    if(item.sourceImage&&[item.image,item.optimizedThumbnail].includes(item.sourceImage))
      note('स्रोत की फोटो • क्रेडिट देना अनुमति का विकल्प नहीं है।');
    if(item.image&&/^(https?:\/\/|\/[^/]|data:image\/)/i.test(item.image)){
      const img=note('','img');img.alt='चुनी गई तस्वीर';img.referrerPolicy='no-referrer';
      img.style.cssText='display:block;max-width:100%;max-height:130px;margin:12px 0';img.src=item.image;
    }
    if(original.automated)note('ये संकेत हैं। तथ्यों और फोटो के अधिकारों की पुष्टि अभी बाकी है।','small');
    form.elements.source.value=item.sourceUrl||'';
    for(const [name,choices] of Object.entries({
      source:['स्थानीय पुलिस इनपुट एवं मीडिया रिपोर्ट्स के आधार पर','आधिकारिक अधिसूचना / प्रेस विज्ञप्ति'],
      credit:['प्रतीकात्मक तस्वीर (AI Generated)','ग्राफिक • Comment बाज़','साभार: BCCI']
    })){
      const field=form.elements[name],select=document.createElement('select');
      select.setAttribute('aria-label',name==='source'?'स्रोत विकल्प':'फोटो क्रेडिट विकल्प');
      select.style.cssText='width:100%;max-width:100%;padding:6px';
      select.add(new Option('विकल्प चुनें या खुद लिखें',''));
      choices.forEach(text=>select.add(new Option(text,text)));
      select.onchange=()=>{if(select.value)field.value=select.value;select.value='';field.focus()};
      field.before(select);
    }
    form.elements.credit.value=item.imageCredit||(item.thumbnailStatus==='fallback'&&item.image?.startsWith('data:image/svg')?'ग्राफिक • Comment बाज़':item.aiThumbnail && item.image===item.aiThumbnail?'AI द्वारा निर्मित सांकेतिक तस्वीर':'');
    d.querySelector('[type=button]').onclick=()=>d.close();
    d.onclose=()=>{d.remove();reject(new Error('प्रकाशन रद्द किया गया'));};
    form.onsubmit=e=>{
      e.preventDefault();
      const data=Object.fromEntries(new FormData(form));
      if(data.when)data.when=new Date(data.when).toISOString();
      resolve({...data,facts:true,rights:true});d.close();
    };
    panelHeader(d);
    const actions=document.createElement('footer');
    actions.append(...form.querySelectorAll('button'));form.append(actions);
    d.showModal();
  });
}
async function openReportsPanel(initialTab=0){
  const d=document.createElement('dialog');
  d.className='cb-modal';
  document.body.append(d);
  d.onclose=()=>d.remove();
  d.classList.add('reports-panel');
  panelHeader(d,'रिपोर्ट लोड हो रही है…');
  d.showModal();
  let active=initialTab,section;
  const el=(tag,txt,parent=section)=>{
    const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n;
  };
  const send=async data=>{
    try{
      await apiRequest('/api/studio',{method:'POST',body:JSON.stringify(data)});
      if(data.action==='restore') location.reload();else await refresh();
    } catch(e){panelNotice(e.message);}
  };
  const refresh=async()=>{
    const {queue,ads,comments,entries,usage}=await apiRequest('/api/studio');
    d.replaceChildren();
    const bar=panelHeader(d,'रिपोर्ट और समीक्षा');
    const tabs=el('nav','',d);
    const labels=['खबरें','राय','विज्ञापन','AI खर्च','हिसाब'];
    const panels=labels.map(()=>el('section','',d));
    const select=i=>{
      active=i;
      panels.forEach((p,j)=>{
        p.hidden=i!==j;
        tabs.children[j].setAttribute('aria-pressed',String(i===j));
      });
      d.scrollTop=0;
    };
    labels.forEach((label,i)=>{
      const tab=el('button',label,tabs);
      tab.onclick=()=>select(i);
    });
    select(active);
    section=panels[0];
    el('h2','प्रकाशन और आर्काइव');
    if(!queue.length){const p=el('p','');p.className='cb-empty';p.innerHTML='<i class="fa-solid fa-folder-open" aria-hidden="true"></i>कोई लेख नहीं है।';}
    for(const a of queue){
      const row=el('p',a.title+' · '+(a.scheduledAt?new Date(a.scheduledAt).toLocaleString():'आर्काइव')+' ');
      el('button','वापस समीक्षा में',row).onclick=()=>send({action:'restore',key:a._id,manual:a.manual});
    }
    section=panels[1];
    el('h2','पाठकों की राय');
    if(!comments.length){const p=el('p','');p.className='cb-empty';p.innerHTML='<i class="fa-solid fa-comment-dots" aria-hidden="true"></i>अभी कोई प्रतिक्रिया नहीं है।';}
    for(const c of comments){
      const row=el('p',c.message);
      const ref=el('small','लेख #'+String(c.key).slice(-6)+(c.approved?' · स्वीकृत':' · समीक्षा बाकी'),row);
      ref.title=c.key;
      if(!c.approved)el('button','स्वीकार',row).onclick=()=>send({action:'accept',key:c._id});
      const remove=el('button','हटाएँ',row);remove.className='danger-action';
      remove.onclick=async()=>{if(await panelAsk('यह प्रतिक्रिया हटाएँ?'))send({action:'remove',key:c._id})};
    }
    section=panels[2];
    el('h2','विज्ञापन रिपोर्ट');
    const direct=ads.filter(a=>!a.isGoogle);
    const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
    const status=a=>!a.enabled?'बंद':a.endDay&&a.endDay<today?'समाप्त':a.startDay&&a.startDay>today?'आगामी':'चालू';
    const ctr=a=>a.impressions?((a.clicks||0)*100/a.impressions).toFixed(2)+'%':'—';
    el('p','बकाया ₹'+direct.reduce((s,a)=>s+(a.paid?0:Number(a.fee||0)),0).toFixed(2)+' • चालू '+direct.filter(a=>status(a)==='चालू').length);
    const headings=['क्लाइंट','विज्ञापन','स्थिति','शुरू','अंत','व्यू','क्लिक','CTR','शुल्क ₹','भुगतान'];
    const rowFor=a=>[a.clientName,a.title,status(a),a.startDay,a.endDay,a.impressions||0,a.clicks||0,ctr(a),a.fee||0,a.paid?'प्राप्त':'बाकी'];
    if(direct.length)el('button','सभी क्लाइंट की CSV').onclick=()=>deskExport([headings,...direct.map(rowFor)]);
    const paid=direct.reduce((s,a)=>s+(a.paid?Number(a.fee||0):0),0);
    for(const a of ads){
      const report=[a.clientName,a.title,a.startDay||'शुरू',a.endDay||'जारी','₹'+(a.fee||0),a.paid?'प्राप्त':'बाकी',a.isGoogle?'AdSense':(status(a)+' · CTR '+ctr(a)+' · '+a.impressions||0)+' व्यू / '+(a.clicks||0)+' क्लिक'].filter(Boolean).join(' · ');
      const row=el('p',report+' ');
      if(!a.isGoogle)el('button','CSV',row).onclick=()=>deskExport([headings,rowFor(a)]);
      el('button','कॉपी',row).onclick=()=>navigator.clipboard.writeText(report).catch(()=>panelNotice(report));
    }
    section=panels[3];
    el('h2','AI उपयोग और अनुमानित लागत');
    el('p','दरें सेट होने पर ही लागत दिखेगी। वास्तविक बिल अलग से दर्ज करें।');
    for(const u of usage)el('p',u.month+' · '+u.model+' · '+({article:'लेख',translation:'अनुवाद',test:'जाँच'}[u.kind]||u.kind)+' · '+u.calls+' बार · '+(u.input+u.output).toLocaleString('en-IN')+' टोकन · '+(u.estimated?'₹'+u.estimated.toFixed(2):'दर उपलब्ध नहीं'));
    section=panels[4];
    el('h2','आय और खर्च');
    el('small','सभी बैनर और पिछली 100 प्रविष्टियाँ');
    const total=k=>entries.reduce((s,e)=>s+(e.action===k?e.amount:0),0);
    el('p','क्लाइंट ₹'+paid+' • AdSense ₹'+total('AdSense')+' • AI ₹'+total('AI')+' • अन्य खर्च ₹'+total('Expense')+' • शेष ₹'+(paid+total('AdSense')-total('AI')-total('Expense')).toFixed(2));
    const form=el('form','');
    form.innerHTML='<select name="action"><option>AI</option><option>AdSense</option><option>Expense</option></select><input name="amount" type="number" step="0.01" min="0.01" placeholder="राशि ₹" required><input name="note" placeholder="विवरण"><button>प्रविष्टि जोड़ें</button>';
    form.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form));send({...data,amount:Number(data.amount)});};
    for(const i of entries)el('p',new Date(i.at).toLocaleDateString()+' · '+i.action+' ₹'+i.amount+' '+i.note);
  };
  try{await refresh();}catch(e){d.close();panelNotice(e.message);}
}
cbField('cb-open').onclick=()=>openReportsPanel(0);
cbField('cb-open-comments')?.addEventListener('click',e=>{e.preventDefault();openReportsPanel(1);});
cbField('cb-stock').onclick=async()=>{
 const q=encodeURIComponent(cbField('cb-keyword').value.trim());
 if(!q)return panelNotice('फोटो का विषय लिखें');
 const d=document.createElement('dialog');
 d.className='cb-modal';
 d.innerHTML='<button>बंद करें</button><h2>फोटो और लाइसेंस देखें</h2>';
 d.querySelector('button').onclick=()=>d.close();
 d.onclose=()=>d.remove();document.body.append(d);panelHeader(d);d.showModal();
 function link(title,url){
   const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=title;
   d.append(a,document.createElement('br'));return a;
 }
 link('Pexels','https://www.pexels.com/search/'+q+'/');
 link('Pixabay','https://pixabay.com/images/search/'+q+'/');
 try{
   for(const photo of await apiRequest('/api/stock?q='+q)){
     const img=new Image();img.width=140;img.src=photo.preview;img.alt='';
     link(photo.credit,photo.page).prepend(img);
   }
 }catch{d.append('खोज पेज का लिंक खोलें।');}
};

function deskNumbers(text){
  const value=String(text).replace(/[०-९]/g,d=>String(d.charCodeAt(0)-2406))
    .replace(/(\d),(?=\d{2,3}\b)/g,'$1');
  return [...new Set(value.match(/\d+(?:\.\d+)?/g)||[])].slice(0,100);
}
function deskExport(rows){
  const cell=value=>{
    const raw=String(value??'');
    return '"'+(/^\s*[=+@-]/.test(raw)?"'":"")+raw.replaceAll('"','""')+'"';
  };
  const csv=rows.map(row=>row.map(cell).join(',')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  a.download='comment-baaz-'+new Date().toISOString().slice(0,10)+'.csv';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
