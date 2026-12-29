/* ================= Learning engine · 学懂，不只是做完 =================
   Shared by both study sites (the same file in each repo). Loaded after maths.js, before must.js.
   1. Why it went wrong (diagnose): a wrong answer is compared with the right one to find the likely cause:
      wrong sign, ×10/×100 slip (place value, decimal point, units), digits swapped, the wrong operation,
      stopped one step early, a number copied from the question, a rounding slip, a fraction not simplified,
      upside down or with the denominators added, a small slip in the working, or far off (no estimate).
      The player shows the cause, the key idea of that type of question and the worked steps, and offers
      a similar question to try straight away. The cause is saved with the answer (hist dg) for the parent page.
   2. Spaced review (Leitner boxes): a question that was ever wrong comes back after 1, 3, 7, 16 and 35 days
      while it keeps being remembered; a wrong answer sends it back to the start. Due ones go into the daily set.
   3. A real second chance (must.js "Fix today's mistakes"): she is not given the same question to repeat but a
      similar one (same type, new numbers, or another question of the same objective), after first looking at the
      worked example of the one she got wrong. Getting the new one right shows she understands the method. */
"use strict";
const SRS_INT=[1,3,7,16,35];
const DG={
  sign:   ["Right size, wrong sign. Ask yourself first: should the answer be positive or negative?","大小对了，正负号错了。先想一想：答案应该是正数还是负数？"],
  place:  ["The digits are right but the size is 10, 100 or 1000 times out. Check the decimal point, the place value and any units.","数字对了，但大小差了 10、100 或 1000 倍。检查小数点、数位和单位换算。"],
  swap:   ["The right digits in the wrong order. Write the numbers carefully and check each place.","数字对了，顺序错了。写数时一位一位地核对。"],
  op:     ["It looks like you worked out {did}. Read the question again: which operation does it really ask for? Underline the key words.","看起来你算的是 {did}。再读一遍题目：到底要用哪种运算？把关键词划出来。"],
  early:  ["{v} is a step on the way, not the end. You stopped one step early: read what the question finally asks for.","{v} 只是中间一步，不是最后答案。再读题，看最后要求的是什么。"],
  copy:   ["That number is already in the question. The answer is something you work out from the numbers.","这个数题目里本来就有。答案要用题目里的数算出来。"],
  round:  ["Rounding slip. Look at the digit just after the place you round to: 5 or more rounds up, 4 or less stays.","四舍五入出错。看要保留的那一位后面的数字：5 及以上进一，4 及以下舍去。"],
  simp:   ["The value is right but not in its simplest form. Divide the top and bottom by their highest common factor.","数值对了，但不是最简分数。分子分母同时除以最大公因数。"],
  recip:  ["Upside down: the numerator and the denominator have swapped places.","分子和分母写反了。"],
  fracadd:["You added the denominators too. Make the denominators the same first, then add only the numerators.","你把分母也加了。先通分，然后只加分子。"],
  close:  ["Very close, so the method is probably right. A small slip happened in the working: check each step, or check with the inverse operation.","非常接近，方法可能是对的，计算中某一步出了小错。一步步检查，或者用逆运算验算。"],
  far:    ["A long way from the answer. Estimate first (round the numbers) so you can see whether an answer makes sense.","和答案差得很远。先估算（把数取整）一下，看答案是否合理。"],
  choice: ["That choice is a common trap. Test each option against the key idea and rule the wrong ones out one by one.","这个选项是常见的陷阱。用关键知识点逐个检验选项，把错的排除掉。"],
  step:   ["Compare your working with the steps below. The first step where yours goes differently is the part to practise.","把你的做法和下面的步骤对比，第一个不一样的地方就是要练的地方。"],
};
const dgNum=s=>{s=String(s==null?"":s).replace(/[−–]/g,"-").replace(/[£$,%°\s]/g,"").replace(/[a-zA-Z²³]+$/,"");return /^-?(\d+\.?\d*|\.\d+)$/.test(s)?parseFloat(s):null;};
const dgFr=s=>{const m=String(s==null?"":s).replace(/[−–]/g,"-").trim().match(/^(-?\d+)?\s*(\d+)\/(\d+)$/);if(!m)return null;const w=+(m[1]||0),n=+m[2],d=+m[3];if(!d)return null;
  return m[1]&&String(s).includes(" ")?{n:Math.abs(w)*d+n,d,s:w<0?-1:1,v:(w<0?-1:1)*(Math.abs(w)+n/d)}:{n:m[1]?+m[1]:n,d:m[1]?n:d,s:1,v:(m[1]?+m[1]:n)/(m[1]?n:d)}};
const dgEq=(x,y)=>Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(y));
const dgOps={"+":"the sum","−":"the difference","×":"the product","÷":"the division"}, dgOpsZh={"+":"加法","−":"减法","×":"乘法","÷":"除法"};
function dgAnswerOf(q){if(!q)return null;if(q.k==="c")return null;const a=typeof showAns==="function"?showAns(q):q.a;return a;}
/* the likely cause of a wrong answer v to question q: {code, en, zh} */
function diagnose(q,v){
  const out=(code,x={})=>{const d=DG[code]||DG.step;let en=d[0],zh=d[1];for(const [k,val] of Object.entries(x)){en=en.split("{"+k+"}").join(val);zh=zh.split("{"+k+"}").join(x[k+"Zh"]||val);}return {code,en,zh};};
  if(!q)return out("step");
  if(q.k==="c"){if(q.why&&q.why[v])return {code:"choice",en:q.why[v],zh:(q.whyZh||[])[v]||""};return out("choice");}
  const A=dgAnswerOf(q), af=dgFr(A), vf=dgFr(v), a=af?af.v:dgNum(A), x=vf?vf.v:dgNum(v);
  if(af&&vf){
    if(dgEq(af.v,vf.v))return out("simp");
    if(vf.n===af.d&&vf.d===af.n)return out("recip");
    const fr=[...String(q.q||"").matchAll(/(\d+)\/(\d+)/g)].map(m=>[+m[1],+m[2]]);
    if(fr.length>=2&&/\+|add|sum|total/i.test(q.q)&&vf.n===fr[0][0]+fr[1][0]&&vf.d===fr[0][1]+fr[1][1])return out("fracadd");
  }
  if(a==null||x==null)return out("step");
  if(a!==0&&dgEq(x,-a))return out("sign");
  for(const p of [10,100,1000])if(a!==0&&(dgEq(x,a*p)||dgEq(x,a/p)))return out("place");
  const ds=s=>String(Math.abs(s)).replace(/\D/g,"").split("").sort().join("");
  if(String(Math.abs(x))!==String(Math.abs(a))&&String(Math.abs(a)).length>=2&&ds(x)===ds(a))return out("swap");
  const nums=[...String(q.q||"").replace(/(\d),(?=\d{3})/g,"$1").matchAll(/\d+(\.\d+)?/g)].map(m=>+m[0]).slice(0,6);
  if(/round|nearest/i.test(q.q||"")){const pl=[1,10,100,1000,.1,.01].find(p=>Math.abs(Math.abs(x-a)-p)<1e-9);if(pl)return out("round");}
  if(nums.includes(x)&&!nums.includes(a))return out("copy");
  const steps=typeof stepsFor==="function"?stepsFor(q):[];
  const stepNums=steps.slice(0,-1).flatMap(s=>[...String(s).replace(/(\d),(?=\d{3})/g,"$1").matchAll(/=\s*£?(-?\d+(\.\d+)?)/g)].map(m=>+m[1]));
  if(stepNums.some(n=>dgEq(n,x)))return out("early",{v:String(v)});
  for(let i=0;i<nums.length;i++)for(let j=0;j<nums.length;j++){if(i===j)continue;const p=nums[i],r=nums[j];
    for(const [op,f] of [["+",p+r],["−",p-r],["×",p*r],["÷",r?p/r:NaN]]){if(i>j&&(op==="+"||op==="×"))continue;
      if(Number.isFinite(f)&&dgEq(f,x)&&!dgEq(f,a))return out("op",{did:`${p} ${op} ${r} = ${+f.toFixed(4)}`,didZh:`${dgOpsZh[op]} ${p} ${op} ${r} = ${+f.toFixed(4)}`});}}
  const rel=Math.abs(x-a)/Math.max(1,Math.abs(a));
  if(Math.abs(x-a)<=1||rel<=.05)return out("close");
  if(rel>=3||(a!==0&&Math.abs(x/a)<.25))return out("far");
  return out("step");
}
const dgText=code=>DG[code]?{en:DG[code][0].replace(/\{[a-z]+\}/g,"…"),zh:DG[code][1].replace(/\{[a-z]+\}/g,"…")}:null;
/* the key idea of a type of question: the lesson name if there is one, its objective, and the first step of the method */
function conceptOf(q){
  const L=typeof lessonFor==="function"?lessonFor(q):null, name=(L&&typeof LS_NAME!=="undefined"&&LS_NAME[L.k])||q.o||q.t||"";
  const st=typeof stepsFor==="function"?stepsFor(q):[]; return {name,idea:st.length>1?st[0]:""};
}
const lEsc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* the box under a wrong answer. full = the answer has been shown (after the second try): with the key idea and "try one like it" */
function whyHtml(q,v,full){
  if(!q||v==null||v==="")return "";
  const d=diagnose(q,v); if(!full&&(d.code==="step"||d.code==="choice"||d.code==="close"))return ""; // before the 2nd try: only a hint that does not give the answer away
  const c=full?conceptOf(q):null, tw=full&&typeof MS!=="undefined"&&MS&&MS.kind!=="test"&&!MS.tfix&&!(MS.twin&&MS.twin[q.id]>=2);
  return `<div class="why-box"><div class="why-h">🔍 ${full?"Why it went wrong":"A clue"} <span class="muted small">${full?"为什么错":"提示"}</span></div>
    <div>${lEsc(d.en)}</div>${d.zh?`<div class="muted small">${lEsc(d.zh)}</div>`:""}
    ${c&&(c.name||c.idea)?`<div class="why-h" style="margin-top:8px">💡 Key idea <span class="muted small">关键知识点</span></div><div>${c.name?`<b>${lEsc(c.name)}</b>${c.idea?": ":""}`:""}${lEsc(c.idea)}</div>`:""}
    ${tw?`<button class="btn sm" data-twin style="margin-top:8px">↻ Try one like it now · 再练一道同类题</button>`:""}</div>`;
}
const LEARN_CSS=`.why-box{background:#fff8e6;border:1px solid #f1d18a;border-radius:12px;padding:10px 12px;margin:10px 0;line-height:1.45;text-align:left}
.why-h{font-weight:700;margin-bottom:2px}.fx-ex{background:#eef5ff;border:1px solid #b9d3f5;border-radius:12px;padding:10px 12px;margin:0 0 12px;text-align:left;line-height:1.45}
.fx-ex summary{font-weight:700;cursor:pointer}.fx-ex ol{margin:6px 0 0 18px;padding:0}.fx-why{color:#8a5a00}`;
(function(){try{const s=document.createElement("style");s.textContent=LEARN_CSS;document.head.appendChild(s);}catch(e){}})();
/* "Try one like it now": a similar question goes in next (not part of the daily 20, so it does not change its marks) */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-twin]");if(!b||typeof MS==="undefined"||!MS)return;e.preventDefault();
  const q=MQ[MS.ids[MS.i]]; if(!q||typeof similarQ!=="function")return; const id=similarQ(q);
  if(!id){if(typeof toast==="function")toast("No similar question for this one yet. 这题暂时没有同类题。");return;}
  MS.twin=MS.twin||{}; MS.twin[id]=(MS.twin[q.id]||0)+1; MS.ids.splice(MS.i+1,0,id); if(typeof nextQ==="function")nextQ();});

/* ---------- spaced review ---------- */
/* called by record() in maths.js after every answer: s0 = the record before this answer */
function learnTag(q,key,ok,hp,s0){
  if(hp||(typeof mEx==="function"&&mEx(q))||!key||/^(p:|f:|fl:|w:|ct:|uc:|av:)/.test(key))return;
  const M=MB(),o=M.q[key],t=today(); if(!o)return;
  if(s0){if(s0.bx!=null&&o.bx==null)o.bx=s0.bx;if(s0.due&&!o.due)o.due=s0.due;}
  if(!ok){o.bx=0;o.due=addDays(t,SRS_INT[0]);return;}
  if(!o.wr)return;                                   // never wrong: already known, no need to schedule
  if(o.bx==null){o.bx=1;o.due=addDays(t,SRS_INT[1]);return;}
  if(!o.due||t>=o.due){o.bx=Math.min((o.bx||0)+1,SRS_INT.length-1);o.due=addDays(t,SRS_INT[o.bx]);} // remembered when due: a longer gap next time
}
/* questions due for review on date (right last time, due now), oldest due first */
function srsDue(date,n,skip=[]){
  const st=MB().q, out=[];
  for(const [id,s] of Object.entries(st)){
    if(!s||s.ok!==true||!MQ[id]||id.startsWith("w:")||skip.includes(id)||(s.last||"")>=date)continue;
    if(typeof isPrimary==="function"&&isPrimary(MQ[id]))continue;
    const due=s.due||(s.fx&&!s.cf?addDays(s.fx,6):null); if(due&&due<=date)out.push([id,due]);
  }
  return out.sort((a,b)=>a[1]<b[1]?-1:1).slice(0,n).map(x=>x[0]);
}
/* how her learning is going: in review (boxes 0-3), secure (box 4: remembered after 16+ days) */
function srsStats(){const st=MB().q,o={learning:0,secure:0,due:0},t=today();
  for(const [id,s] of Object.entries(st)){if(!s||s.bx==null)continue;if(s.bx>=4&&s.ok)o.secure++;else o.learning++;if(s.ok&&s.due&&s.due<=t)o.due++;}return o;}

/* ---------- a real second chance: a similar question, not the same one ---------- */
const FIXMAP={}; // variant id -> the mistake it corrects
function fixVariant(id){
  const q=MQ[id]; if(!q)return id; const st=MB().q, t=today(), g=q.gen||q.pg||"";
  try{let nq=null;
    if(g&&typeof PAPER_BY!=="undefined"&&PAPER_BY[g])for(let i=0;i<40&&!nq;i++){const x=PAPER_BY[g].gen();if(x&&x.q!==q.q&&!(x.k==="n"&&!Number.isFinite(x.a)))nq=x;}
    else if(g.startsWith("fm-")&&typeof fmQuestion==="function"&&typeof FM_BY!=="undefined"&&FM_BY[g.slice(3)])for(let i=0;i<20&&!nq;i++){const x=fmQuestion(FM_BY[g.slice(3)]);if(x&&x.q!==q.q)nq=x;}
    if(nq){const nid="g:fv:"+Date.now().toString(36)+Math.floor(Math.random()*1e5);MQ[nid]={...nq,id:nid,gen:g};FIXMAP[nid]=id;return nid;}
  }catch(e){}
  if(typeof MATHS!=="undefined"&&q.o&&!g){
    const used=new Set(Object.keys(FIXMAP)), ok=x=>x.id!==id&&x.o===q.o&&x.k===q.k&&!used.has(x.id)&&!(st[x.id]&&st[x.id].wd===t)&&!(typeof isPrimary==="function"&&isPrimary(x)&&!isPrimary(q));
    // the closest kind first: the same wording with other numbers, then the same first words, then the same objective
    const shape=s=>String(s||"").replace(/\d[\d,.]*/g,"#").replace(/\s+/g," ").trim(), w3=s=>shape(s).split(" ").slice(0,3).join(" ");
    const rank=x=>shape(x.q)===shape(q.q)?0:w3(x.q)===w3(q.q)?1:2;
    const pool=MATHS.filter(ok), best=Math.min(3,...pool.map(rank)), near=pool.filter(x=>rank(x)===best);
    const fresh=near.filter(x=>!st[x.id]), from=fresh.length?fresh:near.filter(x=>st[x.id]&&st[x.id].ok);
    if(from.length){const v=from[Math.floor(Math.random()*from.length)].id;FIXMAP[v]=id;return v;}
  }
  return id; // nothing similar: the same question again (no example shown first, so it still comes from memory)
}
/* before a similar question: the worked example of the one she got wrong, and why it went wrong */
function fixExHtml(q){
  const oid=q&&FIXMAP[q.id], o=oid&&MQ[oid]; if(!o||typeof MS==="undefined"||!MS||!MS.tfix)return "";
  const open=MS.state==="ask"?" open":"";
  const H=((MB().hist||{})[today()]||[]).filter(h=>h&&!h.ok&&h.q===String(o.q||"").slice(0,240)), h=H[H.length-1], st=typeof stepsFor==="function"?stepsFor(o):[];
  const d=h?diagnose(o,h.v):null;
  return `<details class="fx-ex"${open}><summary>First, look at the one you got wrong · 先看看做错的那题</summary>
    <div style="margin-top:6px">${typeof mt==="function"?mt(o.q):lEsc(o.q)}</div>
    ${h?`<div class="small"><span class="fx-bad">You wrote 你写的: ${lEsc(h.v)}</span> · <span class="fx-good">Right answer 正确答案: ${lEsc(typeof showAns==="function"?showAns(o):o.a)}</span></div>`:""}
    ${d&&d.code!=="step"?`<div class="small fx-why">🔍 ${lEsc(d.en)} ${lEsc(d.zh)}</div>`:""}
    ${st.length?`<ol class="small">${st.map(s=>`<li>${typeof mt==="function"?mt(s):lEsc(s)}</li>`).join("")}</ol>`:""}
    <div class="small" style="margin-top:6px"><b>Now use the same method on the new question below, by yourself.</b> 现在自己用同样的方法做下面这道新题。</div></details>`;
}
/* 4. Challenge questions (screen-time rule 2, advanced level): when a day's 20 is made, up to 4 of its questions are marked
   as challenge: the school test-paper types (gd:) and question types she has never answered before (new problems,
   not practice of what she knows). They count as advanced work (20% of the learning score); the rest of the 20 is core. */
function chPick(ids,st,skip){
  st=st||{}; const seenO=new Set(); for(const [id,s] of Object.entries(st))if(s&&s.n&&MQ[id]&&MQ[id].o)seenO.add(MQ[id].o);
  const no=new Set(skip||[]), out=ids.filter(id=>/^gd:/.test(id)&&!no.has(id)).slice(0,4), oUsed=new Set();
  for(const id of ids){if(out.length>=4)break;const q=MQ[id];if(!q||!q.o||no.has(id)||out.includes(id)||st[id]||seenO.has(q.o)||oUsed.has(q.o))continue;oUsed.add(q.o);out.push(id);}
  return out;
}
