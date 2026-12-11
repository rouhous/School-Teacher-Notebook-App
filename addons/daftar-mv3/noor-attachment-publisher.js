/* Noor Unified 2.8.119 — context-aware resumable course-attachment uploader.
 * Uses only links and controls observed in the teacher's live Noor page.
 * Unknown or ambiguous page structures stop safely; no guessed endpoints.
 */
(function(root){'use strict';
 if(window.top!==window||root.NoorAttachmentPublisher)return;
 const JOB='stnNoorAttachmentJob:v1',FILES='stnNoorAttachmentFiles:v1:',MAX_FILE=20*1024*1024,MAX_TOTAL=40*1024*1024,TTL=45*60*1000;
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
 const norm=s=>clean(s).normalize('NFKC').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/[\u064b-\u065f\u0640]/g,'').toLowerCase();
 const visible=e=>Boolean(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
 const sleep=t=>new Promise(r=>setTimeout(r,t));
 const narrow=()=>Math.min(window.innerWidth||1024,screen&&screen.width||1024)<820;
 const inHub=e=>Boolean(e?.closest?.('#stnNoorHub'));
 const get=()=>{try{const j=JSON.parse(sessionStorage.getItem(JOB)||'null');if(!j)return null;if(Date.now()-j.at>TTL){sessionStorage.removeItem(JOB);return null}return j}catch(_){return null}};
 const set=j=>sessionStorage.setItem(JOB,JSON.stringify({...j,updated:Date.now()}));
 const fileKey=j=>FILES+j.id;
 function notice(message){const panel=document.getElementById('stnHubPanel'),s=document.getElementById('stnHubStatus');if(panel)panel.hidden=false;if(s)s.textContent=String(message||'');}
 async function teacher(){try{return String(await root.NOOR_TEACHER_PROFILE?.active?.()||'')}catch(_){return ''}}
 function textOf(e){return norm([e.innerText,e.textContent,e.value,e.getAttribute('aria-label'),e.title].filter(Boolean).join(' '));}
 function actions(re,scope=document){return [...scope.querySelectorAll('a,button,[role="button"],[onclick],input[type="button"],input[type="submit"]')].filter(e=>visible(e)&&!e.disabled&&!inHub(e)&&re.test(textOf(e)));}
 function clickUnique(re,scope=document){const list=actions(re,scope);const unique=[...new Set(list.map(e=>e.closest('a,button,[role="button"]')||e))];return unique.length===1?unique[0]:null;}
 const isTeacherHome=()=>/^\/teacher\/?$/i.test(location.pathname);
 function routeCid(){const m=location.pathname.match(/(?:^|\/)cid:(\d+)(?:\/|$)/i);return m?m[1]:'';}
 const selectedRoute=cid=>routeCid()===String(cid||'');

 const directUrl=cid=>location.origin+'/teacher/attachments/index/Material/cid:'+encodeURIComponent(cid);
 const onAttachmentsIndex=cid=>new RegExp('^/teacher/attachments/index/[A-Za-z]+/cid:'+String(cid).replace(/[^0-9A-Za-z_-]/g,'')+'/?$','i').test(location.pathname);
 function uploadNewButton(){
  const cmp=v=>String(v||'').normalize('NFKC').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/[^\u0621-\u064a]/g,'');
  const OK=/^(?:تحميل|رفع|اضافه)(?:مرفق|ملف)(?:جديد|جديده)$/;
  const shown=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
  const all=[...document.querySelectorAll('body *')].filter(e=>!inHub(e)&&!e.disabled&&shown(e)&&OK.test(cmp(e.textContent||e.value||e.getAttribute('aria-label')||e.title)));
  // keep the innermost matches, then lift each to its clickable ancestor
  const inner=all.filter(e=>!all.some(c=>c!==e&&e.contains(c)));
  const lifted=[...new Set(inner.map(e=>e.closest('a,button,[role="button"],[onclick],input')||e))];
  return lifted.length===1?lifted[0]:null;
 }
 function attachmentRow(){
  const ADD=/^(?:[+＋]\s*)?(?:اضافه|اضافة|add|اضافه\s*مرفق|اضافه\s*ملف)(?:\s*[+＋])?$/i;
  const addBtns=e=>[...new Set([...e.querySelectorAll('a,button,[role="button"],[onclick],input[type="button"],input[type="submit"],.btn')].filter(x=>!x.disabled&&!inHub(x)&&(visible(x)||x.getClientRects().length)&&ADD.test(textOf(x)||'')).map(x=>x.closest('a,button,[role="button"]')||x))];
  const HEAD=/^(?:[^\u0600-\u06ffa-z]*)(?:مرفقات(?:\s+الماده)?|course attachments|attachments)\s*:?$/i;
  const heads=[...document.querySelectorAll('body *')].filter(e=>!inHub(e)&&(visible(e)||e.getClientRects().length)&&HEAD.test(norm(e.textContent))&&![...e.children].some(c=>HEAD.test(norm(c.textContent))));
  const found=[];
  for(const h of heads){let node=h;for(let i=0;i<7&&node&&node!==document.body;i++,node=node.parentElement){const adds=addBtns(node);if(adds.length===1){found.push({row:node,add:adds[0],head:h});break;}if(adds.length>1)break;}}
  const uniq=[...new Map(found.map(f=>[f.add,f])).values()];
  if(uniq.length===1){try{uniq[0].add.scrollIntoView({block:'center'})}catch(_){}return {row:uniq[0].row,add:uniq[0].add};}
  // Older shape: a short row whose own text mentions attachments.
  const rows=[...document.querySelectorAll('tr,li,.row,.list-group-item,[role="row"],.media-row,.content-row,div')].filter(e=>visible(e)&&!inHub(e)&&norm(e.innerText||e.textContent).length<400&&/مرفقات(?:\s+الماده)?|course attachments/i.test(norm(e.innerText||e.textContent)));
  const top=rows.filter(e=>!rows.some(p=>p!==e&&p.contains(e)));
  const withAdd=top.map(r=>({row:r,adds:addBtns(r)})).filter(x=>x.adds.length===1);
  if(withAdd.length===1){try{withAdd[0].adds[0].scrollIntoView({block:'center'})}catch(_){}return {row:withAdd[0].row,add:withAdd[0].adds[0]};}
  return null;
 }
 function attachmentForm(){return /attachment|resource|مرفق|مستودع/i.test(norm(document.body.innerText.slice(0,12000)))&&Boolean(document.querySelector('input[type="file"]'));}
 function setNative(el,value){const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;const setter=Object.getOwnPropertyDescriptor(proto,'value')?.set;if(setter)setter.call(el,value);else el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}
 function lessonAction(j){const pool=[...document.querySelectorAll('a,button,[role="button"],[role="treeitem"],.lesson,.lesson-item,li')].filter(e=>visible(e)&&!inHub(e));const compact=v=>norm(v).replace(/[\s:：._-]/g,'');const wanted=compact(j.lesson);const tail=compact(String(j.lesson||'').split(/[»›>]/).pop().replace(/^media\s*:/i,''));const id=String(j.lessonId||'');const byId=id?pool.filter(e=>[e.getAttribute('data-id'),e.getAttribute('data-node-id'),e.getAttribute('data-lesson-id'),e.getAttribute('aria-controls')].some(v=>v&&String(v)===id)||[e.getAttribute('href')].some(v=>v&&new RegExp('(?:^|[/=:])'+id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:$|[/?#&])').test(v))):[];const exact=pool.filter(e=>compact(e.textContent)===wanted||compact(e.textContent)===tail);let matches=byId.length?byId:exact;if(!matches.length&&tail)matches=pool.filter(e=>{const t=compact(e.textContent);return t===tail||t.endsWith(tail)});const top=matches.filter(e=>!matches.some(p=>p!==e&&p.contains(e)));return top.length===1?top[0]:null;}
 function attachmentSection(){const headings=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,strong,b,legend,[role="heading"],.card-title')].filter(e=>visible(e)&&!inHub(e)&&/^(?:مرفقات(?:\s+الماده)?|course attachments|attachments)$/i.test(norm(e.textContent)));if(headings.length!==1)return null;let node=headings[0];for(let i=0;i<5&&node;i++,node=node.parentElement){const add=clickUnique(/^(?:\+?\s*)?(?:اضافه|إضافة|add)$/i,node);if(add)return {node,add};}return null;}
 function uploadInput(){
  const all=[...document.querySelectorAll('input[type="file"]')].filter(e=>!e.disabled&&!inHub(e));
  const describe=e=>norm([e.id,e.name,e.accept,e.getAttribute('aria-label'),[...(e.labels||[])].map(l=>l.textContent).join(' '),e.closest('.form-group,.form-row,.custom-file,.upload-area')?.textContent].join(' '));
  const cover=/(?:غلاف|صوره|صورة|cover|image|jpe?g|png|webp|avatar)/;
  const main=all.filter(e=>!cover.test(describe(e))&&(/pdf|doc|ppt|xls|zip|rar|ibooks|html/i.test(describe(e))||/اختر ملفا|اختر ملف|drop a file|file/i.test(describe(e))));
  if(main.length===1)return main[0];
  if(all.length===1)return all[0];
  // Fallback: drop cover/image inputs; then prefer the input inside the open dialog.
  const nonCover=all.filter(e=>!cover.test(describe(e)));
  if(nonCover.length===1)return nonCover[0];
  const dlg=(nonCover.length?nonCover:all).filter(e=>e.closest('.modal.show,.modal.in,.modal[style*="block"],[role="dialog"]'));
  if(dlg.length===1)return dlg[0];
  const vis=(nonCover.length?nonCover:all).filter(visible);
  return vis.length===1?vis[0]:null;
 }
 function titleField(form){const all=[...form.querySelectorAll('input[type="text"],textarea')].filter(e=>visible(e)&&!e.disabled);const hits=all.filter(e=>/title|name|العنوان|اسم المرفق/i.test([e.name,e.id,e.placeholder,e.getAttribute('aria-label'),e.labels?.[0]?.textContent].join(' ')));return hits.length===1?hits[0]:null;}
 function saveButton(form){
  const re=/^(?:حفظ|اضافه|رفع|نشر|ارسال|save|upload|add|submit|publish)(?:\s+(?:الملف|المرفق|المرفقات|الملفات|files?))?$/i;
  const all=[...form.querySelectorAll('button,input[type="submit"],input[type="button"],a.btn,[role="button"]')].filter(e=>visible(e)&&!e.disabled&&!inHub(e)&&re.test(norm(e.textContent||e.value||e.title)));
  const top=all.filter(e=>!all.some(p=>p!==e&&p.contains(e)));
  if(top.length===1)return top[0];
  const submits=top.filter(e=>e.type==='submit'||e.matches('.btn-primary,.btn-success'));
  return submits.length===1?submits[0]:null;
 }
 // Noor refuses an upload with no target. Never pick sections or students for the teacher.
 function shareScopes(form){
  const scopes=[form];
  const dlgs=[...document.querySelectorAll('.modal.show,.modal.in,.modal[style*="block"],[role="dialog"],.popover,.dropdown-menu.show')].filter(e=>visible(e)&&!inHub(e));
  for(const d of dlgs)if(!scopes.includes(d))scopes.push(d);
  // 2.8.175: Noor often renders the share area inline OUTSIDE the <form> element.
  const marker=[...document.querySelectorAll('div,section,fieldset')].filter(e=>visible(e)&&!inHub(e)&&e.querySelector('input[type="checkbox"]')&&/مشاركه المحتو[يى]|نشر\s*(?:ل|الى)\s*(?:ال)?(?:اقسام|فصول|طلبه|طلاب|مجموعات)/.test(norm(e.textContent)));
  marker.sort((a,b)=>a.querySelectorAll('*').length-b.querySelectorAll('*').length);
  if(marker[0]&&!scopes.includes(marker[0]))scopes.push(marker[0]);
  return scopes;
 }
 function shareBoxes(scope){return [...scope.querySelectorAll('input[type="checkbox"]')].filter(e=>!e.disabled&&!inHub(e)&&(visible(e)||e.closest('label')&&visible(e.closest('label'))));}
 function publishTargetMissing(form){
  const TARGET=/نشر\s*(?:ل|الى)\s*(?:ال)?(?:اقسام|فصول|صفوف|طلبه|طلاب|مجموعات)/;
  for(const scope of shareScopes(form)){
   const boxes=shareBoxes(scope);
   // Noor's share area: "اختيار الكل" plus one box per class/section. Nothing ticked = no target.
   if(boxes.length&&/اختيار الكل|تحديد الكل|مشاركه المحتو[يى]|نشر\s*(?:ل|الى)|select all/.test(norm(scope.textContent)))return !boxes.some(e=>e.checked);
  }
  const targetBtn=[...document.querySelectorAll('button,a.btn,[role="button"],label')].filter(e=>visible(e)&&!inHub(e)&&TARGET.test(norm(e.textContent)));
  // A visible "نشر ل…" mode button means a target must be chosen even if its picker is not open yet.
  if(targetBtn.length)return true;
  return false;
 }

 // ---- Reuse Noor's page-context curriculum and jsTree selection commands.
 // The page helper owns the authenticated endpoint and jsTree instance.
 let pageCallSeq=0;
 function pageCall(cmd,args={},timeoutMs=15000){
  return new Promise((resolve,reject)=>{
   const id='stn-attach-'+Date.now()+'-'+(++pageCallSeq);
   const finish=()=>window.removeEventListener('message',onMessage);
   const timer=setTimeout(()=>{finish();reject(Error('helper_timeout:'+cmd));},timeoutMs);
   const onMessage=event=>{
    if(event.source!==window||!event.data||event.data.__noor!=='res'||event.data.id!==id)return;
    clearTimeout(timer);finish();
    if(event.data.ok)resolve(event.data.result);
    else reject(Error(event.data.error||'helper_error:'+cmd));
   };
   window.addEventListener('message',onMessage);
   window.postMessage({__noor:'req',id,cmd,args},location.origin);
  });
 }
 const cmpk=v=>norm(v).replace(/[^\p{L}\p{N}]/gu,'');
 function treeRoot(){
  const tree=document.getElementById('jstree_node_tree');
  return tree&&!inHub(tree)?tree:null;
 }
 function termRank(value){
  const t=norm(value);
  if(/\b(?:first|1st)\b/.test(t)||/الفصل\s*(?:الدراسي\s*)?الاول/.test(t))return 1;
  if(/\b(?:second|2nd)\b/.test(t)||/الفصل\s*(?:الدراسي\s*)?الثاني/.test(t))return 2;
  return 9;
 }
 async function selectLessonInTree(j){
  if(!treeRoot())return 'لم تظهر شجرة الدروس الرسمية (#jstree_node_tree)';
  let tree;
  try{tree=await pageCall('curriculum',{},90000);}
  catch(error){return 'تعذر قراءة شجرة نور عبر خدمة المنهج الرسمية: '+String(error.message||error);}
  const units=Array.isArray(tree?.units)?tree.units:[];
  if(!units.length)return 'لم تُرجع شجرة نور وحدات ودروسًا قابلة للاختيار'+(tree?.error?': '+tree.error:'');
  const wantedUnit=cmpk(j.unit),wantedLesson=cmpk(j.lesson),wantedLessonId=String(j.lessonId||'');
  if(!wantedUnit||(!wantedLesson&&!wantedLessonId))return 'بيانات الوحدة أو الدرس المحفوظة غير مكتملة';
  let unitMatches=units.filter(unit=>cmpk(unit.unit)===wantedUnit);
  if(!unitMatches.length)unitMatches=units.filter(unit=>{
   const label=cmpk(unit.unit);return label&&wantedUnit&&(label.includes(wantedUnit)||wantedUnit.includes(label));
  });
  unitMatches.sort((a,b)=>termRank(a.term)-termRank(b.term));
  const candidates=[];
  for(const unit of unitMatches){
   const lessons=Array.isArray(unit.lessons)?unit.lessons:[];
   let lessonMatches=wantedLessonId?lessons.filter(lesson=>String(lesson.id)===wantedLessonId):[];
   if(!lessonMatches.length&&wantedLesson){
    lessonMatches=lessons.filter(lesson=>cmpk(lesson.title)===wantedLesson);
    if(!lessonMatches.length)lessonMatches=lessons.filter(lesson=>{
     const label=cmpk(lesson.title);return label&&wantedLesson&&(label.includes(wantedLesson)||wantedLesson.includes(label));
    });
   }
   for(const lesson of lessonMatches){
    candidates.push({termId:String(unit.termId),unitId:String(unit.unitId),
     lessonId:String(lesson.id),term:String(unit.term||''),unit:String(unit.unit||''),
     lesson:String(lesson.title||'')});
   }
  }
  if(candidates.length!==1){
   return candidates.length
    ?'تطابق أكثر من موضع للدرس «'+j.lesson+'» ضمن الوحدة «'+j.unit+'»؛ لم أختر موضعًا تخمينيًا'
    :'لم أجد الدرس «'+j.lesson+'» ضمن الوحدة «'+j.unit+'» في شجرة نور الرسمية';
  }
  const target=candidates[0];
  let selection=null;
  try{
   // page-helper.selectLesson selects term → unit → lesson using jsTree.select_node,
   // waiting for each lazy-loaded level. Empty title disables its prep-form fallback.
   selection=await pageCall('selectLesson',{
    termId:target.termId,unitId:target.unitId,lessonId:target.lessonId,title:''
   },30000);
  }catch(error){
   selection={ok:false,reason:String(error.message||error)};
  }
  if(selection?.ok)return '';
  // The upload form has no PreparationTitle field; confirm the actual selected tree node instead.
  try{
   const active=await pageCall('activeTreeLesson',{},10000);
   if(active?.ok&&String(active.lessonNodeId||'')===target.lessonId)return '';
  }catch(_){}
  return 'لم يؤكد نور تحديد الدرس «'+target.lesson+'» من الفصل «'+target.term+
   '» والوحدة «'+target.unit+'»'+(selection?.reason?': '+selection.reason:'');
 }
 function fillLessonAndDate(form,j){
  const selects=[...form.querySelectorAll('select')].filter(e=>visible(e)&&!e.disabled);
  const lessonSelects=selects.filter(sel=>{const meta=norm([sel.name,sel.id,sel.getAttribute('aria-label'),sel.closest('.form-group,.form-row')?.textContent].join(' '));return /درس|lesson/.test(meta)||[...sel.options].some(o=>norm(o.textContent).includes(norm(j.lesson)));});
  if(lessonSelects.length===1){const sel=lessonSelects[0];const hits=[...sel.options].filter(o=>norm(o.textContent)===norm(j.lesson)||norm(o.textContent).endsWith(norm(j.lesson))||norm(j.lesson).endsWith(norm(o.textContent)));if(hits.length===1){sel.value=hits[0].value;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));}}
  const dates=[...form.querySelectorAll('input[type=date],input[name*=date i],input[id*=date i]')].filter(e=>visible(e)&&!e.disabled);
  const dateHits=dates.filter(e=>/تاريخ النشر|publish date|publication date/.test(norm([e.name,e.id,e.getAttribute('aria-label'),e.closest('.form-group,.form-row')?.textContent].join(' '))));
  if(dateHits.length===1&&!dateHits[0].value){const d=new Date(),v=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');setNative(dateHits[0],v);}
 }
 function requiredMissing(form){return [...form.querySelectorAll('input[required],select[required],textarea[required]')].filter(e=>visible(e)&&!e.disabled&&e.type!=='file'&&e.type!=='checkbox'&&e.type!=='radio'&&!String(e.value||'').trim());}
 // The teacher approved publishing to the whole class section. Open "نشر لأقسام",
 // tick "اختيار الكل" (or every section box in that picker) and report what was chosen.
 async function ensurePublishTarget(form){
  if(!publishTargetMissing(form))return 'target-already-set';
  const btn=[...form.querySelectorAll('button,a.btn,[role="button"],label')].filter(e=>visible(e)&&!inHub(e)&&/نشر\s*(?:ل|الى)\s*(?:ال)?(?:اقسام|فصول|صفوف)/.test(norm(e.textContent)))[0];
  const hasBoxes=[...form.querySelectorAll('input[type="checkbox"]')].some(e=>!e.disabled&&!inHub(e));
  if(!btn&&!hasBoxes)throw Error('لم أجد زر «نشر لفصول/لأقسام» ولا خانات مشاركة المحتوى. اختر الصف يدويًا ثم استكمل.');
  const active=btn&&(btn.getAttribute('aria-pressed')==='true'||/\b(?:active|selected|checked)\b/.test(btn.className||''));
  if(btn&&!active&&!hasBoxes){btn.click();await sleep(700);}
  const scopes=shareScopes(form);
  const scope=scopes.find(sc=>shareBoxes(sc).length)||scopes[scopes.length-1]||form;
  const boxes=()=>shareBoxes(scope);
  const labelOf=e=>norm([e.getAttribute('aria-label'),e.labels&&e.labels[0]&&e.labels[0].textContent,e.closest('label')&&e.closest('label').textContent,e.parentElement&&e.parentElement.textContent].filter(Boolean).join(' '));
  let all=boxes().filter(e=>/(?:اختيار|تحديد|اختر|حدد)?\s*الكل|select all|check all/.test(labelOf(e)));
  let picked=[];
  // 2.8.175: prefer the section that matches the panel's chosen class (same rule as exams and SCORM).
  const want=norm(j?.label||'');
  const rest=()=>boxes().filter(b=>!all.includes(b));
  if(want){
   let pick=rest().filter(b=>labelOf(b)===want);
   if(!pick.length)pick=rest().filter(b=>labelOf(b).includes(want)||want.includes(labelOf(b)));
   if(pick.length===1){for(const b of rest())if(b.checked&&b!==pick[0])b.click();if(!pick[0].checked)pick[0].click();picked=[clean(labelOf(pick[0])).slice(0,40)||'القسم'];}
  }
  if(!picked.length&&rest().length===1){const b=rest()[0];if(!b.checked)b.click();picked=[clean(labelOf(b)).slice(0,40)||'القسم'];}
  if(!picked.length&&all.length>=1){const b=all[0];if(!b.checked)b.click();picked=['اختيار الكل'];}
  if(!picked.length){
   const list=rest();
   for(const b of list){if(!b.checked)b.click();picked.push(clean(labelOf(b)).slice(0,40)||'قسم');}
  }
  // Fallback for custom (non-checkbox) pickers: a select-all control or the section chips/rows.
  if(!picked.length){
   const ctl=[...scope.querySelectorAll('button,a,label,[role="button"],li,.list-group-item')].filter(e=>visible(e)&&!inHub(e)&&/^(?:اختيار|تحديد)?\s*الكل$|select all/.test(norm(e.textContent)))[0];
   if(ctl){ctl.click();picked=['اختيار الكل'];}
  }
  await sleep(400);
  if(!picked.length)throw Error('فتحت «نشر لأقسام» لكن لم أجد خانة اختيار القسم أو «اختيار الكل». لم أضغط حفظ.');
  const confirm=[...scope.querySelectorAll('button,input[type="button"],input[type="submit"],a.btn')].filter(e=>visible(e)&&!e.disabled&&!inHub(e)&&/^(?:تاكيد|موافق|تم|اختيار|ok|done|apply|confirm|close|اغلاق)$/i.test(norm(e.textContent||e.value)));
  if(dialogs.length&&confirm.length===1){confirm[0].click();await sleep(500);}
  return 'تم تحديد: '+picked.join('، ');
 }
 async function cleanup(j){try{await browser.storage.local.remove(fileKey(j))}catch(_){}sessionStorage.removeItem(JOB)}
 async function start(opts){
  if(get()&&get().phase==='submitted_unknown'){await cleanup(get());}
  if(get()&&get().phase!=='done')throw Error('توجد عملية مرفقات سابقة غير محسومة. تحقق منها أو استكملها قبل بدء عملية أخرى.');
  const t=await teacher();if(!t||String(opts.teacherId||'')!==t)throw Error('تعذر تأكيد حساب المعلم الحالي.');
  const c=opts.course;if(!c?.verified||!/^[0-9]+$/.test(String(c.cid||''))||!c.grade||!c.subject||!opts.unit||!opts.lesson||!opts.lessonId)throw Error('اختر صفًا ودرسًا موثقين من نور أولًا.');
  // Continue from the page already open instead of restarting the card workflow.
  const onSelectedCourse=selectedRoute(c.cid);
  const initialPhase=attachmentForm()&&onSelectedCourse?'form':
   onSelectedCourse&&attachmentSection()?'section':
   onSelectedCourse&&attachmentRow()?'content':'card';
  const j={id:'a'+Date.now()+'-'+Math.random().toString(36).slice(2,8),at:Date.now(),teacherId:t,cid:String(c.cid),grade:Number(c.grade),label:c.label,subject:c.subject,unit:clean(opts.unit),lesson:clean(opts.lesson),lessonId:String(opts.lessonId),files:[],index:0,targetPhase:initialPhase,phase:'awaiting_files',navigation:[],savedContext:true};
  await browser.storage.local.set({[fileKey(j)]:{teacherId:t,files:[]},['stnNoorAttachmentContext:v1:'+t]:{cid:j.cid,grade:j.grade,label:j.label,subject:j.subject,unit:j.unit,lesson:j.lesson,lessonId:j.lessonId,at:Date.now()}});set(j);
  notice('تم حفظ الصف والوحدة والدرس. اختر ملف المرفق أولًا؛ لن يبدأ التنقل قبل استلام الملف.');

  return {ok:true,queued:true,count:0};
 }
 async function attach(files){
  const j=get();if(!j||j.phase!=='awaiting_files')throw Error('لم نصل بعد إلى نموذج مرفقات المادة. استكمل التنقل أولاً.');
  if(!Array.isArray(files)||!files.length)throw Error('لم يتم اختيار أي ملف.');
  const allowed=/\.(?:pdf|doc|docx|ppt|pptx|xls|xlsx|pps|ppsx|ibooks|html|zip|rar)$/i;
  const encode=bytes=>{const parts=[];let chunk='';for(let i=0;i<bytes.length;i++){chunk+=String.fromCharCode(bytes[i]);if(chunk.length===8192){parts.push(chunk);chunk='';}}if(chunk)parts.push(chunk);return btoa(parts.join(''))};
  let total=0;const packed=[];
  for(const f of files){if(!allowed.test(f.name))throw Error('نوع الملف غير مدعوم: '+f.name);if(!f.size||f.size>MAX_FILE)throw Error('حجم الملف غير صالح أو يتجاوز 20 ميغابايت: '+f.name);total+=f.size;if(total>MAX_TOTAL)throw Error('مجموع الملفات يتجاوز 40 ميغابايت. قسّمها إلى دفعتين.');packed.push({name:f.name,type:f.type||'application/octet-stream',base64:encode(new Uint8Array(await f.arrayBuffer()))})}
  await browser.storage.local.set({[fileKey(j)]:{teacherId:j.teacherId,files:packed}});j.files=packed.map(x=>x.name);j.index=0;j.phase=j.targetPhase||'card';set(j);const pick=document.getElementById('stnHubAttachFiles');if(pick)pick.textContent='📎 إضافة مرفقات';notice('تم حفظ الملفات. جارٍ الآن فتح بطاقة الصف المحددة والوصول إلى مرفقاتها.');if(j.phase==='card'&&!isTeacherHome())location.assign(location.origin+'/teacher');else advance();return {ok:true,count:packed.length};
 }
 let running=false,timer;
 function schedule(){clearTimeout(timer);timer=setTimeout(advance,450)}
const PM_KEY='stnPublishMode:v1';async function publishMode(){try{const v=(await browser.storage.local.get(PM_KEY))[PM_KEY];return ['check','date','now'].includes(v)?v:'now'}catch(_){return 'now'}}
 async function advance(){if(running)return;const j=get();if(!j||!['card','page3','content','lesson','section','form','awaiting_files','staged','submitted_unknown'].includes(j.phase))return;running=true;
  try{
   const t=await teacher();if(t!==j.teacherId)throw Error('تغير حساب المعلم؛ أوقفت العملية لحماية الملفات.');
   if(j.phase==='awaiting_files'){notice('نموذج مرفقات المادة جاهز. اختر الملفات من زر الإضافة في لوحة الإضافة.');return;}
   if(j.phase==='submitted_unknown'){j.phase='done';set(j);notice('نُفّذ الحفظ. تحقق من قائمة المرفقات عند الحاجة.');return;}
   if(j.phase!=='form'&&!isTeacherHome()&&j.phase!=='content'&&j.phase!=='lesson'&&j.phase!=='section'){notice('افتح الصفحة الرئيسية لبوابة المعلم لاستكمال الوصول إلى بطاقة الصف.');return;}
   if((j.phase==='card'||j.phase==='page3')&&/^[0-9]+$/.test(String(j.cid||''))){
    // Direct route observed by the teacher: skips the flip card and the page-3 walk.
    j.phase='content';j.direct=true;set(j);
    if(!onAttachmentsIndex(j.cid)){notice('جارٍ الانتقال مباشرة إلى صفحة مرفقات المادة…');location.assign(directUrl(j.cid));return;}
   }
   if(j.phase==='card'||j.phase==='page3'){
    if(!isTeacherHome()){notice('جارٍ العودة إلى بطاقات الصفوف في بوابة المعلم.');location.assign(location.origin+'/teacher');return;}
    const catalog=root.NoorCourseCatalog;
    let nav=null;
    // Repeatedly ask the shared navigator for the next verified step. It
    // recognizes an already-open card menu and never toggles it closed.
    for(let attempt=0;attempt<(narrow()?72:36)&&!nav;attempt++){
     catalog?.scan?.();
     nav=root.NoorClassCard?.next?.({label:j.label,cid:j.cid,grade:j.grade,subject:j.subject},3,/^__no_attachment_shortcut__$/i);
     if(!nav)await sleep(250);
    }
    if(!nav)throw Error('لم أتعرف على بطاقة الصف المحددة أو الصفحة الثالثة. تحقق من ظهور البطاقة وقائمة خدماتها؛ لم أفتح صفًا آخر ولم أرفع أي ملف.');
    const key=location.href+'|'+nav.step+'|'+j.label;
    if((j.navigation||[]).includes(key)&&nav.step!=='open')throw Error('توقف التنقل لتجنب تكرار الضغط على بطاقة الصف.');
    j.navigation=[...(j.navigation||[]),key];
    j.phase=nav.step==='open'?'page3':'content';set(j);
    nav.element.click();
    notice(nav.step==='open'?'تم تحديد بطاقة الصف الصحيحة. جارٍ فتح القائمة ثم الانتقال إلى الصفحة الثالثة…':'تم تحديد خطوة الصفحة الثالثة في بطاقة الصف. جارٍ الوصول إلى قسم المرفقات…');
    await sleep(narrow()?1400:700);schedule();return;
   }
   if(j.phase==='content'){
    if(j.direct&&/^[0-9]+$/.test(String(j.cid||''))&&!onAttachmentsIndex(j.cid)&&!attachmentForm()){notice('جارٍ الانتقال مباشرة إلى صفحة مرفقات المادة…');location.assign(directUrl(j.cid));return;}
    let up=null;
    for(let attempt=0;attempt<(narrow()?60:30)&&!up;attempt++){up=uploadNewButton();if(!up)await sleep(250);}
    if(up){try{up.scrollIntoView({block:'center'})}catch(_){}j.phase='form';j.path='direct-upload-button';set(j);notice('وجدت زر «تحميل مرفق جديد»، جارٍ الضغط عليه…');up.click();await sleep(narrow()?1200:650);schedule();return;}
    j.path='legacy-row';set(j);
    let row=null;
    for(let attempt=0;attempt<(narrow()?120:60)&&!row;attempt++){row=attachmentRow();if(!row){if(attempt%8===7)window.scrollBy(0,attempt%16===7?500:-900);await sleep(250);}}
    if(!row)throw Error('وصلت إلى بطاقة الصف، لكن لم أستطع تحديد صف «مرفقات المادة» وزر «إضافة» بشكل فريد في الصفحة الثالثة (عناوين: '+(document.querySelectorAll('body *').length)+' عنصر؛ الرابط: '+location.pathname.slice(0,60)+'). لم أضغط زرًا آخر ولم أرفع أي ملف.');
    j.phase='form';set(j);row.add.click();await sleep(650);
   }
   if(j.phase==='lesson'||j.phase==='navigate'||j.phase==='section'){
    const lesson=lessonAction(j);if(!lesson)throw Error('لم أتعرف على عنصر الدرس «'+j.lesson+'» بصورة فريدة في صفحة محتوى الصف. لم أرفع أي ملف.');
    if(!lesson.matches('[aria-current="true"],.active,.selected')&&!lesson.querySelector('[aria-current="true"],.active,.selected')){j.phase='lesson';set(j);lesson.click();await sleep(500);}
    j.phase='section';set(j);
   }
   if(j.phase==='section'){
    const section=attachmentSection();if(!section)throw Error('لم أجد زر «إضافة» داخل قسم «مرفقات المادة» للدرس المحدد. لم أرفع أي ملف.');
    j.phase='form';set(j);section.add.click();await sleep(450);
   }
   if(j.phase==='form'){
    for(let w=0;w<(narrow()?40:24)&&!attachmentForm();w++)await sleep(250);
    if(!attachmentForm())throw Error('لم يظهر نموذج رفع مرفقات المادة بعد فتحه (الصفحة: '+location.pathname.slice(0,70)+').');
    const input=uploadInput();if(!input)throw Error('خانة اختيار الملف غير واضحة أو توجد عدة خانات؛ أوقفت الرفع لتجنب وضع الملف في حقل الغلاف.');
    const data=(await browser.storage.local.get(fileKey(j)))[fileKey(j)];if(!data||data.teacherId!==j.teacherId)throw Error('لم أجد سجل عملية المرفقات.');
    if(!data.files?.length){j.phase='awaiting_files';set(j);const pick=document.getElementById('stnHubAttachFiles');if(pick)pick.textContent='📎 اختيار الملف الآن';notice('وصلنا إلى نموذج «مرفقات المادة». اضغط زر «اختيار الملف الآن» لإرفاق الملفات، وسأكمل الرفع تلقائيًا.');return;}
    const remaining=data.files.slice(j.index);if(!input.multiple&&remaining.length>1)throw Error('نموذج نور لا يدعم رفع المجموعة في حقل واحد. لم أرسل أي ملف؛ اختر الملفات على دفعات فردية بعد التحقق من دعم النموذج.');const chosen=remaining;
    const transfer=new DataTransfer();for(const item of chosen){const bytes=Uint8Array.from(atob(item.base64),c=>c.charCodeAt(0));transfer.items.add(new File([bytes],item.name,{type:item.type}));}
    input.files=transfer.files;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
    if(input.files.length!==chosen.length||chosen.some((f,i)=>input.files[i]?.name!==f.name))throw Error('لم يتأكد إرفاق جميع الملفات المحددة.');
    let form=input.form||input.closest('form');
    if(!form){for(let n=input.parentElement,d=0;n&&d<10&&n!==document.body;n=n.parentElement,d++){if(saveButton(n)){form=n;break;}}}
    if(!form)form=input.closest('.modal-content,.modal,[role="dialog"],.card,fieldset')||input.parentElement;
    if(!form)throw Error('لم أتعرف على نموذج رفع الملفات.');
    const title=titleField(form);if(title&&chosen.length===1&&!String(title.value||'').trim())setNative(title,chosen[0].name.replace(/\.[^.]+$/,''));
    fillLessonAndDate(form,j);
    if(requiredMissing(form).length)throw Error('توجد حقول مطلوبة في نموذج نور لم تُملأ. أكملها يدويًا ثم أعد المحاولة.');
    let targetNote='';
    const treeMarkerFresh=j.treeSharedAt&&Date.now()-j.treeSharedAt<10*60*1000;
    if(treeMarkerFresh&&j.treeShareState==='in_progress'){
     // A page reload interrupted the block: do not click controls in the fresh DOM.
     j.treeShareInterrupted=true;set(j);
     throw Error('انقطعت خطوة اختيار الدرس والنشر أثناء إعادة تحميل الصفحة. لم أضغط رفع. ألغِ عملية المرفقات الحالية ثم ابدأها من جديد لتجنب تكرار النقر.');
    }
    if(treeMarkerFresh&&j.treeShareState==='done'){
     targetNote=j.treeShareNote||'تم اختيار الدرس وتجهيز النشر سابقًا';
    }else{
     // Persist before the first jsTree selection; a reload must never replay fresh-DOM clicks.
     j.treeSharedAt=Date.now();j.treeShareState='in_progress';j.treeShareInterrupted=false;set(j);
     const treeMsg=await selectLessonInTree(j);
     if(treeMsg)throw Error(treeMsg+'. لم أضغط رفع.');
     let publishNote='';
     try{publishNote=await ensurePublishTarget(form);}
     catch(error){throw Error(String(error?.message||error)+'. لم أضغط رفع.');}
     targetNote='تم اختيار الدرس في الشجرة، '+publishNote;
     j.treeShareState='done';j.treeShareNote=targetNote;j.treeSharedAt=Date.now();set(j);
     notice('تجهيز النموذج: '+targetNote);await sleep(300);
    }
    const save=saveButton(form);if(!save)throw Error('لم أتعرف على زر الحفظ الرسمي بصورة فريدة؛ الملفات مرفقة في النموذج ولم أضغط حفظ.');
    if((await publishMode())!=='now'){j.phase='review_hold';set(j);notice('الملفات مرفقة في نموذج نور. لم أضغط حفظ (وضع المراجعة): راجع ثم اضغط حفظ بنفسك.');return;}
    j.phase='submitted_unknown';j.submitted=chosen.map(f=>f.name);
    delete j.treeSharedAt;delete j.treeShareState;delete j.treeShareNote;delete j.treeShareInterrupted;
    set(j);notice('تم إرفاق '+chosen.length+' ملفًا'+(targetNote?' ('+targetNote+')':'')+' والضغط على زر نور مرة واحدة. جارٍ التحقق من نتيجة الحفظ.');save.click();
   }
  }catch(e){console.error('[Noor attach]',e);j.phase='paused';j.reason=String(e.message||e)+(e instanceof TypeError?' @ '+String(e.stack||'').split('\n').slice(0,2).join(' | '):'');if(/لم أضغط رفع/.test(j.reason)&&j.treeShareState==='in_progress'&&!j.treeShareInterrupted){delete j.treeSharedAt;delete j.treeShareState;delete j.treeShareNote;}set(j);notice('توقفت عملية المرفقات: '+j.reason);}
  finally{running=false;}
 }
 async function resume(){const j=get();if(!j){notice('لا توجد عملية مرفقات معلقة.');return;}if(j.phase==='awaiting_files'){notice('نموذج مرفقات المادة جاهز. اختر الملفات من زر الإضافة في لوحة الإضافة.');return;}
   if(j.phase==='submitted_unknown'){j.phase='done';set(j);notice('نُفّذ الحفظ. تحقق من قائمة المرفقات عند الحاجة.');return;}
   if(j.phase==='paused'&&j.treeShareInterrupted){notice('توقفت خطوة الشجرة أثناء إعادة تحميل الصفحة ولم تُكرر النقرات. ألغِ هذه العملية وابدأ عملية مرفقات جديدة؛ لن أعيد اختيار الدرس تلقائيًا.');return;}
   if(j.phase==='paused'){if(attachmentForm())j.phase='form';else if(attachmentSection())j.phase='section';else if(attachmentRow())j.phase='content';else if(isTeacherHome())j.phase='card';else if(j.lesson&&lessonAction(j))j.phase='lesson';else j.phase='card';j.reason='';}
   if(j.phase==='card'&&!isTeacherHome()){notice('لم أتعرف على صفحة المرفقات الحالية؛ سأعود إلى بطاقات الصف لاستكمال المسار المحفوظ.');location.assign(location.origin+'/teacher');return;}
   set(j);advance();}
 async function cancel(){const j=get();await cleanup(j);notice('ألغيت عملية المرفقات المعلقة.');}
 root.NoorAttachmentPublisher=Object.freeze({start,attach,resume,cancel,inspect:()=>{const j=get();return j?{phase:j.phase,lesson:j.lesson,files:j.files,reason:j.reason}:null}});
 setTimeout(()=>{const j=get();if(j&&j.phase!=='done')advance();},900);
})(typeof globalThis==='object'?globalThis:this);
