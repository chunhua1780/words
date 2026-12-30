/* ================= 奖励时间 · Bonus screen time (home router, crewdeck.app) =================
   Shared by both study sites (the same file in each repo).
   Studying earns bonus minutes of screen time: study time counts (3 minutes of study = 1 bonus minute),
   with full value at 90%+ right and less for lower accuracy; at most 30 bonus minutes a day.
   The bonus is kept apart from the normal daily screen time: it piles up, the child can use it whenever
   they like, and it is gone once it has been used.
   This page only tells the home cloud who is logged in; the cloud reads the saved study record itself
   and works out the minutes, so nothing here can change the result. */
const BONUS_API="https://crewdeck.app/api/parental/bonus";
let BONUS=null, bonusBusy=false, bonusLast=0;
try{BONUS=JSON.parse(localStorage.getItem("ws_bonus")||"null");}catch(e){}
async function bonusPing(act,force){
  if(typeof Store==="undefined"||!Store.user||!Store.pass)return;
  if(!act&&(bonusBusy||(!force&&Date.now()-bonusLast<60e3)))return;
  bonusBusy=true; bonusLast=Date.now();
  try{
    const r=await fetch(BONUS_API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({user:Store.user,pass:Store.pass,act:act||undefined})});
    const j=await r.json().catch(()=>null);
    const nl0=!!(BONUS&&BONUS.nolimit&&BONUS.d===today());
    if(j&&j.kid){BONUS=Object.assign(j,{u:Store.user,d:today()});if(j.error==="empty")BONUS.msg="Not enough bonus yet. 奖励时间还不够。";if(j.error==="daylimit")BONUS.msg="You have used today’s bonus limit. More tomorrow! 今天的奖励时间已经用到上限了，明天再用。";}
    else if(j&&(j.error==="off"||j.error==="nokid"||j.error==="login"))BONUS=null;
    try{localStorage.setItem("ws_bonus",JSON.stringify(BONUS));}catch(e){}
    if(nl0!==!!(BONUS&&BONUS.nolimit)&&typeof mustGate==="function")try{mustGate();if(typeof render==="function")render();}catch(e){} // No Limitation Day started or ended: show or hide the must-do
  }catch(e){}
  bonusBusy=false; bonusPaint();
}
/* Learning first (home screen time). The rules come from the home cloud (b.learn.rule):
   - Every day starts with half the screen time.
   - More time and bonus only when today's must-do is at least 80% done AND at least 80% right.
   - Reward score = the lower of the two. P = (score − 80) ÷ 20 (0 to 1).
   - Then today's time = 60% + 40% × P of the full time, and bonus = 5 + 25 × P minutes (30 at 100% and 100%).
   Done and right are worked out on this page (mustScore in must.js) so the card moves straight away;
   the cloud checks the same numbers when it reads the account, and only its numbers unlock time. */
/* Rule 2 (approved 29 Dec 2026, when the cloud's rule has v 2): weighted by difficulty, judged by mastery. The SAME code as the cloud
   (flight-box crewdeck/bonus.js learnV2), copied here so this card and the screen-time controller always agree:
   basic 30% (facts, spelling, phonics…), core 50% (daily maths, reading, writing, science…), advanced 20% (test, test paper, challenge questions).
   Each task = done × quality; quality from right-first-time (a fix counts 0.8): 60% or less = 0, 80% or more = 1.
   Score S = 30 × basic + 50 × core + 20 × advanced. Time = 50% + 50% × S ÷ 80. 100% needs S ≥ 80, basic and core each ≥ 80% and 80% right;
   at most 90% while basic or core is under 80%. Bonus 5–30 min only on a full day, from the lower of weighted done and right-first-time. */
const LV_TIER = { core: 'B', words: 'B', dict: 'B', vocab: 'B', phonics: 'B', facts: 'B', add20: 'B', ftest: 'B', words2: 'B', test: 'A', paper: 'A', chal: 'A' };
function learnV2(blocks, R) {
  const g = (k, d) => (R && R[k] != null ? +R[k] : d), W = { B: g('wB', 30), C: g('wC', 50), A: g('wA', 20) }, lo = g('qLo', 60) / 100, hi = g('qHi', 80) / 100, fw = g('fixW', 0.8);
  const FULL = g('full', 80), thrA = g('thrA', 80), thrC = g('thrC', 80), base = g('base', 50), cap = g('cap', 90), bMin = g('bonusMin', 5), bMax = g('bonusMax', 30);
  const q = a => Math.max(0, Math.min(1, (a - lo) / Math.max(0.01, hi - lo))), tier = k => LV_TIER[k] || 'C';
  const use = (blocks || []).filter(b => b && !b.skip && !b.opt), acc = { B: [0, 0, 0], C: [0, 0, 0], A: [0, 0, 0] }, T = { B: [], C: [], A: [] };
  for (const b of use) { const t = tier(b.k), n = +b.n || 0, r = +b.r || 0, x = +b.x || 0; acc[t][0] += r; acc[t][1] += r + fw * x; acc[t][2] += n; }
  const At = t => (acc[t][2] ? acc[t][1] / acc[t][2] : null);
  for (const b of use) { const t = tier(b.k), n = +b.n || 0, r = (+b.r || 0) + fw * (+b.x || 0), p = Math.max(0, Math.min(1, +b.p || 0));
    let a = null; if (n >= 5) a = r / n; else if (n > 0) { const bs = At(t) != null ? At(t) : hi; a = (r + (5 - n) * bs) / 5; }
    T[t].push({ k: b.k, p, v: p * (a == null ? 1 : q(a)), a }); }
  const pres = ['B', 'C', 'A'].filter(t => T[t].length), ws = pres.reduce((s, t) => s + W[t], 0) || 1, avg = (t, f) => T[t].reduce((s, x) => s + x[f], 0) / T[t].length;
  const V = {}, Cr = {}; for (const t of pres) { V[t] = avg(t, 'v'); Cr[t] = avg(t, 'p'); }
  const S = pres.reduce((s, t) => s + W[t] * V[t], 0) * 100 / ws, C = pres.reduce((s, t) => s + W[t] * Cr[t], 0) * 100 / ws;
  const wa = i => { const ts = pres.filter(t => acc[t][2]); if (!ts.length) return null; return ts.reduce((s, t) => s + W[t] * acc[t][i] / acc[t][2], 0) * 100 / ts.reduce((s, t) => s + W[t], 0); };
  const A = wa(1), A1 = wa(0), cover = ['B', 'C'].every(t => !(t in V) || V[t] >= 0.8 - 1e-9);
  const why = [S < FULL - 1e-9 ? 'score' : '', 'B' in V && V.B < 0.8 - 1e-9 ? 'basic' : '', 'C' in V && V.C < 0.8 - 1e-9 ? 'core' : '', A == null || A < thrA ? 'acc' : ''].filter(Boolean);
  // 90% 封顶只用在基础或核心没做好的时候（家长 2026-12-29 改）：其他情况时间随学习分一直往上走，改一道错题就多一点时间
  const full = !why.length, short = why.includes('basic') || why.includes('core'); let share = base + (100 - base) * Math.min(1, S / FULL);
  if (short) share = Math.min(share, cap); else if (!full) share = Math.min(share, 99);
  const T0 = Math.max(thrC, thrA); let P = 0, bonus = 0;
  if (full && A1 != null && A1 >= thrA) { P = Math.round(Math.max(0, Math.min(1, (Math.min(C, A1) - T0) / Math.max(1, 100 - T0))) * 100) / 100; bonus = Math.min(bMax, Math.round(bMin + (bMax - bMin) * P)); }
  const pc = x => (x == null ? null : Math.round(x * 100));
  return { v: 2, S: Math.round(S * 10) / 10, C: Math.round(C), A: A == null ? null : Math.round(A), A1: A1 == null ? null : Math.round(A1), full, why, share: Math.round(share * 10) / 10, P, bonus,
    tv: { B: pc(V.B), C: pc(V.C), A: pc(V.A) }, ta: { B: acc.B[2] ? pc(acc.B[0] / acc.B[2]) : null, C: acc.C[2] ? pc(acc.C[0] / acc.C[2]) : null, A: acc.A[2] ? pc(acc.A[0] / acc.A[2]) : null },
    bl: pres.flatMap(t => T[t].map(x => ({ k: x.k, t, v: pc(x.v), a: pc(x.a) }))) };
}

/* time uses the accuracy after corrections (a2), bonus uses first-try accuracy (a) */
const FIX_TASKS = ['maths', 'test', 'paper', 'formula', 'shapes', 'chal', 'sci7', 'fracs', 'round', 'calc', 'facts', 'add20', 'units', 'words'];
function learnBonus(x, blocks, R, ctx) {
  const cap = R && R.bonusCap != null ? +R.bonusCap : 40, use = (blocks || []).filter(b => b && !b.skip && !b.opt), fx = use.filter(b => FIX_TASKS.includes(b.k));
  const n = use.reduce((s, b) => s + (+b.n || 0), 0), wrong = fx.reduce((s, b) => s + Math.max(0, (+b.n || 0) - (+b.r || 0)), 0), fixed = fx.reduce((s, b) => s + (+b.x || 0), 0);
  const S = +x.S || 0, A1 = x.A1 == null ? 0 : +x.A1, p = { score: 0, first: 0, fixed: 0, streak: 0, progress: 0 };
  const qual = !!x.full && A1 >= 75, streak = qual ? ((ctx && +ctx.streak) || 0) + 1 : 0;
  if (S >= 60) {
    p.score = Math.round((Math.min(S, 100) - 60) / 4 * Math.max(0, Math.min(1, (A1 - 60) / 20)));
    p.first = n >= 20 ? Math.round(Math.max(0, Math.min(100, A1) - 80) / 2) : 0;
    p.fixed = n > 0 && fixed >= wrong ? 2 : 0;
    p.streak = streak > 1 ? Math.min(10, 2 * (streak - 1)) : 0;
    p.progress = ctx && ctx.avg7 != null && n >= 20 && A1 >= +ctx.avg7 + 5 ? 5 : 0;
  }
  return { m: Math.min(cap, p.score + p.first + p.fixed + p.streak + p.progress), p, streak, n };
}

/* today's bonus = learnBonus (same code as the cloud) with the streak and 7-day average the cloud sends (L.bctx) */
function learnCalc(R,c,a,none,a2,blocks,bctx){
  const e={met:false,score:null,P:0,share:R.base,bonus:0,aT:a2!=null?a2:a};
  if(none){e.share=100;return e;} // a normal day with no must-do set: all the normal time, no bonus
  if(+R.v>=2&&blocks&&blocks.length){const x=learnV2(blocks,R),bb=+R.bv>=2?learnBonus(x,blocks,R,bctx):null;if(bb){x.bonus=bb.m;x.bp=bb.p;x.streak=bb.streak;}return Object.assign(e,{v:2,x,met:x.full,score:x.S,P:x.P,share:x.share,bonus:x.bonus,aT:x.A});}
  const T=Math.max(R.thrC,R.thrA), Pof=sc=>Math.round(Math.max(0,Math.min(1,(sc-T)/Math.max(1,100-T)))*1000)/1000;
  if(e.aT!=null&&c>=R.thrC&&e.aT>=R.thrA){e.met=true;e.score=Math.min(c,e.aT);e.P=Pof(e.score);e.share=Math.round((R.restore+(100-R.restore)*e.P)*10)/10;}
  else if(e.aT!=null)e.score=Math.min(c,e.aT);
  if(a!=null&&c>=R.thrC&&a>=R.thrA)e.bonus=Math.min(R.bonusMax,Math.round(R.bonusMin+(R.bonusMax-R.bonusMin)*Pof(Math.min(c,a))));
  return e;
}
function learnNow(){
  const b=BONUS; if(!b||typeof Store==="undefined"||b.u!==Store.user||b.d!==today())return null;
  const L=b.learn; if(!L||!L.on||!L.rule||L.free||L.full==null)return null;
  let s=null; if(typeof mustScore==="function"){try{s=mustScore();}catch(e){}}
  const c=s?s.c:(+L.c||0), a=s?s.a:L.a, a2=s?s.a2:(L.a2!=null?L.a2:L.a), none=s?!!s.none:!!L.none, R=L.rule, e=learnCalc(R,c,a,none,a2,s&&s.blocks,L.bctx);
  return {R,bctx:L.bctx||null,c,a,a2,x:s?s.x:(+L.x||0),n:s?s.n:L.n,r:s?s.r:L.r,none,e,k:s?s.k:L.k,done:s?s.done:L.done,share:+L.share,bonus:+L.bonus||0,full:L.full,cap:Math.round(L.full*(+L.share)/100),
    calcCap:Math.round(L.full*e.share/100)};
}
/* 改正今天的错题 · Fix today's mistakes: review every wrong answer of today's must-do, try them again, win back screen time */
const FIX_NAME={maths:"Daily maths 每日数学",test:"Daily test 每日测验",paper:"Test paper 试卷题",formula:"Formula quiz 公式题",shapes:"Shapes formulas 公式四步"};
function fixHtml(){
  if(typeof fixToday!=="function"||typeof Store==="undefined"||!Store.book)return "";
  let F={},S=null; try{F=fixToday();S=mustScore();}catch(e){return "";}
  if(!S||S.none)return "";
  const items=(S.blocks||[]).filter(b=>!b.skip&&F[b.k]&&F[b.k].m), H0=(MB().hist||{})[today()]||[], last={};
  H0.forEach(h=>{if(h&&h.q)last[h.q]=h;}); // each question once: its latest answer
  const H=H0.filter(h=>h&&!h.ok&&h.q&&h.s!=="Aviation").filter((h,i,a)=>a.findIndex(x=>x.q===h.q)===i).map(h=>({...h,fixed:last[h.q].ok}));
  if(!items.length&&!H.length)return "";
  const L=typeof learnNow==="function"?learnNow():null, R=L&&L.R, left=items.reduce((t,b)=>t+F[b.k].m-F[b.k].x,0);
  let goal=""; if(R&&S.n&&S.a2!=null&&S.a2<R.thrA){const need=Math.max(0,Math.ceil((R.thrA/100*S.n-(S.r+FIX_W*S.x))/FIX_W-1e-9));
    goal=need<=left?`<div class="bn-on" style="color:#1d63c9">Fix ${need} more and your accuracy reaches ${R.thrA}%. 再改对 ${need} 题，正确率就到 ${R.thrA}%。</div>`:"";}
  const row=b=>{const f=F[b.k],todo=f.m-f.x;return `<div class="fx-row"><div><b>${FIX_NAME[b.k]||b.k}</b><div class="muted small">${f.m} mistake${f.m>1?"s":""} · ${f.x} fixed 已改对</div></div>
    ${todo?(f.ready.length?`<button class="btn primary" data-fixb="${b.k}">${b.k==="shapes"?`Try ${f.ready.length} again 再试`:`Try ${f.ready.length} like ${f.ready.length>1?"them":"it"} 做同类题`}</button>`:`<span class="muted small">Ready in ${Math.ceil(f.wait/60e3)} min · ${Math.ceil(f.wait/60e3)} 分钟后再试</span>`):`<span class="fx-ok">✓ All fixed</span>`}</div>`;};
  return `<section class="card fix-card">
    <div class="bn-head"><span class="bn-star">🔁</span><div class="bn-txt"><h2>Fix today’s mistakes 改正今天的错题</h2>
      <div class="muted">Mistakes are how your brain learns. First see why each one went wrong and how it is done. After 10 minutes you get a similar question with new numbers: solve it by yourself to show you understand. Every one you put right wins back screen time. 错题是学习的好机会：先看懂为什么错、正确的方法是什么。10 分钟后做一道换了数字的同类题，自己做对，说明真的懂了。每改对一题，都能挣回上网时间。</div></div></div>
    ${goal}${items.map(row).join("")}
    ${H.length?`<details class="fx-list"><summary>See today’s ${H.length} wrong question${H.length>1?"s":""}. 看看今天做错的题</summary>${H.slice(-40).reverse().map(h=>`<div class="fx-q"><div>${esc(String(h.q||""))}</div>
      <div class="small">${h.fixed?`<span class="fx-ok">✓ Put right 已改对</span> · `:""}<span class="fx-bad">Your answer 你的答案: ${esc(String(h.v||"–"))}</span> · <span class="fx-good">Right answer 正确答案: ${esc(String(h.a||""))}</span></div>${h.dg&&h.dg!=="step"&&typeof dgText==="function"&&dgText(h.dg)?`<div class="small fx-why">🔍 ${esc(dgText(h.dg).en)} ${esc(dgText(h.dg).zh)}</div>`:""}${h.w?`<div class="muted small">${esc(String(h.w))}</div>`:""}</div>`).join("")}</details>`:""}
    <div class="muted small">A fix counts when the similar question is right without Help, at least 10 minutes after the mistake. Each one counts 0.8 of a right answer for screen time. Bonus minutes still come from first-try answers. 改对的题（不用提示、隔 10 分钟以上）按 0.8 题算进上网时间的正确率；奖励时间还是看第一次做对的。</div>
  </section>`;
}
function learnRules(L){ // the rules, in plain words, always shown on the card
  const R=L.R, F=L.full, half=Math.round(F*R.base/100), FULL=R.full||80;
  const li=(n,en,zh)=>`<li><span class="lr-n">${n}</span><div><b>${en}</b><div class="muted small">${zh}</div></div></li>`;
  return `<div class="learn-rules"><h3>How to earn screen time 怎样挣上网时间</h3><ol>
    ${li(1,`Every day starts with half your time: ${half} of ${F} min.`,`每天先有一半时间：${F} 分钟里的 ${half} 分钟。`)}
    ${li(2,"Finish your must-do. Every task you finish adds time, even part of it.","做完必做。每完成一项都加时间，做了一部分也算一部分。")}
    ${li(3,`Get it right the first time. ${R.qHi}% right = full marks for a task; ${R.qLo}% or less earns nothing for it. A right second try doesn't count.`,`第一次就做对最重要。一项对 ${R.qHi}% = 这一项满分；${R.qLo}% 及以下这一项不得分。第二次才做对不算对。`)}
    ${li(4,`Fix your mistakes: ${R.fixGap||10} minutes later you get a similar question. Solve it by yourself and you win back ${Math.round((R.fixW||.8)*100)}% of the mark.`,`改错题：${R.fixGap||10} 分钟后做一道同类题，自己做对就拿回 ${Math.round((R.fixW||.8)*100)}% 的分。`)}
    ${li(5,`Easy work is only ${R.wB}% of the score, main work ${R.wC}%, challenge ${R.wA}%. Easy questions alone can't earn all your time.`,`简单题只占 ${R.wB}%，主要的功课 ${R.wC}%，挑战题 ${R.wA}%。只做简单题拿不到全部时间。`)}
    ${li(6,`Score ${FULL} with basic and core done well = all ${F} min.`,`学习分到 ${FULL}、基础和核心都做好 = 全部 ${F} 分钟。`)}
    ${+R.bv>=2?li(7,`Bonus minutes from a learning score of 60: a higher score, more right the first time, all mistakes fixed, days in a row and beating your own average all add more (up to ${R.bonusCap||40} a day). You can use up to 60 bonus min a day.`,`学习分到 60 就开始有奖励：分越高、第一次做对越多、错题全改对、连续好几天做好、比自己平时进步，奖励越多（一天最多 ${R.bonusCap||40} 分钟）。奖励时间一天最多用 60 分钟。`):""}
    </ol><div class="muted small">No timer: if you already know it, you finish sooner. 不计时：会了就能早点做完。</div></div>`;
}
function bonusPartsHtml(x,L){ // today's bonus, part by part, and what would add more
  if(!x||!x.bp)return "";const p=x.bp,R=L.R,nm={score:"learning score 学习分",first:"right first time 第一次就对",fixed:"all mistakes fixed 错题全改对",streak:`${x.streak} days in a row 连续 ${x.streak} 天`,progress:"better than your average 比平时进步"};
  const got=Object.keys(nm).filter(k=>p[k]>0).map(k=>`+${p[k]} ${nm[k]}`);
  const bc=L.bctx||{}, next=x.S<60?`Reach a learning score of 60 to start earning bonus (now ${Math.round(x.S)}). 学习分到 60 就开始有奖励（现在 ${Math.round(x.S)}）。`
    :!x.full?"Earn all your time today and your streak grows. 今天把时间全部挣回来，连续天数就会增加。":bc.avg7!=null&&!p.progress?`Beat your average of ${bc.avg7}% right first time for +5. 第一次正确率超过你平时的 ${bc.avg7}% 再加 5 分钟。`:"";
  return `<div class="bn-on" style="color:#a86b00">⭐ Bonus today 今天的奖励: ${x.bonus} min${got.length?` (${got.join(", ")})`:""}${bc.streak?` · streak so far 已连续 ${bc.streak} day${bc.streak>1?"s":""}`:""}</div>${next?`<div class="muted small">${next}</div>`:""}`;
}
function learnHtml2(L){
  const R=L.R, x=L.e.x, all=L.share>=100, FULL=R.full||80, nm={B:"Basic 基础",C:"Core 核心",A:"Advanced 进阶"}, wt={B:R.wB,C:R.wC,A:R.wA};
  const bar=t=>x.tv[t]==null?"":`<div class="ln-row"><span>${nm[t]} <i class="muted">${wt[t]}%</i></span><div class="ln-bar"><i style="width:${Math.min(100,x.tv[t])}%"></i>${t!=="A"?`<em style="left:80%"></em>`:""}</div><b>${x.tv[t]}%</b></div>`;
  const tip={score:`learning score ${x.S} of ${FULL}`,basic:"basic tasks to 80% (spelling, facts…)",core:"core tasks to 80% (maths, reading, writing…)",acc:`${R.thrA}% right (now ${x.A==null?"no answers yet":x.A+"%"}; fixing mistakes helps)`};
  const tipZh={score:`学习分 ${x.S}/${FULL}`,basic:"基础必做到 80%（拼写、口算…）",core:"核心必做到 80%（数学、阅读、写作…）",acc:`正确率 ${R.thrA}%（现在 ${x.A==null?"还没答题":x.A+"%"}，改错题能提高）`};
  const weak=x.bl.filter(b=>b.a!=null&&b.a<R.qHi&&b.v<100).map(b=>(typeof MUST_ALL!=="undefined"&&MUST_ALL[b.k]?MUST_ALL[b.k].t:b.k==="chal"?"Challenge":b.k)+" "+b.a+"%").slice(0,3);
  const wait=L.e.share>L.share?`<div class="muted small">Checking your work… the new time shows within a few minutes. 正在核对，几分钟内更新。</div>`:"";
  return `<section class="card learn-card ${all?"all":""}">
    <div class="bn-head"><span class="bn-star">${all?"🎉":"📘"}</span><div class="bn-txt"><h2>Screen time today 今天的上网时间</h2>
      <div class="bn-big"><b>${L.cap}</b> of ${L.full} min</div></div></div>
    <div class="ln-row"><span><b>Learning score 学习分</b></span><div class="ln-bar"><i style="width:${Math.min(100,x.S)}%"></i><em style="left:${FULL}%"></em></div><b>${Math.round(x.S)}</b></div>
    ${bar("B")}${bar("C")}${bar("A")}
    <div class="muted small">Right first time 第一次就对: ${x.A1==null?"–":x.A1+"%"}${x.A!=null&&x.A!==x.A1?` · with fixes 改错后 ${x.A}%`:""}${weak.length?` · Practise more 还要多练: ${esc(weak.join(", "))}`:""}</div>
    ${bonusPartsHtml(x,L)}
    ${x.full?`<div class="bn-on" style="color:#22a06b">All your time (${L.full} min)${x.bonus?` and ${x.bonus} bonus min`:""}. Great learning! 全部时间${x.bonus?` + 奖励 ${x.bonus} 分钟`:""}，学得真好！</div>`
      :`<div class="bn-on" style="color:#b25e09">Now ${x.share}% of your time (${L.calcCap} min). For all of it: ${x.why.map(w=>tip[w]).join(", ")}. 现在 ${x.share}% 时间。要全部时间：${x.why.map(w=>tipZh[w]).join("，")}。</div>`}
    ${wait}
    ${learnRules(L)}
  </section>`;
}
function learnHtml(){
  const b=BONUS; if(b&&b.nolimit&&b.d===today()&&typeof Store!=="undefined"&&b.u===Store.user)return `<section class="card learn-card all">
    <div class="bn-head"><span class="bn-star">🎉</span><div class="bn-txt"><h2>No Limitation Day 今天是无限制日</h2>
      <div class="muted">No time limit and no must-do today. Enjoy! Normal rules come back tomorrow. 今天不限时，也没有必做，玩得开心！明天恢复平常的规则。</div></div></div>
  </section>`;
  const L=learnNow(); if(!L)return "";
  const R=L.R, e=L.e, all=L.share>=100, aTxt=L.a==null?"–":L.x?`${L.a2}%`:L.a+"%";
  if(L.none)return `<section class="card learn-card all"><div class="bn-head"><span class="bn-star">📗</span><div class="bn-txt"><h2>Screen time today 今天的上网时间</h2>
      <div class="bn-big"><b>${L.full}</b> of ${L.full} min</div><div class="muted">No must-do today, so you have all your normal time (no bonus today). 今天没有必做：全部正常时间（今天没有奖励）。</div></div></div></section>`;
  if(L.e.v===2)return learnHtml2(L);
  const aT=L.e.aT, need=[L.c<R.thrC?`finish ${R.thrC}% of the must-do (now ${L.c}%)`:"",aT==null||aT<R.thrA?`get ${R.thrA}% right (now ${aT==null?"no answers yet":aT+"%"}; fixing mistakes helps)`:""].filter(Boolean);
  const needZh=[L.c<R.thrC?`必做完成到 ${R.thrC}%（现在 ${L.c}%）`:"",aT==null||aT<R.thrA?`正确率到 ${R.thrA}%（现在 ${aT==null?"还没答题":aT+"%"}，改错题能提高）`:""].filter(Boolean);
  const wait=e.share>L.share?`<div class="muted small">Checking your work… the new time shows within a few minutes. 正在核对，几分钟内更新。</div>`:"";
  return `<section class="card learn-card ${all?"all":""}">
    <div class="bn-head"><span class="bn-star">${all?"🎉":"📘"}</span><div class="bn-txt"><h2>Screen time today 今天的上网时间</h2>
      <div class="bn-big"><b>${L.cap}</b> of ${L.full} min</div></div></div>
    <div class="ln-row"><span>Done 完成</span><div class="ln-bar"><i style="width:${Math.min(100,L.c)}%"></i><em style="left:${R.thrC}%"></em></div><b>${L.c}%</b></div>
    <div class="ln-row"><span>Right 正确</span><div class="ln-bar"><i style="width:${L.a==null?0:Math.min(100,L.x?L.a2:L.a)}%"></i><em style="left:${R.thrA}%"></em></div><b>${aTxt}</b></div>
    <div class="muted small">${L.done} of ${L.k} must-do finished${L.x?` · ${L.a}% right first time, ${L.a2}% after fixing ${L.x} mistake${L.x>1?"s":""}`:""}. 必做完成 ${L.done}/${L.k} 项${L.x?`，第一次 ${L.a}%，改错后 ${L.a2}%`:""}。</div>
    ${e.met?`<div class="bn-on" style="color:#22a06b">Reward score ${e.score}% → ${e.share}% of your time (${L.calcCap} min)${e.bonus?` and ${e.bonus} bonus min`:""}. 奖励分 ${e.score}% → ${e.share}% 时间（${L.calcCap} 分钟）${e.bonus?`+ 奖励 ${e.bonus} 分钟`:""}。</div>`
      :`<div class="bn-on" style="color:#b25e09">Half time only. To unlock more: ${need.join(" and ")}. 现在只有一半时间。要解锁：${needZh.join("，")}。</div>`}
    ${wait}
    <div class="muted small">Half the time to start. At ${R.thrC}% done and ${R.thrA}% right you get ${R.restore}% of your time and ${R.bonusMin} bonus min; the better the lower of the two, the more — 100% and 100% gives all ${L.full} min and ${R.bonusMax} bonus min.
      每天先有一半时间。完成 ${R.thrC}% 且正确 ${R.thrA}%：${R.restore}% 时间 + ${R.bonusMin} 分钟奖励；两个里低的那个越高越多，全做完全对 = 全部时间 + ${R.bonusMax} 分钟奖励。</div>
  </section>`;
}
function bonusBanner(){
  const b=BONUS; if(!b||typeof Store==="undefined"||b.u!==Store.user)return `<div id="bonusCard"></div>`;
  const t=b.today||{}, acc=t.acc!=null?` · ${t.acc}% right`:"";
  return `<div id="bonusCard">${learnHtml()}<section class="card bonus-card ${b.on?"on":""}">
    <div class="bn-head"><span class="bn-star">⭐</span><div class="bn-txt"><h2>Bonus time 奖励时间</h2>
      <div class="bn-big"><b>${b.bal}</b> min</div></div>
      ${b.on?`<button class="btn" data-bonus="off">Stop for now 先停下</button>`:b.bal>0?`<button class="btn primary" data-bonus="on">Use my bonus 用奖励时间</button>`:""}</div>
    ${b.on?`<div class="bn-on">The bonus is on: your screen time comes from the bonus now. 正在用奖励时间，不扣今天的时间。</div>`:""}
    ${b.msg?`<div class="bn-on">${esc(b.msg)}</div>`:""}
    <div class="muted small">Today: +${t.m||0} min earned${t.av?` (✈️ ${t.av} from aviation)`:""} · studied ${t.min||0} min${acc}.${t.avWait&&t.avAll?` ✈️ ${t.avAll} aviation min count once the must-do is 80% done.`:""} <span>今天攒了${t.m||0}分钟${t.av?`（航空知识 ${t.av} 分）`:""}，学了${t.min||0}分钟${t.acc!=null?`，正确率${t.acc}%`:""}。</span></div>
    ${(()=>{const L=learnNow();if(!L)return "";if(L.none)return `<div class="bn-on" style="color:#b25e09">No must-do today, so no bonus today. 今天没有必做，没有奖励。</div>`;return L.bonus>0?`<div class="bn-on" style="color:#22a06b">Bonus from today’s must-do: ${L.bonus} min. 今天必做挣的奖励：${L.bonus} 分钟。</div>`
      :+L.R.bv>=2?`<div class="bn-on" style="color:#b25e09">Bonus starts at a learning score of 60: up to ${L.R.bonusCap||40} min a day. 学习分到 60 就开始有奖励：一天最多 ${L.R.bonusCap||40} 分钟。</div>`
      :`<div class="bn-on" style="color:#b25e09">Bonus starts at ${L.R.thrC}% done and ${L.R.thrA}% right: ${L.R.bonusMin} to ${L.R.bonusMax} min a day. 必做完成 ${L.R.thrC}% 且正确 ${L.R.thrA}% 才有奖励：每天 ${L.R.bonusMin}–${L.R.bonusMax} 分钟。</div>`;})()}
  </section></div>`;
}
/* Shown when today's must-do is all done: what was earned today and how much is saved */
let bonusDoneAt=0;
function bonusDoneHtml(){
  const b=BONUS; if(!b||typeof Store==="undefined"||b.u!==Store.user)return `<div class="bonusDone" hidden></div>`;
  const t=b.today||{};
  return `<div class="bonusDone"><div class="bd-star">⭐</div><div><b>Bonus earned today: +${t.m||0} min</b> <span>今天攒了${t.m||0}分钟奖励。</span>
    <div>You have <b>${b.bal} min</b> bonus time saved. <span>奖励时间一共存了${b.bal}分钟。</span></div>
    <div class="muted small">Studied ${t.min||0} min${t.acc!=null?` · ${t.acc}% right`:""}. <span>今天学了${t.min||0}分钟${t.acc!=null?`，正确率${t.acc}%`:""}。</span></div>
    ${(()=>{const L=learnNow();return L?`<div><b>Screen time today: ${L.cap} of ${L.full} min${L.share>=100?" · all earned!":""}</b> <span>今天的上网时间：${L.cap}/${L.full} 分钟${L.share>=100?"，全部挣到了！":""}</span></div>`:"";})()}</div></div>`;
}
function bonusDone(){   // the study record is saved a few seconds after the last answer: ask again then
  if(Date.now()-bonusDoneAt>30e3){bonusDoneAt=Date.now();setTimeout(()=>bonusPing("",true),6000);setTimeout(()=>bonusPing("",true),20000);}
  return bonusDoneHtml();
}
function bonusPaint(){const e=document.getElementById("bonusCard");if(e)e.outerHTML=bonusBanner();
  document.querySelectorAll(".bonusDone").forEach(x=>{x.outerHTML=bonusDoneHtml();});}
document.addEventListener("click",e=>{const x=e.target.closest&&e.target.closest("[data-bonus]");if(!x)return;e.preventDefault();if(BONUS)BONUS.msg="";bonusPing(x.dataset.bonus);});
(function(){const s=document.createElement("style");s.textContent=`
.bonus-card{border:2px solid #f5c542;background:linear-gradient(135deg,#fffbea,#fff)}
.bonus-card.on{border-color:#22a06b;background:linear-gradient(135deg,#e9fbf1,#fff)}
.bn-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.bn-star{font-size:34px}.bn-txt{flex:1;min-width:140px}
.bonusDone{display:flex;gap:12px;align-items:center;margin:10px 0;padding:12px 14px;border-radius:14px;border:2px solid #f5c542;background:rgba(245,197,66,.12);text-align:left}.bd-star{font-size:34px}
.learn-card{border:2px solid #6aa7f5;background:linear-gradient(135deg,#eef5ff,#fff);margin-bottom:14px}.learn-card.all{border-color:#22a06b;background:linear-gradient(135deg,#e9fbf1,#fff)}
.ln-row{display:flex;align-items:center;gap:10px;margin:8px 0}.ln-row span{min-width:92px;font-size:14px}.ln-row>b{min-width:44px;text-align:right}
.ln-bar{position:relative;flex:1;height:12px;border-radius:6px;background:rgba(127,127,127,.2);overflow:hidden}.ln-bar em{position:absolute;top:0;bottom:0;width:2px;background:currentColor;opacity:.5}.ln-bar i{position:absolute;left:0;top:0;bottom:0;background:#f0a04b;border-radius:6px}.learn-card.all .ln-bar i{background:#22a06b}
.fix-card{border:2px solid #e8833a;background:linear-gradient(135deg,#fff4ea,#fff);margin-bottom:14px}.fx-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid rgba(127,127,127,.2)}.fx-ok{color:#22a06b;font-weight:700}
.fx-list{margin:8px 0}.fx-q{padding:8px 0;border-top:1px solid rgba(127,127,127,.2)}.fx-bad{color:#c62828}.fx-good{color:#1e8a5a;font-weight:600}
.bn-txt h2{margin:0}.bn-big{font-size:15px}.bn-big b{font-size:30px}.bn-on{margin:8px 0;font-weight:600;color:#137a4d}
@media (prefers-color-scheme:dark){.fix-card{background:none}.bonus-card{background:none}.bonus-card.on{background:none}.learn-card,.learn-card.all{background:none}}`;document.head.appendChild(s);})();
setInterval(()=>{if(document.visibilityState==="visible")bonusPing();},3*60e3);
/* Right after the record reaches the account, ask the screen-time system to read it again (a few seconds' wait so
   several quick answers make one request). Before, it was read only every 3 minutes while the page was open, so the
   last answers before she put the iPad down could be missing from the screen-time numbers. */
let bonusSaveT=0;
function bonusAfterSave(){clearTimeout(bonusSaveT);bonusSaveT=setTimeout(()=>{bonusLast=0;bonusPing();},4000);}
/* Studying on this page right now: tell the home router not to count this iPad's time
   and not to start the iPad break (only while the page is open and being used). */
function bonusHb(){
  if(typeof Store==="undefined"||!Store.user||!Store.pass||document.visibilityState!=="visible")return;
  if(typeof mustLastInput!=="undefined"&&Date.now()-mustLastInput>120e3)return;
  fetch(BONUS_API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({user:Store.user,pass:Store.pass,act:"hb"})}).catch(()=>{});
}
setInterval(bonusHb,45e3); setTimeout(bonusHb,3000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")setTimeout(bonusHb,1500);});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")setTimeout(bonusPing,4000);});
setTimeout(bonusPing,5000);

/* ===== Finish & fix (Today page, under the must-do card): every question not answered yet in today's question sets,
   and every wrong answer of today, each one tap away; with the screen time each can still win (same formula as the cloud). ===== */
const TD_SETS=["maths","chal","paper","test"];
function tdName(k){return k==="chal"?"Challenge questions ⭐ 挑战题":typeof MUST_ALL!=="undefined"&&MUST_ALL[k]?`${MUST_ALL[k].t} ${MUST_ALL[k].tz||""}`:k;}
function tdGain(mod){ // minutes more today if mod is done (0 when the cloud's rule is not known yet)
  let L=null,s=null; try{L=learnNow();s=mustScore();}catch(e){return 0;} if(!L||!L.e||L.e.v!==2||!s||!s.blocks)return 0;
  const bl=s.blocks.map(b=>Object.assign({},b)); mod(bl); const x=learnV2(bl,L.R);
  return Math.max(0,Math.round(L.full*(x.share-L.e.share)/100)+(x.bonus-(L.e.bonus||0)));
}
function tdSet(k,t){ // the questions of a fixed set: {ids, ans, open}
  if((k==="maths"||k==="chal")&&typeof dayOf==="function"){const d=dayOf(t);if(!d)return null;const ch=new Set(d.ch||[]),ex=new Set(d.ex||[]);
    return {ids:d.ids.filter(id=>(k==="chal")===ch.has(id)&&!ex.has(id)),ans:d.ans||{},q:true};}
  if(k==="paper"&&typeof ppKey==="function"&&typeof dayOf==="function"){const d=dayOf(ppKey(t));return d?{ids:d.ids,ans:d.ans||{}}:null;}
  if(k==="test"&&typeof cuGet==="function"){const d=cuGet(t);return d?{ids:d.ids,ans:d.ans||{}}:null;}
  return null;
}
const tdTxt=s=>{s=String(s||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();return s.length>110?s.slice(0,107)+"…":s;};
function todoHtml(){
  if(typeof Store==="undefined"||!Store.book||typeof mustScore!=="function")return "";
  let S=null; try{S=mustScore();}catch(e){return "";} if(!S||S.none)return "";
  const t=today(), items=S.blocks.filter(b=>!b.skip&&!b.opt).map(b=>b.k), plus=m=>m>0?`<span class="td-plus">up to +${m} min</span>`:"";
  // 1. questions not answered yet
  const sets=[];
  for(const k of TD_SETS){if(!items.includes(k))continue;const st=tdSet(k,t);
    if(!st||!st.ids.length){const b=S.blocks.find(x=>x.k===k);if(b&&!b.done&&k!=="chal"){const g=tdGain(bl=>{const y=bl.find(x=>x.k===k);if(y){y.p=1;y.done=1;y.n=15;y.r=15;}});
      sets.push(`<div class="td-grp"><div class="td-head"><div><b>${esc(tdName(k))}</b><div class="muted small">Not started yet · 还没开始 ${plus(g)}</div></div><button class="btn primary" data-tdgo="${k}">Start 开始</button></div></div>`);}continue;}
    const left=st.ids.filter(id=>!(id in st.ans));if(!left.length)continue;
    const g=tdGain(bl=>{const b=bl.find(x=>x.k===k);if(b){b.r=(+b.r||0)+left.length;b.n=(+b.n||0)+left.length;b.p=1;b.done=1;}});
    sets.push(`<div class="td-grp"><div class="td-head"><div><b>${esc(tdName(k))}</b><div class="muted small">${left.length} question${left.length>1?"s":""} not answered yet · 还有 ${left.length} 题没做 ${plus(g)}</div></div>
      <button class="btn primary" data-tdgo="${k}">Continue 继续</button></div>
      <div class="td-list">${left.map(id=>{const q=typeof MQ!=="undefined"?MQ[id]:null,i=st.ids.indexOf(id)+1;
        return `<button class="td-q" ${st.q?`data-tdq="${esc(id)}"`:`data-tdgo="${k}"`}><span class="td-n">${i}</span><span class="td-t">${esc(tdTxt(q&&q.q)||"Question "+i)}</span><span class="td-go">${ic("chevron")}</span></button>`;}).join("")}</div></div>`);}
  // 2. wrong answers today: the ones that win time back (must-do maths, test, test paper, formulas, shapes), each with its fix state
  const M=typeof MB==="function"?MB():null, H=((M&&M.hist)||{})[t]||[], lastBy={}; H.forEach(h=>{if(h&&h.q)lastBy[h.q]=h;});
  let F={}; try{F=fixToday(t);}catch(e){}
  const now=Date.now(), gap=typeof FIX_GAP!=="undefined"?FIX_GAP:10*60e3, wrong=[], seenQ=new Set();
  for(const k of Object.keys(F)){if(!items.includes(k)&&!(k==="maths"&&items.includes("chal")))continue;const f=F[k];
    const qs=Object.entries((M&&M.q)||{}).filter(([id,s])=>s&&s.wd===t&&s.wb===k).map(([id,s])=>{const q=(typeof MQ!=="undefined"&&MQ[id])||{},h=lastBy[q.q]||H.find(x=>x&&x.q===q.q&&!x.ok)||{};if(q.q)seenQ.add(q.q);
      const w=(+s.wt||0)+gap-now;return `<button class="td-q td-w ${s.cx?"fixed":""}" data-fixb="${k}"><span class="td-n">${s.cx?"✓":"✗"}</span><span class="td-t">${esc(tdTxt(q.q||id))}
        ${h.v!=null||h.a!=null?`<span class="td-ans">Your answer 你的答案: <b class="bad">${esc(String(h.v==null?"–":h.v))}</b> · Right answer 正确答案: <b class="good">${esc(String(h.a==null?"":h.a))}</b></span>`:""}</span>
        <span class="td-st">${s.cx?"Fixed 已改对":w>0?`In ${Math.ceil(w/60e3)} min`:"Fix now 去改"}</span></button>`;});
    if(typeof DFIX!=="undefined"&&DFIX.includes(k)){const D=((M&&M.log&&M.log["dfx:"+t])||{})[k]||{};
      for(const [id,e] of Object.entries(D)){if(!e)continue;const o=e.o||{},w=(+e.wt||0)+gap-now,
        txt=k==="words"?`Spell “${o.w||(B().words[id]||{}).w||id}”`:k==="units"?`Units: ${typeof UC_BY!=="undefined"&&UC_BY[o.k]&&typeof ucFact==="function"?ucFact(UC_BY[o.k]):o.k||id}`:o.q?`${o.q} = ?`:id;
        if(o.q)seenQ.add(o.q);
        qs.push(`<button class="td-q td-w ${e.cx?"fixed":""}" data-fixb="${k}"><span class="td-n">${e.cx?"✓":"✗"}</span><span class="td-t">${esc(tdTxt(txt))}${o.ans!=null&&!e.cx?``:o.ans!=null?`<span class="td-ans">Right answer 正确答案: <b class="good">${esc(String(o.ans))}</b></span>`:""}</span>
          <span class="td-st">${e.cx?"Fixed 已改对":w>0?`In ${Math.ceil(w/60e3)} min`:"Fix now 去改"}</span></button>`);}}
    if(k==="shapes"&&f.m)qs.push(`<button class="td-q td-w" data-fixb="shapes"><span class="td-n">✗</span><span class="td-t">${f.m-f.x} shape formula${f.m-f.x>1?"s":""} to try again</span><span class="td-st">${f.ready.length?"Fix now 去改":f.wait?`In ${Math.ceil(f.wait/60e3)} min`:"Fixed"}</span></button>`);
    if(!qs.length)continue; const todo=f.m-f.x;
    const g=todo?tdGain(bl=>{const b=bl.find(x=>x.k===k);if(b)b.x=Math.min((+b.x||0)+todo,(+b.n||0)-(+b.r||0));}):0;
    wrong.push(`<div class="td-grp"><div class="td-head"><div><b>${esc(tdName(k))}</b><div class="muted small">${f.m} wrong · ${f.x} fixed 已改对 ${plus(g)}</div></div>
      ${todo?(f.ready.length?`<button class="btn primary" data-fixb="${k}">Fix ${f.ready.length} now 去改</button>`:`<span class="muted small">Ready in ${Math.ceil(f.wait/60e3)} min</span>`):`<span class="fx-ok">✓ All fixed</span>`}</div>
      <div class="td-list">${qs.join("")}</div></div>`);}
  // 3. other wrong answers today (science, fractions, practice…): not fixed yet; practised in "Fix my mistakes"
  const other=H.filter(h=>h&&!h.ok&&h.q&&!seenQ.has(h.q)&&h.s!=="Aviation"&&!(h.t==="Units"&&F.units)&&!(lastBy[h.q]&&lastBy[h.q].ok)).filter((h,i,a)=>a.findIndex(x=>x.q===h.q)===i);
  const otherHtml=other.length?`<div class="td-grp"><div class="td-head"><div><b>Other wrong answers today 其他做错的题</b><div class="muted small">${other.length} to practise again · 再练一遍${items.includes("fix")?" (counts in “Fix my mistakes”)":""}</div></div>
      ${typeof openMistakes==="function"?`<button class="btn" data-tdmis="1">Practise 练习</button>`:""}</div>
      <div class="td-list">${other.slice(-30).reverse().map(h=>`<button class="td-q td-w" ${typeof openMistakes==="function"?`data-tdmis="1"`:""}><span class="td-n">✗</span><span class="td-t">${esc(tdTxt(h.q))}<span class="td-ans">Your answer 你的答案: <b class="bad">${esc(String(h.v==null?"–":h.v))}</b> · Right answer 正确答案: <b class="good">${esc(String(h.a||""))}</b></span></span><span class="td-st">Practise</span></button>`).join("")}</div></div>`:"";
  const nq=sets.length, nw=wrong.length||other.length;
  if(!nq&&!nw)return `<section class="card todo-card"><div class="bn-head"><span class="bn-star">✅</span><div class="bn-txt"><h2>Finish &amp; fix 做完和改错</h2><div class="muted">No questions left and no mistakes waiting today. 今天没有没做的题，也没有要改的错题。</div></div></div></section>`;
  return `<section class="card todo-card" id="todoCard"><div class="bn-head"><span class="bn-star">📝</span><div class="bn-txt"><h2>Finish &amp; fix 做完和改错</h2>
    <div class="muted">Tap any question to open it. Finishing these and fixing mistakes earns more screen time. 点题目就能打开。做完这些、改对错题，就能多挣上网时间。</div></div></div>
    ${nq?`<h3 class="td-sec">Not done yet 还没做的题</h3>${sets.join("")}`:""}
    ${nw?`<h3 class="td-sec">Wrong answers 做错的题</h3><div class="muted small">A fix counts when you solve a similar question by yourself, at least 10 minutes after the mistake. 隔 10 分钟以上，自己做对一道同类题才算改对。</div>${wrong.join("")}${otherHtml}`:""}
  </section>`;
}
document.addEventListener("click",e=>{const x=e.target.closest&&e.target.closest("[data-tdq],[data-tdgo],[data-tdmis]");if(!x)return;e.preventDefault();
  if(x.dataset.tdq){const t=today(),d=dailySet(t);return openMaths({kind:"day",date:t,ids:d.ids,at:x.dataset.tdq});}
  if(x.dataset.tdgo){if(typeof mustLaunch==="function")return mustLaunch(x.dataset.tdgo);}
  if(x.dataset.tdmis&&typeof openMistakes==="function")return openMistakes();});
