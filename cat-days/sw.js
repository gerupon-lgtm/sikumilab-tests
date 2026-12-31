'use strict';
const version='0.145.1', prefix='sikumilab-cat-days-', current=prefix+version;
const base=self.registration.scope;
const entry=new URL('index.html?v='+version,base).href;
const assets=['icon.svg','manifest.webmanifest',...["music/Smooth-Steps.mp3", "music/assembly.mp3", "music/claws.mp3", "music/complete.mp3", "music/dojo.mp3", "music/failure.mp3", "music/fight.mp3", "music/goods-gift.mp3", "music/goods-shop.mp3", "music/guest.mp3", "music/lose.mp3", "music/mole.mp3", "music/my-tsurugi.mp3", "music/office.mp3", "music/opening.mp3", "music/pet.mp3", "music/proof.mp3", "music/quiz-clock.mp3", "music/quiz-correct.mp3", "music/quiz-incorrect.mp3", "music/quiz-start.mp3", "music/race-A.mp3", "music/race-B.mp3", "music/rampage.mp3", "music/ready.mp3", "music/room.mp3", "music/sales.mp3", "music/search.mp3", "music/thriller.mp3", "music/toy.mp3", "music/welcome.mp3", "music/win.mp3", "music/otetsuki.mp3", "music/otetsuki-reading.mp3", "music/karuta-3042.mp3", "music/karuta-3044.mp3", "music/karuta-306d.mp3", "music/karuta-306f.mp3", "music/karuta-305d.mp3", "music/karuta-3068.mp3", "music/karuta-3075.mp3", "music/karuta-3082.mp3", "music/karuta-3052.mp3", "music/karuta-3057.mp3", "music/karuta-3072.mp3", "music/karuta-307e.mp3", "music/karuta-304a.mp3", "music/karuta-304b.mp3", "music/karuta-304f.mp3", "music/karuta-3053.mp3", "music/karuta-3055.mp3", "music/karuta-3059.mp3", "music/karuta-305b.mp3", "music/karuta-305f.mp3", "music/karuta-306b.mp3", "music/karuta-3078.mp3", "music/karuta-307f.mp3", "music/karuta-3088.mp3", "music/karuta-3046.mp3", "music/karuta-3048.mp3", "music/karuta-304d.mp3", "music/karuta-3051.mp3", "music/karuta-3058.mp3", "music/karuta-3061.mp3", "music/karuta-3064.mp3", "music/karuta-3066.mp3", "music/karuta-3060.mp3", "music/karuta-306a.mp3", "music/karuta-306c.mp3", "music/karuta-306e.mp3", "music/karuta-3071.mp3", "music/karuta-307b.mp3", "music/karuta-3080.mp3", "music/karuta-3081.mp3", "music/karuta-3084.mp3", "music/karuta-3086.mp3", "music/karuta-3089.mp3", "music/karuta-308a.mp3", "music/karuta-308b.mp3", "music/karuta-308c.mp3", "music/karuta-308d.mp3", "music/karuta-308f.mp3"]].map(p=>new URL(p+'?v='+version,base).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const requested=new URL(self.location.href).searchParams.get('v');
 if(requested&&requested.localeCompare(version,'en',{numeric:true})>0)throw Error('Stale worker');
 const cache=await caches.open(current);
 await cache.addAll([entry,...assets].map(url=>new Request(url,{cache:'reload'})));
 // Reject a partial rollout (e.g. a new worker with stale HTML).
 const html=await (await cache.match(entry)).text();
 if(!html.includes('<bdi>v'+version+'</bdi>'))throw Error('Version mismatch');
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==current).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(event.data==='cat-days-version')event.source?.postMessage({type:'cat-days-version',version});
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(base))return;
 const path=new URL(req.url).pathname,root=new URL(base).pathname;
 if(req.mode==='navigate'&&(path===root||path===root+'index.html')){
  event.respondWith((async()=>{
   // Even an old pinned launch URL should request the current page.
   const url=new URL(req.url);
   url.searchParams.delete('v');
   try{
    const live=await fetch(url,{cache:'no-store'});
    if(live.ok){
     const html=await live.clone().text();
     const served=html.match(/<bdi>v(\d+\.\d+\.\d+)<\/bdi>/)?.[1];
     if(served&&served.localeCompare(version,'en',{numeric:true})>=0)return live;
    }
   }catch{}
   return await (await caches.open(current)).match(entry)||Response.error()
  })());
 }else{
  // A still-open game may request the previous version's audio while offline.
  const asset=assets.includes(req.url)?req.url:path.startsWith(root+'music/')&&assets.find(url=>new URL(url).pathname===path);
  if(asset)event.respondWith((async()=>await (await caches.open(current)).match(asset)||fetch(req))())
 }
});
