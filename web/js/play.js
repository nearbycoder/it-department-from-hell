import {lab} from './lab.js'
import {isTyping,typeKey} from './keyboard.js'
import {Simulation,Saves,today} from './engine.js'
import {app} from './apps.js'
import {Foley} from './audio.js'
import {Dispatch} from './dispatch.js'
import {Desktop} from './desktop.js'
import {Workplace} from './runtime.js'
import {scriptInput,free,reading,serviceReady} from './cases.js'
import {modes,languages} from '../content/catalog.mjs'
import {stories} from '../content/stories.mjs'
import {problems} from '../content/problems.mjs'
import {messages} from '../content/contract.mjs'
import {hired} from '../content/lessons.mjs'

const params=new URLSearchParams(location.search)
const scenario=params.get('case')
const demo=params.get('demo')
const entry=modes.findIndex(v=>v.id===(params.get('mode')||demo))
const mode=entry<0?0:entry
const embedded=params.has('embed')&&parent!==window
const deskKey=mode===13&&/^#desk=[A-Z0-9]{1,7}-[A-Z0-9]{1,7}$/.test(location.hash)?location.hash.slice(6):''
const preview=Boolean(embedded||demo||scenario!==null||deskKey)
const seedFor=i=>i===12?today():crypto.getRandomValues(new Uint32Array(1))[0]||1
const canvas=document.getElementById('world')
const boot=document.getElementById('boot')
function trouble(error){
  console.error(error)
  boot.hidden=false
  boot.innerHTML='<img width="62" src="icon.svg" alt=""><h1>PLEASE HOLD</h1><p>We hit a problem loading the office. Your local saves are still here.</p><a href="">Retry</a><a href="./">Help desk</a>'
}
class Shift{
  constructor(sim){
    this.sim=sim
    this.d=sim.d
    try{this.saves=new Saves(localStorage)}catch{this.saves=new Saves(null)}
    this.sound=new Foley()
    this.dispatch=new Dispatch(this)
    this.rt=new Workplace(this,canvas)
    this.view=new Desktop(this)
    this.panel=''
    this.trail=[]
    this.paused=false
    this.preview=preview
    this.peer=''
    this.feedback=''
    this.until=0
    this.dirty=true
    this.asleep=false
    this.typed=''
    this.output=[]
    this.volume=65
    this.timer=0
    this.moved=false
    this.xr=false
    this.saving=0
    this.pan=0
    this.saved=i=>!embedded&&!!this.saves.read(i,today())
  }
  screen(key=this.panel||'ticket'){
    return app(this.closing?'clock-out':key,this.d,{...this.rt.metrics,peer:this.peer,saved:this.saved,mix:this.sound.mix})
  }
  start(i,reset=false,pick=-1){
    const seed=seedFor(i),d=this.d
    const muted=this.serial!==undefined&&d.volume===0
    const data=reset?null:this.saves.read(i,seed)
    let restored=false
    if(data)restored=this.sim.restore(data)
    if(!restored)this.sim.start(i,seed,pick)
    // A previously saved desk may have a different master level. Never unmute on a mode switch.
    else if(muted&&d.volume)this.sim.send('setting',1,0)
    this.paused=false
    this.lastPointer=d.pointerDown
    this.cues=d.cues
    this.serial=d.serial
    this.crises=d.disasters
    this.lastStep=d.step
    this.accepted=d.validated
    this.revision=d.revision
    this.elapsed=d.elapsed
    this.stage=d.stage
    this.station=d.station
    this.trail=[]
    this.typed=''
    this.output=[]
    this.view.pinned=true
    this.view.hidden=d.mode===11
    this.view.window.removeAttribute('style')
    this.view.ticket.removeAttribute('style')
    this.rt.center()
    this.rt.setQuality()
    this.panel=d.stage?'report':d.mode===14?'ticket':d.mode===13?'coop':d.station===5&&!free(d)?'terminal':''
    if(d.volume)this.volume=d.volume
    this.dispatch.reset(!restored)
    this.save()
    this.refresh()
  }
  async open(){
    const pick=scenario!==null&&/^\d+$/.test(scenario)&&Number(scenario)<stories.length?Number(scenario):-1
    this.start(mode,preview&&!deskKey,pick)
    const bar=boot.querySelector('progress'),line=boot.querySelector('p')
    const said=['Recalculating your lunch break…','Warming up the fluorescent lights…','Hanging up on a survey…','Finding your chair. It squeaks.','Printing your badge, badly…']
    await this.rt.open(k=>{if(bar)bar.value=k;if(line)line.textContent=said[Math.round(k*(said.length))]??line.textContent})
    if(this.rt.metrics.flat)this.panel=this.panel||'ticket'
    this.bind()
    boot.hidden=true
    if(this.preview)this.notice('Practice shift • Your saves are safe.')
    else if(this.rt.metrics.flat)this.notice('WebGL 2 unavailable. Button controls are active.')
    this.draw()
    this.rt.run()
    this.rt.wake()
    if(deskKey){
      history.replaceState(null,'',location.pathname+location.search)
      await this.pair(deskKey)
    }
  }
  bind(){
    if(embedded)window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==parent||event.data?.desk!=='visibility')return
      this.minimized=!event.data.visible
      this.visibility()
    })
    document.addEventListener('visibilitychange',()=>this.visibility())
    window.addEventListener('pagehide',e=>{
      this.away=true
      this.visibility()
      this.partner?.close()
      if(!e.persisted)this.sound.dispose()
    })
    window.addEventListener('pageshow',()=>{this.away=false;this.visibility()})
    window.addEventListener('blur',()=>{this.blurred=true;this.syncSound()})
    window.addEventListener('focus',()=>{this.blurred=false;this.syncSound()})
    window.addEventListener('online',()=>this.sound.load())
    const start=event=>{
      if(!event.isTrusted||event.type==='pointerdown'&&event.pointerType==='touch')return
      if(this.sound.ctx?.state!=='running')this.sound.start().catch(()=>{})
      if(!this.dispatch.engaged)this.dispatch.welcome()
    }
    for(const type of ['pointerdown','keydown','touchend','click'])window.addEventListener(type,start,true)
    canvas.addEventListener('pointermove',e=>{this.pan=e.clientX/innerWidth*2-1})
    window.addEventListener('keydown',event=>{
      const el=event.target
      if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||el.closest('dialog'))return
      const letter=event.key.toLowerCase()
      if(letter!=='escape'&&(el.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(el.tagName)))return
      const run=({escape:this.panel||this.view.hidden?'!dismiss':'!pause',t:'!ticket',c:'@equipment',r:'!center',m:'!mute',h:'!hud',f:'scan'})[letter]
        ||(/^[1-6]$/.test(letter)?'!to '+(Number(letter)-1):'')
      if(run){
        event.preventDefault()
        if(this.paused&&letter!=='escape'&&letter!=='m')return
        this.run(run)
      }
    },true)
  }
  visibility(){
    this.asleep=this.away||(this.rt.xr?this.rt.xr.session.visibilityState==='hidden':document.hidden||!!this.minimized)
    this.rt.last=0
    this.syncSound()
    if(this.asleep)this.save()
  }
  syncSound(){
    const blurred=this.rt.xr?this.rt.xr.session.visibilityState==='visible-blurred':this.blurred
    const quiet=this.asleep||blurred||this.paused&&!this.closing
    if(quiet&&this.dispatch.key&&!this.closing){this.dispatch.clear();this.refresh()}
    this.sound.settings(this.d,quiet)
  }
  save(){
    if(this.preview||this.partner?.guest)return
    this.unsaved=!this.saves.write(this.sim)
    this.saving=this.d.elapsed
  }
  schedule(){
    clearTimeout(this.timer)
    this.timer=setTimeout(()=>this.save(),220)
  }
  notice(message,ms=2900){
    this.feedback=message
    this.until=performance.now()+ms
    this.refresh()
  }
  refresh(){
    this.dirty=true
    if(this.rt.tablet)this.rt.tablet.dirty=true
  }
  draw(){
    if(!this.holdingUI||this.xr){
      if(!this.xr)this.view.draw()
      this.dirty=false
    }
  }
  openPanel(key,trail=true){
    if(key==='chat'&&this.panel!=='chat'){
      this.dispatch.clear()
      this.sound.silencePhone()
      this.sound.play('cradle',.3)
    }
    this.view.hidden=false
    if(trail&&this.panel&&key!==this.panel){
      if(this.trail.at(-1)===key)this.trail.pop()
      else this.trail.push(this.panel)
      if(this.trail.length>18)this.trail.shift()
    }else if(!trail)this.trail.length=0
    if(this.rt.tablet&&this.panel!==key)this.rt.tablet.page=0
    this.panel=key
    this.refresh()
  }
  dismiss(){
    this.paused=false
    this.syncSound()
    this.openPanel(this.xr||this.rt.metrics.flat?'ticket':'',false)
  }
  /** Anyone who has not been trained meets Bill before they meet a customer. */
  get trained(){try{return localStorage.getItem('hell:trained')==='1'}catch{return true}}
  graduate(){
    try{localStorage.setItem('hell:trained','1')}catch{}
    if(this.leaving)return
    this.leaving=setTimeout(()=>{
      this.leaving=0
      if(this.closing||this.d.mode!==14||this.d.lesson!==hired)return
      this.save()
      this.start(0)
      if(!embedded)history.replaceState(null,'','play.html?mode=career')
      this.notice(this.d.done?'Back to work. Your career was saved.':'Your first real shift. Try to look busy.',5200)
    },4200)
  }
  /** What is on the speech card, read out in whatever voice its owner has. */
  spoken(line){
    if(!line||this.closing||this.dispatch.shared)return
    const id=(line.caller??-1)+' '+line.body
    if(this.line===id)return
    this.line=id
    if(line.caller!==undefined)this.dispatch.clear()
    else if(this.dispatch.key||this.dispatch.caller||line.alert)return
    if(line.body)this.sound.speak(line.body,line.caller??-1)
  }
  headset(on){
    const d=this.d
    if(on&&!this.preview&&d.mode===0&&!d.done&&!d.xp&&!d.stage&&!this.trained)this.start(14,true)
    this.xr=on
    this.line=''
    if(!on&&!this.dispatch.key)this.sound.hush()
    this.lastPointer=this.d.pointerDown
    this.visibility()
    this.openPanel(this.d.stage?'report':this.paused?'pause':on?(this.panel||'ticket'):'',false)
    this.view.draw()
    this.refresh()
  }
  shell(input){
    const value=input.trim()
    if(!value)return
    const reply=scriptInput(value,this.d)
    if(reply==='clear')this.output=[]
    else{
      this.output.push('> '+value)
      const [key]=reply.split(' ')
      if(['manual','editor','topology','ticket','history','telemetry'].includes(key))this.openPanel(key)
      else if(!reply)this.output.push('Unknown. Try help or a numbered action.')
      else this.run(reply==='dismiss'?'!dismiss':reply)
      this.output=this.output.slice(-4)
    }
    this.refresh()
    this.draw()
  }
  remote(name,args){
    if(this.d.mode!==13||this.d.stage===4)return
    this.sim.send(name,...args)
    this.changed()
  }
  command(name,args){
    if(this.partner?.guest&&this.partner.connected&&this.partner.action(name,args))return
    this.sim.send(name,...args)
    this.changed()
  }
  run(code){
    if(!code)return
    if(this.closing){
      if(code==='!mute')this.command('setting',[1,0])
      else if(code==='!home'||code==='!dismiss'||code==='!resume')this.home()
      return
    }
    const g=this,d=g.d
    if(code[0]==='@'){
      this.sound.play('keys',-.12)
      this.openPanel(code.slice(1))
    }else{
      const [name,...raw]=code.split(' '),args=raw.map(Number),[a,b]=args
      switch(name){
        case '!page':{
          const tablet=this.rt.tablet
          tablet.page=(tablet.page+a+tablet.pages)%tablet.pages
          this.sound.play('paper')
          break
        }
        case '!back':{
          const key=this.trail.pop()
          if(!key)this.dismiss()
          else{this.panel=key;if(this.rt.tablet)this.rt.tablet.page=0}
          break
        }
        case '!zoom':this.view.zoom();break
        case '!pause':this.paused=true;this.openPanel('pause',false);this.syncSound();break
        case '!resume':case '!dismiss':this.dismiss();break
        case '!ticket':
          this.view.pinned=true
          if(this.panel==='ticket'&&!this.xr)this.dismiss()
          else this.openPanel('ticket',false)
          break
        case '!unpin':this.view.pinned=false;break
        case '!center':
          this.rt.center()
          this.sim.send('recenter')
          this.notice('Centered on the work mat.',1400)
          break
        case '!field':case '!to':
          this.command('station',[a])
          this.paused=false
          this.openPanel(a===5?'terminal':this.xr||this.rt.metrics.flat?'equipment':'',false)
          this.syncSound()
          break
        case '!full':
          if(document.fullscreenElement)document.exitFullscreen()
          else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>this.notice('Fullscreen unavailable in this browser.'))
          else this.notice('Fullscreen unavailable in this browser.')
          break
        case '!hud':this.view.hidden=!this.view.hidden;if(this.view.hidden)this.panel='';break
        case '!mute':
          if(d.volume)this.volume=d.volume
          this.command('setting',[1,d.volume?0:this.volume])
          break
        case '!mix':this.sound.change(a,b);break
        case '!channel':this.sound.change(a,this.sound.mix[a]?0:this.sound.savedMix[a]);break
        case '!vr':
          if(!this.rt.gl)this.notice('A WebGL 2 browser is required for a headset.')
          else this.rt.enter()
          break
        case '!exitvr':this.rt.xr?.end();break
        case '!home':
          this.save()
          // Completed reports have already signed off. A live shift gets a skippable time card.
          if(d.stage>=2||d.mode===11||embedded)return this.home()
          this.closing=setTimeout(()=>this.home(),3400)
          this.paused=true
          this.sound.reset()
          this.syncSound()
          this.openPanel('clock-out',false)
          this.dispatch.say('clock-out')
          break
        case '!mode':case '!reset':
          this.save()
          this.partner?.close()
          this.preview=embedded
          this.start(a,embedded||name==='!reset')
          history.replaceState(null,'',embedded?'play.html?embed&demo='+modes[a].id:'play.html?mode='+modes[a].id)
          if(this.xr||this.rt.metrics.flat)this.openPanel(this.panel||'ticket',false)
          this.notice((embedded?'Practice · ':'Clocked in · ')+modes[a].name)
          break
        case '!pair':this.pair();break
        default:
          this.command(name,args)
          if(name==='setting'){
            if(a===7)this.rt.setQuality()
            if(a===2||a===3){this.rt.center();this.sim.send('recenter')}
          }
          if(name==='verify'&&d.verified)this.openPanel('reply',false)
          if(name==='verify'&&!d.verified&&d.disasters)this.openPanel('incidents')
          if(name==='selectPart'&&this.panel.startsWith('part ')&&d.selection)this.openPanel('slots')
          if(name==='bay'&&d.message===9&&this.panel.startsWith('bay '))this.openPanel('rack')
          if(name==='approve'&&d.message===73&&(d.mode!==7||d.approval>=2))this.openPanel('ticket')
          if(name==='contain'&&!(d.disasters&(1<<a)))this.openPanel(d.disasters?'incidents':'ticket',false)
          if(name==='command'&&d.step===3)this.notice('Service restored. Verify the fix.')
      }
    }
    this.refresh()
    this.draw()
  }
  home(){
    clearTimeout(this.closing)
    this.away=true
    this.sound.settings(this.d,true)
    const leave=()=>embedded?parent.postMessage({desk:'clock-out'},location.origin):location.assign('./')
    if(this.rt.xr)this.rt.xr.end().then(leave,leave)
    else leave()
  }
  changed({sync=false,fresh=this.d.revision!==this.revision}={}){
    const d=this.d
    if(sync){
      this.cues=d.cues
      this.dispatch.pair()
    }else{
      this.syncSound()
      if(!this.closing)this.dispatch.changed(fresh)
    }
    this.revision=d.revision
    if(fresh){
      if(d.message===75&&d.scanned)this.notice(serviceReady(d)?'Checks ready. Verify before filing.':reading(d),this.xr?4200:2900)
      else if(d.message&&messages[d.message])this.notice(messages[d.message],this.xr?4200:2900)
      else this.feedback=''
      this.schedule()
      this.refresh()
      this.partner?.broadcast()
    }
    if(!d.verified&&(this.panel==='reply'||this.panel==='explain'))this.openPanel(d.disasters?'incidents':'ticket',false)
    if(this.crises!==d.disasters){
      this.crises=d.disasters
      if(this.panel.startsWith('response ')&&!(d.disasters&(1<<Number(this.panel.split(' ')[1])))){
        this.openPanel(d.disasters?'incidents':'ticket',false)
      }
    }
    // Guest actions complete when the lead answers. Follow that response on either desk.
    if(this.lastStep!==d.step||this.accepted!==d.validated){
      this.lastStep=d.step
      this.accepted=d.validated
      if(this.panel==='editor'&&(d.step!==1||d.validated))this.openPanel('terminal',false)
      else if(this.panel==='terminal'&&d.step===1&&!d.validated&&lab(d).kind!=='none')this.openPanel('editor')
    }
    if(d.station!==this.station){
      this.typed=''
      this.station=d.station
      this.rt.center()
      this.feedback=''
      this.refresh()
    }
    if(d.stage!==this.stage||d.serial!==this.serial){
      this.serial=d.serial
      this.stage=d.stage
      this.view.pinned=true
      this.typed=''
      this.output.length=0
      this.feedback=''
      this.save()
      this.openPanel(d.stage?'report':d.station===5?'terminal':this.xr||this.rt.metrics.flat?'ticket':'',false)
    }
  }
  focus(id){
    const d=this.d
    if(isTyping(id))typeKey(this,id)
    else if(id===200)this.run(this.rt.tablet.hit(d.screenU,d.screenV))
    else if(id===30)this.openPanel(d.station===5?'terminal':'home')
    else if(id===34)this.openPanel('terminal')
    else if(id===32)this.openPanel('ticket')
    else if(id===39||id===40)this.notice(languages[(d.elapsed+d.serial+id)%languages.length])
    else if(id>=150&&id<154)this.notice('Drag the blade into a bay. Tap a bay to cycle types.')
  }
  afterFrame(now){
    const d=this.d
    if(!this.closing)this.dispatch.frame(now)
    this.sound.burn(this.paused||this.asleep?0:d.flames)
    if(d.lesson===hired&&this.xr)this.graduate()
    if(this.partner?.guest)this.partner.sendPhysical()
    if(this.revision!==d.revision||this.stage!==d.stage||d.serial!==this.serial)this.changed()
    this.cues=d.cues
    if(d.pointerDown!==this.lastPointer){
      this.lastPointer=d.pointerDown
      if(this.closing&&d.focus!==200)this.home()
      else if(this.paused&&d.focus!==200)this.dismiss()
      else this.focus(d.focus)
    }
    if(this.feedback&&performance.now()>=this.until){this.feedback='';this.refresh()}
    if(this.elapsed!==d.elapsed){
      this.elapsed=d.elapsed
      if(d.elapsed-this.saving>=5)this.save()
      this.partner?.broadcast()
      this.refresh()
    }
    if(this.xr&&d.hovering!==this.lastObject){
      this.lastObject=d.hovering
      this.rt.tablet.dirty=true
    }
    if(this.dirty)this.draw()
    if(!this.xr)this.view.pointer()
  }
  async pair(key){
    if(this.d.mode!==13)return
    const {Partner}=await import('./partner.js')
    this.partner??=new Partner(this)
    if(key)this.partner.tab(key,true)
    else this.partner.menu()
  }
  fail(error){this.save();trouble(error)}
}
async function main(){
  const sim=await Simulation.load(fetch('department.wasm'))
  const shift=new Shift(sim)
  await shift.open()
  // The optional inspector is local-only and excluded from production sessions.
  if(location.hostname==='127.0.0.1'&&params.has('inspect'))window.shift=shift
}
main().catch(trouble)
