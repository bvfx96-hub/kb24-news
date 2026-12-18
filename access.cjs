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
        !(req.method === "POST" && ["/push/subscribe", "/news-analytics/click"].includes(path))) return deny();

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
      const warn=(event)=>app.locals.recordLogin?.({
        at:new Date(),event,role:"Login",device:String(req.get("User-Agent")||"").slice(0,160)
      });
      if (++bucket.count > 10) {
        if(bucket.count===11)warn("limited");
        res.set("Retry-After",String(Math.ceil((bucket.until-now)/1000)));
        return res.status(429).json({ error: "Too many attempts. Please wait." });
      }
      const failed=()=>{
        if(bucket.count===1 || bucket.count===5) warn("failed");
        return deny();
      };
      const { username, password } = req.body || {};
      const admin = ["admin", "superadmin"].includes(username);
      const marketing=!admin && username!=="reporter";
      if(typeof username!=="string"||typeof password!=="string"||username.length>128||password.length>4096)return failed();
      if(req.body.loginMode && req.body.loginMode!==(admin?'admin':'report'))
        return failed();
      let version;
      if(marketing){
        try{version=await app.locals.marketingLogin(username,password)}catch{return res.sendStatus(503)}
        if(!version)return failed();
      }
      const expected = admin ? process.env.KJ_ADMIN_PASSWORD : process.env.KJ_REPORTER_PASSWORD;
      if (!marketing && (!expected || expected.length < 16 ||
          process.env.KJ_ADMIN_PASSWORD === process.env.KJ_REPORTER_PASSWORD ||
          typeof password !== "string" || !crypto.timingSafeEqual(digest(expected), digest(password)))) return failed();
      const secret=marketing?null:admin?process.env.KJ_ADMIN_TOTP_SECRET:process.env.KJ_REPORTER_TOTP_SECRET;
      if(!require('./protection.cjs').totpOK(secret,req.body?.otp,admin?'admin':'reporter')){if(bucket.count===1||bucket.count===5)warn('otp');return res.status(401).json({otp:true,error:'Authenticator code required'})}
      app.locals.recordLogin?.({at:new Date(),role:marketing?'Reporter '+username:admin?'Admin':'Reporter',device:String(req.get('User-Agent')||'').slice(0,180),twoFactor:Boolean(secret)});
      attempts.delete(ip);
      sessions.delete(id);
      const token = crypto.randomBytes(32).toString("hex");
      const account = marketing ? {username,role:"reporter",name:"News Reporter"} : { username, twoFactor: Boolean(secret), role: admin ? "superadmin" : "reporter", name: admin ? "Super Admin" : "News Reporter" };
      const maxAge = 8 * 3600000;
      sessions.set(token, { user: account, version, until: now + maxAge });
      res.cookie(cookie, token, { maxAge, httpOnly: true, secure: true, sameSite: "strict", path: "/" });
      return res.json({ user: account });
    }
    if (user?.role === "superadmin") return next();
    res.locals.publicReader = true;
    if (read && /^\/(?:taxonomy|site-settings|ads|uploads\/[^/]+|web-story-bookend\/[^/]+|search|news(?:\/(?:search|trending|(?:district|category)\/[^/]+))?)$/.test(path)) {
      if (Object.values(req.query).some(value => typeof value !== "string")) return deny();
      req.query.status = "published";
      delete req.query.all;
      delete req.query.includeAll;
      return next();
    }
    if (req.method === "POST") {
      if (["/push/subscribe", "/news-analytics/click"].includes(path)) return next();
      if (user?.role === "reporter") {
        if (path === "/uploads") return next();
        if (path === "/manual-news") {
          res.locals.submittedBy=user.username;
          const allowed=['title','titleHi','titleEn','body','bodyHi','bodyEn','summary','summaryHi','summaryEn','category','city','image','sourceImage','imageCredit','metaTitle','metaDescription','slug','language'];
          req.body=Object.fromEntries(allowed.filter(k=>typeof req.body?.[k]==='string').map(k=>[k,req.body[k]]));
          if(!req.body.titleHi?.trim()||!req.body.bodyHi?.trim())return res.status(400).json({error:'हेडलाइन और पूरी खबर लिखें।'});
          req.body = { ...req.body, status: "pending", featured: false, trending: false, breaking: false, automated: false };
          return next();
        }
      }
    }
    return deny();
  });
}
module.exports = installAccess;
