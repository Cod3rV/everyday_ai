'use strict';
let active,trial,challenge;
const words=['pink','blue','gold'];
const fresh=()=>({step:0,choice:-1,n:[3,6,1],temp:1,draws:[],pos:[30,38],window:2,sampled:false});
function startLab(id,restart=false){
 if(playFromStart===id){restart=true;playFromStart=null}
 active=byID(id);trial=restart?fresh():(db.trials[id]||fresh());
 document.title=active.title+' · AI Learning Room';
 if(finished(id)&&!db.trials[id]&&!restart)trial.step=3;
 // An earlier edition let learners edit every count. Keep valid experiments.
 if(id==='predict' && trial.draws?.length)trial.sampled=true;
 if(restart)record();
 viewLab();
}
function record(){db.last=active.id;db.trials[active.id]=trial;save()}
function viewLab(){
 const m=active,t=trial,s=t.step,end=s===3;
 if(!end)challenge=describe(m,t);
 $('#main').innerHTML=`<div class="labpage learning" style="--tone:${tones[m.id]}">
 <div class="bridge"><div class="bridgein"><button data-act="leave" class="iconbtn exit" aria-label="Exit mission">${ico('close',24)}</button>
 ${end?'':`<div class="stepbar"><span>Step ${s+1} of 3</span><div class="steps" aria-hidden="true">${[0,1,2].map(i=>`<i class="${i<s?'filled':i===s?'current':''}"></i>`).join('')}</div></div>`}
 <div class="labicons">${paletteSwitch()}${soundButton()}${bookmark(m.id)}</div></div></div>
 <div class="labwrap">
 ${end?summary(m):`<section class="demobox lesson" aria-labelledby="question">
 <header class="lessonhead${challenge.ask?' has-prompt':''}">
 <h1 id="question" tabindex="-1">${challenge.title}</h1>
 <p class="setup">${challenge.desc}</p>
 <button class="mini-btn" data-act="inspect" data-id="${m.id}" aria-label="View ${esc(m.title)} in 3D">${miniature(m.id)}<i>${cubeIcon}3D</i></button></header>
 ${challenge.scene?`<div class="evidence">${challenge.scene}</div>`:''}
 ${challenge.ask?`<h2 class="ask" id="task">${challenge.ask}</h2>`:''}
 <div id="responses">${answers()}</div>
 </section>
 ${s?`<button data-act="back" class="textbtn muted previous">Previous step</button>`:''}`}
 </div></div>`;
 if(!end)syncDemo();
}
function answers(){
 const c=challenge,t=trial,answered=t.choice!==-1;
 const right=c.test?c.test():c.good===t.choice;
 const feedback=c.reportInScene?null:right?(typeof c.why==='function'?c.why():c.why):answered?(c.hints?.[t.choice]||c.retry):'';
 const prompt=active.steps&&right?[active.base,...active.steps.slice(0,t.step+1).map(q=>q.options[q.good])].join(' '):'';
 return `${c.options?`<div class="choices" role="group" aria-labelledby="task">${c.options.map((q,i)=>`<button class="answer${c.sentence?' ending-choice':''} ${t.choice===i?right?'yes':'no':''}" data-act="choose" data-id="${i}" aria-pressed="${i===t.choice}" ${right&&t.choice!==i?'disabled':''}><span class="letter" aria-hidden="true">${t.choice===i?ico(right?'done':'close',18):'ABC'[i]}</span>${c.sentence?sentenceOption(i):`<span>${q}</span>`}</button>`).join('')}</div>`:''}
 <div class="feedback" role="status">${feedback?`<div class="explain ${right?'yes':'no'}">${!right?'<b>Try again.</b> ':c.win?`<b>${c.win}</b> `:''}${feedback}</div>`:''}
 ${prompt?`<details class="built"><summary>See your updated prompt</summary><p>${prompt}</p></details>`:''}</div>
 ${right?`<button data-act="continue" class="btn primary next">${c.next||(t.step===2?'Finish mission':'Continue')}</button>`:''}`
}
const item=(label,msg)=>`<div class="record"><strong>${label}</strong><div>${msg}</div></div>`;
function describe(m,t){
 const s=t.step;
 if(m.steps){
  const q=m.steps[s];
  const built=[m.base,...m.steps.slice(0,s).map(a=>a.options[a.good])].join(' ');
  return {...q,ask:q.question,
   scene:s?`<details class="built"><summary>Your prompt so far</summary><p>${built}</p></details>`:item('Your starting prompt',m.base),
   win:'Added.',retry:[
    ['A pantry staple might be missing. Name what you can use.','Check exactly which ingredients you have.','Fresh vegetables could mean a shopping trip. Name the ones you have.'],
    ['Jo still needs a clear answer. Tell the model what you decided.','A packed calendar leaves room to negotiate. Give a clear decision.','Name your decision.'],
    ['Look for the details you can add up.','How long does each task take?','A total alone won’t tell you which task can wait.']
   ][daily.findIndex(d=>d.id===m.id)][t.choice]||'Look for the line that satisfies the whole request.',
   hints:s>0?m.id==='dinner'?(s===1?['Simple can still take an hour. Specify the limits.','Quick is relative. How many minutes and pans do you have?']:['','You need a sequence to follow at the stove.','Pick a single recipe with a sequence you can follow.']):m.id==='email'?(s===1?['','This could suggest another date.','An open-ended follow-up is still a promise.']:['Keep it brief and friendly.','','You want one reply with two sentences.']):(s===1?['The quickest task isn’t the agenda.','','The longest task is the one that can wait.']:['A checklist can hide a time conflict.','A ranking doesn’t show the minutes.']):null}
 }
 if(m.id==='predict'){
  if(!s)return {title:'Train a model to predict a word',
   desc:'We wrote 10 sentences. This tiny model learns to predict the last word by counting how often each ending appears.',
   scene:'',ask:'Pick the ending the model is most likely to use.',
   options:words,good:1,sentence:true,next:'Change the examples',
   why:'Six of the 10 sentences end in blue. That gives blue a <strong>60% chance</strong> on each try.',
   hints:['Pink appears 3 times. Which ending appears more often?','','Gold appears once. Look for the ending with the highest count.']}
  if(s===1)return {title:'Make gold the favorite',
   desc:'Use <b>+ Add gold</b> to give the model another copy of “The sky turns gold.” Keep going until gold takes the lead.',
   scene:resultsTable(t,true)+`<div class="rowline revise"><span id="total"></span><button class="textbtn" data-act="reset-counts">Reset counts</button></div>
    <div class="alter"><div class="countctrl"><button class="iconbtn" data-act="subtract" data-id="2" aria-label="Remove one gold example">${ico('minus',19)}</button><button class="btn glass add-gold" data-act="add" data-id="2">${ico('plus',19)} Add gold</button></div><div id="lead" role="status"></div></div>`,
   test:()=>goldLeads(t),next:'Try the model',
   why:()=>`Now ${t.n[2]} of ${totalOf(t)} sentences end in gold. Changing the training examples changed the model’s prediction.`}
  return {title:'Will the model always pick gold?',
   desc:'Each roll finishes “The sky turns” 30 times. The model’s chances stay the same, but the results can vary.',
   scene:resultsTable(t,false)+`<div id="draws"></div><div class="observations" role="status"></div>
    <button class="btn primary draw" data-act="draw">${ico('dice',19)}<span id="drawLabel">Draw 30 endings</span></button>
    <details class="tune" ${t.sampled||t.draws.length?'':'hidden'} ${t.temp!==1?'open':''}><summary>What does temperature change?</summary>
    <p>Rolling again keeps the same chances. Moving this slider changes them. Below 1, common endings become more likely. Above 1, the odds even out.</p>
    <div class="rowline"><label for="temp">Temperature</label><b id="tempLabel"></b></div><input type="range" min="0.3" max="2" step="0.1" value="${t.temp}" id="temp"></details>`,
   reportInScene:true,test:()=>t.draws.length===30,why:()=>sampleSummary(t)}
 }
 if(m.id==='context'){
  const bank='“We stopped by the bank.”';
  if(!s)return {title:'Interpret the word “bank”',desc:'You ask an AI assistant what “bank” means. It has just one sentence to go on.',scene:`<div class="quote">${bank}</div>`,ask:'What can it tell for sure?',options:['They stopped near a river.','They visited a financial institution.','Either meaning could fit.'],good:2,why:'The sentence leaves both possibilities open. Let’s give the assistant one more clue.',retry:'Can you rule out the other meaning from this sentence alone?'}
  if(s===1)return {title:'Give the assistant a clue',desc:'Keep the sentence the same. This time you can add a line just before it.',
   scene:`<div class="quote">${bank}</div>`,ask:'Which earlier line points to a riverbank?',
   options:contextClues,good:1,why:'A canoe makes a riverbank more likely. The assistant can use that extra context without any new training.',hints:['A check suggests money. Look for a clue about water.','','A time of day fits either meaning.']}
  return {title:'Bring the canoe back into view',desc:'Our assistant only sees the latest messages. Widen its view with the slider until it can use the canoe clue again.',
   scene:`<div class="messages">${[contextClues[1],'We stopped by the bank.','It was almost noon.','What kind of bank was it?'].map((x,i)=>`<div data-message="${i}"><span>${x}</span><small></small></div>`).join('')}</div>
   <div class="rowline"><label for="windowSize">Messages the assistant sees</label><b id="winLabel"></b></div><input type="range" min="1" max="4" step="1" value="${t.window}" id="windowSize">`,
   test:()=>t.window===4,why:'The canoe is back. The information a model can use at once fits inside its context window. If a detail drops out, repeating it can help.'}
 }
 if(m.id==='proof'){
  const claims=['The launch review is on Thursday.','Room 4 is confirmed.','The review starts at 3 pm.'];
  return {title:['Check the meeting date','Check the room booking','Verify the start time'][s],
   desc:['An AI summary is about to go to your team. Compare its first claim with the original note before you send it.','Next, check what the summary says about the room.','One last detail before you send the summary.'][s],
   scene:item('Organizer’s note','“The launch review is on Friday at 3 pm. I’ve requested Room 4 and I’m waiting to hear back.”')+item('AI summary',claims[s]),
   ask:'What does the note tell you about this claim?',
   options:['The note supports it.','The note contradicts it.','The note leaves it open.'],good:[1,2,0][s],
   why:['The organizer wrote Friday. Thursday directly conflicts with the note.','The organizer requested Room 4. We still need a reply to know if it’s booked.','The note gives the exact time, so you can safely keep 3 pm in the summary.'][s],
   retry:['Look at the named day. Does it match?','A request could be accepted or declined. Do we know the outcome?','Check the exact time in the first sentence.'][s]}
 }
 if(m.id==='map'){
  if(!s)return {title:'Find an activity for two',desc:'You want a quiet outing with a friend. This recommendation tool puts your request (✦) and three activities on a map by energy and group size.',
   scene:mapGraph(),ask:'Which activity is closest to your star?',
   options:['A dance party','A café chat','A solo run'],good:1,why:'The café is close to your request on both axes. The tool uses that distance to rank the options.',retry:'Look in the low-energy, small-group corner. Which dot is next to the star?'}
  if(s===1)return {title:'Get a different recommendation',desc:'Now you want a lively evening with a crowd. Move the sliders until the star is closest to Party.',
   scene:mapGraph()+['Energy','Group size'].map((v,i)=>`<div class="rowline"><label for="pos${i}">${v}</label><b id="val${i}"></b></div><input type="range" id="pos${i}" min="0" max="100" step="1" value="${t.pos[i]}">`).join('')+`<div class="nearest" id="nearest" aria-live="polite"></div>`,
   test:()=>nearest(t.pos).index===0&&nearest(t.pos).unique,why:'Changing the two numbers moved your star. The tool recommends the activity with the shortest straight-line distance to it.'}
  return {title:'Check the price',desc:'You have $5 to spend and the tool has recommended a party.',
   scene:item('What the tool compared','Energy and group size'),
   ask:'Can the map tell you if the party fits your budget?',
   options:['Yes, the nearest dot fits everything.','Yes, if I turn down the energy.','No, I need price information.'],good:2,why:'A close match only reflects the features the tool used. You could filter activities by price before comparing distances.',retry:'Look at the two features. Does either tell you the cost?'}
 }
 if(m.id==='tools'){
  return {title:['Book a pottery class','Read the studio’s reply','Check the reservation'][s],
   desc:['You asked an AI assistant to book a Saturday pottery class at 10 am. This is what you see.','This time, the app sent your request. Here’s what came back.','A spot opens up. Before you head to the studio, check what’s still due.'][s],
   scene:item(['Draft in chat','Reply from the booking tool','Studio record'][s],['“I’d love to reserve one spot for Saturday at 10 am.”','Request received. Waiting list only. No seat assigned.','Reservation K42 · Confirmed<br>Saturday, 10 am · 1 seat<br>Payment due on arrival.'][s]),
   ask:['Is your seat booked?','Do you have a seat yet?','What can you confirm?'][s],
   options:[['A seat is booked for 10 am.','There’s only a draft so far.','The class is full.'],['You’re on the waiting list.','A seat is confirmed.','No request reached the studio.'],['The class has been paid for.','Payment failed.','One seat is booked. Payment is due.']][s],good:[1,0,2][s],
   why:['Writing a request is only the first step. You still need evidence that the app sent it.','The studio received the request and put you on a waiting list. You still need a confirmed reservation.','The record confirms one seat and says to pay on arrival. Both details matter.'][s],
   retry:['Look for evidence that the request reached the studio.','Read the status after “Request received.”','Does the record show a completed payment, or a payment still due?'][s]}
 }
 if(m.id==='memory'){
  return {title:['Trace a color suggestion','Teal in a brand-new chat','Teach a model the pattern'][s],
   desc:['An assistant suggests your favorite color. Check what it could learn from the conversation alone.','You start over. Here’s everything the app sends to the model and the reply it gets back.','A team wants its assistant to suggest each person’s favorite color. It collects sample conversations for training.'][s],
   scene:[
    item('You','My favorite color is teal. Pick a color for my journal.')+item('Assistant','How about teal?'),
    item('Saved preference','Favorite color · teal')+item('You','Pick a color for my journal.')+item('Assistant','Try teal.'),
    item('Example 1','“I like teal. Pick a journal.” → “Try a teal journal.”')+item('Example 2','“I love red. Pick a pen.” → “Try a red pen.”')
   ][s],
   ask:['Where did it get teal?','Which source explains the suggestion this time?','Which action changes the model’s internal numbers, called weights?'][s],
   options:[['The current conversation','The model had to retrain','It had to look online'],['The model had to retrain','The app supplied a stored preference','A search of public webpages'],['Paste the examples into a chat','Save teal as a preference','Fine-tune the model on the examples']][s],good:s,
   why:['Teal was already in the conversation. This reply alone can’t tell you if the app saved it for later.','The app provided the detail again. The model could use it without any new training.','Fine-tuning trains a model further by adjusting weights. A chat message or a saved preference can steer a reply without that update.'][s],
   retry:['Look at what you already told the assistant.','Which detail did the app explicitly add?','Which choice is a training process?'][s]}
 }
}
const contextClues=['I had a check to deposit.','We paddled the canoe to shore.','It was almost noon.'];
function odds(n,temp){
 const scores=n.map(x=>x**(1/temp)),total=scores.reduce((a,b)=>a+b,0);
 return scores.map(s=>s/total)
}
const totalOf=t=>t.n.reduce((a,b)=>a+b,0);
const goldLimit=t=>Math.max(20,1+t.n[0],1+t.n[1]);
const goldLeads=t=>t.n[2]>Math.max(t.n[0],t.n[1]);
const percent=v=>v>0&&v<.0001?'&lt;0.01%':+(100*v).toFixed(2)+'%';
const example=i=>`<span class="word w${i}">The sky turns <strong>${words[i]}.</strong></span>`;
function sentenceOption(i){
 const count=trial.n[i];
 return `${example(i)}<span class="tally" aria-hidden="true">${Array.from({length:count},()=>`<i class="dot${i}"></i>`).join('')}</span><span class="times">${count} ${count===1?'time':'times'}</span>`
}
function resultsTable(t,editing){
 if(editing)return `<table role="table" class="endings">
  <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Training sentence</th><th role="columnheader" scope="col">Count</th><th role="columnheader" scope="col">Chance</th></tr></thead>
  <tbody role="rowgroup">${words.map((w,i)=>`<tr role="row"><th role="rowheader" scope="row">${example(i)}<span class="probbar" aria-hidden="true"><i id="fill${i}" class="dot${i}"></i></span></th>
   <td role="cell" id="num${i}"></td><td role="cell" id="percent${i}"></td></tr>`).join('')}</tbody></table>`
 return `<table role="table" class="roll-table">
  <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Ending</th><th role="columnheader" scope="col">Model chance</th><th role="columnheader" scope="col">This round</th></tr></thead>
  <tbody role="rowgroup">${words.map((w,i)=>`<tr role="row">
   <th role="rowheader" scope="row"><span class="word w${i}"><i class="dot${i}" aria-hidden="true"></i><strong>${w}</strong></span></th>
   <td role="cell"><span id="percent${i}"></span><div class="probbar" aria-hidden="true"><i id="fill${i}" class="dot${i}"></i></div></td>
   <td role="cell" id="observed${i}"></td>
  </tr>`).join('')}</tbody></table>`
}
const wordCount=(draws,i)=>draws.filter(d=>d===i).length;
function observedCell(draws,i){
 if(!draws.length)return '<span class="pending">—</span>';
 const count=wordCount(draws,i);
 return `<span class="observed-pct">${percent(count/draws.length)}</span><small>${count} of ${draws.length}</small>`
}
function drawRound(t,random=Math.random){
 const p=odds(t.n,t.temp);
 t.previousGold=t.draws.length?wordCount(t.draws,2):null;
 t.sampled=true;
 t.draws=Array.from({length:30},()=>{const r=random();return r<p[0]?0:r<p[0]+p[1]?1:2})
}
function sampleSummary(t){
 const seen=wordCount(t.draws,2);
 const expected=+(30*odds(t.n,t.temp)[2]).toFixed(1);
 if(t.previousGold!=null){
  if(seen===t.previousGold)return `Gold appeared <strong>${seen} ${seen===1?'time':'times'} in both rounds</strong>. Random draws can give the same count twice.`;
  return `Gold appeared <strong>${t.previousGold} ${t.previousGold===1?'time':'times'} last round and ${seen} this round</strong>. Its chance per draw stayed the same.`
 }
 return `You got <strong>${seen} gold ${seen===1?'ending':'endings'}</strong>. The average is about ${expected} in 30 draws. Roll again to compare.`
}
const points=[[78,81,'Party'],[22,32,'Café'],[79,10,'Run']];
function nearest(pos){
 const ds=points.map(([x,y])=>(x-pos[0])**2+(y-pos[1])**2);
 const min=Math.min(...ds);
 return {index:ds.indexOf(min),unique:ds.filter(d=>d===min).length===1,distance:Math.sqrt(min)}
}
function mapGraph(){
 return `<div class="plotbox"><div class="ylabel">Group size</div><div class="plot">
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line id="match" vector-effect="non-scaling-stroke" stroke="var(--mint)" stroke-width="2" stroke-dasharray="4 4"/></svg>
 ${points.map(([x,y,label])=>`<div class="point" style="left:${x}%;bottom:${y}%"><b>${label}</b></div>`).join('')}
 <div id="pin">${ico('star',25)}</div></div><div class="xlabel">Energy</div></div>
 <div class="visuallyhidden">Party is at 78 energy and 81 group size. Café is at 22 and 32. Run is at 79 and 10. Your starting point is 30 and 38.</div>`
}
function syncDemo(){
 const t=trial,m=active,s=t.step;
 if(s===3)return;
 if(m.id==='context'&&s===2){
  $$('[data-message]').forEach((el,i)=>{
   const hidden=i<4-t.window;
   el.classList.toggle('dim',hidden);
   el.querySelector('small').textContent=hidden?'Hidden':'Visible'
  });
  $('#winLabel').textContent=t.window+' of 4';
  $('#windowSize').setAttribute('aria-valuetext',t.window+' of 4 messages visible')
 }
 if(m.id==='predict'&&s){
  const p=odds(t.n,s===1?1:t.temp);
  p.forEach((v,i)=>{
   $('#percent'+i).innerHTML=percent(v);
   $('#fill'+i).style.width=v*100+'%';
   if(s===1)$('#num'+i).textContent=t.n[i];
   else $('#observed'+i).innerHTML=observedCell(t.draws,i)
  });
  if(s===1){
   $('[data-act=add]').disabled=t.n[2]>=goldLimit(t);
   $('[data-act=subtract]').disabled=t.n[2]<=1;
   $('#total').textContent=totalOf(t)+' sentences';
   const high=Math.max(t.n[0],t.n[1]),leader=t.n[1]>=t.n[0]?'Blue':'Pink';
   $('#lead').textContent=goldLeads(t)?'Gold leads.':high===t.n[2]?`Gold and ${leader.toLowerCase()} are tied. Add one more.`:`${leader} leads by ${high-t.n[2]}.`
  }else{
   const drawn=t.draws.length>0;
   $('.observations').innerHTML=drawn?challenge.why():'';
   $('.tune').hidden=!drawn&&!t.sampled;
   $('#tempLabel').textContent=t.temp.toFixed(1);
   $('#drawLabel').textContent=drawn?'Roll again':'Draw 30 endings';
   $('.draw').classList.toggle('primary',!drawn);
   $('.draw').classList.toggle('glass',drawn);
   $('#draws').innerHTML=drawn?`<div class="beads" aria-hidden="true">${t.draws.map((i,n)=>`<i class="dot${i}" style="animation-delay:${n*14}ms"></i>`).join('')}</div>`:''
  }
 }
 if(m.id==='map'&&s<2){
  const [x,y]=t.pos,closest=nearest(t.pos),[x2,y2,label]=points[closest.index];
  $('#pin').style.left=x+'%';$('#pin').style.bottom=y+'%';
  if(s===1){
   const line=$('#match');
   Object.entries({x1:x,y1:100-y,x2,y2:100-y2}).forEach(([k,v])=>line.setAttribute(k,v));
   $('#val0').textContent=x;$('#val1').textContent=y;
   $('#nearest').textContent=closest.unique?'Closest · '+label+' · '+closest.distance.toFixed(1)+' units away':'Two choices are tied for closest.'
  }
 }
}
function updateControls(){
 syncDemo();
 const content=answers();
 if($('#responses').innerHTML!==content)$('#responses').innerHTML=content;
 record()
}
function nextPage(){viewLab();$('#question')?.focus({preventScroll:true});window.scrollTo(0,0)}
function labAction(act,id,btn){
 const t=trial,m=active,i=+id;
 if(act==='leave'){jump(returnTo);return}
 if(act==='restart'){startLab(m.id,true);window.scrollTo(0,0);chime('open');return}
 if(act==='copyTemplate'){copy($('#template').value,btn);return}
 if(act==='copyBuilt'){copy([m.base,...m.steps.map(q=>q.options[q.good])].join(' '),btn);return}
 if(t.step===3)return;
 switch(act){
  case 'choose':
   t.choice=i;challenge=describe(m,t);updateControls();chime(i===challenge.good?'good':'try');
   $(`[data-act=choose][data-id="${i}"]`).focus({preventScroll:true});
   $('.feedback').scrollIntoView({block:'nearest'});$('.next')?.scrollIntoView({block:'nearest'});return;
  case 'add':case 'subtract':t.n[i]=Math.min(goldLimit(t),Math.max(1,t.n[i]+(act==='add'?1:-1)));t.draws=[];updateControls();chime();return;
  case 'reset-counts':t.n=[3,6,1];t.draws=[];updateControls();chime();return;
  case 'draw':{
   drawRound(t);
   updateControls();chime('good');
   $('.roll-table').scrollIntoView({block:'nearest'});$('.observations').scrollIntoView({block:'nearest'});return}
  case 'continue':
   if(!(challenge.test?challenge.test():t.choice===challenge.good))return;
   t.step++;t.choice=-1;
   if(t.step===1&&m.id==='map')t.pos=[30,38];
   if(t.step===3){
    if(!finished(m.id))db.done.push(m.id);
    delete db.trials[m.id];db.last=Object.keys(db.trials).at(-1)||'';save();chime('win')
   }else {record();chime('tap')}
   nextPage();break;
  case 'back':t.step=Math.max(0,t.step-1);t.choice=-1;t.draws=[];t.previousGold=null;t.sampled=false;if(t.step===0){t.pos=[30,38];t.n=[3,6,1]}if(t.step===1){t.window=2;t.temp=1}record();nextPage();break
 }
}
document.addEventListener('input',e=>{
 if(!here.startsWith('play/'))return;
 const t=trial,n=+e.target.value;
 switch(e.target.id){
  case 'temp':t.temp=n;t.draws=[];t.previousGold=null;t.sampled=true;break;
  case 'windowSize':t.window=n;break;
  case 'pos0':case 'pos1':t.pos[+e.target.id.slice(-1)]=n;break;
  default:return
 }updateControls()
});
function summary(m){
 const all=count()===9;
 const better=m.steps?[m.base,...m.steps.map(q=>q.options[q.good])].join(' '):'';
 const next=missions.slice(missions.indexOf(m)+1).find(x=>!finished(x.id))||byID(nextID());
 const head=m.id==='proof'?'The room is still pending.':m.id==='predict'?'You trained a tiny model.':m.id==='context'?'One clue changed the answer.':m.id==='memory'?'You traced the source of “teal.”':m.id==='map'?'You moved the match.':m.id==='tools'?'Booking confirmed.':m.id==='dinner'?'Your dinner prompt is ready.':m.id==='email'?'A clear, kind no.':'Ten minutes to spare.';
 return `<section class="debrief"><div class="finishline"><button data-act="inspect" data-id="${m.id}" class="prize" title="View your keepsake in 3D" aria-label="View your earned keepsake in 3D">${sparkles(12)}${miniature(m.id)}<i>${cubeIcon}3D</i></button><div><div class="eyebrow">Mission complete · ${count()} of 9</div><h1 id="question" tabindex="-1">${head}</h1><button class="treasure-link textbtn" data-act="progress">${ico('spark',17)} View flight log</button></div></div>
 ${m.id==='proof'?item('Corrected summary','The launch review is Friday at 3 pm. Room 4 was requested and has yet to be confirmed.'):''}
 <p class="takeaway">${m.takeaway}</p>
 ${m.steps?`<div class="compare"><div><div class="smallhead">Before</div><p>${m.before}</p></div><div><div class="smallhead">After</div><p>${m.after}</p></div></div>
 <p class="fine">These are sample replies. Your assistant’s wording may vary.</p>
 <details><summary>Your finished prompt</summary><p>${better}</p><button class="textbtn" data-act="copyBuilt">${ico('copy',17)}Copy prompt</button></details>`:''}
 ${all?'<h2 class="allclear">All nine missions complete</h2>'+constellation():''}
 <div class="actions"><a class="btn primary" href="${all?'#check':'#play/'+next.id}">${ico(all?'lab':'play',18)}${all?'Try model check':'Next mission'}</a>
 <button class="btn glass" data-act="restart">Play again</button><a class="textbtn" href="#explore">Mission library</a></div>
 ${m.probe?`<a class="textbtn transfer" href="#check/${m.probe}">${ico('lab',18)}${m.probe==='file'?'Check another AI claim on a boarding pass':'Test this in your AI app'}</a>`:''}
 ${m.id==='predict'?`<a href="#workshop" class="textbtn transfer">${ico('spark',20)}Train on your own sentences in Word engine</a>`:''}
 ${m.template?`<details><summary>Adapt this prompt for yourself</summary><div class="reuse"><label for="template">Replace the bracketed details before copying.</label><textarea id="template" rows="4">${esc(m.template)}</textarea><button class="btn glass small" data-act="copyTemplate">${ico('copy',18)}Copy template</button></div></details>`:''}
 ${lessonUpdate(m)}
 <details><summary>What changes in real AI apps?</summary><p>${m.variable}</p></details>
 <details><summary>Sources & further reading</summary><div class="sources">${m.sources.map(cite).join('')}</div></details>
 </section>`
}
