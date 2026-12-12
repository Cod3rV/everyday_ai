/** Offline geometry check. Run with node tools/test_keepsakes.mjs. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync} from 'node:fs'
import models from '../docs/miniatures.js'

const ids=['predict','context','proof','map','tools','memory','dinner','email','plan']
const size=206
assert.deepEqual(Object.keys(models.views).sort(),ids.slice().sort())
for(const id of ids){
 assert(existsSync(new URL('../docs/art/keepsakes/'+id+'.webp',import.meta.url)))
 const obj=models.create(id,size),images=new Set()
 assert(obj.triangles>0&&obj.triangles<22000)
 assert(Number.isFinite(obj.radius)&&obj.radius>0)
 for(const yaw of [0,.63,1.57,2.4,Math.PI,4.6]){
  const frame=obj.render([obj.view[0],obj.view[1]+yaw,obj.view[2]])
  assert.equal(frame.byteLength,4*size*size)
  const opaque=frame.reduce((n,v,i)=>i%4===3&&v>0?n+1:n,0)
  assert(opaque>size*size*.012,id+' has insufficient visible geometry')
  for(let i=0;i<size;i++){
   const end=size*(size-1)
   for(const j of [i,end+i,i*size,(i+1)*size-1])assert.equal(frame[4*j+3],0,id+' touches the border')
  }
  images.add(createHash('sha256').update(frame).digest('hex'))
 }
 assert.equal(images.size,6,id+' does not change with rotation')
}
console.log('Rendered nine different keepsakes at six angles each. Geometry, silhouettes and framing passed.')
