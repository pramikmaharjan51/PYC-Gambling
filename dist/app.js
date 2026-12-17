import {journal,chapters,Story,persist,available,options} from './story.js'
import {rules,ruleText,modeConfig} from './modes.js'
import {Room,validateRoom} from './room.js'
import {badge} from './sync.js'
import {Match,input,arms,gear,levels,clamp,arenas,selectArena} from './match.js'
import {icon,silhouette,branding,flurry} from './design.js'
import {HUD} from './hud.js'
import {AudioBus} from './sound.js'
const $=id=>document.getElementById(id)
const home=$('home'),game=$('game'),canvas=$('scene'),panel=$('panel'),pane=$('pane'),foot=$('foot')
const progress=journal()
const opts={archive:0,gesture:1,style:0,finish:0,mode:0,minutes:5,mod:0,route:0,hero:0,map:1,vision:0,primary:2,secondary:4,kit:0,limit:30,difficulty:1,volume:70,muted:false,sensitivity:50,aimSense:72,touchSense:50,fov:72,quality:1,shadows:1,weather:0,day:0,music:24,voice:false,motion:matchMedia('(prefers-reduced-motion:reduce)').matches?0:1,fps:false}
try{
 const prefs=JSON.parse(localStorage.getItem('pyc.preferences.1'))
 for(let key in opts)if(typeof prefs?.[key]===typeof opts[key])opts[key]=prefs[key]
}catch{}
Object.assign(opts,modeConfig(opts),{route:progress.route})
for(const [key,max] of Object.entries({hero:2,map:5,vision:1,primary:3,secondary:5,kit:2,style:2,finish:2,mod:3,difficulty:2,quality:3,shadows:2,weather:2,day:2,motion:1}))
 if(!Number.isInteger(opts[key])||opts[key]<0||opts[key]>max)opts[key]=0
if(![15,30,50].includes(opts.limit))opts.limit=30
for(const [key,lo,hi] of [['sensitivity',5,100],['touchSense',5,100],['aimSense',10,150],['music',0,100],['volume',0,100],['fov',58,95]])opts[key]=clamp(opts[key],lo,hi)
if(!progress.complete[opts.mod-1])opts.mod=0
let mapOpen=false,priorMap=null
const audio=new AudioBus(opts),hud=new HUD($('hud'),opts)
let showroom,view,match,state='home',page='',mouseLocked=false,held={},u=input(),mobile=matchMedia('(pointer:coarse)').matches
let fpsStart=0,frames=0,samples=0,last=0,stickId=null,lookId=null,fireId=null,dragging=false,mx=0,my=0
const mobilePanel=$('touch'),pickBtn=document.querySelector('[data-touch=pickup]')
const kitBtn=document.querySelector('[data-touch=kit]'),aimBtn=document.querySelector('[data-touch=aim]')
const joystick=$('stick'),knob=joystick.firstElementChild
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
branding($('title'));flurry($('weather'),()=>state==='home')
function preferences(){
 try{localStorage.setItem('pyc.preferences.1',JSON.stringify({...opts,map:priorMap??opts.map}))}catch{}
 game.classList.toggle('night',opts.vision===1)
 const arena=arenas[opts.map]
 $('arenaName').innerHTML=arena.name+'<small>'+arena.region+'</small>'
 $('loading').querySelector('b').textContent=arena.name
 canvas.setAttribute('aria-label',arena.name+' first-person arena')
 $('summary').textContent=levels[opts.difficulty]+' bots · '+ruleText(opts)
 $('modeName').textContent=rules[opts.mode].name
 $('sound').innerHTML=icon(opts.muted?'muted':'audio')
 $('sound').title=opts.muted?'Enable audio':'Mute audio'
 $('sound').setAttribute('aria-label',$('sound').title)
 audio.volume();menuScore()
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
 const story=match?.story
 const titles={campaign:'Campaign',emotes:'Emotes',briefing:chapters[detail]?.title,online:'Multiplayer',operators:'Characters',controls:'Controls',loadout:'Loadout',settings:'Settings',match:'Game modes',pause:'Match paused',end:match?.scores[0]===match?.scores[1]?'Draw':match?.scores[0]>match?.scores[1]?'Victory':'Defeat',error:'Unable to start'}
 $('heading').textContent=id==='end'&&story?(story.won?'Mission complete':'Time expired'):id==='pause'&&room?'Online · Match running':titles[id]
 let html=''
 foot.replaceChildren()
 if(id==='campaign'){
  html='<h3>The Fourth Beat · New story</h3><div class="chapterList">'
  for(const i of [5,6,0,1,2,3,4]){
   const chapter=chapters[i]
   if(i===0)html+='</div><h3>Signal Lost · Original story</h3><div class="chapterList">'
   const locked=!available(i,progress)
   const status=locked?'Finish chapter '+(i===6?1:i):progress.steps[i]?'Resume · '+(progress.steps[i]+1)+' / '+chapter.goals.length:progress.complete[i]?'Replay':'Play'
   html+='<button class="chapter" data-chapter="'+i+'" '+(locked?'disabled':'')+'><b>'+(i===4?'SIDE':'0'+(i>=5?i-4:i+1))+'</b><span>'+chapter.title+'<small>'+arenas[chapter.map].name+'</small></span><em>'+status+'</em></button>'
  }
  html+='</div><p class="fine">Checkpoints save in this browser. Field Notes is a combat-free exploration mission.</p>'
  const awards=[progress.complete[5]?'Night shift':'',progress.complete[6]?'Basin rescue':'',progress.quiet?'Silent rescue':'',progress.complete[3]?'Summit':'',progress.complete[4]?'Cartographer':''].filter(Boolean)
  if(awards.length)html+='<h3>Badges · '+awards.join(' · ')+'</h3>'
 }else if(id==='briefing'){
  const i=detail,c=chapters[i]
  html='<h3>'+arenas[c.map].name+' · '+(i===4?'Exploration':'Chapter '+(i>=5?i-4:i+1))+'</h3><p>'+c.brief+'</p>'
  if(i===6&&!progress.steps[i])html+='<h3>Choose your route</h3>'+group('archive',['Freight lift<small>Direct rescue</small>','Archive<small>Recover evidence</small>'])
  if(i===2&&!progress.steps[i])html+='<h3>Choose the recipient</h3>'+group('route',['Clinic<small>35 armor on spawn</small>','Scouts<small>Short route and radar</small>'])
  html+='<p class="fine">Reward · '+c.reward+'<br>Follow the gold marker. Press M or tap Map to see the route.</p>'
  button('Chapters',()=>openPanel('campaign'),true)
  button(progress.steps[i]?'Resume mission':'Start mission',()=>{
   if(i===6&&!progress.steps[i]){progress.archive=opts.archive===1;persist(progress)}
   if(i===2){progress.route=opts.route;persist(progress)}
   start(options(i,progress))
  })
 }else if(id==='online'){
  html='<div id="entry"><label class="control">Call sign <input id="playerName" maxlength="12" value="Player" autocomplete="off"></label><button class="primary" id="createRoom">Create room</button><h3>Join a friend</h3><div class="join"><input id="codeInput" aria-label="Room code" maxlength="8" placeholder="ROOM CODE" autocomplete="off"><button class="secondary" id="joinRoom">Join</button></div></div>'
  html+='<div id="members" hidden><h3>Room code</h3><div class="join"><b id="invite"></b><button id="copyInvite" class="secondary">Copy link</button></div><p id="arenaInfo"></p><div id="roster"></div><button id="launch" class="primary" hidden>Start together</button></div>'
  html+='<p id="roomStatus" role="status"></p><p id="roomNote">2–8 players · Friends with the code can join. The host chooses rules and arena under Modes. Campaign upgrades are disabled. Bots fill empty slots. Keep the host tab open. Rooms use a temporary relay. Direct connections use PeerJS signaling and may share network addresses with players.</p>'
 }else if(id==='operators'){
  html='<div class="characters"><div id="stage"><canvas id="model" aria-label="Drag to rotate the 3D character"></canvas></div><div class="choices"><h3>Choose a character</h3>'+group('hero',['Ridge<small>Fur mantle · Braided beard</small>','Flint<small>Crimson mohawk · Shades</small>','Slate<small>Leather jacket · High collar</small>'])+'<div class="detailBtns"><button class="secondary" id="turn">Turn</button><button class="secondary" id="zoom">Zoom</button></div></div></div>'
  html+='<h3>Outfit</h3>'+group('style',['Original','Woodland','Glacier'])
 }else if(id==='loadout'){
  html='<h3>Primary weapon</h3>'+group('primary',arms.slice(0,4).map((w,i)=>silhouette(i)+w.name+'<small>'+w.type+'<br>'+w.size+' rounds</small>'),[0,1,2,3],'arms')
  html+='<h3>Sidearm</h3>'+group('secondary',arms.slice(4,6).map((w,i)=>silhouette(i+4)+w.name+'<small>'+w.type+'<br>'+w.size+' rounds</small>'),[4,5],'arms')
  html+='<h3>Finish</h3>'+group('finish',['Factory','Bronze','Jade'])
  html+='<h3>Equipment</h3>'+group('kit',gear.map(g=>'<span class="opt-icon">'+icon(g.icon)+'</span>'+g.name+'<small>'+g.desc+'</small>'))
  html+='<h3>Solo upgrade</h3>'+group('mod',['Standard',...['Reserve<small>2 extra magazines</small>','Focus<small>Less spread</small>','Utility<small>One extra charge</small>'].filter((v,i)=>progress.complete[i])])
  if(!progress.complete[2])html+='<p class="fine">Complete story chapters to unlock Reserve, Focus and Utility.</p>'
  html+='<p>Your selected sidearm stays in slot 2. Pickups replace your primary weapon or equipment until you respawn.</p>'
 }else if(id==='match'){
  html='<h3>Team Deathmatch</h3>'+group('mode',rules.slice(0,2).map(o=>o.short))
  html+='<h3>Arcade</h3>'+group('mode',rules.slice(2).map(o=>o.name),[2,3])
  html+='<p class="fine">'+rules[opts.mode].desc+'</p>'
  if(opts.mode===1)html+='<h3>Match duration</h3>'+group('minutes',['2 min','5 min','10 min'],[2,5,10])
  else if(opts.mode!==3)html+='<h3>Score limit</h3>'+group('limit',[15,30,50],[15,30,50])
  html+='<h3>Arena</h3>'+group('map',arenas.map(a=>a.name))
  html+='<h3>View</h3>'+group('vision',['Daylight','Night vision'])
  html+='<h3>Enemy difficulty</h3>'+group('difficulty',levels)
 }else if(id==='emotes'){
  html='<h3>Equip a gesture</h3>'+group('gesture',['Wave','Salute','Victory dance'],[1,2,3])+'<p>Stand still and press B or tap Emote. Move or fire to cancel.</p>'
 }else if(id==='controls'){
  const keys=listing([['W A S D','Move'],['Mouse / Arrows','Look around'],['Left click / F','Fire'],['Right click','Hold to aim'],['1 / 2 / Wheel','Switch weapon'],['R','Reload'],['E','Pick up gear or gun'],['Q','Use equipment'],['Shift / Space','Sprint / Jump'],['C','Crouch or slide while sprinting'],['V','Slide in your movement direction'],['B','Play equipped emote'],['Z','Toggle prone'],['Space near cover','Vault or climb'],['M','World map and inventory'],['N','Toggle night vision'],['Tab / Esc','Scoreboard / Pause']])
  const tips='<p>Move with the left stick. Push it forward to sprint. Drag on the right to look, or drag the fire button to aim while shooting. Tap the crosshair to zoom. Landscape orientation gives the best view.</p>'
  html=mobile?'<h3>Touch</h3>'+tips+'<h3>Keyboard & mouse</h3>'+keys:keys+'<br><h3>Touch</h3>'+tips
 }else if(id==='settings'){
  html='<h3>Audio & camera</h3>'+slider('volume','Sound volume',0,100,'%')+slider('music','Music',0,100,'%')+slider('sensitivity','Look sensitivity',5,100)+slider('aimSense','Aim sensitivity',10,150,'%')+slider('touchSense','Touch sensitivity',5,100)+slider('fov','Field of view',58,95,'°')
  html+='<label class="control">Radio dialogue (local English voice)<input data-toggle="voice" type="checkbox" '+(opts.voice?'checked':'')+'></label>'
  html+='<br><h3>Graphics</h3>'+group('quality',['Low','Medium','High','Ultra'])
  html+='<h3>Shadows</h3>'+group('shadows',['Contact','Static','Dynamic'])
  html+='<h3>Lighting</h3>'+group('day',['Day','Dusk','Cycle'])
  html+='<h3>Weather</h3>'+group('weather',['Local','Clear','Rain'])
  html+='<p>Dynamic shadows use WebGL. Ultra raises the render resolution and shadow detail. The software fallback uses simpler lighting.</p>'
  html+='<h3>Camera motion</h3>'+group('motion',['Reduced','Full'])
  html+='<label class="control">Show frame rate<input data-toggle="fps" type="checkbox" '+(opts.fps?'checked':'')+'></label>'
  if(!portable&&(location.protocol==='https:'||location.hostname==='127.0.0.1'))html+='<a id="saveFile" href="PYC-gammble-offline.html" download>Save a standalone offline copy</a>'
 }else if(id==='pause'){
  html=story?'<h3>'+story.chapter.title+'</h3><p>'+story.summary+'</p><p class="fine">'+(story.step?'Checkpoint '+story.step+' · ':'')+'Mission '+(story.i>=5?story.i-4:story.i+1)+' · '+arenas[opts.map].name+'</p>':'<h3>'+arenas[opts.map].name+' &nbsp; / &nbsp; '+(room?'Room '+room.code:levels[opts.difficulty]+' bots')+'</h3>'+results()
  button('Emotes',()=>openPanel('emotes'),true);button('Settings',()=>openPanel('settings'),true);button('Controls',()=>openPanel('controls'),true)
  button('Resume',resume)
  html+='<button id="quit" class="secondary" style="width:100%;margin-top:8px">Leave match</button>'
 }else if(id==='end'&&story){
  html='<h3>'+story.chapter.title+'</h3><p>'+(story.won?story.ending:'Resume at your last checkpoint and try again.')+'</p>'
  if(story.won)html+='<p class="fine">'+(story.first?'Unlocked · '+story.chapter.reward:'Replay complete')+(story.bonus?' · Silent rescue':'')+'</p>'
  if(story.saved===false)html+='<p>Storage unavailable. Keep this tab open to keep your progress.</p>'
  button('Main menu',lobby,true)
  button(story.won&&(story.i<3||story.i===5)?'Next chapter':story.won?'Chapters':'Retry',()=>{
    lobby()
    if(story.won&&(story.i<3||story.i===5))openPanel('briefing',story.i+1)
    else if(story.won)openPanel('campaign')
    else start(options(story.i,progress))
  })
 }else if(id==='end'){
  html='<h3>'+arenas[opts.map].name+' &nbsp; / &nbsp; Final scores</h3>'+results()
  button('Main menu',lobby,true);if(!room)button('Play again',start)
 }else if(id==='error'){
  html='<p>The arena could not load. Check your connection and reload the page.</p><p id="reason"></p>'
 }
 pane.innerHTML=html
 if(id==='online')wireRoom()
 if(id==='campaign')for(const b of pane.querySelectorAll('[data-chapter]'))b.onclick=()=>openPanel('briefing',+b.dataset.chapter)
 if(id==='error')$('reason').textContent=detail
 if(id==='pause')$('quit').onclick=lobby
 if(!['pause','end','briefing'].includes(id))button(state==='paused'?'Back':id==='online'?'Back to menu':'Done',closePanel)
 for(const b of pane.querySelectorAll('[data-key]'))b.onclick=()=>{
   opts[b.dataset.key]=Number(b.dataset.value);preferences();audio.click()
   for(let option of pane.querySelectorAll('[data-key="'+b.dataset.key+'"]')){
     const on=option===b;option.classList.toggle('selected',on);option.setAttribute('aria-pressed',on)
   }
   if(b.dataset.key==='mode'){openPanel('match');return}
   if(['hero','style'].includes(b.dataset.key))showroom?.show()
   if(b.dataset.key==='quality'){opts.shadows=[0,1,2,2][opts.quality];preferences()
    for(const button of pane.querySelectorAll('[data-key="shadows"]')){
     const on=+button.dataset.value===opts.shadows;button.classList.toggle('selected',on);button.setAttribute('aria-pressed',on)
    }
   }
   if(['quality','shadows','day','weather'].includes(b.dataset.key)){view?.resize();if(match&&state==='paused')view?.render(match)}
 }
 for(const el of pane.querySelectorAll('[data-id]'))el.oninput=()=>{
   const key=el.dataset.id;opts[key]=Number(el.value)
   if(key==='volume')opts.muted=false
   el.nextElementSibling.textContent=el.value+(['volume','aimSense','music'].includes(key)?'%':key==='fov'?'°':'')
   preferences()
 }
 for(const el of pane.querySelectorAll('[data-toggle]'))el.onchange=()=>{opts[el.dataset.toggle]=el.checked;preferences()}
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
 if(id==='operators'){
  const canvas=$('model')
  import('./preview.js').then(mod=>{
   if(!panel.open||!canvas.isConnected)return
   showroom=mod.showroom(canvas,opts)
   $('turn').onclick=()=>showroom.flip()
   $('zoom').onclick=()=>showroom.zoom()
  }).catch(e=>{console.error(e);if(canvas.isConnected)$('stage').textContent='Preview unavailable'})
 }
}
function dismiss(){showroom?.dispose();showroom=null;panel.close();page=''}
function closePanel(){
 if(page==='online')disconnect()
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
 held={};u=input();mapOpen=false;dragging=false;stickId=lookId=fireId=null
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
 disconnect()
 if(priorMap!==null){opts.map=priorMap;priorMap=null;preferences()}
 dismiss();state='home';menuScore();unlock();clearControls();game.hidden=true;home.hidden=false;audio.ambience(false);$('loading').hidden=true
}
function fault(e){
 console.error(e);lobby()
 openPanel('error',e.message||String(e))
}
function event(kind,d){
 room?.record(kind,d)
 if(kind==='skid'){audio.layer('noise',1100,180,.59,.15);return}
 view.event(kind,d);hud.event(kind,d,match.time);audio.event(kind,kind==='end'&&match.story?(match.story.won?[1,0]:[0,1]):d,match.me)
 if(kind==='end'){
  state='over';unlock();clearControls();audio.ambience(false);openPanel('end')
 }
}
async function start(config={},active=null){
 if(state==='loading'||state==='playing')return
 if(!active&&!Number.isInteger(config.mission))config={}
 if(active||Number.isInteger(config.mission)){
  priorMap??=opts.map;opts.map=config.map;preferences()
 }
 dismiss();clearControls();state='loading';menuScore();home.hidden=true;game.hidden=false;$('loading').hidden=false
 audio.init();audio.click();canvas.focus();pointer()
 try{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  if(view&&(view.map!==opts.map||view.hero!==opts.hero||view.style!==opts.style||view.finish!==opts.finish)){view.dispose();view=null}
  selectArena(opts.map)
  if(!view){
   let lib=await import('./view.js')
   await document.fonts.ready
   view=await lib.initView(canvas,opts)
  }
  view.reset();view.resize();hud.reset();hud.resize()
  if(active&&active!==room)return
  match=new Match({...opts,...config},event)
  if(Number.isInteger(config.mission))new Story(match,config.mission,progress)
  mobilePanel.hidden=!mobile
  if(active){
   active.attach(match,event)
   let then=performance.now()
   networkLoop=setInterval(()=>{
    const now=performance.now(),dt=clamp((now-then)/1000,0,.24);then=now
    if(active!==room||active.finished)return
    if(!active.live)hud.event('note','Waiting for players…',match.time)
    try{active.step(dt,now,state==='playing'?u:input())}catch(e){fault(e)}
   },16)
  }
  view.render(match)
  last=fpsStart=performance.now();frames=samples=0;state='playing';$('loading').hidden=true
  audio.ambience(true);audio.event('spawn')
  if(document.hidden)pause()
 }catch(e){fault(e)}
}
$('showMap').onclick=()=>{mapOpen=!mapOpen}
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
 const s=(.00045+(touch?opts.touchSense:opts.sensitivity)*.000037)*(touch?2.1:1)*(1+(opts.aimSense/100-1)*match.me.ads)/(1+match.me.ads*(arms[match.gun.id].zoom-1))
 match.me.yaw+=dx*s;match.me.pitch=clamp(match.me.pitch-dy*s,-1.36,1.36)
}
document.addEventListener('mousemove',e=>{
 if(!mobile&&(mouseLocked||dragging||e.target===canvas)&&Math.abs(e.movementX)+Math.abs(e.movementY)<500)look(e.movementX,e.movementY)
})
document.addEventListener('mousedown',e=>{
 if(state!=='playing'||mobile||(!mouseLocked&&e.target!==canvas))return
 if(!mouseLocked){dragging=true;pointer()}
 if(e.button===0){u.shoot=true;action('fire')}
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
 if(state==='playing'&&performance.now()-wheelAt>220){wheelAt=performance.now();action(1-match.me.slot)}
},{passive:true})
window.addEventListener('keydown',e=>{
 if(state==='home'&&!panel.open&&e.code==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();start();return}
 if(state!=='playing'||e.metaKey||e.altKey||e.ctrlKey)return
 e.preventDefault();held[e.code]=true
 if(e.repeat)return
 if(match?.story?.intro&&e.code==='Space'){match.story.intro=0;return}
 switch(e.code){
  case 'Escape':case 'KeyP':pause();break
  case 'KeyV':u.dash=true;u.prone=u.duck=false;break
  case 'KeyB':u.gesture=opts.gesture;break
  case 'KeyM':mapOpen=!mapOpen;break
  case 'KeyZ':u.prone=!u.prone;break
  case 'KeyN':opts.vision=1-opts.vision;preferences();audio.click();break
  case 'KeyR':action('reload');break
  case 'KeyE':action('pickup');break
  case 'KeyQ':action('kit');break
  case 'Digit1':case 'Digit2':action(e.code==='Digit1'?0:1);break
  case 'Space':u.jump=true;break
  case 'KeyF':u.shoot=true;action('fire');break
 }
})
window.addEventListener('keyup',e=>{held[e.code]=false;if(e.code==='KeyF')u.shoot=false})
document.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'){if(match?.story?.intro>0)match.story.intro=0;mobile=true;if(state==='playing')mobilePanel.hidden=false}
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
   case 'shoot':fireId=e.pointerId;beginLook(e);u.shoot=true;action('fire');break
   case 'aim':u.aim=!u.aim;break
   case 'duck':u.duck=!u.duck;break
   case 'dash':u.dash=true;u.prone=u.duck=false;break
   case 'gesture':u.gesture=opts.gesture;break
   case 'jump':u.jump=true;break
   case 'reload':action('reload');break
   case 'swap':action(1-match.me.slot);break
   case 'kit':action('kit');break
   case 'pickup':action('pickup');break
  }
  b.classList.toggle('engaged',!!u[key]&&!['jump','dash','gesture'].includes(key))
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
   if(state==='playing')audio.update(match)
   const s=match.story
   if(s&&!s.intro&&s.voiced!==s.step){s.voiced=s.step;audio.radio(s.goal.line)
    if(s.i>=5){
     const knocks=s.i===6&&s.step===s.goals.length-1?4:3
     for(let j=0;j<knocks;j++){
      const delay=.15+j*.315+(j===3?.36:0)
      audio.layer('sine',j===3?220:155,63,.24,.18,-.18,delay)
      audio.layer('noise',1300,270,.087,.09,.14,delay)
     }
    }}
   const ticks=room?0:Math.ceil(dt*90)
   for(let i=0;i<ticks&&!match.done;i++)match.tick(dt/ticks,u)
   view.render(match)
   hud.draw(match,view,mobile,mouseLocked?'':'V  Slide    B  Emote    F  Fire    P  Pause',held.Tab,mapOpen)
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

const portable=document.body.hasAttribute('data-portable')
let room=null,networkLoop=null
function disconnect(){
 clearInterval(networkLoop);networkLoop=null
 room?.shutdown();room=null
}
function action(key){
 if(match?.story?.intro>0){match.story.intro=0;return}
 if(room&&!room.host){
  if(room.replica&&room.replica.queue.length<6)room.replica.queue.push(key)
  return
 }
 if(key==='fire')match.shoot(match.me)
 if(key==='reload')match.reload()
 if(key==='pickup')match.pickup()
 if(key==='kit')match.use()
 if(key===0||key===1)match.swap(key)
}
function wireRoom(){
 const get=id=>document.getElementById(id)
 const fault=text=>{if(get('roomStatus'))get('roomStatus').textContent=text}
 const connect=host=>{
  const code=host?'':get('codeInput').value.trim().toUpperCase()
  if(!host&&!validateRoom(code)){fault('Enter the eight characters from your host.');return}
  const name=badge(get('playerName').value)
  get('entry').hidden=true;get('members').hidden=false;get('roomNote').hidden=true
  const current=new Room({...opts,name,code},{
   status(r){
    if(!get('members')||r.started)return
    get('invite').textContent=r.code
    get('launch').hidden=!r.host||r.links.size===0
    get('copyInvite').hidden=!r.host
    get('roster').replaceChildren()
    for(let i of [0,4,1,5,2,6,3,7]){
     const p=r.seats[i],div=document.createElement('div')
     div.className=i>3?'red':'blue'
     div.textContent=p?p.name+(i===r.id?' (you)':'')+(i===0?' · Host':''):'Bot'
     get('roster').appendChild(div)
    }
    get('arenaInfo').textContent=arenas[r.config.map]?.name+' · '+rules[r.config.mode]?.name+' · '+ruleText(r.config)
    fault(r.status)
   },
   start(settings,active){start(settings,active)},
   error(message){
    if(room!==current)return
    if(state!=='home')lobby()
    else disconnect()
    openPanel('online');$('roomStatus').textContent=message
   }
  })
  room=current;current.connect()
 }
 $('createRoom').onclick=()=>connect(true)
 $('joinRoom').onclick=()=>connect(false)
 $('launch').onclick=()=>room?.begin()
 $('codeInput').value=inviteCode
 $('codeInput').onkeydown=e=>{if(e.key==='Enter')connect(false)}
 $('copyInvite').onclick=async()=>{
  const url=new URL(location.href);url.hash='room='+room.code
  try{await navigator.clipboard.writeText(url.href);$('copyInvite').textContent='Link copied'}
  catch{fault('Share room code '+room.code+' with friends.')}
 }
}
const inviteCode=(location.hash.match(/^#room=([A-Z2-9]{8})$/i)?.[1]||'').toUpperCase()
if(portable){$('multiplayer').hidden=true;document.title='PYC gammble · Offline edition'}
else if(inviteCode)openPanel('online')
window.addEventListener('pagehide',disconnect)

// Four bars in D minor. Schedule on the audio clock so the pulse stays steady.
function menuScore(){
 const ac=audio.ctx
 if(!ac||!audio.master)return
 if(!audio.theme){
  const bus=audio.theme=ac.createGain()
  bus.gain.value=0;bus.connect(audio.master)
  let next=0,beat=0
  function note(freq,at,duration,level,type='sine',end=freq){
   const osc=ac.createOscillator(),env=ac.createGain()
   osc.type=type;osc.frequency.setValueAtTime(freq,at)
   osc.frequency.exponentialRampToValueAtTime(end,at+duration*.42)
   env.gain.setValueAtTime(.0001,at)
   env.gain.exponentialRampToValueAtTime(level,at+Math.min(.064,duration*.08))
   env.gain.exponentialRampToValueAtTime(.0001,at+duration)
   osc.connect(env).connect(bus);osc.start(at);osc.stop(at+duration+.02)
  }
  const tune=[62,0,65,69,0,67,65,0,58,0,62,65,0,62,60,0,55,0,58,62,67,0,65,62,57,0,61,64,69,67,64,61]
  const hz=m=>440*2**((m-69)/12)
  function schedule(){
   if(!audio.inMenu||ac.state!=='running')return
   next=Math.max(next,ac.currentTime+.01)
   while(next<ac.currentTime+.24){
    const root=[38,34,31,33][beat>>3],lead=tune[beat]
    if(!(beat%8)){
     note(hz(root),next,3.7,.34)
     note(hz(root+7),next,3.2,.13,'triangle')
    }
    if(beat%4===0||beat%8===5)note(beat%4?136:92,next,.28,.27,'sine',44)
    if(lead){
     note(hz(lead),next,1.12,.18,'triangle')
     note(hz(lead+12),next+.02,.54,.059)
     note(hz(lead),next+.54,.89,.045)
    }
    beat=(beat+1)%32;next+=.36
   }
  }
  setInterval(schedule,85)
  audio.scheduleMenu=schedule
 }
 audio.inMenu=state==='home'&&!document.hidden&&!opts.muted&&opts.music>0
 audio.theme.gain.setTargetAtTime(audio.inMenu?opts.music/100:0,ac.currentTime,.085)
 audio.scheduleMenu()
}
function unlockTheme(){
 if(state!=='home')return
 audio.init();menuScore()
}
for(const kind of ['pointerdown','keydown','click'])window.addEventListener(kind,unlockTheme,{capture:true})
document.addEventListener('visibilitychange',menuScore)
