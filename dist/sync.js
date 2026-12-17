// Authority lives on the host. Only input crosses the guest-to-host boundary.
import {modeConfig,hill} from './modes.js'
import {input,angle,clamp,arms} from './match.js'
const keys='x y z vx vy vz yaw pitch eye hp armor protection marked gunKick recoil ads run bloom leg flash hurt slot kit uses swap reload kills deaths assists streak scanner slide gesture emote'.split(' ')
const round=v=>Math.round(v*1000)/1000
export function badge(name){
 return String(name||'').replace(/[^A-Za-z0-9 _-]/g,'').trim().slice(0,12)||'Player'
}
export function member(source={}){
 const pick=(x,n)=>Number.isInteger(x)&&x>=0&&x<n?x:0
 return {name:badge(source.name),primary:pick(source.primary,4),kit:pick(source.kit,3),hero:pick(source.hero,3),style:pick(source.style,3)}
}
export function seatOrder(id){
 const ids=[0,1,2,3,4,5,6,7]
 return [id,...ids.filter(j=>j!==id&&(j>>2)===(id>>2)),...ids.filter(j=>(j>>2)!==(id>>2))]
}
export function guestOptions(data,id){
 if(!data?.seats||![0,1,2,3,4,5].includes(data.map)||![15,30,50].includes(data.limit)||![0,1,2].includes(data.difficulty))throw Error('Incompatible match')
 const order=seatOrder(id)
 return {...modeConfig(data),map:data.map,difficulty:data.difficulty,limit:data.limit,seats:order.map(j=>data.seats[j]?member(data.seats[j]):null),ids:order}
}
export function commands(m,p,packet){
 if(!packet||p===m.me||!p.human||m.done||packet.life!==p.deaths)return
 const num=(x,l,h)=>Number.isFinite(x)?clamp(x,l,h):0
 const u=p.input
 u.x=num(packet.x,-1,1);u.z=num(packet.z,-1,1)
 for(const k of ['shoot','aim','run','duck','prone'])u[k]=packet[k]===true
 u.dash||=packet.dash===true
 if([1,2,3].includes(packet.gesture))u.gesture=packet.gesture
 u.jump||=packet.jump===true
 p.yaw=angle(num(packet.yaw,-100,100))
 p.pitch=num(packet.pitch,-1.36,1.36)
 if(Array.isArray(packet.keys))for(const k of packet.keys.slice(0,6)){
  if(k==='fire')m.shoot(p)
  if(k==='reload')m.reload(p)
  if(k==='kit')m.use(p)
  if(k==='pickup')m.pickup(p)
  if(k===0||k===1)m.swap(k,p)
 }
}
export function snapshot(m){
 return {t:'state',owner:m.zone?.owner,time:round(m.time),clock:round(m.clock),scores:m.scores.slice(),done:m.done,
  people:m.units.map(p=>[...keys.map(k=>round(p[k]||0)),p.ground?1:0,...p.arms.flatMap(w=>[w.id,w.ammo,w.stock])]),
  items:m.items.map(i=>[round(i.x),round(i.z),i.kind,i.id,round(i.wait),i.drop||0])}
}
export function capture(kind,data,target){
 if(target!==undefined)return [kind,data,target]
 if(kind==='shot'||kind==='step')return [kind,data.id]
 if(kind==='trace')return [kind,{...data,p:data.p.id}]
 if(kind==='kill')return [kind,{...data,from:data.from.id}]
 return null
}
export class Replica{
 constructor(match,seat,emit){
  this.m=match;this.id=seat;this.order=seatOrder(seat);this.emit=emit;this.goals=[]
  this.first=true;this.time=-1;this.queue=[];this.lastSend=0
 }
 apply(s){
  if(this.m.done||!s||s.t!=='state'||s.time<this.time||s.people?.length!==8||s.items?.length>50)return
  if(!Number.isFinite(s.time)||!Number.isFinite(s.clock)||!Array.isArray(s.items)||!Array.isArray(s.scores)||s.scores.length!==2||
     !s.scores.every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid match data')
  const m=this.m,order=this.order
  this.time=m.time=s.time;m.clock=s.clock
  if(m.zone){
   m.zone=hill(m)
   m.zone.owner=this.id>3?[0,2,1,3][s.owner]||0:s.owner||0
  }
  m.scores=this.id>3?[s.scores[1],s.scores[0]]:s.scores.slice()
  for(const p of m.units){
   const a=s.people[order[p.id]],n=keys.length
   if(!Array.isArray(a)||a.length!==n+7||!a.every(Number.isFinite))throw Error('Bad frame')
   const goal={}
   keys.forEach((k,i)=>goal[k]=a[i])
   const snap=this.first||goal.deaths!==p.deaths||Math.hypot(goal.x-p.x,goal.z-p.z)>3
   this.goals[p.id]=goal
   for(const k of keys)if(snap||!['x','y','z','yaw','pitch'].includes(k))p[k]=goal[k]
   if(![0,1].includes(p.slot)||![0,1,2].includes(p.kit))throw Error('Invalid player')
   p.ground=!!a[n]
   p.speed=Math.hypot(p.vx,p.vz)
   for(let j=0;j<2;j++){
    const i=n+1+j*3
    if(!arms[a[i]])throw Error('Bad loadout')
    p.arms[j]={id:a[i],ammo:a[i+1],stock:a[i+2]}
   }
  }
  m.scan=m.me.scanner
  s.items.forEach(([x,z,kind,id,wait,drop],i)=>{
   if(![x,z,wait].every(Number.isFinite)||![0,1].includes(kind)||!Number.isInteger(id)||id<0||id>=(kind?3:5))throw Error('Invalid pickup')
   const old=m.items[i]
   if(old?.id===id&&old.kind===kind&&old.x===x&&old.z===z)old.wait=wait
   else m.items[i]={x,y:0,z,kind,id,wait,drop}
  })
  m.items.length=s.items.length;m.near=m.nearby(m.me)
  this.first=false
  const local=j=>m.units[order.indexOf(j)]
  for(const [kind,v,to] of (s.fx||[]).slice(0,100)){
   if(to!==undefined&&to!==null){if(to===this.id)this.emit(kind,v);continue}
   if(kind==='step'||kind==='shot')this.emit(kind,local(v))
   if(kind==='trace')this.emit(kind,{...v,p:local(v.p)})
   if(kind==='kill')this.emit(kind,{...v,from:local(v.from),id:order.indexOf(v.id),name:local(v.id).name,assist:v.helpers?.includes(this.id)})
  }
  if(s.done)m.end()
 }
 advance(dt,u,now,send){
  if(this.first||this.m.done)return
  const m=this.m,p=m.me,lerp=1-Math.exp(-dt*25)
  p.yaw=angle(p.yaw+u.look*2.15*dt);p.pitch=clamp(p.pitch+u.up*dt*1.65,-1.36,1.36)
  if(now-this.lastSend>30||this.queue.length||u.jump||u.dash||u.gesture){
   send({t:'input',x:u.x,z:u.z,shoot:u.shoot,aim:u.aim,run:u.run,duck:u.duck,prone:!!u.prone,dash:u.dash,gesture:u.gesture,jump:u.jump,yaw:p.yaw,pitch:p.pitch,life:p.deaths,keys:this.queue.splice(0,6)})
   this.lastSend=now;u.jump=u.dash=false;u.gesture=0
  }
  for(const player of m.units){
   const target=this.goals[player.id]
   if(!target)continue
   for(const k of ['x','y','z'])player[k]+=(target[k]-player[k])*lerp
   if(player.id){
    player.yaw+=angle(target.yaw-player.yaw)*lerp
    player.pitch+=(target.pitch-player.pitch)*lerp
   }
  }
 }
}

