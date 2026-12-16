export const rules=[
 {name:'Team Deathmatch',short:'Classic TDM',desc:'Every elimination counts. Reach the score limit first or lead when five minutes expire.'},
 {name:'Timed TDM',short:'Timed TDM',desc:'No score cap. The highest team score when the clock expires wins. Equal scores are a draw.'},
 {name:'Gun Rush',short:'Gun Rush',desc:'Arcade · Start with Kestrel. Every elimination changes your primary and refills it. Reach the score limit or lead at three minutes.'},
 {name:'King of the Hill',short:'King of the Hill',desc:'Arcade · Stay inside the gold ring to earn one point per second for your team. Scoring pauses while both teams occupy the ring. The hill moves every 35 seconds. First to 60 or the leader after five minutes wins.'}
]
export function modeConfig(o){
 return {mode:[0,1,2,3].includes(o.mode)?o.mode:0,minutes:[2,5,10].includes(o.minutes)?o.minutes:5}
}
export function ruleText(o){
 if(o.mode===1)return o.minutes+' minutes'
 if(o.mode===3)return 'First to 60'
 return 'First to '+o.limit
}
export function hill(m){
 const large=m.opt.map===3
 const spots=large?[[0,0],[-32,0],[0,41],[32,0],[0,-41]]:[[-7,3],[14,-7],[-14,7],[7,-3],[-7,-8]]
 const [x,z]=spots[Math.floor(m.time/35)%spots.length]
 return {x,z,y:0,slot:Math.floor(m.time/35),r:large?6:3.4}
}
export function controlHill(m,dt){
 const prev=m.zone
 if(Math.floor(m.time/35)!==prev.slot){m.zone=hill(m);m.claim=0}
 const z=m.zone
 let present=0
 for(const p of m.units)if(!p.inactive&&Math.hypot(p.x-z.x,p.z-z.z)<=z.r&&p.y<2)present|=1<<p.team
 if(prev.owner!==present)m.claim=0
 z.owner=present
 if(present===1||present===2){
  m.claim+=dt
  if(m.claim>=1){
   m.claim-=1
   if(++m.scores[present-1]>=60)m.end()
  }
 }
}
