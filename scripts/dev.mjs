import './build.mjs'
import { serve } from './server.mjs'
import { watch } from 'node:fs'
import { spawn } from 'node:child_process'
const server=await serve({port:Number(process.env.PORT??4173)})
console.log('HellDesk is clocked in at '+server.url)
let pending=false, running=false, compile=false, timer
function build(){
  if(running){pending=true;return}
  running=true
  const proc=spawn(process.execPath,['scripts/build.mjs',...(compile?['--compile']:[])],{stdio:'inherit'})
  compile=false
  proc.once('exit',status=>{
    running=false
    if(status===0)console.log('Ready to reload.')
    if(pending){pending=false;build()}
  })
}
for(const dir of ['game','web','content','vendor/blood-xr/host'])watch(dir,{recursive:true},(_,name)=>{
  if(!name||/schema\.blood|\.wasm|\.DS_Store/.test(name))return
  compile ||= dir==='game'||dir==='content'
  clearTimeout(timer)
  timer=setTimeout(build,180)
})
