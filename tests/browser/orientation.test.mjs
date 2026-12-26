import {describe,test} from 'node:test'
import assert from 'node:assert/strict'
import {setup} from './fixture.mjs'
import {wear} from './robot.mjs'
import {orientation} from './orientation.mjs'
import {stories} from '../../content/stories.mjs'
import {IN_HANDS,HAND_TRACKED,HAND_STICK_Y,HAND_KIND,IN_HEAD} from '../../vendor/blood-xr/host/abi.js'
async function clockIn(t,{height=1.2,query='',fresh=true}={}){
  const {page,url}=await setup(t,{context:{viewport:{width:980,height:650}}})
  await wear(page,height)
  if(!fresh)await page.addInitScript(()=>localStorage.setItem('hell:trained','1'))
  await page.goto(url+'play.html?inspect&'+query,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.shift&&document.querySelector('#boot').hidden)
  await page.evaluate(()=>shift.rt.enter())
  await page.waitForFunction(()=>shift.xr&&shift.rt.frames>2)
  return page
}
const eyes=page=>page.evaluate(()=>Array.from(shift.sim.x.input.slice(8,11)))

// Each one has a browser of its own, so they need not wait for each other.
describe('In a headset',{concurrency:4},()=>{
test('A new hire is trained by hand from the first poke to the first real shift',async t=>{
  const page=await clockIn(t)
  assert.deepEqual(await page.evaluate(()=>[shift.d.mode,shift.d.lesson,shift.d.tablet]),[14,1,0])
  await orientation(page)
  await page.waitForFunction(()=>shift.d.mode===0,null,{timeout:9000})
  assert.equal(await page.evaluate(()=>localStorage.getItem('hell:trained')),'1')
})

test('The desk fits whoever wears the headset, and the controller changes it by hand',async t=>{
  const page=await clockIn(t,{height:1.72,fresh:false})
  // Standing: a real eye height, and a desk half a metre below it, as far as the frame goes.
  assert(Math.abs((await eyes(page))[1]-1.72)<.02)
  assert.equal(await page.evaluate(()=>shift.d.deskHeight),30)
  const hold=(id,test)=>page.evaluate(([id,test])=>robot.poke(1,id,new Function('return '+test)),[id,test])
  assert(await hold(351,'shift.d.deskHeight<=26'),'The desk did not go down while the button was held')
  assert.equal(await page.evaluate(()=>shift.d.posture),1)
  const before=(await eyes(page))[1]
  assert(await hold(352,'shift.d.stature>=22'))
  await page.waitForTimeout(150)
  const raised=await page.evaluate(()=>shift.d.stature)
  assert(Math.abs((await eyes(page))[1]-before-(raised-20)*.02)<.012)
  assert(await hold(354,'shift.d.arms>=1'))
  assert(await hold(356,'shift.d.posture===0'))
  assert.equal(await page.evaluate(()=>shift.d.deskHeight),30)
  await page.evaluate(()=>shift.rt.xr.end())
  await page.waitForFunction(()=>!shift.xr&&shift.d.deskHeight===10)
})

test('Longer arms reach further, and only when stretched',async t=>{
  const page=await clockIn(t,{fresh:false})
  // The probe is far to the right. Someone who can only move a hand 40 cm still gets it.
  const grab=arms=>page.evaluate(async arms=>{
    shift.sim.send('setting',13,arms)
    const c=headset.controllers.right,r=robot.rig(),t=robot.target(36),chest=[headset.position.x,headset.position.y-.22,headset.position.z]
    const away=t.map((n,i)=>n-r.at[i]-chest[i]),far=Math.hypot(...away)
    const near=away.map(n=>n*Math.min(1,.44/far))
    // The controller is held behind the glove's pinch point, so put the pinch there.
    for(let k=0;k<30;k++){
      const p=robot.palm(1).pinch,want=chest.map((n,i)=>n+near[i]+r.at[i])
      c.position.set(c.position.x+want[0]-p[0],c.position.y+want[1]-p[1],c.position.z+want[2]-p[2])
      await robot.frame()
    }
    const close=shift.d.hovering
    return {far,close}
  },arms)
  const plain=await grab(0),long=await grab(4)
  assert(plain.far>.5,'The probe is too close for this to mean anything: '+plain.far)
  assert.notEqual(plain.close,36,'It was within reach all along')
  assert.equal(long.close,36,'Longer arms made no difference')
})

test('The whole office can be walked, and nothing in it can be walked through',async t=>{
  const page=await clockIn(t,{fresh:false})
  const fitted=(await eyes(page))[1]
  assert(Math.abs(fitted-1.5)<.001)
  const walk=(x,z,near)=>page.evaluate(([x,z,near])=>robot.walk(x,z,near),[x,z,near])
  for(const [x,z] of [[1.95,.9],[2.9,-1.2],[3.4,-1.9],[3.2,-2.9],[0,-2.9],[-3.2,-2.9],[-3.4,-1.6],[-2.2,.6],[0,2.6]]){
    assert(await walk(x,z,.3),'Could not get to '+x+', '+z+' from '+await eyes(page))
    assert.equal((await eyes(page))[1],fitted,'Walking changed the seated fit')
  }
  assert(await walk(0,.6,.3))
  // Straight through the desk is not a route.
  await page.evaluate(()=>robot.stick(0,0,-1,900))
  assert((await eyes(page))[2]>.1)
  await page.evaluate(()=>robot.stick(1,1,0,160))
  await page.evaluate(()=>robot.tap(1,'b-button'))
  await page.waitForTimeout(200)
  const home=await eyes(page)
  assert(Math.hypot(home[0],home[2]-.05)<.04,'Recenter missed the chair: '+home)
  assert.equal(home[1],fitted)
})

test('a connected controller without poses cannot walk, re-grab or finish a repair',async t=>{
  const page=await clockIn(t,{fresh:false,query:'case=5'})
  const result=await page.evaluate(async([head,kind,tracked,stick])=>{
    const s=shift.sim,d=s.d,r=robot,c=headset.controllers.left,source=c.inputSource
    const getPose=XRFrame.prototype.getPose
    let lost=0
    // Leave the gamepad, input source and other hand alone. Only the named poses vanish.
    XRFrame.prototype.getPose=function(space,...args){
      if((lost&1)&&space===source.gripSpace||(lost&2)&&space===source.targetRaySpace)return null
      return getPose.call(this,space,...args)
    }
    const wait=ms=>r.wait(()=>false,ms)
    const z=()=>s.x.input[head+2],mask=()=>s.x.input[tracked]
    const trigger=value=>c.updateButtonValue('trigger',value)
    try{
      s.send('setting',0,1)
      s.send('setting',8,0)
      // Back into the aisle so the desk cannot stop a runaway stick for us.
      c.updateAxes('thumbstick',0,1)
      if(!await r.wait(()=>z()>2.4,6000))throw Error('Could not reach the aisle')
      c.updateAxes('thumbstick',0,-1)
      await wait(230)
      lost=3
      await wait(440)
      const input=[s.x.input[kind],mask(),s.x.input[stick]],start=z()
      await wait(550)
      const stopped=z(),partial=[]
      for(const missing of [2,1]){
        lost=missing
        const before=z()
        await wait(220)
        partial.push([mask(),before-z()])
      }
      lost=0
      c.updateAxes('thumbstick',0,0)
      await wait(300)
      await r.tap(1,'b-button')
      await wait(360)
      s.send('setting',13,4)
      const v=c.position
      for(let k=0;k<16;k++){
        const p=r.palm(0).pinch,q=r.target(36)
        v.set(v.x+.38*(q[0]-p[0]),v.y+.38*(q[1]-p[1]),v.z+.38*(q[2]-p[2]))
        await r.frame()
      }
      // Reach the probe again with just one pose. The stale pose is back at the chest.
      const probe=[v.x,v.y,v.z],targets=[]
      for(const missing of [1,2]){
        lost=0;v.set(.03,.99,-.02);await r.frame()
        lost=missing;v.set(...probe);await wait(220)
        targets.push([mask(),d.hovering])
      }
      lost=0;await r.frame()
      const holds=[d.hovering]
      lost=3;await r.frame();trigger(1);await r.frame();holds.push(d.held)
      lost=0;await r.frame();holds.push(d.held)
      trigger(0);await r.frame();trigger(1);await r.frame();holds.push(d.held)
      lost=3;await r.frame();holds.push(d.held)
      lost=0;await r.frame();holds.push(d.held)
      lost=3;await wait(850);holds.push(d.held)
      lost=0;await r.frame();holds.push(d.held)
      trigger(0);s.send('setting',13,0);await r.frame()
      // In the release zone but outside the automatic snap. A timeout must not insert it.
      if(!await r.grab(0,182))throw Error('Could not pick up the receiver after tracking returned')
      const [x,y,front]=r.target(2)
      await r.carry(0,[x,y,front+.05],{pause:60})
      const socket=r.target(2),port=[d.held,d.device,Math.hypot(...r.target(182).map((n,j)=>n-socket[j]))]
      lost=3;await wait(850)
      return {input,start,stopped,partial,targets,holds,port,after:[d.held,d.device]}
    }finally{
      XRFrame.prototype.getPose=getPose
      c.updateAxes('thumbstick',0,0)
      trigger(0)
    }
  },[IN_HEAD,IN_HANDS+HAND_KIND,IN_HANDS+HAND_TRACKED,IN_HANDS+HAND_STICK_Y])
  assert.deepEqual(result.input,[1,0,-1])
  assert(result.start>1.5&&Math.abs(result.start-result.stopped)<.001)
  assert.deepEqual(result.partial.map(([mask,metres])=>[mask,metres>.08]),[[1,true],[2,true]])
  assert.deepEqual(result.targets,[[2,36],[1,36]])
  assert.deepEqual(result.holds,[36,0,0,36,36,36,0,0])
  assert.deepEqual(result.port.slice(0,2),[182,2045])
  assert(result.port[2]>.028&&result.port[2]<.066)
  assert.deepEqual(result.after,[0,2045])
})

// One repair for each machine. The hand only ever touches what the coach points at.
for(const type of ['spill','leads','switch','heat','ghost','permission'])test('Following the coach closes a ticket by hand • '+type,async t=>{
  const page=await clockIn(t,{fresh:false})
  await page.waitForTimeout(1200)
  const result=await page.evaluate(async pick=>{
    shift.sim.start(0,7,pick);shift.sim.send('setting',0,1)
    await robot.wait(()=>false,900)
    return robot.work(75000)
  },stories.findIndex(s=>s.type===type))
  assert(result.done,'Got stuck on '+type+': '+result.log)
  assert.equal(await page.evaluate(()=>shift.d.tablet),0,'It took the tablet')
})
})
