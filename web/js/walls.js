// What the building is covered with, and what somebody wrote on it: the pictures from scripts/surfaces, a ticker
// that counts from nought, and a whiteboard in a marker hand of its own, so it looks the same on every device.
import {surface,mark} from './canvas.js'
export const CARPET=25,TILE=26,CLOTH=27,SIGN=28,BOARD=29

/** Fetches the surfaces. Until they arrive, or if they never do, things are the plain colour of their paint. */
export function dress(renderer){
  renderer.setTexture(BOARD,whiteboard())
  return Promise.all([['carpet',CARPET],['tile',TILE],['cloth',CLOTH]].map(async([name,id])=>{
    try{
      const r=await fetch('surfaces/'+name+'.webp')
      if(!r.ok)return
      renderer.setTexture(id,await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}))
    }catch{}
  }))
}

const boasts=['0 DAYS SINCE THE LAST INCIDENT','47 TICKETS AHEAD OF YOU','SMILING IS BEING MEASURED','EXIT CLOSED FOR YOUR CONVENIENCE','0 DAYS SINCE THE LAST INCIDENT','LUNCH HAS BEEN ACQUIRED','YOUR CALL IS A BURDEN TO US']
export function headline(d){
  if(d.disasters&&!d.chill)return ['THIS IS NOT A DRILL. DRILLS COST MONEY',true]
  if(d.lesson&&d.mode===14)return ['WELCOME, NEW HUMAN RESOURCE',false]
  return [boasts[(d.done||0)%boasts.length],false]
}
/** Repaints the ticker when it has something else to say. */
export function ticker(renderer){
  const c=surface(1536,160)
  let shown=''
  return d=>{
    const [text,bad]=headline(d)
    if(text===shown)return
    shown=text
    c.fillStyle='#070808';c.fillRect(0,0,1536,160)
    c.font='700 80px Silkscreen, monospace';c.textBaseline='middle';c.textAlign='center'
    const wide=c.measureText(text).width,k=Math.min(1,1440/wide)
    c.save();c.translate(768,78);c.scale(k,1);c.fillStyle=bad?'#ff5a3c':'#ffb347';c.fillText(text,0,0);c.restore()
    // The gaps between the lamps.
    c.fillStyle='rgba(7,8,8,.62)'
    for(let x=0;x<1536;x+=8)c.fillRect(x,0,2,160)
    for(let y=0;y<160;y+=8)c.fillRect(0,y,1536,2)
    renderer.setTexture(SIGN,c.canvas)
  }
}

// Capitals as strokes on a grid four wide and six high. A letter is written the way a tired person writes it.
const strokes={A:'06 20 46|14 34',B:'06 00 30 42 33 03|33 44 36 06',C:'41 20 01 05 26 45',D:'00 06 26 44 42 20 00',E:'40 00 06 46|03 33',F:'40 00 06|03 33',G:'41 20 01 05 26 45 43 23',H:'00 06|40 46|03 43',I:'20 26',J:'40 45 26 05',K:'00 06|40 03 46',L:'00 06 46',M:'06 00 23 40 46',N:'06 00 46 40',O:'20 01 05 26 45 41 20',P:'06 00 30 42 33 03',Q:'20 01 05 26 45 41 20|34 46',R:'06 00 30 42 33 03|23 46',S:'41 20 01 13 34 45 26 05',T:'00 40|20 26',U:'00 05 26 45 40',V:'00 26 40',W:'00 16 22 36 40',X:'00 46|40 06',Y:'00 23 40|23 26',Z:'00 40 06 46',0:'20 01 05 26 45 41 20',1:'11 20 26',2:'01 20 41 06 46',3:'00 40 23 44 26 05',4:'30 04 44|30 36',5:'40 00 02 32 44 26 06',6:'40 13 04 26 45 33 04',7:'00 40 16',8:'23 02 20 42 23 04 26 44 23',9:'06 33 42 20 02 13 42','?':'01 20 41 23 24|26 26','!':'20 24|26 26','.':'16 16',',':'15 07','-':'13 33','=':'12 32|14 34',"'":'20 11','/':'40 06','%':'00 00|40 06|46 46','#':'10 06|40 36|02 42|04 44',':':'12 12|15 15','>':'01 43 05','(':'30 11 15 36',')':'10 31 35 16','&':'46 11 20 31 04 26 44'}
function whiteboard(){
  const W=2048,H=1126,c=surface(W,H)
  let seed=404
  const r=(n=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed/4294967296-.5)*n}
  c.fillStyle='#e9ebea';c.fillRect(0,0,W,H)
  // Everything that was ever wiped off, more or less.
  for(let i=0;i<60;i++){const x=W/2+r(W),y=H/2+r(H),g=c.createRadialGradient(x,y,0,x,y,180);g.addColorStop(0,'rgba('+['70,90,140','150,70,60','80,80,84'][i%3]+',.045)');g.addColorStop(1,'rgba(80,90,120,0)');c.fillStyle=g;c.fillRect(x-180,y-180,360,360)}
  const draw=(points,color,w=8)=>{
    c.strokeStyle=color;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.globalAlpha=.9;c.beginPath()
    points.forEach(([x,y],i)=>{
      if(!i)return c.moveTo(x,y)
      const [a,b]=points[i-1];c.quadraticCurveTo((a+x)/2+r(7),(b+y)/2+r(7),x+.1,y+.1)
    })
    c.stroke();c.globalAlpha=1
  }
  const write=(text,x,y,h,color,w=h/9)=>{
    const u=h/6;let at=x
    for(const ch of text){
      if(ch===' '){at+=u*3.2;continue}
      const lift=r(u*.7),wide=u*(.78+r(.08))
      for(const line of (strokes[ch]??'').split('|'))if(line)draw(line.split(' ').map(p=>[at+p[0]*wide+r(u*.35),y+p[1]*u+lift+r(u*.35)]),color,w)
      at+=u*(ch==='I'||ch==='.'||ch==="'"||ch===','||ch==='!'?3.0:4.35)
    }
    return at
  }
  const box=(x,y,w,h,color)=>draw([[x,y],[x+w,y+r(12)],[x+w+r(12),y+h],[x+r(12),y+h+r(9)],[x-3,y-8]],color,7)
  const arrow=(x,y,a,b,color)=>{draw([[x,y],[a,b]],color,7);const t=Math.atan2(b-y,a-x);for(const s of [2.6,-2.6])draw([[a,b],[a+Math.cos(t+s)*34,b+Math.sin(t+s)*34]],color,7)}
  const blue='#1f3b8c',red='#b32a22',green='#1f7a45',black='#23262b'
  write('ROOT CAUSE ANALYSIS',90,70,84,black);draw([[88,184],[560,176],[1130,188]],red,9)
  box(110,262,590,128,blue);write('IS IT PLUGGED IN?',142,300,50,blue)
  arrow(300,404,300,520,blue);write('YES',330,436,40,green);arrow(712,326,868,326,blue);write('NO',756,258,40,red)
  box(884,262,300,128,red);write('USER',938,296,60,red)
  box(110,536,590,128,blue);write('ARE THEY LYING?',150,574,50,blue)
  arrow(712,596,878,430,blue);write('YES',800,540,40,green);arrow(300,678,300,790,blue);write('NO',330,712,40,red)
  box(110,806,590,128,blue);write('LOOK AGAIN.',188,842,54,blue)
  draw([[712,870],[1052,858],[1036,408]],blue,7);for(const s of [-1,1])draw([[1036,408],[1036+s*22,438]],blue,7)
  // The chart that was meant to go down.
  write('TICKETS LEFT',1330,80,54,black)
  draw([[1330,190],[1334,640],[1930,634]],black,8)
  draw([[1350,560],[1440,520],[1500,540],[1600,420],[1680,440],[1780,300],[1900,190]],red,11);arrow(1840,238,1912,180,red)
  for(let i=0;i<6;i++)draw([[1360+i*96,230+i*62],[1404+i*96,258+i*62]],green,6)
  write('PLAN',1830,520,34,green);write('ACTUAL',1560,250,38,red)
  mark(c,1420,760,190,'rgba(178,42,34,.9)');write('OUR VALUES:',1660,770,38,black);write('1 BLAME',1660,836,38,black);write('2 REBOOT',1660,902,38,black);write('3 LUNCH',1660,968,38,black)
  write('DO NOT ERASE',690,960,58,red);write('(SINCE 2009)',742,1046,34,red)
  return c.canvas
}
