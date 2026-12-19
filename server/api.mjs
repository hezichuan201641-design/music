import {seed,uuid} from './demo.mjs'
import {assess,simulate,base,instruments,techniques,levels,ornaments,model,draft,ready,same,unique,note} from './analysis.mjs'
const J=JSON.stringify,parse=JSON.parse
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const send=(data,status=200,cookie)=>Response.json(data,{status,headers:{...headers,...(cookie?{'Set-Cookie':cookie}:{})}})
function ok(x,message='无权进行此操作',code=403){if(!x)throw Object.assign(new Error(message),{codeNumber:code})}
function str(v,max=80,optional=false){ok(typeof v==='string'&&v.trim().length<=max&&(optional||v.trim()),'请检查必填文字和字数限制（最多 '+max+' 字）',400);return v.trim()}
function opt(v,max=80){return str(v??'',max,true)}
function pick(v,list){ok(list.includes(v),'请选择列表中已有的选项',400);return v}
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const enc=new TextEncoder()
async function digest(t){return hex(await crypto.subtle.digest('SHA-256',enc.encode(t)))}
async function hash(p,s){
 const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(s),iterations:100000},k,256))
}
function password(p){ok(typeof p==='string'&&p===p.trim()&&p.length>=8&&p.length<=100,'密码应为 8 至 100 位，首尾不留空格',400);return p}
function login(v,emailOnly=false){
 const name=str(v,254).normalize('NFKC').toLowerCase()
 if(!emailOnly&&/^[a-z0-9._-]{3,32}$/.test(name))return name
 const parts=name.split('@'),local=parts[0],dns=(parts[1]||'').split('.')
 ok(parts.length===2&&local.length<=64&&/^[a-z0-9_+%'-]+(?:\.[a-z0-9_+%'-]+)*$/.test(local)&&dns.length>=2&&dns.every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))&&/^[a-z]{2,63}$/.test(dns[dns.length-1]),'请填写完整邮箱地址，如姓名拼音加 @163.com',400)
 return name
}
const trial=room=>room.startsWith('trial-')
function invite(){
 const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
 return Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>alphabet[x%32]).join('')
}
function marks(items,img){
 ok(Array.isArray(items)&&items.length<=60&&(img||!items.length),'标记应与简谱关联，最多 60 个',400)
 return items.map(m=>{ok([m.x,m.y].every(t=>typeof t==='number'&&t>=0&&t<=1),'标记位置有误',400);return {x:m.x,y:m.y,tag:pick(m.tag,[...ornaments,...techniques])}})
}
function example(p,b,cfg){
 return {mode:p.mode,beat:p.beat,start:p.start,end:p.end,song:pick(b.song,cfg.songs),instrument:pick(b.instrument,Object.keys(instruments)),type:pick(b.type,techniques),level:pick(b.level,levels),style:str(b.style,40),text:str(b.text,1800),notes:opt(b.notes,800)}
}
const inflate=row=>{const {data,...other}=row;return {...other,...parse(data)}}
const planRow=r=>({...inflate(r),analysis:parse(r.analysis)})
const allowed=['image/png','image/jpeg','image/webp','audio/mpeg','audio/wav','audio/x-wav','audio/mp4','audio/webm','audio/ogg','application/pdf','text/plain']
function validBytes(buf,t){
 const u=new Uint8Array(buf),start=(...args)=>args.every((x,i)=>u[i]===x),prefix=new TextDecoder().decode(u.slice(0,16))
 if(t==='image/png')return start(137,80,78,71,13,10,26,10)
 if(t==='image/jpeg')return start(255,216,255)
 if(t==='image/webp')return prefix.startsWith('RIFF')&&prefix.includes('WEBP')
 if(t==='application/pdf')return prefix.startsWith('%PDF-')
 if(t==='text/plain')return !u.includes(0)
 return prefix.startsWith('RIFF')&&prefix.includes('WAVE')||prefix.includes('ftyp')||prefix.startsWith('OggS')||prefix.startsWith('ID3')||start(26,69,223,163)||(u[0]===255&&(u[1]&224)===224)
}
export async function handle(request,e){
 try{
 const url=new URL(request.url),q=url.searchParams,op=q.get('op'),now=Date.now(),db=e.DB
 const st=(s,...a)=>a.length?db.prepare(s).bind(...a):db.prepare(s)
 const all=async(...a)=>(await st(...a).all()).results,one=(...a)=>st(...a).first(),run=(...a)=>st(...a).run()
 const post=request.method==='POST'
 ok(post||['state','file','share'].includes(op),'请求方式有误',405)
 if(post){
   const origin=request.headers.get('origin')
   ok(!origin||origin===url.origin,'请在本站页面操作')
   ok(request.headers.get('x-sizhu')==='1')
 }
 if(op==='share'){
   const row=await one('SELECT data FROM examples WHERE visible=1 AND share=?',str(q.get('key')))
   ok(row,'分享链接无效或已撤销',404)
   return send(parse(row.data))
 }
 const visitor=e.LOCAL?'local':request.headers.get('oai-authenticated-user-id')||''
 const client=e.LOCAL?e.clientAddress||'local':request.headers.get('cf-connecting-ip')||visitor||'web'
 async function throttle(action,max,interval){
   const key=await digest(action+'|'+client)
   const counter=await one('INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET count=CASE WHEN untilAt<=? THEN 1 ELSE count+1 END,untilAt=CASE WHEN untilAt<=? THEN excluded.untilAt ELSE untilAt END RETURNING count',key,now+interval,now,now)
   ok(counter.count<=max,'操作频繁，请稍后重试',429)
 }
 const token=(request.headers.get('cookie')||'').match(/(?:^|;\s*)sz=([a-f0-9-]+)/)?.[1]||''
 const tokenHash=await digest(token)
 const me=token?await one('SELECT u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.token=? AND s.expires>? AND s.visitor=? AND u.active=1',tokenHash,now,visitor):null
 const cookie=(v,age=43200)=>'sz='+v+'; Path=/; Max-Age='+age+'; HttpOnly; SameSite=Lax'+(url.protocol==='https:'?'; Secure':'')
 const enter=async uid=>{
   const value=uuid()+uuid()
   await db.batch([st('DELETE FROM sessions WHERE token=? OR expires<=?',tokenHash,now),st('INSERT INTO sessions VALUES (?,?,?,?)',await digest(value),uid,now+43200000,visitor)])
   return send({ok:true},200,cookie(value))
 }
 if(op==='logout'){
   await request.arrayBuffer()
   await run('DELETE FROM sessions WHERE token=?',tokenHash)
   return send({},200,cookie('',0))
 }
 if(!me&&op==='state')return send({me:null,instruments:Object.keys(instruments)})
 const b=post&&op!=='upload'?await (async()=>{const t=await request.text();ok(t.length<100000,'文字超出上限',413);return parse(t)})():{}
 if(op==='demo'){
   const role=pick(b.role,['teacher','student'])
   ok(!me||trial(me.room),'请先退出正式账号')
   const room=me?me.room:'trial-'+uuid()
   if(!me){await throttle('demo',25,300000);await seed(db,room,e.BUCKET)}
   return enter((await one('SELECT id FROM users WHERE room=? AND login=?',room,role==='teacher'?'demo-t':'demo-0')).id)
 }
 if(op==='setup')ok(false,'请使用邮箱注册')
 if(op==='register'){
   ok(!me,'请先退出当前账号')
   const role=pick(b.role,['student','teacher'])
   await throttle('register-'+role,role==='teacher'?16:150,300000)
   const account=login(b.login,true),name=str(b.name,30),pass=password(b.password)
   const id=uuid(),salt=uuid()
   if(role==='teacher'){
     const room='school-'+uuid(),group=uuid(),className=str(b.className,40)
     await db.batch([
       st('INSERT INTO classes VALUES (?,?,?)',group,room,className),
       st('INSERT INTO enrollment VALUES (?,?,?)',group,invite(),now),
       st("INSERT INTO users(id,room,role,login,name,salt,hash) VALUES (?,?,'teacher',?,?,?,?)",id,room,account,name,salt,await hash(pass,salt))
     ])
   }else{
     const code=str(b.code,30).normalize('NFKC').toUpperCase().replace(/[\s-]/g,'')
     const instrument=pick(b.instrument,Object.keys(instruments))
     ok(/^[2-9A-HJ-NP-Z]{12}$/.test(code),'请向任课教师索取 12 位班级码',400)
     const joined=await one("INSERT INTO users(id,room,role,login,name,classId,instrument,salt,hash) SELECT ?,c.room,'student',?,?,c.id,?,?,? FROM enrollment e JOIN classes c ON c.id=e.classId WHERE e.code=? AND substr(c.room,1,6)<>'trial-' RETURNING id",id,account,name,instrument,salt,await hash(pass,salt),code)
     ok(joined,'班级码无效或已停用，请向教师核实',400)
   }
   return enter(id)
 }
 if(op==='login'){
   const l=login(b.login),role=pick(b.role,['student','teacher']),aid=await digest(l+'|'+role+'|'+client)
   await throttle('login',240,300000)
   const limit=await one('SELECT * FROM attempts WHERE id=?',aid)
   ok(!limit||limit.untilAt<=now||limit.count<8,'尝试次数过多，请稍后再试',429)
   const u=await one("SELECT * FROM users WHERE role=? AND login=? AND substr(room,1,6) <> 'trial-'",role,l)
   const check=await hash(str(b.password,100),u?.salt||uuid())
   if(!u||!u.active||u.hash!==check||u.role!==b.role){
    await run('INSERT INTO attempts VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET count=CASE WHEN untilAt<=? THEN 1 ELSE count+1 END,untilAt=CASE WHEN untilAt<=? THEN excluded.untilAt ELSE untilAt END',aid,1,now+300000,now,now)
    ok(false,'请核对身份、账号、密码或联系教师确认账号状态',401)
   }
   await run('DELETE FROM attempts WHERE id=?',aid)
   return enter(u.id)
 }
 ok(me,'登录已过期，请重新登录',401)
 const {room,id,role,classId}=me,teacher=role==='teacher',demo=trial(room)
 const prefs=await one('SELECT data FROM settings WHERE room=?',room),cfg=prefs?parse(prefs.data):structuredClone(base)
 const refs=async()=>(await all('SELECT * FROM resources WHERE room=? ORDER BY created DESC',room)).map(inflate)
 const getPlan=async key=>{const r=await one('SELECT * FROM plans WHERE room=? AND id=?',room,str(key));ok(r&&(teacher||r.uid===id));return planRow(r)}
 const checkFile=async(key,kind)=>{if(!key)return '';const row=await one('SELECT * FROM files WHERE room=? AND uid=? AND id=? AND kind=?',room,id,str(key),kind);ok(row,'附件不存在、类型不符或无权使用');return row.id}
 if(op==='state'){
   const where=teacher?'p.room=?':'p.room=? AND p.uid=?',args=teacher?[room]:[room,id]
   const [classes,users,plans,reviews,examples,resources]=await Promise.all([
    teacher?all('SELECT c.*,e.code FROM classes c LEFT JOIN enrollment e ON e.classId=c.id WHERE c.room=? ORDER BY c.rowid',room):all('SELECT * FROM classes WHERE room=? AND id=?',room,classId),
    teacher?all("SELECT id,name,login,instrument,classId,active FROM users WHERE role='student' AND room=? ORDER BY rowid",room):[],
    all('SELECT p.* FROM plans p WHERE '+where+' ORDER BY p.created DESC',...args),
    all('SELECT r.planId,r.status,r.comment,r.created FROM reviews r JOIN plans p ON p.id=r.planId WHERE '+where+' ORDER BY r.created DESC,r.rowid DESC',...args),
    all('SELECT '+(teacher?'*':'planId,data,visible')+' FROM examples WHERE room=?'+(teacher?'':' AND visible=1')+' ORDER BY rowid DESC',room),
    refs()
   ])
   const {name,instrument,login:account}=me
   return send({me:{id,name,role,instrument,classId,account,demo},classes,users,plans:plans.map(planRow),reviews,examples:examples.map(inflate),resources:teacher?resources:resources.filter(r=>r.kind==='对照'&&cfg.solo),cfg,ready:ready(e)&&!demo,techniques,ornaments,levels,instruments:Object.keys(instruments),note})
 }
 if(op==='upload'){
   const mime=(request.headers.get('content-type')||'').split(';')[0],kind=mime.startsWith('audio/')?'audio':mime.startsWith('image/')?'image':'doc'
   ok(allowed.includes(mime)&&(teacher||kind!=='doc'),'请选用 PNG、JPEG、WebP、常用录音、PDF 或 TXT',400)
   const limit=(kind==='audio'?10:6)*1024*1024
   ok(+(request.headers.get('content-length')||0)<=limit,'附件过大',413)
   const bytes=await request.arrayBuffer()
   ok(bytes.byteLength&&bytes.byteLength<=limit&&validBytes(bytes,mime),'附件过大或文件格式不符',400)
   const fid=uuid()
   await e.BUCKET.put(fid,bytes)
   await run('INSERT INTO files VALUES (?,?,?,?,?,?)',fid,room,id,kind,mime,bytes.byteLength)
   return send({id:fid})
 }
 if(op==='file'){
   const key=str(q.get('id')),row=await one('SELECT * FROM files WHERE room=? AND id=?',room,key)
   ok(row&&(row.uid===id||teacher||cfg.solo&&(await refs()).some(r=>r.kind==='对照'&&[r.audio,r.image].includes(key))))
   const obj=await e.BUCKET.get(key);ok(obj,'附件不存在',404)
   const h={...headers,'Content-Type':row.mime,'Content-Disposition':row.kind==='doc'?'attachment; filename=material.'+(row.mime==='text/plain'?'txt':'pdf'):'inline','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; sandbox",'Accept-Ranges':'bytes'}
   const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range')||'')
   if(range){
     const start=+range[1],end=Math.min(row.size-1,range[2]?+range[2]:row.size-1)
     ok(start<=end,'范围无效',416)
     return new Response((await obj.arrayBuffer()).slice(start,end+1),{status:206,headers:{...h,'Content-Range':'bytes '+start+'-'+end+'/'+row.size,'Content-Length':String(end-start+1)}})
   }
   return new Response(obj.body,{headers:{...h,'Content-Length':String(row.size)}})
 }
 if(op==='password'){
    ok(!demo&&await hash(b.current,me.salt)===me.hash,'原密码不正确')
    const salt=uuid()
    await db.batch([st('UPDATE users SET salt=?,hash=? WHERE id=?',salt,await hash(password(b.password),salt),id),st('DELETE FROM sessions WHERE uid=?',id)])
    return enter(id)
 }
 if(op==='submit'){
   ok(!teacher)
   const parent=b.parent?await getPlan(b.parent):null
   const mode=pick(b.mode,cfg.solo?['solo','ensemble']:['ensemble'])
   const p={mode,song:pick(b.song,cfg.songs),beat:pick(b.beat,cfg.beats),instrument:pick(b.instrument,Object.keys(instruments)),type:pick(b.type,techniques),start:+b.start,end:+b.end,description:str(b.description,1800),idea:str(b.idea,1000),difficulty:str(b.difficulty,600),density:mode==='ensemble'?pick(b.density,['疏简','适中','繁密']):'',zone:mode==='ensemble'?pick(b.zone,['低','中','高']):'',image:await checkFile(b.image,'image'),audio:await checkFile(b.audio,'audio'),reference:mode==='solo'?opt(b.reference):''}
   ok(Number.isInteger(p.start)&&Number.isInteger(p.end)&&p.start>=1&&p.end>=p.start&&p.end<=9999,'小节范围应当从 1 开始，终点不能早于起点',400)
   ok(!parent||(parent.mode===mode&&parent.song===p.song&&parent.instrument===p.instrument),'迭代须保持模式、曲目和乐器一致，请另建方案',400)
   p.marks=marks(b.marks||[],p.image)
   const refsAll=await refs()
   ok(!p.reference||refsAll.some(r=>r.id===p.reference&&r.kind==='对照'&&r.song===p.song&&r.instrument===p.instrument),'请选择同曲同乐器的对照版本',400)
   const a=assess(p,cfg,refsAll),pid=uuid(),series=parent?.series||pid
   const sources=refsAll.filter(r=>r.kind==='规范'&&(!r.song||p.song===r.song)&&(!r.instrument||p.instrument===r.instrument)&&(!r.mode||r.mode===mode)).slice(0,3)
   if(p.reference)sources.push(refsAll.find(r=>r.id===p.reference))
   a.guidance=sources.filter(r=>r.kind==='规范').map(r=>r.notes.slice(0,200))
   a.extra=await model(e,cfg,'initial',[p],a,sources)
   if(a.extra)a.engine='内置规则 + 大模型'
   else if(cfg.ai)a.engine='内置规则（模型未返回可用建议）'
   await run('INSERT INTO plans VALUES (?,?,?,?,?,(SELECT COALESCE(MAX(version),0)+1 FROM plans WHERE series=?),?,?,?,?)',pid,room,id,classId,series,series,parent?.id||null,now,J(p),J(a))
   return send({id:pid})
 }
 ok(teacher)
 if(op==='review'){
  const p=await getPlan(b.id),status=pick(b.status,['已入库','待修改','已存档'])
  const data=[st('INSERT INTO reviews VALUES (?,?,?,?,?,?)',uuid(),p.id,id,status,str(b.comment,2400),now)]
  if(status==='已入库'){
   const ex=example(p,b,cfg)
   data.push(st('INSERT INTO examples VALUES (?,?,?,1,NULL) ON CONFLICT(planId) DO UPDATE SET data=excluded.data,visible=1,share=NULL',p.id,room,J(ex)))
  }else data.push(st('UPDATE examples SET visible=0,share=NULL WHERE planId=? AND room=?',p.id,room))
  await db.batch(data)
 }else if(op==='example'){
   const p=await getPlan(b.id)
   const ex=await one('SELECT * FROM examples WHERE planId=? AND room=?',p.id,room)
   ok(ex)
   if(b.action==='edit')await run('UPDATE examples SET data=?,share=NULL WHERE planId=?',J(example(p,b,cfg)),p.id)
   else if(b.action==='hide')await run('UPDATE examples SET visible=0,share=NULL WHERE planId=?',p.id)
   else if(b.action==='restore'){
    const last=await one('SELECT status FROM reviews WHERE planId=? ORDER BY created DESC,rowid DESC LIMIT 1',p.id)
    ok(last?.status==='已入库','请重新审核后入库',400)
    await run('UPDATE examples SET visible=1 WHERE planId=?',p.id)
   }else if(b.action==='link'||b.action==='unlink'){
    ok(ex.visible)
    await run('UPDATE examples SET share=? WHERE planId=? AND visible=1',b.action==='link'?uuid()+uuid():null,p.id)
   }else ok(false)
 }else if(op==='draft'){
   const p=await getPlan(b.id)
   const extra=await model(e,cfg,'draft',[p],p.analysis)
   return send({text:extra||draft(p,p.analysis),engine:extra?'大模型':'内置规则'})
 }else if(op==='simulate'){
   ok(Array.isArray(b.ids)&&b.ids.length>=2&&b.ids.length<=12,'请选 2 至 12 名学生',400)
   const ps=await Promise.all(b.ids.map(getPlan))
   ok(unique(ps.map(p=>p.uid)).length===ps.length&&ps.every(p=>p.mode==='ensemble'&&p.classId===ps[0].classId&&same(p,ps[0])),'请选择同班同曲同板同段，每人一版的合奏方案',400)
   const a=simulate(ps)
   a.extra=await model(e,cfg,'ensemble',ps,a)
   return send(a)
 }else if(op==='class'){
   const group=uuid()
   const actions=[st('INSERT INTO classes VALUES (?,?,?)',group,room,str(b.name,40))]
   if(!demo)actions.push(st('INSERT INTO enrollment VALUES (?,?,?)',group,invite(),now))
   await db.batch(actions)
 }else if(op==='invite'){
   ok(!demo&&await one('SELECT id FROM classes WHERE room=? AND id=?',room,str(b.classId)))
   if(b.action==='close')await run('DELETE FROM enrollment WHERE classId=?',b.classId)
   else if(b.action==='renew')await run('INSERT INTO enrollment VALUES (?,?,?) ON CONFLICT(classId) DO UPDATE SET code=excluded.code,created=excluded.created',b.classId,invite(),now)
   else ok(false)
 }else if(op==='student'){
   ok(await one('SELECT * FROM classes WHERE id=? AND room=?',str(b.classId),room))
   const salt=uuid()
   await run("INSERT INTO users(id,room,role,login,name,classId,instrument,salt,hash) VALUES (?,?,'student',?,?,?,?,?,?)",uuid(),room,login(b.login),str(b.name,30),b.classId,pick(b.instrument,Object.keys(instruments)),salt,await hash(password(b.password),salt))
 }else if(op==='user'){
   const u=await one("SELECT * FROM users WHERE id=? AND room=? AND role='student'",str(b.id),room)
   ok(u)
   const salt=uuid()
   const stmt=b.action==='reset'?st('UPDATE users SET salt=?,hash=? WHERE id=?',salt,await hash(password(b.password),salt),u.id):st('UPDATE users SET active=? WHERE id=?',pick(b.active,[0,1]),u.id)
   await db.batch([stmt,st('DELETE FROM sessions WHERE uid=?',u.id)])
 }else if(op==='settings'){
   ok(Array.isArray(b.goals)&&b.goals.length===3,'请填写三个分级目标',400)
   cfg.goals=b.goals.map(g=>str(g,200))
   cfg.level=pick(b.level,levels);cfg.style=str(b.style,40)
   cfg.solo=!!b.solo;cfg.ai=!demo&&ready(e)&&!!b.ai
   if(b.song)cfg.songs=unique([...cfg.songs,str(b.song,60)])
   if(b.beat)cfg.beats=unique([...cfg.beats,str(b.beat,30)])
   await run('INSERT INTO settings VALUES (?,?) ON CONFLICT(room) DO UPDATE SET data=excluded.data',room,J(cfg))
 }else if(op==='resource'){
   const r={title:str(b.title,80),notes:str(b.notes,3000),kind:pick(b.kind,['规范','对照']),song:pick(b.song,['',...cfg.songs]),instrument:pick(b.instrument,['',...Object.keys(instruments)]),mode:pick(b.mode,['','solo','ensemble']),image:await checkFile(b.image,'image'),audio:await checkFile(b.audio,'audio'),doc:await checkFile(b.doc,'doc')}
   r.marks=marks(b.marks||[],r.image)
   if(r.kind==='对照'){r.mode='solo';ok(r.image&&r.audio&&r.song&&r.instrument&&!r.doc,'对照资料需要曲目、乐器、简谱和录音，请勿附加私有文档',400)}
   await run('INSERT INTO resources VALUES (?,?,?,?)',uuid(),room,J(r),now)
 }else if(op==='removeResource'){
   await run('DELETE FROM resources WHERE room=? AND id=?',room,str(b.id))
 }else ok(false,'没有该操作',404)
 return send({ok:true})
 }catch(err){
  if(err.codeNumber)return send({error:err.message},err.codeNumber)
  if(/unique constraint/i.test(err.message))return send({error:/users\.|formal_login/.test(err.message)?'该身份下已存在此账号，请直接登录或联系任课教师。':'已有相同的班级或版本，请核对后重试。'},409)
  if(err instanceof SyntaxError||err instanceof TypeError){if(e.LOCAL)console.error(err);return send({error:'请求内容有误，请检查填写项'},400)}
  console.error('request failed',err.name,e.LOCAL?err.message:'')
  return send({error:'暂时无法完成，请稍后再试'},500)
 }
}

