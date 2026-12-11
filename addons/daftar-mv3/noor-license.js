/* Membership gate for Noor Tools: permit is issued after a verified Notebook login.
 * This script runs in the Firefox background, isolated from Noor's page JavaScript. */
(function(){'use strict';
const API='https://czljzhwmtqmtmlsbwgyz.supabase.co/functions/v1/noor-addon-license';
const NOTEBOOK='https://rouhous.github.io/School-Teacher-Notebook-App/school-edition/school-notebook.html';
const NOOR='https://lms.moe.gov.om/';
const KEY='stnNoorEntitlement:v1', INSTALL='stnNoorInstallId:v1', SUBJECT='stnActiveTeacherId';
const NOOR_ID_ENABLED=true; // phase 1: Noor account id is bound to the registered Notebook teacher (server bind/verify live since 2026-11-30)
const BINDING='stnNoorBinding:v1', GRACE_MS=7*24*3600*1000;
let lastChecked=0, seenUid='';
const validUid=u=>typeof u==='string'&&/^[A-Za-z0-9_-]{4,64}$/.test(u);
async function binding(){return (await browser.storage.local.get(BINDING))[BINDING]||null}
async function setBinding(uid){await browser.storage.local.set({[BINDING]:{uid,verifiedAt:Date.now()}})}
const fromNotebook=s=>String(s?.url||'').split('?')[0].split('#')[0]===NOTEBOOK;
const fromNoor=s=>String(s?.url||'').startsWith(NOOR);
const validId=s=>typeof s==='string'&&/^[a-f\d]{32}$/.test(s);
async function installId(){
 const store=await browser.storage.local.get(INSTALL);
 if(validId(store[INSTALL]))return store[INSTALL];
 const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);
 const id=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 await browser.storage.local.set({[INSTALL]:id});return id;
}
async function verifyRemote(data){
 const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},cache:'no-store',
  body:JSON.stringify({action:'verify',permit:data.permit,installId:data.installId,subject:data.subject,...(NOOR_ID_ENABLED&&validUid(data.noorUid)?{noorUid:data.noorUid}:{})}),
  signal:AbortSignal.timeout(16000)});
 const payload=await r.json().catch(()=>({}));
 if(!r.ok||!payload.ok)return {ok:false,networkError:r.status>=500,reason:payload.reason||'MEMBERSHIP_NOT_VERIFIED'};
 if(payload.subject!==data.subject||!(Number(payload.expiresAt)*1000>Date.now()))return {ok:false,reason:'PERMIT_MISMATCH'};
 return {ok:true,expiresAt:payload.expiresAt,permit:typeof payload.permit==='string'?payload.permit:''};
}
async function bindRemote(saved,uid){
 const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},cache:'no-store',body:JSON.stringify({action:'bind',permit:saved.permit,installId:saved.installId,subject:saved.subject,noorUid:uid}),signal:AbortSignal.timeout(16000)});
 const p=await r.json().catch(()=>({}));
 if(!r.ok||!p.ok)return {ok:false,networkError:r.status>=500,reason:p.reason||'NOOR_BIND_REFUSED'};
 return {ok:true,expiresAt:p.expiresAt,permit:typeof p.permit==='string'?p.permit:''};
}
async function recogniseRemote(uid){
 try{
  const id=await installId();
  const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},cache:'no-store',body:JSON.stringify({action:'recognise',noorUid:uid,installId:id}),signal:AbortSignal.timeout(16000)});
  const p=await r.json().catch(()=>({}));
  if(r.status===429)return {ok:false,reason:'RATE_LIMITED'};
  if(!r.ok||!p.ok)return {ok:false,networkError:r.status>=500,reason:p.reason||p.error||'NOOR_NOT_REGISTERED'};
  if(typeof p.permit!=='string'||typeof p.subject!=='string'||!(Number(p.expiresAt)*1000>Date.now()))return {ok:false,reason:'PERMIT_MISMATCH'};
  await browser.storage.local.set({[SUBJECT]:p.subject,[KEY]:{permit:p.permit,installId:id,subject:p.subject,expiresAt:p.expiresAt}});
  return {ok:true,subject:p.subject,expiresAt:p.expiresAt};
 }catch(_){return {ok:false,networkError:true}}
}
async function statusNoorId(){
 // Noor identity mode: the Notebook is not needed at runtime. Identity comes from the Noor page.
 const store=await browser.storage.local.get([KEY,SUBJECT]);
 const saved=store[KEY]; let teacher=store[SUBJECT];
 if(!saved?.permit||!saved.subject||saved.installId!==await installId()){
  // 2.8.236: recognise the teacher by the Noor account id alone (reinstall, new browser or new device). The Notebook is only for the first registration.
  if(!validUid(seenUid))return {ok:false,reason:'OPEN_NOOR_LOGGED_IN_TO_VERIFY'};
  const rr=await recogniseRemote(seenUid);
  if(rr.ok){await setBinding(seenUid);lastChecked=Date.now();return {ok:true,subject:rr.subject,expiresAt:rr.expiresAt};}
  if(rr.networkError)return {ok:false,reason:'NOOR_BIND_PENDING'};
  return {ok:false,reason:rr.reason==='NOOR_NOT_REGISTERED'?'NOOR_NOT_REGISTERED':(rr.reason==='RATE_LIMITED'?'RATE_LIMITED':'OPEN_NOTEBOOK_TO_VERIFY')};
 }
 // 2.8.196: the saved activation plus the Noor account id decide access. A drifted teacher
 // pointer (older builds wrote it differently) heals itself and never locks the teacher out.
 const heal=async()=>{if(teacher!==saved.subject){teacher=saved.subject;await browser.storage.local.set({[SUBJECT]:teacher});}};
 const b=await binding();
 if(seenUid&&b?.uid&&b.uid!==seenUid)return {ok:false,reason:'NOOR_ACCOUNT_NOT_REGISTERED'};
 if(seenUid){
  await heal();
  if(!b){ // first visit after enrollment: bind this Noor account to the activation
   try{const r=await bindRemote(saved,seenUid);
   if(r.ok){await setBinding(seenUid);saved.expiresAt=r.expiresAt||saved.expiresAt;if(r.permit)saved.permit=r.permit;await browser.storage.local.set({[KEY]:saved});lastChecked=Date.now();return {ok:true,subject:saved.subject,expiresAt:saved.expiresAt};}
   if(r.networkError)return {ok:false,reason:'NOOR_BIND_PENDING'};
   return {ok:false,reason:r.reason};
  }catch(_){return {ok:false,reason:'NOOR_BIND_PENDING'}}
  }
  if(Date.now()-lastChecked<10*60*1000)return {ok:true,subject:saved.subject,expiresAt:saved.expiresAt};
  let remote;try{remote=await verifyRemote({...saved,noorUid:seenUid})}catch(_){remote={ok:false,networkError:true}};
  if(remote.ok){saved.expiresAt=remote.expiresAt;if(remote.permit)saved.permit=remote.permit;await browser.storage.local.set({[KEY]:saved});await setBinding(seenUid);lastChecked=Date.now();return {ok:true,subject:saved.subject,expiresAt:saved.expiresAt};}
  if(remote.networkError)return Date.now()-b.verifiedAt<GRACE_MS?{ok:true,offline:true,subject:saved.subject,expiresAt:saved.expiresAt}:{ok:false,reason:'OPEN_NOOR_LOGGED_IN_TO_VERIFY'};
  await browser.storage.local.remove([KEY,BINDING]);return {ok:false,reason:remote.reason||'MEMBERSHIP_INACTIVE'};
 }
 // Noor id not readable (not logged in, page changed): grace on the last verified state.
 if(b&&Date.now()-b.verifiedAt<GRACE_MS){await heal();return {ok:true,grace:true,subject:saved.subject,expiresAt:saved.expiresAt};}
 if(teacher!==saved.subject)return {ok:false,reason:'OPEN_NOTEBOOK_TO_VERIFY'}; // drifted pointer and no Noor proof: one Notebook login re-keys everything
 return {ok:false,reason:'OPEN_NOOR_LOGGED_IN_TO_VERIFY'};
}
async function status(){if(NOOR_ID_ENABLED)return statusNoorId();return statusLegacy();}
async function statusLegacy(){
 const saved=(await browser.storage.local.get([KEY,SUBJECT]))[KEY];
 if(!saved?.permit||!saved.subject||saved.installId!==await installId()||!saved.expiresAt||saved.expiresAt*1000<=Date.now())return {ok:false,reason:'OPEN_NOTEBOOK_TO_VERIFY'};
 const active=(await browser.storage.local.get(SUBJECT))[SUBJECT];
 if(saved.subject!==active)return {ok:false,reason:'TEACHER_CHANGED'};
 if(Date.now()-lastChecked<10*60*1000)return {ok:true,subject:saved.subject,expiresAt:saved.expiresAt};
 let remote;try{remote=await verifyRemote(saved)}catch(_){remote={ok:false,networkError:true}}
 if(remote.ok){lastChecked=Date.now();return {ok:true,subject:saved.subject,expiresAt:saved.expiresAt}}
 if(remote.networkError)return {ok:true,offline:true,subject:saved.subject,expiresAt:saved.expiresAt};
 await browser.storage.local.remove(KEY);return {ok:false,reason:remote.reason||'MEMBERSHIP_INACTIVE'};
}
async function authorized(){const result=await status();if(!result.ok)throw Error(result.reason==='NOOR_NOT_REGISTERED'?'هذا الحساب غير مسجّل في دفتر نور، سجّل مرة واحدة من الدفتر.':result.reason==='OPEN_NOTEBOOK_TO_VERIFY'?'خدمات نور حصرية للمعلمين المعتمدين في دفتر المعلم. افتح الدفتر بحسابك وحدّث التحقق قبل استخدام الإضافة.':'تعذر تأكيد اعتمادك في نور حاليا. راجع رسالة نور في الصفحة.');return result;}
async function receive(msg){
 const id=await installId();if(!msg||msg.installId!==id||!msg.permit||typeof msg.teacherId!=='string'||!msg.teacherId)return {ok:false,error:'INVALID_MEMBERSHIP'};
 const auth=await verifyRemote({permit:msg.permit,installId:id,subject:msg.teacherId});
 if(!auth.ok)return {ok:false,error:auth.reason||'MEMBERSHIP_NOT_APPROVED'};
 const previous=(await browser.storage.local.get(SUBJECT))[SUBJECT];
 if(previous&&previous!==msg.teacherId)await browser.storage.local.remove(['noorSmartRunV1','noorSmartPanelOpen',BINDING]);
 await browser.storage.local.set({[SUBJECT]:msg.teacherId,[KEY]:{permit:msg.permit,installId:id,subject:msg.teacherId,expiresAt:auth.expiresAt}});
 lastChecked=Date.now();return {ok:true,expiresAt:auth.expiresAt};
}
browser.runtime.onMessage.addListener((msg,sender)=>{
 if(!msg)return false;
 if(msg.type==='STN_LICENSE_CHALLENGE'&&fromNotebook(sender))return installId().then(id=>({ok:true,installId:id}));
 if(msg.type==='STN_SET_ACTIVE_TEACHER'&&fromNotebook(sender))return receive(msg).catch(e=>({ok:false,error:String(e.message||e).slice(0,120)}));
 if(msg.type==='STN_NOOR_IDENTITY'&&fromNoor(sender)){seenUid=validUid(msg.uid)?msg.uid:'';return Promise.resolve({ok:true})}
 if(msg.type==='STN_LICENSE_STATUS'&&(fromNoor(sender)||fromNotebook(sender))){if(fromNoor(sender)&&validUid(msg.uid))seenUid=msg.uid;return status();}
 return false;
});
// School edition is free: no task limits. These keep the shared 2.8.235 code paths open.
const gate=async()=>({ok:true}),countPrep=async()=>({ok:true}),groupsOf=()=>new Set(['basic','p1','p2','cx']);
const caps=async()=>({mode:'school',custom:true,groups:['basic','p1','p2','cx']});
globalThis.STN_NOOR_LICENSE=Object.freeze({authorized,status,gate,countPrep,caps,groupsOf});
})();
