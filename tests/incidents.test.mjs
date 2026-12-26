import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Experience} from '../dist/host/core.js'
import {Simulation,offsets} from '../dist/js/engine.js'
import {disasters} from '../content/people.mjs'
import {responses,orderFor} from '../content/responses.mjs'
import {solve} from './solver.mjs'

const module=new WebAssembly.Module(readFileSync('dist/department.wasm'))
const game=()=>new Simulation(Experience.of(module))
function dailySeeds(s){
  const seeds=new Map()
  for(let i=1;i<512&&seeds.size<disasters.length;i++){
    const d=s.start(12,i)
    if(!seeds.has(d.lastDisaster))seeds.set(d.lastDisaster,i)
  }
  assert.equal(seeds.size,disasters.length)
  return seeds
}
test('all daily incident procedures enforce ordering and offer a paid alternative',()=>{
  const s=game()
  for(const [id,seed] of dailySeeds(s)){
    const d=s.start(12,seed)
    const initial=s.snapshot()
    assert.equal(d.disasters,1<<id)
    assert.deepEqual(orderFor(d,id).slice().sort(),[0,1,2])
    s.send('contain',id,0,2)
    assert.equal(d.response[id],0)
    assert.equal(d.disasterTime,5)
    assert.equal(d.errors,1)
    s.send('contain',id,0,0)
    assert(s.restore(s.snapshot()))
    assert.equal(d.response[id],1)
    s.send('contain',id,0,1)
    s.send('contain',id,0,2)
    assert.equal(d.disasters,0)
    assert.equal(d.stats[4],1)
    solve(s)
    assert(s.restore(initial))
    const cash=d.cash
    s.send('contain',id,1)
    assert.equal(d.cash,cash-25)
    assert.equal(d.disasters,0)
    s.send('contain',id,1)
    assert.equal(d.cash,cash-25)
    solve(s)
  }
  s.dispose()
})
test('physical interventions fix real simulated dependencies and leave the active case solvable',()=>{
  const s=game()
  const operations={
    heatwave:[['station',3],['blower']],
    blizzard:[['station',4],['cancel']],
    invoice:[['cap',3]],
    out:[['station',0],['device',6],['device',7]],
    espresso:[['break']],
    intern:[['station',2],['switch']],
    revenant:[['station',4],['hatch'],['toner'],['hatch']]
  }
  for(const [id,seed] of dailySeeds(s)){
    const d=s.start(12,seed),event=disasters[id]
    const actions=operations[event.id]
    assert.equal(Boolean(actions),responses[event.id].length>4,event.id)
    if(!actions)continue
    const cash=d.cash
    for(const op of actions)s.send(...op)
    assert.equal(d.disasters,0,event.id)
    assert.equal(d.cash,cash)
    solve(s)
  }
  s.dispose()
})
test('leaving a Friday incident cascades through the hot aisle into a blackout',()=>{
  const s=game(),d=s.start(2,338)
  let n=0
  while(n++<65)s.frame(1)
  assert(d.disasters&8)
  assert(d.disasters&1)
  assert(d.disasters&512)
  assert.equal(d.network,0)
  s.send('station',0);s.send('device',6);s.send('device',7)
  assert.equal(d.disasters&512,0)
  assert(d.network&1)
  s.send('station',3);s.send('blower')
  assert(d.disasters&8)
  assert.equal(d.disasters&1,0)
  for(let i=0;i<15;i++)if(d.disasters&(1<<i))s.send('contain',i,1)
  assert.equal(d.disasters,0)
  s.dispose()
})
test('interrupted repairs retain physical evidence and response progress across defer, reload and stress-free play',()=>{
  const s=game(),d=s.start(2,338)
  for(let i=0;i<65;i++)s.frame(1)
  assert.equal(d.disasters,8|1|512|8192)
  s.send('contain',3,0,0)
  s.send('device',6)
  s.send('hatch')
  const clock=Array.from(d.incidentAge),cash=d.cash
  s.send('defer',0)
  assert(s.restore(s.snapshot()))
  assert.deepEqual([d.device&192,d.ink,d.hatch,d.pages,d.jam,d.fan,d.network],[64,0,1,14000,1,0,0])
  assert.deepEqual(Array.from(d.incidentAge),clock)
  assert.deepEqual([d.response[3],d.stats[4],d.cash],[1,0,cash])
  s.send('device',7)
  s.send('toner')
  assert.deepEqual([d.disasters,d.device&192,d.ink,d.stats[4],d.cash],[8|1,192,1,2,cash])
  s.send('setting',0,1)
  assert(s.restore(s.snapshot()))
  s.frame(1)
  assert.deepEqual([d.chill,d.disasters,d.stats[4],d.seconds,d.uptime],[1,0,2,65,100])
  solve(s)
  s.send('next')
  assert.deepEqual([d.stage,d.serial,d.done,d.chill],[0,3,1,1])
  s.dispose()
})
test('a late alarm or escalation invalidates a reply, including previously stamped saves',()=>{
  const s=game(),d=s.start(2,338)
  solve(s,{includeClose:false})
  for(let i=0;i<48;i++)s.frame(1)
  assert.equal(d.disasters,8192)
  assert.equal(d.verified,0)
  const stale=s.snapshot()
  stale[offsets.verified]=1
  stale[offsets.ink]=1
  assert(s.restore(stale))
  assert.deepEqual([d.verified,d.ink],[0,0])
  s.send('dialogue',3+d.style)
  s.send('close')
  assert.deepEqual([d.understood,d.done,d.stage,d.message],[0,0,0,136])
  s.send('contain',13,1)
  s.send('verify')
  s.send('close')
  assert.equal(d.done,1)
  s.start(0,7,8)
  assert.equal(d.caller%2,0)
  solve(s,{includeClose:false})
  s.send('dialogue',2)
  s.send('close')
  assert.deepEqual([d.stage,d.verified,d.complication,d.message],[0,0,3,74])
  s.send('approve')
  s.send('verify')
  s.send('close')
  assert.equal(d.done,1)
  s.dispose()
})
test('a Friday break crosses the deadline immediately, even after orientation or load',()=>{
  const s=game()
  s.start(14,7)
  const d=s.start(2,7,5)
  assert.equal(d.chill,0)
  solve(s,{includeClose:false})
  const slot=s.snapshot()
  slot[offsets.seconds]=461
  assert(s.restore(slot))
  s.send('break')
  assert.deepEqual([d.stage,d.seconds],[4,480])
  for(const end of [s.snapshot(),slot]){
    end[offsets.seconds]=480
    assert(s.restore(end))
    s.send('close')
    assert.deepEqual([d.stage,d.done],[4,0])
  }
  s.dispose()
})
test('a lucky thump cannot leave the UPS or printer healthy while its incident is still active',()=>{
  const s=game()
  for(const [seed,id,alarm] of [[24,5,512],[3,120,8192]]){
    const d=s.start(12,seed,id)
    assert.equal(d.variant%3,0)
    assert.equal(d.disasters,alarm)
    s.send('thump')
    assert.equal(d.message,136)
    assert.equal(id===5?d.device&192:d.ink,0)
    s.send('contain',d.lastDisaster,1)
    s.send('thump')
    s.send('verify')
    assert.equal(d.verified,1)
  }
  s.dispose()
})
