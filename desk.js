const cbField=id=>document.getElementById(id);
const campaignFields=['clientName','fee','paid','startDay','endDay'];
function setCampaign(ad){
  for(const key of campaignFields) cbField(key)[key==='paid'?'checked':'value']=ad[key]??(key==='paid'?false:'');
}
function readCampaign(){
  return Object.fromEntries(campaignFields.map(k=>[k,cbField(k)[k==='paid'?'checked':'value']]));
}
function checkArticle(item){
  return new Promise((resolve,reject)=>{
    const d=document.createElement('dialog');
    d.className='cb-modal';
    d.innerHTML='<form><h2>प्रकाशन से पहले जाँच</h2><strong></strong><label>मूल स्रोत का लिंक या अपनी रिपोर्ट का विवरण<input name="source" required maxlength="600"></label><label>फोटो क्रेडिट और लाइसेंस या AI सूचना<input name="credit" required maxlength="200"></label><label><input type="checkbox" required> मैंने तथ्य, तारीख और दावे जाँचे हैं</label><label><input type="checkbox" required> तस्वीर के उपयोग की अनुमति जाँची है</label><label>बाद में प्रकाशित करें (स्थानीय समय, अभी के लिए खाली रखें)<input type="datetime-local" name="when"></label><button>मंज़ूरी दें</button> <button type="button">रद्द करें</button></form>';
    document.body.append(d);
    d.querySelector('strong').textContent=item.titleHi||item.title||'';
    const form=d.querySelector('form');
    form.elements.source.value=item.sourceUrl||'';
    form.elements.credit.value=item.aiThumbnail && item.image===item.aiThumbnail?'AI द्वारा निर्मित सांकेतिक तस्वीर':item.imageCredit||'';
    d.querySelector('[type=button]').onclick=()=>d.close();
    d.onclose=()=>{d.remove();reject(new Error('प्रकाशन रद्द किया गया'));};
    form.onsubmit=e=>{
      e.preventDefault();
      const data=Object.fromEntries(new FormData(form));
      if(data.when)data.when=new Date(data.when).toISOString();
      resolve({...data,facts:true,rights:true});d.close();
    };
    d.showModal();
  });
}
cbField('cb-open').onclick=async()=>{
  const d=document.createElement('dialog');
  d.className='cb-modal';
  document.body.append(d);
  d.onclose=()=>d.remove();
  d.showModal();
  const el=(tag,txt,parent=d)=>{
    const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n;
  };
  const send=async data=>{
    try{
      await apiRequest('/api/studio',{method:'POST',body:JSON.stringify(data)});
      if(data.action==='restore') location.reload();else await refresh();
    } catch(e){alert(e.message);}
  };
  const refresh=async()=>{
    const {queue,ads,comments,entries,usage}=await apiRequest('/api/studio');
    d.replaceChildren();
    el('button','बंद करें').onclick=()=>d.close();
    el('h2','प्रकाशन और आर्काइव');
    if(!queue.length)el('p','कोई लेख नहीं है।');
    for(const a of queue){
      const row=el('p',a.title+' · '+(a.scheduledAt?new Date(a.scheduledAt).toLocaleString():'आर्काइव')+' ');
      el('button','वापस समीक्षा में',row).onclick=()=>send({action:'restore',key:a._id,manual:a.manual});
    }
    el('h2','पाठकों की राय');
    for(const c of comments){
      const row=el('p',c.message+' · '+c.key+' ');
      if(!c.approved)el('button','स्वीकार',row).onclick=()=>send({action:'accept',key:c._id});
      el('button','हटाएँ',row).onclick=()=>send({action:'remove',key:c._id});
    }
    el('h2','क्लाइंट रिपोर्ट');
    const paid=ads.reduce((s,a)=>s+(a.paid?Number(a.fee||0):0),0);
    for(const a of ads){
      const report=[a.clientName,a.title,a.startDay||'शुरू',a.endDay||'जारी','₹'+(a.fee||0),a.paid?'प्राप्त':'बाकी',a.adsenseCode?'AdSense':(a.impressions||0)+' व्यू / '+(a.clicks||0)+' क्लिक'].filter(Boolean).join(' · ');
      const row=el('p',report+' ');
      el('button','कॉपी',row).onclick=()=>navigator.clipboard.writeText(report).catch(()=>prompt('रिपोर्ट',report));
    }
    el('h2','AI इस्तेमाल • अनुमान');
    el('p','दरें सेट होने पर ही लागत दिखेगी। वास्तविक बिल अलग से दर्ज करें।');
    for(const u of usage)el('p',u.month+' · '+u.model+' · '+u.kind+' · '+u.calls+' बार · '+(u.input+u.output)+' टोकन · '+(u.estimated?'₹'+u.estimated.toFixed(2):'दर उपलब्ध नहीं'));
    el('h2','हिसाब • सभी बैनर और अंतिम 100 प्रविष्टियाँ');
    const total=k=>entries.reduce((s,e)=>s+(e.action===k?e.amount:0),0);
    el('p','क्लाइंट ₹'+paid+' • AdSense ₹'+total('AdSense')+' • AI ₹'+total('AI')+' • अन्य खर्च ₹'+total('Expense')+' • शेष ₹'+(paid+total('AdSense')-total('AI')-total('Expense')).toFixed(2));
    const form=el('form','');
    form.innerHTML='<select name="action"><option>AI</option><option>AdSense</option><option>Expense</option></select><input name="amount" type="number" step="0.01" min="0.01" placeholder="राशि ₹" required><input name="note" placeholder="विवरण"><button>प्रविष्टि जोड़ें</button>';
    form.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form));send({...data,amount:Number(data.amount)});};
    for(const i of entries)el('p',new Date(i.at).toLocaleDateString()+' · '+i.action+' ₹'+i.amount+' '+i.note);
  };
  try{await refresh();}catch(e){d.close();alert(e.message);}
};
cbField('cb-stock').onclick=async()=>{
 const q=encodeURIComponent(cbField('cb-keyword').value.trim());
 if(!q)return alert('फोटो का विषय लिखें');
 const d=document.createElement('dialog');
 d.className='cb-modal';
 d.innerHTML='<button>बंद करें</button><h2>फोटो और लाइसेंस देखें</h2>';
 d.querySelector('button').onclick=()=>d.close();
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();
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
