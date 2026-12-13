'use strict';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ext=(txt,href)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${txt}</a>`;
const cite=k=>ext(refs[k][0],refs[k][1]);
const key='ai-learning-room.learn.v1';
let playFromStart=null;
let db={done:[],marks:[],sound:false,runs:[],trials:{},last:''},notice,audio,filter=0,here='',returnTo='explore',returnY=0;
try{Object.assign(db,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
const finished=id=>db.done.includes(id);
const starred=id=>db.marks.includes(id);
const count=()=>missions.filter(m=>finished(m.id)).length;
const nextID=()=>missions.find(m=>!finished(m.id))?.id||'predict';
// Each lesson saves only its own progress. Merge a newer snapshot before writing
// so work in another tab survives even if its storage event is still queued.
let roomRevision=JSON.stringify(db);
function reconcileProgress(prior,current,incoming){
 const merged={...incoming};
 for(const name of new Set([...Object.keys(prior),...Object.keys(current)])){
  const a=prior[name],b=current[name];
  if(JSON.stringify(a)===JSON.stringify(b))continue;
  if(['trials','projects','read'].includes(name)){
   const target={...(incoming[name]||{})};
   for(const id of new Set([...Object.keys(a||{}),...Object.keys(b||{})])){
    if(JSON.stringify(a?.[id])===JSON.stringify(b?.[id]))continue;
    if(b?.[id]===undefined)delete target[id];else target[id]=b[id]
   }
   merged[name]=target
  }else if(['marks','done'].includes(name)){
   const removed=(a||[]).filter(id=>!b.includes(id));
   const added=b.filter(id=>!(a||[]).includes(id));
   merged[name]=[...new Set([...(incoming[name]||[]).filter(id=>!removed.includes(id)),...added])]
  }else merged[name]=b
 }
 return merged
}
function save(){
 try{
  const remote=localStorage.getItem(key);
  if(remote&&remote!==roomRevision)db=reconcileProgress(JSON.parse(roomRevision),db,JSON.parse(remote));
  const value=JSON.stringify(db);
  localStorage.setItem(key,value);roomRevision=value
 }catch{toast('Storage unavailable. Changes will only last for this visit.')}
}
window.addEventListener('storage',event=>{
 if(event.key!==key)return;
 try{
  const value=localStorage.getItem(key);
  if(value===roomRevision)return;
  db=value?JSON.parse(value):{done:[],marks:[],sound:false,runs:[],trials:{},last:''};
  roomRevision=JSON.stringify(db);
  // Never replace a learner's open task or a partially filled form.
  if(here==='explore'&&!$('#sheet')?.open&&!$('#curtain')?.open){
   const focus=document.activeElement;
   if(!focus||focus===document.body||focus===document.querySelector('#main')){
    header();$('#main').innerHTML=explore()
   }
  }
 }catch{}
});
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(notice);notice=setTimeout(()=>t.classList.remove('on'),2600)}
function chime(type='tap'){
 if(!db.sound)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();
 const score={tap:[523],good:[523,784],win:[392,523,659,784,1046],open:[392,587,784],try:[370,330]};
 score[type].forEach((freq,i)=>{const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime+i*.093;osc.frequency.value=freq;osc.type='sine';
 amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.055,t+.015);amp.gain.exponentialRampToValueAtTime(.0001,t+.55);
 osc.connect(amp);amp.connect(audio.destination);osc.start(t);osc.stop(t+.6)})}catch{}
}
async function copy(txt,btn){
 let ok=false;
 try{await navigator.clipboard.writeText(txt);ok=true}catch{
 const e=document.createElement('textarea');e.style='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';e.value=txt;
 ($('#sheet').open?$('#sheet'):document.body).append(e);e.select();try{ok=document.execCommand('copy')}catch{}e.remove();btn?.focus()}
 if(ok){chime('good');toast('Copied to clipboard');if(btn){const old=btn.innerHTML;btn.innerHTML=ico('done',18)+'Copied';setTimeout(()=>{btn.innerHTML=old},1500)}}
 else {showSheet('Copy this text',`<textarea id="manualCopy" readonly rows="6">${esc(txt)}</textarea><p>Select the text and use your device’s Copy command.</p>`);$('#manualCopy').select()}
}
function jump(to){if(location.hash==='#'+to)render();else location.hash=to}
function soundButton(){return `<button id="sound" data-act="sound" class="iconbtn" title="Turn sound ${db.sound?'off':'on'}" aria-label="Sound effects" aria-pressed="${db.sound}">${ico(db.sound?'sound':'mute',21)}</button>`}
const brand=`<a class="brand" href="#explore" aria-label="AI Learning Room home"><img alt="" src="art/brand.webp" width="52" height="52"><span class="brand-name">AI Learning Room</span></a>`;
function header(){
 if(here.startsWith('play/')){$('#mast').innerHTML='';return}
 const label=here.split('/')[0],nav=[['explore','Explore'],['updates','Updates'],['check','Model check'],['saved','Saved']];
 $('#mast').innerHTML=`<div class="wrap top">${brand}
 <nav aria-label="Main">${nav.map(([id,name])=>`<a href="#${id}" ${label===id?'aria-current="page"':''}>${name}${id==='updates'&&backlog().length?'<span class="tinycount">'+backlog().length+'</span>':''}${id==='saved'&&db.marks.length?`<span class="tinycount">${db.marks.length}</span>`:''}</a>`).join('')}</nav>
 <div class="topend">${paletteSwitch()}${soundButton()}<button class="track" data-act="progress" aria-label="My progress, ${count()} of 9 missions complete"><span class="ring" style="--p:${count()*40}deg"></span><strong>${count()}<span> / 9</span></strong><span class="tracktext">missions</span></button></div></div>`;
}
function footer(){
 $('#foot').innerHTML=`<div class="wrap footinner"><a class="textbtn" href="start.html">Video & guide</a><button class="textbtn" data-act="about">About & sources</button></div>`
}
function bookmark(id){
 const sel=starred(id);
 return `<button data-act="bookmark" data-id="${id}" aria-label="Save ${esc(byID(id).title)}" aria-pressed="${sel}" class="bookmark iconbtn" title="${sel?'Remove from saved':'Save mission'}">${ico('mark',19)}</button>`
}
function card(m){
 const {id}=m,inProgress=db.trials[id]!==undefined;
 return `<article class="mission" data-module="${id}" style="--tone:${tones[id]}">
 <a href="#play/${id}" aria-label="${inProgress?'Resume ':finished(id)?'Review ':''}${m.title}${m.title.endsWith('?')?'':'.'} ${m.teaser} ${m.time} minutes">
 <div class="cover"><img class="painting" alt="" src="art/${id}.webp" width="552" height="309" ${missions.indexOf(m)>2?'loading="lazy"':''}>
 <div class="aurora">${sparkles(17)}${miniature(id)}</div>
 ${finished(id)||inProgress?`<span class="status">${ico(inProgress?'play':'check',16)}${inProgress?'In progress':'Complete'}</span>`:''}</div>
 <div class="cardtext"><h3>${m.title}</h3><p>${m.teaser}</p></div></a>${bookmark(id)}
 <button class="view-object" data-act="inspect" data-id="${id}" aria-label="View ${esc(m.title)} in 3D" title="View in 3D">${cubeIcon}3D</button></article>`
}
function filters(){return topics.map((t,i)=>`<button class="filter" data-act="filter" data-id="${i}" aria-pressed="${filter===i}"><span>${t}</span><span class="shorttopic">${['All','Concepts','Checks','Daily tasks'][i]}</span></button>`).join('')}
const visibleMissions=()=>missions.filter(m=>!filter||m.topic===filter);
function missionCards(){return visibleMissions().map(card).join('')}
function surpriseMission(){
 const visible=visibleMissions(),todo=visible.filter(m=>!finished(m.id)),pool=todo.length?todo:visible;
 return pool[Math.floor(Math.random()*pool.length)].id
}
function heroMission(){
 const pool=visibleMissions();
 const last=pool.find(m=>m.id===db.last&&db.trials[m.id])||pool.find(m=>db.trials[m.id]);
 const chosen=last||pool.find(m=>!finished(m.id))||pool[0];
 const label=last?'Resume mission':finished(chosen.id)?'Play again':pool.some(m=>finished(m.id))?'Next mission':'Start first mission';
 return `<a class="btn primary" href="#play/${chosen.id}" data-hero="${chosen.id}">${ico('play',20)}${label}</a>`
}
function explore(){
 return `<section class="hero">
 <div class="sky"><div class="scene"><img src="art/astronaut.webp" width="2172" height="724" fetchpriority="high" alt=""><div class="glint"></div><canvas class="meteor" aria-hidden="true"></canvas></div>
 <div class="stars">${Array.from({length:37},(_,i)=>`<i style="left:${(i*43.57)%99}%;top:${(i*37+11)%92}%;animation-delay:-${(i*.43)%4}s"></i>`).join('')}</div></div>
 <button class="guidestar" data-act="progress" aria-label="Open your 3D keepsake collection" title="Your 3D keepsakes"><img src="art/brand.webp" width="110" height="110" alt=""></button>
 <div class="halo" aria-hidden="true"><b></b><i></i></div>
 <div class="wrap herocontent">
 <h1>AI, made <em>playable.</em></h1>
 <p>Train a tiny model, spot a hallucination, and test what AI can actually do in nine short missions.</p>
 <div class="actions">${heroMission()}<button class="btn glass" data-replay>${ico('time',19)}Replay intro</button></div>
 </div>
 <button class="showcase" data-act="progress"><span class="stacked">${['predict','proof','tools'].map(k=>miniature(k)).join('')}</span><span>3D keepsakes</span>${ico('spark',16)}</button>
 </section>
 <section class="wrap library" aria-labelledby="libraryhead">
 ${catchUp()}
 <div class="libhead"><h2 id="libraryhead">Mission library</h2><button class="textbtn surprise" data-act="random">${ico('dice',18)}Surprise me</button><div class="filters" role="group" aria-label="Filter missions">${filters()}</div></div>
 <div id="cards" class="grid">${missionCards()}</div></section>
 <aside class="wrap invite"><div class="signal">${ico('lab',28)}</div><div><h2>Has your AI changed?</h2><p>Try the same test across apps or revisit it after an update.</p></div><a class="btn glass" href="#check">Open model check</a></aside>`
}
function saved(){
 const list=db.marks.map(byID).filter(Boolean);
 return `<section class="wrap subpage"><div class="eyebrow">${ico('mark',18)}Your collection</div><h1>Saved missions</h1>
 <p class="lede">Keep experiments and useful prompts close at hand on this device.</p>
 ${list.length?`<div class="grid">${list.map(card).join('')}</div>`:`<div class="empty">${ico('mark',36)}<h2>Nothing saved yet</h2><p>Use the bookmark on any mission to keep it here.</p><a class="btn primary" href="#explore">Explore missions</a></div>`}</section>`
}
function showSheet(title,html){
 stopTurning();
 const d=$('#sheet');d.innerHTML=`<div class="sheethead"><h2 id="sheetTitle">${title}</h2><button data-act="close" class="iconbtn" aria-label="Close dialog">${ico('close',23)}</button></div><div class="sheetbody">${html}</div>`;
 if(!d.open)d.showModal();d.scrollTop=0;
 d.querySelector('[data-act="close"]').focus({preventScroll:true})
}
function constellation(){
 const pos=[[23,60],[87,26],[136,55],[183,32],[216,63],[286,68],[327,26],[392,54],[441,21]];
 return `<svg class="constellation" viewBox="0 0 464 94" aria-hidden="true">
 <polyline fill="none" stroke="#998aba55" stroke-width="1.5" stroke-dasharray="5 4" points="${pos.map(p=>p.join(',')).join(' ')}"/>
 ${missions.map((m,i)=>{
 const [x,y]=pos[i],done=finished(m.id);
 return `<g transform="translate(${x} ${y})" fill="${done?tones[m.id]:'#8d8da9'}">
 <circle r="${done?17:7}" opacity=".12"/>
 ${done?'<path d="M0-13Q1-1 13 0 1 1 0 13 -1 1-13 0-1-1 0-13" style="filter:drop-shadow(0 0 5px currentColor)"/>':'<circle r="3"/>'}</g>`
 }).join('')}</svg>`
}
function progress(){
 showSheet('Your flight log',`<div class="progressintro"><div class="ring big" style="--p:${count()*40}deg"><b>${count()}/9</b></div><div><h3>${count()===9?'All missions complete':count()===0?'Ready for takeoff':count()+' complete'}</h3><p>Progress saves in this browser.</p></div></div>${shelf()}${catchUp()}
 ${finished("predict")?'<a class="logrow" href="#workshop"><img src="art/predict.webp" alt=""><b>Word engine</b><span>Bonus lab</span></a>':""}
 ${missions.map(m=>`<a class="logrow" href="#play/${m.id}"><img src="art/${m.id}.webp" alt=""><b>${m.title}</b><span>${db.trials[m.id]?'Resume':finished(m.id)?ico('check',21)+' Done':'Start'}</span></a>`).join('')}`)
}
function about(){
 showSheet('About AI Learning Room',`<p>AI Learning Room explores language models and the apps built around them. Other kinds of AI work differently.</p><h3>How the missions work</h3><p>The prediction game computes word probabilities from sample counts. The Word engine learns pairs of words from the text you provide. The meaning map calculates distances between hand-placed points. The color lesson compares input with a training step on two adjustable numbers. Other activities use fictional records, simple calculations and written replies. No chatbot is generating these responses.</p>
 <h3>Collect the keepsakes</h3><p>Each mission has a 3D miniature. Select 3D to turn it around. Complete the mission to add it to your flight log. Select the mission counter to browse all nine.</p><h3>What can change</h3><p>Read <a class="inline-link" href="#updates">Updates</a> for product changes and the lessons they affect. The latest source check is dated ${releaseDay(reviewData.checked)}. Run a test in Model check to see how your own setup behaves.</p>
 <h3>Your data</h3><p>This browser stores your theme, progress, bookmarks and test logs on this device. Clearing site data removes them. Prompts you copy to other services follow those services’ policies.</p>
 <h3>Reading list</h3><div class="sources">${Object.keys(refs).map(cite).join('')}</div>
 <button class="textbtn muted" data-act="reset">Clear my local data</button>`)
}
function render(){
 const raw=location.hash.slice(1),last=here;
 if(raw==='main'){ $('#main').focus();return}
 here=/^(explore|saved|workshop|updates(\/(for-you|missions|archive))?|check(\/(search|past|file))?)$/.test(raw)||(/^play\/[a-z]+$/.test(raw)&&byID(raw.slice(5)))?raw:'explore';
 if($('#sheet').open)$('#sheet').close();
 if(last==='workshop'&&here!=='workshop')engine=null;
 const lab=here.startsWith('play/');
 if(lab&&!last.startsWith('play/')){returnTo=last||'explore';returnY=window.scrollY}
 document.body.classList.toggle('playing',lab);
 header();footer();
 if(lab){startLab(here.slice(5));chime('open')}
 else{
  const pageTitle=here.startsWith('updates')?(here==='updates/archive'?'Update archive':'Recent updates'):
   here==='workshop'?'Word engine':here.startsWith('check')?'Model check':here==='saved'?'Saved missions':'';
  document.title=pageTitle?pageTitle+' · AI Learning Room':'AI Learning Room · AI, made playable.';
  $('#main').innerHTML=here.startsWith('updates')?updates(here.split('/')[1]):here==='workshop'?workshop():here==='saved'?saved():here.startsWith('check')?checks(here.split('/')[1]):explore();
 }
 $('#main').focus({preventScroll:true});window.scrollTo(0,last.startsWith('play/')&&here===returnTo?returnY:0)
}
function toggleMark(id){
 db.marks=starred(id)?db.marks.filter(k=>k!==id):[id,...db.marks];save();chime('tap');
 if(here==='saved'){$('#main').innerHTML=saved()}
 else $$('.bookmark').filter(e=>e.dataset.id===id).forEach(e=>{let focus=document.activeElement===e;e.outerHTML=bookmark(id);if(focus)$(`[data-act=bookmark][data-id="${id}"]`)?.focus({preventScroll:true})});
 header();toast(starred(id)?'Mission saved':'Removed from saved')
}
document.addEventListener('click',e=>{
 let a=e.target.closest('a');
 if(a?.hasAttribute('data-all-missions'))filter=0;
 if(a?.dataset.hero&&finished(a.dataset.hero)&&!db.trials[a.dataset.hero])playFromStart=a.dataset.hero;
 if(a&&a.getAttribute('href')?.startsWith('#')){if($('#sheet').open)$('#sheet').close();if(a.hash===location.hash&&a.hash!=='#main'){e.preventDefault();render()}return}
 const b=e.target.closest('[data-act]');
 if(!b){if(e.target===$('#sheet')&&e.clientX!==0){let r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}return}
 const {act,id}=b.dataset;
 if(handleUpdates(act,id,b))return;
 switch(act){
  case 'sound':db.sound=!db.sound;save();b.outerHTML=soundButton();$('#sound')?.focus({preventScroll:true});chime('open');toast(db.sound?'Sound on':'Sound off');break;
  case 'inspect':inspectObject(id,b.dataset.origin);break;
  case 'progress':progress();break;
  case 'about':about();break;
  case 'close':$('#sheet').close();break;
  case 'reset':showSheet('Clear your data?',`<p>This will remove all progress, saved missions and test results from this browser.</p><div class="actions"><button class="btn glass" data-act="close">Cancel</button><button class="btn danger" data-act="erase">Clear all data</button></div>`);break;
  case 'erase':try{localStorage.setItem('ai-learning-room.migrated','1');localStorage.removeItem(key);localStorage.removeItem('ai-learning-room.appearance');sessionStorage.removeItem('ai-learning-room.intro.v1')}catch{}location.reload();break;
  case 'random':{const dest=surpriseMission();if(finished(dest)&&!db.trials[dest])playFromStart=dest;jump('play/'+dest);break}
  case 'bookmark':toggleMark(id);break;
  case 'filter':filter=+id;$$('.filter').forEach((e,i)=>e.setAttribute('aria-pressed',i===filter));$('#cards').innerHTML=missionCards();$('[data-hero]').outerHTML=heroMission();chime();break;
  default:if(here==='workshop')engineAction(act,id,b);else if(here.startsWith('play/'))labAction(act,id,b);else if(here.startsWith('check'))checkAction(act,id,b);
 }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').open&&here.startsWith('play/'))jump(returnTo)});
history.scrollRestoration='manual';
window.addEventListener('hashchange',render);
window.addEventListener('DOMContentLoaded',render);
