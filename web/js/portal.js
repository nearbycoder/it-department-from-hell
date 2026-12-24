import {avatar,esc,handleDrag,icon,logo,repo} from './ui.js'
import {pixel} from './pixels.js'
import {Foley} from './audio.js'
import {modes,ranks,languages} from '../content/catalog.mjs'
import {stories} from '../content/stories.mjs'
import {byId,stations} from '../content/problems.mjs'
import {staff,disasters,testimonials} from '../content/people.mjs'
import {Saves,today} from './engine.js'

const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const time=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit'})
const sound=new Foley(false)
let audible=false,topZ=20,active='',noticeTimer
const tray=$('#incoming'),bar=$('#taskbar')
const sessions=new Map()
const reports=new Set(),answered=new Set()
const queue=[120,40,210,10,140,5,130,205,0,145,180,230,225,150,160,65,75,88,100,136,6,104,249]
let incoming=0,unread=147,step=0,voice=0,diagnosed=false
const stamp=Date.now()
const utc=new Date(stamp).toISOString().slice(0,10)
const daily=today()
let saves
try{saves=new Saves(localStorage)}catch{}
const commands=['help','tickets','staff','coffee','status','blame dns','play']
const lines=['MiseryOS 98  [build 6.6.6]','Welcome, employee #1. Your predecessor left no notes.','Enter help to see available commands.']
const info={
  tickets:['Support Tickets','mail'],modes:['Game Modes','folder'],staff:['Staff Directory','file'],
  reports:['Incident Reports','file'],evidence:['Evidence','folder'],status:['System Status','server'],shell:['MiseryOS 98 • Terminal','terminal'],
  build:['PC Builder','chip'],room:['Server Room','server'],trailer:['Training Videos','pc'],
  about:['About HellDesk','pc'],devices:['System Requirements','pc'],reviews:['Employee Feedback','file'],
  sound:['Sound Mixer','pc'],daily:['Daily Disaster','server']
}
// Frames of the game, taken in an emulated headset. See scripts/trailers.mjs.
const photos=[
  ['office','Your office','A desk, a duck and a view of other people going home. The sign has never reached one.'],
  ['call','The phone','Pick it up and hold it to your ear. The caller can see you from there.'],
  ['build','The bench','Parts, screws and leads are things you hold. They click when they are right.'],
  ['fire','A small fire','The extinguisher is on your left. Point it. Pull the trigger. It is free, unlike the red button.'],
  ['swarm','Reply all','Company email, delivered by air. Use both hands.'],
  ['dark','Lights out','Somebody has to reset the UPS. There is one somebody.'],
  ['boot','It boots','Nobody will thank you.']
]
const button=(label,action,fig='',primary=false)=>'<button class="win-key'+(primary?' primary':'')+'" data-open="'+esc(action)+'">'+icon(fig,16)+esc(label)+'</button>'
const play=(label,mode='career',extra='')=>'<a class="win-key primary" href="play.html?mode='+mode+extra+'">'+icon('play',15)+esc(label)+'</a>'
const head=(tag,body)=>'<div class="section"><small>'+esc(tag)+'</small><h2>'+esc(body)+'</h2></div>'
const box=(title,text,portrait)=>'<div class="entry">'+(portrait===undefined?'':avatar(portrait,44))+'<div><b>'+esc(title)+'</b><p>'+esc(text)+'</p></div></div>'
function note(text){
  $('#balloon').textContent=text;$('#balloon').hidden=false
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{$('#balloon').hidden=true},3300)
}
function soundFX(name){if(audible){sound.start().then(()=>sound.play(name)).catch(()=>{})}}
function count(){for(const node of $$('.count'))node.textContent=unread>99?'99+':String(unread)}
function showIncoming(){
  const ix=queue[incoming%queue.length],j=stories[ix],p=staff[j.person]
  const el=$('#incoming-body')
  el.innerHTML='<div class="notice-from">'+avatar(p.portrait,42)+'<div class="from-info"><b>'+esc(p.name)+'</b><small>'+esc(p.role)+'</small></div><span class="priority">Urgent</span></div>'+
    '<button class="notice-title" data-open="tickets '+ix+'">“'+esc(j.title)+'”</button>'+
    '<div class="notice-actions">'+button('View Ticket','tickets '+ix,'',true)+button('Ignore','ignore')+'</div>'
}
function drawStart(){
  const items=[['tickets','Support Tickets'],['modes','Game Modes'],['build','PC Builder'],['room','Server Room'],['shell','Terminal'],['staff','Staff Directory'],['evidence','Evidence'],['reports','Incident Reports'],['status','System Status'],['reviews','Testimonials'],['daily','Daily Disaster'],['devices','Devices & controls'],['sound','Sound Mixer'],['about','About this game']]
  $('#start').innerHTML='<div class="account">'+avatar(14,42)+'<div>IT Department<small>One user online</small></div></div>'+
    items.map(([id,title])=>'<button data-open="'+id+'">'+pixel(info[id][1])+title+'</button>').join('')+
    '<hr><a href="'+repo+'" target="_blank" rel="noopener">'+icon('github',21)+'Source on GitHub</a><a href="play.html">'+icon('power',21)+'Clock in</a>'
}
function startMenu(show=$('#start').hidden){
  $('#start').hidden=!show
  $('.os-start').setAttribute('aria-expanded',String(show))
}
// A minimized exercise owns its in-memory desk until its window is closed.
function practice(w){
  w.el.querySelector('iframe')?.contentWindow?.postMessage({
    desk:'visibility',visible:w.id===active&&!w.el.hidden
  },location.origin)
}
window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.data?.desk!=='clock-out')return
  for(const w of sessions.values()){
    if(w.el.querySelector('iframe')?.contentWindow===event.source){hide(w.id,true);break}
  }
})
function tasks(){
  $('#tasks').innerHTML=Array.from(sessions,([id,s])=>'<button data-task="'+id+'" aria-pressed="'+(id===active&&!s.el.hidden)+'" title="'+info[id][0]+'">'+pixel(info[id][1],19)+'<span>'+info[id][0]+'</span></button>').join('')
  const tabs=$('#tasks'),selected=tabs.querySelector('[aria-pressed=true]')
  if(selected){
    const here=tabs.getBoundingClientRect(),rect=selected.getBoundingClientRect()
    tabs.scrollLeft+=Math.min(0,rect.left-here.left)+Math.max(0,rect.right-here.right)
  }
  for(const link of $$('nav button, .pins button'))link.classList.toggle('active',link.dataset.open===active)
}
function focus(id){
  const session=sessions.get(id)
  if(!session)return
  if(id===active&&!session.el.hidden)return
  active=id
  session.el.hidden=false
  session.el.style.zIndex=++topZ
  for(const [key,other] of sessions){
    other.el.classList.toggle('inactive',key!==id)
    if(key!==id)other.el.querySelector('video')?.pause()
    practice(other)
  }
  tasks()
}
function hide(id,close=false){
  const w=sessions.get(id)
  if(!w)return
  w.el.querySelector('video')?.pause()
  if(close){
    w.el.remove();sessions.delete(id)
  }else{w.el.hidden=true;practice(w)}
  if(id===active){
    active=''
    const back=Array.from(sessions.values()).filter(x=>!x.el.hidden).sort((a,b)=>+b.el.style.zIndex-+a.el.style.zIndex)[0]
    if(back)focus(back.id)
    else w.from?.focus?.({preventScroll:true})
  }
  tasks()
}
function create(id){
  const [title,pic]=info[id],el=document.createElement('section')
  el.className='win pane '+id
  el.setAttribute('role','dialog')
  el.setAttribute('aria-label',title)
  el.innerHTML='<header class="win-title">'+pixel(pic,19)+'<strong>'+title+'</strong><div class="title-actions">'+
    ['min','max','close'].map((key,i)=>'<button data-win="'+key+'" aria-label="'+['Minimize','Maximize','Close'][i]+'">'+icon(key,15)+'</button>').join('')+
    '</div></header><div class="pane-body" tabindex="-1"></div>'
  const w={id,el,body:el.querySelector('.pane-body'),from:document.activeElement,href:''}
  el.style.setProperty('--cascade',String((sessions.size%5)*18)+'px')
  el.addEventListener('pointerdown',()=>focus(id))
  el.addEventListener('focusin',()=>focus(id))
  el.addEventListener('click',e=>{
    const control=e.target.closest('[data-win]')?.dataset.win
    if(!control)return
    if(control==='max')el.classList.toggle('maximized')
    else hide(id,control==='close')
  })
  el.querySelector('header').addEventListener('dblclick',e=>{if(!e.target.closest('button'))el.classList.toggle('maximized')})
  handleDrag(el.firstElementChild,el,{top:4,bottom:54,disabled:()=>el.classList.contains('maximized')||innerWidth<700})
  $('#windows').append(el)
  sessions.set(id,w)
  return w
}
function render(w,href){
  const [id,arg]=href.split(' ')
  const body=w.body
  if(w.href===href&&['room','build','trailer'].includes(id)){
    if(id==='trailer')body.querySelector('video').play().catch(()=>{})
    return
  }
  w.href=href
  body.innerHTML=content(id,arg)
  body.scrollTop=0
  body.querySelector('iframe')?.addEventListener('load',()=>practice(w))
  if(id==='shell')shell()
  if(id==='status')updateStatus()
  if(id==='trailer'){
    const v=body.querySelector('video')
    v.volume=.72
    v.play().catch(()=>{})
  }
  if(id==='tickets'&&!arg)listTickets(body)
}
function open(href){
  if(href==='start'){startMenu();return}
  startMenu(false)
  const [id,arg]=href.split(' ')
  if(id==='ignore'){
    incoming++;unread++
    showIncoming();count();soundFX('paper')
    note('Ignored. Your colleague has opened another ticket.')
    return
  }
  if(id==='restore'){tray.hidden=false;showIncoming();return}
  if(id==='resolve'){
    answered.add(+arg);unread=Math.max(0,unread-1);count();soundFX('stamp')
    if(queue[incoming%queue.length]===+arg){incoming++;showIncoming()}
    href='tickets '+arg
  }
  if(id==='contain'){
    reports.add(+arg);soundFX('driver')
    href='reports '+arg
  }
  if(id==='enable'||id==='mute'){
    audible=id==='enable'
    sound.settings({volume:65},!audible)
    $('#speaker').innerHTML=icon(audible?'volume':'muted')
    soundFX('snap')
    href='sound'
  }
  const app=href.split(' ')[0]
  if(!Object.hasOwn(info,app))return
  const w=sessions.get(app)||create(app)
  focus(app)
  render(w,href)
  if(app!=='shell')w.body.focus({preventScroll:true})
  if(active==='tickets')soundFX('paper')
}
function listTickets(root){
  const search=root.querySelector('#filter')
  const all=Array.from(new Set([...queue,...stories.keys()]))
  const draw=(page=0)=>{
    const phrase=search.value.trim().toLowerCase()
    const ids=all.filter(i=>{
      const j=stories[i],p=staff[j.person]
      return [j.title,p.name,p.role,j.type].some(s=>s.toLowerCase().includes(phrase))
    })
    const rows=ids.slice(page*8,page*8+8).map(i=>{
      const job=stories[i],person=staff[job.person]
      return '<button class="ticket-line" data-open="tickets '+i+'">'+avatar(person.portrait,37)+'<span><b>'+esc(job.title)+'</b><small>'+esc(person.name)+'   ·   #'+(4101+i)+'</small></span>'+(answered.has(i)?icon('check'):icon('arrow'))+'</button>'
    }).join('')
    root.querySelector('#ticket-list').innerHTML=rows||'<p>No matching tickets. Screenshot this historic moment.</p>'
    root.querySelector('.pages').innerHTML='<button class="win-key" id="prev" '+(page===0?'disabled':'')+'>Previous</button><small>'+(ids.length?page*8+1:0)+'–'+Math.min(ids.length,(page+1)*8)+' of '+ids.length+'</small><button class="win-key" id="next" '+((page+1)*8>=ids.length?'disabled':'')+'>Next</button>'
    root.querySelector('#prev').onclick=()=>draw(page-1)
    root.querySelector('#next').onclick=()=>draw(page+1)
    root.scrollTop=0
  }
  search.addEventListener('input',()=>draw())
  draw()
}
function ticket(index){
  const j=stories[index],v=staff[j.person],p=byId[j.type]
  return '<div class="tabs">'+button('Inbox','tickets','back')+'<small>Ticket #'+(4101+index)+'</small></div>'+
    head(v.role+'   /   '+v.name,j.title)+box(v.name,'“'+j.body+'”',v.portrait)+
    (answered.has(index)?'<div class="response"><b>Resolved by management</b><p>'+esc(p.consequence)+'</p></div>':
      '<div class="response"><b>Questionable workaround</b><p>'+esc(p.shortcut)+'.</p>'+button('Use workaround','resolve '+index,'bolt')+'</div>')+
    '<div class="actions">'+play('Fix it yourself','endless','&amp;case='+index)+button('Send to someone else','tickets '+((index+17)%stories.length),'arrow')+'</div>'+
    '<small>Practice at the '+stations[p.station].toLowerCase()+'. Your career save stays intact.</small>'
}
function shell(){
  const terminal=$('#cli')
  const log=$('#log')
  const draw=()=>{
    log.textContent=lines.slice(-25).join('\n')
    log.scrollTop=log.scrollHeight
    $('#typed').focus({preventScroll:true})
  }
  terminal.onsubmit=e=>{
    e.preventDefault()
    const arg=$('#typed').value.toLowerCase().trim().replace(/\s+/g,' ')
    $('#typed').value=''
    if(!arg)return
    lines.push('employee> '+arg)
    if(arg==='clear')lines.length=0
    else if(arg==='help')lines.push(commands.join('   /   ')+'   /   clear')
    else if(arg==='blame dns'){diagnosed=true;lines.push('Root cause     DNS\nEvidence       None\nTicket         Closed with confidence.')}
    else if(arg==='coffee')lines.push('Mug not found. Insert a mug and press any key.')
    else if(arg==='status')lines.push(diagnosed?'DNS blamed. Outlook remains poor.':'Payroll OK. DNS questionable. Coffee offline.')
    else if(arg==='play'){location.assign('play.html');return}
    else if(['tickets','staff'].includes(arg)){draw();open(arg);return}
    else lines.push('Not in the employee handbook. Try help.')
    draw();soundFX('keys')
  }
  draw()
}
function updateStatus(){
  const table=$('#live-status')
  if(!table)return
  const list=['Help desk','DNS','Coffee service','Production','Payroll','Printer 4B','Corporate AI']
  table.innerHTML=list.map((label,i)=>{
    const state=i===3?0:i===4?2:i===1&&diagnosed?2:(Math.floor(step/(i+1))+i*8)%3
    const ms=17+(17+step*23+i*223)%386
    return '<div class="service s'+state+'"><span><i class="led"></i>'+label+'</span><code>'+(state===0?'—':ms+' ms')+'</code><strong>'+['Down','Degraded','Online'][state]+'</strong></div>'
  }).join('')
  $('#last-check').textContent='Simulated readings • '+time.format(new Date())
}
function content(id,param){
  const i=Number(param)||0
  switch(id){
    case 'tickets':
      if(param!==undefined)return ticket(i)
      return head('Inbox / '+unread+' unread','Support Tickets')+
        '<label class="search">'+icon('scan')+'<input type="search" id="filter" placeholder="Find a ticket, caller or department" aria-label="Search all tickets"></label><div id="ticket-list"></div><div class="pages"></div>'
    case 'modes':return head(modes.length+' ways to regret your career','Choose a shift')+'<div class="mode-list">'+modes.map((m,j)=>
      '<a href="play.html?mode='+m.id+'">'+pixel(['pc','mail','server','chip','server','chip','pc','folder','terminal','file','chip','pc','file','pc'][j],29)+
      '<div><b>'+esc(m.name)+'</b><p>'+esc(m.body)+'</p><small>'+(saves?.read(j,daily)?'Continue saved shift':m.goal?m.goal+' cases':j===0?ranks.length+' ranks':'Open-ended')+'</small></div>'+icon('arrow')+'</a>').join('')+'</div>'
    case 'staff':{
      if(param!==undefined){
        const p=staff[i]
        return '<div class="tabs">'+button('Directory','staff','back')+button('Next employee','staff '+((i+1)%staff.length),'arrow')+'</div><div class="profile">'+avatar(p.portrait,133)+head(p.role,p.name)+'</div><p>'+esc(p.bio)+'</p><blockquote>“'+esc(p.talk)+'”</blockquote>'+button('Read their latest ticket','tickets '+stories.findIndex(x=>x.person===i),'mail',true)
      }
      return head('Hellcorp • Internal use only','Staff Directory')+'<div class="staff-grid">'+staff.map((p,j)=>'<button data-open="staff '+j+'">'+avatar(p.portrait,92)+'<strong>'+esc(p.name)+'</strong><small>'+esc(p.role)+'</small></button>').join('')+'</div>'+button('Employee feedback','reviews','chat')
    }
    case 'reviews':return head('Anonymous satisfaction survey','Feedback from the floor')+testimonials.map(([id,quote])=>box(staff[id].name,'“'+quote+'”',id)).join('')+button('Identify the anonymous reviewers','staff','people')
    case 'reports':{
      if(param!==undefined){
        const e=disasters[i]
        return '<div class="tabs">'+button('All reports','reports','back')+'<small>INC-'+(666+i)+'</small></div>'+head(reports.has(i)?'Contained':'Severity 1 / Customer impact',e.name)+
          '<p>'+esc(e.body)+'</p><div class="response"><b>Risk if ignored</b><p>'+esc(disasters[e.next].name)+'.</p></div>'+
          (reports.has(i)?'<blockquote>Incident contained. A postmortem is scheduled during lunch.</blockquote>':button(e.action,'contain '+i,'tools',true))+
          '<div class="actions">'+button('Follow the fallout','reports '+e.next,'arrow')+play('Play Daily Disaster','daily')+'</div>'
      }
      return head('Postmortems / entirely fictional','Incident Reports')+'<div class="report-list">'+disasters.map((e,j)=>'<button data-open="reports '+j+'"><small>INC-'+(666+j)+'</small><strong>'+esc(e.name)+'</strong>'+icon(reports.has(j)?'check':'alert',16)+'</button>').join('')+'</div>'
    }
    case 'evidence':{
      const [file,title,body]=photos[i]??photos[0],n=photos[i]?i:0
      return head('Exhibit '+(n+1)+' of '+photos.length,title)+'<img class="photo" src="media/shot-'+file+'.webp" width="1600" height="900" alt="'+esc(title)+'"><p>'+esc(body)+'</p>'+
        '<div class="tabs">'+button('Previous','evidence '+(n+photos.length-1)%photos.length,'back')+button('Next','evidence '+(n+1)%photos.length,'arrow')+play('Go there')+'</div>'
    }
    case 'status':return head('System status / Critical','Everything is fine.')+'<p>The dashboard team has been instructed to use more green.</p><div id="live-status"></div><small id="last-check"></small><div class="actions">'+button('Incidents','reports','alert')+button('Open terminal','shell','terminal')+'</div>'
    case 'shell':return '<div class="console"><pre id="log" aria-live="polite"></pre><form id="cli"><label for="typed">employee&gt;</label><input type="text" length="55" maxlength="70" spellcheck="false" autocomplete="off" autocapitalize="none" id="typed" aria-label="Fictional command"><button aria-label="Submit command">'+icon('arrow')+'</button></form></div><div class="tabs">'+button('Open tickets','tickets','mail')+play('Clock in')+'</div>'
    case 'build':case 'room':{
      const pc=id==='build',mode=pc?'pc':'server'
      return '<div class="demo-note"><strong>'+esc(pc?'Drag the mainboard into the empty case.':'Fit the four blades using the slot plan.')+'</strong><small>Live game • Practice session</small></div>'+
        '<iframe loading="eager" title="'+(pc?'Playable PC building exercise':'Playable server rack exercise')+'" src="play.html?demo='+mode+'&amp;embed" allow="fullscreen; xr-spatial-tracking"></iframe><div class="tabs"><small>Use Controls for step-by-step access.</small>'+play(pc?'Play PC Builder':'Play Server Room',mode)+'</div>'
    }
    case 'trailer':{
      const file=param==='bench'?'bench':'launch'
      return '<video controls playsinline preload="metadata" poster="media/'+file+'.webp"><source src="media/'+file+'.mp4" type="video/mp4"><track kind="captions" src="media/'+file+'.vtt" srclang="en" label="English"></video>'+
        '<div class="tabs">'+button(file==='launch'?'Watch After Hours':'Watch the launch trailer',file==='launch'?'trailer bench':'trailer','play')+play('Play now')+'</div>'
    }
    case 'about':return head('Hellcorp / New employee orientation','IT Department From Hell')+
      '<p>You’re the only IT employee left at Hellcorp. In a headset you do the job by hand: lift the phone, seat the memory, stamp the paperwork, put out the fire. Trace tangled cables, rebuild computers, settle production outages and reason with a printer on a first-name basis with the devil.</p>'+
      '<p>Start in a basement. Earn promotions, hire technicians and buy the building. Enjoy a 100% increase in responsibility.</p>'+
      '<blockquote>'+esc(languages[voice++%languages.length])+'</blockquote>'+
      '<p>A free, open-source game built in Blood and Blood XR. All companies, incidents and systems are fictional. Your saves live in this browser.</p>'+
      '<div class="actions">'+play('Play now')+button('Game modes','modes','game')+button('Reviews','reviews','chat')+'</div>'+
      '<a href="'+repo+'" target="_blank" rel="noopener" class="win-key">'+icon('github')+' Code, art &amp; contribution guide '+icon('arrowUp',15)+'</a>'
    case 'devices':return head('IT has approved these devices','Play in your browser')+
      box('Quest 3, Quest 3S and Android XR','Open this page in the headset’s browser, start the game and choose Enter VR. Controllers and bare hands both work. Sit or stand, walk with the left stick, and set the desk and your reach to fit. Bill shows you the rest.')+
      box('Desktop and laptop','Click to use. Drag to fit. Right-drag to look around. Press C for button controls or R to recenter.')+
      box('Phone and tablet','Tap the tool, tap the part or drag it into place. Rotate for a wider view.')+
      '<small>Requires WebAssembly. The 3D office needs WebGL 2. The fallback runs on the same simulation. No account or installation.</small>'+play('Clock in')
    case 'sound':return head('Sound mixer / Help desk','Office noises')+'<p>Portal effects are '+(audible?'on':'off')+'. Game audio has separate settings and starts after your first interaction.</p><div class="actions">'+button('Enable sounds','enable','volume',audible)+button('Mute','mute','muted',!audible)+'</div>'+play('Try ASMR Mode','asmr')
    case 'daily':return head(utc+'   /   Daily Disaster','Your daily emergency')+'<p>Three tickets, one incident and the same seed for every technician. Tomorrow’s emergency arrives at midnight UTC.</p><small>Seed '+daily+'</small>'+play('Start today’s shift','daily')
  }
}
function tick(){
  step++
  $('#clock').textContent=time.format(new Date())
  if(!$('#live-status')?.closest('[hidden]'))updateStatus()
  if(step%4===1)$('#news').textContent=['All systems down','DNS is on leave','Toner critically low','No coffee detected','Production offline','AI is still typing'][Math.floor(step/4)%6]
}
for(const el of $$('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
for(const el of $$('[data-pixel]'))el.innerHTML=pixel(el.dataset.pixel)
$('#speaker').innerHTML=icon('muted')
showIncoming()
drawStart()
handleDrag($('#incoming-bar'),tray,{top:4,bottom:54,disabled:()=>innerWidth<720})
tray.addEventListener('pointerdown',()=>{tray.style.zIndex=++topZ})
document.addEventListener('pointerdown',event=>{
  if(!event.target.closest('#start,.os-start,.mobile-open'))startMenu(false)
})
document.addEventListener('click',event=>{
  const target=event.target.closest('button,a')
  if(!target)return
  const {open:href,task,hide:close}=target.dataset
  if(href)open(href)
  else if(task)active===task?hide(task):focus(task)
  else if(close){
    tray.hidden=true
    if(close==='close')incoming++
    note(close==='min'?'Ticket minimized to Inbox.':'You closed the window. The ticket is still open.')
  }
})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){
    if(!$('#start').hidden)startMenu(false)
    else if(active)hide(active,true)
  }
})
window.addEventListener('resize',()=>{
  for(const w of sessions.values()){
    const z=w.el.style.zIndex
    w.el.removeAttribute('style')
    w.el.style.zIndex=z
  }
  tray.removeAttribute('style')
})
for(let i=0;i<21;i++){
  const s=document.createElement('i')
  s.style.cssText='left:'+(55+(i*37%46))+'%;bottom:'+(14+(i*31%74))+'%;animation-delay:-'+(i*.74)+'s;animation-duration:'+(4+i%5)+'s'
  $('#sparks').append(s)
}
tick()
setInterval(tick,3200)
if(location.hash&&Object.hasOwn(info,location.hash.slice(1)))open(location.hash.slice(1))
