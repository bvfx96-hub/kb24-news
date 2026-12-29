// Render the original copy without generating or rewriting any story facts.
(function(root){
  'use strict';
  const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const bold=s=>'<strong style="display:inline;margin:0;font-weight:750;color:inherit">'+esc(s)+'</strong>';
  // Never end emphasis inside a word, including combining marks and joiners.
  const score=/(?<![\p{L}\p{M}\p{N}.,])\p{Nd}+(?:[.,]\p{Nd}+)*(?:\s*[–-]\s*\p{Nd}+|\/\p{Nd}+|%|\s+(?:रन(?:ों)?|विकेट(?:ों|ें)?|ओवर(?:ों)?|करो(?:ड़|ड़)(?:ों)?|लाख(?:ों)?|प्रतिशत|runs?|wickets?|overs?|crore|lakh))(?![\p{L}\p{M}\p{N}\u200c\u200d])/giu;
  function inline(s){
    // Expand hand-entered **emphasis** to adjacent script letters, e.g. **रन**ों.
    const parts=s.split(/(\*\*[^*\n]{1,140}\*\*)/g);
    for(let i=1;i<parts.length;i+=2){
      const left=parts[i-1].match(/[\p{L}\p{M}\u200c\u200d]+$/u)?.[0]||'';
      const right=parts[i+1].match(/^[\p{L}\p{M}\u200c\u200d]+/u)?.[0]||'';
      parts[i-1]=parts[i-1].slice(0,parts[i-1].length-left.length);
      parts[i]=left+parts[i].slice(2,-2)+right;
      parts[i+1]=parts[i+1].slice(right.length);
    }
    return parts.map((part,i)=>i%2?bold(part):esc(part).replace(score,bold)).join('');
  }
  const section=/^((?:\d{1,2}(?:st|nd|rd|th)\s+(?:ODI|T20I?|Test|match)|(?:पहला|दूसरा|तीसरा|चौथा|पाँचवाँ|पांचवां|निर्णायक)\s+(?:वनडे|टी20|टेस्ट|मैच)|मुख्य बातें|प्रमुख बिंदु|खास बातें|मैच का हाल|मुख्य आंकड़े|मुख्य आँकड़े|क्या है मामला|आगे क्या होगा|क्या हुआ|Key points|Highlights|What happened|Key facts)(?:\s*\([^)]{1,80}\))?)(?:\s*[:：?]\s*|$)/iu;
  const stat=/^([^:：\n।!?]{2,38})[:：]\s*(.{1,92})$/u;
  const bullet=/^(?:[•●▪‣*–-]|\d{1,2}[.)])\s+(.+)/u;
  const abbr=/(?:\b(?:Mr|Mrs|Dr|Prof|Ms|Sr|Jr|St|vs|No|e\.g|i\.e)|\b[A-Z]|डॉ|प्रो|श्री|ए|एम|बी|सी|के|एस|यू|पी|आर|वी)\.$/iu;
  function sentences(line){
    const result=[];
    let start=0;
    for(const m of line.matchAll(/[।!?]+[”’"']*(?=\s|$)|\.+[”’"']*(?=\s|$)/gu)){
      const end=m.index+m[0].length;
      if(m[0]==='.'&&abbr.test(line.slice(Math.max(start,end-12),end)))continue;
      result.push(line.slice(start,end).trim());
      start=end;
    }
    if(start<line.length)result.push(line.slice(start).trim());
    return result.filter(Boolean);
  }
  function cells(raw,sep){
    if(!raw||!raw.includes(sep))return null;
    const s=sep==='|'?raw.trim().replace(/^\||\|$/g,''):raw;
    const row=s.split(sep).map(x=>x.trim());
    return row.length>=2&&row.length<=20&&row.some(Boolean)?row:null;
  }
  function tableAt(lines,i){
    const sep=lines[i].includes('\t')?'\t':'|';
    const head=cells(lines[i],sep);
    if(!head)return null;
    const rows=[];
    let j=i+1;
    for(;j<lines.length;j++){
      const row=cells(lines[j],sep);
      if(!row||row.length!==head.length)break;
      if(j===i+1&&sep==='|'&&row.every(s=>/^:?-{2,}:?$/.test(s)))continue;
      rows.push(row);
    }
    if(!rows.length)return null;
    const numeric=head.map((_,k)=>rows.every(r=>!r[k]||/^[*₹$+%.,\s\p{N}–—-]+$/u.test(r[k])));
    function tr(row,header=false){
      const total=/^(कुल|योग|total)$/iu.test(row[0].replaceAll('*',''));
      const tag=header?'th':'td';
      return '<tr>'+row.map((s,k)=>'<'+tag+(header?' scope="col"':'')+' style="padding:.55em .7em;border:1px solid #bbc9dc;text-align:'+(numeric[k]?'right':'left')+';background:'+(header?'#09265d;color:white':(total?'#fff0bf':'#f7faff')+';color:#112447')+';font-weight:'+(header||total?'750':'500')+'">'+inline(s)+'</'+tag+'>').join('')+'</tr>';
    }
    return {end:j,html:'<div style="max-width:100%;min-width:0;overflow-x:auto;margin:1em 0"><table style="width:100%;border-collapse:collapse;font-size:.95em;line-height:1.5"><thead>'+tr(head,true)+'</thead><tbody>'+rows.map(r=>tr(r)).join('')+'</tbody></table></div>'};
  }
  function blocks(text){
    const out=[];
    let paragraph=[],list=[],listKind='',facts=false;
    function flushText(){
      if(paragraph.length)out.push('<p style="margin:0 0 .9em;line-height:1.75;overflow-wrap:anywhere">'+inline(paragraph.join(' '))+'</p>');
      paragraph=[];
    }
    function flushList(){
      if(!list.length)return;
      if(list.length===1&&listKind!=='bullet')out.push('<p style="margin:0 0 .9em;line-height:1.75;overflow-wrap:anywhere">'+list[0]+'</p>');
      else out.push('<ul class="article-stat-list" style="list-style:'+(listKind==='numbered'?'none':'disc')+' outside;padding-inline-start:1.4em;line-height:1.7;margin:0 0 1em;overflow-wrap:anywhere">'+list.map(s=>'<li style="display:list-item;margin:.32em 0">'+s+'</li>').join('')+'</ul>');
      list=[];
    }
    function add(kind,value){
      flushText();
      if(listKind!==kind)flushList();
      listKind=kind;list.push(value);
    }
    function heading(label){
      flushText();flushList();
      facts=/^(?:मुख्य|खास बातें|प्रमुख बिंदु|Key |Highlights)/iu.test(label);
      out.push('<h2 style="font-size:1.32em;font-weight:800;line-height:1.45;margin:1.15em 0 .5em;color:var(--article-heading,#06205f);border-inline-start:4px solid #ffbf00;padding-inline-start:.55em;overflow-wrap:anywhere">'+inline(label)+'</h2>');
    }
    let blank=false;
    const lines=String(text||'').replace(/\r\n?/g,'\n')
      .replace(/\n+SEO Title:[^\n]+\n+Meta Description:[^\n]+\s*$/i,'').split('\n');
    for(let i=0;i<lines.length;i++){
      const raw=lines[i];
      const table=tableAt(lines,i);
      if(table){
        flushText();flushList();facts=blank=false;
        out.push(table.html);i=table.end-1;continue;
      }
      const line=raw.trim();
      if(!line){flushText();blank=true;continue}
      if(blank&&list.length&&facts)facts=false;
      blank=false;
      const explicit=line.match(/^#{2,3}\s+(.{1,140})$/u);
      if(explicit){heading(explicit[1]);continue}
      // A short Hindi line between a complete paragraph/list and its details.
      const prev=lines[i-1]?.trim()||'',next=lines[i+1]?.trim()||'';
      if(/^[\p{L}\p{N}][^।!?:|\t*]{8,68}\??$/u.test(line)&&/[ऀ-ॿ]/u.test(line)
         &&!/[.,]$/.test(line)&&!bullet.test(line)&&(/[।.!]$/.test(prev)||bullet.test(prev)||prev.endsWith('|')||(!prev&&lines[i-2]?.trim().endsWith('|'))||prev.includes('\t'))
         &&(next.length>=60||bullet.test(next))){
        heading(line);continue;
      }
      const marked=line.match(bullet);
      if(marked){add(/^\d/.test(line)?'numbered':'bullet',inline(/^\d/.test(line)?line:marked[1]));continue}
      for(let sentence of sentences(line)){
        const match=sentence.match(section);
        if(match){
          heading(match[1]+(match[0].trim().endsWith('?')?'?':''));
          sentence=sentence.slice(match[0].length).trim();
          if(!sentence)continue;
        }
        const row=sentence.match(stat);
        if(row&&!/\d$/.test(row[1])&&/\d/u.test(row[2])&&!/^https?$/i.test(row[1])&&!/^\d+$/.test(row[1])&&!/डेस्क$|desk$/iu.test(row[1])){
          add('stat',bold(row[1])+': '+inline(row[2]));continue;
        }
        if(!facts&&sentence.length<=148&&/\d+(?:\.\d+)?\s+(?:रन|विकेट|ओवर|runs?\b|wickets?\b|overs?\b)/iu.test(sentence)){
          add('scores',inline(sentence));continue;
        }
        if(facts&&sentence.length<=140){add('bullet',inline(sentence));continue}
        facts=false;
        flushList();
        if(paragraph.length>=2||(paragraph.length&&paragraph[0].length+sentence.length>320))flushText();
        paragraph.push(sentence);
      }
      flushText();
    }
    flushText();flushList();
    // Keep headings with the first following block when inserting an ad.
    const grouped=[];
    let pending='';
    for(const block of out){
      if(block.startsWith('<h2'))pending+=block;
      else{grouped.push(pending+block);pending=''}
    }
    if(pending)grouped.push(pending);
    return grouped;
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={blocks};
  else root.CBFormat={blocks};
})(globalThis);
