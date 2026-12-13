const video=document.querySelector('#intro');
const title=document.querySelector('.question');
const controls=document.querySelector('.controls');
const pause=document.querySelector('#pause');
const play=document.querySelector('#play');
const loading=document.querySelector('#loading');
let still=false;
function update(){
 const paused=video.paused;
 pause.disabled=video.ended;
 pause.setAttribute('aria-label',paused?'Resume introduction':'Pause introduction');
 pause.classList.toggle('paused',paused);
 title.style.opacity=still||video.ended||!play.hidden?1:Math.max(0,Math.min(1,(video.currentTime-8.5)/1.2));
}
function showStill(){
 still=true;
 video.pause();
 video.hidden=controls.hidden=loading.hidden=play.hidden=true;
 document.querySelector('#poster').hidden=false;
 update();
}
async function begin(){
 if(still)return;
 play.hidden=true;
 try{await video.play()}catch{if(!still&&video.paused&&video.readyState>=2){play.hidden=false;loading.hidden=true}}
 update();
}

const replay=document.querySelector('#replay');
async function loadIntro(){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),120000);
 try{
  // Wait for the complete response, including the last byte, before assigning a source.
  const response=await fetch(video.dataset.src,{signal:controller.signal});
  if(response.status!==200)throw Error('Incomplete video response');
  const file=await response.blob();
  if(!file.size)throw Error('Empty video');
  clearTimeout(timeout);
  const objectURL=URL.createObjectURL(file);
  window.addEventListener('pagehide',event=>{
   if(!event.persisted)URL.revokeObjectURL(objectURL);
  });
  const decodeTimer=setTimeout(showStill,30000);
  video.addEventListener("error",()=>clearTimeout(decodeTimer),{once:true});
  const firstFrame=()=> {
   clearTimeout(decodeTimer);
   if(still)return;
   pause.disabled=replay.disabled=false;
   loading.hidden=true;
   if(document.hidden)play.hidden=false;
   else begin();
   update()
  };
  video.addEventListener('loadeddata',firstFrame,{once:true});
  video.src=objectURL;
 }catch(error){showStill()}
 finally{clearTimeout(timeout)}
}
if(matchMedia('(prefers-reduced-motion: reduce)').matches)showStill();
else{
 title.style.transition='opacity .28s linear';
 for(const event of ['timeupdate','seeked','ended','play','pause'])video.addEventListener(event,update);
 video.addEventListener('error',showStill);
 video.addEventListener('playing',()=>{play.hidden=true;update()});
 pause.onclick=()=>video.paused?begin():video.pause();
 play.onclick=begin;
 replay.onclick=()=>{video.currentTime=0;update();begin()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
 update();loadIntro();
}
