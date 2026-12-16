import {arms,gear,walls,arenas,TAU,clamp,clear} from './match.js'
import {profiles} from './design.js'
const gold='#ffbd43',blue='#68d8ff',red='#ff705b',white='#f6f9ff',faint='#bfd0dc',ink='#06121cd9'
const pad=n=>String(n).padStart(2,'0')
const gunPaths=profiles.map(p=>new Path2D(p))
export class HUD{
 constructor(canvas,opt){
  this.cv=canvas;this.c=canvas.getContext('2d');this.opt=opt
  this.resize();this.reset()
 }
 resize(){
  this.r=this.simple?Math.min(1,Math.max(.62,Math.sqrt(620000/(innerWidth*innerHeight)))):Math.min(1.6,devicePixelRatio);this.cv.width=innerWidth*this.r;this.cv.height=innerHeight*this.r
 }
 reset(){
  this.hit=0;this.kill=0;this.impact=0;this.message='';this.expiry=0;this.feed=[];this.award='';this.awardT=0
 }
 event(kind,d,t){
  const note=(str,duration=1.6)=>{this.message=str;this.expiry=t+duration}
  if(kind==='hit'){this.hit=t+.16;this.critical=d.head;this.fatal=d.kill}
  if(kind==='damage'){this.impact=t+.59;this.angle=d}
  if(kind==='note')note(d)
  if(kind==='loot')note(d+' equipped')
  if(kind==='gear')note(['Health restored','Pulse active','Armor equipped'][d])
  if(kind==='respawn'){this.impact=0;note('Eliminated by '+d+'   /   Respawned',1.85)}
  if(kind==='kill'){
   this.feed.unshift({...d,expires:t+4.2});this.feed.length=Math.min(4,this.feed.length)
   if(!d.from.id||d.assist){
    this.awardT=t+1.7
    this.award=d.assist?'ASSIST   +50':(d.head?'HEADSHOT   +150':'ELIMINATION   +100')
    this.streak=d.from.streak;this.elim=d.name
    if(d.assist)this.streak=0
   }
  }
 }
 draw(m,view,mobile,hints,showScore){
  const simple=view.software
  if(this.simple!==simple){this.simple=simple;this.resize()}
  const c=this.c,r=this.r,p=m.me,t=m.time
  const u=Math.min(1.42,Math.max(.7,Math.min(innerWidth/1160,innerHeight/720)))
  const W=innerWidth/u,H=innerHeight/u,x=W/2,y=H/2,narrow=innerWidth<610,small=innerHeight<550
  c.setTransform(u*r,0,0,u*r,0,0);c.clearRect(0,0,W,H)
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function txt(str,x,y,size=17,color=white,align='left',font='Barlow'){
   c.font=size+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
   c.shadowColor='#06131fbd';c.shadowBlur=simple?0:3;c.shadowOffsetY=1;c.fillText(str,x,y)
   c.shadowBlur=0;c.shadowOffsetY=0
  }
  function line(x,y,a,b,col,width=1){
   c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
  }
  function circle(x,y,r,color,stroke=0){
   c.beginPath();c.arc(x,y,r,0,TAU)
   if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}else{c.fillStyle=color;c.fill()}
  }
  function arrow(s,col){
   c.beginPath();c.moveTo(0,-s);c.lineTo(s*.75,s*.8);c.lineTo(0,s*.43);c.lineTo(-s*.75,s*.8);c.closePath();c.fillStyle=col;c.fill()
  }
  const scope=m.gun.id===2?clamp((p.ads-.5)*3,0,1):0,outer=Math.min(x,y)*.82
  if(scope>0){
   c.save();c.globalAlpha=scope
   c.beginPath();c.rect(0,0,W,H);c.arc(x,y,outer,0,TAU,true)
   c.fillStyle='#02070df1';c.fill('evenodd')
   const lens=c.createRadialGradient(x,y,outer*.67,x,y,outer)
   lens.addColorStop(0,'#6de7fa00');lens.addColorStop(.8,'#14324630');lens.addColorStop(1,'#04101bce')
   circle(x,y,outer,lens)
   for(const [k,color,width] of [[10,'#232c34',15],[18,'#06090d',3],[2,'#0d1317',7],[-1,'#99b7cd',1],[13,'#405060',1]])circle(x,y,outer+k,color,width)
   c.translate(x,y)
   for(let i=0;i<4;i++){
    const col='#0b0d11'
    line(7,0,outer,0,col,1.4);line(.62*outer,0,outer,0,col,4.3)
    for(let j=1;j<6;j++){
      const mark=outer*.087*j,len=j%2?3:6
      line(mark,-len,mark,len,col,1.3)
    }
    c.rotate(Math.PI/2)
   }
   c.restore()
  }
  const blood=clamp((42-p.hp)/60,0,.68)+clamp((this.impact-t)*.86,0,.47)
  if(blood>0){
   const g=c.createRadialGradient(x,y,Math.min(x,y)*.48,x,y,Math.hypot(x,y))
   g.addColorStop(0,'#b1100600');g.addColorStop(1,'rgba(179,19,5,'+Math.min(.93,blood)+')')
   rect(0,0,W,H,g)
  }
  const radarR=narrow?53:small?63:75,left=radarR+(small?16:29),top=radarR+(small?15:24)
  c.save();c.translate(left,top);circle(0,0,radarR,'#081722d9')
  circle(0,0,radarR,'#ccedffb0',1.5);circle(0,0,radarR*.54,'#afcde64f',1)
  c.save();c.beginPath();c.arc(0,0,radarR-1,0,TAU);c.clip()
  const z=radarR/25
  c.scale(z,z);c.rotate(-p.yaw)
  c.translate(-p.x,-p.z)
  for(let k=-25;k<=25;k+=5){line(-25,k,25,k,'#ffffff13',.18);line(k,-25,k,25,'#ffffff13',.18)}
  for(let box of walls){
   rect(box.l,box.n,box.w,box.d,box.h>2?'#647886':'#3c5364')
   rect(box.l,box.n,box.w,.22,'#adc4d1')
  }
  for(let item of m.items)if(item.wait<=0&&!item.drop){
   rect(item.x-.45,item.z-.45,.9,.9,item.kind?'#4be7cb':gold)
  }
  for(let q of m.units.slice(1)){
   if(q.team&&!m.scan&&q.marked<=0&&!clear(p,q,p.eye,q.eye-.3))continue
   c.save();c.translate(q.x,q.z);c.rotate(q.yaw)
   if(!q.team)arrow(1.69,blue)
   else{circle(0,0,1.45,'#401111');circle(0,0,1.12,red)}
   c.restore()
  }
  c.restore();c.save();c.rotate(-p.yaw);c.translate(0,-radarR+10);c.rotate(p.yaw)
  txt('N',0,0,14,white,'center');c.restore()
  c.beginPath();c.moveTo(0,0);c.lineTo(-radarR*.45,-radarR*.62);c.lineTo(radarR*.45,-radarR*.62);c.closePath();c.fillStyle='#ffffff22';c.fill()
  arrow(9,'#3e3422');arrow(7,gold)
  if(m.scan)circle(0,0,radarR*(t%1),'#76ebd9',1)
  c.restore()
  if(!small&&!narrow)txt(arenas[m.opt.map].name.toUpperCase(),left,top+radarR+17,14,white,'center','Mono')
  // Match score and timer
  const y0=small?11:19
  c.save();c.translate(x,y0)
  if(narrow)c.scale(.82,.84)
  rect(-130,0,260,44,ink)
  rect(-130,0,72,44,'#126c99a3');rect(58,0,72,44,'#a53733a3')
  rect(-130,44,72,3,'#0008');rect(58,44,72,3,'#0008')
  rect(-130,44,72*m.scores[0]/m.opt.limit,3,blue);rect(130,44,-72*m.scores[1]/m.opt.limit,3,red)
  txt(pad(m.scores[0]),-94,21,30,white,'center','Oswald');txt(pad(m.scores[1]),94,21,30,white,'center','Oswald')
  let seconds=Math.ceil(m.clock)
  txt(pad(Math.floor(seconds/60))+':'+pad(seconds%60),0,15,18,white,'center','Mono')
  txt('FIRST TO '+m.opt.limit,0,34,13,gold,'center')
  c.restore()
  if(W>=510){
   const y1=y0+65,heading=(p.yaw/TAU*360+360)%360
   c.save();c.translate(x,y1)
   rect(-172,-12,344,32,'#09142267')
   for(let k=Math.ceil((heading-44)/5)*5;k<heading+44;k+=5){
     let px=(k-heading)*3.73,deg=(k+360)%360
     if(Math.abs(px)<21)continue
     let label=['N','NE','E','SE','S','SW','W','NW'][deg/45]
     if(label)txt(label,px,4,16,white,'center')
     else line(px,-2,px,k%15===0?9:4,'#ffffffce',1.4)
   }
   txt(String(Math.round(heading)%360).padStart(3,'0'),0,4,17,gold,'center','Mono')
   c.restore()
  }
  if(!narrow&&(!mobile||!small)){
   let lineIndex=0
   for(let k of this.feed)if(k.expires>t){
    let top=73+lineIndex++*28
    rect(W-244,top,220,25,'#0b1523aa')
    txt(k.from.name,W-163,top+12,16,k.from.team?red:blue,'right')
    txt(k.name,W-104,top+12,16,k.from.team?blue:red)
    c.save();c.translate(W-152,top+7);c.scale(.38,.38);c.fillStyle=white;c.fill(gunPaths[k.weapon]);c.restore()
   }
  }
  for(let q of m.units.slice(1)){
   let enemy=!!q.team
   if(!clear(p,q,p.eye,q.eye-.13))continue
   let loc=view.project(q.x,q.y+2.1,q.z)
   if(!loc||loc.y/u<70||(scope>.6&&Math.hypot(loc.x/u-x,loc.y/u-y)>outer-17))continue
   let lx=loc.x/u,ly=loc.y/u
   if(!enemy&&!small)txt(q.name,lx,ly-11,15,blue,'center')
   c.save();c.translate(lx,ly);c.rotate(Math.PI);arrow(enemy?5:6,enemy?red:blue);c.restore()
   if(enemy&&Math.hypot(lx-x,ly-y)<152){
    rect(lx-24,ly-14,48,4,'#141e29cf')
    rect(lx-24,ly-14,48*q.hp/100,4,q.protection>0?gold:red)
   }
  }
  if(this.impact>t){
   c.save();c.translate(x,y);c.rotate(this.angle-p.yaw)
   c.strokeStyle=red;c.lineWidth=5;c.beginPath();c.arc(0,0,78,-1.98,-1.16);c.stroke();c.restore()
  }
  if(p.ads<.94){
   let gap=5+p.bloom*8+p.run*6
   c.save();c.translate(x,y)
   for(let i=0;i<4;i++){c.rotate(Math.PI/2);line(gap,0,gap+8,0,'#0009',3.7);line(gap,0,gap+8,0,white,1.8)}
   c.restore()
  }
  circle(x,y,2.8,'#050d15ab');circle(x,y,p.ads>.7?2:1.8,p.ads>.7?'#ff4930':white)
  if(this.hit>t){
   c.save();c.translate(x,y);c.rotate(Math.PI/4)
   for(let i=0;i<4;i++){c.rotate(Math.PI/2);line(6,0,17,0,this.fatal?red:this.critical?gold:white,3)}
   c.restore()
  }
  if(this.awardT>t){
   txt(this.award,x,y+64,21,gold,'center')
   txt(this.streak>=3?this.streak+' KILL STREAK':this.elim,x,y+87,16,white,'center')
  }
  let base=H-(small?16:29)
  c.save();c.translate(small?16:30,base)
  const tiny=mobile||narrow||small
  if(tiny)c.scale(.81,.81)
  rect(0,-64,202,64,ink)
  const health=p.hp>35?white:red
  rect(14,-43,21,6,health);rect(21.5,-50,6,20,health)
  txt(String(Math.ceil(p.hp)),47,-40,28,health,'left','Oswald')
  txt(p.armor?'+'+p.armor+' ARMOR':'HP',98,-38,16,p.armor?blue:faint)
  rect(14,-17,174,7,'#ffffff36');rect(14,-17,174*p.hp/100,7,p.hp>35?'#59dcb3':red)
  if(!mobile&&!narrow){
    rect(209,-64,110,64,ink);txt('Q   '+gear[p.kit].name.toUpperCase(),222,-42,17,p.uses?white:faint)
    txt(p.uses?'READY':m.scan>0?Math.ceil(m.scan)+' SEC':'EMPTY',222,-18,14,p.uses?gold:faint,'left','Mono')
  }
  c.restore()
  const gun=m.gun,def=arms[gun.id]
  c.save();c.translate(W-(small?16:30),base)
  if(tiny)c.scale(.81,.81)
  rect(-220,-64,220,64,ink)
  c.save();c.translate(-207,-51);c.scale(.85,.85);c.fillStyle=white;c.fill(gunPaths[gun.id]);c.restore()
  txt(def.name.toUpperCase(),-206,-14,15,faint)
  txt(pad(gun.ammo),-110,-36,38,gun.ammo<=5?gold:white,'left','Oswald')
  txt('/ '+gun.stock,-60,-27,18,faint)
  if(p.reload>0)rect(-220,-3,220*(1-p.reload/def.reload),3,gold)
  else rect(-220,-3,220*gun.ammo/def.size,3,'#e1e9ef')
  c.restore()
  let action=p.reload?'RELOADING':gun.ammo===0?'OUT OF AMMO':gun.ammo<=5&&!mobile?'R    RELOAD':''
  if(action)txt(action,x,y+38,17,gold,'center')
  let near=m.near
  if(near&&!mobile)txt('E    PICK UP   '+(near.kind?gear:arms)[near.id].name.toUpperCase(),x,H*.71,20,gold,'center')
  if(t<this.expiry)txt(this.message.toUpperCase(),x,H*.78,18,white,'center')
  else if(p.protection>0)txt('SPAWN PROTECTION',x,H*.78,16,blue,'center')
  if(!mobile&&!narrow&&!small){
   let msg=hints|| (t<10?'WASD  Move    Shift  Sprint    E  Pick up    1 / 2  Swap    Esc  Pause':'')
   if(msg)txt(msg,x,W<1240?H-107:H-48,14,white,'center','Mono')
  }
  if(showScore){
   const width=Math.min(W-38,454),l=x-width/2
   rect(l,y-181,width,362,'#071321f5')
   txt('TEAM DEATHMATCH',l+22,y-146,24,gold)
   txt('K       D       A',l+width-20,y-142,15,white,'right','Mono')
   m.units.forEach((q,i)=>{
    let py=y-105+i*34
    if(!q.id)rect(l,py-16,width,32,'#ffffff1b')
    txt(q.name,l+22,py,18,q.team?red:blue)
    ;[q.kills,q.deaths,q.assists].forEach((v,j)=>txt(String(v),l+width-169+j*74,py,16,white,'right','Mono'))
   })
  }
  if(this.opt.fps&&this.fps)txt(this.fps+' FPS',18,H-99,14,white,'left','Mono')
 }
}
