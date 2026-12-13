/** Local walkthrough of optional activities. Run with node tools/test_extras.mjs.
 * No app requests, browser profile, clipboard or real downloads are involved.
 */
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'

const root=new URL('../docs/',import.meta.url)
const read=name=>readFileSync(new URL(name,root),'utf8')
const scripts=[...read('index.html').matchAll(/<script defer src="([^"]+)"/g)].map(m=>read(m[1])).join('\n')
const entries=new Map(), listeners=new Map(), nodes=new Map()
const localStorage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)}
const document={
 addEventListener(type,fn){
  if(!listeners.has(type))listeners.set(type,[])
  listeners.get(type).push(fn)
 },
 querySelector(key){
  if(!nodes.has(key))nodes.set(key,{
   dataset:{},innerHTML:'',textContent:'',classList:{add(){},remove(){}},
   focus(){},scrollIntoView(){},querySelector:query=>document.querySelector(key+' '+query),
   showModal(){this.open=true},close(){this.open=false}
  })
  return nodes.get(key)
 },
 querySelectorAll(){return []}
}
function submit(values){
 const target={id:'runform',values,hidden:false}
 for(const handler of listeners.get('submit'))handler({target,preventDefault(){}})
 return target.hidden
}
class FormData{
 constructor(form){this.values=form.values}
 get(k){return this.values[k]}
}
const tests=function(){
 const sheet=$('#sheet'), saved=()=>JSON.parse(localStorage.getItem(key))
 // Each of the three options is tried once for each claim. Keep the expected
 // answer key independent of the quiz to catch mistakes in the lesson data.
 here='updates'
 const expected=[1,2,0,1,2,0]
 const lessons=['memory','tools','tools','proof','context','predict']
 assert.equal(challengeBank.length,expected.length)
 for(const offset of [1,2,0]){
  handleUpdates('quiz')
  for(const [i,right] of expected.entries()){
   assert.equal(quizStep,i)
   const [claim,answer,reason,mission]=challengeBank[i]
   assert.equal(answer,right,claim)
   assert.equal(mission,lessons[i],claim)
   assert.ok(sheet.innerHTML.includes(claim))
   assert.equal((sheet.innerHTML.match(/data-act="verdict"/g)||[]).length,3)
   assert.doesNotMatch(sheet.innerHTML,/data-act="quizNext"/)
   handleUpdates('verdict',String((right+offset)%3))
   assert.ok(sheet.innerHTML.includes(reason))
   assert.equal((sheet.innerHTML.match(/data-act="verdict"[^>]*disabled/g)||[]).length,3)
   assert.match(sheet.innerHTML,/data-act="quizNext"/)
   handleUpdates('quizNext')
  }
  const {score,missed}=saved().quiz
  assert.equal(score,offset?0:6)
  assert.deepEqual(missed,offset?[...new Set(lessons)]:[])
  for(const lesson of missed)assert.ok(sheet.innerHTML.includes('href="#play/'+lesson+'"'))
  assert.match(sheet.innerHTML,/href="#check"/)
 }
 console.log('Claims passed · all 18 choices, explanations, scores, retry and review links')

 // Capture the actual payloads passed to the local clipboard and file helpers.
 let copied,download
 copy=txt=>{copied=txt}
 downloadText=(name,txt)=>{download={name,txt}}
 const home=checks()
 let serial=0
 Date.now=()=>1700000000000+serial++
 for(const id of ['search','past','file']){
  here='check/'+id
  const p=probes[id], count=id==='past'?2:1
  assert.ok(home.includes('href="#'+here+'"'))
  let previous
  for(const result of ['yes','no','off','unclear']){
   const page=checks(id)
   assert.equal((page.match(/data-act="copyTest"/g)||[]).length,count)
   assert.ok(page.includes('value="'+result+'"'))
   assert.ok(!page.includes('{{'))
   const prompts=[]
   for(let i=0;i<count;i++){
    checkAction('copyTest',String(i))
    prompts.push(copied)
    assert.ok(copied&&page.includes(esc(copied)))
   }
   if(id==='search'){
    assert.match(prompts[0],/NASA/)
    assert.match(page,/href="https:\/\/[^"]*nasa\.gov\//)
   }else if(id==='past'){
    assert.ok(testValue&&prompts[0].includes(testValue))
    assert.ok(!prompts[1].includes(testValue),'Second chat leaks the answer')
   }else{
    assert.match(testValue,/^(?:[01]\d|2[0-3]):[0-5]\d$/)
    assert.notEqual(testValue,previous)
    previous=testValue
    assert.ok(page.includes('<dd>'+testValue+'</dd>'))
    assert.ok(page.indexOf('<dd>'+testValue+'</dd>')<page.indexOf('Sample AI reply'))
    assert.ok(page.indexOf('Sample AI reply')<page.indexOf('class="pass-answers"'))
    assert.ok(!prompts[0].includes(testValue))
    $('.pass-example').dataset={}
    checkAction('evidence','time')
    const hint=$('#pass-result').innerHTML
    assert.ok(hint)
    checkAction('evidence','price')
    const resultText=$('#pass-result').innerHTML
    assert.notEqual(resultText,hint)
    assert.ok(resultText.includes(testValue))
    checkAction('fixture')
    assert.match(download.name,/\.txt$/)
    assert.ok(download.txt.includes(testValue))
    assert.doesNotMatch(download.txt,/\$|349|price|fare/i)
   }
   const app='Fixture '+serial
   assert.equal(submit({app:'   ',result,notes:''}),false)
   assert.equal(submit({app,result,notes:'<fictional>'}),true)
   const latest=saved().runs[0]
   assert.equal(latest.probe,id)
   assert.equal(latest.result,result)
   assert.equal(latest.value,testValue)
   assert.ok($('#loghere').innerHTML.includes(runLabel(p,result)))
   assert.match($('#loghere').innerHTML,/&lt;fictional&gt;/)
  }
  assert.equal((comparison(id).match(/data-act="del-run"/g)||[]).length,2)
 }
 assert.equal(saved().runs.length,12)
 checkAction('export')
 for(const r of db.runs)assert.ok(download.txt.includes(r.app)&&download.txt.includes(runLabel(probes[r.probe],r.result)))
 const remove=db.runs[0].when
 checkAction('del-run',String(remove))
 assert.equal(saved().runs.length,12)
 checkAction('delete-confirm',String(remove))
 assert.equal(saved().runs.length,11)
 assert.ok(saved().runs.every(r=>r.when!==remove))
 console.log('Model check passed · 3 tests, both boarding pass answers, 12 simulated observations, comparison, export and deletion')

 // Every generated transition must be available from its previous word.
 here='workshop'
 assert.ok(workshop().includes('data-act="train"'))
 const force=word=>{
  const opts=optionsAt(engine,engine.path.length)
  const idx=opts.findIndex(option=>option.word===word)
  assert.ok(idx>=0,'No option for '+word)
  assert.ok($('#modelWindow').innerHTML.includes('data-act="force" data-id="'+idx+'"'))
  engineAction('force',String(idx))
 }
 for(const [index,sampleText] of corpora.entries()){
  engineAction('sampleText',String(index))
  assert.equal($('#corpus').value,sampleText)
  assert.equal(engine.path.length,0)
  engineAction('one')
  assert.equal(engine.path.length,1)
  engineAction('generate')
  assert.ok(engine.path.length<=30)
  assert.ok(engine.path.at(-1)===STOP||engine.path.length===30)
  for(const [i,w] of engine.path.entries()){
   const opts=optionsAt(engine,i)
   assert.ok(opts.some(o=>o.word===w))
   assert.ok(Math.abs(opts.reduce((sum,o)=>sum+o.p,0)-1)<1e-10)
  }
  engineAction('rewind')
  for(const word of [...engine.sentences[0],STOP])force(word)
  assert.ok(engineView().includes('data-act="one" disabled'))
 }
 $('#corpus').value='We like pasta. We like pasta. They like soup!'
 engineAction('train')
 force('we');force('like')
 const pasta=optionsAt(engine,2).find(x=>x.word==='pasta')
 assert.equal(pasta.p,2/3)
 force('pasta');force(STOP)
 const seen=engineView()
 engineAction('token','2')
 assert.match(sheet.innerHTML,/66\.7%/)
 engineAction('rewind','2')
 assert.deepEqual(engine.path,['we','like'])
 force('soup');force(STOP)
 assert.ok(!engine.sentences.some(s=>s.join(' ')==='we like soup'))
 const ending=html=>html.match(/class="smallhead">[^<]+<\/div>\s*<p>([^<]+)/)?.[1]
 assert.ok(ending(seen)&&ending(engineView())&&ending(seen)!==ending(engineView()))
 const working=engine
 $('#corpus').value='  ... '
 engineAction('train')
 assert.equal(engine,working)
 $('#corpus').value='la la.'
 engineAction('train')
 for(let i=0;i<30;i++)force('la')
 assert.doesNotMatch(engineView(),/data-act="force"/)
 assert.match(engineView(),/data-act="one" disabled/)
 engineAction('generate')
 assert.ok(engine.path.length<=30)
 console.log('Word engine passed · '+corpora.length+' presets, custom text, odds, recombination, rewind, empty input and 30-word limit')
}
runInNewContext(scripts+'\n;('+tests.toString()+')()',{
 assert,console,document,localStorage,FormData,submit,
 window:{addEventListener(){},scrollTo(){}},history:{},setTimeout(){},clearTimeout(){}
})
