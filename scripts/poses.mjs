// Deterministic, slightly moving seated head with two views and both Touch-style grips.
import * as abi from '../vendor/blood-xr/host/abi.js'
export function headset(n,profile=abi.DEVICE_QUEST){
  const frame=new Float32Array(abi.IN_WORDS)
  frame[abi.IN_VIEW_COUNT]=2
  frame[abi.IN_DEVICE]=profile
  frame[abi.IN_MODE]=abi.MODE_VR
  frame[abi.IN_REFRESH_HZ]=90
  const x=.058*Math.sin(n*.023),y=1.36+.029*Math.sin(n*.041),z=.025*Math.cos(n*.033)
  frame.set([x,y,z,0,0,0,1],abi.IN_HEAD)
  for(let i=0;i<2;i++){
    const side=i===1?1:-1
    const v=abi.IN_VIEWS+i*abi.VIEW_STRIDE
    frame.set([1,0,0,0,0,1,0,0,0,0,1,0,-x-side*.032,-y,-z,1],v)
    frame.set([.86,0,0,0,0,.9,0,0,-side*.052,0,-1.002,-1,0,0,-.06006,0],v+16)
    const h=abi.IN_HANDS+i*abi.HAND_STRIDE
    frame[h+abi.HAND_KIND]=abi.HAND_CONTROLLER
    frame[h+abi.HAND_TRACKED]=abi.TRACKED_GRIP|abi.TRACKED_AIM
    const grip=[x+side*.204,1.117+.038*Math.sin(n*.12+side),z-.247,-.13954,0,0,.990216]
    frame.set(grip,h+abi.HAND_GRIP)
    frame.set(grip,h+abi.HAND_AIM)
  }
  return frame
}
