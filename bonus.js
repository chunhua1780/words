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
async function bonusPing(act){
  if(typeof Store==="undefined"||!Store.user||!Store.pass)return;
  if(!act&&(bonusBusy||Date.now()-bonusLast<60e3))return;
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
  const t=b.today||{}, acc=t.acc!=null?` · ${t.acc}% right 正确率`:"";
  return `<div id="bonusCard"><section class="card bonus-card ${b.on?"on":""}">
    <div class="bn-head"><span class="bn-star">⭐</span><div class="bn-txt"><h2>Bonus time 奖励时间</h2>
      <div class="bn-big"><b>${b.bal}</b> min 分钟</div></div>
      ${b.on?`<button class="btn" data-bonus="off">Stop for now 先停下</button>`:b.bal>0?`<button class="btn primary" data-bonus="on">Use my bonus 用奖励时间</button>`:""}</div>
    ${b.on?`<div class="bn-on">The bonus is on: your screen time comes from the bonus now. 正在用奖励时间，不扣今天的时间。</div>`:""}
    ${b.msg?`<div class="bn-on">${esc(b.msg)}</div>`:""}
    <div class="muted small">Today 今天: +${t.m||0} min earned 攒了 · studied ${t.min||0} min 学了${acc}</div>
    <div class="muted small">Study ${b.per||3} min = 1 bonus min · 90%+ right gets the most · up to ${b.max||30} a day. 学 ${b.per||3} 分钟攒 1 分钟，正确率越高攒得越多，每天最多 ${b.max||30} 分钟。</div>
  </section></div>`;
}
function bonusPaint(){const e=document.getElementById("bonusCard");if(e)e.outerHTML=bonusBanner();}
document.addEventListener("click",e=>{const x=e.target.closest&&e.target.closest("[data-bonus]");if(!x)return;e.preventDefault();if(BONUS)BONUS.msg="";bonusPing(x.dataset.bonus);});
(function(){const s=document.createElement("style");s.textContent=`
.bonus-card{border:2px solid #f5c542;background:linear-gradient(135deg,#fffbea,#fff)}
.bonus-card.on{border-color:#22a06b;background:linear-gradient(135deg,#e9fbf1,#fff)}
.bn-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.bn-star{font-size:34px}.bn-txt{flex:1;min-width:140px}
.bn-txt h2{margin:0}.bn-big{font-size:15px}.bn-big b{font-size:30px}.bn-on{margin:8px 0;font-weight:600;color:#137a4d}
@media (prefers-color-scheme:dark){.bonus-card{background:none}.bonus-card.on{background:none}}`;document.head.appendChild(s);})();
setInterval(()=>{if(document.visibilityState==="visible")bonusPing();},3*60e3);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")setTimeout(bonusPing,4000);});
setTimeout(bonusPing,5000);
