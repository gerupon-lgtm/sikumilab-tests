const vm=require('vm'),fs=require('fs'),assert=require('assert');
const src=fs.readFileSync('neko-punch/index.html','utf8').split('<script>')[1].split('</script>')[0];
const memory={},localStorage={getItem(k){return memory[k]},setItem(k,v){memory[k]=v}};
function test(action,frameElement=null){
const events={},root={addEventListener:(k,v)=>events[k]=v},g=new Proxy({},{get:()=>()=>{}});
const cv={...root,getContext:()=>g,getBoundingClientRect:()=>({left:8,top:10,width:396,height:726}),setPointerCapture(){}};
const document={...root,getElementById:()=>cv},window={...root,frameElement};
class Image{decode(){return Promise.resolve()}}
const down=()=>events.pointerdown({preventDefault(){},clientX:181,clientY:630,isPrimary:true,pointerId:2}),up=()=>events.pointerup({pointerId:2});
vm.runInNewContext(src+'\n'+action,{Image,navigator:{},events,document,window,localStorage,assert,down,up,requestAnimationFrame(){},console})
}
test(`
assert(sound);down();up();assert.equal(scene,'intro');draw();
tick(5*beat);down();up();events.keydown({key:' ',preventDefault(){}});assert(!held);
toggle();tick(4);assert.equal(elapsed,5*beat);toggle();
tick(2*beat);draw();assert.equal(scene,'intro');down();tick(beat+.001);
assert.equal(scene,'invite');assert(!held);up();assert.equal(R+L,0);
change('end');tick(resultDuration);tap(111,555,1);assert.equal(scene,'intro');tick(introDuration);
assert.equal(scene,'invite');home();tap(285,21,1);assert(!sound);
down();tick(introDuration);assert.equal(scene,'invite');assert(!held);
console.log('Intro blocks early touches, keyboard, pause and replay OK')`)
test(`assert(!sound);tap(285,21,1);assert(sound)`)
test(`down();up();tick(introDuration);down();for(let i=0;i<1200;i++)tick(1/60);assert.equal(scene,'end');assert.equal(R,3);assert.equal(L,0);assert.equal(stats.sat,1);assert.equal(stats.joy,1);up();`)
test(`assert.equal(stats.sat,1);assert.equal(stats.joy,1);down();up();tick(introDuration);down();events.pointercancel({pointerId:2});assert.equal(held,false);assert.equal(scene,'invite');for(let c=0;c<3;c++){down();for(let i=0;i<350&&scene!=='pounce';i++)tick(1/60);up();for(let i=0;i<120;i++)tick(1/60)}assert.equal(L,3);assert.equal(R,0);assert.equal(stats.mood,3);assert.equal(stats.sat,1);assert.equal(stats.joy,1)`);
test(`assert.equal(stats.mood,3);assert.equal(stats.joy,1);console.log('pointer hold, withdrawal, score, re-entry OK')`)

test(`start();tick(introDuration);
for(const stage of ['stalk','warn','fake']){
 down();feint=true;for(let i=0;i<340&&scene!==stage;i++)tick(1/60);
 assert.equal(scene,stage);up();assert.equal(scene,'hop');down();up();
 for(let i=0;i<125;i++)tick(1/60)
}
assert.equal(R,3);assert.equal(L,0);assert.equal(stats.joy,2);assert.equal(stats.sat,2)`);
test(`for(level=0;level<3;level++){
 start();tick(introDuration);down();feint=true;
 while(scene!=='fake')tick(.03);while(scene!=='pounce')tick(.03);
 tick(deadline-.001);up();tick(.01);assert.equal(L,1);assert.equal(R,0);
 start();tick(introDuration);down();while(scene!=='pounce')tick(.03);tick(deadline);up();
 assert.equal(R,1);assert.equal(L,0);
 start();tick(introDuration);down();while(scene!=='pounce')tick(.03);events.pointercancel({pointerId:2});
 assert.equal(scene,'invite');assert.equal(R+L,0);
}
console.log('early close, feint, three launch windows, late release, cancel OK')`);
test(`
function untilScene(want,h=1/60){
 for(let i=0;i<1000&&scene!==want;i++)tick(h);
 assert.equal(scene,want);
}
function dodge(h){
 start();tick(introDuration);down();untilScene('pounce',h);tick(.1);up();
 assert(miss);assert(!held);
}
for(level=0;level<3;level++){
 for(const hz of [30,60,120]){
  const h=1/hz;
  for(const when of [0,.08,.2,.46,.72]){
   dodge(h);
   let t=0;
   for(;t<when;t+=h)tick(h);
   down();assert(held);assert.equal(source,2);assert(resolving());
   for(;t<1.3&&scene!=='stalk';t+=h)tick(h);
   assert.equal(scene,'stalk');assert(held);
   assert.equal(L,1);assert.equal(R,0);
   assert(Math.abs(t-(deadline-.1+.68))<2*h+.0001);
   untilScene('pounce',h);up();untilScene('invite',h);assert.equal(L,2);
  }
 }
}
level=1;
for(const cancelHow of ['up','pointercancel','lostpointercapture','pause']){
 for(const phase of ['pounce','point']){
  dodge(1/60);untilScene(phase);
  down();assert(held);
  if(cancelHow==='up')up();
  else if(cancelHow==='pause'){toggle();tick(3);toggle()}
  else events[cancelHow]({pointerId:2});
  assert(!held);untilScene('invite');assert.equal(L,1);assert.equal(R,0);
 }
}
dodge(1/60);down();up();tick(introDuration);down();untilScene('stalk');up();assert.equal(scene,'hop');
untilScene('invite');assert.equal(R,1);assert.equal(L,1);
dodge(1/60);L=2;down();assert(!held);untilScene('point');down();assert(!held);
untilScene('end');assert.equal(L,3);assert.equal(R,0);assert.equal(source,null);tick(resultDuration);
start();tick(introDuration);down();untilScene('point');up();down();untilScene('stalk');assert.equal(R,1);assert(held);
start();tick(introDuration);down();up();assert.equal(scene,'hop');down();untilScene('stalk');assert(held);assert.equal(R,1);
const key={key:' ',preventDefault(){}};
start();tick(introDuration);events.keydown(key);untilScene('pounce');events.keyup(key);events.keydown(key);
untilScene('stalk');assert.equal(source,'space');assert.equal(L,1);
console.log('45 re-press timings, cancel, pause, final point, hit, early close and Space OK')
`);
test(`for(const won of [true,false]){
 L=won?3:0;R=3-L;change('end');
 for(const t of [.1,.8,1,1.3,1.9,3.5,6]){elapsed=t;draw()}
}`)
const version=src.match(/const version='([^']+)'/)[1];
for (const f of ['index.html','neko-punch/index.html','neko-punch/manifest.webmanifest','neko-punch/sw.js','neko-punch/README.md']) {
 const data=fs.readFileSync(f,'utf8');
 assert(data.includes(version),f);
 if(f.startsWith('neko-punch/')) for(const [,v] of data.matchAll(/[?]v=([0-9.]+)/g))assert.equal(v,version,f);
}
assert.equal(JSON.parse(fs.readFileSync('neko-punch/manifest.webmanifest')).scope,'./');
console.log('v'+version+' OK');
test(`
const notes=[],buffers=new Map();
audio={currentTime:12,createBuffer(_,len,hz){
 const data=new Float32Array(len);return {hz,data,getChannelData(){return data}}
},createBufferSource(){return {
 connect(){},disconnect(){},stop(){this.stopped=true},
 start(at){notes.push([buffers.get(this.buffer),Math.round((at-12)*1000)])}
}}};
prepareEffects();
assert.equal(effects.size,7);
for(const [id,b] of effects){
 buffers.set(b,id);assert.equal(b.hz,24000);
 assert(b.data.every(Number.isFinite));
 assert(b.data.some(x=>Math.abs(x)>.09));
 assert(b.data.every(x=>Math.abs(x)<.55));
 assert.equal(Math.abs(b.data.at(-1)),0);
}
for(const [attack,dodged,tooSoon,expected] of [
 ['tap',false,false,[['slap',0],['caught',190]]],
 ['double',false,false,[['slap',0],['second',270],['caught',460]]],
 ['bite',false,false,[['bite',0],['caught',190]]],
 ['double',true,false,[['swish',0],['safe',135]]],
 ['bite',true,false,[['swish',0],['safe',135]]],
 ['double',false,true,[['early',0]]]
]){
 notes.length=0;L=R=0;kind=attack;early=tooSoon;miss=dodged;score();
 assert.deepStrictEqual(notes,expected);assert.equal(L,+dodged);
 const active=[...activeEffects];assert.equal(active.length,expected.length);
 toggle();assert(active.every(src=>src.stopped));assert(!activeEffects.size);toggle();
}
notes.length=0;sound=false;pointSound();assert(!notes.length);
sound=true;document.hidden=true;pointSound();assert(!notes.length);
document.hidden=false;early=false;kind='double';pointSound();
const pending=[...activeEffects];tap(280,20,2);
assert(!sound&&pending.every(src=>src.stopped));assert(!activeEffects.size);
console.log('Both point signals, single + double slap, bite, miss, early release, mute and pause OK');
`)

// The demo shares the menu layout. Its live commentary and hand cue must
// remain readable even if a browser also needs an audio-unlock prompt.
test(`
 const bars=[],words=new Map();
 sound=true;
 const realBar=bar;
 bar=(...args)=>{bars.push(args.slice(0,4));realBar(...args)};
 const realLabel=label;
 label=(msg,x,y,...args)=>{words.set(msg,[x,y]);realLabel(msg,x,y,...args)};
 function layout(){
  words.clear();bars.length=0;
  draw();
  assert.deepStrictEqual(bars,[[12,522,336,66]]);
  assert.deepStrictEqual(words.get(playText()),[180,551]);
  assert.deepStrictEqual(words.get('速さ'),[31,489]);
 }
 layout();assert(!words.has('PRESS'));
 tick(demoDelay);layout();
 assert.deepStrictEqual(words.get('PRESS'),[49,551]);
 assert.deepStrictEqual(words.get('手を開いて誘おう'),[180,441]);
 assert.deepStrictEqual(words.get('グー'),[45,607]);
 assert.deepStrictEqual(words.get('長押しでパー'),[210,607]);
 assert(![...words.keys()].some(w=>w.includes('タップで')));
 assert.deepStrictEqual(words.get('パーで誘って、飛び出したらグー！'),[180,639]);
 tick(.47);tick(.02);layout();
 assert.deepStrictEqual(words.get('パー'),[45,607]);
 assert.deepStrictEqual(words.get('飛び出すまで、そのまま…'),[210,607]);
 for(const [x,y] of [[180,347],[180,441],[50,607],[180,639],[180,513],[180,590]]){
  tap(x,y,2);assert(demo);
 }
 for(const [x,y] of [[49,551],[180,551],[345,584]]){
  for(const attract of [false,true]){
   home();if(attract)tick(demoDelay);
   tap(x,y,2);assert(!demo&&scene==='intro');
  }
 }
 console.log('Fixed menu and demo start button, hints, no audio prompt and no playfield start OK');
`)
// Do not let the press that hit a disabled button launch the next match.
test(`
 const captions=[],buttons=[];
 const logLabel=label,logBar=bar;
 label=(msg,...rest)=>{captions.push(msg);logLabel(msg,...rest)};
 bar=(x,y,...rest)=>{if(x===12)buttons.push(y);logBar(x,y,...rest)};
 function checkLocked(){
  const prev=[scene,L,R,demo,elapsed,turn];
  captions.length=buttons.length=0;draw();
  assert(!captions.includes('PRESS')&&!buttons.includes(demo?522:544));
  if(demo)assert(captions.includes(playText()));
  else if(scene==='end')assert(captions.includes('もう一回')&&captions.includes(L===3?'YOU WIN!':'YOU LOSE!'));
  down();up();
  for(const key of ['Enter',' ']){
   events.keydown({key,preventDefault(){}});events.keyup({key});
  }
  assert.deepStrictEqual([scene,L,R,demo,elapsed,turn],prev);
 }
 for(const attract of [true,false])for(const won of [true,false]){
  home();if(attract)beginDemo();
  L=won?3:2;R=5-L;change('point');checkLocked();
  tick(normalReturn+.01);assert.equal(scene,'end');checkLocked();
  toggle();tick(10);assert.equal(elapsed,0);toggle();checkLocked();
  tick((attract?2.6:resultDuration)-.01);checkLocked();
  down();events.keydown({key:' ',preventDefault(){}});
  tick(.02);events.keydown({key:' ',repeat:true,preventDefault(){}});
  up();events.keyup({key:' '});
  assert.equal(scene,attract?'invite':'end');assert(!held);
  captions.length=buttons.length=0;draw();
  assert(buttons.includes(attract?522:544));assert.equal(captions.includes('PRESS'),attract);
  down();up();assert.equal(scene,'intro');assert(!demo&&L===0&&R===0);
 }
 console.log('Third point, both winner screens, paused time, held keys and fresh restart OK');
`)
// Attract mode runs the normal judges with a separate, virtual hand.
const mainKey='sikumilab.cat-days.run.1',dojoKey='monaka.dojo.hand.v1';
memory['monaka.dojo.sound.v1']='on';
memory[mainKey]=JSON.stringify({schema:1,name:' おにぎりまるさん ',day:2});
const originalRoom=memory[mainKey],originalStats=memory[dojoKey];
test(`
 const lines=[];
 // The fake context below uses a no-op drawing proxy. Capture labels instead.
 const paintText=label;label=(msg,...args)=>{lines.push(msg);paintText(msg,...args)};
 assert.equal(playText(),'おにぎりまるさんと遊ぶ');
 draw();assert(lines.includes(playText()));assert(lines.includes(catName+'の満足度'));
 const init=JSON.stringify(stats);
 tick(demoDelay-.1);assert.equal(scene,'menu');tap(94,489,1);assert.equal(level,0);
 tick(.2);assert.equal(scene,'menu');
 for(level=0;level<3;level++){
  for(const dt of [1/120,1/30,.065]){
   home();tick(demoDelay);assert(demo&&scene==='invite');
   const stages=new Set(),attacks=new Set();
   let outcomes=[];
   for(let i=0;i<90/dt&&outcomes.length<2;i++){
    const before=scene;tick(dt);syncDojoMusic();assert(!dojoMusic.track);
    if(scene===before)continue;
    stages.add(scene);lines.length=0;draw();
    assert(lines.includes(playText())&&lines.includes('DEMO'));
    assert.equal(lines.includes('PRESS'),L!==3&&R!==3);
    assert(!lines.some(s=>s.includes('もなか')||s.includes('＋1')));
    if(scene==='point')attacks.add(early?'early':miss?'miss':kind);
    if(scene==='end')outcomes.push([L,R]);
    assert.equal(JSON.stringify(stats),init);assert.equal(bonus,0);
   }
   assert.deepStrictEqual(outcomes,[[2,3],[3,2]]);
   assert(stages.has('fake')&&stages.has('hop'));
   for(const kind of ['tap','bite','double','miss','early'])assert(attacks.has(kind));
   tick(2.7);assert(demo&&!secondMatch&&L===0&&R===0);
  }
 }
 console.log('Demo at 3 speeds, both winners, five actions, feint, prompt, saved name and no rewards OK');
`);
assert.equal(memory[mainKey],originalRoom);
assert.equal(memory[dojoKey],originalStats);
test(`
 function demoUntil(state){
  home();tick(demoDelay);
  for(let n=0;n<3600&&scene!==state;n++)tick(1/60);
  assert.equal(scene,state);
 }
 for(const state of ['invite','stalk','fake','warn','pounce','point','hop','end']){
  demoUntil(state);const before=[elapsed,turn,source,held];
  events.blur();tick(10);events.focus();assert.deepStrictEqual([elapsed,turn,source,held],before);
  document.hidden=true;events.visibilitychange();tick(10);document.hidden=false;events.visibilitychange();
  assert.deepStrictEqual([elapsed,turn,source,held],before);
  tap(334,19,2);tick(10);assert(paused);tap(130,351,2);assert(!paused&&demo);
  assert.deepStrictEqual([elapsed,turn,source,held],before);
  tap(288,489,2);assert(demo&&level===2);
  events.pointerdown({preventDefault(){},clientX:206,clientY:373,isPrimary:true,pointerId:2});
  up();assert(demo&&scene===state,'Tapping the old center prompt must not start a match');
  if(state==='end'){
   down();up();assert(demo&&scene==='end');tick(2.7);assert(demo&&scene==='invite');
  }
  down();up();assert(!demo);assert.equal(scene,'intro');assert.equal(level,2);
  assert(!held&&source===null&&!miss&&!early&&!progress&&L+R+turn===0);
  tick(introDuration);assert.equal(scene,'invite');tick(9);assert(!demo);
 }
 for(const key of ['Enter',' ']){
  demoUntil('point');events.keydown({key,preventDefault(){}});events.keyup({key});
  assert.equal(scene,'intro');assert(!demo&&!held&&source===null&&L+R===0);
 }
 demoUntil('pounce');toggle();tap(130,417,2);assert.equal(scene,'menu');assert(!demo);
 events.blur();tick(10);assert(!demo);events.focus();tick(5);assert(demo);
 console.log('Demo interruptions, background, pause, return to menu, speed, tap or key to start cleanly OK');
`);
assert.equal(memory[dojoKey],originalStats);
for(const raw of [undefined,'{','null','{"schema":1,"name":""}','{"schema":1,"name":4}','{"schema":1,"name":"    "}']){
 memory[mainKey]=raw;
 test(`assert.equal(catName,'もなか');tick(demoDelay);assert.equal(playText(),'もなかと遊ぶ')`);
}
test(`
 localStorage.setItem(roomKey,JSON.stringify({schema:1,name:'みけ'}));
 events.storage({key:roomKey});assert.equal(catName,'みけ');tick(demoDelay);
 localStorage.setItem(roomKey,JSON.stringify({schema:1,name:'あずき'}));
 events.storage({key:roomKey});assert.equal(playText(),'あずきと遊ぶ');
 start();localStorage.setItem(roomKey,JSON.stringify({schema:1,name:'しろ'}));
 events.storage({key:roomKey});assert.equal(catName,'あずき');
 home();assert.equal(catName,'しろ');
`);
test(`
 const fired=[],buffers=new Map();
 let gesture=false;
 audio={state:'suspended',currentTime:0,
  resume(){if(gesture)this.state='running'},
  createBuffer(_,n,hz){const a=new Float32Array(n);return {getChannelData(){return a}}},
  createBufferSource(){return {connect(){},stop(){this.stopped=true},start(t){fired.push(buffers.get(this.buffer))}}}
 };
 function walk(n){for(let i=0;i<n*60;i++){tick(1/60);syncDojoMusic();assert.equal(dojoMusic.track,'')}}
 tick(demoDelay);assert(demoNeedsAudio());for(const [id,b] of effects)buffers.set(b,id);
 walk(8);assert(!fired.length&&!activeEffects.size);
 gesture=true;tap(180,639,1);assert(demo&&!demoNeedsAudio());
 walk(54);for(const id of ['slap','bite','second','swish','safe','caught','early'])assert(fired.includes(id));
 assert(!speaking&&!calls.size);tap(290,20,1);assert(!demoSound&&sound&&!activeEffects.size);
 const total=fired.length;walk(6);assert.equal(fired.length,total);
 tap(290,20,1);assert(demoSound&&sound&&demo);walk(6);
 // The exact round at this time depends on the cat's random windup.
 for(let i=0;i<300&&showingResult();i++)tick(1/60);
 assert(!showingResult());
 const live=[...activeEffects];assert(live.length);tap(180,551,1);
 assert(!demo&&live.every(x=>x.stopped)&&!activeEffects.size);
 console.log('No queued sounds before audio unlock, all 7 effects, mute and stop at game start OK');
`);
assert.equal(memory[dojoKey],originalStats);

// Match mute is persistent. The demo defaults to audible effects independently.
const savedSound=memory['monaka.dojo.sound.v1'];
memory['monaka.dojo.sound.v1']='off';
test(`
 const fired=[];
 audio={state:'running',currentTime:0,
  createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)}},
  createBufferSource(){return {connect(){},stop(){},start(){fired.push(this.buffer)}}}
 };
 assert(!sound&&demoSound);
 tick(demoDelay);assert(demo&&effectsOn());
 for(let i=0;i<360;i++){tick(1/60);syncDojoMusic()}
 assert(fired.includes(effects.get('slap'))&&fired.includes(effects.get('caught')));
 assert(!calls.size&&!speaking&&!dojoMusic.track);
 tap(290,23,42);assert(!effectsOn());
 const count=fired.length;
 for(let i=0;i<2400;i++)tick(1/60);
 assert.equal(fired.length,count);assert(!demoSound&&demo);
 tap(290,23,42);assert(effectsOn()&&!sound);
 home();start();assert(!effectsOn()&&!demo&&!sound&&!dojoMusic.track);
 assert.equal(localStorage.getItem(soundKey),'off');
 console.log('Audible demo with muted match, separate mute and repeated demo OK');
`);
test(`
 let gesture=false;
 audio={state:'suspended',resume(){if(gesture)this.state='running'}};
 tick(4.9);assert(demoNeedsAudio());
 tap(180,286,2);assert(demoNeedsAudio());assert.equal(scene,'menu');
 gesture=true;up();assert(!demoNeedsAudio());
 tick(.11);assert(demo&&effectsOn()&&!sound&&audio.state==='running');
 audio.state='interrupted';up();assert(!demoNeedsAudio());
 assert(!activeEffects.size&&!calls.size&&!speaking&&!dojoMusic.track);
 console.log('Touch release unlock before demo, uninterrupted countdown, interrupted audio resume OK');
`);
memory['monaka.dojo.sound.v1']=savedSound;

// Only visible time awaiting the player's first press counts. Restrict this
// to real matches, including the pause before a later exchange.
test(`
 const words=[],prevLabel=label;label=(word,...args)=>{words.push(word);prevLabel(word,...args)};
 const statsBefore=JSON.stringify(stats),saved=localStorage.getItem(saveKey);
 assert.equal(idleLimit,10);
 for(level=0;level<3;level++)for(const [left,right] of [[0,0],[2,0],[1,2],[2,2]]){
  start();tick(introDuration);assert.equal(scene,'invite');
  L=left;R=right;turn=left+right;
  tick(6.99);words.length=0;draw();assert(!words.includes('…まだ？'));
  tick(.02);draw();assert(words.includes('…まだ？'));
  const at=elapsed;
  toggle();tick(19);toggle();assert.equal(elapsed,at);
  events.blur();tick(50);events.focus();assert(paused);toggle();assert.equal(elapsed,at);
  document.hidden=true;events.visibilitychange();tick(30);
  document.hidden=false;events.visibilitychange();assert(paused);toggle();
  assert.equal(elapsed,at);
  tick(.065,2.98);assert.equal(scene,'invite');
  tick(.011);assert.equal(scene,'leave');assert(!held&&!demo);
  assert.deepStrictEqual([L,R,turn],[left,right,left+right]);
  down();up();events.keydown({key:'Enter',preventDefault(){}});
  assert.equal(scene,'leave');words.length=0;draw();
  assert(words.includes(catName+'は飽きたようだ。'));
  assert(!words.some(x=>/YOU WIN|YOU LOSE|PRESS|勝ち！|＋1/.test(x)));
  tick(1);draw();toggle();tick(15);toggle();assert.equal(scene,'leave');
  tick(walkAwaySeconds-1+.01);
  assert(demo&&!held&&scene==='invite'&&L===0&&R===0&&turn===0);
  assert.equal(JSON.stringify(stats),statsBefore);assert.equal(localStorage.getItem(saveKey),saved);
  tick(.35);down();up();assert(!demo&&scene==='intro');
 }
 level=1;start();tick(introDuration);tick(9.99);down();assert.equal(scene,'stalk');
 tick(.25);assert.equal(scene,'stalk');assert(held);
 for(let i=0;i<400&&scene!=='pounce';i++)tick(.02);
 assert.equal(scene,'pounce');up();tick(deadline);assert.equal(scene,'point');
 tick(returnTime());assert.equal(scene,'invite');assert.equal(elapsed,0);
 const savedAfterPoint=localStorage.getItem(saveKey);
 tick(9.99);assert.equal(scene,'invite');tick(.02);assert.equal(scene,'leave');
 tick(walkAwaySeconds);assert(demo);assert.equal(localStorage.getItem(saveKey),savedAfterPoint);
 console.log('10s first and next press, 3 speeds, all scores, pause and timeout without a win or reward OK');
`);

// A fresh browser permits playback only within the original lab click.
// Do not send any input to the dojo itself, even when the last match was muted.
{
 const launch=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0];
 let click,back,frame,gesture=false,prevented=false;
 const link={href:'https://example.test/neko-punch/',focus(){},querySelector:()=>({textContent:'test'}),
  addEventListener(k,fn){if(k==='click')click=fn}};
 const document={title:'lab',getElementById:id=>id==='neko-punch'?link:null,
  createElement:()=>({focus(){},addEventListener(){},remove(){frame=null}}),
  body:{classList:{add(){},remove(){}},append(el){frame=el}}};
 const fired=[];
 class AudioContext{
  constructor(){this.destination={};this.currentTime=0;this.state='suspended'}
  async resume(){if(gesture)this.state='running'}
  async close(){this.state='closed'}
  createBuffer(_,length){const data=new Float32Array(length);return {getChannelData:()=>data}}
  createBufferSource(){
   const ctx=this;
   return {connect(out){assert.strictEqual(out,ctx.destination);this.connected=true},stop(){},
    start(){assert(this.connected);assert.equal(ctx.state,'running');fired.push(this.buffer)}};
  }
 }
 const window={AudioContext,addEventListener(k,fn){if(k==='popstate')back=fn}};
 vm.runInNewContext(launch,{document,window,history:{pushState(_,__,url){assert.equal(url,link.href)}}});
 click({ctrlKey:true});assert(!frame);
 gesture=true;click({button:0,preventDefault(){prevented=true}});gesture=false;
 assert(prevented&&frame&&frame.src===link.href);
 const shared=frame.dojoAudio;
 assert.equal(shared.state,'running');
 const key='monaka.dojo.sound.v1',prior=memory[key];memory[key]='off';
 test(`
  assert.strictEqual(audio,window.frameElement.dojoAudio);
  assert(!sound&&demoSound);tick(demoDelay);assert(demo);
  for(let i=0;i<480;i++){tick(1/60);syncDojoMusic()}
  assert(!calls.size&&!speaking&&!dojoMusic.track);
 `,frame);
 assert(fired.length>=2&&fired.every(b=>b.getChannelData(0).some(x=>Math.abs(x)>.001)));
 assert.equal(memory[key],'off');memory[key]=prior;
 back({state:null});assert(!frame&&shared.state==='closed'&&document.title==='lab');
 console.log('Lab launch plays non-silent demo effects without any in-game input and closes audio on Back OK');
}
