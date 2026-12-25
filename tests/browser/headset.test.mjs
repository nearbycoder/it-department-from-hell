import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,ready,cmd} from './fixture.mjs'
import {robot} from './robot.mjs'
import * as abi from '../../vendor/blood-xr/host/abi.js'
const shim=readFileSync(new URL('../../node_modules/iwer/build/iwer.min.js',import.meta.url),'utf8')
async function install(page,headset){
  const quest=headset!=='android'
  await page.addInitScript({content:shim+'; ('+function(profile,quest){
    const details={...IWER.metaQuest3}
    if(!quest){
      details.name='Android XR'
      details.userAgent='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36'
      details.controllerConfig=undefined
      details.supportedFrameRates=[]
      details.internalNominalFrameRate=72
      Object.defineProperty(navigator,'userAgentData',{value:{getHighEntropyValues:async()=>({formFactors:['Desktop','XR']})},configurable:true})
    }else if(profile==='3s'){
      details.name='Meta Quest 3S'
      details.userAgent=details.userAgent.replaceAll('Quest 3','Quest 3S')
    }
    const h=window.headset=new IWER.XRDevice(details)
    h.installRuntime({forceInstall:true})
    h.position.set(0,1.6,0)
    if(!quest){
      h.primaryInputMode='hand'
      for(const side of ['left','right'])h.hands[side].inputSource.profiles.splice(0,10,'generic-hand-select-grasp','generic-hand-select','generic-hand','generic-trigger-squeeze')
      for(const k of ['frameRate','supportedFrameRates','updateTargetFrameRate'])delete XRSession.prototype[k]
    }
  }.toString()+')('+JSON.stringify(headset)+','+quest+')'})
  await page.addInitScript({content:robot})
  // Orientation has a test of its own.
  await page.addInitScript(()=>localStorage.setItem('hell:trained','1'))
}
async function enter(t,device){
  const {page,url}=await setup(t,{context:{viewport:{width:980,height:650}}})
  page.setDefaultTimeout(18000)
  await install(page,device)
  await ready(page,url)
  await cmd(page,'!vr','#hud-top')
  await page.waitForFunction(()=>shift.xr&&shift.rt.frames>1)
  const props=await page.evaluate(({inputHand,kind,views,device,hz})=>{
    const ar=shift.sim.x.input
    return {views:ar[views],device:ar[device],kind:ar[inputHand+kind],hz:ar[hz],table:shift.rt.tablet.boxes.length,stats:shift.rt.gl.stats.draws}
  },{inputHand:abi.IN_HANDS,kind:abi.HAND_KIND,views:abi.IN_VIEW_COUNT,device:abi.IN_DEVICE,hz:abi.IN_REFRESH_HZ})
  assert.equal(props.views,2)
  assert.equal(props.kind,device==='android'?abi.HAND_TRACKED_HAND:abi.HAND_CONTROLLER)
  assert.equal(props.device,device==='android'?abi.DEVICE_ANDROID_XR:abi.DEVICE_QUEST)
  if(device!=='android')assert.equal(props.hz,90)
  assert(props.table>4&&props.stats>0)
  return page
}
for(const device of ['3','3s','android'])test('WebXR session • '+device,async t=>{
  const page=await enter(t,device)
  // Nothing but the office until someone asks for the tablet.
  assert.equal(await page.evaluate(()=>shift.d.tablet),0)
  if(device==='3'){
    await page.evaluate(()=>robot.tap(1,'b-button'))
    await page.waitForFunction(()=>shift.d.calibrate>0)
    await page.evaluate(()=>robot.tap(1,'a-button'))
    await page.waitForFunction(()=>shift.d.tablet===1)
    await page.waitForTimeout(250)
    assert(await page.evaluate(()=>robot.tablet(1,'@stations',()=>shift.panel==='stations')),'A finger on the tablet did nothing')
    await page.evaluate(()=>robot.tap(1,'a-button'))
    await page.waitForFunction(()=>shift.d.tablet===0)
  }
  if(device==='android'){
    // The desk is still on its way up to meet whoever put the headset on.
    await page.waitForTimeout(1600)
    // From the office to the emulated room.
    await page.evaluate(({first,stride})=>{
      // Pinned by the wrist, then corrected until the space between finger and thumb is on the thing.
      window.moveHand=async (id,side='right')=>{
        const at=first+(side==='right'?stride:0),target=()=>Array.isArray(id)?id:robot.target(id)
        let pin=target().map((n,i)=>n-robot.rig().at[i])
        for(let k=0;k<14;k++){
          headset.hands[side].setPin({anchor:'grasp',target:pin,wristRotation:[0,0,0,1]})
          await robot.frame();await robot.frame()
          const x=shift.sim.x.input,rig=robot.rig().at,goal=target()
          // When reaching for the other hand's item, bring the fingertips to it.
          const mine=shift.d.held&&shift.d.held!==id?robot.target(shift.d.held):goal.map((n,i)=>rig[i]+(x[at+4*8+i]+x[at+9*8+i])/2)
          if(id===2&&!shift.d.held)return
          pin=pin.map((n,i)=>n+goal[i]-mine[i])
        }
      }
      return moveHand(182)
    },{first:abi.IN_HANDS+abi.HAND_JOINTS,stride:abi.HAND_STRIDE})
    await page.waitForFunction(()=>shift.d.hovering===182,null,{timeout:3500})
    await page.evaluate(()=>headset.hands.right.updatePinchValue(1))
    await page.waitForFunction(()=>shift.d.held===182,null,{timeout:3500})
    await page.evaluate(()=>moveHand(2))
    await page.waitForFunction(()=>(shift.d.device&2)!==0,null,{timeout:3500})
    await page.evaluate(()=>headset.hands.right.updatePinchValue(0))
    await page.waitForFunction(()=>!shift.d.held,null,{timeout:3500})
    assert.deepEqual(await page.evaluate(()=>[shift.d.device,shift.d.message]),[2047,1])
    const call=await page.evaluate(async head=>{
      const pinch=async(side,value)=>{headset.hands[side].updatePinchValue(value);await robot.frame();await robot.frame();await robot.frame()}
      await moveHand(315,'left')
      await pinch('left',1)
      const [x,y,z]=shift.sim.x.input.slice(head,head+3)
      await moveHand([x-.125,y-.044,z-.051],'left')
      await moveHand(315)
      await pinch('right',1)
      await pinch('left',0)
      const passed=[shift.d.held,shift.d.onCall,shift.d.chat]
      await moveHand(316)
      await pinch('right',0)
      return [passed,shift.d.held,shift.d.onCall]
    },abi.IN_HEAD)
    assert.deepEqual(call,[[315,1,1],0,0])
  }
  await page.evaluate(()=>shift.rt.xr.end())
  await page.waitForFunction(()=>!shift.xr&&shift.sim.x.input[2]!==undefined)
  assert.equal(await page.evaluate(()=>document.getElementById('hud').dataset.xr),'false')
})
