/** Optional regression checks for the static curriculum. Run with node tools/test_learning.mjs. */
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const root = fileURLToPath(new URL('../docs/',import.meta.url))
const files = Array.from(readFileSync(root+'index.html','utf8').matchAll(/<script defer src="([^"]+)"/g),m=>m[1])
const scripts = files.map(f=>readFileSync(root+f,'utf8')).join('\n')
const tests = function(){
 const text = markup => markup.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()
 const state = () => describe(active,trial)
 // Exercise the same state transitions and button gating as the lesson shell.
 function check(ready){
   const step=trial.step, where=active.id+' step '+(step+1)
   const scene=state(), rendered=taskContents(scene,step)
   assert.ok(scene.title&&scene.html,where)
   assert.doesNotMatch(rendered,/\b(?:undefined|NaN)\b/,where)
   assert.equal(scene.ready,ready,where)
   const next=rendered.match(/<button [^>]*data-act="continue"[^>]*>/)?.[0]
   assert.ok(next,where)
   assert.equal(next.includes('hidden'),!ready,where)
   if(!ready){
     labAction('continue')
     assert.equal(trial.step,step,where+' advanced prematurely')
   }
   return scene
 }
 function use(action,value,ready){
   const before=state().html
   const candidates=before.match(/<(?:input|button)\b[^>]*>|<select\b[^>]*>[\s\S]*?<\/select>/g)||[]
   assert.ok(candidates.some(tag=>{
     if(!tag.includes('data-lab="'+action+'"')||tag.includes(' disabled'))return false
     if(tag.startsWith('<button'))return value===''||tag.includes('data-value="'+value+'"')
     if(tag.includes('type="range"')){
       const min=Number(tag.match(/min="([^"]+)"/)?.[1]), max=Number(tag.match(/max="([^"]+)"/)?.[1])
       return value>=min&&value<=max
     }
     return tag.includes('value="'+value+'"')
   }),
     active.id+' step '+(trial.step+1)+' missing '+action+'/'+value)
   actOnScene(active,trial,action,String(value))
   const scene=check(ready)
   // Losing focus or closing the tab should not lose an in-progress choice.
   record()
   const restored=restoreTrial(JSON.parse(localStorage.getItem(key)).trials[active.id],active.id)
   assert.deepEqual(describe(active,restored),scene,'resume '+active.id+' step '+trial.step)
   trial=restored
   return scene
 }
 let completedSteps=0
 function next(){
   const step=trial.step, id=active.id
   check(true)
   labAction('continue')
   assert.equal(trial.step,step+1,id)
   completedSteps++
   if(step===2){
     assert.ok(finished(id))
     assert.equal(db.trials[id],undefined)
     assert.match(main.innerHTML,/Mission complete/)
     const review=main.innerHTML
     startLab(id)
     assert.equal(main.innerHTML,review,'review '+id)
   }else{
     assert.equal(db.trials[id].step,step+1)
     assert.match(main.innerHTML,new RegExp('Step '+(step+2)+' of 3'))
   }
 }
 assert.equal(missions.length,9)
 for(const m of missions){
   assert.ok(existsSync(root+'art/'+m.id+'.webp'))
   assert(summary(m).includes('Mission complete'))
   const tile=card(m)
   assert.ok(tile.includes(`<h3>${m.title}</h3><p>${m.teaser}</p>`))
   assert(!tile.includes('class="meta"'))
   for(let step=0;step<3;step++){
     // Earlier versions kept just a choice index and step. Every step must
     // still render, even when no new mission-specific controls are saved.
     const restored=restoreTrial({step,choice:-1},m.id)
     // Old prediction saves without a gold lead must finish teaching first.
     assert.equal(restored.step,m.id==='predict'&&step===2?1:step)
     const task=describe(m,restored)
     assert.notEqual(task.title,m.title)
     assert.notEqual(task.context,m.teaser)
     assert.match(task.html,/data-lab=/)
     assert.doesNotMatch(taskContents(task,step),/\b(?:undefined|NaN)\b/)
   }
 }
 assert.equal(restoreTrial({step:3},'context').step,0)
 assert.equal(restoreTrial({step:0,choice:1},'predict').memo.pick,1)
 assert.equal(restoreTrial({step:1},'dinner').memo.phrase,'using only')
 const resumed=restoreTrial({step:2,n:[3,6,7],draws:Array(30).fill(1),temp:1.1},'predict')
 assert.deepEqual(resumed.n,[3,6,7])
 assert.equal(resumed.temp,1.1)
 assert.ok(resumed.sampled&&describe(byID('predict'),resumed).ready)
 const invalid=restoreTrial({step:2,n:[-1,NaN,0],draws:[7],temp:0},'predict')
 assert.deepEqual(invalid.n,[3,6,1])
 assert.equal(invalid.temp,1)
 assert.equal(invalid.draws.length,0)

 startLab('predict')
 const firstRound=text(check(false).html)
 assert.match(firstRound,/The sky turns/)
 for(const w of words)assert(firstRound.includes(w))
 assert(!firstRound.includes('temperature'))
 assert.ok(use('pick',0,false).retry)
 assert.ok(use('pick',2,false).retry)
 assert.match(use('pick',1,true).feedback,/60%/)
 next()
 check(false)
 for(let presses=1;presses<=6;presses++){
   use('add','',presses===6)
   assert.equal(trial.n[2],1+presses)
 }
 assert.equal(percent(odds(trial.n,1)[2]),'43.75%')
 assert.match(state().feedback,/Two more.*50%/)
 use('add','',true)
 assert.match(use('add','',true).html,/9 of 18[\s\S]*50%/)
 use('remove','',true)
 use('remove','',true)
 assert(goldLimit({n:[1,20,1]})>20)
 use('remove','',false)
 use('reset','',false)
 assert.deepEqual(trial.n,[3,6,1])
 for(let n=1;n<=6;n++)use('add','',n===6)
 next()
 assert.doesNotMatch(check(false).html,/data-lab="temperature"/)
 const round=use('draw','',true)
 assert.match(round.html,/data-lab="temperature"/)
 assert.match(round.html,/Model chance/)
 assert.match(round.html,/This round/)
 // A sample need not have the same winner as the distribution.
 trial.draws=[...Array(18).fill(1),...Array(11).fill(2),0]
 assert.match(check(true).feedback,/11 gold endings/)
 assert.match(state().feedback,/13\.1 in 30/)
 assert.match(taskContents(state(),2),/Finish mission/)
 // Re-rolling samples the same distribution, including when a count repeats.
 const repeated={...trial,draws:[]}
 const fixed=odds(repeated.n,repeated.temp)
 for(const gold of [14,14,9]){
   let index=0
   drawRound(repeated,()=>index++<gold ? .99 : .25)
   assert.equal(repeated.draws.length,30)
   assert.equal(wordCount(repeated.draws,2),gold)
   assert.equal(percent(odds(repeated.n,repeated.temp)[2]),'43.75%')
   assert.deepEqual(odds(repeated.n,repeated.temp),fixed)
   const observed=observedCell(repeated.draws,2)
   assert(observed.includes(gold+' of 30'))
   assert(observed.includes(gold===14?'46.67%':'30%'))
   if(gold===14&&repeated.previousGold!==null)assert.match(sampleSummary(repeated),/both rounds/)
 }
 assert.match(sampleSummary(repeated),/14 times last round and 9 this round/)
 assert.equal(percent(odds(repeated.n,1.1)[2]),'42.88%')
 assert(observedCell([],2).includes('—'))
 assert(observedCell([1,1,1],0).includes('0%'))
 assert(observedCell([2,2,2],2).includes('100%'))

 use('temperature',1.1,false)
 assert.equal(trial.draws.length,0)
 assert.equal(trial.previousGold,null)
 assert.match(state().html,/42\.88%/)
 use('draw','',true)
 assert.equal(trial.draws.length,30)
 next()

 startLab('context')
 use('meaning','river',false)
 use('meaning','money',true)
 use('meaning','money',false)
 use('meaning','money',true)
 next()
 assert.ok(use('clue','check',false).html.includes(contextClues[0]))
 assert.ok(use('clue','canoe',true).html.includes(contextClues[1]))
 next()
 const chat=check(false).html
 assert(chat.includes(contextClues[1])&&chat.includes('We stopped by the bank.'))
 use('window',3,false)
 use('window',4,true)
 labAction('back')
 assert.equal(trial.step,1)
 assert.ok(state().ready&&state().html.includes(contextClues[1]))
 labAction('continue')
 use('window',4,true)
 next()

 startLab('proof')
 const source=text(check(false).html)
 assert.match(source,/Friday at 3 pm/)
 assert.match(source,/Thursday/)
 for(const correct of ['conflict','unknown','support']){
   for(const option of ['support','unknown','conflict']){
     if(option!==correct)assert.ok(use('verdict',option,false).retry)
   }
   const proof=use('verdict',correct,true)
   if(trial.step>0)assert.doesNotMatch(proof.html,/Thursday/)
   if(trial.step===2)assert.match(proof.html,/Room 4 was requested/)
   next()
 }
 assert.match(main.innerHTML,/Friday at 3 pm/)
 assert.doesNotMatch(main.innerHTML,/Thursday|Room 4 is confirmed/)

 startLab('map')
 use('point','run',false)
 use('point','party',false)
 use('point','cafe',true)
 next()
 use('energy',80,false)
 use('group',80,true)
 next()
 assert.equal(nearest([80,80],12).index,0)
 for(let dollars=0;dollars<=12;dollars++){
   const chosen=nearest([80,80],dollars)
   assert.ok(discoveryPlaces[chosen.index].cost<=dollars)
   use('budget',dollars,dollars===5)
 }
 assert.match(use('budget',5,true).html,/Over limit/)
 next()

 startLab('tools')
 use('inspect-record','request',false)
 use('inspect-record','draft',true)
 next()
 use('inspect-record','received',false)
 use('inspect-record','wait',true)
 next()
 use('inspect-record','number',false)
 use('inspect-record','seat',false)
 use('inspect-record','payment',true)
 use('inspect-record','seat',false)
 use('inspect-record','seat',true)
 next()

 startLab('memory')
 use('trace-color','assistant',false)
 use('trace-color','you',true)
 next()
 use('trace-color','you',false)
 use('trace-color','saved',true)
 next()
 const chatWeights=text(use('weight-demo','chat',false).html)
 assert.match(chatWeights,/0\.20 to 0\.20/)
 const trained=text(use('weight-demo','train',true).html)
 assert.match(trained,/0\.20 to 0\.60/)
 assert.match(trained,/0\.40 to 0\.70/)
 assert.equal(text(use('weight-demo','chat',true).html),chatWeights)
 next()

 startLab('dinner')
 assert.ok(use('phrase','using',false).retry)
 use('phrase','using only',true)
 next()
 use('servings',4,true)
 use('time',20,true)
 assert.match(use('pans',2,true).html,/Serve 4 people in 20 minutes or less with up to two pans/)
 next()
 check(false)
 use('format','steps',true)
 const recipe=dinnerResult(trial)
 assert.match(recipe.prompt,/using only/)
 assert.match(recipe.reply,/6 cups cooked pasta/)
 assert.equal(recipe.reply.split('\n').length,3)
 use('format','paragraph',true)
 const prose=dinnerResult(trial)
 assert.match(prose.prompt,/one paragraph/)
 assert.equal(prose.reply,recipe.reply.replace(/^\d\. /gm,'').replaceAll('\n',' '))
 next()
 assert.ok(main.innerHTML.includes(esc(prose.prompt)))
 assert.ok(main.innerHTML.includes(esc(prose.reply)))

 startLab('email')
 use('spot','thanks',false)
 use('spot','promise',true)
 next()
 use('mail','decline',false)
 use('mail','follow',true)
 next()
 use('tone','warm',true)
 const friendly=tasksResult(trial,'email')
 use('tone','formal',true)
 const formal=tasksResult(trial,'email')
 assert.notEqual(friendly.reply,formal.reply)
 assert.match(formal.prompt,/formal/)
 assert.doesNotMatch(formal.reply,/get back to you|next week/)
 next()
 assert.ok(main.innerHTML.includes(esc(formal.prompt)))

 startLab('plan')
 use('task','photos',false)
 assert.ok(use('task','desk',false).retry)
 use('task','photos',false)
 use('task','coffee',false)
 use('task','agenda',true)
 next()
 use('first','coffee',false)
 use('first','agenda',true)
 next()
 use('adjust','more',false)
 use('adjust','less',false)
 use('adjust','less',true)
 const plan=tasksResult(trial,'plan')
 assert.match(plan.reply,/^0–10 min · Send the agenda/)
 assert.match(plan.reply,/20–30 min · Prepare/)
 next()
 assert.ok(main.innerHTML.includes(esc(plan.prompt)))
 assert.equal(completedSteps,27)
 assert.equal(count(),9)
 assert.match(main.innerHTML,/All nine missions complete/)
 assert.equal(Object.keys(db.trials).length,0)
 assert.deepEqual(JSON.parse(localStorage.getItem(key)).done,db.done)
 startLab('dinner',true)
 assert.equal(trial.step,0)
 check(false)
 assert.equal(count(),9)
 db.done=[];db.trials={};db.last=''
 for (let x=1;x<=20;x++) for(let y=1;y<=20;y++)for(let z=1;z<=20;z++)for(const t of [.3,1,1.2,2]){
   const p=odds([x,y,z],t)
   assert.ok(Math.abs(1-p.reduce((a,b)=>a+b,0))<1e-8)
   if(z>Math.max(x,y))assert(p[2]>p[0]&&p[2]>p[1])
 }
 assert.equal(nearest([30,38]).index,1)
 assert.equal(nearest([91,97]).index,0)
 const e=learn('We like pasta. We like pasta. We like summer.')
 e.path=['we','like']
 assert.equal(optionsAt(e,2).find(o=>o.word==='pasta').p,2/3)
 // The practice pass and the app test use the same departure.
 const firstPass=probe('file')
 assert.ok(firstPass.includes('Which detail is missing from the pass?'))
 assert.ok(firstPass.includes('Departure <strong>16:15</strong>'))
 assert.ok(firstPass.includes('<dd>16:15</dd>'))
 assert.equal(inject('{{time}}'),'16:15')
 db.runs=[{probe:'file',value:'16:15',app:'Example',when:1,result:'yes'}]
 for(let i=0;i<100;i++){
   const departure=randomTest('file')
   assert.match(departure,/^([01][0-9]|2[0-3]):[0-5][0-9]$/)
   assert.notEqual(departure,db.runs[0].value)
   db.runs[0].value=departure
 }
 db.runs=[]
 assert.equal(challengeBank.length,6)
 assert.equal(backlog().length,0)
 db.done=missions.map(m=>m.id)
 assert.equal(backlog().length,activeEntries.length)
 const first=activeEntries[0]
 db.read={[first.id]:first.reviewed}
 assert.equal(backlog().length,activeEntries.length-1)
 assert.ok(updates().includes('Check the claims'))
 const allNotes=updates()
 assert(allNotes.includes('<h1>Recent updates</h1>'))
 assert(!allNotes.includes('>For you<')&&!allNotes.includes('>Latest<'))
 assert.equal((stream().match(/class="release"/g)||[]).length,activeEntries.length)
 assert(updates('missions').includes('Unread for completed missions'))
 assert.equal(feedEntries().length,activeEntries.length-1)
 assert(!feedEntries().some(x=>x.id===first.id))
 const limited=feedEntries().map(x=>x.id)
 updates('for-you')
 assert.deepEqual(feedEntries().map(x=>x.id),limited)
 topicMode=first.category
 assert(feedEntries().every(x=>x.category===first.category&&!isRead(x)))
 assert(updates('archive').includes('Update archive'))
 assert(feedEntries().every(x=>x.status==='Archived'))
 assert(!feedFilters().includes('mineOnly'))
 assert(!reviewNote({...first,status:'Updated'}).includes('>Updated<'))
 assert(reviewNote({...first,status:'Under review'}).includes('>Under review<'))
 assert(reviewNote({...first,status:'Contested'}).includes('>Contested<'))
 db.read={}
 assert(updates().includes('All updates match your completed missions.'))
 assert(!feedFilters().includes('mineOnly'))

 console.log('Passed all 27 mission steps, resume, retry, sampling, prompts, word engine, model check and update tests.')
}
const main = {}
const document = {addEventListener(){},querySelector:s=>s==='#main'?main:null}
const entries = new Map()
const localStorage = {getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)}
runInNewContext(scripts+'\n;('+tests.toString()+')()',{
 assert,console,existsSync,root,document,main,localStorage,paletteSwitch:()=>'',
 window:{addEventListener(){},scrollTo(){}},history:{}
})
