import test from 'node:test'
import assert from 'node:assert/strict'
import {cmd,state} from './fixture.mjs'
import {desk} from './desk.mjs'
test('pass a live call between hands, seat the receiver and stamp the ticket at a low desk',async t=>{
  const page=await desk(t,'',8)
  const result=await page.evaluate(async()=>{
    const {speech}=await import('./js/pages.js')
    const d=shift.d,r=robot
    const home=r.target(315)
    await r.grab(1,315)
    await r.frame()
    const lifted=speech(d).body
    const [x,y,z]=shift.sim.x.input.slice(8,11)
    await r.carry(1,[x+.12,y-.04,z-.03],{done:()=>d.onCall===1})
    const passes=[]
    for(const hand of [0,1]){
      await r.grab(hand,315)
      await r.frame()
      headset.controllers[hand?'left':'right'].updateButtonValue('trigger',0)
      await r.frame()
      await r.carry(hand,[x+(hand?.12:-.12),y-.04,z-.03],{pause:60})
      passes.push([d.held,d.onCall,d.chat])
    }
    await r.carry(1,316,{pause:60})
    await r.drop(1)
    const hung=[d.held,d.onCall,Math.hypot(...r.target(315).map((v,i)=>v-home[i]))<.01]
    await r.grab(1,182)
    await r.frame()
    const usb=[d.advice,speech(d).task]
    await r.carry(1,2,{done:()=>d.held!==182})
    await r.drop(1)
    await r.grab(0,312)
    await r.frame()
    const stamp=speech(d,{feedback:shift.feedback}).body
    await r.carry(0,310,{offset:[0,.02,0],done:()=>d.verified===1})
    await r.drop(0)
    return {lifted,passes,hung,usb,stamp,verified:d.verified,next:speech(d).task}
  })
  assert.match(result.lifted,/ear/)
  assert.deepEqual(result.passes,[[315,1,1],[315,1,1]])
  assert.deepEqual(result.hung,[0,0,true])
  assert.equal(result.usb[0],2)
  assert.match(result.usb[1],/brackets/)
  assert.match(result.stamp,/FIXED.*ticket/)
  assert.equal(result.verified,1)
  assert.match(result.next,/tube/)
})
test('a rejected stamp names the missing part and a later red stamp cannot quietly cut the payout',async t=>{
  const page=await desk(t,'case=5',10)
  const result=await page.evaluate(async()=>{
    const {speech}=await import('./js/pages.js')
    const d=shift.d,r=robot
    const stamp=async id=>{
      const before=d.revision
      await r.grab(0,id)
      await r.carry(0,310,{offset:[0,.02,0],done:()=>d.revision!==before})
      await r.drop(0)
      return d.revision!==before
    }
    shift.command('scan',[])
    await stamp(312)
    const failure=speech(d,{feedback:shift.feedback})
    await r.grab(1,182)
    await r.carry(1,2,{done:()=>!d.held})
    await r.drop(1)
    await stamp(312)
    const red=await stamp(313)
    const ink=[d.verified,d.mark]
    await r.grab(0,310)
    await r.carry(0,311,{done:()=>d.stage===1})
    await r.drop(0)
    return {failure,red,ink,stage:d.stage,workarounds:d.workarounds,earned:d.earned}
  })
  assert.match(result.failure.body,/receiver missing/i)
  assert.match(result.failure.task,/USB port/)
  assert(result.red)
  assert.deepEqual(result.ink,[1,0])
  assert.equal(result.stage,1)
  assert.equal(result.workarounds,0)
  assert(result.earned>12)
  await page.evaluate(()=>shift.rt.xr.end())
  await page.waitForFunction(()=>!shift.xr)
  await cmd(page,'next')
  assert.deepEqual(await state(page,'serial stage done'),{serial:2,stage:0,done:1})
  await cmd(page,'@home','#hud-top')
  await cmd(page,'!home')
  await page.waitForURL(/\/$/)
})
