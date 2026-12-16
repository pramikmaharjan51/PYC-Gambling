// The build inserts a content-based revision and a list of all runtime files here.
const prefix='pyc-gammble-'
const urls=files.map(file=>new URL(file,self.registration.scope).href)
const targets=new Set(urls)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(prefix+revision)
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys()
 await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==prefix+revision).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('message',event=>{
 if(event.data!=='check-cache'||!event.ports[0])return
 event.waitUntil((async()=>{
  const cache=await caches.open(prefix+revision)
  const keys=new Set((await cache.keys()).map(r=>r.url))
  event.ports[0].postMessage(urls.every(url=>keys.has(url)))
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 if(url.origin!==self.location.origin)return
 url.search='';url.hash=''
 const key=url.href===self.registration.scope?new URL('index.html',url).href:url.href
 if(!targets.has(key))return
 event.respondWith((async()=>{
  const cache=await caches.open(prefix+revision)
  const saved=await cache.match(key)
  if(saved)return saved
  const fresh=await fetch(req)
  if(fresh.ok)await cache.put(key,fresh.clone())
  return fresh
 })())
})
