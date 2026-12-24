// Explicit wire format shared by Blood, the screen renderer, saves and co-op.
// The v1 layout is fixed. Bump the version on incompatible changes.
export const version = 1
export const fields = {
  schema:1,mode:0,seed:1,rng:1,elapsed:0,day:1,stage:0,serial:0,order:0,scenario:0,job:0,caller:0,variant:0,
  seconds:0,age:0,rank:0,xp:0,cash:0,patience:90,uptime:100,streak:0,done:0,workarounds:0,
  backlog:2,team:0,meeting:0,company:0,room:0,perks:0,owned:0,decor:0,layout:0,os:0,
  chill:0,volume:65,deskHeight:10,movement:0,turn:0,reach:1,lefty:0,quality:0,snap:1,comfort:1,
  station:0,tool:0,scanned:0,chat:0,trust:0,escalated:0,paid:0,earned:0,lastXp:0,shortcut:0,
  errors:0,urgency:0,approval:0,complication:0,showHint:0,rotation:0,badge:0,revision:1,message:0,sfx:0,
  coffee:0,breakTime:0,buzz:0,missed:0,avoided:0,bonus:0,disasters:0,lastDisaster:0,chain:0,disasterTime:0,
  // Desk equipment: status bits for power, receiver, charging, dry, video, UPS, clean port, USB stick, etc.
  device:0,keyTarget:0,keyHits:0,
  // PC inventory, socket dependencies, part condition, wiring and test telemetry
  pcOn:1,latch:0,glass:1,defect:0,wires:15,paste:1,tier:1,selection:0,watts:0,supply:0,temp:32,
  points:0,target:0,high:0,boot:0,preset:0,tests:0,
  // Rack & cable field
  source:0,broken:0,clips:0,switchOn:1,traced:0,network:0,fan:0,rackOn:1,heat:40,loadFrom:0,
  demand:0,rebuild:0,badBay:0,failed:0,bill:0,replicas:2,reserve:0,cost:0,cap:0,workload:0,
  // Printer & terminal
  hatch:0,pages:0,jam:0,guide:1,ink:1,ghost:0,ritual:0,printTest:0,
  step:0,config:0,probe:0,process:0,verified:0,active:0,
  style:0,explained:0,understood:0,
  // Isolated console editor. A permission mask, ordered conveyor or tiny load balancer.
  changes:0,orderLen:0,fromPool:0,validated:0,cutoff:0,forecast:0,edits:0,
  // Orientation: the current lesson, 0 when there is none.
  lesson:0,
  // How this player fits the office: eye height in 2 cm steps around 20, arm extension, and whether the desk
  // height was set by hand (1) or follows the player (0).
  stature:20,arms:0,posture:0,
  // Host coordinates are transient. These are excluded from saves and co-op.
  hovering:0,held:0,screenU:0,screenV:0,pointerDown:0,focus:0,calibrate:0,
  // What the hands are doing in a headset: next target, tablet out, on a call, sounds and tube traffic.
  advice:0,tablet:0,onCall:0,cue:0,cues:0,mark:0,
  // What is still flying about or on fire, and how often this machine has been hit.
  pests:0,flames:0,thumps:0
}
export const arrays = {
  queue:4,installed:7,stock:36,collection:36,savedBuild:7,
  plugs:5,route:5,bays:4,plan:4,load:3,limit:3,people:16,history:8,stats:8,placement:8,layoutKeys:6,readout:6,orderLog:5,traffic:3,headroom:3,response:15,incidentAge:15,calls:16
}
export const actions = [
  'start','station','tool','scan','dialogue','hint','defer','shortcut','close','next','verify','selectCase',
  'device','key','power','screw','glass','selectPart','slot','paste','wire','bench','shop','kit','saveBuild','loadBuild',
  'source','port','clip','replace','switch','trace','rack','bay','blower','load','rebuild','scale','cap',
  'hatch','cancel','clear','guide','toner','rite','print','command','config','process',
  'coffee','break','contain','buy','decorate','company','setting','approve','back','pause','recenter','layout','spin','assist','place','recover','lesson','thump','unwrap'
]
export const settings = ['chill','volume','deskHeight','movement','turn','reach','lefty','quality','snap','comfort','os','room','stature','arms','posture']
export const limits = [1,100,30,3,2,2,1,2,1,1,2,2,40,4,1]
export const flags = { active:0, report:1, shift:2, victory:3, failed:4 }
export const effectsAudio=['','keys','snap','plug','driver','drive','power','alert','printer','sparks','coffee','paper','stamp']
export const devices = ['Monitor lead','USB receiver','Charger','Drain tray','Dry board','Video cable','Clear overload','UPS reset','PC switch','Clean port','USB drive','Keys','Coffee','Ticket pad','Keyboard','Mouse']
export const tools = ['Hand','Screwdriver','Probe','Paste','Cable tester']
export const messages = [
 '', 'Connected. One tiny light at a time.', 'Disconnected.', 'Diagnostics ready.', 'Power down first.', //4
 'Undo both screws first.', 'Remove the side panel first.', 'Use the screwdriver on the case.', 'Part returned to stock.', 'Part seated. Beautiful.', //9
 'Remove the cooler first.', 'The mainboard goes in first.', 'Strip the board before lifting it.', 'Socket mismatch. Check the board family.', 'That slot needs a different part.', //14
 'Select a part from the tray.', 'Out of stock. Visit Supply.', 'Apply fresh paste to the CPU first.', 'Thermal paste applied.', 'A CPU needs to be seated first.', //19
 'Power lead connected.', 'Power lead removed.', 'Test passed. Fans humming.', 'No boot. Check the diagnostic report.', 'Power on before benchmarking.', //24
 'Below target. Try a faster combination.', 'Order delivered.', 'Insufficient department funds.', 'Promotion required.', 'Already installed.', //29
 'Lead selected. Pick a destination.', 'Repatched. Follow the labels.', 'Select a lead first.', 'Route clipped neatly.', 'Lead replaced.', //34
 'The cable still needs a home.', 'No damaged cable here.', 'Port destinations revealed.', 'Rack shut down. Safe to swap bays.', 'Rack starting up.', //39
 'Select a worker with spare jobs first.', 'One workload transferred.', 'Rebuilding the array…', 'Replace the failed bay first.', 'Rebuild complete.', //44
 'Queue cancelled.', 'Open the hatch first.', 'Paper path clear.', 'Fresh toner installed.', 'The spirit accepts the sequence.', //49
 'Wrong key. The spirit starts over.', 'Close the hatch before printing.', 'A single, beautiful test page.', 'The printer is still upset. Scan it.', 'Nothing is queued.', //54
 'Good call. Check the next log entry.', 'That made it worse. Read the finding.', 'Choose the marked target before applying.', 'Service restored. Run the check.', 'Nothing left to run.', //59
 'Shift saved. Nobody tell Finance.', 'Coffee acquired.', 'The machine is still brewing.', 'A small, paid moment of peace.', 'Break recently taken.', //64
 'Incident contained.', 'That one is already under control.', 'Budget signed off.', 'Escalation logged. Management is awake.', 'Thank you for your patience. Both of you.', //69
 'They did not enjoy that.', 'The caller added a detail.', 'One more for the backlog.', 'Approved. Mostly.', 'This company requires a signature.', //74
 'Not fixed yet. Run diagnostics.', 'Repair verified. Send your reply.', 'Workaround accepted. Trust is expensive.', 'A new disaster has been assigned to you.', 'The situation has escalated.', //79
 'Charger first. Drinks and power do not mix.', 'Drain it before drying.', 'The board is still wet.', 'Clear the overload before resetting.', 'Reset the UPS first.', //84
 'The USB port is blocked.', 'The key is still sticky.', 'Key moves freely.', 'Wrong key. Check the tester.', 'The caller has already answered.', //89
 'Saved the current configuration.', 'Restored the saved configuration.', 'No complete build saved.', 'This kit is only for the free workshop.', 'Consulting license required.', //94
 'Return to your desk to work on that.', 'Wait for array sync to finish.', 'Cap applied.', 'Switch is off.', 'Scan first for the sequence.', //99
 'The coffee machine is on strike.', 'Select another ticket before you start work.', 'Power off the rack before moving blades.', 'Waiting for service recovery.', 'That item is unavailable on this shift.', //104
 'Select one of the three targets.', 'The service is already healthy.', 'Ticket pinned.', 'The service needs a matching route.', 'The cooling loop is catching up.', //109
 'Replace the panel before tightening.', 'All four power leads must be seated.', 'That part is still installed.', 'Use the correct socket for this lead.', 'You need a clear ticket before switching clients.', //114
 'Supply restocked the issued kit.', 'The wrong target was selected.', 'Coffee and a quick reboot.', 'No further approval required.', 'Try the control inside the case.', //119
 'Scan the fault before testing.', 'Moved to the next desk layout.', 'Case assembled. Ready for a test.', 'Office updated.', 'Data copied to the recovery queue.', //124
 'Rotate the cable comb into place.', 'Cancel the queue before clearing the jam.', 'The deck is missing a component.', 'That destination is already selected.', 'Benchmark saved.', //129
 'Match the printed slot plan.', 'A blowout in the cloud bill. Lower the replica count.', 'A UPS or the power grid is offline.', 'A side job cleared a ticket.', 'That setting is fixed for this mode.', //134
 'A second pair of hands helped.', 'Clear the incident board before verifying.', 'The old part is fried. Fit a new one.', 'Maintenance postponed.', 'Use the key tester to find the sticky key.', //139
 'Refit the glass and tighten both screws before handoff.', 'Close up and test under power.',
 'Open the change editor before applying.', 'Changes staged.', 'That plan fails the check. Review the evidence.', //144
 'Change validated. Apply it at the console.', 'Nothing is running on that worker.', 'Plan reset.', //147
 'Choose the affected node in the trace.', 'Finish the plan before applying.',
 'Recovery step accepted.', 'Out of order. The incident is spreading.', 'Incident stopped at its source.',
 'They got it. Trust improved.', 'They asked for that again in another language.', 'Explanation already on file.', //155
 'Not that one yet. Follow the gold brackets.', 'Welcome to the company. Sorry.',
 'Locked from the outside. Facilities says that is a feature.', 'Fitted. The desk now matches your body, unlike the chair.', //159
 'You hit a colleague. HR has been informed. HR laughed.', 'A present from a satisfied customer. It’s on your desk.', //161
 'Grab the red extinguisher.', 'It felt that. Nothing changed.', 'It works. Nobody saw anything.', 'You broke something else in there.' //165
]
// Sounds of the physical desk, by cue number. They belong to one headset and are never shared.
export const handCues=['','ring','whoosh','print','thud','buzz','tick','quack','sip','hoist','lift','drop','click','pickup','hangup','pop','seat','spray','swat','yelp','zap','tada','thump']
