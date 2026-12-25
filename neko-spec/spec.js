'use strict';
// The coordinates share the drawing's viewBox. The last point is the probe.
const parts = [
  {
    id:'ears', label:'耳', line:[[22,136],[152,136],[192,96],[224,96]],
    title:'選択式集音器', en:'Selective hearing',
    description:'左右の耳で音源を特定し、聞こえなかったことにするか判断します。',
    metrics:[['おやつの袋','隣の部屋から検知'],['「こっちおいで」','至近距離で圏外']],
    note:'耳だけこちらを向いた場合も、通信は成立しています。'
  },
  {
    id:'eyes', label:'目', line:[[778,145],[568,145],[491,222],[478,222]],
    title:'無言の呼び出し装置', en:'Silent paging',
    description:'眠っている下僕の顔を至近距離から見つめ、起動を促します。',
    metrics:[['標準作動時刻','午前４時'],['スヌーズ間隔','鼻息１回分']],
    note:'起動しない場合は、胸の上に本体を設置します。'
  },
  {
    id:'whiskers', label:'ヒゲ', line:[[22,241],[174,241],[221,288]],
    title:'クリアランスレーダー', en:'Clearance radar',
    description:'左右のヒゲで、自分が通れるすき間の最小幅を瞬時に測定します。',
    metrics:[['頭部','通過可能'],['お尻','計算対象外']],
    note:'途中で停止した場合は、箱のほうを広げてください。'
  },
  {
    id:'throat', label:'のど', line:[[22,450],[176,450],[248,378],[346,378]],
    title:'下僕用睡眠導入装置', en:'Purr generator',
    description:'低い振動音で下僕を眠りに誘い、膝の使用時間を延長します。',
    metrics:[['作動音','ゴロゴロ'],['電源','なでなで']],
    note:'手を止めると、手が止まっていることをお知らせします。'
  },
  {
    id:'belly', label:'おなか', line:[[778,381],[632,381],[463,550],[366,550]],
    title:'接触式トラップ', en:'Contact sensor',
    description:'最も柔らかい面を上に向けて待機。下僕の手が触れると四肢で固定します。',
    metrics:[['見学','自由'],['おさわり','要予約']],
    note:'現在、予約は受け付けておりません。'
  },
  {
    id:'tail', label:'しっぽ', line:[[778,628],[644,628],[633,617],[633,578]],
    title:'代理返答装置', en:'Remote reply',
    description:'名前を呼ばれた際、本体を起こさずに先端だけで返事をします。',
    metrics:[['応答','先端が１回動く'],['移動距離','０ cm']],
    note:'「聞こえた」と「行く」は別の信号です。'
  },
  {
    id:'claws', label:'爪', line:[[22,632],[169,632],[234,697],[282,697]],
    title:'ソファ表面加工機', en:'Upholstery cutter',
    description:'新品のソファに細い溝を刻み、短時間で使い慣れた風合いに仕上げます。',
    metrics:[['刃数','前１０本・後ろ８本'],['加工費','無料']],
    note:'修繕費は別途、下僕に請求されます。'
  },
  {
    id:'pads', label:'肉球', line:[[778,749],[530,749],[488,707],[470,707],[460,697]],
    title:'静音歩行システム', en:'Silent drive',
    description:'柔らかい肉球で足音を吸収。背後から気づかれずに接近できます。',
    metrics:[['通常走行','無音'],['深夜の走行','ドドドドド']],
    note:'運動会の開催中は、自動的に消音を解除します。'
  }
];
const get = id => document.getElementById(id);
const plate = document.querySelector('.plate');
const markers = [];
const svg = (tag, properties) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k,v] of Object.entries(properties)) el.setAttribute(k,v);
  return el;
};
const number = i => String(i+1).padStart(2,'0');
for (const [i, part] of parts.entries()) {
  const [start,y] = part.line[0];
  const [cx,cy] = part.line.at(-1);
  const leader = svg('g',{class:'leader'});
  leader.append(
    svg('polyline',{points:part.line.map(p=>p.join(',')).join(' ')}),
    svg('circle',{cx,cy,r:11}),
    svg('circle',{cx,cy,r:4,fill:'currentColor'})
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
  markers.push({leader, button, tick, zone:plate.querySelector('[data-zone="'+part.id+'"]')});
}
let current;
function select(n) {
  current = (n+parts.length)%parts.length;
  const part = parts[current];
  for(const signal of plate.querySelectorAll('[data-signal]')){
    signal.classList.toggle('emit',signal.dataset.signal===part.id);
  }
  for (const [i,{button,leader,zone,tick}] of markers.entries()) {
    button.setAttribute('aria-pressed',i===current);
    for(const el of [leader,zone,tick])el.classList.toggle('active',i===current);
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
get('prev').onclick = ()=>select(current-1);
get('next').onclick = ()=>select(current+1);
select(2);

// Match the actual projection, including the nose-side ends of the whiskers.
const regions = [
  [230,100,70,80,'ears'],[500,100,70,80,'ears'],
  [287,215,62,49,'eyes'],[443,215,62,49,'eyes'],
  [239,295,132,44,'whiskers'],[491,295,132,44,'whiskers'],
  [365,383,113,60,'throat'],[635,530,50,135,'tail'],[582,658,66,49,'tail'],
  [310,631,68,105,'claws'],[429,631,60,105,'pads'],[417,516,183,137,'belly']
];
get('drawing').addEventListener('click',event=>{
  const {x,y} = new DOMPoint(event.clientX,event.clientY).matrixTransform(get('drawing').getScreenCTM().inverse());
  const region = regions.find(([cx,cy,w,h])=>((x-cx)/w)**2+((y-cy)/h)**2<=1);
  if(region)select(parts.findIndex(part=>part.id===region[4]));
});
const profile = get('profile');
const form = profile.querySelector('form');
const nickname = form.elements.nickname;
get('identity').onclick = ()=>profile.showModal();
get('dismiss').onclick = ()=>profile.close();
profile.addEventListener('close',()=>{form.reset()});
form.addEventListener('submit',event=>{
  event.preventDefault();
  nickname.value = nickname.value.trim();
  if(!nickname.value){nickname.reportValidity();return}
  for(const input of form.querySelectorAll('input'))input.defaultValue = input.value;
  const gender = form.elements.gender.value;
  for(const option of form.elements.gender.options)option.defaultSelected = option.value===gender;
  get('cat-name').textContent = nickname.value;
  get('sex').textContent = {メス:'♀',オス:'♂',不明:''}[gender];
  get('sex').setAttribute('aria-label',gender);
  get('identity').setAttribute('aria-label',nickname.value+'の個体情報、'+gender);
  profile.close();
});
document.addEventListener('keydown',event=>{
  if(profile.open||event.altKey||event.metaKey||event.ctrlKey)return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    select(current+(event.key==='ArrowLeft'?-1:1));
    if(event.target.dataset.part)markers[current].button.focus({preventScroll:true});
  }
});
