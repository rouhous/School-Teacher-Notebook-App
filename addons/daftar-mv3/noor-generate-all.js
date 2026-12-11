/* دفتر نور — توليد كل المهام (2.8.195)
   Sequencing brain for the hub's "كل المهام" card. Pure state + plan logic;
   the hub injects adapters (execute/probe/status/sleep) that drive the real
   task flows, so this file is fully testable with invented data. */
(function(){'use strict';
const QUEUE_KEY='stnNoorGenAllQueue:v1';
const OPTS_KEY='stnGenAllOpts:v1';
const MAX_AGE=8*3600*1000;
const TASKS=['preparation','activities','scorm','attachments','exam'];
const PER_LESSON=['preparation','activities','scorm','attachments']; // exam runs once at the end
const TASK_LABELS={preparation:'التحضير',activities:'النشاط',scorm:'درس تفاعلي',attachments:'مرفق',exam:'الاختبار'};

/* Points rules: the OFFICIAL Ministry weights page (s.moe.gov.om, «الأوزان والحدود القصوى»),
   same values as the points coach in teacher-tools.js. Estimate only; the Ministry count is final. */
const POINTS={scorm:40,attachment:15,question:5,questionDailyCap:20,attachDailyCap:10};

function defaultOptions(){return{
 preparation:{saveMode:'review',periods:2},
 activities:{count:5,kinds:['mcq','true_false'],itemMode:'single'},
 scorm:{quantity:1,level:''},
 attachments:{format:'pptx',topics:['flow']},
 exam:{count:20,minutes:20,freq:'once'}};}

function mergeOptions(saved){
 const d=defaultOptions(),o=saved&&typeof saved==='object'?saved:{};
 const out={};
 for(const t of TASKS)out[t]={...d[t],...(o[t]&&typeof o[t]==='object'?o[t]:{})};
 if(!Array.isArray(out.activities.kinds)||!out.activities.kinds.length)out.activities.kinds=[...d.activities.kinds];
 if(!Array.isArray(out.attachments.topics)||!out.attachments.topics.length)out.attachments.topics=[...d.attachments.topics];
 out.activities.count=clampInt(out.activities.count,1,10,d.activities.count);
 out.preparation.periods=clampInt(out.preparation.periods,1,12,d.preparation.periods);
 out.scorm.quantity=clampInt(out.scorm.quantity,1,10,d.scorm.quantity);
 out.exam.count=clampInt(out.exam.count,1,30,d.exam.count);
 out.exam.minutes=clampInt(out.exam.minutes,1,300,d.exam.minutes);
 if(!['once','perLesson'].includes(out.exam.freq))out.exam.freq='once';
 if(!['review','auto'].includes(out.preparation.saveMode))out.preparation.saveMode='review';
 if(!['pptx','pdf','html'].includes(out.attachments.format))out.attachments.format='pptx';
 if(!['single','bulk'].includes(out.activities.itemMode))out.activities.itemMode='single';
 return out;
}
function clampInt(v,min,max,fb){const n=Number(v);if(!Number.isFinite(n))return fb;return Math.min(max,Math.max(min,Math.round(n)));}

/* School-day calendar: Friday and Saturday are always skipped (same rule as
   the hub's lesson chain). Day 0 is the picked start date itself. */
function addSchoolDays(iso,n){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||''));
 if(!m)return '';
 const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]));
 const fmt=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');
 let left=Math.max(0,Number(n)||0);
 while(left>0){d.setDate(d.getDate()+1);if(![5,6].includes(d.getDay()))left--;}
 return fmt(d);
}

/* ---- 2.8.199 multi-row plan: rows = selected lessons (class + unit + lesson + sessions),
   one date, task ticks. Counts per lesson come from the default plan (sized to the
   official daily caps) or from the teacher's own numbers. ---- */
const FILE_CAP=POINTS.attachDailyCap,Q_CAP=POINTS.questionDailyCap,SCORM_PER_ROW_MAX=3;
const PLAN_KEY='stnGenAllPlan:v1';
function rowRef(r){
 const cls=String(r.short||r.label||'').replace(/\s+/g,' ').trim().slice(0,14);
 return cls+' · و'+r.unitNo+' د'+r.lessonNo+(Number(r.sessions)>1?' ×'+r.sessions:'');
}
function distinctClasses(rows){return new Set((rows||[]).map(r=>String(r.cid))).size;}
/* Default plan: split the official daily caps (10 files, 20 questions) over the chosen lessons.
   SCORM comes first (40 points), at most 3 per lesson so content stays varied; attachments take
   the leftover file slots; questions share the 20/day. */
function defaultPlan(n,enabled,exam,classes){
 const out={scorm:0,attach:0,questions:0,warnings:[]};
 n=Math.max(0,Math.round(Number(n)||0));if(!n)return out;
 const en=enabled||{},ex=exam||{};
 let left=FILE_CAP;
 if(en.scorm){
  if(n>FILE_CAP){out.scorm=1;out.warnings.push('عدد الدروس ('+n+') أكبر من الحد اليومي للملفات ('+FILE_CAP+'): الزائد لن يُحتسب في اليوم نفسه.');}
  else{
   // keep one attachment slot per lesson when it fits, then give SCORM the rest (max 3 per lesson)
   const reserve=en.attachments&&Math.floor((FILE_CAP-n)/n)>=1?n:0;
   out.scorm=Math.min(SCORM_PER_ROW_MAX,Math.floor((FILE_CAP-reserve)/n));
  }
  left=Math.max(0,FILE_CAP-n*out.scorm);
 }
 if(en.attachments)out.attach=(n<=left||(!en.scorm&&n<=FILE_CAP))?1:0;
 const examQ=ex.on?(Number(ex.count)||20)*Math.max(1,classes||1):0;
 if(en.activities&&!(ex.on&&ex.mode==='replace')){
  const budget=Q_CAP-examQ;
  out.questions=Math.max(0,Math.min(10,Math.floor(budget/n)));
  if(out.questions<1){out.questions=1;out.warnings.push('الأسئلة تتجاوز الحد اليومي ('+Q_CAP+'): الزائد لن يُحتسب.');}
 }
 return out;
}
function examInfo(ex,rows){return{on:!!(ex&&ex.on),mode:ex&&ex.mode==='with'?'with':'replace',count:clampInt(ex&&ex.count,1,30,20),minutes:clampInt(ex&&ex.minutes,1,300,20),classes:distinctClasses(rows)};}
function effectivePlan(rows,enabled,exam,options,useDefault){
 const o=mergeOptions(options),ex=examInfo(exam,rows),n=(rows||[]).length;
 if(useDefault!==false)ex.count=Math.min(ex.count,20); // default plan only: exam 20 items max
 if(useDefault!==false){const d=defaultPlan(n,enabled,ex,ex.classes);return{eff:{scorm:d.scorm,attach:d.attach,questions:d.questions},warnings:d.warnings,ex};}
 // 2.8.206: manual (custom) mode is unlimited; only the points estimate is capped at the official daily limits
 return{eff:{scorm:o.scorm.quantity,attach:1,questions:o.activities.count},warnings:[],ex};
}
function pointsRows(rows,enabled,exam,options,useDefault){
 const n=(rows||[]).length,en=enabled||{},P=effectivePlan(rows,en,exam,options,useDefault),ex=P.ex,e=P.eff;
 const sc=en.scorm?n*e.scorm:0,at=en.attachments?n*e.attach:0;
 const q=(en.activities&&!(ex.on&&ex.mode==='replace'))?n*e.questions:0,eq=ex.on?ex.count*ex.classes:0;
 const scC=Math.min(sc,FILE_CAP),atC=Math.min(at,Math.max(0,FILE_CAP-scC)),qt=q+eq,qC=Math.min(qt,Q_CAP);
 const warnings=P.warnings.slice();
 if(sc+at>FILE_CAP)warnings.push('الملفات '+(sc+at)+' تتجاوز الحد اليومي '+FILE_CAP+': الزائد لا يُحتسب.');
 if(qt>Q_CAP)warnings.push('الأسئلة '+qt+' تتجاوز الحد اليومي '+Q_CAP+': الزائد لا يُحتسب.');
 const perTask={preparation:0,activities:q*POINTS.question,scorm:scC*POINTS.scorm,attachments:atC*POINTS.attachment,exam:eq*POINTS.question};
 return{perTask,counts:{scorm:sc,attach:at,questions:q,examQuestions:eq,files:sc+at},eff:e,
  points:scC*POINTS.scorm+atC*POINTS.attachment+qC*POINTS.question,warnings};
}
function buildRowSteps(plan){
 const rows=plan.rows||[],en=plan.enabled||{},steps=[];
 const P=effectivePlan(rows,en,plan.exam,plan.options,plan.useDefault),ex=P.ex,e=P.eff;
 const base=(r,i,task,opt)=>({task,rowIdx:i,cid:String(r.cid),label:r.label,grade:r.grade,subject:r.subject||'',semester:String(r.semester||'1'),
  unitNo:String(r.unitNo),lessonNo:Number(r.lessonNo),sessions:clampInt(r.sessions,1,10,1),date:/^\d{4}-\d{2}-\d{2}$/.test(String(r.date||''))?String(r.date):String(plan.date||''),
  opt:opt||{},status:'pending',attempts:0,error:''});
 rows.forEach((r,i)=>{
  const s=clampInt(r.sessions,1,10,1);
  if(en.preparation)steps.push(base(r,i,'preparation',{periods:s}));
  if(en.activities&&!(ex.on&&ex.mode==='replace')&&e.questions>0)steps.push(base(r,i,'activities',{count:e.questions}));
  if(en.scorm&&e.scorm>0)steps.push(base(r,i,'scorm',{quantity:e.scorm}));
  if(en.attachments&&e.attach>0)steps.push(base(r,i,'attachments',{}));
 });
 if(ex.on){const last=new Map();rows.forEach((r,i)=>last.set(String(r.cid),i));
  for(const i of last.values())steps.push(base(rows[i],i,'exam',{count:ex.count,minutes:ex.minutes}));}
 return steps;
}

async function getJob(){
 try{
  const j=(await browser.storage.local.get(QUEUE_KEY))[QUEUE_KEY];
  return j&&Date.now()-j.createdAt<MAX_AGE?j:null;
 }catch(_){return null}
}
async function setJob(j){await browser.storage.local.set({[QUEUE_KEY]:{...j,updatedAt:Date.now()}});}
async function saveJob(job){const c=await getJob();if(c&&c.phase!=='running'&&c.phase!==job.phase&&['paused','stopped'].includes(c.phase))job.phase=c.phase;await setJob(job);}
async function clearJob(){await browser.storage.local.remove(QUEUE_KEY).catch(()=>{});}
async function loadOptions(){
 try{return mergeOptions((await browser.storage.local.get(OPTS_KEY))[OPTS_KEY])}catch(_){return defaultOptions()}
}
async function saveOptions(o){await browser.storage.local.set({[OPTS_KEY]:mergeOptions(o)}).catch(()=>{});}

function createJob({teacherId,plan,options}){
 const rows=(plan.rows||[]).map(r=>({...r}));
 return{id:(globalThis.crypto?.randomUUID?crypto.randomUUID():'g'+Date.now()+Math.random().toString(36).slice(2,8)),
  createdAt:Date.now(),updatedAt:Date.now(),teacherId:String(teacherId||''),
  rows,form:{date:String(plan.date||''),publishDate:String(plan.publishDate||''),enabled:{...(plan.enabled||{})}},
  options:mergeOptions(options||plan.options),
  steps:buildRowSteps({...plan,rows,options:options||plan.options}),current:-1,phase:'running',note:''};
}

function stepLabel(step){return (TASK_LABELS[step.task]||step.task)+' — '+rowRef({short:step.label,unitNo:step.unitNo,lessonNo:step.lessonNo,sessions:1});}
function progressText(job){
 const total=job.steps.length,done=job.steps.filter(s=>s.status==='done').length;
 const idx=job.current>=0?job.current:job.steps.findIndex(s=>['pending','running'].includes(s.status));
 const step=job.steps[idx];
 return{total,done,skipped:job.steps.filter(s=>s.status==='skipped').length,
  failed:job.steps.filter(s=>s.status==='failed').length,idx,step};
}
function statusText(job){
 const p=progressText(job);
 if(job.phase==='complete')return summaryText(job);
 if(job.phase==='stopped')return 'أُلغيت الخطة. ما حُفظ في نور يبقى محفوظًا.';
 if(job.phase==='paused')return '⏸ الخطة متوقفة مؤقتًا ('+(progressText(job).done)+' من '+progressText(job).total+' تمّت). اضغط «متابعة» لتكمل من حيث توقفت.';
 const step=p.step;
 if(!step)return summaryText(job);
 const pos='('+(p.idx+1)+'/'+p.total+')';
 if(step.status==='failed')return '⚠ توقفت مهمة '+stepLabel(step)+' '+pos+(step.error?': '+step.error:'')+' — أعد المحاولة أو تخطَّها.';
 if(step.status==='awaiting')return '⏸ مهمة '+stepLabel(step)+' '+pos+' تحتاج تدخلك في نور. راجعها ثم اضغط «تمت المهمة، تابع»، أو تخطَّها.';
 return '▶ جارٍ تنفيذ: '+stepLabel(step)+' '+pos+' — مهمة واحدة في كل مرة.';
}
function summaryText(job){
 const p=progressText(job);
 return '✓ اكتملت خطة كل المهام: تم '+p.done+'، تخطيت '+p.skipped+'، فشل '+p.failed+' من '+p.total+'. راجع النتائج في نور.';
}

/* Driver: runs pending steps in order. Returns as soon as it must wait —
   for a page navigation, a failed step, or a step that needs the teacher.
   The hub re-enters via run()/resume() and the manual actions below. */
async function run(adapters){
 const sleep=adapters.sleep||(ms=>new Promise(r=>setTimeout(r,ms)));
 while(true){
  const job=await getJob();
  if(!job||job.phase!=='running')return job;
  const idx=job.steps.findIndex(s=>['pending','running'].includes(s.status));
  if(idx<0){job.phase='complete';await saveJob(job);adapters.status(statusText(job));return job;}
  job.current=idx;const step=job.steps[idx];
  adapters.status(statusText(job));
  if(step.status==='pending'){
   step.status='running';step.attempts=(step.attempts||0)+1;step.error='';step.token=Date.now();
   try{step.baseline=await adapters.baseline(step,job);}catch(_){step.baseline=null;}
   await saveJob(job);
   let r;
   try{r=await adapters.execute(step,job);}
   catch(e){
    step.status='failed';step.error=String(e?.message||e).slice(0,200);await saveJob(job);
    adapters.status(statusText(job));return job;
   }
   await saveJob(job);
   if(job.phase!=='running')return job;
   if(r==='navigating'){adapters.status(statusText(job)+' — بعد الانتقال أكمل تلقائيًا.');return job;}
  }
  const outcome=await poll(step,job,adapters,sleep);
  if(outcome.status==='aborted')return job;
  step.status=outcome.status;if(outcome.error)step.error=outcome.error;
  await saveJob(job);adapters.status(statusText(job));
  if(step.status!=='done')return job;
 }
}

async function poll(step,job,adapters,sleep){
 const timeout=adapters.stepTimeoutMs||15*60*1000,idleLimit=adapters.idleTimeoutMs||90*1000;
 const started=Date.now();let idleSince=null;
 while(true){
  const cur=await getJob();if(!cur||cur.phase!=='running')return{status:'aborted'};
  const p=await adapters.probe(step,job);
  if(p&&typeof p==='object'){
   if(p.state==='done')return{status:'done'};
   if(p.state==='failed')return{status:'failed',error:String(p.error||'فشل غير معروف').slice(0,200)};
   if(p.state==='awaiting')return{status:'awaiting'};
  }
  if(p==='done')return{status:'done'};
  if(p==='failed')return{status:'failed',error:''};
  if(p==='awaiting')return{status:'awaiting'};
  if(p==='idle'){idleSince=idleSince||Date.now();if(Date.now()-idleSince>idleLimit)return{status:'awaiting'};}
  else idleSince=null;
  if(Date.now()-started>timeout)return{status:'awaiting'};
  await sleep(adapters.pollIntervalMs||2000);
 }
}

/* After a page reload: if the interrupted step's flow is still alive keep
   polling it; if nothing is alive re-run the step from the start. */
async function resume(adapters){
 const job=await getJob();
 if(!job||job.phase!=='running')return job;
 const step=job.steps[job.current];
 if(!step||step.status!=='running')return run(adapters);
 let p;
 try{p=await adapters.probe(step,job);}catch(_){p='idle';}
 if(p==='idle'){step.status='pending';await setJob(job);}
 return run(adapters);
}

async function manual(action){
 const job=await getJob();
 if(!job||!['running','paused'].includes(job.phase))return null;
 const step=job.steps[job.current];
 if(action==='cancel'){job.phase='stopped';await setJob(job);return job;}
 if(action==='pause'){if(job.phase==='running'){job.phase='paused';await setJob(job);}return job;}
 if(action==='continue'){if(job.phase==='paused'){job.phase='running';await setJob(job);}return job;}
 if(!step)return job;
 // 2.8.206: retry/skip work on any unfinished step (a stalled 'running' step too)
 if(action==='retry'&&step.status!=='done'&&step.status!=='skipped'){step.status='pending';step.error='';if(job.phase==='paused')job.phase='running';}
 else if(action==='skip'&&step.status!=='done'&&step.status!=='skipped'){step.status='skipped';step.error='';if(job.phase==='paused')job.phase='running';}
 else if(action==='confirm'&&step.status==='awaiting'){step.status='done';step.error='';}
 await setJob(job);return job;
}

globalThis.NoorGenerateAll=Object.freeze({QUEUE_KEY,OPTS_KEY,PLAN_KEY,TASKS,PER_LESSON,TASK_LABELS,POINTS,
 defaultOptions,mergeOptions,addSchoolDays,rowRef,defaultPlan,effectivePlan,pointsRows,buildRowSteps,distinctClasses,
 getJob,setJob,clearJob,loadOptions,saveOptions,createJob,
 statusText,summaryText,progressText,stepLabel,run,resume,manual});
})();
