import {form,uniform} from './characters.js'
import * as T from './lib/three.module.min.js'
import {Batch,grain} from './model.js'
import {arms} from './match.js'
const PI=Math.PI,ax=[PI/2,0,0],side=[0,0,PI/2]
const shadow=0x10171f,rubber=0x20272e,alloy=0x465461,edge=0x6b7781,hinge=0x2d3740,canvas=0x35424b
const accents=[0xf5aa29,0x25c9c0,0xeee8d6,0xfd5124,0xf9bd4f]
export function materials(sheets={}){
 const map=grain(true)
 return {
 jacket:new T.MeshPhongMaterial({vertexColors:true,map,specular:0x292827,shininess:14,side:T.DoubleSide}),
 skin:new T.MeshPhongMaterial({vertexColors:true,map,specular:0x241d18,shininess:11,side:T.DoubleSide}),
 fabric:new T.MeshLambertMaterial({map:sheets.camo||map,vertexColors:true}),
 view:new T.MeshPhongMaterial({vertexColors:true,map,specular:0x55606c,shininess:24}),
 suit:new T.MeshLambertMaterial({vertexColors:true,map}),flat:new T.MeshBasicMaterial({vertexColors:true})}
}
// Original first-person props, all in camera space. Forward is local -Z.
export function prop(id,mats,hero=2,style=0,finish=0){
 const root=new T.Group(),b=new Batch(),hands=new Batch(),glint=new Batch()
 const tint=[accents[id%5],0xe4a351,0x56d8ca][finish],compact=id>=4,long=id===2,heavy=id===3
 const body=finish===1?0x9d7345:finish===2?0x1d6264:[0x4a3425,0xb6a078,0xb9b6a6,0x30363c,0x343e46,0x252a30][id]
 const len=[.61,.62,.68,.52,.225,.19][id],width=heavy?.096:compact?.068:.084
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
  const zz=-.076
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
 // Refined weapon-specific receiver, rails, controls and furniture.
 // The original silhouettes remain as a base; these parts give each weapon a distinct 3D profile.
 const top=.061, sideX=width*.5+.006
 // Machined upper receiver and contrasting side plates.
 box(0,.014,-len*.43,width*.91,.067,len*.43,body,[],.008)
 box(0,-.012,-len*.43,width*.83,.038,len*.42,hinge,[],.006)
 for(const k of [-1,1]){
  box(k*sideX,.012,-len*.36,.012,.048,len*.42,alloy,[],.004)
  box(k*(sideX+.004),.018,-len*.29,.006,.019,.18,shadow,[],.002)
  box(k*(sideX+.005),.018,-len*.29,.003,.009,.13,tint)
  // Receiver pins and safety selector.
  for(const z of [-.04,.055,.115])b.tube(k*(sideX+.006),-.006,z,.009,.009,edge,side,12)
  b.tube(k*(sideX+.009),.025,.105,.012,.014,shadow,side,12)
  glint.orb(k*(sideX+.012),.025,.105,.004,.004,.004,tint,[],8)
 }
 // Full-length Picatinny top rail with individual transverse lugs.
 box(0,.083,-len*.43,.052,.018,len*.79,shadow,[],.003)
 for(let z=-len*.79;z<back-.025;z+=.025)
  box(0,.096,z,.064,.012,.012,edge,[],.002)
 // Handguard ribs, ventilation slots and heat shielding.
 if(!compact){
  const guardEnd=-len*.49,guardStart=-.105
  box(0,-.004,(guardEnd+guardStart)/2,width*1.02,.085,Math.abs(guardStart-guardEnd),body,[],.012)
  for(const k of [-1,1]){
   for(let z=guardEnd+.035;z<guardStart-.015;z+=.052){
    box(k*(sideX+.012),-.004,z,.008,.027,.026,shadow,[],.004)
    box(k*(sideX+.017),-.004,z,.004,.013,.015,edge,[],.002)
   }
   box(k*(sideX+.014),.052,(guardEnd+guardStart)/2,.012,.013,Math.abs(guardStart-guardEnd),alloy,[],.003)
  }
 }
 // Barrel, crown and a machined multi-port muzzle device.
 const barrelStart=-len*.72,barrelEnd=-len-.12
 b.tube(0,.003,(barrelStart+barrelEnd)/2,.018,Math.abs(barrelEnd-barrelStart),0x20272e,ax,16)
 b.tube(0,.003,barrelEnd-.012,.026,.052,alloy,ax,18)
 b.tube(0,.003,barrelEnd-.041,.021,.012,shadow,ax,18)
 for(let k of [-1,1])box(k*.018,.003,barrelEnd-.012,.008,.014,.028,shadow,[],.002)
 // Weapon-specific magazine, stock and accessory profiles.
 if(id===0){
  // AK-74: classic wood stock and handguards, stamped receiver, curved magazine.
  box(0,-.004,.295,.09,.145,.28,0x70401f,[],.025)
  box(0,.014,.292,.093,.032,.23,0x985b2c,[],.018)
  box(0,-.014,.28,.083,.018,.22,0x4b2d1d,[],.008)
  box(0,-.008,-.27,.098,.085,.25,0x8b5428,[],.018)
  box(0,.035,-.27,.098,.025,.23,0xa16a35,[],.012)
  box(0,-.09,.105,.064,.18,.11,0x262b30,[.12,0,0],.01)
  // Curved magazine represented as a tapered, curved game prop.
  box(0,-.16,.12,.064,.09,.08,0x282b2d,[.12,0,0],.01)
  box(0,-.205,.145,.057,.08,.072,0x303236,[.25,0,0],.01)
  box(0,-.24,.18,.049,.065,.06,0x303236,[.35,0,0],.008)
  box(0,-.27,.205,.043,.035,.044,0x1b2024,[.35,0,0],.006)
  box(0,.119,-.08,.044,.035,.12,0x24282b,[],.005)
  box(0,.142,-.08,.028,.012,.09,0x454b50,[],.003)
  for(const k of [-1,1]){
   box(k*.051,-.005,-.26,.009,.047,.19,0x4c3020,[],.006)
   for(let z=-.32;z<-.17;z+=.045)box(k*.056,-.004,z,.006,.012,.02,0xb17a43)
  }
 }else if(id===1){
  // FN SCAR: tan polymer handguard and stock, angular receiver and box magazine.
  box(0,-.004,.29,.087,.102,.24,0xb49b6c,[],.018)
  box(0,.028,.3,.088,.034,.21,0xc4ad7d,[],.012)
  box(0,-.01,-.245,.101,.09,.29,0xb8a477,[],.014)
  box(0,.04,-.24,.1,.024,.26,0xc9b58c,[],.009)
  box(0,-.11,.105,.061,.19,.102,0x272d32,[.08,0,0],.01)
  box(0,-.18,.12,.055,.13,.085,0x2b3035,[.08,0,0],.009)
  box(0,-.014,.29,.072,.06,.2,0x242a30,[],.012)
  box(0,.095,-.1,.074,.04,.14,0x343c43,[],.008)
  box(0,.122,-.1,.045,.012,.12,0x161b20,[],.003)
  for(const k of [-1,1]){
   box(k*.054,.004,-.24,.01,.045,.22,0x776a50,[],.004)
   for(let z=-.32;z<-.13;z+=.055)box(k*.06,.003,z,.006,.014,.025,0xe0c99a)
  }
  box(.058,.02,.04,.022,.025,.07,shadow,[],.004)
 }else if(id===2){
  // Spectre: long precision rifle, telescopic optic, cheek rest and bipod.
  box(0,-.105,.19,.066,.18,.23,rubber,[.08,0,0],.015)
  box(0,-.151,.28,.059,.075,.17,body,[.08,0,0],.01)
  b.tube(0,.151,-.105,.044,.33,shadow,ax,28)
  for(let z of [-.24,-.13,.025,.09]){
   b.tube(0,.151,z,.051,.025,alloy,ax,24)
   b.tube(0,.151,z-.014,.053,.005,edge,ax,24)
  }
  b.tube(0,.151,-.275,.046,.02,shadow,ax,28)
  b.tube(0,.151,-.286,.035,.004,0x3c8190,ax,28)
  glint.orb(-.018,.166,-.29,.018,.009,.003,0x69b6ca,[],8)
  box(0,.108,.18,.079,.043,.17,shadow,[],.009)
  for(let k of [-1,1]){
   b.line([k*.033,-.06,-.18],[k*.11,-.25,-.31],.009,alloy,8)
   b.line([k*.11,-.25,-.31],[k*.11,-.25,-.04],.009,shadow,8)
  }
 }else if(id===3){
  // Pump-action shotgun: long barrel, tubular magazine and broad pump fore-end.
  box(0,-.088,.16,.069,.18,.18,rubber,[.08,0,0],.015)
  box(0,-.128,.21,.062,.095,.13,body,[.08,0,0],.01)
  b.tube(0,-.072,-.29,.022,.43,shadow,ax,18)
  b.tube(0,-.072,-.29,.025,.028,alloy,ax,18)
  box(0,-.019,-.16,.115,.105,.2,body,[],.016)
  for(let z of [-.22,-.18,-.14,-.1])box(0,-.022,z,.12,.018,.012,alloy,[],.003)
  box(0,.119,-.07,.048,.023,.11,shadow,[],.004)
 }else if(id===4){
  // Glock 17: squared polymer frame, long slide, textured grip and trigger guard.
  box(0,.027,-.035,.077,.052,.18,0x3b4146,[],.009)
  box(0,.053,-.045,.061,.012,.16,0x1b2024,[],.003)
  for(let z of [-.105,-.085,-.065,-.045])for(let k of [-1,1])
   box(k*.041,.037,z,.006,.025,.008,shadow,[],.002)
  box(0,-.084,.105,.06,.14,.085,0x242a2e,[.15,0,0],.01)
  for(let z of [.075,.099,.123,.147])box(0,-.12,z,.064,.008,.012,0x4b5258)
  box(0,.089,-.095,.026,.02,.05,shadow,[],.003)
  glint.box(0,.1,-.095,.012,.004,.024,tint)
  for(let k of [-1,1])for(let j=0;j<5;j++)box(k*.031,-.094,.09+j*.018,.006,.009,.009,0x596067)
 }else{
  // Makarov: compact all-metal slide, short grip and brown grip panels.
  box(0,.024,-.028,.071,.048,.145,0x252a2e,[],.008)
  box(0,.052,-.035,.064,.014,.14,0x15191d,[],.004)
  box(0,-.068,.074,.052,.12,.07,0x34271f,[.12,0,0],.008)
  box(0,-.066,.074,.055,.1,.012,0x754a2f,[.12,0,0],.004)
  for(const k of [-1,1]){
   box(k*.036,-.063,.074,.006,.086,.058,0x87583a,[.12,0,0],.004)
   for(let j=0;j<4;j++)box(k*.04,-.07,.052+j*.014,.004,.006,.007,0x392a21)
   for(let z of [-.09,-.07,-.05,-.03])box(k*.037,.035,z,.005,.02,.007,shadow)
  }
  box(0,.078,-.085,.018,.016,.025,edge,[],.003)
 }
 // Raised front and rear iron sights for non-scoped weapons.
 if(id!==2){
  box(0,.116,-len*.79,.014,.036,.025,shadow,[],.003)
  box(0,.138,-len*.79,.004,.009,.008,tint)
  box(0,.115,back-.025,.026,.034,.026,shadow,[],.003)
  box(0,.134,back-.025,.008,.008,.008,edge)
 }
 const wrist=compact?-.048:-Math.max(.26,len*.59)
 const outfit=uniform(hero,style)
 const glove=[0x533c2d,0x221f22,0x353335][hero]
 // Cloth sleeves, cuffs and curled gloved fingers.
 const sleeve=new Batch()
 const from=new T.Vector3(-.465,-.464,.23),to=new T.Vector3(-.106,-.112,wrist+.07),dir=to.clone().sub(from),reach=dir.length()
 const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
 const cloth=hero===0&&!style?0xd7bfa0:hero===1?outfit.skin:outfit.sleeve
 form(sleeve,[[0,.105],[reach*.31,.112],[reach*.47,.104],[reach*.53,.108],[reach*.56,.098],[reach*.63,.102],[reach*.72,.09],[reach*.78,.094],[reach*.86,.079],[reach*.96,.078],[reach,.066]],cloth,18,hero===1?.011:.052,from.toArray(),rotation)
 for(const [where,size,shade] of [[.726,.098,inkShade()],[.75,.1,hero===1?0xaf3532:0x3f3931],[.775,.097,inkShade()],[.885,.088,0x1c1a18]]){
   const a=from.clone().lerp(to,where),e=from.clone().lerp(to,where+.02)
   hands.line(a.toArray(),e.toArray(),size,shade,18)
 }
 function inkShade(){return 0x1e2022}
 hands.line([-.159,-.168,wrist+.127],[-.109,-.104,wrist+.058],.091,rubber,14,.94)
 hands.line([-.148,-.158,wrist+.108],[-.139,-.145,wrist+.098],.092,hero===0?0xaa8145:hero===1?0xb53023:0x4b4842,14)
 hands.orb(-.07,-.059,wrist,.155,.151,.201,glove,[0,-.19,.2],16)
 for(let i=0;i<4;i++){
   let z=wrist-.064+i*.039
   hands.orb(-.043,-.071,z,.131,.082,.051,rubber,[0,.06,-.24])
   hands.orb(-.086,-.041,z,.093,.078,.054,0x39434b,[],12)
   hands.orb(-.11,-.037,z,.038,.035,.035,shadow)
 }
 hands.orb(-.073,.003,wrist+.047,.065,.067,.147,glove,[.4,.1,0],14)
 hands.orb(-.069,.023,wrist+.002,.061,.052,.07,hero===1?outfit.skin:glove,[],14)
 for(let i=0;i<6;i++)hands.line([-.106,.003,wrist-.011+i*.012],[-.089,.018,wrist-.014+i*.012],.0022,0x726e63,6)
 for(let j=0;j<4;j++)hands.orb(-.12,-.038,wrist-.058+j*.037,.032,.04,.035,0x242524,[],9)
 hands.line([.17,-.31,.34],[.035,-.127,.102],.105,canvas,14,.77)
 hands.orb(.012,-.114,.076,.147,.139,.149,glove)
 root.add(b.build(mats.view),glint.build(mats.flat))
 const arm=hands.build(mats.jacket);arm.add(sleeve.build(hero===0?mats.fabric:mats.jacket));root.add(arm)
 root.userData={arm,aimY:compact?.109:long?.158:.14,tip:-len-.1}
 return root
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
