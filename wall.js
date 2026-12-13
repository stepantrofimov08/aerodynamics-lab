(() => {
'use strict';
if (!window.THREE || typeof face==='undefined' || !window.Path2D) return;
const T=THREE, article=document.querySelector('#stage-two');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const surface=document.createElement('canvas'),plate=document.createElement('canvas');
const ctx=plate.getContext('2d'),scene=new T.Scene(),camera=new T.PerspectiveCamera();
let gpu, W,H,D,ratio,frame,dirty=true;
try{
 const gl=surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(gl)gpu=new T.WebGLRenderer({canvas:surface,context:gl,alpha:true,antialias:true});
}catch{}
if(!ctx)return;
for(const c of [plate,...gpu?[surface]:[]]){
 c.className='wall-layer';c.setAttribute('aria-hidden','true');document.body.append(c);
}
const glyphs=new Map(), units=face.data.resolution;
const blocks=[...article.querySelectorAll('h2,h3,h4,p')].map(el=>{
 const text=el.textContent.trim().replaceAll('’',"'").replace(/\s+/g,' ');
 return {el,text,title:el.tagName!=='P',words:text.split(' ')}
}).filter(b=>!b.el.querySelector('sub,code')&&[...b.text].every(c=>face.data.glyphs[c]));
const shown=b=>!b.el.closest('details:not([open]),[hidden]');
const width=s=>[...s].reduce((v,c)=>v+face.data.glyphs[c].ha/units,0);
const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
const sun=new T.DirectionalLight(0xfff9f2,2.1);
sun.position.set(-.52,.85,1);scene.add(sun,new T.HemisphereLight(0xebf3ff,0x89909a,1.35));
const steel=new T.MeshStandardMaterial({color:0x303437,roughness:.79});
const cap=new T.MeshStandardMaterial({roughness:.88});
const matrix=new T.Matrix4(),color=new T.Color();
function glyph(c,title){
 const key=Number(title)+c;
 if(glyphs.has(key))return glyphs.get(key);
 const shapes=face.generateShapes(c,100),path=new Path2D();
 for(const shape of shapes)for(const ring of [shape,...shape.holes]){
  ring.getPoints(title?6:3).forEach(({x,y},i)=>path[i?'lineTo':'moveTo'](x,-y));path.closePath()
 }
 const g={path,count:0};
 if(gpu)g.geo=new T.ExtrudeGeometry(shapes,{depth:1,bevelEnabled:title,bevelSegments:1,bevelThickness:.026,bevelSize:1.05,curveSegments:title?6:3});
 glyphs.set(key,g);return g;
}
function stamp(g,x,y,size,z,light){
 if(!g.mesh||g.count===g.mesh.instanceMatrix.count){
  const old=g.mesh;
  const mesh=new T.InstancedMesh(g.geo,[cap,steel],old?old.instanceMatrix.count*2:32);
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  if(old){
   mesh.instanceMatrix.array.set(old.instanceMatrix.array);
   mesh.setColorAt(0,color);mesh.instanceColor.array.set(old.instanceColor.array);
   scene.remove(old);old.dispose();
  }
  g.mesh=mesh;scene.add(mesh)
 }
 matrix.makeScale(size/100,size/100,z).setPosition(x,H-y,0);
 g.mesh.setMatrixAt(g.count,matrix);
 g.mesh.setColorAt(g.count++,color.setScalar(light));
}
function layout(){
 W=document.documentElement.clientWidth;H=innerHeight;D=Math.max(W,H)*1.12;
 ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(3000000/(W*H)));
 plate.width=Math.round(W*ratio);plate.height=Math.round(H*ratio);
 ctx.setTransform(ratio,0,0,ratio,0,0);
 if(gpu){
  gpu.setPixelRatio(ratio);gpu.setSize(W,H,false);
  camera.position.set(W*.24,H*.93,D);camera.aspect=W/H;
  camera.fov=2*Math.atan(H/(2*D))*180/Math.PI;camera.near=D*.4;camera.far=D*2;
  camera.updateProjectionMatrix();camera.projectionMatrix.elements[8]=.52;camera.projectionMatrix.elements[9]=-.86;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 }
 const widths=blocks.map(b=>shown(b)?b.el.clientWidth:0);
 blocks.forEach((b,i)=>{
  const w=widths[i];
  if(!w){b.rows=null;b.w=0;b.el.classList.remove('in-wall');return}
  if(w===b.w&&b.viewport===W)return;
  b.viewport=W;b.w=w;
  const wide=W>850;
  const desired=b.title?(b.el.tagName==='H2'?Math.min(56,W*(wide?.04:.076)):Math.min(29,W*.051)):Math.min(20,Math.max(15,W*.014));
  b.size=Math.min(desired,(w-5)/Math.max(...b.words.map(width)));
  b.step=b.size*(b.title?1.33:1.59);
  b.lines=[''];
  for(const word of b.words){
   const j=b.lines.length-1, line=(b.lines[j]+' '+word).trim();
   if(j>=0&&b.lines[j]&&width(line)*b.size>w-4)b.lines.push(word);else b.lines[j]=line;
  }
  b.el.style.setProperty('--height',Math.ceil(b.lines.length*b.step)+'px');
  b.el.classList.add('in-wall');b.rows=null;
 });
}
function prepare(b){
 b.rows=b.lines.map(line=>{
  const path=new Path2D(),letters=[];let x=0;
  for(const c of line){
   if(c!==' '){
    const g=glyph(c,b.title),s=b.size/100;
    path.addPath(g.path,new DOMMatrix([s,0,0,s,x,0]));letters.push({x,g});
   }
   x+=width(c)*b.size;
  }
  return {path,letters}
 });
}
function paint(b,rect){
 if(!b.rows)prepare(b);
 const size=b.size,title=b.title,x=rect.left;
 const distance=Math.abs(rect.top+rect.height/2-H/2);
 const f=reduced.matches?1:smooth((H*.44+rect.height*.25-distance)/(H*.32));
 const z=.25*f*Math.min(size*(title?.84:1.47),D*(title?.054:.033));
 const amount=.8*smooth(f);
 const shade=(title?.01:.018)+(title?.092:.115)*amount;
 const light=(title?.133:.21)*(1-f)+(.048*(1+amount*(title?.35:.2))+shade)*f;
 b.rows.forEach(({path,letters},i)=>{
  const y=rect.top+i*b.step+size*1.05;
  if(y<-size||y>H+size*2)return;
  ctx.save();ctx.translate(x,y);
  ctx.lineJoin='round';ctx.lineWidth=2*Math.min(title?1.65:1.05,size*(title?.036:.056));
  ctx.strokeStyle='#050608';ctx.stroke(path);
  const base=Math.round((title?103:128)*(1-.93*smooth(f/.45)));ctx.fillStyle='rgb('+base+','+(base+4)+','+(base+8)+')';ctx.fill(path,'evenodd');
  if(z>.05){
   ctx.save();ctx.translate(z*.62,z*.94);
   ctx.fillStyle='rgba(0,0,0,'+amount+')';ctx.fill(path,'evenodd');ctx.restore();
   if(gpu){
    for(const a of letters)stamp(a.g,x+a.x,y,size,z,light)
   }else{
    const n=Math.ceil(z*.55);
    for(let k=1;k<=n;k++){
     const s=D/(D-z*k/n);
     ctx.save();ctx.translate((x-W*.24)*(s-1),(y-H*.07)*(s-1));ctx.scale(s,s);
     const v=Math.round((title?103:128)+smooth(f)*(title?31:26));ctx.fillStyle=k===n?'rgb('+v+','+(v+5)+','+(v+9)+')':'#181a1d';ctx.fill(path,'evenodd');ctx.restore()
    }
   }
  }
  ctx.restore()
 })
}
function draw(){
 frame=0;
 try{
  if(dirty){layout();dirty=false}
  ctx.clearRect(0,0,W,H);
  for(const g of glyphs.values())g.count=0;
  for(const b of blocks){
   if(!b.w||!shown(b)){b.rows=null;continue}
   const r=b.el.getBoundingClientRect();
   if(r.width&&r.height&&r.bottom>-50&&r.top<H+50)paint(b,r);
   else b.rows=null;
  }
  if(gpu){
   for(const g of glyphs.values())if(g.mesh){
    g.mesh.count=g.count;g.mesh.visible=!!g.count;
    if(g.count){g.mesh.instanceMatrix.needsUpdate=true;g.mesh.instanceColor.needsUpdate=true}
   }
   gpu.render(scene,camera)
  }
 }catch(err){
  console.error(err);disabled=true;plate.remove();surface.remove();
  for(const b of blocks)b.el.classList.remove('in-wall')
 }
}
let disabled=false;
function request(){if(!frame&&!disabled)frame=requestAnimationFrame(draw)}
function resize(){dirty=true;request()}
surface.addEventListener('webglcontextlost',()=>{gpu=null;surface.remove();request()});
addEventListener('scroll',request,{passive:true});
addEventListener('resize',resize);
addEventListener('pageshow',resize);
const changes=new MutationObserver(resize);
for(const el of article.querySelectorAll('details'))changes.observe(el,{attributes:true,attributeFilter:['open']});
article.addEventListener('toggle',resize,true);
reduced.addEventListener('change',request);
new ResizeObserver(resize).observe(article);
request()
})();
