import {chromium} from 'playwright-core'
import {serve} from '../../scripts/server.mjs'
import assert from 'node:assert/strict'
export async function setup(t,options={}){
  const server=options.url?{url:options.url,close:()=>{}}:await serve()
  const browser=await chromium.launch({
    channel:process.env.CHROME_CHANNEL||'chrome',headless:true,
    args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling',...(process.env.SOFTWARE_GL?['--use-angle=swiftshader']:[]),...(options.args||[])]
  })
  const errors=[]
  const visit=async custom=>{
    const context=await browser.newContext({viewport:{width:1440,height:900},...custom})
    const page=await context.newPage()
    page.setDefaultTimeout(45000)
    page.on('pageerror',e=>errors.push(String(e.stack||e)))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
    return page
  }
  t.after(async()=>{
    await browser.close()
    await server.close()
    assert.deepEqual(errors,[])
  })
  const page=await visit(options.context)
  return {browser,page,url:server.url,visit,errors}
}
// A build machine has no graphics card, so opening the office gets its own limit. The steps after it keep theirs.
export const ready=async(page,url,query='')=>{
  await page.goto(url+'play.html?inspect&'+query,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.shift&&document.querySelector('#boot').hidden,null,{timeout:90000})
}
export const cmd=(page,run,scope='#window')=>page.locator(scope+' [data-run="'+run+'"]').first().click()
export const state=async(page,fields)=>page.evaluate(names=>Object.fromEntries(names.split(' ').map(key=>[key,shift.d[key]])),fields)
export const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
export async function drag(page,from,to){
  await page.mouse.move(...from)
  await settle(page)
  await page.mouse.down()
  await settle(page)
  await page.mouse.move(...to,{steps:8})
  await settle(page)
  await page.mouse.up()
  await settle(page)
}

// Observe actual decoded sources without replacing the browser's mixer or gesture policy.
export async function listen(page){
  await page.addInitScript(()=>{
    window.heard=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      const key=Array.from(window.shift?.sound.buffers||[]).find(([,b])=>b===this.buffer)?.[0]
      if(key)heard.push({key,at:this.context.currentTime,offset:args[1]||0})
      return start.apply(this,args)
    }
  })
}
export const times=(page,name)=>page.evaluate(k=>heard.filter(x=>x.key===k).length,name)
