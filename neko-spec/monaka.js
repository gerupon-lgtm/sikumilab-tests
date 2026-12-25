// A seated cat in millimetre-like drawing units. Each cross-section is
// [height, half width, centre depth, half depth, lateral offset].
function monakaModel() {
  const {PI,sin,cos,exp,abs,sqrt}=Math, gold='#ffdb77',ice='#c3f4ff';
  const shapes=[];
  function section(rows,y) {
    let i=0;
    while(i+2<rows.length&&rows[i+1][0]<y)i++;
    const a=rows[i],b=rows[i+1],p=rows[i-1]||a,q=rows[i+2]||b;
    const h=b[0]-a[0],t=(y-a[0])/h,f=t*t*(3-2*t);
    return a.slice(1).map((n,j)=>{
      const k=j+1;
      return n+(b[k]-n)*f+h*t*(1-t)*((1-t)*(b[k]-p[k])/(b[0]-p[0])-t*(q[k]-n)/(q[0]-a[0]));
    });
  }
  function loft(name,r,rings,inks,extra={}) {
    const range=[-PI*r,rings[0][0],PI*r,rings.at(-1)[0]];
    const point=(u,v)=>{
      const [w,z,h,x=0]=section(rings,v),a=u/r;
      const pt=[x+w*sin(a),v,z+h*cos(a)];
      if(extra.form)extra.form(pt,a,v);
      return pt;
    };
    const paint=(g,lit)=>inks(g,lit,range);
    shapes.push({name,range,point,paint,...extra});
    return point;
  }
  function line(g,path,col=ice,w=2){
    g.strokeStyle=col;g.lineWidth=w;g.stroke(new Path2D(path));
  }
  function fill(g,path,col){g.fillStyle=col;g.fill(new Path2D(path))}
  function oval(g,x,y,w,h,col){
    g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fill();
  }
  function both(g,fn){
    g.save();fn();g.scale(-1,1);fn();g.restore();
  }
  // Baked cyan wire lines curve around the volumes, with a little reflected
  // light at the sides. The back has its own tabby markings.
  function grid(g,[l,t,r,b],step,bow=0,warm=false) {
    const grad=g.createLinearGradient(l,0,r,0);
    for(const [stop,col] of [[0,'#14395e'],[.21,'#1d608a'],[.33,'#104369'],[.50,'#123e68'],[.67,'#104369'],[.79,'#1d608a'],[1,'#14395e']])
      grad.addColorStop(stop,col);
    g.fillStyle=grad;g.fillRect(l,t,r-l,b-t);
    g.beginPath();
    for(let u=0;u<r;u+=r/Math.ceil(r/step)){
      g.moveTo(u,t);g.lineTo(u,b);g.moveTo(-u,t);g.lineTo(-u,b);
    }
    for(let y=t+step*.45;y<b+abs(bow);y+=step){
      for(let u=l;u<=r+5;u+=5){
        const v=y+bow*(1-cos(2*PI*u/r))*.5;
        if(u===l)g.moveTo(u,v);else g.lineTo(u,v);
      }
    }
    g.strokeStyle=warm?'#ffe3aab5':'#91e3ffa3';g.lineWidth=1.23;g.stroke();
  }
  const stripe='#85def5a1';
  function bib(g,path){
    g.save();g.clip(new Path2D(path));g.fillStyle='#99dff52e';g.fillRect(-310,0,620,700);
    g.beginPath();
    for(let i=-300;i<960;i+=5){g.moveTo(i,0);g.lineTo(i-470,700)}
    g.strokeStyle='#92e5fa66';g.lineWidth=1.2;g.stroke();g.restore();
    line(g,path,'#b5eeff9c',1.6);
  }
  const face=loft('head',166,[
    [82,1,79,1],[89,62,79,47],[109,111,80,84],[145,142,81,111],
    [193,159,83,127],[242,168,85,132],[268,165,86,128],
    [294,147,91,117],[322,103,99,90],[339,52,108,54],[345,1,110,1]
  ],(g,lit,range)=>{
    grid(g,range,18,18);
    bib(g,'M0 132C-26 171-40 223-90 238Q-134 248-215 241Q-177 311-106 341L106 341Q177 311 215 241Q134 248 90 238C40 223 26 171 0 132Z');
    both(g,()=>{
      fill(g,'M16 82Q24 110 0 129L0 111L-4 82ZM61 84Q87 108 50 150Q59 122 39 84ZM117 97Q139 122 102 151Q108 124 94 91Z',stripe);
      for(let j=0;j<3;j++){
        const y=173+j*28;
        fill(g,'M298 '+(y-22)+'q-100 28 -169 20q84 30 160 4Z',stripe);
      }
      for(let j=0;j<5;j++){
        const y=110+j*40;
        fill(g,'M525 '+y+'q-101 -9 -186 34q97 -23 186 -10Z',stripe);
      }
      line(g,'M43 173Q79 146 123 177M54 232Q90 249 122 229','#a7defaad',1.8);
      const iris=g.createLinearGradient(85,173,85,234);
      iris.addColorStop(0,'#0d5d97');iris.addColorStop(.6,'#4ac2e6');iris.addColorStop(1,'#c1ffff');
      const eye='M40 220Q34 182 71 172Q111 162 129 197Q119 237 77 232Q53 230 40 220Z';
      fill(g,eye,iris);line(g,eye,lit==='eyes'?gold:ice,lit==='eyes'?5:3);
      for(let j=0;j<18;j++){
        const a=j*PI/9;
        g.beginPath();g.moveTo(81+23*cos(a),201+20*sin(a));g.lineTo(81+37*cos(a),201+28*sin(a));
        g.strokeStyle='#195582';g.lineWidth=1.3;g.stroke();
      }
      oval(g,82,201,29,28,'#03152c');
      fill(g,'M12 239Q41 231 62 255Q67 280 39 290Q26 294 0 278V253Z','#29668b');
      line(g,'M0 249C52 212 86 274 47 287Q24 294 0 277M0 261Q25 237 59 254M0 272Q27 251 61 267M12 283Q41 265 58 276M18 240Q43 246 45 285M34 239Q56 249 55 281','#bceafaab',1.5);
      for(const [x,y] of [[21,256],[36,253],[30,265],[47,263],[43,274]])oval(g,x,y,2.5,2.3,lit==='whiskers'?gold:ice);
    });
    for(const x of [-82,82]){
      oval(g,x-10,190,7,7,'#f0ffff');oval(g,x+11,212,3,3,'#c4efff');
    }
    if(lit==='nip'){
      const mouth='M-32 277Q-18 284 0 275Q18 284 32 277C34 303 18 317 0 318C-18 317-34 303-32 277Z';
      fill(g,mouth,'#071427');line(g,mouth,gold,3);
      fill(g,'M-19 309Q0 294 19 309Q0 322-19 309Z','#eb9a6b');
      both(g,()=>fill(g,'M12 279L21 296L26 279Z',ice));
    }else line(g,'M-16 295Q0 304 16 295',ice,1.6);
    line(g,'M0 261V275M-34 277Q-17 290 0 275Q17 290 34 277',ice,3);
    fill(g,'M-20 246Q0 240 20 246Q20 253 0 263Q-20 253-20 246Z','#cafaff');
  },{zones:['eyes','whiskers'],cols:104,rows:64,form:(pt,a,y)=>{
    if(cos(a)<=0)return;
    const x=pt[0];
    // Projecting nose, paired whisker pads and chin in profile.
    pt[2]+=exp(-((y-265)**2)/1670)*(22*exp(-(x*x)/2500)+
      14*exp(-((abs(x)-29)**2)/890))+10*exp(-((y-247)**2+x*x)/360);
  }});
  for(const side of [-1,1]){
    loft('ears',66,[[30,1,66,1,side*161],[34,10,66,9,side*159],
      [62,32,69,24,side*139],[108,57,69,42,side*114],[160,59,70,57,side*97],[181,24,69,29,side*94]],
    (g,lit,range)=>{
      grid(g,range,15,-6,lit);
      const ear='M0 43Q-65 91-62 131Q-17 143 61 128Q55 82 0 43Z';
      fill(g,ear,lit?'#aa741968':'#07193380');
      line(g,ear,lit?gold:ice,3.5);
      line(g,'M-52 117L-24 98L-32 119L-7 103L-13 124L15 103L11 123L42 103',lit?gold:ice,1.5);
      both(g,()=>fill(g,'M209 54Q139 77 115 93Q164 80 209 84Z',stripe));
    },{zones:['ears'],outline:true,cols:44,rows:28,form:(pt,a,y)=>{
      pt[2]+=side*13*sin(a)*Math.min(1,(y-30)/40)-20*Math.max(0,cos(a))**5*sin(PI*(y-30)/151);
    }});
  }
  const body=loft('belly',148,[
    [265,63,57,61],[328,96,51,99],[377,107,41,116],[441,134,3,149],
    [504,141,-20,167],[567,145,-40,168],[619,143,-47,161],
    [661,120,-57,140],[682,85,-60,104],[687,1,-55,1]
  ],(g,lit,range)=>{
    grid(g,range,20,-22);
    bib(g,'M-112 335Q-121 390-78 430L-80 414Q-19 465-71 610L0 665L71 610Q19 465 80 414L78 430Q121 390 112 335Z');
    both(g,()=>{
      for(let j=0;j<7;j++){
        const y=341+j*43;
        fill(g,'M468 '+y+'q-112 -10 -269 46q159 -30 269 -17Z',stripe);
      }
      fill(g,'M133 379Q169 430 135 466Q151 419 107 387ZM207 403Q215 441 181 477Q196 451 185 403Z',stripe);
    });
    if(lit==='waist'){
      // The spine lies on the texture seam. Both halves follow the same
      // back stripes and meet without an extra vertical edge.
      both(g,()=>{
        g.save();g.translate(range[2],510);
        const arch='M1 -46C-42 -46 -76 -29 -76 -4Q-76 33 1 46';
        fill(g,arch,'#ffbc45a1');line(g,arch,gold,3);
        for(let i=0;i<4;i++){
          const y=i*17-28,w=i===3?48:65;
          line(g,'M1 '+y+'Q-30 '+y+' -'+w+' '+(y+7),gold,2);
        }
        g.restore();
      });
    }else if(lit==='belly'){
      const belly='M0 448C-79 450-101 568-50 634Q0 679 50 634C101 568 79 450 0 448Z';
      fill(g,belly,'#ffca5170');line(g,belly,gold,3);
      for(let i=471;i<636;i+=20)line(g,'M-54 '+i+'q54 18 108 0',gold);
    }
  },{zones:['belly','waist'],cols:84,rows:46});
  loft('throat',103,[[327,94,58,99],[333,103,54,108],[352,107,50,115],[357,100,49,107]],
    (g,lit,range)=>{
      g.fillStyle='#0c304c';g.fillRect(-330,326,660,36);
      for(const y of [331,349])line(g,'M-330 '+y+'h660',lit?gold:ice,3);
      for(let u=-300;u<=300;u+=32)line(g,'M'+u+' 333v16',lit?gold:ice,1);
    },{outline:true,zones:['throat'],rows:6});
  loft('throat',19,[[344,7,167,4],[354,11,172,8],[359,17,175,17],[370,19,175,19],[382,14,175,14],[388,1,175,1]],
    (g,lit,range)=>{
      grid(g,range,13,0,lit);
      line(g,'M-57 365H57M0 374V391',lit?gold:ice,3.5);
      oval(g,0,374,5,5,lit?gold:ice);
    },{outline:true,zones:['throat'],rows:16,cols:28});
  for(const side of [-1,1]){
    const x=side*110;
    loft('hip',73,[[447,1,-44,1,x*.74],[477,54,-54,80,x*.85],[528,73,-58,120,x*.94],
      [585,75,-61,124,x],[641,68,-57,111,x],[674,47,-44,79,x],[686,3,-37,5,x]],
    (g,lit,range)=>{
      grid(g,range,19,-10);
      g.scale(side,1);
      for(let j=0;j<3;j++){
        const y=516+j*43;
        fill(g,'M202 '+y+'q-84 -14 -161 21q84 -14 161 0Z',stripe);
      }
    });
    loft('heel',50,[[618,1,2,1,x],[634,34,15,65,x],[664,50,23,96,x],
      [683,41,25,84,x],[691,1,31,1,x]],
    (g,lit,range)=>{
      grid(g,range,14,-5);
      for(let u=-22;u<=23;u+=22)line(g,'M'+u+' 651q-6 18 2 39','#9bdbf7',1.6);
    },{rows:18,cols:40});
    loft(side===1?'pads':'claws',43,[
      [386,3,85,2,side*75],[414,40,87,43,side*75],[456,55,96,59,side*74],
      [507,49,104,50,side*70],[575,38,122,39,side*67],[624,35,131,34,side*67],
      [640,37,144,45,side*67],[657,45,159,59,side*68],
      [677,47,163,61,side*68],[691,39,163,52,side*68],[694,1,163,1,side*68]
    ],(g,lit,range)=>{
      grid(g,range,15,-8);
      bib(g,'M-139 640Q-78 650 0 635Q78 650 139 640V703H-139Z');
      g.save();g.scale(side,1);
      fill(g,'M-21 523Q48 536 140 506V525Q61 547 -21 523ZM-14 557Q43 562 140 541V560Q59 575 -14 557Z',stripe);
      g.restore();
      for(const a of [-24,0,24])line(g,'M'+a+' 657q-6 15 0 32',ice,1.9);
      if(lit==='pads'){
        // A planted paw shows the edge of the contact patch, not the sole.
        fill(g,'M-136 682H136V695H-136Z','#ffbd47a8');
        line(g,'M-136 686H136',gold,4);
      }
      if(lit==='claws'){
        for(const a of [-37,-12,12,37])fill(g,'M'+a+' 673q-5 6 0 17l7-17Z',gold);
      }
    },{zones:['pads','claws'],cols:46,rows:52,form:(pt,a,y)=>{
      pt[2]-=2.8*exp(-((y-675)**2)/220)*Math.cos(a*11)*Math.max(0,cos(a));
    }});
  }
  // Sweep a circular cross-section from the sacrum around the right hip.
  const trail=[[0,0,603,-188],[50,21,641,-227],[104,71,657,-232],
    [177,141,652,-208],[260,207,651,-150],[354,251,624,-66],
    [426,268,574,-16],[505,259,500,9],[568,248,442,21],[598,262,418,31]];
  const norm=a=>{const d=Math.hypot(...a);return a.map(x=>x/d)};
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  function tail(u,v){
    const k=Math.min(v,598);
    const p=section(trail,k),q=section(trail,k+.1),a=u/27;
    const tangent=norm(q.map((n,j)=>n-p[j]));
    const right=norm(cross(tangent,[-.8,.45,.45])),up=cross(tangent,right);
    const r=27*sqrt(Math.max(0,1-(Math.max(v-598,0)/27)**2));
    return p.map((n,j)=>n+Math.max(v-598,0)*tangent[j]+r*(cos(a)*right[j]+sin(a)*up[j]));
  }
  shapes.push({name:'tail',range:[-PI*27,0,PI*27,625],point:tail,rows:88,cols:28,
    zones:['tail'],outline:true,paint:(g,lit,range)=>{
      grid(g,range,14,0,lit);
      g.fillStyle=lit?'#ffd879aa':stripe;
      for(let v=65;v<580;v+=61)g.fillRect(-86,v,172,19);
      g.fillRect(-86,575,172,50);
    }});
  return {shapes,face,body,tail,waist:body(PI*148,510)};
}

// The resting mesh stays untouched. Every pose is computed afresh from the
// current pointer, so changing direction never accumulates joint rotations.
function poseFor(action,angle,now) {
  const {cos,sin,PI,sqrt,min,max,abs}=Math;
  const bound=(n,lo,hi)=>min(hi,max(lo,n));
  const ease=n=>{const t=bound(n,0,1);return t*t*(3-2*t)};
  const rig={};
  if(!action)return rig;
  const yaw=angle*PI/180,c=cos(yaw),s=sin(yaw);
  const {kind,x,y,start,last,side}=action;
  const elapsed=now-start;
  const energy=1-ease((now-last-100)/140);
  if(!energy)return rig;
  const amount=energy*(.28+.72*ease(elapsed/145));
  if(kind==='tail'){
    // The root stays on the rump. The wave travels towards the tip.
    rig.tail=(p,v)=>{
      const k=ease((v-140)/425);
      if(!k)return;
      const wave=amount*k*sin(.019*elapsed+1.3-k*1.8);
      const [x,y,z]=p;
      const side=.38*wave,back=1.02*wave;
      const height=(y-625)*cos(back)-(z+64)*sin(back);
      p[0]=246+(x-246)*cos(side)-height*sin(side);
      p[1]=625+height*cos(side)+(x-246)*sin(side);
      p[2]=-64+(z+64)*cos(back)+(y-625)*sin(back);
    };
    return rig;
  }

  // Rotate around the neck. The same transform carries ears, eyes, muzzle,
  // whisker roots and probes. A short nip also pushes the head forward.
  const bite=kind==='nip';
  const dx=x-(400-32*c+237*s),dy=y-(bite?304:235);
  const strength=amount*(bite?1:.47);
  const turn=bound(dx/179,-.66,.66)*strength;
  const nod=bound(dy/166,-.34,.33)*strength;
  const tilt=cos(nod),lift=sin(nod),pan=cos(turn),aim=sin(turn);
  rig.bite=bite&&amount>.27;
  rig.head=rig.ears=p=>{
    const u=p[0],v=p[1]-245,w=p[2]-83;
    const z=w*tilt-v*lift;
    p[0]=u*pan+z*aim+bound(dx*.18,-27,27)*strength;
    p[1]=245+v*tilt+w*lift+bound(dy*.13,-10,10)*strength;
    p[2]=83+z*pan-u*aim+(bite?40:7)*strength;
  };
  if(bite)return rig;

  // Aim the existing arm at the fingertip in screen space, then undo the
  // turntable yaw. A bent wrist keeps the toes pointing forward.
  const shoulder=side*71;
  const horizontal=x-(400+(shoulder-32)*c+96*s);
  const vertical=bound(y-482,-112,163);
  const forward=sqrt(202*202-vertical*vertical);
  const pitch=(Math.acos(vertical/202)-.21)*amount;
  const swing=(Math.asin(bound(horizontal/forward,-.84,.84))-yaw)*amount;
  const ct=cos(pitch),st=sin(pitch),cy=cos(swing),sy=sin(swing);
  const wristY=194*ct-38*st,wristZ=194*st+38*ct;
  const cw=cos(.26*pitch),sw=sin(.26*pitch);
  rig[side>0?'pads':'claws']=p=>{
    const u=p[0]-shoulder,v=p[1]-434,w=p[2]-96;
    const weight=ease((v+40)/91);
    const joint=ease((v-171)/46);
    const z=(1-joint)*(v*st+w*ct)+joint*(wristZ+(v-194)*sw+(w-38)*cw);
    const h=(1-joint)*(v*ct-w*st)+joint*(wristY+(v-194)*cw-(w-38)*sw);
    p[0]+=(u*cy+z*sy-u)*weight;
    p[1]+=(h-v)*weight;
    p[2]+=(z*cy-u*sy-w)*weight;
  };
  return rig;
}
