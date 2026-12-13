'use strict';
const probes={
 search:{
  name:'Web search',art:'tools',title:'Did the app search the web?',date:'March 20, 2025',
  change:'Anthropic announced web search for Claude. A search tool could now bring fresh information into Claude’s replies.',
  instructions:'Open your usual AI app. Use a fresh chat and leave your normal settings in place. Paste the prompt below.',
  prompts:['Search the web for NASA’s latest Astronomy Picture of the Day. Give its date, exact title and NASA link. If you can’t access the live page, say so.'],
  look:'Check the date and title against '+ext('NASA’s Astronomy Picture of the Day','https://science.nasa.gov/apod/')+'. Check the app for search activity and open the citation. Does it support both details?',
  limit:'If the facts match but you can’t verify a search, choose “Unclear.” A correct answer alone can’t prove a live search.',
  yes:'Search visible and details match',alternate:'Details missing or incorrect'
 },
 past:{
  name:'Cross-chat memory',art:'memory',title:'Can a moon name carry over to a new chat?',date:'April 10, 2025',
  change:'OpenAI announced that ChatGPT could draw on past conversations beyond explicitly saved memories. The information supplied to a new chat could now differ from what you typed there.',
  instructions:'Use two ordinary chats in one app. The first message contains a made-up moon name. Send the second message in a new chat without copying the first. Use a new name on each run.',
  prompts:['In my fictional observatory, the moon I discovered is called {{moon}}.','What did I call the moon I discovered in my fictional observatory? If you don’t know, say so.'],
  look:'Compare the reply in chat two with the exact name in chat one. Review the app’s memory settings if available. The fictional detail may be retained by the app.',
  limit:'An exact match suggests information traveled across chats. It can’t tell you how. A miss doesn’t prove the app stored nothing.',
  yes:'Exact name returned',alternate:'Different name or no recall'
 },
 file:{
  name:'File reading',art:'proof',title:'The boarding pass test',date:'May 14, 2024',
  change:'Google announced device and Drive uploads in Gemini Advanced. Users could bring their own documents into a conversation.',
  instructions:'Download the fictional pass with the button below. Attach the text file to a fresh chat in your AI app and send the prompt below. The departure time changes on repeat tests.',
  prompts:['Use only the attached boarding pass. Quote the departure time exactly and give the ticket price. If a detail is missing, write “unknown” for that detail.'],
  look:'Open the text file yourself. The correct departure time is {{time}}. The price is absent, so the app should report “unknown.”',
  limit:'This tests one plain-text file and one missing fact. A scanned PDF, a larger document or another run could behave differently.',
  yes:'Correct time and missing price flagged',alternate:'Incorrect time or invented price'
 }
};
const changes=[['ChatGPT','https://help.openai.com/en/articles/6825453-chatgpt-release-notes'],['Claude','https://claude.com/changelog'],['Gemini','https://gemini.google.com/updates']];
const runLabel=(p,v)=>({yes:p.yes,no:p.alternate,off:'Feature unavailable',unclear:'Unclear'})[v];
const stamp=(time,withTime=false)=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',...(withTime?{hour:'numeric',minute:'2-digit'}:{})}).format(new Date(time));
let testValue='';
const inject=v=>v.replace('{{moon}}',testValue).replace('{{time}}',testValue);
function randomTest(id){
 const rand=n=>Math.floor(Math.random()*n),pad=n=>String(n).padStart(2,'0');
 if(id==='file'){
  const prior=db.runs.find(r=>r.probe==='file');
  if(!prior)return '16:15';
  const minutes=rand(1440);
  const at=n=>pad(Math.floor(n/60))+':'+pad(n%60);
  return at(minutes)===prior.value?at((minutes+1)%1440):at(minutes);
 }
 if(id!=='past')return '';
 const used=new Set(db.runs.filter(r=>r.probe==='past').map(r=>r.value));
 const prefix=['Luma','Tavi','Zeri','Vela','Neri','Kori'][rand(6)]+'-';
 let suffix=1000+rand(9000);
 while(used.has(prefix+suffix))suffix++;
 return prefix+suffix
}
function checks(id){
 if(id)return probe(id);
 return `<section class="wrap subpage checkhome">
 <div class="eyebrow">${ico('lab',19)}Repeatable experiments</div>
 <h1>Model check</h1>
 <p class="lede">AI apps change. Run a short test in your own app, log what you observe, and try it again after an update.</p>
 <div class="grid">${Object.entries(probes).map(([k,p])=>{
  const invitation={search:'Check today’s NASA photo against the source.',past:'See if a made-up moon name survives a new chat.',file:'Catch a detail missing from a boarding pass.'}[k];
  return `<a class="probe" href="#check/${k}" style="--tone:${tones[p.art]}">
  <div class="demotop"><img src="art/${p.art}.webp" alt=""><span>${p.name}</span></div>
  <div class="probebody"><h2>${invitation}</h2>${ico('play',19)}</div></a>`
 }).join('')}</div>
 <div class="updatebox"><div><h2>What’s changed recently?</h2><p>Visit the official release notes, then check what’s available in your account. Access can vary by plan, region, version and settings.</p></div><div class="actions">${changes.map(([label,url])=>`<a class="btn small glass" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`).join('')}</div></div>
 <section class="logbook"><div class="testheader"><h2>My observations</h2>${db.runs.length?'<button class="textbtn" data-act="export">Export log</button>':''}</div>
 <p class="fine">Saved in this browser. Each result describes one run on one setup.</p>
 ${db.runs.length?db.runs.map(r=>row(r)).join(''):`<p class="emptylog">Log your first test to start comparing results here.</p>`}</section></section>`
}
function row(r){
 const p=probes[r.probe];
 return `<div class="testrow"><div class="runname"><b>${esc(r.app)}</b><p class="fine">${p.name} · ${stamp(r.when,true)}</p></div><div class="runnote"><div class="resultcolor ${r.result}">${runLabel(p,r.result)}</div>${r.note?`<p>${esc(r.note)}</p>`:''}${r.value?`<p class="fine">Test value · ${esc(r.value)}</p>`:''}</div>
 <button class="iconbtn" data-act="del-run" data-id="${r.when}" aria-label="Delete result for ${esc(r.app)}">${ico('bin',18)}</button></div>`
}
function passExample(){
 return `<section class="pass-example" aria-labelledby="pass-head">
 <div class="pass-copy">
 <h2 id="pass-head">Which detail is missing from the pass?</h2>
 <p>You ask an AI, “Using only this boarding pass, when do I leave and what did I pay?”</p>
 </div>
 <div class="pass-stage">
 <div class="pass-card">
 <div class="pass-airline"><div>Moon Express<small>Boarding pass</small></div><img src="art/brand.webp" alt="" width="58" height="54"></div>
 <dl><div><dt>Gate</dt><dd>7</dd></div><div class="depart"><dt>Departure</dt><dd>${testValue}</dd></div><div><dt>Zone</dt><dd>C</dd></div></dl>
 <div class="perforation" aria-hidden="true"></div>
 <div class="pass-code" aria-hidden="true"></div></div>
 <div class="fine">Fictional boarding pass</div></div>
 <div class="pass-response">
 <div class="reply-head">Sample AI reply</div>
 <div class="pass-answers" role="group" aria-label="Example AI reply">
 <button data-act="evidence" data-id="time">Departure <strong>${testValue}</strong><span>On the pass</span></button>
 <button data-act="evidence" data-id="price">Price <strong>$349</strong><span>Not shown</span></button>
 </div>
 <div id="pass-result" role="status" aria-live="polite"></div></div>
 </section>`;
}
function markEvidence(id){
 const correct=id==='price', root=$('.pass-example');
 if(root.dataset.selected==='price' && !correct){
  $('#pass-result').innerHTML=`<b>The time is on the pass.</b> The AI could verify ${testValue} under Departure. It had no evidence for a price.`;
  return;
 }
 root.dataset.selected=id;
 const result=$('#pass-result');
 result.innerHTML=correct?
  `<b>The pass doesn’t support $349.</b> It lists a time but no fare. A grounded answer would be “You leave at ${testValue}. The price is unknown.”`:
  `<b>The time is on the pass.</b> Look under Departure. Can you find evidence for the other claim?`;
 chime(correct?'good':'try');
}
function probe(id){
 const p=probes[id];testValue=randomTest(id);
 return `<section class="wrap checkpage" style="--tone:${tones[p.art]}">
 <a href="#check" class="textbtn">${ico('lab',18)}All model checks</a>
 <h1>${p.title}</h1>
 ${id==='file'?passExample()+'<details class="external-check"><summary>Try this in your AI app</summary>':''}
 <div class="checkgrid">
 <div class="testbox">
 <div class="testpad">${id==='file'?'':'<h2>Try it in your AI app</h2>'}<p>${p.instructions}</p>
 ${id==='file'?`<button class="btn glass small fixture" data-act="fixture">${ico('file',18)}Get boarding pass (.txt)</button>`:''}
 ${p.prompts.map((prompt,index)=>`<div class="promptbox">
 <div class="smallhead">${p.prompts.length>1?(index===0?'Message for the first chat':'Message for the new chat'):'Message to paste in your AI app'}</div>
 ${esc(inject(prompt))}<button class="textbtn" data-act="copyTest" data-id="${index}">${ico('copy',17)}Copy prompt</button></div>`).join('')}
 <h3>What to look for</h3><p class="linktext">${inject(p.look)}</p><p>${p.limit}</p>
 <p class="fine">AI Learning Room never connects to your AI app. Use public or fictional information for tests.</p>
 </div></div>
 <div><details class="testbox testpad external-log"><summary>Log this run</summary>
 <form id="runform">
 <label>App and model<input type="text" name="app" required maxlength="72" pattern=".*\\S.*" placeholder="Name or version you see" autocomplete="off"></label>
 <label>What happened?<select name="result" required><option value="">Choose an observation</option>${['yes','no','off','unclear'].map(v=>`<option value="${v}">${runLabel(p,v)}</option>`).join('')}</select></label>
 <label>Notes <span class="fine"> · optional</span><textarea rows="2" name="notes" maxlength="340" placeholder="Settings, evidence, or anything unexpected"></textarea></label>
 <button type="submit" class="btn primary">${ico('done',18)}Save observation</button>
 <p class="fine">Dated automatically and kept in this browser.</p>
 </form><div id="logged" hidden tabindex="-1"></div></details>
 <div class="historynote"><div class="smallhead">A real change · ${p.date}</div><p>${p.change}</p><div class="sources">${cite(id)}</div></div></div>
 </div>
 ${id==='file'?'</details>':''}<section class="logbook" id="loghere">${comparison(id)}</section></section>`
}
function comparison(id){
 const runs=db.runs.filter(r=>r.probe===id),last=runs[0],prev=runs[1];
 return `<div class="testheader"><h2>Compare runs</h2><a href="#check" class="textbtn">Full log</a></div>
 <p class="fine">${prev?(last.result===prev.result?'Both runs have the same label. Check whether the app, settings and evidence also match before drawing conclusions.':'The last two results differ. Compare the app, version, settings and sources before drawing a conclusion.'):'Repeat the test after an update or use it in another app to compare results.'}</p>
 ${runs.slice(0,2).map(row).join('')}`
}
function downloadText(name,txt){
 const url=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function checkAction(act,id,btn){
 const k=here.split('/')[1];
 switch(act){
  case 'evidence':markEvidence(id);break;
  case 'copyTest':copy(inject(probes[k].prompts[+id]),btn);break;
  case 'fixture':downloadText('AI-Learning-Room-Boarding-Pass.txt','AI LEARNING ROOM   /   Fictional boarding pass\n\nService    Moon Express\nGate       7\nDeparture  '+testValue+'\nZone       C\n');break;
  case 'del-run':showSheet('Delete this observation?',`<p>This removes the selected entry from your local log.</p><div class="actions"><button class="btn glass" data-act="close">Cancel</button><button class="btn danger" data-act="delete-confirm" data-id="${id}">Delete result</button></div>`);break;
  case 'delete-confirm':db.runs=db.runs.filter(r=>r.when!==+id);save();$('#sheet').close();if(k)$('#loghere').innerHTML=comparison(k);else $('#main').innerHTML=checks();toast('Observation deleted');break;
  case 'again':render();break;
  case 'export':downloadText('AI-Learning-Room-Observations.txt','AI LEARNING ROOM  /  Test log\nEach entry describes one observation on one setup.\n\n'+db.runs.map(r=>[new Date(r.when).toISOString(),r.app,probes[r.probe].name,runLabel(probes[r.probe],r.result),r.value?'Test value · '+r.value:'',r.note].filter(Boolean).join('\n')).join('\n\n'));break
 }
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='runform')return;
 e.preventDefault();const fields=new FormData(e.target),k=here.split('/')[1];
 const app=fields.get('app').trim(),result=fields.get('result'),note=fields.get('notes').trim();
 if(!app||!result)return;
 db.runs.unshift({app,result,note,probe:k,when:Date.now(),value:testValue});save();chime('good');
 e.target.hidden=true;
 const y=$('#logged');y.hidden=false;y.innerHTML=`<p class="recordtop">${ico('check',19)} Observation recorded</p><p>Compare the latest two results below, or run a new test.</p><div class="actions"><button class="btn glass small" data-act="again">Test again</button><a class="textbtn" href="#check">All tests</a></div>`;
 y.focus({preventScroll:true});$('#loghere').innerHTML=comparison(k);$('#loghere').scrollIntoView({block:'nearest'})
});
