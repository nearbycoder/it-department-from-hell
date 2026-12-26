import {mark,surface} from './canvas.js'
import {bit,layers,money,objectName,countdown} from './cases.js'
import {staff} from '../content/people.mjs'
import {messages} from '../content/contract.mjs'

// The tablet is a real 74 cm wide, two-sided-in-use display on a movable arm.
// All targets are at least 34 mm high. The hand beam provides a cursor without
// dirtying the texture every frame. Page breaks never split a control.
const W=1200,H=800,L=30,bodyWidth=W-L*2
const black='#e8ecef',paper='#e8ecef',back='#14181d',bar='#0c0f12',plate='#20262d',gray='#262d35',red='#f0b64c',lime='#1f7a4d',dim='#8f9aa5'
export class Tablet{
  constructor(renderer){
    this.c=surface(W,H)
    this.renderer=renderer
    this.page=0
    this.pages=1
    this.boxes=[]
    this.people=new Image()
    this.people.src='media/staff.webp'
    this.people.onload=()=>{this.dirty=true}
    this.dirty=true
  }
  rect(x,y,w,h,color){
    this.c.fillStyle=color
    this.c.fillRect(x,y,w,h)
  }
  write(text,x,y,size=32,ink=black,width=1120,align='left',face='Inter',weight=700){
    const c=this.c
    c.textBaseline='middle'
    c.font=weight+' '+size+'px '+face+', sans-serif'
    c.textAlign=align;c.fillStyle=ink
    c.fillText(String(text),x,y,width)
  }
  lines(text,width,size){
    const c=this.c
    c.font='600 '+size+'px Inter, sans-serif'
    const out=[]
    for(const piece of text.split('\n')){
      let line=''
      for(const word of piece.split(' ')){
        const next=line?line+' '+word:word
        if(c.measureText(next).width>width&&line){out.push(line);line=word}
        else line=next
      }
      out.push(line)
    }
    return out
  }
  key(x,y,w,h,label,run,tone='',detail=''){
    const active=tone==='active',main=tone==='main'||tone==='alert'
    const c=this.c
    c.fillStyle=active?lime:tone==='alert'?'#a8322a':main?red:tone==='term'?'#0c0f12':tone==='warn'?'#6b4a17':tone==='value'?back:'#2d353e'
    c.beginPath();c.roundRect(x+1,y+2,w-2,h-3,12);c.fill()
    if(tone!=='value'){c.strokeStyle='rgba(255,255,255,.10)';c.lineWidth=2;c.stroke()}
    const text=main&&tone!=='alert'?'#14181d':'#f4f6f8'
    const center=x+w/2
    this.write(label,center,y+h/2+(detail?-13:2),31,text,w-20,'center')
    if(detail)this.write(detail,center,y+h/2+20,25,main&&tone!=='alert'?'#3a2f18':'#a9b3bd',w-20,'center','Inter',500)
    if(run)this.boxes.push({x,y,w,h,run})
  }
  measure(row){
    switch(row.kind){
      case 'buttons':return row.items.some(b=>b.detail)?91:72
      case 'header':return 50
      case 'meter':return 79
      case 'terminal':return 0
      case 'topology':return 129
      case 'bars':return 134
      case 'grid':return 67*Math.ceil(row.data.length/3)
      case 'person':
        row.lines=this.lines(row.body,bodyWidth-176,30)
        return Math.max(123,64+row.lines.length*35)
      case 'text':
        row.lines=this.lines(row.body,bodyWidth-52,31)
        return row.lines.length*38+28
      default:return 0
    }
  }
  paint(row,y,h){
    const width=bodyWidth
    switch(row.kind){
      case 'buttons':{
        const w=(width+10)/row.items.length
        row.items.forEach((v,i)=>this.key(L+w*i,y,w-10,h-12,v.label,v.run,v.tone,v.detail))
        break
      }
      case 'header':this.write(row.body,L,y+22,33,red,width);break
      case 'text':{
        let color=black
        const bg={good:'#1c4a35',warn:'#5a3d14',mono:'#0f1317',output:'#0a0d10',callout:plate}[row.tone]
        if(bg)this.rect(L,y,width,h-8,bg)
        if(row.tone==='output')color='#a2fdba'
        row.lines.forEach((line,j)=>this.write(line,L+16,y+29+j*38,31,color,width-36,'left','Inter',600))
        break
      }
      case 'person':{
        const v=staff[row.n],im=this.people,i=v.portrait
        this.rect(L,y+3,108,108,bar)
        if(im.naturalWidth){
          const s=im.naturalWidth/4,t=im.naturalHeight/4
          this.c.drawImage(im,s*(i%4),Math.floor(i/4)*t,s,t,L+3,y+6,102,102)
        }
        this.write(v.name+'   /   '+(row.sub||v.role),L+136,y+23,27,red,width-150)
        row.lines.forEach((line,j)=>this.write(line,L+136,y+65+j*35,30,black,width-150))
        break
      }
      case 'grid':
        row.data.forEach(([key,value],i)=>{
          const x=L+i%3*(width/3),v=y+Math.floor(i/3)*67
          this.rect(x,v,width/3-6,61,gray)
          this.write(key,x+12,v+32,24,dim,150,'left','Inter',500)
          this.write(value,x+width/3-20,v+32,29,black,187,'right')
        })
        break
      case 'meter':
        this.write(row.name,L,y+20,27,black,840)
        this.write(row.value+' / '+row.max+row.unit,W-L,y+20,27,red,268,'right')
        this.rect(L,y+41,width,22,gray)
        this.rect(L,y+41,width*Math.min(row.value/row.max,1),22,'#4fae82')
        break
      case 'bars':{
        const dx=width/row.data.length
        this.rect(L,y,width,h-9,bar)
        row.data.forEach((v,i)=>{
          const x=L+(i+.5)*dx,top=row.limit?.[i]
          const color=top!==undefined&&v>top?'#ff8868':'#81efc0'
          this.write(v+(top===undefined?'':' / '+top),x,y+21,30,color,dx-9,'center','Plex')
          const bar=Math.max(2,54*v/row.max)
          this.rect(x-dx*.31,y+85-bar,dx*.62,bar,color)
          this.write(row.labels[i],x,y+104,26,paper,dx-6,'center','Plex')
        })
        break
      }
      case 'topology':
        layers.forEach((label,i)=>{
          const x=L+i%4*width/4,v=y+Math.floor(i/4)*62,ok=bit(row.mask,i)
          this.rect(x,v,width/4-6,56,ok?lime:'#a8322a')
          this.write(label+'  '+(ok?'OK':'FAIL'),x+14,v+29,26,'#fff',width/4-35)
        })
        break
    }
  }
  repaint(model,d,state){
    const c=this.c
    this.boxes.length=0
    this.rect(0,0,W,H,back)
    this.rect(0,0,W,83,bar)
    mark(c,21,12,63,'#ff423b')
    this.write(model.title,104,43,36,paper,515)
    const time=d.mode===2?countdown(Math.max(0,480-d.seconds)):money(d.cash)
    this.write('♥ '+d.patience+'  /  UP '+d.uptime+'%  /  '+time,W-L,43,30,paper,520,'right','Plex')
    const pages=[[]]
    let y=100
    for(const row of model.rows){
      const h=this.measure(row)
      if(!h)continue
      if(y+h>625&&y>100){pages.push([]);y=100}
      pages.at(-1).push([row,y,h])
      y+=h
    }
    this.pages=pages.length
    this.page=Math.min(this.pages-1,Math.max(0,this.page))
    for(const row of pages[this.page])this.paint(...row)
    this.rect(0,628,W,61,bar)
    const caption=state.dispatch?.caption
    this.write(caption?'DISPATCH   '+caption:state.feedback||objectName(d.held||d.hovering,d)||messages[d.message]||'Trigger or pinch to choose. A / X opens the ticket.',L,660,26,'#f0d9a8',W-60)
    this.rect(0,689,W,111,'#0c0f12')
    if(state.closing){
      this.key(18,704,330,74,'Skip','!home','main')
      this.renderer.setTexture(4,c.canvas)
      this.dirty=false
      return
    }else if(state.paused){
      this.key(18,704,145,74,'Pause','@pause')
      this.key(173,704,175,74,'Guide','@guide')
      this.key(358,704,185,74,'Settings','@settings')
      this.key(553,704,194,74,'Games','@modes')
    }else{
      this.key(18,704,145,74,'Apps','@home')
      this.key(173,704,175,74,d.stage?'Report':'Ticket','@ticket','main')
      this.key(358,704,185,74,'Stations','@stations')
      this.key(553,704,194,74,'Controls','@equipment')
    }
    this.key(757,704,160,74,state.paused?'Resume':'Center',state.paused?'!resume':'!center')
    if(this.pages>1){
      this.key(930,704,70,74,'‹','!page -1')
      this.write((this.page+1)+'/'+this.pages,1054,745,29,black,90,'center')
      this.key(1110,704,70,74,'›','!page 1')
    }else if(state.paused)this.key(930,704,250,74,'Recenter','!center')
    else this.key(930,704,250,74,d.disasters?'Disasters':'Settings',d.disasters?'@incidents':'@settings',d.disasters?'alert':'')
    this.renderer.setTexture(4,c.canvas)
    this.dirty=false
  }
  hit(u,v){
    const x=u*W/1000,y=v*H/1000
    return this.boxes.find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h)?.run
  }
}
