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
    if(j&&j.kid){BONUS=Object.assign(j,{u:Store.user});if(j.error==="empty")BONUS.msg="Not enough bonus yet. 奖励时间还不够。";}
    else if(j&&(j.error==="off"||j.error==="nokid"||j.error==="login"))BONUS=null;
    try{localStorage.setItem("ws_bonus",JSON.stringify(BONUS));}catch(e){}
  }catch(e){}
  bonusBusy=false; bonusPaint();
}
function bonusBanner(){
  const b=BONUS; if(!b||typeof Store==="undefined"||b.u!==Store.user)return `<div id="bonusCard"></div>`;
  const t=b.today||{}, acc=t.acc!=null?` · ${t.acc}% right`:"";
  return `<div id="bonusCard"><section class="card bonus-card ${b.on?"on":""}">
    <div class="bn-head"><span class="bn-star">⭐</span><div class="bn-txt"><h2>Bonus time 奖励时间</h2>
      <div class="bn-big"><b>${b.bal}</b> min</div></div>
      ${b.on?`<button class="btn" data-bonus="off">Stop for now 先停下</button>`:b.bal>0?`<button class="btn primary" data-bonus="on">Use my bonus 用奖励时间</button>`:""}</div>
    ${b.on?`<div class="bn-on">The bonus is on: your screen time comes from the bonus now. 正在用奖励时间，不扣今天的时间。</div>`:""}
    ${b.msg?`<div class="bn-on">${esc(b.msg)}</div>`:""}
    <div class="muted small">Today: +${t.m||0} min earned · studied ${t.min||0} min${acc}. <span>今天攒了${t.m||0}分钟，学了${t.min||0}分钟${t.acc!=null?`，正确率${t.acc}%`:""}。</span></div>
    <div class="muted small">Study ${b.per||3} min = 1 bonus min · 90%+ right gets the most · up to ${b.max||30} a day. 学 ${b.per||3} 分钟攒 1 分钟，正确率越高攒得越多，每天最多 ${b.max||30} 分钟。</div>
  </section></div>`;
}
/* Shown when today's must-do is all done: what was earned today and how much is saved */
let bonusDoneAt=0;
function bonusDoneHtml(){
  const b=BONUS; if(!b||typeof Store==="undefined"||b.u!==Store.user)return `<div class="bonusDone" hidden></div>`;
  const t=b.today||{};
  return `<div class="bonusDone"><div class="bd-star">⭐</div><div><b>Bonus earned today: +${t.m||0} min</b> <span>今天攒了${t.m||0}分钟奖励。</span>
    <div>You have <b>${b.bal} min</b> bonus time saved. <span>奖励时间一共存了${b.bal}分钟。</span></div>
    <div class="muted small">Studied ${t.min||0} min${t.acc!=null?` · ${t.acc}% right`:""}. <span>今天学了${t.min||0}分钟${t.acc!=null?`，正确率${t.acc}%`:""}。</span></div></div></div>`;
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
.bn-txt h2{margin:0}.bn-big{font-size:15px}.bn-big b{font-size:30px}.bn-on{margin:8px 0;font-weight:600;color:#137a4d}
@media (prefers-color-scheme:dark){.bonus-card{background:none}.bonus-card.on{background:none}}`;document.head.appendChild(s);})();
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
