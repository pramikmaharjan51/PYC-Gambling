import * as T from './lib/three.module.min.js'
import {Batch,paint,grain} from './model.js'
import {walls,W,D,free} from './match.js'

export function buildValley(scene,maps,random){
 const dry=new Batch(),town=new Batch(),leaves=new Batch(),timber=new Batch(),panes=new Batch()
 const square=new T.PlaneGeometry(1,1).toNonIndexed()
 const base=maps.ground
 base.repeat.set(38,38)
 const terrain=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshStandardMaterial({map:base,roughness:.97}))
 terrain.rotation.x=-Math.PI/2;terrain.receiveShadow=true;scene.add(terrain)
 // A shallow ford crosses the valley highway.
 const water=new T.Mesh(new T.PlaneGeometry(10,146,7,104),new T.MeshPhongMaterial({color:0x39747c,specular:0xfff5d6,shininess:65}))
 water.rotation.x=-Math.PI/2;water.position.set(-32,.011,0);water.receiveShadow=true;scene.add(water)
 const stone=0x7e7970,curb=0xbab39f,road=0x4e5355
 for(const x of [-32,0,32]){
   if(x!==-32)dry.box(x,.001,0,x?5:8,.014,D*2,road)
 }
 for(const z of [-41,0,41]){
   dry.box(0,.015,z,W*2,.024,6,road)
   for(let x=-70;x<70;x+=5)dry.box(x,.04,z,2.62,.018,.1,0xdbbc72)
   for(let k of [-1,1]){
    dry.box(-32,.07,z+k*2.83,12,.15,.19,curb)
    for(let x=-37;x<=-27;x+=2)dry.box(x,.36,z+k*2.83,.15,.64,.17,stone)
   }
 }
 for(let z=-70;z<70;z+=4)dry.box(0,.038,z,.12,.02,2,0xead388)
 const colors=[0xc7b393,0xa66545,0xb8b5a1,0x828c87]
 for(const q of walls){
  const {kind,x,z,w,d,h,paint:c}=q
  if(kind==='tree'){
   timber.tube(x,h*.51,z,w*.51,h*1.04,0xcfb297,[],9,.39)
   for(let k=0;k<7;k++){
    const a=k*2.39,y=h*(.4+k*.095),s=4.7-k*.32
    leaves.add(square,[x+.52*Math.sin(a),y,z+.52*Math.cos(a)],[s,s*.55,1],0xe1dcb4,[.45*Math.sin(a),a,0,'YXZ'],1/s)
    const u=leaves.uv
    for(let i=u.length-11;i<u.length;i+=2)u[i]/=.55
   }
   continue
  }
  if(kind==='hut'){
    town.box(x,h/2,z,w,h,d,colors[c%4])
    town.box(x,.28,z,w+.055,.56,d+.055,0x62584b)
    town.box(x,h-.26,z,w+.074,.22,d+.074,0x724530)
    if(w>=9){
     town.box(x,h+.08,z+4.4,w+.42,.17,9.55,0x473e32)
     town.box(x,h+.26,z+4.4,w+.15,.23,9.4,0x85644c)
     town.tube(x-2,h+.86,z+4,.58,1.28,0x323e40)
    }
    if(d>6){
     for(let a of [-2.14,1.82])for(let k of [-1,1]){
       town.box(x+k*.223,1.92,z+a,.094,1.43,2.21,0x4d4137)
       panes.box(x+k*.284,1.92,z+a,.048,1.18,1.94,0x345668)
       town.box(x+k*.326,1.92,z+a,.04,1.22,.05,curb)
       town.box(x+k*.346,1.26,z+a,.27,.11,2.21,stone)
     }
    }
    continue
  }
  if(kind==='rim'){
    dry.box(x,h*.5,z,w,h,d,stone)
    for(let i=-70;i<=70;i+=8)dry.box(w>d?i:x,1.17,d>w?i:z,.58,2.34,.58,0x4a4c41)
    continue
  }
  if(kind==='ladder'){
   town.box(x,h/2,z,w,h,d,0x47545a)
   town.box(x,h-.09,z,w+.06,.18,d+.06,0xd9a657)
   for(let k of [-1,1])town.box(x+.44*k,h/2,z+d/2+.044,.075,h,.082,0x292f32)
   for(let y=.2;y<h;y+=.32)town.box(x,y,z+d/2+.107,.98,.062,.068,0xe3caba)
   continue
  }
  town.box(x,h/2,z,w,h,d,c?0x5c6656:0x756046)
  for(let k of [-1,1])town.box(x+k*(w*.39),h*.5,z,.09,h+.03,d+.05,0x393c39)
  town.box(x,h-.14,z,w+.04,.13,d+.04,0x323735)
 }
 for(const [b,tex,leaf] of [[dry,grain(),false],[town,grain(),false],[timber,maps.bark,false],[leaves,maps.bough,true],[panes,null,false]]){
   const material=new T.MeshStandardMaterial({map:tex,vertexColors:true,alphaTest:leaf?.41:0,side:leaf?T.DoubleSide:T.FrontSide,metalness:b===panes?.4:.04,roughness:b===panes?.23:.89})
   material.userData.sample=b===timber||leaf
   const m=b.build(material);m.castShadow=m.receiveShadow=true;scene.add(m)
 }
 return t=>{
  const a=water.geometry.attributes.position
  for(let i=0;i<a.count;i++)a.setZ(i,.005*Math.sin(t*3+i*.54)+.004*Math.cos(t*2+i*.19))
  a.needsUpdate=true;water.geometry.computeVertexNormals()
 }
}
