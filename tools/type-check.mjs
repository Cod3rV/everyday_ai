// Check the reading order, headers and local progress migration without a browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read = file => readFileSync(new URL('../docs/'+file,import.meta.url),'utf8')
const scripts=Array.from(read('index.html').matchAll(/<script defer src="([^"]+)"/g), m=>read(m[1]))
const main={}
const document={addEventListener(){},querySelector:s=>s==='#main'?main:null}

function checkLessons(){
 const plain=s=>s.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()
 assert.equal(plain(brand),'AI Learning Room')
 const hero=explore().split('</section>')[0]
 assert.equal(plain(hero.split('<p>')[0]),'AI, made playable.')
 assert.equal((hero.match(/<h1>/g)||[]).length,1)
 let screens=0
 for(const m of missions)for(let step=0;step<3;step++){
  active=m;trial={...fresh(),step};main.innerHTML='';viewLab()
  const html=main.innerHTML,where=m.id+' step '+(step+1)
  const titles=[...html.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/g)]
  assert.doesNotMatch(html,/\bundefined\b|<h2\b|class="letter"|data-act="choose"|Your starting prompt|See your updated prompt/,where)
  assert.equal(titles.length,1,where)
  assert.match(titles[0][1],/\bid="question"/,where)
  assert.equal(plain(titles[0][2]),challenge.title,where)
  assert.match(html,/<button\b[^>]*class="[^"]*\bmini-btn\b/,where)
  assert.ok(html.includes('<span class="task-name">'+m.title+'</span>'))
  assert.ok(html.indexOf('Step '+(step+1)+' of 3')<titles[0].index,where)
  assert.ok(html.indexOf('data-lab=')>titles[0].index,where)
  assert.ok(html.indexOf('class="consequence')>html.indexOf('data-lab='),where)
  assert.equal(plain(html).split(challenge.title).length,2,where)
  if(m.id==='dinner')assert.equal(plain(html).split('Your prompt').length,2,where)
  screens++
 }
 assert.equal(screens,27)
 const map=restoreTrial({step:1,pos:[74,81]},'map')
 assert.deepEqual(map.memo,{energy:74,group:81})
 const context=restoreTrial({step:2,window:3},'context')
 assert.equal(context.memo.msgCount,3)
 const before={done:['predict'],marks:[],trials:{email:{step:2}},projects:{}}
 const now={...before,done:['predict','email'],trials:{},projects:{email:{tone:'warm'}}}
 const other={done:['predict','dinner'],marks:['proof'],trials:{email:{step:2},map:{step:1}},projects:{dinner:{time:20}}}
 const merged=reconcileProgress(before,now,other)
 assert.deepEqual(merged.done,['predict','dinner','email'])
 assert.deepEqual(merged.trials,{map:{step:1}})
 assert.deepEqual(merged.projects,{email:{tone:'warm'},dinner:{time:20}})
 assert.deepEqual(merged.marks,['proof'])
 console.log('Single task heading and reading order verified for 27 screens. Migration and concurrent progress checks passed.')
}
runInNewContext(scripts.join('\n')+'\n;('+checkLessons.toString()+')()',{assert,console,document,main,window:{addEventListener(){}},history:{},paletteSwitch:()=>''})
