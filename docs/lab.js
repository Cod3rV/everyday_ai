'use strict';
// Each scene describes one task. The shell owns navigation, persistence and feedback.
let active,trial,challenge;
const rooms={
 predict:[predictScene,predictAct], dinner:[dinnerScene,dinnerAct],
 context:[discoverScene,discoverAct], map:[discoverScene,discoverAct],
 proof:[evidenceScene,evidenceAct], tools:[evidenceScene,evidenceAct], memory:[evidenceScene,evidenceAct],
 email:[tasksScene,tasksAct], plan:[tasksScene,tasksAct]
};
const fresh=()=>({step:0,memo:{},n:[3,6,1],temp:1,draws:[],sampled:false});
function restoreTrial(saved,id){
 const t=fresh();
 if(!saved)return t;
 if([0,1,2].includes(saved.step))t.step=saved.step;
 if(saved.memo&&typeof saved.memo==='object')t.memo={...saved.memo};
 if(id==='predict'){
  if(t.step>0&&Array.isArray(saved.n)&&saved.n.length===3&&saved.n.every(n=>Number.isInteger(n)&&n>0&&n<=1000))t.n=saved.n.slice();
  // Older trials could reach sampling without ever making gold the leader.
  // Keep the counts and resume at the unfinished task.
  if(t.step===2&&!goldLeads(t))t.step=1;
  if(t.step===2){
   if(saved.temp>=.3&&saved.temp<=2)t.temp=+saved.temp;
   if(Array.isArray(saved.draws)&&saved.draws.length===30&&saved.draws.every(x=>[0,1,2].includes(x)))t.draws=saved.draws.slice();
   t.previousGold=Number.isInteger(saved.previousGold)?saved.previousGold:null;
   t.sampled=!!(t.draws.length||saved.sampled);
  }
  if(!saved.memo&&t.step===0&&[0,1,2].includes(saved.choice))t.memo.pick=saved.choice;
 }
 if(!saved.memo&&id==='map'&&t.step>=1&&Array.isArray(saved.pos)&&saved.pos.length===2&&saved.pos.every(v=>Number.isInteger(v)&&v>=0&&v<=100)){
  [t.memo.energy,t.memo.group]=saved.pos
 }
 if(!saved.memo&&id==='context'&&t.step===2&&[1,2,3,4].includes(saved.window))t.memo.msgCount=saved.window;
 if(!saved.memo&&id==='dinner'&&(t.step>0||saved.choice===1))t.memo.phrase='using only';
 return t
}
function startLab(id,restart=false){
 if(playFromStart===id){restart=true;playFromStart=null}
 active=byID(id);
 trial=restart?fresh():restoreTrial(db.trials[id],id);
 if(finished(id)&&!db.trials[id]&&!restart)trial.step=3;
 if(restart)record();
 viewLab()
}
function record(){db.last=active.id;db.trials[active.id]=trial;save()}
function describe(m,t){return rooms[m.id][0](t,m.id)}
function actOnScene(m,t,action,value){rooms[m.id][1](t,m.id,action,value)}
function taskContents(c,s){
 return `<h1 id="question" tabindex="-1">${esc(c.title)}</h1>
  ${c.context?`<p class="situation">${esc(c.context)}</p>`:''}
  <div class="task-body">${c.html}</div>
  <div class="consequence${c.retry?' retry':''}" role="status" aria-atomic="true">${c.feedback||''}</div>
  <div class="task-nav">${s?'<button data-act="back" class="textbtn muted">Back</button>':''}
   <button data-act="continue" class="btn primary advance"${c.ready?'':' hidden'}>${s===2?'Finish mission':esc(c.next||'Continue')}</button></div>`
}
function viewLab(){
 const m=active,s=trial.step,end=s===3;
 if(!end)challenge=describe(m,trial);
 document.title=m.title+' · AI Learning Room';
 $('#main').innerHTML=`<div class="labpage learning" style="--tone:${tones[m.id]}">
 <div class="bridge"><div class="bridgein">
  <button data-act="leave" class="exit textbtn" aria-label="Exit mission">${ico('close',20)}<span>Exit mission</span></button>
  <div class="labicons">${paletteSwitch()}${soundButton()}${bookmark(m.id)}</div>
 </div></div>
 <div class="labwrap">
 ${end?summary(m):`<section class="demobox lesson" aria-labelledby="question">
  <div class="task-rail">
   <button class="mini-btn" data-act="inspect" data-id="${m.id}" aria-label="View ${esc(m.title)} in 3D">${miniature(m.id)}<i>${cubeIcon}3D</i></button>
   <span class="task-name">${esc(m.title)}</span>
   <div class="task-progress"><span>Step ${s+1} of 3</span><div class="trackmarks" aria-hidden="true">${[0,1,2].map(i=>`<i${i<=s?' class="lit"':''}></i>`).join('')}</div></div>
  </div>
  <div id="workspace">${taskContents(challenge,s)}</div>
 </section>`}
 </div></div>`
}
// Patch the existing elements so held range controls, selections, focus and
// open disclosures survive live updates. All HTML comes from the scene renderers.
function syncNode(a,b){
 if(a.nodeName!==b.nodeName||a.namespaceURI!==b.namespaceURI){a.replaceWith(b.cloneNode(true));return}
 if(a.nodeType!==1){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return}
 for(const k of a.getAttributeNames()){
  if(k==='open'&&a.tagName==='DETAILS')continue;
  if(!b.hasAttribute(k))a.removeAttribute(k)
 }
 for(const {name,value} of Array.from(b.attributes)){
  if(a.getAttribute(name)!==value)a.setAttribute(name,value)
 }
 for(let i=0;i<b.childNodes.length;i++){
  if(!a.childNodes[i])a.appendChild(b.childNodes[i].cloneNode(true));
  else syncNode(a.childNodes[i],b.childNodes[i])
 }
 while(a.childNodes.length>b.childNodes.length)a.lastChild.remove();
 if(a.tagName==='INPUT'){
  if(a.type==='radio'||a.type==='checkbox')a.checked=b.checked;
  else if(a.value!==b.value)a.value=b.value
 }
 if(a.tagName==='SELECT'&&a.value!==b.value)a.value=b.value
}
function interact(control){
 const id=active.id,action=control.dataset.lab,isButton=control.tagName==='BUTTON';
 const value=isButton?control.dataset.value||'':control.value;
 const wasReady=challenge.ready,focused=control===document.activeElement;
 actOnScene(active,trial,action,value);
 challenge=describe(active,trial);
 const root=$('#workspace'),next=root.cloneNode(false);
 next.innerHTML=taskContents(challenge,trial.step);
 syncNode(root,next);
 if(focused&&(!control.isConnected||control.disabled||control.dataset.lab!==action||
   (isButton&&(control.dataset.value||'')!==value))){
  const alt=$$('#workspace [data-lab]:enabled').find(el=>el.dataset.lab===action&&(el.dataset.value||'')===value);
  (alt||$('#workspace .advance:not([hidden])')||$('#workspace [data-lab]:enabled')||$('#question'))?.focus({preventScroll:true})
 }
 record();
 if(!wasReady&&challenge.ready)chime('good');
 else if(isButton)chime(challenge.retry?'try':'tap')
}
for(const type of ['click','input','change'])document.addEventListener(type,e=>{
 if(!here.startsWith('play/')||trial?.step>=3)return;
 const control=e.target.closest('#workspace [data-lab]');
 if(!control||control.disabled)return;
 const trigger=control.tagName==='BUTTON'?'click':control.type==='range'?'input':'change';
 if(trigger===type)interact(control)
});
function nextPage(){viewLab();$('#question')?.focus({preventScroll:true});window.scrollTo(0,0)}
function labAction(act,id,btn){
 const t=trial,m=active;
 if(act==='leave'){jump(returnTo);return}
 if(act==='restart'){startLab(m.id,true);$('#question')?.focus({preventScroll:true});window.scrollTo(0,0);chime('open');return}
 if(act==='copyTemplate'){copy($('#template').value,btn);return}
 if(act==='copyBuilt'){copy($('#myPrompt').textContent,btn);return}
 if(t.step===3){if(act==='apply')answerPractice(m.id,+id);return}
 if(act==='back'&&t.step){
  t.step--;
  if(m.id==='predict'){
   t.draws=[];t.temp=1;t.previousGold=null;t.sampled=false;
   if(t.step===0)t.n=[3,6,1]
  }
  record();nextPage();return
 }
 if(act!=='continue'||!describe(m,t).ready)return;
 t.step++;
 if(t.step===3){
  if(!finished(m.id))db.done.push(m.id);
  if(m.topic===3){db.projects??={};db.projects[m.id]={...t.memo}}
  delete db.trials[m.id];db.last=Object.keys(db.trials).at(-1)||'';save();chime('win')
 } else {record();chime('tap')}
 nextPage()
}
function nextMission(m){
 const same=missions.filter(x=>x.topic===m.topic&&!finished(x.id));
 if(same.length)return same.find(x=>missions.indexOf(x)>missions.indexOf(m))||same[0];
 if(filter===m.topic&&returnTo==='explore')return null;
 return missions.slice(missions.indexOf(m)+1).find(x=>!finished(x.id))||byID(nextID())
}
function summary(m){
 const all=count()===9;
 const completed={...fresh(),step:2,memo:db.projects?.[m.id]||{}};
 const built=m.topic!==3?null:m.id==='dinner'?dinnerResult(completed):tasksResult(completed,m.id);
 const next=nextMission(m);
 const head=built?.headline||({
  proof:'One claim still needs confirmation.',predict:'You trained a tiny model.',context:'One clue changed the likely meaning.',
  memory:'You traced the source of “teal.”',map:'The closest match missed a preference.',tools:'One seat booked. Payment due.'
 })[m.id];
 return `<section class="debrief"><div class="finishline">
  <button data-act="inspect" data-id="${m.id}" class="prize" title="View your keepsake in 3D" aria-label="View your earned keepsake in 3D">${sparkles(12)}${miniature(m.id)}<i>${cubeIcon}3D</i></button>
  <div><div class="eyebrow">Mission complete · ${count()} of 9</div><h1 id="question" tabindex="-1">${esc(head)}</h1><button class="treasure-link textbtn" data-act="progress">${ico('spark',17)} View flight log</button></div></div>
 ${m.id==='proof'?'<div class="sheetlet"><span class="caption">Corrected summary</span>The launch review is Friday at 3 pm. The organizer requested Room 4. The note doesn’t say whether it was confirmed.</div>':''}
 <p class="takeaway">${m.takeaway}</p>
 ${built?`<section class="sheetlet final-prompt"><span class="caption">Your prompt</span><p id="myPrompt">${esc(built.prompt)}</p>
  <button class="textbtn" data-act="copyBuilt">${ico('copy',17)}Copy prompt</button></section>
  <details><summary>Sample reply</summary><p class="sample-copy">${esc(built.reply)}</p><p class="fine">This is a written example. An AI app may respond differently.</p></details>`:''}
 ${practicePanel(m.id)}
 ${all?'<h2 class="allclear">All nine missions complete</h2>'+constellation():''}
 <div class="actions"><a class="btn primary" href="${all?'#check':next?'#play/'+next.id:'#explore'}"${!all&&!next?' data-all-missions':''}>${ico(all?'lab':next?'play':'book',18)}${all?'Try model check':next?(db.trials[next.id]?'Resume · ':'Next · ')+esc(next.title):'Explore other topics'}</a>
 <button class="btn glass" data-act="restart">Play again</button>${all||next?'<a class="textbtn" href="#explore">Mission library</a>':''}</div>
 ${m.probe?`<a class="textbtn transfer" href="#check/${m.probe}">${ico('lab',18)}${({file:'Check an AI claim against a boarding pass',search:'Check whether an AI app used web search',past:'Test whether a clue carries over to a new chat'})[m.probe]}</a>`:''}
 ${m.id==='predict'?`<a href="#workshop" class="textbtn transfer">${ico('spark',20)}Train on your own sentences in Word engine</a>`:''}
 ${m.template?`<details><summary>Adapt this prompt for yourself</summary><div class="reuse"><label for="template">Replace the bracketed details before copying.</label><textarea id="template" rows="4">${esc(m.template)}</textarea><button class="btn glass small" data-act="copyTemplate">${ico('copy',18)}Copy template</button></div></details>`:''}
 ${lessonUpdate(m)}
 ${m.id==='memory'?'<details><summary>How did the weights change?</summary><p>Each number scores a color match in this example. We give a matching pair a target score of 1. One training step moves each score halfway to that target. Teal goes from 0.20 to 0.60 and red from 0.40 to 0.70. Real language models learn many weights together.</p></details>':''}
 <details><summary>What changes in real AI apps?</summary><p>${m.variable}</p></details>
 <details><summary>Sources & further reading</summary><div class="sources">${m.sources.map(cite).join('')}</div></details>
 </section>`
}

// Each example changes the setting while keeping the idea from the mission.
// These optional, unscored decisions never update the learner's progress.
const practiceCases={
 predict:{
  question:'A tiny model gives “rain” a 70% chance. It draws “sun” twice. Nothing else changes. What’s the chance of “rain” on the next draw?',
  choices:['More than 70%','Still 70%','Less than 70%'], answer:1,
  why:'Each draw starts with the same odds. Rolling again leaves the examples and settings alone.',
  hints:['Rain isn’t overdue. Each draw starts fresh.','','The two draws weren’t added to the training examples.']
 },
 context:{
  question:'You ask AI to shorten a paragraph you sent earlier. The paragraph is outside the chat history the model receives. What would help most?',
  choices:['Paste the paragraph with the request.','Repeat “make it shorter” twice.'],answer:0,
  why:'The model now has the actual words it needs to shorten.',
  hints:['','Repeating the instruction still leaves out the text to edit.']
 },
 map:{
  question:'The closest movie match is 120 minutes long. You have 90 minutes. How should the app use that limit?',
  choices:['Pick the closest match in any length.','Rank only films that fit in 90 minutes.'],answer:1,
  why:'A time filter rules out long films first. Similarity then ranks the ones you can finish.',
  hints:['A film can match your taste and still run past your deadline.','']
 },
 proof:{
  question:'A flyer says “Doors open at 6.” AI writes “The show starts at 6.” How would you rate the AI’s claim?',
  choices:['Supported','Contradicted','Unclear'],answer:2,
  why:'The flyer gives the door time and leaves the start time open. Ask the venue before sharing it.',
  hints:['Opening the doors and starting the show are different events.','The flyer never gives a different start time. Can you rule out 6?','']
 },
 tools:{
  question:'An assistant says “Your refund is all set.” The store says “Request received.” What can you verify?',
  choices:['The store received the request.','The money has been returned.'],answer:0,
  why:'The store confirms receipt. Check your account for the credit before counting on the money.',
  hints:['','A received request can still be waiting for approval.']
 },
 memory:{
  question:'A fresh chat suggests your usual tea. What does that reply alone tell you?',
  choices:['The app saved your tea order.','The model trained on your order.','There isn’t enough evidence to tell how.'],answer:2,
  why:'A saved preference, earlier context or a lucky guess could explain the same reply.',
  hints:['A saved preference could explain it. Could a guess look the same?','Getting a preference right doesn’t show that the model’s weights changed.','']
 },
 dinner:{
  question:'You want a packing list made entirely from things you already own. Which prompt sets that limit?',
  choices:['Include the items in my closet list.','Use only items in my closet list.'],answer:1,
  why:'“Only” draws a clear boundary. Check each suggested item against the list.',
  hints:['“Include” still allows the assistant to add a few things to buy.','']
 },
 email:{
  question:'You can read a report but haven’t agreed to edit it. Which reply keeps that boundary?',
  choices:['I can read it. I’ll send edits Friday.','I can read it, but I can’t take on edits.'],answer:1,
  why:'The reply agrees to exactly what you offered. A friendly draft still needs a check for new promises.',
  hints:['“I’ll send edits Friday” adds a task and a deadline you never agreed to.','']
 },
 plan:{
  question:'You have 25 minutes, including a 5-minute walk. AI suggests two tasks of 12 and 10 minutes. Does it fit?',
  choices:['No, it runs 2 minutes over.','Yes, with 3 minutes left.'],answer:0,
  why:'The tasks take 22 minutes. Add the walk and you need 27. Shorten or defer a task.',
  hints:['','The two tasks leave 3 minutes. Is that enough for the walk?']
 }
};
function practicePanel(id){
 const c=practiceCases[id];
 return `<details class="practice"><summary>Try a new example</summary>
  <p id="transfer-question">${esc(c.question)}</p>
  <div role="group" class="stacked-picks" aria-labelledby="transfer-question">
   ${c.choices.map((label,i)=>`<button class="pick" data-act="apply" data-id="${i}" aria-pressed="false">${esc(label)}</button>`).join('')}
  </div><div class="consequence" role="status" aria-atomic="true"></div></details>`
}
function answerPractice(id,choice){
 const c=practiceCases[id],correct=choice===c.answer;
 for(const btn of $$('.practice [data-act="apply"]'))btn.setAttribute('aria-pressed',String(+btn.dataset.id===choice));
 const note=$('.practice .consequence');
 note.classList.toggle('retry',!correct);
 note.innerHTML=correct?'<b>That’s right.</b> '+esc(c.why):esc(c.hints[choice])+' <b>Try again.</b>';
 chime(correct?'good':'try')
}
