// Chromium mobile emulation. Send real browser touch sequences, including the
// transition between fingers, and compare framing as a fraction of each box.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=process.argv[2]||'http://127.0.0.1:8000/purr-touch/';
const key='purr-touch/profile-v1';
const sample=path.join(__dirname,'../purr-touch/cat.webp');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
    const p=await context.newPage(),cdp=await context.newCDPSession(p), errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url,{timeout:60000});
    p.setDefaultTimeout(6500);
    const tap=id=>p.tap('#'+id);
    const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const visible=()=>p.waitForSelector('#photoDialog[open]');
    const settle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    const checkImage=async(editing=false)=>{
      await p.locator(editing?'#editImage':'#portrait').evaluate(img=>img.decode());
      await settle();
      return p.evaluate(editing=>{
        const img=document.getElementById(editing?'editImage':'portrait');
        const a=img.getBoundingClientRect(),b=img.parentElement.getBoundingClientRect();
        return [b.width/b.height,a.width/b.width,(a.x-b.x)/b.width,(a.y-b.y)/b.height];
      },editing);
    };
    const same=(a,b)=>a.forEach((v,i)=>assert(Math.abs(v-b[i])<.001,'preview mismatch '+a+' vs '+b));
    const upload=async()=>{await p.setInputFiles('#photoFile',sample);await visible()};
    const apply=async()=>{
      const crop=await checkImage(true);
      await tap('applyPhoto');
      await p.waitForSelector('#photoDialog',{state:'hidden'});
      same(crop,await checkImage());
    };
    const start=await checkImage();
    await tap('adjustPhoto');
    await visible();
    same(start,await checkImage(true));
    await tap('zoomIn');
    await p.keyboard.press('Escape');
    assert.equal(await read(),null);
    same(start,await checkImage());
    await tap('adjustPhoto');
    await tap('zoomIn');
    await apply();
    assert.equal((await read()).view.zoom,1.25);
    await tap('adjustPhoto');await tap('resetPhoto');
    await apply();
    assert.equal(await read(),null);
    await upload();
    assert.equal(await read(),null);
    await tap('cancelPhoto');
    same(start,await checkImage());
    await upload();
    await apply();
    const first=await read();
    // Simulate an existing 0.2.0 user with only photo and name.
    await p.evaluate(k=>{
      const {photo}=JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k,JSON.stringify({photo,name:'旧版のねこ'}));
    },key);
    await p.reload();
    const before=await checkImage();
    assert.equal(await p.textContent('#displayName'),'旧版のねこ');
    const requests=[];
    p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
    await tap('adjustPhoto');
    same(before,await checkImage(true));
    const box=await p.locator('#editFrame').boundingBox();
    const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
    const point=(id,dx,dy)=>({id,x:x+dx,y:y+dy});
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
    await touch('Start',point(1,-40,0),point(2,40,0));
    for(const offset of [60,80,100,120])await touch('Move',point(1,-offset,0),point(2,offset,0));
    await touch('End');
    await settle();
    assert(Math.abs(Number(await p.inputValue('#zoom'))-300)<=1,'pinch to 3x');
    await touch('Start',point(1,0,0));
    await touch('Move',point(1,60,-40));
    await touch('End');
    await settle();
    const moved=await checkImage(true);
    assert(Math.abs(moved[2]+1-60/box.width)<.005&&Math.abs(moved[3]+1+40/box.height)<.005,'two-axis drag');
    assert.equal((await read()).view,undefined);
    assert.equal(await p.locator('#cat.playing,.hearts').count(),0);
    await apply();
    const saved=await read();
    assert(Math.abs(saved.view.zoom-3)<.01&&saved.view.x>0&&saved.view.y<0);
    assert.equal(saved.photo===first.photo,true);
    assert.equal(saved.name,'旧版のねこ');
    await touch('Start',point(1,0,0));await touch('Move',point(1,80,40));await touch('End');
    await p.waitForSelector('#cat.playing .hearts');
    same(moved,await checkImage());
    await tap('adjustPhoto');
    await tap('resetPhoto');
    same(before,await checkImage(true));
    await tap('cancelPhoto');
    same(moved,await checkImage());
    await upload();
    assert.equal(await p.inputValue('#zoom'),'100');
    await tap('cancelPhoto');
    assert.deepEqual((await read()).view,saved.view);
    await tap('editName');await p.fill('#catName','もふ');await tap('saveName');
    assert.deepEqual((await read()).view,saved.view);
    assert.deepEqual(requests,[],'no image or view transfers');
    await p.reload();
    same(moved,await checkImage());
    await tap('adjustPhoto');
    for(const [width,height] of [[320,568],[568,320],[844,390],[1280,800],[390,844]]){
      await p.setViewportSize({width,height});await settle();
      for(const id of ['applyPhoto','editFrame','zoom','cancelPhoto','resetPhoto']){
        const rect=await p.locator('#'+id).boundingBox();
        assert(rect.width>0&&rect.height>0&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1,id+' off screen '+width);
      }
      await apply();
      await tap('adjustPhoto');await visible();
    }
    await touch('Start',point(1,-90,0),point(2,90,0));
    await touch('Move',point(1,-60,0),point(2,60,0));
    await touch('End');
    assert(Math.abs(Number(await p.inputValue('#zoom'))-200)<=1,'pinch back');
    await p.focus('#zoom');await p.keyboard.press('End');
    assert.equal(await p.textContent('#zoomValue'),'600%');
    await p.focus('#editFrame');
    await p.keyboard.press('ArrowRight');
    await apply();
    assert.equal((await read()).view.zoom,6);
    await tap('adjustPhoto');await tap('resetPhoto');await apply();
    same(before,await checkImage());
    assert.equal((await read()).name,'もふ');
    assert.deepEqual(errors,[]);
    console.log('PASS',url,'photo framing, legacy profile, pinch, drag, keyboard, preview, rotation, cancel, reset, persistence and petting');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1600));process.exitCode=1});
