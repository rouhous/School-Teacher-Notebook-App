/* Reads the Noor account id that Noor itself writes into its page (var user_id = '...').
 * Runs in the isolated content-script world, reads inline script text only.
 * Never reads cookies, names or tokens. */
(()=>{'use strict';
if(window!==top||!/^\/teacher(?:\/|$)/.test(location.pathname))return;
const api=typeof browser!=='undefined'?browser:chrome;
const RE=/\bvar\s+user_id\s*=\s*(['"])([A-Za-z0-9_-]{4,64})\1/;
function readUid(){
 for(const s of document.scripts){if(s.src)continue;const m=RE.exec(s.textContent||'');if(m)return m[2];}
 return '';
}
let last='';window.STN_NOOR_UID=readUid();
async function report(){
 const uid=readUid();window.STN_NOOR_UID=uid;
 if(uid===last&&uid)return;last=uid;
 try{await api.runtime.sendMessage({type:'STN_NOOR_IDENTITY',uid})}catch(_){}
}
report();
setTimeout(report,2500);
})();
