import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Experience} from '../dist/host/core.js'
import {Simulation} from '../dist/js/engine.js'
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
