import test from 'node:test'
import assert from 'node:assert/strict'
import server from './api/room.js'
import {WebSocket} from 'ws'
import {Room} from './dist/room.js'
import {input,Match} from './dist/match.js'
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function until(ok){for(let i=0;i<200&&!ok();i++)await delay(10);assert.ok(ok())}
test('Separate WebSocket clients play through the server with WebRTC and local channels disabled',async t=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const addr='127.0.0.1:'+server.address().port,errors=[]
 const all=[]
 const ws=globalThis.WebSocket,bc=globalThis.BroadcastChannel
 globalThis.BroadcastChannel=undefined
 globalThis.WebSocket=class extends WebSocket{constructor(url){super(url,{origin:'http://'+addr});all.push(this)}}
 const cfg={mode:1,minutes:2,map:3,difficulty:1,limit:15,name:'River',primary:1,kit:2,hero:0}
 const hook={status(){},error(s){errors.push(s)},start(o,room){room.attach(new Match(o,(k,d)=>room.record(k,d)),()=>{})}}
 const host=new Room(cfg,hook),guest=new Room({...cfg,name:'Mica',code:host.code},hook)
 t.after(()=>{
  host.shutdown();guest.shutdown();all.forEach(c=>c.terminate());server.close()
  globalThis.WebSocket=ws;globalThis.BroadcastChannel=bc
 })
 host.relayURL=guest.relayURL='ws://'+addr+'/api/room'
 host.broker=guest.broker=()=>{}
 await host.connect();await until(()=>host.relayOnline)
 await guest.connect();await until(()=>guest.id===4)
 assert.equal(host.seats[4].name,'Mica');assert.ok(guest.link.relay)
 host.begin();await until(()=>guest.live)
 guest.replica.queue.push('fire')
 assert.equal(guest.match.clock,120);assert.equal(guest.match.opt.mode,1)
 const ammo=guest.match.gun.ammo
 guest.step(.03,performance.now()+50,input())
 await until(()=>host.match.units[4].arms[0].ammo===ammo-1)
 host.step(.08,performance.now()+110,input())
 await until(()=>guest.match.gun.ammo===ammo-1)
 all[0].terminate()
 await until(()=>all.length===4&&host.relayOnline&&guest.relayOnline)
 host.match.scores[1]++;host.sendFrame()
 await until(()=>guest.match.scores[0]===1)
 guest.shutdown();await until(()=>host.match.units[4].human===false)
 assert.deepEqual(errors,[])
})
