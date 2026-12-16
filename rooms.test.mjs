import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,input} from './dist/match.js'
import {seatOrder,commands,snapshot,Replica,guestOptions,member} from './dist/sync.js'
import {Room} from './dist/room.js'
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const cfg={map:1,difficulty:1,limit:15,name:'Maple',primary:2,kit:1,hero:1}
const data=()=>({...cfg,seats:[member(cfg),null,null,null,member({...cfg,name:'Poppy'}),null,null,null]})
test('All clients see themselves as blue and preserve team membership',()=>{
 for(let i=0;i<8;i++){
  const ids=seatOrder(i)
  assert.equal(ids[0],i)
  assert.equal(new Set(ids).size,8)
  assert.ok(ids.slice(0,4).every(j=>(j>>2)===(i>>2)))
  assert.ok(ids.slice(4).every(j=>(j>>2)!==(i>>2)))
 }
 assert.equal(member({name:'<script>',primary:801}).name,'script')
})
test('Host validates actions, guest mirrors its loadout, score and respawn',()=>{
 const m=new Match(data()),guest=new Match(guestOptions(data(),4)),fx=[]
 const r=new Replica(guest,4,(k,v)=>fx.push([k,v]))
 const p=m.units[4];r.apply(snapshot(m))
 assert.equal(guest.me.name,'Poppy')
 assert.equal(guest.me.x,p.x)
 assert.equal(p.arms[0].id,2)
 commands(m,p,{life:0,keys:['fire','kit'],x:999,hp:500,pos:99})
 assert.equal(p.hp,100);assert.equal(p.input.x,1);assert.equal(p.arms[0].ammo,9)
 assert.equal(p.scanner,8)
 const drop=m.items.find(i=>i.kind===1&&i.id===2)
 p.x=drop.x;p.z=drop.z;commands(m,p,{life:0,keys:['pickup','kit']})
 assert.equal(p.armor,50)
 commands(m,p,{life:0,keys:[1]});assert.equal(p.slot,1)
 p.protection=0;m.hurt(p,m.me,200)
 r.apply(snapshot(m))
 assert.deepEqual(guest.scores,[0,1]);assert.equal(guest.me.deaths,1)
 assert.equal(guest.me.hp,100);assert.equal(guest.me.z,p.z)
 commands(m,p,{life:0,keys:['fire']});assert.equal(p.arms[0].ammo,10)
})
test('Two independent game instances join, play, sync movement and recover from disconnect',async t=>{
 const rooms=[]
 const hook={status(){},error(s){throw Error(s)},start(o,room){const m=new Match(o,(k,d)=>room.record(k,d));room.attach(m,()=>{})}}
 const host=new Room(cfg,hook),guest=new Room({...cfg,name:'Ash',code:host.code},hook)
 t.after(()=>{host.shutdown();guest.shutdown()})
 host.broker=guest.broker=()=>{}
 await host.connect();await guest.connect()
 for(let j=0;j<50&&guest.id<0;j++)await sleep(10)
 assert.equal(guest.id,4)
 host.begin()
 for(let j=0;j<50&&!guest.live;j++)await sleep(10)
 assert.ok(guest.live&&host.live)
 const start=host.match.units[4].z
 guest.replica.queue.push('fire')
 guest.step(.05,performance.now()+60,{...input(),z:1})
 await sleep(20)
 host.step(.1,performance.now()+70,input())
 await sleep(20)
 guest.step(.04,performance.now()+100,input())
 assert.equal(guest.match.gun.ammo,9)
 assert.ok(guest.match.me.z>start);assert.ok(host.match.units[4].z>start)
 assert.equal(guest.match.units[4].name,'Maple')
 guest.shutdown();await sleep(30)
 assert.equal(host.match.units[4].human,false)
 host.step(.1,performance.now()+500,input())
})
test('Eight independent seats can join and a ninth connection is rejected',async t=>{
 const faults=[],expected=new Set([1,2,3,4,5,6,7])
 const hook={status(){},error(s){faults.push(s)},start(o,room){room.attach(new Match(o),()=>{})}}
 const host=new Room({...cfg,mode:2},hook)
 const clients=[]
 t.after(()=>{for(const r of clients)r.shutdown();host.shutdown()})
 host.broker=()=>{}
 await host.connect()
 for(let id=0;id<8;id++){
   const player=new Room({...cfg,name:'Guest '+id,code:host.code},hook)
   player.broker=()=>{}
   clients.push(player)
   await player.connect()
   for(let n=0;n<80&&player.id<0&&!player.closed;n++)await sleep(5)
   if(id<7)assert.ok(expected.delete(player.id))
 }
 assert.equal(host.links.size,7)
 assert.equal(expected.size,0)
 assert.ok(clients[7].closed)
 assert.match(faults[0],/full/)
 host.begin()
 for(let n=0;n<80&&clients.slice(0,7).some(v=>!v.live);n++)await sleep(5)
 assert.ok(clients.slice(0,7).every(v=>v.live&&v.match.opt.mode===2))
 assert.ok(host.match.units.every(p=>p.human))
})
