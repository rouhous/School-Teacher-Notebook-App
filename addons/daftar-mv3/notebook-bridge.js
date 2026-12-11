/* The Notebook page emits the current teacher's opaque Google subject only after
 * its approved session check succeeds. Do not transfer Google credentials. */
(function () {
  'use strict';
  const api = typeof browser !== 'undefined' ? browser : chrome;
  const origin=location.origin;
  if (origin!=='https://rouhous.github.io') return;
  const isAuthenticated=()=>!document.getElementById('schoolAuthCover');
  let activeTeacher='';
  const validTeacher=t=>typeof t==='string' && /^[A-Za-z0-9_:\-.]{3,200}$/.test(t);
  const safeReply=(type,extra)=>window.postMessage({type,...extra},origin);
  async function handleIdentity(message){
    if (!isAuthenticated() || !validTeacher(message.teacherId))return;
    try {
      const result=await api.runtime.sendMessage({type:'STN_SET_ACTIVE_TEACHER',teacherId:message.teacherId,permit:message.permit,installId:message.installId});
      if (result?.ok){activeTeacher=message.teacherId;safeReply('STN_NOOR_ADDON_CONNECTED',{version:api.runtime.getManifest().version});}
      else safeReply('STN_NOOR_MEMBERSHIP_ERROR',{reason:result?.error||'verification_failed'});
    } catch(e){console.warn('[Noor unified] identity link:',e.message);}
  }
  window.addEventListener('message',event=>{
    if(event.source!==window||event.origin!==origin)return;
    let data=event.data;
    if(typeof data==='string'){try{data=JSON.parse(data)}catch{return;}}
    if(!data||typeof data!=='object')return;
    if(data.type==='STN_NOOR_ACTIVE_TEACHER')void handleIdentity(data);
  });
  async function ask(){if(!isAuthenticated())return;try{const response=await api.runtime.sendMessage({type:'STN_LICENSE_CHALLENGE'});if(response?.ok&&response.installId)safeReply('STN_NOOR_WHOAMI',{installId:response.installId})}catch(_){}}
  document.addEventListener('DOMContentLoaded',ask,{once:true});
  ask();
  const o=new MutationObserver(()=>{
    if(isAuthenticated()){o.disconnect();ask();}
  });
  o.observe(document.documentElement,{childList:true,subtree:true});
})();
