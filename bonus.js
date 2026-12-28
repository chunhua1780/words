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
    if(j&&j.kid){BONUS=Object.assign(j,{u:Store.user,d:today()});if(j.error==="empty")BONUS.msg="Not enough bonus yet. 奖励时间还不够。";}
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
function learnCalc(R,c,a,none){
  const e={met:false,score:null,P:0,share:R.base,bonus:0};
  if(none){e.share=100;return e;} // a normal day with no must-do set: all the normal time, no bonus
  if(a==null)return e; e.score=Math.min(c,a); if(c<R.thrC||a<R.thrA)return e;
  const T=Math.max(R.thrC,R.thrA); e.met=true; e.P=Math.round(Math.max(0,Math.min(1,(e.score-T)/Math.max(1,100-T)))*1000)/1000;
  e.share=Math.round((R.restore+(100-R.restore)*e.P)*10)/10; e.bonus=Math.min(R.bonusMax,Math.round(R.bonusMin+(R.bonusMax-R.bonusMin)*e.P)); return e;
}
function learnNow(){
  const b=BONUS; if(!b||typeof Store==="undefined"||b.u!==Store.user||b.d!==today())return null;
  const L=b.learn; if(!L||!L.on||!L.rule||L.free||L.full==null)return null;
  let s=null; if(typeof mustScore==="function"){try{s=mustScore();}catch(e){}}
  const c=s?s.c:(+L.c||0), a=s?s.a:L.a, none=s?!!s.none:!!L.none, R=L.rule, e=learnCalc(R,c,a,none);
  return {R,c,a,none,e,k:s?s.k:L.k,done:s?s.done:L.done,share:+L.share,bonus:+L.bonus||0,full:L.full,cap:Math.round(L.full*(+L.share)/100),
    calcCap:Math.round(L.full*e.share/100)};
}
function learnHtml(){
  const b=BONUS; if(b&&b.nolimit&&b.d===today()&&typeof Store!=="undefined"&&b.u===Store.user)return `<section class="card learn-card all">
    <div class="bn-head"><span class="bn-star">🎉</span><div class="bn-txt"><h2>No Limitation Day 今天是无限制日</h2>
      <div class="muted">No time limit and no must-do today. Enjoy! Normal rules come back tomorrow. 今天不限时，也没有必做，玩得开心！明天恢复平常的规则。</div></div></div>
  </section>`;
  const L=learnNow(); if(!L)return "";
  const R=L.R, e=L.e, all=L.share>=100, aTxt=L.a==null?"–":L.a+"%";
  if(L.none)return `<section class="card learn-card all"><div class="bn-head"><span class="bn-star">📗</span><div class="bn-txt"><h2>Screen time today 今天的上网时间</h2>
      <div class="bn-big"><b>${L.full}</b> of ${L.full} min</div><div class="muted">No must-do today, so you have all your normal time (no bonus today). 今天没有必做：全部正常时间（今天没有奖励）。</div></div></div></section>`;
  const need=[L.c<R.thrC?`finish ${R.thrC}% of the must-do (now ${L.c}%)`:"",L.a==null||L.a<R.thrA?`get ${R.thrA}% right (now ${L.a==null?"no answers yet":L.a+"%"})`:""].filter(Boolean);
  const needZh=[L.c<R.thrC?`必做完成到 ${R.thrC}%（现在 ${L.c}%）`:"",L.a==null||L.a<R.thrA?`正确率到 ${R.thrA}%（现在 ${L.a==null?"还没答题":L.a+"%"}）`:""].filter(Boolean);
  const wait=e.share>L.share?`<div class="muted small">Checking your work… the new time shows within a few minutes. 正在核对，几分钟内更新。</div>`:"";
  return `<section class="card learn-card ${all?"all":""}">
    <div class="bn-head"><span class="bn-star">${all?"🎉":"📘"}</span><div class="bn-txt"><h2>Screen time today 今天的上网时间</h2>
      <div class="bn-big"><b>${L.cap}</b> of ${L.full} min</div></div></div>
    <div class="ln-row"><span>Done 完成</span><div class="ln-bar"><i style="width:${Math.min(100,L.c)}%"></i><em style="left:${R.thrC}%"></em></div><b>${L.c}%</b></div>
    <div class="ln-row"><span>Right 正确</span><div class="ln-bar"><i style="width:${L.a==null?0:Math.min(100,L.a)}%"></i><em style="left:${R.thrA}%"></em></div><b>${aTxt}</b></div>
    <div class="muted small">${L.done} of ${L.k} must-do finished · 必做完成 ${L.done}/${L.k} 项</div>
    ${e.met?`<div class="bn-on" style="color:#22a06b">Reward score ${e.score}% → ${e.share}% of your time (${L.calcCap} min) and ${e.bonus} bonus min. 奖励分 ${e.score}% → ${e.share}% 时间（${L.calcCap} 分钟）+ 奖励 ${e.bonus} 分钟。</div>`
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
    <div class="muted small">Today: +${t.m||0} min earned · studied ${t.min||0} min${acc}. <span>今天攒了${t.m||0}分钟，学了${t.min||0}分钟${t.acc!=null?`，正确率${t.acc}%`:""}。</span></div>
    ${(()=>{const L=learnNow();if(!L)return "";if(L.none)return `<div class="bn-on" style="color:#b25e09">No must-do today, so no bonus today. 今天没有必做，没有奖励。</div>`;return L.bonus>0?`<div class="bn-on" style="color:#22a06b">Bonus from today’s must-do: ${L.bonus} min. 今天必做挣的奖励：${L.bonus} 分钟。</div>`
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
.bn-txt h2{margin:0}.bn-big{font-size:15px}.bn-big b{font-size:30px}.bn-on{margin:8px 0;font-weight:600;color:#137a4d}
@media (prefers-color-scheme:dark){.bonus-card{background:none}.bonus-card.on{background:none}.learn-card,.learn-card.all{background:none}}`;document.head.appendChild(s);})();
setInterval(()=>{if(document.visibilityState==="visible")bonusPing();},3*60e3);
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
