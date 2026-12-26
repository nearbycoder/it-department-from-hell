// Human-readable projections of the same state that drives the 3D machines.
// Never execute text from a ticket or pass it to a host program.
import { parts, kinds, looms, systems, companies, eras, modes } from '../content/catalog.mjs'
import { problems, stations } from '../content/problems.mjs'
import { stories } from '../content/stories.mjs'
import { staff, disasters } from '../content/people.mjs'
import {keyValue} from './keyboard.js'
import { devices, tools } from '../content/contract.mjs'

export const bit = (values,n)=>Boolean(values & (1<<n))
export const free = d=>d.mode===10||d.mode===11
export const workshop = d=>free(d)||d.mode===3
export const pinNames = ['A','B','C','D','E']
export const colour = ['Red','Yellow','Blue','Purple','Green']
export const top = ['Edge','Switch','Worker','Data']
export const blades = ['Empty',...top]
export const keyNames = ['7','8','9','4','5','6','1','2','3']
export const layers = ['Grid','Link','Lease','Name','Policy','Disk','Workers','App']
export const post = ['Ready','Missing part','Socket mismatch','Part failure','Open lead','Low power','Too hot']
export const folders = ['People','Finance','Security']
export const numbers = new Intl.NumberFormat('en-US')
export const money = n=>'$'+numbers.format(n)
export const invoice=(d,base)=>workshop(d)?0:base+(d.meeting===2?10:0)
export const countdown = n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
export const reference = d=>'#'+(4100+d.serial)
export function receiptAction(d){
  const goal=modes[d.mode].goal
  if(goal&&d.done>=goal)return 'Final report'
  return d.mode===0&&d.done%5===0?'End shift':'Next ticket'
}
export const priority = d=>['','Normal','High','Urgent'][d.urgency]
export function chant(d){
  const n=d.mode===9?3+Math.min(d.done,3):3+d.variant%3
  return Array.from({length:n},(_,i)=>pinNames[((d.variant>>>(i*3))+i+d.caller)%3])
}

// A caller's handwritten message gets a deterministic context, serial, and escalating follow-up.
// Details survive save, replay, UTC daily shifts, and passing a case to a second player.
const locations = ['Kitchen annex','Fourth floor','Car park B','Executive lift','South wing','HR cupboard','Quiet room','Shipping','Glass meeting room','Basement B','Hot desk','Printer alcove']
const circumstances = [
  'The caller has marked their own wedding as a dependency.',
  'A visiting auditor is quietly taking notes.',
  'A follow-up has already been booked for three minutes ago.',
  'Ownership has been escalated to a committee that no longer exists.',
  'The caller insists nobody else has this problem. Four people are on hold.',
  'The asset label is under a thick layer of hand sanitizer.',
  'The whole team is watching this on a shared screen.',
  'A second ticket asks whether you received the first ticket.',
  'The after-hours number on the sticker is your desk phone.',
  'The previous fix was a sticky note reading “do not touch”.',
  'Finance recommends waiting until it fixes itself.',
  'A brown envelope marked “backup” contains a photograph of this machine.'
]
const precedents = ['Reopened','Customer update','Fwd','RE','Field report','New incident','Escalation']
const assets = ['WS','PC','LAN','RACK','LZR','SVC']
export function incident(d){
  const p=problems[d.job], story=stories[d.scenario], n=d.variant
  const location=locations[(Math.floor(n/17)+d.caller)%locations.length]
  const asset=assets[p.station]+'-'+String(10+(n%89))+'-'+pinNames[Math.floor(n/89)%5]
  const context=circumstances[(Math.floor(n/11)+d.job)%circumstances.length]
  const standard=d.serial===1||n%4===0||d.mode===0&&d.serial<=5
  const title=standard?story.title:(
    n%4===1?precedents[Math.floor(n/32)%precedents.length]+': '+story.title:
    n%4===2?story.title+' ['+asset+']':location+' / '+story.title
  )
  const employee=staff[d.caller]
  return {p,title,body:story.body,employee,location,asset,context,
    account:companies[d.company].name+' · '+systems[d.os][0],
    issue:reference(d)+' / '+asset+' / '+location, priority:priority(d)}
}
export function addresses(d){
  return ['plum','fig','pear'].map((region,i)=>region+'-'+(10+(d.variant+7*i)%83))
}
export function playbook(d){
  const p=problems[d.job]
  if(!p.steps||d.step>=3)return null
  const [finding,...choices]=p.steps[d.step]
  const index=((d.variant>>>(d.step*3))+d.job+d.step)%3
  const actions=[0,1,2].map(n=>choices[(n-index+3)%3])
  const names=addresses(d)
  return {finding,actions,names,target:names[d.probe-1]}
}
export function scriptInput(text,d){
  const normal=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
  const arg=normal(text)
  const line=playbook(d)
  const commands={help:'manual',edit:'editor',validate:'process 7','reset plan':'process 6',map:'topology',ticket:'ticket',scan:'scan',check:'verify',log:'history',clear:'clear',status:'telemetry',exit:'dismiss'}
  if(Object.hasOwn(commands,arg))return commands[arg]
  if(!line)return ''
  if(d.step===1&&/^pick [1-6]$/.test(arg))return 'process '+(Number(arg.at(-1))-1)
  for(let i=0;i<3;i++){
    if(['target '+(i+1),'target '+line.names[i]].includes(arg))return 'config '+i
    if(['run '+(i+1),String(i+1),normal(line.actions[i])].includes(arg))return 'command '+i
  }
  return ''
}
export function serviceReady(d,station=problems[d.job].station) {
  switch(station){
    case 0:return d.device===2047&&d.keyHits===2
    case 1:return !!d.pcOn&&d.boot===0&&d.points>0&&d.points>=d.target&&(free(d)||d.glass===1&&d.latch===0)
    case 2:return !!d.switchOn&&!d.broken&&d.clips===31&&d.plugs.every((v,i)=>v===d.route[i])
    case 3:return !!d.rackOn&&!d.failed&&d.heat<65&&!!d.fan&&d.bays.every((v,i)=>v===d.plan[i])&&d.load.every((v,i)=>v<=d.limit[i])
    case 4:return !!d.printTest&&!d.hatch&&!d.ghost&&!d.jam&&!!d.guide&&!!d.ink&&!d.pages
    case 5:return d.step===3
  }
}
export function blocker(d) {
  if(d.disasters)return ['Contain active incidents','incidents']
  if(d.complication===1)return ['Confirm the asset with the caller','chat']
  if(d.complication===2)return ['Calm down the caller','chat']
  if(d.complication===3)return ['Have the manager sign off','approvals']
  if(d.mode===7&&d.approval<2)return ['Collect both signatures','approvals']
}
export function openIncidents(d){
  const ids=[]
  for(let i=0;i<disasters.length;i++)if(bit(d.disasters,i)){
    if(i===d.lastDisaster)ids.unshift(i)
    else ids.push(i)
  }
  return ids
}
// Like Game.havoc, show one swarm and one fire at a time. Neither is necessarily
// the next incident to spread, which is the one the STOP button will resolve.
export function effectSource(d,fire){
  return disasters.findIndex(({id,effect},i)=>bit(d.disasters,i)&&id!=='out'&&id!=='intern'&&(effect==='heat')===fire)
}
/** Follow the risk at the top of the incident board, even if other effects are visible. */
export function recovery(d,{xr=false,bare=false,visible=true}={}){
  const id=disasters[d.lastDisaster].id
  if(id==='out'){
    if(d.station!==0&&d.station!==5)return xr?'Press DESK on the hoist for the UPS.':'Go to Desk for the UPS.'
    return bit(d.device,6)?'Reset the UPS with the lower button.':'Clear the overload with the top UPS button.'
  }
  if(id==='intern')return d.station===2?'Turn the switch back on.':xr?'Press CABLES on the hoist.':'Go to the cable board.'
  if(id==='blizzard'||id==='revenant'){
    if(d.station!==4)return xr?'Press PRINTER on the hoist.':'Go to the printer.'
    if(id==='blizzard')return 'Press the red X to cancel the queue.'
    return d.hatch?'Fit fresh toner.':'Open the front cover for fresh toner.'
  }
  if(id==='heatwave'&&!visible)return 'Go to the rack and turn on cooling.'
  if(id==='heatwave'&&d.station===3&&!d.fan)return 'Turn on rack cooling.'
  if(visible&&effectSource(d,true)===d.lastDisaster){
    if(!xr)return 'Click the flames to put them out.'
    if(d.held!==361)return 'Grab the extinguisher on your left.'
    return bare?'Point the nozzle at the flames.':'Hold the trigger. Aim at the flames.'
  }
  if(id==='invoice')return 'Set the cloud cap to three or fewer.'
  if(id==='espresso'&&!d.breakTime)return 'Take a break to cool the coffee bot.'
  if(visible&&d.pests&&effectSource(d,false)===d.lastDisaster)return (xr?'Swat ':'Tap ')+d.pests+' more flying objects.'
  return xr?'Tablet → Active incidents → recovery order.':'Open the incident board for the recovery order.'
}
export function printerFault(d){
  return d.pages?numbers.format(d.pages)+' pages queued':d.ghost?'I hunger':d.jam?'Paper jam':!d.guide?'Check guide':!d.ink?'Replace toner':d.hatch?'Cover open':''
}
// A reading describes what we can measure now. The caller's original clue stays
// in the case file, even after the technician changes a part or starts a test.
const deskFaults=['Monitor power disconnected','USB receiver missing','Charger unplugged','Liquid in keyboard','Board still wet','Video lead loose','UPS overloaded','UPS offline','PC switched off','Lint in USB port','USB drive missing']
export function reading(d,room=problems[d.job].station){
  if(!d.scanned)return ''
  if(room===0){
    const fault=deskFaults.find((_,i)=>!bit(d.device,i))
    if(fault)return fault+'.'
    return d.keyHits<2?'Key '+keyNames[d.keyTarget]+' stuck · '+d.keyHits+'/2 presses.':'Power, video and input tests passed.'
  }
  if(room===1){
    if(d.defect)return 'POST failed · '+kinds[Math.log2(d.defect)]+' fault.'
    const missing=d.installed.indexOf(0)
    if(missing!==-1)return 'Empty socket · '+kinds[missing]+'.'
    if(d.boot===4)return 'Open lead · '+looms.find((_,i)=>!bit(d.wires,i))+'.'
    if(d.boot===5)return 'Power draw '+d.watts+' W · '+d.supply+' W supply lacks headroom.'
    if(d.boot===6&&!d.paste)return 'Cooling fault · no CPU paste.'
    if(d.boot)return 'POST failed · '+post[d.boot]+'.'
    if(!free(d)&&(!d.glass||d.latch))return d.glass?'Case screws loose.':'Side panel missing.'
    if(!d.pcOn)return 'PC off · power-on test pending.'
    if(!d.points)return 'POST passed · benchmark pending.'
    return 'Benchmark '+d.points+(d.target?' / '+d.target:'')+' · '+(d.points>=d.target?'passed.':'below target.')
  }
  if(room===2){
    if(!d.switchOn)return 'Switch offline.'
    if(!d.traced)return 'Switch online · route untraced.'
    if(d.broken)return 'No continuity on lead '+d.broken+'.'
    const i=d.route.findIndex((v,j)=>v!==d.plugs[j])
    if(i>=0)return 'Lead '+(i+1)+(d.plugs[i]?' at '+pinNames[d.plugs[i]-1]:' unplugged')+' · expected '+pinNames[d.route[i]-1]+'.'
    const clips=pinNames.filter((_,j)=>bit(d.clips,j)).length
    return '5/5 routes correct · '+clips+'/5 clips shut.'
  }
  if(room===3){
    if(d.badBay)return 'Bay '+d.badBay+' failed · '+blades[d.plan[d.badBay-1]]+' required.'
    const i=d.plan.findIndex((v,j)=>v!==d.bays[j])
    if(i>=0)return 'Bay '+(i+1)+' · '+blades[d.bays[i]]+' / expected '+blades[d.plan[i]]+'.'
    if(!d.rackOn)return 'Rack offline.'
    if(d.failed)return d.rebuild?'Mirror rebuilding · '+d.rebuild+'s left.':'Mirror degraded.'
    if(!d.fan)return 'Fan stopped · '+d.heat+'°C.'
    const j=d.load.findIndex((v,k)=>v>d.limit[k])
    if(j>=0)return 'Worker '+(j+1)+' overloaded · '+d.load[j]+'/'+d.limit[j]+'.'
    return 'Rack '+d.heat+'°C · '+(d.heat>=65?'needs under 65°C.':'all checks passed.')
  }
  if(room===4){
    if(d.pages)return numbers.format(d.pages)+' pages queued'+(d.jam?' · feed jammed.':'.')
    if(d.ghost)return 'Possession confirmed · '+d.ritual+'/'+chant(d).length+' notes accepted.'
    if(d.jam)return 'Queue empty · feed still jammed.'
    if(!d.guide)return 'Duplex guide reversed.'
    if(!d.ink)return 'Toner empty.'
    if(d.hatch)return 'Paper path clear · cover open.'
    return d.printTest?'Test page printed.':'Paper path clear · test page pending.'
  }
  if(d.step===3)return '3/3 service checks passed.'
  if(d.step===1)return 'Target '+addresses(d)[d.probe-1]+' · '+(d.config!==d.probe?'selection pending.':d.validated?'plan validated.':'selected.')
  return (d.step+1)+'/3 · '+playbook(d)?.finding
}
export function partHelp(d){
  if(!d.boot&&!free(d)&&(d.glass===0||d.latch!==0)){
    if(d.pcOn)return 'Shut down to secure the case.'
    if(!d.glass)return 'Refit the glass panel from the mat.'
    if(d.tool!==1)return 'Use the red screwdriver to secure the glass.'
    return 'Tighten the '+(bit(d.latch,0)?'left':'right')+' screw.'
  }
  if(d.boot===5)return 'Use a larger PSU. Allow 10% above '+d.watts+' W.'
  if(d.boot===6&&d.paste)return 'Fit a cooler rated for at least '+parts[d.installed[1]].watts+' W.'
  if(d.pcOn&&(!d.boot&&d.points===0))return 'Run the benchmark to test this build.'
  if(d.target>d.points&&d.points)return 'Use the next faster kit in Supply.'
  if(d.pcOn)return 'Power down with the top-right button.'
  if(!d.boot)return 'Power up and run the benchmark.'
  if(d.glass&&d.latch!==3){
    if(d.tool!==1)return 'Pick up the red screwdriver.'
    return 'Loosen the '+(!bit(d.latch,0)?'left':'right')+' screw.'
  }
  if(d.glass&&d.boot)return 'Lift the glass by its middle.'
  if(bit(d.defect,0)&&d.installed.slice(1).some(n=>n))return 'Strip every part before lifting the board.'
  if(d.installed[6]&&(bit(d.defect,1)||!d.paste))return 'Lift the cooler to reveal the CPU.'
  for(let i=0;i<7;i++)if(bit(d.defect,i))return 'Pull out the failed '+kinds[i]+'.'
  if(d.installed[1]&&!d.paste)return 'Use the paste syringe on the processor.'
  const missing=d.installed.indexOf(0)
  if(missing!==-1)return 'Fit the '+kinds[missing]+' from the left tray.'
  for(let i=0;i<4;i++)if(!bit(d.wires,i))return 'Drag the '+looms[i]+' plug to its matching socket.'
  return 'Power up and run the benchmark.'
}
export function guidance(d) {
  const p=problems[d.job]
  if(d.stage)return 'Open the shift report.'
  if(free(d))return d.station===1?(serviceReady(d,1)?'Best so far • '+d.high+' marks':partHelp(d)):'No queue. No target. Enjoy the quiet.'
  if(d.verified)return 'Send a reply to close the ticket.'
  if(d.station!==p.station)return 'Go to '+stations[p.station]+' for this repair.'
  if(serviceReady(d))return blocker(d)?.[0]??'Run Verify to confirm the fix.'
  if(d.station===0){
    if(!bit(d.device,1))return 'Drag the little receiver left of the keyboard to the blue USB port.'
    if(!bit(d.device,0))return 'Fit the orange power lead on the right.'
    if(!bit(d.device,5))return 'Seat the blue video cable on the right.'
    if(!bit(d.device,3)&&bit(d.device,2))return 'Unplug the laptop charger.'
    if(!bit(d.device,3))return 'Drain the margarita into the tray.'
    if(!bit(d.device,4))return 'Dry the board, then reconnect power.'
    if(!bit(d.device,2))return 'Plug the charger back in.'
    if(!bit(d.device,6))return 'Clear the overload with the top UPS button.'
    if(!bit(d.device,7))return 'Reset the UPS with the other button.'
    if(!bit(d.device,8))return 'Press the PC power button.'
    if(!bit(d.device,9))return 'Remove lint from the port.'
    if(!bit(d.device,10))return 'Insert the USB drive.'
    return 'Press the red number key '+keyNames[d.keyTarget]+' '+(d.keyHits?'once more.':'twice.')
  }
  if(d.station===1)return partHelp(d)
  if(d.station===2){
    if(!d.switchOn)return 'Turn the switch on.'
    if(!d.traced)return 'Press Trace to reveal the route.'
    if(d.broken)return 'Select lead '+d.broken+' and use Replace.'
    const i=d.source?d.source-1:d.route.findIndex((v,i)=>v!==d.plugs[i])
    if(i!==-1)return 'Top '+(i+1)+' goes to bottom '+pinNames[d.route[i]-1]+'.'
    return 'Close all five routing clips.'
  }
  if(d.station===3){
    const i=d.badBay?d.badBay-1:d.plan.findIndex((v,i)=>v!==d.bays[i])
    if(i!==-1)return d.rackOn?'Power the rack off for maintenance.':'Bay '+(i+1)+' needs a '+blades[d.plan[i]]+' blade.'
    if(!d.rackOn)return 'Start the rack.'
    if(d.failed)return d.rebuild?'Mirror syncing • '+d.rebuild+'s':'Press Rebuild to start the mirror.'
    if(!d.fan)return 'Turn on the rack fans.'
    if(d.load.some((v,i)=>v>d.limit[i]))return 'Move load to the less busy workers.'
    return 'Cooling down to 64°C • '+d.heat+'°C'
  }
  if(d.station===4){
    if(d.pages)return 'Press the red X to clear the print queue.'
    if(d.ghost)return d.scanned?'Play '+chant(d).slice(d.ritual).join('  →  '):'Scan to read the spirit’s demand.'
    if(!d.hatch&&(d.jam||!d.ink||!d.guide))return 'Lift the printer’s front cover.'
    if(d.jam)return 'Pull out the tangled paper.'
    if(!d.guide)return 'Flip the duplex guide inside the hatch.'
    if(!d.ink)return 'Replace the toner cartridge.'
    if(d.hatch)return 'Shut the cover before printing.'
    return 'Press green Print to test.'
  }
  if(d.step===1&&d.config===d.probe&&!d.validated)return 'Stage and validate your plan in the editor.'
  return d.step===1&&d.config!==d.probe?'Select '+addresses(d)[d.probe-1]+' in Terminal.':'Read the latest finding in Terminal.'
}
export function objectName(id,d) {
  if(id>0&&id<=11)return devices[id-1]
  if(id>=220&&id<305)return 'Key '+keyValue(id)
  if(id>=21&&id<30)return 'Key '+keyNames[id-21]
  if(id>=35&&id<=38)return tools[id-34]
  if(id>=50&&id<=56)return parts[d.tier*7+id-49].name+' • '+kinds[id-50]
  if(id>=60&&id<=66)return kinds[id-60]+' • '+parts[d.installed[id-60]].name
  if(id>=170&&id<=173)return looms[id-170]+' plug'
  if(id>=70&&id<=73)return looms[id-70]
  if(id>=80&&id<=84||id>=140&&id<=144){
    const n=id%10
    return colour[n]+' lead '+(n+1)+(d.traced?' → '+pinNames[d.route[n]-1]:'')
  }
  if(id>=90&&id<=94)return 'Outlet '+pinNames[id-90]
  if(id>=100&&id<=104)return (bit(d.clips,id-100)?'Release':'Fasten')+' clip '+(id-99)
  if(id>=110&&id<=113)return 'Bay '+(id-109)+' • '+blades[d.bays[id-110]]+' / '+blades[d.plan[id-110]]
  if(id>=120&&id<=122)return 'Worker '+(id-119)+' • '+d.load[id-120]+'/'+d.limit[id-120]
  if(id>=136&&id<=138)return 'Ritual key '+pinNames[id-136]
  if(id>=150&&id<=153)return top[id-150]+' blade'
  return ({30:systems[d.os][0],31:'Coffee break',32:'Support ticket',33:'Wireless mouse',34:'Terminal',39:'Duck debugger',40:'Executive duck',
    41:d.pcOn?'Shut down':'Power on',42:'Left screw',43:'Right screw',44:'Remove glass',45:'Fit side panel',
    105:'Switch power',106:'Trace leads',107:'Replace lead',114:'Rack power',115:'Cooling',116:'Rebuild array',
    130:d.hatch?'Close cover':'Open cover',131:'Clear paper',132:'New toner',133:'Duplex guide',134:'Cancel queue',135:'Test print',160:'Espresso',161:'Move plant',162:'Move disk',
    310:d.stage?'Paperwork':'Support ticket',311:'Pneumatic tube',312:'FIXED stamp',313:'WORKAROUND stamp',314:'MANAGER stamp',315:'Phone',317:'Calm them down',318:'Be rude',319:'Ask again',320:'Emergency stop',
    321:'Hoist • Desk',322:'Hoist • PC',323:'Hoist • Cables',324:'Hoist • Rack',325:'Hoist • Printer',326:'Bill',327:'Check the plan',328:'Reset the plan',329:'Skip training',343:'Floppy drive',344:'USB stick',345:'Time card',346:'Time clock',
    180:'Power plug',181:'Video plug',182:'USB receiver',200:'HellDesk'})[id]||''
}
export function hardwareReading(d) {
  return eras[d.tier]+'  /  '+post[d.boot]+'  /  '+d.watts+' of '+d.supply+' W  /  '+d.temp+'°C'
}
