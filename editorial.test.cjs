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
const {suggest,placeKey}=require('./editorial.js');
test('separate topics from places, prioritize headline and avoid substring guesses',()=>{
 assert.deepEqual(suggest('रायपुर में चोरी'),{category:'Crime',city:'raipur',ambiguous:false});
 assert.equal(suggest('Durg cricket match','Health news from Raipur').city,'durg');
 assert.equal(suggest('दुर्गा पूजा').city,'');
 assert.equal(suggest('दुर्ग और रायपुर में बारिश').city,'');
 assert.equal(suggest('छत्तीसगढ़ में मौसम').city,'chhattisgarh');
 assert.equal(suggest('नई खबर','भिलाई में क्रिकेट मैच').category,'Sports');
 assert.equal(placeKey('MP Shahdol'),'shahdol');
});
