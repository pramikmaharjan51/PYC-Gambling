import {Match,input,arms,gear,levels,clamp,arenas,selectArena} from './match.js'
import {icon,silhouette,branding,flurry} from './design.js'
import {HUD} from './hud.js'
import {AudioBus} from './sound.js'
const $=id=>document.getElementById(id)
const home=$('home'),game=$('game'),canvas=$('scene'),panel=$('panel'),pane=$('pane'),foot=$('foot')
const opts={map:0,vision:0,primary:0,kit:0,limit:30,difficulty:1,volume:70,muted:false,sensitivity:50,fov:72,quality:1,motion:matchMedia('(prefers-reduced-motion:reduce)').matches?0:1,fps:false}
try{
 const prefs=JSON.parse(localStorage.getItem('pyc.preferences.1'))
 for(let key in opts)if(typeof prefs?.[key]===typeof opts[key])opts[key]=prefs[key]
}catch{}
const audio=new AudioBus(opts),hud=new HUD($('hud'),opts)
let view,match,state='home',page='',mouseLocked=false,held={},u=input(),mobile=matchMedia('(pointer:coarse)').matches
let fpsStart=0,frames=0,samples=0,last=0,stickId=null,lookId=null,fireId=null,dragging=false,mx=0,my=0
const mobilePanel=$('touch'),pickBtn=document.querySelector('[data-touch=pickup]')
const kitBtn=document.querySelector('[data-touch=kit]'),aimBtn=document.querySelector('[data-touch=aim]')
const joystick=$('stick'),knob=joystick.firstElementChild
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
branding($('title'));flurry($('weather'),()=>state==='home')
function preferences(){
 try{localStorage.setItem('pyc.preferences.1',JSON.stringify(opts))}catch{}
 game.classList.toggle('night',opts.vision===1)
 const arena=arenas[opts.map]
 $('arenaName').innerHTML=arena.name+'<small>'+arena.region+'</small>'
 $('loading').querySelector('b').textContent=arena.name
 canvas.setAttribute('aria-label',arena.name+' first-person arena')
 $('summary').innerHTML=levels[opts.difficulty]+' bots &nbsp; · &nbsp; First to '+opts.limit
 $('sound').innerHTML=icon(opts.muted?'muted':'audio')
 $('sound').title=opts.muted?'Enable audio':'Mute audio'
 $('sound').setAttribute('aria-label',$('sound').title)
 audio.volume()
}
preferences()
$('playTab').onclick=()=>$('start').focus()
$('sound').onclick=()=>{opts.muted=!opts.muted;preferences();audio.init();audio.click()}
const fullButton=$('fullscreen')
if(!document.fullscreenEnabled)fullButton.hidden=true
fullButton.onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
}
document.addEventListener('fullscreenchange',()=>{
 fullButton.innerHTML=icon(document.fullscreenElement?'shrink':'expand')
 fullButton.setAttribute('aria-label',fullButton.title=document.fullscreenElement?'Exit fullscreen':'Fullscreen')
})
for(let b of document.querySelectorAll('[data-open]'))b.onclick=()=>openPanel(b.dataset.open)
function button(str,fn,secondary=false){
 let b=document.createElement('button');b.className=secondary?'secondary':'primary';b.innerHTML=str;b.onclick=fn;foot.appendChild(b)
}
function group(key,labels,values=labels.map((_,i)=>i),cls=''){
 return '<div class="opts '+cls+'">'+labels.map((str,i)=>'<button data-value="'+values[i]+'" data-key="'+key+'" class="option '+(opts[key]===values[i]?'selected':'')+'" aria-pressed="'+(opts[key]===values[i])+'">'+str+'</button>').join('')+'</div>'
}
function slider(key,name,min,max,suffix=''){
 return '<label class="control">'+name+'<input type="range" data-id="'+key+'" min="'+min+'" max="'+max+'" value="'+opts[key]+'"><output>'+opts[key]+suffix+'</output></label>'
}
function listing(rows){
 return rows.map(([key,value])=>'<div class="control"><span>'+value+'</span><kbd>'+key+'</kbd></div>').join('')
}
function results(){
 let html=''
 for(let team of [0,1]){
   const color=team?'red':'blue'
   html+='<div class="scoreline '+color+'">'+(team?'Crimson':'Avalanche')+'<b>'+match.scores[team]+'</b></div><table><tr><th>Player</th><th>Kills</th><th>Deaths</th><th>Assists</th></tr>'
   for(let p of match.units.filter(v=>v.team===team).sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths)){
    html+='<tr class="'+(!p.id?'player':'')+'"><td>'+p.name+'</td><td>'+p.kills+'</td><td>'+p.deaths+'</td><td>'+p.assists+'</td></tr>'
   }
   html+='</table>'
 }
 return html
}
function openPanel(id,detail=''){
 const repeat=page===id&&panel.open
 page=id
 if(!repeat){audio.init();audio.click()}
 const titles={controls:'Controls',loadout:'Loadout',settings:'Settings',match:'Match settings',pause:'Match paused',end:match?.scores[0]===match?.scores[1]?'Draw':match?.scores[0]>match?.scores[1]?'Victory':'Defeat',error:'Unable to start'}
 $('heading').textContent=titles[id]
 let html=''
 foot.replaceChildren()
 if(id==='loadout'){
  html='<h3>Primary weapon</h3>'+group('primary',arms.slice(0,4).map((w,i)=>silhouette(i)+w.name+'<small>'+w.type+'<br>'+w.size+' rounds</small>'),[0,1,2,3],'arms')
  html+='<h3>Equipment</h3>'+group('kit',gear.map(g=>'<span class="opt-icon">'+icon(g.icon)+'</span>'+g.name+'<small>'+g.desc+'</small>'))
  html+='<p>You also carry the Lynx sidearm. Pickups replace your primary weapon or equipment until you respawn.</p>'
 }else if(id==='match'){
  html='<p>4v4 Team Deathmatch<br>You and three bots face four rival bots. The first team to reach the target wins. After five minutes, the higher score wins.</p>'
  html+='<h3>Arena</h3>'+group('map',arenas.map(a=>a.name))
  html+='<h3>View</h3>'+group('vision',['Daylight','Night vision'])
  html+='<h3>Enemy difficulty</h3>'+group('difficulty',levels)+'<h3>Score limit</h3>'+group('limit',[15,30,50],[15,30,50])
 }else if(id==='controls'){
  const keys=listing([['W A S D','Move'],['Mouse / Arrows','Look around'],['Left click / F','Fire'],['Right click','Hold to aim'],['1 / 2 / Wheel','Switch weapon'],['R','Reload'],['E','Pick up gear or gun'],['Q','Use equipment'],['Shift / Space','Sprint / Jump'],['C','Hold to crouch'],['N','Toggle night vision'],['Tab / Esc','Scoreboard / Pause']])
  const tips='<p>Move with the left stick. Push it forward to sprint. Drag on the right to look, or drag the fire button to aim while shooting. Tap the crosshair to zoom. Landscape orientation gives the best view.</p>'
  html=mobile?'<h3>Touch</h3>'+tips+'<h3>Keyboard & mouse</h3>'+keys:keys+'<br><h3>Touch</h3>'+tips
 }else if(id==='settings'){
  html='<h3>Audio & camera</h3>'+slider('volume','Sound volume',0,100,'%')+slider('sensitivity','Look sensitivity',5,100)+slider('fov','Field of view',58,95,'°')
  html+='<br><h3>Graphics</h3>'+group('quality',['Low','Balanced','High'])
  html+='<h3>Camera motion</h3>'+group('motion',['Reduced','Full'])
  html+='<label class="control">Show frame rate<input data-toggle="fps" type="checkbox" '+(opts.fps?'checked':'')+'></label>'
  if(location.protocol==='https:'||location.hostname==='127.0.0.1')html+='<a id="saveFile" href="PYC-gammble-offline.html" download>Save a standalone offline copy</a>'
 }else if(id==='pause'){
  html='<h3>'+arenas[opts.map].name+' &nbsp; / &nbsp; '+levels[opts.difficulty]+' bots</h3>'+results()
  button('Settings',()=>openPanel('settings'),true);button('Controls',()=>openPanel('controls'),true)
  button('Resume',resume)
  html+='<button id="quit" class="secondary" style="width:100%;margin-top:8px">Leave match</button>'
 }else if(id==='end'){
  html='<h3>'+arenas[opts.map].name+' &nbsp; / &nbsp; Final scores</h3>'+results()
  button('Main menu',lobby,true);button('Play again',start)
 }else if(id==='error'){
  html='<p>The arena could not load. Check your connection and reload the page.</p><p id="reason"></p>'
 }
 pane.innerHTML=html
 if(id==='error')$('reason').textContent=detail
 if(id==='pause')$('quit').onclick=lobby
 if(!['pause','end'].includes(id))button(state==='paused'?'Back':'Done',closePanel)
 for(const b of pane.querySelectorAll('[data-key]'))b.onclick=()=>{
   opts[b.dataset.key]=Number(b.dataset.value);preferences();audio.click()
   for(let option of pane.querySelectorAll('[data-key="'+b.dataset.key+'"]')){
     const on=option===b;option.classList.toggle('selected',on);option.setAttribute('aria-pressed',on)
   }
   if(b.dataset.key==='quality')view?.resize()
 }
 for(const el of pane.querySelectorAll('[data-id]'))el.oninput=()=>{
   const key=el.dataset.id;opts[key]=Number(el.value)
   if(key==='volume')opts.muted=false
   el.nextElementSibling.textContent=el.value+(key==='volume'?'%':key==='fov'?'°':'')
   preferences()
 }
 for(const el of pane.querySelectorAll('[data-toggle]'))el.onchange=()=>{opts[el.dataset.toggle]=el.checked;preferences()}
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
function dismiss(){panel.close();page=''}
function closePanel(){
 if(state==='paused')return page==='pause'?resume():openPanel('pause')
 if(state==='over')return lobby()
 dismiss()
}
$('close').onclick=closePanel
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()})
panel.addEventListener('click',e=>{
 if(e.target!==panel)return
 let r=panel.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()
})
function pointer(){
 if(mobile||!canvas.requestPointerLock)return
 try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
}
function clearControls(){
 held={};u=input();dragging=false;stickId=lookId=fireId=null
 knob.style.transform='';document.querySelectorAll('.engaged').forEach(b=>b.classList.remove('engaged'))
}
function unlock(){if(document.pointerLockElement)document.exitPointerLock()}
function pause(){
 if(state!=='playing')return
 state='paused';clearControls();unlock();audio.ambience(false);openPanel('pause')
}
function resume(){
 if(state!=='paused')return
 dismiss();clearControls();state='playing';last=fpsStart=performance.now();frames=0;canvas.focus();pointer();audio.init();audio.ambience(true)
}
function lobby(){
 dismiss();state='home';unlock();clearControls();game.hidden=true;home.hidden=false;audio.ambience(false);$('loading').hidden=true
}
function fault(e){
 console.error(e);lobby()
 openPanel('error',e.message||String(e))
}
function event(kind,d){
 view.event(kind,d);hud.event(kind,d,match.time);audio.event(kind,d,match.me)
 if(kind==='end'){
  state='over';unlock();clearControls();audio.ambience(false);openPanel('end')
 }
}
async function start(){
 if(state==='loading'||state==='playing')return
 dismiss();clearControls();state='loading';home.hidden=true;game.hidden=false;$('loading').hidden=false
 audio.init();audio.click();canvas.focus();pointer()
 try{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  if(view&&view.map!==opts.map){view.dispose();view=null}
  selectArena(opts.map)
  if(!view){
   let lib=await import('./view.js')
   await document.fonts.ready
   view=await lib.initView(canvas,opts)
  }
  view.reset();view.resize();hud.reset();hud.resize()
  match=new Match(opts,event);mobilePanel.hidden=!mobile
  view.render(match)
  last=fpsStart=performance.now();frames=samples=0;state='playing';$('loading').hidden=true
  audio.ambience(true);audio.event('spawn')
  if(document.hidden)pause()
 }catch(e){fault(e)}
}
$('start').onclick=start;$('pause').onclick=pause
document.addEventListener('pointerlockchange',()=>{
 const before=mouseLocked
 mouseLocked=document.pointerLockElement===canvas
 if(before&&!mouseLocked&&state==='playing')pause()
})
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('resize',()=>{hud.resize();view?.resize();if(state==='paused'&&match)view.render(match)})
window.addEventListener('contextmenu',e=>e.preventDefault())
function look(dx,dy,touch=false){
 if(!match||state!=='playing'||Math.abs(dx)>700||Math.abs(dy)>700)return
 const s=(.00045+opts.sensitivity*.000037)*(touch?2.1:1)/(1+match.me.ads*(arms[match.gun.id].zoom-1))
 match.me.yaw+=dx*s;match.me.pitch=clamp(match.me.pitch-dy*s,-1.36,1.36)
}
document.addEventListener('mousemove',e=>{
 if(!mobile&&(mouseLocked||dragging||e.target===canvas)&&Math.abs(e.movementX)+Math.abs(e.movementY)<500)look(e.movementX,e.movementY)
})
document.addEventListener('mousedown',e=>{
 if(state!=='playing'||mobile||(!mouseLocked&&e.target!==canvas))return
 if(!mouseLocked){dragging=true;pointer()}
 if(e.button===0){u.shoot=true;match.shoot(match.me)}
 if(e.button===2)u.aim=true
})
document.addEventListener('mouseup',e=>{
 if(mobile)return
 if(e.button===0)u.shoot=false
 if(e.button===2)u.aim=false
 dragging=!!e.buttons
})
let wheelAt=0
window.addEventListener('wheel',e=>{
 if(state==='playing'&&performance.now()-wheelAt>220){wheelAt=performance.now();match.swap(1-match.me.slot)}
},{passive:true})
window.addEventListener('keydown',e=>{
 if(state==='home'&&!panel.open&&e.code==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();start();return}
 if(state!=='playing'||e.metaKey||e.altKey||e.ctrlKey)return
 e.preventDefault();held[e.code]=true
 if(e.repeat)return
 switch(e.code){
  case 'Escape':case 'KeyP':pause();break
  case 'KeyN':opts.vision=1-opts.vision;preferences();audio.click();break
  case 'KeyR':match.reload();break
  case 'KeyE':match.pickup();break
  case 'KeyQ':match.use();break
  case 'Digit1':case 'Digit2':match.swap(e.code==='Digit1'?0:1);break
  case 'Space':u.jump=true;break
  case 'KeyF':u.shoot=true;match.shoot(match.me);break
 }
})
window.addEventListener('keyup',e=>{held[e.code]=false;if(e.code==='KeyF')u.shoot=false})
document.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'){mobile=true;if(state==='playing')mobilePanel.hidden=false}
 else if(e.pointerType==='mouse'&&state==='home'){mobile=false}
},{capture:true})
function setStick(e){
 let r=joystick.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2
 let d=Math.max(r.width*.37,Math.hypot(a,b))
 u.x=a/d;u.z=-b/d;u.run=u.z>.89
 knob.style.transform='translate('+u.x*r.width*.34+'px,'+(-u.z*r.height*.34)+'px)'
}
joystick.onpointerdown=e=>{stickId=e.pointerId;joystick.setPointerCapture(stickId);setStick(e)}
joystick.onpointermove=e=>{if(e.pointerId===stickId)setStick(e)}
joystick.onlostpointercapture=e=>{if(e.pointerId===stickId){stickId=null;knob.style.transform='';u.x=u.z=0;u.run=false}}
function beginLook(e){lookId=e.pointerId;mx=e.clientX;my=e.clientY;e.currentTarget.setPointerCapture(lookId)}
canvas.onpointerdown=e=>{if(e.pointerType==='touch'&&state==='playing')beginLook(e)}
window.addEventListener('pointermove',e=>{
 if(e.pointerId===lookId){look(e.clientX-mx,e.clientY-my,true);mx=e.clientX;my=e.clientY}
})
for(let b of mobilePanel.querySelectorAll('button')){
 b.onpointerdown=e=>{
  if(state!=='playing')return
  const key=b.dataset.touch;b.setPointerCapture(e.pointerId)
  switch(key){
   case 'shoot':fireId=e.pointerId;beginLook(e);u.shoot=true;match.shoot(match.me);break
   case 'aim':u.aim=!u.aim;break
   case 'duck':u.duck=!u.duck;break
   case 'jump':u.jump=true;break
   case 'reload':match.reload();break
   case 'swap':match.swap(1-match.me.slot);break
   case 'kit':match.use();break
   case 'pickup':match.pickup();break
  }
  b.classList.toggle('engaged',!!u[key]&&key!=='jump')
 }
}
function endPointer(e){
 if(e.pointerId===fireId){u.shoot=false;fireId=null;document.querySelector('[data-touch=shoot]').classList.remove('engaged')}
 if(e.pointerId===lookId)lookId=null
}
window.addEventListener('pointerup',endPointer);window.addEventListener('pointercancel',endPointer)
let prevKit=-1
function frame(now){
 requestAnimationFrame(frame)
 if(state!=='playing')return
 try{
   let dt=clamp((now-last)/1000,0,.13);last=now
   frames++;if(now-fpsStart>750){hud.fps=Math.round(frames*1000/(now-fpsStart));if(++samples>1)view.adapt(hud.fps);frames=0;fpsStart=now}
   const key=k=>held[k]?1:0
   if(!mobile||stickId===null){
    u.x=key('KeyD')-key('KeyA');u.z=key('KeyW')-key('KeyS');u.run=!!(held.ShiftLeft||held.ShiftRight)
   }
   if(!mobile)u.duck=!!held.KeyC
   u.look=key('ArrowRight')-key('ArrowLeft');u.up=key('ArrowUp')-key('ArrowDown')
   const ticks=Math.ceil(dt*90)
   for(let i=0;i<ticks&&!match.done;i++)match.tick(dt/ticks,u)
   view.render(match)
   hud.draw(match,view,mobile,mouseLocked?'':'Mouse or arrows  Look    F  Fire    E  Pick up    P  Pause',held.Tab)
   if(mobile){
    const item=match.near
    pickBtn.hidden=!item
    if(item)pickBtn.textContent='Pick up '+(item.kind?gear:arms)[item.id].name
    if(prevKit!==match.me.kit){prevKit=match.me.kit;kitBtn.innerHTML=icon(gear[prevKit].icon)}
    kitBtn.style.opacity=match.me.uses?1:.48
   }
 }catch(e){fault(e)}
}
requestAnimationFrame(frame)
