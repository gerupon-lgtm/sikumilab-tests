const vm=require('vm'),fs=require('fs'),assert=require('assert');
const src=fs.readFileSync('neko-punch/index.html','utf8').split('<script>')[1].split('</script>')[0];
const memory={},localStorage={getItem(k){return memory[k]},setItem(k,v){memory[k]=v}};
function test(action){
const events={},root={addEventListener:(k,v)=>events[k]=v},g=new Proxy({},{get:()=>()=>{}});
const cv={...root,getContext:()=>g,getBoundingClientRect:()=>({left:8,top:10,width:396,height:726}),setPointerCapture(){}};
const document={...root,getElementById:()=>cv},window=root;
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
scene='end';tap(111,555,1);assert.equal(scene,'intro');tick(introDuration);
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
untilScene('end');assert.equal(L,3);assert.equal(R,0);assert.equal(source,null);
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
