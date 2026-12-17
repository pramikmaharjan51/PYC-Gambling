import * as T from './lib/three.module.min.js'
import {Batch,grain,paint} from './model.js'
import {walls,W,D,free} from './match.js'

export function buildValley(scene,maps,random,index){
 const windows=[],asphalt=new Batch(),grass=new Batch()
 let glass
 const dry=new Batch(),town=new Batch(),leaves=new Batch(),timber=new Batch(),panes=new Batch()
 const square=new T.PlaneGeometry(1,1).toNonIndexed()
 const base=maps.ground
 base.repeat.set(38,38)
 const terrain=new T.Mesh(new T.PlaneGeometry(W*2+6,D*2+6),new T.MeshStandardMaterial({map:base,roughness:.97}))
 if(index===5)terrain.material.color.setHex(0xc0cbd4)
 terrain.rotation.x=-Math.PI/2;terrain.receiveShadow=true;scene.add(terrain)
 // A shallow ford crosses the valley highway.
 const water=new T.Mesh(new T.PlaneGeometry(10,D*2+2,7,104),new T.MeshPhongMaterial({color:0x39747c,specular:0xfff5d6,shininess:65}))
 water.rotation.x=-Math.PI/2;water.position.set(-32,.011,0);water.receiveShadow=true;scene.add(water)
 const stone=0x7e7970,curb=0xbab39f,road=0x4e5355
 for(const x of [-32,0,32]){
   if(x!==-32)asphalt.box(x,.001,0,x?5:8,.014,D*2,road)
 }
 for(const z of [-41,0,41]){
   asphalt.box(0,.015,z,W*2,.024,6,road)
   for(let x=-W+2;x<W-2;x+=5)dry.box(x,.04,z,2.62,.018,.1,0xdbbc72)
   for(let k of [-1,1]){
    dry.box(-32,.07,z+k*2.83,12,.15,.19,curb)
    for(let x=-37;x<=-27;x+=2)dry.box(x,.36,z+k*2.83,.15,.64,.17,stone)
   }
 }
 for(let z=-D+2;z<D-2;z+=4)dry.box(0,.038,z,.12,.02,2,0xead388)
 const scatter=(x,z,scale)=>{
  for(let side=0;side<2;side++){
   const yaw=side*1.4+random()
   grass.add(square,[x,scale*.39,z],[scale*2.9,scale,1],0xd7dba6,[.035,yaw,0,'YXZ'])
   for(let j=0;j<6;j++){
    const n=grass.uv.length-12+j*2
    grass.uv[n]=square.attributes.uv.getX(j);grass.uv[n+1]=square.attributes.uv.getY(j)
   }
  }
 }
 for(let k=0;k<640;k++){
   const x=(random()*2-1)*(W-2),z=(random()*2-1)*(W-2)
   if(Math.abs(x)<4.8||Math.abs(x-32)<3.2||Math.abs(x+32)<4.5||Math.abs(z)<3.8||Math.abs(Math.abs(z)-41)<3.6||!free(x,z,1.3))continue
   if(walls.some(b=>b.kind==='hut'&&b.w>9&&Math.abs(b.x-x)<5&&Math.abs(b.z+4.4-z)<5))continue
   scatter(x,z,.23+random()*.44)
 }
 for(let i=-64;i<69;i+=2.2){
  for(let x of [-37.4,-26.6])if(Math.abs(i)>3.6&&Math.abs(Math.abs(i)-41)>3.6)scatter(x,i,.49+random()*.45)
  if(Math.abs(i)>3.9&&Math.abs(Math.abs(i)-41)>3.9){
   dry.box(-3.7,.025,i,.08,.014,2.2,curb)
   dry.box(3.7,.025,i,.08,.014,2.2,curb)
  }
 }
 // Cable cars mark the two transfer stations. The basin has a radio array.
 if(index===4){
  for(const x of [-11,11]){
   for(const k of [-1,1]){
    const z=x*2
    town.box(x+k*1.15,9,z,.28,6,.28,0x323b40)
    town.box(x,12,z,4,.26,.5,0xb34625)
    town.box(x+k*1.1,11.85,0,.055,.055,137,0x272e31)
   }
   for(const z of [-45,-8,32]){
    town.box(x,11,z,.12,1.8,.12,0x383b3f)
    town.box(x,9,z,2.4,2.4,3,0xb74625)
    town.box(x,9.25,z,2.44,1.12,3.04,0x233a44)
    town.box(x,10.25,z,2.55,.16,3.1,0xf1d9ae)
   }
  }
 }else if(index===5){
  for(const s of [-1,1]){
   const x=14*s,z=61*s
   for(let i=0;i<9;i++){
    const y=7+i*2,c=i%2?0xb53b23:0xe5e2d9
    for(const k of [-1,1])town.box(x+k*.68,y,z,.12,2,.12,c)
    town.box(x,y,z,.1,2.42,.1,c,[0,0,i%2?.6:-.6])
    town.box(x,y+1,z,1.52,.11,.14,c)
   }
   town.tube(x,25,z,.09,3,0x2b3446)
   town.tube(x,26.65,z,.19,.31,0xff4813)
  }
  for(let i=0;i<34;i++){
   const a=i*6.283/34,h=28+random()*37
   dry.add(new T.ConeGeometry(1,1,7).toNonIndexed(),[155*Math.sin(a),h*.46-6,155*Math.cos(a)],[30,h,30],0x75808d)
   dry.add(new T.ConeGeometry(1,1,7).toNonIndexed(),[155*Math.sin(a),h*.775-5.95,155*Math.cos(a)],[11,h*.37,11],0xe5eef4)
  }
 }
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
     const cz=z+4.4
     // Distinct lintels, stone jambs, awnings and recessed interiors.
     town.box(x,3.24,cz+4.4,2.57,.91,.43,colors[c%4])
     town.box(x,2.73,cz+4.86,3.14,.11,1.27,0x695548,[.15,0,0])
     town.box(x,.022,cz,9.42,.043,8.62,0x856e52)
     town.box(x,3.43,cz,2.22,.091,.19,0xd7cda5)
     for(let n of [-1,1]){
       town.box(x+n*1.21,1.37,cz+4.64,.12,2.7,.2,0x43392e)
       town.box(x+n*4.86,1.82,cz+4.43,.32,3.71,.49,0x544838)
       town.box(x+n*3.16,1.89,cz+4.64,1.86,1.16,.08,0x38403c)
       for(let j=0;j<5;j++)town.box(x+n*3.16,1.46+j*.21,cz+4.69,1.88,.135,.06,0x706451)
       town.box(x+n*3.16,1.22,cz+4.73,2.1,.16,.32,0x40362d)
     }
     town.box(x-1.87,1.74,z+.24,2.3,1.46,.08,0x594334)
     town.box(x-1.87,1.74,z+.29,2.13,1.3,.04,0xcdbb8e)
     for(let k=0;k<4;k++)town.box(x-2.51+.4*k,1.8+Math.sin(c+k)*.32,z+.32,.31,.45,.017,k%2?0x9b8671:0xe1d9ca)
     if(c%3!==0){
       for(let n of [-1,1])town.box(x+n*2.68,h+.93,cz,5.88,.17,9.98,c%2===1?0x793b27:0x354649,[0,0,-n*.235])
       town.box(x,h+1.61,cz,.23,.18,10.1,0x433532)
     }
     town.box(x,h+.08,z+4.4,w+.42,.17,9.55,0x473e32)
     town.box(x,h+.26,z+4.4,w+.15,.23,9.4,0x85644c)
     town.tube(x-2,h+.86,z+4,.58,1.28,0x323e40)
    }
    if(d>6){
     for(let a of [-2.14,1.82])for(let k of [-1,1]){
       town.box(x+k*.223,1.92,z+a,.094,1.43,2.21,0x4d4137)
       windows.push({x:x+k*.284,z:z+a,offset:panes.pts.length,broken:false})
       panes.box(x+k*.284,1.92,z+a,.048,1.18,1.94,0x486a7c)
       town.box(x+k*.326,1.92,z+a,.04,1.22,.05,curb)
       town.box(x+k*.346,1.26,z+a,.27,.11,2.21,stone)
     }
    }
    continue
  }
  if(kind==='rim'){
    dry.box(x,h*.5,z,w,h,d,stone)
    for(let i=-W+2;i<=W-2;i+=8)dry.box(w>d?i:x,1.17,d>w?i:z,.58,2.34,.58,0x4a4c41)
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
 const asphaltTex=paint(512,512,(ctx,w,h)=>{
   ctx.fillStyle='#515553';ctx.fillRect(0,0,w,h)
   for(let j=0;j<48000;j++){
    ctx.fillStyle=j%2?'#06080825':'#efdfc622'
    ctx.fillRect(random()*w,random()*h,1+random()*1.5,1.5)
   }
   for(let j=0;j<7;j++){
    let x=random()*w,y=random()*h
    ctx.beginPath();ctx.moveTo(x,y);ctx.strokeStyle='#1a191827'
    for(let i=0;i<12;i++){x+=random()*14-5;y+=random()*16-6;ctx.lineTo(x,y)}
    ctx.stroke()
   }
 },true)
 asphaltTex.wrapS=asphaltTex.wrapT=T.MirroredRepeatWrapping
 for(let k=0;k<asphalt.pts.length/3;k++){
   asphalt.uv[k*2]=asphalt.pts[k*3]/5;asphalt.uv[k*2+1]=asphalt.pts[k*3+2]/5
   asphalt.tint[k*3]=asphalt.tint[k*3+1]=asphalt.tint[k*3+2]=.95
 }
 for(const [b,tex,leaf] of [[asphalt,asphaltTex,false],[grass,maps.grass,true],[dry,grain(),false],[town,grain(),false],[timber,maps.bark,false],[leaves,maps.bough,true],[panes,null,false]]){
   const material=new T.MeshStandardMaterial({map:tex,vertexColors:true,alphaTest:leaf?.41:0,side:leaf?T.DoubleSide:T.FrontSide,metalness:b===panes?.4:.04,roughness:b===panes?.23:.89})
   material.userData.sample=b===timber||leaf||b===asphalt
   const m=b.build(material);m.castShadow=b!==grass&&b!==asphalt;m.receiveShadow=true;scene.add(m)
   if(b===panes){glass=m;m.userData.reflect=true}
 }
 function damage(x,y,z){
  if(Math.abs(y-1.92)>.59)return false
  const wnd=windows.find(v=>!v.broken&&Math.abs(v.x-x)<.106&&Math.abs(v.z-z)<.97)
  if(!wnd)return false
  const attr=glass.geometry.attributes.position
  attr.array.fill(0,wnd.offset,wnd.offset+108);attr.needsUpdate=true
  wnd.broken=true;scene.userData.revision=(scene.userData.revision||0)+1
  return true
 }
 function reset(){
  if(!windows.some(w=>w.broken))return
  const attr=glass.geometry.attributes.position
  attr.array.set(panes.pts);attr.needsUpdate=true
  windows.forEach(w=>w.broken=false)
  scene.userData.revision++
 }
 function animate(t){
  const a=water.geometry.attributes.position
  for(let i=0;i<a.count;i++)a.setZ(i,.005*Math.sin(t*3+i*.54)+.004*Math.cos(t*2+i*.19))
  a.needsUpdate=true;water.geometry.computeVertexNormals()
 }
 return {damage,reset,animate}
}
