/* Ad Desk - Ads Manager view. Read only. Data: am_<brand>.json (fetch_am.py). Uses the colour tokens of index.html. */
(function(){
"use strict";
const PERIODS=[["today","Today"],["yesterday","Yesterday"],["d3","Last 3 days"],["d7","Last 7 days"],["d14","Last 14 days"],["d30","Last 30 days"],["max","Maximum"]];
const BRANDS=[["fay","FAY"],["medi","Medi"]];
const LEVELS=[["campaign","Campaigns"],["adset","Ad sets"],["ad","Ads"]];
const STATUS_F=[["live","Active or spent"],["all","All"],["active","Active"],["off","Off"],["review","In review"],["error","Errors"]];
// metric vector: spend, imp, reach, clicks, lpv, atc, ic, purch, value
// metrics you can switch on/off (same definitions as Meta Ads Manager; pixel events offsite_conversion.fb_pixel_*)
const EXTRA=[["cpc","CPC (link)","money","down"],["ctr","CTR (link)","pct","up"],["cpm","CPM","money","down"],["freq","Frequency","x",""],
  ["hook","Hook rate","pct","up"],["hold","Hold rate","pct","up"],["lpv","Landing page views","int","up"],["cplpv","Cost per LPV","money","down"],
  ["atc","Adds to cart","int","up"],["atcr","ATC rate","pct","up"],["ic","Checkouts initiated","int","up"],["icr","Checkout rate","pct","up"],
  ["cvr","Conversion rate","pct","up"],["value","Purchase value","money","up"],["imp","Impressions","int",""],["clicks","Link clicks","int","up"],["reach","Reach","int",""]];
const HELP={hook:"3-sec video plays ÷ impressions",hold:"ThruPlays ÷ impressions",cplpv:"Spend ÷ landing page views",atcr:"Adds to cart ÷ landing page views",
  icr:"Checkouts ÷ adds to cart",cvr:"Purchases ÷ landing page views",ctr:"Link clicks ÷ impressions",cpc:"Spend ÷ link clicks"};
const DEF_SEL=["cpc","ctr","cpm","freq","hook","hold","lpv","cplpv","atc","atcr","ic","icr","cvr"];
let SEL=null; try{SEL=JSON.parse(localStorage.getItem("addesk-metrics")||"null");}catch(e){}
if(!Array.isArray(SEL)) SEL=DEF_SEL.slice();
const BASE_COLS=[["status","Delivery","status",""],["budget","Budget","text",""],["bid","Bid strategy","text",""],
  ["spend","Amount spent","money",""],["purch","Purchases","int","up"],["cpa","Cost per purchase","money","down"],["roas","Purchase ROAS","x","up"]];
let COLS=[];
function setCols(){COLS=[...BASE_COLS,...EXTRA.filter(([k])=>SEL.includes(k)),["start","Starts","date",""]];}
setCols();
const S={mode:"desk",brand:"fay",period:"today",cmp:false,level:"campaign",camp:null,set:null,q:"",st:"live",sort:{k:"spend",d:-1}};
const CACHE={};
const PHONE=matchMedia("(max-width:640px)");
S.lim=40;
try{Object.assign(S,JSON.parse(localStorage.getItem("addesk-am")||"{}"));}catch(e){}
S.camp=null;S.set=null;S.q="";
S.mode="am";
const keep=()=>{try{localStorage.setItem("addesk-am",JSON.stringify({mode:S.mode,brand:S.brand,period:S.period,cmp:S.cmp,st:S.st}))}catch(e){}};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nf=(v,d)=>Number(v).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});

const css=`
.am{padding-block:14px 40px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:12px}
.am .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.am,.am>*,.am .row>*{min-width:0;max-width:100%}
.am .seg{flex:0 1 auto}
.am h1{font-size:20px;font-weight:800;margin:0 6px 0 0}
.am .seg{display:flex;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:3px;gap:2px;overflow-x:auto;max-width:100%}
.am .seg button{appearance:none;border:0;background:transparent;color:var(--ink);font:700 13px var(--body);padding:6px 10px;border-radius:6px;cursor:pointer;white-space:nowrap;display:flex;gap:6px;align-items:center}
.am .seg button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink)}
.am .seg .c{font-family:var(--mono);font-size:11px;opacity:.85}
.am select,.am input[type=search]{font:600 13px var(--body);color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:8px 10px}
.am input[type=search]{flex:1 1 180px;max-width:300px}
.am .tgl{display:flex;gap:6px;align-items:center;font-weight:700;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:7px 10px;cursor:pointer}
.am .live{font-size:12px;font-weight:800;border-radius:99px;padding:5px 10px;display:inline-flex;gap:6px;align-items:center;border:1px solid var(--line);background:var(--panel)}
.am .live.on{color:var(--ok)} .am .live.old,.am .live.wait{color:var(--warn)} .am .live.off{color:var(--muted);font-weight:600}
.am .pulse{width:8px;height:8px;border-radius:50%;background:var(--ok);animation:ampulse 1.6s infinite}
@keyframes ampulse{0%{opacity:1}50%{opacity:.25}100%{opacity:1}}
@media (prefers-reduced-motion:reduce){.am .pulse{animation:none}}
.am .upd{color:var(--muted);font-size:12px;margin-left:auto;white-space:normal;overflow-wrap:anywhere}
@media (max-width:600px){.am .nm{min-width:160px;max-width:180px}.am .upd{margin-left:0}}
.am .crumb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-weight:700}
.am .crumb button{appearance:none;border:1px solid var(--line);background:var(--panel);color:var(--accent);font:700 13px var(--body);padding:5px 10px;border-radius:99px;cursor:pointer;max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.am .crumb .x{color:var(--muted)}
.am .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
.am .kpi{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.am .kpi .k{font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.05em}
.am .kpi .v{font-family:var(--mono);font-size:19px;font-weight:600;font-variant-numeric:tabular-nums}
.am .dl{font-size:11px;font-family:var(--mono);font-weight:600}
.am .up-good,.am .down-good{color:var(--ok)} .am .up-bad,.am .down-bad{color:var(--bad)} .am .neutral{color:var(--muted)}
.am .charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:8px}
.am .chart{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-width:0}
.am .chart .h{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--muted)}
.am .chart .h b{color:var(--ink);font-family:var(--mono)}
.am .chart svg{width:100%;height:110px;display:block}
.am .chart text{font:10px var(--mono);fill:var(--muted)}
.am .tbl{background:var(--panel);border:1px solid var(--line);border-radius:10px;overflow:auto;max-height:calc(100vh - 160px);min-height:240px}
.am table{border-collapse:separate;border-spacing:0;width:max-content;min-width:100%;font-size:13px}
.am th,.am td{padding:7px 10px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap;vertical-align:middle}
.am th{position:sticky;top:0;background:var(--head);z-index:2;font-size:11.5px;color:var(--muted);font-weight:700;cursor:pointer;user-select:none;white-space:normal;min-width:76px;vertical-align:bottom;line-height:1.2}
.am th.l,.am td.l{text-align:left}
.am .nm{position:sticky;left:0;background:var(--panel);z-index:1;text-align:left;white-space:normal;min-width:230px;max-width:330px;border-right:1px solid var(--line)}
.am th.nm{z-index:3;background:var(--head)}
.am tr:hover td{background:var(--hover)}
.am .nmw{display:flex;gap:8px;align-items:center}
.am .nm a.drill,.am .nm .t{font-weight:700;color:var(--accent);text-decoration:none;cursor:pointer;overflow-wrap:anywhere;background:none;border:0;padding:0;font:700 13px var(--body);text-align:left}
.am .nm .s{color:var(--muted);font-size:11px;overflow-wrap:anywhere}
.am .nm .s a{color:var(--muted)}
.am .th{width:40px;height:40px;border-radius:5px;flex:none;background:var(--chip);background-repeat:no-repeat}
.am .stt{display:inline-flex;gap:6px;align-items:center}
.am .dot{width:8px;height:8px;border-radius:50%;background:var(--muted);flex:none}
.am .dot.on{background:var(--ok)} .am .dot.rev{background:var(--accent)} .am .dot.err{background:var(--bad)}
.am .sub{display:block;font-size:10.5px;color:var(--muted);font-family:var(--body);font-weight:500}
.am td.num{font-family:var(--mono);font-variant-numeric:tabular-nums}
.am tfoot td{position:sticky;bottom:0;background:var(--head);font-weight:700;z-index:1}
.am tfoot td.nm{z-index:2;background:var(--head)}
.am .empty{padding:24px;color:var(--muted)}
.am .cards,.am .msort{display:none}
.am .card{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.am .card .hd{display:flex;gap:10px;align-items:flex-start}
.am .card .hd>div{min-width:0;flex:1}
.am .card .t{font-weight:700;color:var(--accent);background:none;border:0;padding:0;font:700 14px var(--body);text-align:left;overflow-wrap:anywhere;cursor:pointer}
.am .card .s{color:var(--muted);font-size:11.5px;overflow-wrap:anywhere;margin-top:2px}
.am .card .s a{color:var(--muted)}
.am .card .stl{font-size:12px;margin-top:4px;display:flex;gap:10px;flex-wrap:wrap;color:var(--muted)}
.am .card .mx{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid var(--line)}
.am .card .mx .k{font-size:10.5px;color:var(--muted);font-weight:700}
.am .card .mx .v{font-family:var(--mono);font-size:14px;font-weight:600;font-variant-numeric:tabular-nums}
.am .card.tot{background:var(--head)}
@media (max-width:640px){
  .am .tbl{display:none}
  .am .cards{display:flex;flex-direction:column;gap:8px}
  .am .msort{display:block}
  .am input[type=search]{max-width:none;flex-basis:100%}
  .am .crumb button{max-width:100%}
}
.am .foot{color:var(--muted);font-size:12px;margin:0}
.modesw{display:flex;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:3px;gap:2px}
.modesw button{appearance:none;border:0;background:transparent;color:var(--ink);font:800 13px var(--body);padding:6px 11px;border-radius:6px;cursor:pointer}
.modesw button[aria-pressed="true"]{background:var(--ink);color:var(--bg)}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const root=document.createElement("div");root.className="am";root.id="am";root.hidden=true;
document.body.appendChild(root);

// Light / dark: the viewer's own choice, kept in this browser. Click the active one again to follow the device setting.
let THEME="";
try{THEME=localStorage.getItem("addesk-theme")||"";}catch(e){}
function applyTheme(){
  const r=document.documentElement;
  if(THEME) r.setAttribute("data-theme",THEME); else r.removeAttribute("data-theme");
}
applyTheme();
function themeSwitch(){
  return `<div class="modesw" role="group" aria-label="Background"><button aria-pressed="${THEME==="light"}" data-am-theme="light" title="White background">Light</button><button aria-pressed="${THEME==="dark"}" data-am-theme="dark" title="Black background">Dark</button></div>`;
}
function modeSwitch(){return `${themeSwitch()}<div class="modesw"><button data-am-logout="1" title="Log out">Log out</button></div>`;}
function placeDeskSwitch(){
  const bar=document.querySelector(".wrap .bar"); if(!bar) return;
  let el=document.getElementById("modesw-desk");
  if(!el){el=document.createElement("div");el.id="modesw-desk";el.style.cssText="display:flex;gap:8px;flex-wrap:wrap";bar.insertBefore(el,bar.firstChild);}
  el.innerHTML=modeSwitch();
}
function setMode(m){
  S.mode=m; keep();
  const wrap=document.querySelector(".wrap");
  if(wrap) wrap.hidden=m==="am";
  root.hidden=m!=="am";
  try{history.replaceState(null,"",m==="am"?"#ads-manager":location.pathname+location.search);}catch(e){}
  placeDeskSwitch();
  if(m==="am") load();
}

// ---------- data ----------
function load(){
  if(CACHE[S.brand]){render();return;}
  root.innerHTML=`<div class="row"><h1>Ad Desk</h1>${modeSwitch()}</div><div class="empty">Loading ${esc(S.brand.toUpperCase())}…</div>`;
  window.ADDESK.load(S.brand).then(d=>{CACHE[S.brand]=d;applyLive(S.brand);render();})
    .catch(()=>{root.innerHTML=`<div class="row"><h1>Ad Desk</h1>${modeSwitch()}</div><div class="empty">Could not load the ${esc(S.brand.toUpperCase())} data. Reload the page.</div>`;});
}
const Z=[0,0,0,0,0,0,0,0,0];
function vecOf(x,p){return (x.m&&x.m[p])||Z;}
function sumV(list){const o=[0,0,0,0,0,0,0,0,0,0,0];list.forEach(v=>{for(let i=0;i<11;i++)o[i]+=v[i]||0;});o[2]=null;return o;}
function derive(v){
  const [spend,imp,reach,clicks,lpv,atc,ic,purch,value]=v, v3=v[9], thru=v[10];
  const r=(a,b,m)=>b?m*(a||0)/b:null;
  return {spend,imp,reach,clicks,lpv,atc,ic,purch,value,v3,thru,
    freq:reach?imp/reach:null,cpm:r(spend,imp,1000),ctr:r(clicks,imp,100),cpc:r(spend,clicks,1),
    cpa:r(spend,purch,1),roas:r(value,spend,1),cplpv:r(spend,lpv,1),atcr:r(atc,lpv,100),icr:r(ic,atc,100),cvr:r(purch,lpv,100),
    hook:v3==null?null:r(v3,imp,100),hold:thru==null?null:r(thru,imp,100)};
}
const hasPrev=()=>S.period!=="max";
const PK=p=>p==="today"?"yesterday":p+"_prev";

// ---------- labels ----------
const ST={ACTIVE:["Active","on"],PAUSED:["Paused",""],CAMPAIGN_PAUSED:["Campaign off",""],ADSET_PAUSED:["Ad set off",""],OFF:["Off",""],
  PENDING_REVIEW:["In review","rev"],IN_PROCESS:["Processing","rev"],PREAPPROVED:["In review","rev"],DISAPPROVED:["Rejected","err"],
  WITH_ISSUES:["Error","err"],PENDING_BILLING_INFO:["Billing issue","err"]};
function stGroup(s){const c=(ST[s]||["",""])[1]; return s==="ACTIVE"?"active":c==="rev"?"review":c==="err"?"error":"off";}
function stCell(x){
  const [l,c]=ST[x.st]||[x.st,""];
  const extra=x.learn?`<span class="sub">${esc(x.learn)}</span>`:"";
  return `<span class="stt" ${x.issue?`title="${esc(x.issue)}"`:""}><span class="dot ${c}"></span>${esc(l)}</span>${extra}${x.issue?`<span class="sub" style="color:var(--bad)">${esc(x.issue).slice(0,60)}</span>`:""}`;
}
function bidText(bs,bid,cur){
  if(!bs) return bid?`Bid ${cur}${nf(bid,2)}`:"";
  return {LOWEST_COST_WITHOUT_CAP:"Highest volume",COST_CAP:`Cost cap${bid?" "+cur+nf(bid,2):""}`,LOWEST_COST_WITH_BID_CAP:`Bid cap${bid?" "+cur+nf(bid,2):""}`,
    LOWEST_COST_WITH_MIN_ROAS:"ROAS goal",TARGET_COST:"Target cost"}[bs]||bs.toLowerCase().replace(/_/g," ");
}
function budgetText(x,cur,parent){
  if(x.bud) return `${cur}${nf(x.bud,0)} daily`;
  if(x.lbud) return `${cur}${nf(x.lbud,0)} lifetime`;
  if(parent&&(parent.bud||parent.lbud)) return "Campaign budget";
  return "—";
}
function fmt(kind,v,cur){
  if(v==null||(typeof v==="number"&&!isFinite(v))) return "—";
  switch(kind){case "money":return cur+nf(v,2);case "int":return nf(v,0);case "pct":return nf(v,2)+"%";case "x":return nf(v,2);default:return esc(v);}
}
function delta(k,now,prev,better){
  if(!S.cmp||!hasPrev()||now==null||prev==null||prev===0) return "";
  const p=(now-prev)/Math.abs(prev)*100; if(!isFinite(p)) return "";
  const up=p>=0, cls=!better?"neutral":(better==="up")===up?(up?"up-good":"down-good"):(up?"up-bad":"down-bad");
  return `<span class="dl ${cls}">${up?"▲":"▼"}${nf(Math.abs(p),0)}%</span>`;
}

// ---------- rows ----------
function rowsFor(d){
  const per=S.period;
  let list;
  if(S.level==="campaign") list=Object.entries(d.campaigns).map(([id,x])=>({id,lv:"campaign",x}));
  else if(S.level==="adset") list=Object.entries(d.adsets).filter(([id,x])=>!S.camp||x.c===S.camp).map(([id,x])=>({id,lv:"adset",x}));
  else list=Object.entries(d.ads).filter(([id,x])=>(!S.set||x.s===S.set)&&(!S.camp||(d.adsets[x.s]||{}).c===S.camp)).map(([id,x])=>({id,lv:"ad",x}));
  if(S.q){const q=S.q.toLowerCase(); list=list.filter(r=>r.x.n.toLowerCase().includes(q)||r.id.includes(q)||(r.x.post||"").includes(q));}
  list=list.filter(r=>{
    const g=stGroup(r.x.st), spent=(vecOf(r.x,per)[0]||0)>0;
    if(S.st==="all") return true;
    if(S.st==="live") return g!=="off"||spent;
    return g===S.st;
  });
  list.forEach(r=>{r.v=vecOf(r.x,per); r.m=derive(r.v); r.p=hasPrev()?derive(vecOf(r.x,PK(per))):null;});
  const k=S.sort.k, dir=S.sort.d;
  const val=r=>k==="name"?r.x.n.toLowerCase():k==="start"?(r.x.start||""):k==="status"?stGroup(r.x.st):k==="budget"?(r.x.bud||r.x.lbud||0):k==="bid"?(r.x.bid||0):(r.m[k]==null?-Infinity:r.m[k]);
  list.sort((a,b)=>{const x=val(a),y=val(b); return (x>y?1:x<y?-1:0)*dir;});
  return list;
}
function thumb(x){
  if(!x.img) return `<span class="th"></span>`;
  if(typeof x.img==="string") return `<img class="th" src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="object-fit:cover">`;
  const [src,cx,cy,cols,rows]=x.img, t=40;
  return `<span class="th" style="background-image:url('${esc(src)}');background-size:${cols*t}px ${rows*t}px;background-position:-${cx*t}px -${cy*t}px"></span>`;
}
function nameCell(r,d){
  const x=r.x, cur=d.cur;
  if(r.lv==="campaign") return `<td class="nm"><button class="t" data-am-camp="${r.id}">${esc(x.n)}</button><div class="s">${Object.values(d.adsets).filter(s=>s.c===r.id).length} ad sets</div></td>`;
  if(r.lv==="adset"){const c=d.campaigns[x.c]||{}; return `<td class="nm"><button class="t" data-am-set="${r.id}">${esc(x.n)}</button><div class="s">${esc(c.n||"")}</div></td>`;}
  const s=d.adsets[x.s]||{};
  const post=x.post?`<a href="https://www.facebook.com/${esc(x.post)}" target="_blank" rel="noopener">Post ID ${esc(x.post)}</a>`:"No post ID";
  return `<td class="nm"><div class="nmw">${thumb(x)}<div><div class="t" style="color:var(--ink)">${esc(x.n)}</div><div class="s">${post}</div><div class="s">${esc(s.n||"")}</div></div></div></td>`;
}
function cells(r,d){
  const cur=d.cur, x=r.x;
  return COLS.map(([k,l,kind,better])=>{
    if(k==="status") return `<td class="l">${stCell(x)}</td>`;
    if(k==="budget") return `<td class="l">${r.lv==="ad"?"":esc(budgetText(x,cur,r.lv==="adset"?d.campaigns[x.c]:null))}</td>`;
    if(k==="bid") return `<td class="l">${r.lv==="ad"?"":esc(bidText(x.bs,x.bid,cur))}</td>`;
    if(k==="start") return `<td class="num">${esc(x.start||"")}</td>`;
    const v=r.m[k];
    return `<td class="num">${fmt(kind,v,cur)}${r.p?`<span class="sub">${delta(k,v,r.p[k],better)}</span>`:""}</td>`;
  }).join("");
}

// ---------- phone: one card per row ----------
const CARD_M=[["spend","Spent","money",""],["purch","Purchases","int","up"],["cpa","Cost / purchase","money","down"],["roas","ROAS","x","up"],["ctr","CTR (link)","pct","up"],["cpm","CPM","money","down"]];
function cardMx(m,p,cur){return `<div class="mx">${CARD_M.map(([k,l,kind,better])=>`<div><div class="k">${l}</div><div class="v">${fmt(kind,m[k],cur)}</div>${p?`<span class="sub">${delta(k,m[k],p[k],better)}</span>`:""}</div>`).join("")}</div>`;}
const OPEN=new Set();
function moreMx(id,m,p,cur){
  const L=EXTRA.filter(([k])=>SEL.includes(k)&&!CARD_M.some(c=>c[0]===k)); if(!L.length) return "";
  return `<details class="mx2" data-id="${esc(id)}" ${S.allOpen||OPEN.has(id)?"open":""}><summary>More metrics <span class="c">${L.length}</span></summary><div class="mx">${L.map(([k,l,kind,better])=>`<div><div class="k">${l}</div><div class="v">${fmt(kind,m[k],cur)}</div>${p?`<span class="sub">${delta(k,m[k],p[k],better)}</span>`:""}</div>`).join("")}</div></details>`;
}
function mxPanel(){
  return `<div class="mxp"><div class="mxh">Show these metrics <button class="lnk" data-am-mxreset="1">Default</button></div>${EXTRA.map(([k,l])=>`<label><input type="checkbox" data-am-sel="${k}" ${SEL.includes(k)?"checked":""}><span>${l}${HELP[k]?`<span class="sub">${HELP[k]}</span>`:""}</span></label>`).join("")}
    <label class="all"><input type="checkbox" data-am-allopen="1" ${S.allOpen?"checked":""}><span>Open "More metrics" on every card</span></label></div>`;
}
document.addEventListener("toggle",e=>{const t=e.target; if(t.classList&&t.classList.contains("mx2")) t.open?OPEN.add(t.dataset.id):OPEN.delete(t.dataset.id);},true);
document.addEventListener("change",e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.amSel){ const k=t.dataset.amSel; SEL=t.checked?[...new Set([...SEL,k])]:SEL.filter(x=>x!==k);
    try{localStorage.setItem("addesk-metrics",JSON.stringify(SEL));}catch(_){} setCols(); root.classList.add("still"); renderNow(); }
  if(t.dataset&&t.dataset.amAllopen){ S.allOpen=t.checked; root.classList.add("still"); renderNow(); }
});
function card(r,d){
  const x=r.x, cur=d.cur;
  let head;
  if(r.lv==="campaign") head=`<div><button class="t" data-am-camp="${r.id}">${esc(x.n)}</button><div class="s">${Object.values(d.adsets).filter(s=>s.c===r.id).length} ad sets</div>`;
  else if(r.lv==="adset"){const c=d.campaigns[x.c]||{}; head=`<div><button class="t" data-am-set="${r.id}">${esc(x.n)}</button><div class="s">${esc(c.n||"")}</div>`;}
  else{const s=d.adsets[x.s]||{}; const post=x.post?`<a href="https://www.facebook.com/${esc(x.post)}" target="_blank" rel="noopener">Post ID ${esc(x.post)}</a>`:"No post ID";
    head=`${thumb(x)}<div><div class="t" style="color:var(--ink);cursor:default">${esc(x.n)}</div><div class="s">${post}</div><div class="s">${esc(s.n||"")}</div>`;}
  const extra=r.lv==="ad"?"":[budgetText(x,cur,r.lv==="adset"?d.campaigns[x.c]:null),bidText(x.bs,x.bid,cur)].filter(Boolean).map(esc).join(" · ");
  return `<div class="card"><div class="hd">${head}<div class="stl">${stCell(x)}${extra?`<span>${extra}</span>`:""}</div></div></div>${cardMx(r.m,r.p,cur)}${moreMx(r.id,r.m,r.p,cur)}</div>`;
}

// ---------- chart ----------
function series(d){
  let rows=[];
  if(S.set&&d.daily.adset[S.set]) rows=[d.daily.adset[S.set]];
  else if(S.camp&&d.daily.campaign[S.camp]) rows=[d.daily.campaign[S.camp]];
  else rows=Object.values(d.daily.campaign);
  const by={};
  rows.forEach(list=>list.forEach(([dt,sp,pu,val])=>{const o=by[dt]||(by[dt]={sp:0,pu:0,val:0}); o.sp+=sp; o.pu+=pu; o.val+=val;}));
  return Object.keys(by).sort().map(dt=>({dt,...by[dt],cpa:by[dt].pu?by[dt].sp/by[dt].pu:null}));
}
function svgChart(pts,key,kind,cur,color){
  const W=300,H=110,L=34,B=16,T=8, n=pts.length;
  const vals=pts.map(p=>p[key]).filter(v=>v!=null); if(!n||!vals.length) return `<svg viewBox="0 0 ${W} ${H}"><text x="${W/2}" y="${H/2}" text-anchor="middle">No data</text></svg>`;
  const max=Math.max(...vals)||1, bw=(W-L)/n, y=v=>T+(H-T-B)*(1-v/max);
  const lab=v=>kind==="money"?cur+nf(v,0):nf(v,0);
  let g=`<line x1="${L}" x2="${W}" y1="${y(max)}" y2="${y(max)}" stroke="var(--line)"/><line x1="${L}" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line)"/>
    <text x="${L-4}" y="${y(max)+3}" text-anchor="end">${lab(max)}</text><text x="${L-4}" y="${y(0)+3}" text-anchor="end">0</text>`;
  if(kind==="line"||key==="cpa"){
    let path="";pts.forEach((p,i)=>{if(p[key]==null) return; const X=L+bw*i+bw/2; path+=(path?"L":"M")+X.toFixed(1)+" "+y(p[key]).toFixed(1);});
    g+=`<path d="${path}" fill="none" stroke="${color}" stroke-width="2"/>`;
    pts.forEach((p,i)=>{if(p[key]==null) return; g+=`<circle cx="${(L+bw*i+bw/2).toFixed(1)}" cy="${y(p[key]).toFixed(1)}" r="${i===n-1?3.5:2}" fill="${color}"><title>${p.dt}: ${cur}${nf(p[key],2)}</title></circle>`;});
  }else{
    pts.forEach((p,i)=>{const v=p[key]||0; g+=`<rect x="${(L+bw*i+1).toFixed(1)}" y="${y(v).toFixed(1)}" width="${Math.max(bw-2,1).toFixed(1)}" height="${(y(0)-y(v)).toFixed(1)}" rx="1.5" fill="${color}" opacity="${i===n-1?1:.75}"><title>${p.dt}: ${kind==="money"?cur+nf(v,2):nf(v,0)}</title></rect>`;});
  }
  g+=`<text x="${L}" y="${H-3}">${pts[0].dt.slice(5)}</text><text x="${W}" y="${H-3}" text-anchor="end">${pts[n-1].dt.slice(5)}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${key} per day">${g}</svg>`;
}
function charts(d){
  const pts=series(d), cur=d.cur, last=pts[pts.length-1]||{};
  const scope=S.set?(d.adsets[S.set]||{}).n:S.camp?(d.campaigns[S.camp]||{}).n:`All ${d.brand} campaigns`;
  return `<div class="foot">Per day, last 30 days · ${esc(scope||"")}</div><div class="charts">
    <div class="chart"><div class="h">Amount spent <b>${last.sp!=null?cur+nf(last.sp,0):"—"}</b></div>${svgChart(pts,"sp","money",cur,"var(--accent)")}</div>
    <div class="chart"><div class="h">Purchases <b>${last.pu!=null?nf(last.pu,0):"—"}</b></div>${svgChart(pts,"pu","int",cur,"var(--ok)")}</div>
    <div class="chart"><div class="h">Cost per purchase <b>${last.cpa!=null?cur+nf(last.cpa,2):"—"}</b></div>${svgChart(pts,"cpa","money",cur,"var(--warn)")}</div></div>`;
}

// ---------- render ----------
function scopeVec(d,p){
  if(S.set) return vecOf(d.adsets[S.set]||{},p);
  if(S.camp) return vecOf(d.campaigns[S.camp]||{},p);
  return sumV(Object.values(d.campaigns).map(c=>vecOf(c,p)));
}
let VT=null;
function render(){
  const dir=VT; VT=null;
  root.classList.toggle("still",!dir);                       // cards only animate in on navigation
  if(dir&&document.startViewTransition&&!matchMedia("(prefers-reduced-motion:reduce)").matches){
    document.documentElement.dataset.vt=dir;
    let done=false; const upd=()=>{if(done) return; done=true; renderNow();};
    const t=document.startViewTransition(upd);
    t.finished.finally(()=>{delete document.documentElement.dataset.vt;});
    setTimeout(()=>{ if(!done){ try{t.skipTransition();}catch(_){} delete document.documentElement.dataset.vt; upd(); } },150);  // never hang on a transition
  } else renderNow();
}
function renderNow(){
  const lk=[S.brand,S.level,S.camp,S.set,S.q,S.st,S.period,S.sort.k,S.sort.d].join("|"); if(lk!==S.lk){S.lk=lk;S.lim=40;}
  const d=CACHE[S.brand]; if(!d){load();return;}
  const cur=d.cur, per=S.period;
  const now=derive(scopeVec(d,per)), prev=hasPrev()?derive(scopeVec(d,PK(per))):null;
  const K=[["spend","Amount spent","money",""],["purch","Purchases","int","up"],["cpa","Cost per purchase","money","down"],["roas","Purchase ROAS","x","up"],...EXTRA.filter(([k])=>SEL.includes(k)&&!["imp","clicks","reach","lpv","atc","ic"].includes(k))];
  const rows=rowsFor(d);
  const counts={campaign:Object.keys(d.campaigns).length,adset:Object.values(d.adsets).filter(x=>!S.camp||x.c===S.camp).length,
    ad:Object.values(d.ads).filter(x=>(!S.set||x.s===S.set)&&(!S.camp||(d.adsets[x.s]||{}).c===S.camp)).length};
  const crumb=[`<button data-am-crumb="all">All campaigns</button>`];
  if(S.camp) crumb.push(`<span class="x">›</span><button data-am-crumb="camp" title="${esc((d.campaigns[S.camp]||{}).n)}">${esc((d.campaigns[S.camp]||{}).n||"Campaign")}</button>`);
  if(S.set) crumb.push(`<span class="x">›</span><button data-am-crumb="set" title="${esc((d.adsets[S.set]||{}).n)}">${esc((d.adsets[S.set]||{}).n||"Ad set")}</button>`);
  const tot=derive(sumV(rows.map(r=>r.v))), ptot=hasPrev()?derive(sumV(rows.map(r=>vecOf(r.x,PK(per))))):null;
  const th=`<tr><th class="nm l" data-am-sort="name">${S.level==="campaign"?"Campaign":S.level==="adset"?"Ad set":"Ad"} ${S.sort.k==="name"?(S.sort.d>0?"↑":"↓"):""}</th>${COLS.map(([k,l])=>`<th class="${["status","budget","bid"].includes(k)?"l":""}" data-am-sort="${k}">${l} ${S.sort.k===k?(S.sort.d>0?"↑":"↓"):""}</th>`).join("")}</tr>`;
  const foot=`<tr><td class="nm">Total of ${rows.length} ${S.level==="campaign"?"campaigns":S.level==="adset"?"ad sets":"ads"}</td>${COLS.map(([k,l,kind,better])=>{
    if(["status","budget","bid","start","reach","freq"].includes(k)) return `<td></td>`;
    return `<td class="num">${fmt(kind,tot[k],cur)}${ptot?`<span class="sub">${delta(k,tot[k],ptot[k],better)}</span>`:""}</td>`;}).join("")}</tr>`;
  root.innerHTML=`
  <div class="row"><h1>Ad Desk</h1>${modeSwitch()}
    <div class="seg">${BRANDS.map(([k,l])=>`<button aria-pressed="${k===S.brand}" data-am-brand="${k}">${l}</button>`).join("")}</div>
    ${liveBadge(d)}<span class="upd">Past periods ${esc(d.hist_date)} · read only</span></div>
  <div class="row"><div class="seg" role="group" aria-label="Date range">${PERIODS.map(([k,l])=>`<button aria-pressed="${k===per}" data-am-period="${k}">${l}</button>`).join("")}</div>
    <label class="tgl"><input type="checkbox" id="am-cmp" ${S.cmp?"checked":""} ${hasPrev()?"":"disabled"}> Compare with ${S.period==="today"?"yesterday":"previous period"}${S.period==="max"?" (not for Maximum)":""}</label></div>
  <div class="crumb">${crumb.join("")}</div>
  <div class="kpis">${K.map(([k,l,kind,better])=>`<div class="kpi"><div class="k">${l}</div><div class="v">${fmt(kind,now[k],cur)}</div>${prev?`<div>${delta(k,now[k],prev[k],better)||'<span class="dl neutral">'+(S.cmp?"no change":"&nbsp;")+'</span>'}</div>`:""}</div>`).join("")}</div>
  ${charts(d)}
  <div class="row"><div class="seg" role="tablist">${LEVELS.map(([k,l])=>`<button aria-pressed="${k===S.level}" data-am-level="${k}">${l}<span class="c">${counts[k]}</span></button>`).join("")}</div>
    <label for="am-q" hidden>Search</label><input type="search" id="am-q" placeholder="Search name, ID or post ID" value="${esc(S.q)}">
    <label for="am-st" hidden>Status</label><select id="am-st">${STATUS_F.map(([k,l])=>`<option value="${k}" ${k===S.st?"selected":""}>${l}</option>`).join("")}</select>
    <label for="am-sort" hidden>Sort</label><select id="am-sort" class="msort">${[["name","Name"],...CARD_M.map(([k,l])=>[k,l]),...EXTRA.filter(([k])=>!CARD_M.some(c=>c[0]===k)).map(([k,l])=>[k,l])].map(([k,l])=>`<option value="${k}" ${k===S.sort.k?"selected":""}>Sort: ${l}</option>`).join("")}</select></div>
  <div class="row"><button class="tgl mxb" data-am-mx="1" aria-expanded="${!!S.mxOpen}">Metrics · ${SEL.length} on ${S.mxOpen?"▴":"▾"}</button></div>${S.mxOpen?mxPanel():""}
  <div class="tbl">${!PHONE.matches&&rows.length?`<table><thead>${th}</thead><tbody>${rows.map(r=>`<tr>${nameCell(r,d)}${cells(r,d)}</tr>`).join("")}</tbody><tfoot>${foot}</tfoot></table>`:`<div class="empty">Nothing here for this filter and period.</div>`}</div>
  <div class="cards">${PHONE.matches&&rows.length?rows.slice(0,S.lim).map(r=>card(r,d)).join("")+(rows.length>S.lim?`<button class="more" data-am-more="1">Show ${Math.min(40,rows.length-S.lim)} more · ${rows.length-S.lim} left</button>`:"")+`<div class="card tot"><div class="t" style="color:var(--ink);cursor:default">Total of ${rows.length} ${S.level==="campaign"?"campaigns":S.level==="adset"?"ad sets":"ads"}</div>${cardMx(tot,ptot,cur)}${moreMx("total",tot,ptot,cur)}</div>`:`<div class="empty">Nothing here for this filter and period.</div>`}</div>
  <p class="foot">Same numbers as Ads Manager (purchases = website purchases, link clicks, Meta's own attribution). Reach is not added up in the total row: Meta counts unique people per level. To change something in Meta, ask in the Scheduler chat.</p>`;
  const q=document.getElementById("am-q");
  q.addEventListener("input",e=>{S.q=e.target.value.trim(); const pos=e.target.selectionStart; clearTimeout(window.__amq); window.__amq=setTimeout(()=>{root.classList.add("still"); renderNow(); const n=document.getElementById("am-q"); n.focus(); try{n.setSelectionRange(pos,pos);}catch(_){}},250);} );
  document.getElementById("am-st").addEventListener("change",e=>{S.st=e.target.value; keep(); render();});
  document.getElementById("am-sort").addEventListener("change",e=>{const k=e.target.value; S.sort={k,d:k==="name"?1:-1}; render();});
  document.getElementById("am-cmp").addEventListener("change",e=>{S.cmp=e.target.checked; keep(); render();});
}

document.addEventListener("click",e=>{
  const b=e.target.closest("[data-am-camp],[data-am-set],[data-am-crumb],[data-am-level],[data-am-brand],[data-am-period],[data-am-more],[data-am-mx],[data-am-mxreset]");
  if(!b) return;
  const ds=b.dataset;
  if(ds.amMx){ e.stopPropagation(); S.mxOpen=!S.mxOpen; root.classList.add("still"); const y=scrollY; renderNow(); scrollTo(0,y); return; }
  if(ds.amMxreset){ e.stopPropagation(); SEL=DEF_SEL.slice(); try{localStorage.setItem("addesk-metrics",JSON.stringify(SEL));}catch(_){} setCols(); root.classList.add("still"); renderNow(); return; }
  if(ds.amMore){ e.stopPropagation(); S.lim+=40; root.classList.add("still"); const y=scrollY; renderNow(); scrollTo(0,y); return; }
  VT=(ds.amCamp||ds.amSet)?"fwd":ds.amCrumb?"back":"fade";
  if(ds.amCamp||ds.amSet||ds.amCrumb) setTimeout(()=>{const c=root.querySelector(".crumb"); if(c&&c.getBoundingClientRect().top<0) c.scrollIntoView({behavior:"smooth",block:"start"});},80);
},true);
PHONE.addEventListener("change",()=>{if(CACHE[S.brand]) renderNow();});
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-am-theme],[data-am-mode],[data-am-brand],[data-am-period],[data-am-level],[data-am-camp],[data-am-set],[data-am-crumb],[data-am-sort]");
  if(!b) return;
  const ds=b.dataset;
  if(ds.amTheme){THEME=THEME===ds.amTheme?"":ds.amTheme; try{localStorage.setItem("addesk-theme",THEME);}catch(_){}
    applyTheme(); placeDeskSwitch(); if(S.mode==="am") render(); return;}
  if(ds.amMode){setMode(ds.amMode);return;}
  if(ds.amBrand){S.brand=ds.amBrand;S.camp=null;S.set=null;S.level="campaign";keep();load();return;}
  if(ds.amPeriod){S.period=ds.amPeriod;keep();render();return;}
  if(ds.amLevel){S.level=ds.amLevel;if(ds.amLevel==="campaign"){S.camp=null;S.set=null;}if(ds.amLevel==="adset")S.set=null;render();return;}
  if(ds.amCamp){S.camp=ds.amCamp;S.set=null;S.level="adset";render();return;}
  if(ds.amSet){S.set=ds.amSet;S.camp=(CACHE[S.brand].adsets[ds.amSet]||{}).c||S.camp;S.level="ad";render();return;}
  if(ds.amCrumb){if(ds.amCrumb==="all"){S.camp=null;S.set=null;S.level="campaign";}else if(ds.amCrumb==="camp"){S.set=null;S.level="adset";}else S.level="ad";render();return;}
  if(ds.amSort){const k=ds.amSort; S.sort=S.sort.k===k?{k,d:-S.sort.d}:{k,d:k==="name"?1:-1}; render();}
});
window.addEventListener("hashchange",()=>{if(location.hash==="#ads-manager"&&S.mode!=="am") setMode("am");});
// ---------- LIVE: today's numbers + status every 30 s via the viewer's Supabase connector ----------
// A Supabase function pulls Meta every 2 minutes into table addesk_live; the page reads that table.
const LIVE={state:"wait",at:null,err:null,rows:{}};
const LIVE_Q={project_id:"imsemifptkaiyofasnjh",query:"select brand, data, updated_at, error from public.addesk_live"};
function parseRows(p){
  if(Array.isArray(p)) return p;
  if(p&&typeof p==="object"&&Array.isArray(p.result)) return p.result;
  // Supabase answers {result: "...<untrusted-data-…>\n[ {...} ]\n</untrusted-data-…>..."}: take the JSON array out
  const t=typeof p==="string"?p:(p&&typeof p.result==="string"?p.result:"");
  const a=t.indexOf("[{"), b=t.lastIndexOf("}]");
  if(a<0||b<0) return [];
  try{return JSON.parse(t.slice(a,b+2));}catch(e){return [];}
}
function applyLive(key){
  const d=CACHE[key], r=LIVE.rows[key]; if(!d||!r||!r.data) return;
  const L=r.data, T=L.today||{}, ST=L.st||{};
  for(const [k,coll] of [["campaign","campaigns"],["adset","adsets"],["ad","ads"]]){
    const list=d[coll], st=ST[k]||{};
    for(const [id,x] of Object.entries(st)){ const cur=list[id]||(list[id]={m:{}}); Object.assign(cur,x); }
    if(L.st_at) for(const [id,x] of Object.entries(list)) if(!st[id]) x.st=(k==="campaign"&&x.st==="PAUSED")?"PAUSED":"OFF";
    for(const x of Object.values(list)) if(x.m) delete x.m.today;
    for(const [id,v] of Object.entries(T[k]||{})){ const cur=list[id]; if(cur){ cur.m=cur.m||{}; cur.m.today=v; } }
  }
  d.live_at=r.updated_at;
}
function liveBadge(d){
  if(LIVE.state==="off") return `<span class="live off" title="${esc(LIVE.err||"")}">Live off: ${esc(LIVE.err||"connect Supabase")} · today from ${esc(d.updated)}</span>`;
  if(!d.live_at) return `<span class="live wait">Connecting live data… · today from ${esc(d.updated)}</span>`;
  const t=new Date(d.live_at), age=(Date.now()-t)/60000;
  const hh=t.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
  return `<span class="live ${age<6?"on":"old"}"><span class="pulse"></span>Live · Meta read at ${esc(hh)}${age>=6?` (${Math.round(age)} min ago)`:""}</span>`;
}
async function startLive(){
  let sig="";
  const tick=async()=>{
    try{
      const rows=await window.ADDESK.live();
      if(!rows.length){ LIVE.state="off"; LIVE.err="no access"; }
      else {
        LIVE.state="on"; LIVE.err=null;
        const s=rows.map(r=>r.brand+r.updated_at).join("|"); if(s===sig) return; sig=s;
        rows.forEach(r=>{LIVE.rows[r.brand]=r;}); Object.keys(CACHE).forEach(applyLive);
      }
    }catch(e){ LIVE.err="live data is retrying"; }
    if(CACHE[S.brand]&&!(document.activeElement&&document.activeElement.id==="am-q")){ const y=scrollY; root.classList.add("still"); renderNow(); scrollTo(0,y); }
  };
  await tick();
  setInterval(tick,30000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden) tick();}); // fresh numbers when the app comes back
}
function boot(){root.hidden=false; load(); startLive();}
window.ADDESK_BOOT=boot;
})();
