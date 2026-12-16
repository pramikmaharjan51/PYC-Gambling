import * as T from './lib/three.module.min.js'
import {Batch,paint} from './model.js'
import {walls,free,TAU} from './match.js'

// Assemble a pine forest with layered foliage, contoured granite outcrops and a
// continuous floor. The same wall data drives collision, navigation and radar.
export function buildForest(scene,maps,random){
 const trunks=new Batch(),boughs=new Batch(),rocks=new Batch(),grass=new Batch()
 const allTrees=[]
 const plane=new T.PlaneGeometry(1,1).toNonIndexed()
 const strip=(batch,x,y,z,w,h,yaw,tilt,color=0xffffff)=>{
   batch.add(plane,[x,y,z],[w,h,1],color,[tilt,yaw,0,'YXZ'],1)
   const last=batch.uv.length-12
   for(let j=0;j<6;j++){
    batch.uv[last+j*2]=plane.attributes.uv.getX(j)
    batch.uv[last+j*2+1]=plane.attributes.uv.getY(j)
   }
 }
 function clump(x,z,scale,y=0){
   const yaw=random()*Math.PI,depth=.95+random()*.3
   strip(grass,x,y+scale*.407,z,2.88*scale,scale*depth,yaw,.08,0xe6dcbd)
   strip(grass,x,y+scale*.394,z,2.75*scale,scale,yaw+1.5,-.066,0xdcdab6)
 }
 const block=new T.BoxGeometry(1,1,1,4,3,4)
 function crag(x,y,z,w,h,d,turn=0){
   const geo=block.clone(),p=geo.attributes.position
   const seed=random()*8
   for(let i=0;i<p.count;i++){
     let a=p.getX(i),b=p.getY(i),c=p.getZ(i)
     let outer=Math.pow(Math.abs(2*a)**5+Math.abs(2*b)**5+Math.abs(2*c)**5,-.2)
     const t=.076*Math.sin((a*9+c*3+b*4+seed)*2.54)+.046*Math.cos((a*3+c*6-b*9+seed)*1.8)
     const stretch=outer*(.987+t)
     p.setXYZ(i,a*stretch+.041*b,b*stretch-.04*Math.sin(6*c),c*stretch-.04*b)
   }
   geo.computeVertexNormals()
   const shading=[0xd9d5cb,0xc8c7bb,0xf0e9d6,0xa1a497][Math.floor(random()*4)]
   rocks.add(geo.toNonIndexed(),[x,y+h*.456,z],[w,h*1.06,d],shading,[0,turn,0],.42)
 }
 function tree(x,z,r,h,near=true){
   const lean=(random()-.5)*.62
   allTrees.push({x,z,r,h})
   trunks.line([x,-.07,z],[x+lean,h,z+.021],r,0xe3d4c2,near?12:7,.37)
   if(near){
    trunks.tube(x,.26,z,r*1.37,.69,0xc2baae,[],12,.72)
    for(let q=0;q<5;q++){
     let angle=q*2.4,l=r*(1.7+random())
     trunks.line([x,.44,z],[x+Math.cos(angle)*l,-.04,z+Math.sin(angle)*l],r*.54,0xbeb096,6,.21)
    }
    for(let t=0;t<5;t++)clump(x+random()*1.8-.9,z+random()*1.8-.9,.28+random()*.39)
   }
   const n=near?9:5
   for(let i=0;i<n;i++){
     const a=i*2.4+x*.1,t=i/n,off=.61+random()*.51
     const yy=h*(.27+.75*t),px=x+lean*(.27+.75*t),xx=Math.cos(a)*off,zz=Math.sin(a)*off
     let size=(1-.45*t)*(4.9+random()*2.15)
     if(near)trunks.line([px,yy,z],[px+xx*1.31,yy+.28,z+zz*1.31],.071,0x897e67,6,.29)
     const shade=i%3===0?0xd4d7b4:0xb6beb0
     strip(boughs,px+xx,yy,z+zz,size,size*.61,-a,(random()-.5)*.99,shade)
     if(near)strip(boughs,px+xx,yy+.13,z+zz,size*.88,size*.56,-a+1.25,.73,shade)
   }
 }
 for(const q of walls){
   const {x,z,w,h,d,kind}=q
   if(kind==='tree'){tree(x,z,w/2,h);continue}
   if(kind==='rim'){
     const side=w<d,len=Math.max(w,d)
     for(let a=-len/2;a<=len/2;a+=3.4){
       const px=side?x+Math.sign(x)*1.22:a,pz=side?a:z+Math.sign(z)*1.22
       crag(px,-.31,pz,side?3.2:4.7,1.75+random()*.48,side?4.7:3.2)
     }
     continue
   }
   crag(x,-.03,z,w,h,d)
   if(kind==='base'||kind==='cargo'){
    const n=kind==='base'?3:1
    for(let i=0;i<n;i++){
      tree(x+(random()-.5)*w*.77,z+(random()-.5)*d*.67,.21+random()*.24,12+random()*8)
    }
   }
   for(let i=0;i<18;i++){
     const a=Math.floor(random()*4),k=a%2?1:-1
     const px=x+(a<2?k*(w*.5+random()*.54):(random()-.5)*w)
     const pz=z+(a>=2?k*(d*.5+random()*.54):(random()-.5)*d)
     clump(px,pz,.29+random()*.39)
   }
 }
 for(let i=0;i<73;i++){
  const a=TAU*i/73,r=28+random()*10
  let x=Math.cos(a)*r,z=Math.sin(a)*r
  if(Math.abs(x)<24.6&&Math.abs(z)<23)continue
  tree(x,z,.22+.25*random(),8+random()*17,false)
 }
 for(let j=0;j<560;j++){
   let x=random()*48-24,z=random()*44-22
   if(!free(x,z,.01))continue
   const path=Math.abs(x-1+.8*Math.sin(z*.5))<1.54
   clump(x,z,(path?.067:.17)+random()*(path?.1:.31))
 }
 const lighting=paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#fff';c.fillRect(0,0,w,h)
   c.translate(w*.5,h*.5);c.scale(w/50,h/50)
   function patch(x,z,r,value){
     const g=c.createRadialGradient(x,z,0,x,z,r)
     g.addColorStop(0,'rgba(0,0,0,'+value+')');g.addColorStop(1,'rgba(0,0,0,0)')
     c.fillStyle=g;c.fillRect(x-r,z-r,r*2,r*2)
   }
   for(let b of walls)if(b.kind!=='rim'){
     patch(b.x,b.z,Math.max(b.w,b.d)*.8+.81,.84)
     c.fillStyle='#0005';c.beginPath()
     c.moveTo(b.l,b.n);c.lineTo(b.l-b.h*.8,b.n+b.h*.657);c.lineTo(b.l-b.h*.8,b.s+b.h*.657)
     c.lineTo(b.r-b.h*.8,b.s+b.h*.657);c.lineTo(b.r,b.s);c.lineTo(b.r,b.n);c.fill()
   }
   for(let t of allTrees){
     patch(t.x,t.z,t.r+.98,.86)
     for(let i=0;i<9;i++)patch(t.x-t.h*.54+(random()-.5)*6,t.z+t.h*.47+(random()-.5)*6,random()*2+.77,.31)
   }
 })
 const ground=new T.PlaneGeometry(50,50),base=maps.ground
 base.repeat.set(12,12)
 const floor=new T.Mesh(ground,new T.MeshLambertMaterial({map:base,aoMap:lighting,aoMapIntensity:.84,color:0xf8ecde}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.material.userData.sample=true
 scene.add(floor)
 for(const [batch,texture,leaf] of [[rocks,maps.rock,false],[trunks,maps.bark,false],[boughs,maps.bough,true],[grass,maps.grass,true]]){
   const mat=new T.MeshLambertMaterial({map:texture,vertexColors:true,side:leaf?T.DoubleSide:T.FrontSide,alphaTest:leaf?.41:0})
   mat.userData.sample=true
   const object=batch.build(mat)
   object.castShadow=batch!==grass;object.receiveShadow=true
   scene.add(object)
 }
}
