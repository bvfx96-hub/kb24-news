const {slug}=require('./editorial.js');
function publicSlug(row){
  const original=row.slug||'';
  if(!/[\u0900-\u097f]/.test(original)||!(/^[a-f0-9]{24}$/.test(String(row._id))))return original;
  const title=slug(row.titleEn||row.titleHi||row.title)||'news';
  return title+'-kb'+row._id;
}
function videoOK(item){
  try{
    const link=new URL(item.url);
    return ['https:','http:'].includes(link.protocol)&&!link.username&&!link.password&&link.pathname!=='/'&&!/\.(?:webp|gif|png|jpe?g|svg)$/i.test(link.pathname);
  }catch{return false}
}
const feeds=[
  ['India','भारत राष्ट्रीय समाचार केंद्र सरकार'],
  ['World','अंतरराष्ट्रीय दुनिया समाचार'],
  ['Cricket','क्रिकेट मैच भारतीय टीम'],
  ['Bollywood','बॉलीवुड फिल्म सिनेमा'],
  ['Trending','ट्रेंडिंग वायरल खबरें']
].map(([name,query])=>({name:name+' Hindi',query:query+' when:12h',priority:3}));
function mix(local,other,limit,now){
  const buckets=feeds.map(f=>other.filter(n=>n.feedTopic===f.name));
  const start=Math.floor(+now/1800000)%buckets.length;
  const ordered=buckets.slice(start).concat(buckets.slice(0,start));
  const extra=[];
  while(ordered.some(b=>b.length)&&extra.length<limit){
    for(const b of ordered)if(b.length)extra.push(b.shift());
  }
  const reserve=Math.max(1,Math.ceil(limit*0.625));
  const head=local.slice(0,reserve);
  return [...head,...extra,...local.slice(reserve)].slice(0,limit);
}
module.exports={feeds,mix,publicSlug,videoOK};

// Reserve candidates do not consume an AI slot until duplicate and source checks pass.
function candidates(primary,pool,limit){
  const key=n=>n.sourceHash||n.sourceUrl||n.storyHash||n;
  const seen=new Set(primary.map(key));
  const reserve=pool.filter(n=>!seen.has(key(n)));
  const ranked=rows=>rows.sort((a,b)=>detail(b)-detail(a));
  function detail(n){
    const words=s=>String(s||'').toLowerCase().match(/[\p{L}\p{M}\d]+/gu)||[];
    const known=new Set(words(n.title));
    return Math.min(30,new Set(words(n.summary).filter(w=>!known.has(w))).size);
  }
  const extra=mix(ranked(reserve.filter(n=>!n.feedTopic)),ranked(reserve.filter(n=>n.feedTopic)),limit*3,new Date());
  return [...primary,...extra];
}
function classify(item,article,taxonomy){
  const text=[item.title,item.summary].join(' ');
  const source=taxonomy.suggest(item.title,item.summary,'');
  const draft=taxonomy.suggest(article.title,article.summary,article.body);
  let category=source.category||draft.category;
  if(!category || category==='News'){
    if(/वनडे|टी-?20|टेस्ट सीरीज|बल्लेबाज|गेंदबाज/.test(text))category='Sports';
    else if(/तापमान|शीतलहर|ठंड|बादल/.test(text))category='Weather';
    else if(/गबन|हिरासत|एफआईआर|\bFIR\b/.test(text))category='Crime';
    else category=({'Cricket Hindi':'Sports','Bollywood Hindi':'Entertainment','World Hindi':'World'})[item.feedSourceName]||category;
  }
  const city=source.ambiguous?'':source.city||'';
  return {category,city};
}
Object.assign(module.exports,{candidates,classify});
