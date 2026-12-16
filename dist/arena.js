import * as T from './lib/three.module.min.js'
import {Batch,paint,grain,V,glow} from './model.js'
import {walls,arenas,TAU} from './match.js'
const PI=Math.PI
let seed=639
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function pavement(forest,city){
 return paint(1536,1536,(c,w,h)=>{
   c.fillStyle='#e0e8ee';c.fillRect(0,0,w,h)
   // Wind-scoured snow over the old service road.
   for(let s of [128,64,32,16,8,4]){
    const pat=document.createElement('canvas');pat.width=pat.height=w/s
    let ctx=pat.getContext('2d')
    for(let y=0;y<h/s;y++)for(let x=0;x<w/s;x++){
     const u=100+Math.floor(155*rnd())
     ctx.fillStyle='rgb('+u+','+(u+5)+','+(u+10)+')';ctx.fillRect(x,y,1,1)
    }
    c.globalAlpha=s===128?.39:.17;c.drawImage(pat,0,0,w,h)
   }
   c.globalAlpha=1
   c.save();c.translate(w*.5,h*.5);c.scale(w/50,h/50)
   for(let s of [-1,1]){
     for(let x of [-11.2,-.5,11.2]){
       const off=x+s*1.14
       c.fillStyle='#586b7932';c.fillRect(off,-25,.56,50)
       for(let i=-25;i<25;i+=.19){
        c.fillStyle='rgba(44,53,56,'+(rnd()*.16)+')'
        c.fillRect(off,i,.56,.138)
       }
     }
     c.fillStyle='#d19937b0';c.fillRect(s*2.74,-25,.11,50)
     for(let z=-25;z<25;z+=2.2)c.fillRect(s*2.96,z,.07,1.4)
     c.fillStyle='#47505b55';c.fillRect(-24,s*6.7,48,.56)
     for(let x=-24;x<24;x+=.26){
      c.fillStyle='#19293656';c.fillRect(x,s*6.7,.1,.56)
     }
   }
   for(let i=0;i<16000;i++){
     c.fillStyle=rnd()<.8?'#ffffff45':'#455a6820'
     c.fillRect(rnd()*50-25,rnd()*50-25,rnd()*.32,rnd()*.12)
   }
   // Bake the soft sun shadows into the snow once, including on low graphics.
   c.beginPath()
   for(const box of walls){
    const {l,r,n,s,h}=box,a=-h*.8,b=h*.657
    c.moveTo(l,n);c.lineTo(l+a,n+b);c.lineTo(l+a,s+b);c.lineTo(r+a,s+b);c.lineTo(r,s);c.lineTo(r,n);c.closePath()
   }
   c.fillStyle='#2e466545';c.shadowBlur=6;c.shadowColor='#33496360';c.fill()
   for(const b of walls){
    c.shadowColor='rgba(17,35,47,.74)';c.shadowBlur=22
    c.fillStyle='#314453';c.fillRect(b.l,b.n,b.w,b.d)
    c.shadowBlur=8;c.fillRect(b.l,b.n,b.w,b.d)
   }
   c.restore()
   if(forest||city){
    c.globalCompositeOperation='multiply'
    c.fillStyle=forest?'#b69360':'#d1b697'
    c.fillRect(0,0,w,h)
    c.globalCompositeOperation='source-over'
    if(forest){
     for(let i=0;i<165;i++){
       let x=rnd()*w,y=rnd()*h,r=rnd()*110+25
       let d=c.createRadialGradient(x,y,0,x,y,r)
       d.addColorStop(0,'#53642ca8');d.addColorStop(1,'#53642c00')
       c.fillStyle=d;c.fillRect(x-r,y-r,r*2,r*2)
     }
     for(let i=0;i<8900;i++){
       c.fillStyle=['#5a73348c','#efe0878f','#17160f73'][i%3]
       c.fillRect(rnd()*w,rnd()*h,rnd()*6,2)
     }
    }else{
     c.fillStyle='#57513c48'
     for(let i=0;i<w;i+=64){
      c.fillRect(i,0,1,h)
      for(let j=(i%128)/2;j<h;j+=128)c.fillRect(i,j,64,1)
     }
    }
   }
   let p=c.getImageData(0,0,w,h)
   for(let i=0;i<p.data.length;i+=4){
     const v=(rnd()-.52)*38
     p.data[i]+=v;p.data[i+1]+=v;p.data[i+2]+=v
   }
   c.putImageData(p,0,0)
 })
}
function placard(text,bg,ink,sub){
 return new T.MeshBasicMaterial({map:paint(512,256,(c,w,h)=>{
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  c.fillStyle=ink;c.textAlign='center';c.font='176px Oswald, sans-serif'
  c.fillText(text,w/2,177,438)
  c.font='30px Mono,monospace';c.fillText(sub,w/2,229,460)
  for(let j=0;j<3100;j++){c.fillStyle=rnd()<.5?'#0002':'#fff2';c.fillRect(w*rnd(),h*rnd(),rnd()*4,rnd()*3)}
 })})
}
export function buildArena(scene,skyTex,settings){
 const forest=settings.map===1,city=settings.map===2,winter=!forest&&!city
 seed=639
 scene.background=new T.Color(0x8eb1d3)
 scene.fog=new T.FogExp2(forest?0xc9d8b1:city?0xffe7c1:0xbcd4e7,.013)
 const skyG=new T.SphereGeometry(120,48,24)
 // Cylindrical panorama with mirrored edges. Keep the horizon behind the compound.
 let uv=skyG.attributes.uv
 for(let i=0;i<uv.count;i++){
   const u=uv.getX(i),v=uv.getY(i)
   uv.setXY(i,u*2+.32,(v-.5)*(forest?1.44:2.3)+(forest?.235:city?.21:.32))
 }
 skyTex.wrapS=T.MirroredRepeatWrapping;skyTex.colorSpace=T.SRGBColorSpace
 const sky=new T.Mesh(skyG,new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false,depthWrite:false}))
 sky.renderOrder=8;scene.add(sky)
 const hemi=new T.HemisphereLight(winter?0xcbe4ff:0xe2f3ff,winter?0x8ca2ba:0xb2a389,1.9);scene.add(hemi)
 const sun=new T.DirectionalLight(0xffe2b6,2.22)
 sun.position.set(28,35,-23);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-37,right:37,bottom:-37,top:37,near:1,far:108})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00023;sun.shadow.normalBias=.028
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;scene.add(sun)
 const snowColor=winter?0xf3faff:forest?0x604734:0xbf8663,steel=winter?0x3a4957:forest?0x434538:0x654344,dark=0x1b2634,yellow=0xf9ab29
 const floor=new T.Mesh(new T.PlaneGeometry(50,50),new T.MeshLambertMaterial({map:pavement(forest,city)}))
 floor.rotation.x=-PI/2;floor.renderOrder=1;floor.receiveShadow=false;scene.add(floor)
 let b=new Batch(),emit=new Batch(),far=new Batch()
 const luminosity=glow()
 const texts=new Map()
 function sign(x,y,z,side,width,height,text,bg,ink,sub){
   const key=text+bg+sub
   if(!texts.has(key))texts.set(key,placard(text,bg,ink,sub))
   let m=new T.Mesh(new T.PlaneGeometry(width,height),texts.get(key))
   m.position.set(x,y,z);m.rotation.y=side;scene.add(m)
 }
 const palette=forest?[0x386555,0x985134,0x896431,0x898352]:city?[0x2b8394,0xcd533d,0xdba047,0x307d78]:[0x1e6392,0xaa3931,0xe19b28,0x3a736f]
 function hazard(x,y,z,length,dir){
  for(let j=-length/2+.13;j<length/2;j+=.32){
   b.box(x+(dir?0:j),y,z+(dir?j:0),.16,.25,.036,yellow,[0,dir?PI/2:0,-.44,'YXZ'])
  }
 }
 for(const q of walls){
   const {x,z,w,d,h,kind,paint:col,label}=q
   const main=palette[col],side=d>w
   function box(u,y,v,a,f,g,c,rot=[]){b.box(x+u,y,z+v,a,f,g,c,rot)}
   if(kind==='rim'){
     box(0,h/2,0,w,h,d,forest?0x74553a:city?0xc08968:0x7c8b98)
     box(0,h-.16,0,w+.04,.28,d+.04,steel)
     box(0,h+.02,0,w+.08,.1,d+.08,snowColor)
     const l=side?d:w
     for(let k=-l*.5;k<=l*.5;k+=4){
       box(side?0:k,h/2,side?k:0,side?w+.18:.2,h+.13,side?.2:d+.18,0x555f66)
       box(side?0:k,h+.48,side?k:0,.073,1.1,.073,steel)
       box(side?0:k,1.73,side?k:0,side?w+.21:.22,.36,side?.22:d+.21,yellow)
     }
     if(!city)for(let a=0;a<3;a++)box(0,h+.35+.31*a,0,side?.018:l,.018,side?l:.018,steel)
   }
   if(kind==='base'&&city){
     const plaster=[0xe3be90,0xc47752,0xe1d6b5][col]
     box(0,h*.5,0,w,h,d,plaster)
     box(0,.43,0,w+.09,.86,d+.08,0x88624a)
     box(0,h-.05,0,w+.45,.21,d+.45,steel)
     box(0,h+.12,0,w+.48,.12,d+.48,0xd17842)
     box(0,h+.52,0,w-.2,.79,d-.2,plaster)
     box(0,h+.94,0,w-.13,.08,d-.13,0x9e5a39)
     for(let k of [-1,1]){
       // Timber frames, recessed shopfront and striped cloth shades.
       for(let face of [0,1]){
         const l=face?d:w,perp=(face?w:d)*k/2
         const part=(a,y,v,dx,dy,dz,color)=>face?box(perp+v*k,y,a,dz,dy,dx,color):box(a,y,perp+v*k,dx,dy,dz,color)
         part(0,1.17,.022,2.55,2.34,.1,steel)
         part(0,1.08,.09,2.24,2.16,.08,main)
         for(let j=.18;j<2.15;j+=.22)part(0,j,.14,2.22,.026,.035,dark)
         for(let j=-4;j<=4;j++)part(.36*j,2.45,.22,.36,.3,.65,j%2?main:0xffe7c6)
         for(let j of [-1,0,1]){
          const a=j*l*.305
          part(a,h-1.08,.06,1.31,1.46,.14,0x6e4031)
          part(a,h-1.08,.14,1.13,1.28,.04,0x223845)
          part(a,h-1.08,.18,.066,1.36,.07,0xd4966f)
          part(a,h-.84,.18,1.19,.061,.07,0xd4966f)
          part(a,h-1.82,.12,1.55,.13,.38,0x6f4333)
         }
       }
       sign(x+k*w*.35,1.61,z+k*(d/2+.052),k<0?PI:0,1.17,.84,label,'#234653','#ffe2b3','P Y C')
     }
     b.tube(x+1.2,h+1.37,z,.71,1.52,0x303237,[],16)
     for(let f=1;f<=2.06;f+=.24)b.tube(x+1.2,h+f,z,.74,.076,0x181e28,[],16)
     continue
   }
   if(kind==='base'){
     const accent=col===2?0xb67520:main
     box(0,h*.5,0,w,h,d,forest?0xaa865e:0xbdc6c9)
     box(0,.67,0,w+.07,1.34,d+.07,steel)
     box(0,1.52,0,w+.075,.38,d+.075,accent)
     box(0,h-.51,0,w+.08,.66,d+.08,accent)
     box(0,h-.06,0,w+.38,.24,d+.38,dark)
     box(0,h+.1,0,w+.44,.14,d+.44,snowColor)
     for(let k of [-1,1]){
       for(let j of [-1,1]){
        box(k*(w/2-.07),h/2,j*(d/2-.07),.26,h,.26,steel)
        box(k*(w/2-.07),1.5,j*(d/2-.07),.27,.46,.27,yellow)
       }
       let zz=k*d/2
       for(let i=-w/2+.5;i<w/2-.2;i+=.58)box(i,h/2,zz,.036,h-.4,.048,0x8f9da4)
       for(let i=-d/2+.5;i<d/2-.2;i+=.62)box(k*w/2,h/2,i,.048,h-.4,.038,0x98a3ac)
       // segmented metal shutters and light fixtures
       const u=-k*w*.16
       box(u,1.36,zz+.05*k,2.5,2.72,.14,dark)
       box(u,1.28,zz+.13*k,2.19,2.57,.06,0x556679)
       for(let j=.12;j<2.56;j+=.21)box(u,j,zz+.164*k,2.2,.029,.018,0x304055)
       for(let j of [-1,1])box(u+j*1.205,1.4,zz+.13*k,.09,2.8,.12,yellow)
       box(u,2.84,zz+.1*k,1.71,.21,.39,dark)
       emit.box(x+u,2.814,zz+z+.306*k,1.49,.094,.035,0xffdd94)
       const ink=col===0?'#1a527b':col===1?'#9c352e':'#323e49'
       sign(x+k*w*.27,2.73,z+zz+.081*k,k<0?PI:0,1.8,1.24,label,ink,'#eff3f4','RELAY  /  PYC')
       sign(x+k*(w/2+.07),2.76,z,k*PI/2,2.7,1.44,label,ink,'#ffffff',arenas[settings.map].name.toUpperCase())
       for(let j=-1;j<=1;j++){
        let xx=w*.27*j
        box(xx,h-1.28,zz+k*.07,1.4,.65,.12,steel)
        box(xx,h-1.28,zz+k*.145,1.29,.53,.04,0x182f42)
        box(xx,h-1.28,zz+k*.177,.047,.54,.03,0x87929b)
        box(xx,h-.94,zz+k*.16,1.46,.07,.19,snowColor)
       }
       for(let f of [-1,1]){
        box(k*(w/2+.06),h*.5,d*.39*f,.145,h,.17,steel)
        for(let t of [1,2,3,4])box(k*(w/2+.06),t,d*.39*f,.18,.06,.23,0xd4d9d7)
       }
     }
     box(-1,h+.62,.3,2.3,1.2,2.4,0x778695)
     box(-1,h+1.24,.3,2.39,.16,2.52,snowColor)
     for(let i=0;i<6;i++)box(-1,h+.34+i*.13,1.54,1.98,.075,.07,dark)
     b.tube(x+1.8,h+1,z-.7,.155,2.8,steel)
     b.tube(x+1.8,h+2.45,z-.7,.21,.13,dark)
     for(let j=-w/2;j<=w/2;j+=1.3)box(j,h+.55,-d/2+.2,.065,1.1,.055,steel)
     box(0,h+1.1,-d/2+.2,w,.08,.07,steel)
   }
   if(kind==='cargo'){
    const length=side?d:w,across=side?w:d
    const par=(u,y,v,dx,dy,dz,c)=>side?box(v,y,u,dz,dy,dx,c):box(u,y,v,dx,dy,dz,c)
    if(forest){
      // Stacks of cut timber in the logging yard.
      const count=Math.round(across/.53),rows=Math.round(h/.55)
      par(0,h/2,0,length-.2,h-.18,across-.2,0x553b25)
      for(let r=0;r<rows;r++)for(let j=0;j<count;j++){
       const a=across*((j+.5)/count-.5),y=(r+.5)*h/rows
       const x0=side?x+a:x,z0=side?z:z+a
       const axis=side?[PI/2,0,0]:[0,0,PI/2],rad=Math.min(across/count,h/rows)*.5
       const size=length+rnd()*.15
       b.tube(x0,y,z0,rad,size,[0x774427,0x623e27,0x97613a][(r+j)%3],axis,9)
       b.tube(x0,y,z0,rad*.82,size+.016,0xd7a45d,axis,9)
      }
      for(let k of [-1,1])par(k*length*.32,h*.5,0,.135,h+.06,across+.07,steel)
      continue
    }
    par(0,h/2,0,length,h,across,main)
    for(let k of [-1,1]){
     const f=across/2*k,end=length/2*k
     for(let i=-length/2+.22;i<length/2-.15;i+=.34)par(i,h/2,f,.155,h-.24,.096,new T.Color(main).multiplyScalar(.76))
     for(let y of [.1,h-.1])par(0,y,f,length,.15,.1,steel)
     for(let i of [-1,1])par(end,h/2,i*across/2,.16,h,.17,dark)
     for(let i of [-.91,-.28,.28,.91]){
       par(end,h/2,i,.105,h-.14,.064,0xa1adb1)
       for(let y of [.33,1.24,2.23])par(end,y,i,.15,.074,.17,steel)
     }
     for(let y of [.1,h-.1])par(end,y,0,.12,.14,across,steel)
     let sx=side?f+k*.072:0,sz=side?0:f+k*.072
     sign(x+sx,1.64,z+sz,side?k*PI/2:k>0?0:PI,1.75,.8,'PYC','#e6e6df','#24384a',city?'VALLEY  FREIGHT':'ALPINE  FREIGHT')
     par(end+k*.051,1.82,.614,.026,.3,.4,yellow)
     par(end+k*.053,1.73,.614,.03,.066,.4,dark)
    }
    box(0,h+.044,0,w+.13,.12,d+.13,snowColor)
   }
   if(kind==='crate'){
    const parts=Math.round(d/1.66),part=d/parts
    for(let j=0;j<parts;j++){
      let v=-d/2+part*(j+.5)
      box(0,h/2,v,w,h,part-.02,0x596451)
      for(let k of [-1,1]){
       box(k*(w/2-.135),h/2,v,.14,h+.04,part+.065,0x343d3d)
       box(0,h/2,v+k*(part/2-.16),w+.06,h+.04,.126,0x364340)
       box(0,h/2,v+k*.5*part,.51,.3,.04,0xd7d1b5)
       box(0,h/2+.02,v+k*.5*part,.37,.13,.056,0x4a4e4b)
      }
      for(let y of [.11,h-.23,h-.07])box(0,y,v,w+.084,.117,part+.056,dark)
      for(let k of [-1,1])box(k*(w/2-.14),h-.21,v,.148,.24,part+.09,yellow)
      box(0,h+.04,v,w+.07,.087,part+.06,snowColor)
    }
   }
   if(kind==='block'){
    box(0,h/2,0,w,h,d,0x8e9395)
    box(0,.17,0,w+.18,.34,d+.18,0x666f76)
    box(0,h-.19,0,w+.044,.3,d+.044,dark)
    for(let k of [-1,1])hazard(x+(side?(w/2+.042)*k:0),h-.19,z+(!side?(d/2+.042)*k:0),side?d:w,side)
    box(0,h+.012,0,w+.05,.08,d+.05,snowColor)
   }
 }
 // Radio masts, service gantries, satellite dishes and suspended wind flags.
 function mast(x,z,height){
  const lvl=8
  const pt=(i,j)=>[x+Math.cos(j*TAU/3)*(1.7-i*.163),i*height/lvl,z+Math.sin(j*TAU/3)*(1.7-i*.163)]
  for(let i=0;i<lvl;i++){
   const color=i%2?0xc84330:0xd9e3e4
   for(let j=0;j<3;j++){
    far.line(pt(i,j),pt(i+1,j),.105,color)
    far.line(pt(i,j),pt(i+1,j+1),.056,color)
    far.line(pt(i,j),pt(i,j+1),.067,color)
   }
  }
  far.tube(x,height+1,z,.055,3,dark);emit.orb(x,height+2.6,z,.32,.38,.32,0xff4939)
  for(let j of [-1,1])far.line([x,height*.69,z],[x+j*7,0,z+3],.022,steel)
 }
 if(winter){mast(7,-26,17);mast(-16,26.5,19);mast(-31,-10,16)}
 for(let k of [-1,1]){
   if(winter){
   const x=-k*9.9,z=-k*27
   far.box(x,3,z,8,6,5,steel)
   far.tube(x,6.8,z,.4,2,dark)
   let vec=V(.46*k,.73,.49*k).normalize(),p=V(x,7.35,z),e=p.clone().addScaledVector(vec,1.15)
   far.line(p.toArray(),e.toArray(),.45,0xd8e4ea,28,6.4)
   far.line(e.toArray(),e.clone().addScaledVector(vec,.16).toArray(),2.88,steel,28)
   far.line(e.toArray(),e.clone().addScaledVector(vec,.2).toArray(),2.78,0x939ea6,28)
   far.line(e.toArray(),e.clone().addScaledVector(vec,2.1).toArray(),.08,dark)
   }
   const a=-7.97*k,bx=12.8*k,h=6.9
   for(let x0 of [a,bx])b.tube(x0,h*.5,k*13,.064,h,steel)
   const point=t=>[a+(bx-a)*t,h-1.13*Math.sin(PI*t),13*k+.16*Math.sin(PI*t)]
   for(let i=0;i<34;i++){
     const j=i/34
     b.line(point(j),point(j+1/34),.016,dark)
     if(i%2===0){
      let [fx,fy,fz]=point(j)
      b.box(fx,fy-.21,fz+.03,.37,.48,.03,[0x2570aa,0xe7e4ce,0xc74035,0x328169,0xe9ac32][i%5],[rnd()*.24,0,(j-.5)*.33*k])
     }
   }
   for(let off of [-18,0,18]){
     let x=k*23.9,z=off
     b.tube(x,3.65,z,.082,7.3,steel)
     b.box(x,7.25,z,.32,.68,1.52,dark)
     for(let l of [-1,0,1])emit.box(x-k*.17,7.24,z+l*.47,.028,.49,.39,0xffecbf)
   }
 }
 if(forest){
   for(const wall of walls){
     if(wall.kind==='rim')continue
     for(let j=0;j<48;j++){
       const r=rnd(),v=j%2?1:-1
       const x=j%4<2?wall.l+r*wall.w:wall.x+v*(wall.w*.5+r*.39)
       const z=j%4<2?wall.z+v*(wall.d*.5+r*.39):wall.n+r*wall.d
       const h=.11+rnd()*.37
       b.box(x,h*.34,z,.055,h,.045,[0x6f7e31,0x49521f,0x9b9943][j%3],[r-.5,r*6,rnd()-.5])
     }
   }
 }
 for(let i=0;i<(forest?110:70);i++){
   let a=rnd()*TAU,sr=29+rnd()*11,x=Math.sin(a)*sr,z=Math.cos(a)*sr
   if(Math.abs(x)<25&&Math.abs(z)<25)continue
   const h=(4+rnd()*7)*(forest?1.65:1)
   if(city){
     far.tube(x,h*.32,z,.18,h*.68,0x634028)
     for(let j=0;j<4;j++)far.orb(x+rnd()*3-1.5,h*(.51+j*.1),z+rnd()*3-1.5,4,3.4,4,[0x445d2b,0x517035,0x699541,0x84a848][j],[],6)
     continue
   }
   far.tube(x,h*.36-1,z,.2,h*.91,dark)
   for(let j=0;j<3;j++){
    let size=(1-j*.19)*h*.219
    far.tube(x,h*(.26+.18*j),z,size,h*.42,forest?0x1f422b:0x31464b,[],8,0)
    far.tube(x,h*(.30+.18*j),z,size*.87,h*.39,forest?[0x345c2e,0x476c30,0x65813b][j]:0xc4d4e2,[],8,0)
   }
 }
 const metal=new T.MeshLambertMaterial({vertexColors:true,map:grain()})
 let map=b.build(metal);map.castShadow=map.receiveShadow=true;scene.add(map)
 scene.add(far.build(new T.MeshLambertMaterial({vertexColors:true})))
 scene.add(emit.build(new T.MeshBasicMaterial({vertexColors:true})))
 const snowGeo=new T.BufferGeometry(),flakes=new Float32Array(630*3)
 for(let i=0;i<flakes.length;i+=3){flakes[i]=rnd()*50-25;flakes[i+1]=rnd()*12;flakes[i+2]=rnd()*50-25}
 snowGeo.setAttribute('position',new T.BufferAttribute(flakes,3))
 const snow=new T.Points(snowGeo,new T.PointsMaterial({size:.094,transparent:true,map:luminosity,opacity:.84,depthWrite:false}))
 scene.add(snow)
 return {sky,sun,update(t,camera){
   sky.position.copy(camera.position)
   snow.visible=winter&&settings.quality!==0
   if(!snow.visible)return
   let attr=snowGeo.attributes.position
   for(let i=0;i<flakes.length;i+=3){
     flakes[i]-=.78*t;flakes[i+1]-=t*(.85+(i%13)*.084)
     if(flakes[i]<-25)flakes[i]+=50
     if(flakes[i+1]<0)flakes[i+1]+=12
   }
   attr.needsUpdate=true
 }}
}
