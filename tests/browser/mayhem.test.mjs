import {describe,test} from 'node:test'
import assert from 'node:assert/strict'
import {setup} from './fixture.mjs'
import {wear} from './robot.mjs'
import {stories} from '../../content/stories.mjs'
import {disasters} from '../../content/people.mjs'
// Trouble that is dealt with by hand: nothing here touches the red button, the tablet or the budget.
const id=name=>disasters.findIndex(d=>d.id===name)
async function clockIn(t){
  const {page,url}=await setup(t,{context:{viewport:{width:980,height:620}}})
  page.setDefaultTimeout(18000)
  await wear(page)
  await page.addInitScript(()=>localStorage.setItem('hell:trained','1'))
  await page.goto(url+'play.html?inspect&embed=0',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.shift&&document.querySelector('#boot').hidden)
  await page.evaluate(()=>shift.rt.enter())
  await page.waitForFunction(()=>shift.xr&&shift.rt.frames>2)
  await page.evaluate(pick=>{
    shift.sim.start(0,7,pick)
    // Loads the shift again with something changed, the way a save would.
    window.resume=changes=>{
      const keys=Object.keys(shift.d),data=shift.sim.snapshot()
      for(const [k,value] of Object.entries(changes)){
        if(typeof value==='number'){data[keys.indexOf(k)]=value;continue}
        let at=keys.findIndex(k=>typeof shift.d[k]!=='number')
        for(const other of keys.slice(at)){if(other===k)break;at+=shift.d[other].length}
        value.forEach((n,i)=>data[at+i]=n)
      }
      return shift.sim.restore(data)
    }
  },stories.findIndex(s=>s.type==='mouse'))
  await page.waitForTimeout(900)
  return page
}
const strike=(page,n)=>page.evaluate(n=>resume({disasters:1<<n,lastDisaster:n,chill:0,patience:80,incidentAge:Array(15).fill(0)}),n)
describe('Trouble, by hand',{concurrency:3},()=>{
test('A fire is put out with the extinguisher, for free',async t=>{
  const page=await clockIn(t)
  assert(await strike(page,id('heatwave')))
  await page.waitForFunction(()=>shift.d.flames>0)
  const cash=await page.evaluate(()=>shift.d.cash)
  assert(await page.evaluate(()=>robot.grab(0,361)),'Could not pick up the extinguisher')
  // Hold it at chest height, wave it over the machine, with the trigger pulled.
  const out=await page.evaluate(async()=>{
    const end=performance.now()+15000,p=headset.controllers.left
    for(let k=0;shift.d.disasters&&performance.now()<end;k++){
      const at=[-.10+.10*Math.sin(k/9),1.16+.05*Math.sin(k/5),-.02],now=robot.palm(0).pinch
      p.position.set(p.position.x+(at[0]-now[0])*.3,p.position.y+(at[1]-now[1])*.3,p.position.z+(at[2]-now[2])*.3)
      await robot.frame()
    }
    return [shift.d.disasters,shift.d.flames,shift.d.stats[4],shift.d.message]
  })
  assert.deepEqual(out,[0,0,1,152])
  assert(await page.evaluate(()=>shift.d.cash)>=cash,'It was billed')
})
for(const name of ['blizzard','reply'])test('A swarm is swatted out of the air • '+name,async t=>{
  const page=await clockIn(t)
  assert(await strike(page,id(name)))
  await page.waitForFunction(()=>shift.d.pests>0)
  const out=await page.evaluate(async()=>{
    const end=performance.now()+24000,h=Array.from(shift.sim.x.input.slice(8,11)),c=[headset.controllers.left,headset.controllers.right]
    const most=shift.d.pests
    shift.run('!pause')
    for(let k=0;shift.d.disasters&&performance.now()<end;k++){
      if(k===15){
        if(shift.d.pests!==most)throw Error('Paused hands swatted the swarm')
        shift.run('!resume')
      }
      for(const i of [0,1]){
        const s=i?1:-1,a=k/7+i*1.3,at=[h[0]+s*(.27+.24*Math.sin(a)),h[1]-.10+.17*Math.sin(k/19+i),h[2]-.44-.12*Math.cos(k/23)],now=robot.palm(i).tip
        c[i].position.set(c[i].position.x+(at[0]-now[0])*.5,c[i].position.y+(at[1]-now[1])*.5,c[i].position.z+(at[2]-now[2])*.5)
      }
      await robot.frame()
    }
    return [shift.d.disasters,shift.d.pests,shift.d.stats[4],most>5,shift.d.message]
  })
  assert.deepEqual(out,[0,0,1,true,152])
})
test('A satisfied customer sends a present, and it opens',async t=>{
  const page=await clockIn(t)
  await page.evaluate(()=>shift.sim.send('setting',0,1))
  assert(await page.evaluate(()=>resume({bonus:101,owned:0,decor:0})))
  await page.waitForTimeout(1600)
  assert(await page.evaluate(()=>robot.poke(1,362,()=>shift.d.bonus===0)),'The parcel did not open')
  assert.deepEqual(await page.evaluate(()=>[shift.d.owned,shift.d.decor]),[2,2])
})
test('Hitting the machine is a repair method, once',async t=>{
  const page=await clockIn(t)
  await page.evaluate(()=>shift.sim.send('setting',0,1))
  const hit=()=>page.evaluate(async()=>{
    const c=headset.controllers.right,before=shift.d.thumps
    const go=async(to,speed)=>{for(let k=0;k<90;k++){const p=robot.palm(1).pinch,d=to.map((n,i)=>n-p[i]),n=Math.hypot(...d);if(n<.02)return;const s=Math.min(1,speed/n);c.position.set(c.position.x+d[0]*s,c.position.y+d[1]*s,c.position.z+d[2]*s);await robot.frame()}}
    await go([.10,1.42,-.12],.08)
    c.updateButtonValue('squeeze',1);await robot.frame()
    await go([.10,1.06,-.46],.085)
    c.updateButtonValue('squeeze',0)
    await robot.wait(()=>shift.d.thumps>before,600)
    return shift.d.thumps
  })
  await page.evaluate(()=>resume({variant:3}))
  assert.equal(await page.evaluate(()=>shift.d.device&2),0)
  assert.equal(await hit(),1)
  assert.deepEqual(await page.evaluate(()=>[shift.d.device,shift.d.message]),[2047,164])
  await page.waitForTimeout(700)
  assert.equal(await hit(),2)
  assert.equal(await page.evaluate(()=>shift.d.message),163)
})
test('Things thrown at a colleague come back, with an opinion',async t=>{
  const page=await clockIn(t)
  await page.evaluate(()=>shift.sim.send('setting',0,1))
  await page.waitForTimeout(1800)
  const seen=await page.evaluate(async()=>{
    for(let tries=0;tries<5;tries++){
      if(!await robot.grab(0,361))continue
      const c=headset.controllers.left
      await robot.carry(0,[-.45,1.35,-.05],{pause:60})
      const goal=[-.82,1.66,-1.36],from=robot.target(361),d=goal.map((n,i)=>n-from[i]),far=Math.hypot(...d),s=.075
      for(let k=0;k<7;k++){c.position.set(c.position.x+d[0]/far*s,c.position.y+d[1]/far*s+.012,c.position.z+d[2]/far*s);await robot.frame()}
      c.updateButtonValue('trigger',0)
      if(await robot.wait(()=>shift.d.message===160,1300))return true
      await robot.wait(()=>false,900)
    }
    return false
  })
  assert(seen,'Nobody minded')
})
})
