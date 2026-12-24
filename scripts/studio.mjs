// This function runs inside Chromium on the game's own origin. The scene is the release
// module. Use its public inputs for the movement, snap and test shown on camera.
export async function studio({width,height}){
  const {createFlatControls}=await import('/host/flat/controls.js')
  const {createGLRenderer}=await import('/host/gl/renderer.js')
  const {Simulation}=await import('/js/engine.js')
  const {textures}=await import('/js/textures.js')
  const {surface,mark}=await import('/js/canvas.js')
  const {stories}=await import('/content/stories.mjs')
  const {staff}=await import('/content/people.mjs')
  const {keyGlyphs}=await import('/js/keyboard.js')
  const abi=await import('/host/abi.js')
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  document.body.replaceChildren(canvas)
  const people=new Image()
  people.src='media/staff.webp'
  await Promise.all([people.decode(),...['Anton','Inter','Plex'].map(async family=>{
    const face=new FontFace(family,'url(fonts/'+family.toLowerCase()+'.woff2)',{weight:family==='Inter'?'100 900':'400'})
    document.fonts.add(await face.load())
  })])
  const sim=await Simulation.load(fetch('department.wasm'))
  const gl=await createGLRenderer(canvas)
  const ctl=createFlatControls(canvas,{position:[0,1.36,.66],lookAt:[0,1.1,-.55],fov:.78,distance:1})
  const {x,d}=sim,m=x.input
  const paint=textures(gl)
  const c=surface(width,height)
  c.scale(width/1600,height/900)
  ctl.write(m,width,height,.01)
  sim.frame(.01)
  x.sync(gl)
  gl.prepare(x)
  await gl.ready()
  const h=abi.IN_HANDS+abi.HAND_STRIDE,desk=abi.IN_DESKTOP
  const send=(...args)=>sim.send(...args)
  const fit=(...ids)=>{
    for(const i of ids){
      if(i===6)send('paste')
      send('selectPart',d.tier*7+i+1)
      send('slot',i)
      if(!d.installed[i])throw Error('Failed to prepare slot '+i)
    }
  }
  const connect=()=>{for(let i=0;i<4;i++)send('wire',i)}
  const start=(mode,story)=>{
    sim.start(mode,623,story)
    send('setting',9,0)
    if(d.showHint)send('hint')
  }
  const bench=(...ids)=>{start(11);send('station',1);fit(...ids)}
  const smooth=t=>t*t*(3-2*t)
  const clamp=t=>Math.min(1,Math.max(0,t))
  const mix=(a,b,t)=>a+(b-a)*t
  let shot,count,first,last,index=0,origin,typed,shotTime=0
  const zoom=u=>{
    if(first){
      const p=first.map((a,i)=>mix(a,last[i],u*.55+smooth(u)*.45))
      ctl.place(p[0],p[1],p[2])
      ctl.lookAt(p[3],p[4],p[5])
      ctl.fov=p[6]
    }
    ctl.write(m,width,height,1/24)
    m[desk+abi.DESK_X]=-.989
    m[desk+abi.DESK_Y]=.982
  }
  const down=(a,b,held)=>{
    m[desk+abi.DESK_X]=a*2-1
    m[desk+abi.DESK_Y]=1-b*2
    m[h+abi.HAND_BUTTONS]=m[h+abi.HAND_TOUCHES]=m[desk+abi.DESK_BUTTONS]=held?abi.BTN_TRIGGER:0
    m[h+abi.HAND_TRIGGER]=held?1:0
  }
  const aim=id=>{
    const t=sim.targets().get(id)
    if(!t)throw Error(shot+' '+index+' cannot see '+id+' in '+[...sim.targets().keys()])
    return t
  }
  const drag=(from,to,a,b,arc=.077)=>{
    if(index<a||index>b)return
    if(index===a)origin=aim(from)
    const target=aim(to),u=smooth(clamp((index-a)/(b-a-2)))
    down(mix(origin.x,target.x,u),mix(origin.y,target.y,u)-arc*4*u*(1-u),index<b)
  }
  const tap=(id,at)=>{
    if(index===at){const p=aim(id);down(p.x,p.y,true)}
  }
  window.openShot=keys=>{
    ;[shot,count,first,last]=keys
    index=0
    typed=''
    origin=null
    if(shot==='day'||shot==='mouse')start(0,5)
    if(shot==='fit')bench(0,1,4,5,6)
    if(shot==='trace'){start(5);send('trace')}
    if(shot==='blades')start(4)
    if(shot==='friday')start(2,210)
    if(shot==='copies')start(1,120)
    if(shot==='spirit'){start(9);send('scan')}
    if(shot==='late'){start(11);send('station',0)}
    if(shot==='board')bench()
    if(shot==='silicon')bench(0)
    if(shot==='video')bench(0,1,2)
    if(shot==='supply')bench(0,1,2,3)
    if(shot==='cooler')bench(0,1,2,3,4,5)
    if(shot==='leads')bench(0,1,2,3,4,5,6)
    if(shot==='boot'){bench(0,1,2,3,4,5,6);connect()}
    zoom(0)
    sim.frame(.01,shotTime)
    return [d.scenario,d.station]
  }
  const movement=()=>{
    if(shot==='mouse')drag(182,2,19,44,.055)
    if(shot==='fit'){
      drag(52,62,1,20)
      drag(53,63,23,43)
      if(index===45){connect();send('power')}
    }
    if(shot==='trace'){
      for(let i=0;i<3;i++)drag(140+i,89+d.route[i],2+i*13,13+i*13,.11)
      if(index===42){
        for(let i=0;i<5;i++){
          if(d.plugs[i]!==d.route[i]){send('source',i);send('port',d.route[i]-1)}
          send('clip',i)
        }
      }
    }
    if(shot==='blades'){
      for(let i=0;i<4;i++)drag(149+d.plan[i],110+i,10*i+1,10*i+9,.032)
      tap(114,43)
    }
    if(shot==='friday')typed='status'.slice(0,Math.max(0,Math.floor((index-10)/4)))
    if(shot==='spirit'&&index===14)send('rite',((d.variant+d.caller)%3+1)%3)
    if(shot==='late'){
      for(const [n,key] of [...'SHIFT'].entries())tap(220+keyGlyphs.indexOf(key),10+n*8)
    }
    if(shot==='board')drag(50,60,9,43,.079)
    if(shot==='silicon'){drag(51,61,5,25);drag(52,62,29,49)}
    if(shot==='video'){
      drag(53,63,7,34)
      if(index>=13&&index<27)m[desk+abi.DESK_WHEEL]=index<20?.32:-.32
    }
    if(shot==='supply'){drag(54,64,2,18);drag(55,65,22,41)}
    if(shot==='cooler'){drag(37,61,2,19);drag(56,66,23,44)}
    if(shot==='leads')for(let i=0;i<4;i++)drag(170+i,70+i,13*i+1,13*i+12,.027)
    if(shot==='boot'){
      tap(41,10)
      if(index===27)send('bench')
    }
  }
  const verify=()=>{
    const ok=({
      mouse:d.device===2047,fit:d.pcOn&&d.boot===0,trace:d.clips===31,
      blades:d.rackOn&&d.bays.every((v,i)=>v===d.plan[i]),spirit:d.errors>0,
      board:d.installed[0],silicon:d.installed[1]&&d.installed[2],video:d.installed[3],
      supply:d.installed[4]&&d.installed[5],cooler:d.paste&&d.installed[6],
      leads:d.wires===15,boot:d.points>0
    })[shot]
    if(ok!==undefined&&!ok)throw Error('Shot '+shot+' did not complete. '+JSON.stringify([Array.from(d.installed),d.paste,d.wires,d.message,d.held,d.hovering,d.rackOn,d.bays,d.plan,d.clips,d.plugs,d.route,d.boot]))
  }
  window.advanceShot=(until,draw=true)=>{
    while(index<=until&&index<count){
      zoom(index/(count-1))
      movement()
      shotTime+=1/24
      sim.frame(1/24,shotTime)
      if(index===count-1)verify()
      if(draw&&index===until){
        x.sync(gl)
        paint(d,false,typed)
        gl.begin(x)
        gl.drawFlat(x)
        c.drawImage(canvas,0,0,1600,900)
        graphics(index/(count-1))
        index++
        return c.canvas.toDataURL('image/jpeg',.966).split(',')[1]
      }
      index++
    }
  }
  // Graphics are post-production only. No image is used in place of rendered gameplay.
  const ink='#101016',red='#ff392e',cream='#fff4d9',gold='#ffd768'
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const title=(text,x,y,px,col=cream,w=1400,align='left',font='Anton')=>{
    c.fillStyle=col
    c.font=(font==='Inter'?'790 ':'')+px+'px '+font
    c.textBaseline='middle';c.textAlign=align
    c.fillText(text,x,y,w)
  }
  const mono=(text,x,y,n=27,color=cream,align='left',w=1400)=>title(text,x,y,n,color,w,align,'Plex')
  function shade(u=0,left=0,right=0,down=0){
    const g=c.createRadialGradient(800,441,156,800,444,953)
    g.addColorStop(0,'#0e0a1800')
    g.addColorStop(1,'#0b09154d')
    box(0,0,1600,900,g)
    for(const [size,x,y,a,b] of [[left,0,0,left,0],[right,1600,0,1600-right,0],[down,0,900,0,900-down]]){
      if(!size)continue
      const fog=c.createLinearGradient(x,y,a,b)
      fog.addColorStop(0,'#09090df9')
      fog.addColorStop(.5,'#0a0b12d0')
      fog.addColorStop(1,'#0d0a1100')
      box(0,0,1600,900,fog)
    }
    if(shot==='day'||shot==='late')box(0,0,1600,900,'rgba(0,0,0,'+clamp(1-u*8)+')')
  }
  function tag(label,x,y){
    box(x,y-16,14,32,red)
    mono(label,x+32,y,26)
  }
  function ticket(id,lines,y){
    const t=stories[id],p=staff[t.person]
    const from=1-smooth(clamp(index/8)),w=561,h=201+56*lines.length
    const x=1600-72-w+from*680
    c.save();c.translate(x,y)
    box(11,13,w,h,'#00000055')
    box(0,0,w,h,'#100f16');box(3,3,w-8,h-8,cream)
    box(6,6,w-15,h-15,'#dddacf')
    box(10,10,w-24,51,'#b41828')
    mark(c,26,19,32,cream)
    title('New Support Ticket',74,36,24,'#fff',380,'left','Inter')
    mono('#'+(4101+id),w-35,36,23,'#fff','right')
    const tile=people.naturalWidth/4
    c.drawImage(people,(p.portrait%4)*tile,Math.floor(p.portrait/4)*tile,tile,people.naturalHeight/4,30,87,72,72)
    title(p.name,123,107,27,ink,275,'left','Inter')
    mono(p.role.toUpperCase(),123,141,20,'#464348','left',285)
    box(w-134,101,100,35,'#eabfbb')
    mono('URGENT',w-84,119,20,'#9b1424','center')
    for(const [i,line] of lines.entries())title(line,30,207+i*56,40,ink,w-56,'left','Inter')
    c.restore()
  }
  function field(u){
    box(0,0,1600,900,ink)
    const mid=c.createRadialGradient(849,529,130,780,495,925)
    mid.addColorStop(0,'#2b1920');mid.addColorStop(1,'#07090d')
    box(0,0,1600,900,mid)
    c.save()
    c.globalAlpha=.14
    for(let x=-160;x<=1600;x+=65)box(x+((u*35)%65),0,1,900,'#db6067')
    for(let y=-65;y<=900;y+=65)box(0,y+u*15,1600,1,'#db6067')
    c.restore()
    for(let i=0;i<14;i++){
      const x=(i*149+u*43)%1600,y=(i*131+900-u*(84+i*5))%900
      box(x,y,3+i%3,4+i%3,'#f34c2e90')
    }
  }
  const introTime={fit:['09:12','BUILD A PC.'],trace:['10:54','TRACE THE CABLES.'],blades:['12:01','SKIP LUNCH.']}
  const labels={board:'01   MAINBOARD',silicon:'02   CPU + MEMORY',video:'03   GRAPHICS',supply:'04   POWER + STORAGE',cooler:'05   PASTE + COOLING',leads:'06   POWER LEADS'}
  function graphics(u){
    c.save()
    const move=1-smooth(clamp(index/7))
    if(shot==='day'){
      shade(u,965)
      c.save();c.translate(88,move*41)
      c.globalAlpha=clamp(index/6)
      mark(c,4,184,51,red)
      mono('HELLCORP   /   ORIENTATION',80,210)
      title('WELCOME TO',0,350,149,cream,657)
      title('YOUR NEW JOB.',0,509,149,red,706)
      if(index>16)mono('EMPLOYEES    1,402',5,653,31)
      if(index>28)mono('IT STAFF         1',5,703,31,gold)
      c.restore()
    }else if(shot==='mouse'){
      shade(u,0,585)
      ticket(5,['“My wireless mouse','isn’t plugged in.”'],276)
    }else if(shot==='easy'){
      field(u)
      c.translate(800,452)
      c.transform(1,0,-.074,1,0,0)
      c.scale(1.035-.05*u,1.035-.05*u)
      title('THAT WAS THE EASY ONE.',0,0,169,cream,1362,'center')
      box(-647,130,1294,12,red)
    }else if(introTime[shot]){
      shade(u,0,0,256)
      const [time,action]=introTime[shot],x=70-110*move
      box(x,745,140,74,'#bc1727')
      mono(time,x+70,783,36,cream,'center')
      title(action,x+165,782,72)
    }else if(shot==='friday'){
      shade(u,0,698);ticket(210,['“Production is down,','but nobody knows','who deployed.”'],245)
    }else if(shot==='copies'){
      shade(u,0,630);ticket(120,['“I accidentally printed','14,000 copies.”'],255)
    }else if(shot==='spirit'){
      shade(u,0,0,286)
      if(index>=6){
        box(502,725,598,91,'#110d13fb')
        title('THE PRINTER HAS DEMANDS.',801,775,51,cream,560,'center')
      }
    }else if(shot==='title'){
      field(u)
      c.save();c.translate(800,450)
      const ratio=1+.09*move+.03*u
      c.scale(ratio,ratio)
      c.transform(1,0,-.079,1,0,0)
      title('IT DEPARTMENT',0,-153,183,cream,1007,'center')
      title('FROM HELL',-6,81,263,red,1010,'center')
      c.restore()
      mono('PLAY FREE   /   OPEN SOURCE   /   WEBXR',800,751,29,cream,'center')
      if(index>=42){
        c.save()
        c.translate(1326,593);c.rotate(-.152)
        const z=1+.63*Math.pow(1-clamp((index-42)/3),2)
        c.scale(z,z)
        box(-137,-75,274,150,ink);box(-132,-70,264,140,gold);box(-124,-62,248,124,ink)
        mono('ROOT CAUSE',0,-35,26,gold,'center')
        title('DNS',0,20,68,gold,242,'center')
        c.restore()
      }
      if(index>85)box(0,0,1600,900,'rgba(0,0,0,'+clamp((index-85)/6)+')')
    }else if(shot==='late'){
      shade(u,964)
      c.globalAlpha=clamp(index/8)
      tag('IT DEPARTMENT FROM HELL',88,339)
      title('AFTER HOURS',80,464,145,cream,744)
      mono('ASMR MODE    /    22:14',89,591,29,gold)
    }else if(labels[shot]){
      shade(u)
      const w=labels[shot].length*16.2+53
      box(60,750,w,71,'#0f1019f1')
      box(60,750,9,71,red)
      mono(labels[shot],90,785,26)
    }else if(shot==='boot'){
      const done=index>29
      shade(u,0,0,done?303:0)
      if(done){
        title('IT BOOTS.',77,739,95,cream,490)
        mono(d.points+' PTS   /   '+d.temp+' °C   /   '+d.watts+' W',83,820,25,gold)
      }
      if(index>61)box(0,0,1600,900,'rgba(0,0,0,'+clamp((index-61)/12)+')')
    }
    c.restore()
  }
}
