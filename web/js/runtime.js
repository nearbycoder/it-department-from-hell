import {createGLRenderer} from '../host/gl/renderer.js'
import {createFlatControls} from '../host/flat/controls.js'
import {openSession,supportedModes} from '../host/xr/session.js'
import {createXRInput} from '../host/xr/input.js'
import {createQuality} from '../host/xr/adapt.js'
import * as abi from '../host/abi.js'
import {textures} from './textures.js'
import {pages} from './pages.js'
import {Tablet} from './tablet.js'
import {People} from './people.js'
import {dress,ticker} from './walls.js'

const start=[-.04,1.425,.64]
const look=[0,1.02,-.531]
const view={position:start,lookAt:look,fov:.895,distance:1.15,limits:{x:[-2.52,2.52],z:[-.04,2.48]},speed:.75,twoHands:false}
export class Workplace{
  constructor(game,canvas){
    this.game=game
    this.canvas=canvas
    this.sim=game.sim
    this.metrics={fps:0,tri:0,draws:0,flat:false,xr:false}
    this.frames=this.sampleStart=0
    this.since=0
    this.time=0
    this.last=0
    this.paintRevision=-1
    this.paintSecond=-1
    this.announcing=false
    this.flatFrame=this.flat.bind(this)
  }
  async open(progress=()=>{}){
    const {canvas,sim}=this, x=sim.x
    const font=Promise.all(['16px Anton','bold 32px Inter','16px Plex','80px Silkscreen'].map(f=>document.fonts.load(f)))
    const renderer=this.gl=await createGLRenderer(canvas).catch(()=>null)
    if(!renderer){
      this.metrics.flat=true
      this.canvas.hidden=true
      document.body.classList.add('no-gl')
      return
    }
    // Remote desktops, virtual machines and old laptops draw this on the processor. They get a smaller
    // picture, fewer times a second, so that the desk itself still answers straight away.
    const info=renderer.gl?.getExtension('WEBGL_debug_renderer_info')
    renderer.sparing=this.slow=!!info&&/swiftshader|llvmpipe|software|basic render/i.test(renderer.gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
    this.resize()
    this.ctrl=createFlatControls(canvas,view)
    this.center()
    this.ctrl.write(x.input,canvas.width,canvas.height,0)
    sim.frame(0,0)
    x.sync(renderer)
    renderer.prepare(x)
    const parts=[renderer.ready(),font,this.brighten(sim.d.room),dress(renderer)]
    let done=0
    for(const part of parts)Promise.resolve(part).then(()=>progress(++done/(parts.length+1)),()=>{})
    await Promise.all(parts)
    this.paint=textures(renderer)
    this.pages=pages(renderer)
    this.tablet=new Tablet(renderer)
    this.people=new People(sim,renderer)
    this.paint(sim.d,true)
    this.ticker=ticker(renderer);this.ticker(sim.d)
    this.tablet.repaint(this.game.screen('ticket'),sim.d,this.game)
    renderer.begin(x)
    renderer.drawFlat(x)
    this.observer=new ResizeObserver(()=>this.resize())
    this.observer.observe(canvas)
    canvas.addEventListener('webglcontextlost',()=>this.game.notice('Graphics interrupted. Your work is saved.'))
    canvas.addEventListener('webglcontextrestored',()=>{this.paintRevision=-1;this.tablet.dirty=true;this.people.again()})
    supportedModes().then(v=>{this.canXR=v.vr;this.game.refresh()}).catch(()=>{})
  }
  run(){
    this.last=0
    cancelAnimationFrame(this.raf)
    this.raf=requestAnimationFrame(this.flatFrame)
  }
  center(){
    const dy=(this.sim.d.deskHeight-10)*.02
    const aspect=this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight)
    const station=this.sim.d.station
    // Frame the entire tray and tools on a narrow phone, while keeping the CRT legible.
    const wide=station===1, rack=station===3, patch=station===2
    const span=wide?.724:rack?.59:patch?.535:.458
    const tangent=Math.max(.47,Math.tan(.895/2)*aspect)
    const horizontal=Math.min(tangent,.95*aspect)
    const retreat=Math.min(.86,Math.max(0,span/Math.max(horizontal,.15)-(wide?1.05:1.13)))
    const shift=Math.min(1,retreat*4)*(wide?.112:rack?-.09:patch?.054:0)
    this.ctrl?.place(start[0]+shift,start[1]+dy+retreat*.19,start[2]+retreat)
    this.ctrl?.lookAt(look[0]+shift,look[1]+dy,look[2])
    this.ctrl?.unlock()
  }
  resize(){
    const {canvas,sim}=this
    const area=Math.max(1,canvas.clientWidth*canvas.clientHeight)
    const budget=this.slow?this.coarse?90000:230000:[2800000,1500000,5400000][sim.d.quality]??2800000
    const ratio=Math.min(Math.sqrt(budget/area),devicePixelRatio,2.25)
    const width=Math.max(1,Math.round(canvas.clientWidth*ratio))
    const height=Math.max(1,Math.round(canvas.clientHeight*ratio))
    if(width!==canvas.width||height!==canvas.height){
      canvas.width=width;canvas.height=height
    }
    if(this.ctrl){
      this.ctrl.fov=width/height<1?.98:.895
      if(!this.xr&&Math.abs(this.aspect-width/height)>.035)this.center()
    }
    this.aspect=width/height
  }
  async enter(){
    if(this.xr||this.entering||!this.gl)return
    this.entering=true
    try {
      const {sim,x=sim.x,gl}=this
      const xr=await openSession({mode:'immersive-vr',wants:x.wants,targetHz:x.targetHz||90,renderer:gl,
        onEnd:()=>this.leave(),onVisibility:()=>this.game.visibility()})
      cancelAnimationFrame(this.raf)
      this.xr=xr
      this.input=createXRInput(xr.session,xr.space,xr)
      this.quality=createQuality(xr,gl)
      this.metrics.xr=true
      this.paintRevision=-1
      this.last=this.since=this.frames=this.sampleStart=0
      this.blink(.9)
      this.game.headset(true)
      this.setQuality()
      const loop=(now,frame)=>{
        if(xr.ended||xr!==this.xr)return
        xr.session.requestAnimationFrame(loop)
        const pose=frame.getViewerPose(xr.space)
        if(!pose){this.last=0;return}
        try{
          this.input.write(frame,pose,x.input)
          this.advance(now)
          this.quality.reading=sim.d.hovering===200
          this.quality.update(now,pose)
          gl.drawXR(x,frame,pose)
        }catch(error){
          this.game.notice('The headset session stopped. Your progress is saved.')
          console.error(error);xr.end()
        }
      }
      xr.session.requestAnimationFrame(loop)
    }catch(error){
      this.game.notice(error.message||'Open in a supported headset browser to use VR.')
    }finally{this.entering=false}
  }
  setQuality(){
    this.resize()
    this.quality?.use([0,1,3][this.sim.d.quality],90)
  }
  leave(){
    this.input?.clear(this.sim.x.input)
    this.xr=this.quality=this.input=null
    this.metrics.xr=false
    this.gl.fade=1;this.stood=null;this.wake()
    this.frames=this.since=this.sampleStart=0
    this.game.headset(false)
    this.ctrl?.write(this.sim.x.input,this.canvas.width,this.canvas.height,0)
    this.center()
    this.run()
  }
  advance(now){
    const {game,sim,gl}=this,x=sim.x, d=sim.d
    const dt=this.last?Math.max(0,Math.min(.16,(now-this.last)/1000)):0
    this.last=now
    if(!this.since)this.since=now
    if(now-this.since>=1000){
      // Keep session progress monotonic even when a software frame takes a second.
      this.metrics.fps=Math.round((this.frames-this.sampleStart)*1000/(now-this.since))
      this.metrics.draws=gl?.stats.draws??0
      this.metrics.tri=x.out[abi.OUT_TRIANGLES]
      this.sampleStart=this.frames
      this.since=now
    }
    this.frames++
    const running=!game.paused&&!game.asleep
    if(running)this.time+=dt
    // Blood XR uses a zero control delta to discard stale taps on session changes.
    // The first animation frame can already have a fresh press and release in its queue.
    if(!this.xr&&this.ctrl)this.ctrl.write(x.input,this.canvas.width,this.canvas.height,running?Math.max(dt,1e-6):0)
    x.input[abi.IN_MENU_OPEN]=running?0:1
    const announcing=!!(this.xr&&game.dispatch.key&&!game.closing)
    if(announcing!==this.announcing){
      x.e.bxr_caption?.(x.h,+announcing)
      this.announcing=announcing
    }
    this.people?.step(d,game.sound.mouth())
    sim.frame(running?dt:0,this.time)
    if(this.xr)for(let i=0,at=0;i<x.out[abi.OUT_EVENTS];i++,at+=abi.EVENT_STRIDE){
      if(x.events[at]===abi.EVENT_HAPTIC)this.input.pulse(x.events[at+1],x.eventFloats[at+2],x.eventFloats[at+3])
    }
    // Blood XR rewrites the head pose to where the player stands at the desk.
    if(this.xr)this.eyes(dt,x.input)
    if(this.xr)game.sound.listen(x.input.subarray(abi.IN_HEAD,abi.IN_HEAD+7))
    game.afterFrame(now)
    if(!gl||gl.lost)return
    const bare=x.input[abi.IN_HANDS+abi.HAND_KIND]===abi.HAND_TRACKED_HAND||x.input[abi.IN_HANDS+abi.HAND_STRIDE+abi.HAND_KIND]===abi.HAND_TRACKED_HAND
    // How much is flying about, burning, and being done about it.
    const fuss=d.pests*16+d.flames*2+(d.held===361?1:0)
    if(d.flames&&gl.office?.mood)this.firelight(gl.office.mood,d)
    else if(this.lit){this.lit=false;this.mood(d)}
    if(this.paintRevision!==d.revision||this.paintSecond!==d.elapsed||this.xr&&(game.feedback!==this.said||game.dispatch.caption!==this.caption||d.advice!==this.advised||d.onCall!==this.calling||d.held!==this.held||d.tablet!==this.padOpen||bare!==this.bare||fuss!==this.fuss)){
      this.paintRevision=d.revision
      this.paintSecond=d.elapsed
      this.said=game.feedback
      this.caption=game.dispatch.caption
      this.advised=d.advice
      this.calling=d.onCall
      this.held=d.held
      this.padOpen=d.tablet
      this.fuss=fuss
      this.bare=bare
      this.paint(d,false,game.typed,!!this.xr)
      this.ticker(d)
      this.mood(d)
      if(this.xr)game.spoken(this.pages(d,{feedback:game.feedback,bare,caption:this.caption}))
    }
    // Keep the dirty flag while the tablet is stowed. Opening it draws the latest state.
    if(this.xr&&(d.tablet||game.paused)&&this.tablet.dirty)this.tablet.repaint(game.screen(),d,game)
    x.sync(gl)
    gl.begin(x)
  }
  /** Closes the eyes and opens them again over some seconds. */
  blink(seconds){this.opening=seconds;this.open01=0;if(this.gl)this.gl.fade=0}
  /** A step of more than an arm's length in one frame was a leap, and a leap is easier on the stomach behind closed eyes. */
  eyes(dt,input){
    const x=input[abi.IN_HEAD],z=input[abi.IN_HEAD+2],was=this.stood
    if(was&&this.gl.fade===1&&Math.hypot(x-was[0],z-was[1])>.45)this.blink(.26)
    this.stood=[x,z]
    if(this.gl.fade===1)return
    this.open01=Math.min(1,this.open01+Math.min(dt,.05)/this.opening)
    this.gl.fade=this.open01>=1?1:this.open01*this.open01*(3-2*this.open01)
  }
  /** On a flat screen the page does the same. */
  wake(){this.canvas.animate?.([{opacity:0},{opacity:1}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:650,easing:'ease-out'})}
  /** Each office has its own furniture, and so its own traced light. */
  async brighten(room){
    this.lights??=[]
    this.lightRoom=room
    try{
      const data=await(this.lights[room]??=fetch(new URL('../light/'+room+'.bin.gz',import.meta.url)).then(async r=>{
        if(!r.ok)throw new Error('Light '+r.status)
        const bytes=new Uint8Array(await r.arrayBuffer())
        // Some servers unpack it on the way.
        if(bytes[0]!==0x1f||bytes[1]!==0x8b)return bytes
        return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
      }))
      if(this.lightRoom===room)this.gl.office.setField(data)
    }catch{delete this.lights[room]}
  }
  /** Reduced effects keep the warm glow without the flicker. */
  firelight(m,d){
    this.lit=true
    const t=this.time,n=d.flames*(d.comfort?.48:.62+.17*Math.sin(t*11.3)+.12*Math.sin(t*23.7+1)+.09*Math.sin(t*37.1))
    m.glow=[0,.56+d.deskHeight*.02+.62,-.46]
    m.glowColor=[.34*n,.135*n,.030*n]
  }
  /** What the screens, the ceiling and the alarms do to the light in the room. */
  mood(d){
    const m=this.gl.office?.mood
    if(!m)return
    if(this.lightRoom!==d.room&&this.lights)this.brighten(d.room)
    const out=(d.disasters&512)&&!d.chill
    m.panels=out?.06:1
    m.keyColor=out?[.16,.11,.08]:d.room===2?[.86,.95,1]:[1,.95,.88]
    m.ember=out?.9:d.room===0?.35:d.room===2?.5:0
    const y=.56+d.deskHeight*.02
    m.key[1]=Math.max(2.62,y+1.7);m.aim[1]=y
    // A fire outshines every screen.
    if(this.lit)return
    m.glow=[0,y+.26,-.40]
    m.glowColor=out||d.station===4||d.station===2?[0,0,0]:d.station===1?(d.pcOn?(d.boot?[.13,.03,.02]:[.03,.10,.08]):[0,0,0]):d.station===3?[.02,.05,.07]:
      d.station===5?[.03,.13,.09]:d.verified?[.04,.13,.08]:[.05,.11,.13]
  }
  /** Without a graphics card a picture may take a second. Draw only so often that the page has most of the time. */
  rested(now){
    const {gl}=this.gl
    if(this.fence){
      if(gl.getSyncParameter(this.fence,gl.SYNC_STATUS)!==gl.SIGNALED)return false
      gl.deleteSync(this.fence);this.fence=null
      this.cost=now-this.drawn
      if(this.cost>170&&!this.coarse&&this.pictures>3){this.coarse=true;this.resize()}
    }
    if(now-(this.drawn??-1e9)<Math.min(2500,Math.max(140,(this.cost??0)*4)))return false
    this.drawn=now
    this.pictures=(this.pictures??0)+1
    // Read when this frame is over: the fence stands behind everything that is about to be drawn.
    queueMicrotask(()=>{if(!gl.isContextLost()){this.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}})
    return true
  }
  flat(now){
    if(this.xr)return
    if(!document.hidden&&!this.game.asleep&&(!this.game.paused||this.game.dirty||!this.last)){
      try{
        this.advance(now)
        if(this.gl&&!this.gl.lost&&(!this.slow||this.rested(now)))this.gl.drawFlat(this.sim.x)
      }catch(error){this.game.fail(error);return}
    }else this.last=0
    this.raf=requestAnimationFrame(this.flatFrame)
  }
}
