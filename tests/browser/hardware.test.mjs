import test from 'node:test'
import assert from 'node:assert/strict'
import {cmd,ready,setup,settle,state,drag} from './fixture.mjs'
async function point(page,id) {
  await page.waitForFunction(n=>shift.sim.targets().has(n),id,{timeout:2500})
  const v=await page.evaluate(n=>{
    const {x,y}=shift.sim.targets(innerWidth,innerHeight).get(n)||{}
    const at=x===undefined?null:document.elementFromPoint(x,y)
    return {x,y,top:at?.id||at?.className||'outside',mess:shift.d.message}
  },id)
  assert.equal(v.top,'world','Cannot reach '+id+' at '+JSON.stringify(v))
  return [v.x,v.y]
}
async function use(page,id){
  const p=await point(page,id)
  await page.mouse.move(...p)
  await settle(page)
  const info=await state(page,'hovering message device held')
  assert.equal(info.hovering,id,'Trying to touch '+id+' at '+p+' but found '+JSON.stringify(info))
  await page.mouse.click(...p)
  await settle(page)
}
async function lift(page,from,to){
  await drag(page,await point(page,from),await point(page,to))
  await settle(page)
}
async function physical(page,url,data){
  await ready(page,url,data)
  await cmd(page,'scan','#context')
  await settle(page)
}
test('build a machine with real tray, sockets, thermal paste, four leads, panel and screws',async t=>{
  const {page,url}=await setup(t)
  await physical(page,url,'mode=pc')
  for(let i=0;i<7;i++){
    if(i===6){
      await lift(page,37,61)
      assert.equal((await state(page,'paste')).paste,1)
    }
    await lift(page,50+i,60+i)
    const v=await page.evaluate(i=>[shift.d.installed[i],shift.d.message],i)
    assert.equal(v[0],8+i,'Slot '+i+' got '+v)
  }
  await lift(page,170,71)
  assert.deepEqual(await state(page,'wires message'),{wires:0,message:113})
  for(let i=0;i<4;i++)await lift(page,170+i,70+i)
  assert.equal((await state(page,'boot')).boot,0)
  await use(page,45)
  await lift(page,35,42)
  await use(page,43)
  assert.deepEqual(await state(page,'glass latch'),{glass:1,latch:0})
  await use(page,41)
  await cmd(page,'bench','#context')
  await cmd(page,'verify','#context')
  assert.equal((await state(page,'verified')).verified,1)
})
test('power down and replace a faulty CPU, reapply paste and seat the cooler',async t=>{
  const {page,url}=await setup(t)
  await physical(page,url,'mode=endless&case=35')
  for(const n of [41,35,42,43,44,66,61])await use(page,n)
  await lift(page,51,61)
  await use(page,37)
  await use(page,61)
  await lift(page,56,66)
  assert.deepEqual(await state(page,'defect boot paste'),{defect:0,boot:0,paste:1})
})
test('follow the rack plan with four physical blades',async t=>{
  const {page,url}=await setup(t)
  await physical(page,url,'mode=server')
  const plan=await page.evaluate(()=>Array.from(shift.d.plan))
  for(let i=0;i<4;i++)await lift(page,149+plan[i],110+i)
  await use(page,114)
  assert.deepEqual(await page.evaluate(()=>Array.from(shift.d.bays)),plan)
  await cmd(page,'verify','#context')
  assert.equal((await state(page,'verified')).verified,1)
})
test('trace, drag Ethernet plugs to their sockets and secure all clips',async t=>{
  const {page,url}=await setup(t)
  await physical(page,url,'mode=cables')
  await use(page,106)
  for(let i=0;i<5;i++){
    const dst=await page.evaluate(i=>shift.d.plugs[i]===shift.d.route[i]?0:shift.d.route[i],i)
    if(dst)await lift(page,140+i,89+dst)
  }
  for(let i=0;i<5;i++)await use(page,100+i)
  const layout=await page.evaluate(()=>({got:Array.from(shift.d.plugs),want:Array.from(shift.d.route)}))
  assert.deepEqual(layout.got,layout.want)
  assert.equal((await state(page,'clips')).clips,31)
})
test('all printer failures can be operated on the physical panel',async t=>{
  const {page,url}=await setup(t)
  for(const [story,ids] of [[120,[134,130,131,130,135]],[125,[130,132,130,135]],[135,[130,131,133,130,135]],[130,[]]]){
    await physical(page,url,'mode=endless&case='+story)
    if(story===130){
      const {caller,variant}=await state(page,'caller variant')
      for(let i=0;i<3+variant%3;i++)ids.push(136+(((variant>>>(i*3))+i+caller)%3))
      ids.push(135)
    }
    for(const n of ids)await use(page,n)
    assert.equal((await state(page,'printTest')).printTest,1)
  }
})
test('laptop recovery, video cabling, keypad, UPS, USB lint and display power',async t=>{
  const {page,url}=await setup(t)
  for(const [story,ids] of [[10,[3,4,5,3]],[15,[]],[20,[181]],[25,[7,8,9]],[30,[10,11]],[0,[180]]]){
    await physical(page,url,'mode=endless&case='+story)
    if(story===15){
      const id=21+(await state(page,'keyTarget')).keyTarget
      ids.push(id,id)
    }
    for(const id of ids)await use(page,id)
    await cmd(page,'verify','#context')
    assert.equal((await state(page,'verified')).verified,1)
  }
})

test('individual keycaps type on the CRT and dispatch a fictional command',async t=>{
  const {page,url}=await setup(t)
  await ready(page,url)
  const values=await page.evaluate(async()=>{
    const {keyGlyphs}=await import('./js/keyboard.js')
    return [...'MAP↵'].map(c=>220+keyGlyphs.indexOf(c))
  })
  for(let i=21;i<=29;i++){await use(page,i);await use(page,i)}
  await use(page,220)
  for(let i=0;i<3;i++)await use(page,values[i])
  assert.equal(await page.evaluate(()=>shift.typed),'map')
  await use(page,values[3])
  assert.equal(await page.evaluate(()=>shift.panel),'topology')
  assert.equal(await page.evaluate(()=>shift.typed),'')
})
