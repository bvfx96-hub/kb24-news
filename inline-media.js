// Shared by the editor, preview and server. Article text stays plain in MongoDB.
(function(root){
  'use strict';
  const tokenPattern=/\[\[CB:(Photo|Graphic|YouTube|Source)\|([^\]\n]*)\]\]/g;
  const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const compact=text=>String(text||'').trim().replace(/\s+/gu,' ');
  function invalid(message='मीडिया की लाइन अधूरी है। उसे हटाकर फिर जोड़ें।'){
    throw Object.assign(new Error(message),{status:400,statusCode:400});
  }
  function link(raw){
    if(typeof raw!=='string'||!/^https?:\/\//i.test(raw)||raw.length>1800||/[\s\x00-\x1f|]/.test(raw))invalid('पूरा https:// या http:// लिंक डालें।');
    let url;
    try{url=new URL(raw)}catch{invalid('लिंक जाँचें।')}
    if(url.username||url.password||url.href.length>1800)invalid('लिंक जाँचें।');
    return url;
  }
  function video(raw){
    if(/^[\w-]{11}$/.test(raw))return raw;
    const url=link(raw);
    const host=url.hostname.replace(/^(www\.|m\.|music\.)/,'');
    let id;
    if(host==='youtu.be')id=url.pathname.split('/')[1];
    if(['youtube.com','youtube-nocookie.com'].includes(host)){
      id=url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/)?.[1];
    }
    if(!id||!/^[-\w]{11}$/.test(id))invalid('YouTube वीडियो का लिंक जाँचें।');
    return id;
  }
  function clean({kind,src,caption='',credit=''}){
    if(typeof src!=='string'||typeof caption!=='string'||typeof credit!=='string'||caption.length>220||credit.length>100)invalid();
    if(kind==='YouTube')src=video(src);
    else if(kind==='Source')src=link(src).href;
    else if(!['Photo','Graphic'].includes(kind)||!/^[a-f0-9]{24}$/i.test(src))invalid();
    return {kind,src,caption:compact(caption),credit:compact(credit)};
  }
  function mark(item){
    const {kind,src,caption,credit}=clean(item);
    const encode=s=>s.replaceAll('%','%25').replaceAll('|','%7C').replaceAll(']','%5D').replaceAll('[','%5B');
    return '[[CB:'+kind+'|'+[src,caption,credit].map(encode).join('|')+']]';
  }
  function parse(text){
    const items=[];
    let body='',start=0;
    text=String(text||'');
    for(const match of text.matchAll(tokenPattern)){
      body+=items.length?text.slice(start,match.index).trimStart():text.slice(start,match.index);
      const values=match[2].split('|');
      if(values.length!==3||items.length>=20)invalid('मीडिया लाइन जाँचें। एक भाषा में अधिकतम 20 आइटम जोड़ें।');
      const [src,caption,credit]=values.map(v=>v.replace(/%25|%7C|%5D|%5B/g,decodeURIComponent));
      const before=compact(body);
      items.push({...clean({kind:match[1],src,caption,credit}),at:before.length,anchor:before.slice(-48)});
      body=body.trimEnd()+' ';
      start=match.index+match[0].length;
    }
    body+=items.length?text.slice(start).trimStart():text.slice(start);
    if(body.includes('[[CB:'))invalid();
    return {body:items.length?body.trim():text,items};
  }
  function validate(data){
    const result={};
    for(const lang of ['hi','en']){
      const rows=data?.[lang]??[];
      if(!Array.isArray(rows)||rows.length>20)invalid();
      result[lang]=rows.map(r=>{
        if(!r||!Number.isSafeInteger(r.at)||r.at<0||typeof r.anchor!=='string'||r.anchor.length>48)invalid();
        return {...clean(r),at:r.at,anchor:r.anchor};
      });
    }
    return result;
  }
  function split(text,items){
    if(!items?.length)return [text];
    // Media anchors count compacted whitespace, but paragraph and list breaks
    // must survive editing, preview and publication.
    const original=String(text||'').trim();
    const gaps=[];
    let removed=0;
    for(const m of original.matchAll(/\s{2,}/gu)){
      const from=m.index-removed;
      removed+=m[0].length-1;
      gaps.push({from,removed});
    }
    let cursor=0,offset=0;
    function position(i){
      while(cursor<gaps.length&&gaps[cursor].from<i)offset=gaps[cursor++].removed;
      return i+offset;
    }
    text=compact(original);
    const parts=[];
    let last=0;
    for(const item of items){
      let end=Math.min(text.length,Math.max(item.at,last));
      if(item.anchor&& !text.slice(0,end).endsWith(item.anchor)){
        const found=text.indexOf(item.anchor,last);
        if(found!==-1)end=found+item.anchor.length;
        else while(end<text.length&&end>0&&text[end]!==' '&&text[end-1]!==' ')end++;
      }
      parts.push(original.slice(position(last),position(end)).trim(),item);
      last=end;
    }
    parts.push(original.slice(position(last)).trim());
    return parts;
  }
  function hydrate(row){
    if(!row?.inlineMedia)return row;
    for(const lang of ['hi','en']){
      const key=lang==='hi'?'bodyHi':'bodyEn';
      const items=row.inlineMedia[lang];
      if(!items?.length||!row[key]||row[key].includes('[[CB:'))continue;
      row[key]=split(row[key],items).map(p=>typeof p==='string'?p:mark(p)).filter(Boolean).join('\n\n');
      if(row.language===lang)row.body=row[key];
    }
    return row;
  }
  function render(item,lang='hi'){
    const {kind,src,caption,credit}=clean(item);
    const hi=lang==='hi';
    const cap=escape(caption),by=escape(credit);
    const label=cap||({Photo:hi?'तस्वीर':'Photo',Graphic:hi?'ग्राफिक्स':'Graphic',YouTube:'YouTube',Source:hi?'स्रोत':'Source'})[kind];
    const attrs='target="_blank" rel="noopener noreferrer nofollow"';
    let content;
    if(kind==='Source'){
      content='<a '+attrs+' style="display:block;padding:12px;border-left:4px solid #e9ad00;background:#eef4ff;color:#093c86;text-decoration:underline" href="'+escape(src)+'">'+label+' ↗ · '+escape(new URL(src).hostname)+'</a>';
    }else if(kind==='YouTube'){
      content='<iframe style="display:block;border:0;width:100%;aspect-ratio:16/9;height:auto;border-radius:10px" loading="lazy" title="'+label+'" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen src="https://www.youtube-nocookie.com/embed/'+src+'"></iframe><a '+attrs+' href="https://youtu.be/'+src+'" style="font-size:14px;text-decoration:underline">'+(hi?'YouTube पर देखें':'Watch on YouTube')+' ↗</a>';
    }else{
      const path='/api/uploads/'+src;
      content='<a '+attrs+' data-cb-zoom href="'+path+'"><img loading="lazy" decoding="async" src="'+path+'" alt="'+label+'" style="display:block;width:100%;max-width:100%;height:auto;max-height:none;aspect-ratio:auto;object-fit:contain;border-radius:10px;cursor:zoom-in"></a>';
    }
    const info=[kind!=='Source'&&cap,by&&((hi?'श्रेय • ':'Credit • ')+by)].filter(Boolean).join(' · ');
    return '<figure class="cb-body-media" style="margin:20px 0;max-width:100%;overflow-wrap:anywhere">'+content+(info?'<figcaption style="font-size:14px;line-height:1.55;margin-top:6px">'+info+'</figcaption>':'')+'</figure>';
  }
  const api={mark,parse,split,render,validate,hydrate};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.CBMedia=api;
})(globalThis);
