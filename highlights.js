window.newsHighlights=(rows,en)=>{
  const escape=s=>String(s||'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const lang=en?'?lang=en':'?lang=hi';
  const list=rows.filter(a=>(!a.status||a.status==='published')&&/^\/(category|news)\//.test(a.articleUrl));
  const title=a=>escape((en?([a.titleEn,a.title].find(v=>v&&!/[ऀ-ॿ]/.test(v))||"English translation pending"):(a.titleHi||a.title)));
  const photos=list.filter(a=>a.image&&a.slug).sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).slice(0,6);
  const popular=list.filter(a=>!photos.includes(a)&&Number(a.views)>0).sort((a,b)=>b.views-a.views).slice(0,5);
  const stories=photos.map(a=>`<a href="/web-stories/${encodeURIComponent(a.publicSlug||a.slug)}${lang}"><img loading="lazy" alt="" src="${escape(a.image)}"><b>${title(a)}</b></a>`).join('');
  const links=popular.map((a,i)=>`<a href="${escape(a.articleUrl.split('?')[0])}${lang}"><em>0${i+1}</em><b>${title(a)}</b></a>`).join('');
  return (stories?`<div class="kb-feature"><strong>${en?'Web Stories':'वेब स्टोरीज़'}<a href="/web-stories${lang}">${en?'See all':'सभी देखें'} →</a></strong><div class="kb-photos">${stories}</div></div>`:'')+
    (links?`<div class="kb-feature"><strong>${en?'More popular stories':'अन्य लोकप्रिय खबरें'}</strong><div class="kb-ranked">${links}</div></div>`:'');
};
