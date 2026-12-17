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
