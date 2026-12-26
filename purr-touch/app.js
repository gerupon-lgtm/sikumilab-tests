'use strict';
const $=id=>document.getElementById(id), cat=$('cat'), ctx2=$('meter').getContext('2d');
const params=['vol','freq','harm','breath','offset'];
// Use the new listening preset once on upgrade. Keep older preferences intact.
const pref='purr-touch/v2';
let model,modelBuffer,modelBytes;
const useModel=()=>model&&!recording;
// Fetch before the first interaction, but resume AudioContext in the tap handler.
function preload(){
  return fetch('./monaka.wav?v=0.2.0').then(r=>{
    if(!r.ok)throw Error('model');
    return r.arrayBuffer();
  }).catch(()=>null);
}
modelBytes=preload();
async function loadModel(){
  if(modelBuffer)return;
  const bytes=await modelBytes;
  if(!bytes)throw Error('model');
  const buffer=await ac.decodeAudioData(bytes.slice(0));
  if(Math.abs(buffer.duration-Purr.monakaMs/1000)>.001)throw Error('model');
  modelBuffer=buffer;
}
const vibrate=typeof navigator.vibrate==='function';
// A cold launch can briefly return false even after the first interaction.
// A true result is not feedback from the motor. Keep the first batches short.
const launched=performance.now(),startupEnd=launched+3300;
const allowLab=window.location?.hostname!=='nade.sikumilab.com';
const showDiagnostics=allowLab&&/(?:\?|&)probe=1(?:&|$)/.test(window.location?.search);
const lab=allowLab&&(showDiagnostics||/(?:\?|&)lab=1(?:&|$)/.test(window.location?.search));
$('page').classList.toggle('lab',lab);
$('settings').hidden=!lab;
$('sound').hidden=lab;
let probePhase='idle',probeLog=[];
// A completed first gesture arms the photo. Never start a purr on its release.
let firstGesture=true;
function needsTap(){
  return firstGesture&&enabled&&!playing&&!latched&&!busy;
}
function finishFirstGesture(e){
  if(!firstGesture||document.hidden||e.isTrusted===false)return;
  if(navigator.userActivation?.hasBeenActive===false)return;
  firstGesture=false;
  status();
}
for(const event of ['pointerup','touchend','click']){
  document.addEventListener(event,finishFirstGesture);
}
const retryDelays=[180,360,720,1000,1000];
let pendingVib=null, motorRequested=false, acceptedOnce=false, retryIndex=0, vibFailed=false;
const vibFailure='振動を開始できませんでした。端末の設定を確認して、再度お試しください。';
let tone,mode,enabled,recording=false,localBuffer=null;
let ac,master,analyser,voice,cache,epoch=0,breath=1.8,playing=false,latched=false;
let pointer=null,lastHeart=-Infinity, tail, vibTimer, refresh, testEnd, busy=false, serial=0, loopId, pendingInstall;
const num=id=>Number($(id).value);
const notice=s=>{ $('message').textContent=s;$('message').hidden=!s; };
const unsupported='このブラウザは振動非対応です。音だけで試せます。';
function defaults(){
  params.forEach(id=>$(id).value=$(id).defaultValue);
  model=false;
  tone='deep';
  mode=2;
  enabled=vibrate;
  $('sync').checked=$('sync').defaultChecked;
  recording=false;
}
function load(){
  defaults();
  try{
    let data=JSON.parse(localStorage.getItem(pref));
    if(data){
      model=data.model===true;
      params.forEach(id=>{ if(Number.isFinite(data[id]))$(id).value=data[id]; });
      if(['deep','soft'].includes(data.tone))tone=data.tone;
      if([0,1,2].includes(data.mode))mode=data.mode;
      enabled=vibrate&&data.enabled!==false;
      $('sync').checked=data.follow!==false;
    }
  }catch{}
}
function save(){
  const obj={model,tone,mode,enabled,follow:$('sync').checked};
  for(const id of params)obj[id]=num(id);
  try{localStorage.setItem(pref,JSON.stringify(obj))}catch{}
}
// Muting the everyday view must not overwrite the listening comparison preset.
const muteKey='purr-touch/muted';
let muted=false;
function volume(){
  return lab?num('vol')/100:muted?0:(num('vol')||100)/100;
}
function soundButton(){
  $('sound').title=muted?'音を出す':'音を消す';
  $('sound').setAttribute('aria-label',$('sound').title);
  $('sound').querySelector('use').setAttribute('href',muted?'#i-muted':'#i-volume');
}
$('sound').onclick=()=>{
  muted=!muted;
  if(master)master.gain.setTargetAtTime(volume(),ac.currentTime,.02);
  soundButton();
  try{localStorage.setItem(muteKey,muted?'1':'0')}catch{}
};
function showValues(){
  const automatic=useModel();
  $('manual').setAttribute('aria-pressed',!model&&!recording);
  $('monaka').setAttribute('aria-pressed',automatic);
  $('manualTones').hidden=model||recording;
  $('manualFreq').hidden=automatic;
  $('manualDetail').hidden=automatic;
  $('rhythm').hidden=!automatic;
  if(!automatic)delete $('rhythm').dataset.side;
  params.forEach((id,i)=>{
    const el=$(id),n=num(id);
    el.style.setProperty('--pos',((n-el.min)/(el.max-el.min))*100+'%');
    $(id+'Out').innerHTML=(id==='offset'&&n>0?'+':'')+(id==='breath'?n.toFixed(1):n)+'<small>'+['%','Hz','%','秒','ms'][i]+'</small>';
  });
  document.querySelectorAll('[data-tone]').forEach(b=>{
    b.setAttribute('aria-pressed',b.dataset.tone===tone);
    b.disabled=recording;
  });
  document.querySelectorAll('[data-hz]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.hz)===num('freq')));
  const step=1000/num('freq');
  document.querySelectorAll('[data-mode]').forEach((b,i)=>{
    b.setAttribute('aria-pressed',mode===i);
    b.querySelector('small').textContent=automatic?['約11 ms','約22 ms','約33 ms'][i]:Math.round(step*(i+1)/4)+' ms';
  });
  $('vib').setAttribute('aria-checked',enabled);
  $('vib').disabled=!vibrate;
  $('pulse').disabled=!vibrate||playing||busy;
  const len=Math.round(step*(mode+1)/4);
  $('info').textContent=!vibrate?unsupported:automatic?'合成音に合わせて約43〜45 ms周期で振動':((1000%num('freq')?'約':'')+Math.round(step)+' ms 周期 ・ 振動 '+len+' ms ＋ 休止 '+(Math.round(step)-len)+' ms'+($('sync').checked?'（最大時）':''));
  $('synth').setAttribute('aria-pressed',!recording);
  $('real').setAttribute('aria-pressed',recording);
  $('fileHint').hidden=!recording;
  $('harm').disabled=recording;
}
function vibStatus(){
  const waiting=pendingVib;
  const preparing=retryIndex>0;
  $('probeBox').hidden=!showDiagnostics||!vibrate;
  $('probeGuide').hidden=!showDiagnostics||!vibrate;
  $('probe').disabled=playing||(busy&&probePhase!=='waiting');
  $('state').textContent=probePhase==='waiting'?'振動チェック中':waiting?(pointer!==null?'初回は指を離すと開始':'振動するには一度タップ'):
    preparing?'振動を準備中…':playing?(recording?'録音を再生中':latched?'連続再生中':'ゴロゴロ…'):'待機中';
  $('pulse').textContent=busy&&probePhase==='idle'?(waiting||preparing?'準備中…':'テスト中…'):'振動テスト';
}
function status(){
  cat.classList.toggle('playing',playing);
  vibStatus();
  const name=cat.dataset.name??'もなか';
  const start=needsTap();
  cat.classList.toggle('intro',start);
  cat.setAttribute('aria-label',start?'タップしてはじめる':(name||'猫')+'をなでる。キーボードではスペースキーで再生と停止');
  $('hint').textContent=start?'タップしてはじめる':playing?
    (pointer!==null?'ゴロゴロ…':latched?'連続再生中':(name?name+'の':'')+'ゴロゴロ'):
    (name?name+'を':'')+'なでてみて';
  $('play').querySelector('use').setAttribute('href',latched?'#i-stop':'#i-play');
  $('play').querySelector('span').textContent=latched?'停止':'連続再生';
  $('pulse').disabled=!vibrate||playing||busy;
}
function audio(){
  if(!ac){
    ac=new AudioContext({latencyHint:'interactive'});
    master=ac.createGain();analyser=ac.createAnalyser();analyser.fftSize=1024;
    master.gain.value=volume();
    master.connect(analyser).connect(ac.destination);
  }
  return ac;
}
function fade(v,t,d){
  if(v.gain.gain.cancelAndHoldAtTime)v.gain.gain.cancelAndHoldAtTime(t);
  else v.gain.gain.cancelScheduledValues(t);
  v.gain.gain.setTargetAtTime(0,t,d);
  v.src.stop(t+d*7+.02);
}
function startVoice(){
  const src=ac.createBufferSource(),gain=ac.createGain();
  const automatic=useModel();
  if(automatic){
    src.buffer=modelBuffer;
    breath=1.6;
  }else if(recording){
    src.buffer=localBuffer;
    breath=num('breath');
  }else{
    const key=tone+'/'+['freq','breath','harm'].map(num).join('/');
    if(!cache||key!==cache.key){
      const r=Purr.render(num('freq'),num('breath'),num('harm')/100,tone);
      let buffer=ac.createBuffer(1,r.samples.length,r.rate);
      buffer.copyToChannel(r.samples,0);
      cache={key,buffer,speed:r.speed,actual:r.actual};
    }
    breath=cache.actual;src.buffer=cache.buffer;src.playbackRate.value=cache.speed;
  }
  src.loop=true;
  src.connect(gain).connect(master);
  const now=ac.currentTime;
  const switching=voice && !automatic && !voice.automatic && voice.freq===num('freq') && voice.breath===breath && !recording && !voice.recording;
  if(switching){
    // Keep the current pulse and breathing phase while auditioning a different tone.
    const at=Math.max(now+.012,epoch);
    const offset=((at-epoch)*cache.speed)%cache.buffer.duration;
    fade(voice,at,.022);
    gain.gain.setValueAtTime(0,at);
    gain.gain.setTargetAtTime(1,at,.022);
    src.start(at,offset);
    voice={src,gain,automatic,recording,freq:num('freq'),breath};
    // Reset clears the pending vibration even when audio keeps its phase.
    if(enabled&&vibTimer==null)scheduleVib();
    return;
  }
  if(voice)fade(voice,now,.018);
  epoch=now+.018+Math.max(0,-num('offset')/1000);
  gain.gain.setValueAtTime(0,epoch);gain.gain.linearRampToValueAtTime(1,epoch+.075);
  src.start(epoch);voice={src,gain,automatic,recording,freq:num('freq'),breath};
  scheduleVib();
}
// Touch activation can arrive on pointerup or touchend, after audio starts.
function whenActivated(start){
  if(document.hidden)return;
  if(navigator.userActivation?.hasBeenActive===false){
    pendingVib=start;vibStatus();return;
  }
  start();
}
function resumeVib(){
  if(!pendingVib||document.hidden||navigator.userActivation?.hasBeenActive===false)return;
  const start=pendingVib;
  pendingVib=null;vibStatus();start();
}
for(const event of ['pointerup','touchend','click','keydown']){
  document.addEventListener(event,resumeVib);
}
function buzz(pattern,retry){
  if(document.hidden||!vibrate)return false;
  let result;
  try{result=navigator.vibrate(pattern)}catch{}
  if(result){
    motorRequested=acceptedOnce=true;
    if(retryIndex){retryIndex=0;vibStatus()}
    return true;
  }
  const remaining=Math.max(startupEnd-performance.now(),retryIndex===0?retryDelays[0]:0);
  if(result===false&&!acceptedOnce&&remaining>0&&retryIndex<retryDelays.length){
    // Recompute the pattern from the audio clock, never replay missed beats.
    const delay=Math.min(retryDelays[retryIndex++],Math.ceil(remaining));
    vibTimer=setTimeout(()=>whenActivated(retry),delay);
    vibStatus();
    return false;
  }
  clearVib();vibFailed=true;notice(lab?vibFailure:'振動が使えないため、音だけでお楽しみください。');
  return false;
}
// Diagnostic only: identical single pulses, no retries and no audio scheduling.
// B deliberately needs no second gesture. Never infer motor activity from true.
function probePulse(label){
  const since=((performance.now()-launched)/1000).toFixed(2);
  let response='エラー';
  try{
    const ok=navigator.vibrate(200);
    if(ok)motorRequested=true;
    response=ok?'受付':'未受付';
  }catch{}
  probeLog.push(label+'　起動後 '+since+'秒 ・ '+response);
  $('probeReadout').hidden=false;
  $('probeReadout').textContent=probeLog.join('\n');
}
function showProbe(phase,button,help){
  probePhase=phase;
  $('probe').textContent=button;
  $('probeHelp').textContent=help;
  status();
}
$('probe').onclick=()=>{
  if(playing||!vibrate||document.hidden)return;
  if(probePhase==='waiting'){clearVib();return}
  if(busy)return;
  notice('');
  const repeat=probePhase==='repeat';
  clearVib();
  busy=true;showValues();
  if(repeat){
    probePulse('C　再タップ');
    showProbe('finishing','再チェック','受付はブラウザの応答です。実際に振動したのはどれですか？');
    testEnd=setTimeout(clearVib,240);
    return;
  }
  probeLog=[];
  probePulse('A　すぐ');
  showProbe('waiting','中止','Bは3秒後。画面に触れずにお待ちください。');
  vibTimer=setTimeout(()=>{
    if(document.hidden||probePhase!=='waiting'){clearVib();return}
    probePulse('B　自動');
    showProbe('repeat','もう一度試す','Bまで完了。押すとCを試せます。');
    testEnd=setTimeout(()=>{busy=false;motorRequested=false;status()},240);
  },3000);
};
function clearVib(){
  if(probePhase==='finishing')probePhase='idle';
  if(probePhase==='waiting'||probePhase==='repeat'){
    if(probePhase==='waiting')$('probeReadout').textContent+='\n中止しました。';
    showProbe('idle','再チェック','1回押すと、すぐと3秒後に振動を試します。');
  }
  clearTimeout(vibTimer);vibTimer=null;clearTimeout(testEnd);
  pendingVib=null;retryIndex=0;
  if(motorRequested){
    try{navigator.vibrate(0)}catch{}
    motorRequested=false;
  }
  if(vibFailed){vibFailed=false;notice('')}
  busy=false;vibStatus();$('pulse').disabled=!vibrate||playing;
}
function outputTime(){
  const ts=ac.getOutputTimestamp?.();
  if(ts&&ts.performanceTime>0)return ts.performanceTime+(epoch-ts.contextTime)*1000;
  return performance.now()+(epoch-ac.currentTime+(ac.outputLatency||0)+(ac.baseLatency||0))*1000;
}
function scheduleVib(){
  clearVib();
  if(!playing||!enabled)return;
  const hz=num('freq'), step=1000/hz, auto=voice?.automatic;
  const normalCount=auto?18:Math.round(hz*1.2);
  let shortBatches=2;
  const timeAt=auto?Purr.monakaTime:n=>n*step;
  const next=(n)=>{
    if(!playing||!enabled||document.hidden)return;
    const start=outputTime()+num('offset'),now=performance.now();
    const elapsed=now-start-6;
    n=Math.max(n,auto?Purr.monakaNext(elapsed):Math.ceil(elapsed/step));
    // Split, don't duplicate, the first ~0.5 s. A short stroke previously
    // stopped before the second call. Keep every boundary on the pulse grid.
    const count=shortBatches>0?(auto?5:Math.round(hz*.24)):normalCount;
    const pat=auto?Purr.monakaPattern(mode,$('sync').checked,n,count):
      Purr.pattern(hz,mode,breath,$('sync').checked,n,count);
    vibTimer=setTimeout(()=>{
      if(!playing||!enabled||document.hidden||!buzz(pat,()=>next(n)))return;
      if(shortBatches>0)shortBatches--;
      vibTimer=setTimeout(()=>next(n+count),timeAt(n+count)-timeAt(n)-65);
    },Math.max(0,start+timeAt(n)-now));
  };
  whenActivated(()=>next(0));
}
function audioError(){
  const missing=useModel()&&!modelBuffer;
  stop();
  if(missing)modelBytes=preload();
  if(!lab){notice('音を再生できませんでした。もう一度なでてみてください。');return}
  notice(missing?'もなかの音を読み込めませんでした。通信を確認して再生し直すか、手動調整を選んでください。':'音声を開始できませんでした。Chromeで開き直してください。');
}
async function begin(newStroke=false){
  clearTimeout(tail);
  if(playing){
    if(enabled&&(vibFailed||(newStroke&&!latched)))scheduleVib();
    status();return;
  }
  const token=++serial;
  if(busy)clearVib();
  notice('');
  try{
    await audio().resume();
    if(token!==serial||document.hidden)return;
    if(useModel())await loadModel();
    if(token!==serial||document.hidden)return;
    playing=true;startVoice();status();draw();
  }catch(e){if(token===serial)audioError();}
}
function stop(){
  serial++;clearTimeout(refresh);clearTimeout(tail);
  playing=latched=false;pointer=null;clearVib();
  if(voice){fade(voice,ac.currentTime,.028);voice=null}
  delete $('rhythm').dataset.side;
  status();cancelAnimationFrame(loopId);draw();
}
function updateVoice(){
  clearTimeout(refresh);
  if(!playing)return;
  const token=++serial;
  refresh=setTimeout(async()=>{
    try{
      if(useModel())await loadModel();
      if(token!==serial||!playing)return;
      startVoice();status();
    }catch(e){if(token===serial)audioError()}
  },70);
}
$('play').onclick=()=>{if(latched){stop();return}latched=true;begin()};
$('vib').onclick=()=>{enabled=!enabled;showValues();save();scheduleVib();status()};
$('pulse').onclick=()=>{
  if(playing||busy||!vibrate||document.hidden)return;
  notice('');clearVib();
  busy=true;showValues();vibStatus();
  const test=()=>{
    if(!busy||playing||document.hidden)return;
    const pattern=useModel()?Purr.monakaPattern(mode,$('sync').checked):
      Purr.pattern(num('freq'),mode,num('breath'),$('sync').checked,0,Math.floor(num('freq')));
    if(buzz(pattern,test)){
      vibStatus();testEnd=setTimeout(clearVib,1010);
    }
  };
  whenActivated(test);
};
document.querySelectorAll('[data-mode]').forEach((b,i)=>b.onclick=()=>{
  mode=i;showValues();save();scheduleVib();
});
for(const key of ['monaka','manual'])$(key).onclick=()=>{
  if(!recording&&model===(key==='monaka'))return;
  model=key==='monaka';recording=false;notice('');
  clearVib();showValues();save();updateVoice();
};
document.querySelectorAll('[data-tone]').forEach(b=>b.onclick=()=>{
  if(tone===b.dataset.tone||recording)return;
  tone=b.dataset.tone;showValues();save();updateVoice();
});
document.querySelectorAll('[data-hz]').forEach(b=>b.onclick=()=>{
  if(num('freq')===Number(b.dataset.hz))return;
  $('freq').value=b.dataset.hz;showValues();save();updateVoice();
});
$('sync').onchange=()=>{showValues();save();scheduleVib()};
params.forEach(id=>{
  $(id).oninput=()=>{
    showValues();
    if(id==='vol'){if(master)master.gain.setTargetAtTime(num(id)/100,ac.currentTime,.02)}
    else if(id==='offset')scheduleVib();
    else updateVoice();
  };
  $(id).onchange=save;
});
$('reset').onclick=()=>{
  ++loadIndex;
  $('filename').textContent=localName;
  defaults();
  clearVib();notice('');showValues();save();
  if(master)master.gain.setTargetAtTime(num('vol')/100,ac.currentTime,.02);
  updateVoice();
};
function heart(e){
  const now=performance.now();
  if(now-lastHeart<175)return;
  lastHeart=now;
  const rect=cat.getBoundingClientRect(),el=document.createElement('span');
  el.className='hearts';el.textContent='♥';el.setAttribute('aria-hidden','true');
  el.style.left=(e.clientX-rect.left)+'px';el.style.top=(e.clientY-rect.top)+'px';
  cat.append(el);setTimeout(()=>el.remove(),900);
}
cat.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  if(needsTap()){
    $('state').textContent='一度、指を離してね';
    $('hint').textContent='一度、指を離してね';
    return;
  }
  cat.classList.toggle('petted',true);
  pointer=e.pointerId;cat.setPointerCapture(pointer);heart(e);vibStatus();begin(true);
};
cat.onpointermove=e=>{if(e.pointerId===pointer)heart(e)};
cat.onpointerup=cat.onlostpointercapture=e=>{
  if(e.pointerId!==pointer)return;
  pointer=null;status();
  // On first touch some Android browsers unlock audio only on release.
  if(!playing&&ac?.state==='suspended')begin();
  if(!latched)tail=setTimeout(stop,850);
};
cat.onpointercancel=e=>{if(needsTap())status();if(e.pointerId===pointer){pointer=null;if(!latched)stop();else status()}};
cat.oncontextmenu=e=>e.preventDefault();
cat.onclick=e=>{if(e.detail===0&&!needsTap())$('play').click()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
const samples=new Float32Array(1024);
function draw(){
  if(!lab)return;
  ctx2.clearRect(0,0,560,70);
  if(playing)analyser.getFloatTimeDomainData(samples);
  if(playing&&voice?.automatic&&useModel()){
    const phase=Math.max(0,performance.now()-outputTime())%1600/1600;
    const rhythm=$('rhythm');
    rhythm.style.setProperty('--phase',phase);
    const side=phase<.5?'0':'1';
    if(rhythm.dataset.side!==side)rhythm.dataset.side=side;
  }
  ctx2.strokeStyle='#fff';ctx2.lineWidth=6;ctx2.lineCap='round';
  ctx2.beginPath();
  for(let i=0;i<47;i++){
    let h=1.5;
    if(playing){
      let peak=0;for(let j=0;j<21;j++)peak=Math.max(peak,Math.abs(samples[21*i+j]));
      h+=Math.min(29,peak*65);
    }else h+=Math.pow(Math.sin(i*1.24),2)*(.1+Math.pow(Math.sin(i*.29+1.1),2))*Math.sin(Math.PI*i/46)*17;
    ctx2.moveTo(i*12+4,35-h);ctx2.lineTo(i*12+4,35+h);
  }
  ctx2.stroke();if(playing)loopId=requestAnimationFrame(draw);
}
$('options').onclick=()=>{
  const ex=$('extra');ex.hidden=!ex.hidden;$('options').setAttribute('aria-expanded',!ex.hidden);
  if(!ex.hidden)$('options').scrollIntoView({block:'nearest'});
};
$('help').onclick=()=>{stop();$('guide').showModal()};
$('close').onclick=()=>$('guide').close();
$('guide').onclick=e=>{if(e.target===$('guide')&&e.clientX<$('guide').getBoundingClientRect().left)$('guide').close()};
let loadIndex=0,localName='';
$('file').onchange=async()=>{
  const file=$('file').files[0];if(!file)return;
  const id=++loadIndex;
  $('file').value='';
  if(file.size>24*1024*1024){$('filename').textContent='24 MB以下の録音を選んでください。';return}
  $('filename').textContent='読み込み中…';
  try{
    const buf=await audio().decodeAudioData(await file.arrayBuffer());
    if(id!==loadIndex)return;
    localBuffer=buf;localName=file.name;$('filename').textContent=localName;$('sources').hidden=false;
    recording=true;showValues();updateVoice();
  }catch{if(id===loadIndex)$('filename').textContent='この音声を読めません。WAVやMP3をお試しください。'}
};
for(const key of ['synth','real'])$(key).onclick=()=>{recording=key==='real';showValues();updateVoice()};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e;$('install').hidden=false});
$('install').onclick=async()=>{if(pendingInstall){await pendingInstall.prompt();pendingInstall=null;$('install').hidden=true}};
if('serviceWorker' in navigator){
  const current=navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(current)location.reload()});
  navigator.serviceWorker.register('./sw.js?v=0.2.0',{scope:'./',updateViaCache:'none'})
    .then(()=>navigator.serviceWorker.ready)
    .then(()=>$('offline').textContent='オフライン再生の準備ができました。')
    .catch(()=>$('offline').textContent='オフラインの準備ができませんでした。オンラインでお試しください。');
}else $('offline').textContent='この環境ではオフライン機能を利用できません。';
load();
if(!lab){
  try{muted=(localStorage.getItem(muteKey)??(num('vol')===0?'1':'0'))==='1'}catch{}
  soundButton();
}
showValues();status();draw();
