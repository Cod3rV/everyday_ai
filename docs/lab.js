'use strict';
let active,trial,challenge;
const words=['pink','blue','gold'],colors=['#ff9dc9','#80bcff','#ffc76a'];
const fresh=()=>({step:0,choice:-1,n:[3,6,1],temp:1,draws:[],pos:[30,38],window:2,clue:0,shifted:false});
function startLab(id,restart=false){
 if(playFromStart===id){restart=true;playFromStart=null}
 active=byID(id);trial=restart?fresh():(db.trials[id]||fresh());
 document.title=active.title+' · AI Learning Room';
 if(finished(id)&&!db.trials[id]&&!restart)trial.step=3;
 if(restart)record();
 viewLab();
}
function record(){db.last=active.id;db.trials[active.id]=trial;save()}
function viewLab(){
 const m=active,t=trial,s=t.step,end=s===3;
 if(!end)challenge=describe(m,t);
 $('#main').innerHTML=`<div class="labpage" style="--tone:${tones[m.id]}">
 <div class="bridge"><div class="bridgein"><button data-act="leave" class="iconbtn exit" aria-label="Exit mission">${ico('close',24)}</button><span class="minititle">${m.title}</span>
 <div class="labicons">${paletteSwitch()}${soundButton()}${bookmark(m.id)}</div></div></div>
 <div class="labwrap">
 ${end?summary(m):`
 <div class="stepbar"><div class="steps" aria-hidden="true">${[0,1,2].map(i=>`<i class="${i<s?'filled':i===s?'current':''}"></i>`).join('')}</div>Step ${s+1} of 3</div>
 <div class="labgrid">
 <div class="demobox"><div class="demotop window3d"><img class="demopaint" alt="" src="art/${m.id}.webp">${sparkles(15)}<span>${challenge.label}</span><button class="mini-btn" data-act="inspect" data-id="${m.id}" aria-label="View ${esc(m.title)} in 3D">${miniature(m.id)}<i>${cubeIcon}3D</i></button></div><div class="demobody">${challenge.scene}</div></div>
 <section class="question" aria-labelledby="question"><h1 id="question" tabindex="-1">${challenge.title}</h1><p>${challenge.desc||''}</p>
 <div id="responses">${answers()}</div>
 </section></div>
 <div class="trail">${s>0?`<button data-act="back" class="textbtn muted">Previous step</button>`:`<button data-act="leave" class="textbtn muted">Exit mission</button>`}<span>${ico('lab',16)} ${challenge.kind||'Guided simulation'}</span></div>`}
 </div></div>`;
 if(!end)syncDemo();
}
function answers(){
 const c=challenge,t=trial,answered=t.choice!==-1;
 const right=c.test?c.test():c.good===t.choice;
 const feedback=right?c.why:answered?(c.hints?.[t.choice]||c.retry):'';
 return `${c.options?`<div class="choices">${c.options.map((q,i)=>`<button class="answer ${t.choice===i?right?'yes':'no':''}" data-act="choose" data-id="${i}" aria-pressed="${i===t.choice}" ${right&&t.choice!==i?'disabled':''}><span class="letter">${t.choice===i?ico(right?'done':'close',18):'ABC'[i]}</span><span>${q}</span></button>`).join('')}</div>`:''}
 <div class="feedback" aria-live="polite">${feedback?`<div class="explain ${right?'yes':'no'}"><b>${right?(c.win||'That’s right.'):'Try again.'}</b> ${feedback}</div>`:c.help?`<div class="goal">${ico('target',20)}<span>${c.help}</span></div>`:''}</div>
 ${right||!c.options?`<button data-act="continue" class="btn primary next" ${right?'':'disabled'}>${t.step===2?'Finish mission':'Continue'}</button>`:''}`
}
const item=(label,msg)=>`<div class="smallhead">${label}</div><div class="note">${msg}</div>`;
const quote=msg=>`<div class="quote">“${msg}”</div>`;
const sentence=`<div class="sentence">The sky turns <span>___</span></div>`;
function describe(m,t){
 const s=t.step;
 if(m.steps){
  const q=m.steps[s];
  return {...q,label:'Prompt workshop',kind:'Written examples',title:q.question,desc:'Pick one line to add to your prompt.',
   scene:`<p class="situation">${m.situation}</p><div class="smallhead">Your prompt so far</div><div class="note prompt">${m.base} ${m.steps.slice(0,s).map(a=>a.options[a.good]).join(' ')} <span id="addition"></span></div>`,
   win:'Good addition.',retry:[
    ['A pantry staple might be missing. Name what you can use.','Check exactly which ingredients you have.','Fresh vegetables could mean a shopping trip. Name the ones you have.'],
    ['Jo still needs a clear answer. Tell the model what you decided.','A packed calendar leaves room to negotiate. Give a clear decision.','Name your decision.'],
    ['Look for the details you can add up.','How long does each task take?','A total alone won’t tell you which task can wait.']
   ][daily.findIndex(d=>d.id===m.id)][t.choice]||'Look for the line that satisfies the whole request.',
   hints:s>0?m.id==='dinner'?(s===1?['Simple can still take an hour. Specify the limits.','Quick is relative. How many minutes and pans do you have?']:['','You need a sequence to follow at the stove.','Pick a single recipe with a sequence you can follow.']):m.id==='email'?(s===1?['','This could suggest another date.','An open-ended follow-up is still a promise.']:['Keep it brief and friendly.','','You want one reply with two sentences.']):(s===1?['The quickest task isn’t the agenda.','','The longest task is the one that can wait.']:['A checklist can hide a time conflict.','A ranking doesn’t show the minutes.']):null}
 }
 if(m.id==='predict'){
  if(!s)return {label:'Tiny word model',kind:'Count-based model',title:'Which ending is most likely?',desc:'This tiny model learns by counting. It saw the same sentence start ten times. Pick its most common ending.',
   scene:sentence+`<div class="smallhead">Ten training examples</div><div class="tokens">${[1,0,1,2,0,1,1,0,1,1].map(i=>`<span style="--token:${colors[i]}">${words[i]}</span>`).join('')}</div><p class="fine">Each tile completes one example. Here, a whole word counts as one token.</p>`,
   options:['pink','blue','gold'],good:1,why:'Six of ten examples end in “blue,” so it gets 60% here. The model can still pick a less common ending.',
   hints:['Count the pink tiles. Three out of ten makes pink the runner-up.','','Gold appears once. Which color shows up most often?']}
  if(s===1)return {label:'Training examples',kind:'Count-based model',title:'Make gold the favorite',desc:'Use the plus and minus buttons to change the training set. Each example adds one vote for an ending.',
   scene:sentence+bars(true)+`<div class="rowline"><span id="total"></span><button class="textbtn" data-act="reset-counts">Reset counts</button></div>`,
   test:()=>t.n[2]>Math.max(t.n[0],t.n[1]),help:'Gold needs more examples than either other color. A tie won’t do.',win:'Gold leads!',why:'You changed the training data and the prediction changed with it. The sky outside stayed exactly the same.'}
  return {label:'Sampling studio',kind:'Weighted random draws',title:'Turn up the temperature',desc:'Move the slider above 1.0 and draw 30 endings. The model starts with the same phrase each time.',
   scene:bars(false)+`<div class="rowline"><label for="temp">Temperature</label><b id="tempLabel"></b></div><input type="range" min="0.3" max="2" step="0.1" value="${t.temp}" id="temp"><div class="rowline ends"><span>More predictable</span><span>More varied</span></div>
   <button class="btn glass draw" data-act="draw">${ico('dice',19)}Draw 30 endings</button><div id="draws" aria-live="polite"></div>`,
   test:()=>t.temp>1&&t.draws.length===30,help:'A higher temperature spreads probability more evenly. A small sample may still surprise you.',
   win:'Same training, new mix.',why:'Temperature changes how we sample. Gold still leads. The gap between the most and least likely words narrows. That says nothing about which answer is true.'}
 }
 if(m.id==='context'){
  const bank='“We stopped by the bank.”';
  if(!s)return {label:'One sentence',title:'Which bank?',desc:'Use only these words. What can you tell for sure?',scene:`<div class="bigquote">${bank}</div>`,options:['They stopped near a river.','They visited a financial institution.','Either meaning could fit.'],good:2,why:'Both readings fit. Context gives a language model clues about which meaning is more likely.',retry:'Can you rule out the other meaning from this sentence alone?'}
  if(s===1)return {label:'Context switch',title:'Change the scene',desc:'Choose a clue that points to a riverbank. The original sentence stays exactly the same.',
   scene:`<div class="smallhead">Earlier sentence</div><div class="quote" id="clue">${t.choice===-1?'Pick a clue to put it here.':contextClues[t.choice]}</div><div class="bigquote">${bank}</div>`,
   options:contextClues,good:1,why:'The canoe makes the river reading much more likely. The model can adjust to a clue in this conversation without any new training.',hints:['A check suggests money. Look for a clue about water.','','A time of day fits either meaning.']}
  return {label:'Context window',title:'Bring the missing clue back',desc:'Our toy assistant only sees the last few messages. Widen the window until it can see where to meet.',
   scene:`<div class="messages">${['Let’s meet at Willow Bridge.','We can bring the canoe.','I’ll be there at noon.','Where are we meeting?'].map((x,i)=>`<div data-message="${i}">${x}</div>`).join('')}</div>
   <div class="rowline"><label for="windowSize">Visible messages</label><b id="winLabel"></b></div><input type="range" min="1" max="4" step="1" value="${t.window}" id="windowSize"><p class="fine" id="where" aria-live="polite"></p>`,
   test:()=>t.window===4,help:'Only the bright messages are available to the toy assistant.',win:'Willow Bridge is in view.',why:'A context window limits the information available at once. Real systems usually measure it in tokens. Repeating an important detail can help.'}
 }
 if(m.id==='proof'){
  const claims=['The launch review is on Thursday.','Room 4 is confirmed.','The review starts at 3 pm.'];
  return {label:'Evidence desk',kind:'Fictional source',title:'How does the claim hold up?',desc:'Compare the assistant’s claim with the original note. Leave any gaps open.',scene:item('Original note','“The launch review is on Friday at 3 pm. I’ve requested Room 4 and I’m waiting to hear back.”')+`<div class="smallhead">Assistant’s claim</div>`+quote(claims[s]),
   options:['Supported by the note','Contradicted by the note','Unknown from this note'],good:[1,2,0][s],
   why:['The note says “Friday.” Thursday directly conflicts with that evidence.','“Requested” leaves the outcome open. The booking might go through, but this note can’t confirm it.','“Friday at 3 pm” directly supports this. A careful summary says the room is still pending.'][s],
   retry:['Look at the named day. Is it different, or simply missing?','A request could be accepted or declined. Do we know the outcome?','Check the exact time in the first sentence.'][s]}
 }
 if(m.id==='map'){
  if(!s)return {label:'Activity map',kind:'Hand-placed vectors',title:'Find your nearest match',desc:'We gave each activity two numbers for energy and group size. Your request is the white star. Which dot sits closest?',
   scene:mapGraph()+'<p class="fine">You want a quiet activity with a friend. The numbers are illustrative.</p>',
   options:['A dance party','A café chat','A solo run'],good:1,why:'Your request and the café chat sit close together on both axes. A simple search can rank items by distance between vectors.',retry:'The white star is in the low-energy, small-group corner. Which dot is next to it?'}
  if(s===1)return {label:'Activity map',kind:'Live distance calculation',title:'Move the recommendation',desc:'Adjust the two sliders to make a dance party the closest match. The line follows the shortest distance.',
   scene:mapGraph()+['Energy','Group size'].map((v,i)=>`<div class="rowline"><label for="pos${i}">${v}</label><b id="val${i}"></b></div><input type="range" id="pos${i}" min="0" max="100" step="1" value="${t.pos[i]}">`).join('')+`<div class="nearest" id="nearest" aria-live="polite"></div>`,
   test:()=>nearest(t.pos).index===0&&nearest(t.pos).unique,help:'A dance party is high energy with a big group.',win:'You moved the match.',why:'The search picks the smallest straight-line distance in this toy map. Real systems often compare learned vectors with many more dimensions.'}
  return {label:'A missing dimension',kind:'Illustrative example',title:'What did the map miss?',desc:'The best match is a dance party, but you only have $5. Can this map guarantee an affordable activity?',
   scene:item('What the map knows','Energy level and group size')+item('Your new constraint','Stay within a $5 budget.'),
   options:['Yes, the nearest dot fits everything.','Yes, if I turn down the energy.','No, I need price information.'],good:2,why:'Similarity depends on what a representation captures. You could filter activities by price before picking a match.',retry:'Look at the two numbers. Does either one tell you the cost?'}
 }
 if(m.id==='tools'){
  const actions=['The assistant drafts a booking request.','The app sends the request and the studio replies.','The studio sends a new receipt.'];
  return {label:'Booking simulator',kind:'Fictional booking',title:['Is the class booked?','Did the request succeed?','What can you confirm?'][s],desc:'Follow the evidence for a Saturday pottery class. '+actions[s],
   scene:item('Your request','“Book one place for Saturday at 10 am.”')+item(['Draft in chat','Booking tool response','Studio record'][s],['“I’d love to reserve one spot for Saturday at 10 am.”','Request received. Waiting list only. No seat assigned.','Reservation K42 · Confirmed<br>Saturday, 10 am · 1 seat<br>Payment due on arrival.'][s]),
   options:[['Yes, the draft names a time.','There’s only a draft so far.','No, the class is full.'],['You’re on the waiting list.','A seat is confirmed.','No request reached the studio.'],['The class has been paid for.','Payment failed.','One seat is booked. Payment is due.']][s],good:[1,0,2][s],
   why:['A draft alone doesn’t show that a booking tool ran.','The tool ran and reported a waitlist. A successful request can still leave your real goal unmet.','The record confirms one seat and says when payment is due. Check both the status and the details.'][s],
   retry:['Look for evidence that the request reached the studio.','Read the status after “Request received.”','Does the receipt show a completed payment, or a payment still due?'][s]}
 }
 if(m.id==='memory'){
  return {label:'Memory lab',kind:'Illustrative example',title:['How did it know?','What crossed chats?','What changed the model?'][s],
   desc:['You told the assistant your favorite color one message ago. Which source is enough to explain this reply?','You started a fresh chat. In this example you can see the information the app supplied.','The team wants a model to follow a new writing style. Which action updates the model’s internal weights?'][s],
   scene:[
    item('This chat','You · My favorite color is teal.<br>You · Pick a color for my journal.')+quote('How about teal?'),
    item('App adds a saved preference','Favorite color · teal')+item('New chat','You · Pick a color for my journal.')+quote('Try teal.'),
    item('Training examples','Several hundred short, friendly replies paired with the messages they answer.')+item('Goal','Adjust the internal numbers, or weights, that shape its predictions.')
   ][s],
   options:[['The current conversation','A newly trained model is required','It must have looked online'],['The model necessarily retrained','A stored preference supplied by the app','A search of public webpages'],['Paste a style guide into a chat','Save a style preference','Fine-tune the model on the examples']][s],good:s,
   why:['The detail is already in the conversation. We have no evidence that it was stored for later.','A product can pass saved information into a new chat. The response alone wouldn’t prove how this happened.','Fine-tuning is additional training that updates parameters. Prompting can also guide writing style without changing weights.'][s],
   retry:['Look for a source that’s already present.','Which detail did the app explicitly add?','A prompt and a preference can guide a reply. Which action actually trains the model?'][s]}
 }
}
const contextClues=['I had a check to deposit.','We paddled the canoe to shore.','It was almost noon.'];
function odds(n,temp){
 const scores=n.map(x=>x**(1/temp)),total=scores.reduce((a,b)=>a+b,0);
 return scores.map(s=>s/total)
}
function bars(editable){
 return `<div class="bars">${words.map((w,i)=>`<div class="barrow" style="--token:${colors[i]}">
 <div class="bartitle"><b>${w}</b>${editable?`<div class="countctrl"><button class="iconbtn" data-act="subtract" data-id="${i}" aria-label="Remove one ${w} example">${ico('minus',17)}</button><strong id="num${i}"></strong><button class="iconbtn" data-act="add" data-id="${i}" aria-label="Add one ${w} example">${ico('plus',17)}</button></div>`:''}<span id="percent${i}"></span></div>
 <div class="bar"><i id="fill${i}"></i></div></div>`).join('')}</div>`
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
 if(m.steps)$('#addition').textContent=t.choice===challenge.good?challenge.options[t.choice]:'';
 if(m.id==='context'){
  if(s===1)$('#clue').textContent=contextClues[t.choice]||'Pick a clue to put it here.';
  if(s===2){$$('[data-message]').forEach((el,i)=>el.classList.toggle('dim',i<4-t.window));$('#winLabel').textContent=t.window+' of 4';$('#where').textContent=t.window===4?'The place is visible · Willow Bridge':'The place is outside the window.'}
 }
 if(m.id==='predict'&&s){
  const p=odds(t.n,s===1?1:t.temp);
  p.forEach((v,i)=>{
   $('#percent'+i).textContent=v<.0005?'<0.1%':(v*100).toFixed(1)+'%';
   $('#fill'+i).style.width=v*100+'%';
   if(s===1){$('#num'+i).textContent=t.n[i];$(`[data-act=add][data-id="${i}"]`).disabled=t.n[i]>=20;$(`[data-act=subtract][data-id="${i}"]`).disabled=t.n[i]<=1}
  });
  if(s===1)$('#total').textContent=t.n.reduce((a,b)=>a+b,0)+' examples';
  if(s===2){
   $('#tempLabel').textContent=t.temp.toFixed(1);
   $('#draws').innerHTML=t.draws.length?`<div class="beads" aria-hidden="true">${t.draws.map((i,n)=>`<i style="background:${colors[i]};animation-delay:${n*14}ms"></i>`).join('')}</div><div class="counts">${words.map((w,i)=>`<span style="color:${colors[i]}">${t.draws.filter(v=>v===i).length} ${w}</span>`).join('')}</div>`:`<p class="fine">Each draw starts with “The sky turns …”</p>`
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
function updateControls(){syncDemo();$('#responses').innerHTML=answers();record()}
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
  case 'add':case 'subtract':t.n[i]=Math.min(20,Math.max(1,t.n[i]+(act==='add'?1:-1)));t.draws=[];updateControls();chime();return;
  case 'reset-counts':t.n=[3,6,1];t.draws=[];updateControls();chime();return;
  case 'draw':{
   const p=odds(t.n,t.temp);
   t.draws=Array.from({length:30},()=>{const r=Math.random();return r<p[0]?0:r<p[0]+p[1]?1:2});
   updateControls();chime('good');return}
  case 'continue':
   if(!(challenge.test?challenge.test():t.choice===challenge.good))return;
   t.step++;t.choice=-1;
   if(t.step===1&&m.id==='map')t.pos=[30,38];
   if(t.step===3){
    if(!finished(m.id))db.done.push(m.id);
    delete db.trials[m.id];db.last=Object.keys(db.trials).at(-1)||'';save();chime('win')
   }else {record();chime('tap')}
   nextPage();break;
  case 'back':t.step=Math.max(0,t.step-1);t.choice=-1;t.draws=[];if(t.step===0){t.pos=[30,38];t.n=[3,6,1]}if(t.step===1){t.window=2;t.temp=1}record();nextPage();break
 }
}
document.addEventListener('input',e=>{
 if(!here.startsWith('play/'))return;
 const t=trial,n=+e.target.value;
 switch(e.target.id){
  case 'temp':t.temp=n;t.draws=[];break;
  case 'windowSize':t.window=n;break;
  case 'pos0':case 'pos1':t.pos[+e.target.id.slice(-1)]=n;break;
  default:return
 }updateControls()
});
function summary(m){
 const all=count()===9;
 const better=m.steps?[m.base,...m.steps.map(q=>q.options[q.good])].join(' '):'';
 const next=missions.slice(missions.indexOf(m)+1).find(x=>!finished(x.id))||byID(nextID());
 const head=m.id==='proof'?'The room is still pending.':m.id==='predict'?'You trained a tiny model.':m.id==='context'?'One clue changed the answer.':m.id==='memory'?'You traced a memory.':m.id==='map'?'You moved the match.':m.id==='tools'?'Booking confirmed.':m.id==='dinner'?'Dinner is sorted.':m.id==='email'?'A clear, kind no.':'Ten minutes to spare.';
 return `<section class="debrief"><div class="finishline"><button data-act="inspect" data-id="${m.id}" class="prize" title="View your keepsake in 3D" aria-label="View your earned keepsake in 3D">${sparkles(12)}${miniature(m.id)}<i>${cubeIcon}3D</i></button><div><div class="eyebrow">Mission complete · ${count()} of 9</div><h1>${head}</h1><button class="treasure-link textbtn" data-act="progress">${ico('spark',17)} Keepsake collected · View flight log</button></div></div>
 ${m.steps?`<h2>Compare the replies</h2><p class="fine">Written examples of what an assistant might say. Actual replies will vary.</p>
 <div class="compare"><div><div class="smallhead">Before</div><p>${m.before}</p></div><div><div class="smallhead">After</div><p>${m.after}</p></div></div>
 <details><summary>Your finished prompt</summary><p>${better}</p><button class="textbtn" data-act="copyBuilt">${ico('copy',17)}Copy prompt</button></details>`:''}
 ${m.id==='proof'?item('Corrected summary','The launch review is Friday at 3 pm. Room 4 was requested and has yet to be confirmed.'):''}
 ${all?'<h2 class="allclear">All nine missions complete</h2>'+constellation():''}
 <div class="lessons"><div><h3>What holds up</h3><p>${m.takeaway}</p></div><div><h3>What can change</h3><p>${m.variable}</p>
 ${m.probe?`<a class="textbtn" href="#check/${m.probe}">${ico('lab',18)}${m.probe==='file'?'Try the boarding pass test':'Test this in your AI app'}</a>`:''}</div></div>
 ${m.template?`<div class="reuse"><label for="template">Make it yours</label><p class="fine">Edit the bracketed details before you copy. Edits stay on this screen.</p><textarea id="template" rows="4">${esc(m.template)}</textarea><button class="btn glass small" data-act="copyTemplate">${ico('copy',18)}Copy template</button></div>`:''}
 ${m.id==='predict'?`<a href="#workshop" class="bonus"><span>${ico('spark',25)}</span><div><div class="smallhead">Bonus lab · Word engine</div><h3>Train on your own sentences</h3><p>See every choice a tiny text generator makes.</p></div><strong class="btn glass small">Open lab</strong></a>`:''}
 ${lessonUpdate(m)}
 <details><summary>Sources & further reading</summary><div class="sources">${m.sources.map(cite).join('')}</div></details>
 <div class="actions"><a class="btn primary" href="${all?'#check':'#play/'+next.id}">${ico(all?'lab':'play',18)}${all?'Try model check':'Next mission'}</a>
 <button class="btn glass" data-act="restart">Play again</button><a class="textbtn" href="#explore">Mission library</a></div></section>`
}
