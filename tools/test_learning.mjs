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
     assert.ok(challenge.title&&challenge.scene&&challenge.why)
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
 console.log('Passed all mission, sampling, map, word and review checks.')
}
runInNewContext(scripts+'\n;('+tests.toString()+')()',{assert,console,existsSync,root,document:{addEventListener(){}},window:{addEventListener(){}},history:{}})
