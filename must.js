/* ================= 今日必做 · Today's must-do (set by a parent) =================
   Shared by both study sites (the same file in each repo; each site uses the parts it has).
   - A parent picks the must-do blocks on the parent page: every day, or for today only (e.g. when going
     out), and whether everything else stays locked until they are done.
   - When the child opens the app, a full-screen card with the blocks pops up. Each block opens its activity
     directly and ticks itself off when done. With the lock on, the card comes back after every activity
     until all blocks are done.
   - Time spent is counted per part of the app (only while the page is visible and in use) and saved in
     book.time, so the parent page can show minutes, progress and accuracy for each day.
   Settings live in book.prefs.must = {on, mode:"every"|"today", date, items:[...], lock}. */
const MUST_ALL={
  words:  {icon:"sparkle",  min:10, t:"New words",          tz:"新单词"},
  dict:   {icon:"headphones",min:10,t:"Dictation",          tz:"听写"},
  phonics:{icon:"wave",     min:15, t:"Phonics lesson",            tz:"自然拼读"},
  read:   {icon:"book",     min:15, t:"Reading",            tz:"阅读"},
  write:  {icon:"pencil",   min:10, t:"Writing: my diary",  tz:"写作"},
  maths:  {icon:"maths",    min:15, t:"Maths: today’s 20",  tz:"每日20题"},
  test:   {icon:"doc",      min:15, t:"Maths test",         tz:"数学小测"},
  formula:{icon:"layers",   min:10, t:"Formula quiz",       tz:"公式练习"},
  paper:  {icon:"puzzle",   min:15, t:"Test paper daily (16)",tz:"每日试卷题"},
  fix:    {icon:"check",    min:10, t:"Fix my mistakes",    tz:"错题重做"},
  facts:  {icon:"star",     min:10,  t:"Number facts (table)",tz:"口诀表口算"},
  calc:   {icon:"maths",    min:10, t:"Division & fractions",tz:"笔算：除法和分数"},
  vocab:  {icon:"book",     min:5,  t:"Word meanings",      tz:"词义练习"},
  science:{icon:"sparkle",  min:15, t:"Science reading",    tz:"科学阅读"},
  words2: {icon:"sparkle",  min:15, t:"Afternoon new words",tz:"下午的新单词"},
  round:  {icon:"maths",    min:10, t:"Rounding practice",  tz:"四舍五入练习"},
  fracs:  {icon:"layers",   min:10, t:"Fractions + − × ÷",  tz:"分数加减乘除"},
  ftest:  {icon:"doc",      min:10, t:"Spelling test words",tz:"听写测验单词"},
  shapes: {icon:"layers",   min:8,  t:"Formulas: 4 steps",  tz:"公式四步：周长面积体积"},
  units:  {icon:"maths",    min:8,  t:"Units: step by step",tz:"单位换算"},
  core:   {icon:"book",     min:10, t:"Core words: 10 a day",tz:"核心单词（每天10个）"},
  add20:  {icon:"star",     min:5,  t:"+ − within 20, no fingers",tz:"20以内加减（不数手指）"},
};
const mustSite=()=>typeof PAPER_TYPES!=="undefined"?["core","words","read","science","write","maths","shapes","test","formula","paper","fix"]:["words","dict","phonics","read","science","write","add20","maths","fracs","shapes","units","facts","calc","test","fix"];
/* the next spelling test (a word list marked as a test, e.g. every Friday), if one is open to practise */
function nextTestList(t=today()){
  const b=B(); if(!b||!b.lists)return null;
  return Object.values(b.lists).filter(l=>l.test&&l.date>=t&&listOpen(l)&&wordsIn(b,l.date).length).sort((a,c)=>a.date<c.date?-1:1)[0]||null;
}
/* Until a parent saves their own choice, a default must-do list is on (no lock) so the child always sees today's tasks */
const MUST_DEFAULT=()=>typeof PAPER_TYPES!=="undefined"?["core","maths","paper","shapes","words","read","write","fix"]:["words","dict","phonics","read","write","add20","maths","fracs","shapes","units","facts","calc"];
const scienceDay=(d=new Date())=>[1,3,5].includes(d.getDay());
const mustCfg=()=>{const c=mustCfg0();if(c.on&&nextTestList()&&!c.items.includes("ftest"))c.items=["ftest",...c.items];
  if(c.on&&typeof planExtra==="function")for(const k of planExtra())if(!c.items.includes(k)&&MUST_ALL[k])c.items=[...c.items,k]; // this week's plan (plan.js)
  if(c.on&&scienceDay()&&!c.items.includes("science")){const i=c.items.indexOf("read");c.items=i<0?[...c.items,"science"]:[...c.items.slice(0,i+1),"science",...c.items.slice(i+1)];}
  return c;}; // a coming spelling test is always first
const mustCfg0=()=>{const m=(B().prefs||{}).must;
  if(!m||typeof m!=="object"||!("on" in m))return {on:true,mode:"every",date:"",items:MUST_DEFAULT(),lock:false,auto:true}; // a reminder, not a lock: the rest of the app stays open
  let items=(m.items||[]).filter(k=>mustSite().includes(k));
  // The list the parent saved is the list. Tasks added to the site later used to be put in "once", but the "once" mark was only
  // stored when the list was edited again, so they came back every day and counted against completion. Now they are in only
  // when the parent ticks them (the default list for a new account still has them all). Work done in them anyway still
  // counts toward accuracy (mustScore: extra blocks, opt:1) and never against completion.
  return {on:!!m.on,mode:m.mode||"every",date:m.date||"",items,lock:m.lock!==false,fl:true,uc:true,a2:true,fr:true,cw:true};};
const MUST_OPT=["core","sci7","shapes","units","add20","fracs"]; // tasks that used to be added on their own: extra when not on the list
/* No Limitation Day (birthdays, Christmas, Chinese New Year…): a parent picks the date on the home screen-time page (crewdeck.app).
   The home cloud says so in its answer (bonus.js keeps it in ws_bonus); on that day there is no must-do at all. */
const mustNoLimit=(t=today())=>{try{const b=JSON.parse(localStorage.getItem("ws_bonus")||"null");return !!(b&&b.d===t&&b.nolimit);}catch(e){return false;}};
const mustActive=(t=today())=>{const m=mustCfg();return m.on&&m.items.length&&(m.mode==="every"||m.date===t)&&!mustNoLimit(t);};

/* ---------- Fix today's mistakes (second chance) ----------
   Every wrong answer in today's must-do maths (daily 20, daily test, test paper, formula quiz) and shapes formulas is
   remembered: book.maths.q[id].wd = the day, .wt = when, .wb = which must-do; shapes: book.maths.log["fl:<day>"].wr[formula].
   The child can review them and try them again. A correction counts (.cx / log.cx) when the answer is right without Help
   at least FIX_GAP (10 minutes) after the mistake: remembering it later is real learning, not copying the answer just shown
   (spaced retrieval practice). Each counted correction adds FIX_W (0.8) of a right answer to today's must-do accuracy
   for screen time (a2), so fixing every mistake always reaches 80%. Bonus minutes still use first-try accuracy (a). */
const FIX_GAP=10*60e3, FIX_W=0.8;
function fixBlockOf(q){if(typeof MS==="undefined"||!MS||MS.tfix)return "";const t=today();
  if(MS.kind==="day"&&MS.date===t){const d=typeof dayOf==="function"?dayOf(t):null;return d&&(d.ch||[]).includes(q&&q.id)?"chal":"maths";}
  if(MS.kind==="test"&&MS.key==="test-"+t)return "test";
  if(MS.ppDay&&MS.ppDay==="pp-"+t)return "paper";
  if(q&&q.gen&&String(q.gen).startsWith("fm-"))return "formula";
  // every other must-do answered in this player can be fixed too (rule 2): Year 7 science, fractions, rounding, calculation
  if(q&&q.sci)return "sci7";
  if(MS.xk==="rd")return "round"; if(MS.xk==="fr")return "fracs";
  if(q&&q.gen){const g=String(q.gen).split("-")[0];if(g==="cc")return "calc";if(g==="fr")return "fracs";if(g==="rd")return "round";}
  return "";}
/* Fixes in the drills and in spelling (number facts, add to 20, units, new words): a fact or word got wrong today is fixed when it is
   answered right again at least FIX_GAP later (the same fact: recalling it is the skill). Saved in maths.log["dfx:"+day][task][id] =
   {wt: time of the last wrong answer, cx: time it was put right, o: the item, to ask it again}; the cloud checks the same record. */
function dfixWrong(b,id,o){const t=today(),M=MB(),D=M.log["dfx:"+t]=M.log["dfx:"+t]||{},X=D[b]=D[b]||{},e=X[id];if(e&&e.cx)return;
  X[id]={wt:Date.now(),o:o||(e&&e.o)||null};}
function dfixRight(b,id){const D=(MB().log["dfx:"+today()]||{})[b],e=D&&D[id];if(!e||e.cx)return false;if(Date.now()-(+e.wt||0)>=FIX_GAP){e.cx=Date.now();return true;}return false;}
const DFIX=["facts","add20","units","words"];
const fixKeyOf=q=>q&&q.gen?"w:"+String(q.id).replace(/^g[a-z]*:/,""):q&&q.id;
function fixTag(q,key,ok,hp,s0){ // called by record() in maths.js after every answer
  {const vk=typeof MS!=="undefined"&&MS&&MS.tfix&&typeof FIXMAP!=="undefined"&&FIXMAP[q.id]; if(vk&&vk!==q.id&&MQ[vk])return fixTag({...MQ[vk],id:vk,gen:undefined},vk,ok,hp,null);} // a similar question corrects the one she got wrong (learn.js)
  const M=MB(),t=today(),now=Date.now(),tk=fixKeyOf(q)||key,o=M.q[tk]; if(!o||/^(p:|f:)/.test(tk))return;
  if(!q.gen&&s0&&s0.wd)for(const f of ["wd","wt","wb","cx"])if(s0[f]!=null&&o[f]==null)o[f]=s0[f]; // record() rebuilt the object
  if(typeof MS!=="undefined"&&MS&&MS.tfix){if(o.wd!==t||o.cx)return;
    if(ok&&!hp&&now-(o.wt||0)>=FIX_GAP){o.cx=now;MS.fixed=(MS.fixed||0)+1;} else if(!ok)o.wt=now; return;}
  if(ok)return; const b=fixBlockOf(q); if(!b)return;
  if(o.wd!==t){o.wd=t;o.wb=b;delete o.cx;} if(!o.cx)o.wt=now;
}
/* mistakes made today before this feature existed: found in today's daily 20, test and paper, and in the shapes history */
function fixBackfill(t=today()){
  const M=MB(); if(!M||!M.q)return;
  const tag=(d,b)=>{if(!d||!d.ans)return;for(const [id,a] of Object.entries(d.ans)){if(!a||a.ok)continue;const q=typeof MQ!=="undefined"?MQ[id]:null;
    const tk=q&&q.gen?fixKeyOf(q):id,o=M.q[tk]; if(!o||o.wd===t||/^(p:|f:)/.test(tk))continue; o.wd=t;o.wb=b;o.wt=0;delete o.cx;}};
  try{if(typeof dayOf==="function"){tag(M.days&&M.days[t]?dayOf(t):null,"maths");{const d=M.days&&M.days[t]?dayOf(t):null;if(d&&d.ch)for(const id of d.ch){const o=M.q[id];if(o&&o.wd===t&&o.wb==="maths"&&!o.cx)o.wb="chal";}}tag(M.days&&M.days["test-"+t]?dayOf("test-"+t):null,"test");tag(M.days&&M.days["pp-"+t]?dayOf("pp-"+t):null,"paper");}}catch(e){}
  try{const L=M.log["fl:"+t]; if(L&&L.items&&typeof flWhat==="function"&&typeof flF==="function"){const H=(M.hist||{})[t]||[];
    for(const it of L.items){const k=it.k; if((L.wr||{})[k]!=null)continue; const w=flWhat(flF(k));
      if(H.some(h=>h&&!h.ok&&h.t==="Formulas"&&!h.s&&String(h.q||"").endsWith(w)))L.wr={...(L.wr||{}),[k]:0};}}}catch(e){}
}
/* today's mistakes by must-do: m = mistakes, x = corrected (counted), ready = ids/keys that can be tried again now, wait = ms until the next one is ready */
function fixToday(t=today()){
  const M=MB(), out={}, now=Date.now(); if(!M||!M.q)return out; fixBackfill(t);
  const add=(b,id,wt,cx)=>{const o=out[b]=out[b]||{m:0,x:0,ready:[],wait:0};o.m++;if(cx){o.x++;return;}const w=(wt||0)+FIX_GAP-now;if(w<=0)o.ready.push(id);else o.wait=o.wait?Math.min(o.wait,w):w;};
  if(typeof registerMistakes==="function")try{registerMistakes();}catch(e){}
  for(const [id,s] of Object.entries(M.q))if(s&&s.wd===t&&s.wb&&(typeof MQ==="undefined"||MQ[id]))add(s.wb,id,s.wt,s.cx);
  const L=M.log["fl:"+t]; if(L&&L.wr)for(const k of Object.keys(L.wr))add("shapes",k,L.wr[k],(L.cx||{})[k]);
  const D=M.log["dfx:"+t]; if(D)for(const b of Object.keys(D))for(const [id,e] of Object.entries(D[b]||{}))if(e)add(b,id,e.wt,e.cx);
  return out;
}
function fixOpen(b){
  const f=fixToday()[b]; if(!f||!f.ready.length){toast(f&&f.wait?`Try again in ${Math.ceil(f.wait/60e3)} min, so it comes from memory. ${Math.ceil(f.wait/60e3)} 分钟后再试。`:"Nothing to fix here.");return;}
  if(b==="shapes")return openFormulasFix(f.ready);
  if(DFIX.includes(b)){const D=(MB().log["dfx:"+today()]||{})[b]||{},objs=f.ready.map(id=>D[id]&&D[id].o).filter(Boolean);
    if(b==="facts"&&typeof openDrillFix==="function"&&objs.length)return openDrillFix(objs);
    if(b==="add20"&&typeof openAdd20Fix==="function"&&objs.length)return openAdd20Fix(objs);
    if(b==="units"&&typeof openUnitsFix==="function"&&objs.length)return openUnitsFix(objs);
    if(b==="words"&&typeof startSession==="function")return startSession("full",f.ready.filter(id=>B().words[id]),{listDate:today(),fixWords:true});
    return toast("Nothing to fix here.");}
  if(typeof FIXMAP!=="undefined")for(const k of Object.keys(FIXMAP))delete FIXMAP[k];
  const ids=f.ready.slice(0,15).map(id=>typeof fixVariant==="function"?fixVariant(id):id); // a similar question (same type, new numbers), after the worked example of the one she got wrong
  openMaths({kind:"topic",topic:"今天的错题 · Fix today’s mistakes",ids,tfix:true,fixed:0});
}
document.addEventListener("click",e=>{const x=e.target.closest&&e.target.closest("[data-fixb]");if(!x)return;e.preventDefault();fixOpen(x.dataset.fixb);});

/* Today's must-do score for screen time and bonus minutes (home screen-time system, crewdeck.app, which checks it):
   c  = completion 0-100: the average progress of every must-do block (skipped or unanswered = 0, half done = half).
        Only "fix my mistakes" with no mistakes and "spelling test words" with no test coming are left out (nothing set).
   a  = first-try accuracy 0-100: right ÷ answered over today's must-do blocks only (optional work does not count); null = no answers.
   a2 = accuracy after corrections: (right + 0.8 × corrected mistakes) ÷ answered. Screen time uses a2, bonus uses a.
   blocks = each block {k, p, done, r, n, x} (or {k, skip}), so the cloud and the parent can check every number.
   none = 1 when no must-do is set for today. Saved in book.prog on every save. */
const mustNothing=(k,t,s)=>(k==="fix"&&s.done&&!((mLog("fx:"+t)||{}).n))||(k==="ftest"&&!nextTestList(t));
const FIX_BLOCKS=["maths","test","paper","formula","shapes","chal","sci7","fracs","round","calc","facts","add20","units","words"];
function mustScore(t=today()){
  const b=B(); if(!b)return null;
  const m=mustCfg(); if(!m.on||!m.items.length||!(m.mode==="every"||m.date===t))return {c:0,a:null,a2:null,r:0,n:0,x:0,k:0,done:0,none:1,blocks:[]};
  let fx={}; try{fx=fixToday(t);}catch(e){}
  const blocks=[]; let sp=0,k=0,r=0,n=0,dn=0,X=0,rr=0;
  const dd=m.items.includes("maths")&&typeof dayOf==="function"?dayOf(t):null; // the daily 20's challenge questions: an advanced item of their own (screen-time rule 2)
  for(const key of [...m.items,...(dd&&(dd.ch||[]).length&&!m.items.includes("chal")?["chal"]:[])]){
    let s; try{s=mustStatus(key,t);}catch(e){s={done:false,p:0,acc:null};}
    if(mustNothing(key,t,s)){blocks.push({k:key,skip:key==="fix"?"nomistakes":"notest"});continue;}
    const p=s.done?1:Math.max(0,Math.min(1,+s.p||0)), bn=s.acc&&+s.acc.n>0?+s.acc.n:0, br=bn?Math.max(0,Math.min(+s.acc.r||0,bn)):0;
    const x=bn&&FIX_BLOCKS.includes(key)&&fx[key]?Math.min(fx[key].x,bn-br):0;
    k++; sp+=p; r+=br; n+=bn; X+=x; rr+=br+FIX_W*x; if(s.done)dn++;
    blocks.push({k:key,p:Math.round(p*1000)/1000,done:s.done?1:0,r:br,n:bn,...(x?{x}:{})});
  }
  for(const key of MUST_OPT.filter(k=>mustSite().includes(k)&&!m.items.includes(k))){ // extra work, not on the list
    let s; try{s=mustStatus(key,t);}catch(e){continue;}
    const bn=s&&s.acc&&+s.acc.n>0?+s.acc.n:0; if(!bn)continue; const br=Math.max(0,Math.min(+s.acc.r||0,bn));
    const x=FIX_BLOCKS.includes(key)&&fx[key]?Math.min(fx[key].x,bn-br):0;
    r+=br; n+=bn; X+=x; rr+=br+FIX_W*x;
    blocks.push({k:key,opt:1,p:Math.round((s.done?1:Math.max(0,Math.min(1,+s.p||0)))*1000)/1000,done:s.done?1:0,r:br,n:bn,...(x?{x}:{})});
  }
  return {c:k?Math.round(sp/k*100):0,a:n?Math.round(r/n*100):null,a2:n?Math.round(rr/n*100):null,r,n,x:X,k,done:dn,none:0,blocks};
}
const mustProgress=(t=today())=>{const s=mustScore(t);return s?s.c:null;};

/* ---------- how each block is going (only reads saved data, so the parent page can use it too) ---------- */
const mLog=k=>((B().maths||{}).log||{})[k]||null;
/* ---- Mastery, not amount ----
   A question task is finished when the child has shown she understands it, not only when every question is done:
   after at least MUST_MASTER[k] answers with 90% or more right, the rest of the set is not needed (early mastery). Below 90%
   she keeps going, so practice goes where it is needed. Finishing the whole set also counts, as before.
   Reading is finished by reading a text and answering its questions (or 10 minutes), not by the clock alone. With
   Science reading also on the list, the first science article counts there and the next text counts for Reading.
   The screen-time system reads these same results (mustScore → book.prog), so the page and the controller agree. */
const MUST_MASTER={maths:10,paper:8,test:8,sci7:8,formula:6,round:6,fracs:6,calc:6,facts:30,add20:20,units:6};
function mustStatus(k,t=today()){
  const s=mustStatus0(k,t); if(!s)return s;
  const need=MUST_MASTER[k];
  if(need&&!s.done){const n=s.acc?+s.acc.n||0:0,r=s.acc?+s.acc.r||0:0;
    if(n>=need&&r/n>=0.9)return Object.assign({},s,{done:true,p:1,mastered:true,sub:`${s.sub} · mastered ✓ 掌握了`});
    return Object.assign({},s,{hint:`Answer ${need} or more with 90% right and you can stop early · 答${need}题以上、对90%就可以提前完成`});}
  if(k==="read"&&!s.done){const b=B(); if(b&&b.reading){
    const fin=Object.values(b.reading.done||{}).filter(x=>x&&x.date===t), sci=mustCfg().items.includes("science")?1:0,
      story=fin.filter(x=>x.kind!=="Science"), scis=fin.filter(x=>x.kind==="Science"); // a science article counts for Science reading first
    if(story.length||scis.length>sci){const f=story[story.length-1]||scis[scis.length-1];return Object.assign({},s,{done:true,p:1,sub:`Read “${f.title||"a text"}” and answered its questions · ${f.score}/${f.n}`});}
    return Object.assign({},s,{hint:"Read one text and answer its questions · 读一篇，答完题就完成"});}}
  return s;
}
function mustStatus0(k,t=today()){
  const b=B(), acc=(r,n)=>n?{r,n}:null;
  if(k==="words"){
    const d=(b.eng||{}).daily&&b.eng.daily[t];
    if(d){const set=new Set(d.words.map(norm)),ws=Object.values(b.words).filter(w=>w.list===t&&(set.has(norm(w.w))||w.custom)),l=ws.filter(w=>w.stage>0).length;
      return {done:ws.length>0&&l===ws.length,p:ws.length?l/ws.length:0,sub:`${l} of ${ws.length} learned`,acc:acc((b.log[t]||{}).right||0,(b.log[t]||{}).done||0)};}
    const lg=b.log[t]||{};return {done:(lg.done||0)>=10,p:Math.min(1,(lg.done||0)/10),sub:`${lg.done||0} of 10 words practised`,acc:acc(lg.right||0,lg.done||0)};
  }
  if(k==="dict"){
    const ws=typeof dictSet==="function"&&b===B()?dictSet(t):Object.values(b.words).filter(w=>w.stage>0&&(w.due<=t||w.learnedOn===t||w.dict===t)&&listOpen(b.lists[w.list]||{date:t})).slice(0,10);
    const left=ws.filter(w=>w.dict!==t).length;
    return {done:ws.length>0&&left===0,p:ws.length?(ws.length-left)/ws.length:0,sub:ws.length?(left?`${left} word${left>1?"s":""} to spell`:"All spelled"):"Learn new words first",acc:null};
  }
  if(k==="phonics"){const r=((b.eng||{}).phon||{})["c:today"], step=r&&r.date===t?r.step:0, placed=!!((b.eng||{}).phon||{})["c:placed"];
    return {done:step>=5,p:Math.min(1,step/5),sub:!placed?"Start with the placement check":step>=5?"Today’s lesson done":`Lesson step ${step+1} of 5`,acc:null};}
  if(k==="read"){
    const secs=((b.reading.log[t]||{}).secs)||0, fin=Object.values(b.reading.done).filter(x=>x.date===t);
    return {done:secs>=600,p:Math.min(1,secs/600),sub:`${Math.floor(secs/60)} of 10 minutes${fin.length?` · ${fin.length} story finished`:""}`,acc:acc(fin.reduce((s,x)=>s+x.score,0),fin.reduce((s,x)=>s+x.n,0))};
  }
  if(k==="write"){const d=((b.eng||{}).diary||{})[t]||{},n=(String(d.text||"").match(/[A-Za-z’']+/g)||[]).length,goal=typeof DIARY_TARGET==="function"&&b===B()?DIARY_TARGET():Math.max(30,+((b.prefs||{}).diaryWords)||60);
    return {done:!!d.done,p:d.done?1:Math.min(.95,n/goal),sub:d.done?`Finished · ${n} words`:n?`Draft 草稿: ${n} of ${goal} words`:`${n} of ${goal} words`,acc:d.score!=null?{r:d.score,n:8}:null};}
  if(k==="maths"||k==="chal"){ // daily 20: core questions, and up to 4 challenge questions (advanced, learn.js chPick) counted on their own; right = right first time
    const d=typeof dayOf==="function"?dayOf(t):null, ch=new Set((d&&d.ch)||[]), ids=d?d.ids.filter(id=>(k==="chal")===ch.has(id)):[], a=ids.map(id=>(d.ans||{})[id]).filter(Boolean), n=d?ids.length:(k==="chal"?0:20), r1=a.filter(x=>x.ok&&(x.tries||1)<=1).length;
    if(k==="chal")return {done:n>0&&a.length>=n,p:n?a.length/n:0,sub:`${a.length} of ${n} challenge questions`,acc:acc(r1,a.length)};
    const ca=d?[...ch].filter(id=>(d.ans||{})[id]).length:0;
    return {done:!!d&&a.length>=n,p:a.length/n,sub:`${a.length} of ${n} answered${ch.size?` · ⭐ challenge ${ca} of ${ch.size}`:""}`,acc:acc(r1,a.length)};}
  if(k==="test"){const d=typeof cuGet==="function"?cuGet(t):null,a=d?Object.values(d.ans||{}):[];const n=d?d.ids.length:15;
    return {done:!!d&&a.length>=n,p:a.length/n,sub:d&&a.length>=n?`Score ${a.filter(x=>x.ok).length}/${n}`:`${a.length} of ${n} answered`,acc:acc(a.filter(x=>x.ok).length,a.length)};}
  if(k==="paper"&&typeof ppKey==="function"){const d=typeof dayOf==="function"?dayOf(ppKey(t)):null,a=d?Object.values(d.ans||{}):[],n=d?d.ids.length:16;
    return {done:!!d&&a.length>=n,p:Math.min(1,a.length/n),sub:`${a.length} of ${n} questions${a.length?` · ${a.filter(x=>x.ok).length} right`:""}`,acc:acc(a.filter(x=>x.ok&&(x.tries||1)<=1).length,a.length)};}
  if(k==="formula"||k==="paper"){const g=mLog((k==="formula"?"fm:":"pp:")+t)||{n:0,r:0};return {done:g.n>=10,p:Math.min(1,g.n/10),sub:`${Math.min(10,g.n)} of 10 questions`,acc:acc(g.r,g.n)};}
  if(k==="vocab"){const d=((b.eng||{}).plog||{})[t]||{};return {done:(d.vn||0)>=10,p:Math.min(1,(d.vn||0)/10),sub:`${Math.min(10,d.vn||0)} of 10 · what words mean`,acc:acc(d.vr||0,d.vn||0)};}
  if(k==="science"){const s=Object.values((b.reading||{}).done||{}).filter(x=>x.date===t&&x.kind==="Science");return {done:s.length>0,p:s.length?1:0,sub:s.length?`${s[0].title||"Article"} · ${s[0].score}/${s[0].n}`:"One science article and its questions",acc:s.length?acc(s[0].score,s[0].n):null};}
  if(k==="words2"){const d=((b.eng||{}).daily||{})[t]||{}, set=new Set([...(d.pm||[]),...(d.pm2||[])].map(norm)), ws=Object.values(b.words).filter(w=>w.list===t&&set.has(norm(w.w))), l=ws.filter(w=>w.stage>0).length;
    return {done:ws.length>0&&l===ws.length,p:ws.length?l/ws.length:0,sub:ws.length?`${l} of ${ws.length} learned`:"10 more new words: 5 easy, 5 a bit harder",acc:null};}
  if(k==="round"){const g=mLog("rd:"+t)||{n:0,r:0};return {done:g.n>=10,p:Math.min(1,g.n/10),sub:`${Math.min(10,g.n)} of 10 questions`,acc:acc(g.r,g.n)};}
  if(k==="fracs"){const g=mLog("fr:"+t)||{n:0,r:0};return {done:g.n>=12,p:Math.min(1,g.n/12),sub:`${Math.min(12,g.n)} of 12 · 3 kinds, an example first`,acc:acc(g.r,g.n)};}
  if(k==="facts"){const g=mLog("nf:"+t)||{n:0,r:0};return {done:g.n>=60,p:Math.min(1,g.n/60),sub:`${Math.min(60,g.n)} of 60 facts · level ${g.lv||(typeof nfLevel==="function"?nfLevel():1)}`,acc:acc(g.r,g.n)};}
  if(k==="calc"){const g=mLog("cc:"+t)||{n:0,r:0},d=(g.done||[]).length;return {done:d>=12,p:Math.min(1,d/12),sub:`${d} of 12 · 6 divisions, 6 fractions`,acc:acc(g.r,g.n)};}
  if(k==="ftest"){const l=nextTestList(t);if(!l)return {done:true,p:1,sub:"No spelling test coming up",acc:null};
    const p=listPlan(b,l.date,t),n=p.all.length,left=p.fresh.length+p.review.length;
    return {done:left===0,p:n?(n-Math.min(n,left))/n:1,sub:left?`${left} of ${n} words to practise · test ${shortDate(l.date)}`:`All ${n} practised today · test ${shortDate(l.date)}`,acc:null};}
  if(k==="shapes")return typeof flStatus==="function"?flStatus(t):{done:false,p:0,sub:"",acc:null};
  if(k==="units")return typeof ucStatus==="function"?ucStatus(t):{done:false,p:0,sub:"",acc:null};
  if(k==="add20")return typeof a20Status==="function"?a20Status(t):{done:false,p:0,sub:"",acc:null};
  if(k==="core")return typeof cwStatus==="function"?cwStatus(t):{done:false,p:0,sub:"",acc:null};
  if(k==="fix"){const g=mLog("fx:"+t)||{n:0,r:0},left=t===today()?mustFixLeft():(g.left||0),start=Math.max(left,(g.start||0));
    return {done:left===0,p:start?1-left/start:1,sub:left?`${left} mistake${left>1?"s":""} to fix`:(g.n?`All fixed · ${g.r} put right`:"No mistakes to fix"),acc:acc(g.r,g.n)};}
  return {done:false,p:0,sub:"",acc:null};
}
/* mistakes still waiting: the latest answer was wrong (generated types p:/f: are only summaries) */
function mustFixLeft(){if(typeof mistakeIds==="function")return mistakeIds().length;const q=((B().maths||{}).q)||{};return Object.entries(q).filter(([id,s])=>s&&s.ok===false&&!/^(p:|f:)/.test(id)&&(typeof MQ==="undefined"||MQ[id]||(id.startsWith("w:")&&s.q))).length;}
const swNext=()=>{try{const l=nextTestList();return !!(l&&l.school);}catch(e){return false;}};
const mustTz=k=>k==="write"&&typeof PAPER_TYPES!=="undefined"?"写作：日记、科学、故事都可以":k==="words"&&typeof PAPER_TYPES!=="undefined"?"单词练习":k==="ftest"&&swNext()?"每周必备单词":MUST_ALL[k].tz;
const mustTitle=k=>k==="write"&&typeof PAPER_TYPES!=="undefined"?"Writing: 100+ words, any topic":k==="words"&&typeof PAPER_TYPES!=="undefined"?"Spelling practice":k==="ftest"&&swNext()?"School words of the week":MUST_ALL[k].t;
/* time: seconds per part of the app on a day */
const mustSecs=(t,k)=>((B().time||{})[t]||{})[k]||0;
const fmtMin=s=>s<60?(s?"<1 min":"0 min"):Math.round(s/60)+" min";

/* ---------- the pop-up on the child's page ---------- */
function mustLaunch(k){
  if(k==="chal")k="maths"; // challenge questions are in the daily 20
  const t=today(); mustHide();
  if((k==="words"||k==="dict")&&typeof ensureDailyWords==="function")ensureDailyWords(); // today's new words exist before they are practised
  if(k==="words"){
    if(typeof dailyWordObjs==="function"&&B().eng&&B().eng.daily[t]){const ws=dailyWordObjs(t),f=ws.filter(w=>w.stage===0);
      if(f.length)return startSession("learn",f.map(w=>w.id),{listDate:t}); if(ws.length)return startSession("full",ws.map(w=>w.id),{listDate:t});}
    const d=typeof curDate==="function"&&curDate(); if(!d){toast("No word list yet: ask a parent to add words.");return mustGate(true);}
    const p=listPlan(B(),d); if(p.fresh.length)return startSession("learn",p.fresh.slice(0,6).map(w=>w.id),{listDate:d});
    if(p.review.length)return startSession("review",p.review.slice(0,10).map(w=>w.id),{listDate:d});
    return startSession("dict",p.all.map(w=>w.id),{listDate:d});
  }
  if(k==="dict"){const ws=dictLeft(t).length?dictLeft(t):dictSet(t);if(ws.length)return startSession("ddict",ws.map(w=>w.id),{listDate:t});toast("Learn today’s new words first.");return mustGate(true);}
  if(k==="phonics"){openEnglish("phonics");return phToday();}
  if(k==="read")return openReader(todaysReading().id);
  if(k==="write")return openDiary();
  if(k==="maths"){const d=dailySet(t);return openMaths({kind:"day",date:t,ids:d.ids});}
  if(k==="test")return openCheckup();
  if(k==="formula")return openMaths({kind:"topic",topic:"Formula quiz",ids:fmSet()});
  if(k==="paper")return typeof openPaperDaily==="function"?openPaperDaily():openMaths({kind:"topic",topic:"Test paper: mixed",ids:paperSet("mix")});
  if(k==="facts")return openDrill();
  if(k==="vocab")return openVocab();
  if(k==="science"){const R=B().reading.done,sc=READINGS.filter(r=>r.kind==="Science"),next=sc.find(r=>!R[r.id])||sc.slice().sort((a,b)=>((R[a.id]||{}).u||0)-((R[b.id]||{}).u||0))[0];if(next)return openReader(next.id);return;}
  if(k==="words2"){ensurePmWords("pm");const ws=[...pmWordObjs("pm"),...pmWordObjs("pm2")],f=ws.filter(w=>w.stage===0);
    if(f.length)return startSession("learn",f.map(w=>w.id),{listDate:t});if(ws.length)return startSession("full",ws.map(w=>w.id),{listDate:t});return;}
  if(k==="round")return openMaths({kind:"topic",topic:"Rounding · 四舍五入",ids:topicSet("Rounding"),xk:"rd"});
  if(k==="fracs")return openMaths({kind:"topic",topic:"Fractions + − × ÷ · 分数",ids:frSet(),xk:"fr"});
  if(k==="calc")return openCalc();
  if(k==="ftest"){const l=nextTestList();if(!l){toast("No spelling test coming up.");return mustGate(true);}
    const p=listPlan(B(),l.date);if(p.fresh.length)return startSession("learn",p.fresh.slice(0,6).map(w=>w.id),{listDate:l.date});
    if(p.review.length)return startSession("review",p.review.slice(0,10).map(w=>w.id),{listDate:l.date});return startSession("dict",p.all.map(w=>w.id),{listDate:l.date});}
  if(k==="shapes")return openFormulas();
  if(k==="units")return openUnits();
  if(k==="add20")return openAdd20();
  if(k==="core")return cwLaunch();
  if(k==="fix"){if(!mustFixLeft()){toast("No mistakes to fix. Brilliant!");return mustGate(true);}return openMistakes();}
}
function mustHide(){const e=document.getElementById("must");if(e)e.hidden=true;}
function mustGate(force){
  const el=document.getElementById("must"); if(!el)return;
  if(!Store.book||!mustActive()||window.__busy){el.hidden=true;return;}
  if(!force&&!mustCfg().lock&&typeof tab!=="undefined"&&tab==="today"){el.hidden=true;return;} // the list is on the page itself
  const m=mustCfg(), t=today(), st=m.items.map(k=>({k,...mustStatus(k,t)})), done=st.filter(x=>x.done).length, all=done===st.length;
  let later=false,cele=false; try{later=sessionStorage.getItem("must-later")===t;cele=localStorage.getItem("must-cele")===t;}catch(e){}
  if(all&&cele&&!force){el.hidden=true;return;}
  if(!all&&!m.lock&&later&&!force){el.hidden=true;return;}
  const mins=st.filter(x=>!x.done).reduce((s,x)=>s+MUST_ALL[x.k].min,0);
  el.innerHTML=`<div class="must-card">
    <div class="must-head"><div><div class="eyebrow">${esc(niceDate(t))}</div><h2>今日必做 · Today’s must-do</h2>
      <div class="muted">${all?"Everything is done. Well done! 全部完成，太棒了！":`Set by Mum or Dad. ${m.lock?"Finish these to unlock everything else.":"Please do these today."} About ${mins} minutes left.`}</div></div>
      <div class="ring lg" style="--p:${done/st.length*100}"><span>${done}/${st.length}</span></div></div>
    ${typeof planGoalsHtml==="function"?planGoalsHtml():""}
    <div class="must-grid">${st.map((x,i)=>`<button class="must-tile ${x.done?"done":""}" data-must="${x.k}">
      <span class="must-n">${x.done?ic("check"):i+1}</span><span class="must-ic">${ic(MUST_ALL[x.k].icon)}</span>
      <b>${esc(mustTitle(x.k))}</b><span class="tz">${mustTz(x.k)}</span><span class="muted small">${esc(x.sub)}</span>
      <span class="must-bar"><i style="width:${Math.round(x.p*100)}%"></i></span><span class="muted tiny">${x.done?"Done":`About ${MUST_ALL[x.k].min} min`}</span></button>`).join("")}</div>
    ${all&&typeof bonusDone==="function"?bonusDone():""}
    ${all?`<button class="btn primary big" id="mustOk">${ic("check")}Great! Open the app</button>`:m.lock?`<p class="muted small" style="margin:0;text-align:center">${ic("lock")} The rest of the app opens when all ${st.length} are done.</p>`:`<button class="btn big" id="mustLater">Later</button>`}
  </div>`;
  el.hidden=false;
  if(all&&!cele){try{localStorage.setItem("must-cele",t);}catch(e){} if(typeof beep==="function")beep(true,true);}
  el.querySelectorAll("[data-must]").forEach(b=>b.onclick=()=>{const s=mustStatus(b.dataset.must);mustLaunch(b.dataset.must);if(s.done&&typeof toast==="function")toast("Already done. Extra practice is great!");});
  const ok=el.querySelector("#mustOk"); if(ok)ok.onclick=()=>{el.hidden=true;};
  const lt=el.querySelector("#mustLater"); if(lt)lt.onclick=()=>{try{sessionStorage.setItem("must-later",t);}catch(e){}el.hidden=true;};
}
/* after every render of the page: banner button, then the pop-up if it is needed */
let MUST_DW="";
function mustAfterRender(){
  if(Store.book&&MUST_DW!==today()){MUST_DW=today();try{if(typeof ensureDailyWords==="function")ensureDailyWords();else if(typeof cwDaily==="function")cwDaily();if(typeof cwSavePlan==="function")cwSavePlan();}catch(e){}} // the day's new words are made when the app opensdocument.querySelectorAll("#view [data-mustopen]").forEach(b=>b.onclick=()=>mustGate(true));
  document.querySelectorAll("#view [data-testmock]").forEach(b=>b.onclick=()=>{const ws=wordsIn(B(),b.dataset.testmock);if(ws.length)startSession("mock",ws.map(w=>w.id),{listDate:b.dataset.testmock});});
  document.querySelectorAll("#view [data-testmean]").forEach(b=>b.onclick=()=>openVocab(wordsIn(B(),b.dataset.testmean).map(w=>w.id)));
  document.querySelectorAll("#view [data-pmmore]").forEach(b=>b.onclick=()=>{ensurePmWords("pm2");const f=pmWordObjs("pm2").filter(w=>w.stage===0);if(f.length)startSession("learn",f.map(w=>w.id),{listDate:today()});});
  document.querySelectorAll("#view [data-mustgo]").forEach(b=>b.onclick=()=>{const s=mustStatus(b.dataset.mustgo);mustLaunch(b.dataset.mustgo);if(s.done&&typeof toast==="function")toast("Already done. Extra practice is great!");});
  mustGate();}
/* the Today page: a big 今日必做 card at the top, one row per task with a Start button */
function testBanner(){
  const l=Store.book&&nextTestList(); if(!l)return "";
  const b=B(), t=today(), ws=wordsIn(b,l.date), n=ws.length, learned=ws.filter(w=>w.stage>0).length, strong=ws.filter(w=>w.stage>=3).length;
  const days=dayDiff(t,l.date), st=mustStatus("ftest");
  const when=days===0?"TODAY 今天":days===1?"TOMORROW 明天":`in ${days} days · 还有 ${days} 天`;
  return `<section class="card test-top">
    <div class="tt-date"><span>${esc(WEEK[pdate(l.date).getDay()].toUpperCase())}</span><b>${pdate(l.date).getDate()}</b><span>${esc(pdate(l.date).toLocaleDateString("en-GB",{month:"short"}))}</span></div>
    <div class="tt-main"><div class="eyebrow">${l.school?"每周必备单词 · School words":"听写测验 · Spelling test"} ${esc(when)}</div>
      <h2>${esc(l.school?"School words of the week":(l.title||"Spelling test"))} · ${n} words</h2>
      <div class="muted small">${learned} of ${n} learned · ${strong} strong · ${st.done?"practised today ✓":esc(st.sub)}</div>
      <span class="must-bar"><i style="width:${n?Math.round(strong/n*100):0}%"></i></span></div>
    <div class="tt-btns"><button class="btn primary big" data-mustgo="ftest">${st.done?"Practise again":"Practise now 开始练习"}</button>
      <button class="btn" data-testmock="${l.date}">Practice test 模拟听写</button>${l.school&&typeof openVocab==="function"?`<button class="btn" data-testmean="${l.date}">Meanings 词义</button>`:""}</div>
    ${testWordList(ws)}
  </section>`;
}
/* every word of the test list, always on show: number, sound, word, meaning (Chinese and English), example, progress */
function testWordList(ws){
  if(!ws.length)return "";
  const st=w=>w.stage>=3?["ok","Strong 很牢"]:w.stage>0?["mid","Learned 学过"]:["new","New 新词"];
  return `<div class="tt-list no-zh"><div class="tt-list-h"><b>All ${ws.length} words · 全部单词</b><span class="muted tiny">Tap ${ic("speaker")} to listen · 点喇叭听读音</span></div>
    <ol>${ws.map((w,i)=>{const [c,t]=st(w);return `<li class="tt-w ${c}"><span class="tt-n">${i+1}</span><button class="icon-btn sm" data-say="${esc(w.w)}" aria-label="Play ${esc(w.w)}">${ic("speaker")}</button>
      <div class="tt-wm"><b class="tt-word">${esc(w.w)}</b>${w.zh?` <span class="tt-zh">${esc(w.zh)}</span>`:""}${w.def?`<div class="small muted">${esc(w.def)}</div>`:""}${w.ex?`<div class="small tt-ex">${esc(w.ex)}</div>`:""}</div>
      <span class="tt-st">${t}${w.seen?`<small>${w.right||0}/${w.seen} right</small>`:""}</span>
      <button class="wprac" data-practise="${w.id}" aria-label="Practise ${esc(w.w)}">Practise</button></li>`;}).join("")}</ol></div>`;
}
/* 下午必做: Friday from 12:00 and Saturday and Sunday from 12:00, a short second list on the Year 5 site
   (a parent can turn it off: prefs.pmOff). */
const MUST_PM=["words2","round","fracs"];
function pmTime(d=new Date()){const day=d.getDay();return typeof PAPER_TYPES==="undefined"&&!((B()||{}).prefs||{}).pmOff&&(day===5||day===6||day===0)&&d.getHours()>=12;}
function mustPmBanner(){
  if(!Store.book||!pmTime())return "";
  const st=MUST_PM.map(k=>({k,...mustStatus(k)})), done=st.filter(x=>x.done).length, all=done===st.length, nextK=(st.find(x=>!x.done)||{}).k;
  const d=((B().eng||{}).daily||{})[today()]||{};
  return `<section class="card must-today pm ${all?"all":""}">
    <div class="mt-head"><div class="mt-title"><span class="mt-star">${ic("star")}</span><div><h2>下午选做 · Afternoon extras (optional)</h2>
      <div class="muted">${all?"All done. Brilliant afternoon! 下午的也完成了，太棒了！":`${st.length-done} left · about ${st.filter(x=>!x.done).reduce((s,x)=>s+MUST_ALL[x.k].min,0)} minutes · 还剩 ${st.length-done} 项`}</div></div></div>
      <div class="ring lg" style="--p:${done/st.length*100}"><span>${done}/${st.length}</span></div></div>
    <div class="mt-list">${st.map((x,i)=>`<button class="mt-row ${x.done?"done":""} ${x.k===nextK?"next":""}" data-mustgo="${x.k}">
      <span class="mt-n">${x.done?ic("check"):i+1}</span><span class="must-ic">${ic(MUST_ALL[x.k].icon)}</span>
      <span class="mt-txt"><b>${esc(mustTitle(x.k))} <span class="tz">${mustTz(x.k)}</span></b><span class="muted small">${esc(x.sub)}</span><span class="must-bar"><i style="width:${Math.round(x.p*100)}%"></i></span></span>
      <span class="mt-go">${x.done?"Done ✓":x.k===nextK?"Start 开始":"Go"}</span></button>`).join("")}</div>
    ${all&&!d.pm2?`<button class="btn" data-pmmore>${ic("plus")}10 more words? 再学10个单词？</button>`:""}
  </section>`;
}
function mustBanner(){
  if(!Store.book||!mustActive())return "";
  return mustBanner0();
}
/* Optional things that used to sit in the must-do area: the spelling-test card and the weekend afternoon extras
   (never counted by the screen-time system, so they are not called must-do any more). Shown in the Optional section. */
function mustExtras(){return Store.book?testBanner()+mustPmBanner():"";}
function mustAllDone(){if(!Store.book||!mustActive())return true;const sc=mustScore();return !!sc&&(sc.none||sc.blocks.filter(x=>!x.skip&&!x.opt&&x.k!=="chal").every(x=>x.done));}
/* Today's must-do: one card, built from mustScore(), the same numbers the screen-time system gets (book.prog). Every
   required task is a row with one button. To do and started ones come first, finished ones go to the bottom with a tick.
   Blocks with nothing to do today (no mistakes to fix, no test coming) are listed as not needed and are not counted. */
function mustBanner0(){
  const sc=mustScore()||{blocks:[]}, rows=[], skip=[];
  for(const x of sc.blocks){if(x.opt||x.k==="chal")continue; if(x.skip){skip.push(x);continue;} let st={}; try{st=mustStatus(x.k);}catch(e){}
    rows.push(Object.assign({},st,{k:x.k,done:!!x.done,p:x.p}));}
  const done=rows.filter(x=>x.done).length, all=rows.length>0&&done===rows.length, todo=rows.filter(x=>!x.done), next=todo.find(x=>x.p>0)||todo[0];
  const L=typeof learnNow==="function"?(()=>{try{return learnNow();}catch(e){return null;}})():null;
  const order=[...todo,...rows.filter(x=>x.done)];
  const row=(x,i)=>{const state=x.done?"done":x.p>0?"doing":"todo";
    return `<button class="mt-row ${state} ${next&&x.k===next.k?"next":""}" data-mustgo="${x.k}">
      <span class="mt-n">${x.done?ic("check"):i+1}</span><span class="must-ic">${ic(MUST_ALL[x.k].icon)}</span>
      <span class="mt-txt"><b>${esc(mustTitle(x.k))} <span class="tz">${mustTz(x.k)}</span></b>
        <span class="mt-state ${state}">${x.done?(x.mastered?"Mastered ✓ 掌握了":"Done ✓ 完成"):x.p>0?"Started · 进行中":"To do · 还没做"}</span>
        <span class="muted small">${esc(x.sub||"")}</span>${!x.done&&x.hint?`<span class="mt-hint">${esc(x.hint)}</span>`:""}
        <span class="must-bar"><i style="width:${Math.round((x.p||0)*100)}%"></i></span></span>
      <span class="mt-go">${x.done?"Practise":x.p>0?"Continue 继续":"Start 开始"}</span></button>`;};
  return `<section class="card must-today ${all?"all":""}" id="mustToday">
    <div class="mt-head"><div class="mt-title"><span class="mt-star">${ic("star")}</span><div><h2>今日必做 · Today’s must-do</h2>
      <div class="muted">${all?"All done today. Well done! 今天全部完成，太棒了！":`${rows.length-done} to do · ${done} done · 还剩 ${rows.length-done} 项`}</div></div></div>
      <div class="ring lg" style="--p:${rows.length?done/rows.length*100:0}"><span>${done}/${rows.length}</span></div></div>
    <div class="mt-rule">Understanding counts, not time: answer well and a task finishes sooner. 重在学会：答对得多，就能提前完成。</div>
    ${L&&L.full?`<div class="mt-tv">📺 Screen time today: <b>${L.cap} of ${L.full} min</b>${L.share>=100?" · all earned!":" · finish your must-do with 80% right to earn more"} · 今天上网 ${L.cap}/${L.full} 分钟</div>`:""}
    ${next?`<button class="btn primary big mt-next" data-mustgo="${next.k}">Next: ${esc(mustTitle(next.k))} · 下一项</button>`:""}
    ${all&&typeof bonusDone==="function"?bonusDone():""}
    <div class="mt-list">${order.map(row).join("")}</div>
    ${skip.length?`<div class="muted small mt-skip">Not needed today 今天不用做: ${skip.map(x=>`${esc(mustTitle(x.k))} (${x.skip==="nomistakes"?"no mistakes to fix 没有错题":"no test coming 近期没有听写"})`).join(" · ")}</div>`:""}
  </section>`;
}

/* ---------- time spent, counted while the page is visible and in use ---------- */
let mustLastInput=Date.now(), mustTick=0;
["pointerdown","keydown","scroll","touchstart"].forEach(e=>document.addEventListener(e,()=>{mustLastInput=Date.now();},{capture:true,passive:true}));
function mustSection(){
  const vis=id=>{const e=document.getElementById(id);return !!e&&!e.hidden;};
  if(vis("session"))return typeof S!=="undefined"&&S&&S.mode==="ddict"?"dict":"words";
  if(vis("maths")){if(typeof MS==="undefined"||!MS)return "practice";const id=MS.ids&&MS.ids[0]||"";
    if(MS.fix)return "fix";
    if(/^g:cc:/.test(id))return "calc";
    return MS.kind==="test"?"test":MS.kind==="day"?"maths":String(id).startsWith("g:fm:")?"formula":/^g:(?!rv)/.test(id)?"paper":"practice";}
  if(vis("diaryOv"))return "write";
  if(vis("drillOv"))return "facts";
  if(vis("vocabOv"))return "vocab";
  if(vis("reader"))return "read";
  if(vis("eng"))return typeof EV!=="undefined"&&EV&&EV.view==="diary"?"write":"phonics";
  if(vis("shapes"))return "formula";
  if(vis("roman")||vis("facts"))return "practice";
  return "other";
}
if(document.getElementById("view"))setInterval(()=>{
  if(!Store.book||document.visibilityState!=="visible"||Date.now()-mustLastInput>180000)return;
  const t=today(), T=B().time||(B().time={}), d=T[t]||(T[t]={}), k=mustSection();
  d[k]=(d[k]||0)+15; mustTick=(mustTick+1)%4; if(!mustTick)Store.save();
},15000);

/* ---------- the parent page: settings and the last 7 days ---------- */
function mustParent(){
  const m=mustCfg0(), t=today(), items=mustSite(), days=[...Array(7)].map((_,k)=>addDays(t,k-6)).reverse();
  const cols=mustCfg().items.length?mustCfg().items:items; // the table shows what the child really gets (with this week's extras)
  const totalSecs=d=>Object.values((B().time||{})[d]||{}).reduce((s,x)=>s+x,0);
  const row=d=>{const sts=cols.map(k=>({k,...mustStatus(k,d)})),r=sts.reduce((s,x)=>s+(x.acc?x.acc.r:0),0),n=sts.reduce((s,x)=>s+(x.acc?x.acc.n:0),0);
    return `<tr><th>${d===t?"Today":esc(shortDate(d))}</th>${sts.map(x=>`<td class="${x.done?"ok":x.p>0?"part":""}" title="${esc(x.sub)}">${x.done?"✓":x.p>0?Math.round(x.p*100)+"%":"–"}${x.acc?`<small>${Math.round(x.acc.r/x.acc.n*100)}%</small>`:""}<small>${fmtMin(mustSecs(d,x.k))}</small></td>`).join("")}
      <td><b>${fmtMin(totalSecs(d))}</b>${n?`<small>${Math.round(r/n*100)}% right</small>`:""}</td></tr>`;};
  return `<div class="card stack must-parent">
    <div class="row" style="justify-content:space-between"><h3>今日必做 · Today’s must-do</h3><span class="muted small">Pops up when the app opens</span></div>
    <label class="row" style="gap:8px"><input type="checkbox" id="mustOn" ${m.on?"checked":""}> <b>Turn on today’s must-do</b></label>
    <div class="row" style="gap:16px;flex-wrap:wrap">
      <label class="row" style="gap:6px"><input type="radio" name="mustMode" value="every" ${m.mode==="every"?"checked":""}> Every day</label>
      <label class="row" style="gap:6px"><input type="radio" name="mustMode" value="today" ${m.mode==="today"?"checked":""}> Today only (e.g. when I’m out)</label>
      <label class="row" style="gap:6px"><input type="checkbox" id="mustLock" ${m.lock?"checked":""}> Lock the rest of the app until done</label>
      ${typeof PAPER_TYPES==="undefined"?`<label class="row" style="gap:6px"><input type="checkbox" id="mustPm" ${((B().prefs||{}).pmOff)?"":"checked"}> 周五下午和周末下午：加一组下午必做（10个新单词、四舍五入、分数）</label>`:""}
    </div>
    <div class="must-picks">${items.map(k=>`<label class="must-pick ${m.items.includes(k)?"on":""}"><input type="checkbox" data-mustitem="${k}" ${m.items.includes(k)?"checked":""}><b>${esc(mustTitle(k))}</b><span class="muted tiny">${mustTz(k)} · ~${MUST_ALL[k].min} min</span></label>`).join("")}</div>
    ${m.auto?`<div class="notice">Using the default list until you change it here. 目前使用默认的必做项目，可以在这里修改。</div>`:""}
    <div class="muted small">${m.on?(m.mode==="today"&&m.date!==t?"Set for an earlier day: tick “Today only” again to set it for today.":`${m.items.length} block${m.items.length===1?"":"s"}, about ${m.items.reduce((s,k)=>s+MUST_ALL[k].min,0)} minutes.`):"Off: the child’s page opens as normal."}</div>
    <div class="must-table-wrap"><table class="must-table"><thead><tr><th></th>${cols.map(k=>`<th>${esc(mustTitle(k))}</th>`).join("")}<th>Time · right</th></tr></thead><tbody>${days.map(row).join("")}</tbody></table></div>
    <div class="muted tiny">Each cell: ✓ done (or how far), then the % of answers right, then the minutes spent on it. Time counts only while the page is open and in use.</div>
  </div>`;
}
function mustParentBind(){
  const save=ch=>{const b=B(),m={...mustCfg0(),...ch};delete m.auto;if(m.mode==="today")m.date=today();b.prefs={...b.prefs,must:m,u:Date.now()};Store.save();render();};
  const on=$("#mustOn"); if(on)on.onchange=()=>save({on:on.checked,items:mustCfg0().items.length?mustCfg0().items:mustSite().slice(0,4)});
  const lk=$("#mustLock"); if(lk)lk.onchange=()=>save({lock:lk.checked});
  const pm=$("#mustPm"); if(pm)pm.onchange=()=>{const b=B();b.prefs={...b.prefs,pmOff:!pm.checked,u:Date.now()};Store.save();render();};
  document.querySelectorAll('input[name="mustMode"]').forEach(r=>r.onchange=()=>save({mode:r.value}));
  document.querySelectorAll("[data-mustitem]").forEach(c=>c.onchange=()=>{const set=new Set(mustCfg0().items);c.checked?set.add(c.dataset.mustitem):set.delete(c.dataset.mustitem);save({items:mustSite().filter(k=>set.has(k))});});
}
