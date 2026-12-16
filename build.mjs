// Build both offline options using only Node.js. Nothing is fetched at build time.
import {readFileSync as read,writeFileSync as write,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {posix as path} from 'node:path'
import {arenas} from './dist/match.js'
const dest='dist/', portable='PYC-gammble-offline.html'
const files=readdirSync(dest,{recursive:true,withFileTypes:true})
 .filter(x=>x.isFile())
 .map(x=>path.relative(dest,path.join(x.parentPath,x.name)))
 .filter(f=>!['sw.js',portable].includes(f)).sort()
const asText=file=>read(dest+file,'utf8')
const data=(type,bytes)=>'data:'+type+';base64,'+Buffer.from(bytes).toString('base64')
const asset=file=>{
 const type={'.webp':'image/webp','.svg':'image/svg+xml','.woff':'font/woff'}[path.extname(file)]
 if(!type)throw Error('Unknown asset '+file)
 return data(type,read(dest+file))
}
const digest=createHash('sha256')
for(const f of files)digest.update(f).update(read(dest+f))
const worker=read('worker.template.js','utf8')
const revision=digest.update(worker).digest('hex').slice(0,16)
write(dest+'sw.js','const revision='+JSON.stringify(revision)+',files='+JSON.stringify(files)+'\n'+worker)
const imports={}
const panoramas=Object.fromEntries([...arenas.map(a=>a.sky),'surfaces','needles'].map(key=>[key,asset('assets/'+key+'.webp')]))
for(const file of files.filter(f=>f.endsWith('.js')&&f!=='offline.js')){
 let js=asText(file)
 // Map ESM dependencies to embedded modules, preserving live exports and lazy loading.
 js=js.replace(/(\bfrom\s*|\bimport\(\s*)(['"])(\.\.?\/[^'"]+)\2/g,(_,before,q,rel)=>{
   const key=path.join(path.dirname(file),rel)
   if(!files.includes(key))throw Error('Missing module '+key)
   return before+q+'pyc/'+key+q
 })
 if(file==='view.js'){
   const lookup="'assets/'+name+'.webp'"
   if(!js.includes(lookup))throw Error('Update panorama embedding')
   js=js.replace(lookup,()=>JSON.stringify(panoramas)+'[name]')
 }
 imports['pyc/'+file]=data('text/javascript',js)
}
const css=asText('style.css').replace(/url\((assets\/[^)]+)\)/g,(_,link)=>'url('+asset(link)+')')
const credits=files.filter(f=>f.endsWith('.txt')).map(asText).join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;')
const csp="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none'; base-uri 'none'"
const html=asText('index.html').replace('<body>','<body data-portable>')
 .replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="'+csp+'">')
 .replace(/<link rel="preload".*>\n/g,'')
 .replaceAll('emblem.svg',asset('emblem.svg'))
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace('<div id="offline" role="status" hidden></div>','<div id="offline" class="ready">Offline edition</div>')
 .replace('<script defer src="offline.js"></script>','')
 .replace('<script type="module" src="app.js"></script>',()=>'<pre hidden>'+credits+'</pre>\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module">import "pyc/app.js"</script>')
if(/(?:src|href)="(?!data:)/.test(html))throw Error('External asset remained in the portable file')
write(dest+portable,html)
console.log('Cached '+files.length+' resources, revision '+revision+'. Portable file size '+Buffer.byteLength(html)+' bytes.')
