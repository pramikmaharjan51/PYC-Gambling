import * as T from './lib/three.module.min.js'
import {clamp,obstruction} from './match.js'
// Share mesh buffers with the living model and keep an independent pose for
// the brief fall. This visual never receives input or blocks a new spawn.
export function fall(rig,pos){
 const joints=new Map()
 function copy(o){
  const node=o.isMesh?new T.Mesh(o.geometry,o.material):new T.Group()
  node.position.copy(o.position);node.quaternion.copy(o.quaternion);node.scale.copy(o.scale)
  joints.set(o,node)
  for(const child of o.children)if(child.isGroup||child.isMesh)node.add(copy(child))
  return node
 }
 const body=copy(rig),root=new T.Group()
 root.add(body)
 const {upper,arms,shins}=rig.userData
 const trunk=joints.get(upper),neck=joints.get(rig.userData.head)
 const yaw=rig.rotation.y
 const side=[1,-1].find(s=>obstruction(pos.x,pos.y+.26,pos.z,s*Math.sin(yaw),0,s*Math.cos(yaw),1.85)>1.72)||0
 root.position.copy(pos);root.rotation.y=yaw
 body.rotation.set(0,0,0)
 const crouched=trunk.position.y<-.15
 return {o:root,t:.95,animate(t){
   const elapsed=.95-t,f=clamp(elapsed/.49,0,1)
   const bend=Math.sin(f*1.5),sink=clamp((elapsed-.63)/.32,0,1)
   const angle=side*(1.47*f*f+.11*bend)
   body.rotation.x=angle
   body.position.y=.21*bend-sink*.58
   if(!side||crouched)body.scale.y=1-.76*bend
   neck.rotation.x=.33*bend
   arms.forEach((a,j)=>{joints.get(a).rotation.z=(j?1:-1)*bend*.4})
   shins.forEach(a=>{joints.get(a).rotation.x=-.27-.45*bend})
 }}
}
