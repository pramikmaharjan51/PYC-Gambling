import {clamp,mix} from './match.js'
// The character root rotates about the vertical axis only. Shoulder reactions,
// crouching and crawling rotate around their own joints, never the feet.
export function pose(body,u,gait,moving,options){
 const reaction=clamp(u.hurt||0,0,.38)*options.motion
 const {upper}=body.userData
 const duck=clamp((1.6-u.eye)/.57,0,1),flat=u.slide?0:clamp((1-u.eye)/.46,0,1)
 body.position.set(u.x,u.y,u.z)
 body.rotation.set(0,-u.yaw,0,'YXZ')
 const pitch=u.slide?.29*Math.sin(Math.PI*u.slide/.72):mix(-.034*moving-.18*duck,-1.19,flat)+u.gunKick*.026+reaction*.134
 upper.rotation.x=pitch
 upper.rotation.z=(Math.cos(u.leg)*.015*moving+reaction*.075)*options.motion
 upper.rotation.y=.053*gait*moving
 const hip=.879-duck*.454-flat*.205
 if(upper.position){
  upper.position.y=hip-.879*Math.cos(pitch)
  upper.position.z=-.879*Math.sin(pitch)+flat*.37
 }
 return {hip,duck,flat}
}
// Two-link leg solve. The target foot stays on the floor through the supporting
// half of a stride. Airborne poses tuck the legs, then settle as the feet land.
export function stride(rig,u,moving,stance){
 const {legs,shins,feet}=rig,{hip,duck,flat}=stance
 for(let j=0;j<2;j++){
  const phase=u.leg+j*Math.PI
  const air=u.ground?0:clamp(Math.abs(u.vy)*.11,0,1)
  const sweep=Math.sin(phase)*moving, lift=Math.max(0,Math.cos(phase))*moving
  const z=.267*sweep*(1-.35*duck)+(j?.043:-.043)+.16*air*(j?-1:1)
  const y=Math.max(.11,hip-.1-.099*lift-.18*air)
  const length=clamp(Math.hypot(z,y),.13,.785)
  const thigh=Math.acos(clamp((length*length+.403**2-.383**2)/(.806*length),-1,1))-Math.atan2(z,y)
  const knee=Math.acos(clamp((.403**2+.383**2-length*length)/(2*.403*.383),-1,1))-Math.PI
  legs[j].rotation.x=mix(thigh,-1.27+.14*sweep,flat)
  legs[j].rotation.z=(j?1:-1)*(.115+.11*duck+.07*flat)
  shins[j].rotation.x=mix(knee,-.31-.38*lift,flat)
  feet[j].rotation.x=mix(-thigh-knee-.23*lift,.45,flat)
  if(u.slide){
   const k=Math.sin(Math.PI*u.slide/.72)
   legs[j].rotation.x=mix(legs[j].rotation.x,j?1.63:1.44,k)
   shins[j].rotation.x=mix(shins[j].rotation.x,j?-1.65:-.63,k)
   feet[j].rotation.x*=1-k
  }
  legs[j].position.y=hip
  legs[j].position.z=flat*.37
 }
}

