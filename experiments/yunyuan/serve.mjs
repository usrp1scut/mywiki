import {createServer} from 'node:http'
import {readFile,readdir} from 'node:fs/promises'
import {extname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const port=Number(process.env.PORT||4178)
const root=fileURLToPath(new URL('dist/',import.meta.url))
const files=new Map([['/','preview.html'],['/index.html','preview.html']])
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif'}
for(const dir of ['assets/images','img']){
  for(const name of await readdir(join(root,'wiki',dir),{recursive:true})){
    if(!types[extname(name)]||name.endsWith('.html'))continue
    const file='wiki/'+dir+'/'+name
    files.set('/'+file,file)
  }
}
createServer(async(req,res)=>{
  let key
  try{key=decodeURIComponent(req.url.split('?')[0])}catch{return res.writeHead(400).end()}
  if(key==='/garden.html')return res.writeHead(302,{Location:'/'}).end()
  const asset=/^\/garden-assets\/[a-z]+-[0-9a-f]{16}\.(?:jpg|glb|css|js|json)$/.test(key)
  const file=asset?key.slice(1):files.get(key)
  if(!file)return res.writeHead(404).end()
  try{
    const zipped=(file==='preview.html'||asset&&!file.endsWith('.jpg'))&&
      /(?:^|,\s*)gzip(?:,|$)/i.test(req.headers['accept-encoding']||'')
    const body=await readFile(join(root,file+(zipped?'.gz':'')))
    res.writeHead(200,{'Content-Type':types[extname(file)],'Content-Length':body.length,Vary:'Accept-Encoding',
      ...(zipped?{'Content-Encoding':'gzip'}:{}),
      'Cache-Control':asset?'public, max-age=31536000, immutable':'no-cache'}).end(body)
  }catch{res.writeHead(asset?404:503).end('Missing local preview file.')}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
