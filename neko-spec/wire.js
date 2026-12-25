// Orthographic turntable. Each surface supplies points in (right, down,
// forward) and a small painted grid. Depth also drives the probes and taps.
function wireView(canvas, surfaces) {
  const ctx=canvas.getContext('2d');
  const turn=Math.PI/180;
  let c=1,s=0,size=0,scale,frame,color,depth,ids;
  let rig={};
  const project=(point,bone,v)=>{
    const p=point.slice();
    if(rig[bone])rig[bone](p,v);
    const [x,y,z]=p;
    const d=z*c-x*s;
    return [400+(x-32)*c+z*s,y+.09*d,d];
  };
  const mesh=surfaces.map((item,index)=>{
    const {cols=56,rows=40,point,range:[left,top,right,bottom]}=item;
    const knots=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows;
      const [x,y,z]=point(left+(right-left)*u,top+(bottom-top)*v);
      knots.push({x,y,z,u,v,level:top+(bottom-top)*v,X:0,Y:0,Z:0});
    }
    return {...item,id:index+1,cols,rows,knots};
  });
  // Cache the current skin of each part. Yaw changes the projection only.
  function coat(item,active) {
    if(item.skin && active===item.lit)return;
    const [l,t,r,b]=item.range;
    const tex=document.createElement('canvas');
    const w=tex.width=Math.ceil((r-l)*1.55),h=tex.height=Math.ceil((b-t)*1.55);
    const g=tex.getContext('2d');
    g.scale(w/(r-l),h/(b-t));g.translate(-l,-t);
    g.lineJoin=g.lineCap='round';
    g.fillStyle='#164d77';g.fillRect(l,t,r-l,b-t);
    item.paint(g,active,item.range);
    const pixels=g.getImageData(0,0,w,h).data;
    item.lit=active;item.skin=new Uint32Array(pixels.buffer);item.pitch=w;
    for(const k of item.knots){k.U=.5+k.u*(w-1);k.V=.5+k.v*(h-1)}
  }
  function resize(res) {
    scale=res/800;
    if(size===res)return;
    size=canvas.width=canvas.height=res;
    frame=ctx.createImageData(size,size);
    color=new Uint32Array(frame.data.buffer);
    depth=new Float32Array(size*size);
    ids=new Uint8Array(size*size);
  }
  // Scan a triangle with affine UV and depth increments (parallel projection).
  function draw(a,b,d,item) {
    const bx=b.X-a.X,by=b.Y-a.Y,dx=d.X-a.X,dy=d.Y-a.Y;
    const det=bx*dy-by*dx;
    if(det<.0001)return;
    const du=((b.U-a.U)*dy-(d.U-a.U)*by)/det;
    const dv=((b.V-a.V)*dy-(d.V-a.V)*by)/det;
    const dz=((b.Z-a.Z)*dy-(d.Z-a.Z)*by)/det;
    const dvY=(bx*(d.V-a.V)-dx*(b.V-a.V))/det;
    const duY=(bx*(d.U-a.U)-dx*(b.U-a.U))/det;
    const dzY=(bx*(d.Z-a.Z)-dx*(b.Z-a.Z))/det;
    let p=a,q=b,r=d;
    if(q.Y<p.Y){p=b;q=a}
    if(r.Y<q.Y){r=q;q=d}
    if(q.Y<p.Y){const swap=p;p=q;q=swap}
    const slope=(r.X-p.X)/(r.Y-p.Y);
    const start=Math.max(0,Math.ceil(p.Y)),end=Math.min(size,Math.ceil(r.Y));
    const {skin,pitch,id}=item;
    for(let y=start;y<end;y++){
      const first=p.X+slope*(y-p.Y);
      const second=y<q.Y?p.X+(q.X-p.X)*(y-p.Y)/(q.Y-p.Y):q.X+(r.X-q.X)*(y-q.Y)/(r.Y-q.Y);
      const x=Math.max(0,Math.ceil(Math.min(first,second)));
      let i=y*size+x;
      const stop=y*size+Math.min(size,Math.ceil(Math.max(first,second)));
      let z=a.Z+dz*(x-a.X)+dzY*(y-a.Y);
      let u=a.U+du*(x-a.X)+duY*(y-a.Y),v=a.V+dv*(x-a.X)+dvY*(y-a.Y);
      for(;i<stop;i++,z+=dz,u+=du,v+=dv){
        if(z<=depth[i])continue;
        depth[i]=z;ids[i]=id;
        color[i]=skin[(v|0)*pitch+(u|0)];
      }
    }
  }
  function render(angle,part,dragging,pose){
    rig=pose;
    c=Math.cos(angle*turn);s=Math.sin(angle*turn);
    const full=canvas.clientWidth*Math.max(devicePixelRatio,1.7);
    resize(dragging?640:Math.round(Math.min(1440,Math.max(960,full))));
    color.fill(0);depth.fill(-1000);ids.fill(0);
    for(const item of mesh){
      const place=rig[item.name],temp=[0,0,0];
      coat(item,rig.bite&&item.name==='head'?'nip':item.zones?.includes(part)?part:'');
      const {knots,cols,rows}=item;
      for(const k of knots){
        let {x,y,z}=k;
        if(place){
          temp[0]=x;temp[1]=y;temp[2]=z;
          place(temp,k.level);
          [x,y,z]=temp;
        }
        k.Z=z*c-x*s;
        k.X=(400+(x-32)*c+z*s)*scale;
        k.Y=(y+.09*k.Z)*scale;
      }
      for(let j=0;j<rows;j++)for(let i=j*(cols+1),e=i+cols;i<e;i++){
        const a=knots[i],b=knots[i+1],f=knots[i+cols+1],d=knots[i+cols+2];
        draw(a,b,f,item);draw(f,b,d,item);
      }
    }
    // Silhouettes and the boundary of the nearer limb, never hidden edges.
    const w=Math.max(1,Math.round(2.3*scale)),h=w*size;
    const rgba=frame.data,blue=[184,242,255],yellow=[255,219,119];
    for(let i=h;i<ids.length-h;i++){
      const id=ids[i];
      if(!id)continue;
      const z=depth[i];
      if((ids[i-w]!==id&&depth[i-w]<z)||(ids[i+w]!==id&&depth[i+w]<z)||
         (ids[i-h]!==id&&depth[i-h]<z)||(ids[i+h]!==id&&depth[i+h]<z)){
        const item=mesh[id-1];
        const edge=item.lit&&item.outline?yellow:blue;
        const p=i*4;
        rgba[p]=edge[0];rgba[p+1]=edge[1];rgba[p+2]=edge[2];
      }else if(ids[i-w]===id&&ids[i+w]===id&&ids[i-h]===id&&ids[i+h]===id){
        // The local depth slope gives a soft grazing highlight on the mesh.
        const dx=(depth[i+w]-depth[i-w])*scale/(w*2);
        const dy=(depth[i+h]-depth[i-h])*scale/(w*2);
        const n=1/Math.sqrt(1+dx*dx+dy*dy);
        const light=n*(dx*7+dy*10)+100*(1-n)*(1-n);
        const p=i*4;
        rgba[p]+=light*.57;rgba[p+1]+=light;rgba[p+2]+=light;
      }
    }
    ctx.putImageData(frame,0,0);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.lineJoin=ctx.lineCap='round';
  }
  function at(x,y){return Math.floor(y*scale)*size+Math.floor(x*scale)}
  function visible([x,y,z],tolerance=4){return depth[at(x,y)]<=z+tolerance}
  function hit(x,y){return mesh[ids[at(x,y)]-1]?.name}
  return {render,project,visible,hit,ctx};
}
