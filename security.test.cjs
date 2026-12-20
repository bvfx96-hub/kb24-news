const test=require('node:test'),assert=require('node:assert/strict');
const express=require('express');
const {TOTP}=require('otpauth');
const security=require('./security.cjs');
test('regional labels and safe alert HTML',async()=>{
 assert.equal(await security.locate('127.0.0.1','Durg','CT','IN'),'Durg, छत्तीसगढ़, भारत');
 const mail=security.message({event:'success',at:new Date(),device:'<img>',newDevice:true});
 assert.match(mail.subject,/नए ब्राउज़र/);
 assert.ok(!mail.html.includes('<img>'));
 assert.match(security.message({at:new Date(),event:'locked'}).subject,/6 घंटे/);
});
test('login, enrollment, single use factors, session revocation and lock',async t=>{
 const app=express(),db=new Map(),events=[];
 const password=process.env.KJ_ADMIN_PASSWORD=require('crypto').randomUUID();
 delete process.env.KJ_ADMIN_TOTP_SECRET;
 const store={
   findOne:({_id})=>structuredClone(db.get(_id)),
   insertOne:r=>db.set(r._id,r),
   deleteOne:({_id})=>({deletedCount:+db.delete(_id)}),
   updateOne(q,u,opts){
     const r=db.get(q._id)||{_id:q._id};
     if(!db.has(q._id)&&!opts?.upsert)return {};
     if(q.epoch&&q.epoch.$exists!==false&&q.epoch!==r.epoch)return {};
     if(q.last&&!(r.last<q.last.$lt))return {};
     if(q.recovery&&!r.recovery.includes(q.recovery))return {};
     Object.assign(r,u.$set);
     if(u.$push)r.ids=[...(r.ids||[]),...u.$push.ids.$each];
     if(u.$pull)r.recovery=r.recovery.filter(x=>x!==q.recovery);
     for(const k in u.$unset)delete r[k];
     db.set(q._id,r);
     return {modifiedCount:1,matchedCount:1};
   }
 };
 app.locals.loginStore=()=>store;
 app.locals.recordLogin=e=>events.push(e);
 app.use(express.json());
 require('./access.cjs')(app);
 const server=app.listen(0,'127.0.0.1');
 t.after(()=>server.close());
 await require('node:events').once(server,'listening');
 async function call(cookie,body,security=false){
   const result=await fetch('http://127.0.0.1:'+server.address().port+'/api/session'+(security?'/security':''),{
     method:body?'POST':'GET',headers:{cookie,'X-KJ-Request':'panel','Content-Type':'application/json'},
     body:body?JSON.stringify(body):undefined});
   return {status:result.status,...await result.json(),cookie:result.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')};
 }
 const login={username:'admin',password};
 assert.equal((await call('',null,true)).status,401);
 const a=await call('',login);
 assert.equal(a.status,200);
 assert.ok(events.at(-1).newDevice);
 const b=await call(a.cookie.split('; ')[1],login);
 assert.equal(events.at(-1).newDevice,false);
 const control=(action,code)=>call(b.cookie,{action,password,code},true);
 const setup=await control('start');
 assert.equal(setup.codes.length,6);
 assert.equal((await control('enable','bad')).status,400);
 const otp=new TOTP({secret:setup.secret}).generate();
 assert.equal((await control('enable',otp)).enabled,true);
 assert.ok(!JSON.stringify(db.get('security:admin')).includes(setup.secret));
 assert.equal((await call(a.cookie)).user,null);
 assert.equal((await call('',login)).otp,true);
 assert.equal((await call('',{...login,otp})).status,401);
 const recovered=await call('',{...login,otp:setup.codes[0]});
 assert.equal(recovered.user.twoFactor,true);
 assert.equal((await call('',{...login,otp:setup.codes[0]})).status,401);
 assert.equal((await control('revoke')).logout,true);
 for(const c of [b,recovered])assert.equal((await call(c.cookie)).user,null);
 const last=await call('',{...login,otp:setup.codes[1]});
 assert.equal((await call(last.cookie,{action:'disable',password,code:setup.codes[2]},true)).enabled,false);
 assert.equal((await call('',login)).status,200);
 for(const status of [401,401,429])assert.equal((await call('',{username:'admin',password:'incorrect'})).status,status);
 assert.ok(Math.abs(events.at(-1).until-Date.now()-21600000)<5000);
 assert.equal((await call('',login)).status,429);
});
