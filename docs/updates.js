'use strict';
const snapshots=typeof hostedReview==='undefined';
const releaseDay=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const daysSince=d=>Math.max(0,Math.floor((Date.now()-Date.parse(d+'T12:00:00Z'))/86400000));
const reviewStatuses=['Verified','Updated','Under review','Contested','Archived'];
const orderedEntries=reviewData.entries.slice().sort((a,b)=>b.date.localeCompare(a.date));
const activeEntries=orderedEntries.filter(e=>e.status!=='Archived');
const related=id=>activeEntries.filter(e=>e.lessons.includes(id));
const isRead=e=>db.read?.[e.id]===e.reviewed;
const due=e=>!isRead(e)&&e.lessons.some(finished);
const backlog=()=>activeEntries.filter(due);
const optTag=(s)=>`<span class="badge level${reviewStatuses.indexOf(s)}">${esc(s)}</span>`;
const groupLabel=id=>['','Literacy','Judgment','Fluency'][byID(id).topic];
const latestStatus=id=>{
 const entries=related(id);
 return entries.find(e=>['Contested','Under review'].includes(e.status))?.status||entries[0]?.status||'Verified'
};
const stale=()=>daysSince(reviewData.checked)>14;
function statusHelp(){
 showSheet('What do the labels mean?',`<p>The lab tracks what a source establishes and what still needs testing. A product announcement describes the vendor’s rollout. Your account may behave differently.</p>
 <div class="legend">${reviewStatuses.map((s,i)=>`<div>${optTag(s)}<p>${[
 'The lesson’s central principle was checked against its references.',
 'A dated source added an example or changed how to apply the lesson.',
 'Something may have changed. The note gives a check to run before relying on it.',
 'Evidence differs across sources or setups. The disagreement is open.',
 'An older note is kept for context and left out of your refresher.'
 ][i]}</p></div>`).join('')}</div>
 <h3>Source coverage</h3><p>Last review · ${releaseDay(reviewData.checked)}</p>
 ${reviewData.coverage.map(([name,s])=>`<p>${esc(name)} · ${esc(s)}</p>`).join('')}
 <p class="fine">Core mission references reviewed Dec 11, 2026. Each release note has its own review date.</p>`)
}
let feedMode='all',topicMode='All',quizStep=0,quizAnswers=[];
const challengeBank=[
 ['An assistant remembered my favorite color. That proves my chat retrained it.',1,'The color could come from the current chat, a saved preference or retrieved history. A single reply can’t identify the mechanism.','memory'],
 ['Can an assistant check a current webpage for me?',2,'A search or browsing tool may be available. Check this chat’s tools, inspect the search activity and open the cited page.','tools'],
 ['A tool can run successfully even when my seat isn’t booked.',0,'The service could return a waitlist or a sold-out notice. The result matters more than the fact that a tool ran.','tools'],
 ['An answer with a citation must be supported by that citation.',1,'A real page can be quoted out of context. Find the exact passage and compare it with the claim.','proof'],
 ['Will a file I attach be available in a new chat?',2,'Access depends on the product, workspace, file location and settings. Try a harmless file in a fresh chat and check the exact detail.','context'],
 ['Changing a sampling setting can change a reply without retraining the model.',0,'The model can stay fixed while the system selects a different continuation. Some apps hide sampling controls.','predict']
];
function openQuiz(fresh=false){
 if(fresh){quizStep=0;quizAnswers=[]}
 const q=challengeBank[quizStep],v=quizAnswers[quizStep];
 if(!q){
  const missed=[...new Set(challengeBank.filter((a,i)=>a[1]!==quizAnswers[i]).map(a=>a[3]))];
  const score=challengeBank.filter((a,i)=>a[1]===quizAnswers[i]).length;
  db.quiz={score,missed,date:Date.now()};save();
  showSheet('Your claim check',`<p class="quiz-total">${score} / ${challengeBank.length}</p><p>${missed.length?'These missions cover the claims worth revisiting.':'You spotted the limits of every claim. Try verifying one in the app you use.'}</p>
  ${missed.map(id=>lessonRow(byID(id))).join('')}
  <div class="actions"><a class="btn primary" href="#check">Try model check</a><button data-act="quiz" class="textbtn">Play again</button></div>`);
  if(here.startsWith('updates')&&$('#quizRecord'))$('#quizRecord').textContent=quizRecord();return
 }
 const labels=['True','False','It depends'];
 showSheet('Check the claim',`<div class="eyebrow">Claim ${quizStep+1} of ${challengeBank.length}</div><h3 class="claim">${q[0]}</h3>
 <div class="choices">${labels.map((t,i)=>`<button class="answer ${v===undefined?'':i===q[1]?'yes':i===v?'no':''}" data-act="verdict" data-id="${i}" ${v!==undefined?'disabled':''}><span class="letter">${v!==undefined&&i===q[1]?ico('done',18):v===i?ico('close',18):'ABC'[i]}</span>${t}</button>`).join('')}</div>
 ${v===undefined?'':`<div class="explain" role="status"><b>${v===q[1]?'Exactly.':'Answer · '+labels[q[1]]+'.'}</b> ${q[2]}</div><div class="actions"><button data-act="quizNext" class="btn primary">${quizStep===5?'View results':'Next claim'}</button></div>`}`);
 if(v!==undefined)$('[data-act="quizNext"]').focus({preventScroll:true})
}
function quizRecord(){return db.quiz?'Last score · '+db.quiz.score+' of 6':'Six claims · about 2 min'}
function lessonRow(m){return `<a class="logrow" href="#play/${m.id}"><img alt="" src="art/${m.id}.webp"><b>${m.title}</b><span>${finished(m.id)?'Review':m.time+' min'}</span></a>`}
function catchUp(){
 const n=backlog().length;
 return n?`<a class="recap" href="#updates/for-you">${ico('spark',20)}<div><b>${n===1?'One update touches a mission you finished':n+' updates touch missions you finished'}</b><p>About ${n} min to catch up</p></div><strong>Review</strong></a>`:''
}
function reviewNote(e,expanded=false){
 const date=releaseDay(e.date);
 return `<details class="release" id="item-${esc(e.id)}" ${expanded?'open':''}>
 <summary><span class="strip"><span class="topicname">${esc(e.category)}</span> ${esc(e.product)} · ${date}</span>
 <span class="release-title">${esc(e.title)}</span>
 <span class="release-tags">${optTag(e.status)}${isRead(e)?'<span class="read">'+ico('done',16)+' Read</span>':due(e)?'<span class="due">For you</span>':''}</span>
 </summary><div class="releasebody"><p>${esc(e.change)}</p><p class="fine">${esc(e.scope)}</p>
 <div class="testhint"><b>Try it</b><p>${esc(e.test)}</p></div>
 <div class="readlinks">${e.lessons.map(id=>`<a href="#play/${id}">${ico('play',14)}${esc(byID(id).title)}</a>`).join('')}
 ${e.probe?`<a href="#check/${e.probe}">${ico('lab',16)}${esc(probes[e.probe].name)}</a>`:''}</div>
 <div class="creditline"><div><a href="${esc(e.url)}" target="_blank" rel="noreferrer">Official source</a><span>Reviewed ${releaseDay(e.reviewed)}</span></div>
 <button class="btn glass small" data-act="readNote" data-id="${esc(e.id)}">${isRead(e)?'Mark unread':'Mark as read'}</button></div></div>
 </details>`
}
function lessonUpdate(m){
 const items=related(m.id);
 return `<div class="lesson-update"><div class="reviewbar">${optTag(latestStatus(m.id))}<span>${groupLabel(m.id)} · ${items.length?'Related changes':'Core review · Dec 11, 2026'}</span><button class="textbtn" data-act="legend">Labels</button></div>
 ${items.length?items.map(e=>reviewNote(e)).join(''):'<p class="fine">No specific product changes are linked to this mission.</p>'}</div>`
}
function topicList(){
 const categories=[...new Set(activeEntries.map(e=>e.category))];
 return `<select id="topics" aria-label="Filter capability">${['All',...categories].map(t=>`<option value="${esc(t)}"${topicMode===t?' selected':''}>${t==='All'?'All capabilities':esc(t)}</option>`).join('')}</select>`
}
function stream(){
 let pick=feedMode==='mine'?backlog():feedMode==='history'?orderedEntries.filter(e=>e.status==='Archived'):activeEntries;
 if(topicMode!=='All')pick=pick.filter(e=>e.category===topicMode);
 return `<div class="feedtools"><div class="feedtabs">${[['all','Latest'],['mine','For you'+(backlog().length?' · '+backlog().length:'')],['history','Archive']].map(([id,name])=>`<button class="filter" data-act="showFeed" data-id="${id}" aria-pressed="${id===feedMode}">${name}</button>`).join('')}</div>${topicList()}</div>
 <div class="listhead" aria-live="polite">${feedMode==='mine'?'Unread changes linked to completed missions. About one minute per note.':feedMode==='history'?'Historical notes stay here after a change has been superseded.':'Open a note for the scope, source and a quick experiment.'}</div>
 <div class="release-list">${pick.map((e,i)=>reviewNote(e,i===0)).join('')||`<div class="emptylog">${topicMode!=='All'?'No matching notes in this view.':feedMode==='mine'?count()?'You’re caught up on your completed missions.':'Finish a mission to get a personalized refresher.':'There are no archived notes yet.'}</div>`}</div>`
}
function updates(mode){
 feedMode=mode==='for-you'?'mine':'all';topicMode='All';
 return `<section class="wrap subpage updates">
 <div class="eyebrow">${ico('spark',18)} Living curriculum</div><h1>What’s changed?</h1>
 <p class="lede">See what changed in AI apps, which lessons it affects and how to test the claim yourself.</p>
 <div class="reviewgrid"><div class="stream" id="stream">${stream()}</div>
 <aside class="side">
 <div class="quizbox"><div class="quizart">${ico('lens',36)}</div><h2>True, false or <br>it depends?</h2><p id="quizRecord">${quizRecord()}</p><button class="btn primary" data-act="quiz">Check the claims</button></div>
 <div class="sourcecard"><h3>${snapshots?'Curriculum snapshot':'Weekly review'}</h3>
 <p>Last source check · ${releaseDay(reviewData.checked)}</p>
 ${stale()||reviewData.coverage.some(([,s])=>s!=='checked')?'<p class="warn">Coverage is incomplete or older than two weeks. Check the official sources before relying on these notes.</p>':''}
 <p>Release notes describe product changes. Test your own setup in <a href="#check">Model check</a>.</p>
 <button class="textbtn" data-act="legend">How reviews work</button></div>
 <div class="sourcecard"><h3>Lesson status</h3>${missions.map(m=>`<a class="lookup" href="#play/${m.id}"><span>${m.title}</span>${optTag(latestStatus(m.id))}</a>`).join('')}</div>
 </aside></div></section>`
}
function handleUpdates(act,id,b){
 if(act==='legend'){statusHelp();return true}
 if(act==='quiz'){openQuiz(true);return true}
 if(act==='verdict'){quizAnswers[quizStep]=+id;chime(+id===challengeBank[quizStep][1]?'good':'try');openQuiz();return true}
 if(act==='quizNext'){quizStep++;openQuiz();return true}
 if(act==='showFeed'){
  feedMode=id;topicMode='All';
  history.replaceState(null,'',id==='mine'?'#updates/for-you':'#updates');here=location.hash.slice(1);
  $('#stream').innerHTML=stream();return true
 }
 if(act==='readNote'){
  const e=orderedEntries.find(r=>r.id===id);if(!e)return true;
  db.read??={};
  if(isRead(e))delete db.read[e.id];else db.read[e.id]=e.reviewed;
  save();header();chime('good');toast(isRead(e)?'Update marked as read':'Marked unread');
  if(feedMode==='mine'&&$('#stream'))$('#stream').innerHTML=stream();
  else {
   b.closest('details').outerHTML=reviewNote(e,true);
   const n=backlog().length,filterBtn=$('[data-act="showFeed"][data-id="mine"]');
   if(filterBtn)filterBtn.textContent='For you'+(n?' · '+n:'');
   document.getElementById('item-'+e.id)?.querySelector('button')?.focus({preventScroll:true})
  }return true
 }
 return false
}
document.addEventListener('change',e=>{if(e.target.id==='topics'){topicMode=e.target.value;$('#stream').innerHTML=stream();$('#topics').focus({preventScroll:true})}});
