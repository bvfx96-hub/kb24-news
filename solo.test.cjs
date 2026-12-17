const test=require('node:test');
const assert=require('node:assert/strict');
const {thinDraft}=require('./report-check.js');
const {photo}=require('./protection.cjs');
const sharp=require('sharp');
test('AI drafts require more than repeated headline or summary',()=>{
 const body='रायपुर में नगर निगम ने शुक्रवार को तीन नए जल शोधन संयंत्र शुरू किए।';
 assert.ok(thinDraft({title:'रायपुर',body,summary:body}));
 assert.ok(thinDraft({title:'रायपुर',body:'रायपुर में अपडेट।'}));
 assert.equal(thinDraft({title:'तीन संयंत्र शुरू',body}),false);
});
test('Large RGB upload uses smaller WebP with matching name and dimensions',async()=>{
 const raw=Buffer.alloc(768*512*3);
 require("node:crypto").randomFillSync(raw);
 const png=await sharp(raw,{raw:{width:768,height:512,channels:3}}).png({compressionLevel:0}).toBuffer();
 const saved=await photo('data:image/png;base64,'+png.toString('base64'));
 assert.equal(saved.mimeType,'image/webp');
 assert.match(saved.filename,/\.webp$/);
 assert.ok(saved.size<png.length);
 assert.equal((await sharp(Buffer.from(saved.data,'base64')).metadata()).width,768);
});
