const test=require('node:test'),assert=require('node:assert/strict');
const {blocks}=require('./article-format.js');
const html=s=>blocks(s).join('').replace(/ style="[^"]*"/g,'');
test('ODI sections, decimal overs and runs',()=>{
 const out=html('भारत ने सीरीज 2-1 से जीती। 1st ODI (13 दिसंबर, विशाखापत्तनम): श्रीलंका की जीत। भारत ने 49.5 ओवर में 340 रन बनाए। जवाब में श्रीलंका ने 42.1 ओवर में 345 रन बनाए। 2nd ODI (16 दिसंबर, बेंगलुरु): टीम इंडिया का पलटवार।');
 assert.match(out,/<h2>1st ODI .*?<\/h2>/);
 assert.match(out,/<strong>49.5 ओवर<\/strong>/);
 assert.match(out,/<strong>42.1 ओवर<\/strong>/);
 assert.equal(out.match(/<li>/g).length,2);
 assert.match(out,/<h2>2nd ODI/);
});
test('paragraphs, abbreviations, escaping, lists and manual emphasis',()=>{
 assert.equal(html('Dr. Singh arrived. He spoke. He left.'),'<p>Dr. Singh arrived. He spoke.</p><p>He left.</p>');
 assert.equal(html('एम. चिन्नास्वामी स्टेडियम। तापमान 23.5 डिग्री रहा।'),'<p>एम. चिन्नास्वामी स्टेडियम। तापमान 23.5 डिग्री रहा।</p>');
 assert.match(html('## अपडेट\n- **जानकारी**\n- <img>'),/<h2>अपडेट<\/h2><ul.*<strong>जानकारी<\/strong>.*&lt;img&gt;/);
 assert.match(html('भारत: 397 रन\nश्रीलंका: 301 रन'),/<ul.*<li>.*<li>/);
 assert.doesNotMatch(html('अस्पताल में बैठक हुई। डॉक्टरों ने बयान जारी किया।'),/<ul/);
});
test('bold boundaries keep Hindi vowel signs and nasalization attached',()=>{
 const input='273 रनों की साझेदारी। 10 ओवरों में 113 रन। ५ विकेटों से जीत। 2 करोड़ों में। 4 विकेटें।';
 const output=html(input);
 for(const phrase of ['273 रनों','10 ओवरों','113 रन','५ विकेटों','2 करोड़ों','4 विकेटें']){
   assert.ok(output.includes('<strong>'+phrase+'</strong>'),phrase);
 }
 assert.doesNotMatch(output,/<\/strong>\p{M}/u);
 assert.doesNotMatch(html('3 रनवे और 5 ओवरब्रिज।'),/<strong>/);
 assert.match(html('**273 रन**ों की साझेदारी।'),/<strong>273 रनों<\/strong>/);
});
