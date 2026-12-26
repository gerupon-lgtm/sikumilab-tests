'use strict';
// The view, name and reduced photo are one record so a failed write keeps the previous record.
(()=>{
  const key='purr-touch/profile-v1';
  const portrait=$('portrait'), backdrop=$('backdrop'), original=portrait.src;
  const picker=$('photoFile'), dialog=$('nameDialog'), field=$('catName');
  const empty={photo:'',name:''};
  let profile=empty;
  function message(id,text=''){
    $(id).textContent=text;
    $(id).hidden=!text;
  }
  function show(next){
    profile={photo:next.photo,name:next.name,view:readView(next.view)};
    const {photo,name}=profile;
    const label=name||(photo?'':'もなか');
    cat.dataset.name=label;
    cat.classList.remove('petted');
    portrait.alt=label||'猫の写真';
    if(portrait.src!==(photo||original)){
      portrait.style.removeProperty('transform');
      portrait.src=photo||original;
      if(photo)backdrop.src=photo;
      else backdrop.removeAttribute('src');
    }
    backdrop.hidden=!photo;
    layout(!!photo,portrait);
    paintSaved();
    $('displayName').textContent=label||'名前をつける';
    $('editName').setAttribute('aria-label',label?label+'の名前を編集':'猫の名前をつける');
    $('restore').hidden=!photo&&!name&&profile.view.zoom===1&&!profile.view.x&&!profile.view.y;
    status();
  }
  function saveProfile(next){
    try{
      const v=next.view;
      if(next.photo||next.name||(v&&(v.zoom!==1||v.x||v.y)))localStorage.setItem(key,JSON.stringify(next));
      else localStorage.removeItem(key);
      message('saveMessage');
    }catch{
      message('saveMessage','変更を保存できませんでした。今回だけこの表示で使えます。ブラウザの空き容量や保存設定をご確認ください。');
    }
    show(next);
  }

  // Decode locally with the browser's orientation handling. Export only pixels,
  // without the source filename, camera metadata or GPS coordinates.
  async function shrink(file){
    if(!file.size||file.type==='image/svg+xml'||(file.type&&!file.type.startsWith('image/')))throw Error('format');
    const src=URL.createObjectURL(file);
    try{
      const img=new Image();
      img.src=src;
      await img.decode();
      const w=img.naturalWidth,h=img.naturalHeight;
      if(!w||!h)throw Error('dimensions');
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      for(const limit of [1920,1440,1080,720]){
        const scale=Math.min(1,limit/Math.max(w,h));
        canvas.width=Math.max(1,Math.round(w*scale));
        canvas.height=Math.max(1,Math.round(h*scale));
        ctx.fillStyle='#f7f7f2';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const data=canvas.toDataURL('image/jpeg',.88);
        if(!data.startsWith('data:image/jpeg;base64,'))throw Error('encode');
        if(data.length<=1500000)return data;
      }
      throw Error('size');
    }finally{
      URL.revokeObjectURL(src);
    }
  }
  // x and y are fractions of the displayed image, not screen pixels. Recompute
  // the limits for the live frame on resize without rewriting the saved view.
  const editor=$('photoDialog'), frame=$('editFrame'), area=$('editArea');
  const preview=$('editImage'), zoom=$('zoom'), fingers=new Map();
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const initial={zoom:1,x:0,y:0};
  function readView(v){
    return v&&[v.zoom,v.x,v.y].every(Number.isFinite)
      ?{zoom:clamp(v.zoom,1,6),x:v.x,y:v.y}
      :{...initial};
  }
  let draft=null;
  function layout(custom,img){
    cat.classList.toggle('custom',custom);
    if(custom&&img.naturalWidth)$('page').style.setProperty('--ratio',img.naturalWidth/img.naturalHeight);
    else $('page').style.removeProperty('--ratio');
  }
  function geometry(box,img,custom,view){
    const {width:w,height:h}=box.getBoundingClientRect();
    if(!w||!h||!img.naturalWidth||!img.naturalHeight)return null;
    const sx=w/img.naturalWidth,sy=h/img.naturalHeight;
    const fit=Math.min(sx,sy),base=custom?fit:Math.max(sx,sy);
    const scale=base*view.zoom, width=img.naturalWidth*scale,height=img.naturalHeight*scale;
    // Keep the original Monaka framing (cover at 54% center) at 100%.
    const offset=custom?0:.04*(w/base/img.naturalWidth-1);
    const bound=(shift,size,limit)=>{
      const room=Math.abs(size-limit)/2;
      return clamp(shift*size,-room,room);
    };
    return {width,height,offset,scale:scale/fit,
      dx:bound(view.x+offset,width,w),dy:bound(view.y,height,h)};
  }
  function paint(box,img,photo,view){
    const g=geometry(box,img,!!photo,view);
    if(!g)return;
    img.style.objectFit='contain';
    img.style.objectPosition='center';
    img.style.transform='translate('+g.dx+'px,'+g.dy+'px) scale('+g.scale+')';
  }
  function paintSaved(){
    if(portrait.complete)paint(cat,portrait,profile.photo,profile.view);
  }
  function renderEdit(){
    const value=Math.round(draft.view.zoom*100);
    zoom.value=value;
    zoom.style.setProperty('--pos',(value-100)/5+'%');
    zoom.setAttribute('aria-valuetext',value+'%');
    $('zoomValue').value=value+'%';
    $('zoomOut').disabled=value<=100;
    $('zoomIn').disabled=value>=600;
    paint(frame,preview,draft.photo,draft.view);
  }
  function resize(){
    if(!draft){paintSaved();return}
    fingers.clear();
    const rect=cat.getBoundingClientRect();
    const k=Math.min(area.clientWidth/rect.width,area.clientHeight/rect.height);
    frame.style.width=rect.width*k+'px';
    frame.style.height=rect.height*k+'px';
    frame.style.borderRadius=parseFloat(getComputedStyle(cat).borderTopLeftRadius)*k+'px';
    renderEdit();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(cat);
  observer.observe(area);

  // Place the point under the previous gesture center at the new center.
  // The same math handles one finger, a moving pinch and mouse zoom.
  function move(target,dx=0,dy=0,anchorX=0,anchorY=0){
    if(!draft)return;
    const v=draft.view;
    const g=geometry(frame,preview,!!draft.photo,v);
    if(!g)return;
    const z=clamp(target,1,6),ratio=z/v.zoom;
    const shift=(at,delta,anchor,size,limit)=>{
      const room=Math.abs(size*ratio-limit)/2;
      return clamp((at-anchor)*ratio+anchor+delta,-room,room)/(size*ratio);
    };
    const r=frame.getBoundingClientRect();
    draft.view={zoom:z,x:shift(g.dx,dx,anchorX,g.width,r.width)-g.offset,
      y:shift(g.dy,dy,anchorY,g.height,r.height)};
    renderEdit();
  }
  function gesture(){
    const [a,b]=fingers.values();
    if(!b)return {x:a.x,y:a.y,span:1};
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  frame.onpointerdown=e=>{
    if(e.button!==0||fingers.size>=2)return;
    frame.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  frame.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return;
    const prev=gesture();
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const now=gesture(),r=frame.getBoundingClientRect();
    move(draft.view.zoom*now.span/prev.span,now.x-prev.x,now.y-prev.y,
      prev.x-r.left-r.width/2,prev.y-r.top-r.height/2);
  };
  frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=e=>fingers.delete(e.pointerId);
  // Suppress the browser's synthetic fling after a fast touch drag.
  frame.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  frame.oncontextmenu=e=>e.preventDefault();
  frame.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    const r=frame.getBoundingClientRect();
    move(draft.view.zoom*Math.exp(-e.deltaY*.002),0,0,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  },{passive:false});
  frame.onkeydown=e=>{
    const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!direction)return;
    e.preventDefault();
    const step=e.shiftKey?30:6;
    move(draft.view.zoom,direction[0]*step,direction[1]*step);
  };
  zoom.oninput=()=>move(zoom.valueAsNumber/100);
  $('zoomIn').onclick=()=>move(draft.view.zoom+.25);
  $('zoomOut').onclick=()=>move(draft.view.zoom-.25);
  $('resetPhoto').onclick=()=>{draft.view={...initial};renderEdit()};
  function finishEdit(apply){
    const next=draft;
    fingers.clear();
    draft=null;
    editor.close();
    if(apply)saveProfile(next);
    else{layout(!!profile.photo,portrait);paintSaved()}
    preview.removeAttribute('src');
    $('editBackdrop').removeAttribute('src');
  }
  $('applyPhoto').onclick=()=>finishEdit(true);
  $('cancelPhoto').onclick=()=>finishEdit(false);
  editor.oncancel=e=>{e.preventDefault();finishEdit(false)};
  async function edit(file){
    stop();
    const triggers=[$('choosePhoto'),$('adjustPhoto'),$('editName')];
    triggers.forEach(b=>b.disabled=true);
    message('photoMessage',file?'写真を読み込んでいます…':'');
    try{
      const photo=file?await shrink(file):profile.photo;
      preview.src=photo||original;
      await preview.decode();
      stop();
      message('photoMessage');
      draft={photo,name:profile.name,view:readView(file?initial:profile.view)};
      $('editBackdrop').hidden=!photo;
      if(photo)$('editBackdrop').src=photo;
      // Measure the real destination, including any change of photo aspect.
      layout(!!photo,preview);
      editor.showModal();
      resize();
    }catch{
      if(draft)finishEdit(false);
      message('photoMessage','写真を開けませんでした。JPEGやPNGの写真を選んでください。');
    }finally{
      triggers.forEach(b=>b.disabled=false);
    }
  }
  $('choosePhoto').onclick=()=>{stop();picker.click()};
  $('adjustPhoto').onclick=()=>edit();
  picker.onchange=()=>{
    const file=picker.files[0];
    picker.value='';
    if(file)edit(file);
  };
  $('editName').onclick=()=>{
    stop();
    field.value=profile.name;
    dialog.showModal();
    field.select();
  };
  $('dismissName').onclick=()=>dialog.close();
  $('nameForm').onsubmit=e=>{
    e.preventDefault();
    saveProfile({...profile,name:field.value.trim()});
    dialog.close();
  };
  $('restore').onclick=()=>{
    if(!confirm('このブラウザの写真・表示位置・名前をリセットして、もなかに戻しますか？ 端末の元の写真は残ります。'))return;
    saveProfile(empty);
    message('photoMessage');
    dialog.close();
  };
  dialog.onclose=()=>{field.value=''};
  portrait.onload=()=>{
    if(!draft){layout(!!profile.photo,portrait);paintSaved()}
  };
  portrait.onerror=()=>{
    if(!profile.photo)return;
    show(empty);
    $('restore').hidden=false;
    message('photoMessage','保存した写真を開けませんでした。写真を選び直してください。');
  };
  try{
    show(empty);
    const raw=localStorage.getItem(key);
    if(raw){
      const saved=JSON.parse(raw);
      if(typeof saved.name!=='string'||saved.name.length>field.maxLength||typeof saved.photo!=='string'||
        (saved.photo&&!saved.photo.startsWith('data:image/jpeg;base64,')))throw Error('profile');
      show(saved);
    }
  }catch{
    $('restore').hidden=false;
    message('saveMessage','写真と名前を読み込めませんでした。保存設定を確認するか、写真を選び直してください。');
  }
})();
