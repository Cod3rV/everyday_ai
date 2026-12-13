'use strict';
// These activities use local, fictional records. The exercise state is safe to
// serialize and the markup only contains authored text and computed numbers.
function evidenceScene(t,id){
 const s=t.step, m=t.memo||{}, selected=m['ev'+s];
 if(id==='proof')return evReview(s,selected);
 if(id==='tools')return evBooking(s,selected,m.evReceipt||[]);
 return s===2?evWeights(m.evModes||[]):evColor(s,selected)
}
function evidenceAct(t,id,action,value){
 const m=t.memo||(t.memo={}), s=t.step;
 if(id==='memory'&&s===2&&action==='weight-demo'&&['chat','train'].includes(value)){
  // The last mode is the one displayed. Returning to either mode restores
  // the same experiment, without applying a second update to the model.
  m.evModes=[...(m.evModes||[]).filter(x=>x!==value),value];
  return;
 }
 if(action!==({proof:'verdict',tools:'inspect-record',memory:'trace-color'})[id])return;
 if(id==='tools'&&s===2){
  const picked=m.evReceipt||[];
  if(['seat','payment'].includes(value)){
   m.evReceipt=picked.includes(value)?picked.filter(x=>x!==value):[...picked,value];
   m.ev2=undefined;
  }else m.ev2=value;
  return;
 }
 m['ev'+s]=value
}
function evPick(action,value,content,selected,extra=''){
 return `<button type="button" class="pick ${extra}" data-lab="${action}" data-value="${value}" aria-pressed="${selected}">${content}</button>`
}
function evReview(s,selected){
 const expected=['conflict','unknown','support'][s], ready=selected===expected;
 const phrases=['Thursday','Room 4 is confirmed.','3 pm'];
 const edits=['Friday','Room 4 was requested.','3 pm'];
 const mark=i=>{
  const text=i<s?edits[i]:phrases[i];
  return i===s?`<mark class="ink-change ev-active">${text}</mark>`:text
 };
 const source=['Friday','I’ve requested Room 4.','3 pm'];
 const cite=i=>ready&&s===i?`<strong class="ev-source">${source[i]}</strong>`:source[i];
 const reasons=[
  '<b>Contradicted.</b> The note says Friday. Thursday needs to change.',
  '<b>Unclear.</b> The organizer requested Room 4. We need the venue’s reply to know if it was approved or denied.',
  '<b>Supported.</b> The note gives the exact start time. You can keep 3 pm.'
 ];
 const hints=[
  'The note names the day. Compare it with Thursday in the draft.',
  selected==='support'?'A request tells you which room the organizer wants. Does the note include a reply?':'A rejection would contradict the draft. Does the note say the request was denied?',
  'The first sentence gives a time as well as a date. Does the time match?'
 ];
 return {
  title:['Check the day in the AI draft','Check the claim that Room 4 is booked','Check the start time'][s],
  context:s===0?'You’re about to send a team email. Use the organizer’s note to judge each highlighted detail.':'',
  html:`<div class="sheetlet ev-review">
   <div class="caption">${ico('file',16)} Organizer’s note</div>
   <div>The launch review is on ${cite(0)} at ${cite(2)}. ${cite(1)}</div>
   <div class="ev-rule"><div class="caption">${ico('spark',16)} ${s?'Revised AI draft':'AI draft'}</div>
   <div>The launch review is on ${mark(0)} at ${mark(2)}. ${mark(1)}</div></div>
  </div>
  <div class="picks ev-verdict" role="group" aria-label="Verdict on the ${['date','room booking','start time'][s]}">
   ${[['support','Supported'],['conflict','Contradicted'],['unknown','Unclear']].map(([k,v])=>evPick('verdict',k,v,k===selected)).join('')}
  </div>`,
  ready,retry:!!selected&&!ready,feedback:ready?reasons[s]:selected?hints[s]:'',
  next:['Check the room','Check the time'][s]
 }
}
function evBooking(s,selected,picked){
 const ready=s===2?picked.includes('seat')&&picked.includes('payment'):selected===['draft','wait'][s];
 const fields=[
  [['to','To','Clay Studio'],['draft','Status','Draft'],['request','Message','I’d like to reserve one spot for Saturday at 10 am.']],
  [['received','Request','Received'],['slot','Class','Saturday at 10 am'],['wait','Status','Waiting list only']],
  [['number','Reference','Booking K42'],['seat','Reservation','1 seat confirmed'],['payment','Payment','Due on arrival']]
 ][s];
 const hints={
  to:'The address shows where the message would go. Look for the sending status.',
  request:'That’s what you want to book. Has the app sent the message?',
  received:'The studio has your request. Check its status to see whether you got a seat.',
  slot:'That’s the class time. It doesn’t tell you if you got in.',
  number:'The reference identifies your booking. Other lines tell you whether you have a seat and when to pay.'
 };
 const why=[
  '<b>Draft only.</b> The assistant wrote the message. The app still needs to send it.',
  '<b>You’re on the waiting list.</b> The studio received the request, but you don’t have a seat yet.',
  '<b>You have one seat.</b> Bring a way to pay when you arrive.'
 ];
 const row=([key,label,body])=>{
  const on=s===2?picked.includes(key):selected===key;
  return evPick('inspect-record',key,`<span class="ev-field">${label}</span><span>${body}</span>
   <span class="ev-indicator${s===2?' ev-square':''}" aria-hidden="true">${on?ico('done',16):''}</span>`,on,'ev-entry')
 };
 let feedback='';
 if(ready)feedback=s===2&&selected==='number'?'K42 identifies the booking. Your two selected lines confirm a seat and show that payment is still due.':why[s];
 else if(Object.hasOwn(hints,selected))feedback=hints[selected];
 else if(s===2&&picked.length)feedback=picked.includes('seat')?'One seat is yours. When do you pay?':'Payment is due at the studio. Which line confirms a seat?';
 return {
  title:['Which field shows whether the app sent the request?','Which line tells you if you got a seat?','Which two lines show what’s confirmed and what’s still due?'][s],
  context:['You asked an AI assistant to book a pottery class.','Your app sent the message. The pottery studio replied.','The studio sent an update for Saturday’s class.'][s],
  html:`<div class="sheetlet ev-ticket" role="group" aria-label="${s===2?'Select two booking details':'Select a detail'}">
    <div class="caption">${ico(s?'file':'case',17)} ${['Outgoing message','Clay Studio · Booking desk','Clay Studio · Pottery class'][s]}</div>
    <div class="ev-fields">${fields.map(row).join('')}</div>
   </div>`,
  ready,retry:!!selected&&!ready,feedback,
  next:['See the studio’s reply','Open the updated record'][s]
 }
}
function evColor(s,selected){
 const ready=selected===(s?'saved':'you');
 const notes=[
  ['saved','Saved preference from the app','Favorite color · teal'],
  ['you','You',s?'Pick a color for my journal.':'My favorite color is teal. Pick a color for my journal.'],
  ['assistant','Assistant',s?'Try teal.':'How about teal?']
 ];
 return {
  title:s?'Where did “teal” come from in this new chat?':'Which message told the assistant your favorite color?',
  html:`<div class="ev-stream" role="group" aria-label="Find the source of the color">
   ${notes.slice(s?0:1).map(([key,speaker,line])=>
    evPick('trace-color',key,`<span class="ev-speaker">${key==='saved'?ico('mark',15):key==='assistant'?ico('spark',16):''}${speaker}</span><span>${line}</span>`,selected===key,'ev-bubble ev-'+key)
   ).join('')}
  </div>`,
  ready,retry:!!selected&&!ready,
  feedback:ready?s?'<b>The app supplied a saved preference.</b> The model could use it in a fresh chat without any new training.':'<b>You told it in this chat.</b> The reply alone can’t tell you whether the app saved the color for later.':
   selected==='assistant'?'That’s the reply. Which earlier detail could the assistant have used?':
   selected?'Your new message doesn’t name a color. What else did the app supply?':'',
  next:s?'Explore training':'Open a new chat'
 }
}
function evWeights(modes){
 const mode=modes.at(-1), trained=mode==='train',ready=modes.includes('train')&&modes.includes('chat');
 // Two independent coefficients. Each example activates one parameter with
 // target 1. Take a gradient step of size 0.5 on 0.5 * (w - 1)^2.
 const examples=[['Teal','teal',.2],['Red','red',.4]];
 const rows=examples.map(([label,key,start])=>{
   const w=trained?start-.5*(start-1):start;
   return `<div class="ev-weight">
     <span class="ev-word"><i class="ev-${key}" aria-hidden="true"></i>${label}</span>
     <div class="ev-bar" aria-hidden="true"><i class="ev-${key}" style="width:${100*w}%"></i></div>
     <span class="ev-number">${mode?`<span>${start.toFixed(2)} to </span>`:''}<b>${w.toFixed(2)}</b></span>
    </div>`
 }).join('');
 return {
  title:'Which action changes the model itself?',
  context:'Show this tiny model the journal examples two ways. Each test starts with the same two adjustable numbers, called weights.',
  html:`<div class="sheetlet ev-demo">
    <div class="caption">Two examples</div>
    <div class="ev-pairs"><span>“I like teal.”</span> <span>“Try a teal journal.”</span></div>
    <div class="ev-pairs"><span>“I like red.”</span> <span>“Try a red journal.”</span></div>
    <div class="ev-rule">
     <div class="caption">${trained?'Weights after training':mode==='chat'?'Weights after adding to chat':'Starting weights'}</div>${rows}
    </div>
   </div>
   <div class="picks" role="group" aria-label="Compare both uses of the examples">
    ${evPick('weight-demo','chat','Add to chat',mode==='chat')}
    ${evPick('weight-demo','train','Fine-tune model',trained)}
   </div>`,
  ready,retry:false,
  feedback:ready?'<b>Only fine-tuning changed the weights.</b> That’s extra training. A chat message or saved preference can guide a reply while the weights stay the same.':
   trained?'Fine-tuning is extra training. It adjusted both weights. Try adding the same examples to a fresh chat.':
   mode==='chat'?'The model can use the examples in this chat. Its weights stayed the same. Try fine-tuning to compare.':''
 }
}
