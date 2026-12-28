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
    if(j&&j.kid){BONUS=Object.assign(j,{u:Store.user,d:today()});if(j.error==="empty")BONUS.msg="Not enough bonus yet. 奖励时间还不够。";}
    else if(j&&(j.error==="off"||j.error==="nokid"||j.error==="login"))BONUS=null;
    try{localStorage.setItem("ws_bonus",JSON.stringify(BONUS));}catch(e){}
  }catch(e){}
  bonusBusy=false; bonusPaint();
}
/* Learning first (home screen time): the day starts with half the screen time. The other half comes from today's
   must-do: how much is done (80% done = all of it) times how many answers are right (80% right = all of it, under 50% = none).
   Full time with 80%+ done and 80%+ right. Bonus minutes start at 80% done and 80% right: up to max × done × right.
   The home cloud sends the rule and today's full minutes (b.learn); completion and accuracy are worked out on this page
   (mustScore in must.js), so the bar moves as soon as work is done. */
function learnNow(){
  const b=BONUS; if(!b||typeof Store==="undefined"||b.u!==Store.user||b.d!==today())return null;
  const L=b.learn; if(!L||!L.on||L.free||L.full==null)return null;
  let s=null; if(typeof mustScore==="function"){try{s=mustScore();}catch(e){}}
  const c=s?s.c:(+L.c||0), a=s?s.a:L.a, none=s?!!s.none:!!L.none;
  const cl=x=>Math.max(0,Math.min(1,x)), cf=cl(c/(L.cFull||80)), af=a==null?0:cl((a-(L.aFloor??50))/((L.aFull||80)-(L.aFloor??50)));
  const share=Math.max(+L.share||0,none?100:Math.round(L.min+(100-L.min)*cf*af));
  return {c,a,none,share,cFull:L.cFull||80,aFull:L.aFull||80,bC:L.bC??80,bA:L.bA??80,full:L.full,cap:Math.round(L.full*share/100)};
}
function learnHtml(){
  const L=learnNow(); if(!L)return "";
  const all=L.share>=100, cOk=L.c>=L.cFull, aOk=L.a!=null&&L.a>=L.aFull;
  const need=all?"":[!cOk?`finish ${L.cFull}% of the must-do (now ${L.c}%)`:"",!aOk?`get ${L.aFull}% right (now ${L.a==null?"no answers yet":L.a+"%"})`:""].filter(Boolean).join(" and ");
  const needZh=all?"":[!cOk?`必做完成到 ${L.cFull}%（现在 ${L.c}%）`:"",!aOk?`正确率到 ${L.aFull}%（现在 ${L.a==null?"还没答题":L.a+"%"}）`:""].filter(Boolean).join("，");
  return `<section class="card learn-card ${all?"all":""}">
    <div class="bn-head"><span class="bn-star">${all?"🎉":"📘"}</span><div class="bn-txt"><h2>Screen time today 今天的上网时间</h2>
      <div class="bn-big"><b>${L.cap}</b> of ${L.full} min</div></div></div>
    <div class="ln-row"><span>Done 完成</span><div class="ln-bar"><i style="width:${Math.min(100,L.c/L.cFull*100)}%"></i></div><b>${L.c}%</b></div>
    <div class="ln-row"><span>Right 正确</span><div class="ln-bar"><i style="width:${L.a==null?0:Math.min(100,L.a/L.aFull*100)}%"></i></div><b>${L.a==null?"–":L.a+"%"}</b></div>
    <div class="muted small">${all?`You have earned all ${L.full} minutes. Well done!`:`To get all ${L.full} minutes: ${need}.`}
      <span>${all?`全部 ${L.full} 分钟都挣到了，真棒！`:`要拿到全部 ${L.full} 分钟：${needZh}。`}</span></div>
    <div class="muted small">Half the time to start. The rest comes from finishing the must-do and getting answers right: ${L.cFull}% done and ${L.aFull}% right gives it all. 每天先有一半时间，另一半看必做完成多少、对多少：完成 ${L.cFull}% 且正确率 ${L.aFull}% 就全有。</div>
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
    ${(()=>{const L=learnNow();if(!L||L.none)return "";const ok=L.c>=L.bC&&L.a!=null&&L.a>=L.bA,m=ok?Math.round((b.max||30)*L.c/100*L.a/100):0;
      return ok?`<div class="bn-on" style="color:#22a06b">Bonus today: ${m} min (${L.c}% done × ${L.a}% right). 今天的奖励：${m} 分钟。</div>`
        :`<div class="bn-on" style="color:#b25e09">Bonus starts at ${L.bC}% done and ${L.bA}% right (now ${L.c}% and ${L.a==null?"–":L.a+"%"}). 必做完成 ${L.bC}% 且正确率 ${L.bA}% 才开始攒奖励。</div>`;})()}
    <div class="muted small">The more you finish and the more you get right, the more bonus you get · up to ${b.max||30} a day. 完成越多、对得越多，奖励越多，每天最多 ${b.max||30} 分钟。</div>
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
.ln-row{display:flex;align-items:center;gap:10px;margin:8px 0}.ln-row span{min-width:92px;font-size:14px}.ln-row b{min-width:44px;text-align:right}
.ln-bar{position:relative;flex:1;height:12px;border-radius:6px;background:rgba(127,127,127,.2);overflow:hidden}.ln-bar i{position:absolute;left:0;top:0;bottom:0;background:#f0a04b;border-radius:6px}.learn-card.all .ln-bar i{background:#22a06b}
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
