(() => {
  const byId = id => document.getElementById(id);
  const panel = byId('wing'), dial = byId('dial'), speed = byId('airspeed');
  const svg = panel.querySelector('svg');
  const rad = Math.PI / 180;
  const point = (angle, r) => [300 + r*Math.cos(angle*rad), 210 - r*Math.sin(angle*rad)];
  const attr = (id, name, value) => byId(id).setAttribute(name,value);
  const path = (id,d) => attr(id,'d',d);
  const write = (id,s) => byId(id).textContent = s;
  const format = new Intl.NumberFormat('en-GB',{maximumFractionDigits:1});
  let angle = 10;
  for(let i=0; i<=25; i++){
    const major = i%5 === 0;
    const [x,y] = point(i,432);
    byId('ticks').insertAdjacentHTML('beforeend',
      `<path d="M${point(i,409)}L${point(i,major?423:415)}" stroke="#a9b5b8" stroke-width="2"/>`+
      (major ? `<text x="${x}" y="${y+6}">${i}°</text>` : ''));
  }
  const lines = [];
  for(const sign of [-1,1]){
    for(let i=0;i<3;i++){
      const g = document.createElementNS(svg.namespaceURI,'g');
      g.innerHTML='<path stroke-width="1.25" opacity=".26"/><path stroke-width="2" stroke-dasharray="14 86" opacity=".7"/>';
      byId('streams').append(g);
      const motion = g.lastChild.animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:900,iterations:Infinity});
      lines.push({g,motion,sign,i});
    }
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  function animate(){
    for(const {motion} of lines){
      if(visible && !reduce.matches && +speed.value) motion.play();
      else motion.pause();
    }
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;animate()}).observe(panel);
  reduce.addEventListener('change',animate);
  // Construct the curves in wing coordinates. Match the tangent on
  // both sides of each join, with a horizontal approach upstream.
  let drawnAngle;
  function drawFlow(stall){
    drawnAngle=angle;
    const c=Math.cos(rad*angle), s=Math.sin(rad*angle);
    const local=(x,y)=>[300+(x-300)*c+(y-210)*s,210-(x-300)*s+(y-210)*c];
    const pair=p=>p.map(n=>n.toFixed(2)).join(' ');
    for(const {g,sign,i} of lines){
      const lower=sign>0;
      const gap=sign*i*17;
      const separation=lower ? stall*2.6 : 0;
      const nose=local(160,(lower?249:185)+gap);
      const shoulder=local(235,(lower?271:180)+gap+separation*.3);
      const aft=local(340,(lower?236:194)+gap+separation);
      const tail=local(470,(lower?224:196)+gap+separation);
      const before=nose.map((v,k)=>v+.48*(v-shoulder[k]));
      const after=tail.map((v,k)=>v+.44*(v-aft[k]));
      const inlet=210+155*s+sign*(10+i*20);
      const outlet=tail[1]-s*82-5;
      const d=`M5 ${inlet} C94 ${inlet} ${pair(before)} ${pair(nose)} C${pair(shoulder)} ${pair(aft)} ${pair(tail)} C${pair(after)} 566 ${outlet} 616 ${outlet}`;
      for(const line of g.children) line.setAttribute('d',d);
    }
  }
  function render(){
    const v=+speed.value, q=.5*1.225*(v/3.6)**2, area=.4;
    // Illustrative coefficient curves, not a measured polar.
    const stall=Math.max(0,angle-15);
    const cf=.25+.085*Math.min(angle,15)-.065*stall;
    const cd=.035+.00085*angle**2+.009*stall;
    const delta=q*cf, down=delta*area, drag=q*area*cd;
    const df=format.format(down)+' N', dr=format.format(drag)+' N';
    write('angle-read',angle+'°');
    write('speed-read',v+' km/h');
    write('flow-state',!v?'Still air':stall?'Flow separation':'Attached flow');
    write('q-read',format.format(q)+' Pa');
    write('delta-read',format.format(delta)+' Pa');
    write('down-read',df);
    write('drag-read',dr);
    write('down-label','Downforce  '+df);
    write('drag-label','Drag  '+dr);
    attr('dial','aria-valuenow',angle);
    attr('airspeed','aria-valuetext',v+' kilometres per hour');
    attr('blade','transform',`rotate(${-angle} 300 210)`);
    attr('knob','transform',`translate(${point(angle,405)})`);
    path('progress',`M705 210A405 405 0 0 0 ${point(angle,405)}`);
    attr('pressure','stroke-width',delta ? 1.5+5*Math.sqrt(delta/6500) : 0);
    const dy=24+127*Math.sqrt(down/2600), dx=22+250*Math.sqrt(drag/2600);
    path('down-arrow',v?`M297 210v${dy-14}h-7l10 16 10 -16h-7V210Z`:'');
    path('drag-arrow',v?`M410 260h${dx-14}v-7l16 10 -16 10v-7H410Z`:'');
    if(angle!==drawnAngle) drawFlow(stall);
    for(const {g,motion,i} of lines){
      g.setAttribute('opacity',v? .82-i*.12:0);
      motion.updatePlaybackRate(Math.max(.01,v/150));
    }
    animate();
  }
  function setAngle(value){
    const next=Math.max(0,Math.min(25,Math.round(value)));
    if(next!==angle){angle=next;render()}
  }
  function move(e){
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    setAngle(Math.atan2(210-p.y,Math.max(1,p.x-300))/rad);
  }
  dial.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    dial.setPointerCapture(e.pointerId);
    dial.focus({preventScroll:true});
    move(e);
  });
  dial.addEventListener('pointermove',e=>{if(dial.hasPointerCapture(e.pointerId))move(e)});
  dial.addEventListener('keydown',e=>{
    const values={ArrowUp:angle+1,ArrowRight:angle+1,ArrowDown:angle-1,ArrowLeft:angle-1,Home:0,End:25,PageUp:angle+5,PageDown:angle-5};
    if(Object.hasOwn(values,e.key)){e.preventDefault();setAngle(values[e.key])}
  });
  speed.addEventListener('input',render);
  render();
  panel.hidden=false;
})();
