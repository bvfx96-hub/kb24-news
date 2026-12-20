const crypto=require('node:crypto');
const {Secret,TOTP}=require('otpauth');
const hash=v=>crypto.createHash('sha256').update(v).digest('hex');
const random=()=>crypto.randomBytes(24).toString('hex');
const policyId='security:admin';
const policy=store=>store.findOne({_id:policyId});
const envSecret=()=>process.env.KJ_ADMIN_TOTP_SECRET;
const derive=require('node:util').promisify(crypto.scrypt);
async function seal(secret,password){
  const salt=random(), iv=crypto.randomBytes(12);
  const cipher=crypto.createCipheriv('aes-256-gcm',await derive(password,salt,32),iv);
  const data=Buffer.concat([cipher.update(secret,'utf8'),cipher.final()]);
  return {salt,iv:iv.toString('hex'),tag:cipher.getAuthTag().toString('hex'),data:data.toString('hex')};
}
async function open(box,password){
  const decipher=crypto.createDecipheriv('aes-256-gcm',await derive(password,box.salt,32),Buffer.from(box.iv,'hex'));
  decipher.setAuthTag(Buffer.from(box.tag,'hex'));
  return Buffer.concat([decipher.update(Buffer.from(box.data,'hex')),decipher.final()]).toString();
}
function counter(secret,code){
  if(typeof code!=='string'||!/^\d{6}$/.test(code))return null;
  const now=Date.now();
  const delta=new TOTP({secret}).validate({token:code,timestamp:now,window:1});
  return delta===null?null:Math.floor(now/30000)+delta;
}
async function verify(store,row,password,code){
  if(typeof code!=='string')return false;
  const filter={_id:policyId,epoch:row.epoch};
  if(/^[a-f0-9]{20}$/i.test(code)){
    const recovery=hash(code.toLowerCase());
    return !!(await store.updateOne({...filter,recovery},{$pull:{recovery}})).modifiedCount;
  }
  let step;
  try{step=counter(await open(row.box,password),code)}catch{return false}
  return step!==null && !!(await store.updateOne({...filter,last:{$lt:step}},{$set:{last:step}})).modifiedCount;
}
async function manage(req,res,entry,store,row,record){
  const fail=(error,status=400)=>res.status(status).json({error});
  const {action,password,code}=req.body||{};
  const enabled=Boolean(row?.box||envSecret());
  if(req.method==='GET')return res.json({enabled,external:!!envSecret(),remaining:row?.recovery?.length});
  if(req.method!=='POST')return fail('अनुमति नहीं है।',403);
  const epoch=random();
  const filter={_id:policyId,epoch:row?.epoch??{$exists:false}};
  const change=async update=>{
    try{
      const result=await store.updateOne(filter,update,{upsert:!row});
      return result.matchedCount||result.upsertedCount;
    }catch(err){if(err.code!==11000)throw err;return false}
  };
  if(action==='revoke'){
    if(!await change({$set:{epoch}}))return fail('फिर लॉगिन करें।',409);
    record('revoked');
    return res.json({logout:true});
  }
  if(envSecret())return fail('2FA का प्रबंधन Render से होता है।');
  if(entry.blockUntil>Date.now())return fail('10 मिनट बाद फिर कोशिश करें।',429);
  const invalid=()=>{
    entry.errors=(entry.errors||0)+1;
    if(entry.errors>=3){entry.blockUntil=Date.now()+600000;entry.errors=0;delete entry.setup}
    return fail('पासवर्ड या कोड जाँचें। नया कोड आने पर फिर कोशिश करें।');
  };
  if(typeof password!=='string'||!password||password.length>4096||!process.env.KJ_ADMIN_PASSWORD||
      !crypto.timingSafeEqual(Buffer.from(hash(password)),Buffer.from(hash(process.env.KJ_ADMIN_PASSWORD))))return invalid();
  if(action==='start'&&!enabled){
    const secret=new Secret({size:20}).base32;
    const codes=Array.from({length:6},()=>crypto.randomBytes(10).toString('hex'));
    entry.setup={secret,recovery:codes.map(hash),expires:Date.now()+600000};
    return res.json({secret,codes});
  }
  if(action==='enable'&&!enabled){
    const setup=entry.setup;
    if(!setup||setup.expires<Date.now())return fail('सेटअप फिर शुरू करें।');
    const last=counter(setup.secret,code);
    if(last===null)return invalid();
    const box=await seal(setup.secret,password);
    if(!await change({$set:{epoch,box,last,recovery:setup.recovery}}))return fail('फिर लॉगिन करें।',409);
    delete entry.setup;
    record('enabled');
  }else if(action==='disable'&&row?.box){
    if(!await verify(store,row,password,code))return invalid();
    if(!await change({$set:{epoch},$unset:{box:'',last:'',recovery:''}}))return fail('फिर लॉगिन करें।',409);
    record('disabled');
  }else return fail('सेटिंग जाँचें।');
  entry.epoch=epoch;
  entry.user.twoFactor=action==='enable';
  entry.errors=0;
  return res.json({enabled:entry.user.twoFactor});
}
async function device(req,res,store,key){
  const name='__Host-cbDevice';
  const raw=req.headers.cookie?.split(/;\s*/).find(v=>v.startsWith(name+'='))?.slice(name.length+1);
  const valid=/^[a-f0-9]{48}$/.test(raw||'');
  const value=valid?raw:random(),fingerprint=hash(value);
  const _id='devices:'+key;
  const old=await store.findOne({_id});
  const known=valid&&old?.ids?.includes(fingerprint);
  if(!known)await store.updateOne({_id},{$push:{ids:{$each:[fingerprint],$slice:-20}}},{upsert:true});
  res.cookie(name,value,{maxAge:90*86400000,secure:true,httpOnly:true,sameSite:'strict',path:'/'});
  return !known;
}
const states='AN अंडमान और निकोबार|AP आंध्र प्रदेश|AR अरुणाचल प्रदेश|AS असम|BR बिहार|CH चंडीगढ़|CT छत्तीसगढ़|CG छत्तीसगढ़|DL दिल्ली|GA गोवा|GJ गुजरात|HR हरियाणा|HP हिमाचल प्रदेश|JK जम्मू और कश्मीर|JH झारखंड|KA कर्नाटक|KL केरल|LA लद्दाख|LD लक्षद्वीप|MP मध्य प्रदेश|MH महाराष्ट्र|MN मणिपुर|ML मेघालय|MZ मिज़ोरम|NL नागालैंड|OR ओडिशा|OD ओडिशा|PY पुडुचेरी|PB पंजाब|RJ राजस्थान|SK सिक्किम|TN तमिलनाडु|TG तेलंगाना|TS तेलंगाना|TR त्रिपुरा|UP उत्तर प्रदेश|UT उत्तराखंड|UK उत्तराखंड|WB पश्चिम बंगाल|DH दादरा और नगर हवेली और दमन और दीव'.split('|');
async function locate(ip,city,region,country){
  if((!city||!region||!country)&&require('node:net').isIP(ip)){
    try{
      const geo=await require('fast-geoip').lookup(ip.replace(/^::ffff:/,''));
      if(geo&&(!country||country===geo.country)){
        country ||= geo.country;
        if(!region||region===geo.region)city ||= geo.city;
        region ||= geo.region;
      }
    }catch{}
  }
  if(country==='IN')region=states.find(v=>v.startsWith(region+' '))?.slice(3)||region;
  if(/^[A-Z]{2}$/.test(country))country=new Intl.DisplayNames(['hi'],{type:'region'}).of(country);
  return [city,region,country].filter(Boolean).join(', ');
}
function readableDevice(ua){
  ua=String(ua||'');
  const os=/windows/i.test(ua)?'Windows':/android/i.test(ua)?'Android':/iphone|ipad/i.test(ua)?'iPhone/iPad':/mac os/i.test(ua)?'Mac':/linux/i.test(ua)?'Linux':'';
  const browser=/edg\//i.test(ua)?'Edge':/opr\/|opera/i.test(ua)?'Opera':/chrome\//i.test(ua)?'Chrome':/firefox\//i.test(ua)?'Firefox':/safari\//i.test(ua)?'Safari':'';
  return [browser,os].filter(Boolean).join(' · ')||'अज्ञात डिवाइस';
}
function message(entry){
  const stamp=d=>d.toLocaleString('hi-IN',{timeZone:'Asia/Kolkata'})+' IST';
  const event=({locked:'खाता 6 घंटे के लिए लॉक',enabled:'2FA चालू हुआ',disabled:'2FA बंद हुआ',revoked:'सभी डिवाइस से लॉगआउट'})[entry.event]||
    (entry.newDevice?'सावधान • नए ब्राउज़र से लॉगिन':'सफल लॉगिन');
  const warning=entry.newDevice||['disabled','locked'].includes(entry.event);
  const rows=[['खाता',entry.username+' ('+entry.role+')'],['समय',stamp(entry.at)],['अनुमानित स्थान',entry.place||'उपलब्ध नहीं'],['नेटवर्क IP',entry.ip],['ब्राउज़र',readableDevice(entry.device)]];
  if(entry.until)rows.push(['लॉक खुलेगा',stamp(entry.until)]);
  if(entry.recovered)rows.push(['सत्यापन','रिकवरी कोड इस्तेमाल हुआ']);
  const note=(entry.newDevice?'इस ब्राउज़र की पहचान नहीं हुई। कुकी मिटाने पर भी ऐसा हो सकता है। ':'')+'अगर यह आपने नहीं किया, तो अपने एडमिन पैनल में लॉगिन इतिहास जाँचें, सभी डिवाइस से लॉगआउट करें और पासवर्ड बदलें। स्थान IP पर आधारित है और गलत हो सकता है।';
  const esc=v=>String(v||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const html='<div lang="hi" style="font:16px/1.6 Arial,sans-serif;color:#11264a;max-width:540px;margin:auto;border:1px solid #dde4ef"><div style="background:#062453;color:white;padding:16px;border-bottom:4px solid #ffc400"><b>Comment बाज़</b> · सुरक्षा सूचना</div><div style="padding:18px"><h2 style="color:'+(warning?'#aa2818':'#046550')+'">'+event+'</h2>'+rows.map(([label,v])=>'<p style="overflow-wrap:anywhere"><b>'+label+'</b><br>'+esc(v)+'</p>').join('')+'<p style="background:#f1f5fb;padding:12px">'+note+'</p><small>IP location data by MaxMind GeoLite2 · www.maxmind.com</small></div></div>';
  return {subject:'Comment Baaz | '+event,html,text:[event,...rows.map(r=>r.join(' • ')),note].join('\n')};
}
module.exports={policy,manage,verify,device,locate,message,readableDevice};
