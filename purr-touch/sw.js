'use strict';
const version='1.0.0',prefix='monaka-purr-touch-',key=prefix+version;
const files=['style.css','app.js','photo.js','engine.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','cat.webp','monaka.wav'];
const entry=new URL('index.html',self.registration.scope).href;
const offlineEntry=entry+'?v='+version;
const assets=files.map(name=>new URL(name+'?v='+version,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const store=await caches.open(key);
  await store.addAll([offlineEntry,...assets].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(s=>s.startsWith(prefix)&&s!==key).map(s=>caches.delete(s)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
  const home=req.mode==='navigate'&&[self.registration.scope,entry].includes(req.url.split('?')[0]);
  if(!home&&!assets.includes(req.url))return;
  e.respondWith((async()=>{
    const cache=await caches.open(key);
    if(home){
      try{const resp=await fetch(req,{cache:'no-cache'});if(resp.ok)return resp}catch{}
    }
    return await cache.match(home?offlineEntry:req.url)||fetch(req);
  })());
});
