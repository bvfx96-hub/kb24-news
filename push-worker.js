self.addEventListener('push', event=>{
  let data={};
  try{data=event.data.json()||{}}catch{}
  const path=String(data.path||'');
  event.waitUntil(self.registration.showNotification(data.title||'Comment बाज़',{
    body:data.body||'नई खबर पढ़ें',icon:'/assets/Comment_Baaz_Premium.svg',
    data:path.startsWith('/category/')?path:'/'
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const u=new URL(event.notification.data||'/',self.location.origin);
  if(u.origin===self.location.origin)event.waitUntil(self.clients.openWindow(u.href));
});
