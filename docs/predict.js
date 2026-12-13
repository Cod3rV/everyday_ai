'use strict';
const words=['pink','blue','gold'];
function odds(n,temp=1){
 const scores=n.map(x=>x**(1/temp)),total=scores.reduce((a,b)=>a+b,0);
 return scores.map(s=>s/total)
}
const totalOf=t=>t.n.reduce((a,b)=>a+b,0);
const goldLimit=t=>Math.max(20,1+t.n[0],1+t.n[1]);
const goldLeads=t=>t.n[2]>Math.max(t.n[0],t.n[1]);
const percent=v=>v>0&&v<.0001?'&lt;0.01%':+(100*v).toFixed(2)+'%';
const wordCount=(draws,i)=>draws.filter(d=>d===i).length;
function observedCell(draws,i){
 if(!draws.length)return '—';
 const count=wordCount(draws,i);
 return `<strong>${percent(count/draws.length)}</strong><small>${count} of ${draws.length}</small>`
}
function drawRound(t,random=Math.random){
 const p=odds(t.n,t.temp);
 t.previousGold=t.draws.length?wordCount(t.draws,2):null;
 t.sampled=true;
 t.draws=Array.from({length:30},()=>{const r=random();return r<p[0]?0:r<p[0]+p[1]?1:2})
}
function sampleSummary(t){
 const seen=wordCount(t.draws,2),previous=t.previousGold;
 const expected=+(30*odds(t.n,t.temp)[2]).toFixed(1);
 if(previous!=null){
  if(seen===previous)return `Gold appeared <strong>${seen} ${seen===1?'time':'times'} in both rounds</strong>. Random draws can give the same count twice. The odds stayed fixed.`;
  return `Gold appeared <strong>${previous} ${previous===1?'time':'times'} last round and ${seen} this round</strong>. Its chance per draw stayed the same.`
 }
 return `Blue and pink still have a chance on every draw. You got <strong>${seen} gold ${seen===1?'ending':'endings'}</strong>. You’d expect about ${expected} in 30 draws on average.`
}
function predictAct(t,id,act,value){
 if(act==='pick')t.memo.pick=+value;
 if(act==='draw'){drawRound(t);return}
 if(act==='remove'||act==='add'||act==='reset'||act==='temperature'){
  if(act==='reset')t.n=[3,6,1];
  if(act==='temperature')t.temp=+value;
  if(act==='add'||act==='remove')t.n[2]=Math.max(1,Math.min(goldLimit(t),t.n[2]+(act==='add'?1:-1)));
  t.draws=[];t.previousGold=null
 }
}
function predictScene(t){
 const pick=t.memo.pick,chosen=words[pick],s=t.step,counts=t.n,total=totalOf(t);
 if(!s){
  const list=words.map((word,i)=>`<button type="button" class="pick word-button paint-${i}" data-lab="pick" data-value="${i}" aria-pressed="${pick===i}"><span class="swatch">${word}</span>
    <span class="word-dots" aria-hidden="true">${('<i></i>').repeat(counts[i])}</span><span class="word-count">${counts[i]} of ${total}</span></button>`).join('');
  return {title:'Which ending is most likely?',context:'This tiny model learns by counting how often each ending appears in 10 example sentences.',
   html:`<div class="sheetlet forecast">The sky turns ${chosen?`<strong class="paint-${pick} swatch">${chosen}</strong>`:'<span class="word-space"><span class="visuallyhidden">blank</span></span>'}.</div><div class="stacked-picks" role="group" aria-labelledby="question">${list}</div>`,
   feedback:pick===1?'<b>Blue has a 60% chance.</b> Six of the ten examples end in blue.':chosen?`${pick===0?'Pink appears three times.':'Gold appears once.'} Which ending appears most often?`:'',
   retry:!!chosen&&pick!==1,ready:pick===1,next:'Change the examples'}
 }
 const probs=odds(counts,s===1?1:t.temp),drawn=t.draws.length===30;
 const table=`<table class="forecast-table"><thead><tr><th scope="col">Ending</th><th scope="col">${s===1?'Examples':'Model chance'}</th><th scope="col">${s===1?'Model chance':'This round'}</th></tr></thead><tbody>${words.map((word,i)=>{
  const p=percent(probs[i]),bar=`<div class="word-track" aria-hidden="true"><i style="width:${probs[i]*100}%"></i></div>`;
  return `<tr class="paint-${i}"><th scope="row"><span class="swatch">${word}</span>${bar}</th><td>${s===1?counts[i]+' of '+total:p}</td><td>${s===1?p:observedCell(t.draws,i)}</td></tr>`
 }).join('')}</tbody></table>`;
 if(s===1){
  const lead=Math.max(counts[0],counts[1])-counts[2],leader=counts[1]>=counts[0]?'Blue':'Pink';
  return {title:'Make gold the most likely ending',context:'Each new example says “The sky turns gold.”',
   html:table+`<div class="forecast-actions"><button class="pick small-minus" aria-label="Remove one gold example" data-lab="remove" ${counts[2]<=1?'disabled':''}>${ico('minus')}</button>
   <button class="pick add-example" data-lab="add" ${counts[2]>=goldLimit(t)?'disabled':''}>${ico('plus')}Add gold</button><button class="textbtn" data-lab="reset">Reset counts</button></div>`,
   feedback:lead===0?`Gold and ${leader.toLowerCase()} are tied. One more gold example will break the tie.`:lead>0?`${leader} leads by ${lead}.`:`<b>Gold leads.</b> ${counts[2]} of ${total} examples end in gold. ${counts[2]===7&&total===16?'Two more would bring gold to 50%, as in the intro.':'Changing the examples changed the odds.'}`,
   ready:goldLeads(t),next:'Try the model'}
 }
 return {title:'Will the model always pick gold?',context:'Each round finishes “The sky turns” 30 times. Compare the model’s chance with what happens in your round.',
  html:table+`<div class="word-samples" aria-hidden="true">${t.draws.map((w,i)=>`<i class="paint-${w}" style="--delay:${i*11}ms"></i>`).join('')}</div>
  <button class="btn ${drawn?'glass':'primary'} roll-again" data-lab="draw">${ico('dice',19)}${drawn?'Roll again':'Draw 30 endings'}</button>
  ${t.sampled?`<details class="tune"><summary>What does temperature change?</summary>
  <p>Below 1, the most likely ending gets a bigger share. Above 1, the odds even out. The examples stay the same.</p>
  <div class="rowline"><label for="temp">Temperature</label><b>${t.temp.toFixed(1)}</b></div><input type="range" id="temp" data-lab="temperature" min="0.3" max="2" step="0.1" value="${t.temp}"></details>`:''}`,
  feedback:drawn?sampleSummary(t):t.sampled?'Temperature changed the odds. Draw a fresh round to test them.':'',ready:drawn}
}
