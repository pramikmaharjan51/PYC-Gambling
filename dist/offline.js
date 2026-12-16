// Only the hosted version runs this script. The portable file embeds every asset.
const badge=document.getElementById('offline')
function status(text,ready=false){
 badge.textContent=text
 badge.classList.toggle('ready',ready)
 badge.hidden=false
}
async function install(){
 if(!('serviceWorker' in navigator)||!window.isSecureContext){
   status('Online only')
   return
 }
 status('Saving for offline play…')
 try{
  const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
  function check(worker){
   if(!worker)return
   const pipe=new MessageChannel()
   pipe.port1.onmessage=({data})=>{
    pipe.port1.close()
    if(data===true)status('Offline ready',true)
    else status('Online only')
   }
   worker.postMessage('check-cache',[pipe.port2])
  }
  navigator.serviceWorker.addEventListener('controllerchange',()=>check(navigator.serviceWorker.controller))
  const next=reg.installing
  if(next)next.addEventListener('statechange',()=>{
   if(next.state==='redundant'&&!reg.active)status('Offline save failed')
  })
  const active=await navigator.serviceWorker.ready
  check(active.active)
 }catch{status('Online only')}
}
install()
