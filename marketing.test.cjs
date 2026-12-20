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
 const locks=new Map();
 const store={
   findOne:async q=>locks.get(q._id),
   insertOne:async row=>{if(locks.has(row._id))throw {code:11000};locks.set(row._id,row)},
   updateOne:async(q,u)=>{
     if(!locks.has(q._id)||locks.get(q._id).revision!==q.revision)return {matchedCount:0};
     locks.set(q._id,{...locks.get(q._id),...u.$set});return {matchedCount:1};
   },
   deleteOne:async q=>({deletedCount:locks.get(q._id)?.revision===q.revision && locks.delete(q._id)?1:0})
 };
 app.locals.loginStore=()=>store;
 app.locals.reporterExists=async id=>people.has(id);
 app.use(express.json());
 require('./access.cjs')(app);
 require('./marketing.cjs')(app,(req,res,next)=>next(),()=>({accounts,ads}));
 return {app,ad,people,locks};
}
module.exports=fixture;
if(!process.env.KB24_UI_FIXTURE)test('Reporter submission requires approval, ads stay admin-only, revocation ends sessions',async t=>{
 const {app,ad,people}=fixture();
 app.post('/api/uploads',(req,res)=>res.sendStatus(201));
 app.post('/api/manual-news',(req,res)=>res.json({...req.body,by:res.locals.submittedBy}));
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
 assert.equal((await call(staff,'uploads','POST',{})).status,201);
 assert.equal((await (await call(staff,'session')).json()).user.role,'reporter');
 for(const url of [users,'studio','editor/export','login-history','admin/dashboard'])assert.equal((await call(staff,url)).status,403);
 for(const url of [users,'news','ads','admin/clear-posts'])assert.equal((await call(staff,url,'POST',{})).status,403);
 for(const [url,m] of [[list,'GET'],[item,'PATCH'],[item,'DELETE'],['manual-news','GET'],['manual-news/123','PUT'],['manual-news/123','DELETE']])assert.equal((await call(staff,url,m)).status,403);
 const draft=await (await call(staff,'manual-news','POST',{titleHi:'रायपुर',bodyHi:'रिपोर्ट',status:'published',submittedBy:'admin',review:{facts:true},scheduledAt:new Date(),featured:true})).json();
 assert.equal(draft.status,'pending');assert.equal(draft.by,member.username);
 assert.equal(draft.featured,false);assert.equal(draft.review,undefined);assert.equal(draft.scheduledAt,undefined);
 assert.equal((await (await call(owner,list)).json())[0].clicks,7);
 assert.equal((await call(owner,item,'PATCH',{enabled:false})).status,204);
 assert.equal((await call(owner,item,'DELETE',{confirm:String(ad._id)})).status,204);
 assert.equal((await call(owner,users+'/'+member.username,'DELETE')).status,204);
 assert.equal((await call(staff,list)).status,401);
});

if(!process.env.KB24_UI_FIXTURE)test('Three incorrect passwords lock both admin aliases for six hours, not the reporter',async t=>{
 const {app,locks}=fixture(),events=[];
 app.locals.recordLogin=row=>events.push(row);
 const server=app.listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));t.after(()=>server.close());
 const password=process.env.KJ_ADMIN_PASSWORD=randomUUID(),reporter=process.env.KJ_REPORTER_PASSWORD=randomUUID();
 delete process.env.KJ_ADMIN_TOTP_SECRET;delete process.env.KJ_REPORTER_TOTP_SECRET;
 const login=(username,password)=>fetch('http://127.0.0.1:'+server.address().port+'/api/session',{method:'POST',headers:{'X-KJ-Request':'panel','Content-Type':'application/json'},body:JSON.stringify({username,password})});
 assert.equal((await login('admin','bad')).status,401);
 assert.equal((await login('admin',password)).status,200);
 const responses=await Promise.all(['admin','superadmin','admin'].map(id=>login(id,'wrong')));
 assert.deepEqual(responses.map(x=>x.status).sort(),[401,401,429]);
 const lock=locks.get('auth-lock:admin');
 assert.ok(Math.abs(lock.until-Date.now()-21600000)<5000);
 assert.equal((await login('superadmin',password)).status,429);
 assert.equal((await login('reporter',reporter)).status,200);
 assert.equal(events.filter(x=>x.event==='locked').length,1);
 assert.equal(JSON.stringify(events).includes(password),false);
 lock.until=new Date(Date.now()-100);
 assert.equal((await login('admin',password)).status,200);
 assert.equal(locks.size,0);
});
