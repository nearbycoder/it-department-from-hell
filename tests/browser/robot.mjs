// A pair of robot arms for an emulated headset. It sees what the game publishes about its own
// objects, moves a controller there like a person would, and presses, holds and lets go.
import {readFileSync} from 'node:fs'
import * as abi from '../../vendor/blood-xr/host/abi.js'
const shim=readFileSync(new URL('../../node_modules/iwer/build/iwer.min.js',import.meta.url),'utf8')
function arms({head,hands,stride,grip,aim}){
  const add=(a,b,k=1)=>a.map((n,i)=>n+b[i]*k),sub=(a,b)=>a.map((n,i)=>n-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const len=a=>Math.hypot(...a),unit=a=>{const n=len(a)||1;return a.map(x=>x/n)}
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const turn=(q,v)=>{const u=[q[0],q[1],q[2]],t=cross(u,v).map(n=>n*2);return add(add(v,t,q[3]),cross(u,t))}
  const spin=(a,[x,y,z])=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)]
  const yaw=q=>{const f=turn(q,[0,0,-1]);return Math.atan2(-f[0],-f[2])}
  const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  const input=(at,n)=>Array.from(shift.sim.x.input.slice(at,at+n))
  const side=['left','right']
  const rig=()=>{
    const p=headset.position,q=headset.quaternion,world=input(head,7)
    const a=yaw(world.slice(3))-yaw([q.x,q.y,q.z,q.w])
    return {a,at:sub(world.slice(0,3),spin(a,[p.x,p.y,p.z]))}
  }
  /** The same glove the game draws around a controller: where it pinches and where it points. */
  const palm=i=>{
    const at=hands+i*stride,r=rig(),out=p=>add(spin(r.a,p),r.at)
    const g=input(at+grip,7),a=input(at+aim,7),back=spin(r.a,turn(g.slice(3),[i?1:-1,0,0]))
    const ahead=spin(r.a,turn(a.slice(3),[0,-.22,-1])),f=unit(add(ahead,back,-dot(ahead,back))),t=i?cross(back,f):cross(f,back)
    let from=out(g.slice(0,3))
    if(shift.d.arms){
      const chest=add(input(head,3),[0,-.22,0]),arm=sub(from,chest),far=len(arm),past=Math.max(0,far-.24)
      from=add(from,arm,[0,.37,.74,1.1,1.65][shift.d.arms]*past*past/(past+.14)/far)
    }
    const o=(x,y,z)=>add(add(add(from,f,x),t,y),back,z)
    return {f,t,back,pinch:o(.030,.035,-.032),tip:o(.110,.038,.0155)}
  }
  // Read straight from the module: people can press what is beside them without looking at it.
  const target=id=>{
    const {x,offset}=shift.sim,count=x.e.bxr_targets(x.h,offset,x.size.scratch),a=new Float32Array(x.e.memory.buffer,offset,count*8)
    for(let i=0;i<count*8;i+=8)if(a[i]===id)return [a[i+1],a[i+2],a[i+3]]
    throw Error('Nothing called '+id+' is out. Lesson '+shift.d.lesson)
  }
  const shove=(i,d)=>{const r=rig(),c=headset.controllers[side[i]],m=spin(-r.a,d);c.position.set(c.position.x+m[0],c.position.y+m[1],c.position.z+m[2])}
  /** Moves until `where()` is at `to()`, no faster than a hand. */
  const bring=async(i,where,to,{near=.004,speed=.055,until=()=>false,limit=90}={})=>{
    let pace=0
    for(let k=0;k<limit;k++){
      if(until())return true
      let d
      // Used up, or taken, on the way there.
      try{d=sub(to(),where())}catch{return false}
      const n=len(d)
      if(n<near)return true
      // On film a hand sets off gently and slows down before it arrives.
      pace=window.robot.gentle?Math.min(speed,pace+speed*.09,.0035+n*.17):speed
      shove(i,d.map(x=>x*Math.min(1,pace/n)))
      await frame()
    }
    return false
  }
  const trigger=(i,v)=>headset.controllers[side[i]].updateButtonValue('trigger',v)
  const wait=async(test,ms=4000)=>{const end=performance.now()+ms;while(!test()){if(performance.now()>end)return false;await frame()}return true}
  const lifts=id=>{
    const {x,offset}=shift.sim,count=x.e.bxr_targets(x.h,offset,x.size.scratch),a=new Float32Array(x.e.memory.buffer,offset,count*8)
    for(let i=0;i<count*8;i+=8)if(a[i]===id)return a[i+7]===1
    return false
  }
  const reach={35:.136,36:.128,37:.114,38:.128}
  window.robot={
    /** Does whatever Bill points at until the ticket is on its way. Returns what it did last if it gets stuck. */
    work:async(ms=90000)=>{
      const end=performance.now()+ms,d=shift.d,r=window.robot,log=[],serial=d.serial
      let same=0,last=''
      while(performance.now()<end&&d.stage===0&&d.serial===serial){
        await wait(()=>false,260)
        const id=d.advice,before=[d.revision,d.advice].join()
        if(!id){await wait(()=>d.advice||d.stage,1500);if(++same>6)break;continue}
        const i=target(id)[0]<-.02?0:1
        const changed=()=>[d.revision,d.advice].join()!==before
        log.push(id)
        if(!lifts(id)){await r.poke(i,id,changed);await wait(changed,700)}
        else{
          if(!await r.grab(i,id)){await r.drop(i);if(++same>6)break;continue}
          await wait(()=>false,300)
          const head8=()=>Array.from(shift.sim.x.input.slice(head,head+3)),to=d.advice
          log.push('>'+to)
          if(id===315){const h=head8();await r.carry(i,[h[0]+.12,h[1]-.04,h[2]-.03],{done:()=>d.onCall===1});await r.carry(i,316,{done:()=>!d.held})}
          else if(id===5||id===10){for(let k=0;k<14&&d.held===id&&d.advice===to;k++)await r.carry(i,to,{offset:[k%2?.05:-.05,0,0],done:()=>d.advice!==to||d.held!==id,pause:20})}
          else if(to&&to!==id){
            const start=d.revision
            await r.carry(i,to,{tool:reach[id]??0,offset:id>=312&&id<=314?[0,.02,0]:[0,0,0],done:()=>!d.held||(reach[id]?d.advice!==to&&d.revision!==start:id>=312&&id<=314&&d.revision!==start)})
          }else{const t=target(id);await r.carry(i,[t[0]+.06,t[1]+.10,t[2]+.17],{done:()=>!d.held})}
          await r.drop(i)
          // Give it a moment to fall, and to settle.
          await wait(()=>false,id>=60&&id<=73||id===131||id===132?1500:400)
        }
        const now=log.slice(-2).join()
        same=now===last?same+1:0;last=now
        if(same>5)break
      }
      return {done:d.stage!==0||d.serial!==serial,log:log.slice(-14).join(' ')}
    },
    frame,palm,target,rig,wait,
    tap:async(i,button)=>{const c=headset.controllers[side[i]];c.updateButtonValue(button,1);await frame();await frame();c.updateButtonValue(button,0);await frame()},
    stick:async(i,x,y,ms)=>{const c=headset.controllers[side[i]];c.updateAxes('thumbstick',x,y);await new Promise(r=>setTimeout(r,ms));c.updateAxes('thumbstick',0,0);await frame()},
    walk:async(x,z,near=.35)=>{
      // Steers with the left stick relative to where the player looks, like a thumb does.
      const c=headset.controllers.left
      const there=await wait(()=>{
        const p=input(head,7),d=[x-p[0],0,z-p[2]],n=len(d)
        const m=spin(-yaw(p.slice(3)),d)
        c.updateAxes('thumbstick',n<near?0:m[0]/n,n<near?0:m[2]/n)
        return n<near
      },9000)
      c.updateAxes('thumbstick',0,0);await frame()
      return there
    },
    poke:async(i,id,done)=>{
      const from=()=>add(add(target(id),palm(i).f,-.12),[0,.03,0])
      await bring(i,()=>palm(i).tip,from,{speed:.12})
      await new Promise(r=>setTimeout(r,120))
      await bring(i,()=>palm(i).tip,()=>target(id),{speed:.012,until:done,limit:40})
      // A finger stays on a button that moves.
      const end=performance.now()+1400
      while(!done()&&performance.now()<end){await bring(i,()=>palm(i).tip,()=>target(id),{speed:.03,limit:1,until:done});await frame()}
      const ok=done()
      await bring(i,()=>palm(i).tip,from,{speed:.03})
      return ok
    },
    grab:async(i,id)=>{
      await bring(i,()=>palm(i).pinch,()=>add(target(id),[0,.05,.07]),{speed:.12})
      await bring(i,()=>palm(i).pinch,()=>target(id),{speed:.03})
      trigger(i,1)
      return wait(()=>shift.d.held===id,1200)
    },
    /** Carries what is held until its middle, or the tip of a tool this long, is at a place. */
    carry:async(i,to,{tool=0,done=()=>false,speed=.03,offset=[0,0,0],pause=260}={})=>{
      const id=shift.d.held,goal=typeof to==='number'?()=>add(target(to),offset):()=>to
      const mine=()=>tool?add(palm(i).pinch,palm(i).f,tool):target(id)
      await wait(()=>false,pause)
      await bring(i,mine,goal,{speed,until:done,limit:120})
      return wait(done,pause*10)
    },
    /** Presses the button on the tablet that runs `name`. */
    tablet:async(i,name,done)=>{
      const b=shift.rt.tablet.boxes.find(b=>b.run===name),mid=target(200),h=.56+shift.d.deskHeight*.02
      const f=unit(sub(mid,[0,h+.46,.05])),x=unit(cross(f,[0,1,0])),y=cross(x,f)
      const at=add(add(mid,x,((b.x+b.w/2)/1200-.5)*.74*.66),y,(.5-(b.y+b.h/2)/800)*.494*.66)
      await bring(i,()=>palm(i).tip,()=>add(at,f,-.10),{speed:.12})
      await wait(()=>false,200)
      await bring(i,()=>palm(i).tip,()=>at,{speed:.012,until:done})
      return wait(done,900)
    },
    drop:async i=>{trigger(i,0);await wait(()=>!shift.d.held,1500)}
  }
}
/** Puts a Quest 3 on the page before it loads. */
export const robot='('+arms+')('+JSON.stringify({head:abi.IN_HEAD,hands:abi.IN_HANDS,stride:abi.HAND_STRIDE,grip:abi.HAND_GRIP,aim:abi.HAND_AIM})+')'
export async function wear(page,height=1.2){
  await page.addInitScript({content:shim+`;window.headset=new IWER.XRDevice({...IWER.metaQuest3});headset.installRuntime({forceInstall:true});headset.position.set(0,${height},0);headset.stereoEnabled=false;headset.ipd=0`})
  await page.addInitScript({content:robot})
}
