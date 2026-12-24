import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,ready,cmd} from './fixture.mjs'
import {stories} from '../../content/stories.mjs'
import {staff,disasters} from '../../content/people.mjs'
import {modes} from '../../content/catalog.mjs'
import {repo} from '../../web/js/ui.js'

const button=(root,value)=>root.locator('[data-open="'+value+'"]').first().click()
const start=async(page,id)=>{
  await page.locator('.os-start').click()
  await button(page.locator('#start'),id)
}
const storage=page=>page.evaluate(()=>JSON.stringify({...localStorage}))

test('the corporate desktop launches every mode, works its inbox and investigates incidents',async t=>{
  const {page,url}=await setup(t)
  await page.goto(url)
  assert.equal(await page.locator('.source').getAttribute('href'),repo)
  await page.locator('#incoming .notice-title').click()
  const task=page.locator('.pane.tickets')
  assert.match(await task.innerText(),/14,000/)
  await button(task,'resolve 120')
  assert.match(await task.innerText(),/Resolved by management/)
  await button(task,'tickets')
  assert.match(await task.locator('.pages').innerText(),new RegExp('of '+stories.length))
  await task.locator('#next').click()
  assert.match(await task.locator('.pages').innerText(),/9–16/)
  await page.fill('#filter','more RAM')
  await task.locator('.ticket-line').first().click()
  assert.match(await task.locator('h2').innerText(),/more RAM/i)
  const practice=task.locator('.actions a')
  assert.match(await practice.getAttribute('href'),/play.html\?mode=endless&case=\d+/)
  await task.locator('[data-win=max]').click()
  assert.ok(await task.evaluate(e=>e.classList.contains('maximized')))
  await task.locator('[data-win=min]').click()
  assert.equal(await task.isVisible(),false)
  await page.locator('[data-task=tickets]').click()
  await task.locator('[data-win=close]').click()
  await button(page.locator('nav'),'staff')
  const directory=page.locator('.pane.staff')
  assert.equal(await directory.locator('.staff-grid button').count(),staff.length)
  await button(directory,'staff 2')
  assert.match(await directory.innerText(),new RegExp(staff[2].name))
  await directory.locator('.win-key.primary').click()
  assert.ok((await task.innerText()).includes(staff[2].name))
  await button(page.locator('nav'),'reports')
  const reports=page.locator('.pane.reports')
  assert.equal(await reports.locator('.report-list button').count(),disasters.length)
  await button(reports,'reports 2')
  await button(reports,'contain 2')
  assert.match(await reports.innerText(),/Incident contained/)
  await button(page.locator('nav'),'evidence')
  const photo=page.locator('.pane.evidence .photo')
  for(let i=0;i<7;i++){
    await page.waitForFunction(()=>{const p=document.querySelector('.photo');return p.complete&&p.naturalWidth===1600})
    await page.locator('.pane.evidence .tabs button').nth(1).click()
  }
  assert.match(await photo.getAttribute('src'),/shot-office/)
  await button(page.locator('.pins'),'shell')
  await page.fill('#typed','blame dns')
  await page.press('#typed','Enter')
  assert.match(await page.locator('#log').innerText(),/Evidence +None/)
  await start(page,'status')
  assert.match(await page.locator('.service').nth(1).innerText(),/Online/i)
  await button(page.locator('nav'),'modes')
  assert.deepEqual(await page.locator('.mode-list a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),modes.map(m=>'play.html?mode='+m.id))
  await page.goto(url)
  await page.locator('#play').click()
  await page.waitForFunction(()=>document.querySelector('#boot')?.hidden)
  assert.match(await page.locator('#hud-top').innerText(),/Career Mode/i)
})
test('live demos stay separate from saved work, suspend and exit to the parent window',async t=>{
  const {page,url}=await setup(t)
  await ready(page,url,'mode=pc')
  await cmd(page,'@equipment','#dock')
  await page.goto(url)
  const before=await storage(page)
  assert.match(before,/hell:v/)
  await button(page.locator('.pins'),'build')
  const demo=page.frameLocator('.pane.build iframe')
  await demo.locator('#boot').waitFor({state:'hidden'})
  await demo.locator('#hud-top .brand').click()
  await demo.locator('#window [data-run="@modes"]').click()
  await demo.locator('[data-run="@mode 0"]').click()
  await demo.locator('[data-run="!mode 0"]').click()
  await demo.locator('#hud-top .shift',{hasText:'Career'}).waitFor({state:'attached'})
  assert.equal(await storage(page),before)
  await button(page.locator('.pins'),'room')
  const rack=page.frameLocator('.pane.room iframe')
  await rack.locator('#hud-top .shift',{hasText:'Server Room'}).waitFor({state:'attached'})
  assert.ok(await page.locator('.pane.build.inactive').isVisible())
  await page.locator('.pane.room [data-win=min]').click()
  await demo.locator('#hud-top [data-run="!pause"]').click()
  await demo.locator('[data-run="!home"]').click()
  await page.locator('.pane.build').waitFor({state:'detached'})
  assert.equal(await storage(page),before)
  assert.equal(page.url(),url)
})
test('small phone Start, task switching and window stack stay within the viewport',async t=>{
  const {page,url}=await setup(t,{context:{viewport:{width:360,height:740},hasTouch:true,isMobile:true}})
  await page.goto(url)
  for(const id of ['reports','reviews','modes','sound','staff','daily','tickets','status','devices','about']){
    await start(page,id)
    const pane=page.locator('.pane.'+id)
    assert.ok(await pane.isVisible())
    assert.equal(await pane.evaluate(e=>{
      const b=e.getBoundingClientRect()
      return b.left>=-1&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight
    }),true,id)
  }
  await page.locator('[data-task=about]').tap()
  assert.ok(await page.locator('.pane.about').isHidden())
  await page.locator('[data-task=reports]').tap()
  assert.ok(await page.locator('.pane.reports:not(.inactive)').isVisible())
  assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
})

test('both original trailers play, seek, load captions and stop when minimized',async t=>{
  const {page,url}=await setup(t)
  await page.goto(url)
  assert.equal(await page.locator('video').count(),0)
  await page.locator('.watch').click()
  const pane=page.locator('.pane.trailer')
  for(const [file,duration,cues] of [['launch',1000/30,9],['bench',874/30,8]]){
    if(file==='bench')await button(pane,'trailer bench')
    const video=pane.locator('video')
    const play=await video.evaluate(async v=>{
      v.textTracks[0].mode='showing'
      await v.play()
      return [new URL(v.currentSrc).pathname,v.duration,v.videoWidth,v.videoHeight]
    })
    assert.equal(play[0],'/media/'+file+'.mp4')
    assert.ok(Math.abs(play[1]-duration)<.05)
    assert.deepEqual(play.slice(2),[1920,1080])
    await page.waitForFunction(n=>document.querySelector('video').textTracks[0].cues?.length===n,cues)
    await video.evaluate(v=>{v.currentTime=v.duration-2.5})
    await page.waitForFunction(()=>{
      const v=document.querySelector('video')
      return !v.seeking&&v.currentTime>v.duration-2.4&&v.textTracks[0].activeCues.length===1
    })
  }
  await pane.locator('[data-win=min]').click()
  assert.equal(await pane.locator('video').evaluate(v=>v.paused),true)
})
