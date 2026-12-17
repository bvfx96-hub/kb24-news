const test=require('node:test'),assert=require('node:assert/strict');
const {slug,unique}=require('./editorial.js');
test('new slugs preserve words, digits and English overrides',()=>{
 assert.equal(slug('विधानसभा हिंसा'), 'vidhaanasabhaa-hinsaa');
 assert.equal(slug('India vs Sri Lanka | Rohit Sharma १७९ Runs'),'india-vs-sri-lanka-rohit-sharma-179-runs');
 assert.match(slug('छत्तीसगढ़ की ख़बर'),/^[a-z]+(-[a-z]+)*$/);
});
test('deduplicate place labels without merging distinct categories',()=>{
 assert.deepEqual(unique(['Durg','DURG ','']),['Durg']);
 assert.deepEqual(unique(['Crime','Chhattisgarh']),['Crime','Chhattisgarh']);
});
