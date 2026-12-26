import {icon,esc,avatar,logo,handleDrag} from './ui.js'
import {staff,disasters} from '../content/people.mjs'
import {modes,ranks} from '../content/catalog.mjs'
import {stations,problems} from '../content/problems.mjs'
import {tools} from '../content/contract.mjs'
import {stationIcons,button,primary} from './apps.js'
import {bit,free,workshop,layers,incident,reference,priority,money,objectName,serviceReady,guidance,blocker,countdown,reading,recovery} from './cases.js'

const get=id=>document.getElementById(id)
const html=(el,body)=>{if(el._html!==body){el._html=body;el.innerHTML=body}}
const caption=g=>g.dispatch.caption&&!g.closing?'<span class="dispatch"><b>Dispatch</b> '+esc(g.dispatch.caption)+'</span>':''
const key=(run,label,fig,cls='',title=label,size=18)=>'<button type="button" class="'+cls+'" data-run="'+esc(run)+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+icon(fig,size)+(label?'<span>'+esc(label)+'</span>':'')+'</button>'
const item=({label,run,tone='',icon:fig,detail})=>'<button type="button" class="win-key '+(tone==='main'?'primary':tone)+'" '+(run?'data-run="'+esc(run)+'"':'disabled')+'>'+icon(fig,18)+'<span>'+esc(label)+(detail?'<small>'+esc(detail)+'</small>':'')+'</span></button>'
function rows(row,g){
  switch(row.kind){
    case 'buttons':return '<div class="keys '+(row.items.length>3?'multi':'')+'">'+row.items.map(item).join('')+'</div>'
    case 'bars':return '<div class="plot" aria-label="'+esc(row.title)+'">'+row.data.map((n,i)=>{
      const top=row.limit?.[i],warning=top!==undefined&&n>top
      return '<div class="'+(warning?'over':'')+'"><samp>'+esc(n+(top===undefined?'':' / '+top))+'</samp>'+
        '<div style="height:'+Math.max(3,Math.round(44*n/row.max))+'px"></div><small>'+esc(row.labels[i])+'</small></div>'
    }).join('')+'</div>'
    case 'header':return '<h3>'+esc(row.body)+'</h3>'
    case 'text':return '<p class="'+row.tone+'">'+esc(row.body)+'</p>'
    case 'person':{
      const c=staff[row.n]
      return '<div class="contact">'+avatar(c.portrait,63)+'<div><strong>'+esc(c.name)+'</strong><small>'+esc(row.sub||c.role)+'</small></div></div>'+(row.body?'<p class="subject">'+esc(row.body)+'</p>':'')
    }
    case 'meter':return '<div class="meter"><strong>'+esc(row.name)+'</strong><span>'+row.value+' / '+row.max+esc(row.unit)+'</span><progress value="'+row.value+'" max="'+row.max+'"></progress></div>'
    case 'grid':return '<dl class="facts" aria-label="'+esc(row.title)+'">'+row.data.map(([key,v])=>'<div><dt>'+esc(key)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'
    case 'terminal':return '<div class="prompt"><output>'+esc(g.output.join('\n'))+'</output><form id="shell"><label for="command">it:~&gt;</label><input id="command" name="command" placeholder="help" spellcheck="false" maxlength="70" autocomplete="off" autocapitalize="none" aria-label="Fictional command"><button type="submit" title="Run">'+icon('arrow')+'</button></form></div>'
    case 'topology':return '<div class="nodes">'+layers.map((label,i)=>'<div class="'+(bit(row.mask,i)?'ok':'bad')+'">'+icon(['power','network','file','monitor','settings','drive','server','cloud'][i],22)+'<b>'+label+'</b><small>'+(bit(row.mask,i)?'Online':'Down')+'</small></div>').join('')+'</div>'
    default:return ''
  }
}
function resource(fig,label,value,run,tone='',percent=null){
  return '<button title="'+label+'" data-run="'+run+'" class="resource '+tone+'">'+icon(fig,17)+'<small>'+label+'</small>'+
    (percent!==null?'<i><em style="width:'+percent+'%"></em></i>':'')+'<strong>'+value+'</strong></button>'
}
export class Desktop{
  constructor(g){
    this.g=g
    this.window=get('window')
    this.title=get('app-title')
    this.body=get('app-body')
    this.hud=get('hud')
    this.dock=get('dock')
    this.ticket=get('pinned')
    this.top=get('hud-top')
    this.context=get('context')
    this.tip=get('inspect')
    this.x=0;this.y=0
    this.windows=new Map()
    this.pinned=true
    this.hidden=false
    this.hasMouse=false
    this.hover=''
    this.body.addEventListener('submit',event=>{
      if(event.target.id!=='shell')return
      event.preventDefault()
      const text=get('command').value
      get('command').value=''
      g.shell(text)
      get('command')?.focus()
    })
    this.hud.addEventListener('click',event=>{
      const btn=event.target.closest('[data-run]')
      if(btn&&!btn.disabled)g.run(btn.dataset.run)
    })
    this.hud.addEventListener('pointerdown',event=>{g.holdingUI=event.pointerType||'mouse'})
    window.addEventListener('pointerup',()=>{g.holdingUI=false})
    window.addEventListener('pointercancel',()=>{g.holdingUI=false})
    this.g.rt.canvas.addEventListener('pointermove',e=>{
      this.hasMouse=e.pointerType==='mouse'
      this.x=e.clientX;this.y=e.clientY
      if(this.tip.textContent)this.position()
    })
    this.g.rt.canvas.addEventListener('pointerleave',()=>{this.hasMouse=false;this.tip.hidden=true})
    this.g.rt.canvas.addEventListener('dblclick',()=>{if(!g.d.hovering&&!g.d.held)g.run('!center')})
    handleDrag(this.title,this.window,{top:55,bottom:52,disabled:()=>innerWidth<660||this.zoomed})
    handleDrag(this.ticket,this.ticket,{top:55,bottom:52,disabled:()=>innerWidth<660})
    window.addEventListener('resize',()=>{
      this.window.removeAttribute('style')
      this.ticket.removeAttribute('style')
    })
    html(get('show-hud'),icon('apps')+'<span>HUD</span>')
    html(get('xr-mirror'),logo+'<h2>On headset duty</h2>'+key('!exitvr','Return to screen','monitor','win-key'))
  }
  topBar(d){
    const g=this.g,urgent=d.disasters!==0
    const bonus=d.mode===2?resource('clock','Weekend',countdown(Math.max(0,480-d.seconds)),'@details','time'):null
    const main='<div class="brand-box"><button class="brand" title="Open apps" data-run="@home">'+logo+'<b>HELLDESK</b>'+icon('down',13)+'</button>'+
      '<button class="shift" title="Game modes" data-run="@modes"><span>'+esc(modes[d.mode].name)+'</span><small>'+(d.mode===0?'Day '+String(d.day).padStart(2,'0')+'  ·  '+esc(ranks[d.rank][1]):d.mode===12?d.seed:d.done+' resolved')+'</small></button></div>'
    const stats='<div class="resources">'+(bonus||'')+
      (workshop(d)?resource('chip','Benchmark',String(d.high),'@bench'):
        (d.chill?resource('heart','Stress','Off','@settings','calm'):resource('heart','Patience',d.patience+'%','@break',d.patience<28?'bad':'health',d.patience))+
        resource('pulse','Uptime',d.uptime+'%','@topology',d.uptime<50?'bad':'calm')+
        resource('dollar','Budget',money(d.cash),'@department','funds'))+'</div>'
    const right='<div class="global-keys">'+(d.mode===13?key('@coop','','people','link','Co-op'): '')+
      (urgent?key('@incidents','Incident','alert','alarm','Respond to incidents'):key('@break','','coffee','hide-small','Take a break'))+
      key('!mute','',d.volume?'volume':'muted','hide-small',d.volume?'Mute (M)':'Unmute (M)')+
      key('!full','','expand','hide-small','Fullscreen')+
      key('@settings','','settings','','Preferences')+key('!pause','','pause','','Pause (Esc)')+
      key('!vr','Enter VR','headset','vr'+(g.rt.canXR?' available':''),'Enter immersive VR')+'</div>'
    html(this.top,main+stats+right)
  }
  taskbar(d){
    const p=problems[d.job]
    const stationsNav=stations.map((label,i)=>'<button data-run="!to '+i+'" class="station'+(d.station===i?' current':'')+(p.station===i&&!free(d)&&!d.stage?' required':'')+'" title="'+label+' ('+(i+1)+')" aria-pressed="'+(d.station===i)+'">'+
      icon(stationIcons[i],20)+'<span>'+esc(label)+'</span><kbd>'+(i+1)+'</kbd></button>').join('')
    html(this.dock,'<div class="start">'+key('@home','Apps','apps','launch','Applications')+
      key('!ticket',free(d)?'Workshop':'Ticket','ticket','launch ticket','Current ticket (T)')+'</div>'+
      '<div class="stations">'+stationsNav+'</div><div class="utility">'+key('@equipment','Controls','tools','launch','Equipment controls (C)')+
      key('!center','','target','launch recenter','Recenter (R)')+key('!hud','','min','launch disappear','Hide HUD (H)')+'</div>')
  }
  pin(d){
    const g=this.g, show=!free(d)&&!d.stage&&this.pinned
    this.ticket.hidden=!show
    if(!show)return
    const {title,employee,body}=incident(d),active=primary(d)
    html(this.ticket,'<div class="pin-bar">'+icon('ticket',17)+'<strong>Ticket '+reference(d)+'</strong><span>'+priority(d)+'</span>'+key('!unpin','','min','','Minimize ticket',14)+'</div>'+
      '<div class="case-note"><div class="contact">'+avatar(employee.portrait,42)+'<div><strong>'+esc(employee.name)+'</strong><small>'+esc(employee.role)+'</small></div></div>'+
      '<button class="subject" data-run="@ticket">'+esc(title)+'</button>'+
      '<p class="note">'+esc(d.scanned?reading(d):body)+'</p>'+
      '<div class="keys">'+item(active)+key('@ticket','Open','arrowUp','win-key','Open ticket',15)+'</div></div>')
    this.ticket.classList.toggle('compact',d.station===1||d.station===3||g.panel!=='')
  }
  hints(d){
    const g=this.g
    const current=problems[d.job].station===d.station,done=serviceReady(d),freePlay=free(d)
    const danger=!!d.disasters
    const show=d.showHint||(!freePlay&&done)||freePlay&&d.mode!==11
    const follow=current&&done&&blocker(d)
    const str=danger?disasters[d.lastDisaster].name+' · '+recovery(d,{visible:!!g.rt.gl}):follow?follow[0]:show?guidance(d):
      d.held?'Release to fit  •  Scroll to rotate':d.selection?'Choose a matching slot':d.tool!==0?tools[d.tool]+' equipped':problems[d.job].name
    const run=danger?'@incidents':follow?'@'+follow[1]:d.station===5?'@terminal':'@equipment'
    const aside=d.mode===11?'':key(run,str,danger?'alert':done?'check':show?'target':'tools','instruction'+(danger?' danger':''),str,16)
    html(this.context,aside+
      (freePlay&&d.station!==1||d.mode===11?'':item(danger?button('Respond','@response '+d.lastDisaster,'main','alert'):primary(d)))+
      (d.mode!==11&&!freePlay&&!done&&!d.verified?key('hint','','bulb','tiny'+(d.showHint?' active':''),d.showHint?'Hide repair hints':'Show repair hints',17):''))
    this.context.hidden=!!d.stage||g.paused
    html(get('toast'),caption(g)+esc(g.feedback))
    get('toast').hidden=(!g.feedback&&!g.dispatch.caption)||!!g.panel
  }
  position(){
    const px=Math.min(this.x+15,innerWidth-this.tip.offsetWidth-9)
    const py=Math.min(this.y+19,innerHeight-this.tip.offsetHeight-61)
    this.tip.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px)'
  }
  pointer(){
    const g=this.g,d=g.d
    const title=this.hasMouse&&!g.paused&&!this.hidden?objectName(d.held||d.hovering,d):''
    const cursor=d.held?'grabbing':d.hovering?'pointer':'default'
    if(this.cursor!==cursor){g.rt.canvas.style.cursor=cursor;this.cursor=cursor}
    if(title===this.hover&&this.tip.hidden===!title)return
    this.hover=title
    this.tip.hidden=!title
    if(title){this.tip.textContent=title;this.position()}
  }
  zoom(){this.zoomed=!this.zoomed;this.window.classList.toggle('zoomed',this.zoomed)}
  showPanel(g){
    if(!g.panel){this.window.hidden=true;this.shown='';return}
    const model=g.screen()
    const changed=this.shown!==g.panel
    this.shown=g.panel
    this.window.hidden=false
    this.window.dataset.screen=g.panel.split(' ')[0]
    this.window.classList.toggle('modal',g.paused||g.panel==='report')
    if(g.paused||g.panel==='report')this.window.removeAttribute('style')
    html(this.title,icon(model.icon,18)+'<strong>'+esc(model.title)+'</strong><div class="title-actions">'+
      (g.trail.length?key('!back','','back','','Back',14):'')+key('!zoom','','max','','Maximize',15)+key('!dismiss','','close','','Close',15)+'</div>')
    const old=this.body.scrollTop,focus=document.activeElement
    const typed=get('command')?.value||''
    const text=model.rows.map(row=>rows(row,g)).join('')
    if(this.body._html!==text){
      const name=focus?.dataset?.run
      html(this.body,text)
      if(get('command'))get('command').value=typed
      if(changed)this.body.scrollTop=0
      else{
        const picked=name&&Array.from(this.body.querySelectorAll('[data-run]')).find(el=>el.dataset.run===name)
        if(focus?.id==='command')get('command')?.focus({preventScroll:true})
        else if(picked)picked.focus({preventScroll:true})
        this.body.scrollTop=old
      }
    }
    html(get('app-status'),icon(g.feedback?'pulse':'drive',14)+'<span>'+caption(g)+esc(g.feedback||(g.unsaved?'Storage unavailable · local save disabled':g.peer||'Progress saved on this device'))+'</span>')
  }
  draw(){
    const g=this.g,d=g.d
    document.body.classList.toggle('quiet',this.hidden)
    this.hud.dataset.station=d.station
    this.hud.dataset.xr=!!g.rt.xr
    get('show-hud').hidden=!this.hidden
    get('xr-mirror').hidden=!g.rt.xr
    if(g.rt.xr||this.hidden)return
    get('pause-shade').hidden=!g.paused
    this.topBar(d)
    this.pin(d)
    this.taskbar(d)
    this.hints(d)
    this.showPanel(g)
  }
}
