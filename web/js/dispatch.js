import {lines} from './audio.js'
import {free} from './cases.js'

const multiple=bits=>!!(bits&(bits-1))
const friday=1<<3

/** Follow changes of page and incident load, never a saved message or a repeated co-op snapshot. */
export class Dispatch{
  constructor(game){
    this.g=game
    this.sound=game.sound
    this.engaged=false
  }
  get shared(){const p=this.g.partner;return p?.guest&&p.local}
  get caller(){const g=this.g;return g.d.onCall||g.d.held===315||g.panel==='chat'}
  get caption(){return lines[this.key]||''}
  clear(){
    this.key=''
    this.sound.hush()
  }
  reset(fresh){
    this.key=''
    this.g.line=''
    this.opening=fresh
    this.ticketAt=this.alarmAt=-Infinity
    this.sound.reset()
    this.g.syncSound()
    if(this.engaged)this.welcome()
  }
  // Joining or leaving a partner replaces the page, but isn't another clock-in.
  pair(){
    this.opening=false
    this.clear()
    this.g.line=''
    this.sound.stopEffects()
    if(this.shared)this.sound.stopSong()
    this.g.syncSound()
  }
  welcome(){
    const {d}=this.g,opening=this.opening
    this.opening=false
    this.engaged=true
    if(this.shared||d.stage||free(d)||d.mode===14)return
    this.sound.hold()
    if(!opening||d.age>15||this.caller||this.g.paused)return
    if(d.mode===2&&(d.disasters&friday)){
      this.sound.play('meltdown')
      this.say('friday')
    }else if(!d.disasters&&d.mode!==13)this.ticket()
  }
  say(key){
    if(!this.engaged||this.g.asleep||this.g.paused&&!this.g.closing)return
    if(key!=='clock-out'&&this.caller)return
    this.key=key
    this.until=performance.now()+4400
    if(!this.shared)this.sound.dispatch(key)
    this.g.refresh()
  }
  ticket(){
    const {d,xr}=this.g
    if(!xr&&!this.shared&&!this.caller)this.sound.play('ring',.32)
    if(!d.disasters&&performance.now()-this.ticketAt>=18000){
      this.ticketAt=performance.now()
      this.say(d.serial%2?'ticket':'next')
    }
  }
  changed(fresh=this.g.d.revision!==this.g.revision){
    const g=this.g,{d}=g,s=this.sound
    const page=d.stage!==g.stage||d.serial!==g.serial
    const issued=d.serial!==g.serial&&!d.stage
    const added=d.disasters&~g.crises
    if(page){
      this.clear()
      g.line=''
      s.silencePhone()
      this.opening=false
    }
    if(d.scanned||d.verified)s.silencePhone()
    // A hand press and the corresponding simulation action are one impression.
    const pressed=g.xr&&d.cues!==g.cues&&d.cue===4
    if(fresh&&d.sfx&&!issued&&!(pressed&&d.message===73)){
      if(added&friday&&!d.stage)s.play('meltdown')
      else s.event(d,g.pan)
    }
    if(!this.engaged||free(d)||d.mode===14)return
    if(d.stage>=2&&page){
      s.stopSong()
      this.say('clock-out')
    }else if(!d.stage){
      if(this.key==='incidents'&&!multiple(d.disasters)||this.key==='friday'&&!(d.disasters&friday))this.clear()
      const onBreak=fresh&&d.message===63&&d.sfx===5
      if(!this.shared&&(issued||onBreak))s.hold(onBreak)
      if(added&&multiple(d.disasters)&&!multiple(g.crises)&&performance.now()-this.alarmAt>=45000){
        this.alarmAt=performance.now()
        this.say('incidents')
      }else if(issued)this.ticket()
    }
  }
  frame(now){
    const g=this.g,{d}=g
    if(this.key&&!g.closing&&(now>=this.until||this.caller)){
      this.clear()
      g.refresh()
    }
    if(d.cues===g.cues)return
    if((g.xr||d.cue>14)&&d.cues){
      const latch=d.cue===16&&d.message===31&&d.revision!==g.revision
      const ringing=d.cue===1&&(this.caller||this.shared||this.key==='incidents')
      if(!latch&&!ringing)this.sound.cue(d.cue)
    }
  }
}
