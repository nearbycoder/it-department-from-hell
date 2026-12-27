import assert from 'node:assert/strict'
import {listen,ready,setup,state} from './fixture.mjs'
import {wear} from './robot.mjs'
/** Sits down at the office desk in an emulated headset. */
export async function desk(t,query,height,mirror=0,eye=1.2){
  const {page,url}=await setup(t,{context:{viewport:{width:980,height:650}}})
  await wear(page,eye)
  await listen(page)
  await page.addInitScript(()=>localStorage.setItem('hell:trained','1'))
  await ready(page,url,query)
  await page.evaluate(async ([height,mirror])=>{
    shift.sim.send('setting',0,1)
    shift.sim.send('setting',14,1)
    shift.sim.send('setting',2,height)
    shift.sim.send('layout',mirror)
    await shift.rt.enter()
  },[height,mirror])
  await page.waitForFunction(()=>shift.xr&&shift.rt.frames>2)
  await page.waitForTimeout(1600)
  assert.equal((await state(page,'deskHeight')).deskHeight,height)
  return page
}
