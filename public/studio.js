(()=>{
'use strict'
const root=document.querySelector('#studio')
const $=(s,el=document)=>el.querySelector(s), $$=(s,el=document)=>[...el.querySelectorAll(s)]
const esc=x=>String(x??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const shapes={
 user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
 eye:'M2 12Q12-3 22 12Q12 27 2 12 M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 student:'m2 9 10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v7',
 teacher:'M4 12V3h17v14H11 M10 9h5 M7 13l4-4 M8 20v-2a3 3 0 0 0-6 0v2 M7 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 home:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',
 plans:'M7 3H4v18h16V3h-3 M8 2h8v4H8z M8 11h8 M8 16h6',
 new:'M12 5v14M5 12h14',
 library:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1z M12 5v15',
 profile:'M3 3v18h18 M8 16v-5 M13 16V6 M18 16v-8',
 help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14 M12 17h.01',
 students:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 7 M19 15q4 1 3 6',
 simulate:'M3 10v4 M7 6v12 M12 2v20 M17 7v10 M21 9v6',
 settings:'M3 6h6m4 0h8 M3 12h10m4 0h4 M3 18h4m4 0h10 M9 4h4v4H9z M13 10h4v4h-4z M7 16h4v4H7z',
 export:'M12 3v12m-5-5 5 5 5-5 M3 15v6h18v-6',
 accounts:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6z M8 12l3 3 5-6',
 logout:'M10 3H3v18h7 M8 12h13m-5-5 5 5-5 5',
 close:'M6 6l12 12M6 18 18 6',
 check:'M4 12l5 5L20 6',
 clock:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0 M12 6v6l4 2',
 edit:'M4 16 17 3l4 4L8 20l-5 1z M14 6l4 4',
 upload:'M12 16V3m-5 5 5-5 5 5 M3 14v7h18v-7',
 mic:'M9 6a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0z M5 11a7 7 0 1 0 14 0 M12 18v4',
 note:'M9 18V5l12-2v13 M9 18a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0 M21 16a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
 menu:'M3 5h18M3 12h18M3 19h18',info:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0 M12 11v6 M12 7h.01',
 swap:'M3 7h17l-4-4 M21 17H4l4 4',flag:'M5 21V4q4-2 8 0t8 0v10q-4 2-8 0t-8 0'
}
const icon=(n,size=19)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[n]+'"/></svg>'
const button=(act,text,cls='',i='',attrs='')=>`<button type="button" class="${cls}" data-act="${esc(act)}" ${attrs}>${i?icon(i):''}${esc(text)}</button>`
const submit=(label,i='')=>`<button class="primary" type="submit">${i?icon(i):''}${label}</button>`
const options=(list,value)=>list.map(x=>{const [v,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}" ${v===value?'selected':''}>${esc(l)}</option>`}).join('')
const select=(name,values,value,attr='')=>`<select aria-label="${esc(name)}" name="${name}" ${attr}>${options(values,value)}</select>`
const inp=(name,value='',ph='',attrs='required maxlength="80"')=>`<input name="${name}" value="${esc(value)}" placeholder="${esc(ph)}" ${attrs}>`
const field=(label,body,cls='')=>`<label class="field ${cls}"><span>${label}</span>${body}</label>`
const area=(name,value='',ph='',max=1000,req=true)=>`<textarea rows="3" name="${name}" maxlength="${max}" placeholder="${esc(ph)}" ${req?'required':''}>${esc(value)}</textarea>`
const time=t=>new Date(t+28800000).toISOString().slice(0,16).replace('T',' ')
const badge=(t,c='')=>`<span class="badge ${c}">${esc(t)}</span>`
const status=s=>badge(s,({'待审核':'amber','待修改':'red','已入库':'green','已存档':'gray'})[s])
const card=(t,body,actions='',cls='')=>`<section class="card ${cls}">${t?'<div class="row heading"><h3>'+esc(t)+'</h3>'+actions+'</div>':''}${body}</section>`
const empty=(t='暂时没有记录',sub='')=>`<div class="empty">${icon('library',34)}<b>${esc(t)}</b>${esc(sub)}</div>`
const tips=t=>`<div class="tips">${icon('info',17)}<span>${esc(t)}</span></div>`
const block=(title,v)=>`<div class="block"><strong>${esc(title)}</strong><p>${esc(v)}</p></div>`
const table=(heads,rows)=>rows.length?`<div class="table"><table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(cols=>'<tr>'+cols.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:empty()
const brand='<div class="brand"><img width="37" height="37" src="/favicon.svg" alt="">丝竹研习室</div>'
const modes={ensemble:'合奏即兴',solo:'独奏加花'}
const trNav={home:'班级总览',students:'学生明细',plans:'提交审核',simulate:'合奏推演',library:'范例库管理',settings:'AI 评估配置',export:'导出中心',accounts:'班级与账号',help:'帮助说明'}
const stNav={plans:'我的提交',library:'范例库',profile:'个人学习档案',help:'帮助说明'}
let db={},role='student',teacher=false,mode='ensemble',page='',classId='',params={},filters={},uploads={},recorder=null,recTimer,entering=false
const fval=f=>Object.fromEntries(new FormData(f))
const student=id=>db.users.find(u=>u.id===id)||db.me
const uname=id=>student(id).name
const cname=id=>db.classes.find(c=>c.id===id)?.name||''
const plan=id=>db.plans.find(p=>p.id===id)
const segment=p=>'第 '+p.start+'–'+p.end+' 小节'
const title=p=>'《'+p.song+'》 · '+segment(p)
const classPlans=()=>db.plans.filter(p=>!teacher||p.classId===classId)
const here=()=>classPlans().filter(p=>p.mode===mode)
const roster=()=>db.users.filter(s=>s.classId===classId)
function groupRisks(ps){
 const segments=new Map(),risks=[]
 for(const p of ps){
  const key=JSON.stringify([p.song,p.beat,p.start,p.end])
  if(!segments.has(key))segments.set(key,new Map())
  const members=segments.get(key)
  if(!members.has(p.uid))members.set(p.uid,p)
 }
 for(const g of segments.values()){
  const rows=[...g.values()]
  if(rows.length<2)continue
  if(rows.filter(p=>p.density==='繁密').length>=2)risks.push('同段繁密重叠')
  if(new Set(rows.map(p=>p.zone)).size<rows.length)risks.push('同段音区重叠')
 }
 return risks
}
function toast(s,error=false){
 $('#toast')?.remove()
 const box=document.createElement('div');box.id='toast';box.setAttribute('role','status');box.className=error?'fail':'';box.textContent=s;document.body.appendChild(box);setTimeout(()=>box.remove(),4000)
}
async function api(op,data,raw=false){
 const res=await fetch('/api?op='+op,data===undefined?{cache:'no-store'}:{method:'POST',headers:{'X-Sizhu':'1','Content-Type':raw?data.type.split(';')[0]:'application/json'},body:raw?data:JSON.stringify(data)})
 let out;try{out=await res.json()}catch{throw Error('服务暂不可用，请刷新重试')}
 if(!res.ok){if(res.status===401&&op!=='login'){db={};location.reload()}throw Error(out.error||'操作未完成')}
 return out
}
async function refresh(reset=false){
 db=await api('state')
 if(!db.me)return
 teacher=db.me.role==='teacher'
 if(reset||!db.classes.some(c=>c.id===classId))classId=db.classes[0]?.id
 if(reset){page=teacher?'home':'plans';mode='ensemble';params={};filters={}}
 if(!db.cfg.solo&&mode==='solo')mode='ensemble'
 for(const p of db.plans){p.reviews=db.reviews.filter(r=>r.planId===p.id);p.status=p.reviews[0]?.status||'待审核'}
}
function pwd(n='password',ph='请输入密码',init=false){return `<div class="inputicon">${icon('lock')}${inp(n,'',ph,'type="password" required minlength="8" maxlength="100" autocomplete="'+(init?'new-password':'current-password')+'"')}${button('eye','','bare','eye','aria-label="显示或隐藏密码"')}</div>`}
function login(register=false){
 const isT=role==='teacher',roleLabel=isT?'教师':'学生'
 const email=inp('login','',register?'如 12345678@qq.com':'填写邮箱或原有账号','required maxlength="254" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false"')
 const roleTabs=`<div class="segment roles">${button((register?'signupRole:':'role:')+'student','学生演奏员',!isT?'on':'','student')}${button((register?'signupRole:':'role:')+'teacher','教师',isT?'on':'','teacher')}</div>`
 const join=register?`<div class="grid two">${field(isT?'教师姓名':'学生姓名',inp('name','',isT?'如 沈老师':'填写姓名','required maxlength="30" autocomplete="name"'))}${isT?field('首个班级',inp('className','','如 合奏一班','required maxlength="40"')):field('主修乐器',select('instrument',db.instruments))}</div>
 ${isT?'':field('班级码',inp('code','','填写教师提供的 12 位班级码','required maxlength="30" autocomplete="off" spellcheck="false"'))}`:''
 root.innerHTML=`<main class="entry">
 <div class="landscape">${brand}<div class="slogan"><h1>江南丝竹<span>研<br>习</span></h1><p>合奏即兴与独奏加花教学平台</p></div></div>
 <div class="gate ${register?'signing':''}"><div class="auth"><h2>${register?'注册'+roleLabel+'账号':'欢迎登录'}</h2>
 <p class="muted">${register?(isT?'创建独立教学空间，注册后可邀请学生。':'用班级码加入任课教师的班级。'):'选择你的身份，使用邮箱和本站密码登录。'}</p>
 ${roleTabs}
 <form id="${register?'register':'login'}">
 ${join}
 ${field(register?'电子邮箱':'邮箱或账号','<div class="inputicon">'+icon('user')+email+'</div>')}
 ${register?'<small class="mailhint">支持 QQ、163、126、学校邮箱等，邮箱仅作账号名。</small>':''}
 ${field('本站密码',pwd('password',register?'至少 8 位，请勿使用邮箱密码':'请输入本站登录密码',register))}
 ${register?field('确认密码',pwd('confirm','再次输入本站密码',true)):''}
 ${submit(register?(isT?'注册并创建班级':'注册并加入班级'):'登录')}
 </form>
 <div class="authhelp">${register?'已有账号？'+button('role:'+role,'返回登录','link'):'还没有账号？'+button('register','用邮箱注册','link')}</div>
 ${register?'':'<div class="divider">或</div>'+button('demo:'+role,'体验'+roleLabel+'端','full outline','note')}
 </div><div class="footnote">${icon('accounts',16)} AI 仅辅助教学，最终由教师评判</div></div></main>`
}
function stopRecorder(){if(recorder){recorder.onstop=null;recorder.stream.getTracks().forEach(t=>t.stop());recorder=null}clearInterval(recTimer)}
function go(next,arg={},keep=false){
 stopRecorder();uploads={};params=arg;page=next;if(!keep)filters={}
 render();window.scrollTo(0,0)
}
const notice=()=>`<div class="disclaimer">${icon('info',16)}${db.note}</div>`
function render(){
 if(!db.me){login();return}
 const nav=teacher?trNav:stNav,me=db.me
 const labels={...nav,new:params.id?'迭代方案':'新建方案',detail:'方案详情',archive:'学习档案',example:'范例详情',resource:'添加教学资料',password:'修改密码'}
 const active=({new:'plans',detail:'plans',archive:'students',example:'library',resource:'settings'})[page]||page
 const view=({home,plans,students,profile:archive,archive,detail,new:editor,library,example,settings,accounts,export:exportsPage,help,simulate,resource,password:passwordPage})[page]
 root.innerHTML=`<div class="shell"><aside>${brand}<div class="identity">${teacher?'教师端':'学生演奏员端'}</div>
 <nav>${Object.entries(nav).map(([k,v])=>button('go:'+k,v,k===active?'current':'',k)).join('')}</nav>
 <div class="spacer"></div>
 ${me.demo?'<div class="demobox"><b>演示班级</b><small>仅使用虚构练习资料</small>'+button('demo:'+(teacher?'student':'teacher'),'切换至'+(teacher?'学生端':'教师端'),'link','swap')+'</div>':''}
 <div class="who"><span class="avatar">${esc(me.name.slice(0,1))}</span><div><b>${esc(me.name)}</b><small>${esc(me.demo?'体验账号':me.account)}</small></div>${button('logout','','bare','logout','title="退出登录" aria-label="退出登录"')}</div></aside>
 <div class="workspace"><header>${button('menu','','bare mobile','menu','aria-label="菜单"')}<div class="context">${icon(teacher?'students':'student')}${teacher?select('classId',db.classes.map(c=>[c.id,c.name]),classId,'data-change="class"'):esc(cname(classId))}</div>
 <div class="row">${db.cfg.solo?`<div class="segment">${Object.entries(modes).map(([k,v])=>button('mode:'+k,v,mode===k?'on':'')).join('')}</div>`:badge('合奏即兴')}
 ${!me.demo?button('go:password','','bare','lock','title="修改密码" aria-label="修改密码"'):''}${button('refresh','','bare','swap','title="刷新数据" aria-label="刷新数据"')}</div></header>
 <main class="page"><div class="row title"><h1>${labels[page]}</h1><div class="row">
 ${['detail','new','archive','resource','example','password'].includes(page)?button('back','返回列表'):''}
 ${!teacher&&['plans','profile'].includes(page)?button('new','新建方案','primary','new'):''}
 ${page==='home'?button('go:plans','进入审核','primary','plans'):''}</div></div>${view()}<footer>丝竹研习室　·　${modes[mode]}模式　 ·　 ${db.note}</footer></main></div></div>`
 bindMedia()
}
const filter=(key,list,ph)=>select(key,[['',ph],...list],filters[key]||'','data-filter="'+key+'"')
function banner(h,p){return `<div class="banner"><h2>${esc(h)}</h2><p>${esc(p)}</p></div>`}
function metrics(values){return '<div class="metrics">'+values.map(([label,val,i,c])=>`<div><span class="tile ${c||''}">${icon(i,23)}</span><div><span>${label}</span><b>${val}</b></div></div>`).join('')+'</div>'}
function stats(ps){
 let n=new Set(ps.map(p=>p.uid)).size
 return metrics([[teacher?'已提交人数':'提交版本',teacher?n+'<small> / '+roster().length+'</small>':ps.length,teacher?'students':'plans'],['待审核',ps.filter(p=>p.status==='待审核').length,'clock','gold'],['待修改',ps.filter(p=>p.status==='待修改').length,'edit','rose'],['已入库',ps.filter(p=>p.status==='已入库').length,'library','blue']])
}
function bars(vals,warn=false){
 const items=[...new Set(vals)].map(x=>[x,vals.filter(y=>y===x).length]).sort((a,b)=>b[1]-a[1])
 return items.length?'<div class="bars">'+items.map(([t,n])=>`<div class="bar"><span>${esc(t)}</span><div><i style="width:${n/items[0][1]*100}%" class="${warn?'warn':''}"></i></div><b>${n}</b></div>`).join('')+'</div>':empty(warn?'未触发风险提示':'尚无提交')
}
function home(){
 const ps=here(),k=filters.group||'instrument',pending=ps.filter(p=>p.status==='待审核')
 return (!db.me.demo&&!roster().length?inviteCard():'')+stats(ps)+'<div class="grid two">'+card('方案分布',bars(ps.map(p=>p[k])),select('group',[['instrument','按乐器'],['song','按曲目'],['type','按手法']],k,'data-filter="group"'))+
 card(mode==='solo'?'装饰手法记录':'高频风险提示',mode==='solo'?bars(ps.flatMap(p=>p.analysis.tags.filter(t=>db.ornaments.includes(t)))):bars([...ps.flatMap(p=>p.analysis.risks),...groupRisks(ps)],true),'<small>'+(mode==='solo'?'按版本统计':'同段按各人最新版，其他按版本')+'</small>')+'</div>'+card('最近待审核',pending.length?list(pending.slice(0,6)):empty('本班本模式暂无待审核方案'),button('go:plans','查看全部','link'))
}
function list(ps){
 return table([...(teacher?['学生']:[]),'曲目与段落','乐器','手法','版本','提交时间','状态','操作'],ps.map(p=>[...(teacher?[esc(uname(p.uid))]:[]),'<b>'+esc(p.song)+'</b><small>'+segment(p)+' · '+esc(p.beat)+'</small>',p.instrument,badge(p.type),'<span class="ver">V'+p.version+'</span>',time(p.created),status(p.status),button('detail:'+p.id,teacher&&p.status==='待审核'?'审核':'查看','link')+(!teacher?button('new:'+p.id,'迭代','link'):'')]))
}
function plans(){
 const ps=here(),rows=ps.filter(p=>(!filters.status||filters.status===p.status)&&(!filters.song||p.song===filters.song)&&(!filters.uid||filters.uid===p.uid))
 return (!teacher?banner(db.me.name+'，欢迎回来',mode==='ensemble'?'从骨干旋律出发，听一听你繁我简的变化。':'留意一处润腔，细听两种不同的处理。')+stats(ps):'')+
 card('方案记录',list(rows),'<div class="row wrap">'+(teacher?filter('uid',roster().map(u=>[u.id,u.name]),'全部学生'):'')+filter('song',db.cfg.songs,'全部曲目')+filter('status',['待审核','待修改','已存档','已入库'],'全部状态')+'</div>')
}
function students(){
 return card('学生名单',table(['学生','主修乐器','提交版本','最近提交','待修改','操作'],roster().map(s=>{
 const ps=classPlans().filter(p=>p.uid===s.id)
 return [esc(s.name)+(!s.active?' · 已停用':''),s.instrument,ps.length,ps.length?time(ps[0].created):'尚未提交',ps.filter(p=>p.status==='待修改').length,button('archive:'+s.id,'学习档案','link')]
 })),badge(roster().length+' 人 · 两种模式'))
}
function archive(){
 const uid=teacher?params.id:db.me.id,ps=classPlans().filter(p=>p.uid===uid),u=student(uid)
 return card(u.name+' · '+u.instrument,'<p class="muted">'+esc(cname(u.classId))+'　共 '+ps.length+' 个版本，含两种模式。</p>',teacher?button('report:'+uid,'打印学习报告','','export'):'')+
 (ps.length?[...new Set(ps.map(p=>p.series))].map(series=>{
 const group=ps.filter(p=>p.series===series),p=group[0]
 return card(p.song+' · '+p.instrument+' · '+modes[p.mode],group.map(r=>`<div class="history"><div class="row wrap"><b>V${r.version}　${segment(r)}</b>${status(r.status)}<small>${time(r.created)}</small>${button('detail:'+r.id,'查看完整反馈','link')}</div>
 <p>${esc(r.description)}</p><small>初评 · ${esc(r.analysis.tags.join('、'))}　${esc(r.analysis.risks.join('、'))}</small>${r.reviews.map(v=>block('教师评语 · '+time(v.created),v.comment)).join('')}</div>`).join(''))
 }).join(''):empty('当前尚无学习记录'))
}
function fileUrl(id){return '/api?op=file&id='+encodeURIComponent(id)}
function score(r,edit=false){
 return r.image?`<div class="score ${edit?'editable':''}"><img src="${fileUrl(r.image)}" alt="简谱">${r.marks.map((m,i)=>`<span class="pin" style="left:${m.x*100}%;top:${m.y*100}%" title="${esc(m.tag)}">${i+1}</span>`).join('')}</div><div class="row wrap marks">${r.marks.map((m,i)=>edit?button('unmark:'+i,(i+1)+' '+m.tag+' ×','chip'):badge((i+1)+' '+m.tag,'red')).join('')}</div>`:''
}
function media(r){
 return score(r)+(r.audio?'<audio controls preload="metadata" src="'+fileUrl(r.audio)+'"></audio>':'')+(r.doc?'<a href="'+fileUrl(r.doc)+'">下载教学资料</a>':'')
}
function uploadFields(p={},resource=false){
 uploads={image:p.image||'',audio:p.audio||'',marks:[...(p.marks||[])],doc:'',pending:0}
 const file=(k,label,accept)=>`<label class="upload">${icon('upload')}${label}<input type="file" data-upload="${k}" accept="${accept}"></label>`
 return card('简谱与试奏',`<div class="row wrap">${file('image','上传简谱','image/jpeg,image/png,image/webp')}${file('audio','上传录音','audio/*')}${button('record','开始录音','','mic')}${resource?file('doc','教学文档','.pdf,.txt'):''}</div>
 <p class="muted">简谱可直接粘贴，支持 PNG、JPEG、WebP，最多 6 MB。录音限 10 MB，现场录制最长 90 秒。${resource?'规范文档支持 TXT、PDF，最多 6 MB。':''}</p>
 <div id="uploadStatus"></div><div id="audioSlot"></div><div id="docSlot"></div>
 <div id="markBar" class="row wrap" hidden>${select('mark',[...db.ornaments,...db.techniques])}<span>选择手法后，点击简谱对应位置。点击下方标签可移除。</span>${button('remove:image','移除简谱','link')}</div><div id="scoreSlot"></div>`)
}
function bindMedia(){
 if(!$('#scoreSlot'))return
 $('#scoreSlot').innerHTML=score(uploads,true)
 $('#markBar').hidden=!uploads.image
 $('#audioSlot').innerHTML=uploads.audio?'<div class="row"><audio controls src="'+fileUrl(uploads.audio)+'"></audio>'+button('remove:audio','移除录音','link')+'</div>':''
 $('#docSlot').innerHTML=uploads.doc?'教学文档已上传　'+button('remove:doc','移除文档','link'):''
}
async function upload(blob,k){
 if(!blob)return
 const target=uploads
 if(blob.size>(k==='audio'?10:6)*1024*1024)throw Error('文件过大，请压缩后重试')
 if(k==='image'&&(!blob.type.startsWith('image/')||blob.type.includes('svg'))||k==='audio'&&!blob.type.startsWith('audio/'))throw Error('请核对附件类型')
 target.pending++;$('#uploadStatus').textContent='正在上传…'
 try{
 const result=await api('upload',blob,true)
 if(target!==uploads)return
 target[k]=result.id;if(k==='image')target.marks=[]
 if(k==='doc'&&blob.type==='text/plain'&&!$('textarea[name=notes]').value)$('textarea[name=notes]').value=(await blob.text()).slice(0,3000)
 bindMedia();toast('上传成功')
 }finally{target.pending--;if(target===uploads&&!target.pending)$('#uploadStatus').textContent=''}
}
async function record(){
 if(recorder){recorder.stop();return}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('当前浏览器无法录音，请直接上传音频')
 const stream=await navigator.mediaDevices.getUserMedia({audio:true})
 const r=recorder=new MediaRecorder(stream),chunks=[];let seconds=0
 r.ondataavailable=e=>chunks.push(e.data)
 const btn=$('[data-act=record]')
 const tick=()=>{btn.textContent='停止录音 '+seconds+' 秒';if(++seconds>90)r.stop()}
 r.onstop=()=>{stopRecorder();btn.innerHTML=icon('mic')+'开始录音';upload(new Blob(chunks,{type:r.mimeType.split(';')[0]}),'audio').catch(fail)}
 r.start();tick();recTimer=setInterval(tick,1000)
}
function refBox(r){
 return r?`<div class="refbox">${block('教师对照 · '+r.title,r.notes)}${media(r)}</div>`:''
}
function refSelect(song,instrument,id){
 const refs=db.resources.filter(r=>r.kind==='对照'&&r.song===song&&r.instrument===instrument)
 return field('名家版本对照',select('reference',[['',refs.length?'不使用对照':'教师还未添加同曲同乐器对照'],...refs.map(r=>[r.id,r.title])],id,'data-change="ref"'))+'<div id="refView">'+refBox(refs.find(r=>r.id===id))+'</div>'
}
function editor(){
 const p=plan(params.id)||{},inst=p.instrument||db.me.instrument,song=p.song||db.cfg.songs[0],sel='data-change="piece"'
 const old=db.plans.filter(r=>r.mode===mode).map(r=>[r.id,r.song+' · '+r.instrument+' · '+segment(r)+' · V'+r.version+' · '+time(r.created)])
 return `<form id="submit">${card('基本信息',`<div class="grid two">
 ${field('版本选择',select('parent',[['','新建版本'],...old],p.id,'data-change="parent"'),'wide')}
 ${field('学生姓名',inp('who',db.me.name,'','readonly'))}${field('班级',inp('class',cname(classId),'','readonly'))}
 ${field('曲目名称',select('song',p.id?[p.song]:db.cfg.songs,song,sel))}${field('板式',select('beat',db.cfg.beats,p.beat||'中板'))}
 ${field('乐器',select('instrument',p.id?[p.instrument]:db.instruments,inst,sel))}
 <div class="field"><span>骨干旋律小节范围</span><div class="row">${inp('start',p.start||1,'','type="number" required min="1" max="9999" aria-label="起始小节"')}至${inp('end',p.end||4,'','type="number" required min="1" max="9999" aria-label="结束小节"')}</div></div>
 ${mode==='ensemble'?field('本声部疏密',select('density',['疏简','适中','繁密'],p.density||'适中'))+field('主要音区',select('zone',['低','中','高'],p.zone||'中')):''}
 </div>`,badge(modes[mode]+'模式'))}
 ${card('即兴设计',`<div class="choice">${db.techniques.map(t=>`<label><input type="radio" name="type" value="${t}" required ${t===p.type?'checked':''}><span>${t}</span></label>`).join('')}</div>
 ${field('即兴方案描述',area('description',p.description,'写清第几小节、怎样处理、在哪里回到骨干音。',1800))}
 <div class="grid two">${field('设计思路',area('idea',p.idea,'为什么在这里这样处理？'))}${field('自评难点',area('difficulty',p.difficulty,'有哪些地方需要老师帮你听辨？',600))}</div>`)}
 ${mode==='solo'?'<section class="card" id="refPanel">'+refSelect(song,inst,p.reference)+'</section>':''}
 ${uploadFields(p)}
 ${db.cfg.ai?tips('已开启外部模型辅助。方案描述、思路及谱面标记会送交已配置的文本服务，请勿写入个人资料。'):''}
 <div class="actions">${button('go:plans','取消')}${submit('提交并查看初评','check')}</div></form>`
}
function feedback(a){
 return `<div class="row wrap">${a.tags.map(t=>badge(t)).join('')}${a.risks.map(t=>badge(t,'amber')).join('')}</div>
 ${a.hints.map(t=>{const [h,...p]=t.split(' · ');return block(h,p.join(' · '))}).join('')}
 ${a.compare?.length?block('版本对照',a.compare.join('\n')):''}
 ${a.source.map((s,i)=>block('教师规范 · '+s,a.guidance?.[i]||'')).join('')}
 ${a.extra?block('模型补充',a.extra):''}${notice()}`
}
function detail(){
 const p=plan(params.id)
 if(!p)return empty('此记录不可用')
 const a=p.analysis,ref=db.resources.find(r=>r.id===p.reference)
 const matches=db.examples.filter(x=>x.visible&&x.planId!==p.id&&['mode','song','instrument','start','end'].every(k=>x[k]===p[k]))
 const parent=plan(p.parent)
 return `<div class="detailgrid"><div>${card(title(p),`
 <div class="row wrap">${badge(modes[p.mode])}${badge(p.instrument)}${badge(p.beat)}${badge(p.type)}${p.zone?badge(p.zone+'音区 · '+p.density):''}</div>
 <p class="muted">${esc(uname(p.uid))}　${esc(cname(p.classId))}　V${p.version}　${time(p.created)} ${parent?button('detail:'+parent.id,'查看源版本 V'+parent.version,'link'):''}</p>
 ${block('即兴方案',p.description)}${block('设计思路',p.idea)}${block('自评难点',p.difficulty)}${media(p)}${refBox(ref)}
 <div class="actions">${p.image?button('png:'+p.id,'导出标记简谱','','export'):''}${!teacher&&(p.mode==='ensemble'||db.cfg.solo)?button('new:'+p.id,'在此版上迭代','primary','edit'):''}</div>`,status(p.status))}
 ${card('AI 初评',feedback(a),badge(a.engine,'gray'))}
 ${!teacher?card('同乐器、同段落范例',matches.length?examplesGrid(matches):empty('暂时没有匹配的公开范例','教师入库后会自动显示在这里。')):''}</div>
 <div>${teacher?reviewForm(p):''}${card('教师反馈',p.reviews.length?p.reviews.map(r=>'<div class="history">'+status(r.status)+'<small>'+time(r.created)+'</small><p>'+esc(r.comment)+'</p></div>').join(''):empty('等待教师审核'))}</div></div>`
}
const templates=['先把骨干旋律唱稳，再任选一处加花。请保留两种处理，回课时一起比较。','建议与同伴交换繁简。先听清对方的落音，再决定自己何时让位。','换头之后试着保持原来的合尾，留意板眼与共同收束的位置。','把装饰音先放慢，再按原板式连奏，比较两次润腔与气口的衔接。']
function exampleFields(p){
 return `<div class="grid two">${field('曲目',select('song',db.cfg.songs,p.song))}${field('乐器',select('instrument',db.instruments,p.instrument))}${field('手法',select('type',db.techniques,p.type))}${field('难度',select('level',db.levels,p.level||db.cfg.level))}${field('风格流派',inp('style',p.style||db.cfg.style,'','required maxlength="40"'),'wide')}</div>
 ${field('公开方案摘录',area('text',p.text||p.description,'请去除姓名、班级等信息',1800))}${field('范例说明',area('notes',p.notes,'提示同学回听什么、如何试奏',800,false))}
 ${tips('仅展示以上文字、标签和段落。请确认已去除身份信息并取得展示许可。')}`
}
function reviewForm(p){
 return card('审核与反馈',`<form id="review">
 ${select('template',[['','选择评语模板'],...templates.map((t,i)=>[String(i),['骨干与加花','繁简避让','换头合尾','独奏润腔'][i]]).filter(([i])=>p.mode==='ensemble'?i!=='3':['0','3'].includes(i))],'','data-change="template"')}
 ${button('draft:'+p.id,'生成评语草稿','link','edit')}
 ${field('教师评语',area('comment','','请根据实际听辨修改后再发送。',2400))}
 ${notice()}${field('审核操作',select('status',[['','请选择处理方式'],['已入库','通过，加入范例库'],['待修改','退回修改'],['已存档','保留存档']],'','required data-change="review"'))}
 <div id="pubFields"></div>${submit('确认并发送反馈','check')}</form>`)
}
function examplesGrid(rows){
 return rows.length?'<div class="examples">'+rows.map(r=>`<article><div class="row"><span class="tile">${icon('note',21)}</span>${badge(r.visible?r.level:'已下架',r.visible?'':'gray')}</div><h3>${esc(r.song)}</h3><small>${esc(r.instrument+' · '+r.type+' · '+segment(r))}</small><p>${esc(r.text)}</p>${button('example:'+r.planId,teacher?'管理范例':'查看范例','link')}</article>`).join('')+'</div>':empty('没有符合条件的范例')
}
function library(){
 const rows=db.examples.filter(x=>x.mode===mode&&['song','instrument','type'].every(k=>!filters[k]||x[k]===filters[k]))
 return card('',`<div class="row wrap">${filter('instrument',db.instruments,'全部乐器')}${filter('type',db.techniques,'全部手法')}${filter('song',db.cfg.songs,'全部曲目')}<small>共 ${rows.length} 条</small></div>`)+examplesGrid(rows)
}
const sharedBody=r=>card(title(r),`<div class="row wrap">${[modes[r.mode],r.instrument,r.beat,r.type,r.style,r.level].map(t=>badge(t)).join('')}</div>${block('即兴设计',r.text)}${r.notes?block('教师说明',r.notes):''}${tips('范例供比较与试奏，请结合实际演奏选择处理方式。')}`)
function example(){
 const r=db.examples.find(v=>v.planId===params.id)
 if(!r)return empty('该范例已下架')
 const url=location.origin+'/?share='+r.share
 return sharedBody(r)+(teacher?card('展示与分享',`<div class="row wrap">${button('ex:'+(r.visible?'hide':'restore'),r.visible?'下架范例':'恢复展示')}${r.visible?button('ex:'+(r.share?'unlink':'link'),r.share?'撤销分享':'生成公开分享链接'):''}${button('detail:'+r.planId,'原提交','link')}</div>
 ${r.share?'<div class="row share">'+inp('share',url,'','readonly')+button('copy','复制链接')+'</div>':''}
 ${tips('外链只含审核展示稿。私有站点仍需站点访问权限，本机地址仅本机可用。修改展示稿会撤销旧链接。')}`)+card('编辑范例','<form id="exedit">'+exampleFields(r)+submit('保存修改')+'</form>'):'')
}
function simulate(){
 if(mode==='solo')return card('独奏模式已关闭声部校验',tips('如需推演，请先切换至合奏即兴。'))
 const ps=here(),key=p=>JSON.stringify([p.song,p.beat,p.start,p.end])
 const groups=[...new Set(ps.map(key))],current=filters.group||groups[0]
 if(!ps.length)return empty('还没有本班合奏方案')
 const rows=ps.filter(p=>key(p)===current)
 return card('选择同段方案',`<form id="simulate">${field('曲目、板式与段落',select('group',groups.map(k=>{const p=ps.find(r=>key(r)===k);return [k,title(p)+' · '+p.beat]}),current,'data-filter="group"'))}
 <p class="muted">每名学生选一个版本，选择 2 至 12 人。推演只使用文字与自报信息。</p>
 ${table(['选择','学生','乐器','手法','疏密','音区','版本'],rows.map(p=>['<input type="checkbox" name="ids" value="'+p.id+'" aria-label="选择'+esc(uname(p.uid))+'">',esc(uname(p.uid)),p.instrument,p.type,p.density,p.zone,'V'+p.version]))}
 ${submit('推演支声层次','simulate')}</form>`)+ '<div id="result"></div>'
}
function simulation(a){return card('合奏文字推演',block('各声部的处理',a.lines.join('\n'))+block('需现场核对',a.risks.join('\n')||'自述中未见明显重叠，仍需试奏核对。')+block('两种试奏思路',a.hints.join('\n'))+(a.extra?block('模型补充',a.extra):'')+notice())}
function settings(){
 const c=db.cfg
 return card('教学偏好',`<form id="settings">
 <div class="grid two">${field('风格偏好',inp('style',c.style,'','required list="styles" maxlength="40"')+'<datalist id="styles"><option>江南丝竹</option><option>地方笛曲</option><option>二胡独奏</option></datalist>')}${field('当前难度',select('level',db.levels,c.level))}</div>
 ${c.goals.map((g,i)=>field(db.levels[i]+'练习要求',inp('goal'+i,g,'','required maxlength="200"'))).join('')}
 <div class="grid two">${field('新增曲目（可选）',inp('song','','添加到提交选项','maxlength="60"'))}${field('新增板式（可选）',inp('beat','','添加到提交选项','maxlength="30"'))}</div>
 <label class="toggle"><input type="checkbox" name="solo" ${c.solo?'checked':''}>开放独奏加花模式</label>
 <label class="toggle"><input type="checkbox" name="ai" ${c.ai?'checked':''} ${db.ready?'':'disabled'}>启用外部文本模型</label>
 ${tips(db.ready?'已配置服务。启用后发送方案描述、设计思路、标记和相关教学摘录，请先确认使用授权。':'当前使用内置教学规则。'+(db.me.demo?'体验空间不调用外部模型。':'接入模型需在服务端配置 LLM_URL、LLM_MODEL 和 LLM_TOKEN。'))}
 ${submit('保存评估配置')}</form>`)+
 card('知识库与独奏对照',db.resources.length?db.resources.map(r=>`<details><summary>${esc(r.title)}　${badge(r.kind)}　${esc([r.instrument,r.song].filter(Boolean).join(' · '))}</summary>${block('教学摘录',r.notes)}${media(r)}${button('removeResource:'+r.id,'移除资料','danger')}</details>`).join(''):empty('暂未添加补充材料','可添加本专业规范、流派摘录或授权的名家对照版本。'),button('go:resource','添加资料','','new'))
}
function resource(){
 return `<form id="resource">${card('资料信息',`
 <div class="grid two">${field('资料类型',select('kind',[['规范','教学规范 / 流派资料'],['对照','独奏对照（学生可见）']]))}
 ${field('名称与来源',inp('title','','作品、演奏者或教材出处'))}
 ${field('适用曲目',select('song',[['','通用'],...db.cfg.songs]))}${field('适用乐器',select('instrument',[['','通用'],...db.instruments]))}
 ${field('适用模式',select('mode',[['','通用'],['ensemble','合奏即兴'],['solo','独奏加花']]))}</div>
 ${field('教学摘录与手法说明',area('notes','','写下可供学生阅读的要点。对照资料请写明相关段落与装饰手法。',3000))}
 ${tips('规范的相关摘录会随初评展示，原文件仅教师可见。TXT 自动填入摘录，PDF 请手动提取要点。独奏对照固定为独奏模式，需选择曲目和乐器，上传有权展示的简谱与录音。')}`)}
 ${uploadFields({},true)}${submit('保存到知识库')}</form>`
}
function inviteCard(){
 const item=db.classes.find(c=>c.id===classId)
 if(!item||db.me.demo)return ''
 const code=item.code
 return card('邀请学生 · '+item.name,code?
 '<div class="row wrap"><input id="joincode" aria-label="班级码" readonly value="'+esc(code)+'">'+button('copyCode','复制班级码','primary')+button('renew','更换班级码')+button('closeCode','停用班级码','link')+'</div><p class="muted">请私下把班级码交给本班学生。学生选择「用邮箱注册」，填入班级码即可加入。更换或停用不影响已加入的学生。</p>':
 '<div class="row wrap">'+button('renew','生成班级码','primary','new')+'<small>当前未开放此班的自助注册。</small></div>')
}
function accounts(){
 return inviteCard()+'<div class="grid two">'+card('新增班级','<form id="class">'+field('班级名称',inp('name','','如 丝竹合奏三班'))+submit('新建班级')+'</form>')+
 card('新增学生',`<form id="student"><div class="grid two">${field('姓名',inp('name'))}${field('乐器',select('instrument',db.instruments))}
 ${field('邮箱或账号',inp('login','','学生邮箱或用户名','required maxlength="254" autocomplete="off"'))}${field('初始密码',pwd('password','至少 8 位',true))}</div>
 ${field('所属班级',select('classId',db.classes.map(c=>[c.id,c.name]),classId))}
 ${submit('创建学生账号')}</form>`)+ '</div>'+
 card(cname(classId),table(['学生','账号','乐器','状态','操作'],roster().map(s=>[esc(s.name),esc(s.login),s.instrument,status(s.active?'正常':'停用'),button('reset:'+s.id,'重置密码','link')+button('active:'+s.id,s.active?'停用':'恢复','link')])))+'<div id="resetBox"></div>'
}
function passwordPage(){return card('账号密码','<form id="password">'+field('当前密码',pwd('current'))+field('新密码',pwd('password','至少 8 位',true))+submit('更新密码')+'</form>')}
function exportsPage(){
 const ps=classPlans().filter(p=>p.image)
 return card('班级学情汇总',`<p>${esc(cname(classId))} · 包含本班所有学生、两种模式及全部版本。</p>${button('csv','下载 CSV 表格','primary','export')}`)+
 card('个人即兴设计报告',roster().length?'<div class="row">'+select('who',roster().map(u=>[u.id,u.name]))+button('report','打印或另存 PDF','','export')+'</div>':empty('本班还没有学生'))+
 card('带手法标记的简谱',ps.length?'<div class="row">'+select('which',ps.map(p=>[p.id,uname(p.uid)+' · '+title(p)+' · V'+p.version]))+button('png','下载 PNG','','export')+'</div>':empty('暂无带简谱的版本','学生上传谱图后可在这里导出。'))
}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function csv(){
 const rows=[['班级','学生','乐器','模式','曲目','板式','起始小节','结束小节','手法','版本','提交时间','初评标注','待核对项','状态','历次评语']]
 for(const u of roster()){
  const ps=classPlans().filter(p=>p.uid===u.id)
  if(!ps.length)rows.push([cname(classId),u.name,u.instrument,'未提交'])
  for(const p of ps)rows.push([cname(classId),u.name,p.instrument,modes[p.mode],p.song,p.beat,p.start,p.end,p.type,p.version,time(p.created),p.analysis.tags.join('、'),p.analysis.risks.join('、'),p.status,p.reviews.map(r=>time(r.created)+' '+r.comment).join(' / ')])
 }
 const safe=v=>'"'+(/^[\s=+@-]/.test(String(v))?"'":'')+String(v).replaceAll('"','""')+'"'
 download(new Blob(['\ufeff'+rows.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),cname(classId)+'-学情汇总.csv')
}
async function report(id){
 const ps=db.plans.filter(p=>p.uid===id),u=student(id)
 if(!ps.length)throw Error('尚无提交可供导出')
 $('#print')?.remove()
 const div=document.createElement('div');div.id='print'
 div.innerHTML='<h1>即兴设计学习报告</h1><p>'+esc(cname(u.classId)+'　'+u.name+'　'+u.instrument)+'</p>'+ps.map(p=>'<section><h2>'+esc(title(p))+'　V'+p.version+'</h2><p>'+esc([time(p.created),modes[p.mode],p.beat,p.instrument,p.type,p.status].join(' · '))+'</p>'+block('方案',p.description)+block('思路与难点',p.idea+' / '+p.difficulty)+score(p)+feedback(p.analysis)+p.reviews.map(r=>block('教师评语 · '+time(r.created),r.comment)).join('')+'</section>').join('')
 document.body.append(div);await Promise.all($$('img',div).map(x=>x.decode().catch(()=>{})));window.print()
}
async function png(id){
 const p=plan(id),img=new Image();img.src=fileUrl(p.image);await img.decode()
 const c=document.createElement('canvas'),g=c.getContext('2d'),w=1500,h=Math.round(w*img.naturalHeight/img.naturalWidth)
 if(h>14000)throw Error('谱图过长，请拆分后再导出')
 c.width=w;c.height=h+215+Math.ceil(p.marks.length/6)*56
 g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)
 g.fillStyle='#144c42';g.font='bold 36px sans-serif';g.fillText(title(p)+'　'+p.instrument+'　'+p.type+'　V'+p.version,50,67,1400)
 g.drawImage(img,40,110,1420,h)
 g.font='26px sans-serif'
 p.marks.forEach((m,i)=>{
  const x=m.x*1420+40,y=m.y*h+110;g.fillStyle='#bd492d';g.beginPath();g.arc(x,y,22,0,7);g.fill();g.fillStyle='#fff';g.textAlign='center';g.fillText(i+1,x,y+9)
  g.fillStyle='#bd492d';g.textAlign='left';g.fillText((i+1)+' · '+m.tag,50+i%6*235,h+155+Math.floor(i/6)*56)
 })
 g.fillStyle='#144c42';g.fillText('手法记录　'+p.analysis.tags.join('、')+'　·　'+db.note,45,c.height-30,1400)
 c.toBlob(b=>download(b,p.song+'-V'+p.version+'-标记简谱.png'))
}
function help(){
 return card('如何使用研习室',[
 ['邮箱注册','教师在登录页选择教师并用邮箱注册，自行创建班级。在“班级与账号”复制班级码，私下发给学生。学生选择学生演奏员，用自己的邮箱、本站密码和班级码注册。邮箱用作登录名，不读取邮件，请勿填写邮箱密码。演示空间不能邀请真实学生。'],
 ['学生提交','选择模式，在“我的提交”中新建方案。按共同使用的谱本填写小节范围，写明处理和难点。上传简谱后选手法，再点谱面位置。录音可直接上传。'],
 ['迭代与反馈','从方案详情进入迭代，系统保留原版，复用谱音及标记。换图会清除旧图标记。通过个人档案查看所有历史。'],
 ['教师审核','先建班并添加学生。审核时逐一核对原谱与试奏，修改草稿后再发送。只有教师确认入库的文字才对同学可见。'],
 ['合奏推演','教师选同班、同曲、同板式、同一段落的不同学生，各取一版。密度与音区为自报信息，提示需通过现场排练验证。看板按版本统计，已提交人数按学生去重。'],
 ['独奏对照','教师在评估配置添加对照简谱、录音与摘录。学生切到独奏，选择同曲同乐器的版本。只对比文字和点选标记，音频由师生回听。'],
 ['教学边界','默认使用规则与关键词提取，不识别谱音内容，不作评分。可选模型只给文字建议，若模型不可用则使用本地规则。'],
 ['隐私与账号','请在教师授权后使用录音与乐谱。退出会结束当前登录，演示空间请勿输入真实教学资料。正式账号可用顶栏锁形按钮修改密码。']
 ].map(([h,p])=>block(h,p)).join(''))+notice()
}
function fail(e){toast(e.name==='NotAllowedError'?'录音权限未开启，可改用上传。':e.message||'操作失败，请重试',true)}
async function signed(op,data){
 await api(op,data);await refresh(true);render();scrollTo(0,0)
}
async function action(cmd,el){
 const [a,v]=cmd.split(':')
 switch(a){
 case 'role':role=v;login();break
 case 'register':login(true);break
 case 'signupRole':role=v;login(true);break
 case 'copyCode':{const i=$('#joincode');i.select();try{await navigator.clipboard.writeText(i.value);toast('班级码已复制，请仅发给本班学生')}catch{toast('已选中班级码，请复制')}break}
 case 'renew':
 case 'closeCode':{
 if($('#joincode')&&!confirm('旧班级码将立即失效，已加入的学生可继续使用。确定操作？'))return
 await api('invite',{classId,action:a==='renew'?'renew':'close'});await refresh();render();toast(a==='renew'?'班级码已生成':'班级码已停用');break}
 case 'eye':{const i=el.parentElement.querySelector('input');i.type=i.type==='text'?'password':'text';break}
 case 'demo':await signed('demo',{role:v});break
 case 'logout':stopRecorder();await api('logout',{});db={};await refresh(true);login();break
 case 'menu':$('.shell').classList.toggle('expanded');break
 case 'go':go(v);break
 case 'back':go(({new:'plans',detail:params.from||'plans',archive:'students',resource:'settings',example:'library',password:teacher?'home':'plans'})[page]||'plans',params.back||{});break
 case 'mode':if(v!==mode){mode=v;go(teacher?'home':'plans')}break
 case 'refresh':await refresh();go(teacher?'home':'plans');toast('数据已更新');break
 case 'new':if(v)mode=plan(v).mode;go('new',{id:v});break
 case 'archive':go('archive',{id:v});break
 case 'detail':if(plan(v).mode==='ensemble'||db.cfg.solo)mode=plan(v).mode;go('detail',{id:v,from:page==='detail'?'plans':page,back:params});break
 case 'example':go('example',{id:v});break
 case 'record':await record();break
 case 'remove':uploads[v]='';if(v==='image')uploads.marks=[];bindMedia();break
 case 'unmark':uploads.marks.splice(+v,1);bindMedia();break
 case 'draft':{
 const result=await api('draft',{id:v});$('textarea[name=comment]').value=result.text;toast(result.engine+'草稿已生成，请编辑后发送');break}
 case 'removeResource':if(confirm('移除后，新提交将不再匹配此资料。确认移除？')){await api('removeResource',{id:v});await refresh();render()}break
 case 'ex':if(v==='link'&&!confirm('请确认展示稿已获公开授权，且不含个人资料。生成分享链接？'))return
 await api('example',{id:params.id,action:v});await refresh();render();toast('范例状态已更新');break
 case 'copy':{const i=$('input[name=share]');i.select();try{await navigator.clipboard.writeText(i.value);toast('链接已复制')}catch{toast('已选中，请按 Ctrl+C 复制')}break}
 case 'active':{const s=student(v);if(s.active&&!confirm('停用此账号并结束该学生的所有会话？'))return
 await api('user',{id:v,active:s.active?0:1});await refresh();render();break}
 case 'reset':$('#resetBox').innerHTML=card('重置密码 · '+uname(v),'<form id="reset">'+inp('id',v,'','type="hidden"')+field('新密码',pwd('password','至少 8 位',true))+submit('保存并结束旧登录')+'</form>');$('#resetBox').scrollIntoView({behavior:'smooth'});break
 case 'report':await report(v||$('select[name=who]').value);break
 case 'csv':csv();break
 case 'png':await png(v||$('select[name=which]').value);break
 }
}
async function submitForm(f){
 const b=fval(f),op=f.id
 if(op==='register'){
   if(b.confirm!==b.password)throw Error('两次输入的本站密码不一致')
   delete b.confirm
   await signed('register',{...b,role})
   toast(teacher?'注册成功，已创建首个班级':'注册成功，已加入'+cname(classId))
   return
 }
 if(op==='login')return signed(op,{...b,role})
 if(op==='simulate'){
 const a=await api(op,{ids:new FormData(f).getAll('ids')});$('#result').innerHTML=simulation(a);$('#result').scrollIntoView({behavior:'smooth'});return
 }
 if(['resource','submit'].includes(op)){
 if(uploads.pending||recorder)throw Error('请先完成录音和上传')
 const r=await api(op,{...b,...uploads,mode:op==='resource'?b.mode:mode});await refresh()
 if(op==='submit'){go('detail',{id:r.id});toast('已提交，初评已保存')}else{go('settings');toast('资料已添加')}return
 }
 if(op==='settings'){b.goals=[b.goal0,b.goal1,b.goal2];b.solo=!!b.solo;b.ai=!!b.ai}
 if(op==='review'||op==='exedit')b.id=params.id
 if(op==='exedit')b.action='edit'
 if(op==='reset')b.action='reset'
 if(op==='review'&&b.status==='已入库'&&!confirm('确认展示内容已去除身份信息，并已获得展示许可？'))return
 await api(({reset:'user',exedit:'example'})[op]||op,b);await refresh()
 if(op==='class')classId=db.classes.find(c=>c.name===b.name.trim()).id
 if(op==='student')classId=b.classId
 if(op==='password')go(teacher?'home':'plans')
 else render()
 toast(op==='review'?'已发送教师反馈':'已保存')
}
root.addEventListener('click',async e=>{
 const img=e.target.closest('.score.editable')
 if(img){if(uploads.marks.length>=60)return toast('最多标记 60 处',true)
 const r=img.getBoundingClientRect();uploads.marks.push({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,tag:$('select[name=mark]').value});$('#scoreSlot').innerHTML=score(uploads,true);return}
 const b=e.target.closest('button[data-act]');if(!b)return
 b.disabled=true;try{await action(b.dataset.act,b)}catch(err){fail(err)}finally{b.disabled=false}
})
root.addEventListener('submit',async e=>{
 e.preventDefault();if(entering)return;entering=true
 const b=$('button[type=submit]',e.target),prev=b.innerHTML;b.disabled=true;b.textContent='处理中…'
 try{await submitForm(e.target)}catch(err){fail(err)}finally{entering=false;b.disabled=false;b.innerHTML=prev}
})
root.addEventListener('change',async e=>{
 const t=e.target,v=t.value,k=t.dataset.change
 try{
 if(t.dataset.upload){const file=t.files[0];t.value='';await upload(file,t.dataset.upload);return}
 if(t.dataset.filter){filters[t.dataset.filter]=v;render();return}
 if(k==='class'){classId=v;go('home')}
 if(k==='parent')go('new',{id:v})
 if(k==='template'&&v!=='')$('textarea[name=comment]').value=templates[+v]+'\n'+db.note
 if(k==='review')$('#pubFields').innerHTML=v==='已入库'?exampleFields(plan(params.id)):''
 if(k==='ref')$('#refView').innerHTML=refBox(db.resources.find(r=>r.id===v))
 if(k==='piece'&&$('#refPanel'))$('#refPanel').innerHTML=refSelect($('select[name=song]').value,$('select[name=instrument]').value)
 }catch(err){fail(err)}
})
window.addEventListener('paste',e=>{if(!$('#scoreSlot'))return;const f=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));if(f){e.preventDefault();upload(f,'image').catch(fail)}})
async function init(){
 const key=new URLSearchParams(location.search).get('share')
 if(key){try{const r=await api('share&key='+encodeURIComponent(key));root.innerHTML='<main class="public">'+brand+sharedBody(r)+'</main>'}catch(e){root.innerHTML=empty(e.message)}return}
 await refresh(true);render()
}
init().catch(e=>{root.innerHTML=empty('暂时无法进入研习室',e.message)})
})()

