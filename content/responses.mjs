// Emergency calls offer three routes. Restore a physical dependency, authorize an
// on-call payment, or unscramble a three-step recovery order from the printed log.
export const responses={
  heatwave:['The extractor needs a fresh air path. Wait for cool air before restoring load.','Open intake','Start fans','Restore load','Start rack cooling at the server rack.','!field 3'],
  blizzard:['The queue is growing faster than the printer can jam. Stop intake before cancelling jobs.','Stop intake','Purge queue','Reset rollers','Cancel the queue at the copier.','!field 4'],
  reply:['Find the loop before you remove it. Release the remaining mail last.','Trace list','Mute loop','Resume mail'],
  friday:['Stop releases before changing the workers. Restart only the build with passing tests.','Freeze queue','Drain build','Start stable'],
  invoice:['Block new orders first. Set the ceiling before returning the idle instances.','Freeze orders','Set spending limit','Return idle','Set the cloud cap to three workers or fewer.','@cloud'],
  ouroboros:['Take the pen away from the author. Cut the feedback loop. Then let it try once.','Pause agent','Split queues','Allow one step'],
  logout:['Only verified employees get a badge. Issue new badges before reopening the lobby.','Check roster','Issue badges','Open lobby'],
  gone:['Pause edits while mounting a clean snapshot. Replay the journal from that copy.','Pause edits','Mount snapshot','Replay journal'],
  demo:['A projector is showing the price list. Disconnect the feed before loading the rehearsal.','Blank screen','Load rehearsal','Press play'],
  out:['Shed nonessential equipment before energizing the backup. Resume the update last.','Shed load','Switch to UPS','Resume update','Clear the overload and reset the UPS at the desk.','!field 0'],
  espresso:['The coffee machine refuses to negotiate while boiling. Cool it down. Make the deal before you brew.','Unplug boiler','Offer decaf','Brew peace','Take a paid break while the coffee bot cools down.','@break'],
  intern:['Locate the missing lead before reconnecting. Wait for link before testing.','Find Chip','Refit lead','Check link','Switch the patch panel back on.','!field 2'],
  y2k:['The clock only accepts two digits. Preserve the time sheet before advancing the date.','Save time sheet','Set century','Resume payroll'],
  revenant:['Ask the spirit what it wants. Provide the offering, then print the receipt.','Read demand','Offer toner','Print receipt','Open the printer hatch and fit fresh toner.','!field 4'],
  hate:['Stop the bot writing while you restore the formulas. Give it a spectator seat.','Freeze bot','Restore cells','Grant read only']
}
export function orderFor(d,index){
  const shift=((d.seed%6)+(d.serial%6)+index)%6
  return [[1,2,0],[2,0,1],[2,1,0],[0,2,1],[1,0,2],[1,2,0]][shift]
}
