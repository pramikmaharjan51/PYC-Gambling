// Keep a consistent virtual link when a finite-lived server connection rolls over.
export function relay(r,url){
 const key=r.token+r.nonce, links=new Map()
 let live,misses=0,established=false,ping,timeout
 function send(payload){
  if(live?.readyState===1)live.send(JSON.stringify(payload))
 }
 function channel(token){
  return {relay:true,token, get open(){return live?.readyState===1},
   get bufferSize(){return (live?.bufferedAmount||0)/24000},
   send(value){send({action:'data',to:token,value})},
   close(){if(r.host)send({action:'drop',to:token})}}
 }
 function open(){
  if(r.closed||r.finished||(!r.host&&r.link&&!r.link.relay))return
  try{live=new WebSocket(url)}catch{if(!r.host)r.broker();return}
  const ws=live
  timeout=setTimeout(()=>ws.close(),4200)
  ws.onopen=()=>send({action:r.host?'create':'join',code:r.code,token:key})
  ws.onmessage=e=>{
   if(r.closed||ws!==live)return
   const msg=JSON.parse(e.data)
   if(msg.action==='ok'){
    established=r.relayOnline=true;misses=0;clearTimeout(timeout)
    ping=setInterval(()=>send({action:'ping'}),15000)
    if(r.host)r.message('Online · Room relay connected')
    else if(!r.link||r.link.relay){r.link=channel();r.hello()}else ws.close()
   }else if(r.host){
    let link=links.get(msg.token)
    if(msg.action==='left'){
     if(!link)return
     link.away=true
     r.later(()=>{if(link.away&&links.get(msg.token)===link){links.delete(msg.token);r.drop(link)}},5500)
    }else if(msg.value?.t==='hello'){
     if(link&&r.links.get(link.seat)===link){
      link.away=false;link.seen=performance.now()
      if(!r.started)r.publish()
      else if(!r.live)link.send({t:'begin'})
      else r.sendFrame()
     }else{
      link=channel(msg.token)
      r.admit(link,msg.value.profile)
      if(link.seat!==undefined)links.set(msg.token,link)
     }
    }else if(link&&r.links.get(link.seat)===link){
     r.receive(msg.value,link)
     if(msg.value?.t==='leave')links.delete(msg.token)
    }
   }else if(r.link?.relay&&msg.value)r.receive(msg.value)
  }
  ws.onclose=e=>{
   if(ws!==live)return
   clearTimeout(timeout);clearInterval(ping);r.relayOnline=false
   if(r.closed||r.finished)return
   if(!r.host&&!established){
    if(e.code===4003)return r.fail('Room full. Try again later.')
    if(e.code===4004&&++misses<3)return r.later(open,400)
    r.broker();return
   }
   if(++misses>9||(!established&&misses>2)){
    if(!r.host)return r.fail('Room relay disconnected.')
    if(!r.started)r.message(r.online?'Online · Direct connections only':'Room relay unavailable. Try a new room.')
    return
   }
   if(!r.started)r.message('Reconnecting to room…')
   r.later(open,r.host?500:1050)
  }
 }
 r.closeRelay=()=>{clearTimeout(timeout);clearInterval(ping);live?.close()}
 open()
}
