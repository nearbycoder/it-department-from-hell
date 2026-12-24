// Browser and headless tests use the same Blood XR instance. All mutations are Blood actions.
import { Experience } from '../host/core.js'
import { actions, fields, arrays, version } from '../content/contract.mjs'
import * as abi from '../host/abi.js'
const scalar = Object.keys(fields)
const packed = Object.entries(arrays)
const actionMap = new Map(actions.map((key,index)=>[key,index]))
export const words = scalar.length + packed.reduce((s,[,n])=>s+n,0)
export const offsets = Object.fromEntries(scalar.map((name,i)=>[name,i]))
const wi = offsets.hovering
export class Simulation {
  static async load(source) { return new Simulation(await Experience.load(source)) }
  constructor(x) {
    this.x = x
    this.d = {...fields}
    this.data = new Uint32Array(words)
    this.exposed = new Uint32Array(words)
    this.offset = x.at.scratch
    if (words > x.size.scratch) throw Error('State exceeds the ABI scratch buffer')
    let at=scalar.length
    for(const [key,length] of packed) {
      this.d[key]=this.data.subarray(at,at+length)
      at+=length
    }
    this.read()
  }
  view(){
    const b=this.x.e.memory.buffer
    if(b!==this.memory){this.memory=b;this.stateView=new Uint32Array(b,this.offset,words)}
    return this.stateView
  }
  read(){
    this.x.e.bxr_state(this.x.h,this.offset,words)
    this.data.set(this.view())
    const d=this.d
    for(let i=0;i<scalar.length;i++)d[scalar[i]]=this.data[i]
    return d
  }
  send(name,a=0,b=0,c=0){
    const code = actionMap.get(name)
    if(code===undefined || ![a,b,c].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=4294967295))return this.d
    this.x.e.bxr_act(this.x.h,code,a,b,c)
    return this.read()
  }
  start(mode=0,seed=1,story=-1){return this.send('start',mode,seed>>>0,story+1)}
  snapshot(){
    this.exposed.set(this.data)
    this.exposed.fill(0,wi,scalar.length)
    return Array.from(this.exposed)
  }
  restore(data,follow=false){
    if(!Array.isArray(data)||data.length!==words||data[0]!==version||
      !data.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=4294967295))return false
    this.view().set(data)
    const apply=follow?this.x.e.bxr_follow:this.x.e.bxr_resume_shift
    if(!apply(this.x.h,this.offset,words))return false
    this.read()
    return true
  }
  // Project real Blood XR anchors through the active eye, independent of viewport and FOV.
  targets(width=1,height=1,eye=0) {
    const x=this.x, count=x.e.bxr_targets(x.h,this.offset,x.size.scratch)
    const a=new Float32Array(x.e.memory.buffer,this.offset,count*8)
    const m=x.input,j=abi.IN_VIEWS+eye*32,p=j+16
    const map=new Map()
    for(let i=0;i<count*8;i+=8){
      const id=a[i],px=a[i+1],py=a[i+2],pz=a[i+3]
      const tx=px*m[j]+py*m[j+4]+pz*m[j+8]+m[j+12]
      const ty=px*m[j+1]+py*m[j+5]+pz*m[j+9]+m[j+13]
      const tz=px*m[j+2]+py*m[j+6]+pz*m[j+10]+m[j+14]
      const u=tx*m[p]+ty*m[p+4]+tz*m[p+8]+m[p+12]
      const v=tx*m[p+1]+ty*m[p+5]+tz*m[p+9]+m[p+13]
      const w=tx*m[p+3]+ty*m[p+7]+tz*m[p+11]+m[p+15]
      if(w<=0)continue
      map.set(id,{id,x:(u/w*.5+.5)*width,y:(.5-v/w*.5)*height,
        position:[px,py,pz],half:[a[i+4],a[i+5],a[i+6]],lift:!!a[i+7]})
    }
    return map
  }
  physicalActions(deliver){
    const n=this.x.e.bxr_actions(this.x.h,this.offset,32)
    if(!n)return
    const data=this.view().slice(0,n*4)
    for(let i=0;i<n*4;i+=4)deliver(actions[data[i]],Array.from(data.subarray(i+1,i+4)))
  }
  frame(dt=1/90,time=0){
    const input=this.x.input
    input[abi.IN_DT]=dt
    input[abi.IN_TIME]=time
    this.x.frame()
    return this.read()
  }
  dispose(){this.x.e.bxr_free(this.x.h)}
}
export function today(at=new Date()){return Number(at.toISOString().slice(0,10).replaceAll('-',''))}
export function slot(mode,seed) {return 'hell:v'+version+':'+mode+(mode===12?':'+seed:'')}
// Saves from before orientation lack the lesson and what the hands were doing.
const mayhem=['pests','flames','thumps']
const generations=[mayhem,mayhem.concat('lesson','stature','arms','posture','advice','tablet','onCall','cue','cues','mark')].map(list=>new Set(list))
export function upgrade(data){
  const added=Array.isArray(data)&&generations.find(set=>data.length===words-set.size)
  if(!added)return data
  let at=0
  const next=scalar.map(name=>added.has(name)?fields[name]:data[at++])
  // Everybody used to be nailed to the chair.
  if(added.has('lesson')&&next[offsets.movement]===3)next[offsets.movement]=0
  return next.concat(data.slice(at))
}
export class Saves {
  constructor(storage){this.storage=storage}
  read(mode,seed) {
    try {
      const data = upgrade(JSON.parse(this.storage.getItem(slot(mode,seed))))
      if(data?.length===words && data[0]===version && data[1]===mode && (mode!==12||data[2]===seed)) return data
    } catch {}
    return null
  }
  write(sim) {
    try {
      const {mode,seed}=sim.d
      this.storage.setItem(slot(mode,seed),JSON.stringify(sim.snapshot()))
      return true
    } catch {return false}
  }
}
