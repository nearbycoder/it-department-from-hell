// Runs inside Chrome, in the game itself. A pair of robot arms plays with an emulated headset while the
// clock only moves when the camera is ready, so every frame of a trailer is the game being played.

/** Before the page loads: time that can be stopped. */
export function clapper(){
  const native={raf:requestAnimationFrame.bind(window),set:setTimeout.bind(window),now:performance.now.bind(performance)}
  let on=false,now=0,id=1e7,timers=[]
  const queue=new Map()
  window.requestAnimationFrame=f=>on?(queue.set(++id,f),id):native.raf(f)
  const cancel=cancelAnimationFrame.bind(window)
  window.cancelAnimationFrame=k=>queue.delete(k)||cancel(k)
  window.setTimeout=(f,ms=0,...rest)=>on?(timers.push([now+ms,f,rest]),++id):native.set(f,ms,...rest)
  performance.now=()=>on?now:native.now()
  window.clapper={
    start(){now=native.now();on=true},
    rest:()=>new Promise(r=>native.set(r,0)),
    tick(ms){
      now+=ms
      const due=timers.filter(t=>t[0]<=now)
      timers=timers.filter(t=>t[0]>now)
      for(const [,f,rest] of due)f(...rest)
      const list=[...queue.values()];queue.clear()
      for(const f of list)f(now)
    }
  }
}

export async function direct({width,height,films}){
  const {surface}=await import('/js/canvas.js')
  const {stories}=await import('/content/stories.mjs')
  const {disasters,staff}=await import('/content/people.mjs')
  const {Foley}=await import('/js/audio.js')
  const {sim,rt,sound}=shift,d=sim.d,r=robot,c=surface(width,height),film=c
  film.scale(width/1600,height/900)
  c.imageSmoothingQuality='high'
  r.gentle=true
  headset.fovy=1.12
  const story=(type,person)=>stories.findIndex(s=>s.type===type&&(person===undefined||s.person===person))
  const who=name=>staff.findIndex(p=>p.name.startsWith(name))
  const trouble=(name,age=0,also)=>{const at=k=>disasters.findIndex(e=>e.id===k),n=at(name),ages=Array(15).fill(0);ages[n]=age;patch({disasters:1<<n|(also?1<<at(also):0),lastDisaster:n,chill:0,incidentAge:ages})}
  const patch=changes=>{
    const keys=Object.keys(d),data=sim.snapshot(),lists=keys.findIndex(k=>typeof d[k]!=='number')
    for(const [k,value] of Object.entries(changes)){
      if(typeof value==='number'){data[keys.indexOf(k)]=value;continue}
      let at=lists
      for(const other of keys.slice(lists)){if(other===k)break;at+=d[other].length}
      value.forEach((n,i)=>data[at+i]=n)
    }
    if(!sim.restore(data))throw Error('Refused '+JSON.stringify(changes))
  }
  const pause=ms=>r.wait(()=>false,ms)
  const put=async(i,id,to,options={})=>{if(!await r.grab(i,id))throw Error(shot.name+': could not pick up '+id);await r.carry(i,to,{done:()=>!d.held,pause:90,...options});await r.drop(i)}

  // Every sound is written down with its time and its dice, and performed again for the file afterwards.
  const score=[]
  let clock=0,filmed=0,burning=0,shot
  const dice=seed=>()=>{seed=seed*16807%2147483647;return seed/2147483647}
  const nothing=new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:nothing,apply:()=>nothing,set:()=>true})
  const roll=(seed,f)=>{const old=Math.random;Math.random=dice(seed);try{return f()}finally{Math.random=old}}
  clearTimeout(sound.living);clearInterval(sound.crackling)
  sound.ctx=new Proxy({},{get:(_,k)=>k==='currentTime'?clock:k==='state'?'running':k==='sampleRate'?48000:nothing})
  for(const name of ['cue','speak','event','play','burn','settings','listen']){
    const real=sound[name].bind(sound)
    sound[name]=(...args)=>{
      const kept=args.map(a=>a===d?{sfx:d.sfx,message:d.message,volume:100,mode:d.mode,station:d.station,pcOn:d.pcOn,layout:d.layout,deskHeight:d.deskHeight}:a?.subarray?Array.from(a):a)
      if(name==='listen'&&filmed%6)return
      if(name==='burn'){if(args[0]===burning)return;burning=args[0]}
      score.push([clock,name,kept,1+score.length*7919])
      if(name==='cue'||name==='speak')return roll(score.at(-1)[3],()=>real(...args))
    }
  }

  const between=(a,b,u)=>a.map((n,i)=>n+(b[i]-n)*u),smooth=t=>t*t*(3-2*t),clamp=t=>Math.max(0,Math.min(1,t))
  const face=(p,t)=>{
    const dx=t[0]-p[0],dy=t[1]-p[1],dz=t[2]-p[2],yaw=Math.atan2(-dx,-dz)/2,pitch=Math.atan2(dy,Math.hypot(dx,dz))/2
    headset.position.set(...p)
    headset.quaternion.set(Math.sin(pitch)*Math.cos(yaw),Math.cos(pitch)*Math.sin(yaw),-Math.sin(pitch)*Math.sin(yaw),Math.cos(pitch)*Math.cos(yaw))
  }
  const hands=(left,right)=>{
    for(const [i,p] of [left,right].entries()){const h=headset.controllers[i?'right':'left'];h.position.set(...p);h.quaternion.set(shot.tilt??-.17,i?.10:-.10,0,.98);h.updateButtonValue('trigger',0);h.updateButtonValue('squeeze',0)}
  }
  const home=[[-.24,.98,-.16],[.24,.98,-.16]]
  const swat=async ms=>{
    const h=Array.from(sim.x.input.slice(8,11)),end=performance.now()+ms
    for(let k=0;performance.now()<end;k++){
      for(const i of [0,1]){
        const s=i?1:-1,a=k/6.4+i*1.5,at=[h[0]+s*(.22+.24*Math.sin(a)),h[1]-.10+.13*Math.sin(k/15+i),h[2]-.48-.10*Math.cos(k/19)],now=r.palm(i).tip,p=headset.controllers[i?'right':'left'].position
        p.set(p.x+(at[0]-now[0])*.4,p.y+(at[1]-now[1])*.4,p.z+(at[2]-now[2])*.4)
      }
      await r.frame()
    }
  }
  const douse=async ms=>{
    const end=performance.now()+ms,p=headset.controllers.left.position
    for(let k=0;d.flames&&performance.now()<end;k++){
      const at=[-.10+.10*Math.sin(k/9),1.14+.04*Math.sin(k/5),-.04],now=r.palm(0).pinch
      p.set(p.x+(at[0]-now[0])*.2,p.y+(at[1]-now[1])*.2,p.z+(at[2]-now[2])*.2)
      await r.frame()
    }
  }
  const thump=async times=>{
    const p=headset.controllers.right
    const go=async(to,speed)=>{for(let k=0;k<70;k++){const n=r.palm(1).pinch,v=to.map((x,i)=>x-n[i]),far=Math.hypot(...v);if(far<.025)return;const s=Math.min(1,speed/far);p.position.set(p.position.x+v[0]*s,p.position.y+v[1]*s,p.position.z+v[2]*s);await r.frame()}}
    p.updateButtonValue('squeeze',1)
    for(let k=0;k<times;k++){await go([.08,1.38,-.24],.030);await pause(90);await go([.10,1.06,-.46],.085);await pause(260)}
    p.updateButtonValue('squeeze',0)
  }
  const bench=(...ids)=>{
    sim.start(11,623)
    sim.send('station',1)
    for(const i of ids){if(i===6)sim.send('paste');sim.send('selectPart',d.tier*7+i+1);sim.send('slot',i)}
  }
  const scenes=films({sim,d,r,pause,put,story,who,trouble,patch,bench,swat,douse,thump,home})

  window.reel={
    score,
    list:film=>scenes[film].map(s=>s.name),
    async open(film,name){
      shot=scenes[film].find(s=>s.name===name)
      shift.panel='';shift.feedback=''
      sound.hush=()=>{sound.lips=null}
      sound.lips=null
      const [a]=shot.eye
      face(a.slice(0,3),a.slice(3));hands(...(shot.hands??home))
      shot.set()
      if(d.mode!==11)sim.send('setting',0,shot.calm===false?0:1)
      if(d.showHint&&d.mode!==11)sim.send('hint')
      // People walk in and settle before the camera rolls.
      const heard=score.length
      rt.gl.drawXR=()=>{}
      for(let i=0;i<(shot.lead??110);i++){clapper.tick(1000/60);if(i%8===0)await clapper.rest()}
      await clapper.rest()
      score.length=heard
      if(shot.ready)shot.ready()
      this.error=null;filmed=0
      this.done=Promise.resolve(shot.play?.()).catch(e=>{this.error=e.stack})
      return shot.frames
    },
    async frame(i,draw,plain=false){
      const u=i/(shot.frames-1),k=shot.even?u:smooth(u)*.7+u*.3
      const sway=[.0035*Math.sin(clock*1.9),.003*Math.sin(clock*2.7+1),0]
      const p=between(shot.eye[0],shot.eye[1]??shot.eye[0],k)
      face(p.slice(0,3).map((n,j)=>n+sway[j]),p.slice(3))
      let out
      for(let half=0;half<2;half++){
        clock+=1/60;filmed++
        delete rt.gl.drawXR
        if(!half||!draw)rt.gl.drawXR=()=>{}
        clapper.tick(1000/60)
        if(half&&draw){c.drawImage(rt.canvas,0,0,1600,900);if(!plain)letters(i);out=film.canvas.toDataURL('image/jpeg',.96).split(',')[1]}
        await clapper.rest()
      }
      if(this.error)throw Error(this.error)
      return out??''
    },
    /** Performs the score again, into a file. */
    async listen(seconds){
      const ctx=new OfflineAudioContext(2,Math.ceil(seconds*48000),48000),f=new Foley(true)
      // To the desk it is always now. The whole score is laid out before a note of it is heard.
      let now=0
      f.level=1
      await f.start(new Proxy(ctx,{get:(_,k)=>k==='currentTime'?now:k==='state'?'running':k==='resume'?async()=>{}:typeof ctx[k]==='function'?ctx[k].bind(ctx):ctx[k]}))
      clearTimeout(f.living)
      let flames=0,crackle=0
      const burn=until=>{for(;crackle<until;crackle+=.38){now=crackle;f.burning=-1;roll(1+Math.round(crackle*991),()=>f.burn(flames));clearInterval(f.crackling)}}
      for(const [t,name,args,seed] of score){
        if(t>=seconds)break
        if(flames)burn(t)
        now=t
        if(name==='burn'){flames=args[0];crackle=t;continue}
        if(name==='settings')args[1]=false
        roll(seed,()=>f[name](...args))
      }
      if(flames)burn(seconds)
      const b=await ctx.startRendering(),n=b.length,bytes=new DataView(new ArrayBuffer(44+n*4)),text=(o,s)=>[...s].forEach((x,i)=>bytes.setUint8(o+i,x.charCodeAt(0)))
      text(0,'RIFF');bytes.setUint32(4,36+n*4,true);text(8,'WAVEfmt ');bytes.setUint32(16,16,true);bytes.setUint16(20,1,true);bytes.setUint16(22,2,true);bytes.setUint32(24,48000,true);bytes.setUint32(28,192000,true);bytes.setUint16(32,4,true);bytes.setUint16(34,16,true);text(36,'data');bytes.setUint32(40,n*4,true)
      const l=b.getChannelData(0),q=b.getChannelData(1)
      for(let i=0;i<n;i++){bytes.setInt16(44+i*4,Math.max(-1,Math.min(1,l[i]))*32767,true);bytes.setInt16(46+i*4,Math.max(-1,Math.min(1,q[i]))*32767,true)}
      const blob=new Blob([bytes.buffer]),url=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)})
      return url.split(',')[1]
    }
  }

  // Words are added in the edit. Nothing else is.
  const ink='#0c0d10',red='#e8372a',cream='#f4ecdc',gold='#f2c14a'
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const title=(text,x,y,px,color=cream,align='left',font='Anton')=>{c.fillStyle=color;c.font=px+'px '+font;c.textBaseline='middle';c.textAlign=align;c.fillText(text,x,y)}
  const lines_=s=>[].concat(s.words).length
  function letters(i){
    c.save()
    const u=clamp(i/7),left=shot.frames-1-i
    if(shot.dark){box(0,0,1600,900,'rgba(8,8,11,'+shot.dark*smooth(clamp(i/18))+')')}
    if(shot.card){
      const z=1.04-.03*i/shot.frames
      c.translate(800,430);c.scale(z,z);c.globalAlpha=smooth(clamp((i-6)/10))
      title('IT DEPARTMENT',0,-128,158,cream,'center')
      title('FROM HELL',0,62,222,red,'center')
      c.globalAlpha=smooth(clamp((i-26)/10))
      title('FREE AND OPEN SOURCE.  PLAY IT IN A QUEST BROWSER.',0,246,27,gold,'center','Plex')
      title('nearbycoder.github.io/it-department-from-hell',0,296,25,cream,'center','Plex')
      c.setTransform(1,0,0,1,0,0);c.globalAlpha=1
    }else if(shot.words){
      const g=c.createLinearGradient(0,900,0,560)
      g.addColorStop(0,'rgba(8,8,11,.80)');g.addColorStop(1,'rgba(8,8,11,0)')
      // Read, and out of the way of the hands.
      const gone=smooth(clamp((i-(shot.stay??(lines_(shot)>1?1e9:46)))/12))
      c.globalAlpha=smooth(u)*(1-gone);box(0,560,1600,340,g)
      const lines=[].concat(shot.words)
      for(const [n,line] of lines.entries()){
        const v=smooth(clamp((i-n*(shot.gap??20))/8))
        c.globalAlpha=v*(1-gone)
        title(line,80-24*(1-v),820-(lines.length-1-n)*92,n===lines.length-1&&n?86:86,n&&n===lines.length-1?red:cream)
      }
    }
    c.restore()
    if(shot.from&&i<shot.from)box(0,0,1600,900,'rgba(0,0,0,'+(1-i/shot.from)+')')
    if(shot.to&&left<shot.to)box(0,0,1600,900,'rgba(0,0,0,'+(1-left/shot.to)+')')
  }
}
