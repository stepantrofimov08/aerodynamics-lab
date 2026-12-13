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
 try{await video.play()}catch{if(!still&&video.paused){play.hidden=false;loading.hidden=true}}
 update();
}
if(matchMedia('(prefers-reduced-motion: reduce)').matches||video.error)showStill();
else{
 title.style.transition='opacity .28s linear';
 for(const event of ['timeupdate','seeked','ended','play','pause'])video.addEventListener(event,update);
 video.addEventListener('error',showStill);
 video.addEventListener('playing',()=>{loading.hidden=play.hidden=true;update()});
 pause.disabled=document.querySelector('#replay').disabled=false;
 pause.onclick=()=>video.paused?begin():video.pause();
 play.onclick=begin;
 document.querySelector('#replay').onclick=()=>{video.currentTime=0;update();begin()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
 update();begin();
}
