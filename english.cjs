const copy=require('./english-copy.json');
const {createHash}=require('node:crypto');
const keys=['title','summary','body'];
const valid=s=>typeof s==='string'&&/[a-z]/i.test(s)&&!/[ऀ-ॿ]/.test(s);
function repair(doc,normalize){
  const row=copy[String(doc._id)];
  if(!row)return;
  const digest=createHash('sha256').update(JSON.stringify(keys.map(k=>normalize(doc[k+'Hi'])))).digest('hex');
  if(row.hash!==digest)return;
  const fields={};
  for(const [k,v] of Object.entries(row.fields)){
    if(k==='inlineMedia.en'){
      if(fields.bodyEn&&!doc.inlineMedia?.en?.length&&v.every((m,i)=>m.src===doc.inlineMedia?.hi?.[i]?.src))fields[k]=v;
    }else if(!valid(doc[k])&&valid(v))fields[k]=v;
  }
  if(Object.keys(fields).length&&keys.every(k=>valid(fields[k+'En']||doc[k+'En'])))return {...fields,translationStatus:'complete',translationError:''};
}
function guard(doc){
  const query={_id:doc._id,status:'published',updatedAt:doc.updatedAt??null};
  for(const k of keys)for(const suffix of ['Hi','En'])query[k+suffix]=doc[k+suffix]??null;
  return query;
}
async function start(collections,ObjectId,normalize,translate){
  const ids=Object.keys(copy).map(id=>new ObjectId(id));
  for(const collection of collections){
    for await(const doc of collection.find({_id:{$in:ids},status:'published'})){
      const fields=repair(doc,normalize);
      if(fields)await collection.updateOne({...guard(doc),inlineMedia:doc.inlineMedia??null},{$set:fields});
    }
  }
  if(!translate)return;
  // Claim one article across instances. Back off on errors and cap paid retries.
  let busy=false,turn=0;
  async function retry(){
    if(busy)return;
    busy=true;
    try{
      const c=collections[turn++%collections.length];
      const doc=await c.findOne({status:'published',translationStatus:'pending',bodyHi:/[ऀ-ॿ]/,
        $or:[{englishRetryAt:null},{englishRetryAt:{$lte:new Date()}}],
        $and:[{$or:[{englishAttempts:null},{englishAttempts:{$lt:3}}]},{$or:keys.flatMap(k=>[{[k+'En']:/[ऀ-ॿ]/},{[k+'En']:{$in:['',null]}}])}]},{sort:{publishedAt:-1}});
      if(!doc)return;
      const attempt=(doc.englishAttempts||0)+1;
      const lock={...guard(doc),englishAttempts:doc.englishAttempts??null,translationStatus:'pending'};
      const res=await c.updateOne(lock,{$set:{englishAttempts:attempt,englishRetryAt:new Date(Date.now()+attempt*900000)}});
      if(!res.modifiedCount)return;
      const result=await translate({title:doc.titleHi,summary:doc.summaryHi,body:doc.bodyHi},'en');
      const fields={};
      for(const k of keys)if(!valid(doc[k+'En'])){
        if(!valid(result[k]))return;
        fields[k+'En']=result[k];
      }
      await c.updateOne({...lock,englishAttempts:attempt},{$set:{...fields,translationStatus:'complete',translationError:''},$unset:{englishAttempts:'',englishRetryAt:''}});
    }catch{console.warn('English translation retry deferred');}
    finally{busy=false;}
  }
  setInterval(retry,120000).unref();
}
module.exports={start,valid,repair};
