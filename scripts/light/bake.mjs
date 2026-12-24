// Traces the ceiling light through the three offices and writes it down as a volume, web/light/<room>.bin.gz.
//
// node scripts/light/bake.mjs [rays] [room]   Needs a build, Chrome, and a minute.
//
// The game itself says what stands where: the script opens it, takes every instance the renderer was given and
// keeps the furniture. Each cell of the volume then asks the nine ceiling panels, and everything around it, how
// much light arrives and from which side. See `volume` in vendor/blood-xr/host/gl/office.js for the reading end.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {gzipSync} from 'node:zlib'
import {mkdir,writeFile} from 'node:fs/promises'

const MIN=[-3.9,0,-3.66],SIZE=[7.8,3.0,7.3],N=[78,30,73]
const PANELS=[];for(const x of [-2.6,0,2.6])for(const z of [-2.4,0,2.4])PANELS.push([x,z])
const PANEL=[1.24,.34,2.965],GAIN=34
const BOUNCES=3

if(isMainThread)await main()
else work()

async function main(){
  const rays=+(process.argv[2]??192),only=process.argv[3]
  const {serve}=await import('../server.mjs'),{chromium}=await import('playwright-core')
  const server=await serve(),browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  await mkdir(new URL('../../web/light/',import.meta.url),{recursive:true})
  try{
    const page=await (await browser.newContext({viewport:{width:640,height:400}})).newPage()
    await page.goto(server.url+'play.html?inspect&mode=career')
    await page.waitForFunction(()=>window.shift&&document.querySelector('#boot').hidden,null,{timeout:60000})
    for(let room=0;room<3;room++){
      if(only!==undefined&&+only!==room)continue
      const scene=await page.evaluate(survey,room)
      const started=Date.now(),volume=await trace(scene,rays)
      const file=new URL('../../web/light/'+room+'.bin.gz',import.meta.url),packed=gzipSync(volume,{level:9})
      await writeFile(file,packed)
      console.log('room '+room+': '+scene.length+' solids, '+(packed.length/1024).toFixed(0)+' KB, '+((Date.now()-started)/1000).toFixed(1)+' s')
    }
  }finally{await browser.close();await server.close()}
}
/** Runs in the page. Boxes: middle, turn, half size, colour, and whether it is a ball. */
async function survey(room){
  const keys=Object.keys(shift.d),state=shift.sim.snapshot()
  state[keys.indexOf('room')]=room;state[keys.indexOf('deskHeight')]=10
  if(!shift.sim.restore(state))throw Error('The game did not accept the room')
  await new Promise(r=>setTimeout(r,700))
  const {x}=shift.sim,gl=shift.rt.gl,bounds=[]
  const set=gl.setMesh
  gl.setMesh=function(id,vertices,indices){
    const stride=vertices.length&&8,lo=[9,9,9],hi=[-9,-9,-9]
    for(let i=0;i<vertices.length;i+=stride)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],vertices[i+k]);hi[k]=Math.max(hi[k],vertices[i+k])}
    bounds[id]={lo,hi,round:indices.length>3000&&hi[0]-lo[0]>.99&&hi[1]-lo[1]>.99&&vertices.length/stride>400}
    return set.call(this,id,vertices,indices)
  }
  x.meshRev=-1;x.meshRevs.length=0;x.sync(gl);gl.setMesh=set
  const out=[],bytes=new Uint32Array(x.inst.buffer,x.inst.byteOffset,x.inst.length)
  const top=.56+shift.d.deskHeight*.02
  for(let i=0,d=0;i<x.out[0];i++,d+=4){
    const mesh=bounds[x.draws[d]],m=x.draws[d+1]
    // Only plain painted things: no glass, no lamps, no print, no people.
    if(!mesh||gl.blends[m]||gl.textureIds[m]||(gl.keys[m]&7)!==1)continue
    for(let j=0,a=x.draws[d+2]*12;j<x.draws[d+3];j++,a+=12){
      const at=[x.inst[a],x.inst[a+1],x.inst[a+2]],q=[x.inst[a+4],x.inst[a+5],x.inst[a+6],x.inst[a+7]],s=[x.inst[a+8],x.inst[a+9],x.inst[a+10]]
      const half=s.map((n,k)=>Math.abs(n)*(mesh.hi[k]-mesh.lo[k])/2)
      if(Math.max(...half)<.03||half.filter(n=>n>.012).length<2)continue
      // What is on the desk, or being carried, moves about.
      if(Math.abs(at[0])<1.36&&at[2]>-1.10&&at[2]<.35&&at[1]>top+.004)continue
      const c=bytes[a+3];out.push([...at,...q,...half,(c&255)/255,(c>>8&255)/255,(c>>16&255)/255,mesh.round?1:0])
    }
  }
  return out
}
async function trace(scene,rays){
  const n=N[0]*N[1]*N[2],shared=k=>new Float32Array(new SharedArrayBuffer(k*4))
  const light=shared(n*3),lean=shared(n*3),open=shared(n),next=shared(n*3),nextLean=shared(n*3),direct=shared(n*3),directLean=shared(n*3)
  const solid=new Uint8Array(new SharedArrayBuffer(n))
  const crew=Math.max(2,Math.min(12,availableParallelism()-4)),workers=Array.from({length:crew},(_,i)=>new Worker(new URL(import.meta.url),{workerData:{scene,rays,i,crew,light,lean,open,next,nextLean,direct,directLean,solid}}))
  const round=what=>Promise.all(workers.map(w=>new Promise((done,fail)=>{w.once('message',done);w.once('error',fail);w.postMessage(what)})))
  await round('direct');light.set(direct);lean.set(directLean);fill(solid,light,lean)
  for(let k=0;k<BOUNCES;k++){await round('gather');light.set(next);lean.set(nextLean);fill(solid,light,lean,open)}
  workers.forEach(w=>w.terminate())
  soften(solid,light,lean,open)
  // Two pictures in one file: light and openness, then the side it comes from.
  const out=new Uint8Array(n*8),byte=f=>Math.max(0,Math.min(255,Math.round(f*255)))
  for(let i=0;i<n;i++){
    const m=(light[i*3]+light[i*3+1]+light[i*3+2])/3
    for(let k=0;k<3;k++){out[i*4+k]=byte(Math.sqrt(light[i*3+k]/4));out[(n+i)*4+k]=byte(.5+.5*lean[i*3+k]/Math.max(m,1e-5))}
    out[i*4+3]=byte(open[i]);out[(n+i)*4+3]=255
  }
  return out
}
/** Cells inside something take the average of their neighbours outside, so that nothing dark leaks out of it. */
function fill(solid,...fields){
  const done=Uint8Array.from(solid,s=>s?0:1),near=[1,-1,N[0],-N[0],N[0]*N[1],-N[0]*N[1]]
  for(let pass=0;pass<12;pass++){
    const found=[]
    for(let i=0;i<done.length;i++)if(!done[i]){
      const x=i%N[0],y=Math.floor(i/N[0])%N[1],from=near.filter((o,k)=>i+o>=0&&i+o<done.length&&done[i+o]&&!(k===0&&x===N[0]-1)&&!(k===1&&x===0)&&!(k===2&&y===N[1]-1)&&!(k===3&&y===0))
      if(!from.length)continue
      for(const f of fields){const w=f.length/done.length;for(let k=0;k<w;k++)f[i*w+k]=from.reduce((a,o)=>a+f[(i+o)*w+k],0)/from.length}
      found.push(i)
    }
    if(!found.length)break
    for(const i of found)done[i]=1
  }
}

/** Shadows are only as fine as the cells. Blurred by one of them, their steps are gone; nothing passes through a wall. */
function soften(solid,...fields){
  const step=[1,N[0],N[0]*N[1]]
  for(const f of fields)for(let axis=0;axis<3;axis++){
    const from=f.slice(),w=f.length/solid.length
    for(let i=0;i<solid.length;i++){
      if(solid[i])continue
      const at=axis===0?i%N[0]:axis===1?Math.floor(i/N[0])%N[1]:Math.floor(i/N[0]/N[1])
      const a=at>0&&!solid[i-step[axis]]?i-step[axis]:i,b=at<N[axis]-1&&!solid[i+step[axis]]?i+step[axis]:i
      for(let k=0;k<w;k++)f[i*w+k]=(from[a*w+k]+2*from[i*w+k]+from[b*w+k])/4
    }
  }
}

function work(){
  const {scene,rays,i:me,crew,light,lean,open,next,nextLean,direct,directLean,solid}=workerData
  // Boxes with their axes written out, in a tree of bounds.
  const boxes=scene.map(b=>{
    const [px,py,pz,x,y,z,w,hx,hy,hz,r,g,l,ball]=b
    const m=[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)],h=[hx,hy,hz]
    const e=[0,1,2].map(k=>Math.abs(m[k])*hx+Math.abs(m[3+k])*hy+Math.abs(m[6+k])*hz)
    return {p:[px,py,pz],m,h,ball,c:[r,g,l],lo:[px-e[0],py-e[1],pz-e[2]],hi:[px+e[0],py+e[1],pz+e[2]]}
  })
  const build=list=>{
    const lo=[9,9,9],hi=[-9,-9,-9]
    for(const b of list)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],b.lo[k]);hi[k]=Math.max(hi[k],b.hi[k])}
    if(list.length<=3)return {lo,hi,list}
    const axis=[0,1,2].sort((a,b)=>hi[b]-lo[b]-hi[a]+lo[a])[0]
    list.sort((a,b)=>a.p[axis]-b.p[axis]);const half=list.length>>1
    return {lo,hi,a:build(list.slice(0,half)),b:build(list.slice(half))}
  }
  const tree=build(boxes.slice()),stack=[],hit={t:0,box:null,n:[0,0,0]}
  const slab=(node,o,i,far)=>{
    let a=0,b=far
    for(let k=0;k<3;k++){const t0=(node.lo[k]-o[k])*i[k],t1=(node.hi[k]-o[k])*i[k];a=Math.max(a,Math.min(t0,t1));b=Math.min(b,Math.max(t0,t1))}
    return a<=b
  }
  const inside=o=>boxes.some(b=>{
    const d=[o[0]-b.p[0],o[1]-b.p[1],o[2]-b.p[2]];let q=0
    for(let k=0;k<3;k++){const u=(d[0]*b.m[k*3]+d[1]*b.m[k*3+1]+d[2]*b.m[k*3+2])/b.h[k];if(Math.abs(u)>1)return false;q+=u*u}
    return !b.ball||q<1
  })
  /** The nearest thing along a ray, or with `any` whether there is one. */
  const cast=(o,d,far,any)=>{
    const i=[1/(d[0]||1e-9),1/(d[1]||1e-9),1/(d[2]||1e-9)];hit.t=far;hit.box=null
    stack.length=0;stack.push(tree)
    while(stack.length){
      const node=stack.pop();if(!slab(node,o,i,hit.t))continue
      if(!node.list){stack.push(node.a,node.b);continue}
      for(const b of node.list){
        const {m,h,p}=b,rx=o[0]-p[0],ry=o[1]-p[1],rz=o[2]-p[2]
        if(b.ball){
          let A=0,B=0,C=-1
          for(let k=0;k<3;k++){const u=(rx*m[k*3]+ry*m[k*3+1]+rz*m[k*3+2])/h[k],v=(d[0]*m[k*3]+d[1]*m[k*3+1]+d[2]*m[k*3+2])/h[k];A+=v*v;B+=u*v;C+=u*u}
          const q=B*B-A*C;if(q<0)continue
          const t=(-B-Math.sqrt(q))/A;if(t<1e-4||t>=hit.t)continue
          if(any)return true
          hit.t=t;hit.box=b;const n=[o[0]+d[0]*t-p[0],o[1]+d[1]*t-p[1],o[2]+d[2]*t-p[2]],l=Math.hypot(...n)||1;hit.n=n.map(a=>a/l);continue
        }
        let a=1e-4,z=hit.t,side=-1,sign=0,miss=false
        for(let k=0;k<3;k++){
          const u=rx*m[k*3]+ry*m[k*3+1]+rz*m[k*3+2],v=d[0]*m[k*3]+d[1]*m[k*3+1]+d[2]*m[k*3+2]
          if(Math.abs(v)<1e-9){if(Math.abs(u)>h[k]){miss=true;break}continue}
          let t0=(-h[k]-u)/v,t1=(h[k]-u)/v,s=-1;if(t0>t1){[t0,t1]=[t1,t0];s=1}
          if(t0>a){a=t0;side=k;sign=s}
          if(t1<z)z=t1
          if(a>z){miss=true;break}
        }
        if(miss||side<0)continue
        if(any)return true
        hit.t=a;hit.box=b;hit.n=[m[side*3]*sign,m[side*3+1]*sign,m[side*3+2]*sign]
      }
    }
    return any?false:hit.box!==null
  }
  const total=N[0]*N[1]*N[2],place=c=>[MIN[0]+(c%N[0]+.5)/N[0]*SIZE[0],MIN[1]+(Math.floor(c/N[0])%N[1]+.5)/N[1]*SIZE[1],MIN[2]+(Math.floor(c/N[0]/N[1])+.5)/N[2]*SIZE[2]]
  const sphere=Array.from({length:rays},(_,k)=>{const y=1-(k+.5)/rays*2,r=Math.sqrt(1-y*y),a=k*2.399963;return [Math.cos(a)*r,y,Math.sin(a)*r]})
  /** What a surface at p facing n has received so far. */
  const read=(p,n,out)=>{
    const g=[0,1,2].map(k=>Math.max(0,Math.min(N[k]-1.001,(p[k]+n[k]*.07-MIN[k])/SIZE[k]*N[k]-.5))),b=g.map(Math.floor),f=g.map((v,k)=>v-b[k])
    out[0]=out[1]=out[2]=0
    for(let j=0;j<8;j++){
      const w=(j&1?f[0]:1-f[0])*(j&2?f[1]:1-f[1])*(j&4?f[2]:1-f[2]);if(!w)continue
      const at=(b[0]+(j&1))+(b[1]+(j>>1&1))*N[0]+(b[2]+(j>>2))*N[0]*N[1]
      const m=(light[at*3]+light[at*3+1]+light[at*3+2])/3||1e-6,s=Math.max(0,1+2*(lean[at*3]*n[0]+lean[at*3+1]*n[1]+lean[at*3+2]*n[2])/m)
      for(let k=0;k<3;k++)out[k]+=w*s*light[at*3+k]
    }
    return out
  }
  const got=[0,0,0]
  parentPort.on('message',what=>{
    for(let c=me;c<total;c+=crew){
      const o=place(c)
      if(what==='direct'){
        solid[c]=inside(o)?1:0;if(solid[c])continue
        let sum=0,lx=0,ly=0,lz=0
        for(const [x,z] of PANELS)for(let i=0;i<6;i++)for(let j=0;j<2;j++){
          const d=[x+((i+.5)/6-.5)*PANEL[0]-o[0],PANEL[2]-o[1],z+((j+.5)/2-.5)*PANEL[1]-o[2]],l=Math.hypot(...d)
          if(d[1]<=.01)continue
          for(let k=0;k<3;k++)d[k]/=l
          if(cast(o,d,l-.01,true))continue
          // The part of all directions this piece of the panel fills.
          const e=GAIN*d[1]*(PANEL[0]*PANEL[1]/12)/(Math.max(l*l,.02)*12.566)
          sum+=e;lx+=e*d[0];ly+=e*d[1];lz+=e*d[2]
        }
        direct[c*3]=sum*.99;direct[c*3+1]=sum;direct[c*3+2]=sum*1.0
        directLean[c*3]=lx;directLean[c*3+1]=ly;directLean[c*3+2]=lz
      }else{
        if(solid[c])continue
        let r=0,g=0,b=0,lx=0,ly=0,lz=0,free=0
        for(const d of sphere){
          if(!cast(o,d,12,false)){free++;continue}
          const {t,box,n}=hit;free+=1-Math.exp(-t*1.9)
          read([o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t],n,got)
          const x=got[0]*box.c[0],y=got[1]*box.c[1],z=got[2]*box.c[2],m=(x+y+z)/3
          r+=x;g+=y;b+=z;lx+=m*d[0];ly+=m*d[1];lz+=m*d[2]
        }
        const w=1/rays
        next[c*3]=direct[c*3]+r*w;next[c*3+1]=direct[c*3+1]+g*w;next[c*3+2]=direct[c*3+2]+b*w
        nextLean[c*3]=directLean[c*3]+lx*w;nextLean[c*3+1]=directLean[c*3+1]+ly*w;nextLean[c*3+2]=directLean[c*3+2]+lz*w
        open[c]=free*w
      }
    }
    parentPort.postMessage('done')
  })
}
