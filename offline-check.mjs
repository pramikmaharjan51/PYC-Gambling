import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const scope='https://pyc-gammble.vercel.app/'
let handlers={},resources=new Map(),online=true,live=false,network=0
const cache={
 async addAll(requests){for(const request of requests){assert(online);const key=new URL(request.url).pathname;resources.set(request.url,read('dist'+key))}},
 async match(key){return resources.get(key)},
 async keys(){return [...resources.keys()].map(url=>({url}))}
}
const self={registration:{scope},location:new URL(scope),skipWaiting:async()=>{},clients:{claim:async()=>{live=true}},addEventListener:(k,fn)=>handlers[k]=fn}
const caches={open:async()=>cache,keys:async()=>[]}
const fetch=async()=>{network++;throw Error('no network')}
vm.runInNewContext(read('dist/sw.js','utf8'),{URL,Request,self,caches,fetch})
async function run(name,event={}){
 let job
 handlers[name]({...event,waitUntil:p=>job=p,respondWith:p=>job=p})
 assert(job);return await job
}
await run('install');await run('activate')
let ready
const check=()=>run('message',{data:'check-cache',ports:[{postMessage:v=>ready=v}]})
await check()
assert(ready&&live)
online=false
for(let url of [scope,scope+'?play=1',...resources.keys()]){
 const data=await run('fetch',{request:new Request(url)})
 assert(data.length)
}
assert.equal(network,0)
console.log('Cache verified offline',resources.size,'entries and root paths resolved with no network calls')
resources.delete(scope+'assets/forest.webp')
await check();assert(!ready)
console.log('Incomplete cache correctly rejected')
const html=read('dist/PYC-gammble-offline.html','utf8')
const entries=JSON.parse(html.match(/<script type="importmap">(.+?)<\/script>/)[1]).imports
let graph={}
for(let [key,value] of Object.entries(entries)){
 let text=Buffer.from(value.split(',')[1],'base64').toString('utf8')
 const mod=graph[key]=new vm.SourceTextModule(text)
 if(key==='pyc/view.js')assert.equal((text.match(/data:image\/webp/g)||[]).length,5)
}
const resolve=k=>{assert(graph[k],k);return graph[k]}
for(let m of Object.values(graph))if(m.status==='unlinked')await m.link(resolve)
assert(Object.keys(graph).length>=16)
assert(html.includes("connect-src 'none'"))
console.log('Embedded, linked and syntax checked',Object.keys(graph).length,'modules')

