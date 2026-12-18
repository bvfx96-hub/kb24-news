const test=require('node:test'), assert=require('node:assert/strict');
const {mix,feeds,videoOK,publicSlug}=require('./editions.cjs');
test('local priority and fixed batch',()=>{
 const local=Array(10).fill('local'),other=feeds.map(f=>({feedTopic:f.name}));
 assert.deepEqual(mix(local,other,8,0),local.slice(0,5).concat(other.slice(0,3)));
 assert.equal(mix(local,[],8,0).length,8);
 assert.equal(mix([],other,8,1800000)[0],other[1]);
});
test('only video links',()=>{
 for(const url of ['Reel','Video','javascript:void(0)','https://example.com/pic.jpg'])assert.equal(videoOK({url}),false);
 assert.ok(videoOK({url:'https://youtu.be/abcd'}));
});
test('legacy Hindi alias and existing clean link',()=>{
 const _id='a'.repeat(24);
 assert.equal(publicSlug({_id,slug:'व-ध',titleEn:'New Story'}),'new-story-kb'+_id);
 assert.equal(publicSlug({_id,slug:'old'}),'old');
});
const {classify,candidates}=require('./editions.cjs');
const taxonomy=require('./editorial.js');
test('reserves skip cloned primary news and prioritize extra information',()=>{
 const a={sourceUrl:'a',title:'news'},b={sourceUrl:'b',title:'title'},c={sourceUrl:'c',summary:'more facts'};
 assert.deepEqual(candidates([a],[{...a},b,c],1),[a,c,b]);
});
test('use only supported places and keep topic separate',()=>{
 const classifyTitle=title=>classify({title,summary:''},{title,summary:'',body:'',city:'durg'},taxonomy);
 assert.equal(classifyTitle('रायपुर और दुर्ग में बारिश').city,'');
 assert.equal(classifyTitle('रात का तापमान बढ़ा').category,'Weather');
 assert.equal(classifyTitle('रात का तापमान बढ़ा').city,'');
 assert.equal(classifyTitle('भिलाई में गबन').city,'bhilai');
 assert.equal(classifyTitle('भिलाई में गबन').category,'Crime');
 assert.equal(classifyTitle('महिला टीम खेलेगी वनडे').category,'Sports');
});
