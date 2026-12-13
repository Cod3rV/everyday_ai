// Offline lesson structure check. Run with node tools/type-check.mjs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const read = file => readFileSync(new URL('../docs/'+file, import.meta.url), 'utf8')
const scripts = Array.from(read('index.html').matchAll(/<script defer src="([^"]+)"/g), m => read(m[1]))
const main = {}
const document = {addEventListener(){}, querySelector: s => s === '#main' ? main : null}

function checkLessons(){
  syncDemo = () => {} // Dynamic controls are separate from the initial reading order.
  const plain = s => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
  // Keep the room name in the header and a single tagline above the activity summary.
  assert.equal(plain(brand), 'AI Learning Room')
  const hero = explore().split('</section>')[0]
  assert.equal(plain(hero.split('<p>')[0]), 'AI, made playable.')
  assert.equal((hero.match(/<h1>/g)||[]).length, 1)
  let screens = 0
  for(const m of missions) for(let step=0;step<3;step++){
    active=m; trial={...fresh(),step}; main.innerHTML=''
    viewLab()
    const html=main.innerHTML, where=m.id+' step '+(step+1)
    const titles=[...html.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/g)]
    const prompts=[...html.matchAll(/<h2\b[^>]*class="[^"]*\bask\b[^"]*"[^>]*>([\s\S]*?)<\/h2>/g)]
    assert.doesNotMatch(html,/\bundefined\b/,where)
    assert.equal(titles.length,1,where)
    assert.match(titles[0][1],/\bid="question"/,where)
    assert.equal(plain(titles[0][2]),challenge.title,where)
    assert.match(html,/<button\b[^>]*class="[^"]*\bmini-btn\b/,where)
    const setup=html.match(/<p\b[^>]*class="[^"]*\bsetup\b[^"]*"[^>]*>([\s\S]*?)<\/p>/)
    assert.equal(plain(setup?.[1]||''),plain(challenge.desc),where)
    assert.equal(prompts.length,challenge.options ? 1 : 0,where)
    if(prompts.length){
      const task=plain(prompts[0][1])
      assert.ok(task && task!==challenge.title,where)
      assert.equal(task,plain(challenge.ask),where)
      assert.match(html,/id="task"/,where)
      assert.match(html,/role="group" aria-labelledby="task"/,where)
      assert.ok(setup.index<prompts[0].index && prompts[0].index<html.indexOf('data-act="choose"'),where)
      assert.equal(plain(html).split(task).length,2,where)
    }
    assert.equal(plain(html).split(challenge.title).length,2,where)
    screens++
  }
  assert.equal(screens,27)
  console.log('Verified lesson titles, prompts and reading order on all 27 screens.')
}
runInNewContext(scripts.join('\n')+'\n;('+checkLessons.toString()+')()', {
  assert, console, document, main, window:{addEventListener(){}}, history:{}, paletteSwitch:()=>''
})
