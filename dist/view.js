import {fall} from './fall.js'
import {pose,stride} from './posture.js'
import {atmosphere} from './atmosphere.js'
import {raster} from './raster.js'
import * as T from './lib/three.module.min.js'
import {buildArena} from './arena.js'
import {soldier,expression} from './characters.js'
import {materials,prop,pickup} from './operators.js'
import {glow,V,paint} from './model.js'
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
   if(low&&!software)software=raster(canvas,false,opt)
   if(software)software.layer.hidden=!low
 }
 softMode(!renderer)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,1,.045,180)
 const first=new T.Scene(),eye=new T.PerspectiveCamera(58,1,.025,4)
 const load=name=>new T.TextureLoader().loadAsync('assets/'+name+'.webp')
 const [texture,surfaces,needles]=await Promise.all([load(arenas[opt.map].sky),load('surfaces'),load('needles'),document.fonts.load('30px Oswald'),document.fonts.load('16px Mono')])
 const tile=(source,x,y,w,h,repeat=true)=>{
  const img=source.image
  let map=paint(Math.round(img.width*w),Math.round(img.height*h),(ctx,dw,dh)=>{
   ctx.drawImage(img,img.width*x,img.height*y,w*img.width,h*img.height,0,0,dw,dh)
  },repeat)
  map.anisotropy=4
  if(repeat)map.wrapS=map.wrapT=T.MirroredRepeatWrapping
  return map
 }
 const sheets={
  bark:tile(surfaces,.008,.51,.484,.48),rock:tile(surfaces,.508,.008,.486,.484),
  ground:tile(surfaces,.008,.008,.484,.484),camo:tile(surfaces,.51,.51,.48,.48),
  bough:tile(needles,0,0,1,.58,false),grass:tile(needles,0,.586,1,.414,false)
 }
 const arena=buildArena(scene,texture,opt,sheets)
 const weather=atmosphere(scene,arena,opt)
 for(const child of scene.children)child.userData.fixed=true
 const mats=materials(sheets),lamp=new T.DirectionalLight(0xffe4c2,2.9),rim=new T.DirectionalLight(0x94cfff,1.5)
 lamp.position.set(-3,4,-5);rim.position.set(-4,1,3)
 first.add(new T.HemisphereLight(0xcde5ff,0x7489a0,1.65),lamp,rim)
 const reflection=texture.clone()
 reflection.mapping=T.EquirectangularReflectionMapping;reflection.needsUpdate=true
 for(const obj of scene.children)if(obj.userData.reflect){obj.material.envMap=reflection;obj.material.envMapIntensity=1.04}
 const steel=new T.MeshStandardMaterial({map:mats.view.map,vertexColors:true,metalness:.48,roughness:.57,envMap:reflection,envMapIntensity:.63})
 const props=arms.map((_,i)=>prop(i,mats,opt.hero,opt.style,opt.finish))
 first.add(...props)
 const flare=glow()
 const flashMat=new T.SpriteMaterial({map:flare,color:0xffac43,blending:T.AdditiveBlending,depthWrite:false,transparent:true})
 const fire=new T.Sprite(flashMat)
 const spark=new T.PointLight(0xffaf4f,0,.95)
 first.add(fire,spark)
 const shade=new T.MeshBasicMaterial({map:flare,color:0x0a1526,transparent:true,opacity:.93,depthWrite:false})
 const avatar=soldier(0,mats,opt.hero,true,opt.style)
 avatar.visible=false;scene.add(avatar)
 function gesture(body,p,local=false){
  const {arms,upper,tool}=body.userData
  tool.visible=!p.emote
  for(const arm of arms)arm.rotation.z=0
  if(!p.emote)return
  const phase=2.4-p.emote,k=Math.min(1,phase*5,p.emote*5),wave=Math.sin(phase*10)
  for(let j=0;j<2;j++){
   const arm=arms[j],sign=j?1:-1
   const lift=p.gesture===3?2.36+wave*.44*sign:j===0?(p.gesture===1?2.85:2.47):.1
   arm.rotation.x=k*(lift-(local?0:1.13))
   arm.rotation.z=k*sign*(p.gesture===3?.48:j===0?(p.gesture===1?.27+.32*wave:-.34):.09)
  }
  if(p.gesture===3){
   upper.rotation.y+=.47*k*wave;upper.rotation.z+=.16*k*wave
   upper.position.y+=.067*k*Math.abs(wave)
  }
 }
 const squads=[]
 for(let i=1;i<8;i++){
  const body=soldier(i>3,mats,(i+1)%3)
  const sh=new T.Mesh(new T.PlaneGeometry(1.48,1.46),shade)
  sh.rotation.x=-Math.PI/2;sh.userData.contact=true
  const light=new T.Sprite(flashMat);light.scale.setScalar(.6)
  body.userData.upper.add(light)
  scene.add(body,sh);squads.push({body,sh,light})
 }
 const beacon=new T.Mesh(new T.RingGeometry(.94,1,60),new T.MeshBasicMaterial({color:0xffbc3c,side:T.DoubleSide,transparent:true,opacity:.91,depthWrite:false}))
 beacon.rotation.x=-Math.PI/2;beacon.visible=false;scene.add(beacon)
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
   if(opt.quality>=2)return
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
   let budget=[460000,1440000,2580000,4200000][opt.quality]
   const scaled=scale*Math.min(devicePixelRatio,Math.sqrt(budget/(w*h)))
   renderer?.setPixelRatio(Math.max(scaled,Math.min(1,300/h)))
   renderer?.setSize(w,h,false)
   camera.aspect=eye.aspect=w/h
   eye.fov=w<h?Math.min(100,58*Math.pow(h/w,.49)):58
   camera.updateProjectionMatrix();eye.updateProjectionMatrix()
   weather.quality(renderer)
   for(const g of props)g.children[0].material=opt.quality>1?steel:mats.view
   if(renderer)renderer.toneMapping=opt.quality>1?T.ACESFilmicToneMapping:T.NoToneMapping
   if(renderer)renderer.toneMappingExposure=1.12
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
  if(kind==='shot'&&!d.id&&opt.quality>0){
    const start=V(.17,-.14,-.41).applyQuaternion(camera.quaternion).add(camera.position)
    const casing=new T.Mesh(streakGeo,bright)
    casing.scale.set(.013,.026,.012);casing.position.copy(start)
    scene.add(casing);effects.push({o:casing,t:.8,v:V(1.4+Math.random(),1.2,.35).applyQuaternion(camera.quaternion)})
  }
  if(kind==='kill'){
    const {x,y,z}=d.pos
    const prior=squads[d.id-1]?.body
    if(prior?.visible&&opt.quality!==0&&effects.length<90){
     const motion=fall(prior,V(x,y,z))
     scene.add(motion.o);effects.push(motion)
    }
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
   if(!d.hit&&arena.damage?.(d.x,d.y,d.z)){
    burst(end,16,frost,3.6,.048);d.shatter=true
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
  arena.reset?.()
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
  const bank=Math.sin(Math.PI*p.slide/.72),bob=speed*opt.motion*(1-bank),step=Math.sin(p.leg),lift=Math.sin(p.leg*2)
  const recoil=p.gunKick*(.64+.36*opt.motion)
  const yawD=clamp(Math.sin(p.yaw-lastYaw),-.085,.085)
  lastYaw=p.yaw
  land*=Math.exp(-dt*11);shake*=Math.exp(-dt*10)
  roll=mix(roll,-yawD*.18,(1-Math.exp(-dt*9)))
  camera.position.set(p.x,p.y+p.eye+opt.motion*((.017*(1-a)*lift*bob)-land),p.z)
  camera.rotation.set(p.pitch+p.recoil+opt.motion*shake*.3,-p.yaw,opt.motion*(roll*.51+shake-bank*.055),'YXZ')
  camera.fov=2*Math.atan(Math.tan((opt.fov+p.run*5+bank*opt.motion*4)*Math.PI/360)/mix(1,w.zoom,a))*180/Math.PI
  const intro=m.story?.intro||0
  avatar.visible=!!p.emote&&!intro
  first.visible=!intro&&!avatar.visible
  if(avatar.visible){
   const stance=pose(avatar,p,0,0,opt)
   stride(avatar.userData,p,0,stance);gesture(avatar,p,true)
   let eye
   for(const offset of [0,1.57,-1.57,3.14]){
    const a=p.yaw+offset
    eye={x:p.x+2.32*Math.sin(a),z:p.z-2.32*Math.cos(a),y:p.y}
    if(clear(p,eye,1.1,1.3,.13))break
   }
   camera.position.set(eye.x,p.y+1.3,eye.z)
   camera.lookAt(p.x,p.y+.96,p.z);camera.fov=59
  }
  if(intro){
   const q=m.story.target
   const k=intro/2.7
   camera.position.set(q.x+8+14*k,10+9*k,q.z+11+3*k)
   camera.lookAt(q.x,0,q.z)
  }
  const goal=m.story?.target||m.zone
  beacon.visible=!!goal&&!m.story?.won
  if(beacon.visible){
   beacon.position.set(goal.x,(goal.y||0)+.077,goal.z);beacon.scale.setScalar(goal.r||1.98)
   beacon.material.color.setHex([0xffbc3c,0x43cfff,0xff6148,0xffffff][goal.owner||0])
  }
  camera.updateProjectionMatrix()
  arena.update(dt,camera)
  weather.update(t,dt,camera,low)
  for(let i=0;i<7;i++){
    const u=m.units[i+1],slot=squads[i]
    if(u.inactive){slot.body.visible=slot.sh.visible=false;continue}
    if(slot.body.userData.id!==u.hero||slot.body.userData.style!==u.style){
      scene.remove(slot.body)
      slot.body.traverse(o=>o.geometry?.dispose())
      slot.body=soldier(u.team,mats,u.hero,false,u.style);slot.body.userData.upper.add(slot.light);scene.add(slot.body)
    }
    const {body,sh,light}=slot
    const range=Math.hypot(p.x-u.x,p.z-u.z)
    const visible=range<4||intro>0||((range<20&&!low&&scale>=.7)||clear(p,u,p.eye,u.eye+.12)||clear(p,u,p.eye,.46))
    body.visible=sh.visible=visible
    const cast=opt.shadows===2&&!low
    if(body.userData.casts!==cast){
     body.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=cast})
     body.userData.casts=cast
    }
    if(!visible)continue
    if(range>38&&slot.updated<=t&&t-slot.updated<.055)continue
    slot.updated=t
    const moving=Math.min(1,(u.speed??Math.hypot(u.vx,u.vz))/3.5),gait=Math.sin(u.leg)
    const stance=pose(body,u,gait,moving,opt)
    stride(body.userData,u,moving,stance)
    expression(body,t+i,u.hurt)
    let {upper,arms:loadArms,head,tool}=body.userData
    const breathe=Math.sin(2*t+i)
    upper.position.y+=.018*Math.sin(u.leg*2)*moving+.004*breathe-.006
    head.rotation.x=u.pitch*.53+.04*breathe+.94*stance.flat
    head.rotation.y=-upper.rotation.y*.8+.036*Math.sin(1.27*t+i)
    const reload=u.reload?Math.sin(Math.PI*u.reload/arms[u.arms[0].id].reload):0
    tool.position.z=u.gunKick*.024+.08*reload-1.24*stance.flat
    tool.rotation.x=.04*u.gunKick-.29*reload+1.14*stance.flat
    tool.position.y=.005*breathe-.06*reload+.81*stance.flat
    for(let j=0;j<2;j++){
      loadArms[j].rotation.x=.018*breathe+u.gunKick*.051-reload*(j?.2:.43)+1.03*stance.flat
    }
    gesture(body,u)
    sh.position.set(u.x,u.ground?u.y+.063:.063,u.z);light.position.set(.143,1.44,-.855);light.visible=u.flash>0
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
   g.visible=(m.opt.mode!==2||item.kind===1)&&item.wait<=0&&((!low&&scale>=.7)||clear(p,item,p.eye,.97))
   g.children[0].position.y=.62+.071*Math.sin(2.7*t+item.z)
   g.children[0].rotation.y=t*1.32+item.x
  }
  for(let i=effects.length-1;i>=0;i--){
   const e=effects[i]
   if((e.t-=dt)<0){scene.remove(e.o);effects.splice(i,1);continue}
   e.animate?.(e.t)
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
  const vault=p.vault?Math.sin(p.vault.t*Math.PI):0
  const sprintRoll=bank*.24+vault*.32
  const x=blend*(.194+step*.012*bob+roll*.9*opt.motion)+reload*.036
  const y=mix(-.199, -gun.userData.aimY,a)+lift*.008*sway+Math.sin(t*1.83)*.003*blend-.1*reload-.25*swap-.045*bank-.19*vault-recoil*.004-land*.46*opt.motion
  const z=-.485+recoil*.063-p.run*.05+blend*step*.012*bob
  gun.position.set(x,y,z)
  gun.rotation.set(.022*blend+recoil*.052-reload*.37-p.run*.24-swap*.52,.143*blend+p.run*.31+swap*.25-reload*.27,-.055*blend+.79*reload+p.run*.19+roll+step*sway*.022+sprintRoll)
  const style=[.19,.14,.22,.12,.086][m.gun.id]
  gun.userData.arm.position.y=-style*reload
  gun.userData.arm.position.z=reload*(.114+style*.48)+(m.gun.id===3?.075*Math.sin(reload*7):0)
  gun.userData.arm.rotation.z=reload*-.22
  fire.visible=!scoped&&p.flash>.014;spark.intensity=fire.visible?.49:0
  fire.position.set(0,.01,gun.userData.tip).applyQuaternion(gun.quaternion).add(gun.position)
  fire.scale.setScalar(.39-.21*a);spark.position.copy(fire.position)
  if(low){software.draw(scene,camera,first,eye,t);return}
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
   reflection.dispose();steel.dispose();mats.view.dispose()
   arena.sun.shadow.dispose()
   software?.layer.remove()
   renderer?.dispose()
 }
 return {resize,event,project,render,reset,adapt,dispose,map:opt.map,hero:opt.hero,style:opt.style,finish:opt.finish,get software(){return low}}
}
