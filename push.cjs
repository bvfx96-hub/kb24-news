const web = require('web-push');
const {createHash,ECDH} = require('node:crypto');
function valid(s){
  try {
    const url=new URL(s.endpoint);
    if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash||s.endpoint.length>2048||
       !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(url.hostname))return false;
    if(!/^[\w-]{87}$/.test(s.keys.p256dh)||!/^[\w-]{22}$/.test(s.keys.auth))return false;
    ECDH.convertKey(Buffer.from(s.keys.p256dh,'base64url'),'prime256v1');
    return true;
  }catch{return false}
}
function service(db,subscribers,send=web.sendNotification.bind(web)){
  const secrets=db.collection('webpush_credentials');
  async function keys(){
    let pair=await secrets.findOne({_id:'v1'});
    if(!pair){
      await secrets.updateOne({_id:'v1'},{$setOnInsert:web.generateVAPIDKeys()},{upsert:true});
      pair=await secrets.findOne({_id:'v1'});
    }
    return pair;
  }
  async function register(input){
    if(input.action==='key')return {publicKey:(await keys()).publicKey};
    const s=input.subscription;
    if(!valid(s))return null;
    const token='web:'+createHash('sha256').update(s.endpoint).digest('hex');
    if(input.action==='remove'){
      await subscribers.deleteOne({token,platform:'webpush','subscription.keys.auth':s.keys.auth});
      return {active:false};
    }
    if(input.action!=='add'||input.publicKey!==(await keys()).publicKey)return null;
    const now=new Date();
    await subscribers.updateOne({token},{$set:{platform:'webpush',subscription:{endpoint:s.endpoint,keys:{auth:s.keys.auth,p256dh:s.keys.p256dh}},active:true,updatedAt:now,language:input.language==='en'?'en':'hi',district:''},$setOnInsert:{createdAt:now}},{upsert:true});
    return {active:true};
  }
  async function broadcast(payload,filter={}){
    const query={...filter,platform:'webpush',active:true};
    const result={sent:0,failed:0};
    let pair;
    let path='/';
    try{const u=new URL(payload.url,'https://kj24-news.vercel.app');if(u.pathname.startsWith('/category/'))path=u.pathname}catch{}
    const message=JSON.stringify({title:String(payload.title).slice(0,180),body:String(payload.body||'').slice(0,220),path:path.slice(0,1100)});
    async function deliver(row){
      try{
        if(!valid(row.subscription))throw Error();
        await send(row.subscription,message,{TTL:3600,timeout:7000,vapidDetails:{subject:'mailto:khabrijunction24@gmail.com',publicKey:pair.publicKey,privateKey:pair.privateKey}});
        result.sent++;
      }catch(e){
        result.failed++;
        if([404,410].includes(e.statusCode))await subscribers.deleteOne({_id:row._id,updatedAt:row.updatedAt});
      }
    }
    let batch=[];
    for await(const row of subscribers.find(query)){
      pair ||= await keys();
      batch.push(deliver(row));
      if(batch.length===16){await Promise.all(batch);batch=[]}
    }
    await Promise.all(batch);
    return result;
  }
  return {register,broadcast};
}
module.exports={service,valid};
