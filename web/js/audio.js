import { effectsAudio } from '../content/contract.mjs'

// One short, locally packaged recording per physical action. No network audio or synth.
const extra = ['fans','key2','key3','switch']
const names = effectsAudio.slice(1).concat(extra)
const levels = {fans:.22,alert:.46,keys:.43,key2:.43,key3:.43,coffee:.73,printer:.65,sparks:.57,snap:.92,power:.8,plug:.92}
export class Foley {
  constructor(ambience=true){
    this.ambience=ambience
    this.buffers = new Map()
    this.queue = []
    this.last = 0
    this.sequence = 0
    this.level = .65
    this.active = true
    this.fanLevel = levels.fans
  }
  async start(){
    if(!globalThis.AudioContext)return
    if(this.ctx){if(this.ctx.state==='suspended')await this.ctx.resume().catch(()=>{});return}
    const ctx=this.ctx=new AudioContext({latencyHint:'interactive'})
    this.gain=ctx.createGain()
    this.gain.gain.value=this.level
    this.gain.connect(ctx.destination)
    await ctx.resume().catch(()=>{})
    const sounds=this.ambience?names:['paper','driver','stamp','keys','snap']
    await Promise.allSettled(sounds.map(async key=>{
      const r=await fetch('media/sfx/'+key+'.mp3')
      if(!r.ok)return
      const buffer=await ctx.decodeAudioData(await r.arrayBuffer())
      this.buffers.set(key,buffer)
      if(key==='fans'){
        this.fan=this.play(key,-.14,true)
        this.fan.gain.value=this.fanLevel
      }
    }))
    for(const [key,pan,when] of this.queue)if(performance.now()-when<650)this.play(key,pan)
    this.queue.length=0
  }
  settings(d,muted=false){
    this.active=!muted
    this.level=muted?0:d.volume/100
    this.mode=d.mode
    if(this.gain)this.gain.gain.setTargetAtTime(this.level,this.ctx.currentTime,.04)
    const level=this.fanLevel=d.station===3?.63:d.mode===11?.58:d.station===1&&!d.pcOn?.09:.2
    if(this.fan)this.fan.gain.setTargetAtTime(level,this.ctx.currentTime,.35)
  }
  play(key,pan=0,loop=false){
    if(!key||!this.active&&!loop)return
    const buffer=this.buffers.get(key)
    if(!buffer){
      if(this.queue.length<4)this.queue.push([key,pan,performance.now()])
      return
    }
    const ctx=this.ctx
    if(!loop&&ctx.currentTime-this.last<.037&&key===this.previous)return
    this.last=ctx.currentTime
    this.previous=key
    const node=ctx.createBufferSource()
    node.buffer=buffer
    node.loop=loop
    const gain=ctx.createGain()
    gain.gain.value=levels[key]??.72
    if(pan&&ctx.createStereoPanner){
      const pos=ctx.createStereoPanner()
      pos.pan.value=Math.max(-1,Math.min(1,pan))
      gain.connect(pos).connect(this.gain)
    }else gain.connect(this.gain)
    node.connect(gain)
    node.start()
    return gain
  }
  event(d,pan=0){
    const key=d.sfx===1?['key2','keys','key3'][this.sequence++%3]:effectsAudio[d.sfx]
    this.play(key,pan*.55)
  }
  dispose(){this.ctx?.close().catch(()=>{})}
}
