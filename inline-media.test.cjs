const test=require('node:test');
const assert=require('node:assert/strict');
const media=require('./inline-media.js');
test('multiple media, captions, order, bilingual editing',()=>{
 const graphic=media.mark({kind:'Graphic',src:'a'.repeat(24),caption:'चार्ट | 20% [1]',credit:'Desk'});
 const video=media.mark({kind:'YouTube',src:'https://youtube.com/shorts/abcdefghijk?x=4'});
 const link=media.mark({kind:'Source',src:'https://example.org/?tag=%7C&a=2'});
 const {body,items}=media.parse('पहला।\n\n'+graphic+'\n'+video+'\nदूसरा। '+link);
 assert.equal(body,'पहला। दूसरा।');
 const data=media.validate({hi:items});
 const row=media.hydrate({bodyHi:body,bodyEn:'Article',inlineMedia:data});
 assert.deepEqual(media.parse(row.bodyHi),{body,items});
 assert.equal(row.bodyEn,'Article');
 const html=media.split(body,items).map(x=>typeof x==='string'?x:media.render(x)).join('');
 assert.match(html,/पहला।.*img.*चार्ट \| 20% \[1\].*iframe.*youtube-nocookie.com\/embed\/abcdefghijk.*दूसरा।.*example.org/);
});
test('safe URLs, caption escaping and old text',()=>{
 for(const [kind,src] of [['Source','javascript:alert(1)'],['YouTube','https://youtube.com.example.org/watch?v=abcdefghijk'],['Photo','https://example.org/x']])assert.throws(()=>media.mark({kind,src}));
 assert.throws(()=>media.parse('[[CB:Photo|bad]]'));
 assert.ok(!media.render({kind:'Photo',src:'e'.repeat(24),caption:'<script>'}).includes('<script>'));
 const body='first\n\nsecond';
 assert.equal(media.parse(body).body,body);
});
