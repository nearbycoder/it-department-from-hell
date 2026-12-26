// Films the trailers in the game. usage: trailers.mjs [launch|bench] [--proof [shot…]] [--sound] [--stills]
// For just the four shift pictures: trailers.mjs gallery --stills
import {chromium} from 'playwright-core'
import {serve} from './server.mjs'
import {clapper,direct} from './reel.mjs'
import {films,music,loudness,posters,stills} from './shotlist.mjs'
import {wear} from '../tests/browser/robot.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {spawn,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const mute=process.argv.includes('--sound'),proof=process.argv.includes('--proof')||mute,still=process.argv.includes('--stills'),names=process.argv.slice(2).filter(x=>!x.startsWith('-'))
const root='.local/dailies',fps=30
mkdirSync(root,{recursive:true})
const reels=still?Object.keys(stills):['launch','bench'],wanted=reels.filter(f=>!names.some(n=>reels.includes(n))||names.includes(f))
const server=await serve()
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
try{await Promise.all(wanted.map(shoot))}finally{await browser.close();await server.close()}

async function shoot(film){
  const [width,height]=proof?[960,540]:[1920,1080]
  const page=await (await browser.newContext({viewport:{width,height},deviceScaleFactor:proof?1:2})).newPage()
  page.setDefaultTimeout(0)
  page.on('pageerror',e=>console.error(e.stack))
  page.on('console',e=>{if(e.type()==='error'||process.env.DBG)console.error(e.text())})
  await wear(page)
  await page.addInitScript(clapper)
  await page.addInitScript(()=>{localStorage.setItem('hell:trained','1')})
  await page.goto(server.url+'play.html?inspect&embed=0')
  await page.waitForFunction(()=>window.shift&&document.querySelector('#boot').hidden)
  await page.evaluate(()=>shift.rt.enter())
  await page.waitForFunction(()=>shift.xr&&shift.rt.frames>2)
  await page.waitForTimeout(2500)
  await page.evaluate(()=>clapper.start())
  await page.evaluate(`(${direct})({width:${width},height:${height},films:${films}})`)
  const all=await page.evaluate(film=>reel.list(film),film)
  if(still){
    for(const [shot,at,name] of stills[film]){
      const n=await page.evaluate(([f,s])=>reel.open(f,s),[film,shot]),last=Math.floor(n*at)
      let data
      for(let i=0;i<=last;i++)data=await page.evaluate(([i,draw])=>reel.frame(i,draw,true),[i,i===last])
      writeFileSync(root+'/still.'+name+'.jpg',Buffer.from(data,'base64'))
      run('cwebp',['-quiet','-q','84','-resize',film==='cover'?'1920':'1600','0',root+'/still.'+name+'.jpg','-o','web/media/shot-'+name+'.webp'])
    }
    return
  }
  const picked=names.filter(n=>all.includes(n)),list=picked.length?picked:all
  const out=root+'/'+film+'.mp4',job=proof?null:encode(out)
  let count=0
  for(const name of list){
    const n=await page.evaluate(([f,s])=>reel.open(f,s),[film,name])
    console.log(film,name,n)
    for(let i=0;i<n;i++){
      const save=mute?-1:proof?[.12,.36,.6,.88].findIndex(u=>Math.floor(n*u)===i):-1
      const data=await page.evaluate(([i,draw])=>reel.frame(i,draw),[i,!proof||save>=0])
      if(!data)continue
      const picture=Buffer.from(data,'base64')
      if(proof)writeFileSync(root+'/'+name+save+'.jpg',picture)
      else if(name===posters[film][0]&&i===Math.floor(n*posters[film][1]))writeFileSync(root+'/'+film+'.jpg',picture)
      if(job&&!job.stdin.write(picture))await once(job.stdin,'drain')
    }
    count+=n
  }
  if(proof&&!mute)return
  if(job){
    job.stdin.end()
    if((await once(job,'close'))[0])throw Error('H.264 encode failed')
  }
  writeFileSync(root+'/'+film+'.wav',Buffer.from(await page.evaluate(s=>reel.listen(s),count/fps),'base64'))
  mix(film,out,count/fps)
}
function encode(out){
  return spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-an','-c:v','libx264','-preset','slow','-crf','24','-maxrate','4200k','-bufsize','9M','-pix_fmt','yuv420p','-g',String(fps*2),
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv',out],
    {stdio:['pipe','ignore','inherit']})
}
function run(tool,args){
  const task=spawnSync(tool,args,{stdio:'inherit'})
  if(task.error||task.status)throw task.error||Error(tool+' failed')
}
function mix(film,out,time){
  const song=music[film],dest='web/media/'+film
  const args=['-i',out,'-i',root+'/'+film+'.wav'],end='alimiter=limit=0.88:level=0:latency=1,apad,atrim=duration='+time+',afade=out:st='+(time-.7)+':d=0.68[audio]'
  let filter='[1:a]volume='+loudness[film]
  if(song){
    args.push('-i',song.file)
    const ms=Math.round(song.at*1000)
    filter+='[game];[2:a]aresample=48000,aformat=channel_layouts=stereo,volume='+song.level+',adelay='+ms+':all=1[song];[game][song]amix=inputs=2:normalize=0'
  }
  run('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y',...args,'-filter_complex',filter+','+end,'-map','0:v','-map','[audio]','-c:v','copy','-c:a','aac','-b:a','160k',
    '-metadata','title=IT Department From Hell: '+(film==='launch'?'Orientation':'After Hours'),'-movflags','+faststart',dest+'.mp4'])
  run('ffmpeg',['-nostdin','-loglevel','error','-y','-i',root+'/'+film+'.jpg','-vf','scale=1280:720',root+'/'+film+'.png'])
  run('cwebp',['-quiet','-q','88',root+'/'+film+'.png','-o',dest+'.webp'])
}
