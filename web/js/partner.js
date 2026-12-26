// Optional two-person play. No lobby service, account, STUN, TURN or analytics.
// Only the lead can publish a snapshot. The other desk sends numbered game actions.
// Both ends have a private local save, headset, hands and comfort preferences.
import {actions,version} from '../content/contract.mjs'
import {esc,icon} from './ui.js'

const allowed=new Set(actions.filter(k=>!['start','back','pause','recenter','setting','recover','lesson'].includes(k)))
const signalSize=24000
const limit=100000
const packet=(name,args)=>typeof name==='string'&&allowed.has(name)&&Array.isArray(args)&&args.length<=3&&args.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=limit)
const generate=()=>Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join('-').toUpperCase()
const invite=description=>btoa(JSON.stringify({type:description.type,sdp:description.sdp}))
const read=(str,type)=>{
  if(str.length>signalSize)throw Error('Invite too long.')
  const data=JSON.parse(atob(str.trim()))
  if(data.type!==type||typeof data.sdp!=='string'||!data.sdp.startsWith('v=0')||!data.sdp.includes('m=application ')||/m=(audio|video)/.test(data.sdp))throw Error('Invalid invite.')
  return {type,sdp:data.sdp}
}
function ctl(body,id,active=false){
  return '<button type="button" class="win-key '+(active?'primary':'')+'" data-pair="'+id+'">'+body+'</button>'
}
export class Partner{
  constructor(game){
    this.g=game
    this.modal=document.getElementById('link')
    this.modal.onclick=e=>{
      const btn=e.target.closest('[data-pair]')
      if(btn)this.click(btn.dataset.pair)
    }
    this.epoch=0
    this.sequence=0
    this.guest=false
    this.connected=false
    this.sendAction=(name,args)=>this.action(name,args)
  }
  menu(){this.draw();if(!this.modal.open)this.modal.showModal()}
  draw(){
    const signed=this.connected
    const label=signed?(this.guest?'Following the lead technician':'Lead technician · one teammate connected'):(this.state||'Pair a second technician')
    const local='<h3>Same browser</h3><p>Open a second tab on this device. The second player can use another window or display.</p><div class="keys">'+ctl('Open second desk','tab')+ctl('Enter desk code','join')+'</div>'
    const remote='<h3>Two devices on one network</h3><p>Each player opens Co-op. Exchange the invite and reply privately. They contain connection details. A direct data channel carries game state only.</p><div class="keys">'+ctl('Create invite','host')+ctl('Use invite','guest')+'</div>'
    const body=signed?'<p>Both technicians can operate hardware, handle calls and resolve tickets. The lead controls the clock and save. Your camera and comfort settings stay local.</p>':this.body||local+(globalThis.RTCPeerConnection?remote:'')
    this.modal.innerHTML='<div class="win-title">'+icon('people')+'<strong>Shared shift</strong><button data-pair="hide" aria-label="Close">'+icon('close',16)+'</button></div><div class="app-body"><p class="'+(signed?'good':'callout')+'">'+esc(label)+'</p>'+body+
      '<div class="keys">'+(this.body||signed?ctl(signed?'Disconnect':'Cancel pairing','stop'):'')+ctl(signed?'Continue':'Back to work','hide',true)+'</div></div>'
  }
  manual(title,code='',paste='',go=''){
    this.body='<p>'+esc(title)+'</p>'+(code?'<textarea aria-label="Your code" id="link-code" readonly>'+esc(code)+'</textarea>'+ctl('Copy code','copy'):'')+
      (paste?'<label for="link-reply">'+esc(paste)+'</label><textarea id="link-reply" maxlength="'+signalSize+'" spellcheck="false" autocomplete="off"></textarea>'+ctl('Connect',go,true):'')
    this.draw()
  }
  async click(id){
    const value=this.modal.querySelector('#link-reply')?.value.trim()||''
    try{
      if(id==='copy'){
        const code=this.modal.querySelector('#link-code')
        code.select()
        await navigator.clipboard?.writeText(code.value).catch(()=>{})
        return
      }
      if(id==='hide'){this.modal.close();return}
      if(['tab','join','host','guest','stop'].includes(id))this.close()
      if(id==='stop'){this.draw();return}
      if(id==='tab'){
        const key=generate()
        this.tab(key,false)
        this.manual('Waiting for a second tab. If it was blocked, open Cooperative IT Support in another window and enter this code.',key)
        window.open('play.html?mode=coop#desk='+key,'_blank','noopener')
      }else if(id==='join'){
        this.manual('Use the code from the other tab.','','Desk code','joinHere')
      }else if(id==='joinHere'){
        if(!/^[A-Z0-9]{1,7}-[A-Z0-9]{1,7}$/.test(value.toUpperCase()))throw Error('Unknown desk.')
        this.tab(value.toUpperCase(),true)
        this.manual('Waiting for the lead technician…')
      }else if(id==='host'){
        this.state='Collecting local connection details…'
        this.body='<p>Use Co-op on the other device.</p>'
        this.draw()
        const pc=this.rtc(false)
        this.wire(pc.createDataChannel('hellcorp',{ordered:true}))
        const code=await this.gather(pc,await pc.createOffer())
        if(pc!==this.pc)return
        this.state='Waiting for the second desk'
        this.manual('Send this invite to your teammate.',code,'Paste their reply','reply')
      }else if(id==='guest')this.manual('Ask the lead for their invite.','','Paste the invite','answer')
      else if(id==='answer'){
        const offer=read(value,'offer')
        const pc=this.rtc(true)
        await pc.setRemoteDescription(offer)
        const answer=await this.gather(pc,await pc.createAnswer())
        if(pc!==this.pc)return
        this.state='Almost on the payroll'
        this.manual('Send this reply to the lead. Leave this page open.',answer)
      }else if(id==='reply'){
        const answer=read(value,'answer')
        await this.pc.setRemoteDescription(answer)
        if(!this.connected)this.manual('Connecting to your teammate…')
      }
    }catch{
      this.state='Could not pair. Check both codes and make sure these devices can reach each other.'
      this.draw()
    }
  }
  async gather(pc,description){
    await pc.setLocalDescription(description)
    if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
      const done=()=>{clearTimeout(timeout);pc.removeEventListener('icegatheringstatechange',check);resolve()}
      const check=()=>{if(pc.iceGatheringState==='complete')done()}
      const timeout=setTimeout(done,6000)
      pc.addEventListener('icegatheringstatechange',check)
    })
    return invite(pc.localDescription)
  }
  tab(key,guest){
    const channel=this.local=new BroadcastChannel('hell-desk-'+key)
    this.guest=guest
    this.identity=generate()
    this.tx=p=>channel.postMessage({...p,from:this.identity})
    channel.onmessage=e=>{
      const data=e.data
      if(this.other&&data?.from!==this.other)return
      if(!this.other&&data?.from)this.other=data.from
      this.receive(data)
    }
    if(guest)this.send({kind:'hello',version})
  }
  rtc(guest){
    this.guest=guest
    const pc=this.pc=new RTCPeerConnection({iceServers:[]})
    pc.ondatachannel=event=>{if(event.channel.label==='hellcorp')this.wire(event.channel)}
    pc.onconnectionstatechange=()=>{
      if(pc===this.pc&&['failed','closed'].includes(pc.connectionState))this.close(false)
    }
    return pc
  }
  wire(channel){
    this.channel=channel
    this.tx=p=>{if(channel.readyState==='open'&&channel.bufferedAmount<256*1024)channel.send(JSON.stringify(p))}
    channel.onopen=()=>{if(this.guest)this.send({kind:'hello',version})}
    channel.onmessage=e=>{
      if(channel!==this.channel||typeof e.data!=='string'||e.data.length>20000)return
      try{this.receive(JSON.parse(e.data))}catch{this.close(false)}
    }
    channel.onclose=()=>{if(channel===this.channel)this.close(false)}
  }
  send(packet){if(this.tx)try{this.tx(packet)}catch{this.close(false)}}
  joined(){
    // These tabs share localStorage. A restored pre-pair snapshot must never
    // overwrite the lead's newer save, even on disconnect, pagehide or a timer.
    if(this.guest&&this.local)this.g.preview=true
    this.connected=true
    this.g.peer=this.guest?'Second technician · connected':'Lead technician · connected'
    if(this.modal.open)this.draw()
    this.g.notice(this.g.peer)
  }
  receive(msg){
    if(this.g.d.mode!==13||!msg||typeof msg!=='object')return
    if(msg.kind==='bye'){this.close(false);return}
    const g=this.g
    if(!this.guest){
      if(msg.kind==='hello'&&msg.version===version){
        this.joined()
        this.broadcast()
      }else if(this.connected&&msg.kind==='action'&&packet(msg.name,msg.args)){
        const current=msg.serial===g.d.serial&&(msg.stage===undefined||msg.stage===g.d.stage)
        if(current&&!g.paused)g.remote(msg.name,msg.args)
        this.broadcast()
      }
    }else if(msg.kind==='snapshot'&&Number.isSafeInteger(msg.seq)&&msg.seq>this.epoch&&Array.isArray(msg.state)&&msg.state[1]===13){
      const joining=!this.connected
      const {message,sfx}=g.d
      if(joining)this.before=g.sim.snapshot()
      if(!g.sim.restore(msg.state,true))return
      // A guest's private volume or calibration change can advance its local revision.
      // Ignore repeated lead events and confirmations of an action already heard here.
      const heard=g.revision===g.d.revision&&message===g.d.message&&sfx===g.d.sfx
      const fresh=!joining&&this.leadRevision!==g.d.revision&&!heard
      this.leadRevision=g.d.revision
      this.serial=g.d.serial
      this.stage=g.d.stage
      this.epoch=msg.seq
      if(joining)this.joined()
      g.changed({sync:joining,fresh})
      g.refresh()
    }
  }
  broadcast(){
    if(this.guest||!this.connected)return
    this.send({kind:'snapshot',seq:++this.sequence,state:this.g.sim.snapshot()})
  }
  action(name,args){
    if(!this.guest||!this.connected||!packet(name,args))return false
    // Posting a receipt advances the guest before physical actions are drained.
    // Address the page last acknowledged by the lead, including its receipt stage.
    this.send({kind:'action',name,args,serial:this.serial,stage:this.stage})
    return true
  }
  sendPhysical(){if(this.guest&&this.connected)this.g.sim.physicalActions(this.sendAction)}
  close(notify=true){
    const g=this.g
    if(notify&&this.connected)this.send({kind:'bye'})
    const guest=this.guest&&this.connected
    const shared=guest&&!!this.local
    this.connected=this.guest=false
    this.tx=this.channel=null
    this.pc?.close()
    this.local?.close()
    this.pc=this.local=this.other=null
    this.state=this.body=g.peer=''
    this.sequence=this.epoch=0
    if(guest&&this.before){
      g.sim.restore(this.before)
      g.lastPointer=g.d.pointerDown
      g.changed({sync:true})
      g.openPanel('coop',false)
      if(shared)g.notice('Disconnected. This tab is in practice mode. The lead keeps the save.')
    }
    this.before=null
    if(!notify){this.state='Teammate disconnected.';g.notice(this.state)}
    if(this.modal.open)this.draw()
    g.refresh()
  }
}
