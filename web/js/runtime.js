import {createGLRenderer} from '../host/gl/renderer.js'
import {createFlatControls} from '../host/flat/controls.js'
import {openSession,supportedModes} from '../host/xr/session.js'
import {createXRInput} from '../host/xr/input.js'
import {createQuality} from '../host/xr/adapt.js'
import * as abi from '../host/abi.js'
import {textures} from './textures.js'
import {Tablet} from './tablet.js'

const start=[-.04,1.425,.64]
const look=[0,1.02,-.531]
const view={position:start,lookAt:look,fov:.895,distance:1.15,limits:{x:[-2.52,2.52],z:[-.04,2.48]},speed:.75,twoHands:false}
export class Workplace{
  constructor(game,canvas){
    this.game=game
    this.canvas=canvas
    this.sim=game.sim
    this.metrics={fps:0,tri:0,draws:0,flat:false,xr:false}
    this.frames=0
    this.since=0
    this.time=0
    this.last=0
    this.paintRevision=-1
    this.paintSecond=-1
    this.flatFrame=this.flat.bind(this)
  }
  async open(){
    const {canvas,sim}=this, x=sim.x
    const font=Promise.all(['16px Anton','bold 32px Inter','16px Plex'].map(f=>document.fonts.load(f)))
    const renderer=this.gl=await createGLRenderer(canvas).catch(()=>null)
    if(!renderer){
      this.metrics.flat=true
      this.canvas.hidden=true
      document.body.classList.add('no-gl')
      return
    }
    this.resize()
    this.ctrl=createFlatControls(canvas,view)
    this.ctrl.write(x.input,canvas.width,canvas.height,0)
    sim.frame(0,0)
    x.sync(renderer)
    renderer.prepare(x)
    await Promise.all([renderer.ready(),font])
    this.paint=textures(renderer)
    this.tablet=new Tablet(renderer)
    this.paint(sim.d,true)
    this.tablet.repaint(this.game.screen('ticket'),sim.d,this.game)
    renderer.begin(x)
    renderer.drawFlat(x)
    this.observer=new ResizeObserver(()=>this.resize())
    this.observer.observe(canvas)
    canvas.addEventListener('webglcontextlost',()=>this.game.notice('Graphics interrupted. Your work is saved.'))
    canvas.addEventListener('webglcontextrestored',()=>{this.paintRevision=-1;this.tablet.dirty=true})
    supportedModes().then(v=>{this.canXR=v.vr;this.game.refresh()}).catch(()=>{})
  }
  run(){
    this.last=0
    cancelAnimationFrame(this.raf)
    this.raf=requestAnimationFrame(this.flatFrame)
  }
  center(){
    const dy=(this.sim.d.deskHeight-10)*.02
    this.ctrl?.place(start[0],start[1]+dy,start[2])
    this.ctrl?.lookAt(look[0],look[1]+dy,look[2])
    this.ctrl?.unlock()
  }
  resize(){
    const {canvas,sim}=this
    const area=Math.max(1,canvas.clientWidth*canvas.clientHeight)
    const budget=[2800000,1500000,5400000][sim.d.quality]??2800000
    const ratio=Math.min(Math.sqrt(budget/area),devicePixelRatio,2.25)
    const width=Math.max(1,Math.round(canvas.clientWidth*ratio))
    const height=Math.max(1,Math.round(canvas.clientHeight*ratio))
    if(width!==canvas.width||height!==canvas.height){
      canvas.width=width;canvas.height=height
    }
    if(this.ctrl)this.ctrl.fov=width/height<1?.98:.895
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
      this.last=this.since=this.frames=0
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
    this.frames=this.since=0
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
      this.metrics.fps=Math.round(this.frames*1000/(now-this.since))
      this.metrics.draws=gl?.stats.draws??0
      this.metrics.tri=x.out[abi.OUT_TRIANGLES]
      this.frames=0
      this.since=now
    }
    this.frames++
    const running=!game.paused&&!game.asleep
    if(running)this.time+=dt
    if(!this.xr&&this.ctrl)this.ctrl.write(x.input,this.canvas.width,this.canvas.height,running?dt:0)
    sim.frame(running?dt:0,this.time)
    if(this.xr)for(let i=0,at=0;i<x.out[abi.OUT_EVENTS];i++,at+=abi.EVENT_STRIDE){
      if(x.events[at]===abi.EVENT_HAPTIC)this.input.pulse(x.events[at+1],x.eventFloats[at+2],x.eventFloats[at+3])
    }
    game.afterFrame(now)
    if(!gl||gl.lost)return
    if(this.paintRevision!==d.revision||this.paintSecond!==d.elapsed){
      this.paintRevision=d.revision
      this.paintSecond=d.elapsed
      this.paint(d)
    }
    if(this.xr&&this.tablet.dirty)this.tablet.repaint(game.screen(),d,game)
    x.sync(gl)
    gl.begin(x)
  }
  flat(now){
    if(this.xr)return
    if(!document.hidden&&(!this.game.paused||this.game.dirty||!this.last)){
      try{
        this.advance(now)
        if(this.gl&&!this.gl.lost)this.gl.drawFlat(this.sim.x)
      }catch(error){this.game.fail(error);return}
    }else this.last=0
    this.raf=requestAnimationFrame(this.flatFrame)
  }
}
