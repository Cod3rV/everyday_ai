/* The tiny keepsake renderer uses only geometry, local materials and Canvas 2D.
   All positions are in object space, +Y is up, and the camera faces -Z. */
'use strict';
const Room3D=(()=>{
const TAU=Math.PI*2, {sin,cos,hypot,max,min,sqrt,floor,round,abs,pow}=Math;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
 mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],unit=a=>mul(a,1/(hypot(...a)||1)),
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 normals=(a,b,c)=>unit(cross(sub(b,a),sub(c,a)));
function rot([x,y,z]){
 const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
 return [c*e, b*d*e-a*f, a*d*e+b*f, c*f,b*d*f+a*e,a*d*f-b*e, -d,b*c,a*c]
}
const transform=(m,[x,y,z])=>[m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z];
function multiply(a,b){
 const m=[];
 for(let i=0;i<9;i+=3)for(let j=0;j<3;j++)m.push(a[i]*b[j]+a[i+1]*b[j+3]+a[i+2]*b[j+6]);
 return m;
}
const origin=[0,0,0], palette={
 gold:'#ffbc55',silver:'#dbedff',rose:'#ff9379',pearl:'#f6edff',navy:'#25346c',bronze:'#be7043',amethyst:'#9242ff',aqua:'#12deed',jade:'#17c299',sapphire:'#326cff',ruby:'#f32658',coral:'#ff6464',ice:'#94e7ff',cream:'#ffefc5',lemon:'#ffdc46',ink:'#151437'
};
function mesh(id){
 const vertices=[],faces=[],colors=[];
 let M=rot(origin),O=origin,material=0;
 const paint=c=>{material=colors.indexOf(c);if(material<0)material=colors.push(c)-1};
 const vertex=(p,n)=>{let v=vertices.length/6;vertices.push(...add(O,transform(M,p)),...transform(M,n));return v};
 function tri(a,b,c){faces.push(a,b,c,material)}
 function quad(a,b,c,d){tri(a,b,c);tri(c,d,a)}
 function flat(...vs){
   const n=normals(...vs), indices=vs.map(v=>vertex(v,n));
   if(vs.length===3)tri(...indices);else quad(...indices);
 }
 function group(center,r,draw){
   const A=M,B=O;O=add(B,transform(A,center));M=multiply(A,rot(r));draw();M=A;O=B;
 }
 // Make a closed strip between two sets of samples.
 function strip(a,b){
   for(let i=0;i<a.length;i++){const j=(i+1)%a.length;quad(a[i],a[j],b[j],b[i])}
 }
 function grid(n,m,fn){
   let last;
   for(let j=0;j<=m;j++){
    const row=[];for(let i=0;i<n;i++)row.push(fn(TAU*i/n,j/m,j));
    if(last)strip(last,row);last=row;
   }
 }
 function ball(p,r,c,n=18){
   paint(c);let [a,b,d]=Array.isArray(r)?r:[r,r,r];
   grid(n,Math.ceil(n/2),(u,v)=>{
    const h=(v-.5)*Math.PI,x=cos(u)*cos(h),y=sin(h),z=sin(u)*cos(h);
    return vertex(add(p,[x*a,y*b,z*d]),unit([x/a,y/b,z/d]))
   })
 }
 function ring(p,r,t,c,n=40,m=9){
  paint(c);
  grid(m,n,(u,v)=>{
   const a=v*TAU,H=[cos(a),sin(a),0],N=[cos(a)*cos(u),sin(a)*cos(u),sin(u)];
   return vertex(add(p,add(mul(H,r),mul(N,t))),N)
  })
 }
 function path(points,r1,r2,n,caps){
   let U,last;
   for(let i=0;i<points.length;i++){
      const p=points[i],q=i/(points.length-1),r=r1*(1-q)+r2*q;
      const d=unit(sub(points[min(i+1,points.length-1)],points[max(0,i-1)]));
      if(!U||abs(U[0]*d[0]+U[1]*d[1]+U[2]*d[2])>.99)U=abs(d[0])<.9?[1,0,0]:[0,1,0];
      const V=unit(cross(d,U));U=cross(V,d);
      const row=[],cap=[],isEnd=!i||i===points.length-1;
      for(let j=0;j<n;j++){
       let a=TAU*j/n,N=add(mul(U,cos(a)),mul(V,sin(a))),p1=add(p,mul(N,r));
       row.push(vertex(p1,r1===r2?N:unit(add(N,mul(d,(r1-r2)/(hypot(...sub(points[1],points[0]))||1))))));
       if(caps&&isEnd)cap.push(vertex(p1,d))
      }
      for(let k=2;k<cap.length;k++)tri(cap[0],cap[k-1],cap[k]);
      if(last)strip(last,row);last=row;
   }
 }
 function tube(points,r,c,n=9){paint(c);path(points,r,r,n,true)}
 function rod(a,b,r,c,r2=r,n=16){paint(c);path([a,b],r,r2,n,true)}
 function lathe(p,profile,c,n=32){
   paint(c);grid(n,profile.length-1,(u,v,i)=>{
    const [r,y]=profile[i],[r0,y0]=profile[max(0,i-1)],[r1,y1]=profile[min(profile.length-1,i+1)];
    return vertex(add(p,[r*cos(u),y,r*sin(u)]),unit([cos(u)*(y1-y0),r0-r1,sin(u)*(y1-y0)]))
   })
 }
 function box(p,dims,c,b=.04){
   paint(c);const h=mul(dims,.5);b=min(b,min(...h)*.92);
   for(let k=0;k<3;k++)for(let sign of [-1,1]){
    const a=(k+1)%3,d=(k+2)%3;
    if(b<=0){
     const corners=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,y])=>{let q=p.slice();q[a]+=h[a]*x;q[d]+=h[d]*y;q[k]+=h[k]*sign;return q});
     flat(...corners);continue;
    }
    const grid=[];
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const normal=[0,0,0],pt=[0,0,0];
      normal[k]=sign;normal[a]=i===0?-1:i===3?1:0;normal[d]=j===0?-1:j===3?1:0;
      let N=unit(normal);pt[k]=(h[k]-b)*sign;pt[a]=(h[a]-b)*(i<2?-1:1);pt[d]=(h[d]-b)*(j<2?-1:1);
      grid.push(vertex(add(p,add(pt,mul(N,b))),N));
      let t=grid.length-1;
      if(i&&j)quad(grid[t-5],grid[t-4],grid[t],grid[t-1])
    }
   }
 }
 function shape(p,poly,depth,c,b=0){
   paint(c);
   const n=poly.length,z=depth/2;
   b=min(b,z*.92);const radius=max(...poly.map(q=>hypot(...q)))||1;
   const pt=(i,d,f=1)=>add(p,[poly[i][0]*f,poly[i][1]*f,d]);
   for(let i=0;i<n;i++){
    let j=(i+1)%n;flat(pt(i,-z+b),pt(j,-z+b),pt(j,z-b),pt(i,z-b));
    if(b)for(let s of [-1,1])flat(pt(i,s*(z-b)),pt(j,s*(z-b)),pt(j,s*z,1-b/radius),pt(i,s*z,1-b/radius))
   }
   // Ear clipping supports the concavities of the envelope seal and letter forms.
   const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   const indices=poly.map((_,i)=>i);
   if(poly.reduce((s,v,i)=>s+area([0,0],v,poly[(i+1)%n]),0)<0)indices.reverse();
   while(indices.length>2){
     let t=indices.findIndex((a,i)=>{
       const b=indices[(i+1)%indices.length],c=indices[(i+2)%indices.length],A=poly[a],B=poly[b],C=poly[c];
       return area(A,B,C)>1e-10&&!indices.some(j=>j!==a&&j!==b&&j!==c&&area(A,B,poly[j])>=0&&area(B,C,poly[j])>=0&&area(C,A,poly[j])>=0)
     });
     if(t<0)break;
     let j=(t+1)%indices.length;
     for(let s of [-1,1])flat(...[indices[t],indices[j],indices[(j+1)%indices.length]].map(i=>pt(i,s*z,1-b/radius)));
     indices.splice(j,1);
   }
 }
 function star(p,r,c,n=4,d=r*.38){
   paint(c);for(let i=0;i<2*n;i++){
     const peak=j=>add(p,mul([sin(Math.PI*j/n),cos(Math.PI*j/n),0],r*(j%2?(n===4?.327:.48):1)));
     for(let sign of [-1,1])flat(add(p,[0,0,sign*d*.5]),peak(i),peak(i+1))
   }
 }
 const api={rod,tube,ring,lathe,ball,group,box,shape,star};
 if(['map','tools','memory'].includes(id))techModels(id,api);
 else if(['plan','dinner','email'].includes(id))dailyModels(id,api);
 else coreModels(id,api);
 let lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 for(let i=0;i<vertices.length;i+=6)for(let j=0;j<3;j++){lo[j]=min(lo[j],vertices[i+j]);hi[j]=max(hi[j],vertices[i+j])}
 let mid=mul(add(lo,hi),.5),radius=0;
 for(let i=0;i<vertices.length;i+=6){
   for(let j=0;j<3;j++)vertices[i+j]-=mid[j];
   radius=max(radius,hypot(vertices[i],vertices[i+1],vertices[i+2]))
 }
 return {points:new Float32Array(vertices),tris:new Uint32Array(faces),colors,radius}
}

// Precomputed studio lighting indexed by normal: amber horizon, broad softboxes,
// blue edge light and a sharp white glint. No textures or remote resources.
const materials=new Map();
function surface(name){
 if(materials.has(name))return materials.get(name);
 const metal=['gold','silver','rose','bronze'].includes(name),glass=['jade','amethyst','sapphire','aqua','ruby','ice'].includes(name);
 const rgb=parseInt((palette[name]||name).slice(1),16),r=rgb>>16,g=rgb>>8&255,b=rgb&255;
 const tex=new Uint32Array(256*256);
 for(let i=0;i<65536;i++){
   let x=((i&255)-127.5)/127.5,y=((i>>8)-127.5)/127.5,z=sqrt(max(.0001,1-x*x-y*y));
   const rim=pow(1-z,2.5),key=max(0,-.48*x+.67*y+.57*z),light=.39+.45*key+.23*y+.15*z;
   const lobe=(u,v,w,h)=>Math.exp(-(((x-u)/w)**2+((y-v)/h)**2));
   const soft=lobe(-.39,.46,.4,.27), shine=lobe(-.38,.49,.197,.085)+.58*lobe(-.41,.355,.085,.038)+.7*lobe(-.09,.6,.075,.063);
   const blue=lobe(.77,.23,.14,.49)+.43*lobe(.63,.61,.15,.14);
   const pink=lobe(-.08,-.86,.49,.105)+.81*lobe(-.75,-.43,.07,.25);
   const spec=(shine*219+soft*44)*(metal?1.3:glass?1:.8);
   const k=metal?.80+.40*y-.56*Math.exp(-(((y+.14+.1*x)/.137)**2))+.38*sin(7*y+1.8*x+.98)*sin(4*x+1.5)+.62*soft+rim*.93:light+(glass?.53*rim:.12*rim);
   const flash=metal?100*lobe(-.13,.07,.68,.055)+175*lobe(.43,-.41,.14,.35)+170*lobe(-.74,.1,.065,.48):0;
   let R=r*k+spec+flash+blue*70+pink*149+rim*73+8,
       G=g*k+spec+flash*.94+blue*139+pink*57+rim*69+5,
       B=b*k+spec*1.04+flash*.83+blue*218+pink*88+rim*106+(metal?0:16);
   if(glass){const core=lobe(-.13,-.54,.5,.25);R+=core*34;G+=core*48;B+=core*67}
   tex[i]=0xff000000|(min(255,B)|0)<<16|(min(255,G)|0)<<8|(min(255,R)|0);
 }
 materials.set(name,tex);return tex
}
const views={predict:[.28,-.31,-.11],context:[.27,-.22,-.04],proof:[.17,-.36,-.09],map:[.22,-.17,-.105],tools:[.2,-.26,-.26],memory:[.42,-.71,0],dinner:[.34,-.18,-.04],email:[.14,-.25,.08],plan:[.12,-.33,-.09]};
function create(id,n){
 const {points:P,tris:T,colors,radius}=mesh(id),tex=colors.map(surface),V=new Float32Array(P.length);
 const rgba=new Uint8ClampedArray(n*n*4),pixels=new Uint32Array(rgba.buffer),depth=new Float32Array(n*n);
 function render(view=views[id],zoom=1){
   const [x,y,z]=view;
   const m=multiply(rot([0,0,z]),multiply(rot([x,0,0]),rot([0,y,0])));
   const scale=.45*n*zoom/radius;
   pixels.fill(0);depth.fill(-1e6);
   for(let i=0;i<P.length;i+=3){
     const a=P[i],b=P[i+1],c=P[i+2],u=m[0]*a+m[1]*b+m[2]*c,v=m[3]*a+m[4]*b+m[5]*c,w=m[6]*a+m[7]*b+m[8]*c;
     if(i%6===0){
       const s=scale/(1-.105*w/radius);
       V[i]=n*.5+u*s;V[i+1]=n*.5-v*s;V[i+2]=w*scale;
     }else {V[i]=u;V[i+1]=v;V[i+2]=w}
   }
   for(let i=0;i<T.length;i+=4){
     const a=T[i]*6,b=T[i+1]*6,c=T[i+2]*6;
     const x=V[a],y=V[a+1],u=V[b]-x,v=V[b+1]-y,h=V[c]-x,k=V[c+1]-y,det=u*k-v*h;
     if(abs(det)<.005)continue;
     const x0=max(0,Math.ceil(min(x,V[b],V[c]))),x1=min(n-1,floor(max(x,V[b],V[c])));
     const y0=max(0,Math.ceil(min(y,V[b+1],V[c+1]))),y1=min(n-1,floor(max(y,V[b+1],V[c+1])));
     const mat=tex[T[i+3]],dx=k/det,ex=-v/det;
     for(let Y=y0;Y<=y1;Y++){
       let s=((x0-x)*k-(Y-y)*h)/det,t=((Y-y)*u-(x0-x)*v)/det;
       for(let X=x0,p=Y*n+x0;X<=x1;X++,p++,s+=dx,t+=ex){
         const f=1-s-t;
         if(s<-.00001||t<-.00001||f<-.00001)continue;
         const Z=f*V[a+2]+s*V[b+2]+t*V[c+2];
         if(Z<=depth[p])continue;
         depth[p]=Z;
         const nx=f*V[a+3]+s*V[b+3]+t*V[c+3],ny=f*V[a+4]+s*V[b+4]+t*V[c+4],nz=f*V[a+5]+s*V[b+5]+t*V[c+5];
         const q=(nz<0?-127.49:127.49)/sqrt(nx*nx+ny*ny+nz*nz+.00001);
         pixels[p]=mat[((128+ny*q)|0)*256+((128+nx*q)|0)];
       }
     }
   }
   // Contact occlusion where parts meet.
   const d=max(2,round(n*.018)),d2=d*2,offsets=[1,-1,-n,n,d,-d,d*n,-d*n,d2+n*d2,-d2+n*d2,d2-n*d2,-d2-n*d2];
   for(let i=0;i<pixels.length;i++)if(pixels[i]){
     let occ=0;
     for(let j=0;j<12;j++){
      const dz=depth[i+offsets[j]]-depth[i];
      if(dz>(j<4?1:j<8?d*.8:d2)&&dz<d*11)occ+=1-dz/(d*11)
     }
     if(occ>0){
       const col=pixels[i],a=1-.048*occ;
       pixels[i]=0xff000000|(((col>>16&255)*a)|0)<<16|(((col>>8&255)*a)|0)<<8|(((col&255)*a)|0)
     }
   }
   return rgba;
 }
 return {render,n,radius,vertices:P.length/6,triangles:T.length/4,view:views[id].slice()}
}
return {create,views};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Room3D;
function coreModels(id,g){
 const {ball,rod,tube,ring,lathe,box,group,star,shape}=g,T=Math.PI*2,
   path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n)), {sin,cos}=Math;
 const hoop=(p,r,s,c)=>group(p,[Math.PI/2,0,0],()=>ring([0,0,0],r,s,c,48,8));
 const pin=(p,s)=>group(p,[0,0,.07],()=>star([0,0,0],s,'gold'));
 if(id==='predict'){
   // Each block carries a raised letter on one face and a constellation on the reverse.
   function block(center,orientation,w,color,letter){
    group(center,orientation,()=>{
     const z=w/2;box([0,0,0],[w,w,w],color,w*.16);
     for(let d of [-1,1])group([0,0,z*d],[0,d===1?0:Math.PI,0],()=>{
       box([0,0,-.023],[w*.802,w*.802,.07],'gold',.054);
       box([0,0,.002],[w*.751,w*.751,.067],color,.08);
       if(d===-1){star([0,0,.046],.279*w,'pearl',4,.105);return}
       const stick=(pts,c,r,depth)=>{
         let f=pts.map(([x,y])=>[w*x,w*y,depth]);tube(f,r*w,c,12);
         ball(f[0],r*w,c,10);ball(f.at(-1),r*w,c,10)
       };
       const strokes=letter==='A'?[[[-.19,-.21],[0,.23],[.19,-.21]],[[-.125,-.076],[.125,-.076]]]:
       letter==='B'?[[[-.145,-.218],[-.145,.218]],...[.109,-.109].map(y=>[[-.145,y+.108],...path(12,u=>[.013+.145*sin(Math.PI*u),y+cos(Math.PI*u)*.108]),[-.145,y-.108]])]:
       [path(17,u=>[.20*cos(.68+u*4.92),.222*sin(.68+u*4.92)])];
       strokes.forEach(lines=>stick(lines,'gold',.058,.059));strokes.forEach(lines=>stick(lines,'cream',.046,.08))
     });
     for(let d of [-1,1])group([d*z,0,0],[0,d*Math.PI/2,0],()=>{
       ring([0,0,0],w*.276,w*.023,'gold',30,7);
       star([0,0,.01],w*.216,'cream',4,w*.1)
     });
     hoop([0,z,0],w*.24,.018,'gold');hoop([0,-z,0],w*.22,.018,'gold');
     for(let sign of [-1,1])ball([0,z*sign,0],[w*.12,w*.06,w*.12],'pearl',14);
    })
   }
   block([-.63,-.39,.23],[.04,-.12,-.095],1.07,'amethyst','A');
   block([.56,-.29,-.05],[-.17,.57,-.13],.93,'sapphire','B');
   block([.03,.64,-.09],[.03,-.04,.21],.91,'#ec66ac','C');
   pin([.86,.66,.22],.162);pin([-.86,.48,-.1],.138);ball([-.76,.7,.04],.038,'aqua')
 }
 if(id==='context'){
   // A tiny floating island with a river that disappears under the treeline.
   const wood='#7b4940';
   lathe([0,0,0],[[0,-1.03],[.33,-.86],[.61,-.65],[.97,-.31],[1.14,-.14],[1.15,-.03],[0,.015]],'navy',12);
   for(let i=0;i<14;i++){
     const a=i*T/14,r=.88+.06*sin(4*a);
     let p=[r*cos(a),-.13,r*sin(a)],q=[.65*r*cos(a),-.54-.3*(1+sin(3*a))*.5,.65*r*sin(a)];
     rod(p,q,.24,i%3===1?'#1c636f':'#284b74',.012,5)
   }
   hoop([0,-.26,0],1.055,.026,'gold');hoop([0,-.85,0],.42,.025,'gold');
   ball([0,-.04,0],[1.18,.21,1.18],'#21aa75',32);
   function pine(x,y,z,h,tint){
     let point=t=>[x,y+h*t,z];rod(point(0),point(.35),h*.055,wood);
     for(let i=0;i<3;i++)rod(point(.17+i*.226),point(.64+i*.21),h*(.255-i*.045),i===2?'#60e2a5':i===1?'#10af8f':tint,.008,9);
     ball(point(1.08),h*.029,'gold',10)
   }
   ;[[-.58,-.19,.99],[-.85,.22,.61],[-.53,.56,.44],[-.1,-.57,.68],[.75,-.04,.77],[.83,.36,.39],[.51,-.63,.51]].forEach(([x,z,h])=>pine(x,.109,z,h,'#066575'));
   for(let i=0;i<12;i++){
     const a=i/12*T;
     ball([.96*sin(a),.095,.96*cos(a)],[.12,.105,.112],i%3?'#5ccd60':'lemon',10)
   }
   for(let i=-2;i<=2;i++){
    let p=path(23,t=>[.105+.16*sin(6.8*t-.4)+i*.07,.17-.131*Math.pow(Math.abs(t*1.66-.66),2),t*1.72-.63]);
    p.push([.13+i*.07,0,1.145],[.125+i*.07,-.16,1.18],[.123+i*.07,-.71-.161*cos(i*3),1.19]);
    tube(p,.052,i===1?'ice':i===-1?'sapphire':'aqua',9);
    ball([.12+i*.075,p.at(-1)[1]-.082,1.19],[.038,.079,.038],'ice',10)
   }
   for(let x of [-1,1])for(let z of [.2,.37])rod([x*.48,.095,z],[x*.48,.31,z],.025,'gold');
   for(let j=0;j<8;j++)box([-.47+j*.133,.227+.049*sin(Math.PI*j/7),.285],[.125,.033,.251],'#eda655',.013);
   pin([.43,1.035,.02],.169);pin([.715,.914,-.03],.066);pin([-.86,.91,.44],.082)
 }
 if(id==='proof'){
  // A pocket loupe holding its own ringed planet.
  group([-.21,.2,0],[0,0,-.70],()=>{
   for(let i of [-1,1])ring([0,.16,.08*i],.765,.051,'gold',58,10);
   ring([0,.16,0],.767,.104,'bronze',54,12);
   ring([0,.16,0],.643,.039,'aqua',52,10);
   for(let i=0;i<12;i++){
     let a=i*T/12;ball([.770*sin(a),.16+.77*cos(a),.117],.031,'cream',10)
   }
   lathe([0,0,0],[[0,-1.91],[.094,-1.88],[.143,-1.79],[.12,-1.61],[.092,-.98],[.145,-.86],[.09,-.69],[0,-.57]],'amethyst');
   rod([0,-1.81,0],[0,-.607,0],.08,'gold');
   for(let [y,r] of [[-1.8,.139],[-1.71,.14],[-1,.108],[-.925,.137],[-.85,.142],[-.74,.094]])hoop([0,y,0],r,.033,'gold');
   ball([0,-1.873,0],[.117,.083,.119],'gold');
   group([0,.16,0],[.36,-.1,1.04],()=>{
    ball([0,0,0],.379,'#f46924',38);hoop([0,0,0],.552,.035,'gold');hoop([0,0,0],.48,.017,'cream');
    for(let i of [-.223,-.163,.126,.179,.243])hoop([0,i,0],Math.sqrt(.377*.377-i*i),.012,i<0?'rose':'lemon')
   })
  });
  pin([.65,1.01,.24],.19);pin([.94,.807,.09],.08);pin([-.87,-.526,.27],.131)
 }
}
// Miniature keepsakes for the embedding, tool use, and memory lessons.
function techModels(id,g){
  const {ball,box,rod,tube,ring,lathe,shape,star,group}=g;
  const PI=Math.PI, half=PI/2, tau=2*PI;
  const polar=(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
  const hoop=(y,r,d,m,n=36,k=7)=>group([0,y,0],[half,0,0],()=>ring([0,0,0],r,d,m,n,k));
  const spindle=(y,t,r,m,n=28)=>rod([0,y-t/2,0],[0,y+t/2,0],r,m,r,n);

  if(id==='map'){
    // A spatial constellation. Connections pass in front of and behind the equator.
    const hub=[0,0,0];
    const gems=[
      [[-.76,.80,.12],.214,'sapphire', .44, .62],
      [[1.04,.59,-.18],.226,'aqua', -.68,-.48],
      [[.86,-.61,.32],.209,'sapphire', .53,-.22],
      [[-1.05,-.68,-.37],.171,'aqua', .22,.38],
      [[-1.10,.025,-.71],.134,'sapphire', -.16,.31],
      [[.084,-.752,.9],.145,'ice', .24,-.62]
    ];
    for(const [p,r] of gems) {
      rod(hub,p,r<.15?.013:.022,'gold',r<.15?.011:.015,10);
      const d=Math.hypot(...p);
      rod(p.map(x=>x*(1-(r+.045)/d)),p,.039,'bronze',.045,10);
      ball(p.map(x=>x*(1-(r+.061)/d)),.031,'cream',8);
    }
    for(const [i,j] of [[0,4],[4,3],[5,3],[1,2]]){
      const p=gems[i][0],q=gems[j][0];
      rod(p,q,.009,'silver',.009,8);
      ball(p.map((v,k)=>.43*v+.57*q[k]),.028,'gold',8);
    }
    ball(hub,.365,'sapphire',42);
    group(hub,[1.26,.16,.47],()=>{
      ring(hub,.377,.026,'gold',48,8);
      ring(hub,.503,.013,'rose',48,6);
      for(let i=0;i<12;i++){
        const a=i*tau/12;
        ball([.503*Math.cos(a),.503*Math.sin(a),0],i%3?.019:.041,i%3?'gold':'ice',8);
      }
    });
    group(hub,[-.064,.562,.04],()=>star([0,0,.363],.111,'cream',4,.066));
    for(const [p,r,m,tilt,spin] of gems){
      ball(p,r,m,r>.15?30:24);
      if(r>.15)group(p,[1.34,tilt,spin],()=>{
        ring(hub,r*1.06,.013,'gold',28,7);
        ball([r*1.06,0,0],.029,'cream',10);
      });
    }
    // A few loose stars mark the depth of the scene when turned.
    for(const [x,y,z,r] of [[.42,.806,.31,.105],[-.322,-.498,.51,.09],[1.15,-.135,-.26,.074],[.712,-.10,.70,.067]]){
      star([x,y,z],r,'gold',4,r*.55);
      ball([x+.073,y+.104,z-.05],r*.24,'pearl',8);
    }
  }

  if(id==='tools'){
    // Porcelain hull with a three-tier coupler and a recessed amber thruster.
    group([0,-.14,0],[0,0,0],()=>{
      lathe([0,0,0],[[0,-.54],[.26,-.54],[.37,-.45],[.404,-.30],[.404,.245],[.385,.32],[.315,.43],[.225,.455],[0,.455]],'pearl',36);
      hoop(-.397,.394,.033,'gold');
      hoop(-.31,.401,.013,'bronze');
      hoop(.252,.401,.029,'gold');
      hoop(.314,.38,.013,'rose');
      spindle(.471,.078,.214,'bronze');
      spindle(.521,.048,.237,'gold');
      spindle(.59,.134,.117,'navy');
      hoop(.6,.12,.016,'rose',24);
      spindle(-.528,.092,.294,'navy');
      hoop(-.552,.286,.025,'rose');
      lathe([0,0,0],[[0,-.704],[.19,-.704],[.263,-.675],[.222,-.611],[.224,-.557],[0,-.557]],'bronze',28);
      hoop(-.68,.241,.021,'gold',28);
      ball([0,-.70,0],[.175,.052,.175],'lemon',16);
      for(let i=0;i<12;i++){
        const a=(i+.5)*tau/12;
        ball(polar(a,.391,.31),.021,'navy',7);
        ball(polar(a,.398,-.39),.022,'bronze',7);
      }
      // Lenses, fastening plates and service vents extend all around the hull.
      for(let i=0;i<2;i++)group([0,0,0],[0,i*PI,0],()=>{
        rod([0,-.012,.361],[0,-.012,.432],.221,'bronze',.207,28);
        ring([0,-.012,.432],.188,.023,'gold',32,8);
        ball([0,-.012,.436],[.165,.165,.097],i?'aqua':'amethyst',20);
        ring([0,-.012,.483],.139,.008,'rose',24,6);
        star([0,-.014,.532],.074,'cream',4,.019);
        for(const side of [-1,1]){
          group([0,0,0],[0,side*.83,0],()=>{
            box([0,-.047,.401],[.129,.295,.026],'bronze',.012);
            for(let j=0;j<4;j++)box([0,.034-.054*j,.419],[.089,.021,.014],j===0?'aqua':'navy',0);
            ball([0,.177,.404],.029,'gold',9);
          });
        }
      });
    });
    // Two-sided solar cells. The exposed gaps form the conductive grid.
    for(const side of [-1,1]) group([0,-.115,0],[0,side===1?0:PI,0],()=>{
      rod([.34,0,0],[.727,0,0],.071,'bronze');
      for(const [x,r,w,c] of [[.428,.132,.063,'gold'],[.531,.096,.031,'rose'],[.625,.108,.061,'gold']]){
        rod([x-w/2,0,0],[x+w/2,0,0],r,c,r,16);
      }
      group([1.085,0,0],[-.13*side,0,0],()=>{
        box([0,0,0],[.896,.749,.067],'gold',.032);
        box([0,0,0],[.826,.684,.074],'bronze',.016);
        for(let i=0;i<4;i++)for(let j=0;j<3;j++){
          const paint=['#231d68','#3d38a1','#292c96','#2747a8','#4f63dc','#3a4fc4'][(i+j*3)%6];
          box([.204*(i-1.5),.226*(j-1),0],[.191,.213,.081],paint,.012);
        }
        for(let j=-1;j<=1;j++){
          for(const k of [-1,1])box([0,j*.226+k*.037,0],[.808,.006,.083],'#6d87d9',0);
        }
        for(const a of [-1,1])for(const b of [-1,1])ball([a*.42,b*.345,0],[.022,.022,.048],'cream',7);
      });
    });
    // A real concave dish and a three-strut receiver, pitched toward the observer.
    group([0,.49,0],[.47,0,-.40],()=>{
      ball([0,0,0],.126,'gold',16);
      lathe([0,0,0],[[0,.01],[.137,.018],[.28,.07],[.386,.15],[.456,.225],[.47,.258],[.452,.273],[.34,.17],[.22,.103],[.106,.073],[0,.065]],'cream',36);
      hoop(.257,.46,.024,'gold',40,8);
      for(let i=0;i<8;i++){
        const a=i*tau/8;
        tube([[.109,.006],[.28,.063],[.392,.146],[.46,.228]].map(([r,y])=>polar(a,r,y)),.009,'rose',6);
      }
      for(let i=0;i<3;i++){
        const a=i*tau/3+.44;
        rod(polar(a,.423,.247),[0,.575,0],.011,'bronze',.01,8);
        ball(polar(a,.423,.247),.024,'gold',8);
      }
      spindle(.518,.109,.052,'gold',14);
      ball([0,.58,0],.068,'ruby',14);
      spindle(.121,.099,.059,'bronze',16);
      ball([0,.184,0],.052,'amethyst',12);
    });
  }

  if(id==='memory'){
    // Three aligned floating boards, a translucent-looking turquoise laminate
    // over a petrol core, with gold contacts and exposed vias at the corners.
    for(let layer=-1;layer<=1;layer++)group([0,.51*layer,0],[0,0,0],()=>{
      box([0,0,0],[1.68,.189,1.68],'#084559',.071);
      for(const s of [-1,1]){
        box([0,s*.082,0],[1.694,.066,1.694],'aqua',.032);
        box([0,s*.114,0],[1.55,.023,1.55],'#087d8c',.011);
      }
      for(let i=0;i<4;i++)group([0,0,0],[0,i*half,0],()=>{
        for(let p=-3;p<=3;p++){
          const x=p*.171;
          box([x,0,.836],[.091,.104,.029],'gold',0);
          if(layer===1){
            const end=[x*.609,.138,.37];
            const via=[x,.138,.54+.038*Math.abs(p)];
            const contact=[x,.138,.73];
            tube([end,[end[0],.138,.427],via,contact],.009,p%2?'ice':'gold',6);
            rod([x,.122,.73],[x,.15,.73],.033,'gold',.033,10);
          }
        }
        for(const s of [-1,1])ball([s*.682,0,.838],.041,'ice',9);
        if(layer<1){
          for(const s of [-1,1]){
            const x=s*.384;
            tube([[x,.133,.3],[x,.133,.423],[s*.272,.133,.57],[s*.272,.133,.711]],.01,'aqua',6);
            rod([s*.272,.123,.711],[s*.272,.148,.711],.032,'gold',.032,10);
          }
          rod([.64,.124,.64],[.64,.22,.64],.056,'bronze',.04,12);
          rod([.64,.28,.64],[.64,.384,.64],.04,'gold',.056,12);
          ball([.64,.25,.64],.034,'ice',10);
        }
        if(layer===1){
          rod([.694,.122,.694],[.694,.152,.694],.055,'gold',.055,14);
          ball([.694,.156,.694],[.039,.018,.039],'aqua',10);
        }
      });
      box([0,.144,0],[.788,.064,.788],'gold',.03);
      box([0,.178,0],[.726,.066,.726],'navy',.029);
      box([0,.219,0],[.601,.079,.601],layer===1?'jade':'aqua',.037);
      if(layer===1){
        group([0,.259,0],[-half,0,0],()=>{
          ring([0,0,0],.242,.013,'gold',32,6);
          star([0,0,.025],.2,'pearl',4,.086);
        });
      }
      if(layer===-1){
        box([0,-.13,0],[.825,.032,.825],'bronze',.015);
        box([0,-.151,0],[.704,.036,.704],'#053954',.017);
        for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
          ball([x*.133,-.169,z*.133],[.037,.018,.037],'gold',8);
        }
      }
    });
  }
}
function dailyModels(id,g){
  const {ball,box,rod,tube,ring,lathe,shape,star,group}=g;
  const pi=Math.PI, turn=pi*2, cos=Math.cos, sin=Math.sin;
  // Decorative paths are deterministic so every visitor sees the same hand-built miniature.
  function path(n,at){
    return Array.from({length:n+1},(_,i)=>at(i/n));
  }
  if(id==='dinner'){
    // Porcelain bowl with a vermilion glaze and fine bands of brass.
    function band(y,r,tone,size){
      group([0,y,0],[pi/2,0,0],()=>ring([0,0,0],r,size,tone,44,7));
    }
    lathe([0,0,0],[[0,-1.10],[.43,-1.10],[.49,-1.08],[.50,-1.03],[.48,-.98],
      [.61,-.93],[.84,-.81],[1.03,-.63],[1.16,-.45],[1.23,-.24],[1.22,-.19],
      [1.17,-.18],[1.11,-.30],[0,-.31]],'cream',44);
    lathe([0,0,0],[[.58,-.954],[.71,-.90],[.852,-.813],[1.043,-.635],[1.13,-.52]],'#ee5944',44);
    band(-1.07,.49,'gold',.031);
    band(-.92,.676,'gold',.019);
    band(-.52,1.124,'gold',.026);
    band(-.433,1.179,'rose',.013);
    band(-.215,1.207,'gold',.043);
    // Sauce under little tangled nests of spaghetti.
    ball([0,-.284,0],[1.115,.368,1.115],'#c53d14',22);
    const noodle=['#ffb139','#ffda76','#f89425','#ffe68e','#ffc35b'];
    for(let i=0;i<12;i++){
      const r=1.028-i*.077;
      tube(path(36,t=>{
        const a=t*turn+.91*i;
        const w=r+.045*sin(4*a+.97*i);
        return [w*cos(a),.237-.319*r*r+.056*sin(a*3+i*2.1)+.033*cos(a*6+i),w*sin(a)];
      }),.049,noodle[i%5],6);
    }
    // A braid along the rim sits above the tomato base.
    for(let i=0;i<3;i++){
      tube(path(59,t=>{
        const a=turn*t, w=1.044-i*.079+.047*sin(5*a+2.13*i);
        return [w*cos(a),-.066+i*.051+.044*sin(a*7+1.144*i),w*sin(a)];
      }),.049,noodle[(i*3+2)%5],6);
    }
    function tomato(x,y,z,s){
      group([x,y+.025,z],[.16,s*5,-.25],()=>{
        ball([0,0,0],[s,s*.94,s],'#ed3320',14);
        for(let i=0;i<4;i++){
          const a=i*pi/2;
          rod([0,s*1.04,0],[cos(a)*s*.6,s*.81,sin(a)*s*.6],s*.2,'#519833',s*.02,5);
        }
      });
    }
    tomato(-.74,.036,.457,.201);
    tomato(.734,.080,.455,.161);
    tomato(.7,.043,-.49,.193);
    tomato(-.49,.124,-.705,.155);
    tomato(.25,.156,.544,.18);
    function basil(pos,rot,s){
      group(pos,rot,()=>{
        ball([0,0,0],[.13*s,.255*s,.056*s],'#6bb82c',12);
        tube([[0,-.225*s,.027*s],[0,.02*s,.061*s],[0,.216*s,.029*s]],.011*s,'#c6e56a',5);
      });
    }
    basil([-.30,.256,.545],[.62,0,.94],.96);
    basil([-.095,.258,.573],[.86,.15,-.62],.88);
    basil([.62,.226,.033],[-.5,.51,-1.14],1.11);
    basil([-.87,.079,-.17],[-.67,-.64,.57],.84);
    basil([-.19,.235,-.461],[-.45,.55,.42],.88);
    // Fork tips run through the coil and stay visible from behind the bowl.
    group([.042,.60,-.10],[.06,.05,-.69],()=>{
      for(const x of [-.18,-.06,.06,.18]){
        rod([x,-.221,0],[x,.288,0],.012,'gold',.039,8);
      }
      shape([0,.282,0],[[-.214,-.028],[.214,-.028],[.20,.054],[.061,.174],[-.061,.174],[-.20,.054]],.068,'gold',.014);
      rod([0,.402,0],[0,1.065,0],.048,'gold',.07,12);
      rod([0,.666,0],[0,1.142,0],.078,'#4fa7a4',.10,12);
      ball([0,1.15,0],[.109,.126,.109],'gold',12);
      rod([0,.643,0],[0,.714,0],.089,'gold',.089,12);
      for(let i=0;i<3;i++){
        tube(path(39,t=>{
          const a=turn*(t*1.65+i/3),r=.25+.024*cos(3*a);
          return [r*cos(a),-.072+.322*t,r*.67*sin(a)];
        }),.041,noodle[i],7);
      }
    });
    for(let i=0;i<3;i++){
      tube(path(18,t=>[-.102+.163*i+.148*sin(t*5+.655*i),.145+.454*t,.052+.082*sin(t*6+i)]),.034,noodle[i+1],6);
    }
    basil([-.765,.72,-.046],[.25,.46,.82],.86);
    tomato(-.96,.421,.09,.122);
    star([-.44,1.142,.09],.116,'gold');
    star([1.061,.453,-.04],.148,'gold');
  }else if(id==='email'){
    // Open coral envelope. Each folded sheet has its own bevel and thickness.
    const coral='#f58371', pink='#ffc4b5', paper='#fff1db';
    box([0,-.26,-.164],[2.436,1.50,.149],coral,.067);
    // Carry the paper around the corners so the folds meet in profile.
    box([0,-.902,-.014],[2.404,.185,.358],pink,.051);
    for(const side of [-1,1]){
      box([side*1.16,-.264,-.018],[.102,1.4,.268],pink,.044);
    }
    shape([0,0,-.172],[[-1.198,.418],[1.198,.418],[.111,1.254],[0,1.278],[-.111,1.254]],.112,pink,.026);
    tube([[-1.19,.464,-.18],[-.121,1.248,-.18],[0,1.279,-.18],[.121,1.248,-.18],[1.19,.464,-.18]],.03,'rose',7);
    // Embossed stationery and a brilliant four-point letterhead.
    group([0,.192,-.016],[0,0,-.082],()=>{
      box([0,0,0],[2.081,1.387,.112],'#6234aa',.043);
      box([0,0,.048],[2.017,1.318,.054],'#9a65ef',.022);
      box([-.114,.535,.082],[.894,.027,.023],'#eccbff',.009);
      star([.575,.515,.091],.117,'gold',4,.048);
      for(let i=0;i<3;i++){
        const w=[1.054,1.249,.824][i];
        box([-.675+w/2,.307-.182*i,.082],[w,.067,.044],i===0?'pearl':'#dbc1ff',.019);
      }
      star([-.742,.527,.093],.088,'pearl',4,.032);
    });
    for(const side of [-1,1]){
      const x=side*1.203;
      const points=[[x,-.964],[x,.446],[-side*.23,-.386]];
      if(side===-1) points.reverse();
      shape([0,0,.105],points,.104,paper,.035);
      tube([[x,.456,.14],[side*.05,-.219,.14]],.022,'gold',7);
      rod([x,-.928,.105],[x,.398,.105],.041,'cream',.041,8);
    }
    shape([0,0,.17],[[-1.184,-.976],[1.184,-.976],[1.19,-.911],[.158,-.165],
      [.063,-.116],[-.063,-.116],[-.158,-.165],[-1.19,-.911]],.119,'#ffcfb9',.054);
    tube([[-1.186,-.921,.211],[-.107,-.14,.211],[0,-.114,.211],[.107,-.14,.211],[1.186,-.921,.211]],.023,'rose',8);
    // Scalloped lacquer seal, brass bezel and a dimensional pearl star.
    for(let i=0;i<14;i++){
      const a=i*turn/14;
      ball([.235*cos(a),-.287+.235*sin(a),.25],.079,'ruby',9);
    }
    rod([0,-.287,.21],[0,-.287,.329],.286,'ruby',.26,30);
    ring([0,-.287,.333],.232,.023,'gold',28,7);
    star([0,-.287,.367],.203,'gold',4,.082);
    ball([0,-.287,.413],.042,'pearl',10);
    // Back of the stationery carries the same emblem.
    ring([0,-.263,-.236],.272,.019,'gold',28,7);
    star([0,-.263,-.253],.193,'gold',4,.068);
    for(const s of [-1,1]){
      tube([[s*1.142,-.84,-.251],[s*1.142,.319,-.251],[s*.96,.319,-.251]],.019,'gold',7);
      ball([s*1.142,-.84,-.242],.039,'gold',10);
    }
    star([-1.11,.976,.07],.219,'gold',4,.095);
    star([1.046,.904,.09],.112,'pearl',4,.051);
    ball([-.822,1.165,-.12],.061,'gold',10);
  }else if(id==='plan'){
    // A sea-glass twin bell clock, modelled around the axis of its hands.
    const mint='#75dacc', Teal='#16787d';
    group([0,-.116,0],[0,0,0],()=>{
      group([0,0,0],[pi/2,0,0],()=>{
        lathe([0,0,0],[[0,-.378],[.79,-.378],[.876,-.348],[.959,-.246],
          [.989,-.134],[.989,.128],[.964,.239],[.885,.329],[.841,.34],[0,.34]],mint,44);
      });
      ring([0,0,.255],.935,.035,Teal,44,7);
      ring([0,0,.338],.854,.054,'gold',44,9);
      rod([0,0,.331],[0,0,.367],.812,'cream',.812,44);
      ring([0,0,.374],.793,.014,'bronze',44,7);
      for(let i=0;i<12;i++){
        const a=i*turn/12,quarter=i%3===0;
        group([0,0,0],[0,0,a],()=>{
          box([0,.664,.384],[quarter ? .069 : .045,quarter ? .172 : .122,.041],quarter?'gold':'ink',.012);
          ball([.174,.655,.381],.019,'bronze',8);
        });
      }
      function hand(a,long,width,c){
        group([0,0,0],[0,0,a],()=>{
          rod([0,-.112,.424],[0,long,.424],width,c,width*.74,10);
          ball([0,long,.424],width*.76,c,10);
        });
      }
      hand(1.016,.421,.055,'ink');
      hand(-.906,.586,.043,'ink');
      group([0,0,0],[0,0,-2.789],()=>{
        rod([0,-.178,.47],[0,.604,.47],.018,'#f0513d',.011,8);
        ring([0,-.174,.472],.051,.013,'#ef523c',12,6);
      });
      ball([0,0,.476],[.103,.103,.061],'gold',14);
      ball([0,0,.531],.044,'ruby',10);
      star([0,-.385,.394],.088,'#319c98',4,.037);
      // Carrying handle, hammer, bell pivots and feet.
      tube([[-.379,.85,-.143],[-.379,1.25,-.143],[-.329,1.339,-.143],[-.219,1.373,-.143],
        [.219,1.373,-.143],[.329,1.339,-.143],[.379,1.25,-.143],[.379,.85,-.143]],.044,'gold',10);
      rod([0,.937,0],[0,1.174,0],.035,'gold',.035,10);
      rod([-.192,1.132,.01],[.192,1.132,.01],.069,'bronze',.069,10);
      for(const s of [-1,1]){
        group([0,0,0],[0,0,-s*.599],()=>{
          rod([0,.949,0],[0,1.31,0],.078,'gold',.053,12);
          lathe([0,0,0],[[0,1.088],[.382,1.088],[.388,1.128],[.366,1.206],[.305,1.302],
            [.192,1.377],[.07,1.412],[0,1.413]],mint,24);
          group([0,1.103,0],[pi/2,0,0],()=>ring([0,0,0],.381,.036,'gold',28,7));
          ball([0,1.42,0],[.096,.098,.096],'bronze',12);
          ball([0,1.449,0],[.084,.083,.084],'gold',12);
        });
        rod([s*.523,-.767,.014],[s*.705,-1.137,.058],.121,'gold',.062,11);
        ball([s*.705,-1.137,.058],.066,'bronze',11);
      }
      // Winding keys and battery plate on the back.
      ring([0,0,-.358],.827,.028,'gold',40,7);
      ring([0,0,-.373],.694,.026,Teal,40,7);
      for(const s of [-1,1]){
        rod([s*.305,.137,-.368],[s*.305,.137,-.485],.09,'gold',.088,12);
        box([s*.305,.137,-.499],[.299,.112,.105],'bronze',.038);
      }
      box([0,-.29,-.391],[.638,.26,.076],Teal,.031);
      box([0,-.29,-.436],[.301,.052,.041],'gold',.013);
    });
  }
}
