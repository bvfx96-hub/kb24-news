const security=require('./security.cjs');
const crypto = require("node:crypto");
const attempts = new Map();
const sessions = new Map();
const cookie = "__Host-kj";
const digest = value => crypto.createHash("sha256").update(value).digest();
const expired = (map, now) => {
  for (const [key, item] of map) if (item.until <= now) map.delete(key);
};
setInterval(() => {
  expired(attempts, Date.now());
  expired(sessions, Date.now());
}, 60000).unref();

function sessionId(req) {
  return req.headers.cookie?.split(/;\s*/).find(v => v.startsWith(cookie + "="))?.slice(cookie.length + 1);
}

const LOCK_MS = 6 * 60 * 60 * 1000;
const {isIP} = require('node:net');

async function loginInfo(req, username, ip) {
  const clean = value => String(value || '').replace(/[\x00-\x1f\x7f]/g,' ').slice(0,160);
  const reported = clean(req.get('x-vercel-forwarded-for')).split(',')[0].trim();
  const city = clean(req.get('x-vercel-ip-city'));
  let place = city;
  try { place = clean(decodeURIComponent(city)); } catch {}
  return {
    username:typeof username==='string' && /^[a-z0-9._-]{1,40}$/i.test(username) ? username : 'unknown',
    ip:isIP(reported) ? reported : ip, viaProxy:Boolean(isIP(reported)),
    place:await security.locate(isIP(reported)?reported:ip,place,clean(req.get('x-vercel-ip-country-region')),clean(req.get('x-vercel-ip-country'))),
    device:clean(req.get('user-agent'))
  };
}

// One document per account. Compare and swap prevents concurrent requests from losing failures.
async function loginAttempt(store, key, outcome) {
  const _id='auth-lock:'+key;
  for(let i=0;i<8;i++){
    const row=await store.findOne({_id});
    const now=Date.now();
    if(row?.until > now) return {until:row.until};
    if(outcome==='check') return {};
    const filter={_id,revision:row?.revision ?? {$exists:false}};
    if(outcome==='success'){
      if(!row || (await store.deleteOne(filter)).deletedCount) return {};
      continue;
    }
    const count=(row?.until ? 0 : row?.count || 0)+1;
    const until=count>=3 ? new Date(now+LOCK_MS) : null;
    const next={count,until,revision:crypto.randomUUID()};
    try {
      if(!row) await store.insertOne({_id,...next});
      else if(!(await store.updateOne(filter,{$set:next})).matchedCount) continue;
      return {count,until,justLocked:Boolean(until)};
    } catch(e){ if(e.code!==11000)throw e; }
  }
  throw Error('Login state busy');
}

function installAccess(app) {
  app.use("/api", async (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    const id = sessionId(req);
    const entry = sessions.get(id);
    const user = entry?.until > Date.now() ? entry.user : null;
    const path = req.path.toLowerCase().replace(/\/+$/, "");
    const read = ["GET", "HEAD"].includes(req.method);
    const deny = () => res.status(user ? 403 : 401).json({ error: "Access denied" });
    if (!read && req.get("X-KJ-Request") !== "panel" &&
        !(req.method === "POST" && ["/push/subscribe", "/news-analytics/click", "/news-analytics/view"].includes(path))) return deny();
    if (Object.values(req.query).some(value => typeof value !== "string")) return deny();

    if(user?.role==='superadmin' && !(path==='/session'&&!read)){
      try{
        const store=app.locals.loginStore();
        const row=await security.policy(store);
        if(entry.epoch!==row?.epoch){
          sessions.delete(id);
          return path==='/session'?res.json({user:null}):res.status(401).json({error:'फिर लॉगिन करें।'});
        }
        if(path==='/session/security'){
          const info=await loginInfo(req,user.username,req.ips.at(-1)||req.socket.remoteAddress);
          return await security.manage(req,res,entry,store,row,event=>app.locals.recordLogin?.({...info,event,at:new Date(),role:'Admin'}));
        }
      }catch{return res.status(503).json({error:'सुरक्षा सेटिंग उपलब्ध नहीं है।'})}
    }
    if(path==='/session/security')return deny();
    if(user?.role==='reporter' && entry.version && !(path==='/session' && req.method!=='GET')){
      try{
        if(!await app.locals.marketingActive(user.username,entry.version)){
          sessions.delete(id);
          return res.status(401).json({error:"Access revoked"});
        }
      }catch{return res.sendStatus(503)}
    }
    if (path === "/session") {
      if (read) return res.json({ user });
      if (req.method === "DELETE") {
        sessions.delete(id);
        res.clearCookie(cookie, { secure: true, httpOnly: true, sameSite: "strict", path: "/" });
        return res.sendStatus(204);
      }
      if (req.method !== "POST") return deny();
      const now = Date.now();
      const ip = req.ips.at(-1) || req.socket.remoteAddress;
      let bucket = attempts.get(ip);
      if (!bucket || bucket.until <= now) {
        bucket = { count: 0, until: now + 600000 };
        attempts.set(ip, bucket);
      }
      const { username,password }=req.body || {};
      const admin = ["admin", "superadmin"].includes(username);
      const marketing=!admin && username!=="reporter";
      const info=await loginInfo(req,username,ip);
      const log=(event,extra={})=>app.locals.recordLogin?.({
        ...info,at:new Date(),role:admin?'Admin':'Reporter',event,...extra
      });
      if (++bucket.count > 10) {
        if(bucket.count===11)log("limited");
        res.set("Retry-After",String(Math.ceil((bucket.until-now)/1000)));
        return res.status(429).json({ error: "Too many attempts. Please wait." });
      }
      if(typeof username!=="string" || typeof password!=="string" || !password || password.length>4096 ||
          !/^[a-z][a-z0-9._-]{2,39}$/.test(username) ||
          (req.body.loginMode && req.body.loginMode!==(admin?'admin':'report'))){
        log('invalid');return deny();
      }
      const key=admin?'admin':username;
      const locked=state=>{
        if(state.justLocked)log('locked',{until:state.until,count:3});
        else log('blocked',{until:state.until});
        res.set('Retry-After',String(Math.max(1,Math.ceil((state.until-Date.now())/1000))));
        return res.status(429).json({error:'लॉगिन लॉक है। '+state.until.toLocaleString('hi-IN',{timeZone:'Asia/Kolkata'})+' IST के बाद कोशिश करें।'});
      };
      let version,secret,policy,newDevice,recovered=false;
      try {
        const store=app.locals.loginStore?.();
        if(!store) return res.sendStatus(503);
        if(marketing && !(await app.locals.reporterExists(username))){
          log('failed');return deny();
        }
        const state=await loginAttempt(store,key,'check');
        if(state.until)return locked(state);
        const expected=admin?process.env.KJ_ADMIN_PASSWORD:process.env.KJ_REPORTER_PASSWORD;
        if(!marketing && (!expected || expected.length<16 || process.env.KJ_ADMIN_PASSWORD===process.env.KJ_REPORTER_PASSWORD))return deny();
        if(marketing)version=await app.locals.marketingLogin(username,password);
        if(marketing ? !version : !crypto.timingSafeEqual(digest(expected),digest(password))){
          const failure=await loginAttempt(store,key,'failure');
          if(failure.until)return locked(failure);
          log('failed',{count:failure.count});
          return deny();
        }
        secret=marketing?null:admin?process.env.KJ_ADMIN_TOTP_SECRET:process.env.KJ_REPORTER_TOTP_SECRET;
        policy=admin?await security.policy(store):null;
        const otp=req.body?.otp;
        const managed=policy?.box&&!secret;
        if(managed)secret=true;
        if(managed ? !await security.verify(store,policy,password,otp) : !require('./protection.cjs').totpOK(secret,otp,key)){
          if(otp){
            const failure=await loginAttempt(store,key,'failure');
            if(failure.until)return locked(failure);
          }
          log('otp');return res.status(401).json({otp:true,error:'Authenticator code required'});
        }
        recovered=Boolean(managed&&otp?.length===20);
        const result=await loginAttempt(store,key,'success');
        if(result.until)return locked(result);
      } catch { return res.sendStatus(503); }
      attempts.delete(ip);
      sessions.delete(id);
      const token = crypto.randomBytes(32).toString("hex");
      const account = marketing ? {username,role:"reporter",name:"News Reporter"} : { username, twoFactor: Boolean(secret), role: admin ? "superadmin" : "reporter", name: admin ? "Super Admin" : "News Reporter" };
      const maxAge = 8 * 3600000;
      sessions.set(token, { user: account, version, epoch:policy?.epoch, until: now + maxAge });
      res.cookie(cookie, token, { maxAge, httpOnly: true, secure: true, sameSite: "strict", path: "/" });
      try{newDevice=await security.device(req,res,app.locals.loginStore(),key)}catch{newDevice=true}
      log('success',{twoFactor:Boolean(secret),newDevice,recovered});
      return res.json({ user: account });
    }
    if (user?.role === "superadmin") return next();
    res.locals.publicReader = true;
    if (read && /^\/(?:taxonomy|site-settings|ads|uploads\/[^/]+|web-story-bookend\/[^/]+|search|news(?:\/(?:search|trending|(?:district|category)\/[^/]+))?)$/.test(path)) {
      req.query.status = "published";
      delete req.query.all;
      delete req.query.includeAll;
      return next();
    }
    if (req.method === "POST") {
      if (["/push/subscribe", "/news-analytics/click", "/news-analytics/view"].includes(path)) return next();
      if (user?.role === "reporter") {
        if (path === "/uploads") return next();
        if (path === "/manual-news") {
          res.locals.submittedBy=user.username;
          const allowed=['title','titleHi','titleEn','body','bodyHi','bodyEn','summary','summaryHi','summaryEn','category','city','image','sourceImage','imageCredit','metaTitle','metaDescription','slug','language'];
          const inlineMedia=req.body?.inlineMedia;
          req.body=Object.fromEntries(allowed.filter(k=>typeof req.body?.[k]==='string').map(k=>[k,req.body[k]]));
          if(!req.body.titleHi?.trim()||!req.body.bodyHi?.trim())return res.status(400).json({error:'हेडलाइन और पूरी खबर लिखें।'});
          req.body = { ...req.body, inlineMedia, status: "pending", featured: false, trending: false, breaking: false, automated: false };
          return next();
        }
      }
    }
    return deny();
  });
}
module.exports = installAccess;
