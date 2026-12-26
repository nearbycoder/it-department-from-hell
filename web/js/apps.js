// A window describes its content once. The flat host draws DOM controls, the headset
// paints a touchable tablet, and both dispatch these same short, numbered game actions.
import {preferences,followup,styles,explanation as explanations} from '../content/calls.mjs'
import {responses,orderFor} from '../content/responses.mjs'
import {lab,editor} from './lab.js'
import {parts,sockets,kinds,units,eras,modes,decor,systems,ranks,languages,looms,companies,upgrades,environments} from '../content/catalog.mjs'
import {problems,stations} from '../content/problems.mjs'
import {stories} from '../content/stories.mjs'
import {staff,disasters,meetings} from '../content/people.mjs'
import {tools,devices} from '../content/contract.mjs'
import {defaults,lines} from './audio.js'
import {incident,pinNames,colour,blades,keyNames,chant,bit,free,workshop,post,layers,folders,playbook,
  money,countdown,reference,priority,hardwareReading,guidance,blocker,serviceReady,numbers,reading,receiptAction,invoice,openIncidents,printerFault} from './cases.js'

export const button=(label,run,tone='',icon='',detail='')=>({label,run,tone,icon,detail})
const b=button
export const B=(...items)=>({kind:'buttons',items:items.filter(Boolean)})
const T=(body,tone='')=>({kind:'text',body,tone})
const H=body=>({kind:'header',body})
const P=(n,body='',sub='')=>({kind:'person',n,body,sub})
const M=(name,value,max,unit='')=>({kind:'meter',name,value,max,unit})
const G=(title,data)=>({kind:'grid',title,data})
const W=(title,icon,...rows)=>({title,icon,rows:rows.flat().filter(row=>row&&(row.kind!=='buttons'||row.items.length))})
const n=(label,page,icon='',active=false)=>b(label,'@'+page,active?'active':'',icon)
const action=(label,run,icon='arrow')=>b(label,run,'main',icon)
const urgent=(label,run,icon='alert')=>b(label,run,'alert',icon)
const explanation=(label,run,detail,icon,tone)=>B(b(label,run,tone,icon,detail))
const localActions=['desk','bench','cables','rack','printer','terminal']
const modeIcons=['case','ticket','deploy','chip','server','network','bolt','file','bot','printer','tools','headphones','calendar','people','headphones']
const finish=['The client is happy. We have referred them to HR.','The queue has requested a larger queue.','No weekend work. Nobody move.','Four machines built. Your tiny screws will be missed.','You can hear the fans again. All six services survived.','The spaghetti is now linguine.','Six fires out. Investors have discovered a seventh.','Fourteen signatures and a small miracle.','The assistant is now a very expensive clock.','The copier accepts your offering. For now.','','','The planet has until midnight to prepare.','Two technicians. One chair. An acceptable survival rate.','You know everything Bill knows. It took eleven minutes.']
const upgradeIcons=['scan','tools','people','fan','mail','power','cloud','people','case','tower']
const settingLabels=['Stress-free','Volume','Desk height','Movement','Turning','Machine distance','Tablet side','Graphics','Precision snap','Reduced effects','Operating system','Workspace','Your height','Arm reach']
const choices=[['Off','On'],[],[],['Walk + teleport','Walk','Teleport','Stay put'],['Snap 30°','Snap 45°','Smooth'],['Far','Normal','Near'],['Right','Left'],['Auto','Smooth','Sharp'],['Off','On'],['Off','On'],systems.map(a=>a[0]),environments.map(a=>a[0])]
const options=(i,current)=>[H(settingLabels[i]),B(...choices[i].map((label,k)=>b(label,'setting '+i+' '+k,current===k?'active':'')))]
const alter=(i,label,value,step,max,unit='')=>B(b('−','setting '+i+' '+Math.max(0,value-step)),b(label+' '+(i===2?56+2*value:i===12?(value<20?'−':'+')+Math.abs(value*2-40):i===13?'+'+10*value:value)+unit,'','value'),b('+','setting '+i+' '+Math.min(max,value+step)))
export const stationIcons=['monitor','chip','network','server','printer','terminal']
export function stationButtons(d){
  const tab=(label,i)=>b(label,'!to '+i,d.station===i?'active':'',stationIcons[i])
  return [B(...stations.slice(0,3).map(tab)),B(...stations.slice(3).map((label,i)=>tab(label,i+3)))]
}
export function primary(d){
  if(d.stage)return action('Report','@report','file')
  if(free(d))return d.station===1?action('Benchmark','bench','gauge'):action('Controls','@equipment','tools')
  if(d.verified)return action('Reply & close','@reply','send')
  const lock=blocker(d)
  if(lock&&serviceReady(d))return urgent(lock[0],'@'+lock[1])
  if(serviceReady(d))return action('Verify fix','verify','check')
  const p=problems[d.job]
  if(d.station!==p.station)return action(stations[p.station],'!to '+p.station,stationIcons[p.station])
  if(!d.scanned)return action('Diagnose','scan','scan')
  if(d.station===5)return action('Open console','@terminal','terminal')
  if(d.station===1&&d.pcOn&&!d.boot&&d.glass&&!d.latch&&!d.points)return action('Benchmark','bench','gauge')
  return action('Verify fix','verify','check')
}
export function toolMenu(d){
  return B(...tools.map((label,i)=>b(label,i===2?'scan':i===4?'trace':'tool '+i,d.tool===i?'active':'')))
}
export function app(name,d,context={}){
  const [id,param]=name.split(' '),a=Number(param)||0
  const p=problems[d.job],caller=staff[d.caller],job=stories[d.scenario],mode=modes[d.mode]
  const cost=price=>workshop(d)?'Free':money(invoice(d,price))
  const freePlay=free(d),grade=ranks[d.rank][1],hint=guidance(d)
  const backlog='Queue '+(d.backlog?('('+d.backlog+')'):'')
  const dispatch=blocker(d)
  const stationsBar=stationButtons(d)
  const again=B(n('Ticket','ticket','ticket'),n('Stations','stations','tools'),n('Apps','home','apps'))
  const traffic=d.disasters?B(urgent('Active incidents','@incidents')):null
  const active=primary(d)
  const contact=incident(d)
  const buyable=workshop(d)?4:Math.min(4,1+Math.floor((d.rank+1)/2)+(bit(d.perks,1)?2:0))
  if(id==='ticket'&&d.stage)return app('report',d,context)
  if((id==='reply'||id==='explain')&&!d.verified)return app('ticket',d,context)
  if(id==='ticket'&&freePlay)return W(mode.name,'tools',T(mode.body),T(hint,'callout'),stationsBar,
    B(n('Equipment','equipment','tools'),n('Inventory','parts','chip'),n('Decor','decor','plant')),B(n('Settings','settings','settings'),n('Games','modes','game')))
  switch(id) {
    case 'home':return W(systems[d.os][0],'apps',
      T(companies[d.company].name+'  /  '+grade,'mono'),T(systems[d.os][2]),traffic,
      B(n('Ticket','ticket','ticket'),!freePlay&&n(backlog,'queue','mail'),n('Stations','stations','tools')),
      B(n('Console','terminal','terminal'),n('Network','topology','network'),n('Inventory','parts','chip')),
      B(n('Department','department','case'),n('Office','decor','plant'),n('Staff','staff','people')),
      B(n('Settings','settings','settings'),n('Field guide','guide','help'),n('Games','modes','game')),
      B(context.xr&&b('Exit VR','!exitvr','','headset'),d.mode===13&&n('Co-op','coop','people'),b('Pause','!pause','','pause'),b('Clock out','!home','','power')))
    case 'stations':return W('Workstations','tools',T('Bring any machine to the work mat. The chair stays here.'),stationsBar,
      B(n('Controls','equipment','tools'),n('Diagnostics','telemetry','scan')),toolMenu(d),again)
    case 'ticket':return W('Ticket '+reference(d),'ticket',
      P(d.caller,contact.title,caller.role+'  /  '+priority(d)),T('“'+contact.body+'”'),traffic,
      dispatch&&dispatch[1]!=='incidents'&&B(urgent(dispatch[0],'@'+dispatch[1])),
      B(active,!d.verified&&n('Talk','chat','chat'),n('Details','details','file')),
      d.scanned&&T(contact.asset+' · '+reading(d),'callout'),d.showHint&&T(hint,'good'),
      B(n('Controls','equipment','tools'),b(d.showHint?'Hide hint':'Hint','hint','','bulb'),d.mode!==3&&n('Shortcut','shortcut','bolt')),
      B(n('Queue','queue','mail'),n('Stations','stations','monitor'),n('Apps','home','apps')))
    case 'details':return W('Service record','file',H(p.name),T(contact.issue,'mono'),T(contact.account),T(contact.context,'callout'),
      d.scanned&&[H('Initial diagnosis'),T(p.clue),H('Live check'),T(reading(d),serviceReady(d)?'good':'callout')],
      G('Case file',[['Open for',countdown(d.age)],['Priority',priority(d)],['Owner',caller.name],['Desk',stations[p.station]],['Errors',d.errors],['Trust',d.trust+'/10']]),
      d.escalated&&T('“'+caller.escalation+'”','warn'),
      B(n('Call','chat','chat'),n('Run checks','telemetry','scan'),n('Ticket','ticket','ticket')))
    case 'chat':return W('Caller on line','chat',P(d.caller,caller.bio,caller.role+'  /  Trust '+d.trust+'/10'),T('“'+job.body+'”'),
      d.escalated&&T('“'+caller.escalation+'”','warn'),
      bit(d.chat,0)?T('“'+caller.talk+'”','callout'):explanation(caller.ask,'dialogue 0','Ask what happened and get a diagnostic clue.','chat'),
      bit(d.chat,0)&&T(p.clue,'good'),
      bit(d.chat,1)?T('“'+caller.kind+'”','callout'):explanation('“That sounds frustrating.”','dialogue 1','Reassure the caller. Gain trust and 3 patience.','heart'),
      bit(d.chat,2)?T('“'+caller.snark+'”','warn'):explanation('“Have you tried reading?”','dialogue 2','Gain 6 patience. Risk an escalation.','bolt'),
      B(n('Back to ticket','ticket','ticket'),d.complication===3&&n('Sign-off','approvals','file')))
    case 'approvals':{
      const needed=(d.caller+d.approval+d.variant)%3
      return W('Change approval','file',d.complication===3?
        [T('The caller brought in your manager. They need something to forward.'),B(action('File a manager’s note','approve','file'))]:
        d.mode===7&&d.approval<2?[T('Approval '+(d.approval+1)+' of 2','mono'),T('Find a signature for '+['the employee record','the spending request','the access review'][needed]+'.'),
        B(...folders.map((name,i)=>b(name,'approve '+i)))]:T('All necessary signatures accounted for.','good'),again)
    }
    case 'shortcut':return W('Questionable workaround','bolt',H(p.shortcut),T(p.consequence,'callout'),
      T('Collect $12 and 6 XP. Lose 15 uptime and some trust. Add two tickets. Every second shortcut can trigger an incident.','warn'),
      B(urgent('Do it anyway','shortcut','bolt'),n('Back to work','ticket','ticket')))
    case 'reply':return W('Send resolution','send',P(d.caller,job.title),T('Checks passed. How much documentation did they buy?','good'),
      d.understood?T('Caller briefed. +$15 and +10 XP on close.','good'):explanation('Explain the fix','@explain','Match the caller’s request for extra pay and trust.','chat'),
      explanation('“Fixed. Here’s what happened.”','close 0','Write up the case. Extra XP and trust.','file','main'),
      explanation('“Done.”','close 1','Use the remaining characters on yourself. Gain 5 patience.','check'),B(n('Review ticket','ticket','ticket')))
    case 'explain':{
      const [,question,good,poor]=preferences[d.caller]
      const heard=d.calls[d.caller]
      const reply=d.understood?good:d.explained?poor:''
      return W('Explain the fix','chat',P(d.caller,heard>=2?followup[d.style]:question,caller.role),
        reply&&T('“'+reply+'”',d.understood?'good':'warn'),
        d.understood?[T('A miracle in the field of communication. Earn $15 and 10 XP when you close.','callout'),B(action('Send reply','@reply','send'))]:
        [T('Choose an explanation. A miss costs 3 patience and one point of trust.','mono'),
          ...explanations[p.id].map((line,i)=>explanation(styles[i],bit(d.explained,i)?'':'dialogue '+(i+3),line,bit(d.explained,i)?'close':'chat',bit(d.explained,i)?'dim':'')),
          B(n('Skip','reply','back'))])
    }
    case 'queue':return W('Incoming requests','mail',
      T('Backlog '+d.backlog+'  /  '+d.done+' closed  /  '+d.avoided+' handled by the team','mono'),
      freePlay||d.mode===12?T('This mode has a fixed schedule.'): [
        T('The next four assignments. Changing jobs puts this one back in the queue. Any unfinished repair will be reset.'),
        ...Array.from(d.queue,(value,i)=>{const item=stories[value-1];return explanation(item.title,'@defer '+i,staff[item.person].name+' · '+item.type,'ticket')})],
      B(n('Current ticket','ticket','ticket'),n('History','history','file')))
    case 'defer':return W('Defer this ticket?','mail',T('Switch to “'+stories[d.queue[a]-1].title+'” and lose 3 patience. Your current work goes to the back of the pile.'),
      B(urgent('Reassign','defer '+a),n('Cancel','queue','mail')))
    case 'history':return W('Outbox','file',H(d.done+' closed  /  '+d.workarounds+' workarounds'),
      !d.done&&T('Nothing yet. Try fixing something.'),
      Array.from(d.history).filter(Boolean).map(i=>T(stories[i-1].title)),again)
    case 'incidents':return W('Incident command','alert',
      d.disasters?[T('Work at the source, follow a recovery order for '+(d.buzz?1:3)+' patience, or send an on-call tech.','warn'),
        ...openIncidents(d).flatMap(i=>{
          const v=disasters[i]
          return [H(v.name),T(v.body),B(action(v.action,'@response '+i,'tools'),b('On-call '+cost(25),'contain '+i+' 1','','people'))]
        }),
        T(d.chain>=3||d.disasterTime>=32?'Propagation stopped. Contain the remaining incidents.':'Next risk  /  '+disasters[disasters[d.lastDisaster].next].name+' • '+(32-d.disasterTime)+'s','mono')]:
      T('All clear. The fire has been moved to a different cost center.','good'),again)
    case 'response':{
      if(!bit(d.disasters,a))return app('incidents',d,context)
      const event=disasters[a],step=d.response[a], [rule,...items]=responses[event.id]
      return W(event.name,'alert',T(event.body,'warn'),
        items.length>3&&[H('Fix it on site'),explanation('Go to equipment',items[4],items[3]+' Earn 2 patience.','tools')],
        H('Recovery order  ·  '+step+' of 3'),T(rule,'callout'),
        ...orderFor(d,a).map(i=>B(b(items[i],i<step?'':'contain '+a+' 0 '+i,i<step?'active':'',i<step?'check':'arrow'))),
        B(b('On-call '+cost(25),'contain '+a+' 1','','people'),n('All incidents','incidents','alert')),
        T(d.chain>=3||d.incidentAge[a]>=32?'The incident has reached its limit.':'Next risk in '+Math.max(0,32-d.incidentAge[a])+'s. A wrong step costs five seconds.','mono'))
    }
    case 'equipment':return app(localActions[d.station],d,context)
    case 'telemetry':return W('Diagnostics','scan',
      T(d.scanned?contact.asset+' · '+reading(d):'The diagnostic probe is the yellow tool on the right.','callout'),
      B(action('Run scan','scan','scan'),n(stations[d.station],'equipment',stationIcons[d.station])),
      H('Machine readings'),T(hardwareReading(d),'mono'),
      G('Office',[['Desk',d.device===2047&&d.keyHits>1?'OK':'Attention'],['Network',d.network===255?'OK':'Degraded'],['Rack',d.heat+'°C'],['Mirror',d.failed?'Failed':'Online'],['Queue',numbers.format(d.pages)],['Cloud',money(d.cost)+' / 30s']]),
      B(n('Network','topology','network'),n('Cloud','cloud','cloud'),n('Ticket','ticket','ticket')))
    case 'desk':return W('Desk controls','monitor',T(d.scanned?reading(d,0):'Operate the same switches and plugs as the physical desk.','callout'),
      [0,1,2,3,4,5,6,7,8,9,10].map(i=>b(devices[i]+(bit(d.device,i)?' ✓':''),'device '+i,bit(d.device,i)?'':'warn')).reduce((r,v,i,list)=>i%2?r:r.concat(B(v,list[i+1])),[]),
      H('Number pad'),[0,3,6].map(i=>B(...keyNames.slice(i,i+3).map((key,j)=>b(key,'key '+(i+j),d.scanned&&d.keyTarget===i+j&&d.keyHits<2?'alert':'')))),again)
    case 'bench':return W('Test bench','chip',T(hardwareReading(d),'mono'),
      G('Benchmark',[['Result',d.points||'—'],['Target',d.target||'Free'],['Best',d.high],['Runs',d.tests]]),
      B(b(d.pcOn?'Shut down':'Power on','power','','power'),action('Benchmark','bench','gauge'),b('Scan','scan','','scan')),
      d.scanned&&T(d.defect?'Failed '+kinds[Math.log2(d.defect)]+'. '+p.clue:post[d.boot]+'. '+hint,'callout'),
      B(b('Driver','tool 1',d.tool===1?'active':'','tools'),...['Left','Right'].map((side,i)=>b(side+(bit(d.latch,i)?' loose':' tight'),'screw '+i))),
      B(b(d.glass?'Remove glass':'Fit glass','glass','','case'),n('Parts & slots','slots','chip'),n('Wiring','wires','bolt')),
      B(n('Supply','parts','cart'),b('Save build','saveBuild','','file'),freePlay&&b('Load build','loadBuild','','case')),again)
    case 'slots':return W('Component slots','chip',T(eras[d.tier]+' kit   /   Holding '+parts[d.selection].name,'mono'),
      B(n('Supply','parts','cart'),n('Case','bench','tools'),n('Leads','wires','bolt')),
      T('Select a spare on the left. Use the right column to remove or fit.'),
      kinds.map((label,i)=>{const part=d.tier*7+i+1;return B(b(parts[part].name,'selectPart '+part,d.selection===part?'active':''),
        b((d.installed[i]?'Lift ':'Fit ')+label,'slot '+i,bit(d.defect,i)&&d.scanned?'alert':''))}),
      B(b(d.paste?'Paste applied':'Apply paste','paste','','tools'),b('Benchmark','bench','','gauge')),again)
    case 'wires':return W('Power harness','bolt',T('Connect the four PSU leads to their matching sockets. Use the bottom edge of the open case.'),
      looms.map((wire,i)=>B(b(wire+'  /  '+(bit(d.wires,i)?'Seated':'Open'),'wire '+i,bit(d.wires,i)?'active':'','plug'))),
      B(n('Case','bench','tools'),n('Slots','slots','chip'),n('Ticket','ticket','ticket')))
    case 'parts':return W('Parts supply','cart',T(eras[d.tier]+'   /   '+d.collection.reduce((n,v)=>n+(v?1:0),0)+' of '+(parts.length-1)+' collected','mono'),
      [0,3].map(i=>B(...eras.slice(i,i+3).map((label,j)=>b(label,'kit '+(i+j),i+j===d.tier?'active':i+j>buyable?'dim':'')))),
      kinds.map((label,i)=>{
        const ix=d.tier*7+i+1,part=parts[ix]
        return explanation(part.name+'  ·  '+label,'@part '+ix,
          [part.socket&&sockets[part.socket],part.capacity&&part.capacity+units[i],part.watts&&part.watts+' W',workshop(d)?'∞':d.stock[ix]+' left'].filter(Boolean).join('  /  '),'chip',d.selection===ix?'active':'')
      }),B(n('Bench','bench','tools'),n('Fit parts','slots','chip'),n('Apps','home','apps')))
    case 'part':{
      const v=parts[a]
      return W(v.name,'chip',H(kinds[v.kind]+'  /  '+eras[v.tier]),G('Specification',[['Socket',sockets[v.socket]],['Draw',v.watts+' W'],['Capacity',v.capacity?v.capacity+units[v.kind]:'—'],['Marks',v.score],['Stock',workshop(d)?'Unlimited':d.stock[a]],['Listed',cost(v.price)]]),
        B(action('Select part','selectPart '+a,'chip'),!workshop(d)&&b('Order '+cost(v.price),'shop '+a,'','cart')),
        B(n('Back','parts','cart'),n('Slots','slots','chip'),n('Bench','bench','tools')))
    }
    case 'cables':return W('Patch bay','network',
      T('Choose a lead, then a destination. Repatching swaps plugs and opens the clips.','callout'),
      B(action('Trace','trace','scan'),b(d.switchOn?'On':'Off','switch',d.switchOn?'active':'alert','power'),b('Replace','replace','','plug')),
      T(d.traced?'Trace   '+Array.from(d.route,(v,i)=>(i+1)+'→'+pinNames[v-1]).join('  '):'Run the blue cable tester for a map.','mono'),
      d.traced&&d.broken&&T(colour[d.broken-1]+' lead damaged. Select it and choose Replace.','warn'),
      H('Lead   /   Destination   /   Guide'),
      Array.from(d.plugs,(v,i)=>B(b((i+1)+' → '+(pinNames[v-1]||'—'),'source '+i,d.source===i+1?'active':d.traced&&v!==d.route[i]?'warn':''),
        b('Out '+pinNames[i],'port '+i),b('Clip '+(i+1),'clip '+i,bit(d.clips,i)?'active':''))),
      B(n('Topology','topology','network'),n('Ticket','ticket','ticket')))
    case 'rack':return W('Server rack','server',
      T(d.heat+'°C  /  '+(d.rebuild?'Sync '+d.rebuild+'s':d.failed?'Degraded mirror':'Healthy mirror')+'  /  '+d.workload+' jobs','mono'),
      B(b(d.rackOn?'Power off':'Power on','rack','','power'),b('Fans '+(d.fan?'on':'off'),'blower',d.fan?'active':'','fan'),b('Rebuild','rebuild','','drive')),
      H('Slot   /   Fitted   /   Required'),
      Array.from(d.bays,(v,i)=>B(b('Bay '+(i+1)+'     '+blades[v]+'  →  '+blades[d.plan[i]]+(d.badBay===i+1?'   FAILED':''),'@bay '+i,
        d.badBay===i+1?'alert':v===d.plan[i]?'active':''))),
      H('Move one job between two workers'),
      B(...Array.from(d.load,(v,i)=>b((i+1)+' '+v+'/'+d.limit[i],'load '+i,d.loadFrom===i+1?'active':v>d.limit[i]?'alert':''))),
      B(n('Topology','topology','network'),n('Cloud','cloud','cloud'),n('Ticket','ticket','ticket')))
    case 'bay':return W('Bay '+(a+1),'server',T('Requires '+blades[d.plan[a]]+'. '+(d.rackOn?'Shut down before replacing blades.':'Power isolated.'),'callout'),
      B(b(d.rackOn?'Power off':'Power on','rack','','power'),n('Rack','rack','server')),
      [1,3].map(i=>B(...blades.slice(i,i+2).map((v,j)=>b('Fit '+v,'bay '+a+' '+(i+j),d.bays[a]===i+j?'active':'')))),again)
    case 'topology':return W('Service health','network',
      T((d.network===255?'All systems nominal. Briefly.':'Request path degraded.')+' A red node can bring down its dependents.',d.network===255?'good':'warn'),
      {kind:'topology',mask:d.network},
      T('Grid → link → lease → name → policy. Workers require both the network and a healthy storage mirror.'),
      B(n('Cloud','cloud','cloud'),n('Rack','rack','server'),n('Patch','cables','network')),
      B(n('Terminal','terminal','terminal'),n('Incidents','incidents','alert')),again)
    case 'cloud':return W('Cloud misery','cloud',
      G('Current spend',[['Next 30s',d.chill?'Paused':money(d.cost)],['Billed',money(d.bill)],['Replicas',d.replicas],['Jobs',d.workload]]),
      T('Scale the replicas without exceeding the cap. Operations can cut the bill again with FinOops.','callout'),
      B(b('−','scale '+Math.max(1,d.replicas-1)),b('Nodes '+d.replicas,'','value'),b('+','scale '+Math.min(12,d.replicas+1))),
      B(b('−','cap '+Math.max(1,d.cap-1)),b('Cap '+d.cap,'','value'),b('+','cap '+Math.min(12,d.cap+1))),
      B(n('Service map','topology','network'),n('Terminal','terminal','terminal')),again)
    case 'printer':return W('Laser Wraith 420','printer',
      T((printerFault(d)||(d.printTest?'Test page OK':'Ready for test print')).toUpperCase(),'mono'),
      B(b('Cancel queue','cancel','','close'),b(d.hatch?'Shut hatch':'Open hatch','hatch','','printer')),
      B(b('Clear jam','clear',d.jam?'warn':''),b('New toner','toner',!d.ink?'warn':''),b('Flip guide','guide',!d.guide?'warn':'')),
      d.ghost&&[T(d.scanned?'Sequence   '+chant(d).join('   ')+'    /    '+d.ritual+' correct':'Scan the ghost for the sequence.','callout'),
        B(...pinNames.slice(0,3).map((label,i)=>b(label,'rite '+i)))],
      B(b('Diagnose','scan','','scan'),action('Test print','print','printer')),again)
    case 'editor':return editor(d,{W,B,T,b,action,n})
    case 'terminal':{
      const run=playbook(d)
      return W(systems[d.os][0]+'  /  Console','terminal',
        T('IT.OP   '+contact.asset+'    /    '+(p.steps?'STEP '+Math.min(3,d.step+1)+' OF 3':'LOCAL SESSION'),'mono'),
        run?[H(p.name),T(run.finding,'output'),
          d.step===1&&[T(d.validated?'Validated on '+run.target+'. Apply the right operation.':'Trace points to '+run.target+'. Choose its node.',d.validated?'good':'callout'),
            B(...run.names.map((label,i)=>b(label,'config '+i,d.config===i+1?'active':'')))],
          d.step===1&&lab(d).kind!=='none'&&B(d.validated?n('Review plan','editor','tools'):action(lab(d).title,'@editor','tools')),
          ...(d.step!==1||d.validated||lab(d).kind==='none'?run.actions.map((label,i)=>B(b((i+1)+'   '+label,'command '+i,'term','arrow'))):[])]:
        T(d.step===3?'Restored. Run check to verify.':'System ready. Your current ticket needs hands-on work at the '+stations[p.station].toLowerCase()+'.','output'),
        {kind:'terminal'},
        B(n('Commands','manual','help'),n('Service map','topology','network'),n('Cloud','cloud','cloud')),
        B(d.verified?n('Reply','reply','send'):b('Verify','verify','main','check'),n('Ticket','ticket','ticket'),n('Apps','home','apps')))
    }
    case 'manual':return W('Console manual','file',T('This is a closed, fictional machine. No system commands or real credentials.','callout'),
      T('1, 2, 3   Run a listed option.\ntarget 2   Select the second node.\nedit   Open the change editor.\npick 1   Toggle the first item.\nreset plan   Clear staged changes.\nvalidate   Check the current plan.\nscan   Check equipment.\ncheck   Verify the repair.\nmap   Read the service graph.\nstatus   Read the monitors.\nticket   See the case.\nlog   View closed tickets.\nclear   Clear the output.\nexit   Close this window.','mono'),
      B(action('Return to console','@terminal','terminal'),n('Ticket','ticket','ticket')))
    case 'department':{
      const next=ranks[d.rank+1]
      return W('IT department','case',H(grade),T(companies[d.company].name+'  /  '+(workshop(d)?'Unlimited':money(d.cash))+'  /  Day '+d.day,'mono'),
        next?M('Next · '+next[1],d.xp,next[0],' XP'):T('You are now personally responsible for every bad decision.','good'),
        G('Performance',[['Closed',d.done],['Streak',d.streak],['Queue',d.backlog],['Team',d.team],['Dodged',d.avoided],['Incidents',d.stats[4]]]),
        H(meetings[d.meeting][0]),T(meetings[d.meeting][1]),
        B(n('Upgrades','upgrades','cart'),n('Office','decor','plant'),n('Clients','clients','tower')),
        B(n('Staff','staff','people'),n('Records','records','gauge'),n('Apps','home','apps')))
    }
    case 'upgrades':return W('Procurement','cart',T('Available funds   '+(workshop(d)?'Unlimited':money(d.cash)),'mono'),
      upgrades.map((v,i)=>explanation(v.name+'   /   '+(bit(d.perks,i)?'Installed':d.rank<v.rank?'Rank '+(v.rank+1):cost(v.price)),'@upgrade '+i,v.body,upgradeIcons[i],bit(d.perks,i)?'active':'')),
      B(n('Department','department','case'),n('Office','decor','plant')))
    case 'upgrade':{
      const v=upgrades[a]
      return W(v.name,upgradeIcons[a],T(v.body),T('Requires '+ranks[v.rank][1]+(a===9?' and Consultancy':'')+'.'),
        B(!bit(d.perks,a)&&action('Buy '+cost(v.price),'buy '+a,'cart'),n('All upgrades','upgrades','case')))
    }
    case 'clients':return W('Client portfolio','tower',
      !bit(d.perks,8)&&T('Buy Consultancy to manage other businesses. Acquisition unlocks the final buyout.','warn'),
      companies.map((v,i)=>explanation(v.name+'   /   '+v.rate+'% pay','company '+i,v.motto,'tower',d.company===i?'active':'')),
      B(n('Upgrades','upgrades','cart'),n('Department','department','case')))
    case 'decor':return W('Office supply','plant',T('Buy to display. Tap again to put it in storage. Equipped decorations reduce stress.'),
      B(n('Layout','layout','monitor'),n('Budget','department','case'),n('Apps','home','apps')),
      decor.map((v,i)=>explanation(v.name+'    '+(bit(d.owned,i)?bit(d.decor,i)?'On desk':'Stored':cost(v.price)),'decorate '+i,v.body,bit(d.owned,i)?'check':'cart',bit(d.decor,i)?'active':'')))
    case 'layout':return W('Workplace','monitor',H('Layout'),T('Drag a mug, ticket pad, collectible or plant on the desk. Picking a preset resets their positions.'),
      B(...['Classic','Reverse','Wide'].map((label,i)=>b(label,'layout '+i,d.layout===i?'active':''))),
      options(11,d.room),options(10,d.os),alter(2,'Desk',d.deskHeight,1,30,' cm'),
      B(n('Decor','decor','plant'),b('Recenter','!center','','target'),n('Apps','home','apps')))
    case 'records':return W('Employee of the minute','gauge',G('Career totals',[
      ['Repairs',d.stats[0]],['Cables',d.stats[1]],['Test prints',d.stats[2]],['Coffees',d.stats[3]],['Crises',d.stats[4]],['Team jobs',d.stats[5]],
      ['Parts fit',d.stats[6]],['Best PC',d.high],['Stock',d.collection.reduce((n,v)=>n+(v?1:0),0)+'/'+(parts.length-1)],['Trust',d.people.reduce((n,v)=>n+v,0)],['Cloud bill',money(d.bill)],['On duty',countdown(d.elapsed)]]),
      T(languages[d.done%languages.length],'callout'),B(n('Department','department','case'),n('Games','modes','game'),n('Apps','home','apps')))
    case 'staff':return W('Employee directory','people',staff.map((v,i)=>explanation(v.name,'@person '+i,v.role+'   /   Trust '+d.people[i]+'/10','people')),again)
    case 'person':{
      const v=staff[a]
      return W(v.name,'people',P(a,v.bio,v.role),T('“'+(d.people[a]>=4?v.kind:d.escalated&&a===d.caller?v.escalation:v.talk)+'”','callout'),
        M('Trust',d.people[a],10),T('Previous calls   '+d.calls[a]+'     /     Prefers '+styles[preferences[a][0]],'mono'),B(n('Directory','staff','people'),a===d.caller&&n('Call','chat','chat')),again)
    }
    case 'break':return W('Rip off the lanyard','coffee',M('Patience',d.patience,100,'%'),T(d.buzz?'Caffeinated. Reduced stress for '+d.buzz+' more seconds.':'A break restores patience. The backlog keeps growing.'),
      B(b(d.coffee&&d.mode!==11?'Brewing '+d.coffee+'s':'Coffee +'+(bit(d.decor,4)?23:14),'coffee','','coffee'),
        b(d.breakTime?'Wait '+d.breakTime+'s':'Take five +26','break','','pause')),
      T('“'+languages[(d.stats[3]+d.serial)%languages.length]+'”','callout'),again)
    case 'settings':return W('Preferences','settings',
      B(b('Recenter','!center','','target'),n('Controls','guide','help'),n('Modes','modes','game')),
      !workshop(d)&&options(0,d.chill),alter(1,'Volume',d.volume,5,100,'%'),
      B(n('Sound mixer','sound','headphones')),
      alter(2,'Desk',d.deskHeight,1,30,' cm'),alter(12,'Your height',d.stature,1,40,' cm'),alter(13,'Arm reach',d.arms,1,4,' cm'),options(3,d.movement),options(4,d.turn),options(5,d.reach),
      options(6,d.lefty),options(7,d.quality),options(8,d.snap),options(9,d.comfort),
      B(n('Office','layout','monitor'),n('Performance','performance','gauge'),n('Apps','home','apps')))
    case 'sound':return W('Sound mixer','headphones',
      alter(1,'Master',d.volume,5,100,'%'),
      (context.mix||defaults).map((value,i)=>{
        const name=['Music','Voice','Effects'][i],set='!mix '+i+' '
        return B(b('−',set+Math.max(0,value-5)),b(name+' '+(value?value+'%':'off'),'!channel '+i,value?'':'active',value?'volume':'muted'),b('+',set+Math.min(100,value+5)))
      }),
      B(b(d.volume?'Mute all':'Unmute','!mute','',d.volume?'volume':'muted'),n('Preferences','settings','settings')),
      T(d.mode===11?'ASMR keeps the desk sounds. No music or dispatcher.':'Tap a channel to mute it. Dispatch is always captioned.','callout'))
    case 'clock-out':return W('Clocking out','power',H('Dispatch'),T(lines['clock-out'],'callout'),B(action('Return to help desk','!home','arrow')))
    case 'performance':return W('Frame monitor','gauge',
      G('Engine',[['View',context.xr?'WebXR':context.flat?'Controls only':'WebGL 2'],['FPS',context.fps||'—'],['Draws',context.draws||'—'],['Triangles',context.tri||'—']]),
      T('The runtime requests 90 Hz on compatible displays. Auto adapts to the headset’s frame timing.'),
      B(n('Settings','settings','settings'),n('Ticket','ticket','ticket')))
    case 'guide':return W('First day guide','help',H('Welcome to Hellcorp'),
      T('Read the ticket. Ask questions or run Diagnose. Fix the highlighted problem, verify it, then send a reply. No patience for this? Turn on Stress-free in Settings.'),
      H('Work mat'),T('Click or pinch to use an object. Drag a spare to a slot or select each in turn. On a bench, power down, loosen both screws with the red driver and lift the glass. Restore power before benchmarking.'),
      H('Headset'),T('Point and trigger, grip or pinch. Direct contact works too. Turn your wrist to inspect a part. A or X opens your ticket. B or Y recenters. Use the side tablet for every app, tool and station.'),
      T('Left stick walks, right stick turns, and pushing it forward teleports. With bare hands, make an L to teleport and lean a raised thumb to turn. B or Y brings you straight back to your desk.'),
      T('Sit or stand. The controller on the front edge of the desk sets desk height, your height and arm reach. Hold both arms out and press FIT to do all three.'),
      H('Desktop & phone'),T('Drag with a mouse or touch. Scroll while holding to inspect. Right-drag to look. WASD moves. Two fingers look or zoom. Double-click an empty spot to recenter.'),
      T('1–6   Stations     T   Ticket     F   Scan\nC   Controls     R   Recenter     H   Hide HUD\nEsc   Close or pause     M   Mute','mono'),
      T('Use Controls to operate any machine without dragging. Progress saves locally per mode.'),
      again)
    case 'pause':return W('Lunch hour','pause',T('The clock is stopped. This counts as professional development.'),
      B(action('Resume','!resume','play'),n('Settings','settings','settings')),
      B(n('Guide','guide','help'),n('Games','modes','game'),b('Clock out','!home','','power')))
    case 'modes':return W('Choose a shift','game',T('Every mode has its own local save. A new Daily Disaster starts at midnight UTC.'),
      modes.map((v,i)=>explanation(v.name,'@mode '+i,(i===d.mode?'Current   /   ':'')+v.body,modeIcons[i],i===d.mode?'active':'')))
    case 'mode':{
      const m=modes[a],save=context.saved?.(a)
      return W(m.name,modeIcons[a],T(m.body,'callout'),T((m.goal?m.goal+' tickets':'Open-ended')+'   /   '+([3,10,11].includes(a)?'Unlimited equipment':money(m.budget)+' budget')),
        B(a===d.mode?action('Resume','!resume','play'):save?action('Continue','!mode '+a,'play'):action('Clock in','!mode '+a,'play'),
          (a===d.mode||save)&&n('New shift','reset '+a,'restart')),
        B(n('All modes','modes','game'),n('Preferences','settings','settings')))
    }
    case 'reset':return W('New shift?','restart',T('Starting over replaces your '+modes[a].name+' save on this device. Other modes are safe.','warn'),
      B(urgent('Replace save','!reset '+a),n('Keep save','mode '+a,'check')))
    case 'coop':return W('Second technician','people',
      T(context.peer||'Play in person by passing the controls after each case, or pair a second browser for shared work.','callout'),
      !context.xr&&B(action('Pair devices','!pair','people')),
      context.xr&&T('Pair on the browser screen before entering VR.'),
      T('The lead technician owns the save. Both players operate the same equipment and can diagnose or close a ticket.'),
      B(b('Lend a hand','assist','','tools'),n('Ticket','ticket','ticket'),n('Apps','home','apps')))
    case 'report':{
      if(!d.stage)return app('ticket',d,context)
      if(d.stage===1)return W(d.shortcut?'Technically resolved':'Ticket closed',d.shortcut?'bolt':'check',
        H(job.title),T(d.shortcut?p.consequence:'“'+(d.understood?preferences[d.caller][2]:d.trust>=2?caller.kind:caller.talk)+'”',d.shortcut?'warn':'good'),
        G('Receipt',[['Income','+'+money(d.earned)],['XP','+'+d.lastXp],['Streak',d.streak],['Trust',d.trust+'/10']]),
        d.badge&&[H('Promoted · '+grade),T('+$120 in departmental funding. Your personal salary remains unchanged.','good')],
        T((mode.goal?d.done+' / '+mode.goal:d.done)+' closed  /  '+(receiptAction(d)==='Final report'?'Shift target met.':d.mode===13?'Pass the keyboard to technician '+(d.done%2+1)+'.':d.backlog+' waiting.'),'mono'),
        B(action(receiptAction(d),'next','arrow'),n('Department','department','case')))
      if(d.stage===2)return W('Day '+d.day+' complete','calendar',H(grade),T('You closed five tickets today. Payroll confirms that the reward for good work is more work.'),
        T('Rest overnight to restore patience, recover some uptime and collect $30 in funds. Management will announce a new policy.','callout'),
        B(action('Start day '+(d.day+1),'next','arrow'),n('Office','decor','plant'),n('Games','modes','game')))
      const lost=d.stage===4
      return W(lost?'Shift terminated':'Shift complete',lost?'alert':'check',H(mode.name),
        T(lost?(d.patience===0?'You ran out of patience. HR has assigned you a webinar.':d.uptime===0?'The last server went dark. The printer is still running.':'The weekend arrived before your fix did.'):finish[d.mode],lost?'warn':'good'),
        G('Totals',[['Repaired',d.stats[0]],['Dodged',d.workarounds],['Time',countdown(d.seconds)],['Balance',money(d.cash)]]),
        lost&&d.mode===0&&T('Recovery keeps this case and your equipment. Pay up to $40 and attend Mandatory Fun.','callout'),B(lost&&d.mode===0&&action('Recovery shift','recover','restart'),action('Play again','!reset '+d.mode,'play'),n('Other modes','modes','game')),B(b('Clock out','!home','','power')))
    }
    default:return app('home',d,context)
  }
}
