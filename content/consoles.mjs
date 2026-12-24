// Work orders for the isolated recovery console. Each apparatus has a Blood
// implementation in game/console.blood. The first 3 labels in a policy describe
// the approved change. A new work order may reuse an existing apparatus.
export const apparatus=['none','policy','timeline','sequence','survey','capacity','traffic','leases','records']
const policy=(title,order,...labels)=>({kind:'policy',title,order,labels})
const sequence=(title,order,...labels)=>({kind:'sequence',title,order,labels})
const timeline=(title,item)=>({kind:'timeline',title,item,order:'Choose the most recent intact '+item+' captured before the incident.'})
const leases=(title,order,items,states)=>({kind:'leases',title,order,items,states})
const records=(title,order,...labels)=>({kind:'records',title,order,labels})
const traffic=(title,order)=>({kind:'traffic',title,order})
export const consoles={
  browser:policy('Package desk','Restore the browser, import the staff profile and put the launcher back. Decline the bundled extras.',
    'Browse-O-Matic','Staff profile','Launcher','Coupon toolbar','CoinFerret','Default reset'),
  password:policy('Badge office','Issue a day pass for this employee alone. Require a new pass at first use. Never enter a real password.',
    'Current badge','One day','Change at login','Entire floor','Permanent','Skip ID'),
  permission:policy('Role editor','Give this shift’s editor access to the project folder. Nobody asked for ownership of the building.',
    'Project folder','Editor','This shift','All folders','Owner','No expiry'),
  malware:leases('Mascot sanctuary','Move every unlicensed mascot into the pretend containment pen. Leave signed office pets at work.',
    ['ClipRat','CouponBat','SaleWorm','DealGoat','AdToad','VoucherOx'],['House pet','Unlicensed','On leave']),
  update:timeline('Release archive','tested release'),
  os:sequence('Recovery bench','A read-only mount comes before the file copy. Check the copy before replacing the index. Reboot last.',
    'Mount read-only','Copy files','Check copy','Write index','Reboot'),
  tabs:leases('Tab ranch','Park the sleeping tabs. Pinned tabs and draft forms are protected by the Geneva Convention of Finance.',
    ['Quarterly v9','Quarterly v9a','Final FINAL','Time sheet','Canteen','Dog photos'],['Draft','Asleep','Pinned']),
  mail:policy('Group editor','Remove the circular reference, appoint a moderator and hold the pending mail. Preserve the members.',
    'Break loop','Moderate','Hold drafts','Add Everyone','Clear members','Send all'),
  wifi:{kind:'survey',title:'Airspace survey',order:'Select the quietest channel. Include half the interference of each adjacent channel. Lower is better.'},
  dns:records('Name directory','Select the record for the affected app, then its new destination. The employee’s old bookmark is not evidence.',
    'ledger','lunch','minutes','Amber pool','Ivory pool','Lime pool'),
  dhcp:leases('Lease pool','Reclaim only the retired devices. A quiet printer is still a member of staff.',
    ['Printer A','Phone B','Printer C','Kiosk D','Laptop E','Pager F'],['In use','Retired','Reserved']),
  route:records('Dispatch board','Route the affected office to the remaining direct line. Retired paths belong in the museum.',
    'South wing','The annex','Basement B','Lift 2','Bridge 3','Lift 6'),
  firewall:records('Permit editor','Authorize only the named fictional app and the queue on its signed docket. All other pairs stay closed.',
    'Payroll','Expenses','Mileage','Blue queue','Gold queue','Rose queue'),
  backup:timeline('Ledger time machine','backup'),
  deploy:traffic('Release balancer','Drain the failed release. Move its work to passing builds without overloading either. No requests may disappear.'),
  pipeline:sequence('Release conveyor','Build before packaging. Sign the package before staging it. Promote only a staged artifact.',
    'Compile','Package','Sign bundle','Test staging','Promote'),
  cloud:{kind:'capacity',title:'FinOops calculator',order:'Rent the fewest workers that can cover current demand. Set the hard limit to cover the forecast peak without a dollar of waste.'},
  migrate:sequence('Migration manifest','Pause changes, then take a copy. Check the copy at the destination. Change the route before resuming writes.',
    'Pause writes','Mirror','Compare rows','Switch route','Resume writes'),
  miner:leases('Compute audit','Freeze every private job on the company fleet. The board has rescinded its “just one little coin” policy.',
    ['CoinFerret','Ledger','SnackBot','Fans','Night job','Expense sync'],['Approved','Private','System']),
  agent:policy('Agent boundaries','A separate inbox and outbox. A hard stop. A human being standing by with a rolled-up newspaper.',
    'New inbox','New outbox','Step limit','Self-approve','Infinite loop','Same queue'),
  sheets:timeline('Workbook history','workbook'),
  cascade:traffic('Dependency restart','The affected worker has no backing store. Drain it and keep the remaining jobs within capacity.')
}
export const jobConsole=id=>consoles[id]??{kind:'none'}
