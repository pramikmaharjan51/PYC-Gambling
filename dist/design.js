// Hand-drawn glyphs and iconography shared by the lobby and HUD.
export const icons={
 play:'<path d="M5 2l16 10L5 22Z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M6 3h4v18H6zm8 0h4v18h-4z" stroke="none" fill="currentColor"/>',
 tune:'<path d="M2 6h5m4 0h11M2 18h12m4 0h4"/><circle cx="9" cy="6" r="2.4"/><circle cx="16" cy="18" r="2.4"/>',
 audio:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',
 muted:'<path d="M2 9h4l5-5v16l-5-5H2zM16 9l6 6m0-6-6 6"/>',
 settings:'<path d="m10 2-.6 2.4-2.1 1.2L5 5 3 8.6l1.7 1.8v3.1L3 15.4 5 19l2.3-.7 2.1 1.3.6 2.4h4l.6-2.4 2.1-1.3 2.3.7 2-3.6-1.7-1.9v-3.1L21 8.6 19 5l-2.3.6-2.1-1.2L14 2z"/><circle cx="12" cy="12" r="3.3"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
 shrink:'<path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 pin:'<path d="M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
 crossed:'<g fill="currentColor" stroke="none"><path id="blade" d="M1 1l4.9 1.6L18 14.8l1.8-1.8 1.4 1.45-2.32 2.33 3.95 3.94-2.08 2.08-3.96-3.95-2.32 2.32-1.45-1.45 1.8-1.8L2.6 5.9z"/><path d="M23 1l-1.6 4.9-5.6 5.5-3.2-3.25 5.5-5.55zM1.1 20.72l3.98-3.94-2.32-2.33L4.2 13 6 14.8l2.15-2.2 3.25 3.2-2.2 2.12 1.8 1.8-1.45 1.45-2.33-2.32-3.96 3.95Z"/></g>',
 med:'<rect x="2" y="6" width="20" height="15" rx="2"/><path d="M8 6V3h8v3M12 10v7m-3.5-3.5h7"/>',
 pulse:'<path d="M2 12h5l3-7 4 14 3-7h5M5 18a9 9 0 0 0 13 1M6 5a9 9 0 0 1 13 1"/>',
 shield:'<path d="M12 2 3.8 5v6q0 7 8.2 11 8.2-4 8.2-11V5ZM12 6l5 2v4l-5 6z" fill-rule="evenodd"/>',
 aim:'<circle cx="12" cy="12" r="8"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',
 fire:'<g transform="rotate(34 12 12)"><path d="M8 18V9l1-1V5l3-4 3 4v3l1 1v9ZM8 21h8M9 8h6"/></g>',
 jump:'<path d="M3 20h18M6 11l6-7 6 7M12 4v12"/>',
 duck:'<circle cx="15" cy="4" r="2"/><path d="M12 8 7 14l8 1-3 6M12 8l4 4h5M7 14l-1 5H2"/>',
 reload:'<path d="M21 11a9 9 0 1 0-2 7m2-7h-6m6 0V5"/>',
 swap:'<path d="M2 8h19l-5-5m6 13H3l5 5"/>'
}
export const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[n]+'</svg>'
export const profiles=[
 'M1 9h21l6-4h15v-4h12v4h29v4h13v4H80v2H60l4 12H53l-4-11H39l-3 10h-8l3-12H18L1 20Z',
 'M7 8h20V5h14V2h12v3h24v5h12v4H72v3H59v11H48V17H37l-2 9H24l3-11H7Z',
 'M0 11h22l4-4h9V4h-3V0h25v5h-5v2h26v3h22v3H68l-4 3H53v8H41v-8H29l-4 10h-7l2-11-20 6Z',
 'M0 15l25-6h19l3-4h15v3h37v5h-8v4H56l-3-2H38l4 10h-9l-6-9-26 8Z',
 'M29 4h43v8H51l-7 15H32l4-16h-7Z'
]
export const silhouette=i=>'<svg class="silhouette" viewBox="0 0 100 30"><path fill="currentColor" d="'+profiles[i]+'"/></svg>'
const letters={
 P:'M0 0H52L62 10V53L52 63H21V100H0ZM21 17V45H41V17Z',
 Y:'M0 0H22L32 35 43 0H65L43 59V100H21V59Z',
 C:'M11 0H52L63 11V36H41V18H22V82H41V62H63V89L52 100H11L0 89V11Z',
 G:'M11 0H53L64 11V33H42V18H22V82H42V61H32V44H64V89L53 100H11L0 89V11Z',
 A:'M17 0H51L69 100H46L44 82H24L22 100H0ZM26 65H42L34 16Z',
 M:'M0 100V0H29L40 54 51 0H80V100H60V43L48 100H32L20 43V100Z',
 B:'M0 0H52L62 10V41L54 49 63 57V90L53 100H0ZM21 17V41H40V17ZM21 58V83H41V58Z',
 L:'M0 0H22V81H53V100H0Z',E:'M0 0H56V19H22V40H51V58H22V81H56V100H0Z'}
export function branding(canvas){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 // Paint at the final aspect ratio before applying the printed, weathered surface.
 function line(str,widths,y,height,total,colors){
  let g=ctx.createLinearGradient(0,y,0,y+height)
  g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1])
  ctx.fillStyle=g;ctx.save()
  ctx.translate(0,y);ctx.scale(total/(widths.reduce((a,b)=>a+b,0)+6*(str.length-1)),height/100)
  for(let i=0;i<str.length;i++){
    ctx.fill(new Path2D(letters[str[i]]),'evenodd');ctx.translate(widths[i]+6,0)
  }
  ctx.restore()
 }
 line('PYC',[62,65,63],0,307,610,['#ffbd44','#ffad22'])
 line('GAMMBLE',[64,69,80,80,63,53,56],345,h-345,w,['#fffefa','#e6e6e1'])
 let seed=94
 const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 let bits=ctx.getImageData(0,0,w,h)
 for(let i=3;i<bits.data.length;i+=4)if(bits.data[i])bits.data[i]-=rand()**5*41
 ctx.putImageData(bits,0,0)
 ctx.globalCompositeOperation='destination-out'
 for(let n=0;n<7800;n++){
   const x=rand()*w,y=rand()*h,r=rand()**6*4+.36
   ctx.fillStyle='rgba(0,0,0,'+(.11+rand()**2*.85)+')'
   for(let j=0;j<4;j++)ctx.fillRect(x+rand()*6,y+rand()*8,r*rand()*1.7,r*rand())
 }
 for(let n=0;n<78;n++){
  ctx.save();ctx.translate(rand()*w,rand()*h);ctx.rotate(rand()*3)
  ctx.fillStyle='#0004';ctx.fillRect(0,0,rand()*85,1.6);ctx.restore()
 }
}
export function flurry(canvas,visible){
 const ctx=canvas.getContext('2d')
 const specks=Array.from({length:108},()=>[Math.random(),Math.random(),Math.random()*.9+.3,Math.random()<.35])
 let last=0
 function draw(t){
  if(visible()&&!document.hidden&&t-last>33){
   let w=innerWidth,h=innerHeight
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   ctx.clearRect(0,0,w,h)
   for(const [a,b,s,warm] of specks){
    let x=((a+1-t*.000026*s)%1+1)%1*w,y=((b+1+t*.000047*s*(warm?-1:1))%1+1)%1*h
    if(warm&&y<h*.48)continue
    ctx.fillStyle=warm?'#ffc453':'#d5efff'
    ctx.globalAlpha=(.43+.23*Math.cos(t*.001+a*70))*(warm?1:.78)
    ctx.beginPath();ctx.ellipse(x,y,s,s*(warm?3:1.76),warm?.73:.57,0,Math.PI*2);ctx.fill()
   }
   last=t
  }
  requestAnimationFrame(draw)
 }
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)requestAnimationFrame(draw)
}
