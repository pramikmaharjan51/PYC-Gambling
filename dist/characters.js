import * as T from './lib/three.module.min.js'
import {Batch,V} from './model.js'
const pi=Math.PI,up=V(0,1,0)
const ink=0x151719,rim=0x363a3d,gunmetal=0x474f53,brass=0xb5904c,cord=0x241f1d
export const wardrobe=[
 {name:'Ridge',skin:0xad6f46,hair:0x80351d,shirt:0x633725,pants:0x343834,cloth:0x615444,boot:0x493327,sleeve:0x74462d},
 {name:'Flint',skin:0xb17456,hair:0xb82331,shirt:0x22282e,pants:0x273240,cloth:0x313945,boot:0x1e2025,sleeve:0x965637},
 {name:'Slate',skin:0x996246,hair:0x352e29,shirt:0x6c594c,pants:0x383737,cloth:0x49423f,boot:0x2b2520,sleeve:0x655347}
]
// Contoured cross sections form a continuous surface. Each profile is a series
// of heights, half-widths, depths and optional offsets, from bottom to top.
export function form(b,sections,color,sides=12,wrinkle=0,pos=[0,0,0],rot=[],power=1){
 const points=[],uv=[],indices=[]
 const spow=n=>Math.sign(n)*Math.pow(Math.abs(n),power)
 for(let j=0;j<sections.length;j++){
  let [y,w,d=w,z=0,x=0]=sections[j]
  for(let i=0;i<sides;i++){
   const a=i*pi*2/sides,k=1+wrinkle*(.6*Math.sin(3*a+1.73*j)+.4*Math.sin(6*a-j*1.2))
   points.push(x+spow(Math.sin(a))*w*k,y+wrinkle*.078*Math.sin(2*a+2*j),z-spow(Math.cos(a))*d*k)
   uv.push(i/sides*1.7,(y-sections[0][0])*3.7)
   if(j){
    const h=j*sides+i,f=j*sides+(i+1)%sides
    indices.push(h-sides,h,f,f,f-sides,h-sides)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 b.add(g.toNonIndexed(),pos,[1,1,1],color,rot,1)
 return b
}
function limb(batch,start,end,sizes,color,sides=10,wrinkle=.047){
 const delta=V(...end).sub(V(...start)),length=delta.length(),q=new T.Quaternion().setFromUnitVectors(up,delta.normalize())
 form(batch,sizes.map(([f,r,d])=>[f*length,r,d??r]),color,sides,wrinkle,start,q)
}
const prism=(b,x,y,z,w,h,d,c)=>form(b,[[-h*.51,.003,.003],[-h*.47,w*.45,d*.46],[-h*.31,w*.5,d*.5],[h*.31,w*.5,d*.5],[h*.46,w*.45,d*.46],[h*.51,.003,.003]],c,10,.027,[x,y,z],[],.57)

const patterns=[{}, {shirt:0x344737,pants:0x333e2b,cloth:0x637153,sleeve:0x586446}, {shirt:0xa3a69f,pants:0x464f5d,cloth:0x6a7681,sleeve:0x9ca8ac}]
export const uniform=(id,style)=>({...wardrobe[id],...patterns[style]})
export function expression(rig,t,strain=0){
 const {gaze,lids,id}=rig.userData
 if(!gaze)return
 const glance=Math.sin(t*1.24+id)
 gaze.position.x=.0028*Math.tanh(glance*5)
 gaze.position.y=.112+Math.cos(t*1.1)*.0009
 const blink=Math.max(0,1-Math.abs((t+id*.8)%3.86-1.64)*12)
 lids.scale.y=.025+blink*.88+Math.min(.44,strain)
 gaze.scale.y=1-.84*blink
}
function visage(b,id,s,detail){
 const face=s.skin,hair=s.hair,brow=0x372418
 // Face is built around cheekbones, jaw, temples, sockets, chin and a nasal bridge.
 form(b,[[.004,.024,.04,-.042],[.016,.051,.062,-.028],[.043,.072,.077,-.012],[.078,.083,.09,-.002],[.106,.086,.089],[.121,.085,.085],[.133,.085,.094],[.163,.082,.095,.005],[.187,.074,.086,.006],[.211,.049,.062,.005],[.221,.004,.01]],face,detail?26:14,0,[0,0,0],[],.88)
 for(let k of [-1,1]){
  b.orb(k*.085,.092,.002,.029,.061,.038,face,[],8)
  if(detail)b.orb(k*.093,.09,-.006,.012,.033,.018,0x754431)
  b.orb(k*.034,.127,-.086,.057,.013,.013,brow,[0,k*-.2,k*.21],8)
  b.orb(k*.033,.112,-.082,.048,.016,.016,0x5d3d2e,[0,-k*.25,k*.08],8)
  if(id===1){
   b.orb(k*.037,.111,-.088,.073,.047,.032,ink,[0,-k*.36,k*.09],10)
   b.line([k*.069,.113,-.079],[k*.09,.118,.015],.005,rim,5)
   b.line([k*.013,.118,-.105],[k*.045,.123,-.097],.0014,0x90becb,5)
   b.tube(k*.093,.065,.001,.006,.017,brass)
  }else{
   b.orb(k*.033,.112,-.088,.036,.012,.011,0xb7a594,[0,-k*.25,0],10)
  }
 }
 form(b,[[.069,.012,.011,-.091],[.077,.016,.018,-.094],[.086,.012,.015,-.098],[.126,.008,.009,-.088],[.135,.004,.005,-.084]],face,10)
 b.orb(0,.05,-.091,.061,.006,.006,0x54312a)
 if(detail)b.orb(0,.044,-.09,.046,.008,.008,0xa3634a)
 if(id===0){
  // Tapered beard, swept hair, tied knot.
  form(b,[[-.098,.012,.012,-.102],[-.084,.036,.026,-.097],[-.032,.066,.054,-.084],[.009,.078,.071,-.062],[.049,.074,.07,-.032],[.074,.074,.045,-.025]],hair,16,.068)
  for(let k of [-1,1]){
    b.line([0,.064,-.111],[k*.05,.047,-.104],.012,0x542014,7,.71)
    b.line([k*.065,.017,-.052],[k*.078,.122,-.037],.019,hair,8,.61)
  }
  if(detail)for(let i=-4;i<=4;i++)b.line([i*.012,.023,-.129+Math.abs(i)*.005],[i*.007,-.08+Math.abs(i)*.005,-.114],.004,i%2?0x6a3119:0x9e4a20,6,.22)
  b.orb(0,.205,.122,.108,.106,.105,hair)
  b.orb(0,.118,.069,.171,.172,.139,hair)
  b.tube(0,.19,.097,.04,.044,cord,[pi/2,0,0])
 }else if(id===1){
   b.line([-.019,.119,-.103],[.019,.119,-.103],.005,gunmetal)
   form(b,[[.167,.014,.087],[.211,.026,.106,.008],[.271,.023,.143,.028],[.302,.018,.15,.047],[.324,.004,.127,.082]],hair,14,.041)
   for(let k of [-1,1])for(let j=-3;j<4;j++){
    let z=j*.028
    b.line([k*.012,.204,z],[k*.017,.313-z*.18,z*1.45+.056],.01,(j%2?0xb62c33:0xe84c41),7,.28)
   }
 }else{
   // A close-cut, swept top with grey temples and trimmed stubble.
   for(let k of [-1,1]){
    b.orb(.078*k,.148,.015,.028,.065,.127,0x4c4846,[],8)
    b.line([.078*k,.175,-.044],[.074*k,.13,-.04],.009,0x897769,6,.36)
    b.line([k*.068,.049,-.047],[k*.042,.023,-.075],.012,0x47362b,6,.98)
   }
   b.orb(0,.015,-.078,.092,.037,.042,0x513c32)
 }
 if(id!==1){
  form(b,[[.146,.082,.078,.025],[.17,.088,.095,.01],[.197,.083,.098,.012],[.225,.064,.079,.017],[.238,.012,.048,.018]],hair,16,.047)
  if(detail)for(let i=-4;i<=4;i++)b.line([i*.014,.184,-.082+.002*i*i],[i*.013+.012,.224-.001*i*i,.036],.009,i%2?hair:0x533226,7,.55)
 }
}
export function soldier(team,mats,id=2,detail=false,style=0){
 const rig=new T.Group(),upper=new T.Group(),head=new T.Group(),legs=[],shins=[],feet=[],arms=[]
 const outfit=uniform(id,style),{shirt,pants,cloth,skin,boot}=outfit
 const accent=team?0xd74d39:0x258abb,heavy=id===0,punk=id===1
 const b=new Batch(),beads=new Batch(),face=new Batch()
 const size=heavy?1.12:punk?.9:1
 form(b,[[.815,.105,.112],[.874,.161,.136],[.93,.169,.129],[1.006,.154,.106]],pants,14,.043)
 form(b,[[.948,.167,.119],[.972,.178,.133],[1.015,.179,.129],[1.041,.167,.12],[1.081,.171,.112],[1.139,.162,.112],[1.21,.174,.126],[1.31,.193,.139,-.013],[1.365,.202,.139,-.017],[1.402,.207,.123,-.01],[1.431,.189,.099],[1.475,.087,.091,-.017],[1.478,.062,.068,-.018]],shirt,detail?24:14,.048)
 form(b,[[1.407,.085,.078],[1.466,.067,.068,-.01],[1.525,.063,.067,-.026],[1.578,.061,.073,-.039]],skin)
 form(b,[[1.422,.126,.118,-.008],[1.453,.11,.096,-.013],[1.495,.103,.087,-.013],[1.505,.078,.07,-.02]],heavy?0x443a2c:cloth,14,.053)
 form(b,[[.931,.174,.13],[.943,.179,.136],[.99,.172,.132],[.998,.16,.124]],cord,16,.01)
 b.box(0,.963,-.139,.095,.052,.018,brass)
 b.box(0,.963,-.149,.071,.035,.01,cord)
 if(heavy){
  // A split leather mantle and a long draped back panel.
  form(b,[[.611,.222,.024,.248],[.648,.238,.037,.242],[.865,.213,.041,.19],[1.115,.188,.033,.161],[1.362,.219,.042,.126],[1.46,.147,.034,.067]],0x364237,18,.091)
  for(let k of [-1,1]){
   b.line([k*.156,1.423,-.091],[-k*.14,1.037,-.119],.024,0x392316,8)
   b.line([k*.15,1.425,-.115],[k*.101,1.365,-.15],.023,brass)
   b.orb(k*.197,1.403,.006,.22,.15,.293,0xbda884,[0,0,-k*.26],10)
   if(detail)for(let j=0;j<12;j++){
    const a=pi*j/11
    b.line([k*(.178+.084*Math.sin(a)),1.435,.11*Math.cos(a)],[k*(.174+.124*Math.sin(a)),1.31+.026*Math.sin(5*j),.146*Math.cos(a)],.031,j%2?0xdbc5a5:0x9b8569,6,.21)
   }
  }
  b.orb(0,1.25,-.173,.071,.075,.018,brass)
 }else{
  // Textured seam piping, shirt opening, jacket panels and breast pockets.
  for(let k of [-1,1]){
   b.line([k*.071,1.451,-.087],[k*.021,1.251,-.154],.012,cloth,7)
   b.line([k*.02,1.25,-.149],[k*.019,.99,-.128],.007,cord,7)
   prism(b,k*.103,1.273,-.126,.104,.094,.029,cloth)
   b.line([k*.05,1.304,-.142],[k*.141,1.3,-.137],.007,shirt,7)
   if(detail)for(let i=0;i<5;i++)b.orb(.006,1.04+i*.041,-.135,.01,.01,.006,brass)
  }
  if(punk){
    b.line([-.146,1.423,-.102],[.124,1.026,-.113],.024,0x101319)
    b.line([-.11,1.367,-.154],[-.049,1.282,-.156],.022,brass)
  }
 }
 for(let k of [-1,1]){
  prism(b,k*.172,.926,.025,.094,.148,.139,cloth)
  prism(b,k*.183,.962,.021,.097,.05,.148,cord)
  b.line([k*.095,1.393,.095],[k*.104,1.005,.105],.019,cord,8)
 }
 if(!heavy){
  prism(b,0,1.235,.149,.256,.338,.126,cloth)
  for(let i=0;i<3;i++)b.box(0,1.136+i*.061,.214,.19,.013,.008,cord)
 }
 beads.box(0,1.333,heavy?.168:.219,.141,.023,.008,accent)
 // Torso turns from the pelvis. Keep the head an independent pivot.
 const body=b.build(mats.jacket),teamColor=beads.build(mats.flat)
 body.scale.x=teamColor.scale.x=size
 upper.add(body,teamColor)
 visage(face,id,outfit,detail);head.add(face.build(mats.skin));head.position.set(.028,1.504,-.053)
 head.scale.setScalar(1.085);upper.add(head)
 let gaze,lids
 if(id!==1){
  const pupils=new Batch(),covers=new Batch()
  for(const side of [-1,1]){
   pupils.orb(side*.031,0,-.094,.012,.012,.006,ink)
   if(detail)pupils.orb(side*.03,.002,-.097,.003,.003,.002,0xddfaff)
   covers.orb(side*.033,0,-.097,.038,.018,.007,skin,[0,-side*.25,0],8)
  }
  gaze=pupils.build(mats.skin);lids=covers.build(mats.skin)
  gaze.position.y=lids.position.y=.112;lids.scale.y=.025
  head.add(gaze,lids)
 }
 for(let k of [-1,1]){
  const hand=new T.Group(),s=new Batch(),patch=new Batch(),armColor=punk?skin:shirt
  const shoulder=[k*.199*size,1.359,-.016]
  const elbow=detail?[k*(.278*size),1.072,.023]:k<0?[-.22,1.113,-.171]:[.292,1.107,-.054]
  const wrist=detail?[k*(.299*size),.841,-.048]:k<0?[.048,1.329,-.458]:[.135,1.315,-.229]
  const a=V(...shoulder),e=V(...elbow),w=V(...wrist)
  limb(s,shoulder,elbow,[[-.2,.019],[-.11,.078],[.03,.093],[.2,.094],[.42,.084],[.57,.085],[.66,.075],[.83,.077],[.94,.065],[1.11,.055]],armColor,detail?15:9,punk?.016:.065)
  limb(s,shoulder,elbow,[[.32,.095],[.36,.096],[.506,.092],[.53,.085]],accent,11,.024)
  if(punk)limb(s,shoulder,elbow,[[.55,.085],[.61,.086],[.65,.078]],ink,11,.017)
  limb(s,elbow,wrist,[[-.18,.045],[-.02,.066],[.19,.073],[.3,.068],[.39,.066],[.49,.059],[.69,.06],[.84,.051],[.93,.048],[1,.043]],armColor,detail?14:9,punk?.018:.079)
  limb(s,elbow,wrist,[[.75,.057],[.8,.06],[.978,.056],[1.04,.044]],punk?0x22272e:cloth)
  limb(s,elbow,wrist,[[.827,.061],[.872,.061]],heavy?brass:ink,10,0)
  s.orb(...e.toArray(),.132,.124,.133,punk?skin:cloth)
  const palm=detail?w.clone().add(V(0,-.046,-.024)):w.clone().add(V(.018,.011,-.036))
  s.orb(...palm.toArray(),detail?.077:.098,detail?.113:.108,.115,cord,[],9)
  for(let i=0;i<(detail?4:2);i++){
    let p=palm.clone().add(detail?V(0,-.044,(i-1.5)*.021):V(0,.022,-i*.026))
    s.line(p.toArray(),p.clone().add(detail?V(-k*.018,-.048+.007*Math.abs(1.5-i),-.01):V(.027,.012,-.019)).toArray(),detail?.013:.021,ink,6,.79)
  }
  if(detail)s.orb(palm.x-k*.027,palm.y,palm.z-.042,.031,.064,.045,ink)
  // Localize each arm at the shoulder for the idle and movement animation.
  const mesh=s.build(mats.jacket);mesh.position.copy(a).multiplyScalar(-1);hand.position.copy(a);hand.add(mesh)
  upper.add(hand);arms.push(hand)
 }
 const tool=new T.Group()
 if(!detail){
  const g=new Batch()
  g.line([.161,1.378,-.067],[.094,1.406,-.642],.044,ink,10,.79)
  g.box(.117,1.394,-.359,.072,.085,.371,0x262a2f)
  g.box(.122,1.303,-.356,.054,.142,.077,ink,[-.19,0,0])
  g.tube(.119,1.47,-.352,.032,.178,0x1d2022,[pi/2,-.09,0],12)
  g.line([.094,1.401,-.596],[.068,1.403,-.836],.021,0x1c2126,9)
  for(let j=0;j<6;j++)g.box(.099,1.434,-.464-.023*j,.066,.025,.012,gunmetal)
  tool.add(g.build(mats.jacket));upper.add(tool)
 }
 rig.add(upper)
 for(let k of [-1,1]){
  let leg=new T.Group(),shin=new T.Group(),foot=new T.Group(),th=new Batch(),calf=new Batch(),shoe=new Batch()
  let side=k*.009
  form(th,[[-.443,.072,.082],[-.402,.089,.09],[-.37,.087,.095],[-.331,.095,.098],[-.283,.09,.102],[-.182,.112,.117,0,side],[-.116,.115,.122],[-.043,.116,.121],[.016,.105,.119],[.068,.078,.075]],pants,detail?16:10,.054)
  if(id!==2){
   prism(th,k*.092,-.213,.007,.059,.146,.156,cloth)
   prism(th,k*.099,-.164,.01,.062,.064,.166,punk?brass:cord)
   th.line([0,-.298,.006],[0,-.274,.006],.107,cord,11)
  }
  form(calf,[[-.345,.059,.064],[-.319,.072,.083],[-.27,.08,.082,.006],[-.241,.071,.081,.01],[-.178,.088,.094,.021],[-.127,.089,.097,.016],[-.056,.078,.09],[.011,.085,.089],[.038,.078,.079],[.063,.061,.067]],pants,detail?15:10,.058)
  if(id!==2){
   calf.orb(0,.004,-.075,.139,.168,.071,cloth,[],9)
   calf.orb(0,.013,-.095,.116,.127,.049,0x20242a,[],9)
  }
  form(shoe,[[-.091,.052,.124,-.053],[-.075,.079,.156,-.055],[-.045,.078,.157,-.054],[-.025,.076,.146,-.052],[.003,.075,.113,-.021],[.043,.076,.081,.002],[.084,.073,.077],[.11,.081,.081],[.133,.077,.076],[.138,.063,.062]],boot,14,.025,[0,0,0],[],.78)
  form(shoe,[[-.101,.068,.14,-.052],[-.098,.081,.155,-.056],[-.071,.081,.159,-.057],[-.064,.073,.151,-.057]],ink,13,0,[0,0,0],[],.75)
  if(detail)for(let j=0;j<4;j++)shoe.line([-.047,.021+j*.018,-.083],[.047,.026+j*.018,-.083],.003,cord,5)
  foot.add(shoe.build(mats.jacket));shin.add(calf.build(mats.jacket),foot);leg.add(th.build(mats.jacket),shin)
  leg.position.set(k*.104*size,.884,0);shin.position.y=-.403;foot.position.y=-.383
  leg.rotation.z=k*.115;foot.rotation.y=-k*.104
  legs.push(leg);shins.push(shin);feet.push(foot);rig.add(leg)
 }
 rig.userData={upper,legs,shins,feet,head,arms,tool,id,gaze,lids,style}
 return rig
}
