// Optional. Re-cut raw studio takes from an untracked directory, or use the ready-to-play MP3s.
import {readdirSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
const source=process.argv[2]||'.local/sound'
const dest='web/media/sfx'
mkdirSync(dest,{recursive:true})
const takes={
  keys:['keys',.06,.26,2],key2:['keys',.8,.29,2],key3:['keys',1.73,.38,0],
  snap:['snap',.19,.51,10],plug:['plug',.25,.52,3],driver:['driver',.2,.98,4],
  drive:['hdd',4.15,.85,1],power:['power',.01,3.14,5],switch:['switch',.41,.63,0],
  alert:['alert',.17,1.43,2],printer:['printer',.28,5.42,0],sparks:['sparks',0,1.59,9],
  fans:['fans',0,16,10],coffee:['pour',.1,4.29,3],paper:['paper',.33,1,0],stamp:['stamp',.062,.77,0]
}
for(const [name,[input,from,length,db]] of Object.entries(takes)){
  const dir=join(source,input)
  const file=join(dir,readdirSync(dir).find(n=>n.endsWith('.wav')))
  const fade=name==='fans'?.07:Math.min(.1,length*.15)
  const mix='volume='+db+'dB,afade=t=in:d=0.003,afade=t=out:st='+(length-fade)+':d='+fade
  execFileSync('ffmpeg',['-y','-v','error','-ss',String(from),'-i',file,'-t',String(length),'-af',mix,'-map_metadata','-1','-ar','44100','-ac','1','-codec:a','libmp3lame','-q:a','2',join(dest,name+'.mp3')])
}
