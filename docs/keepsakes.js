/* A miniature for every mission. No sign-in, server or WebGL is needed. */
'use strict';
const cubeIcon='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M8 4.3l9 5"/></svg>';
const treasures={
 predict:['Letter blocks','The prediction game asks which word comes next. Change the examples and the odds change, too.'],
 context:['Floating island','What can the model see? A clue outside its context can’t guide this answer unless the app brings it back in.'],
 proof:['Planet finder','How much of an answer can you verify? Hold each claim up to the source before you trust it.'],
 map:['Constellation','In this model, nearby points share similarities. What counts as “near” depends on the features and the distance measure.'],
 tools:['Signal satellite','A message saying “done” is a claim. Look for a receipt from the service that was meant to do the work.'],
 memory:['Memory stack','A familiar detail could come from this chat or a saved preference. Seeing it once doesn’t prove the model was retrained.'],
 dinner:['Pasta planet','Give the assistant ingredients, time and dietary limits. Check the recipe against the kitchen you actually have.'],
 email:['Starlight letter','A polished draft can make a promise you never intended. Read it once for commitments before sending.'],
 plan:['Lunar clock','A neat schedule can still run long. Add up the minutes and leave room for interruptions.']
};
function miniature(id){
 return `<img class="miniature" src="art/keepsakes/${id}.webp" width="320" height="320" alt="" draggable="false">`
}
function sparkles(n){
 return '<i class="dust" aria-hidden="true">'+ Array.from({length:n},(_,j)=>`<i style="left:${(43.21*j+6)%99}%;top:${(31.74*j+7)%98}%;--sz:${j%5===0?6:j%4===0?3:1.5}px;animation-delay:-${(j*1.4)%4}s"></i>`).join('')+'</i>'
}
function shelf(){
 return `<div class="shelf-title"><h3>3D keepsakes</h3><strong>${count()} / 9</strong></div>
 <p class="shelf-text">${count()===9?'You collected all nine. Choose one to turn it around.':'Preview any piece. Finish its mission to add it to your collection.'}</p>
 <div class="shelf">${missions.map(m=>`<button class="piece ${finished(m.id)?'owned':''}" data-act="inspect" data-origin="shelf" data-id="${m.id}" style="--tone:${tones[m.id]}" aria-label="${treasures[m.id][0]}, ${finished(m.id)?'collected':'preview'} in 3D">${miniature(m.id)}${finished(m.id)?ico('check',16):''}<span>${treasures[m.id][0]}</span></button>`).join('')}</div>`
}
let stopTurning=()=>{};
function inspectObject(id,from){
 const m=byID(id);if(!m)return;
 const [name,hint]=treasures[id],collected=finished(id),inside=here==='play/'+id;
 const action=inside?'<button class="btn primary" data-act="close">Back to mission</button>':`<a class="btn primary" href="#play/${id}">${db.trials[id]?'Resume mission':collected?'Review mission':'Start mission'}</a>`;
 showSheet(name,`<section class="viewer" style="--tone:${tones[id]}">
 <div class="space-case">
 ${sparkles(41)}
 <div class="view-state">${collected?ico('check',17)+' Collected':cubeIcon+' Preview'}</div>
 <div class="plinth"></div>
 <div class="spin-area" tabindex="0" role="group" aria-label="${name} in 3D" aria-describedby="rotate-help">
 ${miniature(id)}<canvas width="460" height="460" aria-hidden="true"></canvas></div>
 <div class="dial">
  <button aria-label="Rotate left" title="Rotate left" data-turn="-1">⟲</button>
  <span id="rotate-help">Drag to rotate</span>
  <button aria-label="Rotate right" title="Rotate right" data-turn="1">⟳</button>
 </div></div>
 <div class="view-copy"><h3>${m.title}</h3><p>${hint}</p><div class="actions">${action}
 <button class="textbtn" data-act="progress">${from==='shelf'?'Back to collection':'View flight log'}</button></div></div></section>`);
 const viewer=document.querySelector('.viewer'),stage=viewer.querySelector('.spin-area'),canvas=stage.querySelector('canvas');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const sheet=document.querySelector('#sheet');
 let frame=0,last=0,stopped=false,drag=null,entry=0,target=0,speed=0,model,view,ctx,img;
 function stop(){
   stopped=true;cancelAnimationFrame(frame);sheet.removeEventListener('close',stop);
   stopTurning=()=>{};
 }
 stopTurning=stop;sheet.addEventListener('close',stop,{once:true});
 function draw(time){
  frame=0;
  if(stopped||!stage.isConnected||!sheet.open)return;
  if(!model){
   const n=Math.min(540,Math.max(350,Math.round(stage.clientWidth*1.7)));
   canvas.width=canvas.height=n;
   ctx=canvas.getContext('2d');
   if(!ctx){viewer.querySelector('.dial').hidden=true;return}
   model=Room3D.create(id,n);view=model.view.slice();
   img=new ImageData(n,n);
   if(!reduced.matches){entry=1;last=time}
  }
  const step=Math.min(2.5,Math.max(.2,(time-last)/16.67));last=time;
  if(reduced.matches){entry=speed=0}
  if(!drag){
   view[1]+=speed*step;speed*=Math.pow(.91,step);
   if(target){const diff=reduced.matches?target:target*(1-Math.pow(.76,step));view[1]+=diff;target-=diff}
   entry*=Math.pow(.9,step)
  }
  const pose=[view[0]+.12*entry,view[1]-entry*1.4,view[2]];
  img.data.set(model.render(pose,1-.18*entry));
  ctx.putImageData(img,0,0);
  stage.classList.add('ready');
  if(!drag&&(entry>.003||Math.abs(speed)>.0009||Math.abs(target)>.003))queue()
 }
 function queue(){if(!frame&&!stopped)frame=requestAnimationFrame(draw)}
 function steer(dx,dy){
  if(!view)return;
  view[1]+=dx;
  view[0]=Math.max(-1.52,Math.min(1.52,view[0]+dy));
  queue()
 }
 stage.addEventListener('pointerdown',e=>{
  if(!model||!e.isPrimary||e.button!==0)return;
  stage.setPointerCapture(e.pointerId);stage.classList.add('holding');
  view[1]-=1.4*entry;view[0]+=.12*entry;
  speed=target=entry=0;drag={x:e.clientX,y:e.clientY,at:e.timeStamp,id:e.pointerId}
 });
 stage.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const k=5.4/stage.clientWidth,dx=(e.clientX-drag.x)*k,dy=(e.clientY-drag.y)*k;
  speed=Math.max(-.12,Math.min(.12,dx*16/Math.max(8,e.timeStamp-drag.at)));
  steer(dx,dy);drag={x:e.clientX,y:e.clientY,at:e.timeStamp,id:e.pointerId}
 });
 function release(e){
  if(!drag||e.pointerId!==drag.id)return;
  if(e.timeStamp-drag.at>85||e.type==='pointercancel')speed=0;
  drag=null;stage.classList.remove('holding');queue()
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,release);
 stage.addEventListener('keydown',e=>{
  const moves={ArrowLeft:[-.31,0],ArrowRight:[.31,0],ArrowDown:[0,.24],ArrowUp:[0,-.24]};
  if(moves[e.key]||e.key==='Home'){
   e.preventDefault();entry=target=speed=0;
   if(e.key==='Home'&&model){view=model.view.slice();queue()}else if(moves[e.key])steer(...moves[e.key])
  }
 });
 viewer.querySelectorAll('[data-turn]').forEach(button=>button.addEventListener('click',()=>{
   target+=Number(button.dataset.turn)*Math.PI/4;speed=0;queue()
 }));
 queue()
}

// A small patch of stars moves in front of the sky, anchored to the
// astronaut's hand regardless of how the panorama is cropped.
window.addEventListener('DOMContentLoaded',()=>{
 let dispose=()=>{};
 function sky(){
  const scene=document.querySelector('.hero .scene');
  if(!scene)return;
  const canvas=scene.querySelector('canvas'),ctx=canvas.getContext('2d'),hero=scene.closest('.hero');
  const gem=hero.querySelector('.guidestar'),img=scene.querySelector('img');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let w,h,x,y,unit,frame=0,last=-1,visible=true,aim=[0,0],mouse=[0,0];
  const fit=()=>{
    w=scene.clientWidth;h=scene.clientHeight;
    const scale=Math.max(w/2172,h/724),pixel=Math.min(1.65,window.devicePixelRatio||1);
    const [px,py]=getComputedStyle(img).objectPosition.split(' ').map(t=>parseFloat(t)/100);
    x=(w-scale*2172)*px+scale*1093;
    y=(h-scale*724)*py+scale*130;
    unit=Math.min(w<730?68:106,Math.max(49,scale*145));
    const ox=scene.getBoundingClientRect().left-hero.getBoundingClientRect().left;
    gem.style.left=x+ox+'px';gem.style.top=y+'px';gem.style.width=unit+'px';
    gem.hidden=x<unit*.46||y<unit*.33||x>w-unit*.46;
    if(ctx){canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel);ctx.setTransform(pixel,0,0,pixel,0,0)}
    clear();start()
  };
  const stars=Array.from({length:82},(_,i)=>[i*.61803399%1,(i*.343+1/(i+2))%1,(i*.373)%1]);
  function twinkle(px,py,r,alpha,tone){
    ctx.globalAlpha=Math.max(0,Math.min(1,alpha));ctx.fillStyle=tone;
    ctx.beginPath();ctx.arc(px,py,r*.46,0,Math.PI*2);ctx.fill();
    if(r<1.2)return;
    ctx.beginPath();ctx.moveTo(px-r*.88,py);ctx.quadraticCurveTo(px,py,px,py-r*1.6);
    ctx.quadraticCurveTo(px,py,px+r*.88,py);ctx.quadraticCurveTo(px,py,px,py+r*1.6);
    ctx.quadraticCurveTo(px,py,px-r*.88,py);ctx.fill()
  }
  function paint(t){
    ctx.clearRect(0,0,w,h);
    mouse[0]+=(aim[0]-mouse[0])*.083;mouse[1]+=(aim[1]-mouse[1])*.083;
    const tau=Math.PI*2;
    for(let i=0;i<stars.length;i++){
     const [u,v,d]=stars[i],T=t*.00042+u*83;
     let a=(u*w+mouse[0]*40*d+Math.sin(T)*6+w)%w,b=(v*h+mouse[1]*29*d+Math.cos(T)*7+h)%h;
     const strength=(a<w*.41&&w>730?.24:.73)*(.64+.36*Math.sin(T*3));
     twinkle(a,b,d*d*2.7+.22,strength,i%3?'#fff5e5':'#8dfbff')
    }
    if(!gem.hidden){
     ctx.save();ctx.translate(x,y);ctx.rotate(-.46);
     const glow=ctx.createRadialGradient(0,0,0,0,0,unit*.96);
     glow.addColorStop(0,'#dbddff96');glow.addColorStop(.5,'#91c6ff3d');glow.addColorStop(1,'#7d55ff00');
     ctx.globalAlpha=.86;ctx.fillStyle=glow;ctx.fillRect(-unit,-unit,unit*2,unit*2);
     for(let i=0;i<28;i++){
      const f=(i*.618)%1,g=i%5/5,q=t*.00026*(1+g)+tau*f;
      const radius=unit*(.57+g*.57);
      twinkle(Math.cos(q)*radius,Math.sin(q)*radius*.56,1+2*g,.57+.38*Math.sin(q*2),i%2?'#ffcf87':'#cdfbff')
     }
     ctx.restore()
    }
    // One short meteor per cycle.
    const u=(t%9800)/1800;
    if(u<1&&!reduce.matches){
     const a=(.62-u*.29)*w,b=(.02+u*.37)*h;
     const grad=ctx.createLinearGradient(a,b,a+w*.095,b-h*.12);
     grad.addColorStop(0,'#fff');grad.addColorStop(1,'#9ce4ff00');
     ctx.globalAlpha=Math.sin(u*Math.PI)*.78;ctx.strokeStyle=grad;ctx.lineWidth=1.3;
     ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+w*.095,b-h*.12);ctx.stroke();
     twinkle(a,b,3,ctx.globalAlpha,'#fffbfc')
    }
    ctx.globalAlpha=1
  }
  function clear(){if(frame)cancelAnimationFrame(frame);frame=0}
  function tick(t){
   frame=0;
   if(!scene.isConnected||!visible||document.hidden||document.querySelector('dialog[open]'))return;
   if(last<0||t-last>=32){paint(t);last=t}
   if(!reduce.matches)frame=requestAnimationFrame(tick)
  }
  function start(){
   if(!ctx||!visible||document.hidden)return;
   if(reduce.matches){clear();paint(1210)}
   else if(!frame)frame=requestAnimationFrame(tick)
  }
  hero.addEventListener('pointermove',e=>{
    if(!reduce.matches&&e.pointerType!=='touch'){
     const b=hero.getBoundingClientRect();aim=[(e.clientX-b.left)/b.width-.5,(e.clientY-b.top)/b.height-.5]
    }
  });
  hero.addEventListener('pointerleave',()=>aim=[0,0]);
  const sizeWatch=new ResizeObserver(fit);sizeWatch.observe(scene);
  const watcher=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else clear()});
  watcher.observe(scene);
  const modals=[...document.querySelectorAll('dialog')];
  modals.forEach(d=>d.addEventListener('close',start));
  document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start);
  fit();
  dispose=()=>{
   clear();sizeWatch.disconnect();watcher.disconnect();
   modals.forEach(d=>d.removeEventListener('close',start));
   document.removeEventListener('visibilitychange',start);reduce.removeEventListener('change',start)
  }
 }
 // Route changes rebuild the hero. Observe only direct replacements, never card motion.
 new MutationObserver(()=>{dispose();dispose=()=>{};sky()}).observe(document.querySelector('#main'),{childList:true});
 sky()
});

// Turn the miniature toward the pointer. Animate for a short time only,
// then stop rendering and leave the canvas at rest.
window.addEventListener('DOMContentLoaded',()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let activeScene=null,queued=0,previous=0;
 function clear(){
   cancelAnimationFrame(queued);queued=0;
   if(activeScene){
    const {root,canvas}=activeScene;
    root.classList.remove('sculpted');canvas.remove();activeScene=null
   }
 }
 function roll(t){
   queued=0;
   const s=activeScene;
   if(!s)return;
   if(reduced.matches||!s.root.isConnected||document.hidden||document.querySelector('dialog[open]'))return clear();
   if(!s.obj){
     const n=s.canvas.width;
     s.obj=Room3D.create(s.id,n);s.buffer=new ImageData(n,n);previous=t;
     s.root.classList.add('sculpted')
   }
   const dt=Math.min(3,Math.max(.5,(t-previous)/16.667));previous=t;
   const ease=1-Math.pow(.837,dt);
   s.y+=(s.aimY-s.y)*ease;s.x+=(s.aimX-s.x)*ease;
   const [x,y,z]=s.obj.view,burst=Math.min(1,(t-s.reward)/950);
   const turn=burst<1?Math.PI*2*(.5-.5*Math.cos(Math.PI*burst)):0;
   const bounce=burst<1?Math.sin(burst*Math.PI):0;
   s.buffer.data.set(s.obj.render([x+s.x-.12*bounce,y+s.y+turn,z+.11*bounce],1+.045*bounce));
   s.ctx.putImageData(s.buffer,0,0);
   if(burst<1||Math.abs(s.aimY-s.y)+Math.abs(s.aimX-s.x)>.004)queued=requestAnimationFrame(roll)
 }
 function enter(root,id,preview=false){
  if(!root||!id||reduced.matches||!Room3D.views[id])return;
  if(activeScene?.root===root)return activeScene;
  clear();
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)return;
  canvas.width=canvas.height=preview?322:238;
  canvas.className='sculpt';canvas.setAttribute('aria-hidden','true');
  root.append(canvas);
  activeScene={canvas,ctx,root,id,x:.12,y:preview?-1.32:-.91,aimX:0,aimY:0,reward:-5000};
  queued=requestAnimationFrame(roll);return activeScene
 }
 const main=document.querySelector('#main');
 function newLesson(){
   clear();
   const btn=main.querySelector('.mini-btn,.prize');
   if(btn){
    const id=btn.dataset.id;
    const s=enter(btn,id);if(s&&btn.classList.contains('prize'))s.y=-2.5;
    const demo=btn.closest('.demobox')||btn;
    demo.addEventListener('pointermove',e=>{
     if(e.pointerType==='touch'||reduced.matches)return;
     const s=enter(btn,id);if(!s)return;
     const rect=demo.getBoundingClientRect();
     s.aimY=((e.clientX-rect.left)/rect.width-.5)*1.1;
     s.aimX=((e.clientY-rect.top)/rect.height-.5)*.48;
     if(!queued)queued=requestAnimationFrame(roll)
    });
    demo.addEventListener('pointerleave',()=>{
     if(activeScene?.root===btn){activeScene.aimX=activeScene.aimY=0;if(!queued)queued=requestAnimationFrame(roll)}
    })
   }
 }
 new MutationObserver(newLesson).observe(main,{childList:true});
 main.addEventListener('pointerover',e=>{
   const button=e.target.closest('.view-object');
   if(button&&e.pointerType!=='touch')enter(button.parentNode.querySelector('.aurora'),button.dataset.id,true)
 });
 main.addEventListener('pointerout',e=>{
   const button=e.target.closest('.view-object');
   if(button&&!button.contains(e.relatedTarget)&&activeScene?.root?.classList.contains('aurora'))clear()
 });
 main.addEventListener('click',e=>{
   const choice=e.target.closest('[data-lab]');
   if(!choice||reduced.matches)return;
   requestAnimationFrame(()=>{
    const target=main.querySelector('.mini-btn');
    if(!target||!main.querySelector('.advance:not([hidden])'))return;
    const s=enter(target,target.dataset.id);
    if(s){s.reward=performance.now();if(!queued)queued=requestAnimationFrame(roll)}
   })
 });
 reduced.addEventListener('change',()=>{if(reduced.matches)clear()});
 newLesson()
});
