const test=require('node:test');
const assert=require('node:assert/strict');
const {photo,totpOK,allowWrites}=require('./protection.cjs');
const {TOTP,Secret}=require('otpauth');
test('Authenticator when enabled requires a fresh valid code',()=>{
 const secret=new Secret({size:20});
 const code=new TOTP({secret}).generate();
 assert.ok(totpOK('',undefined));
 assert.equal(totpOK(secret.base32,''),false);
 assert.ok(totpOK(secret.base32,code));
 assert.equal(totpOK(secret.base32,code),false);
});
test('Image decoding rejects bad data and mismatched types, removes metadata',async()=>{
 const sharp=require('sharp');
 const input=await sharp({create:{width:8,height:8,channels:3,background:'blue'}}).png().withMetadata().toBuffer();
 const encoded=input.toString('base64');
 await assert.rejects(photo('data:image/png;base64,YWJj'));
 await assert.rejects(photo('data:image/jpeg;base64,'+encoded));
 const saved=await photo('data:image/png;base64,'+encoded);
 assert.equal(saved.mimeType,'image/png');
 assert.equal((await sharp(Buffer.from(saved.data,'base64')).metadata()).exif,undefined);
});
test('Automation quota does not block image uploads',()=>{
 const req={method:'POST',path:'/api/automation/run',ips:['test']};
 let blocked=0;
 const res={set(){return this},status(n){assert.equal(n,429);return this},json(){blocked++}};
 for(let i=0;i<13;i++)allowWrites(req,res,()=>{});
 allowWrites({...req,path:'/api/uploads'},res,()=>{});
 assert.equal(blocked,1);
});
