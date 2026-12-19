'use strict';
const version='0.55.2', prefix='sikumilab-cat-days-', current=prefix+version;
const base=self.registration.scope;
const entry=new URL('index.html?v='+version,base).href;
const assets=['icon.svg','manifest.webmanifest','music/race-A.mp3','music/race-B.mp3','music/room.mp3','music/opening.mp3','music/welcome.mp3','music/pet.mp3','music/toy.mp3','music/search.mp3','music/dojo.mp3','music/ready.mp3','music/fight.mp3','music/lose.mp3','music/win.mp3','music/thriller.mp3','music/Smooth-Steps.mp3'].map(p=>new URL(p+'?v='+version,base).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(current);
 await cache.addAll([entry,...assets].map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==current).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(base))return;
 const path=new URL(req.url).pathname,root=new URL(base).pathname;
 if(req.mode==='navigate'&&(path===root||path===root+'index.html')){
  event.respondWith((async()=>{
   try{const live=await fetch(req,{cache:'no-store'});if(live.ok)return live}catch{}
   return await (await caches.open(current)).match(entry)||Response.error()
  })());
 }else if(assets.includes(req.url)){
  event.respondWith((async()=>await (await caches.open(current)).match(req)||fetch(req))())
 }
});
