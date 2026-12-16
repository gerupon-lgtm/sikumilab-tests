// Run from repo root: node tests/music.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
async function offline(app,n){
 const html=fs.readFileSync(app+'/index.html','utf8'),version=JSON.parse(fs.readFileSync(app+'/manifest.webmanifest')).start_url.split('=')[1];
 assert(html.includes(version));
 const listeners={},files=new Map(),scope='https://example.org/sikumilab-tests/'+app+'/';
 const cache={async addAll(reqs){for(const r of reqs){
  assert(r.url.startsWith(scope)&&r.url.endsWith('?v='+version));
  const file=r.url.slice(scope.length).split('?')[0];
  files.set(r.url,fs.readFileSync(app+'/'+file));
 }},match(q){return files.get(q.url||q)}};
 const ctx={self:{registration:{scope},addEventListener:(e,fn)=>listeners[e]=fn,skipWaiting(){},clients:{claim(){}}},
 caches:{open:async k=>{assert(k.endsWith(version));return cache},keys:async()=>[]},URL,Request,fetch:async()=>{throw Error('offline')}};
 vm.runInNewContext(fs.readFileSync(app+'/sw.js','utf8'),ctx);
 for(const event of ['install','activate'])await new Promise((resolve,reject)=>listeners[event]({waitUntil:p=>p.then(resolve,reject)}));
 const bgm=[...files.keys()].filter(u=>u.includes('.mp3'));
 assert.equal(bgm.length,n);
 for(const url of [...bgm,scope]){
  let result;
  listeners.fetch({request:{url,method:'GET',mode:url===scope?'navigate':'cors'},respondWith:p=>result=p});
  const bytes=await result;assert(bytes.length>100000);
  if(url!==scope)assert.equal(bytes.toString('ascii',0,3),'ID3');
 }
 console.log(app,version,'cache and offline routes OK');
}
async function dojo(){
 const scores=[],src=fs.readFileSync('neko-punch/index.html','utf8').split('<script>')[1].split('</script>')[0];
 const audio={currentTime:1,decodeAudioData:async()=>({duration:50}),createBufferSource(){
  return {start(t,at){scores.push([t,at])},stop(){},connect(){}}
 },createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}},connect(){}})};
 const cv={getContext:()=>({scale(){}}),addEventListener(){}};
 const env=vm.createContext({localStorage:{getItem(){}},document:{getElementById:()=>cv,addEventListener(){}},
 window:{addEventListener(){}},Image:class{decode(){}},navigator:{},requestAnimationFrame(){},fake:audio,
 fetch:async u=>{assert(u.includes('music/dojo.mp3?v='));return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}}});
 vm.runInContext(src,env);
 async function state(code,track){
  vm.runInContext(code+';syncDojoMusic()',env);
  await new Promise(r=>setImmediate(r));
  assert.equal(vm.runInContext('dojoMusic.track',env),track);
 }
 await state("audio=fake;sound=true;scene='menu'",'');
 await state("scene='invite'",'dojo');
 await state("audio.currentTime+=6;paused=true",'');
 await state("paused=false",'dojo');
 assert(scores[1][1]>5);
 await state("scene='end'",'');
 await state("start()",'dojo');assert.equal(scores[2][1],.2);
 vm.runInContext("tick(.02)",env);
 assert.equal(vm.runInContext('scene',env),'intro');
 audio.currentTime=scores[2][0]+.045+60/156*7;
 vm.runInContext('tick(.01)',env);assert.equal(vm.runInContext('scene',env),'intro');
 audio.currentTime+=60/156+.002;
 vm.runInContext('tick(.01)',env);assert.equal(vm.runInContext('scene',env),'invite');
 await state("sound=false",'');
 console.log('dojo start, pause, replay and mute OK');
}
(async()=>{await offline('cat-days',4);await offline('neko-punch',1);await dojo()})().catch(e=>{console.error(e);process.exitCode=1});
