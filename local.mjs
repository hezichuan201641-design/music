import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {handle} from './server/api.mjs'
const root=fileURLToPath(new URL('.',import.meta.url))
export function environment(dir){
 fs.mkdirSync(path.join(dir,'files'),{recursive:true})
 const sql=new DatabaseSync(path.join(dir,'studio.sqlite'))
 sql.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;')
 for(const [i,file] of ['0000.sql','0001.sql'].entries()){
  if(sql.prepare('PRAGMA user_version').get().user_version<=i)sql.exec('BEGIN;'+fs.readFileSync(path.join(root,'drizzle',file),'utf8')+'PRAGMA user_version='+(i+1)+';COMMIT;')
 }
 const DB={prepare(query){
  const s=sql.prepare(query);let values=[]
  return {bind(...v){values=v;return this},all(){return {results:s.all(...values)}},first(){return s.get(...values)||null},run(){return s.run(...values)}}
 },batch(stmts){sql.exec('BEGIN IMMEDIATE');try{const out=stmts.map(s=>s.run());sql.exec('COMMIT');return out}catch(x){sql.exec('ROLLBACK');throw x}}}
 const BUCKET={put(k,v){fs.writeFileSync(path.join(dir,'files',k),new Uint8Array(v))},get(k){const body=fs.readFileSync(path.join(dir,'files',k));return {body,arrayBuffer:()=>body.buffer.slice(body.byteOffset,body.byteOffset+body.byteLength)}}}
 const {LLM_URL,LLM_MODEL,LLM_TOKEN}=process.env
 return {DB,BUCKET,LOCAL:true,LLM_URL,LLM_MODEL,LLM_TOKEN,close:()=>sql.close()}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const env=environment(process.env.SIZHU_DATA||path.join(root,'data'))
 const port=Number(process.env.PORT)||8787
 const external=process.env.SIZHU_PUBLIC_ORIGIN?.trim()
 if(external&&(!external.startsWith('https://')||new URL(external).origin!==external))throw Error('SIZHU_PUBLIC_ORIGIN 应当是 https:// 加站点域名，不含尾部斜线或路径')
 const bind=external&&process.env.SIZHU_BIND==='0.0.0.0'?'0.0.0.0':'127.0.0.1'
 const types={'/studio.js':'text/javascript','/studio.css':'text/css','/jiangnan.png':'image/png','/favicon.svg':'image/svg+xml'}
 const home='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>丝竹研习室 · 江南丝竹即兴教学</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/studio.css"></head><body><div id="studio"></div><script src="/studio.js" defer></script></body></html>'
 createServer(async(req,res)=>{
  try{
   const allowed=external?[new URL(external).host]:['127.0.0.1:'+port,'localhost:'+port]
   if(!allowed.includes(req.headers.host)||!req.url.startsWith('/')||req.url.startsWith('//')){res.writeHead(403);res.end();return}
   const base=external||'http://'+req.headers.host
   const url=new URL(req.url,base)
   if(url.origin!==base){res.writeHead(403);res.end();return}
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('X-Frame-Options','DENY')
   if(url.pathname==='/api'){
    const chunks=[];let n=0
    for await(const chunk of req){n+=chunk.length;if(n>11*1024*1024){res.writeHead(413);res.end();return}chunks.push(chunk)}
    const clientAddress=external?req.headers['x-real-ip']||req.socket.remoteAddress:req.socket.remoteAddress
    const r=await handle(new Request(url,{headers:req.headers,method:req.method,body:chunks.length?Buffer.concat(chunks):undefined}),{...env,clientAddress})
    res.writeHead(r.status,Object.fromEntries(r.headers));res.end(new Uint8Array(await r.arrayBuffer()));return
   }
   res.setHeader('Referrer-Policy','no-referrer')
   if(url.pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(home);return}
   if(Object.hasOwn(types,url.pathname)){res.setHeader('Content-Type',types[url.pathname]);fs.createReadStream(path.join(root,'public',url.pathname)).pipe(res);return}
   res.writeHead(404);res.end()
  }catch{res.writeHead(500);res.end()}
 }).listen(port,bind,()=>{
   const address=external||'http://127.0.0.1:'+port+'/'
   console.log('丝竹研习室  '+address)
   if(!external&&process.platform==='win32'&&process.argv.includes('--open'))spawn('rundll32.exe',['url.dll,FileProtocolHandler',address],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log('请手动打开上方地址'))
 })
}

