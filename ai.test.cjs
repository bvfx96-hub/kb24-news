const {test}=require('node:test');
const assert=require('node:assert/strict');
const {client}=require('./ai.cjs');
for(const [status,code,reason] of [[401,'invalid_api_key','key'],[429,'insufficient_quota','quota'],[429,'rate_limit_exceeded','rate'],[403,'forbidden','permission'],[503,'busy','provider']]){
 test('Stops repeated calls and sanitizes '+reason,async()=>{
  let count=0;
  const c=client({key:'test',model:'gpt-5.2',send:async()=>++count===1?Response.json({error:{code,message:'secret'}},{status}):Response.json({output_text:'OK'})});
  await assert.rejects(c.run({},'article'),{aiFailure:reason});
  await assert.rejects(c.run({},'translation'),{aiFailure:reason});
  assert.equal(count,1);assert(!JSON.stringify(c.current()).includes('secret'));
  await c.run({},'test',true);assert(!c.current().reason);
 });
}
test('Uses alternate model only for model_not_found',async()=>{
 const models=[];
 const c=client({key:'test',model:'gpt-5.2',send:async(_,req)=>{
  models.push(JSON.parse(req.body).model);
  return models.length===1?Response.json({error:{code:'model_not_found'}},{status:404}):Response.json({output_text:'OK'});
 }});
 await c.run({},'article');assert.deepEqual(models,['gpt-5.2','gpt-4.1-mini']);
});
