const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const {randomUUID}=require('crypto');
const {ObjectId}=require('mongodb');
function fixture(){
 const app=express(),people=new Map();
 const accounts={
  findOne:async q=>{const row=people.get(q._id);return !q.salt||row?.salt===q.salt?row:null},
  insertOne:async row=>{if(people.has(row._id))throw {code:11000};people.set(row._id,row)},
  find:()=>({sort:()=>({toArray:async()=>[...people.values()]})}),
  deleteOne:async q=>people.delete(q._id)
 };
 const ad={_id:new ObjectId(),title:'Demo',clientName:'Sample',enabled:true,impressions:100,clicks:7,fee:200};
 const ads={
  find:(query,{projection})=>{assert.ok(query.adsenseCode);assert.ok(!projection.image&&!projection.adsenseCode);
    return {sort:()=>({toArray:async()=>ad.deleted?[]:[ad]})}},
  updateOne:async(q,u)=>{assert.ok(q.adsenseCode);assert.ok(q._id.equals(ad._id));Object.assign(ad,u.$set);return {matchedCount:1}},
  deleteOne:async q=>{assert.ok(q.adsenseCode);assert.ok(q._id.equals(ad._id));ad.deleted=true;return {deletedCount:1}}
 };
 app.use(express.json());
 require('./access.cjs')(app);
 require('./marketing.cjs')(app,(req,res,next)=>next(),()=>({accounts,ads}));
 return {app,ad,people};
}
module.exports=fixture;
if(!process.env.KB24_UI_FIXTURE)test('Marketing account creation, isolation, reports, ad actions and revocation',async t=>{
 const {app,ad,people}=fixture();
 const server=app.listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));t.after(()=>server.close());
 const admin=process.env.KJ_ADMIN_PASSWORD=randomUUID(),reporter=process.env.KJ_REPORTER_PASSWORD=randomUUID();
 delete process.env.KJ_ADMIN_TOTP_SECRET;delete process.env.KJ_REPORTER_TOTP_SECRET;
 const member={username:'sales01',password:randomUUID()};
 const call=(cookie,url,method='GET',body)=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+url,{method,headers:{cookie,'X-KJ-Request':'panel','Content-Type':'application/json'},body:JSON.stringify(body)});
 async function login(body){const r=await call('','session','POST',body);assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]}
 const owner=await login({username:'admin',password:admin});
 const editor=await login({username:'reporter',password:reporter});
 const users='marketing-users',list='marketing/ads',item=list+'/'+ad._id;
 assert.equal((await call('',list)).status,401);
 assert.equal((await call(editor,list)).status,403);
 assert.equal((await call(owner,users,'POST',{...member,username:'admin'})).status,400);
 assert.equal((await call(owner,users,'POST',member)).status,201);
 assert.ok(!JSON.stringify(people.get(member.username)).includes(member.password));
 assert.equal((await call(owner,users,'POST',member)).status,409);
 const staff=await login(member);
 for(const url of [users,'studio','editor/export','login-history','admin/dashboard'])assert.equal((await call(staff,url)).status,403);
 for(const url of [users,'news','ads','uploads','admin/clear-posts'])assert.equal((await call(staff,url,'POST',{})).status,403);
 assert.equal((await (await call(staff,list)).json())[0].clicks,7);
 assert.equal((await call(staff,item,'PATCH',{enabled:true,fee:0})).status,400);
 for(const enabled of [false,true]){assert.equal((await call(staff,item,'PATCH',{enabled})).status,204);assert.equal(ad.enabled,enabled)}
 assert.equal((await call(staff,item,'DELETE',{})).status,400);
 assert.equal((await call(staff,item,'DELETE',{confirm:String(ad._id)})).status,204);
 assert.ok(ad.deleted);
 assert.equal((await call(owner,users+'/'+member.username,'DELETE')).status,204);
 assert.equal((await call(staff,list)).status,401);
});
