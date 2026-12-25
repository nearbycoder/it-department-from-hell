// New hire orientation, spoken by Bill. Numbers match the L_ constants in game/lesson.blood.
// Each lesson: heading, what Bill says, and the one physical thing to do with controllers and bare hands.
export const lessons=[
 null,
 ['Meet your manager','I’m Bill. I’m a duck, a drone, and your line manager. HR says that’s one salary.','Reach out and poke me with your finger.'],
 ['Set up your desk','That black controller on the front edge moves the desk, you and your arms. HR calls it wellness.','Stretch both arms straight out, then press the green FIT button.','Too high, too low, too far? Hold − or + any time.','Too high, too low, too far? Hold − or + any time.'],
 ['The phone','That’s a customer. They can see you. Answer it like you mean it.','Pick up the red handset and hold it to your ear.','Hold the grip button or trigger to grab. Let go to put things down.','Pinch or make a fist to grab. Open your hand to put things down.'],
 ['Hanging up','You’ve heard everything useful. That was the first four seconds.','Put the handset back on the phone.'],
 ['The ticket','Every problem here arrives on paper. Nobody has asked why.','Pick up the ticket on your left.'],
 ['Diagnose','Never trust the caller. Trust the yellow thing.','Grab the yellow probe and touch the computer with it.'],
 ['Fix it','The mouse lost its little radio. It’s right there. On the desk. Next to the computer.','Push the black USB receiver into the empty port.','Let go when the gold brackets close and turn green.','Let go when the gold brackets close and turn green.'],
 ['Sign it off','If it isn’t stamped, it didn’t happen.','Grab the green FIXED stamp and press it on the ticket.'],
 ['Outgoing mail','Now make it somebody else’s problem.','Drop the ticket in the brass tube.'],
 ['Get paid','That’s your receipt, and your first review. Accounting wants both back. Accounting wants everything back.','Send the receipt up the tube too.'],
 ['Company benefits','You’ve earned your entire benefits package. It’s that mug.','Grab the mug and drink from it.'],
 ['Take a walk','You’re allowed to leave the desk. Nobody ever has.','Walk to the gold ring on the carpet, on your right.','Left stick walks. Right stick turns, or push it forward to teleport. Staying put? Poke me.','Walk, or make an L with finger and thumb to teleport. Staying put? Poke me.'],
 ['Back to work','That was your annual leave.','Press B or Y to jump back to your desk.','It works from anywhere, and straightens your view too.','Walk or teleport back to the desk. Or poke me.'],
 ['The hoist','This one needs a screwdriver. The machine comes to you. Budget cuts took the walking.','Press PC on the hoist control to your left.'],
 ['Power down','Rule one of hardware. Turn it off before you put your fingers in it.','Press the power button on the top right of the case.'],
 ['Screws','Two screws. Hold the tip on one until it lets go. Twist your wrist if you’re in a hurry.','Use the red screwdriver on both glowing screws.'],
 ['The glass','Two hands if you like. I don’t have any.','Pull the glass panel off and set it down.'],
 ['Out with the old','That memory has forgotten its only job.','Grab the dead memory and pull it out.','Then let go. Over your shoulder is traditional.','Then let go. Over your shoulder is traditional.'],
 ['In with the new','Spares live on the tray to the left of the case.','Take the new memory and push it into the slot.'],
 ['Close up','Dust is a second ticket. Let’s not.','Put the glass back on the case.'],
 ['Screws, again','Finger tight is not tight. I don’t have fingers and I know that.','Tighten both screws with the red screwdriver.'],
 ['Moment of truth','If it catches fire, we were never here.','Press the power button.'],
 ['We were never here','Huh. It’s fine. It’s covered by the thing I made you sign. You did sign something?','Grab the extinguisher on your left and spray the flames.','Hold it with the grip, spray with the trigger. The big red button also works, for $25.','It sprays while you hold it. The big red button also works, for $25.'],
 ['Case closed','Slightly toasted. Still counts. Fake a signature and we can both go home.','Stamp the ticket FIXED and send it up the tube.'],
 ['The tablet','Settings, shop and other people’s job offers. You won’t need it often.','Press A or X to get it out.','','Hold your open palm up to your face to get it out.'],
 ['Clock in','You’ve seen the whole job. The rest is the same thing, but angrier.','Push the time card into the clock.','A or X puts the tablet away again.','Show your palm again to put the tablet away.'],
 ['Hired','Congratulations. Your first shift started eleven minutes ago.','']
]
/** The number of the last page, which is the one that says you are hired. */
export const hired=lessons.length-1
// Bill as a coach on real shifts. Keyed by the handle he wants you to reach for.
export const coach={
 315:'Phone. Hold it to your ear, or press a button for speaker.',
 310:'Paper goes up the tube when it’s done.',
 312:'Looks fixed to me. Stamp it FIXED.',
 314:'Somebody senior needs to feel involved. Use the MANAGER stamp.',
 320:'Emergency. Hit the red button, or fix it at the source.',
 361:'Extinguisher. On your left. Point it at the hot part.',
 36:'Touch the machine with the yellow probe.',
 340:'Read the screen. Pick the right floppy. Put it in the drive.',
 330:'Set the switches to match the plan, then hit CHECK.',
 336:'Pick the machine the trace points at.',
 327:'That’s the plan. Hit CHECK.',
 317:'They’re upset. Press the heart.'
}
