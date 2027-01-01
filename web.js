// 깃허브 단어장과 단어 시험용. 구글 쪽 프로그램에서 단어를 받아 와 core.js가 읽는 모양으로 넘기고, 시험 결과를 보낸다.
// 주소 끝의 #뒤에 웹 앱 번호와 비밀 열쇠가 있다. 홈 화면에 추가해도 남도록 주소에서 지우지 않는다.
{const K='g2voca:door',m=location.hash.match(/^#([\w-]{20,})\.([0-9a-f]{64})$/);let door=null,last=null;
try{if(m)localStorage.setItem(K,location.hash);door=(m?location.hash:localStorage.getItem(K)||'').slice(1).split('.')}catch{door=m?[m[1],m[2]]:null}
async function post(q){
  let r;const stop=new AbortController(),t=setTimeout(()=>stop.abort(),40000);
  try{r=await(await fetch(`https://script.google.com/macros/s/${door[0]}/exec`,{method:'POST',body:JSON.stringify({key:door[1],...q}),credentials:'omit',referrerPolicy:'no-referrer',signal:stop.signal})).json()}
  catch{throw{code:navigator.onLine===false?'offline':'web'}}finally{clearTimeout(t)}
  if(r.error)throw{code:r.error==='key'?'key':'web'};return r}
const get=async()=>{const r=await post({sig:last?.sig||''});if(!r.same)last=r;seen=Date.now()};
// 방금 받은 것이 있으면 그대로 쓰고, 없으면 새로 받는다. 단어와 결과를 같이 물어도 한 번만 받는다.
let seen=0,going=null;const ready=()=>last&&Date.now()-seen<5000?null:going||=get().finally(()=>going=null);
const file=f=>({id:f.id,title:f.title,createdTime:f.createdTime,modifiedTime:f.mod,contentSnippet:f.text});
const callTool=async(_,tool,q)=>{
  if(tool==='read_file_content')return{payload:{fileContent:[...last.words,...last.quiz].find(f=>f.id===q.fileId)?.text||''}};
  // 같은 날 결과를 두 번 적지 않는 것은 구글 쪽에서 확인한다.
  if(tool==='create_file'){const r=await post({save:{kind:q.parentId,date:(q.title.match(/\d{4}-\d\d-\d\d/)||[])[0],text:q.textContent}});if(!r.saved)throw{code:'web'};return{payload:{id:'saved'}}}
  if(q.orderBy&&!q.query.includes("'words'"))return{payload:{files:[]}};
  if(q.orderBy){await get();return{payload:{files:[{id:'',modifiedTime:last.sig}]}}}
  await ready();
  return{payload:{files:(q.query.includes("'words'")?last.words:last.quiz).map(file)}}};
window.claude={use:async()=>door?.length===2?{callTool}:null}}
