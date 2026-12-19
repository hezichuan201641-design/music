import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {handle} from './server/api.mjs'
import {environment} from './local.mjs'
import {model,base} from './server/analysis.mjs'
const host=process.env.TEST_URL
const env=host?null:environment('testdata/'+randomUUID())
const origin=host||'http://127.0.0.1:8777'
const teacher={},stu={},other={},demo={}
let count=0
async function call(user,op,data,expected=200,mime='',headers={}){
 const h={'x-sizhu':'1','content-type':mime||'application/json','origin':origin,...headers}
 if(user.cookie)h.cookie=user.cookie
 const req=new Request(origin+'/api?op='+op,{method:data===null?'GET':'POST',headers:h,body:data===null?undefined:mime?data:JSON.stringify(data)})
 const r=host?await fetch(req):await handle(req,env)
 if(r.status!==expected)throw Error(op+' '+r.status+' expected '+expected+' '+(await r.text()).slice(0,320))
 if(r.headers.has('set-cookie'))user.cookie=r.headers.get('set-cookie').split(';')[0]
 count++
 return r.headers.get('content-type')?.includes('application/json')?r.json():new Uint8Array(await r.arrayBuffer())
}
const state=u=>call(u,'state',null)
const t=(op,d,st,m)=>call(teacher,op,d,st,m),s=(op,d,st,m)=>call(stu,op,d,st,m)
const check=(...xs)=>{for(const b of xs){assert.ok(b);count++}}
const imageData=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=','base64'))
const audioData=Buffer.from('RIFF0123WAVEfmt ')
check(!(await state({})).me)
await call(demo,'demo',{role:'student'})
let ds=await state(demo)
check(ds.me.demo,ds.plans.length===5,!ds.users.length,ds.plans.every(p=>p.uid===ds.me.id))
const study=ds.plans.find(p=>p.mode==='solo')
check(study.analysis.compare.includes('仅对照记录 · 叠音'),study.analysis.compare.includes('仅本稿记录 · 垫音'),study.analysis.compare.includes('共同记录的手法 · 颤音'))
check((await call(demo,'file&id='+study.image,null)).length>3000,(await call(demo,'file&id='+study.audio,null)).length>200000)
await call(demo,'review',{id:ds.plans[0].id},403)
await call(demo,'demo',{role:'teacher'})
let dt=await state(demo)
check(dt.plans.length===14,dt.users.length===12,dt.me.role==='teacher')
const alpha=dt.plans[0],beta=dt.plans[1]
const body={mode:'ensemble',song:'欢乐歌',beat:'中板',start:1,end:4,type:'加花',description:'句头级进加花，叠音后留出气口。',idea:'板眼稳定',difficulty:'收音',density:'繁密',zone:'高',instrument:'笛子'}
const sim=await call(demo,'simulate',{ids:[alpha.id,beta.id]})
check(sim.risks.length>=2)
await call(demo,'simulate',{ids:[alpha.id,alpha.id]},400)
await call(demo,'simulate',{ids:[alpha.id,dt.plans.at(-1).id]},400)
const img=(await call(demo,'upload',imageData,200,'image/png')).id
check((await call(demo,'file&id='+img,null)).length===imageData.length)
if(host&&!/^http:\/\/127\.0\.0\.1:\d+$/.test(host))throw Error('仅允许本机测试')
const pass=randomUUID()
const prefix=randomUUID().slice(0,10),teacherMail=prefix+'@163.com',studentMail=prefix+'@qq.com'
const setup={role:'teacher',name:'测试教师',login:teacherMail,password:pass,className:'一班'}
await t('register',{...setup,login:'test-no-at'},400)
await t('register',{...setup,login:'abc..xyz@qq.com'},400)
await t('register',setup)
await call({},'register',{...setup,login:teacherMail.toUpperCase()},409)
await call({},'setup',{name:'其他教师',login:'test-user',password:pass,className:'二班'},403)
const {id:cls,code}= (await state(teacher)).classes[0]
check(code.length===12)
await t('logout',{})
await t('login',{...setup,login:teacherMail.toUpperCase()})
const newStudent={login:studentMail,name:'演奏员甲',instrument:'笛子',password:pass,code,role:'student'}
await s('register',{...newStudent,code:'AAAA'},400)
await s('register',{...newStudent,code:code.slice(0,4)+'-'+code.slice(4).toLowerCase()})
check(!(await state(stu)).classes[0].code,(await state(stu)).me.classId===cls)
await s('logout',{})
await s('login',{...newStudent,role:'teacher'},401)
await s('login',{...newStudent,login:' '+studentMail.toUpperCase()+' '})
await s('demo',{role:'teacher'},403)
await s('invite',{action:'renew',classId:cls},403)
const anotherTeacher={}
await call(anotherTeacher,'register',{...setup,login:prefix+'@school.edu.cn'})
check(!(await state(anotherTeacher)).users.length,(await state(anotherTeacher)).classes[0].id!==cls)
await call(anotherTeacher,'invite',{action:'close',classId:cls},403)
await t('invite',{classId:cls,action:'renew'})
const code2=(await state(teacher)).classes[0].code
check(code!==code2)
const second={...newStudent,name:'演奏员乙',login:prefix+'@126.com'}
await call(other,'register',second,400)
await call(other,'register',{...second,code:code2})
await t('invite',{classId:cls,action:'close'})
await call({},'register',{...second,code:code2,login:prefix+'@foxmail.com'},400)
check((await state(other)).me.role==='student')
const legacyLogin='stud-'+prefix,legacy={}
await t('student',{classId:cls,instrument:'笛子',login:legacyLogin,password:pass,name:'原账号'})
await call(legacy,'login',{login:legacyLogin,password:pass,role:'student'})
check((await state(legacy)).me.classId===cls)
await s('settings',{},403)
await s('submit',{...body,type:'任意字段'},400)
await s('submit',{...body,start:9},400)
const image=(await s('upload',imageData,200,'image/png')).id
const audio=(await s('upload',audioData,200,'audio/wav')).id
const marks=[{x:.2,y:.7,tag:'叠音'}]
const a=await s('submit',{...body,image,audio,marks})
await call(anotherTeacher,'file&id='+image,null,403)
await call(anotherTeacher,'review',{id:a.id,status:'待修改',comment:'测试'},403)
check(!(await state(anotherTeacher)).plans.length)
await call(other,'file&id='+image,null,403)
await call(other,'submit',{...body,image},403)
await call(other,'submit',{...body,parent:a.id},403)
check(!(await state(other)).plans.length)
check((await t('file&id='+image,null)).length===imageData.length)
check((await call(teacher,'file&id='+audio,null,206,'',{range:'bytes=0-2'})).length===3)
await t('review',{id:a.id,comment:'先听落音',status:'待修改'})
const b=await s('submit',{...body,parent:a.id})
const c=await s('submit',{...body,parent:a.id})
ds=await state(stu)
check(ds.plans[0].version===3,ds.plans[1].version===2,ds.plans[2].version===1,ds.reviews[0].comment==='先听落音',ds.plans[0].parent===a.id)
const ex={...body,id:b.id,comment:'教师私有评语',status:'已入库',style:'江南丝竹',level:'入门',notes:'试奏',text:'公开的节选'}
await t('review',ex)
check((await state(other)).examples[0].text===ex.text,!(await state(other)).reviews.length)
await t('example',{id:b.id,action:'link'})
const link=(await state(teacher)).examples[0].share
const pub=await call({},'share&key='+link,null)
check(!pub.uid,!pub.comment,!pub.name,!pub.image,!pub.audio,!pub.idea,pub.text===ex.text)
await t('example',{id:b.id,action:'hide'})
await call({},'share&key='+link,null,404)
check(!(await state(other)).examples.length)
await t('example',{id:b.id,action:'restore'})
await t('review',{id:b.id,comment:'继续探索',status:'已存档'})
check(!(await state(other)).examples.length)
await t('example',{id:b.id,action:'restore'},400)
const refImg=(await t('upload',imageData,200,'image/png')).id,refAudio=(await t('upload',audioData,200,'audio/wav')).id
await t('resource',{...body,title:'教师对照',notes:'叠音、颤音',marks,kind:'对照',image:refImg,audio:refAudio})
const reference=(await state(stu)).resources[0].id
const solo=await s('submit',{...body,mode:'solo',image,marks,reference})
ds=await state(stu)
const report=ds.plans[0].analysis
check(report.risks.length===0,report.compare.join('').includes('颤音'),!report.hints.join('').includes('避让'))
await t('simulate',{ids:[a.id,solo.id]},400)
await t('settings',{...base,solo:false,song:'新曲'})
await s('submit',{...body,mode:'solo'},400)
await s('file&id='+refImg,null,403)
await t('user',{id:ds.me.id,active:0})
check(!(await state(stu)).me)
await s('submit',body,401)
await t('user',{id:ds.me.id,active:1})
check(!(await state(stu)).me)
await t('class',{name:'新班级'})
check((await state(teacher)).classes.length===2)
if(host){console.log('Worker / D1 / R2 / email enrollment:',count,'checks passed.');process.exit(0)}
const realFetch=global.fetch
const modelEnv={LLM_URL:'https://test.invalid/chat',LLM_MODEL:'stub',LLM_TOKEN:'test'}
const mock=text=>global.fetch=async(url,opts)=>{check(!opts.body.includes('stud-a'));return Response.json({choices:[{message:{content:JSON.stringify({text})}}]})}
mock('请比较两种落音。')
check((await model(modelEnv,{...base,ai:true},'draft',[{...body,uid:'stud-a'}],{})).endsWith('仅供教师参考，最终由教师评判'))
mock('必须使用唯一标准答案。')
check(!(await model(modelEnv,{...base,ai:true},'draft',[body],{})))
mock('需要合奏避让')
check(!(await model(modelEnv,{...base,ai:true},'initial',[{...body,mode:'solo'}],{})))
global.fetch=realFetch
env.close()
console.log('SQLite / roles / review / reference / model fallback:',count,'checks passed.')

