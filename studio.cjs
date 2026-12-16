const { ObjectId } = require('mongodb');
const bad = message => { throw Object.assign(new Error(message), {status:400}); };
const clean = (s,n=200) => typeof s==='string' ? s.trim().slice(0,n) : '';
function day(d) {
  if (!d) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(Date.parse(d)) ||
      new Date(d).toISOString().slice(0,10)!==d) bad('Invalid date');
  return d;
}
function campaign(input, old={}) {
  const startDay=day(input.startDay??old.startDay), endDay=day(input.endDay??old.endDay);
  if(startDay && endDay && endDay<startDay) bad('End precedes start');
  const fee=Number(input.fee??old.fee??0);
  if(!Number.isFinite(fee)||fee<0) bad('Invalid fee');
  if(input.linkUrl && !/^https?:\/\//i.test(input.linkUrl)) bad('Use an https link');
  return {startDay,endDay,fee,clientName:clean(input.clientName??old.clientName),
    paid:(input.paid??old.paid)===true};
}
function active(ad,now=Date.now()) {
  const today=new Date(now+19800000).toISOString().slice(0,10);
  return ad.enabled && (!ad.startDay||today>=ad.startDay) && (!ad.endDay||today<=ad.endDay);
}
function review(doc,input) {
  doc.scheduledAt=null;
  doc.review=null;
  if(!['published','pending','rejected','archived','draft'].includes(doc.status)) bad('Invalid status');
  if(doc.status!=='published') return;
  const check=input.review;
  if(check?.facts!==true || check?.rights!==true || !clean(check.source) || !clean(check.credit))
    bad('Check sources, facts and image rights before publishing');
  doc.review={source:clean(check.source,600),credit:clean(check.credit),at:new Date()};
  doc.imageCredit=doc.review.credit;
  if(check.when){
    const date=new Date(check.when);
    if(!Number.isFinite(+date)||date<=new Date()) bad('Select a future date');
    doc.status='scheduled'; doc.scheduledAt=date; doc.publishedAt=null;
  }
}
async function publishDue(collection,notify) {
  for(let i=0;i<25;i++){
    const now=new Date();
    const doc=await collection.findOneAndUpdate({status:'scheduled',scheduledAt:{$lte:now},'review.at':{$exists:true}},
      {$set:{status:'published',publishedAt:now,updatedAt:now,scheduledAt:null}},{returnDocument:'after',includeResultMetadata:false});
    if(!doc) break;
    await notify(doc);
  }
}
function install(app,ready,db) {
  app.get("/api/stock",stock);
  const handler=fn=>[ready,(req,res,next)=>Promise.resolve().then(()=>fn(req,res,db())).catch(next)];
  const id=s=>ObjectId.isValid(s)?new ObjectId(s):bad('Invalid id');
  const limits=new Map();
  app.post('/cb/event',...handler(async(req,res,{ads,news,manual,feedback})=>{
    if(!req.is('application/json')||req.get('X-CB')!=='1') return res.sendStatus(403);
    const {kind,key,answer,message}=req.body;
    const _id=id(key);
    const minute=Math.floor(Date.now()/60000);
    const bucket=minute+'|'+req.ip;
    if(limits.size>5000) for(const k of limits.keys()) if(!k.startsWith(minute+'|')) limits.delete(k);
    limits.set(bucket,(limits.get(bucket)||0)+1);
    if(limits.get(bucket)>45) return res.sendStatus(429);
    if(['clicks','impressions'].includes(kind)){
      const ad=await ads.findOne({_id});
      if(!ad||!active(ad)||ad.adsenseCode) return res.sendStatus(404);
      await ads.updateOne({_id},{$inc:{[kind]:1}});
    } else {
      const filter={_id,status:'published'};
      if(!(await news.findOne(filter)||await manual.findOne(filter))) return res.sendStatus(404);
      if(kind==='comment' && clean(message,500)){
        await feedback.insertOne({key,kind,message:clean(message,500),approved:false,at:new Date()});
      } else if(kind==='vote' && ['yes','no'].includes(answer)){
        await feedback.updateOne({_id:'poll:'+key},{$inc:{[answer]:1}},{upsert:true});
      } else bad('Invalid feedback');
    }
    res.json({ok:true});
  }));
  app.get('/cb/comments/:id',...handler(async(req,res,{feedback})=>{
    const key=String(id(req.params.id));
    const poll=await feedback.findOne({_id:'poll:'+key});
    const entries=await feedback.find({key,approved:true,kind:'comment'}).sort({at:-1}).limit(30).toArray();
    res.json({yes:poll?.yes||0,no:poll?.no||0,comments:entries.map(c=>c.message)});
  }));
  app.get('/api/studio',...handler(async(req,res,{feedback,ads,ledger,news,manual})=>{
    const queues=await Promise.all([news,manual].map(async (col,i)=>
      (await col.find({status:{$in:['scheduled','archived']}},{projection:{title:1,status:1,scheduledAt:1}})
        .sort({updatedAt:-1}).limit(100).toArray()).map(d=>({...d,manual:!!i}))));
    res.json({queue:queues.flat(),ads:(await ads.find({},{projection:{image:0}}).toArray()).map(({adsenseCode,...ad})=>({...ad,isGoogle:!!adsenseCode})),
      comments:await feedback.find({kind:'comment'}).sort({approved:1,at:-1}).limit(100).toArray(),
      usage:await ledger.find({month:{$exists:true}}).sort({month:-1}).limit(12).toArray(),
      entries:await ledger.find({action:{$exists:true}}).sort({at:-1}).limit(100).toArray()});
  }));
  app.post('/api/studio',...handler(async(req,res,{feedback,news,manual,ledger})=>{
    const {action,key,amount,note}=req.body;
    if(action==='restore'){
      const result=await (req.body.manual?manual:news).updateOne({_id:id(key),status:{$in:['scheduled','archived']}},
        {$set:{status:'pending',scheduledAt:null,updatedAt:new Date(),restored:true}});
      if(!result.modifiedCount) return res.sendStatus(409);
    } else if(action==='accept') await feedback.updateOne({_id:id(key),kind:'comment'},{$set:{approved:true}});
    else if(action==='remove') await feedback.deleteOne({_id:id(key),kind:'comment'});
    else if(['AI','AdSense','Expense'].includes(action)&&Number.isFinite(amount)&&amount>0)
      await ledger.insertOne({action,amount,note:clean(note),at:new Date()});
    else bad('Invalid action');
    res.json({ok:true});
  }));
}
module.exports={install,active,campaign,review,publishDue};

async function stock(req,res){
 const q=encodeURIComponent(clean(req.query.q,80));
 if(!q)return res.json([]);
 const searches=[];
 const get=async(url,headers={})=>{
   const response=await fetch(url,{headers,signal:AbortSignal.timeout(6000)});
   if(!response.ok)throw Error('Unavailable');
   return response.json();
 };
 if(process.env.PEXELS_API_KEY)searches.push(get('https://api.pexels.com/v1/search?per_page=6&query='+q,{Authorization:process.env.PEXELS_API_KEY})
   .then(r=>r.photos.map(p=>({credit:'Pexels • '+p.photographer,page:p.url,preview:p.src.medium}))));
 if(process.env.PIXABAY_API_KEY)searches.push(get('https://pixabay.com/api/?image_type=photo&safesearch=true&per_page=6&q='+q+'&key='+encodeURIComponent(process.env.PIXABAY_API_KEY))
   .then(r=>r.hits.map(p=>({credit:'Pixabay • '+p.user,page:p.pageURL,preview:p.previewURL}))));
 const rows=await Promise.allSettled(searches);
 res.json(rows.flatMap(r=>r.value||[]));
}

function numbers(text){
  const value=String(text).replace(/[०-९]/g,d=>String(d.charCodeAt(0)-2406))
    .replace(/(\d),(?=\d{2,3}\b)/g,'$1');
  return [...new Set(value.match(/\d+(?:\.\d+)?/g)||[])].slice(0,100);
}
function googleSettings(env){
  const valid=(name,pattern)=>pattern.test(env[name]||'')?env[name]:'';
  return {ga:valid('GA_MEASUREMENT_ID',/^G-[A-Z0-9]{6,15}$/),
    verification:valid('GOOGLE_SITE_VERIFICATION',/^[A-Za-z0-9_-]{10,150}$/),
    ads:valid('ADSENSE_CLIENT_ID',/^ca-pub-\d{16}$/)};
}
function adUnit(code,account){
  if(!code)return '';
  const client=String(code).match(/data-ad-client\s*=\s*["'](ca-pub-\d{16})["']/i)?.[1]||account;
  const slot=String(code).trim().match(/^\d{6,12}$/)?.[0]||
    String(code).match(/data-ad-slot\s*=\s*["'](\d{6,12})["']/i)?.[1];
  if(!client||!slot||(account&&account!==client))return '';
  return '<div class="managed-ad-code"><ins style="display:block" data-cb-unit data-ad-client="'+client+'" data-ad-slot="'+slot+'" data-ad-format="auto" data-full-width-responsive="true"></ins></div>';
}
function publicArticle(row){
  const {review,reviewNotes,translationError,sourceNumbers,...article}=row;
  const brand=v=>typeof v==='string'?v.replace(/\bKhabri Junction\b/gi,'Comment बाज़'):v;
  for(const key of ['author','sourceCredit','sourceName','tag','tags','keywords']){
    const v=article[key];
    if(v)article[key]=Array.isArray(v)?v.map(brand):brand(v);
  }
  return article;
}
module.exports.numbers=numbers;
module.exports.googleSettings=googleSettings;
module.exports.adUnit=adUnit;
module.exports.publicArticle=publicArticle;
