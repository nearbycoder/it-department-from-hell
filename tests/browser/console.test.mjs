import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cmd,ready,setup,state} from './fixture.mjs'
import {editorSteps} from '../solver.mjs'
import {stories} from '../../content/stories.mjs'
import {problems} from '../../content/problems.mjs'

const plan=page=>page.evaluate(()=>{
  const d=shift.d
  return {...d,...Object.fromEntries(Object.entries(d).filter(([,v])=>v instanceof Uint32Array).map(([k,v])=>[k,Array.from(v)]))}
})
const choose=(p,d,step)=>cmd(p,'command '+(((d.variant>>>(step*3))+d.job+step)%3))
test('a phone without WebGL can reach every step of Incident Command and return to the ticket',async t=>{
  const {page,url}=await setup(t,{args:['--disable-webgl'],context:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}})
  await ready(page,url,'mode=friday&case=5')
  await page.evaluate(()=>{shift.sim.start(2,338,5);shift.changed()})
  assert(await page.evaluate(()=>shift.rt.metrics.flat))
  const tap=(run,scope='#window')=>page.locator(scope+' [data-run="'+run+'"]').first().tap({timeout:5500})
  await tap('@incidents','#hud-top')
  await tap('@response 3')
  const {cash}=await state(page,'cash')
  for(let step=0;step<3;step++)await tap('contain 3 0 '+step)
  await page.waitForFunction(()=>shift.panel==='ticket')
  assert.deepEqual(await state(page,'disasters cash errors'),{disasters:0,cash,errors:0})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
})
test('all 22 software repairs via the visible console and change editor',async t=>{
  const {page,url}=await setup(t)
  page.setDefaultTimeout(5500)
  await ready(page,url,'mode=endless&case=140')
  let count=0
  for(const p of problems.filter(p=>p.steps)){
    const id=stories.findIndex(s=>s.type===p.id)
    await page.setViewportSize(count%2?{width:390,height:844}:{width:1366,height:768})
    await page.evaluate(id=>{shift.start(1,true,id);shift.draw()},id)
    const d=await plan(page)
    await choose(page,d,0)
    assert.equal(await page.evaluate(()=>shift.panel),'editor',p.id)
    await cmd(page,'config '+(d.probe-1))
    assert(await page.evaluate(()=>{
      const el=document.querySelector('#app-body')
      return el.scrollWidth<=el.clientWidth+1&&document.body.scrollWidth<=innerWidth
    }),p.id+' overflows a small screen')
    await cmd(page,'process 7')
    assert.equal((await state(page,'validated')).validated,0,p.id+' skipped the plan')
    for(const [name,index,target] of editorSteps(d)){
      if(target===undefined){await cmd(page,name+' '+index);continue}
      const key=index===8?'replicas':'cap'
      let v=(await state(page,key))[key]
      while(v!==target){
        const next=v+Math.sign(target-v)
        await cmd(page,name+' '+index+' '+next)
        v=(await state(page,key))[key]
        assert.equal(v,next)
      }
    }
    assert.equal(await page.evaluate(()=>shift.panel),'terminal',p.id)
    assert.equal((await state(page,'validated')).validated,1,p.id)
    await choose(page,d,1)
    await choose(page,d,2)
    await cmd(page,'verify')
    await cmd(page,'close 0')
    assert.equal((await state(page,'stage')).stage,1,p.id)
    count++
  }
  assert(count>=22)
})
test('a typed session accepts only simulated verbs and renders input as plain text',async t=>{
  const {page,url}=await setup(t)
  await ready(page,url,'mode=endless&case=205')
  const enter=async text=>{
    await page.fill('#command',text)
    await page.press('#command','Enter')
  }
  await enter('<h1>Hello</h1>')
  assert.equal(await page.locator('#shell').count(),1)
  assert.match(await page.locator('output').innerText(),/Unknown/)
  assert.equal(await page.locator('output h1').count(),0)
  await enter('clear')
  assert.equal(await page.locator('output').innerText(),'')
  const d=await plan(page)
  await enter(String((d.variant+d.job)%3+1))
  await cmd(page,'@terminal')
  await enter('target '+d.probe)
  await enter('pick '+(d.readout.slice(0,d.cutoff).lastIndexOf(1)+1))
  await enter('validate')
  assert.equal((await state(page,'validated')).validated,1)
  await enter('run '+(((d.variant>>>3)+d.job+1)%3+1))
  await enter('run '+(((d.variant>>>6)+d.job+2)%3+1))
  await enter('check')
  assert.equal((await state(page,'verified')).verified,1)
})
