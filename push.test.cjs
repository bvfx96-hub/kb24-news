const test=require('node:test'),assert=require('node:assert/strict');
const web=require('web-push');
const {service,valid}=require('./push.cjs');
const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{auth:require('crypto').randomBytes(16).toString('base64url'),p256dh:web.generateVAPIDKeys().publicKey}};
test('Accept browser keys only for supported HTTPS providers',()=>{
 assert.ok(valid(subscription));
 for(const endpoint of ['http://fcm.googleapis.com/test','https://example.com','https://fcm.googleapis.com.example.org/'])assert.equal(valid({...subscription,endpoint}),false);
});
test('Persistent public key, encrypted push, opt out and stale cleanup',async()=>{
 let pair,row,expired=false;
 const db={collection:()=>({findOne:async()=>pair,updateOne:async(_,u)=>pair=u.$setOnInsert})};
 const subs={updateOne:async(_,u)=>row=u.$set,deleteOne:async()=>row=null,find:()=>row?[row]:[]};
 const api=service(db,subs,async(s,msg,opt)=>{
   const request=web.generateRequestDetails(s,msg,opt);
   assert.ok(request.headers.Authorization);
   assert.ok(!request.body.includes('Local news'));
   if(expired)throw {statusCode:410};
 });
 const key=await api.register({action:'key'});
 assert.deepEqual(Object.keys(key),['publicKey']);
 assert.deepEqual(await service(db,subs).register({action:'key'}),key);
 const add={...key,action:'add',subscription};
 await api.register(add);
 assert.deepEqual(await api.broadcast({title:'Local news'}),{sent:1,failed:0});
 await api.register({action:'remove',subscription});
 assert.equal(row,null);
 await api.register(add);
 expired=true;
 assert.equal((await api.broadcast({title:'Local news'})).failed,1);
 assert.equal(row,null);
});
