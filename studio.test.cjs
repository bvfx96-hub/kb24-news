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
const {numbers,googleSettings,adUnit,publicArticle}=require('./studio.cjs');
test('Hindi, English and lakh formatting compare consistently',()=>{
 assert.deepEqual(numbers('₹१,२३,४५६ 123456 २०.५ और 20.5'),['123456','20.5']);
});
test('Public feed hides internal review fields and preserves story text',()=>{
 const item=publicArticle({author:'Khabri Junction Desk',body:'Khabri Junction',reviewNotes:'x',sourceNumbers:[1],review:{},translationError:'x'});
 assert.deepEqual(item,{author:'Comment बाज़ Desk',body:'Khabri Junction'});
});
test('Publisher configuration rejects markup and foreign accounts',()=>{
 const id='ca-pub-1234567890123456';
 assert.equal(googleSettings({GA_MEASUREMENT_ID:'G-ABC1234"'}).ga,'');
 assert.equal(googleSettings({ADSENSE_CLIENT_ID:id}).ads,id);
 assert.equal(adUnit('12345678',''),'');
 assert.equal(adUnit('<ins data-ad-client="ca-pub-0000000000000000" data-ad-slot="12345678">',id),'');
 assert.match(adUnit('12345678',id),/data-cb-unit/);
 assert.doesNotMatch(adUnit('<script>x()</script><ins data-ad-slot="12345678">',id),/script/);
});
