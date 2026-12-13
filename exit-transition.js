// A deliberate scroll gesture plays one two-second gust, then opens stage two.
(function(){
 'use strict';
 const DURATION=2000;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 function values(p,width){
  const s=smooth(.05,.67,p);
  return {edge:width*(-.25+1.5*s),feather:width*.18,
   sceneOpacity:1-smooth(.43,.78,p),titleOpacity:1-smooth(.12,.60,p),
   sceneDrift:40*smooth(.05,.80,p),titleDrift:150*smooth(.04,.65,p)};
 }
 class Controller{
  constructor({hero,content,gust,fallback,next,playback,win=window,doc=document}){
   Object.assign(this,{hero,content,gust,fallback,next,playback,win,doc});
   this.phase='idle';this.armed=true;this.raf=0;this.elapsed=0;this.touchY=null;this.usingFallback=false;this.paused=false;
   this.reduced=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
   this.tick=this.tick.bind(this);
   win.addEventListener('wheel',e=>this.wheel(e),{passive:false});
   win.addEventListener('keydown',e=>this.key(e));
   win.addEventListener('touchstart',e=>{this.touchY=e.touches[0]?.clientY??null},{passive:true});
   win.addEventListener('touchmove',e=>this.touch(e),{passive:false});
   win.addEventListener('touchend',()=>{this.touchY=null},{passive:true});
   win.addEventListener('scroll',()=>this.scroll(),{passive:true});
   doc.addEventListener('visibilitychange',()=>this.visibility());
   gust.addEventListener('error',()=>{if(this.phase==='active'||this.phase==='pending')this.useFallback()});
   if(win.history)win.history.scrollRestoration='manual';
   win.scrollTo({top:0,behavior:'instant'});
  }
  get locked(){return this.phase==='pending'||this.phase==='active'}
  get atArticleStart(){return this.win.scrollY<=this.hero.offsetHeight+1}
  wheel(e){
   if(this.locked){e.preventDefault();return}
   if(Math.abs(e.deltaX||0)>Math.abs(e.deltaY))return;
   if(this.phase==='complete'&&this.atArticleStart&&e.deltaY< -3){e.preventDefault();this.reset();return}
   if(this.phase==='idle'&&e.deltaY>3){e.preventDefault();this.start()}
  }
  key(e){
   if(e.target?.closest?.('input,textarea,select,[contenteditable],button,a'))return;
   const down=['ArrowDown','PageDown',' ','End'].includes(e.key),up=['ArrowUp','PageUp','Home'].includes(e.key);
   if(this.locked&&(down||up)){e.preventDefault();return}
   if(this.phase==='idle'&&down){e.preventDefault();this.start()}
   else if(this.phase==='complete'&&this.atArticleStart&&up){e.preventDefault();this.reset()}
  }
  touch(e){
   if(this.locked){e.preventDefault();return}
   if(this.touchY===null||!e.touches.length)return;
   const delta=this.touchY-e.touches[0].clientY;
   if(this.phase==='idle'&&delta>18){e.preventDefault();this.start()}
   else if(this.phase==='complete'&&this.atArticleStart&&delta< -18){e.preventDefault();this.reset()}
  }
  scroll(){
   if(this.locked){if(this.win.scrollY>0)this.win.scrollTo({top:0,behavior:'instant'});return}
   if(this.phase==='idle'&&this.win.scrollY<8)this.armed=true;
   if(this.phase==='idle'&&this.armed&&this.win.scrollY>8)this.start();
   else if(this.phase==='complete'&&this.win.scrollY<this.hero.offsetHeight*.70)this.reset(false);
  }
  useFallback(){this.usingFallback=true;this.gust.pause();this.gust.hidden=true;this.fallback.hidden=false}
  async start(){
   if(this.phase!=='idle')return;
   this.phase='pending';this.hero.dataset.exit='pending';this.content.setAttribute('inert','');this.playback?.suspend();
   this.win.scrollTo({top:0,behavior:'instant'});
   if(this.reduced){this.finish();return}
   this.gust.hidden=false;this.gust.currentTime=0;this.usingFallback=false;
   let timeout;
   const played=Promise.resolve().then(()=>this.gust.play()).then(()=>{if(this.usingFallback)this.gust.pause();return true},()=>false);
   const ok=await Promise.race([played,new Promise(resolve=>{timeout=this.win.setTimeout(()=>resolve(false),400)})]);
   this.win.clearTimeout(timeout);
   if(this.phase!=='pending')return;
   if(!ok)this.useFallback();
   this.phase='active';this.hero.dataset.exit='active';this.elapsed=0;this.started=this.win.performance.now();
   this.draw(0);
   if(this.doc.hidden){this.paused=true;this.gust.pause()}
   else this.raf=this.win.requestAnimationFrame(this.tick);
  }
  draw(p){
   const w=this.hero.clientWidth,f=values(p,w);
   this.hero.style.setProperty('--scene-opacity',f.sceneOpacity);
   this.hero.style.setProperty('--title-opacity',f.titleOpacity);
   this.hero.style.setProperty('--scene-drift',`${f.sceneDrift}px`);
   this.hero.style.setProperty('--title-drift',`${f.titleDrift}px`);
   const stops=Array.from({length:9},(_,i)=>{const x=i/8;return `rgba(0,0,0,${x*x*(3-2*x)}) ${f.edge-f.feather+2*f.feather*x}px`});
   this.content.style.maskImage=`linear-gradient(to right,transparent ${f.edge-f.feather}px,${stops.join(',')},#000 ${f.edge+f.feather}px)`;
   if(this.usingFallback){
    this.fallback.style.transform=`translate3d(${(-2.95+4*p)*w}px,0,0)`;
    this.fallback.style.opacity=.95*smooth(0,.07,p)*(1-smooth(.90,1,p));
   }
  }
  tick(now){
   if(this.phase!=='active'||this.paused)return;
   this.elapsed=Math.min(DURATION,Math.max(0,now-this.started));this.draw(this.elapsed/DURATION);
   if(this.elapsed>=DURATION)this.finish();else this.raf=this.win.requestAnimationFrame(this.tick);
  }
  finish(){
   this.win.cancelAnimationFrame(this.raf);this.gust.pause();this.gust.hidden=true;this.fallback.hidden=true;
   this.phase='complete';this.hero.dataset.exit='complete';this.content.setAttribute('aria-hidden','true');
   this.next.setAttribute('aria-hidden','false');this.win.scrollTo({top:this.hero.offsetHeight,behavior:'instant'});
   this.next.focus({preventScroll:true});
  }
  reset(scroll=true){
   if(this.locked)return;
   this.phase='idle';this.armed=scroll||this.win.scrollY<8;delete this.hero.dataset.exit;this.elapsed=0;this.paused=false;
   this.content.style.maskImage='';this.content.removeAttribute('aria-hidden');this.content.removeAttribute('inert');this.next.setAttribute('aria-hidden','true');
   for(const key of ['--scene-opacity','--title-opacity','--scene-drift','--title-drift'])this.hero.style.removeProperty(key);
   this.gust.pause();this.gust.currentTime=0;this.gust.hidden=true;this.fallback.hidden=true;
   if(scroll)this.win.scrollTo({top:0,behavior:'instant'});
   this.playback?.resume();
  }
  visibility(){
   if(this.phase!=='active')return;
   if(this.doc.hidden){
    this.elapsed=Math.min(DURATION,this.win.performance.now()-this.started);this.paused=true;
    this.win.cancelAnimationFrame(this.raf);this.gust.pause();
   }else if(this.paused){
    this.paused=false;this.started=this.win.performance.now()-this.elapsed;
    if(!this.usingFallback)Promise.resolve(this.gust.play()).catch(()=>this.useFallback());
    this.raf=this.win.requestAnimationFrame(this.tick);
   }
  }
 }
 globalThis.SceneExit={Controller,values,duration:DURATION};
 if(typeof document!=='undefined'&&document.querySelector('#exit-gust')){
  globalThis.sceneExit=new Controller({hero:document.querySelector('#hero'),content:document.querySelector('#scene-content'),
   gust:document.querySelector('#exit-gust'),fallback:document.querySelector('#gust-fallback'),
   next:document.querySelector('#stage-two'),playback:globalThis.heroPlayback});
 }
})();
