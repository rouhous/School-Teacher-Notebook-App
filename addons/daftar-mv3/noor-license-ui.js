/* Only extension controls are gated; Noor LMS itself always stays usable.
   2.8.156: the notice stays hidden by default. It appears only on a definitive denial,
   with a reason-aware Arabic message; transient errors retry silently in the background. */
(()=>{'use strict';
if(!/^\/teacher(?:\/|$)/.test(location.pathname)||window!==top)return;
const api=typeof browser!=='undefined'?browser:chrome;
const style=document.createElement('style');
style.textContent=`body.stn-noor-membership-locked #stnNoorHub,body.stn-noor-membership-locked #stnNoorToggle,body.stn-noor-membership-locked #noor-smart-activities-root,body.stn-noor-membership-locked #noor-prep-panel {display:none!important}`;
(document.head||document.documentElement).appendChild(style);
document.body?.classList.add('stn-noor-membership-locked');

let widget=null,busy=false,retries=0,recheckTimer=null;
function buildWidget(){
 widget=document.createElement('aside');widget.id='stnMembershipNotice';widget.dir='rtl';
 widget.style.cssText='position:fixed;z-index:2147483646;bottom:16px;right:12px;max-width:min(360px,calc(100vw - 24px));background:#fffefa;color:#164438;border:1px solid #d3b45f;border-top:4px solid #0f8f6b;border-radius:14px;padding:12px 14px;font:13px/1.8 Tahoma,Arial;box-shadow:0 8px 25px #153c3840';
 const heading=document.createElement('strong');
 heading.textContent='دفتر نور';
 heading.style.color='#0d6b53';
 const message=document.createElement('p');
 message.id='stnMembershipMessage';
 message.style.cssText='margin:5px 0 8px';
 const link=document.createElement('a');
 link.href='https://rouhous.github.io/School-Teacher-Notebook-App/school-edition/school-notebook.html';
 link.target='_blank';link.rel='noopener noreferrer';link.id='stnMembershipLink';
 link.style.color='#087a5b';link.style.fontWeight='700';link.textContent='فتح دفتر المعلم للتحقق';
 const retry=document.createElement('button');
 retry.type='button';retry.id='stnMembershipRetry';retry.textContent='إعادة الفحص';
 retry.style.cssText='cursor:pointer;border:1px solid #0f8f6b;border-bottom:3px solid #0a5c45;border-radius:8px;color:#fff;background:linear-gradient(#10956f,#076047);padding:4px 10px;font-family:inherit';
 widget.append(heading,message,link,document.createTextNode('　'),retry);
 (document.body||document.documentElement).appendChild(widget);
 retry.addEventListener('click',refresh);
}
const MESSAGES={
 OPEN_NOTEBOOK_TO_VERIFY:{text:'هذه الخدمات مخصصة للمعلمين المعتمدين. افتح دفتر المعلم وسجّل دخولك بحسابك لتفعيلها.',notebook:true},
 TEACHER_CHANGED:{text:'هذا الجهاز مفعّل لحساب آخر. افتح دفتر المعلم بحسابك المعتمد لاستعادة الوصول.',notebook:true},
 NOOR_ACCOUNT_NOT_REGISTERED:{text:'حساب نور الحالي غير مرتبط بتفعيلك. سجّل دخولك في نور بالحساب المعتمد ثم اضغط إعادة الفحص.',notebook:false},
 OPEN_NOOR_LOGGED_IN_TO_VERIFY:{text:'سجّل دخولك في نور ليتم التحقق من اعتمادك تلقائيًا.',notebook:false},
 NOOR_NOT_REGISTERED:{text:'هذا الحساب غير مسجّل في دفتر نور، سجّل مرة واحدة من الدفتر.',notebook:true},
 RATE_LIMITED:{text:'محاولات كثيرة. انتظر بضع دقائق ثم اضغط إعادة الفحص.',notebook:false},
 NOOR_BIND_PENDING:{text:'جارٍ ربط حسابك بالتفعيل… تأكد من الاتصال بالإنترنت ثم اضغط إعادة الفحص.',notebook:false},
 MEMBERSHIP_INACTIVE:{text:'تعذر تأكيد اعتمادك. افتح دفتر المعلم لتحديث التفعيل.',notebook:false}
};
function showMessage(text,showNotebook){
 if(!widget)buildWidget();
 widget.querySelector('#stnMembershipMessage').textContent=text;
 widget.querySelector('#stnMembershipLink').hidden=!showNotebook;
}
async function refresh(){
 if(busy)return;busy=true;
 try{
  const result=await api.runtime.sendMessage({type:'STN_LICENSE_STATUS',uid:window.STN_NOOR_UID||''});
  const allowed=result?.ok===true;
  retries=0;
  document.body?.classList.toggle('stn-noor-membership-locked',!allowed);
  if(allowed){widget?.remove();widget=null;if(recheckTimer){clearTimeout(recheckTimer);recheckTimer=null;}return;}
  const info=MESSAGES[result?.reason]||MESSAGES.MEMBERSHIP_INACTIVE;
  showMessage(info.text,info.notebook);
  if(result?.reason==='OPEN_NOOR_LOGGED_IN_TO_VERIFY'&&!recheckTimer)recheckTimer=setTimeout(()=>{recheckTimer=null;void refresh();},4000);
 }catch(_){ // transient: stay quiet and retry silently; never lock or nag on a network hiccup
  if(retries<3){retries++;setTimeout(()=>void refresh(),2500);return;}
  retries=0;
  document.body?.classList.remove('stn-noor-membership-locked');
  showMessage('تعذر الاتصال بخدمة التحقق. تأكد من الإنترنت ثم اضغط إعادة الفحص.',false);
 }finally{busy=false}
}
api.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes['stnNoorEntitlement:v1']||changes.stnActiveTeacherId))void refresh();});
void refresh();
})();
