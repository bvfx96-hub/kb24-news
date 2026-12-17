window.marketingDesk=(()=>{
  const byId=id=>document.getElementById(id);
  const team='/api/marketing-users',ads='/api/marketing/ads';
  function add(parent,tag,text,cls=''){
    const node=document.createElement(tag);
    node.textContent=text;
    node.className=cls;
    parent.append(node);
    return node;
  }
  function button(parent,text,action,cls='ghost-btn'){
    const btn=add(parent,'button',text,cls);
    btn.type='button';
    btn.onclick=async()=>{
      btn.disabled=true;
      try{await action()}catch(err){panelNotice(err.message)}finally{btn.disabled=false}
    };
    return btn;
  }
  async function request(path,method='GET',data){
    const res=await fetch(path,{method,headers:{'Content-Type':'application/json','X-KJ-Request':'panel'},body:JSON.stringify(data),cache:'no-store'});
    if(res.status===401||res.status===403){location.reload();throw Error('फिर से लॉगिन करें।')}
    if(res.status===204)return;
    const result=await res.json().catch(()=>null);
    if(!res.ok||!result)throw Error(result?.error||'डेटा नहीं मिला। दोबारा कोशिश करें।');
    return result;
  }
  const columns=['Client','Ad','Position','Device','Status','Start','End','Views','Clicks','CTR','Fee INR','Payment'];
  function report(root,admin=false){
    root.replaceChildren();
    const tools=add(root,'div','','mk-flex');
    const search=add(tools,'input','');
    search.type='search';search.placeholder='क्लाइंट या विज्ञापन खोजें';
    const summary=add(root,'p','','mk-total');
    const list=add(root,'div','','mk-list');
    let rows=[];
    const csv=button(tools,'CSV',()=>deskExport([columns,...filtered().map(r=>r.cells)]));
    function filtered(){
      const term=search.value.trim().toLowerCase();
      return rows.filter(r=>r.cells.slice(0,3).join(' ').toLowerCase().includes(term));
    }
    function draw(){
      list.replaceChildren();
      const visible=filtered();
      csv.disabled=!visible.length;
      const due=visible.reduce((sum,{a})=>sum+(a.paid?0:Number(a.fee||0)),0);
      summary.textContent=visible.length+' विज्ञापन · '+visible.filter(r=>r.cells[4]==='चालू').length+' चालू · बकाया ₹'+due.toLocaleString('en-IN');
      if(!visible.length)add(list,'p',rows.length?'कोई मिलान नहीं।':'अभी कोई क्लाइंट विज्ञापन नहीं है।');
      for(const {a,cells} of visible){
        const card=add(list,'article','','mk-card');
        const heading=add(card,'div','','mk-flex');
        add(heading,'strong',cells[0]+' · '+cells[1]);
        add(heading,'span',cells[4],cells[4]==='चालू'?'mk-live':'mk-off');
        add(card,'small',cells[2]+' / '+cells[3]+' · '+(a.startDay||'शुरू')+' — '+(a.endDay||'जारी')+' (IST)');
        add(card,'p',cells[7]+' व्यू · '+cells[8]+' क्लिक · CTR '+cells[9]+' · ₹'+cells[10]+' '+cells[11]);
        const actions=add(card,'div','','mk-flex');
        button(actions,'CSV',()=>deskExport([columns,cells]));
        button(actions,a.enabled?'Deactivate':'Activate',async()=>{
          await request(ads+'/'+a._id,'PATCH',{enabled:!a.enabled});
          await refresh();
        },'primary-btn');
        button(actions,'Delete',async()=>{
          if(!await panelAsk(cells[0]+' • '+cells[1]+' ('+cells[2]+')\nविज्ञापन और इसकी रिपोर्ट स्थायी रूप से हटाएँ? इसे वापस नहीं ला सकेंगे।'))return;
          await request(ads+'/'+a._id,'DELETE',{confirm:a._id});
          await refresh();
        },'danger-btn');
      }
    }
    async function refresh(){
      list.replaceChildren();summary.textContent='रिपोर्ट लोड हो रही है…';csv.disabled=true;
      rows=[];
      try{
        const data=await request(ads);
        const day=new Date(Date.now()+19800000).toISOString().slice(0,10);
        rows=data.map(a=>{
          const status=!a.enabled?'बंद':a.endDay&&a.endDay<day?'समाप्त':a.startDay&&a.startDay>day?'आगामी':'चालू';
          const ctr=a.impressions?((a.clicks||0)*100/a.impressions).toFixed(2)+'%':'—';
          return {a,cells:[a.clientName||'क्लाइंट',a.title||'बैनर',a.position||'',a.target||'all',status,a.startDay,a.endDay,a.impressions||0,a.clicks||0,ctr,a.fee||0,a.paid?'प्राप्त':'बाकी']};
        });
        draw();
        if(admin)await loadAds();
      }catch(e){summary.textContent=e.message}
    }
    search.oninput=draw;
    button(tools,'Refresh',refresh);
    refresh();
  }
  function setup(){
    const note=byId('marketingMessage'),form=byId('marketingCreate');
    async function users(){
      try{
        const names=await request(team),box=byId('marketingUsers');
        box.replaceChildren();
        for(const id of names){
          const row=add(box,'div','','mk-flex');
          add(row,'strong',id);
          button(row,'Revoke',async()=>{
            if(!await panelAsk(id+' का मार्केटिंग एक्सेस बंद करें?'))return;
            await request(team+'/'+encodeURIComponent(id),'DELETE');
            note.textContent='एक्सेस बंद किया गया।';await users();
          },'danger-btn');
        }
      }catch(e){note.textContent=e.message}
    }
    byId('marketingTeam').ontoggle=e=>{if(e.target.open)users();else form.reset()};
    form.onsubmit=async e=>{
      e.preventDefault();form.querySelector('button').disabled=true;
      try{
        const result=await request(team,'POST',Object.fromEntries(new FormData(form)));
        note.textContent=result.username+' तैयार है। Report Login से साइन इन करें।';
        await users();
      }catch(e){note.textContent=e.message}
      finally{form.elements.password.value='';form.querySelector('button').disabled=false}
    };
    byId('marketingReport').ontoggle=e=>{if(e.target.open)report(byId('marketingList'),true)};
  }
  function open(user){
    document.body.className='mk-body';
    document.body.replaceChildren();
    const root=add(document.body,'main','','mk-root');
    const bar=add(root,'header','','mk-flex');
    const logo=add(bar,'img','');logo.src='/assets/Comment_Baaz_Premium.svg';logo.width=40;logo.alt='Comment बाज़';
    add(bar,'strong','Ad Report · '+user.username);
    button(bar,'Logout',async()=>{await request('/api/session','DELETE');location.replace('/admin')});
    report(add(root,'section',''));
  }
  return {setup,open};
})();
