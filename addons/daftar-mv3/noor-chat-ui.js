/* Noor assistant chat (2.8.185). One separate chat and preference list per task (preparation, activities, scorm, exam, attachments).
 * It lives inside the Noor hub next to the support/portal buttons (installed by noor-hub.js) and is shown only when the remote switch
 * (or the per-device test switch) says so. Not connected to the support chat. */
(function(){
'use strict';
if(window.NoorChatUI)return;
const api=typeof browser!=='undefined'?browser:chrome;
const send=m=>api.runtime.sendMessage(m);
const LABEL={preparation:'التحضير',activities:'الأنشطة',scorm:'الدروس التفاعلية',exam:'الاختبارات',attachments:'المرفقات'};
const LOOK={preparation:{i:'📝',n:'مساعد التحضير',c:'#0b6b57',bg:'#e8f5ef'},activities:{i:'🎯',n:'مساعد الأنشطة',c:'#b45309',bg:'#fff4e0'},scorm:{i:'🧩',n:'مساعد الدروس التفاعلية',c:'#6d28d9',bg:'#f1eafd'},exam:{i:'📋',n:'مساعد الاختبارات',c:'#b91c1c',bg:'#fdeaea'},attachments:{i:'📎',n:'مساعد المرفقات',c:'#0369a1',bg:'#e6f3fb'}};
let inst=null;const visCbs=[];
function el(t,css,txt){const n=document.createElement(t);if(css)n.style.cssText=css;if(txt!=null)n.textContent=txt;return n}
const BTN='border:0;border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit;';
function install(root,getTask){
 if(inst||!root)return;
 const statusEl=root.querySelector('#stnHubStatus');if(!statusEl)return;
 let row=root.querySelector('.stnContactRow');
 if(!row){row=el('div','margin:6px 0');statusEl.parentNode.insertBefore(row,statusEl)}
 const open=el('button','', '💬 مساعدي');open.type='button';open.id='stnHubAssistant';open.className='stnBtn outline';open.hidden=true;
 const dock=root.querySelector('#stnHubDetails');let bar=null;
 if(dock){bar=el('div','margin:8px 0 2px');bar.id='stnHelperBar';dock.append(bar);open.style.width='100%';bar.append(open)}
 else{const c=row.querySelector('#stnHubContact');if(c)c.after(open);else row.append(open)}
 const box=el('div','display:none;border:1px solid #c6daca;border-radius:10px;padding:10px;margin:6px 0;background:#fff;color:#111;direction:rtl');
 if(bar)bar.append(box);else row.after(box);
 const title=el('strong','');
 const note=el('p','margin:4px 0 8px;color:#555;font-size:12px','اكتب ما تريده لهذه المهمة فقط، وسيُحفظ كتفضيل.');
 const list=el('div','margin-bottom:8px');
 const ta=el('textarea','width:100%;box-sizing:border-box;min-height:60px;font:inherit;');ta.placeholder='مثال: استخدم كلمة محددة، أو اتبع مرجعًا معينًا';
 const go=el('button',BTN+'background:#0b6b57;color:#fff;margin-top:6px','حفظ تفضيلي');
 const msg=el('p','margin:6px 0 0;color:#a00;font-size:12px'),ok=el('p','margin:6px 0 0;color:#0b6b57;font-size:12px');
 const stat=el('pre','display:none;margin:8px 0 0;padding:6px;background:#f6f6f6;border-radius:6px;font-size:11px;direction:ltr;white-space:pre-wrap');
 let statOpen=false;const statBtn=el('button','display:none;margin:8px 0 0;border:0;background:none;color:#555;font:11px Tahoma,Arial,sans-serif;text-decoration:underline;cursor:pointer','📊 إحصائيات الاختبار');statBtn.type='button';statBtn.onclick=()=>{statOpen=!statOpen;stat.style.display=statOpen&&stat.textContent?'block':'none'};
 const more=el('details','margin:2px 0 6px');const sm=el('summary','cursor:pointer;color:#555;font-size:12px','ℹ️ التفضيلات المحفوظة والتعليمات');more.append(sm,note,list);
 box.append(title,more,ta,go,ok,msg,statBtn,stat);
 const scopeTxt=s=>[s.subject==='*'?'كل المواد':s.subject,s.grade==='*'?'كل الصفوف':'صف '+s.grade].join(' / ');
 let lastTask=null;
 function look(){const task=getTask(),k=LOOK[task]||LOOK.preparation;
  if(lastTask!==null&&lastTask!==task){ta.value='';ok.textContent='';msg.textContent=''}lastTask=task;
  title.textContent=k.i+' '+k.n+' — تفضيلات هذه المهمة فقط';title.style.color=k.c;
  box.style.background=k.bg;box.style.border='2px solid '+k.c;go.style.background=k.c;
  open.textContent=k.i+' '+k.n;open.style.cssText='background:'+k.c+';color:#fff;border:0;border-radius:8px;padding:7px 10px;cursor:pointer;font:inherit;'+(document.getElementById('stnHelperBar')?'width:100%;display:block;text-align:center;':'')}
 async function refresh(){
  const task=getTask();look();msg.textContent='';ok.textContent='';
  if(!task){list.textContent='';list.append(el('p','color:#a00;margin:4px 0','اضغط ⚙ على مهمة واحدة أولًا، ثم اكتب طلبها.'));return}
  const r=await send({type:'NOOR_PB_LIST'}).catch(()=>null);list.textContent='';
  if(!r||!r.ok){msg.textContent='الميزة غير متاحة الآن.';return}
  const mine=r.entries.filter(e=>e.scope&&e.scope.task===task);
  if(!mine.length)list.append(el('p','color:#777;margin:4px 0','لا توجد تفضيلات محفوظة لهذه المهمة.'));
  for(const e of mine){
   const row2=el('div','border-bottom:1px solid #eee;padding:4px 0;'+(e.enabled===false?'opacity:.5':''));
   row2.append(el('div','',e.text),el('small','color:#777',scopeTxt(e.scope)+' '));
   const ed=el('button',BTN+'background:#e6f0ea;margin:0 4px','تعديل');
   ed.onclick=()=>{const t=el('textarea','width:100%;box-sizing:border-box;font:inherit;');t.value=e.text;const sv=el('button',BTN+'background:#0b6b57;color:#fff;margin:4px 4px 0 0','حفظ');sv.onclick=async()=>{await send({type:'NOOR_PB_UPDATE',id:e.id,text:t.value});refresh()};row2.replaceChildren(t,sv)};
   const t=el('button',BTN+'background:#eee;margin:0 4px',e.enabled===false?'تفعيل':'إيقاف');t.onclick=async()=>{await send({type:'NOOR_PB_UPDATE',id:e.id,enabled:e.enabled===false});refresh()};
   const d=el('button',BTN+'background:#fde;margin:0 4px','حذف');d.onclick=async()=>{if(confirm('حذف هذا التفضيل؟')){await send({type:'NOOR_PB_DELETE',id:e.id});refresh()}};
   row2.append(ed,t,d);list.append(row2);
  }
  const st=await send({type:'NOOR_PB_STATS'}).catch(()=>null);
  if(st&&st.ok){statBtn.style.display='inline-block';stat.style.display=statOpen?'block':'none';const x=st.stats;stat.textContent='TEST VIEW (this device only)\nactive days: '+x.days_active+'\nmessages: '+x.messages+' | saved: '+x.saved+' | refused: '+x.refused+'\ncontent generations that used preferences: '+x.preps_with_prefs+'\n'+x.per_day.map(d=>d.day+'  msgs '+(d.p||0)+' saved '+(d.ok||0)+' used '+(d.prep||0)).join('\n')}else{stat.style.display='none';statBtn.style.display='none';}
 }
 go.onclick=async()=>{
  msg.textContent='';ok.textContent='';const task=getTask();
  if(!task){msg.textContent='اضغط ⚙ على مهمة واحدة أولًا ثم احفظ.';return}
  if(!ta.value.trim())return;go.disabled=true;go.textContent='جارٍ الحفظ…';
  const r=await send({type:'NOOR_PB_PROPOSE',text:ta.value,scope:{task}}).catch(()=>null);
  if(!r||!r.ok){go.disabled=false;go.textContent='حفظ تفضيلي';msg.textContent=(r&&r.error)||'هذا المساعد مخصص لتفضيلات المحتوى (التحضير، الأنشطة، الاختبارات، المرفقات) فقط. جرّب صياغة أخرى.';return}
  const p=r.proposal;const a=await send({type:'NOOR_PB_ADD',text:p.text,scope:{...p.scope,task},check:p.check});
  go.disabled=false;go.textContent='حفظ تفضيلي';
  if(a&&a.ok){ta.value='';refresh().then(()=>{ok.textContent='تم الحفظ لهذه المهمة: '+p.text})}else msg.textContent='تعذر الحفظ.';
 };
 open.onclick=()=>{const o=box.style.display==='none';box.style.display=o?'block':'none';if(o)refresh()};
 const REDUNDANT=['#stnHubScormCustom','#stnHubAttachCustom'];
 function foldBoxes(on){for(const sel of REDUNDANT){for(const e of root.querySelectorAll(sel)){
  if(on){if(e.value)e.value='';e.style.setProperty('display','none','important');e.dataset.noorChatHid='1'}
  else if(e.dataset.noorChatHid){e.style.removeProperty('display');delete e.dataset.noorChatHid}}}}
 inst={refresh:()=>{look();if(box.style.display!=='none')refresh()},setVisible:v=>{open.hidden=!v;if(!v)box.style.display='none';foldBoxes(!!v);visCbs.forEach(f=>{try{f(!!v)}catch(_){}})}};
 look();status();
}
async function status(){try{const r=await send({type:'NOOR_PB_STATUS'});if(inst)inst.setVisible(!!(r&&r.enabled))}catch(_){}}
async function hashSwitch(){
 const m=(location.hash||'').match(/noorchat-test-(on|off)/);if(!m)return;
 try{await send({type:'NOOR_PB_DEV',on:m[1]==='on'});if(history.replaceState)history.replaceState(null,'',location.pathname+location.search)}catch(_){}
 status();
}
// Targeted edit: ask Gemini to change only what the teacher requested, then rebuild the result from the ORIGINAL plus the changed
// leaves only. Anything Gemini touched outside the request is not an allowed key/shape change, and every change is listed for review.
function mergeEdit(cur,nxt,path,changes){
 if(cur&&typeof cur==='object'&&nxt&&typeof nxt==='object'&&Array.isArray(cur)===Array.isArray(nxt)){
  if(Array.isArray(cur)){
   if(cur.length!==nxt.length){changes.push({path,old:cur,new:nxt,whole:true});return JSON.parse(JSON.stringify(nxt))}
   return cur.map((v,i)=>mergeEdit(v,nxt[i],path+'['+i+']',changes));
  }
  const out={};for(const k of Object.keys(cur))out[k]=(k in nxt)?mergeEdit(cur[k],nxt[k],path?path+'.'+k:k,changes):cur[k];
  return out;
 }
 if(JSON.stringify(cur)!==JSON.stringify(nxt)&&(typeof cur===typeof nxt)){changes.push({path,old:cur,new:nxt});return nxt}
 return cur;
}
async function editResult(task,current,request){
 const r=await send({type:'NOOR_EDIT_RESULT',task,current,request}).catch(()=>null);
 if(!r||!r.ok)return {ok:false,error:(r&&r.error)||'تعذّر التعديل؛ لم يتغيّر شيء.'};
 const changes=[];const next=mergeEdit(current,r.next,'',changes);
 return {ok:true,next,changes};
}
const LABELS={objectives:'الأهداف',concepts:'المفاهيم',warmUp:'التمهيد',procedures:'الإجراءات والأنشطة',formative:'التقويم التكويني',closing:'التقويم الختامي',details:'ملاحظات'};
function renderChanges(changes){
 if(!changes.length)return 'لم يتغيّر شيء. (لا تغييرات مطابقة لطلبك، أو الطلب خارج نطاق التعديل.)';
 return 'تغيّر '+changes.length+' موضع فقط، وكل الباقي كما هو:\n\n'+changes.map(c=>{const n=(LABELS[c.path]||c.path)||'النتيجة';const f=v=>typeof v==='string'?v:JSON.stringify(v);return '• '+n+'\n   قبل: '+f(c.old)+'\n   بعد: '+f(c.new)}).join('\n\n');
}
async function enabledNow(){try{const r=await send({type:'NOOR_PB_STATUS'});return !!(r&&r.enabled)}catch(_){return false}}
window.NoorChatUI=Object.freeze({install,refresh:()=>inst&&inst.refresh(),status,editResult,renderChanges,enabled:enabledNow,onVisible:cb=>{visCbs.push(cb)}});
hashSwitch();window.addEventListener('hashchange',hashSwitch);setInterval(status,30*60*1000);
})();
