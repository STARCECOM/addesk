/* Ad Desk phone app: login + data from Supabase. Read only.
   Data: addesk_hist (fixed periods, once a day, edge function addesk-hist) + addesk_live (today + status, every 2 min).
   Only accounts in addesk_users can read (RLS). The key below is the public publishable key: safe with RLS. */
(function(){
"use strict";
const SB_URL="https://imsemifptkaiyofasnjh.supabase.co";
const SB_KEY="sb_publishable_mj0eqW8fFZfhSoyZaxIKjA_tDHvKcOY";
const APP_URL=location.origin+location.pathname;
const NAMES={fay:"FAY",medi:"Medi"};
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

// ---------- data: same object the Ads Manager view (am.js) expects; build() in fetch_am.py, live added by applyLive() ----------
const EMPTY={names:{campaign:{},adset:{},ad:{}},parent:{adset:{},ad:{}},m:{campaign:{},adset:{},ad:{}},daily:{campaign:{},adset:{}},thumb:{},post:{}};
function build(brand,row){
  const H=(row&&row.data)||EMPTY, has30=mm=>mm&&"d30" in mm;
  const camps={},sets={},ads={};
  for(const [i,mm] of Object.entries(H.m.campaign||{})) if(has30(mm)) camps[i]={n:H.names.campaign[i]||"",st:"OFF",m:{...mm}};
  for(const [i,mm] of Object.entries(H.m.adset||{})){const c=H.parent.adset[i]; if(has30(mm)&&camps[c]) sets[i]={c,n:H.names.adset[i]||"",st:"OFF",m:{...mm}};}
  for(const [i,mm] of Object.entries(H.m.ad||{})){const s=H.parent.ad[i]; if(has30(mm)&&sets[s]) ads[i]={s,n:H.names.ad[i]||"",st:"OFF",post:(H.post||{})[i]||null,img:(H.thumb||{})[i]||null,m:{...mm}};}
  const keep=(lv,list)=>Object.fromEntries(Object.entries((H.daily||{})[lv]||{}).filter(([i])=>list[i]));
  return {v:1,brand:NAMES[brand],cur:"€",keys:["spend","imp","reach","clicks","lpv","atc","ic","purch","value"],
    updated:row&&row.day?row.day:"—",hist_date:H.date||"not built yet",campaigns:camps,adsets:sets,ads,
    daily:{campaign:keep("campaign",camps),adset:keep("adset",sets)}};
}
async function load(brand){
  const {data,error}=await sb.from("addesk_hist").select("data,day").eq("brand",brand).maybeSingle();
  if(error) throw error;
  return build(brand,data);
}
async function live(){
  const {data,error}=await sb.from("addesk_live").select("brand,data,updated_at,error");
  if(error) throw error;
  return data||[];
}
window.ADDESK={load,live,build};

// ---------- login ----------
function show(which){ $("login").hidden=which!=="login"; $("am")&&($("am").hidden=which!=="app"); $("noaccess").hidden=which!=="noaccess"; }
function msg(t,bad){ const m=$("lmsg"); m.textContent=t||""; m.className="lmsg"+(bad?" bad":""); }
let booted=false;
async function enter(){
  let rows=[];
  try{ rows=await live(); }catch(e){}
  if(!rows.length){ const {data}=await sb.auth.getUser(); $("nae").textContent=(data.user&&data.user.email)||""; show("noaccess"); return; }
  show("app");
  if(!booted){ booted=true; window.ADDESK_BOOT(); }
}
$("lform").addEventListener("submit",async e=>{
  e.preventDefault();
  const email=$("lemail").value.trim(), password=$("lpass").value, mode=e.submitter&&e.submitter.dataset.mode;
  if(!email||!password){ msg("Fill in email and password.",true); return; }
  msg(mode==="signup"?"Creating account…":"Logging in…");
  if(mode==="signup"){
    const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:APP_URL}});
    if(error){ msg(error.message,true); return; }
    if(data.session){ enter(); return; }
    msg("Account made. Open the confirmation email, tap the link, then come back here and log in.");
    return;
  }
  const {error}=await sb.auth.signInWithPassword({email,password});
  if(error){ msg(error.message==="Email not confirmed"?"Confirm your email first (check your inbox), then log in.":error.message,true); return; }
  enter();
});
$("lreset").addEventListener("click",async()=>{
  const email=$("lemail").value.trim(); if(!email){ msg("Fill in your email first.",true); return; }
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:APP_URL});
  msg(error?error.message:"Check your email for the reset link.",!!error);
});
document.addEventListener("click",async e=>{
  if(e.target.closest("[data-am-logout],#nalogout")){ await sb.auth.signOut(); location.reload(); }
});
sb.auth.onAuthStateChange((ev)=>{ if(ev==="PASSWORD_RECOVERY"){ const p=prompt("New password (min. 8 characters):"); if(p) sb.auth.updateUser({password:p}).then(({error})=>alert(error?error.message:"Password changed.")); } });
sb.auth.getSession().then(({data})=>{ if(data.session) enter(); else show("login"); });
})();
