// From the repo root: node tools/render_thumbs.cjs. Requires ImageMagick.
const engine=require('../docs/miniatures.js'), fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const n=600;
fs.mkdirSync('docs/art/keepsakes',{recursive:true});
for(const name of Object.keys(engine.views)){
 const mesh=engine.create(name,n),data=mesh.render();
 execFileSync('convert',['-size',n+'x'+n,'-depth','8','rgba:-','-resize','320x320','-quality','94','docs/art/keepsakes/'+name+'.webp'],{input:data});
}
