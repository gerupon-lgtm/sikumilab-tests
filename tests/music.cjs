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
  const bytes=await result;assert(bytes.length>(/ready|fight|win|lose/.test(url)?12000:100000));
  if(url!==scope)assert.equal(bytes.toString('ascii',0,3),'ID3');
 }
 console.log(app,version,'cache and offline routes OK');
}
async function dojo(){
 const scores=[],src=fs.readFileSync('neko-punch/index.html','utf8').split('<script>')[1].split('</script>')[0];
 const heard=[],stopped=[],scheduled=[];const audio={currentTime:1,decodeAudioData:async id=>({id,duration:50}),createBufferSource(){
  return {start(t,at){if(at===undefined){heard.push(this.buffer.id);scheduled.push([this.buffer.id,t])}else scores.push([t,at])},stop(){stopped.push(this.buffer.id)},connect(){}}
 },createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}},connect(){}})};
 const cv={getContext:()=>({scale(){}}),addEventListener(){}};
 const env=vm.createContext({localStorage:{getItem(){}},document:{getElementById:()=>cv,addEventListener(){}},
 window:{addEventListener(){}},Image:class{decode(){}},navigator:{},requestAnimationFrame(){},fake:audio,
 fetch:async u=>{assert(u.includes('.mp3?v='));return {ok:true,arrayBuffer:async()=>u.split('/').pop().split('.')[0]}}});
 vm.runInContext(src,env);
 async function state(code,track){
  vm.runInContext(code+';syncDojoMusic()',env);
  await new Promise(r=>setImmediate(r));
  assert.equal(vm.runInContext('dojoMusic.track',env),track);
 }
 await state("audio=fake;sound=true;scene='menu'",'');
 await state("tick(demoDelay); for(let i=0;i<4000;i++){tick(.02);syncDojoMusic()}",'');
 assert(vm.runInContext("demo&&!calls.size&&!speaking",env));
 assert.deepEqual(heard,[]);assert.deepEqual(scores,[]);
 await state("for(let i=0;i<250&&showingResult();i++)tick(.02)",'');
 assert(vm.runInContext("!showingResult()",env));
 await state("tap(180,334,1)",'');
 assert(vm.runInContext("demo",env));
 await state("tap(180,551,1)",'dojo');
 assert.equal(vm.runInContext("scene",env),'intro');
 assert.equal(scores[0][1],.2);await state("home()",'');scores.length=0;
 await state("scene='invite'",'dojo');
 await state("audio.currentTime+=6;paused=true",'');
 await state("paused=false",'dojo');
 assert(scores[1][1]>5);
 await state("change('end');tick(resultDuration)",'');
 await state("start()",'dojo');assert.equal(scores[2][1],.2);
 await state('tick(.02)','dojo');
 assert.equal(vm.runInContext('scene',env),'intro');
 assert.deepEqual(scheduled.map(([id,t])=>[id,Math.round((t-scores[2][0])*44100)]),
                  [['ready',44389],['fight',103754]]);
 assert.equal(vm.runInContext('introSources.size',env),2);
 audio.currentTime=scores[2][0]+.045+60/156*6+.001;
 vm.runInContext('tick(.01)',env);assert.equal(vm.runInContext('scene',env),'intro');
 await state('tick(.01)','dojo');assert.deepEqual(heard,['ready','fight']);
 audio.currentTime+=120/156+.002;
 vm.runInContext('tick(.01)',env);assert.equal(vm.runInContext('scene',env),'invite');
 await state("tick(.03)",'dojo');assert.deepEqual(heard,['ready','fight']);
 for(const result of ['win','lose']){
  await state("L="+(result==='win'?3:0)+";R=3-L;change('point');tick(1.5)",'');
  assert.equal(heard.at(-1),result);
  await state("tap(120,572,1)",'');
  assert.notEqual(stopped.at(-1),result);
  await state("tick(resultDuration);tap(120,572,1)",'dojo');assert.equal(stopped.at(-1),result);
 }
 await state("L=3;R=0;change('point');tick(1.5);home()",'');
 assert.deepEqual(heard,['ready','fight','win','lose']);
 await state("sound=false;start();tick(6*beat);L=3;change('point');tick(1.5)",'');
 assert.deepEqual(heard,['ready','fight','win','lose']);
 await state("tick(resultDuration);sound=true;start()",'dojo');
 const beforeIdle=heard.slice();
 await state("waitForMusic=false;tick(introDuration);tick(9.99)",'dojo');
 await state("tick(.02)",'');
 assert.equal(vm.runInContext("scene",env),'leave');
 await state("tick(walkAwaySeconds);tick(.3)",'');
 assert(vm.runInContext("demo&&!speaking&&!bonus&&L+R===0",env));
 assert.deepEqual(heard,beforeIdle);
 await state("tap(180,551,1)",'dojo');assert.equal(scores.at(-1)[1],.2);
 // A pause cancels the current word and any future call. Only future
 // words are eligible when resuming the same match.
 await state('tick(.02)','dojo');
 assert.deepEqual(heard.slice(-2),['ready','fight']);
 const count=heard.length;
 audio.currentTime=scores.at(-1)[0]+1.4;
 await state('tick(.02);toggle()','');
 assert(stopped.slice(-3).includes('ready')&&stopped.slice(-3).includes('fight'));
 audio.currentTime+=10;
 await state('toggle()','dojo');
 await state('tick(.02)','dojo');
 assert.deepEqual(heard.slice(count),['fight']);
 assert.equal(Math.round((scheduled.at(-1)[1]-scores.at(-1)[0]+1.4)*44100),103754);
 await state('tap(290,23,1)','');
 assert.equal(vm.runInContext('introSources',env),null);
 const muted=heard.length;
 await state('home();tap(290,23,1);start()','dojo');
 await state('tick(.02);home()','');
 assert.equal(heard.length,muted);
 // A slow or unavailable Ready must not delay Fight or jump into the next round.
 await state("start()",'dojo');
 await state("calls.set('ready',new Promise(r=>globalThis.late=r));tick(.01)",'dojo');
 assert.deepEqual(heard.slice(muted),['fight']);
 audio.currentTime+=1.7;
 await state("late({id:'ready'});tick(.02)",'dojo');
 assert.deepEqual(heard.slice(muted),['fight']);
 console.log('Ready B and Fight sample offsets, pause/resume, mute, restart and late download OK');
 console.log('Idle exit stops the match track, skips result cues and restarts from the intro OK');
 console.log('dojo start, pause, replay and mute OK');
}
(async()=>{await offline('cat-days',13);await offline('neko-punch',5);await dojo()})().catch(e=>{console.error(e);process.exitCode=1});
