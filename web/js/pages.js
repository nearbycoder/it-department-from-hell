// Everything printed, stamped or written on in a headset: tickets, floppies, Bill's cards,
// the change deck and the wristwatch. Drawn at reading size for arm's length.
import {surface,mark} from './canvas.js'
import {incident,addresses,playbook,guidance,money,bit,serviceReady,free,countdown,pinNames,reading,receiptAction,blocker,invoice,openIncidents,recovery,effectSource} from './cases.js'
import {lab,labHint} from './lab.js'
import {staff} from '../content/people.mjs'
import {problems,stations} from '../content/problems.mjs'
import {stories} from '../content/stories.mjs'
import {messages} from '../content/contract.mjs'
import {modes,ranks,kinds,looms} from '../content/catalog.mjs'
import {disasters} from '../content/people.mjs'
import {preferences,followup,styles} from '../content/calls.mjs'
import {reactions,tips,stars} from '../content/reactions.mjs'
import {lessons,coach,hired} from '../content/lessons.mjs'

const ink='#1d2026',faint='#6f6c63',red='#b3271e',green='#13693f',stock='#efe9db'
const body='Inter, sans-serif',head='Anton, sans-serif',type='Plex, monospace'
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function rule(c,x,y,w,color=ink,t=2){rect(c,x,y,w,t,color)}
function say(c,text,x,y,size,{color=ink,font=body,weight=600,align='left',max=4000,spacing='0px'}={}){
  c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic'
  if('letterSpacing' in c)c.letterSpacing=spacing
  c.fillText(text,x,y,max)
}
export function wrap(c,text,width,size,weight=600,font=body){
  c.font=weight+' '+size+'px '+font
  if('letterSpacing' in c)c.letterSpacing='0px'
  const lines=[]
  let line=''
  for(const word of String(text).split(/\s+/)){
    const next=line?line+' '+word:word
    if(line&&c.measureText(next).width>width){lines.push(line);line=word}else line=next
  }
  if(line)lines.push(line)
  return lines
}
/** The largest size at which text fits a box. Returns the height it took. */
function fit(c,text,x,y,width,height,sizes,{lead=1.28,...style}={}){
  for(const size of sizes){
    const lines=wrap(c,text,width,size,style.weight,style.font)
    if(lines.length*size*lead>height&&size!==sizes.at(-1))continue
    lines.forEach((line,i)=>say(c,line,x,y+size+i*size*lead,size,style))
    return lines.length*size*lead
  }
}
function fibres(c,w,h,seed=7,strength=.05){
  let n=seed
  const rand=()=>(n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296
  for(let i=0;i<w*h/900;i++){
    c.fillStyle=(rand()>.5?'rgba(90,70,40,':'rgba(255,255,255,')+strength*rand()+')'
    c.fillRect(rand()*w,rand()*h,1+rand()*5,1)
  }
}
function impression(c,text,x,y,angle,color,size=92){
  c.save();c.translate(x,y);c.rotate(angle)
  c.font='400 '+size+'px '+head
  const w=c.measureText(text).width+48,h=size*1.36
  c.globalAlpha=.84;c.strokeStyle=color;c.lineWidth=9
  c.beginPath();c.roundRect(-w/2,-h/2,w,h,10);c.stroke()
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,5)
  // A rubber stamp never prints evenly.
  c.globalCompositeOperation='destination-over'
  c.restore()
  c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=stock
  for(let i=0;i<150;i++){const a=Math.sin(i*91.7)*43758.5,b=Math.sin(i*37.3)*24634.6;c.globalAlpha=.55;c.fillRect((a-Math.floor(a)-.5)*w,(b-Math.floor(b)-.5)*h,3+i%4*2,2)}
  c.restore()
}
function perforation(c,w,h){
  for(let y=22;y<h;y+=44)for(const x of [16,w-16]){c.fillStyle='#cfc8b7';c.beginPath();c.arc(x,y,7,0,7);c.fill()}
}

function slip(c,d,check){
  const w=c.canvas.width,h=c.canvas.height,L=56,W=w-L*2
  rect(c,0,0,w,h,stock);fibres(c,w,h);perforation(c,w,h)
  const person=staff[d.caller]
  if(d.stage){
    const over=d.stage===4
    say(c,over?'FINAL WARNING':d.stage===1?'RECEIPT':d.stage===2?'END OF DAY '+d.day:'SHIFT COMPLETE',L,128,86,{font:head,weight:400})
    rule(c,L,152,W,ink,5)
    let y=226
    const line=(a,b,color=ink)=>{say(c,a,L,y,36,{font:type,color:faint,weight:600});say(c,b,w-L,y,42,{font:type,align:'right',color,weight:700});y+=66}
    if(d.stage===1){
      fit(c,stories[d.scenario].title,L,164,W,96,[40,34,30],{weight:700})
      rating(c,w/2,322,stars(d))
      y=378+fit(c,'“'+reactions[d.caller][d.shortcut?'gripe':'praise']+'”',L,378,W,150,[38,34,31,28],{weight:600,lead:1.28})
      say(c,'— '+person.name+', '+person.role,w-L,y+38,29,{align:'right',color:faint,weight:600});y+=112
      line('FEE',money(d.earned),green)
      line('EXPERIENCE','+'+d.lastXp)
      if(d.errors)line('ERRORS',String(d.errors),red)
      line('CLEAN STREAK',d.streak?'× '+d.streak:'BROKEN',d.streak?green:red)
      if(d.badge)line('PROMOTED',ranks[d.rank][1],green)
      const nextPage=receiptAction(d)
      if(nextPage!=='Next ticket'){
        rect(c,L,h-430,W,104,'#ded6c3')
        say(c,nextPage==='Final report'?'TARGET MET  /  FINAL REPORT':'FIVE CLOSED  /  END OF DAY',L+22,h-363,38,{font:type,color:green,weight:700})
      }else if(d.queue[0]){
        const next=stories[d.queue[0]-1]
        rect(c,L,h-430,W,104,'#ded6c3');say(c,'NEXT: '+staff[next.person].name.toUpperCase(),L+22,h-388,27,{font:type,color:red,weight:700})
        fit(c,next.title,L+22,h-386,W-44,56,[38,33,29,25],{weight:800})
      }
    }else{
      line('TICKETS CLOSED',String(d.done));line('BALANCE',money(d.cash));line('UPTIME',d.uptime+'%',d.uptime<50?red:ink);line('PATIENCE',d.patience+'%',d.patience<40?red:ink);line('FIRES OUT',String(d.stats[4]))
    }
    rule(c,L,h-290,W)
    fit(c,over?(d.mode===0?'File this to keep your case. Mandatory Fun costs up to $40.':'This shift is over. Pick another on the tablet.'):d.stage===1?(d.bonus>=100?'P.S. Somebody left you a present. The duck has it.':sided(d,tips[d.serial%tips.length])):d.stage===2?'Send this up the tube. Tomorrow starts immediately.':'Well done. Pick your next shift on the tablet.',L,h-280,W,150,[38,34,30],{weight:600})
    say(c,d.stage===3||over&&d.mode!==0?'OPEN THE TABLET':'▲  INTO THE TUBE',w/2,h-52,52,{font:head,weight:400,align:'center',color:red})
    return
  }
  const it=incident(d)
  mark(c,L,44,64,ink)
  say(c,'HELLCORP IT',L+82,78,38,{font:head,weight:400,spacing:'2px'})
  say(c,it.issue.split(' / ')[0],w-L,96,72,{font:type,weight:700,align:'right',color:red})
  say(c,it.issue.split(' / ')[1],L+82,108,25,{font:type,color:faint})
  rule(c,L,132,W,ink,5)
  let y=142
  y+=fit(c,it.title,L,y,W,170,[58,50,44,38],{weight:800,lead:1.14})+18
  say(c,person.name,L,y+34,34,{weight:700,color:red});say(c,person.role+'  ·  '+it.priority,w-L,y+34,28,{align:'right',color:faint});y+=54
  y+=fit(c,'“'+it.body+'”',L,y,W,310,[38,34,31,28],{weight:500,lead:1.34})+26
  const room=problems[d.job].station
  rect(c,L,y,W,96,'#ded6c3');say(c,'BRING UP',L+22,y+59,28,{font:type,color:faint});say(c,stations[room].toUpperCase(),w-L-22,y+66,52,{font:head,weight:400,align:'right'});y+=118
  if(d.scanned){
    say(c,'INITIAL DIAGNOSIS',L,y+26,26,{font:type,color:faint,weight:700});y+=34
    y+=fit(c,problems[d.job].clue,L,y,W,h-y-492,[36,34,31,28],{weight:600,lead:1.28})+38
    const hold=blocker(d)?.[0]
    say(c,hold?'FILING ON HOLD':'FIELD NOTE  /  '+it.location.toUpperCase(),L,y+26,26,{font:type,color:hold?red:faint,weight:700})
    fit(c,hold||it.context,L,y+34,W,h-y-370,[34,31,28,25],{weight:500,lead:1.26})
    const color=serviceReady(d)?green:red
    rule(c,L,h-322,W,color)
    say(c,'LIVE CHECK  /  '+it.asset,L,h-284,27,{font:type,color,weight:700})
    fit(c,check,L,h-276,W,90,[36,33,30,26],{weight:700,lead:1.18})
  }else{say(c,'DIAGNOSIS',L,y+26,26,{font:type,color:faint});for(let i=0;i<2;i++)rule(c,L,y+78+i*52,W,'#a79f8d',2)}
  c.setLineDash([12,9]);c.strokeStyle=faint;c.lineWidth=3;c.strokeRect(L,h-176,W,126);c.setLineDash([])
  if(d.verified)impression(c,'FIXED',w/2+30,h-120,-.09,green)
  else if(d.mark===1)impression(c,'WORKAROUND',w/2,h-116,-.05,red,76)
  else{
    say(c,'STAMP HERE',w/2,h-101,40,{font:head,weight:400,align:'center',color:'#a79f8d',spacing:'4px'})
    if(d.mode===7||d.complication===3)say(c,d.complication===3?'MANAGER NOTE REQUIRED':'SIGNATURES  '+d.approval+' / 2',w/2,h-66,24,{font:type,align:'center',color:red})
  }
}

/** Five stars, filled from the left. */
function rating(c,x,y,n){
  for(let i=0;i<5;i++){
    c.beginPath()
    for(let k=0;k<10;k++){const r=k%2?17:42,a=k*Math.PI/5-Math.PI/2,px=x+(i-2)*104+Math.cos(a)*r,py=y+Math.sin(a)*r;k?c.lineTo(px,py):c.moveTo(px,py)}
    c.closePath();c.fillStyle=i<n?'#d89a1c':'#cfc6b2';c.fill();c.lineWidth=4;c.strokeStyle=i<n?'#8a5d08':'#a79f8d';c.stroke()
  }
}

function floppy(c,text,i,color){
  const w=c.canvas.width,h=c.canvas.height
  rect(c,0,0,w,h,'#f1ecdf');fibres(c,w,h,i+3)
  rect(c,0,0,w,58,color)
  say(c,'MISERYOS',24,41,30,{font:head,weight:400,color:'#fff',spacing:'2px'});say(c,'DISK '+'ABC'[i],w-24,41,30,{font:type,weight:700,align:'right',color:'#fff'})
  fit(c,text,28,72,w-56,h-120,[60,52,45,39,34],{weight:700,lead:1.17})
}

// Six switches, three nodes and a lever. The strip above each switch says what it does right now.
function legend(c,d){
  const w=c.canvas.width,h=c.canvas.height,spec=lab(d),{kind,labels}=spec,r=d.readout
  rect(c,0,0,w,h,'#11161c')
  const cell=w/6
  const put=(i,title,sub='',on=false,color='#f1ede2')=>{
    rect(c,i*cell+5,5,cell-10,h-10,on?'#1f5c3d':'#1f262e')
    const lines=wrap(c,title,cell-34,46,700).slice(0,3)
    const size=lines.some(l=>c.measureText(l).width>cell-30)?35:46
    const all=wrap(c,title,cell-34,size,700).slice(0,3)
    all.forEach((t,k)=>say(c,t,i*cell+cell/2,62+k*size*1.12,size,{color,align:'center',weight:700,max:cell-24}))
    if(sub)say(c,sub,i*cell+cell/2,h-28,38,{font:type,align:'center',color:'#f3c163',max:cell-22})
  }
  const hour=i=>String(8+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00')
  if(kind==='policy')for(let i=0;i<6;i++)put(i,labels[d.layoutKeys[i]],'',bit(d.changes,i))
  else if(kind==='leases')for(let i=0;i<6;i++)put(i,spec.items[i],spec.states[r[i]],bit(d.changes,i))
  else if(kind==='records')labels.forEach((t,i)=>put(i,t,'',bit(d.changes,i)))
  else if(kind==='timeline')for(let i=0;i<6;i++)put(i,hour(i),r[i]?'INTACT':'PARTIAL',bit(d.changes,i))
  else if(kind==='sequence'){for(let i=0;i<5;i++){const at=d.orderLog.slice(0,d.orderLen).indexOf(i);put(i,labels[d.layoutKeys[i]],at<0?'':'STEP '+(at+1),bit(d.changes,i))}put(5,'','',false)}
  else if(kind==='survey')for(let i=0;i<6;i++)put(i,'CH '+(i+1),String(r[i])+' dB',bit(d.changes,i))
  else if(kind==='capacity'){put(0,'Limit −','NOW '+d.cap);put(1,'Limit +','NOW '+d.cap);put(2,'Running −','NOW '+d.replicas);put(3,'Running +','NOW '+d.replicas);put(4,'Demand',String(d.demand));put(5,'Peak',String(d.forecast))}
  else if(kind==='traffic'){const names=addresses(d);for(let i=0;i<3;i++)put(i,names[i],d.traffic[i]+' / '+d.headroom[i],d.fromPool===i+1,d.traffic[i]>d.headroom[i]?'#ff8b75':'#f1ede2');for(let i=3;i<6;i++)put(i,'')}
  else for(let i=0;i<6;i++)put(i,'')
}

const names=['FIXED','WORKAROUND','MANAGER','ALL PAPER','STOP','CHECK','RESET','SKIP TRAINING','DESK','PC','CABLES','RACK','PRINTER']
// Small engraved labels, the way equipment is labelled by people who sell equipment.
function cards(c,d){
  const w=c.canvas.width/8,h=c.canvas.height/8
  rect(c,0,0,c.canvas.width,c.canvas.height,'#14171b')
  const put=(row,i,text,{bg='#14171b',fg='#e9e4d8',size=.40,gap=.07}={})=>{
    c.save();c.translate(i*w,row*h);rect(c,0,0,w,h,bg)
    let px=h*size
    const face=()=>{c.font='700 '+px+'px '+body;if('letterSpacing' in c)c.letterSpacing=px*gap+'px'}
    face();px*=Math.min(1,w*.86/Math.max(1,c.measureText(text).width));face()
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2+px*gap/2,h*.52);c.restore()
  }
  names.slice(0,8).forEach((t,i)=>put(0,i,t,i===4?{bg:'#c89a22',fg:'#15181d',size:.5}:{}))
  names.slice(8).forEach((t,i)=>put(1,i,t,{bg:'#23272c'}))
  put(1,6,'FIT',{bg:'#1f7a4d',fg:'#f4fff8',size:.6})
  addresses(d).forEach((t,i)=>put(2,i,t.toUpperCase(),{bg:'#23272c'}))
}
// The little screen on the desk controller.
function readout(c,d){
  const w=c.canvas.width,h=c.canvas.height,on='#9fe8c4'
  rect(c,0,0,w,h,'#070b0a')
  const put=(i,name,value)=>{say(c,name,w*(i+.5)/3,30,24,{font:type,color:'#5f8876',align:'center',weight:600});say(c,value,w*(i+.5)/3,80,46,{font:type,color:on,align:'center',weight:700})}
  put(0,'DESK',56+d.deskHeight*2+' cm')
  const n=d.stature*2-40
  put(1,'YOU',n?(n>0?'+':'−')+Math.abs(n)+' cm':'0')
  put(2,'REACH','+'+d.arms*10+' cm')
}

// Sides are written for the usual desk. The reversed one has everything on the other hand.
const sided=(d,text)=>d.layout===1&&text?text.replace(/\b(your) left\b/gi,'$1 right'):text
// What Bill has to say. One card, one idea, readable across a desk.
export function speech(d,options){
  const m=words(d,options)
  if(options?.caption&&m.caller===undefined){
    m.caption=options.caption
    m.captionOnly=!d.showHint&&!d.message&&!d.stage&&!d.disasters&&!d.held
  }
  if(!d.stage&&d.disasters&&!d.chill&&!m.alert&&m.task){
    m.aside=disasters[d.lastDisaster].name+' · '+recovery(d,{xr:true,bare:options?.bare})
    m.wrong=true
  }
  for(const part of ['body','task','aside'])m[part]=sided(d,m[part])
  return m
}
function alarm(d,bare){
  const urgent=disasters[d.lastDisaster],count=openIncidents(d).length
  const cost=invoice(d,25)
  const button='Red STOP · '+(d.cash>=cost?money(cost):'−'+(d.buzz?1:3)+' patience')
  const spraying=d.held===361&&d.flames
  const task=spraying?(bare?'Point the nozzle at the flames.':'Hold the trigger. Aim at the flames.'):recovery(d,{xr:true,bare})
  const active=spraying?disasters[effectSource(d,true)]||urgent:urgent
  return {who:active.name,role:count+' open',body:active.body,
    task,aside:button+(active!==urgent?' for '+urgent.name:count>1?' for this incident only.':' · On-site fixes are free.'),wrong:true,alert:true}
}
function words(d,{feedback='',bare=false}={}){
  const lesson=d.mode===14&&d.lesson?lessons[d.lesson]:null
  if(d.message===160&&feedback){
    const p=staff[d.caller]
    return {who:p.name,role:p.role,caller:d.caller,body:'“'+reactions[d.caller].ouch+'”',task:'',wrong:true}
  }
  if(d.stage===1&&!lesson){
    const p=staff[d.caller],next=receiptAction(d)
    const task=next==='Final report'?'Send the receipt for your final report.':next==='End shift'?'Five closed. Send this receipt to end the day.':'Receipt up the tube. Next one’s waiting.'
    return {who:p.name,role:p.role,caller:d.caller,body:'“'+reactions[d.caller][d.shortcut?'gripe':'praise']+'”',task}
  }
  if(d.stage>=2&&!lesson){
    if(d.stage===2)return {who:'Bill',role:'Payroll',body:'Day '+d.day+' complete. Get some rest.',task:'Send the report up the tube to start tomorrow.'}
    if(d.stage===4&&d.mode===0)return {who:'Bill',role:'HR',body:'They kept your job. Mandatory Fun costs up to $40.',task:'Send the warning up the tube to resume this case.'}
    return {who:'Bill',role:'Payroll',body:d.stage===3?'Shift complete. They’ll miss you by Monday.':'That’s your shift. HR will be in touch.',task:d.tablet?'Choose a new shift or clock out.':bare?'Turn your palm up to open the tablet.':'Press A or X to open the tablet.'}
  }
  if(d.onCall&&!d.stage){
    const p=staff[d.caller]
    if(d.verified)return {who:p.name,role:p.role,caller:d.caller,body:'“'+(d.understood?preferences[d.caller][2]:d.explained?preferences[d.caller][3]:(d.calls[d.caller]>=2?followup[d.style]:preferences[d.caller][1]))+'”',
      task:d.understood?'Hang up and send the ticket.':'Phone buttons: '+styles.map((s,i)=>(i+1)+' '+s).join('   ')}
    const said=d.message===69?p.kind:d.message===70?p.snark:p.talk
    return {who:p.name,role:p.role,caller:d.caller,body:'“'+said+'”',task:lesson?'Set the handset on the cradle and let go.':d.complication===2?'They’re upset. Press the heart on the phone.':'♥ Calm them down    ! Be rude    ? Ask again',aside:lesson?'':d.held===315?'Grab it with your other hand to switch ears. Release to hang up.':''}
  }
  if(lesson){
    const wrong=feedback===messages[156]||d.message===75&&feedback
    return {who:lesson[0],role:d.lesson<hired?d.lesson+' of '+(hired-1):'',body:lesson[1],task:lesson[2]===''?'':(bare&&lesson[4]&&!lesson[3]?lesson[4]:lesson[2]),aside:bare?(lesson[3]?lesson[4]:''):lesson[3],progress:d.lesson/(hired-1),wrong}
  }
  if(!d.stage){
    if(!d.disasters&&d.message===75&&feedback&&d.scanned)return {who:'Bill',role:'Live check',body:reading(d),task:headsetHint(d),wrong:true}
    if(d.mark&&!d.verified)return {who:'Bill',role:'Workaround',body:'$12, six XP and two more tickets. Finance loves this one.',task:'Tube to file. Stamp FIXED to cancel.',aside:'Costs 15 uptime and caller trust.'}
    if(d.advice===314||d.held===314&&d.advice===310){
      const note=d.complication===3
      return {who:'Bill',role:'Sign-off',body:note?'The manager wants a note for the file.':'Signature '+(d.approval+1)+' of 2.',task:'Press MANAGER flat on the ticket.',aside:'Lift the stamp after each signature.'}
    }
    if(d.held===315)return {who:'Bill',role:'',body:'The red bit goes to either ear.',task:'Hold it there to take the call.'}
    if(d.advice===310&&d.held===312&&!d.verified&&!d.mark)
      return {who:'Bill',role:'',body:'Press FIXED flat on the ticket.',task:'Lift the stamp for another try.'}
    if(d.advice===2&&d.held===182)return {who:'Bill',role:'',body:'Push the little receiver into the empty USB port.',task:'Let go when the brackets close.'}
    if(d.station===1&&(d.held>=50&&d.held<=56||d.held>=170&&d.held<=173)){
      const n=d.advice
      if(n>=50&&n<=56)return {who:'Bill',role:'',body:'That needs a '+kinds[n-50]+' first.',task:'Set this down and fit the marked part.'}
      if(n===37)return {who:'Bill',role:'',body:'Save the cooler for a moment.',task:'Apply paste to the CPU first.'}
      if(n>=60&&n<=66||n>=70&&n<=73)return {who:'Bill',role:'',body:'Seat the '+(n<70?kinds[n-60]:looms[n-70]+' lead')+' in the marked socket.',task:'Let go when the brackets close.'}
    }
    if(d.advice>=90&&d.advice<=94&&d.held>=140&&d.held<=144)
      return {who:'Bill',role:'',body:'Lead '+(d.held-139)+' goes to socket '+pinNames[d.advice-90]+'.',task:'Let go when the brackets close.'}
    if(d.advice===311&&d.held===310)return {who:'Bill',role:'',body:'Drop the ticket into the brass tube.',task:''}
    if(d.verified&&d.advice===310)return {who:'Bill',role:'',body:'Repair verified. Pick up the ticket.',task:'Send it up the brass tube.'}
  }
  if(d.disasters&&!d.chill)return alarm(d,bare)
  if(feedback)return {who:'Bill',role:'',body:feedback,task:''}
  const n=d.advice
  const key=n>=336&&n<=338?336:n>=340&&n<=342?340:n>=330&&n<=335?330:n
  if(n>=321&&n<=325)return {who:'Bill',role:'',body:'This is a job for the '+['desk','PC bench','cable board','rack','printer'][n-321]+'.',task:'Press '+names[8+n-321]+' on the hoist control.'}
  if(d.planningHint&&key===330)return {who:'Bill',role:'',body:labHint(d),task:coach[330]}
  if(coach[key]){
    const extra=key===330?labHint(d):key===340?playbook(d)?.finding??'':''
    return {who:'Bill',role:'',body:extra||coach[key],task:extra?coach[key]:''}
  }
  return {who:'Bill',role:'',body:headsetHint(d),task:''}
}
/** The same guidance as on the page, for someone with hands instead of a cursor. */
function headsetHint(d){
  if(free(d))return serviceReady(d,1)?'Best so far: '+d.high+' marks.':guidance(d)
  return guidance(d).replace(/^Drag the little receiver.*$/,'Push the little receiver into the empty USB port.')
    .replace('Send a reply to close the ticket.','Send it up the tube.').replace('Press Trace to reveal the route.','Touch the cables with the blue tester, or press TRACE.')
    .replace('Run Verify to confirm the fix.','Stamp it FIXED.').replace(/^Select lead (\d) and use Replace\.$/,'Pull lead $1 out and push it into REPLACE.')
    .replace('Power up and run the benchmark.','Press the power button.').replace('Scan to read the spirit’s demand.','Touch the printer with the yellow probe.')
}
function balloon(c,m){
  const w=c.canvas.width,h=c.canvas.height,L=64,W=w-L*2,gold=m.wrong?'#ff7a62':'#f0b64c'
  const back=c.createLinearGradient(0,0,0,h);back.addColorStop(0,'#1b2027');back.addColorStop(1,'#101317');c.fillStyle=back;c.fillRect(0,0,w,h)
  if(m.captionOnly){
    say(c,'DISPATCH',L,98,42,{font:type,weight:700,color:gold})
    return fit(c,m.caption,L,170,W,h-214,[82,70,58],{weight:500,lead:1.25,color:'#fff'})
  }
  const top=m.caption?64:0
  if(top){
    rect(c,0,0,w,80,'#0a0c0f')
    say(c,'DISPATCH',L,51,30,{font:type,weight:700,color:'#f0b64c'})
    say(c,m.caption,L+192,52,36,{color:'#fff',max:W-192})
  }
  say(c,m.who,L,84+top,40,{weight:700,color:gold,max:W-300})
  if(m.role)say(c,m.role,w-L,83+top,30,{weight:500,align:'right',color:'#8b95a1'})
  if(m.progress!==undefined){rect(c,0,0,w,8,'#2a3038');rect(c,0,0,w*Math.min(1,m.progress),8,gold)}
  const foot=m.task?(m.aside?268:178):0
  const used=fit(c,m.body,L,112+top,W,h-128-foot-top,[54,49,44,39,35,31],{weight:400,lead:1.28,color:'#d9dee4'})
  if(m.task){
    rect(c,0,h-foot,w,foot,'#0a0c0f');rect(c,0,h-foot,8,foot,gold)
    fit(c,m.task,L,h-foot+18,W,m.aside?122:136,[54,49,44,39,34],{weight:700,lead:1.16,color:'#ffffff'})
    if(m.aside)fit(c,m.aside,L,h-108,W,88,[33,30,27],{weight:400,color:'#9aa4af',lead:1.25})
  }
  return used
}
function watch(c,d){
  const w=c.canvas.width,h=c.canvas.height
  rect(c,0,0,w,h,'#0a0f12')
  const row=(y,name,value,share,color)=>{say(c,name,22,y,34,{font:type,color:'#8ba0a6'});say(c,value,w-22,y,46,{font:type,align:'right',color,weight:700});rect(c,22,y+13,w-44,10,'#1e2a2f');rect(c,22,y+13,(w-44)*share,10,color)}
  row(58,'NERVE',d.patience+'%',d.patience/100,d.patience<35?'#ff6a55':'#79e2a7')
  row(146,'UPTIME',d.uptime+'%',d.uptime/100,d.uptime<45?'#ff6a55':'#7cc7e8')
  say(c,d.mode===2?countdown(Math.max(0,480-d.seconds)):money(d.cash),22,246,56,{font:type,color:'#f3ddb0',weight:700,max:d.disasters?176:w-44})
  if(d.disasters){
    const risk=d.chain<3&&d.disasterTime<32
    const text=openIncidents(d).length+(risk?'! '+(32-d.disasterTime)+'s':' OPEN')
    say(c,text,w-22,242,42,{font:type,align:'right',color:'#ff6a55',weight:700,max:168})
  }
}

export function pages(renderer){
  const paper=surface(1024,1344),card=surface(1280,640),wrist=surface(400,286),strip=surface(2048,368),sheet=surface(4096,1424),dial=surface(1024,100)
  const disks=[0,1,2].map(()=>surface(640,400))
  const last={}
  const once=(name,key,draw,id,c)=>{
    if(last[name]===key)return
    last[name]=key
    draw();renderer.setTexture(id,c.canvas)
  }
  return (d,state={})=>{
    const check=d.stage?'':reading(d)
    once('slip',[d.mode,d.serial,d.stage,d.scenario,d.variant,check,!!d.disasters,d.verified,d.mark,d.approval,d.complication,d.earned,d.done,d.bonus>=100,d.queue[0]].join(),()=>slip(paper,d,check),12,paper)
    const m=speech(d,state)
    once('card',JSON.stringify(m),()=>balloon(card,m),13,card)
    once('watch',[d.patience,d.uptime,d.cash,d.disasters,d.chain<3&&d.disasterTime,d.mode===2&&d.seconds].join(),()=>watch(wrist,d),14,wrist)
    once('dial',[d.deskHeight,d.stature,d.arms].join(),()=>readout(dial,d),21,dial)
    const line=playbook(d)
    if(line)line.actions.forEach((text,i)=>once('disk'+i,text,()=>floppy(disks[i],text,i,['#263f7c','#7c2636','#2a5a46'][i]),15+i,disks[i]))
    if(d.station===5)once('strip',[d.serial,d.step,d.changes,d.orderLen,d.fromPool,d.cap,d.replicas,...d.traffic].join(),()=>legend(strip,d),18,strip)
    once('sheet',addresses(d).join(),()=>cards(sheet,d),19,sheet)
    return m
  }
}
/** The recovery console as a headset shows it: the finding, and what the drive is waiting for. */
export function consoleScreen(c,d){
  const line=playbook(d),w=c.canvas.width,h=c.canvas.height,s=w/768
  rect(c,0,0,w,h,'#0a1214')
  const g=c.createRadialGradient(w/2,h*.4,10,w/2,h*.4,w*.62);g.addColorStop(0,'#11302b');g.addColorStop(1,'#070c0e');rect(c,0,0,w,h,g)
  const on='#8ff0bd',amber='#f5c26a'
  say(c,'RECOVERY CONSOLE',34*s,48*s,24*s,{font:type,color:on,weight:700});say(c,line?'STEP '+(d.step+1)+' / 3':'DONE',w-34*s,48*s,24*s,{font:type,align:'right',color:amber,weight:700})
  rule(c,34*s,62*s,w-68*s,'#2c5a4c',2*s)
  if(!line){
    const next=blocker(d)?.[0]||(d.verified?'File the ticket in the tube.':'Stamp the ticket.')
    say(c,'SERVICE RESTORED',w/2,h*.48,58*s,{font:head,weight:400,align:'center',color:on})
    say(c,next,w/2,h*.6,30*s,{align:'center',color:amber,max:w-68*s})
    return
  }
  fit(c,line.finding,34*s,78*s,w-68*s,250*s,[40,36,32,28,25].map(n=>n*s),{weight:600,color:'#e8f7ee',lead:1.26})
  const spec=lab(d),plan=d.step===1&&!d.validated&&spec.kind!=='none',node=d.step===1&&d.config!==d.probe
  const y=h-172*s
  rule(c,34*s,y,w-68*s,'#2c5a4c',2*s)
  if(node){say(c,'TRACE POINTS TO',34*s,y+44*s,24*s,{font:type,color:on});say(c,line.target.toUpperCase(),34*s,y+112*s,64*s,{font:head,weight:400,color:amber});say(c,'Press it on the deck.',w-34*s,y+106*s,26*s,{align:'right',color:'#cfe5d8'})}
  else if(plan)fit(c,spec.order,34*s,y+10*s,w-68*s,140*s,[32,28,25,22].map(n=>n*s),{weight:600,color:amber})
  else{say(c,'INSERT RECOVERY DISK',34*s,y+66*s,48*s,{font:head,weight:400,color:amber,spacing:'1px'});say(c,'Pick the label that answers the finding.',34*s,y+108*s,25*s,{color:'#cfe5d8'})}
}
