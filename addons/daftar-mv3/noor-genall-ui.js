/* دفتر نور — واجهة «توليد الكل» داخل لوحة الإضافة (2.8.200). Tree of classes > units > lessons with sessions,
   one date, four tasks with points counters, an extra test and a default plan sized to the official daily caps.
   Everything is saved on the device only; the run is done by the hub's queue (noor-generate-all.js). */
(function(){'use strict';
function mount(m,opts){
 const GA=globalThis.NoorGenerateAll;if(!GA||!m)return;
 const q=id=>m.querySelector('#'+id),api=browser;
 let anyOpen=false;
 const PLAN_KEY=GA.PLAN_KEY,CATALOG_KEY='stnGenAllCatalog:v1',CONFIRM_KEY='stnGenAllConfirmed:v1';
 const treeKey=(t,c)=>'stnNoorCurriculumTree:v1:'+JSON.stringify([t,String(c)]);
 const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const todayISO=()=>iso(new Date());
 const plusISO=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d);};
 const mk=(t,props,txt)=>{const n=document.createElement(t);if(props)Object.assign(n,props);if(txt!=null)n.textContent=txt;return n;};
 const TASKS4=['preparation','activities','scorm','attachments'];
 let rows=[],catalog=null,openTask='preparation',custom={act:5,scorm:1};
 const taskChecked=t=>q('gaTask-'+t).checked===true;
 const enabledNow=()=>Object.fromEntries(GA.TASKS.map(t=>[t,taskChecked(t)]));
 const examNow=()=>({on:taskChecked('exam'),mode:q('gaExamMode').value==='with'?'with':'replace',count:Number(q('gaExamCount').value)||20,minutes:Number(q('gaExamMinutes').value)||20});
 const useDefault=()=>q('gaDefault').checked===true;
 function optionsFromPane(){
  if(useDefault()){/* shown numbers are computed; keep the teacher's own numbers untouched */}
  else{custom.act=Number(q('gaActCount').value)||5;custom.scorm=Number(q('gaScormQty').value)||1;}
  return{
   preparation:{saveMode:q('gaPrepAuto').checked?'auto':'review',periods:2},
   activities:{count:custom.act,kinds:[...q('gaActKinds').querySelectorAll('input:checked')].map(x=>x.value),itemMode:q('gaActItemMode').value||'single'},
   scorm:{quantity:custom.scorm,level:q('gaScormLevel').value||''},
   attachments:{format:q('gaAttFormat').value||'pptx',topics:[...q('gaAttTopics').querySelectorAll('input:checked')].map(x=>x.value)},
   exam:{count:Number(q('gaExamCount').value)||20,minutes:Number(q('gaExamMinutes').value)||20,freq:'once'}};
 }
 function planNow(){
  return{teacherId:catalog?.teacherId||'',rows,date:q('gaDate').value||todayISO(),publishDate:q('gaPublish').value||plusISO(7),
   enabled:enabledNow(),exam:examNow(),useDefault:useDefault(),options:optionsFromPane()};
 }
 function recompute(){
  const p=planNow(),est=GA.pointsRows(rows,p.enabled,p.exam,p.options,p.useDefault);
  // default plan: show the computed numbers in the count fields
  q('gaActCount').disabled=false;q('gaScormQty').disabled=false;
  if(useDefault()){q('gaActCount').value=String(Math.max(1,est.eff.questions||1));q('gaScormQty').value=String(Math.max(1,est.eff.scorm||1));}
  else{q('gaActCount').value=String(Math.min(custom.act,est.eff.questions||custom.act));q('gaScormQty').value=String(Math.min(custom.scorm,est.eff.scorm||custom.scorm));}
  const n=rows.length;
  const T=(t,txt)=>{q('gaPts-'+t).textContent=txt;};
  T('preparation',n?n+' درس\n'+rows.reduce((a,r)=>a+(Number(r.sessions)||1),0)+' حصة':'');
  T('activities',p.enabled.activities?(est.counts.questions?est.counts.questions+' سؤال\n'+est.counts.questions*GA.POINTS.question+' نقطة':'—'):'');
  T('scorm',p.enabled.scorm?est.counts.scorm+' درس\n'+est.perTask.scorm+' نقطة':'');
  T('attachments',p.enabled.attachments?est.counts.attach+' ملف\n'+est.perTask.attachments+' نقطة':'');
  T('exam',p.exam.on?est.counts.examQuestions+' سؤال\n'+est.perTask.exam+' نقطة':'');
  const P=GA.POINTS,elp=q('gaPoints');
  let t=n?'النقاط التقديرية لهذا اليوم: ~'+est.points+' نقطة. الملفات '+Math.min(est.counts.files,P.attachDailyCap)+'/'+P.attachDailyCap+'، الأسئلة '+Math.min(est.counts.questions+est.counts.examQuestions,P.questionDailyCap)+'/'+P.questionDailyCap+' (الحد اليومي).':'اختر درسًا واحدًا على الأقل لتظهر النقاط التقديرية.';
  elp.textContent=t;elp.classList.remove('over');
 }
 async function persist(){
  const p=planNow();
  await api.storage.local.set({[PLAN_KEY]:{teacherId:p.teacherId,rows:p.rows,date:p.date,publishDate:p.publishDate,enabled:p.enabled,exam:p.exam,useDefault:p.useDefault}}).catch(()=>{});
  await GA.saveOptions(p.options);
 }
 // ---- chips (the selection window) 2.8.206
 const chipText=r=>(r.short||r.label||'')+' · و'+(r.unitNo||'')+' د'+(r.lessonNo||'')+' · '+(Number(r.sessions)||1)+' حصص';
 function renderChips(){
  const box=q('gaChips');box.textContent='';
  rows.forEach((r,i)=>{
   const c=mk('span',{className:'gaChip',title:r.label+' › '+r.unitTitle+' › '+r.lessonTitle+(r.date?' · '+r.date:'')});
   c.append(mk('span',null,chipText(r)));
   const x=mk('button',{type:'button',title:'إزالة'},'✕');
   x.addEventListener('click',()=>{rows.splice(i,1);afterChange();});
   c.append(x);box.append(c);
  });
  q('gaChipsEmpty').hidden=rows.length>0;
 }
 const rowId=(cid,lessonId)=>cid+'|'+lessonId;
 function syncTreeFromRows(){updateTabs();}
 function afterChange(){renderChips();updateTabs();recompute();persist();}
 const PALETTE=['#0f766e','#b45309','#4338ca','#be185d','#15803d','#0369a1','#9333ea','#b91c1c'];
 function shortName(cls){
  let l=String(cls.label||'').trim();const sub=String(cls.subject||'').trim();
  let parts=l.split(/\s*[\/\-–—]\s*/).map(x=>x.trim()).filter(Boolean);
  if(sub){const rest=parts.filter(x=>x!==sub&&!x.includes(sub));if(rest.length)parts=rest;else l=l.replace(sub,'').trim();}
  const out=(parts.join(' ')||l).replace(/^الصف\s+/,'').trim();
  return out||l;
 }
 function updateTabs(){try{rerender();}catch(_){}}
 function updateModeBtns(){try{rerender();}catch(_){}}
 // ---- device-side daily caps and the "+5" marker (kept per teacher on this device)
 const CAP_KEY='stnGenAllCaps:v1',MARK_KEY='stnGenAllMarker:v1';
 async function getCaps(){const s=await api.storage.local.get(CAP_KEY).catch(()=>({}));return s[CAP_KEY]||{};}
 async function capUsed(kind,cid){const c=await getCaps();const t=c[catalog?.teacherId||'?']||{};return(t[kind]||{})[String(cid)]===todayISO();}
 async function capMark(kind,cid){const c=await getCaps(),id=catalog?.teacherId||'?';c[id]=c[id]||{};c[id][kind]=c[id][kind]||{};c[id][kind][String(cid)]=todayISO();await api.storage.local.set({[CAP_KEY]:c}).catch(()=>{});}
 async function getMarker(cid){const s=await api.storage.local.get(MARK_KEY).catch(()=>({}));return((s[MARK_KEY]||{})[catalog?.teacherId||'?']||{})[String(cid)]||'';}
 // ---- school days: Sunday to Thursday
 function nextSchool(d,skip){const x=new Date(d.getTime());for(let i=0;i<400;i++){const w=x.getDay();if(w!==5&&w!==6&&!skip.has(iso(x)))return x;x.setDate(x.getDate()+1);}return x;}
 function parseISO(s){const a=String(s).split('-').map(Number);return new Date(a[0],a[1]-1,a[2]);}
 function flatLessons(cls,units){
  const out=[];const terms=[...new Set(units.map(x=>x.termId))];
  units.forEach(u=>{const same=units.filter(x=>x.termId===u.termId);const unitNo=same.indexOf(u)+1,semester=terms.indexOf(u.termId)+1;
   (u.lessons||[]).forEach((l,li)=>out.push({u,l,unitNo,semester,lessonNo:li+1}));});
  return out;
 }
 const mkRow=(cls,f,n,date)=>({cid:String(cls.cid),label:cls.label,short:shortName(cls),grade:cls.grade,subject:cls.subject||'',termId:f.u.termId,unitId:f.u.unitId,lessonId:f.l.id,
  semester:f.semester,unitNo:f.unitNo,lessonNo:f.lessonNo,unitTitle:f.u.unit,lessonTitle:f.l.title,sessions:n,...(date?{date}:{})});
 const has=(cid,lid)=>rows.some(r=>rowId(r.cid,r.lessonId)===rowId(cid,lid));
 // ---- 2.8.207 stairs tree (like Noor's lesson tree): class > unit > lesson > sessions (1-5). Plain, no colors.
 let treeData={},notes={};const open=new Set();
 function ctxOf(cls){const units=treeData[String(cls.cid)];return units&&units.length?{cls,units,flat:flatLessons(cls,units)}:null;}
 function setNote(cid,t){notes[cid]=t;}
 const node=(cls,key,lvl,icon,text,isOpen,badge,kind)=>{
  const r=mk('div',{className:'gaN gaL'+lvl+(kind?' '+kind:''),role:'treeitem',tabIndex:0});r.setAttribute('aria-expanded',String(isOpen));
  r.append(mk('span',{className:'gaA'},isOpen?'▾':'◂'),mk('span',{className:'gaI'},icon),mk('span',{className:'gaT'},text));
  if(badge)r.append(mk('span',{className:'gaBadge'},badge));
  const tg=()=>{if(open.has(key))open.delete(key);else{const pf=key.slice(0,2),cidk=key.slice(2).split('|')[0];for(const k of [...open]){if(k===key||k.slice(0,2)!==pf)continue;if(pf==='c:'||k.slice(2).split('|')[0]===cidk)open.delete(k);}open.add(key);}rerender();};
  r.addEventListener('click',tg);r.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg();}});
  return r;
 };
 // 2.8.209: semester level, 3D class boxes, desktop hover cascade, phone accordion
 const DESK=()=>{try{return matchMedia('(hover: hover) and (pointer: fine)').matches;}catch(_){return false;}};
 const AR_SEM=['الفصل الأول','الفصل الثاني','الفصل الثالث'];
 function semsOf(units){
  const terms=[...new Set(units.map(x=>x.termId))];
  if(terms.length<2)return null;
  return terms.map((t,i)=>{const us=units.filter(x=>x.termId===t);const nm=String((us[0]&&us[0].term)||'').trim();
   return {id:String(t),label:AR_SEM[i]||('الفصل '+(i+1)),units:us};});
 }
 function pickSessions(cls,f,n){
  const cur=rows.find(r=>rowId(r.cid,r.lessonId)===rowId(cls.cid,f.l.id));
  if(cur)cur.sessions=n;
  else{if(rows.length>=40){setNote(cls.cid,'الحد الأقصى 40 درسًا في الخطة.');rerender();return;}rows.push(mkRow(cls,f,n));}
  setNote(cls.cid,'');open.clear();flyPath=null;closeFly();afterChange();rerender();
 }
 function radios(cls,f,ex,cardMode){
  const rad=mk('div',{className:'gaRad'});
  for(let n=1;n<=5;n++){
   const l=mk('label',{className:'gaNum'});const i=mk('input',{type:'radio',name:'gaS'+cls.cid+'-'+f.l.id+(cardMode?'f':''),value:String(n),checked:!!ex&&Number(ex.sessions)===n});
   l.append(mk('span',null,String(n)),i);
   i.addEventListener('click',()=>pickSessions(cls,f,n));
   rad.append(l);
  }
  return rad;
 }
 function sessionsBox(cls,f,ex){
  const box=mk('div',{className:'gaSess'});box.append(mk('div',{className:'gaSL'},'عدد الحصص'));
  box.append(radios(cls,f,ex,false));
  if(ex)box.append(mk('div',{className:'gaSel'},ex.sessions+' حصص محددة'));
  return box;
 }
 const lessonLabel=(l,li,ex)=>(li+1)+'. '+l.title+(ex?' ✓':'');
 const unitCount=(cls,u)=>rows.filter(r=>String(r.cid)===String(cls.cid)&&String(r.unitId)===String(u.unitId)).length;
 // ---- phone / touch: accordion inside the panel
 function kids(tree,cls){
  const ctx=ctxOf(cls);
  if(!ctx){tree.append(mk('p',{className:'stnNote gaL2'},'لم تُقرأ دروس هذا الصف بعد. افتح نور وانتظر قراءة الصفوف.'));return;}
  const sems=semsOf(ctx.units);
  const unitsOf=(list,base)=>list.forEach(u=>{
   const uk='u:'+cls.cid+'|'+u.unitId,uo=open.has(uk),un=unitCount(cls,u);
   tree.append(node(cls,uk,base,'',u.unit,uo,un?String(un):'','gaKU'));
   if(!uo)return;
   (u.lessons||[]).forEach((l,li)=>{
    const f=ctx.flat.find(x=>String(x.l.id)===String(l.id));if(!f)return;
    const lk='l:'+cls.cid+'|'+l.id,lo=open.has(lk);
    const ex=rows.find(r=>rowId(r.cid,r.lessonId)===rowId(cls.cid,l.id));
    tree.append(node(cls,lk,base+1,'',lessonLabel(l,li,ex),lo,'','gaKL'));
    if(lo)tree.append(sessionsBox(cls,f,ex));
   });
  });
  if(sems){
   sems.forEach(sm=>{const sk='s:'+cls.cid+'|'+sm.id,so=open.has(sk);
    const sn=sm.units.reduce((a,u)=>a+unitCount(cls,u),0);
    tree.append(node(cls,sk,2,'',sm.label,so,sn?String(sn):''));
    if(so)unitsOf(sm.units,3);});
  }else unitsOf(ctx.units,2);
  if(notes[cls.cid])tree.append(mk('p',{className:'stnNote gaNote'},notes[cls.cid]));
 }
 // ---- desktop: hover cascade cards beside the panel
 let flyPath=null,flyTimer=null,flyEl=null,swTimer=null;
 function closeFly(){clearTimeout(flyTimer);if(flyEl){flyEl.remove();flyEl=null;}flyPath=null;}
 function schedClose(){clearTimeout(flyTimer);flyTimer=setTimeout(()=>{closeFly();rerender();},380);}
 function keepFly(){clearTimeout(flyTimer);}
 function stopSw(){clearTimeout(swTimer);}
 function frow(text,hot,arrow,badge,onEnter){
  const r=mk('div',{className:'gaFr'+(hot?' hot':''),tabIndex:0});
  r.append(mk('span',{className:'gaFt'},text));if(badge)r.append(mk('span',{className:'gaBadge'},badge));
  if(arrow)r.append(mk('span',{className:'gaFa'},'◂'));
  if(onEnter){r.addEventListener('mouseenter',onEnter);r.addEventListener('click',onEnter);r.addEventListener('focus',onEnter);}
  return r;
 }
 function setFly(p){
  const same=flyPath&&JSON.stringify(flyPath)===JSON.stringify(p);keepFly();if(same)return;
  flyPath=p;buildFly();
 }
 function buildFly(){
  const tree=q('gaTree');if(!tree||!flyPath){closeFly();return;}
  const root=tree.closest('#stnNoorHub')||document.body;
  const cls=catalog.classes.find(c=>String(c.cid)===String(flyPath.cid));const ctx=cls&&ctxOf(cls);
  if(flyEl){flyEl.remove();flyEl=null;}
  if(!ctx)return;
  const cards=[];
  const sems=semsOf(ctx.units);
  const sem=sems&&sems.find(x=>x.id===flyPath.sem);
  const unitList=sems?(sem?sem.units:null):ctx.units;
  const unit=unitList&&unitList.find(u=>String(u.unitId)===String(flyPath.unit));
  const lesson=unit&&(unit.lessons||[]).find(l=>String(l.id)===String(flyPath.lesson));
  const P=Object.assign({},flyPath);
  if(sems){
   const c=mk('div',{className:'gaCard'});c.append(mk('div',{className:'gaCt'},shortName(cls)));
   sems.forEach(sm=>{const n=sm.units.reduce((a,u)=>a+unitCount(cls,u),0);c.append(frow(sm.label,sm===sem,true,n?String(n):'',()=>setFly({cid:P.cid,sem:sm.id})));});
   cards.push({el:c,anchor:'sem'});
  }
  if(unitList){
   const c=mk('div',{className:'gaCard gaCU'});c.append(mk('div',{className:'gaCt'},sem?sem.label:shortName(cls)));
   unitList.forEach(u=>{const n=unitCount(cls,u);c.append(frow(u.unit,u===unit,true,n?String(n):'',()=>setFly({cid:P.cid,sem:P.sem,unit:u.unitId})));});
   cards.push({el:c});
  }
  if(unit){
   const c=mk('div',{className:'gaCard'});c.append(mk('div',{className:'gaCt'},unit.unit));
   (unit.lessons||[]).forEach((l,li)=>{const ex=rows.find(r=>rowId(r.cid,r.lessonId)===rowId(cls.cid,l.id));
    c.append(frow(lessonLabel(l,li,ex),l===lesson,true,'',()=>setFly({cid:P.cid,sem:P.sem,unit:P.unit,lesson:l.id})));});
   cards.push({el:c});
  }
  if(lesson){
   const f=ctx.flat.find(x=>String(x.l.id)===String(lesson.id));
   const ex=rows.find(r=>rowId(r.cid,r.lessonId)===rowId(cls.cid,lesson.id));
   if(f){const c=mk('div',{className:'gaCard gaCardN'});c.append(mk('div',{className:'gaCt'},lesson.title),mk('div',{className:'gaSL'},'كم حصة؟'),radios(cls,f,ex,true));
    if(ex)c.append(mk('div',{className:'gaSel'},ex.sessions+' حصص محددة'));cards.push({el:c});}
  }
  const wrap=mk('div',{className:'gaFly'});
  const panel=tree.closest('.stnHubPanel')||tree;const pr=panel.getBoundingClientRect();
  const vw=innerWidth,vh=innerHeight;const left=pr.left,right=vw-pr.right;
  const goLeft=left>=right;const room=Math.max(160,(goLeft?left:right)-12);
  const w=Math.max(170,Math.min(240,Math.floor((room-2*(cards.length-1))/cards.length)));
  wrap.style.cssText='position:fixed;top:0;left:0;width:0;height:0;z-index:2147483601';
  let x=goLeft?pr.left:pr.right;
  const anchorRow=tree.querySelector('.gaN.gaL1[data-cid="'+P.cid+'"]');
  const top0=Math.max(8,Math.min(anchorRow?anchorRow.getBoundingClientRect().top:pr.top+60,vh-220));
  cards.forEach((c,i)=>{
   c.el.style.width=w+'px';c.el.style.maxHeight=Math.max(200,vh-top0-12)+'px';
   const w2=Math.min(w,vw-16);c.el.style.width=w2+'px';let lft=goLeft?x-w2:x;lft=Math.max(8,Math.min(lft,vw-w2-8));c.el.style.left=lft+'px';c.el.style.top=(top0+i*28)+'px';
   x=goLeft?lft-2:lft+w2+2;wrap.append(c.el);
  });
  wrap.addEventListener('mouseenter',()=>{keepFly();stopSw();});wrap.addEventListener('mouseleave',schedClose);
  root.append(wrap);flyEl=wrap;
 }
 function rerender(){
  const tree=q('gaTree');if(!tree||!catalog)return;tree.textContent='';tree.setAttribute('role','tree');
  const desk=DESK();tree.classList.toggle('gaDesk',desk);
  for(let i=0;i<catalog.classes.length;i+=2){
   const pair=catalog.classes.slice(i,i+2),line=mk('div',{className:'gaPair'});
   pair.forEach(cls=>{
    const n=rows.filter(r=>String(r.cid)===String(cls.cid)).length;
    const nd=node(cls,'c:'+cls.cid,1,'🎓︎',shortName(cls),open.has('c:'+cls.cid),n?String(n):'');
    nd.dataset.cid=String(cls.cid);
    if(desk){
     nd.classList.toggle('gaHot',!!flyPath&&String(flyPath.cid)===String(cls.cid));
     nd.querySelector('.gaA').textContent='◂';
     const enter=()=>{clearTimeout(swTimer);const fresh={cid:String(cls.cid)};if(flyPath&&String(flyPath.cid)!==fresh.cid){keepFly();swTimer=setTimeout(()=>{setFly(fresh);rerender();},450);return;}keepFly();setFly(fresh);nd.classList.add('gaHot');};
     nd.addEventListener('mouseenter',enter);nd.addEventListener('focus',enter);
     nd.addEventListener('mouseleave',()=>{clearTimeout(swTimer);schedClose();});nd.addEventListener('click',()=>{clearTimeout(swTimer);setFly({cid:String(cls.cid)});rerender();});
    }
    line.append(nd);
   });
   tree.append(line);
   if(!desk)pair.forEach(cls=>{if(open.has('c:'+cls.cid))kids(tree,cls);});
  }
  if(desk){const nt=Object.values(notes).find(Boolean);if(nt)tree.append(mk('p',{className:'stnNote gaNote'},nt));}
 }
 async function renderTree(){
  const tree=q('gaTree');tree.textContent='';
  const msg=q('gaTreeMsg');msg.textContent='';
  const store=await api.storage.local.get(CATALOG_KEY).catch(()=>({}));
  catalog=store[CATALOG_KEY]&&Array.isArray(store[CATALOG_KEY].classes)?store[CATALOG_KEY]:null;
  if(!catalog||!catalog.classes.length){msg.textContent='لا توجد صفوف محفوظة بعد. افتح صفحة نور (لوحة المعلم) مرة واحدة ثم اضغط «تحديث الشجرة».';return;}
  const keys=catalog.classes.map(c=>treeKey(catalog.teacherId,c.cid));
  const trees=await api.storage.local.get(keys).catch(()=>({}));
  let missing=0;treeData={};
  catalog.classes.forEach(cls=>{const units=trees[treeKey(catalog.teacherId,cls.cid)]?.units;if(Array.isArray(units)&&units.length)treeData[String(cls.cid)]=units;else missing++;});
  open.clear();
  if(missing)msg.textContent='بعض الصفوف بلا دروس محفوظة بعد؛ تُقرأ تلقائيًا عند فتح نور.';
  rerender();
 }
 // ---- run + state
 async function run(){
  const mm=q('gaMsg');mm.className='stnNote';mm.textContent='';
  const p=planNow();
  if(!rows.length){mm.textContent='اختر درسًا واحدًا على الأقل من الشجرة.';mm.classList.add('gaErr');return;}
  if(!TASKS4.some(t=>p.enabled[t])&&!p.exam.on){mm.textContent='حدد مهمة واحدة على الأقل.';mm.classList.add('gaErr');return;}
  await persist();
  try{await opts.onGo();}catch(e){mm.textContent=String(e?.message||e).slice(0,200);mm.classList.add('gaErr');}
 }
 function applyToPane(plan,options){
  q('gaDate').value=plan.date&&/^\d{4}-\d{2}-\d{2}$/.test(plan.date)&&plan.date>=todayISO()?plan.date:todayISO();
  q('gaPublish').value=plan.publishDate||plusISO(7);
  const en=plan.enabled&&typeof plan.enabled==='object'?plan.enabled:{preparation:true,activities:true,scorm:true,attachments:false,exam:false};
  for(const t of GA.TASKS)q('gaTask-'+t).checked=en[t]===true;
  const ex=plan.exam||{};
  q('gaTask-exam').checked=ex.on===true;q('gaExamMode').value=ex.mode==='with'?'with':'replace';
  q('gaExamCount').value=String(options.exam.count);q('gaExamMinutes').value=String(options.exam.minutes);
  q('gaDefault').checked=plan.useDefault!==false;
  custom={act:options.activities.count,scorm:options.scorm.quantity};
  q('gaPrepAuto').checked=options.preparation.saveMode==='auto';
  for(const input of q('gaActKinds').querySelectorAll('input'))input.checked=options.activities.kinds.includes(input.value);
  q('gaActItemMode').value=options.activities.itemMode;
  q('gaScormLevel').value=options.scorm.level;
  q('gaAttFormat').value=options.attachments.format;
  for(const input of q('gaAttTopics').querySelectorAll('input'))input.checked=options.attachments.topics.includes(input.value);
 }
 async function loadPane(){
  const store=await api.storage.local.get([GA.OPTS_KEY,PLAN_KEY,CONFIRM_KEY,CATALOG_KEY]).catch(()=>({}));
  const plan=store[PLAN_KEY]&&typeof store[PLAN_KEY]==='object'?store[PLAN_KEY]:{};
  rows=Array.isArray(plan.rows)?plan.rows.filter(r=>r&&r.cid&&r.lessonId).map(r=>({...r,sessions:Math.max(1,Math.min(5,Number(r.sessions)||1))})):[];
  catalog=store[CATALOG_KEY]||null;
  if(catalog&&plan.teacherId&&catalog.teacherId&&plan.teacherId!==catalog.teacherId)rows=[];
  applyToPane(plan,GA.mergeOptions(store[GA.OPTS_KEY]));
  await renderTree();renderChips();recompute();
 }
 q('stnHubAllGo').addEventListener('click',run);
 q('gaTreeRefresh').addEventListener('click',()=>renderTree());
 q('gaClear').addEventListener('click',()=>{rows=[];syncTreeFromRows();afterChange();});
 m.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#gaTree'))return;recompute();persist();updateModeBtns();});
 m.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#gaTree'))return;
  if((e.target.id==='gaActCount'||e.target.id==='gaScormQty')&&useDefault()){custom.act=Number(q('gaActCount').value)||custom.act;custom.scorm=Number(q('gaScormQty').value)||custom.scorm;q('gaDefault').checked=false;}
  recompute();});
 // gear button opens a task's options; the assistant follows the open task
 m.querySelectorAll('.gaGear').forEach(b=>b.addEventListener('click',()=>{
  const t=b.dataset.gear,box=m.querySelector('.gaOpts[data-task="'+t+'"]');const willOpen=box.hidden;
  m.querySelectorAll('.gaOpts').forEach(x=>{x.hidden=true;});m.querySelectorAll('.gaGear').forEach(x=>x.classList.remove('on','active'));
  anyOpen=willOpen;if(willOpen){box.hidden=false;b.classList.add('on','active');openTask=t;}
  try{globalThis.NoorChatUI?.refresh();}catch(_){}
 }));
 mountApi.currentTask=()=>anyOpen?openTask:'';
 loadPane();
 mountApi.reload=()=>loadPane();
}
const mountApi={mount:null,currentTask:()=>'',reload:()=>{}};
mountApi.mount=mount;
globalThis.NoorGenAllUI=mountApi;

const ICON={preparation:'prep',activities:'activity',scorm:'scorm',attachments:'attach',exam:'exam'};
const TILE=(t,name)=>'<div class="gaTile" data-task="'+t+'"><label class="gaTileOn" title="تفعيل '+name+'"><input type="checkbox" id="gaTask-'+t+'"'+(t==='preparation'||t==='activities'||t==='scorm'?' checked':'')+'></label><button type="button" class="gaTileBtn gaGear" data-gear="'+t+'" aria-label="خيارات '+name+'"><img alt="" src="'+browser.runtime.getURL('icons/noor-icon-'+ICON[t]+'-128.webp')+'">'+name+'</button><b class="gaPts" id="gaPts-'+t+'"></b></div>';
const OPTS=(t,body)=>'<div class="gaOpts" data-task="'+t+'" hidden>'+body+'</div>';
function panelHTML(){return '<div class="gaFlow">'+
 '<div class="gaSec"><b>١. اختر الدروس</b></div>'+
 '<div id="gaChips" class="gaChips"></div><p id="gaChipsEmpty" class="stnNote">افتح صفًّا ثم وحدة، وضع علامة على الدرس واختر عدد الحصص.</p>'+
 '<div id="gaTree" class="gaTree"></div><p id="gaTreeMsg" class="stnNote"></p>'+
 '<div class="gaBtns"><button id="gaTreeRefresh" type="button" class="stnBtn outline">↻ تحديث الشجرة</button><button id="gaClear" type="button" class="stnBtn outline">مسح الاختيار</button></div>'+
 '<div class="gaSec"><b>٢. التاريخ</b></div>'+
 '<div class="gaDates"><label>تاريخ الدروس<input id="gaDate" type="date"></label><label>تاريخ النشر<input id="gaPublish" type="date"></label></div>'+
 '<div class="gaSec"><b>٣. المهام</b> <span class="stnNote">اضغط على المهمة لفتح إعداداتها المتقدمة</span></div>'+
 '<label class="gaDefault"><input type="checkbox" id="gaDefault" checked><span>الخطة الافتراضية: 10 ملفات و20 سؤالًا</span></label>'+
 '<div class="gaTiles">'+TILE('preparation','التحضير')+TILE('activities','النشاط')+TILE('scorm','درس تفاعلي')+TILE('attachments','مرفق')+TILE('exam','اختبار')+'</div><div class="gaOptsBox">'+
 OPTS('preparation','<label class="gaChipOpt"><input type="checkbox" id="gaPrepAuto"> حفظ تلقائي بدون مراجعة</label>')+
 OPTS('activities','<label>عدد الأسئلة في نشاط الدرس الواحد<input id="gaActCount" type="number" min="1" max="10" value="5"></label><label>أنواع الأسئلة</label><div id="gaActKinds"><label><input type="checkbox" value="mcq" checked> اختيار من متعدد</label><label><input type="checkbox" value="true_false" checked> صح / خطأ</label><label><input type="checkbox" value="fill_blanks"> ملء فراغات</label><label><input type="checkbox" value="multi_select"> متعدد الإجابات</label><label><input type="checkbox" value="essay"> سؤال مقالي</label></div><label>طريقة إدراج المفردات<select id="gaActItemMode"><option value="single">مفردة تلو الأخرى</option><option value="bulk">مجموعة كاملة دفعة واحدة</option></select></label>')+
 OPTS('scorm','<label>عدد الدروس التفاعلية لكل درس<input id="gaScormQty" type="number" min="1" max="10" value="1"></label><label>مستوى الصعوبة<select id="gaScormLevel"><option value="">سهل إلى متوسط (الافتراضي)</option><option value="easy">سهل</option><option value="medium">متوسط</option><option value="hard">تحدٍّ (أصعب)</option></select></label>')+
 OPTS('attachments','<label>صيغة المرفق<select id="gaAttFormat"><option value="pptx">PowerPoint</option><option value="pdf">PDF</option><option value="html">HTML</option></select></label><label>موضوع المرفق</label><div id="gaAttTopics"><label><input type="checkbox" value="flow" checked> سير الدرس + حل الأنشطة</label><label><input type="checkbox" value="grammar"> شرح القواعد</label><label><input type="checkbox" value="vocab"> المفردات</label><label><input type="checkbox" value="summary"> ملخص الدرس</label><label><input type="checkbox" value="mindmap"> خريطة ذهنية</label></div>')+
 OPTS('exam','<label>الاختبار<select id="gaExamMode"><option value="replace">بدل الأنشطة</option><option value="with">مع الأنشطة</option></select></label><label>عدد المفردات<input id="gaExamCount" type="number" min="1" max="20" value="20"></label><label>المدة (دقيقة)<input id="gaExamMinutes" type="number" min="1" max="300" value="20"></label><p class="stnNote">اختبار واحد لكل صف مختار. يستهلك عدد مفرداته من رصيد الأسئلة اليومي (20).</p>')+
 '</div>'+
  '<p id="gaPoints" class="gaPoints"></p><p id="gaMsg" class="stnNote"></p>'+
 '<div class="gaGoBar"><button id="stnHubAllGo" type="button" class="stnBtn stnAllGoBtn">✨ توليد الكل</button></div>'+
 '</div>';}
function gaSetHTML(el,html){const doc=new DOMParser().parseFromString(String(html),'text/html');
 el.replaceChildren(...[...doc.head.childNodes,...doc.body.childNodes].map(n=>document.importNode(n,true)));}
function install(container,opts){if(!container)return;gaSetHTML(container,panelHTML());mountApi.mount(container,opts||{});}
mountApi.install=install;
})();
