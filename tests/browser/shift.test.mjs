import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,ready,cmd,state,settle,drag,listen,times} from './fixture.mjs'
import {wear} from './robot.mjs'
import {lines} from '../../dist/js/audio.js'

test('physical mouse receiver, reply, next ticket, save and resume',async t=>{
  const {page,url}=await setup(t)
  await ready(page,url)
  assert.equal(await page.evaluate(()=>!!shift.rt.gl),true)
  await drag(page,[450,696],[642,626])
  assert.equal((await state(page,'device')).device,2047)
  await cmd(page,'verify','#context')
  await cmd(page,'close 0')
  assert.match(await page.locator('#app-title').innerText(),/closed/)
  await cmd(page,'next')
  assert.deepEqual(await state(page,'serial station pages'),{serial:2,station:4,pages:14000})
  await page.reload()
  await page.waitForFunction(()=>window.shift)
  assert.deepEqual(await state(page,'serial station pages'),{serial:2,station:4,pages:14000})
  await cmd(page,'@equipment','#dock')
  for(const k of ['cancel','hatch','clear','hatch','print','@ticket','verify','close 1'])await cmd(page,k)
  assert.deepEqual(await state(page,'stage done'),{stage:1,done:2})
  await settle(page)
})
test('tickets can be operated by a touchscreen in portrait',async t=>{
  const {page,url}=await setup(t,{context:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}})
  await ready(page,url)
  await page.touchscreen.tap(67,538)
  await page.waitForFunction(()=>shift.d.device===2047)
  await page.locator('#context [data-run=verify]').tap()
  await page.locator('#window [data-run="close 0"]').tap()
  await page.waitForFunction(()=>shift.d.stage===1)
  await cmd(page,'next')
  await cmd(page,'@settings','#hud-top')
  await cmd(page,'setting 0 1')
  assert.equal((await state(page,'chill')).chill,1)
  assert.equal(await page.evaluate(()=>document.body.scrollWidth===innerWidth),true)
})

test('failed verification names the remaining printer fault and a reload keeps the live reading',async t=>{
  const {page,url}=await setup(t,{context:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}})
  await ready(page,url)
  await page.evaluate(()=>shift.command('defer',[0]))
  await page.waitForFunction(()=>shift.d.pages===14000)
  await cmd(page,'scan','#context')
  await cmd(page,'@equipment','#dock')
  await cmd(page,'cancel')
  await cmd(page,'@ticket')
  await cmd(page,'verify')
  assert.match(await page.locator('#app-status').innerText(),/feed still jammed/)
  await page.reload()
  await page.waitForFunction(()=>window.shift)
  await cmd(page,'!ticket','#dock')
  assert.match(await page.locator('#window').innerText(),/feed still jammed/)
  await cmd(page,'@details')
  const log=await page.locator('#window').innerText()
  assert.match(log,/initial diagnosis/i)
  assert.match(log,/live check/i)
  assert.equal(await page.evaluate(()=>document.body.scrollWidth===innerWidth),true)
})

test('a caller asks for the fix in plain language and awards one bonus',async t=>{
  const {page,url}=await setup(t)
  await ready(page,url)
  await page.mouse.click(451,698)
  await page.waitForFunction(()=>shift.d.device===2047)
  await cmd(page,'verify','#context')
  await cmd(page,'@explain')
  await cmd(page,'dialogue 4')
  assert.equal((await state(page,'understood')).understood,0)
  await cmd(page,'dialogue 3')
  assert.equal((await state(page,'understood')).understood,1)
  await cmd(page,'@reply')
  await cmd(page,'close 0')
  assert.equal((await state(page,'stage')).stage,1)
  assert.match(await page.locator('#window').innerText(),/sticker on the entire room|label that and the kettle/)
})

test('Friday is silent until a gesture, ducks music, suspends the mix and never repeats a saved alarm',async t=>{
  const {page,url}=await setup(t,{args:['--disable-webgl']})
  await listen(page)
  await ready(page,url,'mode=friday')
  assert(await page.evaluate(()=>!shift.sound.ctx&&!performance.getEntriesByType('resource').some(r=>r.name.endsWith('.mp3'))))
  await cmd(page,'@incidents','#hud-top')
  const stats=await page.evaluate(async()=>{
    const s=shift.sound
    await s.ready
    const meter=s.ctx.createAnalyser(),out=new Float32Array(meter.fftSize)
    s.lid.connect(meter)
    window.level=()=>{meter.getFloatTimeDomainData(out);return Math.max(...out.map(Math.abs))}
    return [...s.buffers].map(([key,b])=>{
      let peak=0
      for(let i=0;i<b.numberOfChannels;i++)for(const v of b.getChannelData(i))peak=Math.max(peak,Math.abs(v))
      return {key,seconds:b.duration,peak}
    })
  })
  assert.equal(stats.length,27)
  for(const {key,seconds,peak} of stats){
    assert(seconds>.12&&peak>.01&&peak<1.1,key)
    if(lines[key])assert(seconds>2&&seconds<3.6&&peak<.75,key)
    if(key==='on-hold')assert(Math.abs(seconds-41)<.05)
  }
  await page.waitForFunction(()=>level()>.01)
  assert.equal(await times(page,'friday'),1)
  assert.equal(await times(page,'meltdown'),1)
  assert.equal(await times(page,'on-hold'),1)
  assert.equal(await page.locator('#app-status .dispatch').innerText().then(v=>v.endsWith(lines.friday)),true)
  const resume=await page.evaluate(async()=>{
    const s=shift.sound
    const ducked=s.music.gain.value
    shift.run('!pause')
    const offset=s.offset
    return {offset,ducked,stopped:!s.song&&!s.talkers.size&&!s.shots.size}
  })
  assert(resume.stopped&&resume.offset>0&&resume.ducked<.2)
  await page.waitForFunction(()=>level()<.0001)
  await cmd(page,'!resume')
  assert.equal(await page.evaluate(()=>heard.filter(x=>x.key==='on-hold').at(-1).offset),resume.offset)
  await page.keyboard.press('m')
  await page.waitForFunction(()=>!shift.sound.active&&level()<.0001)
  await page.keyboard.press('m')
  await page.waitForFunction(()=>shift.sound.active&&level()>.001)
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await page.waitForFunction(()=>!shift.sound.active&&level()<.0001)
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await page.waitForFunction(()=>shift.sound.active&&level()>.001)
  await page.evaluate(()=>{
    for(let i=1;i<400&&shift.d.disasters===8;i++)shift.sim.frame(.1,i*.1)
    shift.changed()
    shift.changed()
    shift.save()
  })
  assert.equal(await times(page,'incidents'),1)
  assert.equal(await times(page,'friday'),1)
  await page.reload()
  await page.waitForFunction(()=>window.shift)
  await cmd(page,'@incidents','#hud-top')
  await page.evaluate(()=>shift.sound.ready)
  assert.deepEqual(await page.evaluate(()=>[shift.dispatch.caption,heard.some(x=>['incidents','meltdown','friday','sparks'].includes(x.key))]),['',false])
  await cmd(page,'!pause','#hud-top')
  await cmd(page,'!home')
  assert.equal(await times(page,'clock-out'),1)
  assert((await page.locator('#app-body').innerText()).includes(lines['clock-out']))
  await cmd(page,'!home')
  await page.waitForURL(/\/$/)
})

test('touch mixer and dispatcher captions work without WebGL or Web Audio and survive reload',async t=>{
  const {page,url}=await setup(t,{args:['--disable-webgl'],context:{viewport:{width:360,height:740},isMobile:true,hasTouch:true}})
  await page.addInitScript(()=>{window.AudioContext=undefined})
  await ready(page,url)
  await page.locator('#hud-top [data-run="@settings"]').tap()
  const tap=run=>page.locator('#window [data-run="'+run+'"]').tap()
  await tap('@sound')
  assert((await page.locator('#app-status').innerText()).includes(lines.ticket))
  for(const [i,n] of [50,95,95].entries())await tap('!mix '+i+' '+n)
  assert(await page.evaluate(()=>shift.rt.metrics.flat&&document.documentElement.scrollWidth<=innerWidth))
  await page.reload()
  await page.waitForFunction(()=>window.shift)
  assert.deepEqual(await page.evaluate(()=>shift.sound.mix),[50,95,95])
  await page.locator('#hud-top [data-run="@settings"]').tap()
  assert.equal(await page.evaluate(()=>shift.dispatch.caption),'')
})

test('a call cancels a pending voice and a missing recording can return without a stale click',async t=>{
  const {page,url}=await setup(t,{args:['--disable-webgl']})
  await listen(page)
  await page.addInitScript(()=>{
    const send=window.fetch
    window.fetch=async(file,...args)=>{
      if(String(file).endsWith('voice/ticket.mp3'))await new Promise(r=>window.deliver=r)
      if(String(file).endsWith('sfx/cradle.mp3')&&!window.back)throw Error('offline')
      return send(file,...args)
    }
  })
  await ready(page,url)
  await page.keyboard.press('t')
  await page.waitForFunction(()=>window.deliver)
  await page.evaluate(()=>{shift.run('@chat');deliver();return shift.sound.ready})
  assert.deepEqual(await page.evaluate(()=>[shift.dispatch.caption,shift.sound.buffers.size]),['',26])
  assert.equal(await times(page,'ticket'),0)
  await page.evaluate(()=>{window.back=true;window.dispatchEvent(new Event('online'))})
  await page.waitForFunction(()=>shift.sound.buffers.size===27)
  assert.equal(await times(page,'cradle'),0)
  await page.evaluate(()=>{shift.run('@ticket');shift.run('@chat')})
  assert.equal(await times(page,'cradle'),1)
})

test('one XR call interrupts dispatch, the stamp lands once and leaving the headset stays quiet',async t=>{
  const {page,url}=await setup(t,{context:{viewport:{width:980,height:650}}})
  await listen(page)
  await wear(page,1.3)
  await ready(page,url,'case=5')
  await cmd(page,'!vr','#hud-top')
  await page.waitForFunction(()=>shift.xr&&shift.rt.frames>2)
  await page.evaluate(()=>shift.sound.ready)
  await page.waitForTimeout(1500)
  const call=await page.evaluate(async()=>{
    const r=robot,d=shift.d,s=shift.sound
    const [x,y,z]=shift.sim.x.input.slice(8,11)
    await r.grab(0,315)
    await r.carry(0,[x-.12,y-.04,z-.03],{done:()=>d.onCall===1})
    await r.frame()
    const answered=[shift.dispatch.caption,!!s.ring,Array.from(s.talkers).some(n=>!!n.buffer)]
    await r.carry(0,316,{pause:60})
    await r.drop(0)
    await r.grab(1,182)
    await r.carry(1,2,{done:()=>!d.held})
    await r.drop(1)
    await r.grab(0,312)
    await r.carry(0,310,{offset:[0,.02,0],done:()=>!!d.verified})
    await r.drop(0)
    return answered
  })
  assert.deepEqual(call,['',false,false])
  assert.equal(await times(page,'ticket'),1)
  assert.equal(await times(page,'cradle'),2)
  assert.equal(await times(page,'imprint'),1)
  const rings=await page.evaluate(()=>heard.filter(h=>h.key==='ring').map(h=>h.at))
  assert(rings.length&&rings.every((at,i)=>!i||at-rings[i-1]>1))
  const counts=()=>Promise.all(['fans','on-hold','ticket','imprint','power'].map(k=>times(page,k)))
  const before=await counts()
  await page.evaluate(()=>shift.rt.xr.end())
  await page.waitForFunction(()=>!shift.xr)
  await settle(page)
  assert.deepEqual(await counts(),before)
  assert.deepEqual(before.slice(0,2),[1,1])
})

test('a restart has one score and fan, mute follows saved shifts and the three channels work independently',async t=>{
  const {page,url}=await setup(t,{args:['--disable-webgl']})
  await listen(page)
  await ready(page,url)
  await cmd(page,'@settings','#hud-top')
  await cmd(page,'@sound')
  await page.evaluate(()=>shift.sound.ready)
  await cmd(page,'!mix 0 50')
  await cmd(page,'!channel 0')
  assert.equal(await page.evaluate(()=>!!shift.sound.song),false)
  await cmd(page,'!channel 0')
  assert.deepEqual(await page.evaluate(()=>[shift.sound.mix[0],!!shift.sound.song]),[50,true])
  await cmd(page,'!channel 1')
  await cmd(page,'!channel 2')
  const songs=await times(page,'on-hold')
  await page.evaluate(()=>shift.run('!reset 2'))
  assert.equal(await times(page,'on-hold'),songs+1)
  assert.equal(await times(page,'friday'),0)
  assert.equal(await times(page,'meltdown'),0)
  assert.deepEqual(await page.evaluate(()=>[shift.dispatch.caption,shift.sound.talkers.size,shift.sound.shots.size]),[lines.friday,0,0])
  await page.keyboard.press('m')
  await page.evaluate(()=>shift.run('!mode 0'))
  assert.deepEqual(await page.evaluate(()=>[shift.d.volume,!!shift.sound.song,shift.sound.active]),[0,false,false])
  await page.keyboard.press('m')
  await page.evaluate(()=>{shift.run('!channel 1');shift.run('!channel 2');shift.run('!reset 2')})
  assert.equal(await times(page,'friday'),1)
  assert.equal(await times(page,'meltdown'),1)
  assert.equal(await times(page,'on-hold'),songs+3)
  assert.equal(await times(page,'fans'),1)
  await page.evaluate(()=>shift.run('!reset 11'))
  assert.deepEqual(await page.evaluate(()=>[shift.dispatch.caption,!!shift.sound.song,shift.sound.talkers.size]),['',false,0])
})

test('the rendered mix has three audible solos, silence with all down and headroom during a pile-up',async t=>{
  const {page,url}=await setup(t,{args:['--disable-webgl']})
  await ready(page,url,'mode=friday')
  await page.keyboard.press('t')
  const levels=await page.evaluate(async()=>{
    await shift.sound.ready
    const {Foley}=await import('./js/audio.js')
    // Use the same offline clock as the trailer recorder. Render both channels through the real master.
    async function peak(mix,stress=false){
      const ctx=new OfflineAudioContext(2,48000*3,48000),f=new Foley()
      let now=0
      f.buffers=shift.sound.buffers
      await f.start(new Proxy(ctx,{get:(_,k)=>k==='currentTime'?now:k==='state'?'running':k==='resume'?async()=>{}:typeof ctx[k]==='function'?ctx[k].bind(ctx):ctx[k]}))
      clearTimeout(f.living)
      f.fan=f.play('fans',-.1,true)
      f.settings({...shift.d,volume:100})
      f.mix=mix
      f.balance(true)
      f.hold()
      now=.05
      f.dispatch('incidents')
      f.play('meltdown')
      f.burn(3)
      clearInterval(f.crackling)
      if(stress){
        f.play('sparks');f.play('printer');f.cue(4);f.cue(1);f.cue(10);f.cue(19)
        for(let i=1;i<=22;i++){
          now=i*.12
          f.cue(i%3?18:17)
          for(const k of ['imprint','snap','rj45','plug'])f.play(k)
          f.cue(16)
        }
      }
      const out=await ctx.startRendering()
      let top=0
      for(let c=0;c<2;c++){
        const data=out.getChannelData(c)
        for(const v of data)top=Math.max(top,Math.abs(v))
      }
      return top
    }
    return [await peak([0,0,0]),await peak([100,0,0]),await peak([0,100,0]),await peak([0,0,100]),await peak([100,100,100],true)]
  })
  assert.equal(levels[0],0)
  for(const top of levels.slice(1))assert(top>.1&&top<.92,'Peak '+top)
})
