// The whole first day, by hand. Used by the test and by anyone who wants to photograph it.
import assert from 'node:assert/strict'
export async function orientation(page,seen=async()=>{}){
  const run=(name,...args)=>page.evaluate(([name,args])=>robot[name](...args),[name,args])
  const lesson=()=>page.evaluate(()=>shift.d.lesson)
  const step=async(n,name,work)=>{
    await page.waitForFunction(n=>shift.d.lesson===n,n,{timeout:9000}).catch(async()=>assert.fail('Expected lesson '+n+' '+name+', still at '+await lesson()))
    await page.waitForTimeout(350)
    await seen(String(n).padStart(2,'0')+'-'+name)
    await work()
  }
  const next=n=>page.waitForFunction(n=>shift.d.lesson>n,n,{timeout:8000}).catch(()=>assert.fail('Lesson '+n+' did not finish'))
  const poke=(n,id)=>page.evaluate(([n,id])=>robot.poke(1,id,()=>shift.d.lesson>n),[n,id]).then(()=>next(n))
  const deliver=async(n,hand,id,to,options={})=>{
    assert(await run('grab',hand,id),'Could not pick up '+id+' in lesson '+n)
    await page.evaluate(([hand,to,n,options])=>robot.carry(hand,to,{...options,done:()=>shift.d.lesson>n||shift.d.held===0}),[hand,to,n,options])
    if(await page.evaluate(()=>shift.d.held))await run('drop',hand)
    await page.evaluate(hand=>robot.drop(hand),hand)
    await next(n)
  }
  await step(1,'bill',()=>poke(1,326))
  await step(2,'fit',()=>poke(2,356))
  await step(3,'phone',async()=>{
    assert(await run('grab',1,315),'Could not pick up the handset')
    const ear=await page.evaluate(()=>{const h=Array.from(shift.sim.x.input.slice(8,11));return [h[0]+.12,h[1]-.04,h[2]-.03]})
    await page.evaluate(m=>robot.carry(1,m,{done:()=>shift.d.lesson>3}),ear);await next(3)
  })
  await step(4,'hangup',async()=>{await page.evaluate(()=>robot.carry(1,316,{done:()=>shift.d.lesson>4}));await run('drop',1);await next(4)})
  await step(5,'ticket',async()=>{await run('grab',0,310);await next(5);await run('drop',0)})
  await step(6,'probe',async()=>{assert(await run('grab',1,36),'No probe');await page.evaluate(()=>robot.carry(1,9,{tool:.128,done:()=>shift.d.lesson>6}));await next(6);await run('drop',1)})
  await step(7,'receiver',()=>deliver(7,1,182,2))
  await step(8,'stamp',()=>deliver(8,0,312,310,{offset:[0,.02,0]}))
  await step(9,'tube',()=>deliver(9,0,310,311))
  // The first ticket is fixed, stamped and paid for before anything else is taught.
  assert(await page.evaluate(()=>shift.d.earned>0&&shift.d.done===1),'Nobody was paid')
  await step(10,'receipt',async()=>{await page.waitForTimeout(1500);await deliver(10,0,310,311)})
  await step(11,'coffee',async()=>{
    assert(await run('grab',1,31),'Could not pick up the mug')
    const mouth=await page.evaluate(()=>{const h=Array.from(shift.sim.x.input.slice(8,11));return [h[0]+.02,h[1]-.17,h[2]-.13]})
    await page.evaluate(m=>robot.carry(1,m,{done:()=>shift.d.lesson>11}),mouth)
    await next(11);await run('drop',1)
  })
  await step(12,'walk',async()=>{assert(await run('walk',1.95,.95),'Could not walk to the ring');await next(12)})
  await step(13,'return',async()=>{await run('tap',1,'b-button');await next(13)})
  await step(14,'hoist',()=>page.evaluate(()=>robot.poke(0,322,()=>shift.d.lesson>14)).then(()=>next(14)))
  await step(15,'power-off',async()=>{await page.waitForTimeout(1500);await poke(15,41)})
  const screws=(n,first)=>async()=>{
    assert(await run('grab',1,35),'No screwdriver')
    for(const id of [42,43])await page.evaluate(([id,want])=>robot.carry(1,id,{tool:.136,done:()=>((shift.d.latch>>(id-42))&1)===want}),[id,first])
    await next(n);await run('drop',1)
  }
  await step(16,'unscrew',screws(16,1))
  await step(17,'glass',async()=>{assert(await run('grab',1,44),'No glass');const p=await page.evaluate(()=>{const t=robot.target(44);return [t[0]+.05,t[1]+.04,t[2]+.2]});await page.evaluate(p=>robot.carry(1,p),p);await run('drop',1);await next(17)})
  await step(18,'pull',async()=>{assert(await run('grab',1,62),'No memory');const p=await page.evaluate(()=>{const t=robot.target(62);return [t[0]+.1,t[1]+.08,t[2]+.2]});await page.evaluate(p=>robot.carry(1,p),p);await run('drop',1);await next(18)})
  await step(19,'seat',()=>deliver(19,1,52,62))
  await step(20,'cover',()=>deliver(20,1,45,60))
  await step(21,'tighten',screws(21,0))
  await step(22,'power',()=>poke(22,41))
  await step(23,'fire',async()=>{
    assert(await page.evaluate(()=>robot.wait(()=>shift.d.flames>0,2000)),'Nothing caught fire')
    assert(await run('grab',0,361),'No extinguisher')
    await page.evaluate(()=>robot.carry(0,[-.12,1.10,-.02],{done:()=>shift.d.lesson>23}))
    await next(23);await run('drop',0)
  })
  await step(24,'wrap',async()=>{
    assert(await run('grab',0,312),'No stamp')
    await page.evaluate(()=>robot.carry(0,310,{offset:[0,.02,0],done:()=>shift.d.verified===1}));await run('drop',0)
    assert.equal(await page.evaluate(()=>shift.d.verified),1);await page.waitForTimeout(700)
    await deliver(24,0,310,311)
  })
  await step(25,'tablet',async()=>{await run('tap',1,'a-button');await next(25)})
  await step(26,'punch',async()=>{await run('tap',1,'a-button');await deliver(26,1,345,346)})
  await step(27,'hired',async()=>{})
}
