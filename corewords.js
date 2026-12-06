/* ================= 单词计划 · The word plan: thousands of core words, a little harder step by step =================
   Shared by both sites (needs core-list.js). The 4,000 core words come in 8 stages of 500, most common first.
   Every day 10 new words the child has never had: 4 a little easier (for confidence) and 6 a step harder.
   The level goes up when the last 7 days of spelling are 80% right or more, and down below 60%.
   - Year 5 site: the stages join the word lists in english.js (with the Year 3–4 / 5–6 statutory lists).
   - Year 7 site: this file makes the day's 10 words itself (book.eng.daily[date], a list titled "Core words"),
     with a must-do block "Core words": learn the new ones, then a dictation of them and of the words due for review.
   Each word, once learned, comes back for review at growing gaps (the word's stage/due in the book). */
const CW_STAGES=[...Array(8)].map((_,i)=>({k:"c"+(i+1),name:`Core words ${i*500+1}–${i*500+500}`,words:CORE_WORDS.slice(i*500,i*500+500)}));
const CW_Y7=typeof PAPER_TYPES!=="undefined";
if(typeof DW_STAGES!=="undefined")for(const s of CW_STAGES)DW_STAGES.push({...s,words:s.words.slice()}); // Year 5: into english.js (as arrays, like its own lists)
/* Year 7 levels: [easier stages, harder stages] */
const CW_LEVELS={1:[["c3"],["c5","c6"]],2:[["c4"],["c6","c7"]],3:[["c5"],["c7","c8"]],4:[["c6"],["c8"]]}; // raised Dec 2026: Year 7 found the first stages too easy
/* Year 7: spelling-worthy words only: easier ones 6+ letters, harder ones 7+, and no plain plural / -ing / -ed form of a word already in the list */
const CW_SET=new Set(CORE_WORDS);
const cwBase=w=>[w.replace(/s$/,""),w.replace(/es$/,""),w.replace(/ies$/,"y"),w.replace(/ing$/,""),w.replace(/ing$/,"e"),w.replace(/ed$/,""),w.replace(/ed$/,"e"),w.replace(/ied$/,"y")].some(x=>x!==w&&CW_SET.has(x));
const cwGood=(w,min)=>w.length>=min&&!cwBase(w);
const cwHash=w=>{let h=2166136261;for(const c of w){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
function cwLevel(){
  const fixed=+((B().prefs||{}).coreLv)||0; if(fixed)return fixed;
  const E=B().eng, rec=(E.phon||{})["cw:level"]||{lv:2}, t=today(); if(rec.date===t)return rec.lv||2;
  let n=0,r=0; for(let k=1;k<=7;k++){const l=B().log[addDays(t,-k)]||{};n+=l.done||0;r+=l.right||0;}
  let lv=rec.lv||2; if(n>=40&&r/n>=.8)lv=Math.min(4,lv+1); else if(n>=40&&r/n<.6)lv=Math.max(1,lv-1);
  E.phon=E.phon||{}; E.phon["cw:level"]={lv,date:t,acc:n?Math.round(r/n*100):null,u:Date.now()}; return lv;
}
function cwPick(n=10){
  const have=new Set(Object.values(B().words).map(w=>norm(w.w))), L=CW_LEVELS[cwLevel()];
  const from=(ks,min)=>CW_STAGES.filter(s=>ks.includes(s.k)).flatMap(s=>s.words).filter(w=>!have.has(norm(w))&&cwGood(w,min)).sort((a,b)=>cwHash(a)-cwHash(b));
  const easy=from(L[0],6), hard=from(L[1],7).filter(w=>!easy.includes(w)), ne=Math.round(n*.3); // 3 easier + 7 harder
  let out=[...easy.slice(0,ne),...hard.slice(0,n-Math.min(ne,easy.length))];
  if(out.length<n)out=[...out,...CW_STAGES.flatMap(s=>s.words).filter(w=>!have.has(norm(w))&&!out.includes(w))].slice(0,n);
  return out.slice(0,n);
}
/* Year 7: the day's 10 core words (words not learned on an earlier day move to today, as on the Year 5 site) */
function cwDaily(){
  const b=B(); if(!b||!CW_Y7||(b.prefs||{}).coreOff)return null; b.eng.daily=b.eng.daily||{};
  const t=today();
  { const ex=b.eng.daily[t]; // made with the easier mix and not started yet: make it again
    if(ex&&(ex.v||0)<3){const set=new Set((ex.words||[]).map(norm)),ws=wordsIn(b,t).filter(w=>set.has(norm(w.w))&&w.core);
      if(ws.length&&ws.every(w=>w.stage===0&&!(w.seen>0))){ws.forEach(w=>deleteWord(b,w.id));delete b.eng.daily[t];}else ex.v=3;} }
  if(b.eng.daily[t])return b.eng.daily[t];
  let carried=[];
  for(let k=1;k<=7&&!carried.length;k++){const d=addDays(t,-k),old=b.eng.daily[d];if(!old)continue;const set=new Set((old.words||[]).map(norm));carried=wordsIn(b,d).filter(w=>set.has(norm(w.w))&&w.stage===0).slice(0,10);break;}
  const pick=cwPick(10-carried.length);
  const {added}=addWordsToBook(b,pick,{date:t}); const l=b.lists[t]; if(!l.title){l.title="Core words 核心单词";l.u=Date.now();}
  for(const w of carried){w.list=t;w.u=Date.now();} for(const w of added){w.core=true;}
  b.eng.daily[t]={v:3,words:[...carried.map(w=>w.w),...pick],...(carried.length?{carried:carried.length}:{}),u:Date.now()};
  Store.save(); if(typeof enrich==="function")Promise.all(added.map(w=>enrich(w).catch(()=>{}))).then(()=>Store.save());
  return b.eng.daily[t];
}
const cwToday=(t=today())=>{const d=(B().eng.daily||{})[t];if(!d)return [];const set=new Set(d.words.map(norm));return wordsIn(B(),t).filter(w=>set.has(norm(w.w)));};
/* the dictation: today's words once learned, and core words due again (not one done in the last 2 days unless it was wrong) */
function cwDict(t=today()){
  const fresh=cwToday(t).filter(w=>w.stage>0);
  const due=Object.values(B().words).filter(w=>w.core&&w.stage>0&&w.list!==t&&w.due<=t&&!(w.dict&&w.dict>=addDays(t,-2)&&w.dict!==t&&!(w.lapses>0))).sort((a,b)=>(b.lapses||0)-(a.lapses||0)||((a.due||"")<(b.due||"")?-1:1)).slice(0,10);
  return [...fresh,...due];
}
function cwStatus(t=today()){
  const ws=cwToday(t), learned=ws.filter(w=>w.stage>0).length, dl=cwDict(t), left=dl.filter(w=>w.dict!==t).length;
  return {done:ws.length>0&&learned===ws.length&&left===0,p:ws.length?(learned+(dl.length-left))/(ws.length+dl.length):0,
    sub:!ws.length?"10 new words a day":learned<ws.length?`${learned} of ${ws.length} new words learned`:left?`Dictation: ${left} to spell`:"All done ✓",acc:null};
}
function cwLaunch(){
  const t=today(); cwDaily(); const ws=cwToday(t), f=ws.filter(w=>w.stage===0);
  if(f.length)return startSession("learn",f.map(w=>w.id),{listDate:t});
  const dl=cwDict(t).filter(w=>w.dict!==t); if(dl.length)return startSession("review",dl.map(w=>w.id),{listDate:t});
  if(ws.length)return startSession("dict",ws.map(w=>w.id),{listDate:t});
}

/* ---------- the plan with dates: where she should be, and where she is ---------- */
function cwSchedule(b,groups,have,learned,total){
  const E=b.eng||(b.eng={}); E.phon=E.phon||{}; let st=E.phon["cw:start"];
  if(!st){st=E.phon["cw:start"]={date:today(),learned,u:Date.now()};if(typeof Store!=="undefined"&&Store.save)Store.save();}
  const days=Math.max(0,dayDiff(st.date,today())), expect=st.learned+days*10, diff=learned-expect;
  const at=n=>{let c=0;for(const g of groups){c+=g.words.length;if(n<=c)return g.name;}return "全部完成";};
  const months=[1,2,3,4,5,6].map(m=>{const d=new Date();d.setMonth(d.getMonth()+m);const n=Math.min(total,learned+Math.round((d-new Date())/864e5)*10);return [d,n];});
  return `<div class="cw-sched"><div><b>计划进度</b>：从 ${esc(st.date)} 开始（当时已学 ${st.learned}），按每天 10 个，今天应该学到 ${expect} 个，实际 ${learned} 个 —— ${diff>=0?`<b class="cw-ok">比计划多 ${diff} 个 ✓</b>`:`<b class="cw-bad">比计划少 ${-diff} 个</b>（漏掉的天数会顺延，不会丢）`}</div>
    <table class="plan-table"><thead><tr><th>到这个月</th><th>累计学会（目标）</th><th>完成</th></tr></thead><tbody>${months.map(([d,n])=>`<tr><td>${d.toLocaleDateString("zh-CN",{year:"numeric",month:"long"})}</td><td>${n.toLocaleString()}</td><td>${Math.round(n/total*100)}%</td></tr>`).join("")}</tbody></table></div>`;
}
/* ---------- the parent page: the plan ---------- */
/* the Year 5 word lists live in english.js (child's page only), so the child's page saves the plan's lists for the parent page */
function cwSavePlan(){
  if(CW_Y7||typeof DW_STAGES==="undefined"||!Store.book)return; const E=B().eng; E.phon=E.phon||{};
  const lv=typeof vocabLevel==="function"?vocabLevel():null;
  E.phon["cw:plan"]={date:today(),lv,L:typeof DW_LEVELS!=="undefined"?DW_LEVELS[lv]:null,stat:DW_STAGES.filter(s=>["y2","y34","y56","rich"].includes(s.k)).map(s=>({k:s.k,name:s.name,words:Array.isArray(s.words)?s.words:String(s.words).split(" ")})),u:Date.now()};
}
function cwPlanParent(){
  const b=B(), have={}; for(const w of Object.values(b.words))have[norm(w.w)]=w;
  const saved=((b.eng||{}).phon||{})["cw:plan"]||{};
  const stat=typeof DW_STAGES!=="undefined"?DW_STAGES.filter(s=>["y2","y34","y56","rich"].includes(s.k)).map(s=>({k:s.k,name:s.name,words:Array.isArray(s.words)?s.words:String(s.words).split(" ")})):(saved.stat||[]);
  const groups=CW_Y7?CW_STAGES:[...stat,...CW_STAGES];
  const row=g=>{const ws=g.words, l=ws.filter(w=>have[norm(w)]&&have[norm(w)].stage>0).length, k=ws.filter(w=>have[norm(w)]&&have[norm(w)].stage>=3).length;
    return `<tr><td>${esc(g.name)}</td><td>${ws.length}</td><td>${l}</td><td>${k}</td><td><span class="cw-bar"><i style="width:${ws.length?l/ws.length*100:0}%"></i><b style="width:${ws.length?k/ws.length*100:0}%"></b></span></td></tr>`;};
  const total=groups.reduce((s,g)=>s+g.words.length,0), learned=groups.reduce((s,g)=>s+g.words.filter(w=>have[norm(w)]&&have[norm(w)].stage>0).length,0);
  const days=Math.ceil((total-learned)/10), done=new Date(Date.now()+days*864e5);
  const lv=CW_Y7?cwLevel():(typeof vocabLevel==="function"?vocabLevel():saved.lv||null), L=CW_Y7?CW_LEVELS[lv]:(typeof DW_LEVELS!=="undefined"?DW_LEVELS[lv]:saved.L||null);
  const nm=k=>(groups.find(g=>g.k===k)||{}).name||k, t=today(), tw=(b.eng.daily||{})[t];
  return `<div class="card stack no-zh"><h3 style="margin:0">${ic("book")} 单词计划 · Word plan</h3>
    <div class="muted small">目标：把 ${total.toLocaleString()} 个${CW_Y7?"核心英语单词":"基础单词（英国 Year 2–6 必会单词 + 最常用的 4,000 个核心词）"}都学会。每天 10 个从没学过的新词：${CW_Y7?"3 个稍简单 + 7 个难一级（稍简单的至少 6 个字母，难的至少 7 个字母，不出复数、-ing、-ed 形式）":"4 个稍简单（建立信心）+ 6 个难一级"}；最近 7 天拼写正确率 ≥80% 自动升一级，<60% 降一级。学过的词按 1、3、7、14…天的间隔复习听写。</div>
    <div class="row" style="gap:16px;flex-wrap:wrap"><div><b style="font-size:1.4rem">${learned.toLocaleString()}</b> <span class="muted small">/ ${total.toLocaleString()} 已学</span></div>
      <div><b>Level ${lv||"–"}</b> <span class="muted small">${L?`稍简单：${L[0].map(nm).join("、")}；难一级：${L[1].map(nm).join("、")}`:""}</span></div>
      <div class="muted small">按每天 10 个，大约 ${days} 天（${done.toLocaleDateString("zh-CN",{year:"numeric",month:"long"})}）学完</div></div>
    ${tw?`<div class="small"><b>今天的新词：</b>${esc((tw.words||[]).join(", "))}</div>`:""}
    ${cwSchedule(b,groups,have,learned,total)}
    ${!CW_Y7&&typeof COURSE!=="undefined"&&typeof cState==="function"?(()=>{const sec=COURSE.filter(c=>["known","secure"].includes(cState(c))).length,nx=typeof cNext==="function"?cNext():null,left=COURSE.length-sec;
      return `<div class="cw-ph"><b>拼读计划 · Phonics plan</b>：共 ${COURSE.length} 课（Year 1–6：基础发音 → 不同拼法 → 三到六年级的词尾和拼写规则 -tion、-sion、-ture、-ous、-able/-ible、-ance/-ence、ie/ei…）。已掌握 ${sec} 课，下一课：<b>${nx?esc(nx.g)+" ("+esc((SOUND_BY[nx.k]||{}).l||nx.k)+")":"全部完成"}</b>。每天一课，大约 ${left} 天学完。每课 5 步：复习 → 学新音 → 读 → 写 → 句子；连续两天 80% 以上才算掌握。</div>`;})():""}
    <table class="plan-table"><thead><tr><th>阶段</th><th>单词数</th><th>已学</th><th>很牢</th><th></th></tr></thead><tbody>${groups.map(row).join("")}</tbody></table>
    <div class="muted tiny">绿色 = 已学过（拼写练过），深绿 = 很牢（复习了 3 次以上都对）。</div>
  </div>`;
}
