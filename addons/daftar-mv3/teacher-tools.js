'use strict';
(()=>{
const api=typeof browser!=='undefined'?browser:chrome;
const $=id=>document.getElementById(id);
const el=(tag,props={},kids=[])=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(props)){if(k==='text')e.textContent=v;else if(k==='class')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v);}for(const c of [].concat(kids))if(c)e.append(c);return e;};
// Point rules: the OFFICIAL Ministry weights page (s.moe.gov.om, «الأوزان والحدود القصوى»), Dec 3 2026.
// Replaces the earlier circulated summary. Extra official rules: duplicate files count once
// per teacher per semester; questions with the same publish date count as one day; adding over
// 25 items in a day voids the excess; deleting content removes its points; fake/empty/repeated
// content is audited out and deliberate abuse zeroes and freezes the account.
const RULES=[
 {id:'vclass',name:'الفصل الافتراضي «الفصل الذكي»*',pts:100,cap:null,note:'100 نقطة، وتتناسب مع حضور الطلبة ومشاركتهم (مثال الوزارة: حضور نصف الطلبة = 65 نقطة)'},
 {id:'academy',name:'حضور دورة أكاديمية كلاسيرا',pts:100,cap:null,note:'100 نقطة لكل دورة (رسمي)'},
 {id:'scorm',name:'رفع درس تفاعلي بصيغة SCORM',pts:40,cap:null,note:'40 نقطة لكل ملف (رسمي)'},
 {id:'topic',name:'إنشاء موضوع في غرف النقاش*',pts:20,cap:null,note:'20 نقطة كاملة إذا ردّ جميع الطلبة، وتتناسب مع عدد الردود لا المشاهدات'},
 {id:'attach',name:'رفع ملف في مرفقات المادة',pts:15,cap:10,note:'15 نقطة. الحد الرسمي 10 ملفات في اليوم عبر كل المكتبات والمرفقات معًا؛ مشاركة الملف مع المدرسة +10% ومع المجتمع التعليمي +30%'},
 {id:'video',name:'رفع فيديو من الجهاز',pts:15,cap:null,note:'15 نقطة، ويدخل ضمن حد 10 ملفات في اليوم'},
 {id:'library',name:'مكتبات الوثائق والصوتيات والعروض والبرامج والفلاشات والألعاب (لكل ملف)',pts:15,cap:null,note:'15 نقطة لكل ملف، ويدخل ضمن حد 10 ملفات في اليوم'},
 {id:'youtube',name:'إضافة فيديو من يوتيوب',pts:10,cap:null,note:'10 نقاط'},
 {id:'image',name:'رفع صورة في مكتبة الصور',pts:3,cap:null,note:'3 نقاط'},
 {id:'site',name:'إضافة موقع تعليمي',pts:2,cap:null,note:'نقطتان'},
 {id:'message',name:'إرسال رسالة أو الرد عليها*',pts:1,cap:5,note:'نقطة واحدة، بحد أقصى 5 في اليوم (كما أبلغنا المعلم؛ غير مذكورة في صفحة الوزارة)، وتتوقف على قراءة المستلمين'},
 {id:'like',name:'التفاعل بإعجاب أو «فهم»',pts:1,cap:null,note:'نقطة واحدة لكل إعجاب أو فهم (رسمي)'},
 {id:'question',name:'سؤال (اختبار/واجب/نشاط)',pts:5,cap:20,note:'5 نقاط للمفردة، والحد الرسمي 20 مفردة في اليوم؛ أكثر من 25 في اليوم يُسقط الزائد، وتُحتسب النقاط عندما يحلّها الطلبة فقط'}];
let teacher='local',D={coach:{log:{},card:'',now:'',goal:''}};
const KEY=()=>'stnToolsV1:'+teacher;
const uid=()=>Math.random().toString(36).slice(2,10);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
async function load(){
 try{const t=(await api.storage.local.get('stnActiveTeacherId')).stnActiveTeacherId;if(/^[A-Za-z0-9_:\-.]{3,200}$/.test(String(t||'')))teacher=String(t);}catch(_){}
 const o=(await api.storage.local.get(KEY()))[KEY()];if(o&&typeof o==='object')D=Object.assign(D,o);
 D.coach=Object.assign({log:{},card:'',now:'',goal:''},D.coach||{});
 if('classes' in D||'settings' in D||'sel' in D){D={coach:D.coach};await api.storage.local.set({[KEY()]:D});}
}
let st;const save=()=>{clearTimeout(st);st=setTimeout(()=>api.storage.local.set({[KEY()]:D}),200);};
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.tab));}));
// ---- coach
function renderCoach(){
 const day=today();$('coachDate').textContent=day;const log=D.coach.log[day]=D.coach.log[day]||{};
 const box=$('coachRows');box.textContent='';let total=0;
 for(const r of RULES){const n=Math.max(0,Math.min(log[r.id]|0,r.cap||9999));log[r.id]=n;total+=n*r.pts;
  const b=el('b',{text:String(n)});
  const set=v=>{log[r.id]=Math.max(0,Math.min(v,r.cap||9999));save();renderCoach();};
  box.append(el('div',{class:'cr'},[el('div',{},[el('span',{text:r.name+' ('+r.pts+' نقطة)'}),el('small',{text:r.note})]),
   el('div',{class:'cnt'},[el('button',{text:'−',onclick:()=>set(n-1),'aria-label':'إنقاص'}),b,el('button',{text:'+',onclick:()=>set(n+1),'aria-label':'زيادة'})])]));}
 $('coachTotal').textContent=String(total);
 const now=Number($('ptsNow').value),goal=Number($('ptsGoal').value),p=$('coachPlan');p.textContent='';
 if(!(goal>0)||!(now>=0)||$('ptsGoal').value===''){p.append(el('span',{text:'اكتب نقاطك الحالية وهدفك لتظهر الحسبة.'}));return;}
 const need=goal-now;if(need<=0){p.append(el('span',{text:'وصلت إلى هدفك.'}));return;}
 p.append(el('div',{text:'المتبقي: '+need+' نقطة.'}));
 p.append(el('div',{text:'بالدروس التفاعلية فقط: '+Math.ceil(need/40)+' ملف (40 نقطة لكل ملف).'}));
 const dayMax=15*10+5*20+1*5;
 p.append(el('div',{text:'بالمرفقات فقط: '+Math.ceil(need/15)+' مرفق، أي '+Math.ceil(Math.ceil(need/15)/10)+' يومًا على الأقل (10 في اليوم).'}));
 p.append(el('div',{text:'بالأسئلة فقط: '+Math.ceil(need/5)+' سؤال، أي '+Math.ceil(Math.ceil(need/5)/20)+' يومًا على الأقل (20 في اليوم).'}));
 p.append(el('div',{text:'بالمرفقات والأسئلة والرسائل معًا بالحد اليومي ('+dayMax+' نقطة في اليوم دون الدروس التفاعلية): '+Math.ceil(need/dayMax)+' يومًا على الأقل.'}));
 p.append(el('small',{text:'حسبة تقديرية من القواعد أعلاه فقط. الرصيد الرسمي هو ما تعرضه الوزارة.'}));
}
$('ptsNow').addEventListener('input',()=>{D.coach.now=$('ptsNow').value;save();renderCoach();});
$('ptsGoal').addEventListener('input',()=>{D.coach.goal=$('ptsGoal').value;save();renderCoach();});
$('myCardText').addEventListener('input',()=>{D.coach.card=$('myCardText').value.slice(0,20000);save();});
function download(name,type,text){const u=URL.createObjectURL(new Blob([text],{type}));const a=el('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);}
// ---- data
$('exp').addEventListener('click',()=>{download('noor-tools-backup-'+today()+'.json','application/json',JSON.stringify({app:'noor-tools',v:1,data:D}));$('dataMsg').textContent='تم تنزيل النسخة.';});
$('imp').addEventListener('change',async()=>{const f=$('imp').files[0];if(!f)return;try{const o=JSON.parse(await f.text());if(o?.app!=='noor-tools'||!o.data||!o.data.coach&&typeof o.data.coach==='object')throw 0;
 if(!confirm('سيستبدل هذا بياناتك الحالية في هذه الصفحة. هل تتابع؟'))return;D.coach=Object.assign({log:{},card:'',now:'',goal:''},D.coach||{});await api.storage.local.set({[KEY()]:D});init();$('dataMsg').textContent='تم الاستيراد.';}catch(_){$('dataMsg').textContent='الملف غير صالح.';$('dataMsg').className='msg err';}});
function init(){$('ptsNow').value=D.coach.now||'';$('ptsGoal').value=D.coach.goal||'';$('myCardText').value=D.coach.card||'';renderCoach();}
load().then(init);
})();
