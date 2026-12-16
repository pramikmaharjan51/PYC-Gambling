// Root yaw follows heading. Keep hit reactions in the upper body, independent
// of elapsed game time. Older hosts can send a negative hurt timer.
import {clamp} from './match.js'
export function pose(body,u,gait,moving,options){
 const reaction=clamp(u.hurt||0,0,.38)*options.motion
 const {upper}=body.userData
 const duck=clamp((1.6-u.eye)/.58,0,1),flat=clamp((1-u.eye)/.45,0,1)
 body.position.set(u.x,u.y,u.z)
 body.rotation.set(0,-u.yaw,0,'YXZ')
 body.scale.y=1-duck*.26-flat*.27
 upper.rotation.x=-.034*moving+u.gunKick*.026-duck*.101+reaction*.134
 upper.rotation.z=(Math.cos(u.leg)*.015*moving+reaction*.075)*options.motion
 upper.rotation.y=.053*gait*moving
}
