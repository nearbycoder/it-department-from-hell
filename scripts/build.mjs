import {spawnSync} from 'node:child_process'
import {cpSync, chmodSync, mkdirSync, renameSync, existsSync, readFileSync, writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {delimiter,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {schema} from './schema.mjs'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const bin = join(homedir(),'.blood','bin')
const env={...process.env, PATH:[process.env.PATH,bin,'/opt/homebrew/opt/lld/bin','/opt/homebrew/opt/lld@22/bin','/usr/local/opt/lld/bin'].join(delimiter),NO_COLOR:'1'}
function run(args){
  const child=spawnSync('blood',args,{stdio:'inherit',env})
  if(child.error) throw child.error
  if(child.status!==0)process.exit(child.status??1)
}
if(process.argv.includes('--unit')){schema();run(['test','game']);process.exit()}
const wasm='web/department.wasm'
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
if(process.argv.includes('--compile')||process.argv.includes('--symbols')||!existsSync(wasm)){
  schema()
  run(['build','game','--target','wasm32-unknown-unknown','--emit','cdylib',...(process.argv.includes('--symbols')?['--symbols']:[]),'-o',wasm+'.fresh'])
  const m=new WebAssembly.Module(readFileSync(wasm+'.fresh'))
  if(WebAssembly.Module.imports(m).length)throw new Error('Unexpected imports in the simulation')
  renameSync(wasm+'.fresh',wasm)
  chmodSync(wasm,0o644)
  console.log('Built Blood XR module',sha(wasm).slice(0,12))
}
mkdirSync('dist',{recursive:true})
cpSync('web','dist',{recursive:true})
cpSync('content','dist/content',{recursive:true})
cpSync('vendor/blood-xr/host','dist/host',{recursive:true,filter:path=>!path.includes('.test.')})
cpSync('vendor/blood-xr/LICENSE','dist/host/LICENSE')
writeFileSync('dist/version.json',JSON.stringify({wasm:sha(wasm)}))

