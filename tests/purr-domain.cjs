const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
  const worker=(await import('../workers/nade.mjs')).default;
  const host='https://nade.sikumilab.com/';
  const origin='https://gerupon-lgtm.github.io/sikumilab-tests/purr-touch/';
  const calls=[];
  global.fetch=async(url,init)=>{
    calls.push([String(url),init]);
    return new Response(init.method==='HEAD'?null:'ok',{headers:{'Access-Control-Allow-Origin':'*'}});
  };
  const run=(p,opts)=>worker.fetch(new Request(new URL(p,host),opts));
  for(const url of ['cat-days/','neko-punch/','purr-touch/','sikumilab-tests/','README.md','https://cat-slave.sikumilab.com/']){
    assert.equal((await run(url)).status,404);
  }
  assert.equal((await run('',{method:'POST'})).status,405);
  assert.equal(calls.length,0);
  const res=await run('?test=ignored',{headers:{Cookie:'test=private'}});
  assert.equal(res.status,200);
  assert.equal(res.headers.has('Access-Control-Allow-Origin'),false);
  assert.deepEqual(calls[0],[origin+'index.html',{method:'GET',cache:'no-store',redirect:'manual'}]);
  const dir=path.join(__dirname,'../purr-touch');
  const sw=fs.readFileSync(path.join(dir,'sw.js'),'utf8');
  const version=sw.match(/version='([0-9.]+)'/)[1];
  const assets=JSON.parse(sw.match(/const files=(\[.*?\])/)[1].replaceAll("'",'"'));
  for(const name of [...assets,'sw.js','index.html']){
    const file=name+'?v='+version;
    assert.equal((await run(file,{method:'HEAD'})).status,200);
    assert.equal(calls.at(-1)[0],origin+file);
  }
  console.log('PASS nade domain / exact public files / method, host and query isolation');
})().catch(err=>{console.error(err);process.exitCode=1});
