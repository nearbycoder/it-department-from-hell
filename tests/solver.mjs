// A black-box player. Only public actions, no writes to the game's memory.
import assert from 'node:assert/strict'
import { jobConsole } from '../content/consoles.mjs'
import { problems } from '../content/problems.mjs'
import { messages } from '../content/contract.mjs'
const bit = (bits,n)=>!!(bits & (1<<n))
export function editorSteps(d){
  const moves=[]
  const pick=i=>moves.push(['process',i])
  const kind=jobConsole(problems[d.job].id).kind
  if(kind==='policy'||kind==='leases'){
    for(let i=0;i<6;i++)if(kind==='policy'?d.layoutKeys[i]<3:d.readout[i]===1)pick(i)
  }else if(kind==='records'){
    pick(d.readout[0]);pick(d.readout[1])
  }else if(kind==='sequence'){
    for(let i=0;i<5;i++)pick(d.layoutKeys.indexOf(i))
  }else if(kind==='timeline'){
    pick(d.readout.slice(0,d.cutoff).lastIndexOf(1))
  }else if(kind==='survey'){
    const weights=Array.from(d.readout,(w,i)=>2*w+(d.readout[i-1]||0)+(d.readout[i+1]||0))
    pick(weights.indexOf(Math.min(...weights)))
  }else if(kind==='capacity'){
    moves.push(['process',9,Math.ceil(d.forecast/5)],['process',8,Math.ceil(d.demand/5)])
  }else if(kind==='traffic'){
    const counts=Array.from(d.traffic)
    for(let i=0;i<3;i++)while(counts[i]>d.headroom[i]){
      const j=counts.findIndex((n,k)=>n<d.headroom[k])
      assert(j!==-1)
      pick(i);pick(j)
      counts[i]--;counts[j]++
    }
  }else return moves
  pick(7)
  return moves
}
export function solve(sim,{clock=()=>sim.frame(1),includeClose=true}={}){
  const d=sim.d
  const act=(...args)=>sim.send(...args)
  const k=problems[d.job]
  const trace=()=>[k.id,d.mode,d.done,d.serial,d.variant,d.boot,d.points,d.target,d.message,messages[d.message],d.stage,d.patience,d.disasters].join(' ')
  assert.equal(d.stage,0,trace())
  act('station',k.station)
  act('scan')
  act('dialogue',0)
  act('dialogue',1)
  if(d.complication===3)act('approve')
  if(d.mode===7)for(let i=0;i<2;i++)act('approve',(d.caller+d.approval+d.variant)%3)
  for(let i=0;i<15;i++)if(bit(d.disasters,i))for(let j=d.response[i];j<3;j++)act('contain',i,0,j)
  if(k.station===0){
    if(k.id==='spill'&&bit(d.device,2))act('device',2)
    for(const n of [0,1,3,4,2,5,6,7,8,9,10])if(!bit(d.device,n))act('device',n)
    if(k.id==='keys'){act('key',d.keyTarget);act('key',d.keyTarget)}
  }
  if(k.station===1){
    if(d.pcOn)act('power')
    if(d.glass){act('tool',1);for(let i=0;i<2;i++)if(!bit(d.latch,i))act('screw',i);act('glass')}
    const tier=d.tier
    const remove=d.defect|(k.id==='paste'||k.id==='cpu'?64:0)
    for(let i=6;i>=0;i--)if(d.installed[i]&&(bit(remove,i)||bit(remove,0)))act('slot',i)
    for(let i=0;i<7;i++)if(!d.installed[i]){
      if(i===6&&!d.paste)act('paste')
      act('selectPart',tier*7+i+1)
      act('slot',i)
      assert.equal(d.installed[i],tier*7+i+1,trace())
    }
    for(let i=0;i<4;i++)if(!bit(d.wires,i))act('wire',i)
    act('glass')
    act('tool',1)
    act('screw',0)
    act('screw',1)
    act('power')
    act('bench')
    assert.equal(d.boot,0,trace())
    assert(d.points>=d.target,trace())
  }
  if(k.station===2) {
    act('trace')
    if(!d.switchOn)act('switch')
    if(d.broken){act('source',d.broken-1);act('replace');act('port',d.route[d.source-1]-1)}
    for(let i=0;i<5;i++)if(d.plugs[i]!==d.route[i]){act('source',i);act('port',d.route[i]-1)}
    for(let i=0;i<5;i++)if(!bit(d.clips,i))act('clip',i)
    assert.deepEqual(d.plugs,d.route,trace())
  }
  if(k.station===3){
    if(d.rackOn)act('rack')
    for(let i=0;i<4;i++)act('bay',i,d.plan[i])
    act('rack')
    if(!d.fan)act('blower')
    for(let i=0;i<3;i++)for(let n=0;n<10&&d.load[i]>d.limit[i];n++){
      act('load',i);act('load',d.load.findIndex((v,j)=>v<d.limit[j]))
    }
    if(d.failed)act('rebuild')
    for(let i=0;i<12&&(d.rebuild>0||d.heat>=65);i++)clock()
  }
  if(k.station===4){
    if(d.pages)act('cancel')
    if(!d.hatch)act('hatch')
    if(d.jam)act('clear')
    if(!d.guide)act('guide')
    if(!d.ink)act('toner')
    act('hatch')
    if(d.ghost)for(let i=0;i<6&&d.ghost;i++)act('rite',((d.variant >>> (i*3))+i+d.caller)%3)
    act('print')
    assert.equal(d.printTest,1,trace())
  }
  if(k.station===5){
    for(let i=0;i<3;i++){
      if(i===1){
        act('config',d.probe-1)
        for(const next of editorSteps(d))act(...next)
      }
      act('command',((d.variant >>> (i*3))+d.job+i)%3)
      assert.equal(d.step,i+1,trace())
    }
  }
  act('verify')
  assert.equal(d.verified,1,trace())
  if(includeClose){
    act('close')
    assert.equal(d.stage,1,trace())
  }
}
