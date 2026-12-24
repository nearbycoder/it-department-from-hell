// The same pixel mark is painted on the plastic, etched into the CRT, and used by the help desk.
export const repo = 'https://github.com/nearbycoder/it-department-from-hell'
export const logo = '<svg class="devil" viewBox="0 0 15 14" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M1 0h1v1h1v1h1v1h7V2h1V1h1V0h1v4h1v6h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V4h1ZM2 5v1h1v1h4V6H5V5Zm11 0v1h-1v1H8V6h2V5ZM2 8v1h1v1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1V9h1V8h-1v1H3V8Z"/></svg>'
const paths={
 power:'M12 2v10 M6 5a9 9 0 1 0 12 0',
 monitor:'M2 3h20v14H2zM9 17v4m6-4v4M6 21h12M5 14h3',
 chip:'M5 5h14v14H5zM9 9h6v6H9ZM2 8h3m-3 4h3m-3 4h3m14-8h3m-3 4h3m-3 4h3M8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3',
 network:'M9 2h6v6H9zM2 16h6v6H2zm14 0h6v6h-6zM12 8v4m-7 4v-4h14v4',
 server:'M3 3h18v7H3zM3 14h18v7H3zM6 6.5h1m3 0h6m-10 11h1m3 0h6',
 printer:'M6 8V2h12v6M6 18H2V8h20v10h-4M6 14h12v8H6zM17 11h1',
 terminal:'M2 4h20v16H2zM6 9l3 3-3 3m6 0h5',
 ticket:'M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6ZM15 6v2m0 3v2m0 3v2',
 file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6',
 case:'M2 7h20v14H2zM8 7V3h8v4M2 12l10 2 10-2M12 12v4',
 tools:'M21 4a6 6 0 0 1-7 8L5.7 21a2.2 2.2 0 0 1-3-3L11 9a6 6 0 0 1 8-7l-4 4 3 2Z',
 settings:'M9.5 3 10 1h4l.5 2 3 1.5L20 4l2 4-2 2v4l2 2-2 4-2.5-.5-3 1.5-.5 2h-4l-.5-2-3-1.5L4 20l-2-4 2-2v-4L2 8l2-4 2.5.5zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 arrow:'M3 12h18m-8-8 8 8-8 8',
 back:'M20 12H4m7 7-7-7 7-7',
 check:'M3 12l6 6L21 5',
 close:'M5 5l14 14m0-14L5 19',
 min:'M4 18h16',
 max:'M4 4h16v16H4zM4 8h16',
 arrowUp:'M5 19 19 5M6 5h13v13',
 send:'M2 3l20 9-20 9 4-9zM6 12h16',
 pause:'M6 4h4v16H6zM14 4h4v16h-4z',
 play:'M6 3v18l15-9Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM8.7 9a3.4 3.4 0 1 1 5.5 2.6Q12 13 12 14m0 3h.01',
 alert:'M12 2 1 21h22ZM12 9v5m0 3h.01',
 heart:'M12 21 3.5 12A5.9 5.9 0 0 1 12 4.3 5.9 5.9 0 0 1 20.5 12Z',
 bolt:'M14 1 3 14h7l-1 9 12-13h-8Z',
 coffee:'M2 8h15v6a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5ZM17 9h2a3 3 0 0 1 0 6h-2M3 22h15M6 2v3m4-3v3m4-3v3',
 gauge:'M3 18a10 10 0 1 1 18 0ZM12 14l5-6M5 12h1m5-6h1',
 mail:'M2 4h20v16H2zM2 5l10 8L22 5',
 chat:'M2 3h20v14H10l-6 5v-5H2zM7 8h10M7 12h6',
 people:'M15 21v-3a6.3 6.3 0 0 0-13 0v3M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8m1.5 2q4 1 4 6v2',
 apps:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
 game:'M7 5h10q3 0 4 4l1 8q0 4-4 2l-3-4H9l-3 4q-4 2-4-2l1-8q1-4 4-4ZM6 10h4M8 8v4m7-1h.1m2-2h.1',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM1 12h6m10 0h6M12 1v6m0 10v6',
 scan:'M2 9V3h6m8 0h6v6M2 15v6h6m8 0h6v-6M1 12h22',
 bulb:'M9 18v-2q-4-3-4-7a7 7 0 0 1 14 0q0 4-4 7v2ZM10 22h4',
 headset:'M3 6h18l1 10q0 3-3 3h-3l-4-4-4 4H5q-3 0-3-3ZM6 10h3m6 0h3',
 headphones:'M2 18v-6a10 10 0 0 1 20 0v6M2 13h5v8H4a2 2 0 0 1-2-2ZM22 13h-5v8h3a2 2 0 0 0 2-2Z',
 volume:'M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8m3-11q7 7 0 14',
 muted:'M2 9h4l6-5v16l-6-5H2zM16 9l6 6m0-6-6 6',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 plug:'M6 8h12v3a6 6 0 0 1-12 0ZM9 2v6m6-6v6m-3 9v5M4 8h16',
 menu:'M3 6h18M3 12h18M3 18h18',
 restart:'M3 9a9 9 0 1 1 0 6M3 3v6h6',
 calendar:'M3 5h18v16H3zM3 10h18M8 2v5m8-5v5M7 14h2m3 0h2',
 cart:'M1 3h3l3 13h12l3-10H5M8 21h1m8 0h1',
 cloud:'M7 18a5 5 0 1 1-.5-10 7 7 0 0 1 13 2 4 4 0 1 1-.5 8Z',
 deploy:'M2 3v9q0 5 5 5h9M10 3v5q0 4-4 4H2m12 1 5 4-5 4',
 tower:'M5 22V2h14v20M2 22h20m-12-1v-5h4v5M9 6h1m4 0h1m-6 5h1m4 0h1',
 drive:'M2 13 6 4h12l4 9v7H2ZM2 13h20M6 16h1m4 0h1',
 plant:'M12 16q0-13 10-13 0 10-10 10M12 15Q12 6 2 6q0 7 10 7M5 16h14l-2 6H7Z',
 bot:'M3 7h18v13H3zM12 3v4M10 3h4M8 12v1m8-1v1M9 16h6M1 11v4m22-4v4',
 fan:'M12 10Q6 0 13 2q6 2 1 8 10-6 8 1-2 6-8 3 6 10-1 8-6-2-3-8-10 6-8-1 2-6 8-3Z',
 pulse:'M1 12h5l3-9 5 18 3-9h6',
 dollar:'M12 1v22m6-17C14 2 6 3 6 8s12 2 12 8-9 5-13 2',
 cursor:'M4 3l16 10-7 1-4 7Z',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 3',
 down:'M5 9l7 7 7-7',
 phone:'M6 2h12v20H6zM11 19h2',
 keyboard:'M2 5h20v14H2zM6 9h1m2 0h1m2 0h1m2 0h1m2 0h1M5 12h1m2 0h1m2 0h1m2 0h1m2 0h1M8 15h8',
 code:'M7 6 1 12l6 6m10-12 6 6-6 6M14 3l-4 18',
 trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7'
}
export function icon(name,size=18){
  if(!name)return ''
  if(name==='logo')return logo
  if(name==='github')return '<svg class="ico" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 1a11 11 0 0 0-3.48 21.44c.55.1.75-.23.75-.52v-2.06c-3.06.67-3.7-1.29-3.7-1.29-.5-1.27-1.22-1.61-1.22-1.61-1-.68.08-.67.08-.67 1.1.08 1.68 1.14 1.68 1.14.98 1.68 2.57 1.2 3.2.92.1-.71.39-1.2.7-1.47-2.44-.28-5.01-1.22-5.01-5.44 0-1.2.43-2.18 1.14-2.95-.12-.28-.5-1.4.1-2.91 0 0 .93-.3 3.03 1.12a10.54 10.54 0 0 1 5.51 0c2.1-1.42 3.02-1.12 3.02-1.12.6 1.51.23 2.63.12 2.91a4.25 4.25 0 0 1 1.13 2.95c0 4.23-2.58 5.16-5.03 5.43.4.34.75 1.01.75 2.04v3.24c0 .29.2.63.76.52A11 11 0 0 0 12 1Z"/></svg>'
  return '<svg class="ico" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[name]||paths.apps)+'"/></svg>'
}
export const esc = value=>String(value).replace(/[&<>"']/g,q=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[q]))
export const avatar = (i,size=48)=>'<span aria-hidden="true" class="avatar" style="--size:'+Number(size)+'px;background-position:'+(i%4)*100/3+'% '+Math.floor(i/4)*100/3+'%"></span>'
export function handleDrag(head,element,options={}){
  let origin=null
  const within=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
  head.addEventListener('pointerdown',e=>{
    if(e.button||e.target.closest('button,a,input,select'))return
    if(options.disabled?.())return
    const rect=element.getBoundingClientRect()
    origin=[rect.x,rect.y,e.clientX,e.clientY,rect.width,rect.height]
    head.setPointerCapture(e.pointerId)
  })
  head.addEventListener('pointermove',e=>{
    if(!origin||!head.hasPointerCapture(e.pointerId))return
    const [x,y,a,b,w,h]=origin
    const left=within(x+e.clientX-a,0,innerWidth-w)
    const top=within(y+e.clientY-b,options.top||0,innerHeight-Math.min(h,80)-(options.bottom||0))
    Object.assign(element.style,{left:left+'px',top:top+'px',bottom:'auto',right:'auto',transform:'none',margin:'0'})
    options.onMove?.(left,top)
  })
  head.addEventListener('lostpointercapture',()=>{origin=null})
}
