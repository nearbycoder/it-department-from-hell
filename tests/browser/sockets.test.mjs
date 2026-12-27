import test from 'node:test'
import assert from 'node:assert/strict'
import {times} from './fixture.mjs'
import {desk} from './desk.mjs'
test('a mirrored high desk keeps a clip through a fumbled grab and accepts the plug at the visible socket',async t=>{
  const page=await desk(t,'mode=cables',30,1)
  await page.keyboard.press('Shift')
  await page.evaluate(()=>shift.sound.ready)
  const result=await page.evaluate(async()=>{
    const d=shift.d,r=robot
    shift.sim.send('scan')
    shift.sim.send('clip',0)
    await r.frame()
    const log=[],record=()=>log.push([d.held,d.source,d.clips,d.stats[1],...d.plugs])
    record()
    await r.grab(0,140)
    await r.drop(0)
    record()
    await r.grab(0,140)
    const [x,y,z]=r.target(140)
    await r.carry(0,[x,y+.09,z+.18],{pause:40})
    await r.drop(0)
    await r.wait(()=>false,1700)
    record()
    const want=d.route[0],other=d.plugs.indexOf(want),socket=r.target(140+other)
    await r.grab(0,140)
    await r.frame()
    const guide=d.advice
    await r.carry(0,socket,{done:()=>!d.held})
    const seated=!d.held
    await r.drop(0)
    record()
    return {log,want,guide,seated}
  })
  const [before,returned,missed,patched]=result.log
  assert.deepEqual(returned,before)
  assert.deepEqual(missed,before)
  assert.equal(result.guide,89+result.want)
  assert(result.seated,'Pushing the plug to the visible end should click it in')
  assert.deepEqual(patched.slice(0,5),[0,0,0,1,result.want])
  assert.equal(await times(page,'rj45'),1)
  assert.equal(await times(page,'snap'),0)
})
test('the near bench guides a part in hand and rejects the CPU lead until the CPU is in',async t=>{
  const page=await desk(t,'mode=pc',24)
  const log=await page.evaluate(async()=>{
    const d=shift.d,log=[]
    shift.sim.send('setting',5,2)
    await robot.frame()
    for(const [part,socket] of [[50,60],[54,64],[171,71],[51,61],[171,71]]){
      if(!await robot.grab(0,part))throw Error('Could not pick up '+part)
      await robot.frame()
      const advice=d.advice
      // Silence the ringer before checking the sound of each insertion.
      if(part===50)shift.sim.send('scan')
      await robot.carry(0,socket,{done:()=>!d.held})
      await robot.drop(0)
      log.push([part,advice,d.wires,d.message,d.cue])
    }
    return log
  })
  assert.deepEqual(log,[
    [50,60,0,9,16],[54,64,0,9,16],[171,51,0,127,5],[51,61,0,9,16],[171,71,2,20,16]
  ])
})
