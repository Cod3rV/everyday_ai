'use strict';
const corpora=[
 'The astronaut found a planet.\nThe astronaut found a moon.\nThe astronaut found a moon.\nThe moon hid a secret.\nThe planet hid a city.',
 'My robot made pasta.\nMy robot made pasta with garlic.\nMy robot made soup with stars.\nMy chef made soup with garlic.\nMy chef made toast.',
 'A curious fox followed the river.\nA small owl followed the stars.\nA curious fox found a cave.\nA small owl found a secret.'
];
const START='',STOP='.';
let engine;
function learn(text){
 const net=new Map();
 const sentences=text.toLowerCase().split(/[.!?。！？\n]+/u).map(line=>line.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}’'-]*/gu)||[]).filter(line=>line.length>0);
 for(const sentence of sentences){
  let previous=START;
  for(const word of [...sentence,STOP]){
   if(!net.has(previous))net.set(previous,new Map());
   const edges=net.get(previous);
   edges.set(word,1+(edges.get(word)||0));
   previous=word
  }
 }
 return {net,sentences,path:[]}
}
function optionsAt(e,idx){
 const last=e.path[idx-1]??START;
 const pairs=Array.from(e.net.get(last)||[]).sort((a,b)=>b[1]-a[1]);
 const n=pairs.reduce((s,pair)=>s+pair[1],0);
 return pairs.map(([word,count])=>({word,count,n,p:count/n}))
}
function sample(options){
 let r=Math.random();
 for(const op of options){r-=op.p;if(r<=0)return op.word}
 return options.at(-1)?.word
}
function workshop(){
 engine=learn(corpora[0]);
 return `<section class="wrap checkpage wordpage">
 <a href="#play/predict" class="textbtn">${ico('planet',19)}The prediction game</a>
 <h1>Word engine</h1>
 <p class="lede">Build a text generator that remembers just one word at a time. Try a sample or teach it a few sentences of your own.</p>
 <div class="wordgrid">
 <div class="testbox testpad"><h2>Training text</h2>
 <p>Repeat a line to count its word pairs again. Use the same word in two different sentences to give it a choice of endings.</p>
 <div class="actions samples">${['Space','Kitchen','Forest'].map((label,i)=>`<button class="filter" data-act="sampleText" data-id="${i}" aria-pressed="${i===0}">${label}</button>`).join('')}</div>
 <textarea id="corpus" aria-label="Training sentences" spellcheck="false" maxlength="1800" rows="7">${corpora[0]}</textarea>
 <button class="btn primary" data-act="train" id="train">${ico('lab',19)}Train on my text</button>
 <p class="fine" id="trainingStatus" role="status">The space sample is ready. Your edits stay on this screen.</p></div>
 <div class="testbox testpad" id="modelWindow">${engineView()}</div>
 </div>
 <details class="how"><summary>How this little model works</summary><p>This is a bigram model. It counts pairs of neighboring words, ignoring capital letters. Line breaks and sentence endings separate examples. At the start it samples a first word. After that it looks only at the last word and counts what followed it. A stop is a possible choice too.</p><p>Each percentage is a count divided by the total for that step. Select a word yourself or let the model sample from those odds. We stop at 30 words to avoid loops. Modern language models can draw on much longer context and learn relationships beyond these counts.</p><div class="sources">${cite('llm')}</div></details></section>`
}
function engineView(){
 const e=engine,i=e.path.length,last=e.path.at(-1),end=last===STOP,limit=i>=30&&!end;
 const possible=optionsAt(e,i);
 const seen=end&&e.sentences.some(s=>s.join(' ')===e.path.slice(0,-1).join(' '));
 const prompt=i===0?'First word':end?'Sentence complete':limit?'30-word limit':'After “'+esc(last)+'”';
 return `<div class="testheader"><h2>Word by word</h2><button data-act="rewind" class="textbtn" ${!i?'disabled':''}>Restart</button></div>
 <div class="chain" aria-live="polite">${i?e.path.map((word,j)=>`<button data-act="token" data-id="${j}" title="Inspect this choice">${esc(word===STOP?'· stop':word)}</button>`).join(''):'<p>Your sentence will appear here.</p>'}</div>
 <div class="actions"><button class="btn primary small" data-act="one" ${end||limit?'disabled':''}>${ico('dice',18)}Draw one</button><button class="btn glass small" data-act="generate">${ico('spark',16)}${end||limit?'Generate again':'Generate sentence'}</button></div>
 <div class="smallhead">${prompt}</div>
 ${end?'<p>'+(seen?'That sentence appeared in the training text. To give the model another path, add a line that follows one of these words with a different word.':'A new combination! Every pair appeared in the examples, but the whole sentence didn’t.')+'</p>':limit?'<p>We stopped here. Repeated word pairs can keep the model looping.</p>':`<p class="fine">Pick an option to steer the sentence, or draw from these odds.</p><div class="oplist">${possible.map((op,index)=>`<button data-act="force" data-id="${index}" style="--prob:${op.p*100}%"><span>${esc(op.word===STOP?'End sentence':op.word)}</span><small>${op.count} / ${op.n}</small><strong>${(op.p*100).toFixed(1)}%</strong></button>`).join('')}</div>`}
 ${i?'<p class="fine">Select any generated word to inspect its odds or rewind.</p>':''}`
}
function redrawEngine(){
 $('#modelWindow').innerHTML=engineView()
}
function engineAction(act,id,b){
 const e=engine;
 if(act==='sampleText'||act==='train'){
  if(act==='sampleText')$('#corpus').value=corpora[+id];
  const text=$('#corpus').value;
  const rebuilt=learn(text);
  if(!rebuilt.sentences.length){$('#trainingStatus').textContent='Enter at least one word. The previous model is still active.';$('#corpus').focus();return}
  engine=rebuilt;
  $$('[data-act=sampleText]').forEach((el,i)=>el.setAttribute('aria-pressed',corpora[i]===text));
  $('#trainingStatus').textContent='Trained on '+engine.sentences.length+' example'+(engine.sentences.length===1?'':'s')+' in this browser. Edits disappear when you leave.';
  redrawEngine();chime('good');if(act==='train')$('#modelWindow').scrollIntoView({block:'nearest'});return
 }
 if(act==='token'){
  const j=+id,ops=optionsAt(e,j),selected=ops.find(o=>o.word===e.path[j]);
  showSheet('Choice '+(j+1),`<p>${j?'After “'+esc(e.path[j-1])+'”':'At the start'}, ${selected.word===STOP?'the sentence ended':'“'+esc(selected.word)+'” appeared'} in ${selected.count} of ${selected.n} cases. That gives it a ${(selected.p*100).toFixed(1)}% chance in a random draw.</p><div class="actions"><button class="btn glass" data-act="close">Keep sentence</button><button class="btn primary" data-act="rewind" data-id="${j}">Rewind here</button></div>`);return
 }
 if(act==='rewind'){$('#sheet').close();e.path=e.path.slice(0,Number(id)||0)}
 if(act==='generate'){
  if(e.path.at(-1)===STOP||e.path.length>=30)e.path=[];
  while(e.path.at(-1)!==STOP&&e.path.length<30)e.path.push(sample(optionsAt(e,e.path.length)));
 }
 if(act==='force'||act==='one'){
  const possible=optionsAt(e,e.path.length);
  e.path.push(act==='force'?possible[+id].word:sample(possible))
 }
 chime('tap');redrawEngine();
 $('#modelWindow [data-act="'+act+'"]:not(:disabled)')?.focus({preventScroll:true})
}
document.addEventListener('input',e=>{if(e.target.id==='corpus'){
 $('#trainingStatus').textContent='Train again to apply your changes.';
 $$('[data-act=sampleText]').forEach(el=>el.setAttribute('aria-pressed','false'))
}});
