// Geometry and simulation smoke tests. A recording canvas supplies deterministic
// texture buffers. Browser testing separately checks the actual image and audio.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from './dist/lib/three.module.min.js'
import {Match,input} from './dist/match.js'
import {initView} from './dist/view.js'
import {materials} from './dist/operators.js'
import {soldier,expression} from './dist/characters.js'
import {pose,stride} from './dist/posture.js'
import {fall} from './dist/fall.js'
import {buildValley} from './dist/valley.js'
const nothing=()=>{}
const buffer=(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)})
const context=new Proxy({createImageData:buffer,getImageData:(x,y,w,h)=>buffer(w,h),createRadialGradient:()=>({addColorStop:nothing})},{get:(obj,k)=>obj[k]||nothing})
const canvas=()=>({style:{},width:0,height:0,after:nothing,remove:nothing,getContext:()=>context})
global.document={createElement:canvas,fonts:{load:nothing}}
global.innerWidth=840;global.innerHeight=510;global.devicePixelRatio=1
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture({width:96,height:48})
test('All nine character and outfit variants hold upright, bend, blink and fall without moving the live character',()=>{
 const mats=materials()
 for(let id=0;id<3;id++)for(let style=0;style<3;style++){
  const rig=soldier(true,mats,id,false,style)
  const m=new Match()
  const u=m.units[4]
  for(const eye of [1.6,1.03,.54,1.6]){
   u.eye=eye
   const stance=pose(rig,u,0,0,{motion:1})
   stride(rig.userData,u,0,stance)
   expression(rig,4.3,.2)
   rig.updateMatrixWorld(true)
   rig.traverse(x=>assert.ok(x.matrixWorld.elements.every(Number.isFinite)))
   assert.equal(rig.rotation.z,0)
   assert.equal(rig.rotation.x,0)
   const feet=rig.userData.feet[0].getWorldPosition(new T.Vector3())
   assert.ok(feet.y>=0&&feet.y<.49)
  }
  const original=rig.position.clone(),effect=fall(rig,rig.position)
  effect.animate(.23)
  assert.ok(rig.position.equals(original))
  assert.ok(effect.o!==rig)
 }
})
test('Glass breaks once on contact and resets on replay',()=>{
 new Match({map:3})
 const tex=()=>new T.Texture()
 const scene=new T.Scene()
 const v=buildValley(scene,{ground:tex(),bough:tex(),bark:tex(),grass:tex()},Math.random)
 const hit=()=>v.damage(-50-4.9+.21,1.8,-51-2.14)
 assert.ok(hit());assert.ok(!hit());v.reset();assert.ok(hit())
})
test('Two-minute match with animated effects, rain, changes to lighting and simulated bot combat',async()=>{
 const config={map:2,mode:1,minutes:2,quality:1,fov:72,hero:1,style:2,finish:1,shadows:2,weather:2,day:2,motion:1}
 let view,eliminations=0
 const m=new Match(config,(k,d)=>{if(k==='kill')eliminations++;view.event(k,d)})
 const u=input()
 view=await initView({after:nothing,getContext:()=>null},config)
 view.reset();view.resize()
 for(let i=0;i<7210&&!m.done;i++){
  m.tick(1/60,u)
  if(i%300===0)view.render(m)
 }
 view.render(m)
 assert.ok(m.done&&eliminations>0)
 assert.equal(eliminations,m.scores[0]+m.scores[1])
 view.dispose()
})
