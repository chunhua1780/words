/* ================= Internet time (Family page) =================
   Talks to the home router (ImmortalWrt, router/netlimit) through a Cloudflare Tunnel.
   One shared pool for all the children's devices: weekday and weekend minutes, a rest after so many minutes in a row,
   bonus minutes, and the children's requests for more time. The connection details (the "router code") stay on
   this device only, like the children's logins. */
document.head.insertAdjacentHTML("beforeend","<style>.net-set label{display:flex;flex-direction:column;gap:4px;min-width:0}.net-set input{width:100%;box-sizing:border-box}</style>");
const NET={cfg:null,s:null,err:"",busy:false,open:false,t:0};
try{NET.cfg=JSON.parse(localStorage.getItem("fam-net")||"null");}catch(e){}
function netSetCode(code){
  code=String(code||"").trim();
  if(!code){NET.cfg=null;try{localStorage.removeItem("fam-net");}catch(e){}return true;}
  try{const c=JSON.parse(decodeURIComponent(escape(atob(code))));if(!c.url||!c.token)throw 0;NET.cfg=c;localStorage.setItem("fam-net",JSON.stringify(c));NET.s=null;return true;}
  catch(e){alert("That router code is not right. Copy the whole code. · 路由器连接码不对，请整段复制。");return false;}
}
const netCode=()=>NET.cfg?btoa(unescape(encodeURIComponent(JSON.stringify(NET.cfg)))):"";
async function netApi(p){
  const c=NET.cfg, h={"Content-Type":"application/x-www-form-urlencoded"};
  if(c.id){h["CF-Access-Client-Id"]=c.id;h["CF-Access-Client-Secret"]=c.secret;}
  const r=await fetch(c.url,{method:"POST",headers:h,body:new URLSearchParams({...p,token:c.token}),cache:"no-store"});
  let j=null; try{j=await r.json();}catch(e){}
  if(!r.ok||!j||j.error)throw new Error((j&&j.error)||("HTTP "+r.status));
  return j;
}
async function netLoad(p){
  if(!NET.cfg||NET.busy)return; NET.busy=true;
  try{NET.s=await netApi(p||{a:"status"});NET.err="";NET.t=Date.now();}
  catch(e){NET.err=e.message==="Failed to fetch"?"Can’t reach the router (home power or internet off?) · 连不上路由器":e.message==="bad_token"?"The router code is no longer valid. Paste it again. · 连接码不对":e.message;}
  NET.busy=false; netPaint();
}
const nhm=s=>new Date(s*1000).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
const NMODE={ok:["green","Online · 可以上网"],rest:["orange","Resting · 休息中"],hold:["red","Stopped by parent · 家长已断网"],done:["red","Used up today · 今天时间用完"],free:["purple","Free time · 家长已放开"],off:["purple","Limits off · 未启用限制"]};
function netHtml(){
  const head=`<div class="kid-head"><div><h2>上网时间 · Internet time</h2><span class="muted small">All the children’s devices share one pool · 所有孩子的设备一起算</span></div>`;
  if(!NET.cfg)return `<div class="card stack">${head}</div><div class="muted">Not connected to the home router yet. Tap <b>Accounts</b> and paste the router code. · 还没连上家里的路由器，点 Accounts 填入路由器连接码。</div></div>`;
  const s=NET.s;
  if(!s)return `<div class="card stack">${head}</div><div class="muted">${NET.err?esc(NET.err):"Loading… · 读取中"}</div></div>`;
  const [col,lab]=NMODE[s.mode]||["purple",s.mode], toRest=Math.max(0,s.session-s.run);
  const until=s.mode==="rest"?s.rest_until:s.mode==="hold"?s.hold_until:s.mode==="free"?s.free_until:0;
  const toMid=Math.max(1,Math.ceil((new Date(new Date().setHours(24,0,0,0))-Date.now())/60000));
  const wait=(s.requests||[]).filter(r=>r.status==="wait"), past=(s.requests||[]).filter(r=>r.status!=="wait");
  const p=s.quota?Math.min(100,s.used/s.quota*100):100;
  return `<div class="card stack" style="--kc:var(--teal)">${head}</div>
    <div><span class="badge ${col}" style="font-size:15px;width:auto;height:auto;display:inline-block;padding:4px 12px;white-space:nowrap">${lab}${until?` until ${nhm(until)}`:""}</span></div>
    ${NET.err?`<div class="notice warn">${esc(NET.err)}</div>`:""}
    <div class="stat4">
      <div><b>${s.used}</b><span>minutes used · 已用</span></div>
      <div><b>${s.left}</b><span>minutes left · 还剩</span></div>
      <div><b>${s.quota}</b><span>today’s total${s.bonus?` (bonus ${s.bonus})`:""} · 今天一共</span></div>
      <div><b>${s.mode==="ok"?Math.min(toRest,s.left):"–"}</b><span>min to next rest · 分钟后休息</span></div>
    </div>
    <div class="bar7" style="height:10px;display:block;background:var(--raised);border-radius:6px;overflow:hidden"><i style="display:block;height:100%;width:${p}%;background:var(--teal);border-radius:6px"></i></div>
    <div class="muted small">Mon–Fri ${s.weekday} min, weekends ${s.weekend} min. After ${s.session} min in a row, every device rests ${s.rest} min. · 周一到周五 ${s.weekday} 分钟，周末 ${s.weekend} 分钟；连续 ${s.session} 分钟后全部断网休息 ${s.rest} 分钟。</div>
    ${netLearnHtml(s)}
    ${wait.length?`<div><b>Requests · 孩子的申请</b>${wait.map(r=>`<div class="mrow"><span class="grow"><b>${r.min} more minutes · 想多玩</b>${r.why?` <span class="muted small no-zh">· ${esc(r.why)}</span>`:""} <span class="muted tiny">${nhm(r.t)}</span></span>
        <button class="btn primary" data-nd="${esc(r.id)}" data-ok="1" data-min="${r.min}">Yes · 同意</button><button class="btn" data-nd="${esc(r.id)}" data-ok="0">No · 不同意</button></div>`).join("")}</div>`:""}
    <div><b>Bonus · 奖励时间</b> <span class="muted small">added to today · 加到今天</span>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">${[15,30,60].map(m=>`<button class="btn" data-nb="${m}">+${m} min</button>`).join("")}
        <input id="netBN" type="number" min="1" max="600" placeholder="min" style="width:90px;font:inherit;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--paper);color:var(--fg)"><button class="btn" id="netBX">Add · 加</button></div>
      ${(s.bonuses||[]).length?`<div class="muted small" style="margin-top:4px">Today’s bonus: ${s.bonuses.map(b=>`<span class="no-zh">${b.min>0?"+":""}${b.min}${b.note?" ("+esc(b.note.replace(/_/g," "))+")":""}</span>`).join(" · ")}</div>`:""}</div>
    <div><b>Right now · 马上</b>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">
        ${s.mode==="rest"?`<button class="btn" data-na="unrest">End the rest · 结束休息</button>`:""}
        ${s.mode==="hold"?`<button class="btn" data-na="hold" data-m="0">Back online · 恢复上网</button>`:`<button class="btn" data-na="hold" data-m="30">Stop 30 min · 断网 30 分钟</button><button class="btn" data-na="hold" data-m="${toMid}">Stop for today · 今天都断网</button>`}
        ${s.mode==="free"?`<button class="btn" data-na="free" data-m="0">Limits back on · 恢复限制</button>`:`<button class="btn" data-na="free" data-m="60">Free 1 hour (not counted) · 放开 1 小时</button>`}
      </div></div>
    ${past.length?`<div class="muted small">Answered today: ${past.map(r=>`<span class="no-zh">${r.status==="ok"?"✓":"✗"} ${r.min} min${r.why?" "+esc(r.why):""}</span>`).join(" · ")}</div>`:""}
    <details id="netMore" ${NET.open?"open":""}><summary><b>Settings & devices · 设置和设备</b></summary>
      <div class="acc-row net-set" style="margin-top:10px">
        <label class="small">Mon–Fri minutes<input data-nc="weekday" type="number" value="${s.weekday}"></label>
        <label class="small">Weekend minutes<input data-nc="weekend" type="number" value="${s.weekend}"></label>
        <label class="small">Rest after (min)<input data-nc="session" type="number" value="${s.session}"></label>
        <label class="small">Rest length (min)<input data-nc="rest" type="number" value="${s.rest}"></label>
      </div>
      <div style="margin-top:12px"><b>Learning first · 先学习再上网</b>
        <div class="muted small">Start each day with ${s.learn_min}% of the minutes; earn the rest as today’s learning goes from ${s.learn_lo}% to ${s.learn_hi}%. · 每天先给 ${s.learn_min}% 的时间，学习进度从 ${s.learn_lo}% 到 ${s.learn_hi}% 按比例挣回剩下的。</div>
        <div class="acc-row net-set" style="margin-top:8px">
          <label class="small">On · 开<select data-nc="learn"><option value="1" ${s.learn_on?"selected":""}>On</option><option value="0" ${s.learn_on?"":"selected"}>Off</option></select></label>
          <label class="small">Learning of · 看谁的进度<select id="netLU">${netAccOpts(s.learn_user)}</select></label>
          <label class="small">From (date) · 开始日期<input data-nc="learn_from" type="date" value="${esc(s.learn_from||"")}"></label>
          <label class="small">Start with (%)<input data-nc="learn_min" type="number" value="${s.learn_min}"></label>
          <label class="small">Earning starts at (%)<input data-nc="learn_lo" type="number" value="${s.learn_lo}"></label>
          <label class="small">All the time at (%)<input data-nc="learn_hi" type="number" value="${s.learn_hi}"></label>
        </div></div>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn primary" id="netSave">Save · 保存</button>
        <button class="btn" data-nen="${s.enabled?0:1}">${s.enabled?"Turn all limits off · 暂停全部限制":"Turn limits on · 打开限制"}</button></div>
      <div style="margin-top:12px"><b>Children’s devices · 管住的设备</b>${(s.devices||[]).map(d=>`<div class="mrow"><span class="${d.online?"ok":"no"}">●</span><span class="grow"><b class="no-zh">${esc(d.name)}</b> <span class="muted tiny">${esc(d.mac)}${d.ip?" · "+esc(d.ip):""}</span></span><button class="btn ghost" data-ndel="${esc(d.mac)}">Remove</button></div>`).join("")||`<div class="muted small">No devices yet. Pick the children’s devices below. · 还没有设备，从下面选。</div>`}</div>
      <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><select id="netCl" style="flex:1;min-width:200px;font:inherit;padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--paper);color:var(--fg)">
        <option value="">Pick a device on the home network…</option>${(s.clients||[]).filter(c=>!(s.devices||[]).some(d=>d.mac===c.mac.toLowerCase())).map(c=>`<option value="${esc(c.mac)}">${esc(c.name==="*"?"(no name)":c.name)} · ${esc(c.ip)} · ${esc(c.mac)}</option>`).join("")}</select>
        <input id="netDN" placeholder="Name, e.g. Wendy’s iPad" style="flex:1;min-width:160px;font:inherit;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--paper);color:var(--fg)">
        <button class="btn" id="netAdd">Add · 加入</button></div>
      <div class="muted small" style="margin-top:8px">On the home WiFi the children can open <b>http://${esc(s.lan||"192.168.1.1")}/netlimit.html</b> to see their time and ask for more (works even while cut off). · 孩子在家里无线网打开这个地址，能看剩余时间、申请延长。</div>
    </details>
    <div class="muted tiny">${NET.t?`Updated ${new Date(NET.t).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}`:""}</div>
  </div>`;
}
/* learning first: how much of today's time the learning has earned so far */
function netLearnHtml(s){
  if(!s.learn_on)return "";
  if(!s.learn)return `<div class="muted small">Learning first starts on ${esc(s.learn_from)}. · 先学习再上网从 ${esc(s.learn_from)} 开始。</div>`;
  const err=s.progress_err&&s.progress_err!=="ok"?(s.progress_err==="no_account"?"Pick whose learning counts in Settings below. · 请在下面设置里选孩子。":"Could not read the learning progress just now ("+esc(s.progress_err)+"); using the last one. · 暂时读不到学习进度，先用上一次的。"):"";
  const fp=Math.min(100,s.progress/Math.max(1,s.learn_hi)*100), mk=s.learn_lo/Math.max(1,s.learn_hi)*100;
  return `<div class="stack" style="gap:6px;background:var(--raised);border-radius:14px;padding:12px">
    <div><b>Learning ${s.progress}% → ${s.share}% of today’s time</b> <span class="muted small">· ${s.base} of ${s.full} min${s.share<100?` · ${s.learn_hi}% learning gives all ${s.full}`:" · all earned"}</span>
      <div class="muted small">学习进度 ${s.progress}%，今天可用 ${s.share}% 的时间（${s.base}/${s.full} 分钟）${s.share<100?`；学到 ${s.learn_hi}% 就有全部时间`:"；全部挣到了"}</div></div>
    <div style="position:relative;height:10px;border-radius:6px;background:color-mix(in srgb,var(--muted) 18%,transparent);overflow:hidden">
      <i style="position:absolute;left:0;top:0;bottom:0;width:${fp}%;background:${s.share>=100?"var(--green-fill)":"var(--orange-fill)"};border-radius:6px"></i>
      <i style="position:absolute;left:${mk}%;top:0;bottom:0;width:2px;background:var(--fg);opacity:.35"></i></div>
    <div class="muted tiny">Learning = the average of today’s must-do blocks on the study site${s.learn_user?` (${esc(s.learn_user)})`:""}${s.progress_t?` · read ${nhm(s.progress_t)}`:""}. · 学习进度 = 今日必做各项进度的平均。</div>
    ${err?`<div class="notice warn">${err}</div>`:""}</div>`;
}
const netAccOpts=u=>`<option value="">${u?esc(u)+" (keep)":"Pick a child · 选孩子"}</option>`+(typeof ACC!=="undefined"?ACC:[]).map((a,i)=>a.user?`<option value="${i}" ${String(a.user).toLowerCase()===u?"selected":""}>${esc(a.name)} (${esc(String(a.user).toLowerCase())})</option>`:"").join("");
function netPaint(){
  const box=document.getElementById("netBox"); if(!box)return;
  box.innerHTML=netHtml();
  const q=s=>box.querySelectorAll(s), act=p=>netLoad(p);
  q("[data-nd]").forEach(b=>b.onclick=()=>act({a:"decide",id:b.dataset.nd,ok:b.dataset.ok,min:b.dataset.min||""}));
  q("[data-nb]").forEach(b=>b.onclick=()=>act({a:"bonus",min:b.dataset.nb,note:"bonus"}));
  q("[data-na]").forEach(b=>b.onclick=()=>{if(b.dataset.na==="hold"&&b.dataset.m!=="0"&&!confirm("Cut off all the children’s devices now? · 现在就让所有设备断网？"))return;act({a:b.dataset.na,min:b.dataset.m||""});});
  q("[data-ndel]").forEach(b=>b.onclick=()=>{if(confirm("Stop limiting this device? · 不再管这台设备？"))act({a:"dev_del",mac:b.dataset.ndel});});
  q("[data-nen]").forEach(b=>b.onclick=()=>act({a:"config",enabled:b.dataset.nen}));
  const g=id=>box.querySelector("#"+id);
  if(g("netBX"))g("netBX").onclick=()=>{const v=+g("netBN").value;if(v>0)act({a:"bonus",min:String(Math.round(v)),note:"bonus"});};
  if(g("netSave"))g("netSave").onclick=()=>{const p={a:"config"};q("[data-nc]").forEach(i=>p[i.dataset.nc]=i.value);
    if(!p.learn_from)p.learn_from="none";
    if(+p.learn_hi<=+p.learn_lo){alert("“All the time at” must be higher than “Earning starts at”. · 两个百分比要前小后大。");return;}
    const lu=g("netLU"), a=lu&&lu.value!==""?ACC[+lu.value]:null; // the child's study login: the router reads their progress with it
    if(a&&a.user){p.learn_user=String(a.user).trim().toLowerCase();p.learn_pass=a.pass;}
    act(p);};
  if(g("netAdd"))g("netAdd").onclick=()=>{const m=g("netCl").value;if(!m){alert("Pick a device first · 先选一台设备");return;}act({a:"dev_add",mac:m,name:g("netDN").value||g("netCl").selectedOptions[0].text.split(" · ")[0]});};
  if(g("netMore"))g("netMore").ontoggle=e=>{NET.open=e.target.open;};
}
// refresh every 30 seconds while the overview is on screen (not while typing in it)
setInterval(()=>{const box=document.getElementById("netBox");
  if(box&&NET.cfg&&document.visibilityState==="visible"&&!box.contains(document.activeElement))netLoad();},30000);
