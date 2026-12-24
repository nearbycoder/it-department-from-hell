// The engraved 17-column layout follows the keycaps built in workstation.blood.
// Only a line of text for the fictional, allowlisted console ever leaves here.
export const keyRows=[
  ['Esc','1','2','3','4','5','6','7','8','9','0','-','=','⌫','Num','/','*'],
  ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','|','7','8','9'],
  ['Caps','A','S','D','F','G','H','J','K','L',';',"'","↵",'↑','4','5','6'],
  ['Shift','Z','X','C','V','B','N','M',',','.','/','?','←','→','1','2','3'],
  ['Ctrl','Alt','Space','','','','','','','','Alt','Ctrl','↓','Del','0','.','↵']
]
export const keyGlyphs=keyRows.flat()
export const isTyping=id=>id>=220&&id<305||id>=21&&id<=29
export const keyValue=id=>id>=21&&id<=29?keyRows[1+Math.floor((id-21)/3)][14+(id-21)%3]:keyGlyphs[id-220]
export function typeKey(g,id){
  const key=keyValue(id)
  if(id>=21&&id<=29){
    if(g.d.keyHits<2||g.d.message===87)return
  }else g.sound.event({sfx:1},g.pan)
  if(key==='↵'){
    const line=g.typed
    g.typed=''
    if(line.trim())g.shell(line)
    else g.openPanel('terminal')
  }else if(key==='Esc'||key==='Del')g.typed=''
  else if(key==='⌫'||key==='←')g.typed=g.typed.slice(0,-1)
  else if(key==='Tab')g.openPanel('home')
  else if(key==='?')g.openPanel('manual')
  else if(key==='Caps'||key==='Shift')g.upper=!g.upper
  else if(key==='Space'||key.length===1&&!['↑','↓','→'].includes(key)){
    const add=key==='Space'?' ':g.upper?key:key.toLowerCase()
    g.typed=(g.typed+add).slice(0,70)
  }
  g.rt.paint?.(g.d,false,g.typed)
  g.refresh()
}
