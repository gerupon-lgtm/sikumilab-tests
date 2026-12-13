const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = require('node:path').join(__dirname,'../purr-touch');
const {render,pattern}=require(dir+'/engine.js');
for(let hz=18;hz<=35;hz++){
  for(let m=0;m<3;m++)for(const follow of [true,false]){
    for(const first of [0,245]){
      const p=pattern(hz,m,1.8,follow,first,hz);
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
for(const [freq,breath,harm] of [[25,1.8,.65],[18,.8,0],[35,4,1],[23,2,.7]]){
  const {samples,rate,speed,actual}=render(freq,breath,harm);
  assert(samples.every(s=>Math.abs(s)<.91));
  assert(samples.some(s=>Math.abs(s)>.3));
  assert(Math.abs(actual-breath)<.02);
  assert(Math.abs(samples.length/(rate*speed)*freq-Math.round(samples.length/(rate*speed)*freq))<1e-8);
  assert.equal(Math.abs(samples[0]),0);assert.equal(Math.abs(samples.at(-1)),0);
}
const text=f=>fs.readFileSync(dir+'/'+f,'utf8');
const version=text('sw.js').match(/version='([\d.]+)'/)[1];
assert(text('index.html').includes('v'+version));
const manifest=JSON.parse(text('manifest.webmanifest'));
assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');
for(const file of ['index.html','app.js','manifest.webmanifest'])for(const m of text(file).matchAll(/([a-z0-9\-]+\.[a-z]+)\?v=([0-9.]+)/g)){
  assert.equal(m[2],version);
  assert(fs.existsSync(dir+'/'+m[1]));
  if(m[1]!=='sw.js')assert(text('sw.js').includes("'"+m[1]+"'"));
}
console.log('PASS',version,'18–35 Hz / patterns / audio buffers / cache');
