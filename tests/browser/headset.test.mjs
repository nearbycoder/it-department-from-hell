import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,ready,cmd} from './fixture.mjs'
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
  if(device==='3'){
    await page.evaluate(()=>headset.controllers.right.updateButtonValue('b-button',1))
    await page.waitForFunction(()=>shift.d.calibrate>0)
    await page.evaluate(()=>{
      const right=headset.controllers.right
      right.updateButtonValue('b-button',0)
      right.position.set(.69,1.587,-.36)
      right.quaternion.set(0,0,0,1)
    })
    await page.waitForFunction(()=>shift.d.hovering===200&&Math.abs(shift.d.screenU-500)<45&&Math.abs(shift.d.screenV-500)<45)
    const center=await page.evaluate(()=>[shift.d.screenU,shift.d.screenV])
    assert(Math.abs(center[0]-500)<45&&Math.abs(center[1]-500)<45,JSON.stringify(center))
    const button=await page.evaluate(()=>shift.rt.tablet.boxes.find(b=>b.run==='@stations'))
    await page.evaluate(({x,y,w,h})=>{
      const u=((x+w/2)/1200-.5)*.74
      const v=(.5-(y+h/2)/800)*.494
      const px=.69+Math.cos(.82)*u-Math.sin(.82)*Math.sin(-.02)*v
      const py=1.587+Math.cos(.02)*v
      const pz=-.581+Math.sin(.82)*u+Math.cos(.82)*Math.sin(-.02)*v
      headset.controllers.right.position.set(px,py,pz-.135+.19)
    },button)
    await page.waitForFunction(()=>shift.rt.tablet.hit(shift.d.screenU,shift.d.screenV)==='@stations')
    await page.evaluate(()=>headset.controllers.right.updateButtonValue('trigger',1))
    await page.waitForFunction(()=>shift.panel==='stations')
    await page.evaluate(()=>headset.controllers.right.updateButtonValue('trigger',0))
  }
  if(device==='android'){
    // Convert from calibrated seated desk coordinates to the emulated floor origin.
    await page.evaluate(()=>{
      window.moveHand=id=>{
        const [x,y,z]=shift.sim.targets().get(id).position
        headset.hands.right.setPin({anchor:'grasp',target:[x,y+.34,z-.135],wristRotation:[0,0,0,1]})
      }
      moveHand(182)
    })
    await page.waitForFunction(()=>shift.d.hovering===182,null,{timeout:3500})
    await page.evaluate(()=>headset.hands.right.updatePinchValue(1))
    await page.waitForFunction(()=>shift.d.held===182,null,{timeout:3500})
    await page.evaluate(()=>moveHand(2))
    await page.waitForFunction(()=>shift.d.hovering===2,null,{timeout:3500})
    await page.evaluate(()=>headset.hands.right.updatePinchValue(0))
    await page.waitForFunction(()=>!shift.d.held,null,{timeout:3500})
    assert.deepEqual(await page.evaluate(()=>[shift.d.device,shift.d.message]),[2047,1])
  }
  await page.evaluate(()=>shift.rt.xr.end())
  await page.waitForFunction(()=>!shift.xr&&shift.sim.x.input[2]!==undefined)
  assert.equal(await page.evaluate(()=>document.getElementById('hud').dataset.xr),'false')
})
