// 깃허브 단어장용. 구글 쪽 프로그램에서 단어를 받아 와 core.js가 읽는 모양으로 넘긴다.
// 주소 끝의 #뒤에 웹 앱 번호와 비밀 열쇠가 있다. 홈 화면에 추가해도 남도록 주소에서 지우지 않는다.
{const K='g2voca:door',m=location.hash.match(/^#([\w-]{20,})\.([0-9a-f]{64})$/);let door=null,last=null;
try{if(m)localStorage.setItem(K,location.hash);door=(m?location.hash:localStorage.getItem(K)||'').slice(1).split('.')}catch{door=m?[m[1],m[2]]:null}
async function get(){
  let r;const stop=new AbortController(),t=setTimeout(()=>stop.abort(),40000);
  try{r=await(await fetch(`https://script.google.com/macros/s/${door[0]}/exec`,{method:'POST',body:JSON.stringify({key:door[1],sig:last?.sig||''}),credentials:'omit',referrerPolicy:'no-referrer',signal:stop.signal})).json()}
  catch{throw{code:navigator.onLine===false?'offline':'web'}}finally{clearTimeout(t)}
  if(r.error)throw{code:r.error==='key'?'key':'web'};if(!r.same)last=r}
const file=f=>({id:f.id,title:f.title,createdTime:f.createdTime,modifiedTime:f.mod,contentSnippet:f.text});
const callTool=async(_,tool,q)=>{
  if(tool==='read_file_content')return{payload:{fileContent:[...last.words,...last.quiz].find(f=>f.id===q.fileId)?.text||''}};
  if(q.orderBy){await get();return{payload:{files:[{id:'',modifiedTime:last.sig}]}}}
  return{payload:{files:(q.query.includes("'words'")?last.words:last.quiz).map(file)}}};
window.claude={use:async()=>door?.length===2?{callTool}:null}}
