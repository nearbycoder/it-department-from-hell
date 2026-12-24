// Shared drawing helpers for every painted surface.
export const devil=[
  '010000000000010','011000000000110','011100000001110','011111111111110',
  '111111111111111','110011111110011','111000111000111','111000010000111',
  '111111111111111','110111111111011','011000000000110','011101010101110',
  '001110000011100','000011111110000'
]
export function mark(c,x,y,size,color='#f23926'){
  c.fillStyle=color
  const k=size/15
  for(const [j,row] of devil.entries())for(let i=0;i<15;i++)if(row[i]==='1')c.fillRect(x+i*k,y+j*k,Math.ceil(k),Math.ceil(k))
}
export function surface(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d',{alpha:true})
}
