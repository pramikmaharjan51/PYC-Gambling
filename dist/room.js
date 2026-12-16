import {modeConfig} from './modes.js'
import {relay} from './relay.js'
import {member,commands,capture,snapshot,Replica,guestOptions} from './sync.js'
import {input} from './match.js'
const pool='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const rand=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(v=>pool[v%pool.length]).join('')
const prefix='pycg3-'
export const validateRoom=value=>/^[A-Z2-9]{8}$/.test(value)
const safeSend=(c,data)=>{if(c?.open&&c.bufferSize<4){try{c.send(data)}catch{}}}
export class Room{
 constructor(config,hook){
  this.host=!config.code;this.code=config.code||rand();this.hook=hook
  this.config={...modeConfig(config),map:config.map,difficulty:config.difficulty,limit:config.limit}
  this.profile=member(config)
  this.id=this.host?0:-1
  this.seats=Array(8).fill(null);this.links=new Map();this.fx=[];this.ready=new Set()
  if(this.host)this.seats[0]=this.profile
  this.token=rand();this.nonce=rand()+rand();this.status='Connecting to online service…'
  this.timers=[]
 }
 later(fn,time){this.timers.push(setTimeout(()=>{if(!this.closed)fn()},time))}
 message(status){this.status=status;this.hook.status(this)}
 async connect(){
  this.message(this.status)
  // Tabs running on the same device can also play while the broker is unavailable.
  if(typeof BroadcastChannel!=='undefined'){
   this.bus=new BroadcastChannel(prefix+this.code)
   this.bus.onmessage=({data})=>this.local(data)
   if(!this.host)this.bus.postMessage({t:'find',token:this.token})
  }
  const ws=globalThis.location?.protocol==='https:'&&typeof WebSocket==='function'?'wss://'+location.host+'/api/room':this.relayURL
  if(this.host){if(ws)relay(this,ws);this.broker()}
  else{
   this.later(()=>{if(!this.link){if(ws)relay(this,ws);else this.broker()}},300)
   this.later(()=>{if(this.id<0)this.fail('Room unavailable. Check the code and the host connection.')},21000)
  }
 }
 local(data){
  if(this.closed||data?.token===this.token)return
  if(this.host&&data?.t==='find'){
   if(this.started||this.links.size>=7){this.bus.postMessage({t:'reject',token:this.token,to:data.token});return}
   this.bus.postMessage({t:'found',token:this.token,to:data.token});return
  }
  if(data?.to!==this.token)return
  if(data.t==='reject'){this.fail('The room is full or already playing.');return}
  if(!this.host&&data.t==='found'&&!this.link){
   this.remoteToken=data.token
   this.link=this.channel(data.token);this.hello()
  }else if(data.t==='packet'){
   if(this.host){
    const player=[...this.links.values()].find(l=>l.token===data.token)
    if(!player&&data.value?.t==='hello')this.admit(this.channel(data.token),data.value.profile)
    else if(player)this.receive(data.value,player)
   }else if(data.token===this.remoteToken)this.receive(data.value)
  }
 }
 channel(to){return {token:to,open:true,bufferSize:0,send:value=>this.bus.postMessage({t:'packet',token:this.token,to,value}),close(){this.open=false}}}
 async broker(){
  try{
   if(!window.Peer)await import('./lib/peer.min.js')
   if(this.closed||(!this.host&&this.link))return
   const peer=this.peer=new window.Peer(prefix+(this.host?this.code:'guest-'+rand()),{secure:true,debug:0})
   peer.on('open',()=>{
    if(this.closed)return
    if(this.host){this.online=true;if(!this.relayOnline)this.message('Online · Waiting for friends');return}
    if(this.link)return
    const link=peer.connect(prefix+this.code,{serialization:'json',reliable:true})
    this.link=link
    link.on('open',()=>this.hello())
    link.on('data',v=>this.receive(v))
    link.on('close',()=>{if(!this.finished)this.fail('The host disconnected.')})
    link.on('error',()=>this.fail('The peer connection failed.'))
   })
   peer.on('connection',link=>{
    if(!this.host||this.started||this.links.size>=7){link.on('open',()=>{safeSend(link,{t:'full'});this.later(()=>link.close(),450)});return}
    link.on('data',v=>{
     if(link.seat===undefined){if(v?.t==='hello')this.admit(link,v.profile)}
     else this.receive(v,link)
    })
    link.on('close',()=>this.drop(link));link.on('error',()=>this.drop(link))
    this.later(()=>{if(link.seat===undefined)link.close()},9000)
   })
   peer.on('error',e=>{
    if(this.closed||this.started||this.relayOnline||this.link?.open)return
    if(this.host)this.message('Online signaling unavailable. Only tabs on this device can join.')
    else this.fail(e.type==='peer-unavailable'?'No room found. Confirm the host is online.':'Cannot connect. Try another network or host.')
   })
   peer.on('disconnected',()=>{
    if(!this.closed&&!this.started&&!this.relayOnline&&this.host)this.message('Signaling offline · Existing connections can still play')
   })
   this.later(()=>{if(this.host&&!this.online&&!this.relayOnline&&!this.started)this.message('Online service unavailable. Only tabs on this device can join.')},12000)
  }catch{if(this.relayOnline)return;if(this.host)this.message('WebRTC unavailable. Local tabs only.');else this.fail('This browser could not start a connection.')}
 }
 hello(){safeSend(this.link,{t:'hello',profile:this.profile})}
 admit(link,profile){
  const slot=[4,1,5,2,6,3,7].find(id=>!this.seats[id])
  if(!profile||this.started||slot===undefined){safeSend(link,{t:'full'});return}
  link.seat=slot;link.seen=performance.now()
  const person=member(profile)
  if(this.seats.some(v=>v?.name===person.name))person.name=person.name.slice(0,9)+' '+(slot+1)
  this.seats[slot]=person;this.links.set(slot,link)
  this.publish()
 }
 drop(link){
  if(this.closed||this.links.get(link?.seat)!==link)return
  this.links.delete(link.seat);this.seats[link.seat]=null;this.ready.delete(link.seat)
  if(this.match){
   const p=this.match.units[link.seat]
   p.human=false;p.name='Bot '+link.seat;p.input=input();p.think=0
   this.match.opt.seats[link.seat]=null
   this.broadcast({t:'drop',id:link.seat})
  }
  if(!this.started)this.publish()
  else this.barrier()
 }
 publish(){
  for(const [id,link] of this.links)safeSend(link,{t:'lobby',config:this.config,seats:this.seats,id})
  this.hook.status(this)
 }
 broadcast(data){for(const l of this.links.values())safeSend(l,data)}
 begin(){
  if(!this.host||!this.links.size||this.started)return
  this.started=true
  this.broadcast({t:'begin'})
  this.hook.start({...this.config,seats:this.seats.slice()},this)
 }
 receive(data,link){
  if(!data||this.closed)return
  try{
   if(this.host){
    if(!link||this.links.get(link.seat)!==link)return
    link.seen=performance.now()
    if(data.t==='leave'){this.drop(link);return}
    if(data.t==='ready'){this.ready.add(link.seat);this.barrier()}
    if(data.t==='input'&&this.live)commands(this.match,this.match.units[link.seat],data)
    return
   }
   if(data.t==='full')return this.fail('Room is full or already playing.')
   if(data.t==='leave'&&!this.finished)return this.fail('The host left the room.')
   if(data.t==='lobby'&&!this.started){
     if(!Number.isInteger(data.id)||data.id<1||data.id>7||data.seats?.length!==8)throw Error()
     this.id=data.id;this.config=data.config;this.seats=data.seats.map(x=>x?member(x):null)
     this.settings=guestOptions({...this.config,seats:this.seats},this.id)
     this.message('Joined · Waiting for host to start')
   }
   if(data.t==='begin'&&!this.started&&this.settings){
    this.started=true;this.hook.start(this.settings,this)
   }
   if(data.t==='drop'&&this.replica){
    const player=this.match.units[this.replica.order.indexOf(data.id)]
    if(player){player.human=false;player.name='Bot '+data.id}
   }
   if(data.t==='state'&&this.replica){
    this.lastFrame=performance.now();this.live=true
    if(data.done)this.finished=true
    this.replica.apply(data)
   }
  }catch{if(!this.host)this.fail('Incompatible or interrupted game. Refresh both browsers.')}
 }
 attach(m,emit){
  this.match=m
  if(this.host){
   m.privateEvent=(id,k,v)=>this.fx.push(capture(k,v,id))
   this.ready.add(0);this.barrier()
   this.later(()=>{
    for(const l of this.links.values())if(!this.ready.has(l.seat))this.drop(l)
    this.barrier()
   },30000)
  }else{
   this.replica=new Replica(m,this.id,emit)
   this.lastFrame=performance.now()
   safeSend(this.link,{t:'ready'})
  }
 }
 barrier(){
  if(this.live||!this.match||![0,...this.links.keys()].every(id=>this.ready.has(id)))return
  this.live=true;this.sendFrame()
 }
 record(k,d){
  if(!this.host||!this.match)return
  const message=capture(k,d)
  if(message&&this.fx.length<128)this.fx.push(message)
  if(k==='end'){this.sendFrame();this.finished=true}
 }
 sendFrame(){
  if(!this.match||!this.host)return
  this.broadcast({...snapshot(this.match),fx:this.fx.splice(0)})
  this.sent=performance.now()
 }
 step(dt,now,controls){
  if(!this.match||this.closed||this.finished)return
  if(!this.host){
   if(now-this.lastFrame>(this.live?16000:42000))return this.fail('The host stopped responding.')
   this.replica.advance(dt,controls,now,p=>safeSend(this.link,p))
  }else if(this.live){
   for(const link of this.links.values()){
    if(now-link.seen>680)this.match.units[link.seat].input=input()
    if(now-link.seen>24000)this.drop(link)
   }
   const ticks=Math.ceil(dt*90)
   for(let j=0;j<ticks&&!this.match.done;j++)this.match.tick(dt/ticks,controls)
   if(!this.finished&&now-this.sent>46)this.sendFrame()
  }
 }
 fail(message){if(this.closed)return;this.shutdown();this.hook.error(message)}
 shutdown(){
  if(this.closed)return
  this.closed=true
  this.timers.forEach(clearTimeout)
  if(!this.finished){if(this.host)this.broadcast({t:'leave'});else safeSend(this.link,{t:'leave'})}
  this.closeRelay?.();this.bus?.close();this.peer?.destroy()
 }
}
