// 단어장과 단어 시험이 같이 쓰는 부분. 두 폴더의 core.js는 항상 같은 내용이어야 한다.
const Core=(()=>{
const DRIVE='Google Drive',WORDS='words',QUIZ='quiz',DONE='done';
const GAPS=[3,7,14,30],SIZE=50,MAX_WRONG=25;
const two=n=>String(n).padStart(2,'0');
const day=(d=new Date())=>`${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`;
const plus=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return day(new Date(y,m-1,d+n))};
const key=w=>w.toLowerCase().replace(/[‘’`]/g,"'").replace(/\s+/g,' ').trim();
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const shuffle=(a,r=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// 드라이브가 문서를 글로 돌려줄 때 붙이는 \ 와 굵은 글씨 표시를 없앤다.
const clean=s=>String(s||'').replace(/\*\*/g,'').replace(/\\([^\w\s가-힣])|\\(_)/g,'$1$2').replace(/&nbsp;|\u00a0/g,' ');
const REF=/(20\d\d|\d\d)\s*(?:년|학년도)?[\s.\-\/]*(\d{1,2})\s*(?:월|모)(?:[^0-9|]{0,8}?(\d{1,2})\s*번)?/g;
const refs=s=>[...s.matchAll(REF)].filter(m=>+m[2]>0&&+m[2]<13).map(m=>({ex:(m[1].length<4?'20':'')+m[1]+two(m[2]),q:m[3]?+m[3]:0}));
const ENG=/[A-Za-z]/,KOR=/[가-힣]/;

// 뜻 앞의 [명] [동] 같은 품사 표시를 떼어 따로 둔다. 시험 보기에는 뜻만 나온다.
const POS=/\[\s*(명|동|형|부|전|접|대|감|숙)[가-힣]{0,2}\s*\]/;
function senses(m){const f=m.split(new RegExp(POS.source,'g')),out=[];if(f[0].trim())out.push({p:'',m:f[0]});for(let i=1;i<f.length;i+=2)out.push({p:f[i],m:f[i+1]});
  return out.map(x=>({p:x.p,m:x.m.trim().replace(/^[,;\/]\s*|\s*[,;\/]$/g,'')})).filter(x=>x.m)}
// 추가 줄 아래에 붙는 발음, 예문, 해석, 파생어, 비슷한 말.
const MORE=/^(?:\|\s*)?(?:[-*•·]\s+)?(발음|예문|지은\s*예문|해석|파생어|비슷한\s*말|유의어)\s*[|:：]\s*(.+?)\s*\|?$/,FIELD={발음:'say',예문:'en',해석:'ko',파생어:'fam'};
const items=s=>s.split(/[;；]/).map(x=>x.trim()).filter(Boolean).map(x=>{const p=(x.match(POS)||[])[1]||'',y=x.replace(POS,' ').trim(),i=y.search(/[~(]?[가-힣]/);return i<0?{w:y,p,m:''}:{w:y.slice(0,i).replace(/[\s:=–—-]+$/,''),p,m:y.slice(i)}}).filter(x=>ENG.test(x.w));
function more(raw){const m=raw.trim().match(MORE);if(!m)return null;const own=/^지은/.test(m[1]),f=own?'en':FIELD[m[1]]||'syn',v=m[2].trim();
  return{f,own,v:f==='fam'||f==='syn'?items(v):f==='say'?v.replace(/^[\[\/]\s*|\s*[\]\/]$/g,''):v}}

function line(raw,del){
  let s=raw.trim().replace(/^\|\s*/,'').replace(/^(?:[-*•·]|\d+[.)])\s+/,'');
  const v=s.match(/^\[?(추가|삭제|제거|빼기)\]?\s*[|:：\-–—]?\s*/);
  if(v){del=v[1]!=='추가';s=s.slice(v[0].length)}
  if(!ENG.test(s))return null;
  const ex=refs(s);let w='',m='';
  if(s.includes('|')){const f=s.split('|').map(x=>x.trim()).filter(Boolean);[w='',m='']=f;if(refs(m).length&&!m.replace(REF,'').trim())m=''}
  else{
    s=s.replace(REF,'').replace(/[(\[]\s*[,·\s]*[)\]]/g,'').trim();
    const p=s.match(/^(.+?)(?:\s+[-–—=]\s+|\s*[:：=–—]\s*)(.+)$/)||s.match(/^([^가-힣]+?)\s+([가-힣].*)$/);
    if(p)[,w,m]=p;else w=s}
  if(KOR.test(w)&&ENG.test(m)&&!KOR.test(m))[w,m]=[m,w];
  w=w.trim();m=m.trim();
  if(!ENG.test(w)||KOR.test(w)||w.length>60)return null;
  if(!del&&!KOR.test(m))return null;
  const sn=senses(m);return{del:!!del,w,m:sn.map(x=>x.m).join(', '),sn,ex}}
// 텔레그램 봇은 한 문서에 계속 이어 적는다. '시각 | 2026-12-30 19:00:05' 줄이 나오면 그 아래는 그때 넣은 것으로 친다.
const WHEN=/^\|?\s*시각\s*\|\s*(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)/;
function wordDoc(f){let ops=[];const all=[{t:Date.parse(f.createdTime)||0,ops}],del=/삭제|제거/.test(f.title)&&!/추가/.test(f.title);
  for(const l of clean(f.text).split('\n')){const at=l.trim().match(WHEN);if(at){all.push({t:Date.parse(at[1]+'T'+at[2]+'+09:00')||all[0].t,ops:ops=[]});continue}
    const d=more(l),last=ops.at(-1);
    if(d){if(last&&!last.del){(last.more||={})[d.f]=d.v;if(d.f==='en')last.more.from=d.own?null:last.ex[0]||null}continue}
    const o=line(l,del);if(o)ops.push(o)}
  return all}

function quizDoc(f){
  const t=clean(f.text),d=(t.match(/시험 친 날\s*:\s*(\d{4}-\d\d-\d\d)/)||f.title.match(/(\d{4}-\d\d-\d\d)/)||[])[1];if(!d)return null;
  const pick=n=>((t.match(new RegExp('^'+n+'\\s*:(.*)$','m'))||[])[1]||'').split(';').map(key).filter(x=>x&&x!=='없음');
  return{t:Date.parse(f.createdTime)||0,date:d,ok:pick('맞음'),no:pick('틀림')}}

// 깃허브 단어 시험은 한 문서에 결과를 계속 이어 적는다. '시각 | …' 줄마다 따로 친 시험으로 나눈다.
function quizParts(f){const out=[{...f,text:[]}];
  for(const l of clean(f.text).split('\n')){const at=l.trim().match(WHEN);if(at)out.push({...f,id:f.id+at[1]+at[2],createdTime:at[1]+'T'+at[2]+'+09:00',text:[]});else out.at(-1).text.push(l)}
  return out.length<2?[f]:out.slice(1).map(x=>({...x,text:x.text.join('\n')}))}

// 저장된 문서를 시간 순서대로 다시 따라가며 지금의 단어장을 계산한다.
function build(wordFiles,quizFiles,today=day()){
  const W=new Map(),seen=new Set(),ev=wordFiles.flatMap(wordDoc);
  const quizzes=quizFiles.map(quizDoc).filter(Boolean).sort((a,b)=>a.t-b.t).filter(q=>!seen.has(q.date)&&seen.add(q.date));
  for(const e of[...ev,...quizzes].sort((a,b)=>a.t-b.t)){
    if(e.ops)for(const o of e.ops){
      const k=key(o.w);if(o.del){W.delete(k);continue}
      let w=W.get(k);
      if(!w)W.set(k,w={k,w:o.w,sn:[],more:{},ex:[],at:e.t,n:0,stage:0,rest:'',review:false,asked:'',last:null});
      else if(w.rest)Object.assign(w,{rest:'',n:0,stage:0,review:false,asked:'',last:null});
      for(const x of o.sn){const cut=m=>m.split(/[,;]/).map(v=>v.trim()).filter(Boolean),had=w.sn.flatMap(y=>cut(y.m)),add=cut(x.m).filter(v=>!had.includes(v)),same=w.sn.find(y=>cut(y.m).some(v=>cut(x.m).includes(v)));
        if(same&&!same.p)same.p=x.p;if(!add.length)continue;
        const to=w.sn.find(y=>y.p===x.p);if(to&&x.p)to.m+=', '+add.join(', ');else w.sn.push({p:x.p,m:add.join(', ')})}
      if(o.more){if(o.more.en&&!o.more.ko)delete w.more.ko;Object.assign(w.more,o.more)}
      for(const x of o.ex){const same=w.ex.find(y=>y.ex===x.ex&&(y.q===x.q||!y.q||!x.q));if(!same)w.ex.push(x);else if(!same.q)same.q=x.q}
    }else for(const[list,good]of[[e.ok,true],[e.no,false]])for(const k of list){
      const w=W.get(k);if(!w)continue;
      if(w.rest)Object.assign(w,{rest:'',n:0,review:true});
      w.asked=e.date;w.last=good;
      if(!good){w.n=0;w.stage=0}
      else if(++w.n>=2){w.rest=plus(e.date,GAPS[w.stage]);w.stage=Math.min(w.stage+1,GAPS.length-1);w.n=0;w.review=false}}}
  for(const w of W.values()){w.m=w.sn.map(x=>x.m).join(', ');w.ex.sort((a,b)=>a.ex-b.ex||a.q-b.q);
    if(w.rest&&w.rest<=today)Object.assign(w,{back:w.rest,rest:'',n:0,review:true})}
  return{words:[...W.values()],active:[...W.values()].filter(w=>!w.rest),quizzes}}

// 오늘 낼 단어: 틀린 것(25개까지), 복습, 한 번 맞힌 것, 새 단어, 남은 틀린 것 순서.
function pick(active,today=day(),r=Math.random){
  const bad=[],rev=[],once=[],fresh=[];
  for(const w of active){
    if(w.asked===today)continue;
    if(w.back)rev.push(w);
    else if(!w.asked)fresh.push(w);
    else if(!w.last)bad.push(w);
    else if(w.n&&plus(w.asked,2)<=today)once.push(w)}
  const b=shuffle(bad,r).sort((x,y)=>y.asked<x.asked?-1:y.asked>x.asked?1:0);
  rev.sort((x,y)=>x.back<y.back?-1:1);once.sort((x,y)=>x.asked<y.asked?-1:1);fresh.sort((x,y)=>x.at-y.at);
  return shuffle([...b.slice(0,MAX_WRONG),...rev,...once,...fresh,...b.slice(MAX_WRONG)].slice(0,SIZE),r)}

const SPARE=['버리다','증가하다','결과','영향을 미치다','드문','제안하다','환경','유지하다','명백한','감소하다','노력','설명하다','복잡한','허락하다','경향','비교하다','충분한','거절하다','목적','발견하다','익숙한','막다','태도','포함하다'];
const parts=m=>m.split(/[,;\/]/).map(x=>x.replace(/[~\s().]/g,'')).filter(Boolean);
const kind=m=>/다$/.test(m.trim())?1:/(한|은|는|인|의|된|운|적)$/.test(m.trim())?2:/(게|히|으로|로)$/.test(m.trim())?3:0;
// 보기 4개. 뜻이 겹치는 단어는 빼고, 되도록 같은 품사의 뜻을 섞는다.
function choices(w,all,r=Math.random){
  const used=[w.m],clash=m=>used.some(u=>{const a=parts(u);return parts(m).some(x=>a.includes(x))}),k=kind(w.m);
  const own=shuffle(all.filter(x=>x.k!==w.k).map(x=>x.m),r),near=m=>kind(m)===k,sp=shuffle(SPARE,r);
  for(const m of[...own.filter(near),...sp.filter(near),...own,...sp]){if(used.length>3)break;if(!clash(m))used.push(m)}
  return shuffle(used,r)}

const store={get(k,f){try{return JSON.parse(localStorage.getItem('g2voca:'+k))??f}catch{return f}},set(k,v){try{localStorage.setItem('g2voca:'+k,JSON.stringify(v))}catch{}}};
const call=async(mcp,tool,input)=>{const r=await mcp.callTool(DRIVE,tool,input,{cache:false}),p=r?.payload;if(!p||typeof p!=='object')throw{code:'upstream_error'};return p};
async function folder(mcp,id,extra=''){
  const out=new Map();let pageToken;
  for(let i=0;i<60;i++){
    const p=await call(mcp,'search_files',{query:`parentId = '${id}' and trashed = false${extra}`,pageSize:40,snippetVerbosity:'DETAILED',...(pageToken?{pageToken}:{})}),fs=p.files||[];
    for(const f of fs)if(!f.trashed&&!/folder$/.test(f.mimeType))out.set(f.id,{id:f.id,title:String(f.title||''),createdTime:f.createdTime,mod:f.modifiedTime,text:f.contentSnippet||'',url:f.viewUrl});
    pageToken=p.nextPageToken;if(!fs.length||!pageToken)break}
  // 글이 비었거나 길어서 잘렸을 수 있는 문서만 따로 전부 읽는다.
  const old=store.get('full',{}),keep={};
  for(const f of out.values())if(!f.text||f.text.length>4400||/(\.\.\.|…)\s*$/.test(f.text)){
    const c=f.id+f.mod;f.text=old[c]??String((await call(mcp,'read_file_content',{fileId:f.id})).fileContent||'');if(f.text)keep[c]=f.text}
  if(Object.keys(keep).length)store.set('full',{...old,...keep});
  return[...out.values()]}
async function load(mcp){const[words,quiz]=await Promise.all([folder(mcp,WORDS),folder(mcp,QUIZ)]);return{words,quiz:quiz.flatMap(quizParts)}}
// 바뀐 것이 있는지만 가볍게 본다.
async function mark(mcp){const p=await call(mcp,'search_files',{query:`(parentId = '${WORDS}' or parentId = '${QUIZ}') and trashed = false`,orderBy:'modifiedTime desc',pageSize:20,excludeContentSnippets:true});return(p.files||[]).filter(f=>!f.trashed).map(f=>f.id+f.modifiedTime).join()}
const WHY={none:'텔레그램 봇이 보내 준 단어장 주소로 열어 주세요.',key:'주소의 비밀 열쇠가 맞지 않아요. 텔레그램 봇이 보내 준 주소로 다시 열어 주세요.',offline:'인터넷에 연결되어 있지 않아요.'};
const why=(e,f)=>WHY[e?.code]||f;
const connect=()=>window.claude?.use?Promise.race([window.claude.use('mcp').catch(()=>null),new Promise(r=>setTimeout(r,25000,null))]):Promise.resolve(null);
const exam=id=>`${id.slice(2,4)}년 ${+id.slice(4)}월`;
return{DRIVE,WORDS,QUIZ,DONE,GAPS,SIZE,day,plus,key,esc,shuffle,line,quizDoc,build,pick,choices,store,call,folder,load,mark,why,connect,exam}})();
