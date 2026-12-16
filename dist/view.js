import {raster} from './raster.js'
import * as T from './lib/three.module.min.js'
import {buildArena} from './arena.js'
import {materials,prop,soldier,pickup} from './operators.js'
import {glow,V} from './model.js'
import {arms,clamp,mix,clear,arenas} from './match.js'

const streakGeo=new T.BoxGeometry(1,1,1),dot=V(),zAxis=V(0,0,1)
export async function initView(canvas,opt){
 const attributes={antialias:true,powerPreference:'high-performance',alpha:false}
 const context=canvas.getContext('webgl2',attributes)
 const renderer=context?new T.WebGLRenderer({canvas,context,...attributes}):null
 let software=null,low=false
 if(renderer){
   renderer.autoClear=false
   renderer.shadowMap.type=T.PCFShadowMap
 }
 function softMode(on){
   low=on||!renderer
   if(low&&!software)software=raster(canvas)
   if(software)software.layer.hidden=!low
 }
 softMode(!renderer)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,1,.045,180)
 const first=new T.Scene(),eye=new T.PerspectiveCamera(58,1,.025,4)
 const [texture]=await Promise.all([new T.TextureLoader().loadAsync('assets/'+arenas[opt.map].sky+'.webp'),document.fonts.load('30px Oswald'),document.fonts.load('16px Mono')])
 const arena=buildArena(scene,texture,opt)
 for(const child of scene.children)child.userData.fixed=true
 const mats=materials(),lamp=new T.DirectionalLight(0xffe4c2,2.9),rim=new T.DirectionalLight(0x94cfff,1.5)
 lamp.position.set(-3,4,-5);rim.position.set(-4,1,3)
 first.add(new T.HemisphereLight(0xcde5ff,0x7489a0,1.65),lamp,rim)
 const props=arms.map((_,i)=>prop(i,mats))
 first.add(...props)
 const flare=glow()
 const flashMat=new T.SpriteMaterial({map:flare,color:0xffac43,blending:T.AdditiveBlending,depthWrite:false,transparent:true})
 const fire=new T.Sprite(flashMat)
 const spark=new T.PointLight(0xffaf4f,0,.95)
 first.add(fire,spark)
 const shade=new T.MeshBasicMaterial({map:flare,color:0x0a1526,transparent:true,opacity:.93,depthWrite:false})
 const squads=[]
 for(let i=1;i<8;i++){
  const body=soldier(i>3,mats)
  const sh=new T.Mesh(new T.PlaneGeometry(1.48,1.46),shade)
  sh.rotation.x=-Math.PI/2
  const light=new T.Sprite(flashMat);light.scale.setScalar(.6)
  body.userData.upper.add(light)
  scene.add(body,sh);squads.push({body,sh,light})
 }
 const store=[[],[]],pickups=new Map()
 function itemPrefab(item){
  if(store[item.kind][item.id])return store[item.kind][item.id]
  const group=new T.Group(),object=pickup(item.kind,item.id,mats.suit)
  const glowMat=new T.MeshBasicMaterial({color:item.kind?0x72efdc:0xffb435,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide})
  const ring=new T.Mesh(new T.RingGeometry(.37,.415,24),glowMat)
  ring.rotation.x=-Math.PI/2;ring.position.y=.027
  const wash=new T.Mesh(new T.PlaneGeometry(1.92,1.92),new T.MeshBasicMaterial({map:flare,color:glowMat.color,transparent:true,opacity:.38,depthWrite:false}))
  wash.rotation.x=-Math.PI/2;wash.position.y=.023
  group.add(object,ring,wash)
  store[item.kind][item.id]=group
  return group
 }
 const effects=[],bright=new T.MeshBasicMaterial({color:0xffd17b}),pink=new T.MeshBasicMaterial({color:0xff6244}),frost=new T.MeshBasicMaterial({color:0x97cee4})
 const traceMat=new T.MeshBasicMaterial({color:0xffd687,transparent:true,opacity:.69,depthWrite:false})
 const shotMat=new T.MeshBasicMaterial({color:0xff8660,transparent:true,opacity:.8,depthWrite:false})
 const hits=[],impactMaterial=new T.SpriteMaterial({color:0x192027,map:flare,transparent:true,opacity:.95,depthWrite:false})
 let shake=0,land=0,lastTime=0,roll=0,lastYaw=0
 let scale=1,lastQuality=opt.quality
 function adapt(fps){
   if(low){software.adapt(fps);return}
   if(opt.quality===2)return
   let next=scale
   if(fps<13){softMode(true);return}
   else if(fps<34)next=Math.max(.44,scale*.82)
   else if(fps>56)next=Math.min(1,scale+.08)
   if(Math.abs(next-scale)>.02){scale=next;resize()}
 }
 function resize(){
   let w=innerWidth,h=innerHeight
   if(opt.quality!==lastQuality){scale=1;lastQuality=opt.quality;softMode(false)}
   software?.resize()
   let budget=[480000,1640000,2900000][opt.quality]
   const scaled=scale*Math.min(devicePixelRatio,Math.sqrt(budget/(w*h)))
   renderer?.setPixelRatio(Math.max(scaled,Math.min(1,300/h)))
   renderer?.setSize(w,h,false)
   camera.aspect=eye.aspect=w/h
   eye.fov=w<h?Math.min(100,58*Math.pow(h/w,.49)):58
   camera.updateProjectionMatrix();eye.updateProjectionMatrix()
   if(renderer)renderer.shadowMap.enabled=opt.quality!==0&&scale>=.7
   arena.sun.shadow.needsUpdate=true
 }
 resize()
 function burst(pos,n,mat,velocity=2.5,scale=.028){
  for(let k=0;k<n&&effects.length<100;k++){
    let o=new T.Mesh(streakGeo,mat)
    o.position.copy(pos);o.scale.setScalar((.6+Math.random())*scale)
    let v=V(Math.random()-.5,Math.random()*.83,Math.random()-.5).multiplyScalar(velocity)
    scene.add(o);effects.push({o,v,t:.16+Math.random()*.29})
  }
 }
 function event(kind,d){
  if(kind==='land')land=.077
  if(kind==='damage')shake=.032
  if(kind==='respawn'){shake=land=roll=0}
  if(kind==='kill'){
    const {x,y,z}=d.pos
    burst(V(x,y+.91,z),18,d.id<4?frost:pink,3.25,.082)
  }
  if(kind==='trace'){
   const p=d.p,end=V(d.x,d.y,d.z),start=V()
   if(p.id){start.set(.143,1.44,-.846).applyAxisAngle(V(0,1,0),-p.yaw).add(V(p.x,p.y,p.z))}
   else start.set((1-p.ads)*.125,-.12-.103*(1-p.ads),-.65).applyQuaternion(camera.quaternion).add(camera.position)
   const dir=end.clone().sub(start),length=dir.length()
   if(length>1.5){
    const o=new T.Mesh(streakGeo,p.team?shotMat:traceMat)
    const fraction=p.id?.53:.6
    o.position.copy(start).lerp(end,fraction);o.scale.set(.012,.012,length*(p.id?.85:.59))
    o.quaternion.setFromUnitVectors(zAxis,dir.normalize())
    scene.add(o);effects.push({o,t:.048})
   }
   if(d.near<60){
    const pos=end.clone().lerp(start,.003)
    if(!p.id||Math.random()<.34)burst(pos,d.hit?4:3,d.hit?pink:bright,2.1)
    if(!p.id&&!d.hit){
     const mark=new T.Sprite(impactMaterial);mark.position.copy(pos);mark.scale.setScalar(.164)
     scene.add(mark);hits.push(mark)
     if(hits.length>38)scene.remove(hits.shift())
    }
   }
  }
 }
 function reset(){
  for(const e of effects)scene.remove(e.o)
  for(const e of hits)scene.remove(e)
  hits.length=effects.length=0;lastTime=shake=land=lastYaw=roll=0
 }
 function project(x,y,z){
  dot.set(x,y,z).project(camera)
  if(dot.z>1||dot.z<0||Math.abs(dot.x)>1.15||Math.abs(dot.y)>1.15)return null
  return {x:(dot.x+1)*innerWidth*.5,y:(1-dot.y)*innerHeight*.5}
 }
 function render(m){
  const p=m.me,t=m.time,a=p.ads,dt=clamp(t-lastTime,0,.1),w=arms[m.gun.id]
  lastTime=t
  const speed=Math.min(1,Math.hypot(p.vx,p.vz)/5)*(p.ground?1:.1)
  const bob=speed*opt.motion,step=Math.sin(p.leg),lift=Math.sin(p.leg*2)
  const recoil=p.gunKick*(.64+.36*opt.motion)
  const yawD=clamp(Math.sin(p.yaw-lastYaw),-.085,.085)
  lastYaw=p.yaw
  land*=Math.exp(-dt*11);shake*=Math.exp(-dt*10)
  roll=mix(roll,-yawD*.18,(1-Math.exp(-dt*9)))
  camera.position.set(p.x,p.y+p.eye+opt.motion*((.017*(1-a)*lift*bob)-land),p.z)
  camera.rotation.set(p.pitch+p.recoil+opt.motion*shake*.3,-p.yaw,opt.motion*(roll*.51+shake),'YXZ')
  camera.fov=2*Math.atan(Math.tan((opt.fov+p.run*5)*Math.PI/360)/mix(1,w.zoom,a))*180/Math.PI
  camera.updateProjectionMatrix()
  arena.update(dt,camera)
  for(let i=0;i<7;i++){
    const u=m.units[i+1],{body,sh,light}=squads[i]
    const visible=(!low&&scale>=.7)||clear(p,u,p.eye,1.86)||clear(p,u,p.eye,.46)||Math.hypot(p.x-u.x,p.z-u.z)<4
    body.visible=sh.visible=visible
    if(!visible)continue
    const moving=Math.min(1,Math.hypot(u.vx,u.vz)/3.5),gait=Math.sin(u.leg)
    body.position.set(u.x,u.y,u.z);body.rotation.y=-u.yaw
    let {upper,legs,shins}=body.userData
    upper.position.y=.031*Math.sin(u.leg*2)*moving+.004*Math.sin(2*t+i)
    upper.rotation.x=-.026*moving+u.gunKick*.035
    upper.rotation.z=Math.cos(u.leg)*.044*moving+.03
    for(let j=0;j<2;j++){
      const phase=j?gait:-gait
      legs[j].rotation.x=.16+phase*.62*moving
      shins[j].rotation.x=-.16-.65*Math.max(0,phase)*moving
    }
    sh.position.set(u.x,.012,u.z);light.position.set(.143,1.44,-.855);light.visible=u.flash>0
  }
  for(const [item,model] of pickups)if(!m.items.includes(item)){scene.remove(model);pickups.delete(item)}
  for(const item of m.items){
   if(!pickups.has(item)){
    let group=itemPrefab(item).clone()
    group.position.set(item.x,0,item.z)
    group.scale.setScalar(item.drop?.73:1)
    scene.add(group);pickups.set(item,group)
   }
   let g=pickups.get(item)
   g.visible=item.wait<=0&&((!low&&scale>=.7)||clear(p,item,p.eye,.97))
   g.children[0].position.y=.62+.071*Math.sin(2.7*t+item.z)
   g.children[0].rotation.y=t*1.32+item.x
  }
  for(let i=effects.length-1;i>=0;i--){
   const e=effects[i]
   if((e.t-=dt)<0){scene.remove(e.o);effects.splice(i,1);continue}
   if(e.v){
    e.v.y-=9.81*dt;e.o.position.addScaledVector(e.v,dt)
    if(e.o.position.y<.02){e.v.y*=-.4;e.o.position.y=.02}
    e.o.rotation.x+=dt*9;e.o.rotation.z+=dt*6
   }
  }
  const gun=props[m.gun.id]
  const scoped=m.gun.id===2&&a>.72
  for(let g of props)g.visible=g===gun&&!scoped
  const swap=Math.sin(Math.PI*p.swap/.32),reload=p.reload?Math.sin(Math.PI*p.reload/w.reload):0
  const blend=1-a,sway=blend*bob
  const x=blend*(.194+step*.012*bob+roll*.9*opt.motion)+reload*.036
  const y=mix(-.199, -gun.userData.aimY,a)+lift*.008*sway+Math.sin(t*1.83)*.003*blend-.1*reload-.25*swap-recoil*.004-land*.46*opt.motion
  const z=-.485+recoil*.063-p.run*.05+blend*step*.012*bob
  gun.position.set(x,y,z)
  gun.rotation.set(.022*blend+recoil*.052-reload*.37-p.run*.24-swap*.52,.143*blend+p.run*.31+swap*.25-reload*.27,-.055*blend+.79*reload+p.run*.19+roll+step*sway*.022)
  gun.userData.arm.position.y=-.186*reload
  gun.userData.arm.position.z=reload*.196
  gun.userData.arm.rotation.z=reload*-.22
  fire.visible=!scoped&&p.flash>.014;spark.intensity=fire.visible?.49:0
  fire.position.set(0,.01,gun.userData.tip).applyQuaternion(gun.quaternion).add(gun.position)
  fire.scale.setScalar(.39-.21*a);spark.position.copy(fire.position)
  if(low){software.draw(scene,camera,first,eye);return}
  renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(first,eye)
 }
 function dispose(){
   const resources=new Set()
   for(const root of [scene,first])root.traverse(o=>{
     if(o.geometry)resources.add(o.geometry)
     if(o.material){
      resources.add(o.material)
      if(o.material.map)resources.add(o.material.map)
     }
   })
   for(const resource of resources)resource.dispose()
   arena.sun.shadow.dispose()
   software?.layer.remove()
   renderer?.dispose()
 }
 return {resize,event,project,render,reset,adapt,dispose,map:opt.map,get software(){return low}}
}
