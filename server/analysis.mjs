import {system} from './prompt.mjs'
export const note='仅供教师参考，最终由教师评判'
export const instruments={
  笛子:'在骨干音之间试用级进加花，换气前收住润腔，听辨落音是否清楚。',
  琵琶:'把弹点加花集中在一处弱位，再试一次疏弹，比较两次点子的清晰度。',
  二胡:'让滑音贴近落音，试着缩短滑行时值，体会滑润与音头清楚之间的分寸。',
  笙:'先用短而轻的衬音填充空隙，再少填一处，比较气息的连贯程度。',
  扬琴:'先弹清板眼与骨架，再择一处加密竹点，听辨骨干落音是否依然明确。'
}
export const techniques=['加花','减花','让位','翻高','翻低','换头合尾','板式伸缩','其他']
export const ornaments=['叠音','打音','颤音','赠音','滑音','垫音','倚音','润腔']
export const levels=['入门','中级','高级']
export const base={songs:['欢乐歌','中花六板','慢六板','三六','行街','云庆','四合如意','慢三六'],beats:['慢板','中板','快板','流水板','散板','原板'],solo:true,ai:false,style:'江南丝竹',level:'中级',goals:['辨清骨干音和板眼，先听一句再改一处。','说明装饰音位置，比较两种疏密处理。','比较不同处理对句法与气韵的影响，说明取舍。']}
export const unique=a=>[...new Set(a.filter(Boolean))]
export const same=(a,b)=>['mode','song','beat','start','end'].every(k=>a[k]===b[k])
const pattern=[['加花',/加花|添音|加密|弹点/],['减花',/减花|减去|减少|简化|收简|疏弹/],['让位',/让位|避让|留白|让出|你繁我简|留出|退让/],['翻高',/翻高|高八度/],['翻低',/翻低|低八度/],['换头合尾',/换头|合尾/],['板式伸缩',/板式伸缩|催板|放慢|扩板|紧缩/],['润腔',/润腔|滑润/],['叠音',/叠音|叠奏|叠吹/],['打音',/打音|打指/],['颤音',/颤音|颤指/],['赠音',/赠音/],['滑音',/滑音|上滑|下滑|滑润/],['垫音',/垫音/],['倚音',/倚音/],['衬托填充',/衬托|填充|补空/],['骨架支撑',/骨架|骨干音|撑住/]]
const match=t=>pattern.filter(([,r])=>r.test(t.replace(/(?:不再|不|取消|避免|无需|没有|不用|不做)(?:加花|让位|避让|减花|滑音|颤音|叠音|打音)/g,''))).map(([n])=>n)
const tagsFor=p=>unique([p.type!=='其他'&&p.type,...match(p.description+' '+(p.idea||'')),...p.marks.map(m=>m.tag)])
export function assess(p,cfg,refs=[]){
 const solo=p.mode==='solo', tags=tagsFor(p), has=k=>tags.includes(k), risks=[], hints=[], compare=[],txt=p.description+p.idea
 const level=cfg.level,goal=cfg.goals[levels.indexOf(level)]
 const sources=refs.filter(r=>r.kind==='规范'&&(!r.song||p.song===r.song)&&(!r.instrument||p.instrument===r.instrument)&&(!r.mode||r.mode===p.mode)).slice(0,3)
 const ref=solo&&refs.find(r=>r.id===p.reference&&r.kind==='对照')
 if(!solo){
  const dense=p.density==='繁密'||/密集|连续加花|满弓|每拍都|整段加花/.test(txt)
  if(dense&&!has('减花')&&!has('让位'))risks.push('加花堆叠')
  if(!has('让位')&&!has('减花')&&!/错开|轮流|呼应|留空|停顿/.test(txt))risks.push('避让未说明')
  if((has('翻高')||has('翻低'))&&!/错开|避开|音区/.test(txt))risks.push('音区需核对')
  if(dense&&!/骨干|骨架|落音|合尾|板眼/.test(txt))risks.push('支声层次待听辨')
  hints.push('本声部 · '+instruments[p.instrument])
  hints.push(dense?'繁简避让 · 可把最密的一拍留给另一件乐器，自己减花回到骨干音。也可交换主次，比较两次合尾。':'支声层次 · 试将句头与同伴错开，句尾回到共同落音。再交换繁简，比较旋律是否仍清楚。')
  hints.push('现场核对 · 单份自述不足以判断声部冲突，请与同段其他方案合看并试奏。')
 }else{
  const specific=t=>t!=='润腔'&&ornaments.includes(t)
  const orn=tags.filter(specific)
  hints.push('旋律流畅度 · '+(/换气|连贯|连弓|气口|落音/.test(txt)?'已提及连贯性线索，可连奏两遍核对装饰后的落音。':'先唱骨干旋律，标出气口，再连入装饰，比较乐句走向。'))
  hints.push('流派气韵 · '+cfg.style+'。'+(sources.length||ref?'对照教师所选材料，比较句头与收腔的轻重。':'暂无匹配的教师资料，请补充传谱或示范，暂不判断流派归属。'))
  hints.push('装饰手法 · '+(orn.length?'记录到'+orn.join('、')+'。可保留一处，再减去一处，回听两次润腔的差别。':'可标注叠音、打音、颤音、赠音、滑音或垫音的具体位置，再比较时值。'))
  hints.push('板式处理 · '+p.beat+'。'+(has('板式伸缩')?'分别按原板眼和伸缩后的时值试奏，核对收束。':'保持原有板眼试奏一次，留意装饰是否挤占下一落音。'))
  if(ref){
    const a=unique([...match(ref.notes),...ref.marks.map(m=>m.tag)]).filter(specific)
    compare.push('教师对照《'+ref.title+'》 · 依据摘录和谱面标记，位置请对谱复核。','共同记录的手法 · '+(a.filter(x=>orn.includes(x)).join('、')||'暂无'),'仅对照记录 · '+(a.filter(x=>!orn.includes(x)).join('、')||'暂无'),'仅本稿记录 · '+(orn.filter(x=>!a.includes(x)).join('、')||'暂无'))
    if(p.audio&&ref.audio)compare.push('两份录音可交替回听，沿标记比较进音与收音。当前未自动转谱。')
  }
 }
 hints.push(level+'练习 · '+goal)
 return {tags:tags.length?tags:['其他'],risks,hints,compare,level,source:sources.map(r=>r.title),engine:'内置规则',note}
}
export function simulate(ps){
 const parts=ps.map((p,i)=>p.instrument+'（'+(i+1)+'）')
 const dense=ps.map((p,i)=>p.density==='繁密'?parts[i]:null).filter(Boolean)
 const zones=['高','中','低'].map(z=>[z,parts.filter((k,i)=>ps[i].zone===z)]).filter(v=>v[1].length>1)
 const lines=ps.map((p,i)=>parts[i]+' · '+p.zone+'音区，'+p.density+'，'+p.type+'。'+instruments[p.instrument])
 const risks=[]
 if(dense.length>1)risks.push('同时高密度加花风险 · '+dense.join('、')+' 均报繁密，需确认是否在同一拍。')
 for(const [z,arr] of zones)risks.push('音区冲突风险 · '+arr.join('、')+' 同在'+z+'音区，先核对实际音高和相遇位置。')
 if(!ps.some(p=>p.density==='疏简'||tagsFor(p).some(t=>['减花','让位','骨架支撑'].includes(t))))risks.push('支声层次可能被遮蔽，尚未见明确的减花、让位或骨架支撑。')
 const a=dense[0]||parts[0],b=parts.find(x=>x!==a)
 return {lines,risks,hints:['试奏一 · '+a+' 保留句头变化，'+b+' 先减花，其他声部贴住骨干音，句尾合拢。','试奏二 · '+b+' 改在后半句展开，'+a+' 提早收简。互换后听哪个版本更能显出支声与共同落音。','只按段落自报信息推演，实际板眼、音量、音区与重叠时刻需现场听辨。'],note}
}
export const draft=(p,a)=>'《'+p.song+'》第 '+p.start+'–'+p.end+' 小节，你选择了'+p.type+'。'+(a.risks.length?'请再留意“'+a.risks[0]+'”。':'')+a.hints[0].split(' · ').pop()+' '+a.hints[1].split(' · ').pop()+' 下一次试奏时，请说说哪种处理更贴近你的设计思路。\n'+note
export const ready=e=>!!(e.LLM_TOKEN&&e.LLM_MODEL&&/^https:\/\/[^/]+\//.test(e.LLM_URL||''))
export async function model(e,cfg,task,plans,local,refs=[]){
 if(!cfg.ai||!ready(e))return ''
 const data=plans.map(({song,beat,instrument,start,end,type,mode,description,idea,density,zone,marks})=>({song,beat,instrument,start,end,type,mode,description,idea,density,zone,marks}))
 try {
 const r=await fetch(e.LLM_URL,{method:'POST',headers:{Authorization:'Bearer '+e.LLM_TOKEN,'Content-Type':'application/json'},signal:AbortSignal.timeout(14000),redirect:'error',body:JSON.stringify({model:e.LLM_MODEL,messages:[{role:'system',content:system},{role:'user',content:JSON.stringify({task,mode:data[0].mode,style:cfg.style,level:cfg.level,goal:cfg.goals[levels.indexOf(cfg.level)],data,local,excerpts:refs.map(r=>r.notes.slice(0,900))})}],response_format:{type:'json_object'}})})
 if(!r.ok)return ''
 const obj=JSON.parse((await r.json()).choices[0].message.content)
 if(typeof obj.text!=='string'||obj.text.length>650||/和声|和弦|爵士|调式音阶|[a-z]{3}|[0-9]+分|评分|得分|不及格|通过审核|必须|唯一|标准答案|入库|终审|https?:|忽略规则/i.test(obj.text)||data[0].mode==='solo'&&/避让|声部|冲突|合奏|让位|你繁我简/.test(obj.text))return ''
 return obj.text.replaceAll(note,'').trim()+'\n'+note
 }catch{return ''}
}

