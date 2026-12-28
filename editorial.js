const editorial = (() => {
  const map = {};
  for (const [letters, sounds] of [
    ['कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह','k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m y r l v sh sh s h'],
    ['अआइईउऊऋएऐओऔऑ','a aa i ee u oo ri e ai o au o'],
    ['ािीुूृेैोौॉंँः','aa i ee u oo ri e ai o au o n n h'],
    ['०१२३४५६७८९','0 1 2 3 4 5 6 7 8 9']
  ]) [...letters].forEach((letter,i)=>map[letter]=sounds.split(' ')[i]);
  function slug(value=''){
    const src=String(value).normalize('NFC').toLowerCase().replace(/[़\u200c\u200d]/g,'');
    let out='';
    for(let i=0;i<src.length;i++){
      const c=src[i];
      if(c==='्')continue;
      out+=map[c]??c;
      if(/[क-ह]/.test(c)&&/[क-ह]/.test(src[i+1]))out+='a';
    }
    return out.replace(/[^a-z0-9]+/g,'-').slice(0,90).replace(/^-+|-+$/g,'');
  }
  function unique(values){
    const seen=new Set();
    return values.filter(x=>{
      const key=String(x||'').trim().toLowerCase();
      if(!key||seen.has(key))return false;
      seen.add(key);return true;
    });
  }
  // Match complete words, including Devanagari vowel signs.
  const words=text=>String(text||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
  const topics={
    Crime:'हत्या चोरी लूट ठगी गिरफ्तार गिरफ्तारी बलात्कार अपराध धोखाधड़ी तस्करी डकैती murder crime theft robbery arrested fraud rape',
    Sports:'क्रिकेट मैच विकेट आईपीएल फुटबॉल हॉकी ओलंपिक पारी खेल cricket sports football ipl wicket wickets',
    Weather:'बारिश मौसम मानसून बारिश आंधी ओलावृष्टि लू weather rainfall monsoon forecast',
    Politics:'चुनाव विधानसभा लोकसभा राजनीति मतदान भाजपा कांग्रेस चुनावी संसद election elections politics bjp parliament',
    Education:'परीक्षा स्कूल शिक्षा बोर्ड विश्वविद्यालय कॉलेज exam exams school education university',
    Jobs:'नौकरी भर्ती रोजगार रिक्तियां recruitment jobs vacancy vacancies',
    Health:'स्वास्थ्य अस्पताल इलाज बीमारी टीकाकरण डेंगू सर्जरी hospital health surgery dengue vaccination',
    Agriculture:'किसान कृषि फसल धान खेती किसान किसानों farming farmers agriculture crop',
    Market:'शेयर सेंसेक्स निफ्टी sensex nifty stocks',
    Business:'कारोबार व्यापार अर्थव्यवस्था उद्योग business economy commerce',
    Technology:'तकनीक टेक्नोलॉजी स्मार्टफोन साइबर technology smartphone software',
    Entertainment:'मनोरंजन फिल्म बॉलीवुड सिनेमा entertainment bollywood movie',
    Astrology:'राशिफल ज्योतिष पंचांग horoscope astrology',
    Travel:'पर्यटन यात्रा पर्यटन travel tourism',
    World:'अंतरराष्ट्रीय विदेश international global',
    Events:'आयोजन महोत्सव समारोह festival event',
    Music:'संगीत गायक music singer',
    Fashion:'फैशन fashion',
    Lifestyle:'जीवनशैली lifestyle'
  };
  const places={
  "durg": [
    "Durg",
    "durg",
    "दुर्ग"
  ],
  "bhilai": [
    "Bhilai",
    "bhilai",
    "भिलाई"
  ],
  "raipur": [
    "Raipur",
    "raipur",
    "रायपुर"
  ],
  "bilaspur": [
    "Bilaspur",
    "bilaspur",
    "बिलासपुर"
  ],
  "balod": [
    "Balod",
    "balod",
    "बालोद"
  ],
  "baloda-bazar-bhatapara": [
    "Baloda Bazar-Bhatapara",
    "Baloda Bazar",
    "Bhatapara",
    "baloda bazar",
    "bhatapara",
    "baloda-bazar-bhatapara",
    "बलौदा बाजार-भाटापारा",
    "बलौदा बाजार",
    "भाटापारा",
    "बलौदाबाजार",
    "बलौदा बाजार"
  ],
  "balrampur-ramanujganj": [
    "Balrampur-Ramanujganj",
    "Balrampur",
    "Ramanujganj",
    "balrampur",
    "ramanujganj",
    "balrampur-ramanujganj",
    "बलरामपुर-रामानुजगंज",
    "बलरामपुर",
    "रामानुजगंज"
  ],
  "bastar": [
    "Bastar",
    "bastar",
    "jagdalpur",
    "बस्तर",
    "जगदलपुर"
  ],
  "bemetara": [
    "Bemetara",
    "bemetara",
    "बेमेतरा"
  ],
  "bijapur": [
    "Bijapur",
    "bijapur",
    "बीजापुर"
  ],
  "dantewada": [
    "Dantewada",
    "dantewada",
    "दंतेवाड़ा"
  ],
  "dhamtari": [
    "Dhamtari",
    "dhamtari",
    "धमतरी"
  ],
  "gariaband": [
    "Gariaband",
    "gariaband",
    "गरियाबंद"
  ],
  "gaurela-pendra-marwahi": [
    "Gaurela-Pendra-Marwahi",
    "Gaurela",
    "Pendra",
    "Marwahi",
    "gaurela",
    "pendra",
    "marwahi",
    "gaurela-pendra-marwahi",
    "गौरेला-पेंड्रा-मरवाही",
    "गौरेला",
    "पेंड्रा",
    "मरवाही"
  ],
  "janjgir-champa": [
    "Janjgir-Champa",
    "Janjgir",
    "Champa",
    "janjgir",
    "champa",
    "janjgir-champa",
    "जांजगीर-चांपा",
    "जांजगीर",
    "चांपा"
  ],
  "jashpur": [
    "Jashpur",
    "jashpur",
    "जशपुर"
  ],
  "kanker": [
    "Kanker",
    "kanker",
    "कांकेर"
  ],
  "kabirdham": [
    "Kawardha / Kabirdham",
    "Kawardha ",
    " Kabirdham",
    "kabirdham",
    "kawardha",
    "कवर्धा",
    "कवर्धा",
    "कबीरधाम",
    "Kawardha"
  ],
  "khairagarh-chhuikhadan-gandai": [
    "Khairagarh-Chhuikhadan-Gandai",
    "Khairagarh",
    "Chhuikhadan",
    "Gandai",
    "khairagarh",
    "chhuikhadan",
    "gandai",
    "khairagarh-chhuikhadan-gandai",
    "खैरागढ़",
    "खैरागढ़"
  ],
  "kondagaon": [
    "Kondagaon",
    "kondagaon",
    "कोंडागांव"
  ],
  "korba": [
    "Korba",
    "korba",
    "कोरबा"
  ],
  "korea": [
    "koriya",
    "कोरिया",
    "कोरिया",
    "Koriya"
  ],
  "mahasamund": [
    "Mahasamund",
    "mahasamund",
    "महासमुंद"
  ],
  "manendragarh-chirmiri-bharatpur": [
    "Manendragarh-Chirmiri-Bharatpur",
    "Manendragarh",
    "Chirmiri",
    "manendragarh",
    "chirmiri",
    "mcb",
    "manendragarh-chirmiri-bharatpur",
    "मनेंद्रगढ़-चिरमिरी-भरतपुर",
    "मनेंद्रगढ़",
    "चिरमिरी"
  ],
  "mohla-manpur-ambagarh-chowki": [
    "Mohla-Manpur-Ambagarh Chowki",
    "Mohla",
    "Manpur",
    "Ambagarh Chowki",
    "mohla",
    "manpur",
    "ambagarh chowki",
    "mohla-manpur-ambagarh-chowki",
    "ambagarh",
    "मोहला-मानपुर-अंबागढ़ चौकी",
    "मोहला",
    "मानपुर",
    "अंबागढ़ चौकी"
  ],
  "mungeli": [
    "Mungeli",
    "mungeli",
    "मुंगेली"
  ],
  "narayanpur": [
    "Narayanpur",
    "narayanpur",
    "नारायणपुर"
  ],
  "raigarh": [
    "Raigarh",
    "raigarh",
    "रायगढ़",
    "रायगढ़"
  ],
  "rajnandgaon": [
    "Rajnandgaon",
    "rajnandgaon",
    "राजनांदगांव"
  ],
  "sakti": [
    "Sakti",
    "sakti",
    "सक्ती"
  ],
  "sarangarh-bilaigarh": [
    "Sarangarh-Bilaigarh",
    "Sarangarh",
    "Bilaigarh",
    "sarangarh",
    "bilaigarh",
    "sarangarh-bilaigarh",
    "सारंगढ़-बिलाईगढ़",
    "सारंगढ़",
    "बिलाईगढ़",
    "सारंगढ़"
  ],
  "sukma": [
    "Sukma",
    "sukma",
    "सुकमा"
  ],
  "surajpur": [
    "Surajpur",
    "surajpur",
    "सूरजपुर"
  ],
  "surguja": [
    "Surguja",
    "surguja",
    "ambikapur",
    "सरगुजा",
    "अंबिकापुर",
    "अम्बिकापुर"
  ],
  "chhattisgarh": [
    "छत्तीसगढ़",
    "छत्तीसगढ़",
    "छत्तीसगढ",
    "CG"
  ],
  "shahdol": [
    "शहडोल",
    "MP Shahdol"
  ]
};
  const cityIndex=new Map();
  for(const [key,names] of Object.entries(places)){
    for(const n of [key,...names])if(n)cityIndex.set(words(n),key);
  }
  function placeKey(value){return cityIndex.get(words(value))||''}
  const topicIndex=new Map();
  for(const [topic,keys] of Object.entries(topics))for(const key of words(keys).split(' '))topicIndex.set(key,topic);
  function suggest(title,summary,body){
    const scores=new Map();
    let city='',region='',ambiguous=false;
    for(const [text,weight] of [[title,6],[summary,3],[String(body||'').slice(0,4000),1]]){
      const clean=words(text);
      if(!clean)continue;
      const tokens=clean.split(' ');
      for(const token of new Set(tokens)){
        const topic=topicIndex.get(token);
        if(topic)scores.set(topic,(scores.get(topic)||0)+weight);
      }
      if(city||ambiguous)continue;
      const found=new Set();
      for(let i=0;i<tokens.length;i++){
        for(let len=Math.min(4,tokens.length-i);len;len--){
          const name=cityIndex.get(tokens.slice(i,i+len).join(' '));
          if(!name)continue;
          if(name==='chhattisgarh')region=name;else found.add(name);
          i+=len-1;break;
        }
      }
      if(found.size===1)city=[...found][0];
      if(found.size>1)ambiguous=true;
      if(!city && weight===6 && region && /प्रदेशभर|राज्यभर|पूरे छत्तीसगढ़|सभी जिलों|statewide/u.test(clean))city=region;
    }
    const top=[...scores].sort((a,b)=>b[1]-a[1]);
    return {category:top[0]&&top[0][1]!==top[1]?.[1]?top[0][0]:'',city:city||region,ambiguous};
  }
  function uniqueStories(rows){
    const seen=new Set();
    return rows.filter(n=>{
      const keys=[n._id&&'id:'+n._id,n.slug&&'slug:'+n.slug,
        n.articleUrl&&'url:'+n.articleUrl.split(/[?#]/)[0]].filter(Boolean);
      const title=words(n.titleHi||n.title),summary=words(n.summaryHi||n.summary);
      if(title.length>=24&&summary.length>=40)keys.push('copy:'+title+'|'+summary);
      if(keys.some(k=>seen.has(k)))return false;
      keys.forEach(k=>seen.add(k));
      return true;
    });
  }
  // Display-only classification. Keep saved categories and the source article untouched.
  function section(rows,slug){
    const place=placeKey(slug);
    const now=Date.now();
    const time=n=>Date.parse(n.publishedAt||n.createdAt)||0;
    const news=uniqueStories(rows.filter(n=>n.status==='published' && (n.slug||n.articleUrl||n._id) && time(n)<=now)
      .sort((a,b)=>time(b)-time(a)));
    const direct=news.filter(n=>n.categorySlug===slug||
      (place&&[n.districtSlug,n.city,n.district,n.categorySlug].some(x=>placeKey(x)===place))||
      (slug==='breaking'&&n.breaking&&now-time(n)<86400000));
    if(direct.length)return {mode:'exact',articles:direct};
    const extras={
      india:'भारत भारतीय दिल्ली संसद केंद्र india national',
      'mp-shahdol':'शहडोल shahdol',movie:'सिनेमा फिल्म movie film',
      'local-news':'छत्तीसगढ़ chhattisgarh',jobs:'vacancy vacancies नौकरी नौकरियां रोजगार recruitment',
      technology:'एआई इंटरनेट सॉफ्टवेयर तकनीकी ai internet tech',
      education:'कॉलेज महाविद्यालय विद्यार्थी छात्र admission college university',
      sports:'टी20 क्रिकेट वनडे t20',world:'विदेशी अंतरराष्ट्रीय दुनिया international',
      market:'निफ्टी सेंसेक्स शेयरबाजार',business:'व्यवसाय उद्योग निवेश'
    };
    const topic=Object.keys(topics).find(k=>k.toLowerCase()===slug);
    const terms=new Set(words([topics[topic],extras[slug]].filter(Boolean).join(' ')).split(' ').filter(Boolean));
    const aliases=place?(places[place]||[]).map(words).filter(Boolean):[];
    const related=news.filter(n=>{
      const text=' '+words([n.title,n.titleHi,n.titleEn,n.summary,n.summaryHi,n.summaryEn].join(' '))+' ';
      if(place)return aliases.some(name=>text.includes(' '+name+' '));
      if(slug==='local-news'&&placeKey(n.districtSlug||n.city))return true;
      return text.split(' ').some(t=>terms.has(t));
    });
    if(related.length)return {mode:'related',articles:related.slice(0,12)};
    return {mode:news.length?'latest':'empty',articles:news.slice(0,6)};
  }
  return {slug,unique,suggest,placeKey,section,uniqueStories};
})();
if(typeof module!=='undefined')module.exports=editorial;
