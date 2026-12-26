'use strict';
// Run the actual page handlers against a deterministic clock and a simulated
// motor. This tests requests and cancellation, not physical vibration.
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const dir=path.join(__dirname,'../purr-touch');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const source=fs.readFileSync(path.join(dir,'app.js'),'utf8');
const Purr=require(path.join(dir,'engine.js'));

function page({active=false,readyAt=0,api=true,fail=false,automatic=false,diagnostics=false,enabled=true}={}){
  let now=0,id=0,starts=0;
  const timers=new Map(),calls=[],nodes={},listeners={};
  const noop=()=>{};
  const draw=new Proxy({},{get:()=>noop});
  function el(key){
    if(!nodes[key])nodes[key]={style:{setProperty:noop},dataset:{},classList:{toggle:noop},
      getContext:()=>draw,querySelector:s=>el(key+s),setAttribute:noop,getBoundingClientRect:()=>({left:0,top:0}),
      append:noop,remove:noop,setPointerCapture:noop};
    return nodes[key];
  }
  for(const [,tag,key] of html.matchAll(/<input ([^>]*?id="([^"]+)"[^>]*)>/g)){
    el(key).defaultValue=tag.match(/value="([^"]+)"/)?.[1];
    el(key).defaultChecked=tag.includes('checked');
  }
  const addEventListener=(key,cb)=>(listeners[key]??=[]).push(cb);
  const emit=key=>listeners[key]?.forEach(cb=>cb({type:key}));
  const document={hidden:false,addEventListener,getElementById:el,querySelectorAll:()=>[],createElement:el};
  const navigator={userActivation:{hasBeenActive:active}};
  if(api)navigator.vibrate=pattern=>{
    const ok=navigator.userActivation?.hasBeenActive!==false&&now>=readyAt;
    calls.push({at:now,pattern,ok});
    if(fail)throw new Error('blocked');
    return ok;
  };
  class AudioContext{
    get currentTime(){return now/1000}
    resume(){return Promise.resolve()}
    createGain(){return {connect:x=>x,gain:{setValueAtTime:noop,setTargetAtTime:noop,cancelScheduledValues:noop,linearRampToValueAtTime:noop}}}
    createAnalyser(){return {connect:noop,getFloatTimeDomainData:noop}}
    createBufferSource(){return {playbackRate:{},connect:x=>x,start(){starts++},stop:noop}}
    createBuffer(){return {duration:6,copyToChannel:noop}}
    decodeAudioData(){return Promise.resolve({duration:4.8})}
  }
  const window={addEventListener,location:{search:diagnostics?'?probe=1':''}};
  vm.runInNewContext(source,{Purr,document,navigator,window,AudioContext,performance:{now:()=>now},
    fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)}),
    localStorage:{getItem:()=>JSON.stringify({model:automatic,enabled}),setItem:noop},
    requestAnimationFrame:noop,cancelAnimationFrame:noop,
    setTimeout(cb,ms){timers.set(++id,{at:now+Math.max(0,ms),cb});return id},clearTimeout:k=>timers.delete(k)});
  async function tick(ms){
    const end=now+ms;
    for(let n=0;n<2000;n++){
      await new Promise(resolve=>setImmediate(resolve));
      const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
      if(!next||next[1].at>end){now=end;return}
      now=next[1].at;timers.delete(next[0]);next[1].cb();
    }
    throw Error('timer storm');
  }
  const touch={isPrimary:true,button:0,pointerId:1,pointerType:'touch'};
  return {el,tick,emit,navigator,calls,starts:()=>starts,requests:()=>calls.filter(c=>c.pattern!==0),
    down(){el('cat').onpointerdown(touch)},
    up(){navigator.userActivation.hasBeenActive=true;el('cat').onpointerup(touch);emit('pointerup');emit('touchend');emit('click')},
    hide(){document.hidden=true;emit('visibilitychange')},
    notice:()=>el('message').hidden?'':el('message').textContent||''};
}

(async()=>{
  const first=page();
  assert(first.el('probeBox').hidden&&first.el('probeGuide').hidden);
  assert.match(first.el('hint').textContent,/タップしてはじめる/);
  first.down();await first.tick(550);
  assert.equal(first.notice(),'','Do not report a refusal during the very first stroke');
  assert.equal(first.calls.length,0,'No requests, including cancellation, before activation');
  first.up();await first.tick(120);
  assert.equal(first.starts(),0,'The first tap is silent');
  assert.equal(first.calls.length,0,'No vibration on release');
  assert.match(first.el('hint').textContent,/もなかをなでてみて/);
  first.down();await first.tick(90);
  assert.equal(first.starts(),1);
  assert.equal(first.requests().length,1,'Send while the finger is still touching');
  first.up();
  assert(first.requests()[0].ok);
  await first.tick(4000);
  assert.equal(first.requests().length,3,'Send short segments even when the first request returned true');
  assert(first.requests().every(c=>c.at<550+120+90+850));
  assert.equal(first.calls.at(-1).pattern,0);
  assert.equal(first.calls.at(-1).at,550+120+90+850);
  assert.match(first.el('hint').textContent,/もなかをなでてみて/);
  for(const automatic of [false,true]){
    const p=page({automatic});
    p.navigator.userActivation.hasBeenActive=true;
    p.emit('pointerup');  // the user tapped elsewhere on the page
    assert.match(p.el('hint').textContent,/もなかをなでてみて/);
    assert.equal(p.calls.length,0);
    p.down();await p.tick(80);
    assert.equal(p.starts(),1);
    assert(p.requests()[0].ok);
    p.hide();await p.tick(800);
    assert.equal(p.calls.at(-1).pattern,0);
  }
  const mutedVibration=page({enabled:false});
  mutedVibration.down();await mutedVibration.tick(70);
  assert.equal(mutedVibration.starts(),1);assert.equal(mutedVibration.calls.length,0);
  const second=page();second.down();second.up();
  second.down();await second.tick(125);second.up();await second.tick(100);
  second.down();await second.tick(75);
  assert.equal(second.requests().length,2,'A second stroke during the tail must not be ignored');
  second.up();await second.tick(1000);assert.equal(second.calls.at(-1).pattern,0);
  const delayed=page({active:true,readyAt:5120});
  await delayed.tick(5000);delayed.el('play').onclick();await delayed.tick(330);
  assert.deepEqual(delayed.requests().map(c=>c.ok),[false,true]);
  for(const automatic of [false,true]){
    const seq=page({active:true,automatic});
    seq.el('play').onclick();await seq.tick(760);
    const list=seq.requests();
    assert.equal(list.length,3);
    let n=0;
    for(const req of list){
      const at=automatic?Purr.monakaTime(n):1000*n/23;
      assert(Math.abs(req.at-18-at)<.01);
      n+=(req.pattern.length+1)/2;
    }
    const combined=list.flatMap(req=>req.pattern.filter((_,i)=>i%2===0));
    const expected=automatic?Purr.monakaPattern(2,true,0,n):Purr.pattern(23,2,Purr.render(23,1.8,1,'deep').actual,true,0,n);
    assert.deepEqual(combined,expected.filter((_,i)=>i%2===0));
  }
  const long=page();long.down();await long.tick(4200);
  assert.equal(long.calls.length,0);
  assert(long.el('state').textContent.includes('指を離してね'));
  long.up();await long.tick(80);assert.equal(long.requests().length,0);
  long.down();await long.tick(80);assert.equal(long.requests().length,1);
  const canceled=page();canceled.down();canceled.el('cat').onpointercancel({pointerId:1});
  assert.match(canceled.el('hint').textContent,/タップしてはじめる/);
  assert.equal(canceled.starts(),0);
  const aborted=page();aborted.down();await aborted.tick(80);aborted.hide();
  aborted.up();await aborted.tick(2000);assert.equal(aborted.calls.length,0);
  const warm=page({active:true});
  warm.el('play').onclick();await warm.tick(100);
  assert.equal(warm.requests().length,1,'Ready devices have no startup delay');
  await warm.tick(3550);
  assert.equal(warm.requests().length,5);
  for(const automatic of [false,true]){
    const cold=page({active:true,readyAt:3000,automatic});
    cold.el('play').onclick();await cold.tick(2900);
    assert.equal(cold.notice(),'');
    assert(cold.el('state').textContent.includes('準備中'));
    await cold.tick(700);
    const accepted=cold.requests().filter(c=>c.ok);
    assert(accepted.length>=1,'Recover without a second play press');
    assert.equal(cold.notice(),'');
    const t=accepted[0].at-18;
    const phase=automatic?Purr.monakaTime(Purr.monakaNext(t-.001)):Math.round(t*23/1000)*1000/23;
    assert(Math.abs(t-phase)<.01,'Rejoin the audio timeline');
    await cold.tick(1600);assert(cold.requests().filter(c=>c.ok).length>=2);
  }
  for(const cancel of [p=>p.el('play').onclick(),p=>p.el('vib').onclick(),p=>p.hide()]){
    const p=page({active:true,readyAt:3000});p.el('play').onclick();await p.tick(150);
    cancel(p);const count=p.requests().length;await p.tick(6000);
    assert.equal(p.requests().length,count);assert.equal(p.notice(),'');
  }
  const short=page({readyAt:3000});short.down();short.up();short.down();await short.tick(95);short.up();await short.tick(4000);
  assert(!short.requests().some(c=>c.ok),'No orphan buzz after a short touch');
  short.down();await short.tick(100);assert(short.requests().at(-1).ok);
  const test=page({active:true,readyAt:3000});test.el('pulse').onclick();await test.tick(4500);
  assert.equal(test.requests().filter(c=>c.ok).length,1);
  assert.equal(test.el('pulse').disabled,false);assert.equal(test.notice(),'');
  const hidden=page({active:true,readyAt:3000});hidden.el('pulse').onclick();await hidden.tick(100);
  hidden.hide();await hidden.tick(4000);assert.equal(hidden.requests().length,1);
  const older=page({active:true});delete older.navigator.userActivation;
  older.el('play').onclick();await older.tick(100);assert.equal(older.requests().length,1);
  const denied=page({active:true,readyAt:Infinity});
  denied.el('play').onclick();await denied.tick(5000);
  assert(denied.notice().includes('振動'));
  const limit=denied.requests().length;assert(limit<=6);
  await denied.tick(6000);assert.equal(denied.requests().length,limit);
  const blocked=page({active:true,fail:true});blocked.el('pulse').onclick();await blocked.tick(5000);
  assert.equal(blocked.requests().length,1);assert(blocked.notice().includes('振動'));
  const probe=page({active:true,readyAt:3000,diagnostics:true});
  assert(!probe.el('probeBox').hidden&&!probe.el('probeGuide').hidden);
  probe.el('probe').onclick();
  assert.equal(probe.el('probe').textContent,'中止');
  await probe.tick(2999);assert.equal(probe.requests().length,1);
  await probe.tick(250);
  assert.equal(probe.el('pulse').disabled,false);
  assert.equal(probe.el('probe').textContent,'もう一度試す');
  assert.equal(probe.el('probe').disabled,false);
  assert.equal(probe.requests().length,2);
  probe.el('probe').onclick();await probe.tick(5000);
  assert.deepEqual(probe.requests().map(c=>[c.at,c.pattern,c.ok]),[[0,200,false],[3000,200,true],[3249,200,true]]);
  assert.match(probe.el('probeReadout').textContent,/A.*未受付\nB.*受付\nC.*受付/);
  for(const cancel of [p=>p.el('probe').onclick(),p=>p.el('vib').onclick(),p=>p.hide(),p=>p.emit('pagehide'),p=>p.el('play').onclick()]){
    const test=page({active:true,diagnostics:true});test.el('probe').onclick();await test.tick(140);
    cancel(test);await test.tick(4000);
    assert.equal(test.requests().filter(c=>c.pattern===200).length,1);
    assert.equal(test.calls[1].pattern,0);
  }
  const unsupported=page({api:false});unsupported.down();await unsupported.tick(300);
  assert.equal(unsupported.starts(),1);assert(unsupported.el('probeBox').hidden);assert(unsupported.el('vib').disabled);assert.equal(unsupported.notice(),'');
  console.log('PASS first touch / immediate start / 3 s recovery / audio sync / cancellation / test / persistent failure');
})().catch(e=>{console.error(e);process.exitCode=1});
