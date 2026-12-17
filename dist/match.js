import {modeConfig,hill,controlHill} from './modes.js'
// Frostline | simulation in metres, Y up, heading zero faces north (-Z).
export const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), mix=(a,b,t)=>a+(b-a)*t
export const TAU=Math.PI*2
export const angle=(v)=>Math.atan2(Math.sin(v),Math.cos(v))
const random=(a,b)=>mix(a,b,Math.random()), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const arms=[
 {name:'AK-74',type:'Assault rifle',size:30,delay:.105,power:29,reload:1.72,spread:.009,kick:.017,zoom:1.43,color:'#b47a3e',voice:1.08},
 {name:'FN SCAR',type:'Battle rifle',size:30,delay:.115,power:32,reload:1.78,spread:.008,kick:.019,zoom:1.5,color:'#c6ae7e',voice:1.12},
 {name:'Spectre',type:'Sniper rifle',size:10,delay:.54,power:82,reload:2,spread:.003,kick:.048,zoom:2.65,color:'#e7ecf2',voice:.74},
 {name:'Shotgun',type:'Pump-action shotgun',size:7,delay:.69,power:17,reload:1.92,spread:.082,kick:.061,zoom:1.2,color:'#f45d37',voice:.68,pellets:9},
 {name:'Glock 17',type:'Pistol',size:17,delay:.205,power:34,reload:1.08,spread:.014,kick:.019,zoom:1.36,color:'#30363d',voice:1.15},
 {name:'Makarov',type:'Pistol',size:8,delay:.24,power:38,reload:1.2,spread:.016,kick:.022,zoom:1.3,color:'#79513a',voice:1.1}
]
export const gear=[
 {name:'Medkit',desc:'Recover up to 60 health.',icon:'med'},
 {name:'Pulse',desc:'Reveal rivals on the map for 8s.',icon:'pulse'},
 {name:'Armor',desc:'Absorb 50 damage.',icon:'shield'}
]
export const levels=['Recruit','Regular','Veteran']
export const arenas=[
 {name:'Frostline',region:'Himalayas, Nepal',sky:'sky'},
 {name:'Pine Ridge',region:'Shivapuri, Nepal',sky:'forest'},
 {name:'Old Quarter',region:'Kathmandu, Nepal',sky:'city'},
 {name:'River Valley',region:'Langtang, Nepal',sky:'city'},
 {name:'Cable Junction',region:'Kulekhani, Nepal',sky:'forest'},
 {name:'North Basin',region:'Manang, Nepal',sky:'sky'}
]
export let W=24,D=22
export const walls=[]
const wall=(x,z,w,d,h,kind,paint=0,label='')=>walls.push({x,z,w,d,h,kind,paint,label,l:x-w/2,r:x+w/2,n:z-d/2,s:z+d/2})
let current=-1
// Only one local round is active. Both renderers and the simulation share these solids.
export function selectArena(index=0){
 if(index===current)return
 current=index
 walls.length=0
 const forest=index===1,city=index===2,large=index>=3
 W=index===5?108:large?72:24;D=index===5?108:large?72:22
 if(large){
  for(let i of [-1,1]){
   wall(0,i*(D+.3),W*2,.6,1.75,'rim')
   wall(i*(W+.3),0,.6,D*2,1.75,'rim')
  }
  const houses=index===4?[[-48,46],[18,32],[46,18],[-17,16],[-52,-16],[14,-21],[50,-48],[-15,-49]]:index===5?[[-85,87],[-51,65],[23,83],[81,65],[52,29],[-69,18],[-18,26],[16,-18],[-83,-31],[-50,-56],[61,-62],[-19,-86],[23,-79],[85,-88]]:[[-50,-51],[-52,-25],[-59,15],[-48,52],[-17,-52],[-16,-17],[-17,31],[14,-56],[14,24],[17,-27],[45,17],[53,53],[48,-22],[58,-53]]
  houses.forEach(([x,z],i)=>{
   wall(x,z-4.4,10.2,.43,3.72,'hut',i)
   for(let k of [-1,1]){
    wall(x+k*4.9,z,.42,8.8,3.72,'hut',i)
    wall(x+k*3.14,z+4.4,3.9,.43,3.72,'hut',i)
   }
   wall(x+2,z-2,2.66,1.83,.92,'crate',i%2)
  })
  for(const d of [-1,1]){
   wall(22*d,13*d,5.8,5.5,4.7,'ladder')
   wall(45*d,33*d,4.2,4.4,5.3,'ladder')
   wall(-9*d,34*d,5.1,4.5,3.7,'ladder')
   for(let [x,z] of [[12,7],[9,-39],[28,50],[20,20],[8,-24],[36,5],[17,38],[55,31],[52,-32],[41,-57],[56,65],[26,-32]]){
    if(free(x*d,z*d,2.6))wall(x*d,z*d,3.7,2.4,1.63,'crate',1)
   }
  }
  if(index>=4){
   for(const s of [-1,1]){
    for(const [x,z] of (index===4?[[11,22],[23,12],[41,29],[59,53]]:[[14,61],[44,48],[73,70],[94,14],[68,4],[27,91]])){
     if(free(x*s,z*s,3))wall(x*s,z*s,4,4,6,'ladder')
    }
    for(let z=-D+10;z<D-5;z+=16){
     const x=s*(index===4?7:38)
     if(free(x,z,3)&&Math.abs(z)>4)wall(x,z,3,2,1.13,'crate',1)
    }
   }
  }
  let seed=485+index*Number(index>3)
  const next=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  for(let i=0;i<(index===5?780:index===4?235:420);i++){
   const x=Math.round((next()*2-1)*(W-5)),z=Math.round((next()*2-1)*(W-5))
   if(Math.abs(x)<7||Math.abs(z)<5||Math.abs(Math.abs(z)-41)<6||Math.abs(Math.abs(x)-32)<7||Math.hypot(x,z)<24||!free(x,z,3)||houses.some(a=>Math.abs(x-a[0])<7&&Math.abs(z-a[1])<7))continue
   wall(x,z,.63,.63,next()*8+6,'tree')
  }
 }else{
// Mirror the perimeter bases and flank routes, offsetting the mid lane.
for(let i of [-1,1]){
 wall(0,i*(D+.36),2*W+1,.72,forest?1.55:2.55,'rim')
 wall(i*(W+.36),0,.72,D*2,forest?1.55:2.55,'rim')
 wall(-i*12,i*16,forest?6.3:8,forest?5:6.5,forest?3.28:5.6,'base',i>0?0:1,i>0?'01':'02')
 wall(i*16.7,i*12,forest?5.8:7.6,forest?6.45:8.5,forest?3.05:4.7,'base',i>0?0:1,i>0?'03':'04')
 wall(i*4.7,i*12.8,2.7,city?4.9:6.4,2.74,'cargo',i>0?0:1)
 wall(-i*5.2,i*9.2,forest?3.8:6.3,2.65,2.7,'cargo',i>0?2:3)
 wall(-i*8.95,i*5.6,1.65,1.65,1.63,'crate')
 wall(i*10.7,i*13.7,1.7,3.35,1.55,'crate')
 wall(-i*16.7,i*9.6,4.9,.78,1.14,'block')
 wall(i*19,i*2.7,city?2.7:6,city?5.2:2.72,2.67,'cargo',i>0?3:2)
 wall(i*10.8,-i*1.2,forest?4.3:5.6,forest?4.9:6.1,forest?2.4:4.5,'base',2,i>0?'05':'06')
 wall(i*14.6,-i*4.5,1.6,1.6,1.5,'crate')
 wall(i*19.5,-i*7,1.7,3.4,1.55,'crate')
 if(city)wall(i*3.7,i*3.8,3.8,1.6,1.61,'crate')
 else if(forest)wall(i*3.9,i*3.2,2.25,2.25,2.34,'crate')
 else wall(i*4.65,i*3.7,1.6,3.2,1.6,'crate')
 wall(-i*1.9,i*15.6,3.9,.66,1.08,'block')
 wall(i*5.5,-i*4.6,.74,3.7,1.12,'block')
 wall(-i*20.2,i*17,2.4,2.5,2.25,'crate')
}
if(forest){
 wall(0,0,2.45,2.6,2.18,'cargo',3)
 for(const dir of [-1,1]){
   for(const [x,z,r] of [[-3.35,13,.39],[2.72,16.7,.31],[8.4,8.2,.43],[-13.95,5.3,.52],[-7.1,1.1,.42],[17.2,7.2,.33],[-.79,6.6,.24],[-21.2,3.2,.31],[-19.2,13.9,.41],[6.5,20,.46]]){
     if(free(x*dir,z*dir,r+.45))wall(x*dir,z*dir,r*2,r*2,14,'tree')
   }
 }
 for(const k of [-1,1])wall(k*10.3,k*6,3.2,1.08,1.04,'block')
}else if(city){
 for(const k of [-1,1])wall(k*2.8,0,1.7,2.6,1.14,'block')
}else wall(0,0,4.9,1.1,1.03,'block')
 }
 width=W*2;depth=D*2;count=width*depth
 coords=Array.from({length:count},(_,i)=>({x:i%width-W+.5,y:0,z:Math.floor(i/width)-D+.5}))
 walk=coords.map(p=>free(p.x,p.z,.43))
 edges=coords.map((_,i)=>walk[i]?[1,-1,width,-width].map(d=>d+i).filter(n=>walk[n]&&Math.abs(coords[n].x-coords[i].x)<2):[])
}
export function free(x,z,r=.4){
 return Math.abs(x)<W-r && Math.abs(z)<D-r && !walls.some(b=>x>b.l-r&&x<b.r+r&&z>b.n-r&&z<b.s+r)
}
// Segment / solid intersection also used by AI vision and pickup checks.
export function obstruction(x,y,z,a,b,c,far,pad=0){
 const ax=1/(a||1e-10),ay=1/(b||1e-10),az=1/(c||1e-10)
 let best=far
 if(b<0)best=Math.min(best,-y/b)
 for(const q of walls){
   const x0=(q.l-pad-x)*ax,x1=(q.r+pad-x)*ax,z0=(q.n-pad-z)*az,z1=(q.s+pad-z)*az
   const lo=Math.max(Math.min(x0,x1),Math.min(z0,z1),0),hi=Math.min(Math.max(x0,x1),Math.max(z0,z1),best)
   if(lo>hi)continue
   const y0=-y*ay,y1=(q.h-y)*ay,t=Math.max(lo,Math.min(y0,y1))
   if(t<=hi && t<=Math.max(y0,y1))best=t
 }
 return best
}
export function clear(p,q,h=1.47,k=1.2,pad=0){
 return obstruction(p.x,p.y+h,p.z,q.x-p.x,(q.y||0)+k-p.y-h,q.z-p.z,1,pad)>=.999
}
let width,depth,count,coords,walk,edges
selectArena()
function cell(p){
 const idx=Math.floor(p.x+W)+Math.floor(p.z+D)*width
 if(walk[idx])return idx
 let best=Infinity,k=0
 for(let i=0;i<count;i++){
   if(!walk[i])continue
   const v=(coords[i].x-p.x)**2+(coords[i].z-p.z)**2
   if(v<best){best=v;k=i}
 }
 return k
}
function route(p,dest){
 const from=cell(p),to=cell(dest),prev=new Int32Array(count).fill(-1)
 const queue=[from]; prev[from]=from
 for(let k=0;k<queue.length && prev[to]===-1;k++){
   for(const n of edges[queue[k]])if(prev[n]===-1){queue.push(n);prev[n]=queue[k]}
 }
 let result=[]
 if(prev[to]!==-1)for(let j=to;j!==from;j=prev[j])result.push(coords[j])
 return result
}
function slide(p,dx,dz){
 const r=.33
 p.x=clamp(p.x+dx,-W+r,W-r); p.z=clamp(p.z+dz,-D+r,D-r)
 for(let i=0;i<2;i++)for(const b of walls){
   if(p.y>=b.h-.015 || p.x<=b.l-r || p.x>=b.r+r || p.z<=b.n-r || p.z>=b.s+r) continue
   const u=p.x-clamp(p.x,b.l,b.r),v=p.z-clamp(p.z,b.n,b.s),sep=Math.hypot(u,v)
   if(sep>=r)continue
   if(sep>0){p.x+=u*(r/sep-1);p.z+=v*(r/sep-1)}
   else{
     const side=Math.min(p.x-b.l,b.r-p.x,p.z-b.n,b.s-p.z)
     if(side===p.x-b.l)p.x=b.l-r
     else if(side===b.r-p.x)p.x=b.r+r
     else if(side===p.z-b.n)p.z=b.n-r
     else p.z=b.s+r
   }
 }
}
function weapon(id){return{id,ammo:arms[id].size,stock:arms[id].size*4}}
const initial=[[1,19.5],[-6,16.3],[8.6,17],[1.7,13.2]]
const fallback=[[.7,19.8],[-6,18],[8.8,19.4],[17.6,19.6],[-18.1,13.5],[-21.6,10.7],[21.9,11.1],[10.4,9.3],[2.4,16.9],[-11.7,11.6]]
const names=['You','Alpine','Rook','Ghost','Viper','Onyx','Echo','Blaze']
const spawnGear=[[1.2,14.6,1,0],[9,11.6,0,2],[-10.8,10.6,0,1],[19.7,6,1,1],[4.6,8,0,3],[-15,0,1,2],[0,4.35,0,0]]
export function input(){return {x:0,z:0,shoot:false,aim:false,run:false,duck:false,prone:false,dash:false,gesture:0,jump:false,look:0,up:0}}
export class Match {
 constructor(options={},event=()=>{}){
  this.opt={map:0,difficulty:1,limit:30,primary:0,secondary:4,kit:0,...options}
  selectArena(this.opt.map)
  Object.assign(this.opt,modeConfig(this.opt))
  if(Number.isInteger(this.opt.mission))this.opt.mode=0
  if(this.opt.seats)this.opt.mod=0
  this.duration=this.opt.mode===1?this.opt.minutes*60:this.opt.mode===2?180:300
  this.notify=event;this.time=0;this.clock=this.duration;this.scores=[0,0];this.done=false;this.scan=0
  if(this.opt.mode===3){this.zone=hill(this);this.claim=0}
  this.units=names.map((name,i)=>({name:options.seats?.[i]?.name||names[options.ids?.[i]??i],id:i,team:i>>2,human:!i||!!options.seats?.[i],hero:options.seats?.[i]?.hero??(i?((options.ids?.[i]??i)+1)%3:this.opt.hero||0),style:options.seats?.[i]?.style??(i?Math.floor((options.ids?.[i]??i)/3):this.opt.style||0),kills:0,deaths:0,streak:0,assists:0,x:0,y:0,z:0}))
  this.me=this.units[0]
  for(const unit of this.units)this.spawn(unit,true)
  this.items=[]
  for(let s of [-1,1]) for(const [x,z,kind,id] of spawnGear)this.items.push({x:s*x,y:0,z:s*z,kind,id:kind&&s<0?(id+1)%3:id,wait:0})
  if(this.opt.map>=3){
   for(let [i,b] of walls.filter(q=>q.kind==='hut'&&q.w>=9).entries())this.items.push({x:b.x,y:0,z:b.z+4.4,kind:i%2,id:i%3,wait:0})
  }
  this.near=null
 }
 spawn(p,first=false){
  const num=p.id%4,t=p.team?-1:1
  let x=initial[num][0]*t,z=initial[num][1]*t
  if(this.opt.map>=3){
    x=[0,-4,6,10][num]*t;z=[57,53,53,48][num]*t
    if(!free(x,z,.34)){x=0;z=(55-num*2)*t}
  }
  if(!first){
    let best=-Infinity
    for(let f of (this.opt.map>=3?[[0,58],[0,25],[-31,38],[29,31],[12,47],[-48,41],[38,41],[0,40]]:fallback)){
      const q={x:f[0]*t,z:f[1]*t,y:0}
      if(!free(q.x,q.z))continue
      let cost=random(0,6)
      for(const other of this.units){
       if(p===other) continue
       let d=dist(q,other)
       if(d<1.8)cost-=100
       if(other.team!==p.team){cost+=Math.min(14,d)*.5;if(d<9||clear(q,other))cost-=12}
      }
      if(cost>best){best=cost;x=q.x;z=q.z}
    }
    p.streak=0
  }
  Object.assign(p,{x,y:0,z,vx:0,vy:0,vz:0,yaw:Math.atan2(-x*.6,z),pitch:0,eye:1.6,hp:100,armor:0,
    protection:first?1.2:1.55,timer:0,reload:0,swap:0,delay:0,ads:0,gunKick:0,recoil:0,bloom:0,
    run:0,step:0,speed:0,ground:true,leg:0,flash:0,hurt:0,lastHit:-20,marked:0,assistTime:-50,
    slot:0,arms:[weapon(this.opt.seats?.[p.id]?.primary??(p.id?[0,1,0,3][num]:this.opt.primary)),weapon(this.opt.seats?.[p.id]?.secondary??this.opt.secondary??4)],kit:this.opt.seats?.[p.id]?.kit??this.opt.kit,uses:1,
    alert:null,target:null,think:0,way:[],pathT:0,roam:0,burst:0,reaction:0,turn:random(.45,1.3),strafe:Math.random()<.5?-1:1})
  p.input=input();p.scanner=0;p.vault=null;p.emote=p.gesture=0;p.slide=0;p.cd=0;p.lastDuck=false;p.assisters={}
  p.maxHP=100
  if(this.opt.mode===2)p.arms[0]=weapon(p.kills%4)
  if(!p.id){
   this.near=null;this.scan=0
   if(this.opt.mod===1)p.arms[0].stock+=arms[p.arms[0].id].size*2
   if(this.opt.mod===3)p.uses++
   if(!first)this.story?.place()
  }
 }
 get gun(){return this.me.arms[this.me.slot]}
 tell(p,kind,data){
  if(!p.id)this.notify(kind,data)
  else if(p.human)this.privateEvent?.(p.id,kind,data)
 }
 nearby(p){
  let best=null,min=2.15
  for(const item of this.items){
   if(item.wait>0||(this.opt.mode===2&&!item.kind))continue
   const d=dist(p,item)
   if(d<min&&clear(p,item,.85,.4)){best=item;min=d}
  }
  return best
 }
 swap(which,p=this.me){
  if(this.done||which===p.slot||p.swap>.08)return
  p.slot=which;p.swap=.32;p.reload=0;p.delay=Math.max(.23,p.delay);p.bloom=0
  this.tell(p,'swap',p.slot)
 }
 reload(p=this.me){
  const item=p.arms[p.slot],def=arms[item.id]
  if(!item.stock||item.ammo===def.size||p.reload>0||p.swap>0||this.done)return
  p.reload=def.reload
  this.tell(p,'reload',def)
 }
 use(p=this.me){
  if(!p.uses){this.tell(p,'note','Find an equipment pickup');return}
  if(p.kit===0){if(p.hp>=100){this.tell(p,'note','Health full');return}p.hp=Math.min(p.hp+60,100)}
  if(p.kit===1){p.scanner=8;if(!p.id)this.scan=8}
  if(p.kit===2){if(p.armor>=50){this.tell(p,'note','Armor full');return}p.armor=50}
  p.uses--;this.tell(p,'gear',p.kit)
 }
 pickup(p=this.me){
  const item=p.id?this.nearby(p):this.near
  if(!item||item.wait>0||this.done)return
  if(item.kind===1){
   p.kit=item.id;p.uses=1;this.tell(p,'loot',gear[p.kit].name)
  }else{
   p.slot=0;p.arms[0]=weapon(item.id);p.reload=0;p.swap=.32;p.delay=.23
   p.arms[1].stock=arms[p.arms[1].id].size*4;this.tell(p,'loot',arms[item.id].name+' + ammo')
  }
  item.wait=item.drop?999:15;if(!p.id)this.near=null
 }
 hurt(p,from,amount,head=false){
  if(this.done||p.inactive||p.protection>0||p.team===from.team)return
  let damage=Math.max(1,Math.round(amount)),absorb=Math.min(p.armor,damage)
  p.armor-=absorb;p.hp=Math.max(0,p.hp-damage+absorb);p.hurt=.38;p.lastHit=this.time
  if(from.human){p.assisters[from.id]=this.time;this.tell(from,'hit',{head,damage,kill:!p.hp})}
  this.tell(p,'damage',Math.atan2(from.x-p.x,p.z-from.z))
  if(p.hp>0)return
  const wasMe=!p.id
  p.deaths++;from.kills++;from.streak++;if(!this.zone)this.scores[from.team]++
  const assisted=this.units.filter(q=>q!==from&&q.team===from.team&&this.time-p.assisters[q.id]<5)
  for(const q of assisted)q.assists++
  const assist=assisted.includes(this.me)
  this.notify('kill',{from,name:p.name,id:p.id,head,assist,helpers:assisted.map(q=>q.id),weapon:from.arms[from.slot].id,pos:{x:p.x,y:p.y,z:p.z}})
  if(!wasMe && this.opt.mode!==2 && free(p.x,p.z,.16) && this.items.filter(b=>b.drop).length<8){
    this.items.push({x:p.x,y:0,z:p.z,kind:0,id:p.arms[0].id,drop:this.time+9,wait:0})
  }
  for(const u of this.units)if(u.target===p){u.target=null;u.think=0}
  if(this.opt.mode===2){
   from.arms[0]=weapon(from.kills%4);from.slot=0;from.swap=.27;from.reload=0;from.delay=.22
   this.tell(from,'loot',arms[from.arms[0].id].name)
  }
  if(!this.zone&&this.opt.mode!==1&&this.scores[from.team]>=this.opt.limit){this.end();return}
  this.spawn(p)
  this.tell(p,'respawn',from.name)
 }
 end(){if(this.done)return;this.done=true;this.notify('end',this.scores)}
 shoot(p){
  const item=p.arms[p.slot],w=arms[item.id]
  if(!item.ammo&&p.delay<=0&&p.human&&!p.reload){this.tell(p,'empty',w.voice);p.delay=.19}
  if(p.vault||p.reload>0||p.delay>0||p.swap>0||!item.ammo||this.done)return
  p.emote=0;item.ammo--;p.protection=0;p.marked=1.5
  p.delay=w.delay+Math.max(-.014,p.delay);p.flash=.065;p.gunKick=1
  const level=p.team?this.opt.difficulty:1
  const burst=w.pellets||1,stability=(1-p.ads*.81)*(this.opt.mod===2&&!p.id?.73:1)
  const speed=Math.hypot(p.vx,p.vz)
  const spread=!p.human?((.07-level*.017)+(burst>1?.044:0)):(w.spread*(burst>1?.66+stability*.34:stability)+p.bloom*.012*stability+(speed*.002+(p.ground?0:.035))*stability)
  const harmed=new Map()
  for(let n=0;n<burst;n++){
    const d=Math.sqrt(Math.random())*spread,theta=random(0,TAU)
    const yaw=p.yaw+Math.cos(theta)*d,pitch=p.pitch+p.recoil+Math.sin(theta)*d
    const a=Math.sin(yaw)*Math.cos(pitch),b=Math.sin(pitch),c=-Math.cos(yaw)*Math.cos(pitch)
    const y=p.y+p.eye
    let near=obstruction(p.x,y,p.z,a,b,c,75),target=null,critical=false
    // Capsule-like segmented hit volumes. Only the first visible surface counts.
    for(let q of this.units){
      if(q.inactive||q.team===p.team || q.protection>0)continue
      let x=q.x-p.x,z=q.z-p.z,proj=x*a+z*c
      if(proj<0||proj>near+1)continue
      for(const [e,r] of [[0,.24],[.27,.34],[.58,.318],[.89,.27],[1.17,.254],[1.39,.23]]){
       const oy=q.y+q.eye-e*(q.eye/1.6)-y
       const t=proj+oy*b
       if(t<0||t>near+r)continue
       const gap=r*r-(x*x+z*z+oy*oy-t*t)
       if(gap>=0&&t-Math.sqrt(gap)<near){near=t-Math.sqrt(gap);target=q;critical=e===0}
      }
    }
    if(target){
      const entry=harmed.get(target)||[0,false]
      entry[0]+=w.power*clamp(1-Math.max(0,near-[24,14,50,7,16][item.id])*(burst>1?.052:.014),.37,1)*(critical?1.8:1)*(!p.human?(.53+.08*level):1)
      entry[1]||=critical;harmed.set(target,entry)
    }
    if(n===0||(!p.id&&n%3===0))this.notify('trace',{p,x:p.x+a*near,y:y+b*near,z:p.z+c*near,near,hit:!!target})
  }
  if(p.human){p.recoil+=w.kick*(1-.48*p.ads);p.bloom=Math.min(1.3,p.bloom+.32)}
  for(const listener of this.units)if(!listener.human&&p.team!==listener.team&&dist(listener,p)<18&&!listener.target){
   listener.alert={x:p.x,y:0,z:p.z,ttl:this.time+2.8};listener.roam=0
  }
  this.notify('shot',p)
  for(const [q,[amount,head]] of harmed)this.hurt(q,p,amount,head)
 }
 updateBot(p,dt){
   const level=p.team?this.opt.difficulty:1
   if(p.waiting){p.eye=1.1;return}
   p.eye=mix(p.eye,1.6,Math.min(1,9*dt))
   p.think-=dt;p.pathT-=dt;p.turn-=dt;p.reaction-=dt;p.roam-=dt
   if(p.think<=0){
     p.think=random(.12,.21)
     let target=null,best=34
     for(const q of this.units){
       if(q.inactive||q.team===p.team||q.protection>0)continue
       const d=dist(p,q)
       const quiet=this.story?.i===1&&p.team&&q.id===0&&q.marked<=0
       const facing=Math.cos(Math.atan2(q.x-p.x,p.z-q.z)-p.yaw)
       if(quiet&&d>3.5&&(d>(q.eye<1.3?6:13)||facing<.36))continue
       if(d<best&&clear(p,q,p.eye,q.eye-.22)){best=d;target=q}
     }
     if(p.target!==target){p.target=target;p.reaction=random(.32,.63)+(.12*(1-level));p.burst=0;p.pathT=0}
   }
   let dx=0,dz=0,walking=3.45+level*.25
   if(p.target){
    if(p.team!==p.target.team&&p.alert?.ttl!==this.time) {
     const point={x:p.target.x,y:0,z:p.target.z,ttl:this.time+3.2}
     p.alert=point
     if(p.think>.116)for(const ally of this.units)if(!ally.human&&ally.team===p.team&&ally!==p&&dist(p,ally)<13)ally.alert=point
    }
    let q=p.target, d=dist(p,q),yaw=Math.atan2(q.x-p.x,p.z-q.z)
    p.yaw+=angle(yaw-p.yaw)*Math.min(1,dt*10)
    p.pitch=Math.atan2(q.eye+q.y-.34-p.eye-p.y,d)
    if(p.turn<=0){p.turn=random(.6,1.6);p.strafe*=-1}
    const closing=p.hp<32||p.reload>0?-.95:clamp((d-7)*.22,-.7,1)
    dx=Math.sin(yaw)*closing+Math.cos(yaw)*p.strafe*.68
    dz=-Math.cos(yaw)*closing+Math.sin(yaw)*p.strafe*.68
    if(this.zone){
     const distance=dist(p,this.zone)
     if(distance>this.zone.r*.77&&clear(p,this.zone,.5,.5,.37)){
      dx=(this.zone.x-p.x)/distance;dz=(this.zone.z-p.z)/distance
     }else if(distance<this.zone.r){dx*=.34;dz*=.34}
    }
    walking=p.boss?2.85:2.3
    if(p.reaction<=0&&Math.abs(angle(yaw-p.yaw))<.16&&p.delay<=0&&clear(p,q,p.eye,q.eye-.22)){
     this.shoot(p)
     if(++p.burst>4+level){p.burst=0;p.reaction=random(.34,.78)}
    }
   }else{
    p.pitch*=.9
    if(p.roam<=0||!p.dest||dist(p,p.dest)<1.2){
     let candidates=this.units.filter(u=>!u.inactive&&u.team!==p.team)
     p.dest=candidates[Math.floor(random(0,candidates.length))]
     p.roam=random(3,6);p.pathT=0
     if(p.alert?.ttl>this.time){p.dest=p.alert;p.roam=1.6}
     if(p.hp<32){
       const foe=p.dest
       const cover=walls.filter(b=>b.h>1.3&&b.kind!=='rim'&&Math.hypot(b.x-p.x,b.z-p.z)<7).map(b=>({x:b.x+Math.sign(b.x-foe.x)*(b.w*.5+.72),z:b.z+Math.sign(b.z-foe.z)*(b.d*.5+.7),y:0})).find(q=>free(q.x,q.z)&&!clear(foe,q))
       if(cover)p.dest=cover
     }
     if(this.time<2.8){p.dest={x:[0,-13,13,1.5][p.id%4]*(p.team?-1:1),y:0,z:(p.team?-1:1)*4};p.roam=3.6}
    }
    if(this.story?.i>=5&&p.dest!==this.story.target&&!(p.alert?.ttl>this.time)){p.dest=this.story.target;p.pathT=0}
    if(this.zone&&dist(p,this.zone)>this.zone.r*.77&&p.dest!==this.zone){
     p.dest=this.zone;p.pathT=0
    }
    if(p.pathT<=0){p.way=route(p,p.dest);p.pathT=random(.5,.88)}
    let list=p.way
    while(list.length && dist(p,list.at(-1))<.42)list.pop()
    for(let n=Math.max(0,list.length-6);n<list.length-1;n++){
      if(clear(p,list[n],.4,.4,.365)){list.length=n+1;break}
    }
    const aim=list.at(-1)||p.dest
    dx=aim.x-p.x;dz=aim.z-p.z
    const d=Math.max(.01,Math.hypot(dx,dz))
    dx/=d;dz/=d
    p.yaw+=angle(Math.atan2(dx,-dz)-p.yaw)*Math.min(1,dt*8)
   }
   if(!p.arms[0].stock)p.arms[0].stock=90
   this.walk(p,dx,dz,walking,dt)
 }
 walk(p,dx,dz,speed,dt){
   const f=1-Math.exp(-dt*(p.slide?32:p.ground?(dx||dz?11:17):3)),l=Math.max(1,Math.hypot(dx,dz))
   p.vx=mix(p.vx,speed*dx/l,f);p.vz=mix(p.vz,speed*dz/l,f)
   const x0=p.x,z0=p.z
   slide(p,p.vx*dt,p.vz*dt)
   let ground=0
   if(p.y>.01)for(const q of walls){
    if(p.y>=q.h-.015 && p.x>q.l-.31&&p.x<q.r+.31&&p.z>q.n-.31&&p.z<q.s+.31)ground=Math.max(ground,q.h)
   }
   p.vy-=19*dt;p.y+=p.vy*dt
   if(p.y<=ground){
     if(p.vy< -3)this.tell(p,'land')
     p.y=ground;p.vy=0;p.ground=true
   }else p.ground=false
   const moved=Math.hypot(p.x-x0,p.z-z0)
   p.speed=mix(p.speed,moved/Math.max(.0001,dt),1-Math.exp(-dt*19))
   if(p.slide){p.step=0;return}
   p.step+=moved;p.leg+=moved*3.4
   if(p.step>1.46&&p.ground){this.notify('step',p);p.step=0}
 }
 updatePlayer(p,dt,u){
   p.yaw=angle(p.yaw+u.look*2.15*dt)
   p.pitch=clamp(p.pitch+u.up*1.65*dt,-1.36,1.36)
   const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
   const running=u.run&&u.z>0&&!u.shoot&&!u.aim&&!u.duck&&!u.prone
   p.cd=Math.max(0,p.cd-dt)
   if((u.dash||u.duck&&!p.lastDuck&&p.run>.65)&&p.ground&&!p.vault&&!p.cd){
    const len=Math.hypot(u.x,u.z),x=len>.15?u.x/len:0,z=len>.15?u.z/len:1
    if(!p.id)this.notify("skid")
    p.slide=.72;p.cd=1.55;p.slideX=x*c+z*s;p.slideZ=x*s-z*c
    u.prone=false
   }
   u.dash=false
   if(u.gesture&&p.ground&&!p.emote){p.gesture=u.gesture;p.emote=2.4}
   u.gesture=0
   p.emote=u.shoot||u.aim||u.jump||u.duck||u.prone||p.reload||p.vault||p.slide||Math.hypot(u.x,u.z)>.15||p.hurt>.1?0:Math.max(0,p.emote-dt)
   p.lastDuck=u.duck
   p.slide=Math.max(0,p.slide-dt)
   p.run=mix(p.run,running&&!p.slide?1:0,1-Math.exp(-dt*10))
   p.eye=mix(p.eye,p.slide?.79:u.prone?.54:u.duck?1.03:1.6,1-Math.exp(-dt*15))
   p.ads=mix(p.ads,u.aim&&!p.reload&&!p.swap&&!p.vault?1:0,1-Math.exp(-dt*19))
   if(u.jump&&p.ground&&!p.vault){
    const ladder=walls.find(b=>b.kind==='ladder'&&Math.abs(p.x-b.x)<1.07&&p.z>b.s&&p.z-b.s<1.64&&c>.32)
    if(ladder){
     p.vault={t:0,x:p.x,z:p.z,y:p.y,toX:ladder.x,toZ:ladder.s-.64,toY:ladder.h,duration:1.45,ladder:true}
     p.slide=0;p.vx=p.vy=p.vz=0
    }
    const box=walls.find(b=>b.kind!=='rim'&&b.h>p.y+.4&&b.h<=p.y+2.4&&p.x+s*1.04>b.l&&p.x+s*1.04<b.r&&p.z-c*1.04>b.n&&p.z-c*1.04<b.s)
    if(box&&!p.vault&&u.z>.1){
     const x=clamp(p.x+s*1.38,box.l+.31,box.r-.31),z=clamp(p.z-c*1.38,box.n+.31,box.s-.31)
     if(!walls.some(b=>b!==box&&b.h>box.h&&x>b.l-.34&&x<b.r+.34&&z>b.n-.34&&z<b.s+.34)){
      p.vault={t:0,x:p.x,z:p.z,y:p.y,toX:x,toZ:z,toY:box.h,duration:.26+.14*(box.h-p.y)}
      p.slide=0;p.vx=p.vy=p.vz=0
     }
    }
    if(!p.vault){p.vy=7.02;p.ground=false}
   }
   u.jump=false
   if(p.vault){
    const v=p.vault,t=v.t=Math.min(1,v.t+dt/v.duration)
    const h=Math.min(1,t/(v.ladder?.84:.58)),f=clamp((t-(v.ladder?.8:.41))/(v.ladder?.2:.59),0,1),curve=f*f*(3-2*f)
    p.y=mix(v.y,v.toY,v.ladder?h:1-(1-h)**2)+.18*Math.sin(t*Math.PI)
    p.x=mix(v.x,v.toX,curve);p.z=mix(v.z,v.toZ,curve)
    if(t===1){p.vault=null;p.y=v.toY;p.ground=true;this.tell(p,'land')}
    return
   }
   if(p.slide)this.walk(p,p.slideX,p.slideZ,2.4+8.8*(p.slide/.72)**1.5,dt)
   else this.walk(p,u.x*c+u.z*s,u.x*s-u.z*c,(u.prone?1.15:u.duck?2.3:running?7.35:4.9)*(1-.38*p.ads),dt)
   if(u.shoot)this.shoot(p)
 }
 tick(dt,u){
  if(this.done)return
  if(this.story?.intro>0){
   this.story.intro=u.jump||u.shoot||u.z||u.x?0:Math.max(0,this.story.intro-dt)
   u.jump=false;return
  }
  this.time+=dt;this.clock=this.story?this.story.explore?Infinity:Math.max(0,600-this.time):Math.max(0,this.duration-this.time);this.scan=Math.max(0,this.scan-dt)
  if(this.clock<=0){this.end();return}
  for(let p of this.units){
   if(p.inactive)continue
   p.protection=Math.max(0,p.protection-dt);p.marked=Math.max(0,p.marked-dt);p.hurt=Math.max(0,p.hurt-dt);p.flash=Math.max(0,p.flash-dt)
   p.gunKick*=Math.exp(-dt*21);p.recoil*=Math.exp(-dt*10);p.bloom=Math.max(0,p.bloom-dt*2)
   p.delay=Math.max(-.014,p.delay-dt);p.swap=Math.max(0,p.swap-dt)
   if(!p.boss&&this.time-p.lastHit>5)p.hp=Math.min(p.maxHP,p.hp+dt*11)
   const item=p.arms[p.slot]
   if(p.reload>0){
    p.reload=Math.max(0,p.reload-dt)
    if(!p.reload){
      const add=Math.min(arms[item.id].size-item.ammo,item.stock)
      item.stock-=add;item.ammo+=add
      this.tell(p,'ready')
    }
   }else if(!item.ammo&&p.delay<=0){
     if(item.stock)this.reload(p)
     else if(p.human){let other=p.arms[1-p.slot];if(other.ammo||other.stock)this.swap(1-p.slot,p)}
   }
   p.scanner=Math.max(0,p.scanner-dt)
   if(!p.human)this.updateBot(p,dt)
   else this.updatePlayer(p,dt,p.id?p.input:u)
   if(this.done)return
   for(let q of this.units)if(!q.inactive&&!q.waiting&&q!==p&&Math.abs(p.y-q.y)<1.45){
    const d=dist(p,q)
    if(d<.72&&d>0){let f=(.72-d)*Math.min(1,dt*16)/d;slide(p,(p.x-q.x)*f,(p.z-q.z)*f)}
   }
  }
  this.near=null
  for(let i=this.items.length-1;i>=0;i--){
   const item=this.items[i]
   if(item.drop&&(item.drop<=this.time||item.wait>0)){this.items.splice(i,1);continue}
   if(item.wait>0){item.wait-=dt;continue}
  }
  this.near=this.nearby(this.me)
  if(this.zone)controlHill(this,dt)
  if(this.story)this.story.tick(dt)
 }
}
