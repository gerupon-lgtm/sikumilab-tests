'use strict';
// The name and the reduced photo are one record so a failed write keeps the previous pair.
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
    profile=next;
    const {photo,name}=profile;
    const label=name||(photo?'':'もなか');
    cat.dataset.name=label;
    cat.classList.remove('petted');
    portrait.alt=label||'猫の写真';
    if(portrait.src!==(photo||original)){
      portrait.src=photo||original;
      if(photo)backdrop.src=photo;
      else backdrop.removeAttribute('src');
    }
    backdrop.hidden=!photo;
    if(!photo)$('page').style.removeProperty('--ratio');
    cat.classList.toggle('custom',!!photo);
    $('displayName').textContent=label||'名前をつける';
    $('editName').setAttribute('aria-label',label?label+'の名前を編集':'猫の名前をつける');
    $('restore').hidden=!photo&&!name;
    status();
  }
  function saveProfile(next){
    try{
      if(next.photo||next.name)localStorage.setItem(key,JSON.stringify(next));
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
  $('choosePhoto').onclick=()=>{
    stop();
    picker.click();
  };
  picker.onchange=async()=>{
    const file=picker.files[0];
    if(!file)return;
    picker.value='';
    $('choosePhoto').disabled=$('editName').disabled=true;
    message('photoMessage','写真を読み込んでいます…');
    try{
      const photo=await shrink(file);
      saveProfile({photo,name:profile.name});
      message('photoMessage');
    }catch{
      message('photoMessage','写真を開けませんでした。JPEGやPNGの写真を選んでください。');
    }finally{
      $('choosePhoto').disabled=$('editName').disabled=false;
    }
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
    if(!confirm('このブラウザに保存した写真と名前を消して、もなかに戻しますか？ 端末の元の写真は残ります。'))return;
    saveProfile(empty);
    message('photoMessage');
    dialog.close();
  };
  dialog.onclose=()=>{field.value=''};
  portrait.onload=()=>{
    if(profile.photo)$('page').style.setProperty('--ratio',portrait.naturalWidth/portrait.naturalHeight);
  };
  portrait.onerror=()=>{
    if(!profile.photo)return;
    show(empty);
    $('restore').hidden=false;
    message('photoMessage','保存した写真を開けませんでした。写真を選び直してください。');
  };
  try{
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
