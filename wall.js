(() => {
'use strict';
const monitor=document.createElement('aside');
monitor.setAttribute('aria-label','Relief diagnostics');
monitor.style.cssText='position:fixed;bottom:max(12px,env(safe-area-inset-bottom));left:12px;z-index:100;pointer-events:none;white-space:pre;padding:8px 11px;background:#090c10e8;border:1px solid #ffffff36;border-radius:5px;color:#ababab;font:12px/1.5 monospace;letter-spacing:0';
monitor.textContent='HTML · Relief inactive';
document.body.append(monitor);
function displayDepth(nearest=[]){
 const describe=i=>nearest[i]?nearest[i].value.toFixed(1)+'%':'—';
 const label=(gpu?'WebGL 2':'Canvas 2D')+(reduce.matches?' · Reduced motion':'')+'\nDepth  ·  max 25%\nTitle '+describe(0)+'   Text '+describe(1);
 if(monitor.textContent!==label)monitor.textContent=label;
}
if (!window.THREE || typeof face==='undefined' || !window.Path2D) return;
const T=THREE, article=document.querySelector('#stage-two');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const surface=document.createElement('canvas'),plate=document.createElement('canvas'),scene=new T.Scene(),camera=new T.PerspectiveCamera();
let gpu,ctx,W,H,D,vx,vy,ratio,mobile,quality=1,dirty=true;
try{
 const gl=surface.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
 if(gl)gpu=new T.WebGLRenderer({canvas:surface,context:gl,alpha:false,antialias:true});
}catch{}
if(!gpu)ctx=surface.getContext('2d');

if(!gpu&&!ctx)return;
surface.className='wall-layer';
surface.setAttribute('aria-hidden','true');
document.body.prepend(surface);
const sun=new T.DirectionalLight(0xfff9f2,2.1),ambient=new T.HemisphereLight(0xebf3ff,0x89909a,1.35);
scene.add(sun,ambient,sun.target);
if(gpu){gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true}
const map=new T.CanvasTexture(plate);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
// The top of the original studio frame contains only graphite plaster.
const studio=document.querySelector('#poster'),hero=document.querySelector('#hero');
const wallMat=new T.MeshPhysicalMaterial({map,roughness:.73,specularIntensity:.25});
const ink='#ababab';
const faceMat=new T.MeshBasicMaterial({color:ink,toneMapped:false});
const edgeMat=wallMat.clone();
edgeMat.color.setScalar(.78);
edgeMat.emissive.set(0x171b1f);

// A polished graphite finish on the wall only. Edge and face materials stay independent.
wallMat.roughness=.24;
wallMat.metalness=.22;
wallMat.specularIntensity=.85;
wallMat.clearcoat=.32;
wallMat.clearcoatRoughness=.19;
function stripLights(g,w,h,opacity){
 const shine=g.createLinearGradient(0,0,w,.23*w);
 for(const [x,a] of [[0,0],[.12,.04],[.22,.36],[.256,.88],[.276,1],[.316,.28],[.4,.08],[.57,0],[.76,.04],[.83,.16],[.864,.64],[.88,.62],[.916,.12],[1,0]])
  shine.addColorStop(x,'rgba(217,231,247,'+a*opacity+')');
 g.fillStyle=shine;g.fillRect(0,0,w,h)
}
if(gpu){
 // A small studio environment is filtered once and shared by all wall tiles.
 const faces=Array.from({length:6},(_,i)=>{
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');g.fillStyle='#14171a';g.fillRect(0,0,128,128);
  if(i===4)stripLights(g,128,128,1);
  return c
 });
 const env=new T.CubeTexture(faces);env.colorSpace=T.SRGBColorSpace;env.needsUpdate=true;
 wallMat.envMap=env;wallMat.envMapIntensity=1.05
}
let reflectedLight;
map.wrapT=T.RepeatWrapping;
const panel=new T.Group(),tiles=new Map();
scene.add(panel);
let full,offset=0,frame=0,disabled=false;
const blocks=[...article.querySelectorAll('h2,h3,h4,p')].map(el=>{
 const text=el.textContent.trim().replaceAll('’',"'").replace(/\s+/g,' ');
 return {el,text,title:el.tagName!=='P',words:text.split(' ')}
}).filter(b=>!b.el.querySelector('sub,code')&&[...b.text].every(c=>face.data.glyphs[c]));
const shown=b=>!b.el.closest('details:not([open]),[hidden]');
const width=s=>[...s].reduce((v,c)=>v+face.data.glyphs[c].ha/face.data.resolution,0);

// Only the wall panels surrounding the viewport need an engraved texture.
function makeTile(id){
 const engraved=document.createElement('canvas'),start=id*full;
 engraved.width=W;engraved.height=full;
 const g=engraved.getContext('2d');
 g.drawImage(plate,0,0);g.translate(0,-start);g.lineJoin='round';
 for(const b of blocks){
  if(!b.active||b.y+b.height<start-5||b.y>start+full+5)continue;
  prepare(b);
  const {path,index,size}=b;
  const edge=index?Math.min(1.05,size*.056):Math.min(1.65,size*.036);
  g.save();g.translate(0,edge*.76);
  g.strokeStyle='rgba(200,212,220,.25)';g.lineWidth=edge*1.65;g.stroke(path);g.restore();
  g.strokeStyle='rgba(3,5,7,.94)';g.lineWidth=edge*2;g.stroke(path);
  g.fillStyle='#111315';g.fill(path,'evenodd');
 }

 const tile={image:engraved};
 if(gpu){
  const texture=new T.CanvasTexture(engraved);
  texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  const mat=wallMat.clone();mat.map=texture;
  tile.mesh=new T.Mesh(new T.PlaneGeometry(W,full),mat);
  tile.mesh.position.set(W/2,H-start-full/2,0);
  tile.mesh.receiveShadow=true;panel.add(tile.mesh)
 }
 tiles.set(id,tile);return tile
}
function dropTile(id,t){
 if(t.mesh){panel.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.map.dispose();t.mesh.material.dispose()}
 t.image.width=0;tiles.delete(id)
}
let studioWidth=0;
function makeWall(){
 plate.width=W;plate.height=full;
 const g=plate.getContext('2d');
 g.fillStyle='#101316';g.fillRect(0,0,W,full);
 // Match the horizontal crop of the studio image behind the end of the video.
 const heroHeight=hero.clientHeight;
 studioWidth=matchMedia('(max-width:650px)').matches?W*1.25:Math.max(W,heroHeight*16/9);
 document.body.style.setProperty('--studio-width',studioWidth+'px');
 if(studio.naturalWidth){
  const sw=studio.naturalWidth*W/studioWidth;
  const sx=(studio.naturalWidth-sw)/2;
  const sh=Math.min(studio.naturalHeight*.42,sw*full/(2*W));
  const half=Math.ceil(full/2);
  g.filter='brightness(1.52) contrast(.88)';
  g.drawImage(studio,sx,0,sw,sh,0,0,W,half);
  g.save();g.translate(0,full);g.scale(1,-1);
  g.drawImage(studio,sx,0,sw,sh,0,0,W,half);g.restore()
 }
 if(ctx){
  reflectedLight=document.createElement('canvas');
  reflectedLight.width=W;reflectedLight.height=H;
  stripLights(reflectedLight.getContext('2d'),W,H,.115)
 }
 map.needsUpdate=true
}
const glyphs=new Map();
function glyph(font,ch,bold=false){
 const key=+bold+ch;
 if(glyphs.has(key))return glyphs.get(key);
 const shapes=font.generateShapes(ch,100),path=new Path2D();
 for(const shape of shapes)for(const ring of [shape,...shape.holes]){
 ring.getPoints(bold?6:3).forEach(({x,y},i)=>path[i?'lineTo':'moveTo'](x,-y));path.closePath()
 }

 // Index a glyph once, then reuse it for every occurrence in a paragraph.
 const data={path,advance:font.data.glyphs[ch].ha*100/font.data.resolution};
 if(gpu&&shapes.length){
  const geo=new T.ExtrudeGeometry(shapes,{depth:1,bevelEnabled:bold,bevelSegments:1,bevelThickness:.026,bevelSize:1.05,curveSegments:bold?6:3});
  const p=geo.attributes.position.array,n=geo.attributes.normal.array;
  const vertices=[],caps=[],sides=[],unique=new Map();
  for(let j=0;j<p.length;j+=3){
   if(n[j+2]<-.999&&p[j+2]<=0)continue;
   const v=[p[j],p[j+1],p[j+2],n[j],n[j+1],n[j+2]],key=v.join(',');
   if(!unique.has(key)){unique.set(key,vertices.length/6);vertices.push(...v)}
   ;(n[j+2]>.999&&p[j+2]>.9?caps:sides).push(unique.get(key))
  }
  Object.assign(data,{vertices,caps,sides});geo.dispose()
 }
 glyphs.set(key,data);return data
}
function prepare(b){
 if(b.path)return;
 b.path=new Path2D();b.letters=[];
 const s=b.size/100;
 b.lines.forEach((line,i)=>{
  let x=b.x;const y=b.y+b.size*1.05+i*b.step;
  for(const c of line){
   const g=glyph(face,c,!b.index);
   if(c!==' '){
    b.path.addPath(g.path,new DOMMatrix([s,0,0,s,x,y]));
    if(gpu)b.letters.push({x,y,g})
   }
   x+=g.advance*s
  }
 })
}
function makeMesh(b){
 const s=b.size/100;
 let count=0,nc=0,ns=0;
 for(const {g} of b.letters){count+=g.vertices.length/6;nc+=g.caps.length;ns+=g.sides.length}
 const positions=new Float32Array(count*3),normals=new Float32Array(count*3),uv=new Float32Array(count*2);
 const indices=count>65535?new Uint32Array(nc+ns):new Uint16Array(nc+ns);
 let i=0,cap=0,side=nc;
 for(const {x,y,g} of b.letters){
  for(const k of g.caps)indices[cap++]=i+k;
  for(const k of g.sides)indices[side++]=i+k;
  const v=g.vertices;
  for(let j=0;j<v.length;j+=6,i++){
   const X=x+v[j]*s,Y=y-v[j+1]*s;
   positions[3*i]=X;positions[3*i+1]=H-Y;positions[3*i+2]=v[j+2];
   normals[3*i]=v[j+3];normals[3*i+1]=v[j+4];normals[3*i+2]=v[j+5];
   uv[2*i]=X/W;uv[2*i+1]=1-Y/full
  }
 }
 const geo=new T.BufferGeometry();
 for(const [name,arr,k] of [['position',positions,3],['normal',normals,3],['uv',uv,2]])geo.setAttribute(name,new T.BufferAttribute(arr,k));
 geo.setIndex(new T.BufferAttribute(indices,1));geo.addGroup(0,nc,0);geo.addGroup(nc,ns,1);

 b.mesh=new T.Mesh(geo,[faceMat,edgeMat]);b.mesh.position.z=-.1;b.mesh.castShadow=true;panel.add(b.mesh)
}
function release(b){
 if(b.mesh){panel.remove(b.mesh);b.mesh.geometry.dispose();b.mesh=null}
 if(b.sprites){for(const c of b.sprites)c.width=0;b.sprites=null}
 b.path=b.letters=null
}
function layout(){
 W=document.documentElement.clientWidth;H=innerHeight;mobile=W/H<1.04||W<720;
 D=Math.max(W,H)*1.12;vx=W*.24;vy=H*.07;
 camera.position.set(vx,H-vy,D);camera.aspect=W/H;camera.fov=2*Math.atan(H/(2*D))*180/Math.PI;camera.near=D*.4;camera.far=D*2;camera.updateProjectionMatrix();
 camera.projectionMatrix.elements[8]=1-2*vx/W;camera.projectionMatrix.elements[9]=2*vy/H-1;
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 sun.target.position.set(W/2,H/2,0);sun.position.set(W*.5-D*.52,H*.5+D*.85,D);
 Object.assign(sun.shadow.camera,{left:-W*.78,right:W*.78,top:Math.max(H*.75,W*.5),bottom:-Math.max(H*.75,W*.5),near:1,far:D*3});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.28;sun.shadow.bias=-.00015;
 if(!sun.shadow.map)sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);

 const tileHeight=Math.round(H*.8);
 if(!studioWidth||plate.width!==W||full!==tileHeight){full=tileHeight;makeWall()}
 for(const [id,t] of tiles)dropTile(id,t);
 for(const b of blocks){release(b);b.active=false}
 const widths=blocks.map(b=>shown(b)?b.el.clientWidth:0);
 blocks.forEach((b,i)=>{
  const w=widths[i];
  if(!w){b.w=0;b.el.classList.remove('in-wall');return}
  b.active=true;b.index=b.title?0:1;
  if(w===b.w&&b.viewport===W)return;
  b.viewport=W;b.w=w;
  const wide=W>850;
  const desired=b.title?(b.el.tagName==='H2'?Math.min(56,W*(wide?.04:.076)):Math.min(29,W*.051)):Math.min(24,Math.max(15,W*(wide?.016:.039)));
  b.size=Math.min(desired,(w-5)/Math.max(...b.words.map(width)));
  b.step=b.size*(b.title?1.33:1.59);
  b.lines=[''];
  for(const word of b.words){
   const j=b.lines.length-1, line=(b.lines[j]+' '+word).trim();
   if(j>=0&&b.lines[j]&&width(line)*b.size>w-4)b.lines.push(word);else b.lines[j]=line;
  }
  b.el.style.setProperty('--height',Math.ceil(b.lines.length*b.step)+'px');
  b.el.classList.add('in-wall');
 });
 const origin=article.getBoundingClientRect().top;
 for(const b of blocks)if(b.active){
  const r=b.el.getBoundingClientRect();
  b.x=r.left;b.y=r.top-origin;b.height=r.height;b.w=r.width
 }
 resize()
}
function resize(){
 ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(3000000/(W*H)))*quality;
 if(gpu){gpu.setPixelRatio(ratio);gpu.setSize(W,H,false)}
 else{surface.width=Math.round(W*ratio);surface.height=Math.round(H*ratio)}
}
function cacheSprites(b){

 const pad=b.index?12:48;
 const x=Math.floor(b.x)-pad,y=Math.floor(b.y)-pad;
 const w=Math.ceil(b.w)+2*pad,h=Math.ceil(b.height)+2*pad;
 b.box=[x,y,w,h];
 function sprite(type){
 const c=document.createElement('canvas'),s=type==='shadow'?.5:Math.min(devicePixelRatio,1.5);
 c.width=Math.ceil(w*s);c.height=Math.ceil(h*s);
 const g=c.getContext('2d');g.scale(s,s);g.translate(-x,-y);
 g.fillStyle=type==='flat'?ink:'#252a2e';
 if(type==='shadow'){g.filter='blur('+(s*(b.index?2:9))+'px)';g.fillStyle='#000'}
 g.fill(b.path,'evenodd');
 if(type==='side'){
 g.globalCompositeOperation='source-atop';for(let top=Math.floor(y/full)*full;top<y+h;top+=full)g.drawImage(plate,0,top);
 if(type==='side'){g.fillStyle='rgba(114,125,133,.18)';g.fillRect(x,y,w,h)}
 }
 return c
 }
 b.sprites=['shadow','side','flat'].map(sprite)
}
function project(b,z,amount){
 const [x,y,w,h]=b.box;
 function layer(i,u,ox=0,oy=0,a=1){
 const s=D/(D-u);ctx.globalAlpha=a;
 ctx.drawImage(b.sprites[i],vx+(x-vx)*s+ox,vy+(y-offset-vy)*s+oy,w*s,h*s);
 }
 layer(0,0,z*.43,z*.71,Math.min(.8,amount*1.6));
 const count=Math.max(1,Math.ceil(z*(b.index?.42:.19)));
 for(let j=0;j<count;j++)layer(1,z*j/count);
 layer(2,z);ctx.globalAlpha=1
}

function draw(){
 const bounds=article.getBoundingClientRect();
 if(bounds.top>=H){surface.hidden=true;displayDepth();return}
 const nearest=[];
 surface.hidden=false;
 offset=-bounds.top;panel.position.y=offset;
 surface.style.clipPath='inset('+Math.max(0,bounds.top)+'px 0 0)';
 const first=Math.max(0,Math.floor((offset-H*.18)/full)),last=Math.floor((offset+H*1.18)/full);
 for(const [id,t] of tiles)if(id<first||id>last)dropTile(id,t);
 if(ctx){ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H)}
 for(let id=first;id<=last;id++){
  const t=tiles.get(id)||makeTile(id);
  if(ctx)ctx.drawImage(t.image,0,id*full-offset,W,full+0.5)
 }
 if(ctx)ctx.drawImage(reflectedLight,0,0);
 for(const b of blocks){
  if(!b.active)continue;
  const top=b.y-offset;
  if(top+b.height<-H*.25||top>H*1.25){
   if(b.mesh||b.sprites||b.path)release(b);
   continue
  }
  if(!shown(b))continue;
  prepare(b);
  if(gpu&&!b.mesh)makeMesh(b);
  if(ctx&&!b.sprites)cacheSprites(b);
  const distance=Math.abs(top+b.height*.5-H*.5)/Math.max(full,b.height+H*.35);
  const lift=.25*(reduce.matches?1:smooth((.5-distance)/.46));
 const z=lift*Math.min(b.size*(b.index?1.47:.84),D*(b.index?.033:.054));
 const delta=Math.abs(top+b.height/2-H/2);
 if(top<H&&top+b.height>0&&(!nearest[b.index]||delta<nearest[b.index].delta))
  nearest[b.index]={delta,value:z>.05?lift*100:0};

 if(gpu){b.mesh.scale.z=Math.max(.2,z+.1);b.mesh.castShadow=z>.05;

 }
 if(ctx)project(b,z,.8*smooth(lift/.25))
 }
 if(gpu)gpu.render(scene,camera);displayDepth(nearest)
}
const smooth=v=>(v=Math.max(0,Math.min(1,v)),v*v*(3-2*v));

let previous=0,slow=0,rest;
function fallback(err){
 if(err)console.error(err);
 disabled=true;surface.remove();monitor.textContent='HTML · '+(err?'Render error':'WebGL context lost');
 for(const b of blocks)b.el.classList.remove('in-wall')
}
function tick(now){
 frame=0;if(disabled)return;
 try{
  if(dirty){layout();dirty=false}
  const dt=now-previous;previous=now;
  slow=dt>34&&dt<130?slow+1:0;
  if(slow>=5&&quality===1){quality=.75;resize()}
  draw();
  clearTimeout(rest);
  if(quality<1)rest=setTimeout(()=>{quality=1;slow=0;resize();request()},220)
 }catch(err){fallback(err)}
}
function request(){if(!frame&&!disabled)frame=requestAnimationFrame(tick)}
function invalidate(){dirty=true;request()}
surface.hidden=true;
if(!studio.naturalWidth)studio.addEventListener('load',()=>{studioWidth=0;invalidate()},{once:true});
surface.addEventListener('webglcontextlost',()=>fallback());
addEventListener('scroll',request,{passive:true});
addEventListener('resize',invalidate);addEventListener('pageshow',invalidate);
const changes=new MutationObserver(invalidate);
for(const el of article.querySelectorAll('details'))changes.observe(el,{attributes:true,attributeFilter:['open']});
article.addEventListener('toggle',invalidate,true);
reduce.addEventListener('change',request);
new ResizeObserver(invalidate).observe(article);
request()
})();
