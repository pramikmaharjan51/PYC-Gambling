import {arms,clamp} from './match.js'
export class AudioBus{
 constructor(opt){this.opt=opt;this.beat=0;this.next=0;this.wildlife=0;this.bars=0;this.nextCall=0;this.sfx={};this.sfxReady={};this.sfxBuffers={};this.sfxUrls={automatic:'/assets/audio/automatic.mp3',sniper:'/assets/audio/sniper.mp3',pistol:'/assets/audio/pistol.mp3',reload:'/assets/audio/reload.mp3',gunshot:'https://sfxmint.com/dl/impact-gunshot-08.mp3',shotgun:'https://sfxmint.com/dl/shotgun-01.mp3',sniper:'https://sfxmint.com/dl/sniper-shot-01.mp3',burst:'https://sfxmint.com/dl/automatic-gunfire-01.mp3',cock:'https://sfxmint.com/dl/gun-cocking-01.mp3',reload:'https://sfxmint.com/dl/mechanical-reload-08.mp3',empty:'https://sfxmint.com/dl/gun-dry-fire-01.mp3',bulletHit:'https://sfxmint.com/dl/bullet-impact-01.mp3',ricochet:'https://sfxmint.com/dl/bullet-ricochet-01.mp3',hitmarker:'https://sfxmint.com/dl/hitmarker-01.mp3',grenadePin:'https://sfxmint.com/dl/grenade-pin-01.mp3',explosion:'https://sfxmint.com/dl/impact-explosion-02.mp3',equip:'https://sfxmint.com/dl/mechanical-equip-02.mp3',footsteps:'https://sfxmint.com/dl/footsteps-concrete-20.mp3',radio:'https://sfxmint.com/dl/walkie-talkie-01.mp3'}}
 init(){
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return}
  try{
   const ac=this.ctx=new (window.AudioContext||window.webkitAudioContext)()
   const limiter=ac.createDynamicsCompressor()
   this.master=ac.createGain();this.master.connect(limiter);limiter.connect(ac.destination)
   this.volume()
   this.loadSfx()
   this.noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
   let data=this.noise.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   let wind=ac.createBufferSource(),low=ac.createBiquadFilter()
   wind.buffer=this.noise;wind.loop=true;low.type='lowpass';low.frequency.value=400
   this.wind=ac.createGain();this.wind.gain.value=0;wind.connect(low).connect(this.wind).connect(this.master)
   wind.start()
   const rain=ac.createBufferSource(),filter=ac.createBiquadFilter()
   rain.buffer=this.noise;rain.loop=true;filter.type='highpass';filter.frequency.value=1450
   this.rain=ac.createGain();this.rain.gain.value=0
   rain.connect(filter).connect(this.rain).connect(this.master);rain.start()
  }catch{this.ctx=null}
 }
 loadSfx(){
  if(typeof Audio==='undefined')return
  for(const [name,url] of Object.entries(this.sfxUrls)){
   if(url.startsWith('/assets/audio/')){
    fetch(url).then(r=>{if(!r.ok)throw Error('Audio asset '+r.status);return r.arrayBuffer()})
     .then(data=>this.ctx.decodeAudioData(data))
     .then(buffer=>{this.sfxBuffers[name]=buffer;this.sfxReady[name]=true})
     .catch(()=>{this.sfxReady[name]=false})
    continue
   }
   const audio=new Audio();audio.preload='auto';audio.src=url
   audio.addEventListener('canplaythrough',()=>this.sfxReady[name]=true,{once:true})
   audio.addEventListener('error',()=>{this.sfxReady[name]=false},{once:true})
   this.sfx[name]=audio;audio.load()
  }
 }
 playSfx(name,gain=1){
  if(this.opt.muted)return false
  const buffer=this.sfxBuffers[name]
  if(buffer&&this.ctx&&this.master){
   try{
    const source=this.ctx.createBufferSource(),level=this.ctx.createGain()
    source.buffer=buffer;level.gain.value=clamp(gain,0,1)
    source.connect(level).connect(this.master);source.start()
    return true
   }catch{return false}
  }
  const clipSource=this.sfx[name]
  if(!clipSource||!this.sfxReady[name])return false
  try{const clip=clipSource.cloneNode();clip.volume=clamp(this.opt.volume/100*gain,0,1);clip.play().catch(()=>{});return true}catch{return false}
 }
 volume(){
  if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.opt.muted?0:this.opt.volume/100,this.ctx.currentTime,.026)
 }
 ambience(on){
  if(!this.ctx)return
  this.playing=on
  this.wind.gain.setTargetAtTime(on?.072:0,this.ctx.currentTime,.25)
  this.rain.gain.setTargetAtTime(on&&this.opt.weather===2?.03:0,this.ctx.currentTime,.18)
 }
 update(m){
  if(!this.ctx||!this.playing||this.opt.muted)return
  const t=this.ctx.currentTime
  if(t<this.next)return
  const active=m.time-m.me.lastHit<4||m.me.marked>0
  const beat=this.beat++%16,tempo=active?.26:.42
  this.next=t+tempo
  const gain=this.opt.music/100
  const key=[73.42,65.41,55,61.74][Math.floor(this.beat/16)%4]
  if(gain){
   if(beat%4===0){
    this.layer('sine',key,key,tempo*5,.23*gain)
    this.layer('triangle',key*1.5,key*1.5,tempo*4,.066*gain,-.32)
   }
   if(active){
    this.layer('sine',beat%4?91:135,43,.19,.29*gain)
    if(beat%2)this.layer('noise',3900,720,.125,.061*gain,.3)
   }
   if(beat%2===0){
    const n=key*[4,3,4,4.5,6,4,3,2][beat/2]
    this.layer('sine',n,n,.52,.084*gain,beat%4?.4:-.4,tempo*.48)
   }
  }
  if(this.opt.weather===2){
   this.layer('noise',3500+Math.random()*1800,1500,.053,.057,Math.random()*2-1)
  }else if([1,3].includes(m.opt.map)&&t>this.wildlife&&!active){
   this.wildlife=t+6+Math.random()*13
   const pan=Math.random()*1.6-.8
   this.layer('sine',2050,3300,.16,.018,pan)
   this.layer('sine',2900,2220,.23,.015,pan,.21)
  }
 }
 radio(text){
  if(!this.opt.voice||this.opt.muted||!this.ctx||this.opt.volume<1)return
  try{
   const synth=window.speechSynthesis
   const voice=synth.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
   if(!voice||synth.speaking)return
   const line=new SpeechSynthesisUtterance(text.split(' / ').at(-1))
   line.voice=voice;line.volume=this.opt.volume*.006;line.rate=1.04;line.pitch=text.includes('Mira')?1.14:.89
   synth.speak(line)
  }catch{}
 }
 layer(mode,start,end,duration,amount,pan=0,offset=0){
   const ac=this.ctx
   if(!ac||this.opt.muted||!this.master||amount<.0005)return
   const time=ac.currentTime+offset,amp=ac.createGain()
   let src,out
   if(mode==='noise'){
    src=ac.createBufferSource();src.buffer=this.noise
    out=ac.createBiquadFilter();out.type='lowpass';out.Q.value=.74
    src.connect(out);src.start(time,Math.random()*.6)
   }else{
    src=ac.createOscillator();src.type=mode;out=src;src.start(time)
   }
   out.frequency.setValueAtTime(start,time);out.frequency.exponentialRampToValueAtTime(end,time+duration*.8)
   amp.gain.setValueAtTime(.00001,time);amp.gain.linearRampToValueAtTime(amount,time+.003)
   amp.gain.exponentialRampToValueAtTime(.0001,time+duration)
   out.connect(amp)
   if(pan&&ac.createStereoPanner){const node=ac.createStereoPanner();node.pan.value=clamp(pan,-1,1);amp.connect(node).connect(this.master)}
   else amp.connect(this.master)
   src.stop(time+duration+.01)
 }
 click(){this.layer('sine',930,450,.085,.095);this.layer('noise',3410,1050,.078,.13)}
 event(type,d,p){
   if(!this.ctx||this.opt.muted)return
   const play=(...a)=>this.layer(...a)
   if(type==='shot'||type==='step'){
     const dist=Math.hypot(d.x-p.x,d.z-p.z)
     if(type==='step'&&dist>10)return
     const pan=dist?((d.x-p.x)*Math.cos(p.yaw)+(d.z-p.z)*Math.sin(p.yaw))/dist:0
     const gain=d.id===0?.96:.16/(1+dist*.12)
     if(type==='step'){
      const river=this.opt.map===3&&Math.abs(d.x+32)<5&&Math.min(Math.abs(d.z),Math.abs(Math.abs(d.z)-41))>3
      const surface=river?3150:d.y>1?1700:[1120,660,1590,850][this.opt.map]
      play('noise',surface+Math.random()*300,190,river?.34:.19,.42*gain,pan)
      if(river)play('noise',5200,2350,.25,.26*gain,pan,.073)
      if(this.opt.map===2||d.y>1)play('triangle',232,95,.09,.099*gain,pan,.037)
      play('sine',102,43,.12,.18*gain,pan)
      play('noise',4200,2200,.122,.086*gain,pan,.04)
     }else{
      const weapon=d.arms[d.slot].id,cue=weapon<=1?'automatic':weapon===2?'sniper':weapon===3?'shotgun':'pistol'
      if(this.playSfx(cue,gain))return
      const a=arms[weapon].voice*(.925+Math.random()*.115)
      play('noise',dist?2200:7500,290,.31/a,.92*gain,pan)
      play('triangle',221*a,32,.235/a,.57*gain,pan)
      play('sine',94*a,28,.34/a,.46*gain,pan)
      play('noise',1453,184,.65/a,.28*gain,-pan*.75,.087)
      play('triangle',920*a,265*a,.06,.085*gain,pan,.058/a)
      if(this.opt.map===2||this.opt.map===0)play('noise',1310,263,.42,.16*gain,-pan,.16/a)
      if(!d.id&&!d.arms[d.slot].ammo)play('triangle',542*a,282*a,.084,.17,.32,.115)
     }
   }
   if(['swap','ready','loot','reload'].includes(type)){
    const cue=type==='reload'?'reload':type==='loot'?'equip':'cock'
    if(this.playSfx(cue,.8))return
    play('noise',4500,700,.14,.26);play('noise',6120,1220,.1,.35,0,.099);play('triangle',540,140,.07,.11,0,.1)
    if(type==='reload'){
     play('noise',850*d.voice,210,.45,.25,0,.32)
     play('triangle',629*d.voice,290,.103,.19,.26,d.reload*.59)
     play('noise',3100*d.voice,370,.18,.27,.27,d.reload*.62)
     if(d.pellets)for(let j=0;j<3;j++)play('noise',2610,720,.1,.18,.26,.49+j*.16)
    }
    if(type==='loot')play('sine',520,800,.2,.14,0,.19)
   }
   if(type==='checkpoint'){play('sine',494,494,.23,.147);play('sine',740,740,.52,.17,0,.11)}
   if(type==='empty'){if(!this.playSfx('empty',.7))play('triangle',520*d,220,.07,.095)}
   if(type==='grenade-pin')this.playSfx('grenadePin',.9)
   if(type==='explosion'){if(!this.playSfx('explosion',1))play('noise',1200,42,.8,.7)}
   if(type==='impact'&&!this.playSfx('bulletHit',.55))play('noise',2800,720,.17,.13)
   if(type==='hitmarker')this.playSfx('hitmarker',.5)
   if(type==='ricochet')this.playSfx('ricochet',.6)
   if(type==='trace'&&d.shatter){
    const g=.48/(1+.14*d.near)
    play('noise',7300,1540,.54,g)
    for(let i=0;i<6;i++)play('sine',1610+i*262,1320+i*288,.28,g*.18,.16,i*.037)
   }
   if(type==='trace'&&!d.p.id&&!d.hit&&d.near<50){
    const f=arms[d.p.arms[d.p.slot].id].voice
    play('noise',2800*f,720,.17,.13/(1+d.near*.07),.025,.015+d.near*.003)
   }
   if(type==='hit'){
    play('triangle',d.head?1770:920,660,.105,.174)
    if(d.kill){play('sine',620,620,.23,.22);play('sine',935,932,.34,.19,0,.092)}
   }
   if(type==='gear'||type==='spawn'||type==='respawn'){
    play('sine',290,640,.24,.21);play('sine',690,963,.34,.125,0,.155)
   }
   if(type==='damage'||type==='land'){play('noise',580,200,.41,.5);play('sine',130,37,.18,.27)}
   if(type==='end'){
    const notes=d[0]>d[1]?[330,494,659,988]:[294,220,196,147]
    notes.forEach((n,i)=>play('triangle',n,n,.88,.21,0,i*.15))
   }
 }
}
