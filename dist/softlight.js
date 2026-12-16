import {W,D,walls} from './match.js'
// Project fixed silhouettes once into a top-down light mask. Reproject visible
// ground from the software depth buffer without casting a ray per screen pixel.
export function groundMask(){
 const map=document.createElement('canvas')
 map.width=map.height=1024
 const c=map.getContext('2d',{willReadFrequently:true})
 c.scale(512/W,512/D);c.translate(W,D)
 c.fillStyle='#000';c.shadowColor='#000';c.shadowBlur=W>40?3:7
 for(const b of walls){
  const sx=-.65*b.h,sz=.45*b.h
  if(b.kind==='tree'){
   c.beginPath();c.moveTo(b.x,b.z);c.lineTo(b.x+sx,b.z+sz)
   c.lineWidth=b.w*.83;c.stroke()
   for(let i=0;i<15;i++){
    const f=.38+.039*i,x=b.x+sx*f,z=b.z+sz*f
    c.beginPath();c.arc(x+Math.sin(i*3.41)*1.04,z+Math.cos(i*5.2)*.75,1.33-.05*i,0,Math.PI*2);c.fill()
   }
  }else{
   c.beginPath();c.moveTo(b.l,b.n);c.lineTo(b.r,b.n);c.lineTo(b.r,b.s)
   c.lineTo(b.r+sx,b.s+sz);c.lineTo(b.l+sx,b.s+sz);c.lineTo(b.l+sx,b.n+sz);c.closePath();c.fill()
   if(b.kind==='hut'&&b.w>=9)c.fillRect(b.l,b.n,b.w,9.1)
  }
 }
 const mask=c.getImageData(0,0,1024,1024).data
 return (cam,depth,pixels,w,h,fx,fy)=>{
  const e=cam.matrixWorld.elements,kx=512/W,kz=512/D
  for(let row=0;row<h;row++){
   const v=(h*.5-row-.5)/fy
   const dx=e[4]*v-e[8],dy=e[5]*v-e[9],dz=e[6]*v-e[10]
   for(let col=0,j=row*w;col<w;col++,j++){
    const z=depth[j]
    if(!z)continue
    const u=(col+.5-w*.5)/fx,t=1/z
    const y=e[13]+(u*e[1]+dy)*t
    if(y<-.05||y>.13)continue
    const x=512+(e[12]+(dx+u*e[0])*t)*kx|0
    const b=512+(e[14]+(dz+u*e[2])*t)*kz|0
    if((x|b)>>>10)continue
    const amount=mask[4*(x+b*1024)+3]
    if(!amount)continue
    pixels[j*4]*=1-.00167*amount;pixels[j*4+1]*=1-.00143*amount;pixels[j*4+2]*=1-.00102*amount
   }
  }
 }
}
export function weatherFX(ctx,w,h,opt,t){
 const wet=opt.weather===2,winter=opt.map===0&&!opt.weather
 const day=opt.day===2?(1+Math.cos(t*Math.PI/83))*.5:opt.day===1?.45:1
 if(day<.998||wet){
  ctx.fillStyle='rgba(8,21,48,'+((1-day)*.68+(wet?.12:0))+')'
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle='rgba(236,132,67,'+(.135*(1-Math.abs(day*2-1)))+')';ctx.fillRect(0,0,w,h)
 }
 if(wet||winter&&opt.quality>0){
  ctx.beginPath();ctx.strokeStyle=wet?'#c5e0ff76':'#ffffffe0';ctx.lineWidth=wet?.87:1.52
  for(let i=0;i<(wet?156:103);i++){
   const d=.45+(i%21)/24
   const x=(i*113.84+t*d*(wet?74:13))%w,y=(i*35.124+t*d*(wet?640:50))%h
   ctx.moveTo(x,y);ctx.lineTo(x+(wet?1.4:.4),y+(wet?13*d:d*1.8))
  }
  ctx.stroke()
 }
}
