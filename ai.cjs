// Only controlled labels leave the client. Provider bodies can include credentials.
function issue(status,code){
  if(code==='insufficient_quota'||code==='billing_hard_limit_reached')return 'quota';
  if(status===401||code==='invalid_api_key')return 'key';
  if(status===403)return 'permission';
  if(code==='model_not_found'||status===404)return 'model';
  if(status===429)return 'rate';
  if(status>=500)return 'provider';
  if(status===0)return 'network';
  return 'request';
}
const hints={
 quota:'API का उपलब्ध कोटा और बिलिंग जाँचें।',
 key:'Render में OPENAI_API_KEY जाँचें।',
 permission:'API प्रोजेक्ट और मॉडल की अनुमति जाँचें।',
 model:'OPENAI_MODEL का नाम और मॉडल की उपलब्धता जाँचें।',
 rate:'अनुरोध सीमा लगी है। बाद में दोबारा जाँचें।',
 provider:'OpenAI सेवा में अस्थायी समस्या है।',
 network:'OpenAI से संपर्क नहीं हुआ।',
 request:'API ने अनुरोध अस्वीकार किया। मॉडल की सेटिंग जाँचें।',
 invalid:'जवाब अधूरा या अनुपयोगी था।',
 missing:'Render में OPENAI_API_KEY जोड़ें।'
};
function client({key,model,send=fetch,now=Date.now,report=async()=>{}}){
  let block=null,last=null;
  function fault(state){
    return Object.assign(new Error(state.message),{aiFailure:state.reason});
  }
  async function fail(status,reason,operation){
    const delay=({key:1800,quota:1800,permission:1800,model:1800,missing:1800,request:600})[reason]||90;
    last={status,reason,operation,at:new Date(now()),until:now()+delay*1000,
      message:'OpenAI '+(status||'')+' ['+reason+'] '+hints[reason]};
    block=last;
    await report(last);
    throw fault(last);
  }
  // Only share identical requests while they are running. Never cache a completed story.
  const pending=new Map();
  async function run(input,operation,probe=false){
    if(probe)return request(input,operation,true);
    const id=require('node:crypto').createHash('sha256').update(JSON.stringify([operation,input])).digest('hex');
    if(pending.has(id))return {...await pending.get(id),reused:true};
    const task=request(input,operation,false);
    pending.set(id,task);
    try{return await task}finally{pending.delete(id)}
  }
  async function request(input,operation,probe=false){
    if(!probe&&block?.until>now())throw fault(block);
    if(!key)return fail(0,'missing',operation);
    const models=[model];
    for(const selected of models){
      let response;
      try{
        response=await send('https://api.openai.com/v1/responses',{
          method:'POST',signal:AbortSignal.timeout(45000),
          headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
          body:JSON.stringify({...input,store:false,model:selected})
        });
      }catch{return fail(0,'network',operation)}
      const data=await response.json().catch(()=>null);
      if(!response.ok||data?.error){
        const code=data?.error?.code||data?.error?.type;
        if(code==='model_not_found'&&selected==='gpt-5.2'&&models.length===1){
          models.push('gpt-4.1-mini');continue;
        }
        return fail(response.status,issue(response.status,code),operation);
      }
      const text=data?.output_text||data?.output?.flatMap(p=>p.content||[]).map(p=>p.text||'').join('\n');
      if(!text?.trim()||data.status==='incomplete')return fail(response.status,'invalid',operation);
      const recovered=Boolean(block)||!last||last.model!==selected||probe;
      block=null;
      last={model:selected,operation,at:new Date(now()),message:'OpenAI API OK · '+selected};
      if(recovered)await report(last);
      return {...data,model:selected,output_text:text};
    }
  }
  return {run,current:()=>last};
}
module.exports={client,issue};
