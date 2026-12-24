// Painted directly into local GPU textures at boot. No external font or image requests.
import {keyGlyphs} from './keyboard.js'
import {systems} from '../content/catalog.mjs'
import {problems} from '../content/problems.mjs'
const paper='#e6d8b6', ink='#171a22', red='#f23926', white='#fff4d3', yellow='#ffce40'
const palette = ['#fa4436','#ffce39','#3ce5ef','#ad75ff','#5dfc8a']
const letters='ABCDE'
export const devil=[
  '010000000000010','011000000000110','011100000001110','011111111111110',
  '111111111111111','110011111110011','111000111000111','111000010000111',
  '111111111111111','110111111111011','011000000000110','011101010101110',
  '001110000011100','000011111110000'
]
export function mark(c,x,y,size,color=red){
  c.fillStyle=color
  const k=size/15
  for(const [j,row] of devil.entries())for(let i=0;i<15;i++)if(row[i]==='1')c.fillRect(x+i*k,y+j*k,Math.ceil(k),Math.ceil(k))
}
export function surface(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d',{alpha:true})
}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(c,x,y,a,b,width,color){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function label(c,t,x,y,n,color=white,align='center',max=500,font='monospace'){
  c.font='bold '+n+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y,max)
}
function chip(c,x,y,w,h,color){
  rect(c,x,y,w,h,color)
  rect(c,x+4,y+4,w-8,h-8,'#1b232d')
  for(let n=4;n<h;n+=8){rect(c,x-6,y+n,9,4,'#a69c6e');rect(c,x+w-3,y+n,9,4,'#adac99')}
}
function generator(seed=26493){
  return (n=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return n*(seed/4294967296)}
}
function stamps(){
  const c=surface(2048,2048)
  const names=['HELLCORP','IT DEPARTMENT','RESET?','DEMO','STATUS','POWER','USB','VIDEO',
    'BOARD','CPU','DIMM','GPU','PSU','SSD','FAN','CAUTION   •   LIVE',
    '001-390','PROPERTY OF IT','POWER','SPARE PARTS','OVERDUE','NOTES','MEMO','URGENT',
    'TICKET','GRID','TONER','PAPER','UPS','KEYS','PUSH','H3LL-97',
    'COLD','PRINT','RACK  •  04','PROMISE','HOPE','KNOW','STOP','EXIT',
    'A','B','C','D','E','A','B','C','D','E',
    'EDGE','SWITCH','WORKER','DATA','REBUILD','COFFEE',
    'HAND','DRIVER','SCAN','PASTE','TRACE','REPLACE','OPEN','PRODUCTION']
  for(let i=0;i<64;i++){
    const rand=generator(i+10)
    c.save();c.translate((i%8)*256,(i>>3)*256)
    const name=names[i]
    rect(c,0,0,256,256,ink)
    if(i===0||i===1){
      rect(c,0,0,256,256,'#212027')
      c.save();c.scale(1,2.4);mark(c,12,23,56);c.restore()
      label(c,name,159,139,116,white,'center',169,'Anton, sans-serif')
    }else if(i===2){
      rect(c,0,0,256,256,'#ffdd62')
      label(c,'try',109,61,63,ink,'center',196,'cursive')
      label(c,'DNS!',135,155,102,ink,'center',214,'cursive')
      line(c,51,214,209,205,6,ink)
    }else if(i===3||i===4){
      rect(c,0,0,256,256,'#11101b');mark(c,91,45,74,i===3?red:'#7bdf8e')
      for(let j=0;j<5;j++)rect(c,15,146+j*18,70+rand(152),6,i===3?'#fc484b':'#51d29b')
    }else if(i===16){
      rect(c,0,0,256,256,paper)
      for(let j=10;j<240;j+=5)rect(c,j,22,rand(4)+1,134,ink)
      label(c,'IV-8379-404',128,197,59,ink,'center',215)
    }else if(i>=20&&i<25){
      rect(c,0,0,256,256,['#fff5b5','#e0e4ed','#ebd1a8','#ffb397','#f7fbf8'][i-20])
      rect(c,14,15,228,3,ink)
      label(c,name,16,40,31,i%2===0?ink:'#b23a34','left',216)
      for(let j=0;j<11;j++)rect(c,17,70+j*15,86+rand(139),rand(4)+1.5,'#594d3e')
      line(c,100,216,206,177,6,'#bf341d');line(c,113,170,192,219,5,'#bf341d')
    }else if(i===25){
      rect(c,0,0,256,256,'#222832')
      for(let j=6;j<251;j+=22)for(let x=4;x<252;x+=9)rect(c,x+(j%4),j,6,16,'#060a10')
    }else if(i>=35&&i<39){
      const j=i-35
      const color=['#d64127','#f0b53d','#189e97','#ec4335'][j]
      rect(c,0,0,256,256,paper)
      rect(c,10,10,236,236,ink)
      rect(c,15,15,226,147,color)
      c.save();c.translate(128,86)
      c.fillStyle=ink
      for(let n=0;n<12;n++){c.rotate(Math.PI/6);c.fillRect(-4,44,8,58)}
      c.beginPath();c.arc(0,0,51,0,Math.PI*2);c.fill()
      mark(c,-32,-32,64,paper)
      c.restore()
      rect(c,15,156,226,85,ink)
      const words=[['TEAMWORK','Spread the blame.'],['HANG IN THERE','Until the next layoff.'],['DREAM BIG','Budget small.'],['HAVE YOU TRIED','Turning it off?']][j]
      label(c,words[0],128,186,33,paper,'center',213,'Anton, sans-serif')
      label(c,words[1],128,219,16,color,'center',210)
    }else if(i>=40&&i<=49){
      rect(c,0,0,256,256,i>=45?palette[i-45]:paper)
      label(c,i<45?String(i-39):letters[i-45],128,141,199,ink)
    }else{
      const light=[5,6,7,9,12,13,15,17,18,19,27,28,30,39,58,59].includes(i)
      rect(c,0,0,256,256,i===39?'#116a44':light?(i===15?yellow:paper):ink)
      if(i>=8&&i<=14)rect(c,7,9,242,20,red)
      label(c,name,128,139,128,i===39?white:light?ink:paper,'center',221,'Anton, sans-serif')
    }
    c.restore()
  }
  return c.canvas
}
function legends(){
  const c=surface(1536,768)
  for(const [i,key] of keyGlyphs.entries()){
    const x=(i%16)*96+48,y=(i>>4)*96+50
    label(c,key,x,y,key.length===1?67:42,i===0?'#fff8da':ink,'center',83,'Inter, sans-serif')
  }
  return c.canvas
}
function motherboard(){
  const c=surface(1024,1024), rand=generator(45)
  rect(c,0,0,1024,1024,'#12483e')
  for(let i=0;i<140;i++){
    const x=rand(1030),y=rand(1024),bend=rand(94)+24
    const color=i%4?'#347469':'#b7a774'
    c.save();c.translate(x,y);c.rotate(Math.floor(rand(4))*Math.PI/2)
    for(let j=0;j<5;j++){
      const a=j*4
      line(c,a,0,a,bend,1.2,color)
      line(c,a,bend,a+80,bend+80,1.2,color)
      line(c,a+80,bend+80,a+80,207,1.2,color)
      rect(c,a+79,204,3,3,'#beae6e')
    }
    c.restore()
  }
  for(let i=0;i<184;i++){
    const x=rand(1008),y=rand(1006)
    if(i%8===0)chip(c,x,y,28+rand(39),28+rand(72),'#395352')
    else{
      rect(c,x,y,21,8,'#ced1ac');rect(c,x+4,y,13,8,'#1b2421')
      label(c,'R'+i,x,y+14,8,'#bad6b6','left')
    }
  }
  label(c,'MADE IN BASEMENT B',372,924,20,paper)
  return c.canvas
}
function worktop(){
  const c=surface(1536,768),rand=generator()
  rect(c,0,0,1536,768,'#85492e')
  for(let i=0;i<5200;i++) {
    const x=rand(1800)-300,y=rand(768)
    line(c,x,y,x+rand(796),y+rand(8)-4,rand(2),i%3?'#411e1618':'#ffd58424')
  }
  for(let j=0;j<6;j++)line(c,0,j*149,1536,j*149,1,'#1b0c0788')
  return c.canvas
}
function mat(){
  const c=surface(1536,960)
  rect(c,0,0,1536,960,'#162a2e')
  for(let j=0;j<2;j++){
    for(let x=0;x<1537;x+=24)line(c,x,0,x,960,x%120===0?1.5:1,x%120===0?'#486463':'#294648')
    c.translate(1536,0);c.rotate(Math.PI/2)
  }
  c.resetTransform()
  for(let y=0;y<960;y+=24)line(c,0,y,1536,y,y%120===0?1.5:1,y%120===0?'#486463':'#294648')
  c.lineWidth=2;c.strokeStyle='#91a08c';c.strokeRect(18,18,1500,924)
  for(let i=0;i<150;i++){
    const n=i%10===0?21:9
    rect(c,24+10*i,942-n,1,n,'#9fa78f')
    if(n===21)label(c,String(i/10),24+10*i,909,13,'#b2b8a1')
  }
  rect(c,24,23,320,50,'#17282b');mark(c,30,29,38,'#9eaa92')
  label(c,'HELLCORP   /   ESD 04',87,50,18,'#bccbb7','left')
  for(let i=0;i<3;i++){c.beginPath();c.arc(1354,758,50+i*31,0,Math.PI*2);c.stroke()}
  label(c,'GROUND BEFORE USE',1261,65,20,'#beac73')
  return c.canvas
}
function skyline(){
  const c=surface(1600,700),rand=generator(82)
  const sky=c.createLinearGradient(0,0,0,530)
  sky.addColorStop(0,'#10293f');sky.addColorStop(.65,'#526c88');sky.addColorStop(1,'#ea774c')
  rect(c,0,0,1600,700,sky)
  for(let j=0;j<3;j++)for(let x=0;x<1600;){
    const w=rand(115)+52,h=rand(290)+85+j*12,y=700-h
    rect(c,x,y,w,h,['#33455d','#25334b','#151d30'][j])
    for(let u=x+9;u<x+w-8;u+=13)for(let v=y+9;v<700;v+=16)if(rand()>.44)rect(c,u,v,7,7,rand()>.5?'#fab67d':'#76c5d8')
    x+=w+rand(38)
  }
  return c.canvas
}
function soft(){
  const c=surface(128,128),g=c.createRadialGradient(64,64,0,64,64,63)
  g.addColorStop(0,'#fff');g.addColorStop(.49,'#ffffff81');g.addColorStop(1,'#ffffff00')
  rect(c,0,0,128,128,g)
  return c.canvas
}
export function textures(renderer) {
  for(const [id,fn] of [[2,stamps],[5,motherboard],[6,mat],[7,worktop],[8,skyline],[9,soft],[11,legends]])renderer.setTexture(id,fn())
  const crt=surface(768,544), mini=surface(672,248)
  let last=''
  return (d,force=false,typed='')=>{
    const key=[d.scenario,d.os,d.serial,typed,d.device,d.step,d.ghost,d.network,d.heat,d.pcOn,d.message,d.printTest,d.pages,d.station,d.verified,d.points].join()
    if(!force&&key===last)return
    last=key
    const p=problems[d.job],c=crt
    rect(c,0,0,768,544,'#0b1019')
    if(d.station===0&&(!(d.device&1)||!(d.device&32)||!(d.device&256))){
      const reflection=c.createLinearGradient(0,0,768,544)
      reflection.addColorStop(0,'#313540');reflection.addColorStop(.47,'#13171e');reflection.addColorStop(1,'#25222a')
      rect(c,0,0,768,544,reflection)
      line(c,0,260,322,0,64,'#dbe6fb08')
      if((d.device&1)&&!(d.device&32))label(c,'NO SIGNAL',384,248,48,paper)
    }else{
      const ok=d.verified||d.printTest||d.station===0&&d.device===2047&&d.keyHits===2
      const accent=ok?'#58fa99':red
      const g=c.createRadialGradient(384,236,7,384,236,451)
      g.addColorStop(0,ok?'#163828':'#4d0f16');g.addColorStop(1,'#0d0d16')
      rect(c,0,0,768,544,g)
      label(c,'H E L L C O R P     /     '+systems[d.os][0].toUpperCase(),34,34,17,'#f7dada','left')
      label(c,'[ IT-04 ]',734,34,17,accent,'right')
      line(c,34,58,734,58,1,accent)
      c.shadowBlur=20;c.shadowColor=accent
      mark(c,251,88,266,accent)
      c.shadowBlur=0
      label(c,ok?'SYSTEM ONLINE':d.station===5?'RECOVERY CONSOLE':'SYSTEM ERROR',384,386,55,accent)
      label(c,(ok?'Press any key to regret it.':p.name).toUpperCase(),384,446,24,paper,'center',680)
      if(typed){
        rect(c,34,472,700,56,'#0e131c')
        label(c,'> '+typed.slice(-32)+'_',43,502,29,'#8af6b1','left',676)
      }else label(c,'> '+(d.station===5?'SELECT TO TYPE_':'OPEN TICKET #'+(4100+d.serial)+'_'),384,503,19,accent)
    }
    for(let y=0;y<544;y+=4)rect(c,0,y,768,1,'#00000055')
    renderer.setTexture(3,crt.canvas)
    const m=mini
    rect(m,0,0,672,248,'#07121c')
    if(d.station===4){
      label(m,d.ghost?'FEED ME':d.pages?d.pages+' JOBS':d.jam?'JAM':d.ink?'READY':'NO TONER',336,101,93,d.ghost?red:'#a4fc9e')
      label(m,d.ghost?'666 • SPIRIT DETECTED':'LASER WRAITH 420',336,201,29,'#81d1bd')
    }else{
      label(m,'SYS / 04',31,46,29,'#8bc7d6','left')
      label(m,d.network===255?'HEALTHY':'DEGRADED',640,46,30,d.network===255?'#8bf997':red,'right')
      label(m,d.heat+'°C',36,148,108,d.heat>64?red:'#d7e8c2','left')
      for(let i=0;i<3;i++)rect(m,341,90+i*39,26*d.load[i],26,d.load[i]>d.limit[i]?red:'#49e2cb')
    }
    renderer.setTexture(10,m.canvas)
  }
}
