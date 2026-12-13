'use strict';
const daily=[
 {id:'dinner',title:'Fridge remix',teaser:'Turn leftover pasta into dinner without a grocery run.',
  takeaway:'“Only” sets an ingredient limit. The serving size, time and cookware give you a checklist for the recipe. The format changes how you read it.',
  template:'Suggest a dinner using only [ingredients on hand]. Serve [number of people] in [time available] using [kitchen equipment]. Include amounts and cooking times. Use [preferred format].'},
 {id:'email',title:'Inbox rescue',teaser:'Decline an invitation without promising a follow-up.',
  takeaway:'Choose the commitment yourself, then let AI help with the wording.',
  template:'Draft a reply to [recipient] about [request]. My decision is [decision and reason]. Avoid [promises or details to leave out]. Set the tone to [warm or formal]. Write two sentences. Open with thanks.'},
 {id:'plan',title:'Clear the clutter',teaser:'Help AI plan your next 30 minutes and catch a timing error.',
  takeaway:'Give AI a time budget, name what can wait and check the total yourself.',
  template:'Plan the next [time available]. Here are my tasks and time estimates — [tasks and minutes]. Start with [top priority]. Reserve [minutes] for [purpose]. If time runs short, defer [flexible tasks]. Show time blocks, spare minutes and anything left over.'}
];
const food='cooked pasta, cherry tomatoes, garlic and olive oil.';
function kitchen(t){
 const {phrase,servings,time,pans,format}=t.memo;
 const n=[1,2,4].includes(servings)?servings:2, mins=[15,20,30].includes(time)?time:15;
 const pan=pans===2?2:1, steps=format!=='paragraph';
 const intro='Suggest a dinner using only '+food;
 const limits=`Serve ${n} ${n===1?'person':'people'} in ${mins} minutes or less with ${pan===1?'one pan.':'up to two pans.'}`;
 const layout=steps?'Give three numbered steps with amounts and cooking times.':'Give one paragraph with amounts and cooking times.';
 const lines=[
  `Warm ${({1:'½',2:1,4:2})[n]} tbsp olive oil in a large skillet. Stir in ${n===4?'2 minced garlic cloves':'1 minced garlic clove'} for 30 seconds.`,
  `Add ${({1:'½ cup',2:'1 cup',4:'2 cups'})[n]} halved cherry tomatoes and cook for 5 minutes, pressing them into a sauce.`,
  `Toss in ${({1:'1½',2:3,4:6})[n]} cups cooked pasta for about 3 minutes, until hot.`
 ];
 return {n,mins,pan,steps,intro,limits,layout,lines,phrase:['using','using only'].includes(phrase)?phrase:''}
}
function dinnerResult(t){
 const {intro,limits,layout,lines,steps}=kitchen(t);
 return {headline:'Your dinner prompt is ready.',prompt:[intro,limits,layout].join(' '),reply:steps?lines.map((line,i)=>(i+1)+'. '+line).join('\n'):lines.join(' ')}
}
function dinnerAct(t,id,action,value){
 const v=t.memo;
 if(action==='phrase')v.phrase=value;
 if(action==='format')v.format=value;
 if(['time','pans','servings'].includes(action)){v[action]=Number(value);v.changed=action}
}
function dinnerScene(t){
 const {n,mins,pan,steps,intro,limits,layout,lines,phrase}=kitchen(t);
 const prompt=line=>`<div class="sheetlet dinner-draft"><span class="caption">${ico('file',16)} Your prompt</span><div id="dinnerText">${line}</div></div>`;
 const pair=(key,options,sel)=>`<fieldset class="picks dinner-pair" aria-labelledby="question" aria-describedby="dinnerText">${options.map(([value,label])=>`<label class="pick"><input type="radio" name="${key}" data-lab="${key}" value="${value}" ${sel===value?'checked':''}>${label}</label>`).join('')}</fieldset>`;
 if(!t.step){
  const ready=phrase==='using only';
  const slot=phrase?`<mark class="ink-change">${phrase}</mark>`:'<span class="dinner-blank"><span class="visuallyhidden">missing phrase</span></span>';
  return {title:'Which phrase rules out extra ingredients?',context:'The AI suggested adding Parmesan. You have none, and the store is closed.',
   html:prompt('Suggest a dinner '+slot+' '+food)+pair('phrase',[['using','using'],['using only','using only']],phrase),
   feedback:ready?'<b>“Only” sets a limit.</b> You’ve told the AI to stick to the list. Check the recipe for extras before you cook.':phrase?'<b>Parmesan could still sneak in.</b> “Using” asks for these ingredients but leaves room for others.':'',
   retry:!!phrase&&!ready,ready,next:'Set dinner limits'}
 }
 if(t.step===1){
  const select=(key,label,opts,val)=>`<label>${label}<select data-lab="${key}">${opts.map(([v,text])=>`<option value="${v}" ${v===val?'selected':''}>${text}</option>`).join('')}</select></label>`;
  const feedback={
   servings:({1:'Check the amounts in the reply. A recipe for two would make an extra portion.',2:'A recipe for four would make twice what you need.',4:'A recipe for two would feed only half your group.'})[n],
   time:`A ${mins+5}-minute recipe would take 5 minutes too long.`,
   pans:pan===1?'A separate pot for the sauce would break your one-pan limit.':'A one-pan recipe still fits. You’ve allowed a second pan if needed.'
  }[t.memo.changed]||'';
  return {title:'What works for dinner tonight?',
   html:prompt(intro+' <mark class="ink-change">'+limits+'</mark>')+`<div class="dinner-choices">${select('servings','Servings',[[1,'1 person'],[2,'2 people'],[4,'4 people']],n)}${select('time','Time limit',[[15,'15 min'],[20,'20 min'],[30,'30 min']],mins)}${select('pans','Cookware',[[1,'1 pan'],[2,'Up to 2 pans']],pan)}</div>`,
   feedback,ready:true,next:'Use these limits'}
 }
 const format=['steps','paragraph'].includes(t.memo.format)?t.memo.format:'';
 return {title:'Which format is easier to cook from?',
  html:prompt(intro+' '+limits+(format?' <mark class="ink-change">'+layout+'</mark>':''))+pair('format',[['paragraph','One paragraph'],['steps','3 numbered steps']],format)+
   `<div class="dinner-example" aria-live="polite"><span class="caption">${format?'Sample reply':'Before you choose'}</span>${format&&steps?'<ol>'+lines.map(l=>'<li>'+l+'</li>').join('')+'</ol>':lines.join(' ')}</div>`,
  feedback:format?(steps?'Numbered steps separate the actions.':'A paragraph keeps the recipe together.')+' The amounts and cooking times stay the same.':'',ready:!!format}
}
