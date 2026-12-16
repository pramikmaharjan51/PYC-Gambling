// Signal Lost. Only chapter progress is stored. Room scores and player names never enter the journal.
import {clear} from './match.js'
const goal=(x,z,label,line,seconds=0,kind='reach')=>({x,z,y:0,label,line,seconds,kind})
export const chapters=[
 {title:'Dead Air',map:2,brief:'A recording of your dispatcher has diverted the last relief convoy. Find the source in the Old Quarter.',ending:'Mira is alive. Someone copied her voice from the station archive. Her last real call came from the ridge.',reward:'Reserve pack',
  goals:[
   goal(-7,13,'Find the courier bag','Rook   /   A blue bag. West side of the square.'),
   goal(-18,3,'Stay near the radio','Rook   /   Hold here while I copy the message.',4),
   goal(-7,-8,'Meet Rook at the alley','Mira   /   That was my voice. I never sent that order.')
  ]},
 {title:'Under the Pines',map:1,brief:'Reach Mira on the ridge and bring her back into radio range. Keep out of sight before the rescue for a bonus.',ending:'Mira brings a convoy ledger. The route has been sold twice. Pick who gets the last working radio before you cross the valley.',reward:'Focus upgrade',
  goals:[
   goal(-14,7,'Reach the treeline','Mira   /   I can see your lights through the pines.'),
   goal(-21,-8,'Free Mira','Mira   /   I’m at the west fence. Stay close.',2,'rescue'),
   goal(2,13,'Restore the field link','Mira   /   I’m clear. Get the field link back on air.',3)
  ]},
 {title:'The Crossing',map:3,brief:'The water is rising. Give the last radio to the clinic for supplies or to the scouts for a shortcut. Your choice carries into the finale.',ending:'The convoy is moving. The Warden has the master transmitter at Frostline. Only a live signal can override the recording.',reward:'Extra equipment charge',
  goals:[
   goal(-17,31,'Reach the clinic','Mira   /   Follow the river west. The clinic has a red roof.'),
   goal(-32,0,'Hold the middle crossing','Rook   /   The trucks need a clear signal here.',6),
   goal(-52,-25,'Retrieve the ledger','Mira   /   The ledger is inside the northwest cabin.',2),
   goal(0,-41,'Signal the convoy','Rook   /   Light up the north road.',4)
  ]},
 {title:'Last Transmission',map:0,brief:'Stop the Warden and broadcast the real route before the convoy reaches the pass.',ending:'Mira reads the coordinates herself. The convoy passes the last bend at first light.',reward:'Summit badge',
  goals:[
   goal(7,7,'Power the relay','Mira   /   Bring the array back online.',3),
   goal(0,-13,'Defeat the Warden','Warden   /   You should have left the radio alone.',0,'boss'),
   goal(17,-8,'Broadcast the route','Mira   /   Keep the transmitter open. I’ll do the talking.',5)
  ]},
 {title:'Field Notes',map:3,brief:'A survey crew left three journals in the valley. Explore at your own pace without combat. Use the map to find them.',ending:'The survey marks the high-water line. Three villages now have a safe route through the next flood.',reward:'Cartographer badge',
  goals:[
   goal(-48,52,'Find the first field book','Survey log   /   Look in the southwest cabin.'),
   goal(-17,-52,'Recover the flood charts','Survey log   /   There’s a dry shelf north of the bridge.'),
   goal(58,-53,'Read the last journal','Survey log   /   Try the northeast cabin. The road ends there.')
  ]}
]
export const storageKey='pyc.signal.v1'
export function journal(){
 let raw
 try{raw=JSON.parse(localStorage.getItem(storageKey))}catch{}
 return {complete:chapters.map((_,i)=>raw?.complete?.[i]===true),
  steps:chapters.map((c,i)=>c.goals[raw?.steps?.[i]]&&Number.isInteger(raw.steps[i])?raw.steps[i]:0),
  route:+(raw?.route===1),quiet:raw?.quiet===true,detected:raw?.detected===true}
}
export function persist(progress){
 try{localStorage.setItem(storageKey,JSON.stringify(progress));return true}catch{return false}
}
export const available=(i,log)=>i===0||i===4||log.complete[i-1]
export function options(i,log){
 if(!chapters[i]||!available(i,log))throw Error('Finish the previous chapter first')
 return {mission:i,map:chapters[i].map,limit:Infinity}
}
export class Story{
 constructor(game,i,log,save=persist){
  this.m=game;game.story=this;this.i=i;this.log=log;this.save=save
  this.chapter=chapters[i];this.goals=this.chapter.goals.slice()
  this.won=false;this.bonus=false;this.quiet=i===1&&!log.detected
  this.explore=i===4;this.step=log.steps[i];this.elapsed=0
  this.ending=this.chapter.ending
  if(i===2&&log.route){
   this.goals[0]=goal(14,24,'Meet the scouts','Rook   /   A scout is waiting east of the main road.')
   this.goals[1]=goal(0,0,'Relay the shortcut','Rook   /   Send their shortcut to the convoy.',3)
   this.goals[2]=goal(17,-27,'Copy the scout log','Mira   /   Use the cabin just north of the crossroads.',2)
  }
  if(i===3)this.ending+=log.route?' The scouts hear the first truck before sunrise.':' The clinic receives the medicine with an hour to spare.'
  if(this.explore){for(const p of game.units.slice(1))p.inactive=true}
  game.opt.limit=Infinity;game.clock=this.explore?Infinity:600
  this.intro=game.opt.motion===0?0:2.7
  this.setup(true)
  this.place()
 }
 get target(){return this.goal?.kind==='boss'?this.m.units[7]:this.goal}
 get summary(){
  if(this.won)return this.chapter.title
  const g=this.goal
  if(g.kind==='boss')return g.label+'  ·  '+Math.ceil(this.target.hp)+' HP'
  if(g.seconds)return g.label+'  ·  '+Math.ceil(Math.max(0,g.seconds-this.elapsed))+'s'
  return g.label
 }
 get distance(){const q=this.target,p=this.m.me;return Math.hypot(p.x-q.x,p.z-q.z)}
 store(){
  this.log.steps[this.i]=this.step
  this.saved=this.save(this.log)
 }
 place(){
  const p=this.m.me
  if(this.checkpoint)Object.assign(p,{x:this.checkpoint.x,z:this.checkpoint.z,y:0})
  if(this.i>=2&&this.i<4&&!this.log.route)p.armor=35
  if(this.i>=2&&this.i<4&&this.log.route)this.m.scan=p.scanner=8
  p.yaw=Math.atan2(this.target.x-p.x,p.z-this.target.z)
 }
 setup(initial=false){
  const m=this.m,step=this.step
  this.goal=this.goals[step]
  this.elapsed=0;this.lineUntil=m.time+5.2
  this.checkpoint=this.goals.slice(0,step).filter(g=>g.kind!=='boss').at(-1)
  if(this.i===1){
   const mira=m.units[3]
   mira.name='Mira';mira.waiting=step<=1
   if(mira.waiting)Object.assign(mira,{x:-21,z:-8,vx:0,vz:0,protection:999})
   else {mira.protection=2;mira.eye=1.6}
  }
  if(this.i===3){
   const boss=m.units[7]
   boss.inactive=this.goal.kind!=='boss'
   if(!boss.inactive){
    Object.assign(boss,{x:this.goal.x,z:this.goal.z,name:'Warden',boss:true,hp:320,maxHP:320,armor:30,protection:.75,hero:0,think:0})
    this.bossDeaths=boss.deaths
   }
  }
  if(!initial){
   this.store()
   m.notify('note',this.saved?'Checkpoint saved':'Checkpoint in memory only')
   m.notify('checkpoint')
  }
 }
 tick(dt){
  const m=this.m,p=m.me,g=this.goal
  if(m.done||this.won)return
  if(this.quiet&&this.step<2&&(p.marked>0||m.units.some(q=>q.team===1&&q.target===p))){
   this.quiet=false;this.log.detected=true;this.store()
   m.notify('note','Detected · Rescue still active')
  }
  let done=false
  if(g.kind==='boss')done=this.target.deaths>this.bossDeaths
  else if(this.distance<2.05&&p.y<1.5&&clear(p,g,.9,.6)){
   this.elapsed+=dt;done=this.elapsed>=g.seconds
  }
  if(!done)return
  if(++this.step<this.goals.length){this.setup();return}
  this.step=0
  this.won=true
  this.first=!this.log.complete[this.i]
  this.log.complete[this.i]=true
  if(this.i===1){
   this.log.detected=false
   if(this.quiet){this.log.quiet=true;this.bonus=true}
  }
  this.store();m.end()
 }
}
