import * as T from './lib/three.module.min.js'
import {materials} from './operators.js'
import {soldier,expression} from './characters.js'
import {raster} from './raster.js'

export function showroom(canvas,options){
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.05,20)
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 const renderer=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):null
 const cpu=renderer?null:raster(canvas,true)
 const empty=new T.Scene()
 const lights=[new T.HemisphereLight(0xe5f4ff,0xb79181,1.75)]
 for(const [x,y,z,color,power] of [[1,3,-3,0xffead3,2.55],[-3,1,1,0x74b5ff,3.7],[1,2,4,0xffaf62,4.7]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z);lights.push(light)
 }
 stage.add(...lights)
 const mats=materials(),models=[]
 let model,turn=.34,drag=null,zoom=false,request,last=0,dirty=true
 function show(){
   if(model)stage.remove(model)
   model=models[options.hero*3+options.style]??=soldier(false,mats,options.hero,true,options.style)
   stage.add(model);turn=.34;dirty=true
 }
 function size(){
  const w=canvas.clientWidth||290,h=canvas.clientHeight||340
  renderer?.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer?.setSize(w,h,false);cpu?.resize()
  camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true
 }
 canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag!==null){turn+=(e.clientX-drag)*.017;drag=e.clientX;dirty=true}}
 canvas.onlostpointercapture=()=>{drag=null}
 function frame(time){
   if(!canvas.isConnected||!canvas.closest('dialog')?.open)return
   request=requestAnimationFrame(frame)
   const dt=time-last
   if(!dirty&&(dt<(cpu?115:38)||!options.motion))return
   if(!dirty&&drag===null)turn+=.00019*Math.min(dt,120)
   last=time;dirty=false
   const {upper,legs,arms,head}=model.userData
   const breathing=options.motion?Math.sin(time*.002):0
   expression(model,options.motion?time*.001:0)
   upper.position.y=.0045*breathing
   arms[0].rotation.z=-.025*breathing;arms[1].rotation.x=.083+.022*breathing
   legs[0].rotation.x=-.104;legs[1].rotation.x=.078
   head.rotation.y=.107+.025*breathing
   model.rotation.y=turn
   camera.position.set(0,zoom?1.52:1.12,zoom?-1.67:-3.43)
   camera.lookAt(0,zoom?1.435:.94,0)
   if(renderer)renderer.render(stage,camera)
   else cpu.draw(stage,camera,empty,camera)
 }
 show();size();window.addEventListener('resize',size)
 request=requestAnimationFrame(frame)
 return {show,flip(){turn+=Math.PI;dirty=true},zoom(){zoom=!zoom;dirty=true},dispose(){
   cancelAnimationFrame(request);window.removeEventListener('resize',size)
   for(const m of models)if(m)m.traverse(obj=>obj.geometry?.dispose())
   for(const m of Object.values(mats)){m.map?.dispose();m.dispose()}
   renderer?.dispose();renderer?.forceContextLoss();cpu?.layer.remove()
 }}
}
