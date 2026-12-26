import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Experience} from '../dist/host/core.js'
import * as abi from '../dist/host/abi.js'
import {Simulation, offsets, words, upgrade, Saves, today} from '../dist/js/engine.js'
import {stories} from '../content/stories.mjs'
import {lessons,hired} from '../content/lessons.mjs'
import {modes,parts} from '../content/catalog.mjs'
import {problems,job} from '../content/problems.mjs'
import {solve} from './solver.mjs'
import {reading,serviceReady,receiptAction} from '../dist/js/cases.js'
const module = new WebAssembly.Module(readFileSync('dist/department.wasm'))
const game = ()=>new Simulation(Experience.of(module))
test('live checks track every authored fault through repair and resume without spoiling an unscanned ticket',()=>{
  const s=game()
  for(let i=0;i<stories.length;i++){
    const d=s.start(1,4321,i)
    assert.equal(reading(d),'')
    s.send('scan')
    const before=reading(d)
    assert(before&&!serviceReady(d),stories[i].type)
    solve(s,{includeClose:false})
    const after=reading(d)
    assert(after&&serviceReady(d))
    assert.doesNotMatch(before+after,/undefined|NaN/)
    assert.notEqual(after,before)
    assert(s.restore(s.snapshot()))
    assert.equal(reading(d),after)
  }
  s.dispose()
})
test('standalone Blood module, no imports',()=>assert.deepEqual(WebAssembly.Module.imports(module),[]))
// Drive the shipped module with room-space poses, even on runners without a headset or WebGL.
function headset(eyes){
  const sim=game(),input=new Float32Array(abi.IN_WORDS),hz=90
  sim.start(0,7,5)
  input[abi.IN_MODE]=abi.MODE_VR
  input[abi.IN_DEVICE]=abi.DEVICE_QUEST
  input[abi.IN_REFRESH_HZ]=hz
  input[abi.IN_VIEW_COUNT]=2
  input.set([0,eyes,0,0,0,0,1],abi.IN_HEAD)
  for(let i=0;i<4;i++)input.set([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],abi.IN_VIEWS+i*16)
  let frame=0
  const step=frames=>{
    for(let i=0;i<frames;i++){
      sim.x.input.set(input)
      sim.frame(1/hz,++frame/hz)
    }
    return sim.x.input.slice(abi.IN_HEAD,abi.IN_HEAD+3)
  }
  return {sim,input,step}
}
test('the shipped office stops walking when both controller poses vanish',()=>{
  const {sim,input,step}=headset(1.2),left=abi.IN_HANDS
  input[left+abi.HAND_KIND]=abi.HAND_CONTROLLER
  for(const pose of [abi.HAND_GRIP,abi.HAND_AIM])input.set([-.23,1,-.17,0,0,0,1],left+pose)
  const move=(frames,mask,y)=>{
    input[left+abi.HAND_TRACKED]=mask
    input[left+abi.HAND_STICK_Y]=y
    return step(frames)[2]
  }
  try{
    const both=abi.TRACKED_GRIP|abi.TRACKED_AIM
    const aisle=move(142,both,1),walking=move(18,both,-1)
    assert(aisle>2&&walking<aisle&&walking>1.75)
    const stopped=move(38,0,-1)
    assert.equal(move(50,0,-1),stopped)
    const grip=move(18,abi.TRACKED_GRIP,-1)
    assert(grip<stopped-.1&&move(18,abi.TRACKED_AIM,-1)<grip-.1)
  }finally{sim.dispose()}
})
for(const travel of ['walk','teleport'])test('the fitted view survives a controller '+travel+', recenter and shift reset',()=>{
  // Low and high chairs, standing, and a standing player who lowered their view.
  for(const [eyes,stature,fitted] of [[1.07,20,1.5],[1.26,20,1.5],[1.6,20,1.6],[1.72,16,1.64]]){
    const {sim,input,step}=headset(eyes)
    try{
      sim.send('setting',12,stature)
      const walk=travel==='walk',hand=abi.IN_HANDS+(walk?0:abi.HAND_STRIDE)
      input[hand+abi.HAND_KIND]=abi.HAND_CONTROLLER
      input[hand+abi.HAND_TRACKED]=abi.TRACKED_GRIP|abi.TRACKED_AIM
      // Aim to the right and down 30 degrees, at clear carpet beside the chair.
      const c=Math.SQRT1_2*Math.cos(Math.PI/12),s=Math.SQRT1_2*Math.sin(Math.PI/12)
      for(const pose of [abi.HAND_GRIP,abi.HAND_AIM])input.set([.25,eyes-.25,.05,-s,-c,-s,c],hand+pose)
      const home=step(4),desk=sim.d.deskHeight
      assert(Math.abs(home[1]-fitted)<.001)
      input[hand+abi.HAND_STICK_Y]=walk?1:-1
      step(walk?240:40)
      input[hand+abi.HAND_STICK_Y]=0
      const away=step(30)
      if(walk)assert(away[2]>3.2&&away[2]<3.32,'Missed the back edge of the carpet at '+away[2])
      else assert(away[0]>1.5,'Did not teleport to the right of the chair')
      assert.equal(away[1],home[1],'Eye height changed at '+eyes+' m')
      assert.equal(sim.d.deskHeight,desk)
      // Real head motion still reaches the player, even while fitted.
      input[abi.IN_HEAD+1]=eyes-.08
      assert(Math.abs(step(2)[1]-fitted+.08)<.001)
      input[abi.IN_HEAD+1]=eyes
      sim.send('recenter')
      assert.deepEqual(step(3),home)
      sim.start(0,8)
      assert.deepEqual(step(3),home)
      assert.deepEqual([sim.d.deskHeight,sim.d.stature],[desk,stature])
    }finally{sim.dispose()}
  }
})
test('all authored tickets can be solved, and all have a shortcut',()=>{
  const sim=game()
  assert(stories.length>=250)
  for(const [id,s] of stories.entries()){
    for(const seed of [12345+id,71344+id,899134+id]){
      const d=sim.start(1,seed,id)
      sim.send('setting',0,0)
      assert.equal(d.job,job[s.type])
      assert.equal(d.scenario,id)
      assert(sim.restore(sim.snapshot()),'valid initial save '+id)
      sim.send('verify')
      assert.equal(d.verified,0,s.type+' already solved')
      solve(sim)
      assert(d.earned>0)
      const result=sim.snapshot()
      assert(sim.restore(result))
      assert.deepEqual(sim.snapshot(),result)
    }
    const d=sim.start(1,id+792,id)
    sim.send('shortcut')
    assert.equal(d.workarounds,1)
    assert(d.uptime<100)
    assert.equal(d.verified,0)
  }
  sim.dispose()
})
test('all shifts, including a full career, promotion and takeover',()=>{
  const sim=game()
  for(const [i,m] of modes.entries()){
    const d=sim.start(i,20261224)
    if(i===10||i===11){assert.equal(d.chill,1);assert.equal(d.backlog,0);continue}
    sim.send('setting',0,0)
    const count=m.goal||(i===0?55:17)
    for(let j=0;j<count;j++){
      solve(sim)
      assert.equal(d.done,j+1)
      assert.equal(receiptAction(d),m.goal&&d.done===m.goal?'Final report':i===0&&d.done%5===0?'End shift':'Next ticket')
      sim.send('next')
      if(d.stage===2)sim.send('next')
      if(j<count-1)assert.equal(d.stage,0,m.name)
    }
    if(m.goal)assert.equal(d.stage,3,m.name)
    if(i===0){
      assert.equal(d.rank,8)
      sim.send('buy',8);sim.send('buy',9)
      assert.equal(d.company,5)
      assert.equal(d.room,2)
    }
  }
  sim.dispose()
})
test('daily seeds, snapshots, malformed data and independent storage',()=>{
  const sim=game(), other=game()
  const storage=new Map()
  const store=new Saves({setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)})
  assert.equal(today(new Date('2026-12-25T00:01:00Z')),20261225)
  const seed=20261225
  sim.start(12,seed);other.start(12,seed)
  assert.deepEqual(sim.snapshot(),other.snapshot())
  sim.send('dialogue',1)
  sim.send('buy',10)
  assert(store.write(sim))
  assert(other.restore(store.read(12,seed)))
  assert.equal(store.read(12,seed+1),null)
  assert.deepEqual(sim.snapshot(),other.snapshot())
  assert(!sim.restore([]));assert(!sim.restore(null))
  for(const key of ['job','mode','station','stage','caller','room','company','tool','source','rank','deskHeight','trust']){
    const bad=sim.snapshot()
    bad[offsets[key]]=0xffffffff
    assert(!sim.restore(bad))
  }
  assert.deepEqual(sim.snapshot(),other.snapshot())
  sim.dispose();other.dispose()
})
test('bench enforces isolation, cooling, family and PSU headroom',()=>{
  const sim=game(), d=sim.start(10,345)
  const a=(...args)=>sim.send(...args)
  a('selectPart',9);a('slot',1);assert.equal(d.message,11)
  a('selectPart',22);a('slot',0)
  a('selectPart',9);a('slot',1);assert.equal(d.message,13)
  for(let i=1;i<6;i++){a('selectPart',i===4?5:22+i);a('slot',i)}
  a('selectPart',28);a('slot',6);assert.equal(d.message,17)
  a('paste');a('slot',6)
  assert.equal(d.boot,4)
  for(let i=0;i<4;i++)a('wire',i)
  a('power')
  assert.equal(d.boot,5);assert.equal(d.pcOn,0)
  a('slot',4);a('selectPart',26);a('slot',4)
  for(let i=0;i<4;i++)a('wire',i)
  a('power');a('bench')
  assert.equal(d.boot,0)
  assert.equal(d.points,Array.from(d.installed).reduce((n,id)=>n+parts[id].score,0))
  a('slot',2);assert.equal(d.message,4)
  a('saveBuild');a('power');a('slot',2);a('loadBuild')
  assert.deepEqual(d.installed,d.savedBuild)
  sim.dispose()
})
test('clock, containment, load shedding and stress-free settings',()=>{
  const sim=game(), d=sim.start(2,1)
  assert(d.disasters & 8)
  for(let i=0;i<34;i++)sim.frame(1)
  assert(d.chain>0 && d.disasters & 1)
  assert(d.heat>=65)
  const before=d.patience
  sim.send('coffee');assert(d.patience>before)
  sim.send('setting',0,1)
  assert.equal(d.disasters,0)
  const sec=d.seconds
  for(let i=0;i<500;i++)sim.frame(1)
  assert.equal(d.patience,100)
  assert.equal(d.stage,0)
  assert.equal(d.seconds,sec)
  sim.send('setting',0,0)
  for(let i=0;i<500;i++)sim.frame(1)
  assert.equal(d.stage,4)
  sim.dispose()
})
test('each workplace flag is meaningful and the player cannot double-spend',()=>{
  const sim=game(), d=sim.start(0,999)
  sim.send('buy',0)
  assert.equal(d.cash,70)
  sim.send('buy',0);assert.equal(d.cash,70)
  sim.send('buy',8);assert.equal(d.perks,1)
  sim.send('decorate',0);assert.equal(d.cash,55)
  assert.equal(d.decor,1)
  sim.send('decorate',0);assert.equal(d.owned,1);assert.equal(d.decor,0)
  sim.send('dialogue',1)
  const trust=d.trust
  sim.send('dialogue',1);assert.equal(d.trust,trust)
  assert.equal(d.message,89)
  sim.dispose()
})
test('ports are exclusive and every dependency goes offline when the UPS trips',()=>{
  const sim=game(),d=sim.start(1,71,0)
  assert.equal(d.network,255)
  sim.send('source',0);sim.send('port',2)
  assert.equal(new Set(d.plugs).size,5)
  assert.equal(d.network & 128,0)
  sim.send('rack')
  assert.equal(d.network,0)
  sim.send('rack');sim.send('source',0);sim.send('port',0)
  assert.equal(d.network,255)
  sim.dispose()
})

test('each caller has a preferred handoff and repeat explanations cannot farm trust',async()=>{
  const {preferences,explanation}=await import('../content/calls.mjs')
  const s=game()
  const visited=new Set()
  for(const [id,ticket] of stories.entries()){
    const d=s.start(1,452+id,id)
    assert.equal(d.style,preferences[ticket.person][0])
    visited.add(ticket.person)
    assert(explanation[ticket.type][d.style].length>10)
    s.send('dialogue',3+d.style)
    assert.equal(d.understood,0)
    solve(s,{includeClose:false})
    const bad=(d.style+1)%3
    s.send('dialogue',bad+3)
    assert.equal(d.understood,0)
    const last=d.patience
    s.send('dialogue',bad+3)
    assert.equal(d.patience,last)
    s.send('dialogue',d.style+3)
    assert.equal(d.understood,1)
    const before=d.trust
    s.send('dialogue',d.style+3)
    assert.equal(d.trust,before)
    s.send('close',0)
    assert.equal(d.calls[ticket.person],1)
    assert.equal(d.people[ticket.person],d.trust)
    assert(d.lastXp>=42)
  }
  assert.equal(visited.size,preferences.length)
  s.dispose()
})
test('the shared tool rack and movable objects survive every station and effect setting',()=>{
  const sim=game()
  try{
    for(let mode=0;mode<modes.length;mode++){
      sim.start(mode,623)
      for(let station=0;station<=5;station++)for(let comfort=0;comfort<2;comfort++){
        sim.send('station',station)
        sim.send('setting',9,comfort)
        sim.frame(.02,.15)
        const {x,offset}=sim
        const n=x.e.bxr_targets(x.h,offset,x.size.scratch)
        const anchors=new Float32Array(x.e.memory.buffer,offset,n*8)
        const ids=new Set(anchors.filter((_,i)=>i%8===0))
        for(const id of [31,32,35,36,37,38])assert.ok(ids.has(id),modes[mode].id+' station '+station+' lost object '+id)
      }
    }
  }finally{sim.dispose()}
})
test('orientation is strict, can be skipped, and never leaks into other modes',()=>{
  const sim=game(),d=sim.start(14,3)
  assert.deepEqual([d.lesson,d.station,stories[d.scenario].type],[1,0,'mouse'])
  sim.send('lesson',5);assert.equal(d.lesson,1,'Lessons cannot be jumped to')
  for(let i=2;i<=hired;i++){sim.send('lesson',i);assert.equal(d.lesson,i)}
  const graduated=sim.snapshot()
  assert(sim.restore(graduated))
  assert.deepEqual(sim.snapshot(),graduated)
  sim.send('lesson',2);assert.equal(d.lesson,hired)
  sim.start(14,3);sim.send('lesson',hired);assert.equal(d.lesson,hired)
  sim.start(0,3);sim.send('lesson',2);assert.equal(d.lesson,0)
  assert.equal(lessons.length,hired+1)
  assert(lessons.slice(1).every(l=>l[0]&&l[1]))
  sim.dispose()
})
test('body settings are bounded, follow the player and survive an old save',()=>{
  const sim=game(),d=sim.start(0,9)
  for(const [id,most,key] of [[2,30,'deskHeight'],[12,40,'stature'],[13,4,'arms'],[14,1,'posture']]){
    sim.send('setting',id,9999);assert.equal(d[key],most)
  }
  sim.start(3,4)
  assert.deepEqual([d.deskHeight,d.stature,d.arms,d.posture],[30,40,4,1])
  // A save from before any of this: everything after `lesson` and the hands was missing, and movement was off.
  const now=sim.snapshot(),newest=['pests','flames','thumps'],body=['lesson','stature','arms','posture','advice','tablet','onCall','cue','cues','mark']
  for(const missing of [newest.concat(body),newest]){
    const fresh=missing.map(k=>offsets[k]),old=now.filter((_,i)=>!fresh.includes(i))
    if(missing.length>newest.length)old[offsets.movement]=3
    const next=upgrade(old)
    assert.equal(next.length,words)
    assert(sim.restore(next))
    assert.deepEqual([d.movement,d.lesson],[0,0])
    if(missing.length>newest.length)assert.deepEqual([d.stature,d.arms,d.posture],[20,0,0])
    assert.deepEqual(Array.from(d.queue),now.slice(Object.keys(offsets).length,Object.keys(offsets).length+4))
  }
  sim.dispose()
})

test('three clean fixes earn a present, and tape earns nothing',()=>{
  const sim=game(),d=sim.start(0,77)
  sim.send('setting',0,1)
  for(let n=1;n<=3;n++){
    sim.send('shortcut');assert.equal(d.bonus,n-1,'Tape was rewarded')
    sim.send('next');if(d.stage===2)sim.send('next')
    solve(sim);if(d.stage===0)sim.send('close',0)
    assert.equal(d.stage,1)
    if(n<3)assert.equal(d.bonus,n)
    sim.send('next');if(d.stage===2)sim.send('next')
  }
  assert(d.bonus>=100)
  const owned=d.owned,gift=1<<(d.bonus-100)
  assert.equal(owned&gift,0,'They already had one')
  sim.send('unwrap')
  assert.deepEqual([d.bonus,d.owned,d.decor&gift],[0,owned|gift,gift])
  sim.send('unwrap');assert.equal(d.owned,owned|gift)
  sim.dispose()
})
test('a thump repairs a desk now and then, and only the first one can',()=>{
  const sim=game(),seen=new Set
  const mouse=stories.findIndex(s=>s.type==='mouse')
  for(let seed=1;seed<40&&seen.size<2;seed++){
    const d=sim.start(0,seed,mouse)
    sim.send('setting',0,1);sim.send('thump')
    const fixed=d.device===2047
    seen.add(fixed)
    assert.equal(d.message,fixed?164:163)
    if(fixed)continue
    for(let i=0;i<5;i++)sim.send('thump')
    assert.notEqual(d.device,2047);assert.equal(d.errors,1)
  }
  assert.equal(seen.size,2)
  sim.dispose()
})
