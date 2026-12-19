import score from './score.mjs'
// 原创课堂听辨短句。单线条合成音，只用于对照时值与标记，不模拟真实名家。
function studyAudio(alternate){
 const rate=12000,beat=7200,note=[1,2,3,5,6,5,3,0,5,3,2,1,2,3,1,0]
 const freq={1:392,2:440,3:490,5:588,6:660}
 const bytes=new Uint8Array(44+note.length*beat*2),w=new DataView(bytes.buffer)
 const text=(pos,str)=>Array.from(str).forEach((s,i)=>w.setUint8(pos+i,s.charCodeAt(0)))
 const u32=(pos,val)=>w.setUint32(pos,val,true),u16=(pos,val)=>w.setUint16(pos,val,true)
 text(0,'RIFF');u32(4,bytes.length-8);text(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);text(36,'data');u32(40,bytes.length-44)
 let phase=0
 for(let i=0;i<note.length;i++){
  if(!note[i])continue
  const length=note[i+1]===0?beat*2:beat
  for(let k=0;k<length;k++){
   let pitch=note[i]
   if(i===2&&alternate&&k>550&&k<1200)pitch=5
   if(i===9&&!alternate&&k<800)pitch=2
   if(i===14&&k>2300&&k<6400&&Math.floor(k/800)%2)pitch=2
   phase=(phase+2*Math.PI*freq[pitch]/rate)%(2*Math.PI)
   const gain=Math.min(1,k/520,(length-k)/850)
   w.setInt16(44+(i*beat+k)*2,Math.round(gain*(10300*Math.sin(phase)+1150*Math.sin(phase*2)+800*Math.sin(phase*3))),true)
  }
 }
 return bytes
}
export async function study(bucket,add,room,teacher,student){
 const image=Uint8Array.from(atob(score),s=>s.charCodeAt(0))
 async function media(uid,alternate){
  async function put(kind,mime,body){
   const id=crypto.randomUUID()
   await bucket.put(id,body)
   add('INSERT INTO files VALUES (?,?,?,?,?,?)',id,room,uid,kind,mime,body.length)
   return id
  }
  return {image:await put('image','image/png',image),audio:await put('audio','audio/wav',studyAudio(alternate)),marks:[alternate?{x:.32,y:.30,tag:'叠音'}:{x:.21,y:.66,tag:'垫音'},{x:.76,y:.66,tag:'颤音'}]}
 }
 const reference={id:crypto.randomUUID(),kind:'对照',mode:'solo',song:'润腔小练习',instrument:'笛子',title:'润腔小练习 · 课堂对照',notes:'第一小节第三拍用叠音，第四小节长音处试短颤音。两条录音均为原创合成示意，仅用于对比位置，实际润腔请听教师现场示范。',...await media(teacher,true)}
 add('INSERT INTO resources VALUES (?,?,?,?)',reference.id,room,JSON.stringify(reference),Date.now())
 return {reference,submission:{...await media(student,false),reference:reference.id}}
}

