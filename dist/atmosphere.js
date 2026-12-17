import * as T from './lib/three.module.min.js'
export function atmosphere(scene,arena,opt){
 const {sun,sky}=arena,hemi=scene.children.find(o=>o.isHemisphereLight)
 const sunPower=sun.intensity,ambient=hemi.intensity,mist=scene.fog.color.clone(),density=scene.fog.density
 const sunset=new T.Color(0xb3887d),night=new T.Color(0x536c88),warm=new T.Color(0xffb16c),cold=new T.Color(0xa2c5ff),day=new T.Color(0xffe2b6)
 const drops=new Float32Array(570*6)
 for(let i=0;i<drops.length;i+=6){
   drops[i]=drops[i+3]=Math.random()*32-16;drops[i+1]=Math.random()*19-3;drops[i+2]=drops[i+5]=Math.random()*32-16
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(drops,3))
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xa0bdd1,transparent:true,opacity:.53,depthWrite:false}))
 rain.frustumCulled=false;scene.add(rain)
 let lastShadow=-10
 function quality(renderer){
  if(!renderer)return
  const shadows=opt.shadows??1
  renderer.shadowMap.enabled=shadows>0
  const res=Math.min(renderer.capabilities.maxTextureSize,[768,1024,2048,3072][opt.quality])
  if(res!==sun.shadow.mapSize.x){
   sun.shadow.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(res,res)
  }
  sun.shadow.radius=opt.quality>1?1.8:1
  sun.shadow.autoUpdate=shadows===2&&opt.quality>1
  sun.shadow.needsUpdate=true;lastShadow=-10
 }
 function update(t,dt,camera,software){
  const cycle=opt.day===2,phase=cycle?t*Math.PI/83:0
  const light=cycle?(1+Math.cos(phase))*.5:opt.day===1?.45:1
  const blend=1-Math.abs(light*2-1)
  const wet=opt.weather===2
  sun.position.set(28*Math.cos(phase),18+17*light,-23+16*Math.sin(phase))
  if(opt.map>=3)sun.position.multiplyScalar(opt.map===5?4.7:3)
  sun.color.copy(cold).lerp(day,light).lerp(warm,blend*.82)
  sun.intensity=(.42+light*(sunPower-.42))*(wet?.57:1)
  hemi.intensity=(.67+light*(ambient-.67))*(wet?.92:1)
  scene.fog.color.copy(night).lerp(mist,light).lerp(sunset,blend*.4)
  scene.fog.density=density*(wet?1.47:1)
  sky.material.color.copy(cold).lerp(day,light).lerp(warm,blend*.51).multiplyScalar((.13+light*.87)*(wet?.55:1))
  rain.visible=wet&&!software
  if(rain.visible){
   rain.position.copy(camera.position)
   for(let j=0;j<drops.length;j+=6){
    drops[j+1]-=dt*15
    if(drops[j+1]<-3)drops[j+1]+=19
    drops[j+4]=drops[j+1]+.19
    drops[j+3]=drops[j]+.042
   }
   geo.attributes.position.needsUpdate=true
  }
  if(lastShadow>t)lastShadow=-1
  if((cycle||opt.shadows===2)&&t-lastShadow>(opt.shadows===2?.083:.85)){
    sun.shadow.needsUpdate=true;lastShadow=t
  }
 }
 return {quality,update}
}
