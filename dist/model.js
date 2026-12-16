import * as T from './lib/three.module.min.js'
import {RoundedBoxGeometry} from './lib/rounded.js'
const cube=new T.BoxGeometry()
const primitive=new Map()
const shape=(key,make)=>{
 if(!primitive.has(key)){
  let geo=make()
  if(geo.index)geo=geo.toNonIndexed()
  primitive.set(key,geo)
 }
 return primitive.get(key)
}
const v=new T.Vector3(),n=new T.Vector3(),q=new T.Quaternion(),cl=new T.Color()
const unitY=new T.Vector3(0,1,0)
export const V=(...p)=>new T.Vector3(...p)
export class Batch{
 constructor(){this.pts=[];this.norm=[];this.tint=[];this.uv=[]}
 add(g,pos,scale,color,rot=[],repeat=.8){
  let {position:pt,normal:no,uv}=g.attributes
  if(rot.isQuaternion)q.copy(rot)
  else q.setFromEuler(new T.Euler(...rot))
  cl.set(color)
  for(let i=0;i<pt.count;i++){
    let x=no.getX(i),y=no.getY(i),z=no.getZ(i)
    n.set(x/scale[0],y/scale[1],z/scale[2]).normalize().applyQuaternion(q)
    v.set(pt.getX(i)*scale[0],pt.getY(i)*scale[1],pt.getZ(i)*scale[2]).applyQuaternion(q)
    this.pts.push(pos[0]+v.x,pos[1]+v.y,pos[2]+v.z)
    this.norm.push(n.x,n.y,n.z)
    let dim=.79+.21*(pt.getY(i)+.5)
    this.tint.push(cl.r*dim,cl.g*dim,cl.b*dim)
    this.uv.push(uv.getX(i)*repeat*(Math.abs(x)>.5?scale[2]:scale[0]),uv.getY(i)*repeat*(Math.abs(y)>.5?scale[2]:scale[1]))
  }
  return this
 }
 box(x,y,z,w,h,d,c,rot=[],round=0){
  if(round>=.005){
   const k=[w,h,d,round].join('-')
   return this.add(shape(k,()=>new RoundedBoxGeometry(w,h,d,1,round)),[x,y,z],[1,1,1],c,rot,1)
  }
  return this.add(shape('box',()=>cube),[x,y,z],[w,h,d],c,rot)
 }
 orb(x,y,z,w,h,d,c,rot=[],steps=8){
  return this.add(shape('s'+steps,()=>new T.SphereGeometry(.5,steps,Math.ceil(steps*.7))),[x,y,z],[w,h,d],c,rot,1.4)
 }
 tube(x,y,z,r,h,c,rot=[],sides=12,top=1){
  return this.add(shape('c'+sides+','+top,()=>new T.CylinderGeometry(top,1,1,sides)),[x,y,z],[r,h,r],c,rot,2)
 }
 line(a,b,r,color,sides=7,top=1){
  const dir=V(...b).sub(V(...a)),mid=V(...a).lerp(V(...b),.5)
  const length=dir.length()
  return this.tube(...mid.toArray(),r,length,color,new T.Quaternion().setFromUnitVectors(unitY,dir.normalize()),sides,top)
 }
 build(mat){
  let g=new T.BufferGeometry()
  for(let [name,data,size] of [['position',this.pts,3],['normal',this.norm,3],['color',this.tint,3],['uv',this.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.computeBoundingSphere()
  return new T.Mesh(g,mat)
 }
}
export function paint(w,h,draw,repeat=false){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 draw(cv.getContext('2d'),w,h)
 let t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=1
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
export function grain(dense=false){
 return paint(256,256,(c,w,h)=>{
  let pixels=c.createImageData(w,h)
  for(let i=0;i<pixels.data.length;i+=4){
   let x=i/4%w,y=Math.floor(i/4/w)
   let u=dense?220+Math.random()*29+(y%5<2?5:-6):247-18*Math.random()-Math.random()**7*23
   pixels.data.set([u,u,u,255],i)
  }
  c.putImageData(pixels,0,0)
  for(let j=0;j<500;j++){
    c.fillStyle=Math.random()<.65?'#ffffff30':'#30374020'
    c.fillRect(Math.random()*w,Math.random()*h,Math.random()*4,Math.random()*3)
  }
  for(let j=0;j<27;j++){
    c.fillStyle='#16222d1a';c.fillRect(Math.random()*w,Math.random()*h,.6+Math.random(),Math.random()*68)
  }
 },true)
}
export function glow(){
 return paint(128,128,c=>{
  let g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'white');g.addColorStop(.16,'#ffffffa8');g.addColorStop(.4,'#ffffff4c');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
}
