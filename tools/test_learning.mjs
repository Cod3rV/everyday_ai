/** Optional regression checks for the static curriculum. Run with node tools/test_learning.mjs. */
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const root = fileURLToPath(new URL('../docs/',import.meta.url))
const files = Array.from(readFileSync(root+'index.html','utf8').matchAll(/<script defer src="([^"]+)"/g),m=>m[1])
const scripts = files.map(f=>readFileSync(root+f,'utf8')).join('\n')
const tests = function(){
 for(const m of missions){
   for(let n=0;n<3;n++){
     active=m;trial=fresh();trial.step=n;
     challenge=describe(m,trial)
     assert.ok(challenge.title&&challenge.desc&&challenge.why)
     if(m.id==='predict'&&n===0)assert.match(challenge.ask,/^Pick the ending/)
     else assert.ok(challenge.scene)
     if(challenge.options)assert.ok(challenge.ask)
     if(challenge.options){
       for (let i=0;i<3;i++){
         trial.choice=i;challenge=describe(m,trial)
         const answer=answers()
         assert.equal(answer.includes('data-act="continue"'),i===challenge.good)
         assert(!answer.includes('undefined'))
       }
     }else assert.equal(challenge.test(),false)
   }
   assert.ok(existsSync(root+'art/'+m.id+'.webp'))
   assert(summary(m).includes('Mission complete'))
 }
 // Check that the cards give a reason to open each mission without a third heading.
 for(const m of missions){
   const tile=card(m)
   assert.ok(tile.includes(`<h3>${m.title}</h3><p>${m.teaser}</p>`))
   assert(!tile.includes('class="meta"'))
   for(let step=0;step<3;step++){
     const task=describe(m,{...fresh(),step})
     assert(task.desc)
     assert.notEqual(task.title,m.title)
     assert.notEqual(task.desc,m.teaser)
     assert(!task.scene.includes('undefined'))
   }
 }
 active=byID('predict')
 trial=fresh()
 challenge=describe(active,trial)
 const firstRound=answers().replace(/<[^>]*>/g,' ')
 for (const w of words)assert(firstRound.includes('The sky turns  '+w+'.'))
 assert(!firstRound.includes('temperature'))
 trial.choice=1
 assert(answers().includes('60%'))
 trial.step=1;trial.choice=-1
 challenge=describe(active,trial)
 for(let presses=0;presses<=6;presses++){
   trial.n[2]=1+presses
   assert.equal(challenge.test(),presses===6)
   assert.equal(answers().includes('data-act="continue"'),presses===6)
 }
 assert.equal(percent(odds(trial.n,1)[2]),'43.75%')
 assert(goldLimit({n:[1,20,1]})>20)
 trial.step=2
 challenge=describe(active,trial)
 assert(!challenge.test())
 assert.match(challenge.scene,/class="tune" hidden/)
 // A sample need not have the same winner as the distribution.
 trial.draws=[...Array(18).fill(1),...Array(11).fill(2),0]
 assert(challenge.test()&&trial.temp===1)
 assert.match(challenge.why(),/11 gold endings/)
 assert.match(challenge.why(),/13\.1 in 30/)
 assert(answers().includes('Finish mission'))
 // Re-rolling samples the same distribution, including when a count repeats.
 assert.match(challenge.scene,/Model chance/)
 assert.match(challenge.scene,/This round/)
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

 const context=byID('context'),windowTrial={...fresh(),step:2}
 const visibility=describe(context,windowTrial)
 assert(visibility.scene.includes(contextClues[1])&&visibility.scene.includes('We stopped by the bank.'))
 assert(!visibility.test());windowTrial.window=4;assert(visibility.test())
 for(const q of daily){
   trial=fresh();active=q
   for(let s=0;s<3;s++){
     trial.step=s;trial.choice=q.steps[s].good
     challenge=describe(q,trial)
     assert(answers().includes([q.base,...q.steps.slice(0,s+1).map(a=>a.options[a.good])].join(' ')))
   }
 }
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
 assert.ok(firstPass.includes('Which detail did the AI invent?'))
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

 console.log('Passed all mission, sampling, map, word and review checks.')
}
runInNewContext(scripts+'\n;('+tests.toString()+')()',{assert,console,existsSync,root,document:{addEventListener(){}},window:{addEventListener(){}},history:{}})
