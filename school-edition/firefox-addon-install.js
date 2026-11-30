/* Simple Firefox add-on entry in the School Teacher Notebook.
 * The indicator is shown only after a live connection message from Noor Tools. */
(function(){
'use strict';
const LIB='../addons/';
let connected=false;
let updatesPending=false;
const isAndroid=/Android/i.test(navigator.userAgent||'');
const cmp=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0?1:-1}return 0};
// The widget app opens the notebook with ?wv=<its versionCode>; remember it to know whether an APK update exists.
try{const wv=new URLSearchParams(location.search).get('wv');if(/^\d{1,6}$/.test(wv||''))localStorage.setItem('stn-widget-versioncode',wv);}catch(e){}
function paintBadge(){
 const nav=document.querySelector('.nav-btn[data-s="moe"]');
 if(nav){let dot=nav.querySelector('.stn-update-dot');
  if(updatesPending&&!dot){dot=document.createElement('span');dot.className='stn-update-dot';dot.setAttribute('aria-label','يوجد تحديث');dot.style.cssText='position:absolute;top:4px;inset-inline-end:calc(50% - 20px);width:10px;height:10px;border-radius:50%;background:#e11d48;border:2px solid #fff';nav.style.position='relative';nav.appendChild(dot);}
  if(!updatesPending&&dot)dot.remove();}
 updateLink();
}
async function checkUpdates(){
 let pending=false;
 try{
  const noorInstalled=localStorage.getItem('stn-noor-version');
  if(noorInstalled){
   const r=await fetch(LIB+'latest.json?r='+Date.now(),{cache:'no-store',credentials:'omit'});
   if(r.ok){const l=await r.json();if(/^\d+(\.\d+)*$/.test(l.version||'')&&cmp(l.version,noorInstalled)>0)pending=true;}
  }
  const wvInstalled=Number(localStorage.getItem('stn-widget-versioncode')||0);
  if(isAndroid&&wvInstalled){
   const r=await fetch(LIB+'widget/latest.json?r='+Date.now(),{cache:'no-store',credentials:'omit'});
   if(r.ok){const l=await r.json();if(Number(l.versionCode)>wvInstalled)pending=true;}
  }
 }catch(e){}
 updatesPending=pending;paintBadge();
}
setTimeout(checkUpdates,2500);setInterval(checkUpdates,6*60*60*1000);window.addEventListener('focus',()=>checkUpdates());

function updateLink(){
 const anchor=document.querySelector('#sc-moe a[href="../addons/"]') || document.getElementById('noorFirefoxInstallService');
 if(!anchor)return;
 anchor.id='noorFirefoxInstallService';
 anchor.href=LIB;
 anchor.textContent=(connected?'🧩 إضافات ✅':'🧩 إضافات')+(updatesPending?' 🔴':'');
 anchor.title=updatesPending?'يوجد تحديث — فتح صفحة الإضافات':(connected?'إضافة نور متصلة — فتح صفحة الإضافات':'فتح صفحة الإضافات: إضافة نور وويدجت أندرويد');
 anchor.setAttribute('aria-label',anchor.title);
 if(connected){
  anchor.dataset.addonConnected='true';
 }else{
  delete anchor.dataset.addonConnected;
 }
}

window.addEventListener('message',event=>{
 if(event.source!==window||event.origin!==location.origin||!event.data||typeof event.data!=='object')return;
 if(event.data.type==='STN_NOOR_WHOAMI'){
  void (async()=>{
   const installId=String(event.data.installId||'');
   if(!/^[a-f0-9]{32}$/.test(installId)){
    // Compatibility with earlier, already distributed signed XPIs. These older
    // builds only support the legacy identity handshake; do not revoke them.
    // The 2.8.37 extension always sends a 32-character install challenge.
    if(!document.getElementById('schoolAuthCover')&&typeof schoolNotebookSubject==='string'&&schoolNotebookSubject){
     window.postMessage({type:'STN_NOOR_ACTIVE_TEACHER',teacherId:schoolNotebookSubject},location.origin);
    }
    return;
   }
   if(document.getElementById('schoolAuthCover')||typeof schoolNotebookSubject!=='string'||!schoolNotebookSubject)return;
   try{
    // The Google/Passkey credential is sent ONLY from this page to our trusted
    // Supabase membership function. The extension receives a short-lived permit,
    // NEVER the Google credential, passkey token or Gemini key.
    const credential=typeof schoolNotebookCredential==='string'?schoolNotebookCredential:'';
    const auth=credential?{credential}:{access_token:typeof schoolNotebookPasskeyToken==='function'?await schoolNotebookPasskeyToken():''};
    if(!auth.credential&&!auth.access_token)throw Error('SESSION_REQUIRED');
    const response=await fetch('https://czljzhwmtqmtmlsbwgyz.supabase.co/functions/v1/noor-addon-license',{
     method:'POST',headers:{'content-type':'application/json'},cache:'no-store',
     body:JSON.stringify({action:'issue',installId,...auth})
    });
    const result=await response.json();
    if(!response.ok||!result.ok||result.subject!==schoolNotebookSubject||!result.permit)throw Error(result.reason||'NOT_APPROVED');
    window.postMessage({type:'STN_NOOR_ACTIVE_TEACHER',teacherId:result.subject,installId,permit:result.permit},location.origin);
   }catch(error){
    const anchor=document.getElementById('noorFirefoxInstallService');
    if(anchor){anchor.textContent='🧩 إضافة نور — تحقق من العضوية';anchor.title='أعد تسجيل الدخول إلى دفتر المعلم للتحقق من حسابك النشط.';}
    console.warn('[Noor membership] Verification unavailable; no access granted.');
   }
  })();
 }
 if(event.data.type==='STN_NOOR_MEMBERSHIP_ERROR'){const a=document.getElementById('noorFirefoxInstallService');if(a)a.title='لم تكتمل صلاحية إضافة نور؛ حدّث الجلسة وأعد فتح دفتر المعلم.';}
 if(event.data.type==='STN_NOOR_ADDON_CONNECTED'){
  connected=true;
  try{if(/^\d+(\.\d+)*$/.test(String(event.data.version||'')))localStorage.setItem('stn-noor-version',String(event.data.version));}catch(e){}
  updateLink();
  checkUpdates();
 }
});

if(document.readyState==='loading'){
 document.addEventListener('DOMContentLoaded',updateLink,{once:true});
}else{
 updateLink();
}
})();