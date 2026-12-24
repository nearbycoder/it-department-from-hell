// A series describes a compatible board, CPU and memory family. Parts use stable one-based ids.
// Each row in a kit gives its model, watts, useful capacity, benchmark contribution and price.
export const sockets = ['Universal', 'S-97', 'M-4', 'N-6', 'Q-9']
export const kinds = ['Mainboard', 'CPU', 'RAM', 'Graphics', 'Power supply', 'Storage', 'Cooler']
export const units = ['', ' cores', ' GB', ' GB', ' W', ' GB', ' W']
export const looms = ['ATX · 24 pin', 'CPU · 8 pin', 'GPU · 6+2', 'SATA · 15 pin']
export const eras = ['Salvage', 'Office', 'Studio', 'Research', 'Off-world']
export const kits = [
  [1, [
    ['Mildew 97', 19, 0, 20, 20], ['Pensive II', 25, 1, 38, 12], ['EDO Survivor', 4, 2, 20, 8],
    ['Paint Accelerator', 18, 1, 23, 18], ['Beige Brick', 0, 150, 0, 25], ['SpinCycle IDE', 8, 40, 22, 15], ['Tiny Tornado', 3, 45, 0, 8]
  ]],
  [2, [
    ['Ledger M4', 30, 0, 40, 55], ['Cubicle 4', 65, 4, 145, 70], ['Memo 8', 6, 8, 78, 20],
    ['PieChart Pro', 75, 4, 158, 92], ['Grid 400', 0, 400, 0, 42], ['Inbox SATA', 5, 256, 82, 28], ['Breeze 90', 4, 90, 0, 18]
  ]],
  [2, [
    ['Ledger M4 Max', 38, 0, 60, 90], ['Cubicle 8X', 105, 8, 295, 145], ['Tab Hoarder', 8, 32, 165, 65],
    ['Raster Disaster', 205, 12, 380, 215], ['Grid 650', 0, 650, 0, 75], ['Sprint SSD', 7, 1024, 155, 80], ['Hush 170', 9, 170, 0, 45]
  ]],
  [3, [
    ['Obelisk N6', 45, 0, 100, 185], ['Crunch 16', 190, 16, 520, 320], ['Deadline DDR6', 12, 64, 295, 130],
    ['Boardroom RTX0', 350, 24, 715, 430], ['Grid 850', 0, 850, 0, 120], ['Spacetime NV', 10, 4096, 360, 160], ['Frostbite 240', 12, 240, 0, 110]
  ]],
  [4, [
    ['Singularity Q9', 80, 0, 200, 350], ['Existential 64', 285, 64, 980, 750], ['Eidetic Cube', 18, 256, 710, 340],
    ['Sentient Slab', 490, 96, 1470, 920], ['Grid 1200', 0, 1200, 0, 220], ['Event Horizon', 18, 16384, 680, 450], ['Entropy Sink', 24, 360, 0, 215]
  ]]
]
export const parts = [{ name:'Empty', kind:7, watts:0, capacity:0, score:0, price:0, socket:0, tier:0 }]
for (const [tier,[socket,kit]] of kits.entries()) for (const [kind,[name,watts,capacity,score,price]] of kit.entries())
  parts.push({ name, kind, watts, capacity, score, price, socket:kind <= 2 ? socket : 0, tier })
export const ranks = [
  [0,'Help Desk Technician'], [60,'Desktop Support Specialist'], [145,'Systems Administrator'],
  [260,'Network Engineer'], [415,'DevOps Engineer'], [610,'Senior Infrastructure Engineer'],
  [860,'IT Director'], [1160,'Chief Technology Officer'], [1510,'Chief Executive Officer of Bad Decisions']
]
export const upgrades = [
  ['Probe Pro',75,0,'Instant component fault report. Also measures disappointment.'],
  ['Bench extension',160,1,'Unlock all workshop stock two grades early and add a side bench.'],
  ['Second opinion',230,2,'Hire a technician. Clears one waiting ticket every 90 seconds.'],
  ['Cool aisle',280,2,'Improved rack airflow and a second server cabinet.'],
  ['Reply All™',350,3,'Automate routine tickets. Halves incoming requests.'],
  ['Double UPS',395,4,'Reduced impact from power failures. Adds a spare UPS.'],
  ['FinOops',475,4,'Reserved capacity halves the hourly cloud bill.'],
  ['Second shift',545,5,'A second technician earns the department $20 every minute.'],
  ['Consultancy',720,6,'Open your own IT consultancy and switch between client companies.'],
  ['Acquisition',950,7,'Buy out your clients and take over the entire business.']
].map(([name,price,rank,body])=>({name,price,rank,body}))
export const decor = [
  ['Rubber duck',15,'Understands recursion.'],['Desk plant',24,'The only thing here with growth potential.'],
  ['RGB kit',40,'Turns the desk into a night club.'],['Clicky keyboard',48,'A formal complaint in every keystroke.'],
  ['Coffee machine',85,'Better coffee, shorter cooldown.'],['Meme poster',22,'An incident worth framing.'],
  ['Whiteboard',54,'For erasing the roadmap.'],['Ultrawide',120,'Fit two whole error dialogs side by side.'],
  ['Standing desk',75,'Take a stand against sitting.'],['Retro workstation',95,'A piece of history with a blinking cursor.'],
  ['Gaming chair',110,'Designed for competitive sitting.'],['Hoodie',36,'Wearable technical debt.'],
  ['Spare rack',140,'A cabinet that glows in the dark.'],['Floppy museum',78,'Contains the last working build.'],
  ['Language poster',26,'The complete syntax of Regret++.'],['Executive duck',180,'For important architecture decisions.']
].map(([name,price,body])=>({name,price,body}))

export const companies = [
  ['Hellcorp','Corporate HQ','Turn employee burnout into shareholder warmth.',0,100],
  ['Pivot & Sons','Series A','A startup with three developers and no product.',1,115],
  ['Obsolete Mutual','Insurance','All major risks except modernisation.',0,130],
  ['Rack Sabbath','Hosting','Five nines of plausible deniability.',2,150],
  ['Your Problem LLC','Consulting','Billable hours include sighing.',1,175],
  ['Bad Decisions Inc.','Conglomerate','You own every department. Including Liability.',2,210]
].map(([name,trade,motto,room,rate])=>({name,trade,motto,room,rate}))
export const environments = [
  ['Basement B','Carpet, coffee rings and a fluorescent light on its last legs.'],
  ['Open plan','All glass. Zero privacy. A suspicious number of beanbags.'],
  ['Cold aisle','A cathedral of tiny blinking lights.']
]
export const systems = [
  ['MiseryOS 98','#ba2734','It is now safe to turn off your ambition.'],
  ['Pivot Desktop','#00796e','This build will pivot in 36 hours.'],
  ['Grudge UNIX','#65448e','Last login by someone who has since retired.']
]
export const languages = [
  'Regret++ adds inheritance to your mistakes.', 'NullScript returns nothing. Usually.',
  'COBOLD compiles once every equinox.', 'Grudge remembers every variable you ever declared.',
  'Write Once, Apologize Everywhere.', 'In Deadline, all functions are asynchronous until Friday.',
  'Semicolon sold separately.', 'Exceptions are a new revenue stream.'
]

export const modes = [
  ['career','Career Mode','Start in the basement. Work your way up to being the problem.',0,145,0],
  ['endless','Help Desk Hell','Clear an unlimited queue before it clears you.',0,240,2],
  ['friday','Friday Deployment','Four releases. Eight minutes. One rollback button.',4,350,5],
  ['pc','PC Building Simulator','Build from an empty chassis. Beat four benchmark targets with compatible parts.',4,0,0],
  ['server','Server Room Simulator','Fit server blades, cool the racks and restore six services.',6,510,4],
  ['cables','Cable Management','Trace, patch and comb five increasingly tangled panels.',5,120,2],
  ['startup','Startup Simulator','Six fires. Three founders. Your opening budget is literally zero.',6,0,2],
  ['enterprise','Enterprise Nightmare','Collect sign-offs and resolve seven legacy horrors.',7,630,5],
  ['ai','AI Apocalypse','Stop five autonomous employees from automating unemployment.',5,320,6],
  ['printer','Printer Exorcist','Cast five increasingly expensive spirits out of one printer.',5,130,2],
  ['sandbox','Sandbox Mode','Every kit, every tool, no targets. Break things for science.',0,0,8],
  ['asmr','ASMR Mode','No tickets. Just fans, keys, cables and tiny plastic latches.',0,0,8],
  ['daily','Daily Disaster','Today’s shared three-ticket catastrophe. New rotation at midnight UTC.',3,350,4],
  ['coop','Cooperative IT Support','Share the queue with a friend. One office, two technicians, five tickets.',5,400,3],
  ['training','New Hire Orientation','Your first morning. Bill the duck shows you how to use your hands, close a ticket and fix a PC.',2,145,0]
].map(([id,name,body,goal,budget,rank])=>({id,name,body,goal,budget,rank}))
