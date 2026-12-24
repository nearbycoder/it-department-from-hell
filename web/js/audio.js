import { effectsAudio, handCues } from '../content/contract.mjs'

// One short, locally packaged recording per physical action. In a headset the desk also rings,
// rattles and quacks: those are synthesized here and placed where the thing stands.
const extra = ['fans','key2','key3','switch']
const names = effectsAudio.slice(1).concat(extra)
const levels = {fans:.22,alert:.46,keys:.43,key2:.43,key3:.43,coffee:.73,printer:.65,sparks:.57,snap:.92,power:.8,plug:.92}
// Where each desk sound comes from, in metres from the front of the desk.
const places={phone:[.7,.95,-.25],bill:[-.35,1.3,-.55],tube:[-.7,1.1,-.4],paper:[-.45,.9,-.35],hoist:[0,1.6,-.5],desk:[0,.9,-.4],alarm:[-.6,1.4,-.45]}
const cueAt={ring:'phone',pickup:'phone',hangup:'phone',whoosh:'tube',print:'paper',thud:'paper',hoist:'hoist',buzz:'desk',quack:'bill'}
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
  /** Follows the player's head. `pose` is a position and a quaternion in desk metres. */
  listen(pose){
    const l=this.ctx?.listener
    if(!l)return
    const [x,y,z,qx,qy,qz,qw]=pose,t=this.ctx.currentTime
    const fx=-2*(qx*qz+qw*qy),fy=-2*(qy*qz-qw*qx),fz=-(1-2*(qx*qx+qy*qy))
    const ux=2*(qx*qy-qw*qz),uy=1-2*(qx*qx+qz*qz),uz=2*(qy*qz+qw*qx)
    if(l.positionX){
      for(const [key,v] of [['positionX',x],['positionY',y],['positionZ',z],['forwardX',fx],['forwardY',fy],['forwardZ',fz],['upX',ux],['upY',uy],['upZ',uz]])l[key].setTargetAtTime(v,t,.02)
    }else{l.setPosition(x,y,z);l.setOrientation(fx,fy,fz,ux,uy,uz)}
  }
  spot(at,level=1){
    const ctx=this.ctx,out=ctx.createGain(),p=ctx.createPanner()
    p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=.6;p.rolloffFactor=.8
    const [x,y,z]=places[at]??places.desk
    if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z)
    out.gain.value=level
    out.connect(p).connect(this.gain)
    return out
  }
  sample(key,at,level,rate=1,length=0){
    const buffer=this.buffers.get(key)
    if(!buffer)return
    const n=this.ctx.createBufferSource()
    n.buffer=buffer;n.playbackRate.value=rate
    n.connect(this.spot(at,level))
    n.start(0,0,length||undefined)
  }
  hiss(at,level,from,to,time,q=1.4,shape='bandpass',when=0){
    const ctx=this.ctx,t=ctx.currentTime+when
    if(!this.noise){
      this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
    n.buffer=this.noise;n.loop=true
    f.type=shape;f.Q.value=q
    f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+time)
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+time*.12);g.gain.exponentialRampToValueAtTime(.0001,t+time)
    n.connect(f).connect(g).connect(this.spot(at))
    n.start(t,Math.random()*.5);n.stop(t+time+.02)
  }
  note(at,level,from,to,time,type='sine',when=0){
    const ctx=this.ctx,t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain()
    o.type=type
    o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+time)
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+time)
    o.connect(g).connect(this.spot(at))
    o.start(t);o.stop(t+time+.02)
  }
  /** One syllable: a buzzy source through two moving formants. Ducks and callers share it. */
  syllable(out,pitch,level,when,length,duck){
    const ctx=this.ctx,t=ctx.currentTime+when,o=ctx.createOscillator(),env=ctx.createGain()
    o.type='sawtooth'
    o.frequency.setValueAtTime(pitch*(1.05+Math.random()*.16),t);o.frequency.linearRampToValueAtTime(pitch*(.86+Math.random()*.1),t+length)
    env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(level,t+.018);env.gain.setValueAtTime(level,t+length*.6);env.gain.linearRampToValueAtTime(.0001,t+length)
    const vowels=duck?[[950,1500],[1150,1900],[820,1350]]:[[320,2100],[640,1150],[480,900],[540,1750],[360,820]]
    const [a,b]=vowels[Math.floor(Math.random()*vowels.length)]
    for(const [hz,q,k] of [[a,duck?5:7,1],[b,duck?8:9,duck?.8:.5]]){
      const f=ctx.createBiquadFilter(),g=ctx.createGain()
      f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(hz*(duck?.72:.9),t);f.frequency.linearRampToValueAtTime(hz*1.1,t+length*.4)
      g.gain.value=k
      o.connect(f).connect(g).connect(env)
    }
    env.connect(out)
    o.start(t);o.stop(t+length+.02)
  }
  hush(){if(this.voice){this.voice.gain.cancelScheduledValues(this.ctx.currentTime);this.voice.gain.setTargetAtTime(0,this.ctx.currentTime,.02);this.voice=null}}
  /** Murmurs along to a line on the card. Bill quacks. Callers sound like callers. */
  speak(text,who=-1){
    if(!this.ctx||!this.active)return
    this.hush()
    const duck=who<0,out=this.voice=this.spot(duck?'bill':'phone',duck?.55:1.05)
    const pitch=duck?285:88+(who*47%11)*13
    let t=.05
    for(const word of text.split(/\s+/).slice(0,duck?14:26)){
      const beats=Math.max(1,Math.min(4,Math.round(word.replace(/[^a-z]/gi,'').length/3)))
      for(let i=0;i<beats;i++){
        const length=(duck?.085:.105)+Math.random()*.035
        this.syllable(out,pitch,duck?.5:.75,t,length,duck)
        t+=length*(duck?1.02:.98)
      }
      t+=/[.,?!”]$/.test(word)?.2:.045
    }
  }
  cue(n){
    const key=handCues[n]
    if(!key||!this.ctx||!this.active||this.ctx.state!=='running')return
    const at=cueAt[key]??'desk'
    if(key==='ring')for(let k=0;k<2;k++)for(let i=0;i<13;i++){const w=k*.75+i*.041;this.note(at,.15,i%2?1390:1130,i%2?1384:1126,.16,'triangle',w);this.note(at,.035,i%2?3470:2830,2800,.07,'sine',w)}
    else if(key==='whoosh'){this.hiss(at,.9,260,2600,.42,1.1);this.hiss(at,.6,2600,500,.9,.9,'bandpass',.3);this.note(at,.5,150,48,.16)}
    else if(key==='print'){for(let i=0;i<15;i++)this.hiss(at,.23,3300+i%3*500,2600,.034,3,'bandpass',i*.056);this.sample('paper',at,.4)}
    else if(key==='thud'){this.sample('stamp',at,.9);this.note(at,.75,120,44,.15)}
    else if(key==='buzz'){this.note(at,.10,146,138,.24,'square');this.note(at,.08,151,141,.24,'sawtooth')}
    else if(key==='tick')this.hiss(at,.22,3900,2600,.022,3)
    else if(key==='quack'){const out=this.spot(at,.8);this.syllable(out,320,.8,0,.15,true);this.syllable(out,270,.7,.18,.12,true)}
    else if(key==='sip'){this.hiss(at,.16,1100,2900,.42,3.5);this.note(at,.13,240,420,.09,'sine',.45)}
    else if(key==='hoist'){for(let i=0;i<20;i++)this.hiss(at,.23,2500+Math.random()*2400,1800,.03,5,'bandpass',i*.052);this.note(at,.10,92,72,1.1,'sawtooth');this.note(at,.7,92,38,.24,'sine',1.12);this.sample('snap',at,.35,.55)}
    else if(key==='lift')this.hiss(at,.10,900,2200,.09,.8)
    else if(key==='drop'){this.note(at,.4,190,72,.09);this.hiss(at,.27,1900,600,.07,.8)}
    else if(key==='click')this.sample('switch',at,.65)
    else if(key==='pickup'){this.sample('snap',at,.35,.8);this.note(at,.035,440,440,.55,'sine',.08);this.note(at,.035,350,350,.55,'sine',.08)}
    else if(key==='hangup'){this.sample('snap',at,.55,.65);this.note(at,.12,1130,1120,.35,'triangle',.03)}
  }
  dispose(){this.ctx?.close().catch(()=>{})}
}
