(()=>{
  const send=async data=>{
    const r=await fetch('/cb/event',{method:'POST',headers:{'Content-Type':'application/json','X-CB':'1'},body:JSON.stringify(data),keepalive:true});
    if(!r.ok)throw Error('अभी सेव नहीं हुआ। फिर प्रयास करें।');
  };
  const observer=new IntersectionObserver(list=>{
    for(const {target,intersectionRatio} of list)if(intersectionRatio>=.5){
      observer.unobserve(target);
      send({kind:'impressions',key:target.dataset.campaign}).catch(()=>{});
    }
  },{threshold:.5});
  function scan(){
    document.querySelectorAll('[data-campaign]:not([data-bound])').forEach(n=>{
      n.dataset.bound='1';
      if(!n.dataset.campaign)return;
      observer.observe(n);
      n.querySelector('a')?.addEventListener('click',()=>send({kind:'clicks',key:n.dataset.campaign}).catch(()=>{}));
    });
  }
  scan(); new MutationObserver(scan).observe(document.body,{subtree:true,childList:true});
  const box=document.querySelector('#cb-feedback');
  if(!box)return;
  const key=box.dataset.key;
  const msg=box.querySelector('[role=status]');
  const refresh=async()=>{
    const data=await (await fetch('/cb/comments/'+key,{cache:'no-store'})).json();
    box.querySelector('#cb-result').textContent='हाँ '+data.yes+'  •  नहीं '+data.no;
    box.querySelector('#cb-list').replaceChildren(...data.comments.map(c=>{const p=document.createElement('p');p.textContent=c;return p;}));
  };
  refresh().catch(()=>{});
  const buttons=box.querySelectorAll('[data-vote]');
  for(const b of buttons){
    b.disabled=!!localStorage.getItem('cbPoll'+key);
    b.onclick=async()=>{
      buttons.forEach(n=>n.disabled=true);
      try{await send({kind:'vote',key,answer:b.dataset.vote});localStorage.setItem('cbPoll'+key,'1');await refresh();}
      catch(e){msg.textContent=e.message;}
    };
  }
  box.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const input=box.querySelector('textarea');
    if(!input.value.trim())return;
    try{await send({kind:'comment',key,message:input.value});input.value='';msg.textContent='धन्यवाद! समीक्षा के बाद आपकी राय दिखेगी।';}
    catch(err){msg.textContent=err.message;}
  };
})();
