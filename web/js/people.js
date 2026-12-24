// Fetches coworkers as they are needed, unpacks them and hands them to the simulation a little at a time,
// so that nobody walking up to the desk costs a frame. The format is written by scripts/people/build.py.
const BONES=44,FACES=13,TEXTURE=23,WIDE=2048,HIGH=1024,STRIPS=8
const pad=n=>n+3&~3
export function unpack(buffer){
  const head=new Uint32Array(buffer,0,8)
  if(head[0]!==0x4b4c4f46||head[5]!==BONES||head[6]!==FACES)throw Error('Not a coworker')
  const n=head[1],many=head[2]
  let at=32
  const take=(Type,count)=>{const a=new Type(buffer,at,count);at+=pad(count*Type.BYTES_PER_ELEMENT);return a}
  const bones=take(Float32Array,BONES*3),counts=take(Uint32Array,FACES)
  const p=take(Int16Array,n*3),nr=take(Int8Array,n*3),uv=take(Uint16Array,n*2),who=take(Uint8Array,n*4),much=take(Uint8Array,n*4),index=take(Uint16Array,many)
  const verts=new Float32Array(n*8),ties=new Uint32Array(n),pulls=new Float32Array(n*4)
  for(let i=0;i<n;i++){
    const o=i*8,a=i*3,b=i*4
    verts[o]=p[a]/10000;verts[o+1]=p[a+1]/10000;verts[o+2]=p[a+2]/10000
    verts[o+3]=nr[a]/127;verts[o+4]=nr[a+1]/127;verts[o+5]=nr[a+2]/127
    verts[o+6]=uv[i*2]/65535;verts[o+7]=uv[i*2+1]/65535
    // Strongest first, so the common case of a single bone is found at once.
    const order=[0,1,2,3].sort((x,y)=>much[b+y]-much[b+x])
    const sum=much[b]+much[b+1]+much[b+2]+much[b+3]||1
    let packed=0
    order.forEach((k,j)=>{packed|=who[b+k]<<j*8;pulls[b+j]=much[b+k]/sum})
    ties[i]=packed>>>0
  }
  const all=counts.reduce((a,b)=>a+b,0),marks=new Uint32Array(all),moves=new Float32Array(all*6)
  let m=0
  for(const count of counts){
    const index=take(Uint16Array,count),d=take(Int16Array,count*3),e=take(Int8Array,count*3)
    for(let i=0;i<count;i++,m++){
      marks[m]=index[i]
      for(let c=0;c<3;c++){moves[m*6+c]=d[i*3+c]/10000;moves[m*6+3+c]=e[i*3+c]*2/127}
    }
  }
  return {verts,ties,pulls,faces:Uint32Array.from(index),bones:Float32Array.from(bones),marks,moves,counts:Uint32Array.of(head[3],head[4],...counts)}
}
const name=who=>'people/'+String(who).padStart(2,'0')
export class People{
  constructor(sim,renderer){
    this.sim=sim
    this.gl=renderer
    this.known=new Map()
    this.who=-1
    this.wanted=-1
  }
  /** Downloads and unpacks one of them. Only the latest few are kept. */
  fetch(who){
    let job=this.known.get(who)
    if(job)return job
    job=(async()=>{
      const picture=fetch(name(who)+'.webp').then(r=>r.ok?r.blob():Promise.reject(Error('missing')))
        .then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}))
      const body=who===15?null:fetch(name(who)+'.bin').then(r=>r.ok?r.arrayBuffer():Promise.reject(Error('missing'))).then(unpack)
      const [image,mesh]=await Promise.all([picture,body])
      const strips=await Promise.all(Array.from({length:STRIPS},(_,i)=>createImageBitmap(image,0,i*HIGH/STRIPS,WIDE,HIGH/STRIPS,{premultiplyAlpha:'none',colorSpaceConversion:'none'})))
      image.close?.()
      return {mesh,strips}
    })()
    this.known.set(who,job)
    job.then(v=>{job.done=v},()=>{job.failed=true;setTimeout(()=>{if(this.known.get(who)===job)this.known.delete(who)},9000)})
    if(this.known.size>4)for(const key of this.known.keys())if(key!==who&&key!==this.wanted&&key!==this.who){this.known.delete(key);break}
    return job
  }
  /** Once a frame. Moves the mouth, and changes places while nobody is looking. */
  step(d,voice){
    const {x}=this.sim
    const gone=x.e.bxr_voice(x.h,voice[0],voice[1])
    if(d.caller!==this.wanted){this.wanted=d.caller;this.part=0;this.fetch(d.caller)}
    if(this.who===this.wanted||!gone)return
    const job=this.known.get(this.wanted)??this.fetch(this.wanted)
    if(!job.done)return
    // A strip of the picture a frame, then the body.
    if(this.part<STRIPS){this.gl.setStrip(TEXTURE,job.done.strips[this.part],this.part*HIGH/STRIPS,WIDE,HIGH,++this.part===STRIPS);return}
    this.hand(this.wanted,job.done.mesh)
    this.who=this.wanted
  }
  hand(who,mesh){
    const {x}=this.sim,none=new Uint32Array(0)
    const {verts=none,ties=none,pulls=none,faces=none,bones=none,marks=none,moves=none,counts=none}=mesh??{}
    const parts=[verts,ties,pulls,faces,bones,marks,moves,counts]
    const at=parts.map(a=>a.length?x.e.blood_alloc(a.byteLength,16)>>>0:0)
    parts.forEach((a,i)=>{if(a.length)new a.constructor(x.e.memory.buffer,at[i],a.length).set(a)})
    x.e.bxr_cast(x.h,who,...parts.flatMap((a,i)=>[at[i],a.length]))
    parts.forEach((a,i)=>{if(a.length)x.e.blood_free(at[i],a.byteLength)})
  }
  /** After a lost context the picture has to be sent again. */
  again(){this.who=-1;this.part=0}
}
