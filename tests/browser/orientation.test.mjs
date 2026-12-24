import {describe,test} from 'node:test'
import assert from 'node:assert/strict'
import {setup} from './fixture.mjs'
import {wear} from './robot.mjs'
import {orientation} from './orientation.mjs'
import {stories} from '../../content/stories.mjs'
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
  const walk=(x,z,near)=>page.evaluate(([x,z,near])=>robot.walk(x,z,near),[x,z,near])
  for(const [x,z] of [[1.95,.9],[2.9,-1.2],[3.4,-1.9],[3.2,-2.9],[0,-2.9],[-3.2,-2.9],[-3.4,-1.6],[-2.2,.6],[0,2.6]])
    assert(await walk(x,z,.3),'Could not get to '+x+', '+z+' from '+await eyes(page))
  assert(await walk(0,.6,.3))
  // Straight through the desk is not a route.
  await page.evaluate(()=>robot.stick(0,0,-1,900))
  assert((await eyes(page))[2]>.1)
  await page.evaluate(()=>robot.stick(1,1,0,160))
  await page.evaluate(()=>robot.tap(1,'b-button'))
  await page.waitForTimeout(200)
  const home=await eyes(page)
  assert(Math.hypot(home[0],home[2]-.05)<.04,'Recenter missed the chair: '+home)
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
