// Shared by editorial preview and publication validation.
(function(){
  function incomplete(n){
    const text=[n.title,n.titleHi,n.summary,n.summaryHi,n.body,n.bodyHi].join(' ').replace(/\s+/g,' ');
    return /CB_NEEDS_REPORT|समीक्षा बाकी\s*•|रिपोर्ट के पूरे विवरण का इंतजार|घटना\s*(?:\/|या)\s*विषय (?:के स्पष्ट तथ्य नहीं|का स्पष्ट विवरण सामने नहीं)|उपलब्ध जानकारी बहुत सीमित है और घटना|तारीख से जुड़ी एक खबर का संदर्भ|उपलब्ध सामग्री में घटना के बारे में कोई जानकारी नहीं/i.test(text);
  }
  function usableSource(item){
    const words=new Set([item.title,item.summary].join(' ').toLowerCase()
      .replace(/https?:\/\/\S+|<[^>]+>|&\w+;/g,' ')
      .replace(/जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/g,' ')
      .match(/[\p{L}\p{M}]+/gu)?.filter(w=>w.length>1&&!/^(?:main|raipur|news|edition|epaper|page|haribhoomi|update|रायपुर|समाचार|खबर|अपडेट|में|का|की|के|से|जुड़ी|और|को|पर|है)$/.test(w)));
    return words.size>=5 && !incomplete(item);
  }
  function thinDraft(article){
    const clean=s=>String(s||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu,' ').trim();
    const body=clean(article.body), title=clean(article.title);
    if(!title || !body || body===title || body===clean(article.summary))return true;
    return new Set(body.split(' ')).size<12;
  }
  if(typeof module!=='undefined')module.exports={incomplete,usableSource,thinDraft};
  else window.reportCheck={incomplete};
})();
