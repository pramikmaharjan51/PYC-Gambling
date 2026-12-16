import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from './dist/lib/three.module.min.js'
import {pose} from './dist/posture.js'
import {Match,input} from './dist/match.js'
test('A hit never tilts the root, and the torso returns to rest for a full game at every heading',()=>{
 const body=new Group(),upper=body.userData.upper=new Group()
 const m=new Match({limit:Infinity}),p=m.units[5]
 for(const u of m.units)u.human=true
 p.protection=0;m.hurt(p,m.me,10)
 assert.ok(p.hurt>0)
 const controls=input()
 for(let i=0;i<18000;i++){
  p.yaw=i*.003
  m.tick(1/60,controls)
  pose(body,p,0,0,{motion:1})
  assert.equal(body.rotation.x,0)
  assert.equal(body.rotation.z,0)
  if(i>24){
   assert.equal(p.hurt,0)
   assert.equal(upper.rotation.z,0)
   assert.equal(upper.rotation.x,0)
  }
 }
 pose(body,{...p,hurt:-180},0,0,{motion:1})
 assert.equal(upper.rotation.z,0)
 assert.equal(upper.rotation.x,0)
})
