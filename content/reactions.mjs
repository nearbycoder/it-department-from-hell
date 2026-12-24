// What people have to say about it. By employee number: after a proper fix, after a workaround,
// and when something from your desk hits them in the head.
export const reactions=[
 ['Terrific. I’ll tell the board I did that.','So it’s fixed the way our quarterly numbers are fixed.','Assault! In front of a shareholder!'],
 ['Wonderful. I’ve scheduled a retrospective for your success.','That’s a yellow. I’m reporting it as green.','Ow! That was NOT on the agenda.'],
 ['It works! I’m going to change something immediately.','Honestly? I’ve shipped worse this morning.','Ow! Did you even open a pull request for that?'],
 ['Correct. I’d have done it slower, and with more sighing.','That’s holding together with hope. I’ve seen hope in production.','I’ve been hit by better servers than that.'],
 ['Whoa. Can I watch next time? Can I DO it next time?','Oh nice, that’s how I fix things too!','Ow! Is this training?'],
 ['Acceptable. I’m still changing your password.','I have logged that. In ink.','THREAT DETECTED. IT’S YOU.'],
 ['Beautiful! I’ve already sold two of those.','Ship it. The warranty doesn’t say what works.','Ow! I can get you a great price on that.'],
 ['All 847 tabs survived. I could cry.','One of my tabs is making a noise. A new noise.','You nearly closed something!'],
 ['Marvellous. You’ve earned the end of my sandwich.','Fine. It only has to survive until lunch.','Mind the soup!'],
 ['Elegant. I’ll wrap it in six layers so nobody finds it.','You’ve added a dependency on luck. Bold architecture.','A tightly coupled object! In my face!'],
 ['Fixed, and under budget. I’m suspicious.','Cheap. I respect cheap.','That’s coming out of your wages, dear.'],
 ['Love it. Now can it do the opposite?','Let’s call it a soft launch.','Ow! That wasn’t in scope!'],
 ['Oh, you’re good. I’m copying nobody. That’s how happy I am.','I am copying EVERYBODY.','I want to speak to whoever manages this mug!'],
 ['Would you look at that. I’ll go and unplug something else, then.','If I lean on it, it nearly works. I’ll lean.','Oof. Was that one of mine?'],
 ['Nicely done. They’ll never thank you. So: thanks.','I saw nothing. I taught you that one.','Ow. Fair. It’s been that sort of year.'],
 ['ACCEPTABLE. YOUR SOUL REMAINS IN THE QUEUE.','I SMELL TAPE. TAPE AND LIES.','I WILL REMEMBER THIS AT THE NEXT PAPER JAM.']
].map(([praise,gripe,ouch])=>({praise,gripe,ouch}))

// Printed under the price. One in three people actually read it.
export const tips=[
 'TIP: Make a fist and thump the machine. It works more often than IT admits.',
 'TIP: You can throw things. We can’t stop you. HR can’t reach that far.',
 'TIP: Fires cost $25 with the red button. The extinguisher on your left is free.',
 'TIP: Swat it, or let it pile up. Paper respects only violence.',
 'TIP: Cold coffee is still morale. Drink from the mug.',
 'TIP: Three clean fixes in a row and somebody sends a present.',
 'TIP: The WORKAROUND stamp is faster. So is falling.'
]
/** Out of five. Mistakes, dawdling and tape all cost stars. */
export function stars(d){
  if(d.shortcut)return 2-(d.errors>1)
  return Math.max(1,5-Math.min(3,d.errors)-(d.age>240)-(d.thumps>3))
}
