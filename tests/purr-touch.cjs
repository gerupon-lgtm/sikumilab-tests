const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = require('node:path').join(__dirname,'../purr-touch');
const {render,pattern}=require(dir+'/engine.js');
for(let hz=10;hz<=35;hz+=.5){
  for(let m=0;m<3;m++)for(const follow of [true,false]){
    for(const first of [0,245]){
      const p=pattern(hz,m,1.8,follow,first,Math.ceil(hz));
      assert(p.length<100 && p.every(v=>v>0&&Number.isInteger(v)));
      let pos=0;
      for(let i=0;i<hz;i++){
        assert(Math.abs(pos-i*1000/hz)<1.001);
        pos+=p[2*i]+(p[2*i+1]||0);
      }
    }
  }
}
for(let i=0;i<3;i++)assert.deepEqual(pattern(25,i,1.8,false,0,2),[10+10*i,30-10*i,10+10*i]);
for(const [hz,period] of [[10,100],[12.5,80],[25,40]]){
  for(let m=0;m<3;m++){
    const on=period*(m+1)/4;
    assert.deepEqual(pattern(hz,m,1.8,false,0,2),[on,period-on,on]);
  }
}
for(const tone of ['soft','deep'])
for(const [freq,breath,harm] of [[10,.8,0],[12.5,1.8,.65],[25,1.8,.65],[18,.8,0],[35,4,1],[23,2,.7]]){
  const {samples,rate,speed,actual}=render(freq,breath,harm,tone);
  assert(samples.every(s=>Math.abs(s)<.91));
  assert(samples.some(s=>Math.abs(s)>.3));
  assert(Math.abs(actual-breath)<.02);
  assert(Math.abs(samples.length/(rate*speed)*freq-Math.round(samples.length/(rate*speed)*freq))<1e-8);
  assert.equal(Math.abs(samples[0]),0);assert.equal(Math.abs(samples.at(-1)),0);
}
// Relative high-frequency energy after applying a first difference twice.
const energy=tone=>{
  const a=render(25,1.8,.65,tone).samples;
  let sum=0;
  for(let i=2;i<a.length;i++)sum+=(a[i]-2*a[i-1]+a[i-2])**2;
  return sum/a.length;
};
assert(energy('deep')<energy('soft'));
const {monakaTime,monakaNext,monakaPattern,monakaMs}=require(dir+'/engine.js');
const wav=fs.readFileSync(dir+'/monaka.wav');
assert.equal(wav.toString('ascii',0,4),'RIFF');
assert.equal(wav.readUInt32LE(24),24000);
assert.equal(wav.readUInt16LE(22),1);
assert.equal(wav.readUInt16LE(34),16);
assert.equal(wav.readUInt32LE(40),monakaMs*48);
assert.equal(wav.length,monakaMs*48+44);
// Hash only the reviewed resynthesis, never the reference recording.
assert.equal(require('node:crypto').createHash('sha256').update(wav.subarray(44)).digest('hex'),
  'e24efe3e89ce87daaf6acb3fc137efbe57e8287a35ad7a772efd2c7753169a7c');
assert.equal(monakaTime(110),4800);
assert.equal(monakaTime(110*750),3600000);
for(let n=0;n<330;n++){
  const t=monakaTime(n);
  assert.equal(monakaNext(t),n);
  assert.equal(monakaNext(t+.1),n+1);
  assert.equal(monakaTime(n+110)-t,4800);
  for(let mode=0;mode<3;mode++)for(const follow of [true,false]){
    const p=monakaPattern(mode,follow,n,18);
    assert(p.length===35&&p.every(v=>Number.isInteger(v)&&v>0));
    for(let i=0;i<17;i++){
      assert.equal(p[2*i]+p[2*i+1],monakaTime(n+i+1)-monakaTime(n+i));
    }
  }
}
for(let j=0;j<6;j++){
  const first=monakaNext(j*800+70),last=monakaNext(j*800+720);
  const hz=(last-first)*1000/(monakaTime(last)-monakaTime(first));
  assert(Math.abs(hz-(j%2?23.5:22.4))<.35);
}
const text=f=>fs.readFileSync(dir+'/'+f,'utf8');
const version=text('sw.js').match(/version='([\d.]+)'/)[1];
assert(text('index.html').includes('v'+version));
assert(text('index.html').includes('min="10" max="35" step="0.5"'));
assert(text('index.html').includes('data-hz="12.5"'));
const html=text('index.html');
assert.deepEqual([...html.matchAll(/data-tone="([^"]+)"/g)].map(m=>m[1]),['deep','soft']);
assert(html.includes('id="manual" aria-pressed="true"'));
assert(html.includes('data-tone="deep" aria-pressed="true">やわらか</button>'));
assert(html.includes('data-tone="soft" aria-pressed="false">かため</button>'));
assert(html.includes('data-mode="2" aria-pressed="true"'));
assert(html.includes('id="sync" checked'));
for(const [id,value] of Object.entries({vol:100,freq:23,harm:100,breath:1.8,offset:0})){
  const input=html.match(new RegExp('<input [^>]*id="'+id+'"[^>]*>'))[0];
  assert.equal(Number(input.match(/value="([^"]+)"/)[1]),value);
}
for(const tone of ['deep','soft']){
  const pcm=render(23,1.8,1,tone);
  assert(pcm.samples.every(s=>Math.abs(s)<.91));
  const p=pattern(23,2,pcm.actual,true,0,23);
  assert.equal(Math.max(...p.filter((v,i)=>i%2===0)),33);
}
const entrance=text('../index.html');
assert(entrance.includes('./purr-touch/?v='+version+'"'));
assert(entrance.includes('purr-touch/cat.webp?v='+version));
assert(html.includes('photo.js?v='+version));
assert(html.includes('id="settings" aria-label="音と振動の設定" hidden'));
assert(html.includes('id="photoFile" type="file" accept="image/*"'));
const manifest=JSON.parse(text('manifest.webmanifest'));
assert(html.includes('<h1>'+manifest.name+'</h1>'));
assert(entrance.includes('<h2>'+manifest.name+'</h2>'));
assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');
for(const file of ['index.html','app.js','photo.js','manifest.webmanifest'])for(const m of text(file).matchAll(/([a-z0-9\-]+\.[a-z]+)\?v=([0-9.]+)/g)){
  assert.equal(m[2],version);
  assert(fs.existsSync(dir+'/'+m[1]));
  if(m[1]!=='sw.js')assert(text('sw.js').includes("'"+m[1]+"'"));
}
console.log('PASS',version,'Monaka 4.8 s PCM / pulse grid / 10–35 Hz / cache');
