const {randomBytes,scrypt,timingSafeEqual}=require('node:crypto');
const derive=require('node:util').promisify(scrypt);
const {ObjectId}=require('mongodb');
const valid=id=>typeof id==='string'&&/^[a-z][a-z0-9._-]{2,39}$/.test(id)&&!['admin','reporter','superadmin'].includes(id);
const direct={adsenseCode:{$in:[null,'']}};
const projection={title:1,clientName:1,enabled:1,position:1,target:1,fee:1,paid:1,startDay:1,endDay:1,impressions:1,clicks:1};
module.exports=function marketing(app,requireDatabase,collections){
  app.locals.marketingLogin=async(id,password)=>{
    if(!valid(id)||typeof password!=='string'||password.length<16||password.length>128)return;
    const row=await collections().accounts?.findOne({_id:id});
    if(!row)return;
    const key=await derive(password,row.salt,64);
    if(timingSafeEqual(key,Buffer.from(row.hash,'hex')))return row.salt;
  };
  app.locals.marketingActive=async(id,version)=>Boolean(version&&await collections().accounts?.findOne({_id:id,salt:version},{projection:{_id:1}}));
  const route=fn=>[requireDatabase,(req,res,next)=>fn(req,res,collections()).catch(next)];
  app.get('/api/marketing-users',...route(async(req,res,{accounts})=>{
    const rows=await accounts.find({},{projection:{_id:1}}).sort({_id:1}).toArray();
    res.json(rows.map(x=>x._id));
  }));
  app.post('/api/marketing-users',...route(async(req,res,{accounts})=>{
    const {username,password}=req.body||{};
    if(!valid(username)||typeof password!=='string'||password.trim().length<16||password.length>128||
       [process.env.KJ_ADMIN_PASSWORD,process.env.KJ_REPORTER_PASSWORD].includes(password))
      return res.status(400).json({error:'अलग ID और 16–128 अक्षर का नया पासवर्ड दें।'});
    const salt=randomBytes(24).toString('hex');
    const hash=(await derive(password,salt,64)).toString('hex');
    try{await accounts.insertOne({_id:username,salt,hash,createdAt:new Date()})}
    catch(e){if(e.code===11000)return res.status(409).json({error:'यह ID पहले से है।'});throw e}
    res.status(201).json({username});
  }));
  app.delete('/api/marketing-users/:id',...route(async(req,res,{accounts})=>{
    if(!valid(req.params.id))return res.sendStatus(400);
    await accounts.deleteOne({_id:req.params.id});
    res.sendStatus(204);
  }));
  app.get('/api/marketing/ads',...route(async(req,res,{ads})=>{
    res.json(await ads.find(direct,{projection}).sort({updatedAt:-1}).toArray());
  }));
  for(const method of ['patch','delete']){
    app[method]('/api/marketing/ads/:id',...route(async(req,res,{ads})=>{
      if(!/^[a-f0-9]{24}$/i.test(req.params.id))return res.sendStatus(400);
      const filter={_id:new ObjectId(req.params.id),...direct};
      if(method==='patch'){
        if(typeof req.body?.enabled!=='boolean'||Object.keys(req.body).length!==1)return res.sendStatus(400);
        const result=await ads.updateOne(filter,{$set:{enabled:req.body.enabled,updatedAt:new Date()}});
        return res.sendStatus(result.matchedCount?204:404);
      }
      if(req.body?.confirm!==req.params.id)return res.sendStatus(400);
      const result=await ads.deleteOne(filter);
      res.sendStatus(result.deletedCount?204:404);
    }));
  }
};
