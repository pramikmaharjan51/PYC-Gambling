import * as T from './lib/three.module.min.js'
import {Batch,grain} from './model.js'
import {arms} from './match.js'
const PI=Math.PI,ax=[PI/2,0,0],side=[0,0,PI/2]
const shadow=0x10171f,rubber=0x20272e,alloy=0x465461,edge=0x6b7781,hinge=0x2d3740,canvas=0x35424b
const accents=[0xf5aa29,0x25c9c0,0xeee8d6,0xfd5124,0xf9bd4f]
export function materials(){
 const map=grain(true)
 return {view:new T.MeshPhongMaterial({vertexColors:true,map,specular:0x55606c,shininess:24}),
 suit:new T.MeshLambertMaterial({vertexColors:true,map}),flat:new T.MeshBasicMaterial({vertexColors:true})}
}
// Original first-person props, all in camera space. Forward is local -Z.
export function prop(id,mats){
 const root=new T.Group(),b=new Batch(),hands=new Batch(),glint=new Batch()
 const tint=accents[id],compact=id===4,long=id===2,heavy=id===3
 const body=[0x3a4752,0x263139,0xb9b6a6,0x69453b,0x343e46][id]
 const len=[.53,.37,.68,.52,.225][id],width=heavy?.096:compact?.068:.084
 const back=compact?.067:.23,r=width/2
 const box=(...a)=>b.box(...a)
 box(0,0,(-len*.69+back)/2,width,.106,len*.69+back,body,[],.009)
 box(0,.038,(-len*.71+back)/2,width+.008,.045,len*.71+back+.006,alloy,[],.006)
 box(0,-.008,-len*.65,width*.9,.087,len*.69,hinge,[],.008)
 b.tube(0,0,-len,.021,.135,shadow,ax,16)
 b.tube(0,0,-len-.064,long?.032:.025,long?.24:.07,alloy,ax,16)
 if(heavy)b.tube(0,-.043,-len*.71,.022,len*.65,alloy,ax)
 if(!compact){
  box(0,-.053,.306,.089,.145,.276,rubber,[],.018)
  box(0,.007,.326,.094,.062,.232,hinge,[],.012)
  box(0,-.036,.21,.092,.096,.026,shadow,[],.007)
  for(let j=0;j<5;j++)box(0,-.014,.235+j*.022,.099,.023,.008,rubber)
 }
 box(0,-.109,.065,.065,.167,.083,rubber,[-.18,0,0],.01)
 box(0,-.135,-.11,.067,.196,.096,shadow,[.13,0,0],.009)
 for(let k of [-1,1]){
  box(k*(r+.002),-.003,.04,.011,.076,back+.061,hinge,[],.005)
  box(k*(r+.008),.005,.024,.006,.031,.109,shadow,[],.002)
  box(k*(r+.012),.008,.025,.004,.012,.083,edge)
  box(k*(r+.01),-.026,-.007,.004,.005,.14,tint)
  if(!compact)box(k*(r+.01),-.01,.163,.012,.055,.079,alloy,[],.005)
  for(let j=0;j<(compact?3:6);j++){
   const z=back-.017-j*.014
   box(k*(r+.009),.03,z,.009,.04,.005,shadow,[.31,0,0])
  }
  for(let j=0;j<(compact?2:8);j++){
   const z=-.139-j*(len-.14)/8
   box(k*r,.003,z,.008,.048,.017,shadow,[-.18,0,0],.003)
   box(k*(r-.002),.045,z,.012,.008,.024,edge)
  }
  for(let j of [-.095,.095,.164]){
   if(j>back)continue
   b.tube((r+.009)*k,-.015,j,.008,.014,edge,side,9)
   b.tube((r+.01)*k,-.015,j,.004,.016,shadow,side,6)
  }
 }
 box(0,.063,(-len*.75+back)/2,.054,.016,len*.75+back,shadow)
 for(let z=-len*.76;z<back;z+=.021)box(0,.075,z,.066,.012,.013,alloy,[],.002)
 for(let z of [-len*.8,-len*.82])box(0,.012,z,width+.014,.094,.008,tint,[],.003)
 // Open reflex frame; clear aperture around the HUD reticle.
 if(compact){
  box(0,.087,-.18,.012,.023,.014,shadow)
  for(let k of [-1,1])box(.022*k,.087,.054,.014,.024,.028,rubber)
  glint.box(0,.094,-.172,.008,.007,.003,tint)
 }else if(long){
  box(0,.09,.04,.072,.041,.193,shadow,[],.004)
  b.tube(0,.158,.015,.052,.318,rubber,ax,28)
  for(let z of [-.136,-.077,.111,.17]){
    b.tube(0,.158,z,.061,.035,hinge,ax,28)
    b.tube(0,.158,z+.015,.062,.005,edge,ax,28)
  }
  b.tube(0,.158,.191,.059,.017,shadow,ax,32)
  b.tube(0,.158,.2,.048,.004,0x16394c,ax,32)
  glint.orb(-.022,.176,.203,.023,.01,.004,0x498493,[],8)
  b.tube(0,.215,.012,.029,.042,alloy,[],16)
  b.tube(.051,.158,.012,.026,.036,alloy,side,16)
 }else{
  const zz=-.026
  box(0,.086,zz,.091,.027,.144,shadow,[],.006)
  box(0,.097,zz,.078,.014,.13,alloy,[],.004)
  const l=.054
  for(let k of [-1,1]){
   box(k*.044,.129,zz,.014,.07,l,rubber,[],.004)
   box(k*.035,.17,zz,.014,.032,l,rubber,[0,0,k*.75],.003)
   box(k*.045,.12,zz+l*.5,.013,.041,.008,alloy,[],.003)
   b.tube(k*.051,.092,zz,.019,.024,hinge,side,16)
   b.tube(k*.063,.092,zz,.012,.005,edge,side,16)
   glint.box(k*.029,.095,zz+.073,.011,.004,.002,tint)
  }
  box(0,.18,zz,.056,.014,l,hinge,[],.006)
  box(0,.184,zz-.008,.036,.008,l*.53,alloy)
  box(0,.087,.155,.081,.019,.05,rubber,[],.003)
  glint.box(0,.088,.1807,.035,.005,.002,tint)
 }
 const wrist=compact?-.048:-Math.max(.26,len*.59)
 const glove=0x222c35
 // Cloth sleeves, cuffs and curled gloved fingers.
 hands.line([-.425,-.49,.23],[-.106,-.112,wrist+.07],.106,canvas,14,.74)
 hands.line([-.159,-.168,wrist+.127],[-.109,-.104,wrist+.058],.091,rubber,14,.94)
 hands.line([-.148,-.158,wrist+.108],[-.139,-.145,wrist+.098],.092,tint,14)
 hands.orb(-.07,-.059,wrist,.155,.151,.201,glove,[0,-.19,.2],16)
 for(let i=0;i<4;i++){
   let z=wrist-.064+i*.039
   hands.orb(-.043,-.071,z,.131,.082,.051,rubber,[0,.06,-.24])
   hands.orb(-.086,-.041,z,.093,.078,.054,0x39434b,[],12)
   hands.orb(-.11,-.037,z,.038,.035,.035,shadow)
 }
 hands.orb(-.073,.003,wrist+.047,.065,.067,.147,0x36414a,[.4,.1,0],14)
 hands.orb(-.069,.023,wrist+.002,.061,.052,.07,glove)
 hands.line([.17,-.31,.34],[.035,-.127,.102],.105,canvas,14,.77)
 hands.orb(.012,-.114,.076,.147,.139,.149,glove)
 root.add(b.build(mats.view),glint.build(mats.flat))
 const arm=hands.build(mats.suit);root.add(arm)
 root.userData={arm,aimY:compact?.109:long?.158:.14,tip:-len-.1}
 return root
}
export function soldier(team,mats){
 const rig=new T.Group(),upper=new T.Group(),legs=[],shins=[]
 const cloth=team?0x6a4442:0x3a5366,vest=team?0x473939:0x283541,accent=team?0xe8432b:0x1da9df
 const b=new Batch(),lit=new Batch()
 // Shoulder yoke and layered winter vest.
 b.orb(0,1.199,.02,.595,.752,.42,cloth)
 b.box(0,1.25,0,.486,.48,.39,vest,[],.068)
 b.box(0,1.22,.218,.374,.47,.19,rubber,[],.05)
 b.box(0,1.24,.298,.34,.33,.08,cloth,[],.03)
 for(let i=0;i<3;i++)b.box(0,1.16+i*.07,.344,.31,.027,.019,vest)
 b.tube(0,.97,0,.248,.1,shadow,[],12)
 b.orb(0,1.47,0,.46,.173,.42,vest)
 b.orb(0,1.635,-.05,.343,.397,.35,shadow)
 b.orb(0,1.74,-.051,.414,.279,.435,vest,[],12)
 b.box(0,1.696,-.134,.368,.16,.292,shadow,[],.052)
 b.box(0,1.696,-.161,.333,.112,.286,0xd68226,[],.041)
 lit.box(0,1.707,-.305,.208,.018,.008,0xffb74a)
 b.box(0,1.59,-.172,.213,.132,.127,rubber,[],.027)
 b.box(0,1.84,-.194,.114,.057,.1,alloy)
 b.box(0,1.65,.119,.29,.096,.084,accent)
 lit.box(0,1.338,.345,.271,.049,.015,accent)
 for(let s of [-1,1]){
  b.orb(s*.19,1.648,-.036,.078,.211,.171,hinge)
  b.box(s*.153,1.387,.036,.083,.214,.402,rubber,[],.022)
  b.orb(s*.277,1.356,0,.227,.279,.24,cloth)
  b.line([s*.262,1.347,-.014],[s*.297,1.154,-.134],.113,cloth,9,.9)
  b.line([s*.279,1.34,-.04],[s*.291,1.26,-.094],.122,accent,9)
  b.line([s*.29,1.165,-.115],[s<0?.1:.165,1.36,s<0?-.513:-.3],.088,cloth,9,.8)
  b.orb(s<0?.1:.165,1.36,s<0?-.513:-.3,.157,.182,.195,shadow)
  b.box(s*.17,1.106,-.19,.133,.208,.112,hinge,[],.02)
  b.box(s*.235,.97,0,.124,.17,.17,rubber,[],.02)
 }
 b.box(.143,1.416,-.37,.104,.14,.598,shadow)
 b.box(.143,1.445,-.489,.109,.09,.366,alloy)
 b.box(.143,1.487,-.29,.07,.117,.154,rubber)
 b.tube(.143,1.437,-.747,.039,.224,shadow,ax,8)
 b.line([-.185,1.38,.235],[-.247,1.863,.308],.009,0x29303c,5)
 upper.add(b.build(mats.suit),lit.build(mats.flat))
 rig.add(upper)
 for(let i of [-1,1]){
  let leg=new T.Group(),shin=new T.Group(),th=new Batch(),calf=new Batch()
  th.line([0,0,0],[0,-.414,.01],.144,cloth,10,.78)
  th.box(i*.081,-.22,.04,.122,.201,.204,vest,[],.02)
  th.tube(0,-.31,0,.122,.054,rubber)
  calf.line([0,.02,0],[0,-.34,.017],.12,cloth,9,.75)
  calf.orb(0,0,-.069,.183,.185,.13,hinge)
  calf.tube(0,-.263,.02,.117,.185,rubber)
  calf.box(0,-.372,-.048,.206,.14,.32,shadow,[],.036)
  shin.add(calf.build(mats.suit));leg.add(th.build(mats.suit),shin)
  leg.position.set(i*.145,.88,0);shin.position.y=-.435
  legs.push(leg);shins.push(shin);rig.add(leg)
 }
 rig.userData={upper,legs,shins}
 return rig
}
export function pickup(kind,id,mat){
 let g=new Batch(),c=kind?[0x37d4ad,0x5acbff,0x65a8ff][id]:accents[id]
 if(kind){
  g.box(0,0,0,.47,.333,.15,hinge,[],.035)
  g.box(0,.175,0,.182,.06,.12,rubber)
  for(const k of [-1,1]){
   g.box(.172*k,0,0,.038,.343,.16,c)
   if(!id){
    g.box(0,0,.08*k,.18,.06,.027,c)
    g.box(0,0,.08*k,.06,.18,.027,c)
   }else{
    g.box(0,0,.08*k,.15,.15,.025,c,[0,0,.785])
    g.box(0,0,.1*k,.07,.07,.025,shadow,[0,0,.785])
   }
  }
 }else{
  let l=[.79,.62,.98,.83][id]
  g.box(0,0,0,l,.113,.099,alloy,[],.01)
  g.box(-l*.43,-.04,0,.19,.14,.109,rubber)
  g.box(-.12,-.105,0,.082,.138,.085,rubber,[0,0,-.21])
  g.box(.053,-.117,0,.108,.145,.082,shadow,[0,0,.23])
  g.box(-.061,.074,0,.164,.078,.081,shadow)
  g.box(l/2+.04,0,0,.14,.047,.046,rubber)
  g.box(.126,.01,0,.213,.08,.106,c)
 }
 return g.build(mat)
}
