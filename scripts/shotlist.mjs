// Thirty frames a second. `eye` is where the camera goes: [eye XYZ, target XYZ] in metres, from and to.
// `play` is what the hands do. It runs in the page, see reel.mjs.
export const films=({sim,d,r,pause,put,story,who,trouble,patch,bench,swat,douse,thump,home})=>{
  const desk=[0,1.27,.10,0,1.04,-.62],near=[.02,1.24,.02,.02,1.02,-.62]
  const start=(type,person,seed=623)=>()=>sim.start(0,seed,story(type,person))
  const fit=(...ids)=>async()=>{await pause(60);for(const i of ids)await put(i>3&&i!==5?0:1,50+i,60+i)}
  const part=(name,words,parts,before,eye,frames)=>({name,words,frames,set:()=>{bench(...before);if(parts[0]===6)sim.send('paste')},eye,play:fit(...parts)})
  const over=[[.02,1.30,-.06,-.02,1.05,-.60],[-.03,1.25,-.12,-.06,1.06,-.58]]
  const lowered=[[-.64,.50,.36],[.64,.50,.36]]
  return {
    gallery:[
      {name:'shift',frames:50,set:start('mouse',who('Wendy')),lead:245,hands:lowered,
        eye:[[.055,1.56,.81,-.065,1.065,-.98]]},
      {name:'handset',frames:120,set:start('mouse',who('Pam')),lead:190,hands:[lowered[0],[.36,1.03,-.15]],
        eye:[[.06,1.38,.20,.42,.88,-.54],[.01,1.33,.25,.078,1.065,-.66]],
        play:async()=>{
          if(!await r.grab(1,315))throw Error('Missed the handset')
          const [x,y,z]=sim.x.input.slice(8,11)
          if(!await r.carry(1,[x+.13,y-.05,z-.05],{done:()=>d.onCall===1,pause:60}))throw Error('No answer')
          await r.carry(1,[.295,1.305,-.16],{pause:100,speed:.015})
        }},
      {name:'patch',frames:105,set:()=>{sim.start(0,623,story('cable',who('June')));sim.send('trace')},hands:[home[0],lowered[1]],
        eye:[[-.06,1.28,.17,-.09,.94,-.60],[.08,1.20,.13,-.10,.914,-.52]],
        play:async()=>{
          if(!await r.grab(0,140))throw Error('Missed the red lead')
          const [x,y,z]=r.target(89+d.route[0])
          await r.carry(0,[x-.105,y+.05,z+.20],{pause:40,speed:.012})
        }},
      {name:'overtime',frames:96,lead:150,calm:false,tilt:.12,eye:[[-.145,1.445,-.025,-.353,1.18,-.84]],
        set:()=>{
          // Let the Friday release spread to the hot aisle while Gary waits for a duplex repair.
          sim.send('setting',0,0)
          sim.start(2,338,story('duplex',who('Gary')))
          for(let k=0;k<35;k++)sim.frame(1)
          sim.send('contain',3,1)
        },
        play:async()=>{await pause(80);if(!await r.grab(0,361))throw Error('Missed the extinguisher');await douse(5200)}}
    ],
    launch:[
      {name:'floor',frames:112,from:14,words:['1,402 EMPLOYEES.','ONE I.T. DEPARTMENT.'],gap:40,set:start('mouse',who('Karen')),lead:260,
        eye:[[1.25,1.60,1.05,-.30,1.16,-1.1],[.30,1.44,.42,-.62,1.24,-1.30]]},
      {name:'call',frames:128,words:'ANSWER THE PHONE.',set:start('mouse',who('Karen')),lead:200,eye:[[.18,1.30,.0,.42,.92,-.52],[.10,1.32,.02,-.50,1.24,-1.25]],
        play:async()=>{
          await pause(150)
          const i=r.target(315)[0]<0?0:1
          await r.grab(i,315)
          const h=Array.from(sim.x.input.slice(8,11))
          await r.carry(i,[h[0]+(i?.13:-.13),h[1]-.05,h[2]-.05],{done:()=>d.onCall===1,pause:60})
        }},
      {name:'plug',frames:84,words:'PLUG IT IN.',set:()=>sim.start(0,623,story('mouse',who('Gary'))),eye:[[.10,1.30,-.02,.06,.88,-.44],[.06,1.20,-.10,.04,.90,-.48]],
        play:async()=>{await pause(120);await put(1,182,2)}},
      {name:'build',frames:112,words:'REBUILD IT.',set:()=>bench(0,1),eye:over,play:fit(2,3)},
      {name:'thump',frames:80,words:'PERCUSSIVE MAINTENANCE.',set:start('ram',who('Hank')),eye:[[-.10,1.40,.22,.02,1.10,-.62],[-.08,1.36,.16,.02,1.10,-.62]],
        play:async()=>{await pause(420);await thump(2)}},
      {name:'fire',frames:158,words:'PUT IT OUT.',calm:false,set:()=>{sim.start(0,623,story('mouse',who('Wendy')));trouble('heatwave',5)},lead:150,tilt:.12,
        eye:[[.16,1.42,.34,-.10,1.06,-.70],[.06,1.36,.20,-.04,1.12,-.70]],
        play:async()=>{await pause(80);await r.grab(0,361);await douse(5200)}},
      {name:'swarm',frames:132,words:'SOMEBODY HIT “REPLY ALL.”',calm:false,set:()=>{sim.start(0,623,story('mouse',who('Pam')));trouble('reply',30)},lead:150,
        eye:[[0,1.32,.18,0,1.20,-.70],[0,1.30,.12,0,1.20,-.70]],play:async()=>swat(4600)},
      {name:'dark',frames:66,calm:false,set:()=>{sim.start(0,623,story('mouse',who('Chip')));trouble('out',12)},lead:150,
        eye:[[.35,1.42,.50,-.10,1.18,-.90],[.15,1.36,.34,-.15,1.20,-.95]]},
      {name:'title',frames:128,card:true,dark:.60,to:14,calm:false,set:()=>{sim.start(0,623,story('mouse',who('Chip')));trouble('heatwave',25)},lead:150,
        eye:[[.0,1.34,.36,.0,1.24,-.70],[0,1.30,.22,0,1.24,-.70]]}
    ],
    // The wallpaper of the help desk. The title goes on its left.
    cover:[
      {name:'cover',frames:40,calm:false,set:()=>{sim.start(0,623,story('mouse',who('Wendy')));trouble('heatwave',30,'out')},lead:150,hands:[[-.9,.4,.6],[.9,.4,.6]],
        eye:[[-.26,1.34,.24,-.36,1.19,-.70],[-.26,1.34,.22,-.36,1.19,-.70]]}
    ],
    bench:[
      {name:'late',frames:96,from:16,words:['AFTER HOURS.','NO TICKETS. JUST PARTS.'],gap:34,set:()=>bench(),eye:[[.55,1.45,.42,-.05,1.02,-.60],[.12,1.32,.06,-.02,1.03,-.58]]},
      part('board','MAINBOARD',[0],[],over,84),
      part('silicon','PROCESSOR, MEMORY',[1,2],[0],over,128),
      part('video','GRAPHICS',[3],[0,1,2],over,80),
      part('supply','POWER, STORAGE',[4,5],[0,1,2,3],over,132),
      part('cooler','COOLING',[6],[0,1,2,3,4,5],over,96),
      {name:'leads',frames:138,words:'LEADS',set:()=>{bench(0,1,2,3,4,5,6);sim.send('wire',0);sim.send('wire',1)},eye:over,play:async()=>{await pause(60);for(let i=2;i<4;i++)await put(r.target(170+i)[0]<0?0:1,170+i,70+i)}},
      {name:'boot',frames:120,to:16,words:'IT BOOTS.',set:()=>{bench(0,1,2,3,4,5,6);for(let i=0;i<4;i++)sim.send('wire',i)},eye:[over[1],[.02,1.33,.10,-.02,1.08,-.60]],
        play:async()=>{await pause(200);await r.poke(1,41,()=>d.pcOn===1)}}
    ]
  }
}
// The score starts when the phone is picked up, and ends on the title.
export const music={launch:{file:'assets/audio/overtime.mp3',at:7.3,level:.8}}
export const loudness={launch:2.1,bench:2.8}
/** Pictures for the site, without words: shot, how far into it, and a name. */
export const stills={
  gallery:[['shift',.42,'shift'],['handset',.82,'handset'],['patch',.69,'patch'],['overtime',.57,'overtime']],
  launch:[['floor',.80,'office'],['call',.62,'call'],['build',.52,'build'],['fire',.36,'fire'],['swarm',.13,'swarm'],['dark',.6,'dark']],
  bench:[['boot',.9,'boot']],
  cover:[['cover',.7,'cover']]
}
export const posters={launch:['fire',.36],bench:['silicon',.55]}
