'use strict';
// Labels use the same 800-unit viewBox as the model.
const parts = [
  {
    id:'ears', label:'耳', origin:[22,136],
    title:'選択式集音器', en:'Selective hearing',
    description:'左右の耳で音源を特定し、聞こえなかったことにするか判断します。',
    metrics:[['おやつの袋','隣の部屋から検知'],['「こっちおいで」','至近距離で圏外']],
    note:'耳だけこちらを向いた場合も、通信は成立しています。'
  },
  {
    id:'eyes', label:'目', origin:[778,145],
    title:'無言の呼び出し装置', en:'Silent paging',
    description:'眠っている下僕の顔を至近距離から見つめ、起動を促します。',
    metrics:[['標準作動時刻','午前４時'],['スヌーズ間隔','鼻息１回分']],
    note:'起動しない場合は、胸の上に本体を設置します。'
  },
  {
    id:'whiskers', label:'ヒゲ', origin:[22,241],
    title:'クリアランスレーダー', en:'Clearance radar',
    description:'左右のヒゲで、自分が通れるすき間の最小幅を瞬時に測定します。',
    metrics:[['頭部','通過可能'],['お尻','計算対象外']],
    note:'途中で停止した場合は、箱のほうを広げてください。'
  },
  {
    id:'throat', label:'のど', origin:[22,450],
    title:'下僕用睡眠導入装置', en:'Purr generator',
    description:'低い振動音で下僕を眠りに誘い、膝の使用時間を延長します。',
    metrics:[['作動音','ゴロゴロ'],['電源','なでなで']],
    note:'手を止めると、手が止まっていることをお知らせします。'
  },
  {
    id:'belly', label:'おなか', origin:[778,381],
    title:'接触式トラップ', en:'Contact sensor',
    description:'最も柔らかい面を上に向けて待機。下僕の手が触れると四肢で固定します。',
    metrics:[['見学','自由'],['おさわり','要予約']],
    note:'現在、予約は受け付けておりません。'
  },
  {
    id:'tail', label:'しっぽ', origin:[778,628],
    title:'代理返答装置', en:'Remote reply',
    description:'名前を呼ばれた際、本体を起こさずに先端だけで返事をします。',
    metrics:[['応答','先端が１回動く'],['移動距離','０ cm']],
    note:'「聞こえた」と「行く」は別の信号です。'
  },
  {
    id:'claws', label:'爪', origin:[22,632],
    title:'ソファ表面加工機', en:'Upholstery cutter',
    description:'新品のソファに細い溝を刻み、短時間で使い慣れた風合いに仕上げます。',
    metrics:[['刃数','前１０本・後ろ８本'],['加工費','無料']],
    note:'修繕費は別途、下僕に請求されます。'
  },
  {
    id:'pads', label:'肉球', origin:[778,749],
    title:'静音歩行システム', en:'Silent drive',
    description:'柔らかい肉球で足音を吸収。背後から気づかれずに接近できます。',
    metrics:[['通常走行','無音'],['深夜の走行','ドドドドド']],
    note:'運動会の開催中は、自動的に消音を解除します。'
  }
];
const waist = {
  id:'waist', label:'腰', origin:[778,516],
  title:'空中ペロペロ装置', en:'Air sampler',
  description:'腰をトントンすると、うつろな目で首を斜め上に伸ばし、空気をペロペロします。',
  metrics:[['適量','空気を試食'],['やりすぎ','下僕を試食']],
  note:'適量を超えると噛みつきます。適量は噛んだあとに判明します。'
};
const get = id => document.getElementById(id);
const plate = document.querySelector('.plate');
const markers = [];
const svg = (tag, properties) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k,v] of Object.entries(properties)) el.setAttribute(k,v);
  return el;
};
const number = i => String(i+1).padStart(2,'0');
function addMarker(part,i) {
  const [start,y] = part.origin;
  const leader = svg('g',{class:'leader'});
  leader.append(
    svg('polyline',{}),
    svg('circle',{r:11}),
    svg('circle',{r:4,fill:'currentColor'})
  );
  get('leaders').append(leader);
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.part = part.id;
  button.setAttribute('aria-controls','readout');
  button.innerHTML = '<span>'+number(i)+'</span>'+part.label;
  button.style[start<400?'left':'right'] = '2.75%';
  button.style.top = y/8+'%';
  button.addEventListener('click',()=>select(i));
  get('labels').append(button);
  const tick = document.createElement('i');
  document.querySelector('.ticks').append(tick);
  markers.push({leader, button, tick});
}
parts.forEach(addMarker);
let current, previousPart;
function showPart(n) {
  current = (n+parts.length)%parts.length;
  const part = parts[current];
  if(part!==waist)previousPart=current;
  for (const [i,{button,leader,tick}] of markers.entries()) {
    button.setAttribute('aria-pressed',i===current);
    for(const el of [leader,tick])el.classList.toggle('active',i===current);
  }
  get('index').textContent = number(current);
  get('tag').textContent = number(current)+'　'+part.label;
  get('english').textContent = part.en;
  get('unit').textContent = part.title;
  get('function').textContent = part.description;
  get('metrics').replaceChildren();
  for(const [key,value] of part.metrics) {
    const cell = document.createElement('div');
    for(const [tag,text] of [['dt',key],['dd',value]]) {
      const el = document.createElement(tag);
      el.textContent = text;
      cell.append(el);
    }
    get('metrics').append(cell);
  }
  get('remark').textContent = part.note;
}
function select(n){
  showPart(n);
  drawView();
}
// Keep the extra probe out of the normal labels, tab order and part cycle.
function rearView(angle){
  const rear=Math.abs(angle-180)<=35;
  if(rear===(parts.at(-1)===waist))return;
  if(rear){
    const index=parts.length;
    parts.push(waist);
    addMarker(waist,index);
    showPart(index);
  }else{
    const {leader,button,tick}=markers.pop();
    leader.remove();button.remove();tick.remove();
    parts.pop();
    probes.delete(waist.id);
    showPart(previousPart);
  }
  get('total').textContent=number(parts.length-1);
}
// Chromium can omit the first synthesized click immediately after a swipe.
// Handle a short tap on the pager directly, keeping native keyboard clicks.
for(const [button,step] of [[get('prev'),-1],[get('next'),1]]){
  let tap;
  button.onpointerdown=e=>{
    tap=e.pointerType==='touch'&&e.isPrimary?e:null;
  };
  button.onpointerup=e=>{
    if(tap?.pointerId===e.pointerId&&Math.hypot(tap.clientX-e.clientX,tap.clientY-e.clientY)<7){
      tap='handled';
      select(current+step);
    }
  };
  button.onclick=e=>{
    if(tap!=='handled'||!e.detail)select(current+step);
    tap=null;
  };
}
const cat=monakaModel();
const view=wireView(get('model'),cat.shapes);
const home=get('homeView'),dial=plate.querySelector('.turnHint');
const probes=new Map();
let yaw=0,press=null,swiped=false,frame=0;
const wrap=a=>(a%360+360)%360;
const distance=(x,y,p)=>Math.hypot(x-p[0],y-p[1]);

// Follow each whisker through space, hiding the far side behind the muzzle.
function whiskers(lit){
  const {ctx:g,project,visible}=view;
  const tips=[],ends=[];
  g.save();g.strokeStyle=lit?'#ffda6d':'#c1f4ff';g.lineWidth=lit?4:2.2;
  if(lit){g.shadowColor='#ffa827';g.shadowBlur=6}
  for(const side of [-1,1]){
    const base=cat.face(side*44,264);
    for(let j=-1;j<=1;j++){
      let join=false;
      g.beginPath();
      for(let i=0;i<=52;i++){
        const t=i/52;
        const p=project([base[0]+side*((186-21*j*j)*t),base[1]+j*(8+27*t)+t*(31*t-17),
          base[2]+6+99*t-44*t*t],'head');
        if(!visible(p,3)){join=false;continue}
        if(join)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1]);
        join=true;
        if(j===0){if(i===30)tips.push(p);if(i===47)ends.push(p)}
      }
      g.stroke();
    }
  }
  g.restore();
  return tips.length?tips:ends;
}
function anchors(){
  const {project}=view;
  const pair=(p,bone,other=bone)=>[project(p,bone),project([-p[0],p[1],p[2]],other)];
  const hairs=whiskers(parts[current].id==='whiskers');
  return {
    ears:pair([-144,86,98],'ears'),
    eyes:[project(cat.face(124,201),'head'),project(cat.face(-124,201),'head')],
    whiskers:hairs.length?hairs:[project(cat.face(-43,264),'head')],
    throat:[project([-18,368,180]),project([18,368,180])],
    belly:[project(cat.body(0,539))],
    waist:[project(cat.waist)],
    tail:[428,490,378,290,176,98].map(v=>project(cat.tail(0,v),'tail',v)),
    claws:pair([-84,674,217],'claws','pads'),
    pads:pair([80,685,207],'pads','claws')
  };
}
function leaderAt(i,points){
  const part=parts[i],{leader}=markers[i];
  const [start,y]=part.origin,left=start<400,edge=left?160:640;
  let show=points.filter(p=>view.visible(p,part.id==='tail'?56:25));
  if(part.id==='pads'||part.id==='claws')show=show.slice(0,1);
  if(part.id==='whiskers'||part.id==='ears')show.sort((a,b)=>a[0]-b[0]);
  const p=(show.length?show:points)[0];
  const x=Math.round(p[0]),end=Math.round(p[1]);
  probes.set(part.id,show);
  const across=left?x>453:x<347;
  const covered=!show.length||across&&i!==current;
  const route=[[start,y],[edge,y]];
  if(!covered||i===current){
    const side=left?1:-1;
    const run=(x-edge)*side;
    const bend=Math.min(Math.abs(y-end),run-12);
    if(bend>12)route.push([edge+side*Math.max(0,(run-bend)*.38),y],
      [edge+side*(Math.max(0,(run-bend)*.38)+bend),end]);
    route.push([x,end]);
  }
  leader.classList.toggle('far',covered);
  leader.querySelector('polyline').setAttribute('points',route.map(p=>p.join(',')).join(' '));
  for(const dot of leader.querySelectorAll('circle')){
    dot.setAttribute('cx',x);dot.setAttribute('cy',end);
  }
}
function drawView(){
  const angle=wrap(Math.round(yaw));
  rearView(angle);
  const part=parts[current].id;
  const now=performance.now();
  const action=press?.action;
  const rig=poseFor(action,yaw>180?yaw-360:yaw,now);
  const moving=rig.head||rig.tail;
  plate.dataset.reaction=moving?action.kind:'none';
  view.render(yaw,part,press?.drag,rig);
  if(moving)schedule();
  else if(action)press.action=null; // A pause ends the pose even when the finger stays down.
  const targets=anchors();
  for(const [i,p] of parts.entries())leaderAt(i,targets[p.id]);
  const pad=get('padDetail');
  pad.style.display=part==='pads'?'':'none';
  if(part==='pads')pad.setAttribute('transform',angle>180?'translate(694 239)':'translate(112 325)');
  plate.dataset.angle=angle;
  plate.querySelector('.bearing span').textContent=String(angle).padStart(3,'0')+'°';
  dial.setAttribute('aria-valuenow',angle);
  home.hidden=angle===0;
}
function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;drawView()});
}
function resetView(){
  yaw=0;
  schedule();
}
home.onclick=resetView;
dial.addEventListener('keydown',event=>{
  if(event.key==='Home'||event.key==='End')resetView();
  else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    yaw=wrap(yaw+(event.key==='ArrowLeft'?-15:15));
    schedule();
  }else return;
  event.preventDefault();event.stopPropagation();
});
plate.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  swiped=false;
  press={id:e.pointerId,x:e.clientX,y:e.clientY,start:yaw,bounds:plate.getBoundingClientRect(),drag:false,label:e.target.closest('button')};
});
// One lottery per horizontal gesture, never per animation frame.
// A stationary finger lets the current motion settle. It cannot start one.
function react(e){
  const {left,top,width}=press.bounds;
  const x=(e.clientX-left)*800/width,y=(e.clientY-top)*800/width;
  const now=performance.now(),front=Math.min(yaw,360-yaw)<=35;
  if(press.action){
    const a=press.action;
    if((a.kind!=='tail'&&!front)||now-a.start>a.duration){
      if(!front&&a.kind!=='tail')press.action=null;
      return;
    }
    a.x=x;a.y=y;a.last=now;
    return;
  }
  if(press.spent||x<0||x>800||y<0||y>800)return;
  let kind;
  if(press.roll<.25)kind='tail';
  else if(press.roll<.75&&front&&y>=115&&y<=680)kind=y<360?'nip':'reach';
  else return;
  press.spent=true;
  const theta=yaw*Math.PI/180;
  const side=x>400-32*Math.cos(theta)+98*Math.sin(theta)?1:-1;
  press.action={kind,x,y,side,start:now,last:now,duration:{nip:380,reach:520,tail:1100}[kind]};
}
function drag(e){
  if(press?.id!==e.pointerId)return;
  const dx=e.clientX-press.x,dy=e.clientY-press.y;
  if(!press.drag){
    if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(dy))return;
    press.drag=swiped=true;
    press.roll=Math.random();
    plate.classList.add('dragging');
    if(plate.hasPointerCapture(e.pointerId)===false&&e.buttons)plate.setPointerCapture(e.pointerId);
  }
  const next=wrap(press.start+dx*180/press.bounds.width);
  if(next===yaw)return;
  yaw=next;
  if(e.type==='pointermove')react(e);
  schedule();
}
function finish(e){
  // Transferring implicit touch capture from a label/SVG to the plate
  // also emits a bubbling lostpointercapture on that previous target.
  if(e.type==='lostpointercapture'&&e.target!==plate)return;
  if(press?.id!==e.pointerId)return;
  if(e.type==='pointerup')drag(e);
  const moved=press.drag;
  // Some touch browsers omit click even after tiny fingertip movement.
  if(!moved&&e.type==='pointerup'&&e.pointerType==='touch'&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<7){
    if(press.label)press.label.click();
    else probeAt(e);
    swiped=true;
  }
  press=null;
  plate.classList.remove('dragging');
  if(moved){
    const nearest=90*Math.round(yaw/90);
    if(Math.abs(yaw-nearest)<2)yaw=wrap(nearest);
    schedule();
  }
}
plate.addEventListener('pointermove',drag);
for(const type of ['pointerup','pointercancel','lostpointercapture'])plate.addEventListener(type,finish);
plate.addEventListener('click',e=>{
  if(swiped&&e.detail){
    e.preventDefault();e.stopPropagation();swiped=false;
  }
},true);
get('drawing').addEventListener('click',probeAt);
function probeAt(event){
  const point=new DOMPoint(event.clientX,event.clientY);
  if(parts[current].id==='pads'){
    const inset=get('padDetail').firstElementChild;
    if(inset.isPointInFill(point.matrixTransform(inset.getScreenCTM().inverse())))return;
  }
  const {x,y}=point.matrixTransform(get('drawing').getScreenCTM().inverse());
  const near=[];
  for(const [id,points] of probes){
    for(const p of points)near.push({id,d:distance(x,y,p)});
  }
  const nearest=near.sort((a,b)=>a.d-b.d)[0];
  let id=nearest?.d<40?nearest.id:view.hit(x,y);
  const back=probes.get('waist')?.[0];
  if(id==='belly'&&back&&Math.hypot((back[0]-x)/75,(back[1]-y)/58)<=1)id='waist';
  if(id==='head')id=near.filter(p=>['eyes','whiskers','ears'].includes(p.id)&&p.d<90)[0]?.id;
  const i=parts.findIndex(p=>p.id===id);
  if(i!==-1)select(i);
}
new ResizeObserver(schedule).observe(plate);
select(2);
const profile = get('profile');
get('identity').onclick = ()=>{
  profile.showModal();
  profile.scrollTop=0;
};
get('dismiss').onclick = ()=>profile.close();
document.addEventListener('keydown',event=>{
  if(profile.open||event.altKey||event.metaKey||event.ctrlKey)return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    select(current+(event.key==='ArrowLeft'?-1:1));
    if(event.target.dataset.part)markers[current].button.focus({preventScroll:true});
  }
});
