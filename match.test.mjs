import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,free,input,arms,clear,walls,obstruction} from './dist/match.js'
test('All spawns and pickups have room',()=>{
  let m=new Match()
  for(let p of [...m.units,...m.items])assert.ok(free(p.x,p.z,.33))
})
test('Obstacles block projectiles and sightlines',()=>{
  const cover=walls.find(w=>w.kind==='cargo')
  const a={x:cover.l-.38,y:0,z:cover.z},b={x:cover.r+.38,y:0,z:cover.z}
  assert.equal(clear(a,b),false)
  assert.equal(clear(a,b,4,4),true)
  assert.ok(Math.abs(obstruction(a.x,1,a.z,1,0,0,5)-.38)<1e-5)
})
test('Full-health respawn happens immediately and resets equipment',()=>{
 let m=new Match({primary:2,kit:1})
 let p=m.me,attacker=m.units[5]
 p.protection=0;p.hp=1;p.uses=0;p.slot=1
 m.hurt(p,attacker,2)
 assert.equal(p.deaths,1);assert.equal(attacker.kills,1);assert.deepEqual(m.scores,[0,1])
 assert.equal(p.hp,100);assert.ok(free(p.x,p.z));assert.equal(p.slot,0);assert.equal(p.uses,1);assert.equal(m.gun.id,2)
 m.hurt(p,attacker,100);assert.equal(p.hp,100)
})
test('Reload consumes only missing ammo and gear is replaceable',()=>{
 const m=new Match(),p=m.me
 m.shoot(p);assert.equal(m.gun.ammo,29);m.reload()
 for(let i=0;i<110;i++)m.tick(1/60,input())
 assert.equal(m.gun.ammo,30);assert.equal(m.gun.stock,119)
 m.swap(1);assert.equal(m.gun.id,4)
 for(let item of m.items.filter(x=>x.kind)){
   p.x=item.x;p.z=item.z;m.tick(.001,input());assert.equal(m.near,item)
   m.pickup();assert.equal(p.kit,item.id);assert.equal(p.uses,1)
   p.hp=28;p.lastHit=m.time;m.use();assert.equal(p.uses,0)
   if(item.id===0)assert.equal(p.hp,88)
   if(item.id===1)assert.ok(m.scan>0)
   if(item.id===2)assert.equal(p.armor,50)
   p.armor=0
 }
 for(let item of m.items.filter(x=>!x.kind)){
   p.x=item.x;p.z=item.z;m.tick(.001,input());assert.equal(m.near,item)
   m.pickup();assert.equal(m.gun.id,item.id);assert.equal(m.gun.ammo,arms[item.id].size)
 }
})
test('Running into a wall stops movement and a jump ends at ground level',()=>{
 const m=new Match(),p=m.me,u=input()
 p.x=2;p.z=20;p.yaw=Math.PI;u.z=1;u.run=true
 for(let i=0;i<70;i++)m.tick(1/90,u)
 assert.ok(p.z<22&&p.z>21.5)
 u.z=0;u.jump=true
 m.tick(.01,u);assert.ok(!p.ground&&p.y>0)
 for(let i=0;i<90;i++)m.tick(.01,u)
 assert.equal(p.y,0);assert.ok(p.ground)
})
test('A complete bot round updates both teams and ends once',()=>{
 let ended=0
 const m=new Match({limit:15},k=>{if(k==='end')ended++}),u=input()
 for(let i=0;i<18010&&!m.done;i++)m.tick(1/60,u)
 assert.equal(Math.max(...m.scores),15)
 assert.equal(m.units.reduce((a,p)=>a+p.deaths,0),m.scores[0]+m.scores[1])
 m.tick(.01,u);assert.equal(ended,1)
})

for(const map of [1,2,0,3]){
 test('All players and gear fit the layout, and bots can score on map '+map,()=>{
  const m=new Match({map,limit:15})
  for(let p of [...m.units,...m.items])assert.ok(free(p.x,p.z,.33))
  const u=input()
  while(!m.done)m.tick(1/60,u)
  assert.equal(Math.max(...m.scores),15)
  assert.ok(m.clock>0)
 })
}
test('Spectre zoom, equipment use, swapping, and time limit',()=>{
 const m=new Match({primary:2,kit:1}),u=input()
 m.use();assert.equal(m.scan,8);assert.equal(m.me.uses,0)
 u.aim=true
 for(let i=0;i<45;i++)m.tick(1/90,u)
 assert.ok(m.me.ads>.99)
 m.swap(1);m.tick(.1,u)
 assert.equal(m.gun.id,4);assert.ok(m.me.ads<.5)
 m.time=299.99;m.tick(.02,u)
 assert.ok(m.done);assert.equal(m.clock,0)
})
test('A jump at a chest-height edge climbs to the top and cannot bypass a tall obstacle',()=>{
 const game=new Match()
 const p=game.me,u=input()
 Object.assign(p,{x:0,z:1.16,yaw:0});u.z=1;u.jump=true
 game.updatePlayer(p,.01,u);assert.ok(p.vault)
 for(let i=0;i<44;i++)game.updatePlayer(p,.01,u)
 assert.ok(p.y>=1&&p.y<1.25);assert.ok(!p.vault)
 const t=walls.find(w=>w.kind==='cargo')
 Object.assign(p,{x:t.x,y:0,z:t.s+.5,yaw:0,ground:true})
 u.jump=true;game.updatePlayer(p,.01,u);assert.equal(p.vault,null)
})
test('Sprinting transitions to a slide and recovers to prone and standing',()=>{
 const m=new Match(),p=m.me,u=input()
 Object.assign(u,{z:1,run:true})
 for(let i=0;i<16;i++)m.updatePlayer(p,.01,u)
 u.duck=true;m.updatePlayer(p,.01,u);assert.ok(p.slide>0)
 u.duck=false;u.prone=true
 for(let i=0;i<100;i++)m.updatePlayer(p,.01,u)
 assert.ok(p.eye<.6&&p.slide===0)
 u.prone=false
 for(let i=0;i<40;i++)m.updatePlayer(p,.01,u)
 assert.ok(p.eye>1.5)
})
