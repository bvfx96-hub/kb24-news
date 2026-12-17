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
  return {slug,unique};
})();
if(typeof module!=='undefined')module.exports=editorial;
