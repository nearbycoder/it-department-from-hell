import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {resolve,sep,extname,join} from 'node:path'
const types={'.vtt':'text/vtt','.css':'text/css','.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json','.woff2':'font/woff2','.mp4':'video/mp4','.mp3':'audio/mpeg','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.webmanifest':'application/manifest+json','.txt':'text/plain'}
export function serve(options={}){
  const root=resolve(options.root??'dist')
  const server=createServer((req,res)=>{
    try{
      let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))
      if(!path.startsWith(root+sep)&&path!==root)throw Error()
      const a=statSync(path)
      if(a.isDirectory())path=join(path,'index.html')
      const info=statSync(path)
      if(!info.isFile())throw Error()
      const headers={'Content-Type':types[extname(path)]||'application/octet-stream','cache-control':'no-store','accept-ranges':'bytes','permissions-policy':'xr-spatial-tracking=(self)'}
      let start=0,end=info.size-1,code=200
      const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
      if(range){
        start=Number(range[1]);end=range[2]?Math.min(end,Number(range[2])):end
        if(start>end){res.writeHead(416);res.end();return}
        code=206
        headers['content-range']='bytes '+start+'-'+end+'/'+info.size
      }
      headers['content-length']=end+1-start
      res.writeHead(code,headers)
      if(req.method==='HEAD'||!info.size)res.end()
      else createReadStream(path,{start,end}).on('error',()=>res.destroy()).pipe(res)
    } catch {res.writeHead(404);res.end('Ticket not found.')}
  })
  return new Promise((done,fail)=>{
    server.once('error',fail).listen(options.port??0,'127.0.0.1',()=>done({
      url:'http://127.0.0.1:'+server.address().port+'/',
      close:()=>new Promise(end=>{server.close(end);server.closeAllConnections()})
    }))
  })
}
