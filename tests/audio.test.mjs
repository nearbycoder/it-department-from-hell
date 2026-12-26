import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {Experience} from '../dist/host/core.js'
import * as abi from '../dist/host/abi.js'
import {Simulation} from '../dist/js/engine.js'
import {Foley,lines,recordings} from '../dist/js/audio.js'
import {Dispatch} from '../dist/js/dispatch.js'
import {speech} from '../dist/js/pages.js'

const module=new WebAssembly.Module(readFileSync('dist/department.wasm'))
test('every office recording ships locally, with one caption per dispatcher line',()=>{
  const files=['music','voice','sfx'].flatMap(dir=>readdirSync('dist/media/'+dir).map(name=>'media/'+dir+'/'+name))
  assert.deepEqual(files.sort(),Object.values(recordings).sort())
  assert.equal(files.length,27)
  assert.equal(Object.keys(lines).length,5)
  let bytes=0
  for(const [key,path] of Object.entries(recordings)){
    assert.match(path,/^media\/(sfx|voice|music)\/[a-z0-9-]+\.mp3$/)
    if(path.startsWith('media/voice/'))assert(lines[key].length<60)
    const mp3=readFileSync('web/'+path)
    assert.deepEqual(readFileSync('dist/'+path),mp3)
    bytes+=mp3.byteLength
  }
  assert(bytes<1250*1024,'Keep the complete desk audio under 1,250 KiB')
})

// Use the compiled simulation and the real sound selector. Record decisions before Web Audio.
function shift(t,mode=0){
  const sim=new Simulation(Experience.of(module)),d=sim.start(mode,338),sound=new Foley()
  t.after(()=>sim.dispose())
  const g={sound,d,refresh(){},syncSound(){sound.settings(d)}}
  const radio=new Dispatch(g),fx=[],spoken=[]
  sound.play=key=>fx.push(key)
  sound.dispatch=key=>spoken.push(key)
  const accept=()=>Object.assign(g,{stage:d.stage,serial:d.serial,revision:d.revision,crises:d.disasters,cues:d.cues})
  const update=()=>{radio.frame(performance.now());radio.changed();accept()}
  const act=(...args)=>{sim.send(...args);update()}
  accept()
  radio.reset(true)
  radio.welcome()
  return {sim,d,sound,g,radio,fx,spoken,act,update}
}
test('Friday escalates once, never on an unchanged page, resume, or first paired snapshot',t=>{
  const {sim,d,radio,fx,spoken,update}=shift(t,2)
  assert.deepEqual(spoken,['friday'])
  assert.deepEqual(fx,['meltdown'])
  for(let i=1;i<400&&d.disasters===8;i++)sim.frame(.1,i*.1)
  assert(d.disasters>8)
  update()
  assert.equal(speech(d,{caption:radio.caption}).caption,lines.incidents)
  for(let n=0;n<6;n++)update()
  assert.deepEqual(spoken,['friday','incidents'])
  const save=sim.snapshot()
  assert(sim.restore(save))
  radio.reset(false)
  update()
  assert.equal(radio.caption,'')
  assert.deepEqual(spoken,['friday','incidents'])
  assert.equal(fx.filter(x=>x==='meltdown').length,1)
})
test('the caller owns the line, including a cascade and a handoff between technicians',t=>{
  const {sim,d,g,radio,spoken,update}=shift(t,2)
  g.panel='chat'
  for(let i=1;i<400&&d.disasters===8;i++)sim.frame(.1,i*.1)
  update()
  assert.equal(radio.caption,'')
  g.panel=''
  update()
  assert.deepEqual(spoken,['friday'])
  g.partner={guest:true,local:{}}
  radio.pair()
  assert(!g.sound.requested)
  radio.say('incidents')
  assert.equal(radio.caption,lines.incidents)
  assert.deepEqual(spoken,['friday'])
  d.onCall=1
  update()
  assert.equal(radio.caption,'')
  assert.equal(speech(d,{caption:lines.incidents}).caller,d.caller)
})
test('new tickets are spaced apart, shift ends have one sign-off and workshops stay quiet',t=>{
  const {d,radio,spoken,act,update}=shift(t)
  act('setting',0,1)
  act('shortcut')
  radio.ticketAt=-Infinity // A full repair took longer than the dispatch cooldown.
  act('next')
  assert.deepEqual(spoken,['ticket','next'])
  for(let i=0;i<4;i++){act('shortcut');act('next')}
  update()
  assert.equal(d.stage,2)
  assert.deepEqual(spoken,['ticket','next','clock-out'])
  for(const mode of [10,11,14]){
    const s=shift(t,mode)
    assert.equal(s.spoken.length,0)
    assert(!s.sound.requested)
  }
})
test('one patch gets one RJ45 click and a rejected port gets none',t=>{
  const {d,act,fx}=shift(t,5)
  act('port',0)
  assert(!fx.includes('rj45'))
  act('source',0)
  act('port',d.route[0]-1)
  assert.equal(d.message,31)
  assert.equal(fx.filter(x=>x==='rj45').length,1)
  assert(!fx.includes('plug'))
})
test('only a real break can bring back the score early, even with the break message still on the desk',t=>{
  const {sound,act,d,update}=shift(t)
  sound.stopSong()
  sound.lastSong=performance.now()
  sound.hold()
  assert(!sound.requested)
  act('break')
  assert(sound.requested)
  assert.equal(d.message,63)
  sound.stopSong()
  d.sfx=0
  d.revision++
  update()
  assert(!sound.requested)
})
test('a headset draws a dispatch card even with hints and voice off, without touching the save',t=>{
  const {sim,d,sound,radio}=shift(t)
  const {x}=sim
  if(d.showHint)sim.send('hint')
  sound.mix[1]=0
  radio.say('ticket')
  const line=speech(d,{caption:radio.caption})
  assert(line.captionOnly&&line.caption===lines.ticket)
  const showsCard=visible=>{
    const before=sim.snapshot()
    x.e.bxr_caption(x.h,+visible)
    sim.read()
    assert.deepEqual(sim.snapshot(),before)
    x.input[abi.IN_MODE]=abi.MODE_VR
    x.input[abi.IN_VIEW_COUNT]=2
    x.input.set([0,1.3,0,0,0,0,1],abi.IN_HEAD)
    sim.frame()
    x.e.bxr_copy_materials(x.h,x.at.materials,x.size.materials)
    for(let i=0;i<x.out[abi.OUT_DRAWS];i++){
      const m=x.draws[i*abi.DRAW_STRIDE+abi.DRAW_MATERIAL]
      if(x.materials[m*abi.MATERIAL_STRIDE+abi.MAT_TEXTURE]===13)return true
    }
    return false
  }
  assert.deepEqual([showsCard(false),showsCard(true),showsCard(false)],[false,true,false])
})
test('the phone, paperwork and receipt tube follow three real desk heights and the mirror switch',t=>{
  const {sim,d,sound}=shift(t)
  const {x,offset}=sim
  const positions=new Map()
  const source=id=>({setPosition(...point){positions.set(id,point)}})
  sound.known={phone:source(316),paper:source(310),tube:source(311)}
  // Let the headset perform its automatic fit before using the desk height control.
  x.input[abi.IN_MODE]=abi.MODE_VR
  x.input.set([0,1.3,0,0,0,0,1],abi.IN_HEAD)
  sim.frame()
  for(const [height,layout] of [[8,0],[30,1],[11,0]]){
    sim.send('setting',2,height)
    sim.send('layout',layout)
    sound.settings(d)
    for(let i=0;i<100;i++){
      x.input.set([0,1.3,0,0,0,0,1],abi.IN_HEAD)
      sim.frame(.05,i*.05)
    }
    assert.deepEqual([d.deskHeight,d.layout],[height,layout])
    const count=x.e.bxr_targets(x.h,offset,x.size.scratch)
    const targets=new Float32Array(x.e.memory.buffer,offset,count*8)
    let matches=0
    for(let i=0;i<targets.length;i+=8){
      const point=positions.get(targets[i])
      if(!point)continue
      assert(Math.hypot(...point.map((v,k)=>v-targets[i+1+k]))<.005,'audio source '+targets[i])
      matches++
    }
    assert.equal(matches,3)
  }
})
