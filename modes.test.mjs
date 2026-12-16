import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,input,free,selectArena} from './dist/match.js'
import {hill,controlHill} from './dist/modes.js'
import {guestOptions,Replica,snapshot} from './dist/sync.js'
import {chapters,options,Story,journal,available} from './dist/story.js'
const noBots=m=>{for(let u of m.units)u.human=true}
for(let minutes of [2,5,10])test('Timed TDM · '+minutes+' minutes, no early score cap',()=>{
 let ends=0
 const m=new Match({mode:1,minutes,limit:15},k=>{if(k==='end')ends++})
 noBots(m)
 assert.equal(m.clock,minutes*60)
 m.scores[0]=14;m.units[5].protection=0;m.hurt(m.units[5],m.me,200)
 assert.equal(m.scores[0],15);assert.equal(m.done,false)
 m.time=minutes*60-.1;m.tick(.05,input());assert.equal(m.done,false)
 m.tick(.08,input());m.tick(.01,input());assert.equal(m.done,true);assert.equal(ends,1)
})
test('Gun Rush cycles weapons on eliminations, preserves tier on respawn and ignores weapon pickups',()=>{
 const m=new Match({mode:2,primary:3})
 assert.equal(m.gun.id,0);assert.equal(m.clock,180)
 for(let j=1;j<=5;j++){
  m.units[5].protection=0;m.hurt(m.units[5],m.me,200)
  assert.equal(m.gun.id,j%4)
 }
 m.spawn(m.me);assert.equal(m.gun.id,1)
 const item=m.items.find(x=>!x.kind)
 m.me.x=item.x;m.me.z=item.z
 assert.ok(!m.nearby(m.me)||m.nearby(m.me).kind)
})
test('Hills are reachable on all four maps, contested hills pause and scores mirror on the guest',()=>{
 for(let map=0;map<4;map++){
  selectArena(map)
  for(let time=0;time<175;time+=35){
   const q=hill({time,opt:{map}})
   assert.ok(free(q.x,q.z,.4),[map,time,q.x,q.z].join(' '))
  }
 }
 const o={mode:3,minutes:5,map:3,limit:15,difficulty:1,seats:Array(8).fill(null)}
 const m=new Match(o),shadow=new Match(guestOptions(o,4)),r=new Replica(shadow,4,()=>{})
 const {x,z}=m.zone
 Object.assign(m.me,{x,z})
 for(let j=0;j<4;j++)controlHill(m,.25)
 assert.equal(m.scores[0],1)
 r.apply(snapshot(m));assert.equal(shadow.zone.owner,2);assert.equal(shadow.scores[1],1)
 Object.assign(m.units[4],{x,z});controlHill(m,1.1);assert.equal(m.scores[0],1)
 m.units[4].protection=0;m.hurt(m.units[4],m.me,200)
 assert.equal(m.scores[0],1)
 m.time=35.01;controlHill(m,.02);assert.notEqual(m.zone.x,x)
 m.scores[0]=59;Object.assign(m.me,{x:m.zone.x,z:m.zone.z})
 controlHill(m,1.01);assert.ok(m.done)
})
for(const route of [0,1])test('Campaign progression, checkpoints, branching, rescue, finale and journals · '+route,()=>{
 const log=journal();log.route=route
 assert.ok(!available(2,log));assert.throws(()=>options(2,log))
 for(const [i,c] of chapters.entries()){
  const m=new Match({...options(i,log),motion:0});noBots(m)
  const s=new Story(m,i,log,()=>true)
  if(i===1)assert.equal(m.units[3].waiting,true)
  if(i===2)assert.equal(s.goals[0].x,route?14:-17)
  if(i===4)assert.ok(m.units.slice(1).every(p=>p.inactive))
  for(let j=0;j<s.goals.length;j++){
   const g=s.goal
   assert.ok(free(g.x,g.z,.4),g.label)
   if(g.kind==='boss'){
    assert.equal(s.target.hp,320)
    s.target.protection=0;m.hurt(s.target,m.me,500);m.tick(.016,input())
   }else{
    Object.assign(m.me,{x:g.x,z:g.z,y:0})
    for(let k=0;k<g.seconds*60+3&&s.step===j&&!m.done;k++)m.tick(1/60,input())
   }
   if(g.kind==='rescue')assert.ok(!m.units[3].waiting)
   if(j===0){
    const copy=new Match(options(i,log)),resumed=new Story(copy,i,log,()=>true)
    assert.equal(resumed.step,1);assert.equal(copy.me.x,g.x)
   }
   assert.equal(s.step,(j+1)%s.goals.length,c.title+' '+g.label)
  }
  assert.ok(s.won&&m.done&&log.complete[i])
 }
 assert.ok(log.quiet)
})
test('River Valley has safe spawns, gear and ladder traversal',()=>{
 const m=new Match({map:3});noBots(m)
 for(const p of [...m.units,...m.items])assert.ok(free(p.x,p.z,.33))
 Object.assign(m.me,{x:22,z:16.7,yaw:0})
 const u=input();u.jump=true
 for(let i=0;i<93;i++)m.tick(1/60,u)
 assert.equal(m.me.y,4.7);assert.ok(!m.me.vault)
})
