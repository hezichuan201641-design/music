import {assess,base} from './analysis.mjs'
import {study} from './study.mjs'
export const uuid=()=>crypto.randomUUID()
export async function seed(db,room,bucket){
 const now=Date.now(), teacher=uuid(),group=uuid(),other=uuid()
 const batch=[],add=(q,...args)=>batch.push(db.prepare(q).bind(...args))
 add('INSERT INTO classes VALUES (?,?,?)',group,room,'丝竹合奏一班')
 add('INSERT INTO classes VALUES (?,?,?)',other,room,'丝竹合奏二班')
 add("INSERT INTO users(id,room,role,login,name) VALUES (?,?,'teacher','demo-t','沈老师')",teacher,room)
 const people=['林知夏','顾言','程子涵','陈安宁','方沐','周明月','李云舟','许晓','姚瑶','张远','叶舟','江雨']
 const ins=['笛子','琵琶','二胡','笙','扬琴','笛子','二胡','扬琴','笙','笛子','琵琶','二胡']
 const ids=people.map((n,i)=>{const id=uuid();add("INSERT INTO users(id,room,role,login,name,classId,instrument) VALUES (?,?,'student',?,?,?,?)",id,room,'demo-'+i,n,i>=10?other:group,ins[i]);return id})
 const song='欢乐歌'
 const {submission,reference}=await study(bucket,add,room,teacher,ids[0])
 add('INSERT INTO settings VALUES (?,?)',room,JSON.stringify({...base,songs:[...base.songs,reference.song]}))
 const entries=[
 [0,song,'加花','句头用叠音引入，第二小节级进加花，第四小节回到骨干音。','待审核','繁密','高'],
 [1,song,'加花','句头以密集弹点加花贯穿整段，末两拍收束。','待审核','繁密','高'],
 [2,song,'让位','句头让位给笛子，第二拍用短滑音带入，合尾处收稳。','已入库','疏简','中'],
 [3,song,'减花','减少长音上的变化，句间填充，避免盖过旋律。','已存档','疏简','中'],
 [4,song,'加花','以竹点撑住骨架，第二小节错开弹点加花。','待审核','适中','中'],
 [5,song,'减花','气口前减花，只在句头用叠音润腔，后半句为二胡留白。','已入库','疏简','高'],
 [6,'中花六板','翻高','上行翻高后用短滑音衔接，回原音区合尾。','待审核','适中','高'],
 [7,'三六','换头合尾','首拍简化竹点，末句合回骨干旋律。','已入库','适中','中'],
 [0,'中花六板','减花','保留首拍的叠音，后半句减花，留出气口。','已存档','疏简','中'],
 [0,'三六','翻高','第二小节翻高，用颤音带回句尾。','待修改','适中','高'],
 [1,'中花六板','让位','首句疏弹，留出空间让笛子展开，句尾用弹点回应。','已入库','疏简','中'],
 [0,song,'加花','每拍都密集加花，长音处连续叠音。','待修改','繁密','高'],
 [0,reference.song,'加花','第三小节第二拍用垫音，收尾用短颤音，注意换气。附合成教学示意音。','已存档','适中','中'],
 [10,song,'加花','后半句以弹点加花回应，最后一拍减花。','待审核','适中','中']]
 const plans=entries.map(()=>uuid())
 for(const i of [11,...entries.map((_,i)=>i).filter(i=>i!==11)]){
  const [j,s,type,description,status,density,zone]=entries[i], id=plans[i], created=now-(i*4+1)*3600000
  const p={mode:i===12?'solo':'ensemble',song:s,instrument:ins[j],beat:s==='慢六板'?'慢板':'中板',start:1,end:4,density,zone,type,description,idea:i===12?'体会长音的行气与收束。':'让前后两句的疏密有变化，保持原来的旋律走向。',difficulty:'担心最后一拍的时值不够稳定。',marks:[],image:'',audio:'',reference:''}
  if(i===12)Object.assign(p,submission,{zone:'',density:''})
  add('INSERT INTO plans VALUES (?,?,?,?,?,?,?,?,?,?)',id,room,ids[j],j>=10?other:group,i===0?plans[11]:id,i===0?2:1,i===0?plans[11]:null,created,JSON.stringify(p),JSON.stringify(assess(p,base,[reference])))
  if(status!=='待审核')add('INSERT INTO reviews VALUES (?,?,?,?,?,?)',uuid(),id,teacher,status,status==='待修改'?'试着少装饰一拍，先唱出骨干音，再比较两次试奏的气口。':'请保留这一版，下次回听时注意收尾与板眼的关系。',created+1800000)
  if(status==='已入库')add('INSERT INTO examples VALUES (?,?,?,1,NULL)',id,room,JSON.stringify({mode:p.mode,song:s,beat:p.beat,start:p.start,end:p.end,instrument:p.instrument,type,level:i===2?'入门':'中级',style:'江南丝竹',text:description,notes:'试奏时留心句头和句尾的处理，比较繁简变化。'}))
 }
 await db.batch(batch)
}

