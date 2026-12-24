import {chromium} from 'playwright-core'
import {serve} from './server.mjs'
import {studio} from './studio.mjs'
import {cuts,cues} from './shotlist.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {spawn,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const preview=process.argv.includes('--proof'),fast=process.argv.includes('--check')
const width=preview||fast?960:1920,height=width*9/16
const args=process.argv.slice(2).filter(x=>!x.startsWith('-'))
const root='.local/dailies'
mkdirSync(root,{recursive:true})
const server=await serve()
let browser
try{
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>console.error(e.stack))
  await page.goto(server.url+'version.json')
  await page.evaluate(studio,{width,height})
  for(const [file,shots] of Object.entries(cuts)){
    if(args.length&&!args.includes(file)&&!(preview||fast))continue
    const out=root+'/'+file+'.mp4'
    if(process.argv.includes('--mix')){mix(file,out,shots.reduce((sum,[,n])=>sum+n,0));continue}
    const job=preview||fast?null:encode(out)
    for(const shot of shots){
      const [name,n]=shot
      if((preview||fast)&&args.length&&!args.includes(file)&&!args.includes(name))continue
      console.log(file,name,n,'frames')
      await page.evaluate(keys=>window.openShot(keys),shot)
      if(fast){await page.evaluate(i=>window.advanceShot(i,false),n-1);continue}
      for(let i=0;i<n;i++){
        const save=preview&&[Math.floor(n*.4),Math.floor(n*.81)].includes(i)
        if(preview&&!save&&i!==n-1)continue
        const data=await page.evaluate(([t,draw])=>window.advanceShot(t,draw),[i,!preview||save])
        if(!data)continue
        const frame=Buffer.from(data,'base64')
        if(save)writeFileSync(root+'/'+name+(i<n*.5?'':'2')+'.jpg',frame)
        if(job&&!job.stdin.write(frame))await once(job.stdin,'drain')
      }
    }
    if(job){
      job.stdin.end()
      if((await once(job,'close'))[0])throw Error('H.264 encode failed')
      mix(file,out,shots.reduce((sum,[,n])=>sum+n,0))
    }
  }
}finally{await browser?.close();await server.close()}

function encode(out){
  return spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0',
    '-an','-c:v','libx264','-preset','slow','-crf','20','-maxrate','7200k','-bufsize','14M','-pix_fmt','yuv420p','-g','48',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv',out],
    {stdio:['pipe','ignore','inherit']})
}
function ffmpeg(args){
  const task=spawnSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'})
  if(task.error||task.status)throw task.error||Error('FFmpeg failed')
}
function mix(file,out,count){
  const time=count/24,list=cues[file],dest='web/media/'+file
  const args=['-i',out],filters=[],sources=[]
  for(const [i,[frame,name,volume]] of list.entries()){
    args.push('-i',name==='overtime'?'assets/audio/overtime.mp3':'web/media/sfx/'+name+'.mp3')
    const delay=Math.round(frame*1000/24)
    filters.push('['+(i+1)+':a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume='+volume+',adelay='+delay+':all=1[a'+i+']')
    sources.push('[a'+i+']')
  }
  filters.push(sources.join('')+'amix=inputs='+list.length+':normalize=0,volume='+(file==='launch'?1.26:2.62)+',alimiter=limit=0.88:level=0:latency=1,apad,atrim=duration='+time+',afade=out:st='+(time-.73)+':d=0.72[audio]')
  ffmpeg([...args,'-filter_complex',filters.join(';'),'-map','0:v','-map','[audio]','-c:v','copy','-c:a','aac','-b:a','160k',
    '-metadata','title=IT Department From Hell — '+(file==='launch'?'Orientation':'After Hours'),
    '-movflags','+faststart',dest+'.mp4'])
  const frame=file==='launch'?586:47
  ffmpeg(['-i',out,'-vf','select=eq(n\\,'+frame+'),scale=1280:720','-frames:v','1',root+'/'+file+'.png'])
  const poster=spawnSync('cwebp',['-quiet','-q','89',root+'/'+file+'.png','-o',dest+'.webp'],{stdio:'inherit'})
  if(poster.error||poster.status)throw poster.error||Error('cwebp failed')
}
