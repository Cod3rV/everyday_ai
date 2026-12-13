/** Test topic continuity, corner cases and transfer to a new example.
 * Run with node tools/test_scenarios.mjs. Optionally pass another frontend directory.
 * Executes only local curriculum functions. No browser profile or service is used.
 */
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=process.argv[2]?pathToFileURL(process.argv[2]+'/'):new URL('../docs/',import.meta.url)
const read=name=>readFileSync(new URL(name,root),'utf8')
const code=[...read('index.html').matchAll(/<script defer src="([^"]+)"/g)].map(m=>read(m[1])).join('\n')
const buttons=Array.from({length:3},(_,i)=>({dataset:{id:String(i)},setAttribute(k,v){this[k]=v}}))
const note={classList:{toggle(k,v){note[k]=v}}}
const document={addEventListener(){},querySelector:s=>s==='.practice .consequence'?note:null,querySelectorAll:s=>s.startsWith('.practice')?buttons:[]}

function audit(){
 const paths=[['predict','context','map'],['proof','tools','memory'],['dinner','email','plan']]
 const answer={predict:1,context:0,map:1,proof:2,tools:0,memory:2,dinner:1,email:1,plan:0}
 let tries=0
 assert.deepEqual(missions.map(m=>m.id),paths.flat())
 for(const [i,path] of paths.entries()){
  filter=i+1
  db.done=[]
  for(const [idx,id] of path.entries()){
   active=byID(id)
   assert.equal(active.topic,filter)
   assert.ok(missionCards().includes('data-module="'+id+'"'))
   assert.ok(heroMission().includes('href="#play/'+id+'"'))
   for(let n=0;n<40;n++)assert.ok(path.slice(idx).includes(surpriseMission()))
   db.done.push(id)
   trial={...fresh(),step:3}
   const summaryHTML=summary(active)
   const c=practiceCases[id],before=JSON.stringify(db)
   assert.equal(c.answer,answer[id])
   assert.ok(summaryHTML.includes(esc(c.question)))
   assert.equal((summaryHTML.match(/data-act="apply"/g)||[]).length,c.choices.length)
   assert.equal(nextMission(active)?.id,path[idx+1])
   if(idx===2)assert.ok(summaryHTML.includes('data-all-missions'))
   for(const [j,choice] of c.choices.entries()){
    assert.ok(summaryHTML.includes(esc(choice)))
    labAction('apply',String(j))
    assert.equal(note.retry,j!==answer[id])
    assert.ok(note.innerHTML.includes(esc(j===answer[id]?c.why:c.hints[j])))
    assert.doesNotMatch(note.innerHTML,/undefined|NaN/)
    assert.equal(buttons[j]['aria-pressed'],'true')
    assert.equal(buttons.filter(b=>b['aria-pressed']==='true').length,1)
    tries++
   }
   assert.equal(JSON.stringify(db),before)
   assert.equal(trial.step,3)
   console.log(active.title+' · '+c.choices[answer[id]])
  }
  assert.ok(path.includes(surpriseMission()))
  db.done=path.slice(1)
  assert.equal(nextMission(byID(path[2])).id,path[0])
 }
 console.log('Passed 3 topic paths, 9 optional checks and all '+tries+' responses.')
 filter=0;db.done=[]
 // Re-run with the original order of clues reversed.
 let t=fresh()
 const use=(id,k,v)=>{const m=byID(id);actOnScene(m,t,k,String(v));return describe(m,t)}
 t.step=1
 assert.equal(use('context','clue','canoe').ready,false)
 assert.equal(use('context','clue','check').ready,true)
 t.step=2
 assert.match(describe(byID('context'),t).html,/3 of 4 messages/)
 for(const n of [1,2,3,4,3,4]){
  const c=use('context','window',n)
  assert.equal(c.ready,n===4)
  assert.match(c.feedback,n===4?/riverbank/:/missing|no clue/)
 }
 // No edge case, including a whole round of gold, changes the underlying odds.
 assert.equal(restoreTrial({step:2,n:[3,6,6]},'predict').step,1)
 for(let gold=7;gold<=20;gold++)for(let level=3;level<=20;level++){
  t={...fresh(),step:2,n:[3,6,gold],temp:level/10}
  const p=odds(t.n,t.temp)
  assert.ok(p[0]>0&&p[1]>0&&p[2]>p[1]&&p[2]<1)
  drawRound(t,()=>.999999)
  assert.equal(wordCount(t.draws,2),30)
  assert.match(describe(byID('predict'),t).feedback,/still have a chance/)
  drawRound(t,()=>0)
  assert.equal(wordCount(t.draws,2),0)
  assert.deepEqual(odds(t.n,t.temp),p)
 }
 console.log('Passed both clue orders with the main suite and 252 sampling settings.')
 let valid=0,solo=0,cafe=0,tied=0
 // Independently compare Euclidean distances at every reachable point.
 for(let x=0;x<=100;x++)for(let y=0;y<=100;y++){
  const d=discoveryPlaces.map(p=>(p.x-x)**2+(p.y-y)**2)
  t={...fresh(),step:1,memo:{energy:x,group:y}}
  const party=d[0]<Math.min(d[1],d[2])
  assert.equal(describe(byID('map'),t).ready,party)
  if(!party)continue
  valid++; t.step=2
  const scene=use('map','budget',5)
  assert.ok(scene.ready&&scene.html.includes('Over limit'))
  if(d[2]<d[1]){assert.match(scene.feedback,/solo/);solo++}
  else if(d[2]>d[1]){assert.match(scene.feedback,/quieter/);cafe++}
  else {assert.match(scene.feedback,/tie/);tied++}
 }
 console.log('10,201 map positions · '+valid+' party leads · at $5, '+solo+' runs, '+cafe+' cafés, '+tied+' ties.')
 t={...fresh(),step:2}
 use('tools','inspect-record','payment')
 assert.equal(use('tools','inspect-record','number').ready,false)
 assert.equal(use('tools','inspect-record','seat').ready,true)
 const inspected=use('tools','inspect-record','number')
 assert.ok(inspected.ready&&inspected.feedback.includes('K42'))
 t=fresh();t.step=2
 assert.equal(use('memory','weight-demo','train').ready,false)
 assert.ok(use('memory','weight-demo','chat').ready)
 assert.match(use('memory','weight-demo','train').html,/0.60/)
 let cases=0
 for(const size of [1,2,4])for(const minutes of [15,20,30])for(const pans of [1,2])for(const format of ['steps','paragraph']){
  t=fresh();use('dinner','phrase','using only');t.step++
  use('dinner','time',minutes);use('dinner','pans',pans);use('dinner','servings',size)
  t.step++
  assert.equal(describe(byID('dinner'),t).ready,false)
  assert.equal(use('dinner','format',format).ready,true)
  const {prompt,reply}=dinnerResult(t)
  assert.ok(prompt.includes('using only')&&prompt.includes('Serve '+size+' ')&&prompt.includes(minutes+' minutes')&&prompt.includes(pans===1?'one pan':'up to two pans'))
  assert.ok(reply.includes(({1:'1½',2:'3',4:'6'})[size]+' cups cooked pasta'))
  assert.doesNotMatch(reply,/Parmesan|butter|onion|cheese/i)
  assert.equal(reply.split('\n').length,format==='steps'?3:1)
  cases++
 }
 for(const decline of [false,true])for(const follow of [false,true]){
  t={...fresh(),step:1}
  if(!follow)use('email','mail','follow')
  if(decline)use('email','mail','decline')
  assert.equal(describe(byID('email'),t).ready,decline&&!follow)
 }
 for(const tone of ['formal','warm']){
  t={...fresh(),step:2};use('email','tone',tone)
  const {prompt,reply}=tasksResult(t,'email')
  assert.ok(prompt.includes(tone))
  assert.match(reply,/decline|can’t lead/)
  assert.doesNotMatch(reply,/next week|get back to you|follow up/)
 }
 for(let mask=0;mask<16;mask++){
  t=fresh()
  for(const [i,item] of planItems.entries())if(mask&(1<<i))use('plan','task',item.key)
  const c=describe(byID('plan'),t)
  assert.equal(c.ready,mask===7)
 }
 t.step=1
 for(const task of ['desk','coffee','agenda']){
  const c=use('plan','first',task)
  assert.equal(c.ready,task==='agenda')
  assert.ok(c.html.includes('Reserve the last 10 minutes'))
  assert.ok(c.html.includes('Defer sorting photos'))
 }
 assert.ok(describe(byID('plan'),t).html.replace(/<[^>]+>/g,'').includes(tasksResult(t,'plan').prompt))
 t.step=2
 for(let minutes=0;minutes<=30;minutes+=5){
  t.memo.prep=minutes
  const c=describe(byID('plan'),t)
  assert.ok(c.html.includes((20+minutes)+' of 30 min'))
  assert.equal(c.ready,minutes===10)
 }
 // Force two identical random values and check the log prevents a recycled clue.
 const random=Math.random
 Math.random=()=>0
 const first=randomTest('past')
 db.runs=[{probe:'past',value:first}]
 assert.notEqual(randomTest('past'),first)
 Math.random=random
 console.log('Passed alternate evidence sequences, '+cases+' dinners, 4 email combinations, 2 tones, 16 task subsets, 3 priorities, 7 prep times and a repeated moon name.')
}
runInNewContext(code+'\n;('+audit.toString()+')()',{assert,console,document,buttons,note,window:{addEventListener(){}},history:{}})

