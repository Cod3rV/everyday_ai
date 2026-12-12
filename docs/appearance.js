'use strict';
// Set the saved palette before the first paint. Dark mode is the default.
(() => {
  const root=document.documentElement;
  const preference='ai-learning-room.appearance';
  // Copy recognized progress once when a previous edition ran at this same origin.
  // Another app may still use its storage. Leave the old values intact.
  try {
    const stateKey='ai-learning-room.learn.v1', migrated='ai-learning-room.migrated';
    if(!localStorage.getItem(migrated)){
      const old=localStorage.getItem('ai-practice-room.learn.v1') || (!localStorage.getItem('ai-practice-room.migrated') && localStorage.getItem('orbit.learn.v1'));
      const state=old && JSON.parse(old);
      const compatible=state && ['done','marks','runs'].every(k=>Array.isArray(state[k]))
        && state.trials && typeof state.trials==='object' && typeof state.sound==='boolean';
      if(compatible && !localStorage.getItem(stateKey)) localStorage.setItem(stateKey,old);
      const theme=localStorage.getItem('ai-practice-room.appearance') || (!localStorage.getItem('ai-practice-room.migrated') && localStorage.getItem('orbit.appearance'));
      if((compatible || !old) && !localStorage.getItem(preference) && (theme==='dark' || theme==='light'))
        localStorage.setItem(preference,theme);
      if(old || theme) localStorage.setItem(migrated,'1');
    }
  } catch {}

  const meta=document.querySelector('meta[name="theme-color"]');
  function apply(light) {
    root.dataset.theme=light?'light':'dark';
    if(meta) meta.content=light?'#f5f5fc':'#090a14';
    for(const button of document.querySelectorAll('[data-palette]')) {
      button.setAttribute('aria-checked',String(light));
      button.title=light?'Switch to dark mode':'Switch to light mode';
    }
  }
  function read() {
    try { return localStorage.getItem(preference)==='light' } catch { return false }
  }
  apply(read());
  window.addEventListener('storage',event=>{ if(event.key===preference || !event.key) apply(read()) });
  window.addEventListener('pageshow',event=>{ if(event.persisted) apply(read()) });
  window.addEventListener('DOMContentLoaded',()=>{
    const slot=document.querySelector('[data-theme-slot]');
    if(slot)slot.innerHTML=paletteSwitch();
  });
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-palette]')) return;
    const light=root.dataset.theme!=='light';
    apply(light);
    try{ localStorage.setItem(preference,root.dataset.theme) }catch{}
  });
})();
function paletteSwitch() {
  const light=document.documentElement.dataset.theme==='light';
  return '<button type="button" class="palette" data-palette role="switch" aria-checked="'+light+'" aria-label="Light mode" title="Switch to '+(light?'dark':'light')+' mode">'+
   '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.25"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>'+
   '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z"/><path d="M17 3v5m-2.5-2.5h5"/></svg></button>';
}
// Small shifts respond to the pointer only on fine pointing devices. No autoplaying camera moves.
window.addEventListener('DOMContentLoaded',()=>{
  const motion=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let active=null,queued=0,position;
  function clear(){
    cancelAnimationFrame(queued);queued=0;
    if(active) {
      active.classList.remove('lit');
      for (const variable of ['--pitch','--roll','--x','--y']) active.style.removeProperty(variable);
      active=null;
    }
  }
  function adjust(){
    queued=0;
    if (!active || !motion.matches) return clear();
    const rect=active.getBoundingClientRect(),style=active.style;
    const clamp=v=>Math.min(1,Math.max(0,v));
    const x=clamp((position.clientX-rect.left)/rect.width),y=clamp((position.clientY-rect.top)/rect.height);
    style.setProperty('--pitch', ((.5-y)*4).toFixed(2)+'deg');
    style.setProperty('--roll', ((x-.5)*5).toFixed(2)+'deg');
    style.setProperty('--x', (x*100).toFixed(1)+'%');
    style.setProperty('--y', (y*100).toFixed(1)+'%');
    active.classList.add('lit');
  }
  document.addEventListener('pointermove',event=>{
    if(!motion.matches || event.pointerType==='touch')return;
    const item=event.target.closest('.mission,.probe,.pass-card,.quizbox');
    if (item!==active) { clear(); active=item }
    if (!item) return;
    position=event;
    if(!queued)queued=requestAnimationFrame(adjust);
  },{passive:true});
  document.addEventListener('pointerout',e=>{if(active && !active.contains(e.relatedTarget))clear()});
  window.addEventListener('blur',clear);
  window.addEventListener('hashchange',clear);
  motion.addEventListener?.('change',clear);
});
