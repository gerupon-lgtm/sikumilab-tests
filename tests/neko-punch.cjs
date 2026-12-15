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
test(`down();up();down();for(let i=0;i<1200;i++)tick(1/60);assert.equal(scene,'end');assert.equal(R,3);assert.equal(L,0);assert.equal(stats.sat,1);assert.equal(stats.joy,1);up();`)
test(`assert.equal(stats.sat,1);assert.equal(stats.joy,1);down();up();down();events.pointercancel({pointerId:2});assert.equal(held,false);assert.equal(scene,'invite');for(let c=0;c<3;c++){down();for(let i=0;i<350&&scene!=='pounce';i++)tick(1/60);up();for(let i=0;i<120;i++)tick(1/60)}assert.equal(L,3);assert.equal(R,0);assert.equal(stats.mood,3);assert.equal(stats.sat,1);assert.equal(stats.joy,1)`);
test(`assert.equal(stats.mood,3);assert.equal(stats.joy,1);console.log('pointer hold, withdrawal, score, re-entry OK')`)

test(`start();
for(const stage of ['stalk','warn','fake']){
 down();feint=true;for(let i=0;i<340&&scene!==stage;i++)tick(1/60);
 assert.equal(scene,stage);up();assert.equal(scene,'hop');down();up();
 for(let i=0;i<125;i++)tick(1/60)
}
assert.equal(R,3);assert.equal(L,0);assert.equal(stats.joy,2);assert.equal(stats.sat,2)`);
test(`for(level=0;level<3;level++){
 start();down();feint=true;
 while(scene!=='fake')tick(.03);while(scene!=='pounce')tick(.03);
 tick(deadline-.001);up();tick(.01);assert.equal(L,1);assert.equal(R,0);
 start();down();while(scene!=='pounce')tick(.03);tick(deadline);up();
 assert.equal(R,1);assert.equal(L,0);
 start();down();while(scene!=='pounce')tick(.03);events.pointercancel({pointerId:2});
 assert.equal(scene,'invite');assert.equal(R+L,0);
}
console.log('early close, feint, three launch windows, late release, cancel OK')`);
const version=src.match(/const version='([^']+)'/)[1];
for (const f of ['index.html','neko-punch/index.html','neko-punch/manifest.webmanifest','neko-punch/sw.js','neko-punch/README.md']) {
 const data=fs.readFileSync(f,'utf8');
 assert(data.includes(version),f);
 if(f.startsWith('neko-punch/')) for(const [,v] of data.matchAll(/[?]v=([0-9.]+)/g))assert.equal(v,version,f);
}
assert.equal(JSON.parse(fs.readFileSync('neko-punch/manifest.webmanifest')).scope,'./');
console.log('v'+version+' OK');
