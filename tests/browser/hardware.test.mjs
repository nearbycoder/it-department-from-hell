import test from 'node:test'
import assert from 'node:assert/strict'
import {cmd,ready,setup,settle,state,drag,listen,times} from './fixture.mjs'
import {wear} from './robot.mjs'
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

async function desk(t,query,height,mirror=0,eye=1.2){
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
test('the desk offers the next emergency after the UPS comes back during a laptop repair',async t=>{
  const {page,url}=await setup(t)
  await ready(page,url,'case=10')
  await page.evaluate(async()=>{
    const {offsets}=await import('./js/engine.js'),s=shift.sim,slot=s.snapshot()
    for(const [key,value] of Object.entries({disasters:514,lastDisaster:9,chain:3,showHint:1,device:shift.d.device&~192})){
      slot[offsets[key]]=value
    }
    if(!s.restore(slot))throw Error('Save rejected')
    shift.changed()
  })
  await settle(page)
  await use(page,7)
  await use(page,8)
  assert.match(await page.locator('#context').innerText(),/Toner blizzard.*printer/)
  await cmd(page,'@response 1','#context')
  await cmd(page,'!field 4')
  await use(page,134)
  assert.deepEqual(await state(page,'disasters pages station'),{disasters:0,pages:0,station:4})
})
test('a seated left-handed technician can restore power during a spill, then cancel a toner storm',async t=>{
  const page=await desk(t,'case=10',8,1,1.07)
  const result=await page.evaluate(async()=>{
    const {speech}=await import('./js/pages.js'),{offsets}=await import('./js/engine.js')
    const d=shift.d,s=shift.sim,r=robot
    s.send('setting',6,1)
    const slot=s.snapshot(),steps=[]
    for(const [key,v] of Object.entries({chill:0,disasters:514,lastDisaster:9,device:d.device&~192,pages:14000,jam:1,chain:3,showHint:1})){
      slot[offsets[key]]=v
    }
    if(!s.restore(slot))throw Error('Save rejected')
    const record=async()=>{
      await r.frame()
      steps.push([d.disasters,d.advice,speech(d).task])
    }
    await record()
    const cash=d.cash
    await r.poke(0,7,()=>!!(d.device&64))
    await record()
    await r.poke(0,8,()=>!(d.disasters&512))
    await record()
    await r.poke(1,325,()=>d.station===4)
    await r.wait(()=>{try{return !!r.target(134)}catch{return false}})
    await record()
    await r.poke(0,134,()=>d.pages===0)
    const clear=[d.disasters,d.pages,d.cash-cash,d.device&192,d.stats[4]]
    s.start(2,338)
    return {steps,clear,setup:[d.layout,d.lefty,d.deskHeight]}
  })
  assert.deepEqual(result.steps.map(([n,id])=>[n,id]),[[514,7],[514,8],[2,325],[2,134]])
  for(const [i,re] of [/top UPS/,/lower button/,/PRINTER/,/red X/].entries())assert.match(result.steps[i][2],re)
  assert.deepEqual(result.clear,[0,0,0,192,2])
  assert.deepEqual(result.setup,[1,1,8])
})
test('a burning printer stays legible, with the stowed tablet idle and STOP priced for the meeting',async t=>{
  const page=await desk(t,'case=135',12)
  const result=await page.evaluate(async()=>{
    const {speech}=await import('./js/pages.js'),{offsets}=await import('./js/engine.js')
    const d=shift.d,s=shift.sim,r=robot,gl=shift.rt.gl
    const restore=cash=>{
      const slot=s.snapshot()
      for(const [key,v] of Object.entries({station:4,chill:0,comfort:1,disasters:515,lastDisaster:9,
        chain:1,disasterTime:12,meeting:2,cash,patience:80,seconds:0,pages:14000,jam:1,heat:65}))slot[offsets[key]]=v
      slot[d.incidentAge.byteOffset/4+9]=12
      if(!s.restore(slot))throw Error('Save rejected')
    }
    restore(30)
    await r.wait(()=>d.flames>0&&d.pests>0)
    await r.frame()
    const uploads=[],set=gl.setTexture
    gl.setTexture=function(id,...args){uploads.push(id);return set.call(this,id,...args)}
    const glow=()=>gl.office.mood.glowColor[0],light=glow(),heat=d.heat,start=d.elapsed,frames=shift.rt.frames
    // Count the same two clock ticks regardless of the graphics driver.
    for(let i=0;i<180&&d.elapsed<start+2;i++)await r.frame()
    const advanced=d.elapsed>=start+2&&d.heat!==heat&&shift.rt.frames>frames
    const steady=light>0&&glow()===light,hidden=uploads.slice()
    shift.run('!pause')
    await r.frame()
    const paused=[d.flames,uploads.includes(4)]
    gl.setTexture=set
    shift.run('!resume')
    await r.frame()
    const costs=[]
    for(const cash of [30,35]){
      restore(cash)
      await r.frame()
      const {task,aside}=speech(d)
      await r.poke(0,320,()=>!(d.disasters&512))
      costs.push([task,aside,d.disasters,d.cash,d.patience])
    }
    return {advanced,steady,hidden,paused,costs}
  })
  assert(result.advanced&&result.steady)
  assert(result.hidden.includes(14),'The watch did not update')
  assert.deepEqual(result.hidden.filter(id=>[3,4,10].includes(id)),[])
  assert.deepEqual(result.paused,[1,true])
  for(const [task] of result.costs)assert.match(task,/DESK/)
  assert.match(result.costs[0][1],/−3 patience/)
  assert.match(result.costs[1][1],/\$35/)
  assert.deepEqual(result.costs.map(row=>row.slice(2)),[[3,30,77],[3,0,80]])
})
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
