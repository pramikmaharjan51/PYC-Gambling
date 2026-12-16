// Ephemeral one-host room relay. The browser host retains the simulation and scores.
import {createServer} from 'node:http'
import {WebSocketServer} from 'ws'
const server=createServer((req,res)=>{res.writeHead(426,{'Cache-Control':'no-store'});res.end('WebSocket required')})
const rooms=new Map()
const sockets=new WebSocketServer({server,maxPayload:32768,perMessageDeflate:false,verifyClient:({origin,req})=>{
 try{return new URL(origin).host===req.headers.host&&new URL(origin).protocol===(req.headers.host.startsWith('127.0.0.1:')?'http:':'https:')}catch{return false}
}})
function send(socket,msg){
 if(socket?.readyState===1&&socket.bufferedAmount<256*1024)socket.send(JSON.stringify(msg))
}
sockets.on('connection',socket=>{
 if(sockets.clients.size>256)return socket.close(1013)
 let room,code,token,host=false,last=Date.now(),count=0
 const pending=setTimeout(()=>socket.close(1008),5000)
 socket.on('error',()=>socket.terminate())
 socket.on('message',(buf,binary)=>{
  if(binary)return socket.close(1003)
  if(Date.now()-last>1000){count=0;last=Date.now()}
  if(++count>(host?230:70)||(!host&&buf.length>1800))return socket.close(1008)
  let msg
  try{msg=JSON.parse(buf)}catch{return socket.close(1007)}
  if(!msg||typeof msg!=='object')return socket.close(1008)
  if(!room){
   code=msg.code;token=msg.token
   if(typeof code!=='string'||!/^[A-Z2-9]{8}$/.test(code)||typeof token!=='string'||!/^[A-Z2-9]{24}$/.test(token))return socket.close(1008)
   host=msg.action==='create'
   if(host){
    if(rooms.has(code))return socket.close(4001)
    room={host:socket,peers:new Map()};rooms.set(code,room)
   }else if(msg.action==='join'){
    const found=rooms.get(code)
    if(!found)return socket.close(4004)
    if(found.peers.size>=7||found.peers.has(token))return socket.close(4003)
    room=found;room.peers.set(token,socket)
   }else return socket.close(1008)
   clearTimeout(pending)
   send(socket,{action:'ok'});return
  }
  if(msg.action==='ping')return send(socket,{action:'pong'})
  if(msg.action==='drop'&&host){room.peers.get(msg.to)?.close(4005);return}
  if(msg.action!=='data'||!msg.value||typeof msg.value.t!=='string')return
  if(host)send(room.peers.get(msg.to),{value:msg.value})
  else send(room.host,{token,value:msg.value})
 })
 socket.on('close',()=>{
  clearTimeout(pending)
  if(!room)return
  if(host){
   rooms.delete(code)
   for(const client of room.peers.values())client.close(4002)
  }else{
   room.peers.delete(token)
   send(room.host,{action:'left',token})
  }
 })
})
export default server
