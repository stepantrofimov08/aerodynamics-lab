// The car/airflow film and the transparent cloud-letter loop are independent.
const video=document.querySelector('#intro'),cloud=document.querySelector('#cloud');
const cloudStill=document.querySelector('#cloud-still'),poster=document.querySelector('#poster');
const pause=document.querySelector('#pause'),replay=document.querySelector('#replay');
const play=document.querySelector('#play'),loading=document.querySelector('#loading');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let ready=false,failed=false,cloudFailed=false,cloudPending=false,exitHolding=false,raf=0;
function update(){
 const paused=video.ended?cloud.paused:video.paused;
 pause.setAttribute('aria-label',paused?'Resume animation':'Pause animation');
 pause.classList.toggle('paused',paused);
 pause.disabled=!ready||failed||reduced||exitHolding||(video.ended&&cloudFailed);
}
function syncTitle(){
 const complete=video.ended||reduced||failed;
 const visible=complete||video.currentTime>=8.4;
 for(const layer of [cloud,cloudStill])layer.style.visibility=visible?'visible':'hidden';
 const rect=(cloud.hidden?cloudStill:cloud).getBoundingClientRect();
 // Match the underlying film's object-fit crop, including the mobile layout.
 const scale=Math.max(rect.width/2560,rect.height/1440),offset=(rect.width-2560*scale)/2;
 const u=Math.max(0,Math.min(1,(video.currentTime-8.4)/3.3));
 const edge=offset+2560*(-.16+1.32*u)*scale,feather=2560*.085*scale;
 const stops=Array.from({length:9},(_,i)=>{
  const v=i/8,alpha=1-v*v*(3-2*v);
  return `rgba(0,0,0,${alpha}) ${edge-feather+2*feather*v}px`;
 });
 const horizontal=complete?'linear-gradient(#000,#000)':`linear-gradient(to right,#000 ${edge-feather}px,${stops.join(',')},transparent ${edge+feather}px)`;
 const vertical=matchMedia('(max-width:650px)').matches?'linear-gradient(transparent,#000 15%,#000 85%,transparent)':'linear-gradient(#000,#000)';
 for(const layer of [cloud,cloudStill])layer.style.maskImage=`${horizontal},${vertical}`;
}
async function startCloud(){
 if(exitHolding||reduced||cloudFailed||failed||cloudPending||video.currentTime<8.4||(!video.ended&&video.paused)||!cloud.paused)return;
 cloudPending=true;
 try{await cloud.play();}catch{useCloudStill();}finally{cloudPending=false;if(exitHolding)cloud.pause();update();}
}
function tick(){syncTitle();startCloud();if(!video.paused&&!video.ended&&!failed)raf=requestAnimationFrame(tick);}
function track(){cancelAnimationFrame(raf);tick();}
function useCloudStill(){cloudFailed=true;cloud.pause();cloud.hidden=true;cloudStill.hidden=false;syncTitle();update();}
function showStill(){
 failed=true;video.pause();cloud.pause();video.hidden=true;poster.hidden=false;
 cloud.hidden=true;cloudStill.hidden=false;loading.hidden=true;play.hidden=true;
 cancelAnimationFrame(raf);syncTitle();update();replay.disabled=true;
}
async function begin(){
 if(exitHolding||failed||reduced)return;
 play.hidden=true;
 try{if(!video.ended)await video.play();if(exitHolding){video.pause();return;}await startCloud();update();}catch{if(!exitHolding)play.hidden=false;update();}
}
function onReady(){
 if(ready||failed)return;
 ready=true;loading.hidden=true;replay.disabled=reduced;
 if(reduced){video.pause();video.currentTime=Math.max(0,video.duration-.05);cloud.hidden=true;cloudStill.hidden=false;syncTitle();update();}
 else begin();
}
video.addEventListener('loadeddata',onReady,{once:true});
video.addEventListener('play',()=>{track();update();});
video.addEventListener('pause',()=>{if(!video.ended)cloud.pause();cancelAnimationFrame(raf);syncTitle();update();});
video.addEventListener('ended',()=>{cancelAnimationFrame(raf);syncTitle();startCloud();update();});
for(const event of ['seeking','seeked','timeupdate'])video.addEventListener(event,()=>{syncTitle();update();});
for(const event of ['play','pause'])cloud.addEventListener(event,update);
cloud.addEventListener('error',useCloudStill);video.addEventListener('error',showStill);
video.addEventListener('waiting',()=>{if(!video.ended)loading.hidden=false;});
video.addEventListener('playing',()=>{loading.hidden=true;play.hidden=true;update();});
play.addEventListener('click',begin);
pause.addEventListener('click',()=>{
 if(video.ended){if(cloud.paused)startCloud();else cloud.pause();}
 else if(video.paused)begin();else video.pause();
});
replay.addEventListener('click',()=>{cloud.pause();cloud.currentTime=0;video.currentTime=0;syncTitle();begin();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){video.pause();cloud.pause();}});
new ResizeObserver(syncTitle).observe(video);
if(reduced){video.autoplay=false;video.pause();}
if(video.readyState>=2)onReady();

// The scroll stage suspends playback without changing the approved intro frame.
let exitResumeState=null;
globalThis.heroPlayback={
 suspend(){
  if(exitHolding)return;
  exitResumeState={intro:!video.paused&&!video.ended,cloud:!cloud.paused,notReady:!ready,playHidden:play.hidden};
  exitHolding=true;video.pause();cloud.pause();cancelAnimationFrame(raf);
  replay.disabled=true;play.hidden=true;update();
 },
 resume(){
  const saved=exitResumeState;exitHolding=false;exitResumeState=null;
  replay.disabled=!ready||failed||reduced;
  if(saved?.intro||saved?.notReady)begin();else if(saved?.cloud)startCloud();
  else if(saved)play.hidden=saved.playHidden;
  syncTitle();update();
 }
};
