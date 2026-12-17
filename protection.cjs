const crypto=require('node:crypto');
const {TOTP}=require('otpauth');
const limits=new Map();
const lastCode=new Map();
setInterval(()=>{for(const [k,v] of limits)if(v.until<=Date.now())limits.delete(k)},60000).unref();
function allowWrites(req,res,next){
  if(!['POST','PUT','DELETE','PATCH'].includes(req.method))return next();
  const group=req.path==='/api/uploads'?'photo':req.path.startsWith('/api/automation/')?'ai':'write';
  const max={photo:25,ai:12,write:150}[group];
  const k=group+':'+(req.ips.at(-1)||req.socket.remoteAddress);
  const now=Date.now();
  let slot=limits.get(k);
  if(!slot||slot.until<=now){slot={count:0,until:now+60000};limits.set(k,slot)}
  if(++slot.count>max)return res.set('Retry-After',String(Math.ceil((slot.until-now)/1000))).status(429).json({error:'कृपया एक मिनट बाद फिर कोशिश करें।'});
  next();
}
function totpOK(secret,code,user='admin'){
  if(!secret)return true;
  try{
    if(typeof code!=='string'||!/^\d{6}$/.test(code))return false;
    const token=new TOTP({secret:secret.replace(/\s/g,'').toUpperCase()});
    const now=Date.now();
    const delta=token.validate({token:code,timestamp:now,window:1});
    const counter=Math.floor(now/30000)+delta;
    if(delta===null||counter<=(lastCode.get(user)||0))return false;
    lastCode.set(user,counter);
    return true;
  }catch{return false}
}
async function photo(dataUrl){
  const invalid=()=>Object.assign(Error('Valid JPG, PNG, WebP or GIF required (8 MB, 24 MP maximum).'),{status:400});
  const m=typeof dataUrl==='string'&&dataUrl.match(/^data:image\/(png|jpe?g|gif|webp);base64,([a-z0-9+/]+=*)$/i);
  if(!m)throw invalid();
  const input=Buffer.from(m[2],'base64');
  const limit=8*1024*1024;
  if(!input.length||input.length>limit)throw invalid();
  const sharp=require('sharp');
  const format=m[1].toLowerCase().replace(/^jpg$/,'jpeg');
  try{
    const img=sharp(input,{animated:format==='gif',failOn:'warning',limitInputPixels:24000000});
    const meta=await img.metadata();
    if(meta.format!==format||(meta.pages||1)>150||(format!=='gif'&&meta.pages>1))throw invalid();
    let output=await (format==='gif'?img.gif():img.rotate().resize(1600,1600,{fit:'inside',withoutEnlargement:true}).toFormat(format,{quality:90})).toBuffer();
    let savedFormat=format;
    if(format!=='gif' && output.length>100*1024){
      const compact=await img.clone().webp({quality:84,alphaQuality:100}).toBuffer();
      if(compact.length<output.length*0.9){
        output=compact;
        savedFormat='webp';
      }
    }
    if(output.length>limit)throw invalid();
    return {mimeType:'image/'+savedFormat,data:output.toString('base64'),size:output.length,filename:crypto.randomUUID()+'.'+savedFormat};
  }catch{throw invalid()}
}
module.exports={allowWrites,totpOK,photo};
