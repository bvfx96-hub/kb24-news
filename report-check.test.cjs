const {test}=require('node:test');
const assert=require('node:assert/strict');
const {usableSource,incomplete}=require('./report-check.js');
test('Skip edition labels before AI generation',()=>{
 assert.equal(usableSource({title:'16122026 Raipur Main - 16 Dec 2026 - J 1'}),false);
 assert.equal(usableSource({title:'रायपुर: 16 दिसंबर 2026 से जुड़ी अपडेट'}),false);
 assert.equal(usableSource({title:'रायपुर में नगर निगम ने तीन नए जल शोधन संयंत्र शुरू किए'}),true);
});
test('Flag placeholder drafts without blocking concrete stories',()=>{
 assert.equal(incomplete({title:'रायपुर: 16 दिसंबर 2026 से जुड़ी अपडेट, रिपोर्ट के पूरे विवरण का इंतजार'}),true);
 assert.equal(incomplete({bodyHi:'उपलब्ध सामग्री में घटना/विषय के स्पष्ट तथ्य नहीं हैं।'}),true);
 assert.equal(incomplete({body:'CB_NEEDS_REPORT'}),true);
 assert.equal(incomplete({body:'रायपुर में तीन नए जल शोधन संयंत्र खुले।'}),false);
});
