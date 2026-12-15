const test=require('node:test');
const assert=require('node:assert/strict');
const {campaign,active,review,publishDue}=require('./studio.cjs');
test('Campaign expiry follows Indian midnight',()=>{
 const ad={enabled:true,...campaign({startDay:'2026-05-01',endDay:'2026-05-01'})};
 assert.ok(active(ad,Date.parse('2026-05-01T18:29:59Z')));
 assert.ok(!active(ad,Date.parse('2026-05-01T18:30:00Z')));
 assert.throws(()=>campaign({startDay:'2026-02-30'}));
 assert.throws(()=>campaign({fee:-1}));
});
test('Review before scheduling',()=>{
 const doc={status:'published'};
 assert.throws(()=>review(doc,{}));
 review(doc,{review:{facts:true,rights:true,credit:'Original',source:'Interview',when:new Date(Date.now()+60000)}});
 assert.equal(doc.status,'scheduled');assert.equal(doc.publishedAt,null);
 assert.throws(()=>review({status:'scheduled'},{}));
});
test('Queue claims due items only and notifies once',async()=>{
 let calls=0;
 await publishDue({findOneAndUpdate:async(query,op)=>{
   assert.equal(query.status,'scheduled');assert.ok(query.scheduledAt.$lte instanceof Date);
   assert.equal(op.$set.status,'published');return calls?null:{title:'Test'};
 }},async()=>{calls++});
 assert.equal(calls,1);
});
