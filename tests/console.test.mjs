import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Experience} from '../dist/host/core.js'
import {Simulation} from '../dist/js/engine.js'
import {problems} from '../content/problems.mjs'
import {jobConsole} from '../content/consoles.mjs'
import {stories} from '../content/stories.mjs'
import {editorSteps} from './solver.mjs'

const module=new WebAssembly.Module(readFileSync('dist/department.wasm'))
const game=()=>new Simulation(Experience.of(module))
const select=(d,n)=>((d.variant>>>(3*n))+n+d.job)%3
function begin(s,id,seed){
  const d=s.start(1,seed,stories.findIndex(t=>t.type===id))
  s.send('command',select(d,0))
  s.send('config',d.probe-1)
  assert.equal(d.step,1)
  return d
}

test('each editor blocks empty plans, restores mid-task and accepts solutions across 32 seeds',()=>{
  const s=game(),r=game()
  for(const {id} of problems.filter(p=>p.steps)){
    const component=jobConsole(id)
    assert.notEqual(component.kind,'none')
    for(let i=1;i<=32;i++){
      const d=begin(s,id,7331*i+1777)
      const moves=editorSteps(d)
      s.send('command',select(d,1))
      assert.equal(d.step,1)
      s.send('process',7)
      assert.equal(d.validated,0)
      const split=Math.floor(moves.length/2)
      for(const change of moves.slice(0,split))s.send(...change)
      assert(r.restore(s.snapshot()))
      for(const change of moves.slice(split)){s.send(...change);r.send(...change)}
      assert.equal(d.validated,1,id+' seed '+i)
      assert.deepEqual(r.snapshot(),s.snapshot())
      s.send('command',select(d,1))
      s.send('command',select(d,2))
      assert.equal(d.step,3)
    }
  }
  s.dispose();r.dispose()
})
test('a failed release cannot shed or create requests and a changed plan loses its approval',()=>{
  const s=game(),d=begin(s,'deploy',432)
  const total=()=>d.traffic.reduce((a,n)=>a+n)
  const before=total()
  for(const change of editorSteps(d)){s.send(...change);assert.equal(total(),before)}
  assert.equal(d.validated,1)
  s.send('process',d.traffic.findIndex(n=>n>0))
  s.send('process',d.probe-1)
  assert.equal(total(),before)
  assert.equal(d.validated,0)
  s.send('command',select(d,1))
  assert.equal(d.step,1)
  s.send('process',6)
  assert.equal(total(),before)
  s.dispose()
})
test('capacity is checked again at commit, even after independent cloud changes',()=>{
  const s=game(),d=begin(s,'cloud',782)
  for(const change of editorSteps(d))s.send(...change)
  assert.equal(d.validated,1)
  s.send('cap',1)
  s.send('command',select(d,1))
  assert.equal(d.step,1)
  assert.equal(d.validated,0)
  s.dispose()
})
test('ordered work can be rewound and repaired without starting over',()=>{
  const s=game(),d=begin(s,'pipeline',989)
  const moves=editorSteps(d)
  for(const change of moves.slice(0,4))s.send(...change)
  assert.equal(d.orderLen,4)
  s.send(...moves[1])
  assert.equal(d.orderLen,1)
  for(const change of moves.slice(1))s.send(...change)
  assert.equal(d.validated,1)
  s.dispose()
})
