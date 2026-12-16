// Low-frame-rate fallback. Reuse the 3D meshes, transforms, camera and HUD.
// This pass writes a single image per frame instead of emulating GPU draw calls.
import * as T from './lib/three.module.min.js'
const matrix=new T.Matrix4(),clipPlane=.045,tmp=new Float64Array(40)
const bound=(x,a,b)=>x<a?a:x>b?b:x
const materials=new WeakMap(),geometry=new WeakMap()
function texture(map){
 if(!map)return null
 if(materials.has(map))return materials.get(map)
 const canvas=document.createElement('canvas'),img=map.image
 const w=canvas.width=img.width,h=canvas.height=img.height
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.drawImage(img,0,0)
 const tex={w,h,mirror:map.wrapS===T.MirroredRepeatWrapping,px:new Uint32Array(c.getImageData(0,0,w,h).data.buffer)}
 materials.set(map,tex);return tex
}
function meshData(mesh,fp){
 const geo=mesh.geometry
 if(geometry.has(geo))return geometry.get(geo)
 const g=geo.index?geo.toNonIndexed():geo
 const {position,normal,color,uv}=g.attributes,mat=mesh.material
 const pos=position.array,tex=mat.isMeshBasicMaterial||!color?texture(mat.map):null
 const rgb=new Uint32Array(position.count/3)
 const light=fp?[-.46,.77,-.46]:[.55,.696,-.46]
 for(let i=0,j=0;i<position.count;i+=3,j++){
   let nx=(normal.getX(i)+normal.getX(i+1)+normal.getX(i+2))/3
   let ny=(normal.getY(i)+normal.getY(i+1)+normal.getY(i+2))/3
   let nz=(normal.getZ(i)+normal.getZ(i+1)+normal.getZ(i+2))/3
   const sun=Math.max(0,nx*light[0]+ny*light[1]+nz*light[2])
   const lit=mat.isMeshBasicMaterial?1:(fp?.67:.49)+.18*ny+.7*sun
   function channel(k,tint){
     const s=color?(color.array[i*3+k]+color.array[(i+1)*3+k]+color.array[(i+2)*3+k])/3:1
     return Math.min(255,Math.round(255*Math.pow(s*lit*tint,.45)))
   }
   rgb[j]=0xff000000|channel(0,.95)|channel(1,1)<<8|channel(2,1.07)<<16
 }
 const data={pos,uv:uv.array,rgb,tex}
 geometry.set(geo,data)
 return data
}
export function raster(canvas){
 const layer=document.createElement('canvas')
 layer.id='software';layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 canvas.after(layer)
 const c=layer.getContext('2d',{alpha:false,willReadFrequently:true})
 let w,h,image,screen,depth,fx,fy
 function resize(){
  const ratio=innerWidth/innerHeight
  h=bound(Math.round(Math.sqrt(238000/ratio)),264,780)
  w=Math.round(h*ratio);layer.width=w;layer.height=h
  image=c.createImageData(w,h);screen=new Uint32Array(image.data.buffer)
  depth=new Float32Array(w*h)
 }
 resize()
 // Screen-space triangle with perspective-correct depth and UV interpolation.
 function triangle(arr,a,b,d,shade,tex,side){
   let za=1/arr[a+2],zb=1/arr[b+2],zd=1/arr[d+2]
   const xa=w*.5+arr[a]*za*fx,ya=h*.5-arr[a+1]*za*fy
   const xb=w*.5+arr[b]*zb*fx,yb=h*.5-arr[b+1]*zb*fy
   const xd=w*.5+arr[d]*zd*fx,yd=h*.5-arr[d+1]*zd*fy
   const bx=xb-xa,by=yb-ya,dx=xd-xa,dy=yd-ya,det=bx*dy-dx*by
   if(Math.abs(det)<.001||side===0&&det>0||side===1&&det<0)return
   const left=Math.max(0,Math.ceil(Math.min(xa,xb,xd))),right=Math.min(w-1,Math.floor(Math.max(xa,xb,xd)))
   const first=Math.max(0,Math.ceil(Math.min(ya,yb,yd))),last=Math.min(h-1,Math.floor(Math.max(ya,yb,yd)))
   if(first>last||left>right)return
   const inv=1/det,k1=dy*inv,k2=-by*inv,k3=-dx*inv,k4=bx*inv
   const zi=zb-za,zj=zd-za
   let ua=0,va=0,ui=0,vi=0,uj=0,vj=0
   if(tex){
    ua=arr[a+3]*za;va=arr[a+4]*za
    ui=arr[b+3]*zb-ua;vi=arr[b+4]*zb-va;uj=arr[d+3]*zd-ua;vj=arr[d+4]*zd-va
   }
   for(let y=first;y<=last;y++){
    let i=k1*(left-xa)+k3*(y-ya),j=k2*(left-xa)+k4*(y-ya)
    for(let x=left,idx=y*w+left;x<=right;x++,idx++,i+=k1,j+=k2){
     if(i<-.000002||j<-.000002||i+j>1.000002)continue
     let z=za+i*zi+j*zj
     if(z<depth[idx])continue
     if(tex){
      let u=(ua+ui*i+uj*j)/z,v=1-(va+vi*i+vj*j)/z
      if(tex.mirror)u=1-Math.abs(1-u%2)
      let tx=bound(u*tex.w|0,0,tex.w-1),ty=bound(v*tex.h|0,0,tex.h-1)
      shade=tex.px[ty*tex.w+tx]
     }
     depth[idx]=z;screen[idx]=shade
    }
   }
 }
 function clip(shade,tex,side){
  let out=15
  for(let a=0;a<15;a+=5){
   let b=(a+5)%15,ia=tmp[a+2]>=clipPlane,ib=tmp[b+2]>=clipPlane
   if(ia){for(let k=0;k<5;k++)tmp[out++]=tmp[a+k]}
   if(ia!==ib){
    const f=(clipPlane-tmp[a+2])/(tmp[b+2]-tmp[a+2])
    for(let k=0;k<5;k++)tmp[out++]=tmp[a+k]+(tmp[b+k]-tmp[a+k])*f
   }
  }
  if(out>=30)triangle(tmp,15,20,25,shade,tex,side)
  if(out>=35)triangle(tmp,15,25,30,shade,tex,side)
 }
 function mesh(o,camera,fp){
   const mat=o.material
   if(mat.transparent&&!(o.geometry.type==='RingGeometry'))return
   const {pos,uv,rgb,tex}=meshData(o,fp),side=mat.side
   const e=matrix.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld).elements
   const sx=w*.5/fx,sy=h*.5/fy
   const c=mat.color
   const color=(0xff000000|(255*Math.sqrt(c.r))|(255*Math.sqrt(c.g))<<8|(255*Math.sqrt(c.b))<<16)>>>0
   const useMat=!o.geometry.attributes.color
   for(let i=0,j=0;i<pos.length;i+=9,j++){
     let mask=31,back=false
     for(let a=0,k=i;a<15;a+=5,k+=3){
       const X=pos[k],Y=pos[k+1],Z=pos[k+2]
       const x=e[0]*X+e[4]*Y+e[8]*Z+e[12],y=e[1]*X+e[5]*Y+e[9]*Z+e[13],z=-(e[2]*X+e[6]*Y+e[10]*Z+e[14])
       tmp[a]=x;tmp[a+1]=y;tmp[a+2]=z
       if(tex){tmp[a+3]=uv[k/3*2];tmp[a+4]=uv[k/3*2+1]}
       if(z<clipPlane)back=true
       mask&=(x< -sx*z?1:0)|(x>sx*z?2:0)|(y< -sy*z?4:0)|(y>sy*z?8:0)|(z<clipPlane?16:0)
     }
     if(mask)continue
     let shade=useMat?color:rgb[j]
     if(back)clip(shade,tex,side)
     else triangle(tmp,0,5,10,shade,tex,side)
   }
 }
 const spots=[],p=new T.Vector3(),frustum=new T.Frustum()
 function layer3d(scene,cam,fp){
   cam.updateMatrixWorld();scene.updateMatrixWorld()
   const proj=cam.projectionMatrix
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(proj,cam.matrixWorldInverse))
   fx=proj.elements[0]*.5*w;fy=proj.elements[5]*.5*h
   depth.fill(0)
   scene.traverseVisible(o=>{
    if(o.isMesh&&frustum.intersectsObject(o))mesh(o,cam,fp)
    if(o.isSprite&&o.material.blending===T.AdditiveBlending){
     o.getWorldPosition(p);p.project(cam)
     if(p.z<1&&p.z>0)spots.push([(p.x+1)*.5*w,(1-p.y)*.5*h,fp?24:5])
    }
   })
 }
 function draw(world,cam,first,eye){
   screen.fill(0xffd9b888);spots.length=0
   layer3d(world,cam,false);layer3d(first,eye,true)
   c.putImageData(image,0,0)
   for(const [x,y,r] of spots){
    const flash=c.createRadialGradient(x,y,0,x,y,r)
    flash.addColorStop(0,'#ffebaf');flash.addColorStop(.23,'#ffb339c9');flash.addColorStop(1,'#ffab2000')
    c.fillStyle=flash;c.fillRect(x-r,y-r,r*2,r*2)
   }
 }
 return {draw,resize,layer}
}
