/* Noor course catalog 2.8.31. Learn course IDs from their real teacher-dashboard
 * cards and their own popover links, not from lesson/preparation/grade tables.
 * Only teacher-scoped, verified course IDs can be used for writing to Noor. */
(function(root){'use strict';
 const teacherArea=()=>/^\/teacher(?:\/|$)/i.test(location.pathname);
 const KEY='stnCourseCatalog:v4:',MAX=40;
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
 const norm=s=>clean(s).normalize('NFKC').replace(/[\u064b-\u065f\u0640]/g,'').replace(/[إأآ]/g,'ا').toLowerCase();
 const arabic=['','الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر','الحادي عشر','الثاني عشر'];
 const gradeWords='الحادي\\s+عشر|الثاني\\s+عشر|العاشر|التاسع|الثامن|السابع|السادس|الخامس|الرابع|الثالث|الثاني|الأول';
 const gradeRE=new RegExp('(?:^|[\\s\\/\\(\\)\\|:\\-])('+gradeWords+')(?=$|[\\s\\/\\(\\)\\|:\\-])','gi');
 const gradeNumeric=/(?:^|\s)(?:grade|class|الصف|صف)\s*[:\-]?\s*(1[0-2]|[1-9])(?:$|[\s\/-])/i;
 let teacher='',cache=[],lastCard='',lastCardAt=0,lastMenuLinks=new Set(),initialization=null,observer=null;
 function gradeOf(value){
  const s=clean(value).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776));if(!s||s.length>210)return null;
  // Carousel page numbers and grade-span labels are not explicit grade identities.
  if(/^\d{1,3}$/.test(s)||/^\(?\d{1,2}\s*[-–]\s*\d{1,2}\)?$/.test(s))return null;
  // A grade span, e.g. (12-11), is a school stage, never a class identity.
  const matches=[...s.matchAll(new RegExp(gradeRE.source,'gi'))];
  const words=matches.map(m=>arabic.findIndex(w=>norm(w)===norm(m[1]))).filter(n=>n>0);
  const numeric=gradeNumeric.exec(s);if(numeric)words.push(Number(numeric[1]));
  const unique=[...new Set(words)];return unique.length===1?unique[0]:unique.length?null:root.NoorContext?.parseGrade(s)||null;
 }
 // Read the subject from the verified course tile only (no global defaults).
 const knownSubjects=[
  ['الأحياء',/\bBiology\b|الأحياء|احياء|أحياء/i],
  ['الفيزياء',/\bPhysics\b|الفيزياء/i],
  ['الكيمياء',/\bChemistry\b|الكيمياء/i],
  ['اللغة الإنجليزية',/اللغة\s*الإنجليزية|اللغة\s*الانجليزية|\bEnglish(?:\s+Language)?\b/i],
  ['اللغة العربية',/اللغة\s*العربية|\bArabic(?:\s+Language)?\b/i],
  ['الرياضيات',/الرياضيات|\bMathematics\b|\bMath\b/i],
  ['العلوم البيئية',/العلوم\s*البيئية|\bEnvironmental\s+Science/i],
  ['العلوم',/العلوم(?!\s*البيئية)|(?<!Environmental\s)\bScience\b/i],
  ['التربية الإسلامية',/التربية\s*(?:الإسلامية|الاسلامية)|\bIslamic\b/i],
  ['الجغرافيا',/الجغرافيا|\bGeography\b/i],
  ['التاريخ',/التاريخ|\bHistory\b/i],
  ['الدراسات الاجتماعية',/الدراسات\s*الاجتماعية|\bSocial\s+Studies\b/i],
  ['تقنية المعلومات',/تقنية\s*المعلومات|\bIT\b|\bInformation\s+Technology\b/i],
  ['الفنون التشكيلية',/الفنون\s*التشكيلية|\bArt\b/i],
  ['المهارات الموسيقية',/المهارات\s*الموسيقية|\bMusic\b/i],
  ['التربية الرياضية',/التربية\s*الرياضية|\bPhysical\s+Education\b/i],
  ['اللغة الفرنسية',/اللغة\s*الفرنسية|\bFrench\b/i]
 ];
 function subjectOf(value){
  const text=clean(value);
  const matches=knownSubjects.filter(([,pattern])=>pattern.test(text)).map(([name])=>name);
  // Reject multiple conflicting subjects rather than silently selecting English.
  if(matches.length)return matches.length===1?matches[0]:'';
  const parts=text.split(/\s+\/\s+/);
  if(parts.length!==2||!gradeOf(parts[1])||gradeOf(parts[0]))return '';
  return /^[\p{L}][\p{L}\p{M}\p{N} &().-]{1,68}$/u.test(parts[0])?parts[0]:'';

 }
 function classLabel(value){
  const s=clean(value);if(!s||s.length>190)return '';
  // Reject class-like text in preparation titles or activity rows.
  if(/(?:lesson|unit|theme|project|writing|grammar|vocabulary|reading|speaking|listening|review|overview|formative|assessment|تحضير|درس|وحدة|الاهداف|الأهداف|التقويم|الاختبار|انشطة|أنشطة|تاريخ\s+(?:النشر|التسليم)|المراجعة|المهام|الطلبة|مفردات)/i.test(s))return '';
  if(/(?:^|\s)Grade\s*(?:1[0-2]|[1-9])\s*:/i.test(s))return '';
  const g=gradeOf(s);if(!g)return '';
  const subject=subjectOf(s);
  const isStandalone=root.NoorContext?.isClassLabel(s)||norm(s)===norm(arabic[g]) || new RegExp('^(?:الصف|صف)\\s+'+gradeWords+'$','i').test(s) || /^(?:grade|class)\s*\d{1,2}(?:\s*[-–]\s*\d{1,2})?$/i.test(s);
  if(!subject&&!isStandalone)return '';
  // Permit one section number, not a school stage range or unrelated prose.
  const section=root.NoorContext?.classIdentity(s)?.section||(s.match(/(?:الحادي عشر|الثاني عشر|العاشر|التاسع|الثامن|السابع|السادس|الخامس|الرابع|الثالث|الثاني|الأول)\s*[-–]\s*(\d{1,2})(?=$|\s)/)||[])[1]||root.NoorContext?.classIdentity(s.match(/(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|nineth|tenth|eleventh|twelfth)\s*[-–]\s*\d{1,3}/i)?.[0])?.section||'';
  const subjectClean=subject;
  return (subjectClean?subjectClean+' / ':'')+arabic[g]+(section?' - '+section:'');
 }
 function localURL(value){try{const u=new URL(value,location.href);return u.origin===location.origin&&/^\/teacher\//i.test(u.pathname)&&/\/cid:/.test(u.pathname)?u:null}catch(_){return null}}
 function idOf(url){return decodeURIComponent(url.pathname.match(/(?:^|\/)cid:([^/?#]+)/i)?.[1]||'')}
 function service(url){const p=url.pathname;
  if(/\/teacher\/courses\/(?:preparations_index|add_preparation)/i.test(p))return 'preparation';
  if(/\/teacher\/homeworks\//i.test(p))return 'activities';
  if(/\/teacher\/attachments\/(?:index|upload)\/Scorm/i.test(p))return 'scorm';
  if(/\/teacher\/(?:grades|marks|scores|gradebook|assessments)/i.test(p))return 'grades';return 'course';
 }
 function add(record){const label=classLabel(record.label);if(!label)return false;const grade=gradeOf(label);if(!grade)return false;
  const cid=String(record.cid||''),numeric=/^\d+$/.test(cid)?cid:'',opaque=cid&&!numeric?cid:'';
  let item=numeric?cache.find(x=>x.cidNumeric===numeric):null;
  if(!item){const matches=cache.filter(x=>norm(x.label)===norm(label));if(matches.length===1)item=matches[0];}
  // Do not merge two same-grade sections or multiple different official IDs.
  if(item&&numeric&&item.cidNumeric&&item.cidNumeric!==numeric)return false;
  if(item&&opaque&&record.service==='scorm'&&item.cidOpaque&&item.cidOpaque!==opaque)return false;
  const first=!item;
  if(!item)item={label,grade,cidNumeric:'',cidOpaque:'',routes:{},observed:Date.now()};
  let changed=first;
  // 2.8.238: a class first seen without its subject (class page header) takes the subject as soon as a card shows it.
  if(item&&!first&&!subjectOf(item.label)&&subjectOf(label)&&gradeOf(label)===item.grade){item.label=label;changed=true}
  if(numeric&&!item.cidNumeric){item.cidNumeric=numeric;changed=true}
  if(opaque&&record.service==='scorm'&&!item.cidOpaque){item.cidOpaque=opaque;changed=true}
  if(record.url&&record.service&&item.routes[record.service]!==record.url){item.routes[record.service]=record.url;changed=true}
  if(changed){item.observed=Date.now();if(first)cache.push(item);if(cache.length>MAX)cache=cache.slice(-MAX)}
  return changed;
 }
 // Noor's material tiles are not guaranteed to be <article> or .card.
 // Find isolated grade labels inside the visible "المواد" dashboard section,
 // then ascend only as far as the single matching subject/course tile.
 const isHome=()=>/^\/teacher\/?$/i.test(location.pathname);
 function displayed(el){if(!el||typeof el.getBoundingClientRect!=='function')return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'}
 function materialTitle(){return [...document.querySelectorAll('h1,h2,h3,h4,header strong,[class*="section-title"]')]
   .find(el=>!el.closest('#stnNoorHub,nav,aside,table')&&displayed(el)&&['المواد','subjects','courses','materials'].includes(norm(el.innerText||el.textContent)))||null}
 function labelFromText(el){
  const raw=el?.innerText||el?.textContent||'';
  // Carousel labels such as "1", "2", and "3" are navigation, never grades.
  // A tile line may read "ما بعد الأساسي (11-12) الثاني عشر" (stage + span + grade).
  // Drop the stage words and the (a-b) span so the grade word stands alone.
  const stripStage=line=>clean(String(line).replace(/\(\s*[0-9٠-٩۰-۹]{1,2}\s*[-–]\s*[0-9٠-٩۰-۹]{1,2}\s*\)/g,' ').replace(/(?:ما\s*بعد\s*)?(?:ال)?[أا]ساسي/g,' '));
  const lines=String(raw).split(/\n+/).map(clean).filter(Boolean).map(line=>{
   const bare=stripStage(line);
   return bare&&bare!==line&&(root.NoorContext?.classIdentity(bare)||arabic.some(word=>word&&norm(word)===norm(bare)))?bare:line;
  });
  const gradeLines=lines.filter(line=>!/^[0-9٠-٩۰-۹]+$/.test(line)&&(root.NoorContext?.classIdentity(line)||arabic.some(word=>word&&norm(word)===norm(line))));
  const grades=[...new Set(gradeLines.map(gradeOf).filter(Number.isInteger))];
  if(grades.length===1){
   const heading=clean(el.querySelector?.('[data-subject-name],.subject-name,.course-title,h3,h4,h5,h6')?.textContent);
   const title=[heading,...lines].find(line=>subjectOf(line)&&!root.NoorContext?.classIdentity(line))||heading||lines[0];
   const grade=gradeLines.find(line=>root.NoorContext?.classIdentity(line)?.section)||gradeLines[0];
   const composite=(subjectOf(title)||title)+' / '+grade;
   if(subjectOf(composite)){const label=classLabel(composite);if(label)return label;}
  }else if(grades.length>1)return '';
  const text=clean(raw);if(text.length>190)return '';
  const known=classLabel(text);
  return known&&subjectOf(known)?known:'';
 }
 function discoverCards(){
  if(!isHome())return [];
  const material=materialTitle(),heading=material?.getBoundingClientRect(),out=[],seen=new Set();
  function eligible(el){
   if(!el||seen.has(el)||el.closest('#stnNoorHub,nav,aside,table,tbody,footer'))return false;
   if(!displayed(el))return false;
   const r=el.getBoundingClientRect();
   if(r.width<100||r.height<36)return false;
   // The materials list can extend below several mobile screens.
   if(heading&&r.top<heading.bottom-28)return false;
   return true;
  }
  function addCard(el){if(!eligible(el))return;const label=labelFromText(el);if(!label||!subjectOf(label))return;seen.add(el);out.push({element:el,label})}
  // Fast path for the known Noor card classes.
  for(const el of document.querySelectorAll('article,.card,[class*="course-card"],[class*="material-card"],[class*="subject-card"]'))addCard(el);
  // Semantic fallback: a course tile may use only Bootstrap's .col* wrappers.
  // The leaf itself must explicitly display the grade; this never looks at saved
  // preparation titles, arbitrary CID links, or hidden data tables.
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  let leaf,count=0;
  while((leaf=walker.nextNode())&&++count<12000){
   const value=clean(leaf.nodeValue),el=leaf.parentElement;
   if(!el||value.length>65||!gradeOf(value)||!displayed(el)||el.closest('#stnNoorHub,nav,aside,table,tbody,footer'))continue;
   // Find the nearest whole tile containing both the subject and this grade.
   let chosen=null;
   for(let node=el,depth=0;node&&depth<9;node=node.parentElement,depth++){
    if(node===document.body||node===document.documentElement)break;
    const content=clean(node.innerText||node.textContent);
    if(content.length>230)break;
    if(!eligible(node))continue;
    const label=labelFromText(node);
    if(label&&subjectOf(label)){chosen=node;break}
   }
   if(!chosen)continue;
   // Prefer the complete tile wrapper while it keeps one clear grade and a short label.
   for(let node=chosen.parentElement,depth=0;node&&depth<3;node=node.parentElement,depth++){
    if(node===document.body||!eligible(node))break;
    if(labelFromText(node)===labelFromText(chosen))chosen=node;
    else break;
   }
   addCard(chosen);
  }
  // Nested tile candidates should result in one card, not repeated classes.
  return out.filter((c,i)=>!out.some((d,j)=>j!==i&&d.element.contains(c.element)&&d.label===c.label));
 }
 function courseCard(node){
  const cards=discoverCards();
  const direct=cards.find(c=>c.element===node||c.element.contains(node));
  return direct?.label||'';
 }
 function visibleHeaderLabel(){
  if(isHome())return '';
  const cid=idOf({pathname:location.pathname});if(!cid||!/^\d+$/.test(cid))return '';
  const labels=new Set();
  const selectors='h1,h2,h3,h4,h5,.breadcrumb,.page-title,.course-title,.class-name,.subject-name,[data-course-name],[class*="course-header"],[class*="subject-title"]';
  for(const el of document.querySelectorAll(selectors)){
   if(!displayed(el)||el.closest('#stnNoorHub,table,tbody,nav,aside,footer'))continue;
   const label=labelFromText(el);if(label)labels.add(label);
  }
  return labels.size===1?[...labels][0]:'';
 }
 function scormDiscovery(course){
  const selectedLabel=String(course?.label||'');
  const selectedCid=String(course?.cid||'');
  const selectedGrade=Number(course?.grade)||gradeOf(selectedLabel);
  const selectedSubject=subjectOf(selectedLabel);
  const sameCourse=x=>!!x&&
    (selectedCid&&x.cidNumeric===selectedCid||
     selectedLabel&&norm(x.label)===norm(selectedLabel));
  let matches=cache.filter(sameCourse);
  let basis='official_id_or_label';
  if(matches.length!==1&&selectedGrade&&selectedSubject){
   const byCourse=cache.filter(x=>Number(x.grade)===selectedGrade&&
     norm(subjectOf(x.label))===norm(selectedSubject));
   if(byCourse.length===1){matches=byCourse;basis='unique_grade_subject'}
  }
  const item=matches.length===1?matches[0]:null;
  const dashboardCards=isHome()?discoverCards():[];
  const directCards=dashboardCards.filter(c=>norm(c.label)===norm(selectedLabel));
  let card=directCards.length===1?directCards[0]:null;
  if(!card&&selectedGrade&&selectedSubject){
   const byCourse=dashboardCards.filter(c=>gradeOf(c.label)===selectedGrade&&
    norm(subjectOf(c.label))===norm(selectedSubject));
   if(byCourse.length===1)card=byCourse[0];
  }
  const officialLinks=[...document.querySelectorAll('a[href*="cid:"],[data-href*="cid:"]')]
   .filter(el=>Boolean(localURL(el.href||el.getAttribute('data-href'))));
  const scormLinks=officialLinks.filter(el=>service(localURL(el.href||el.getAttribute('data-href')))==='scorm');
  const cardLinks=card?[...card.element.querySelectorAll('a[href],[data-href],[data-url],[data-link]')]:[];
  const cardScorm=cardLinks.map(el=>el.href||el.getAttribute('data-href')||
    el.getAttribute('data-url')||el.getAttribute('data-link'))
   .map(localURL).filter(u=>u&&service(u)==='scorm');
  function directRoute(raw){
   try{
    const u=localURL(raw);if(!u||u.search||u.hash)return null;
    const match=u.pathname.match(/^\/teacher\/attachments\/(upload|index)\/Scorm\/cid:([A-Za-z0-9_-]+)\/tid:([A-Za-z0-9_-]+)\/tuid:([A-Za-z0-9_-]+)\/?$/i);
    if(!match)return null;
    u.pathname='/teacher/attachments/upload/Scorm/cid:'+match[2]+'/tid:'+match[3]+'/tuid:'+match[4];
    return {url:u.href,cid:match[2],tid:match[3],tuid:match[4]};
   }catch(_){return null}
  }
  const saved=item?.routes?.scorm?directRoute(item.routes.scorm):null;
  const candidates=[...(saved?[saved]:[]),...cardScorm.map(x=>directRoute(x.href)).filter(Boolean)]
   .filter(x=>!item?.cidOpaque||x.cid===item.cidOpaque);
  const distinct=new Map(candidates.map(x=>[x.url,x]));
  const safe=distinct.size===1?[...distinct.values()][0]:null;
  if(safe&&card&&(!item||!item.cidOpaque)&&add({label:card.label,cid:safe.cid,
    url:safe.url,service:'scorm'})){
   persist();window.dispatchEvent(new CustomEvent('stnCourseCatalogChanged'));
  }
  return {
   direct:safe?.url||'',recognizedCourse:!!item,hasOpaqueId:!!item?.cidOpaque,
   hasOfficialRoute:!!item?.routes?.scorm,officialLinks:officialLinks.length,
   scormLinks:scormLinks.length,visibleCourseCards:dashboardCards.length,
   matchedCard:!!card,cardScopedLinks:cardLinks.length,cardScormLinks:cardScorm.length,
   ambiguousMatches:matches.length>1||distinct.size>1,matchBasis:basis,
   selectedGrade:!!selectedGrade,selectedSubject:!!selectedSubject
  };
 }
 function scan(){let changed=false;
  if(isHome()){
   const cards=discoverCards();
   for(const card of cards)changed=add({label:card.label})||changed;
   // A course popover can be appended outside its card; link it only to
   // the tile the teacher just clicked, not any other table or grade row.
   for(const a of document.querySelectorAll('a[href*="cid:"],[data-href*="cid:"]')){
    if(a.closest('table,tbody,tr,.preparation-list,.dataTables_wrapper,#stnNoorHub'))continue;
    const u=localURL(a.href||a.getAttribute('data-href'));if(!u)continue;
    const direct=cards.find(c=>c.element.contains(a))?.label||'';
    // Associate a detached menu link with the selected tile only when it is
    // in a true service popover/menu, or is an explicitly named service action.
    // Never assign an unrelated CID link just because a card was clicked.
    const menu=Boolean(a.closest('[role="menu"],[role="dialog"],.popover,.dropdown-menu,[id*="popover"],[class*="popover"],[class*="dropdown-menu"],[class*="course-actions"]'));
    const action=clean(a.innerText||a.textContent);
    const actionService=/رصد\s*(?:و\s*)?متابعة\s*الأداء|نقل\s*الدرجات|إدارة\s*الدرجات|grade|mark|score/i.test(action)?'grades':service(u);
    const serviceAction=actionService!=='course'&&/^(?:تحضير\s*(?:الدروس)?|المهام\s*الإلكترونية|الاختبارات|نقل\s*الدرجات|رصد\s*(?:و\s*)?متابعة\s*الأداء|إدارة\s*الدرجات|الدروس\s*التفاعلية|مكتبة\s*الدروس\s*التفاعلية|Add\s*preparation)$/i.test(action);
    const attached=Date.now()-lastCardAt<6000&&lastCard&&!lastMenuLinks.has(a)&&displayed(a)&&(menu||serviceAction);
    const label=direct||(attached?lastCard:'');
    if(label)changed=add({label,cid:idOf(u),url:u.href,service:actionService})||changed;
   }
  }else if(teacherArea()){
   // Page heading can directly prove the numeric course ID and grade.
   // Never infer grade or class from old preparation/activity table rows.
   const numeric=idOf({pathname:location.pathname});
   const heading=visibleHeaderLabel();
   if(heading&&/^\d+$/.test(numeric)){
    changed=add({label:heading,cid:numeric,url:location.origin+location.pathname,service:service({pathname:location.pathname})})||changed;
   }
   const item=cache.find(x=>x.cidNumeric===numeric);
   if(item&&/^\d+$/.test(numeric)){
    const type=service({pathname:location.pathname});if(type!=='course'){
     const safe=location.origin+location.pathname;
     if(item.routes[type]!==safe){item.routes[type]=safe;item.observed=Date.now();changed=true;}
    }
   }
  }
  if(changed){persist();window.dispatchEvent(new CustomEvent('stnCourseCatalogChanged'))}
 }
 async function persist(){if(!teacher)return;try{await browser.storage.local.set({[KEY+teacher]:cache})}catch(_){}}
 function init(){return initialization??=initialize();}
 async function initialize(){try{teacher=String(await root.NOOR_TEACHER_PROFILE?.active?.()||'')}catch(_){teacher=''};
  // V3 discards unreliable cached entries gathered from lesson titles in V2.
  try{const r=await browser.storage.local.get(KEY+teacher);const saved=r[KEY+teacher];if(Array.isArray(saved))cache=saved.slice(-MAX).filter(x=>classLabel(x.label)&&x.grade===gradeOf(x.label)&&x.routes&&typeof x.routes==='object');}catch(_){ }
  if(cache.length)window.dispatchEvent(new CustomEvent('stnCourseCatalogChanged'));
  document.addEventListener('click',e=>{if(document.getElementById('stnNoorHub')?.contains(e.target))return;
   if(isHome()){const label=courseCard(e.target);if(label){
    lastCard=label;lastCardAt=Date.now();
    lastMenuLinks=new Set([...document.querySelectorAll('a[href*="cid:"],[data-href*="cid:"]')].filter(displayed));
   }}
   setTimeout(scan,320);
  },{capture:true});
  observer=new MutationObserver(records=>{
   // Ignore our own controls; replacing select options must not rescan Noor.
   if(records.every(r=>r.target?.closest?.('#stnNoorHub')))return;
   clearTimeout(observer.tick);observer.tick=setTimeout(scan,750)
  });
  observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']});scan();
  browser.storage?.onChanged?.addListener?.(async(changes,area)=>{
   if(area!=='local'||!changes.stnActiveTeacherId)return;
   const next=String(changes.stnActiveTeacherId.newValue||'');
   if(next===teacher)return;
   teacher=next;cache=[];lastCard='';lastCardAt=0;
   try{const data=await browser.storage.local.get(KEY+teacher);if(Array.isArray(data[KEY+teacher]))cache=data[KEY+teacher].filter(x=>classLabel(x.label)&&x.grade===gradeOf(x.label));}catch(_){}
   scan();window.dispatchEvent(new CustomEvent('stnCourseCatalogChanged'));
  });
  window.addEventListener('pageshow',()=>setTimeout(scan,300));
  window.addEventListener('focus',()=>setTimeout(scan,350));
 }
 // 2.8.155: layout-free ingestion of a fetched Noor page (e.g. /teacher). The verified
 // course links live in hidden popover markup of the server-rendered dashboard, so one
 // read-only fetch reveals them without opening cards or the preparation page first.
 function scanDocument(html,pageUrl){
  let doc;
  try{doc=new DOMParser().parseFromString(String(html||''),'text/html');}catch(_){return 0}
  if(!doc?.body)return 0;
  const base=String(pageUrl||location.origin+'/teacher');
  const urlOf=raw=>{try{const u=new URL(raw,base);return u.origin===location.origin&&/^\/teacher\//i.test(u.pathname)&&/\/cid:/.test(u.pathname)?u:null;}catch(_){return null}};
  const text=el=>clean(el?.innerText||el?.textContent||'');
  // The nearest container (within size limits) whose text names exactly one subject + grade.
  const labelNear=el=>{
   for(let node=el,depth=0;node&&node!==doc.body&&depth<9;node=node.parentElement,depth++){
    if(text(node).length>240)break;
    const label=labelFromText(node);
    if(label&&subjectOf(label))return label;
   }
   return '';
  };
  let changed=0;
  for(const a of doc.querySelectorAll('a[href*="cid:"],[data-href*="cid:"]')){
   const u=urlOf(a.getAttribute('href')||a.getAttribute('data-href'));if(!u)continue;
   const label=labelNear(a);if(!label)continue;
   if(add({label,cid:idOf(u),url:u.href,service:service(u)}))changed++;
  }
  // Bootstrap popovers keep their menu markup in a data attribute on the trigger.
  for(const el of doc.querySelectorAll('[data-content*="cid:"],[data-bs-content*="cid:"]')){
   const label=labelNear(el);if(!label)continue;
   let frag;try{frag=new DOMParser().parseFromString(el.getAttribute('data-content')||el.getAttribute('data-bs-content')||'','text/html');}catch(_){continue}
   for(const a of frag.querySelectorAll('a[href*="cid:"]')){
    const u=urlOf(a.getAttribute('href'));if(!u)continue;
    if(add({label,cid:idOf(u),url:u.href,service:service(u)}))changed++;
   }
  }
  if(changed){persist();window.dispatchEvent(new CustomEvent('stnCourseCatalogChanged'));}
  return changed;
 }
 root.NoorCourseCatalog=Object.freeze({init,scan,scanDocument,flush:persist,all:()=>cache.map(x=>({...x,routes:{...x.routes}})),get:c=>cache.find(x=>x.cidNumeric===String(c)||norm(x.label)===norm(c))||null,scormDiscovery,gradeOf,classLabel,subjectOf,cards:()=>discoverCards().map(c=>({element:c.element,label:c.label}))});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(typeof globalThis==='object'?globalThis:this);
