// Painted directly into local GPU textures at boot. No external font or image requests.
import {keyGlyphs} from './keyboard.js'
import {mark,surface} from './canvas.js'
import {consoleScreen} from './pages.js'
import {printerFault,blocker} from './cases.js'
import {systems} from '../content/catalog.mjs'
import {problems} from '../content/problems.mjs'
const ink='#1a1d22',red='#a8322a',bone='#e4dfd3',faded='#8b877d'
const sans='Inter, sans-serif',mono='Plex, monospace'
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(c,x,y,a,b,width,color){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function say(c,t,x,y,size,{color=ink,align='left',weight=600,font=sans,space=0,max=9999,base='middle'}={}){
  c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline=base
  if('letterSpacing' in c)c.letterSpacing=space+'px'
  c.fillText(t,x+(align==='center'?space/2:0),y,max)
  if('letterSpacing' in c)c.letterSpacing='0px'
}
function generator(seed=26493){
  return (n=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return n*(seed/4294967296)}
}
/** Smooth value noise on a grid that repeats after `cells`. */
function noise(cells,seed){
  const rand=generator(seed),g=Float32Array.from({length:cells*cells},()=>rand())
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),s=x-i,t=y-j,u=s*s*(3-2*s),v=t*t*(3-2*t)
    const at=(a,b)=>g[(((j+b)%cells+cells)%cells)*cells+((i+a)%cells+cells)%cells]
    return (at(0,0)*(1-u)+at(1,0)*u)*(1-v)+(at(0,1)*(1-u)+at(1,1)*u)*v
  }
}
function pixels(c,shade){
  const {width:w,height:h}=c.canvas,image=c.createImageData(w,h),d=image.data,o=[0,0,0]
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){shade(x,y,o);d[i]=o[0];d[i+1]=o[1];d[i+2]=o[2];d[i+3]=255}
  c.putImageData(image,0,0)
}
const filler=['Per our last conversation, the matter remains unresolved and is now considered a feature.',
  'Employees are reminded that the emergency exit is for emergencies approved in advance.',
  'Costs incurred while waiting for approval are the responsibility of the person waiting.',
  'Do not reply to this notice. Replies are printed, bound and archived at your expense.',
  'Please initial every page, including the pages that are missing from this copy.',
  'This form replaces the earlier form, which remains mandatory until further notice.']
/** Real small print, set in columns. It holds up when somebody leans in to read it. */
function prose(c,x,y,w,size,lines,seed=0,color='#3b3a37'){
  c.font='500 '+size+'px '+sans
  let k=seed,words=[],row=0
  while(row<lines){
    let text=''
    for(;;){
      if(!words.length)words=filler[k++%filler.length].split(' ')
      const next=text?text+' '+words[0]:words[0]
      if(c.measureText(next).width>w)break
      text=next;words.shift()
      if(!words.length&&k%3===0)break
    }
    say(c,text,x,y+row*size*1.5,size,{color,weight:500});row++
  }
}
// Labels are printed at the proportions of the thing they are stuck on, so type is never stretched.
const ROW=8,TILE=512
function stamps(){
  const c=surface(ROW*TILE,ROW*TILE)
  const tile=(i,aspect,draw)=>{
    const h=300,w=h*aspect
    c.save();c.translate(i%ROW*TILE,(i>>3)*TILE);c.beginPath();c.rect(0,0,TILE,TILE);c.clip();c.scale(TILE/w,TILE/h)
    draw(w,h,generator(i+10));c.restore()
  }
  const plate=(i,aspect,text,{bg='#22252a',fg='#d9d4c7',size=112,line:edge=true,weight=650,space=6}={})=>tile(i,aspect,(w,h)=>{
    rect(c,0,0,w,h,bg)
    if(edge){c.strokeStyle=fg;c.globalAlpha=.35;c.lineWidth=5;c.strokeRect(17,17,w-34,h-34);c.globalAlpha=1}
    c.font=weight+' '+size+'px '+sans
    const fits=Math.min(1,(w-86)/(c.measureText(text).width+space*text.length))
    say(c,text,w/2,h/2+4,size*fits,{color:fg,align:'center',weight,space:space*fits})
  })
  tile(0,3.5,(w,h)=>{rect(c,0,0,w,h,'#24262b');mark(c,56,92,116,'#b9433a');say(c,'Hellcorp',206,h/2+6,176,{color:'#e6e1d5',weight:700,space:-5})})
  tile(1,4.3,(w,h)=>{rect(c,0,0,w,h,'#2a2d32');say(c,'Information Technology',62,112,96,{color:'#e6e1d5',weight:650});say(c,'Knock. Then wait. Then leave.',62,208,58,{color:'#a29d92',weight:500})})
  tile(2,1,(w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#d9c463');g.addColorStop(.12,'#e6d47c');g.addColorStop(1,'#dcc765');rect(c,0,0,w,h,g)
    for(const [t,x,y,s] of [['have you tried',28,86,37],['turning it off',30,136,39],['and leaving?',34,188,41]])say(c,t,x,y,s,{font:"'Bradley Hand','Segoe Print',cursive",color:'#2c3140',weight:600})
    line(c,34,214,196,210,3,'#2c3140')
  })
  const panel=(i,accent)=>tile(i,1.6,(w,h,rand)=>{
    rect(c,0,0,w,h,'#0b0f13');rect(c,0,0,w,30,'#151b21');say(c,i===3?'Incidents':'Service health',14,16,14,{color:'#b8c2c6'})
    for(let k=0;k<4;k++){rect(c,14+k*117,44,107,58,'#131a20');say(c,['Open','Overdue','SLA','Mood'][k],24+k*117,58,11,{color:'#7e8b91',weight:500});say(c,['47','31','62%','low'][k],24+k*117,82,27,{color:k===1?accent:'#dce3e4'})}
    c.strokeStyle=accent;c.lineWidth=2;c.beginPath();for(let x=0;x<=w-28;x+=8){const y=190-50*Math.sin(x*.012+i)-rand(26);x?c.lineTo(14+x,y):c.moveTo(14,y)}c.stroke()
    for(let k=0;k<5;k++)line(c,14,124+k*24,w-14,124+k*24,1,'#1c252c')
    for(let k=0;k<3;k++){rect(c,14,h-50+k*15,8,8,k?'#5fae83':accent);say(c,['mail-gw-02 refused 1,204 connections','badge readers nominal','coffee telemetry stale'][k],30,h-45+k*15,11,{color:'#95a2a7',weight:500})}
  })
  panel(3,'#cf5a48');panel(4,'#58a98a')
  for(const [i,t] of [[5,'POWER'],[6,'USB'],[7,'VIDEO']])plate(i,4.1,t,{size:142,line:false})
  for(const [i,t,a] of [[8,'MAINBOARD',3.1],[9,'CPU',3.1],[10,'MEMORY',3.1],[11,'GRAPHICS',3.1],[12,'650 W',2],[13,'SSD 512',1.64],[14,'COOLER',3.1],[18,'POWER',3.3],[54,'REBUILD',3.3],[33,'START',2],[30,'DUPLEX',3.2],[26,'TONER  TN-666',3],[62,'LIFT',3.7]])plate(i,a,t,{size:i===13?86:108,line:i>=18})
  tile(15,3.6,(w,h)=>{rect(c,0,0,w,h,'#d8a21f');c.save();c.beginPath();c.rect(0,0,w,44);c.rect(0,h-44,w,44);c.clip();for(let x=-60;x<w+60;x+=72){c.fillStyle='#1b1c1f';c.beginPath();c.moveTo(x,0);c.lineTo(x+36,0);c.lineTo(x-20,h);c.lineTo(x-56,h);c.fill()}c.restore();rect(c,0,44,w,h-88,'#d8a21f');say(c,'Disconnect power before service',w/2,h/2-20,60,{align:'center',weight:750});say(c,'or do not. We are a sticker.',w/2,h/2+50,42,{align:'center',weight:500})})
  tile(16,3.4,(w,h,rand)=>{rect(c,0,0,w,h,'#dcd8cc');for(let j=40;j<w-40;){const n=3+Math.floor(rand(4))*3;rect(c,j,36,n,150,ink);j+=n+4+Math.floor(rand(3))*4}say(c,'S/N  IV-8379-404-B    MADE IN BASEMENT B',w/2,238,44,{align:'center',font:mono,weight:600})})
  tile(17,2.5,(w,h)=>{rect(c,0,0,w,h,'#c9c6bd');rect(c,0,0,w,86,'#33373d');say(c,'PROPERTY OF HELLCORP IT',w/2,45,42,{align:'center',color:'#e6e1d5',space:2});say(c,'004 - 1997',w/2,166,86,{align:'center',font:mono,weight:700});say(c,'If found, keep it.',w/2,250,38,{align:'center',weight:500})})
  plate(19,5.4,'SPARES  •  TESTED ONCE',{size:120,line:false,bg:'#2b3036'})
  const sheet=(i,title,{tone=bone,accent=red,sub='',stampText=''})=>tile(i,.79,(w,h,rand)=>{
    rect(c,0,0,w,h,tone)
    mark(c,18,14,13,'#4a4a48');say(c,'HELLCORP',36,21,9,{space:1,color:'#4a4a48'});say(c,'FORM '+(270+i)+'-B',w-18,21,8,{align:'right',font:mono,color:'#77736a'})
    line(c,18,34,w-18,34,1.2,'#4a4a48');say(c,title,18,54,20,{weight:750});if(sub)say(c,sub,18,71,9,{color:accent,weight:650})
    prose(c,18,90,w-36,7.4,10,i)
    for(let k=0;k<4;k++){const y=208+k*13;line(c,18,y+6,w-18,y+6,.7,'#99958a');say(c,['Name','Reason','Second reason','Regret (1-10)'][k],18,y,6.4,{color:'#77736a',weight:500})}
    prose(c,18,264,w-36,6.2,2,i+3,'#6d6a62');say(c,'Page 1 of 9',w-18,h-10,6.2,{align:'right',color:'#77736a',weight:500})
    if(stampText){c.save();c.translate(w-66,196);c.rotate(-.2);c.globalAlpha=.72;c.strokeStyle=c.fillStyle=accent;c.lineWidth=2.6;c.strokeRect(-46,-14,92,28);say(c,stampText,0,1,17,{color:accent,align:'center',weight:800});c.restore()}
  })
  sheet(20,'Notice of delay',{sub:'Third and final final notice',stampText:'OVERDUE'})
  sheet(21,'Meeting minutes',{tone:'#e3e1dc',accent:'#3b5d86',sub:'Attended by nobody. Ran 90 minutes over.'})
  sheet(22,'Internal memo',{tone:'#e2dac6',sub:'Re: the memo about memos'})
  sheet(23,'Request for urgency',{tone:'#e0d3c8',stampText:'URGENT'})
  sheet(24,'Service ticket',{tone:'#e6e3da',accent:'#3f7357',sub:'Received. Not read.'})
  tile(25,4.6,(w,h,rand)=>{
    rect(c,0,0,w,h,'#1c2025')
    for(let x=0;x<11;x++){const X=16+x*(w-32)/11,W=(w-32)/11-10;rect(c,X,20,W,h-40,'#0a0c0f');c.fillStyle='#22272d';for(let j=0;j<18;j++)for(let k=0;k<7;k++){c.beginPath();c.arc(X+9+k*(W-14)/6+(j%2)*3-1.5,30+j*14.2,4.1,0,7);c.fill()}rect(c,X,h-50,W,30,'#2a3037');rect(c,X+W/2-12,h-40,24,9,'#0c0e11')}
  })
  tile(27,2.06,(w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#e6e8e6');g.addColorStop(1,'#d4d8d7');rect(c,0,0,w,h,g)
    const hand={font:"'Bradley Hand','Segoe Print',cursive",weight:700}
    say(c,'Days without an incident',34,48,30,{...hand,color:'#2b3a5c'});say(c,'0',430,66,92,{...hand,color:'#9c2f2a'});line(c,34,70,360,68,3,'#2b3a5c')
    for(const [k,t] of ['1. Reboot','2. Reboot harder','3. Blame DNS','4. It was DNS'].entries())say(c,t,44,116+k*42,28,{...hand,color:k===3?'#9c2f2a':'#2f3338'})
    c.strokeStyle='#2f6b54';c.lineWidth=3;for(const [x,y] of [[400,170],[510,140],[510,220]]){c.strokeRect(x-34,y-20,68,40)}line(c,434,166,476,146,3,'#2f6b54');line(c,434,176,476,214,3,'#2f6b54');say(c,'???',510,220,20,{...hand,align:'center'})
  })
  plate(28,2.4,'UPS 1500',{size:104,line:false});plate(29,2.4,'KEYS',{line:false});plate(31,2.17,'H3LL-97',{size:112,bg:'#12362f',fg:'#cbd6cb',line:false})
  plate(32,3,'COLD AISLE');plate(34,6.6,'RACK 04   PRODUCTION   DO NOT TOUCH',{size:120,line:false,bg:'#191c20'})
  plate(39,3.07,'EXIT',{bg:'#1f6b47',fg:'#eef4ee',size:180,space:18});plate(61,3.9,'REPLACE',{size:128,line:false});plate(63,3,'PRODUCTION')
  for(let i=0;i<5;i++){
    plate(40+i,1.05,String(i+1),{size:200,bg:'#d8d3c6',fg:ink,line:false})
    plate(45+i,1.2,'ABCDE'[i],{size:200,bg:['#8f3a33','#a8842f','#37727a','#5d5080','#3e7a55'][i],fg:'#f0ece2',line:false})
  }
  for(const [k,t] of ['EDGE','SWITCH','WORKER','DATA'].entries())plate(50+k,2.7,t,{size:130,line:false})
  tile(55,1.84,(w,h)=>{rect(c,0,0,w,h,'#dcd7ca');say(c,'WORLD’S',w/2,82,50,{align:'center',weight:600,space:4,color:'#4a4a48'});say(c,'Okayest',w/2,154,104,{align:'center',weight:750,color:'#8e2f28'});say(c,'TECHNICIAN',w/2,232,50,{align:'center',weight:600,space:4,color:'#4a4a48'})})
  for(const [i,t] of [[56,'HAND'],[57,'DRIVER'],[58,'PROBE'],[59,'PASTE'],[60,'TRACE']])plate(i,2.1,t,{size:98,line:false,bg:'#1b1d21'})
  // Notices around the break corner.
  tile(35,.853,(w,h)=>{rect(c,0,0,w,h,'#e3dfd3');say(c,'OUT OF',w/2,44,42,{align:'center',weight:800,color:'#9a2f27'});say(c,'ORDER',w/2,90,48,{align:'center',weight:800,color:'#9a2f27'});line(c,24,122,w-24,122,3,'#9a2f27');for(const [i,t] of ['Reported 1997','Approved 2004','Ordered 2011','Lost 2012'].entries())say(c,t,28,150+i*32,22,{weight:600,color:'#37352f'})})
  tile(36,1.39,(w,h)=>{rect(c,0,0,w,h,'#e6cf58');say(c,'WHOEVER COOKED',w/2,54,38,{align:'center',weight:800,max:w-40});say(c,'FISH',w/2,132,104,{align:'center',weight:800});say(c,'we have your fingerprints',w/2,206,28,{align:'center',weight:600});say(c,'— Everyone',w/2,256,26,{align:'center',weight:600,color:'#5b5230'})})
  tile(37,1.7,(w,h)=>{rect(c,0,0,w,h,'#0c1a20');rect(c,0,0,w,50,'#15303a');say(c,'Copier 3',20,27,26,{color:'#cfe3e4'});say(c,'Ready*',26,112,60,{color:'#8fe0b0',weight:700});say(c,'*to be serviced',26,162,26,{color:'#9db4b8',weight:500});for(let k=0;k<3;k++){rect(c,26+k*156,206,140,62,'#1d3f4b');say(c,['Copy','Regret','Fax'][k],96+k*156,238,26,{align:'center',color:'#dbe9ea'})}})
  tile(38,.733,(w,h)=>{rect(c,0,0,w,h,'#d9d6cc');rect(c,0,0,w,62,'#1b1c1f');say(c,'FIRE',w/2,34,46,{align:'center',weight:800,color:'#f0ece2'});for(const [i,t] of ['1. Panic','2. File a ticket','3. Await approval','4. Pull pin'].entries())say(c,t,18,96+i*38,22,{weight:650,max:w-30});say(c,'Contents: coffee',w/2,270,18,{align:'center',weight:600,color:'#8e2f28'})})
  return c.canvas
}
// The good frames were for the executives. These are the other frames.
function posters(){
  const S=1024,c=surface(S*2,S*2)
  const words=[['TEAMWORK','Spread the blame until nobody can find it.'],['PERSEVERANCE','Until the next round of layoffs.'],['AMBITION','Dream big. Budget small.'],['HAVE YOU TRIED','turning it off and going home?']]
  for(let i=0;i<4;i++){
    const X=i%2*S,Y=(i>>1)*S,sx=S/790,sy=S/1040,rand=generator(70+i)
    c.save();c.translate(X,Y);c.beginPath();c.rect(0,0,S,S);c.clip();c.scale(sx,sy)
    rect(c,0,0,790,1040,'#0d0e10');c.strokeStyle='#8d8878';c.lineWidth=2;c.strokeRect(68,68,654,684)
    c.beginPath();c.rect(76,76,638,668);c.clip()
    const sky=c.createLinearGradient(0,76,0,744)
    const tones=[['#31465c','#8d8f95','#dba87c'],['#26313f','#6c6d76','#c9885e'],['#05070d','#101a2c','#2b3f58'],['#1b2431','#5b4a52','#c4764b']][i]
    tones.forEach((t,k)=>sky.addColorStop([0,.46,.78][k],t));rect(c,76,76,638,668,sky)
    if(i===2){
      for(let k=0;k<1500;k++){const x=76+rand(638),y=76+rand(560),d=Math.abs((y-360)-(x-395)*-.55);c.globalAlpha=(d<95?.9:.35)*rand();const r=rand()>.985?1.7:.75;c.fillStyle=rand()>.8?'#ffdcb8':'#dbe6ff';c.fillRect(x,y,r,r)}
      c.globalAlpha=1
      for(let k=0;k<420;k++){const t=rand(),x=76+t*638,y=360-(x-395)*.55+(rand()-.5)*120;const g=c.createRadialGradient(x,y,0,x,y,40);g.addColorStop(0,'rgba(150,170,215,.035)');g.addColorStop(1,'rgba(150,170,215,0)');c.fillStyle=g;c.fillRect(x-40,y-40,80,80)}
    }else{
      const g=c.createRadialGradient(i===1?395:560,i===1?470:430,4,i===1?395:560,i===1?470:430,250);g.addColorStop(0,'rgba(255,238,205,.95)');g.addColorStop(.12,'rgba(255,220,170,.5)');g.addColorStop(1,'rgba(255,200,140,0)');c.fillStyle=g;c.fillRect(76,76,638,668)
    }
    const ridge=(base,height,color,seed,rough)=>{
      const a=noise(64,seed),b=noise(64,seed+3)
      c.fillStyle=color;c.beginPath();c.moveTo(70,760)
      for(let x=70;x<=722;x+=2){let y=0,k=1,f=.008;for(let o=0;o<6;o++){y+=k*(o%2?b:a)(x*f+seed,o*3.1);k*=rough;f*=2.05}c.lineTo(x,base-height*y)}
      c.lineTo(722,760);c.fill()
    }
    if(i===0){ridge(560,150,'#7e828b',1,.5);ridge(620,190,'#555e6b',2,.52);ridge(690,190,'#343d49',3,.55);ridge(770,170,'#161c23',4,.6)}
    if(i===1){
      const sea=c.createLinearGradient(0,480,0,744);sea.addColorStop(0,'#a7745a');sea.addColorStop(.25,'#4a4a55');sea.addColorStop(1,'#141a23');rect(c,76,480,638,264,sea)
      for(let k=0;k<900;k++){const y=482+rand(262),t=(y-480)/264,x=395+(rand()-.5)*(60+500*t);c.globalAlpha=.1+rand(.4)*(1-t);rect(c,x,y,8+60*t*rand(),1+t*2.4,rand()>.35?'#ffd9a8':'#202a36')}
      c.globalAlpha=1;c.fillStyle='#0b0e12';c.beginPath();c.moveTo(470,520);c.lineTo(540,520);c.lineTo(528,534);c.lineTo(482,534);c.fill();line(c,505,520,505,470,2.5,'#0b0e12');c.beginPath();c.moveTo(508,472);c.lineTo(536,514);c.lineTo(508,514);c.fill()
    }
    if(i===2){ridge(700,150,'#0a1019',9,.5);ridge(770,120,'#04060a',6,.55)}
    if(i===3){
      ridge(690,80,'#2a2529',12,.5);ridge(752,70,'#0e0e11',15,.5)
      for(let k=0;k<4;k++){const x=140+k*165,h=300-k*52,y=700-k*8;for(const s of [-1,1])line(c,x+s*24*h/300,y,x+s*5,y-h,3.2*h/300+.6,'#0b0b0e');for(let j=0;j<3;j++){const v=y-h*(.98-j*.16),w=(62-j*4)*h/300;line(c,x-w,v,x+w,v,3*h/300+.6,'#0b0b0e')}for(let j=0;j<8;j++){const v=y-h*j/8,q=24*(1-j/8)*h/300+5;line(c,x-q,v,x+q*.8,v-h/8,1,'#0b0b0e')}
        if(k<3)for(let j=0;j<3;j++)for(const s of [-1,1]){const n=300-(k+1)*52,w1=(62-j*4)*h/300,w2=(62-j*4)*n/300,y1=y-h*(.98-j*.16),y2=700-(k+1)*8-n*(.98-j*.16);c.strokeStyle='#0b0b0e';c.lineWidth=1.1;c.beginPath();c.moveTo(x+s*w1,y1);c.quadraticCurveTo(x+82,Math.max(y1,y2)+34,x+165+s*w2,y2);c.stroke()}}
    }
    for(let k=0;k<9000;k++){c.globalAlpha=.05;rect(c,76+rand(638),76+rand(668),1.4,1.4,rand()>.5?'#fff':'#000')}
    c.restore();c.save();c.translate(X,Y);c.scale(sx,sy)
    say(c,words[i][0],395,842,i===3?58:74,{font:"Georgia,'Times New Roman',serif",weight:400,color:'#dcd7c9',align:'center',space:9,max:650})
    say(c,words[i][1],395,920,28,{font:"Georgia,'Times New Roman',serif",weight:400,color:'#a49e8f',align:'center',max:640})
    say(c,'HELLCORP PEOPLE & CULTURE',395,992,12,{color:'#5d5a52',align:'center',space:4});c.restore()
  }
  return c.canvas
}
function legends(){
  const c=surface(3072,1536)
  for(const [i,key] of keyGlyphs.entries()){
    const x=(i%16)*192,y=(i>>4)*192
    if(key.length===1)say(c,key,x+38,y+62,82,{color:i===0?bone:'#2b2c2e',weight:560})
    else say(c,key,x+30,y+56,48,{color:i===0?bone:'#2b2c2e',weight:560,max:140})
  }
  return c.canvas
}
function motherboard(){
  const c=surface(2048,2048),rand=generator(45),cloud=noise(32,8)
  pixels(c,(x,y,o)=>{const n=cloud(x/64,y/64)*10+((x*7+y*13)%5)*.5;o[0]=10+n*.5;o[1]=40+n;o[2]=35+n*.8})
  c.lineCap='round'
  for(let i=0;i<330;i++){
    const x=rand(2100),y=rand(2100),bend=60+rand(220),count=2+Math.floor(rand(9)),pitch=7+rand(3)
    c.save();c.translate(x,y);c.rotate(Math.floor(rand(4))*Math.PI/2)
    for(let j=0;j<count;j++){
      const a=j*pitch;c.strokeStyle='rgba(58,112,94,.62)';c.lineWidth=2.6;c.beginPath();c.moveTo(a,0);c.lineTo(a,bend);c.lineTo(a+110,bend+110);c.lineTo(a+110,bend+110+rand(200)+60);c.stroke()
      c.fillStyle='#a08a52';c.beginPath();c.arc(a,0,3.8,0,7);c.fill();c.fillStyle='#0a1a17';c.beginPath();c.arc(a,0,1.7,0,7);c.fill()
    }
    c.restore()
  }
  for(let i=0;i<520;i++){
    const x=rand(2010),y=rand(2010),up=rand()>.5
    c.save();c.translate(x,y);if(up)c.rotate(Math.PI/2)
    if(i%13===0){
      const w=54+rand(70),h=54+rand(60)
      for(let n=8;n<w-4;n+=9){rect(c,n,-7,4,h+14,'#9d9f9c')}for(let n=8;n<h-4;n+=9){rect(c,-7,n,w+14,4,'#9d9f9c')}
      rect(c,0,0,w,h,'#17191c');rect(c,0,0,w,2,'#33363a');c.fillStyle='#24272b';c.beginPath();c.arc(12,12,4,0,7);c.fill()
      say(c,'HC'+Math.floor(rand(900)+100),w/2,h/2-6,11,{color:'#8d9194',align:'center',font:mono});say(c,'9704 KR',w/2,h/2+9,9,{color:'#75797c',align:'center',font:mono})
    }else{
      const big=i%5===0
      rect(c,-3,0,big?34:24,big?14:10,'#b3aFa2');rect(c,big?5:3,0,big?18:12,big?14:10,i%3?'#1b1c1e':'#8a7458')
      if(i%4===0)say(c,(i%3?'R':'C')+(i+100),0,big?24:19,10,{color:'rgba(208,217,206,.75)',font:mono,weight:500})
    }
    c.restore()
  }
  say(c,'HELLCORP  H3LL-97  REV C',700,1870,30,{color:'#c4cfc3',font:mono,space:3});say(c,'MADE IN BASEMENT B   NO USER SERVICEABLE HOPE INSIDE',700,1908,15,{color:'#9fb0a2',font:mono})
  return c.canvas
}
function worktop(){
  // Oiled walnut veneer. Long rings, short pores, and two seams where the planks were matched.
  const c=surface(2048,1024),a=noise(64,3),b=noise(256,5),fine=noise(512,9)
  pixels(c,(x,y,o)=>{
    const plank=Math.floor(y/342),v=y%342,k=plank*17.3
    const warp=a(x*.0021+k,y*.011+k)*5.2+a(x*.006+k,y*.03)*1.1
    const ring=.5+.5*Math.sin((y*.034+warp*3.1)*2.2),fibre=b(x*.018+k,y*.62),pore=fine(x*.045,y*.95)>.78?1:0
    let t=.30+ring*.24+fibre*.30-pore*.17+(plank-1)*.045
    if(v<2)t-=.32
    o[0]=48+t*98;o[1]=30+t*64;o[2]=19+t*40
  })
  return c.canvas
}
function mat(){
  const W=2048,H=1264,c=surface(W,H),n=noise(256,11),m=noise(32,4)
  pixels(c,(x,y,o)=>{const t=n(x*.25,y*.25)*5+m(x/90,y/90)*9;o[0]=27+t;o[1]=33+t;o[2]=35+t})
  const step=W/68
  for(let i=1;i<68;i++)line(c,i*step,0,i*step,H,1.2,i%5?'rgba(150,166,162,.045)':'rgba(150,166,162,.12)')
  for(let i=1;i*step<H;i++)line(c,0,i*step,W,i*step,1.2,i%5?'rgba(150,166,162,.045)':'rgba(150,166,162,.12)')
  const print='rgba(176,184,174,.52)'
  c.strokeStyle=print;c.lineWidth=2;c.strokeRect(26,26,W-52,H-52)
  for(let i=0;i<=132;i++){const x=34+i*15,h=i%10?i%5?8:13:20;rect(c,x,H-28-h,1.4,h,print);if(i%10===0&&i)say(c,String(i/2),x,H-62,13,{color:print,align:'center',weight:500})}
  mark(c,52,48,26,print);say(c,'HELLCORP',90,62,24,{color:print,weight:700});say(c,'ESD service mat 1354 × 836 mm',222,63,15,{color:print,weight:500})
  say(c,'Ground yourself before touching anything. Emotionally as well.',W-54,62,15,{color:print,weight:500,align:'right'})
  return c.canvas
}
function skyline(){
  const W=2048,H=960,c=surface(W,H),rand=generator(82)
  const sky=c.createLinearGradient(0,0,0,H*.8)
  sky.addColorStop(0,'#070b12');sky.addColorStop(.55,'#16202d');sky.addColorStop(1,'#4b4038');rect(c,0,0,W,H,sky)
  for(let k=0;k<26;k++){const x=rand(W),y=H*.25+rand(H*.4),g=c.createRadialGradient(x,y,0,x,y,260);g.addColorStop(0,'rgba(96,98,108,.05)');g.addColorStop(1,'rgba(96,98,108,0)');c.fillStyle=g;c.fillRect(x-260,y-260,520,520)}
  for(let j=0;j<5;j++){
    const far=1-j/4,tone=[[58,56,58],[42,45,52],[28,33,41],[17,21,28],[9,12,17]][j]
    for(let x=-20;x<W;){
      const w=36+rand(60)+j*17,h=H*(.24+rand(.30)+j*.025)*(.75+far*.35),y=H-h
      const g=c.createLinearGradient(0,y,0,H);g.addColorStop(0,`rgb(${tone})`);g.addColorStop(1,`rgb(${tone.map(v=>v+20*far+9)})`);rect(c,x,y,w,h,g)
      if(rand()>.72){rect(c,x+w*.42,y-20-rand(30),3,50,`rgb(${tone})`)}
      const s=3+j*1.1,gapX=s*2.1,gapY=s*2.7,lit=.14+rand(.26),office=rand()>.6
      for(let v=y+10;v<H;v+=gapY){const floor=office&&rand()>.72;for(let u=x+5;u<x+w-s-2;u+=gapX)if(floor||rand()<lit){const warm=rand();c.globalAlpha=(.22+rand(.6))*(.45+j*.13);rect(c,u,v,s*1.15,s*1.25,warm>.7?'#cfe0ea':warm>.3?'#f2c98c':'#e3a566')}}
      c.globalAlpha=1
      if(rand()>.86){const g=c.createRadialGradient(x+w/2,y-6,0,x+w/2,y-6,16);g.addColorStop(0,'rgba(255,82,60,.9)');g.addColorStop(.2,'rgba(230,60,45,.35)');g.addColorStop(1,'rgba(230,60,45,0)');c.fillStyle=g;c.fillRect(x+w/2-16,y-22,32,32)}
      x+=w+rand(22)
    }
    const haze=c.createLinearGradient(0,H*.45,0,H);haze.addColorStop(0,'rgba(76,68,62,0)');haze.addColorStop(1,`rgba(92,74,60,${.17*far+.03})`);rect(c,0,0,W,H,haze)
  }
  return c.canvas
}
function soft(){
  const c=surface(256,256),g=c.createRadialGradient(128,128,0,128,128,127)
  for(let i=0;i<=10;i++){const t=i/10;g.addColorStop(t,`rgba(255,255,255,${(1-t)**2.2})`)}
  rect(c,0,0,256,256,g)
  return c.canvas
}
// The cloth of the work gloves: the back of the hand on the left half, the palm on the right. Drawn in
// metres over the same resting hand that game/flesh.blood grows, fingers pointing up.
function gloves(){
  const S=2048,c=surface(S,S),half=S/2,m=half/.17,rand=generator(5150)
  const X=y=>(y+.078)/.17*half,Y=x=>(.147-x)/.28*S
  const joints=[[.021,.033,[.043,.026,.022]],[.026,.011,[.047,.029,.023]],[.021,-.011,[.043,.027,.023]],[.011,-.031,[.034,.020,.020]]]
  const fingers=joints.map(([x,y,l])=>{const k=y*9.5,n=Math.hypot(1,k,.06),out=[[x,y]];for(const d of l){const [a,b]=out.at(-1);out.push([a+d/n,b+d*k/n])}return out})
  const thumb=[[-.060,.018],[-.025,.043],[.005,.057],[.031,.063]]
  const path=(list,close)=>{c.beginPath();list.forEach(([x,y],i)=>i?c.lineTo(X(y),Y(x)):c.moveTo(X(y),Y(x)));if(close)c.closePath()}
  const smooth=(list)=>{c.beginPath();const p=list.map(([x,y])=>[X(y),Y(x)]);c.moveTo((p[0][0]+p.at(-1)[0])/2,(p[0][1]+p.at(-1)[1])/2);p.forEach(([x,y],i)=>{const [a,b]=p[(i+1)%p.length];c.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2)})}
  /** A sewn seam: a groove, the light on its lip and two rows of thread. */
  const seam=(draw,thread='rgba(196,188,170,.55)')=>{
    c.lineCap='round';c.lineJoin='round'
    draw();c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=7;c.stroke()
    c.save();c.translate(2.5,-3.5);draw();c.strokeStyle='rgba(255,255,255,.10)';c.lineWidth=2.4;c.stroke();c.restore()
    c.save();c.translate(-7,5);draw();c.setLineDash([9,7]);c.strokeStyle=thread;c.lineWidth=2.6;c.stroke();c.restore();c.setLineDash([])
  }
  const cloth=(x,base,kind)=>{
    c.fillStyle=base;c.fillRect(x,0,half,S)
    const image=c.getImageData(x,0,half,S),d=image.data,a=noise(16,7+kind),b=noise(64,19+kind),g=noise(256,31+kind)
    for(let j=0,i=0;j<S;j++)for(let k=0;k<half;k++,i+=4){
      let t=(a(k/64,j/64)-.5)*.16+(b(k/16,j/16)-.5)*.10
      if(kind)t+=(g(k/5,j/5)-.5)*.26+Math.min(0,Math.abs(b(k/9+3,j/9)-.5)-.06)*1.6      // creased leather
      else{const u=(k+j)%10,w=(k-j+4000)%10;t+=(u<5)===(w<5)?.075:-.075;t+=(rand()-.5)*.10} // twill
      const f=1+t;d[i]*=f;d[i+1]*=f;d[i+2]*=f
    }
    c.putImageData(image,x,0)
  }
  // Leather is laid into the palm well inside its outline, so the join runs clean along every finger.
  cloth(half,'#655949',1)
  const hide=surface(half,S);hide.drawImage(c.canvas,half,0,half,S,0,0,half,S)
  const inlay=surface(half,S);inlay.lineCap=inlay.lineJoin='round'
  const lay=(list,w)=>{inlay.lineWidth=w*m;inlay.beginPath();list.forEach(([x,y],i)=>i?inlay.lineTo(X(y),Y(x)):inlay.moveTo(X(y),Y(x)));inlay.stroke()}
  for(const f of fingers)lay([[-.05,f[0][1]*.5],...f],.0150)
  for(const [a,b] of [[.018,.024],[.006,.012],[-.006,0],[-.018,-.018],[-.026,-.024]])lay([[-.066,a],[.014,b]],.020)
  lay([[-.060,.014],[-.030,.036],...thumb.slice(2)],.0165)
  inlay.globalCompositeOperation='source-in';inlay.drawImage(hide.canvas,0,0)
  cloth(0,'#2d3036',0);cloth(half,'#2d3036',0)
  c.save();c.shadowColor='rgba(0,0,0,.9)';c.shadowBlur=9;for(let i=0;i<3;i++)c.drawImage(inlay.canvas,half,0);c.restore()
  // The back.
  c.save();c.beginPath();c.rect(0,0,half,S);c.clip()
  const panel=(draw,fill,thread)=>{
    draw();c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=16;c.shadowOffsetY=5;c.fillStyle=fill;c.fill();c.restore()
    c.save();draw();c.clip();for(let i=0;i<9000;i++){c.fillStyle=rand()>.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.07)';const r=1+rand()*2.2;c.fillRect(rand()*half,rand()*S,r,r)}c.restore()
    seam(draw,thread)
  }
  // Rubber over the knuckles and along each finger, ribbed where it bends.
  for(const f of fingers){
    const [a,b,e,t]=f,along=(k,p,q)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k]
    const tilt=(q,w)=>{const dx=t[0]-a[0],dy=t[1]-a[1],n=Math.hypot(dx,dy);return [[q[0]-dy/n*w,q[1]+dx/n*w],[q[0]+dy/n*w,q[1]-dx/n*w]]}
    for(const [p,q,w] of [[along(.34,a,b),along(.86,a,b),.0056],[along(.24,b,e),along(.88,b,e),.0050],[along(.24,e,t),along(.96,e,t),.0046]]){
      const [p1,p2]=tilt(p,w),[q1,q2]=tilt(q,w*.92)
      panel(()=>smooth([p1,along(.5,p1,q1),q1,q2,along(.5,p2,q2),p2]),'#1b1d20','rgba(0,0,0,0)')
    }
    for(const j of [b,e])for(let k=-2;k<=2;k++){const q=[j[0]+k*.0019,j[1]+k*.0019*(t[1]-a[1])/(t[0]-a[0])],[u,v]=tilt(q,.0088);path([u,v]);c.lineCap='round';c.strokeStyle='rgba(0,0,0,.42)';c.lineWidth=5;c.stroke();c.save();c.translate(0,-4);path([u,v]);c.strokeStyle='rgba(255,255,255,.055)';c.lineWidth=3;c.stroke();c.restore()}
  }
  panel(()=>smooth([[.028,.045],[.036,.022],[.040,.011],[.035,-.011],[.023,-.034],[.013,-.043],[-.001,-.041],[.004,-.018],[.010,0],[.008,.022],[.006,.043],[.016,.049]]),'#212327')
  for(const f of fingers){const [x,y]=f[0];for(let k=0;k<3;k++){path([[x+.004-k*.0052,y-.0066],[x+.004-k*.0052,y+.0066]]);c.lineCap='round';c.strokeStyle='#0c0d0f';c.lineWidth=15;c.stroke();c.save();c.translate(0,-4);c.strokeStyle='rgba(255,255,255,.09)';c.lineWidth=3;c.stroke();c.restore()}}
  // One line of company red, and the company.
  seam(()=>path([[-.074,.018],[-.040,.030],[-.004,.028],[.004,.024]]));seam(()=>path([[-.074,-.022],[-.038,-.026],[-.006,-.024],[.000,-.020]]))
  c.lineCap='round';path([[-.070,.021],[-.040,.034],[-.006,.032]]);c.strokeStyle='#8c2a23';c.lineWidth=11;c.stroke()
  panel(()=>smooth([[-.012,.012],[-.012,-.012],[-.040,-.014],[-.040,.014]]),'#24262a')
  mark(c,X(0)-58,Y(-.026)-58,116,'#a8372d')
  panel(()=>path([[-.022,.034],[.004,.049],[.027,.056],[.031,.063],[.022,.071],[-.004,.064],[-.030,.050]],true),'#24272b')
  // The strap that closes it.
  rect(c,0,Y(-.079),half,Y(-.107)-Y(-.079),'#191b1e');for(let y=Y(-.079)+6;y<Y(-.107);y+=8)rect(c,0,y,half,2.5,'rgba(255,255,255,.045)')
  seam(()=>path([[-.081,-.08],[-.081,.095]]));seam(()=>path([[-.105,-.08],[-.105,.095]]))
  panel(()=>path([[-.083,-.006],[-.083,-.034],[-.103,-.034],[-.103,-.006]],true),'#7d251f')
  c.restore()
  // The palm: grip dots where things are held, a sewn patch at the heel, creases where it folds.
  c.save();c.translate(half,0);c.beginPath();c.rect(0,0,half,S);c.clip()
  for(const list of [[[-.070,-.034],[-.030,-.040],[-.008,-.040],[-.010,-.018],[-.040,-.012],[-.070,-.012]],[[-.066,.010],[-.040,.020],[-.016,.036],[-.024,.054],[-.052,.044],[-.070,.030]]]){
    c.save();smooth(list);c.fillStyle='rgba(38,34,30,.62)';c.fill();c.clip();c.fillStyle='rgba(0,0,0,.35)'
    for(let y=0;y<S;y+=17)for(let x=0;x<half;x+=17){c.beginPath();c.arc(x+(y/17%2)*8,y,4.6,0,7);c.fill()}c.restore();seam(()=>smooth(list))
  }
  c.lineCap='round'
  for(const f of fingers){
    const [a,b,e,t]=f;c.save();path([[a[0]+(b[0]-a[0])*.45,a[1]+(b[1]-a[1])*.45],[t[0]+.004,t[1]]]);c.strokeStyle='rgba(38,34,30,.55)';c.lineWidth=.0125*m;c.stroke();c.restore()
    for(let k=0;k<30;k++){const s=.3+k/30*.7,L=[a,b,e,t],i=Math.min(2,Math.floor(s*3)),u=s*3-i,x=L[i][0]+(L[i+1][0]-L[i][0])*u,y=L[i][1]+(L[i+1][1]-L[i][1])*u;for(const o of [-.0036,0,.0036]){c.fillStyle='rgba(0,0,0,.38)';c.beginPath();c.arc(X(y+o),Y(x),5,0,7);c.fill()}}
    for(const j of [a,b,e]){path([[j[0]+.001,j[1]-.0095],[j[0]-.0004,j[1]],[j[0]+.001,j[1]+.0095]]);c.strokeStyle='rgba(18,14,10,.6)';c.lineWidth=6;c.stroke()}
  }
  path([thumb[2],[thumb[3][0]+.004,thumb[3][1]]]);c.strokeStyle='rgba(38,34,30,.55)';c.lineWidth=.014*m;c.stroke()
  for(const list of [[[.012,.044],[.002,.020],[.004,-.006],[-.002,-.040]],[[.004,.046],[-.014,.018],[-.050,.004],[-.072,.002]]]){path(list);c.strokeStyle='rgba(18,14,10,.40)';c.lineWidth=6;c.stroke()}
  rect(c,0,Y(-.079),half,Y(-.107)-Y(-.079),'#191b1e');for(let y=Y(-.079)+6;y<Y(-.107);y+=8)rect(c,0,y,half,2.5,'rgba(255,255,255,.045)')
  seam(()=>path([[-.081,-.08],[-.081,.095]]));seam(()=>path([[-.105,-.08],[-.105,.095]]))
  c.restore()
  // The binding at the end of the sleeve, then the dark inside it.
  rect(c,0,Y(-.1115),S,S,'#1d1f23');for(let x=0;x<S;x+=9)rect(c,x,Y(-.1115),3,Y(-.1265)-Y(-.1115),'rgba(255,255,255,.04)')
  rect(c,0,Y(-.1268),S,S,'#08090a')
  return c.canvas
}
/** Sixteen small pictures: smoke, foam, dust, flames, a spark, and everything that flies at IT staff. */
function trouble(){
  const c=surface(1024,1024),S=256
  const cell=(i,draw)=>{c.save();c.translate(i%4*S,(i>>2)*S);c.beginPath();c.rect(4,4,S-8,S-8);c.clip();draw();c.restore()}
  const grain=(i,seed,shade)=>{
    const image=c.createImageData(S,S),d=image.data,a=noise(4,seed),b=noise(9,seed+3),e=noise(21,seed+7),o=[0,0,0,0]
    for(let y=0,k=0;y<S;y++)for(let x=0;x<S;x++,k+=4){
      const u=x/S,v=y/S
      shade(u*2-1,v*2-1,a(u*4,v*4)*.55+b(u*9,v*9)*.30+e(u*21,v*21)*.15,o)
      for(let j=0;j<4;j++)d[k+j]=Math.max(0,Math.min(255,o[j]))
    }
    c.putImageData(image,i%4*S,(i>>2)*S)
  }
  for(const i of [0,1])grain(i,91+i*17,(x,y,n,o)=>{const r=Math.hypot(x,y),f=Math.max(0,1-r/.96),k=Math.max(0,n*2.1-1.05+f*1.1);o[0]=o[1]=o[2]=150+130*(n-y*.22);o[3]=255*Math.min(1,k)*Math.min(1,f*2.1)})
  grain(2,41,(x,y,n,o)=>{const f=Math.max(0,1-Math.hypot(x,y)/.94);o[0]=o[1]=o[2]=212+60*(n-y*.2);o[3]=255*Math.min(1,f*2.4*(.45+n))})
  grain(3,57,(x,y,n,o)=>{const f=Math.max(0,1-Math.hypot(x,y)/.94);o[0]=o[1]=o[2]=205;o[3]=255*Math.min(1,f*1.7*Math.max(0,n*3.4-1.35))})
  for(const i of [4,5,6])grain(i,130+i*29,(x,y,n,o)=>{
    const v=(1-y)/2,sway=(n-.5)*1.25*v+Math.sin(v*5+i*2)*.13*v,w=.60*Math.pow(Math.max(0,1-v),.72)*Math.min(1,v*5+.10)
    const k=Math.max(0,1-Math.abs(x-sway)/Math.max(.001,w))*Math.min(1,(1-v)*2.2)*(.62+n*.75),h=Math.min(1,k*1.25)
    o[0]=255;o[1]=255*Math.min(1,.17+h*.92);o[2]=255*Math.max(0,h*1.5-.72);// Nothing may still be burning where the picture ends.
    o[3]=255*Math.min(1,k*1.9)*Math.min(1,v*3.4)*Math.min(1,(1-v)*7)*Math.min(1,(1-Math.abs(x))*6)
  })
  cell(7,()=>{const g=c.createRadialGradient(128,128,2,128,128,120);g.addColorStop(0,'#fff');g.addColorStop(.22,'rgba(255,255,255,.95)');g.addColorStop(.42,'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(255,255,255,0)');rect(c,0,0,S,S,g)})
  const box=(x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  cell(8,()=>{box(42,14,172,228,4,'#efeadd');rect(c,58,32,62,14,red);for(let k=0;k<12;k++)rect(c,58,60+k*14,k%4===3?88:140,5,'#7d7a72');c.save();c.translate(150,206);c.rotate(-.2);c.strokeStyle=red;c.lineWidth=5;c.strokeRect(-46,-17,92,34);say(c,'URGENT',0,1,21,{align:'center',weight:800,color:red});c.restore()})
  cell(9,()=>{box(14,52,228,152,8,'#e9e2d0');line(c,18,58,128,142,4,'#b9ae95');line(c,238,58,128,142,4,'#b9ae95');line(c,18,200,96,122,3,'#cfc5ae');line(c,238,200,160,122,3,'#cfc5ae');box(166,148,62,44,5,red);say(c,'RE:RE:',197,171,18,{align:'center',weight:800,color:'#fff'})})
  cell(10,()=>{box(10,66,236,124,6,'#cfe0c6');c.strokeStyle='#33684a';c.lineWidth=5;c.strokeRect(20,76,216,104);c.fillStyle='#33684a';c.beginPath();c.arc(128,128,38,0,7);c.fill();say(c,'$',128,131,58,{align:'center',weight:800,color:'#e6f0df'});say(c,'99k',52,96,21,{align:'center',weight:800,color:'#33684a'});say(c,'99k',204,162,21,{align:'center',weight:800,color:'#33684a'})})
  cell(11,()=>{line(c,96,8,128,52,9,'#27496a');line(c,160,8,128,52,9,'#27496a');box(52,48,152,196,14,'#f0ece0');rect(c,52,78,152,36,'#27496a');say(c,'HELLCORP',128,97,23,{align:'center',weight:800,color:'#fff'});box(92,124,72,62,8,'#b9b2a2');c.fillStyle='#6f6a5e';c.beginPath();c.arc(128,146,15,0,7);c.fill();box(102,164,52,22,10,'#6f6a5e');say(c,'WHO ARE YOU?',128,212,17,{align:'center',weight:800,color:red})})
  cell(12,()=>{box(12,38,232,180,6,'#c9c5b8');rect(c,18,44,220,30,'#742d28');say(c,'Fatal error',30,60,18,{color:'#fff',weight:700});say(c,'×',224,60,24,{align:'center',color:'#fff'});c.fillStyle=red;c.beginPath();c.arc(58,118,22,0,7);c.fill();say(c,'!',58,120,30,{align:'center',weight:800,color:'#fff'});say(c,'Something',94,106,24,{weight:700});say(c,'happened.',94,134,24,{weight:700});box(28,168,94,34,4,'#e4e0d4');say(c,'OK',75,186,19,{align:'center'});box(134,168,94,34,4,'#e4e0d4');say(c,'Also OK',181,186,19,{align:'center'})})
  cell(13,()=>{box(14,34,228,152,28,'#2f6f77');c.beginPath();c.moveTo(66,180);c.lineTo(58,232);c.lineTo(118,182);c.fillStyle='#2f6f77';c.fill();say(c,'As an AI,',128,78,31,{align:'center',weight:800,color:'#fff'});say(c,'I assigned',128,112,28,{align:'center',weight:700,color:'#d8f2f0'});say(c,'this to you.',128,145,28,{align:'center',weight:700,color:'#d8f2f0'})})
  cell(14,()=>{c.strokeStyle='#f0ece0';c.lineWidth=20;c.beginPath();c.arc(186,140,36,-1.5,1.6);c.stroke();c.fillStyle='#f0ece0';c.beginPath();c.moveTo(40,74);c.lineTo(192,74);c.lineTo(176,224);c.lineTo(56,224);c.closePath();c.fill();c.fillStyle='#4a2c1c';c.beginPath();c.ellipse(116,76,74,18,0,0,7);c.fill();rect(c,49,128,136,40,red);say(c,'STRIKE',117,149,30,{align:'center',weight:800,color:'#fff'})})
  cell(15,()=>rect(c,0,0,S,S,'#fff'))
  return c.canvas
}
export function textures(renderer) {
  for(const [id,fn] of [[2,stamps],[5,motherboard],[6,mat],[7,worktop],[8,skyline],[9,soft],[11,legends],[20,posters],[22,gloves],[24,trouble]])renderer.setTexture(id,fn())
  const crt=surface(1024,728), mini=surface(1024,378)
  const glass=(c,w,h)=>{
    for(let y=0;y<h;y+=3)rect(c,0,y,w,1,'rgba(0,0,0,.20)')
    const g=c.createRadialGradient(w/2,h/2,h*.42,w/2,h/2,w*.66);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.62)');rect(c,0,0,w,h,g)
  }
  const lost='#e2705c',fine='#7fd6a2'
  const monitor=(d,typed,hands)=>{
    const p=problems[d.job],c=crt,W=1024,H=728
    if(d.station===0&&(!(d.device&1)||!(d.device&32)||!(d.device&256))){
      const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#23272b');g.addColorStop(.5,'#101215');g.addColorStop(1,'#1a1b1d');rect(c,0,0,W,H,g)
      if((d.device&1)&&!(d.device&32)){rect(c,W/2-190,H/2-48,380,96,'#15262f');say(c,'No signal',W/2,H/2-8,34,{align:'center',color:'#cfd8d8'});say(c,'Check the video cable',W/2,H/2+26,20,{align:'center',color:'#93a3a6',weight:500})}
    }else if(hands&&d.station===5&&!d.stage)consoleScreen(c,d)
    else{
      const ok=d.verified||d.station===0&&d.device===2047&&d.keyHits===2,accent=ok?fine:lost
      const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#23424b');bg.addColorStop(1,'#152b33');rect(c,0,0,W,H,bg)
      for(const [k,t] of ['My Problems','Recycle Bin','Shared (do not open)','Tickets'].entries()){const y=54+k*122;rect(c,56,y,46,40,'#d6d2c4');rect(c,60,y+4,38,26,['#33586e','#8b8c86','#9c7d3b','#7d3a33'][k]);rect(c,66,y+42,26,5,'#a8a497');say(c,t,79,y+66,15,{align:'center',color:'#e9ebe4',weight:500})}
      rect(c,0,H-44,W,44,'#b9b5a8');rect(c,0,H-44,W,2,'#e4e0d4');rect(c,8,H-37,104,30,'#cdc9bc');mark(c,18,H-33,21,'#8e2f28');say(c,'Start',48,H-22,18,{weight:700});rect(c,W-150,H-37,142,30,'#a9a598');say(c,systems[d.os][0]+'  4:59 PM',W-79,H-21,14,{align:'center',weight:500,max:132})
      const x=236,y=118,w=660,h=ok?270:330
      rect(c,x+9,y+11,w,h,'rgba(0,0,0,.34)');rect(c,x,y,w,h,'#c9c5b8');rect(c,x,y,w,2,'#efece2');rect(c,x+4,y+4,w-8,36,ok?'#2c5a47':'#742d28')
      say(c,ok?'Service monitor':d.station===5?'Recovery console':'Critical error',x+16,y+23,19,{color:'#f1eee5'});for(let k=0;k<3;k++){rect(c,x+w-34-k*30,y+10,24,23,'#c9c5b8');say(c,['×','□','–'][k],x+w-22-k*30,y+21,17,{align:'center'})}
      c.fillStyle=ok?'#3b7d5c':'#a03a31';c.beginPath();c.arc(x+68,y+112,32,0,7);c.fill();say(c,ok?'✓':'!',x+68,y+114,40,{align:'center',color:'#fff',weight:800})
      const words=(ok?'System online. Press any key to regret it.':p.name).split(' ');let row='',at=y+98
      c.font='700 30px '+sans
      for(const word of words){if(c.measureText(row+word).width>500){say(c,row.trim(),x+124,at,30,{weight:700});row='';at+=38}row+=word+' '}say(c,row.trim(),x+124,at,30,{weight:700})
      say(c,ok?'All services have resumed complaining normally.':'Ticket #'+(4100+d.serial)+' has been waiting longer than you have worked here.',x+124,at+44,18,{weight:500,color:'#45433d',max:510})
      if(!ok){rect(c,x+124,y+h-118,508,34,'#1a2022');say(c,'0x0000DEAD  '+p.name.toUpperCase().replace(/[^A-Z]+/g,'_').slice(0,30),x+136,y+h-100,16,{font:mono,color:accent});}
      for(const [k,t] of (ok?['Close']:['Retry','Ignore','Panic']).entries()){const bx=x+w-24-(k+1)*122;rect(c,bx,y+h-64,112,40,'#d7d3c6');rect(c,bx,y+h-26,112,2,'#78746a');rect(c,bx+110,y+h-64,2,40,'#78746a');say(c,t,bx+56,y+h-43,18,{align:'center'})}
      if(typed){rect(c,236,560,660,64,'#101517');say(c,'> '+typed.slice(-32)+'▏',254,593,30,{font:mono,color:'#a5e6bd',max:630})}
    }
    glass(c,W,H)
    renderer.setTexture(3,crt.canvas)
  }
  const panel=d=>{
    const m=mini
    rect(m,0,0,1024,378,'#0b1215')
    if(d.station===4){
      const fault=printerFault(d)
      say(m,fault||(d.printTest?'Test page OK':'Ready'),50,150,112,{color:fault?lost:fine,weight:600,max:924})
      say(m,d.ghost&&!d.pages?'Offer five sheets, unlined':!fault&&!d.printTest?'Press green to print a test':'LaserWraith 420',54,276,54,{color:'#8fa3a5',weight:500,max:924})
    }else{
      say(m,'Rack 04',44,60,42,{color:'#8fa3a5',weight:500});say(m,d.network===255?'Healthy':'Degraded',980,60,46,{color:d.network===255?fine:lost,align:'right'})
      say(m,d.heat+'°',44,226,190,{color:d.heat>64?lost:'#dfe6e2',weight:500})
      for(let i=0;i<3;i++){const y=128+i*70;say(m,'Worker '+(i+1),470,y+22,34,{color:'#8fa3a5',weight:500});rect(m,640,y,340,40,'#162125');rect(m,640,y,Math.min(340,34*d.load[i]),40,d.load[i]>d.limit[i]?lost:fine);rect(m,640+34*d.limit[i],y-5,3,50,'#dfe6e2')}
    }
    renderer.setTexture(10,m.canvas)
  }
  // A rising rack temperature should not repaint a printer or a hidden monitor.
  // Decoration 7 is the wall display sharing the little equipment panel.
  let lastCRT='',lastPanel=''
  return (d,force=false,typed='',hands=false)=>{
    if(force||d.station===0||d.station===5){
      const key=[d.station,d.stage,d.scenario,d.os,d.serial,d.variant,typed,d.device,d.keyHits,d.step,d.verified,hands,d.validated,d.config,d.probe,d.station===5&&blocker(d)?.[1]].join()
      if(force||key!==lastCRT){lastCRT=key;monitor(d,typed,hands)}
    }
    if(force||d.station===3||d.station===4||(d.decor&128)){
      const key=(d.station===4?[4,d.pages,d.ghost,d.jam,d.guide,d.ink,d.hatch,d.printTest]:[3,d.network,d.heat,d.load.join(),d.limit.join()]).join()
      if(force||key!==lastPanel){lastPanel=key;panel(d)}
    }
  }
}
