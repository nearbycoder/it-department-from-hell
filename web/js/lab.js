// One editor model feeds the mouse, touch and real in-world tablet surfaces.
// Blood owns the measured values, staging buffer, capacity and acceptance criteria.
import {jobConsole} from '../content/consoles.mjs'
import {problems} from '../content/problems.mjs'
import {addresses,bit,money} from './cases.js'

const stamp=i=>String(8+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00')
export function lab(d){return jobConsole(problems[d.job].id)}
export function labHint(d){
  const {kind,labels}=lab(d)
  const r=d.readout
  switch(kind){
    case 'policy':return 'Choose '+labels.slice(0,3).join(' + ')+'.'
    case 'sequence':return labels.join(' → ')
    case 'leases':return 'Select every item marked “'+lab(d).states[1]+'”.'
    case 'records':return labels[r[0]]+' → '+labels[r[1]]
    case 'timeline':return 'Use '+stamp(r.slice(0,d.cutoff).lastIndexOf(1))+'. Later copies are partial or too recent.'
    case 'survey':{
      const risk=Array.from(r,(v,i)=>v+((r[i-1]||0)+(r[i+1]||0))/2)
      return 'Computed noise • '+risk.join(' / ')+'. Pick the smallest.'
    }
    case 'capacity':return 'Set the limit to '+Math.ceil(d.forecast/5)+', then the running count to '+Math.ceil(d.demand/5)+'.'
    case 'traffic':return 'Select the overloaded pool, then any pool with a spare slot. Repeat until all three fit.'
  }
  return ''
}
export function editor(d,{W,B,T,b,action,n}){
  const spec=lab(d),{kind,title,labels,order}=spec
  const names=addresses(d)
  const home=B(n('Console','terminal','terminal'),n('Ticket','ticket','ticket'))
  if(d.step!==1||kind==='none')return W('Change editor','tools',T('No change is waiting for a plan.','mono'),home)
  const body=[]
  const key=(label,i,detail='')=>b(label,'process '+i,bit(d.changes,i)?'active':'',bit(d.changes,i)?'check':'',detail)
  const grid=(items,size=2)=>{
    for(let j=0;j<items.length;j+=size)body.push(B(...items.slice(j,j+size)))
  }
  const r=d.readout
  if(kind==='policy'){
    grid(Array.from(d.layoutKeys,(v,i)=>key(labels[v],i)))
  }else if(kind==='leases'){
    grid(Array.from(r,(v,i)=>key(spec.items[i],i,spec.states[v])))
  }else if(kind==='records'){
    body.push(T('Docket   '+labels[r[0]]+'   /   '+labels[r[1]],'output'))
    grid(labels.map((text,i)=>key(text,i)),3)
  }else if(kind==='timeline'){
    body.push(T('Incident reported at '+stamp(d.cutoff)+'.','mono'))
    grid(Array.from(r,(ok,i)=>key(stamp(i),i,ok?'Intact':'Partial')),3)
  }else if(kind==='sequence'){
    const staged=Array.from(d.orderLog.slice(0,d.orderLen),i=>labels[d.layoutKeys[i]])
    body.push(T(staged.length?staged.join(' → '):'Build the sequence. Tap any step to rewind.','output'))
    grid(Array.from(d.layoutKeys.slice(0,5),(v,i)=>key(labels[v],i)))
  }else if(kind==='survey'){
    body.push({kind:'bars',title:'Radio noise',labels:['1','2','3','4','5','6'],data:Array.from(r),max:70})
    grid(Array.from(r,(_,i)=>key('CH '+(i+1),i)),3)
  }else if(kind==='capacity'){
    body.push(T('Now '+d.demand+'  /  Peak '+d.forecast+'  /  5 jobs per worker','output'))
    const count=(n,title,op,max)=>B(b('−','process '+op+' '+Math.max(1,n-1)),
      b(title+'  '+n,'','value'),b('+','process '+op+' '+Math.min(max,n+1)))
    body.push(count(d.cap,'Limit',9,12),count(d.replicas,'Running',8,d.cap),
      T('Live '+d.replicas*5+' jobs   /   Max '+d.cap*5+'   /   Bill '+money(d.cost)+' per cycle','mono'))
  }else if(kind==='traffic'){
    body.push({kind:'bars',title:'Live requests',labels:names,data:Array.from(d.traffic),limit:Array.from(d.headroom),max:9})
    body.push(T(d.fromPool?'From '+names[d.fromPool-1]+'   →   Pick a destination.':'Select a source and destination to move one job.','mono'))
    body.push(B(...names.map((name,i)=>b(name,'process '+i,
      d.fromPool===i+1?'active':d.traffic[i]>d.headroom[i]?'warn':''))))
  }
  const who=d.config===d.probe
  return W(title,'tools',T(order,'callout'),
    T(who?'Editing '+names[d.probe-1]+'  /  Trace matched.':'Trace points to '+names[d.probe-1]+'. Select the matching node.',who?'good':'warn'),
    B(...names.map((name,i)=>b(name,'config '+i,d.config===i+1?'active':''))),
    ...body,d.showHint&&T(labHint(d),'good'),
    B(action('Validate','process 7','check'),b('Reset','process 6','','restart'),b(d.showHint?'Hide hint':'Hint','hint','','bulb')),
    d.validated&&T('Plan accepted. Return to the console to apply the change.','good'),home)
}
