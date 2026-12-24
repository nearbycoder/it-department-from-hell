// Role, voice, opening follow-up, reaction to empathy, reaction to being challenged, escalation, tip.
export const staff = [
 ['Brock Sterling','CEO','Has a ten-year plan for whatever he heard on the way to work.','Can we put AI in whatever part is broken?', 'I see leadership potential in your willingness to agree with me.', 'I’m forwarding this to the CEO. That’s me.', 'The board is here. Fix it during my applause break.', 'Schedule a demo'],
 ['Pam Agenda','Project manager','Sent a calendar invite to find a time to talk about calendars.','I have booked a daily fifteen to review this ticket.', 'Should we make this a recurring conversation?', 'I’m adding a stakeholder.', 'The meeting now has breakout rooms.', 'Book a follow-up'],
 ['Dev Patel','Developer','Tests in production. Has never seen a staging environment in the wild.','I made one tiny change. A large number of times.', 'Thanks. I’ll stop pushing for twelve whole minutes.', 'It works on my machine. You can have the machine.', 'I merged another fix to the fix.', 'Ask for the build'],
 ['June Silo','Senior engineer','Keeps the entire disaster recovery plan in a notebook labelled Soup.','It’s in the documentation. I mean, it will be.', 'Fine. I can draw the important bit on a napkin.', 'That is how we did it before tickets existed.', 'The napkin went through the wash.', 'Ask for the diagram'],
 ['Chip Watts','Intern','Somebody gave him unlimited administrator privileges and a screwdriver.','I thought Undo worked on hardware too.', 'I saved the pieces in a little bag for you.', 'Should I try again with the big screwdriver?', 'I undid your last fix. For practice.', 'Collect loose parts'],
 ['Vera Knox','Security lead','Her ideal network is a locked drawer with no key.','Before we start, do you have permission to ask that?', 'Good. I can clear you for one diagnostic.', 'I’ve blocked the help desk until we establish trust.', 'Your permission to request permission expired.', 'Request clearance'],
 ['Clint Deal','Sales','Sold lifetime support for a product that only exists in a slide deck.','I told the client it was a feature. How long until that’s true?', 'Fantastic. I can sell that level of service.', 'I’ve promised we’ll do it yesterday.', 'There are now four paying witnesses.', 'Check the contract'],
 ['Wendy Tabs','Analyst','847 tabs open. Every single one is important.','Whatever you do, keep the little browser windows.', 'I saved a copy of the important one. In another tab.', 'If you close them I will have to start all 847 searches again.', 'My research now has a second browser.', 'Save her work'],
 ['Hank Brunch','Executive VP','Every emergency begins three bites into your lunch.','This should be quick. My soup’s getting cold.', 'Thank you. Have a breadstick on behalf of Leadership.', 'I’ve escalated to the head of Lunch.', 'My afternoon snack is in eight minutes.', 'Negotiate lunch'],
 ['Max Layers','Enterprise architect','Replaced one bad idea with forty independently deployable bad ideas.','Technically this is someone else’s microservice.', 'A single diagram? A little radical. I like it.', 'I’ll request an abstraction committee.', 'I broke the diagram into its own platform.', 'Map dependencies'],
 ['Ethel Margin','Finance director','Would like a business case for replacing the smoke detector battery.','Before you start, can we claim this under the old warranty?', 'That’s the first sensible spend request I’ve seen all year.', 'All purchases above the cost of a paper clip are frozen.', 'I have reclassified your chair as a luxury asset.', 'Request funding'],
 ['Ken Scope','Product manager','Changed the requirements while you were reading this.','Let’s solve a slightly different problem first.', 'I can keep the spec still for one sprint.', 'Let’s circle back to why you said no.', 'The goalposts are now on wheels.', 'Freeze the spec'],
 ['Karen Ledger','Accounting','A loyal customer of every suspicious email ever sent.','There was a big green button and it said I was special.', 'I’ll keep my hands where you can see them.', 'I’m copying your manager. And my manager. And the whole floor.', 'I may have clicked it a second time.', 'Ask what she clicked'],
 ['Gary Beige','Office services','Puts the mouse on the screen if you ask him to click the icon.','I turned something off and on. I’m not sure it was mine.', 'Oh, that kind of window. Sorry about the draught.', 'Could we do this in person? I’m behind you.', 'My neighbour now has exactly the same problem.', 'Talk him through it'],
 ['Jo Cache','IT technician','Has a spare cable and a resignation letter in every drawer.','I’ve put the broken bit on the mat.', 'You handle the screws. I’ll handle the screaming.', 'I get paid exactly the same as you.', 'They’ve cancelled our holiday again.', 'Compare notes'],
 ['Clippyre','Office appliance','Draws a salary in toner. Lists feeding on fear as a transferable skill.','I KNOW WHAT YOU PRINTED LAST SUMMER.', 'YOUR OFFERING HAS BEEN NOTED.', 'YOU WILL RUN OUT OF CYAN AT THE WORST POSSIBLE MOMENT.', 'I REQUIRE A SECOND STAPLER.', 'Ask the machinery']
].map(([name,role,bio,talk,kind,snark,escalation,ask],portrait)=>({name,role,bio,talk,kind,snark,escalation,ask,portrait}))

// Each disaster has an independent countermeasure and a systemic consequence.
// id, warning, description, action, effect, optional next event and collateral effect
export const disasters = [
 ['heatwave','Hot aisle on fire','CPU exhaust is warming the server room faster than the fans can cool it.','Open cold aisle','heat',9],
 ['blizzard','Toner blizzard','A blizzard of unclaimed documents is filling the floor.','Stop spooler','paper',13],
 ['reply','Reply-all storm','Each plea for silence generates eight replies and another ticket.','Mute the list','queue',6],
 ['friday','Friday release','The release has requested every available worker.','Freeze releases','load',0],
 ['invoice','Runaway cloud bill','A forgotten demo environment is billing by the breath.','Cap spending','money',5],
 ['ouroboros','Agent recursion','The AI is assigning itself the task of assigning itself a task.','Pause agents','load',4],
 ['logout','Mass sign-out','All employees have forgotten all passwords simultaneously.','Issue badges','queue',2],
 ['gone','Database missing','Someone mistook the production catalog for a disposable list.','Mount snapshot','outage',3],
 ['demo','Surprise demo','A visitor in a suit is asking which light means innovation.','Play rehearsal','stress',3],
 ['out','Power cut','A critical update just met a dark hallway.','Switch to UPS','outage',12],
 ['espresso','Coffee bot revolt','The coffee maker demands a seat on the board and the last of the milk.','Negotiate decaf','coffee',11],
 ['intern','Intern on the loose','Chip wants to know whether the blue plug was important.','Find Chip','outage',7],
 ['y2k','Still running since 1997','A beige tower behind a wall is asking what century this is.','Set calendar','heat',10],
 ['revenant','Copier poltergeist','The printer is whispering the names of former employees.','Offer toner','paper',2],
 ['hate','AI hates spreadsheets','The assistant is replacing formulas with unsolicited life advice.','Protect cells','stress',7]
].map(([id,name,body,action,effect,next])=>({id,name,body,action,effect,next}))
export const effects=['heat','paper','queue','load','money','outage','stress','coffee']
export const meetings = [
 ['No meetings','The conference projector is broken. Nobody has told them you can fix it.'],
 ['Mandatory fun','Morale drops in the compulsory happiness meeting.'],
 ['Hiring freeze','Purchases carry a $10 approval fee this shift.'],
 ['Pizza Friday','Each proper fix restores extra patience. You paid for the pizza.'],
 ['New client','Each job earns a $15 urgency bonus. More tickets arrive.'],
 ['AI first','Recursive agent incidents are considerably more likely.']
]
export const testimonials = [
 [0,'I watched IT fix the internet in four minutes. We’ve reduced the department to one person.'],
 [12,'I got a free cruise and a new computer in the same week. Five stars.'],
 [3,'I wrote a glowing review. You’ll need to know where I keep it.'],
 [4,'The red cable was REALLY important. Great learning environment.'],
 [10,'A 100% reduction in unresolved tickets after I cancelled the ticketing software.']
]
