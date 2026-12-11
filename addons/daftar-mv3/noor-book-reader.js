// Reads only the relevant pages of the official MOE teacher's book and student's book.
// PDFs are read with pdf.js range requests (no whole-file download); flipbooks through files/basic-html/pageN.html.
(function(global){
 'use strict';
 const MAX_PAGES=28, MAX_CHARS=42000, SNIP=120;
 const ALLOWED=/^(ict|home)\.moe\.gov\.om$/i;
 const clean=t=>String(t||'').replace(/\s+/g,' ').trim();
 const memo=new Map();
 function okUrl(u){const x=new URL(u);if(x.protocol!=='https:'||!ALLOWED.test(x.hostname))throw Error('رابط كتاب غير مسموح');return x}
 function decodeHtmlPage(buf){
  const b=new Uint8Array(buf);
  let t=(b[0]===0xFF&&b[1]===0xFE)?new TextDecoder('utf-16le').decode(b):new TextDecoder('utf-8').decode(b);
  t=t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ');
  t=t.replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(+n));
  t=t.replace(/%u([0-9A-Fa-f]{4})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));
  t=clean(t).replace(/^.*?View Full Version\s*/i,'').replace(/^Page \d+ - Demo\s*/i,'');
  return t;
 }
 async function head(url){try{const r=await fetch(url,{method:'HEAD',cache:'no-store'});return r.ok&&/pdf/i.test(r.headers.get('content-type')||'')}catch(_){return false}}
 let moeMissing=false;
 const isMissing=m=>/Missing PDF|Unexpected server response \(40[34]\)|\b404\b/i.test(String(m&&m.message||m));
 async function openPdf(url){
  const lib=global.pdfjsLib;if(!lib)throw Error('قارئ PDF غير محمّل');
  try{lib.GlobalWorkerOptions.workerSrc=browser.runtime.getURL('pdf.worker.min.js')}catch(_){}
  let doc;try{doc=await lib.getDocument({url,disableAutoFetch:true,rangeChunkSize:262144}).promise}catch(e){if(isMissing(e))moeMissing=true;throw e}
  return {kind:'pdf',url,n:doc.numPages,doc,async text(i){const p=await doc.getPage(i);const c=await p.getTextContent();return clean(c.items.map(x=>x.str+(x.hasEOL?' ':'')).join(' '))}};
 }
 async function openFlip(url){
  const base=url.replace(/index\.html.*$/i,'files/basic-html/page');
  const get=async i=>{const r=await fetch(base+i+'.html',{cache:'no-store'});return r.ok?decodeHtmlPage(await r.arrayBuffer()):null};
  let hi=1;while(hi<500&&await get(hi*2)!==null)hi*=2;
  if(!await get(1))throw Error('تعذّر فتح صفحات كتاب الطالب');
  let lo=hi,top=Math.min(hi*2,500);
  while(lo<top){const mid=Math.ceil((lo+top)/2);if(await get(mid)!==null)lo=mid;else top=mid-1}
  return {kind:'flip',url,n:lo,async text(i){return (await get(i))||''}};
 }
 async function openSource(raw){
  const u=okUrl(raw);
  if(memo.has(u.href))return memo.get(u.href);
  const p=(async()=>{
   if(/\.pdf$/i.test(u.pathname))return openPdf(u.href);
   if(/\/book\/PDF\/.+\/index\.html$/i.test(u.pathname)){
    const m=u.pathname.match(/^\/book\/PDF\/(\d+)\/([^/]+)\/index\.html$/i);
    if(m){const pdf=`${u.origin}/book/PDF/${m[1]}/${m[2]}/files/downloads/${m[2]}.pdf`;if(await head(pdf)){try{return await openPdf(pdf)}catch(_){}}}
    return openFlip(u.href);
   }
   throw Error('نوع رابط الكتاب غير مدعوم');
  })();
  memo.set(u.href,p);p.catch(()=>memo.delete(u.href));return p;
 }
 async function pageIndex(src){
  const key='stnBookIdx:v1:'+src.url;
  try{const c=(await browser.storage.local.get(key))[key];if(c&&c.n===src.n&&Array.isArray(c.s))return c.s}catch(_){}
  const s=new Array(src.n);let next=1;
  async function worker(){while(next<=src.n){const i=next++;try{s[i-1]=(await src.text(i)).replace(/^P\.\s*\d+\s*/,'').replace(/^(\d+\s+){3,}/,'').slice(0,SNIP)}catch(_){s[i-1]=''}}}
  await Promise.all([worker(),worker(),worker(),worker(),worker()]);
  try{await browser.storage.local.set({[key]:{n:src.n,s}})}catch(_){}
  return s;
 }
 function fmt(label,idx){return label+' ('+idx.length+' pages):\n'+idx.map((t,i)=>'p'+(i+1)+': '+t).join('\n')}
 function range(r,n){
  const a=Math.max(1,Math.min(n,parseInt(r?.start,10)||0)),b0=Math.max(a,Math.min(n,parseInt(r?.end,10)||0));
  if(!a||!b0)return null;return [a,Math.min(b0,a+MAX_PAGES-1)];
 }
 async function slice(src,r){
  let out='',used=[];
  for(let i=r[0];i<=r[1];i++){const t=await src.text(i);if(!t)continue;if(out.length+t.length>MAX_CHARS){out+='\n[PAGE '+i+'] '+t.slice(0,Math.max(0,MAX_CHARS-out.length));used.push(i);break}out+='\n[PAGE '+i+'] '+t;used.push(i)}
  return {text:out.trim(),pages:used};
 }

 // 2.8.182: scanned books (no text layer) are read as page IMAGES. Find the lesson from the contents pages, then render the lesson pages.
 async function imagesViaContents(ask,src,c,label,maxPages){
  if(!src||!src.doc)throw Error('no pdf');
  const n=src.n,front=[];for(let i=1;i<=Math.min(12,n);i++)front.push(i);
  const mid=Math.min(n,Math.max(14,Math.floor(n/3)));
  const [fi,mi]=await Promise.all([renderPages(src,front,0.7),renderPages(src,[mid],0.8)]);
  const im=x=>({inlineData:{mimeType:'image/jpeg',data:x.data}});
  const loc=await ask([{text:'These are the first pages (contents) of an Omani Ministry of Education '+label+', then one later page. Find the printed page range that covers the requested unit and lesson (whole lesson with its activities and answer keys), and read the printed page number shown on the last image. If the book does not contain that unit/lesson, reply {"printedStart":0}. Reply JSON only: {"printedStart":N,"printedEnd":N,"laterPagePrinted":N}. Subject: '+c.subject+' Grade: '+c.grade+' Unit: '+c.unit+' Lesson: '+c.lesson+'. The later page is PDF page '+mid+'.'},...fi.map(im),...mi.map(im)]);
  const ps=parseInt(loc?.printedStart,10),pe=parseInt(loc?.printedEnd,10),lp=parseInt(loc?.laterPagePrinted,10);
  if(!ps||!pe||!lp||pe<ps)throw Error('lesson not found in '+label);
  const off=mid-lp,a=Math.max(1,ps+off),b=Math.min(n,Math.min(pe+off,a+(maxPages||8)-1));
  const list=[];for(let i=a;i<=b;i++)list.push(i);
  return {pages:await renderPages(src,list,1.1),range:[a,b]};
 }
 async function tbImagesSafe(ctx,tb){
  try{const r=await imagesViaContents(ctx.ask,tb,ctx,"teacher's book",6);return r}catch(_){return null}
 }
 // ctx: {tbUrl,sbUrl,grade,subject,unit,lesson,locate(promptText)->parsed JSON, ask(parts)->parsed JSON}
 async function build(ctx){
  const tb=await openSource(ctx.tbUrl);
  const sb=ctx.sbUrl?await openSource(ctx.sbUrl).catch(()=>null):null;
  const [tbi,sbi]=await Promise.all([pageIndex(tb),sb?pageIndex(sb):Promise.resolve(null)]);
  const prompt='You help locate lesson pages in Ministry of Education books. Below are page indexes (page number, then the first words on that page). Find the pages that teach the requested unit and lesson. Reply with JSON only: {"tb":{"start":N,"end":N},"sb":{"start":N,"end":N}}. Use the page numbers shown (p-number), not printed numbers. Keep each range as small as possible, at most '+MAX_PAGES+' pages, covering the whole lesson including its activities and answer keys. If the student book is not listed, omit sb. If you cannot find the lesson, return {"tb":null,"sb":null}.\nGrade: '+ctx.grade+'\nSubject: '+ctx.subject+'\nUnit: '+ctx.unit+'\nLesson: '+ctx.lesson+'\n\n'+fmt('TEACHER BOOK',tbi)+(sbi?'\n\n'+fmt('STUDENT BOOK',sbi):'');
  // 2.8.180: some teacher books (e.g. grade 11 English A) are scanned images with no text layer. Fall back to the student book alone.
  const tbUsable=tbi.join(' ').length>=tb.n*25;
  if(!tbUsable){
   const sbUsable=!!(sb&&sbi&&sbi.join(' ').length>=sb.n*25);
   if(!sbUsable&&ctx.ask){
    // both books are scanned: read page images (student book first, then the teacher book)
    let sImg=null;if(sb)try{sImg=await imagesViaContents(ctx.ask,sb,ctx,'student book',8)}catch(_){}
    const tImg=await tbImagesSafe(ctx,tb);
    const imgs=[...(tImg?tImg.pages.map(x=>({...x,book:'TB'})):[]),...(sImg?sImg.pages.map(x=>({...x,book:'SB'})):[])];
    if(imgs.length)return {ok:true,images:imgs,teacher:{text:'',pages:[]},student:{text:'',pages:[]},tbRange:tImg?tImg.range:null,sbRange:sImg?sImg.range:null,tbPages:tb.n,sbPages:sb?sb.n:0,tbScanned:true,imageMode:true};
   }
   if(!sbUsable)return {ok:false,error:'كتاب المعلم مصوّر بلا نص قابل للقراءة، ولم يتوفر كتاب الطالب كنص.'};
   const p2='You help locate lesson pages in a Ministry of Education student book. Below is a page index (page number, then the first words on that page). Find the pages that teach the requested unit and lesson. Reply with JSON only: {"sb":{"start":N,"end":N}}. Use the page numbers shown (p-number), not printed numbers. Keep the range as small as possible, at most '+MAX_PAGES+' pages, covering the whole lesson including its activities. If you cannot find the lesson, return {"sb":null}.\nGrade: '+ctx.grade+'\nSubject: '+ctx.subject+'\nUnit: '+ctx.unit+'\nLesson: '+ctx.lesson+'\n\n'+fmt('STUDENT BOOK',sbi);
   const l2=await ctx.locate(p2);
   if(!l2?.sb||!(parseInt(l2.sb.start,10)>0))return {ok:false,error:'لم أجد هذا الدرس في كتاب الطالب ('+sb.n+' صفحة).'};
   const sr2=range(l2.sb,sb.n);const S2=await slice(sb,sr2);
   if(S2.text.length<400)return {ok:false,error:'صفحات الدرس في كتاب الطالب فارغة أو غير قابلة للقراءة (نص قليل).'};
   const tImg2=ctx.ask?await tbImagesSafe(ctx,tb):null;
   return {ok:true,images:tImg2?tImg2.pages.map(x=>({...x,book:'TB'})):[],teacher:{text:tImg2?'[The teacher book is scanned; its lesson pages are attached as images.]':'[The teacher book for this grade is scanned images with no readable text; rely on the student book pages below.]',pages:[]},student:S2,tbRange:tImg2?tImg2.range:null,sbRange:sr2,tbPages:tb.n,sbPages:sb.n,tbScanned:true};
  }
  const loc=await ctx.locate(prompt);
  const tr=range(loc?.tb,tb.n);
  if(!tr)return {ok:false,error:'لم أجد هذا الدرس في كتاب المعلم ('+tb.n+' صفحة). تحقق من الوحدة والفصل أو الصق رابط الكتاب الصحيح.'};
  const sr=sb?range(loc?.sb,sb.n):null;
  const T=await slice(tb,tr);
  const S=sr?await slice(sb,sr):{text:'',pages:[]};
  if(T.text.length<800){
   // lesson pages of the teacher book have no text: send those exact pages as images
   if(tb.doc){try{const list=[];for(let i=tr[0];i<=Math.min(tr[1],tr[0]+5);i++)list.push(i);const pg=await renderPages(tb,list,1.1);
    return {ok:true,images:pg.map(x=>({...x,book:'TB'})),teacher:{text:'[The teacher book lesson pages are scanned; they are attached as images.]',pages:list},student:S,tbRange:tr,sbRange:sr,tbPages:tb.n,sbPages:sb?sb.n:0,tbScanned:true}}catch(_){}}
   return {ok:false,error:'صفحات الدرس في كتاب المعلم فارغة أو غير قابلة للقراءة (نص قليل).'};
  }
  return {ok:true,teacher:T,student:S,tbRange:tr,sbRange:sr,tbPages:tb.n,sbPages:sb?sb.n:0};
 }

 // ---- 149: shared entry point for activities, attachments, SCORM and smart-panel ----
 const ENG={'3':['cls3_3A_CB','cls3_3B_CB','cls3_TB_3A','cls3_TB_3B'],'4':['cls4_4A_CB','cls4_4B_CB','cls4_TB_4A','cls4_TB_4B'],'5':['cls5_cb_5A','cls5_CB_5B','cls5_TB_5A','cls5_TB_5B'],'6':['cls6_cb_6A','cls2B_CB','cls6_TB_6A','cls6_TB_6B'],'7':['cls7_cb_7A','cls7_7B_CB','cls7_TB_7A','cls7_TB_7B'],'8':['cls8_cb_8A','cls8_8B_CB','cls8_TB_8A','cls8_TB_8B'],'9':['Gold Experience Oman_G9A_SB_Digital_Final','cls9_cb_9B','Gold_Gxperience_Oman_StudentBook_TB_9A','cls9_TB_9B'],'10':['cls10_cb_10A','english_sb_g10p2_Classical','cls10_TB_10A','cls10_TeacherBook_10B'],'11':['english_courseb_g11p1_Classical','english_courseb_g11p2_Classical','cls11_TB_11A','cls11_TB_11B'],'12':['cls12_cb_12A','english_courseb_g12p2_Classical','cls12_TB_12A','cls12_TB_12B']};
 const SUBJ=[['islam|اسلام|إسلام|دين','التربية الإسلامية'],['arab|عربي|لغتي|لغة عربية','لغتي'],['math|رياض','الرياضيات'],['scien|علوم|physic|chem|biol|فيزياء|كيمياء|احياء|أحياء','العلوم'],['social|اجتماع|إجتماع|دراسات','الدراسات']];
 const e=encodeURIComponent;
 const sem=()=>{const d=new Date();const iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return iso>='2027-01-31'&&iso<'2027-07-14'?2:1};
 const decReg=async u=>{const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error('registry '+r.status);const b=new Uint8Array(await r.arrayBuffer());return (b[0]===0xFF&&b[1]===0xFE)?new TextDecoder('utf-16le').decode(b):new TextDecoder('utf-8').decode(b)};
 async function enabled(){try{const v=(await browser.storage.local.get('stnBookGrounding')).stnBookGrounding;return v!==false}catch(_){return true}}
 // ---- 150: data-driven resolver. Reads the MOE registries at runtime; new editions preferred, old editions used when nothing new exists. ----
 const regCache=new Map();
 async function registry(kind,g){
  const k=kind+g;if(regCache.has(k))return regCache.get(k);
  const t=await decReg('https://ict.moe.gov.om/'+(kind==='c'?'book':'TeacherBook')+'/XMLjs/class'+g+'.js');
  const out=[];
  for(const m of t.matchAll(/<sara id="([^"]*)">([\s\S]*?)<\/sara>/g)){
   for(const x of m[2].matchAll(/<arwa([^>]*)>([^<]*)</g)){
    const at=x[1],name=x[2].trim();if(!name)continue;
    out.push({sec:m[1].trim(),type:(at.match(/type="(\w+)"/)||[])[1]||'new',id:((at.match(/id="([^"]*)"/)||[])[1]||'').trim(),name});
   }
  }
  regCache.set(k,out);return out;
 }
 const SKEYS=[['it','تقنية|رقمي'],['islamic','اسلام|إسلام|ديني'],['arabic','لغتي|العربية|المفيد|المؤنس|أحب لغتي'],['math','رياض'],['science','علوم|فيزياء|كيمياء|احياء|أحياء|الأحياء|الاحياء'],['identity','الهوية'],['social','اجتماع|إجتماع|جغراف|حضارة|الحضارة|العالم من حولي|وطني|geograp'],['lifeskills','مهارات|مسارك']];
 const SQ=[['it','تقنية|معلومات|رقمي|information tech|\\bit\\b'],['islamic','اسلام|إسلام|دين|islam'],['arabic','عربي|لغتي|arabic|مفيد|مؤنس'],['math','رياض|math'],['science','علوم|فيزياء|كيمياء|احياء|أحياء|physic|chem|bio|scien'],['identity','هوية|مواطنة|identity|citizen'],['social','اجتماع|إجتماع|جغراف|حضارة|وطني|دراسات|social|geogr'],['lifeskills','مهارات|مسارك|life skill']];
 const BAD=/eBooks|Activity|Activ|Workbook|_AB|AB_|_WB|WB_|Act$|_Act|Nashat|Nshat|ExBook|Exercise|Hearing|Phonetic|Presentation|Photocop|Wordlist|Test|Worksheets|Flashcard|Poster|Story|Whiteboard|Experiments|SciAct|WB|karas|nshat|Skills_SB|Interactive|SciSkills|ScienceSkills|MathSkills|_Skills$|guide|parent/i;
 function semOf(name){
  const n=name.toLowerCase().replace(/cls\d+/,'cls').replace(/class ?\d+/,'class');
  for(const rx of [/(?<![a-z])f([12])(?![0-9])/,/(?<![a-z])s([12])(?![0-9])/,/(?<![a-z])p([12])(?![0-9])/,/_([12])$/]){const m=n.match(rx);if(m)return +m[1]}
  return 0;
 }
 const BR=[[/bio|احياء|أحياء/i,/bio/i],[/chem|كيمياء/i,/chem/i],[/phys|فيزياء/i,/phys/i],[/متقدم|بحتة|advance|pure/i,/advance/i],[/أساسية|اساسية|تطبيقية|basic|applied/i,/basic/i]];
 const rank=(a)=>a.sort((x,y)=>(x.type==='old')-(y.type==='old'));
 async function resolve(gradeRaw,subject,semester,extra){
  const g=String(gradeRaw||'').match(/\d+/)?.[0]||'';const i=semester===2?1:0;const subj=String(subject||'');
  if(!g)return null;
  if(/english|إنجليز|انجليز/i.test(subj)){
   const L=i?'B':'A';let sbE=null,tbE=null;
   try{
    const [cr,tr]=await Promise.all([registry('c',g),registry('t',g)]);
    const sbs=rank(cr.filter(x=>/class book/i.test(x.sec)&&new RegExp(L+'$').test(x.id)&&!BAD.test(x.name)&&!/digital/i.test(x.name)));
    const sb2=rank(cr.filter(x=>/class book/i.test(x.sec)&&new RegExp(L+'$').test(x.id)&&!BAD.test(x.name)));
    sbE=sbs[0]||sb2[0]||null;
    tbE=tr.find(x=>/TB|TeacherBook/i.test(x.name)&&new RegExp('(^|[_ 0-9])'+L+'$').test(x.name)&&!/Engage/i.test(x.name)&&!BAD.test(x.name))||null;
   }catch(_){}
   const r=ENG[g];
   const sbName=sbE?sbE.name:(r&&r[i]);
   const tbName=tbE?tbE.name:(r&&r[2+i]);
   if(!sbName&&!tbName)return null;
   if(!tbName)return null;
   const old=sbE?sbE.type==='old':!!(r&&!r[i]);
   return {mode:'text',old:!!old&&+g<10,tb:'https://ict.moe.gov.om/TeacherBook/PDF/'+g+'/'+e(tbName)+'/'+e(tbName)+'.pdf',sb:sbName?'https://ict.moe.gov.om/book/PDF/'+g+'/'+e(sbName)+'/index.html':null};
  }
  const key=SQ.find(([,q])=>new RegExp(q,'i').test(subj));
  if(!key)return null;
  let reg;try{reg=await registry('c',g)}catch(_){return null}
  const pick=kk=>reg.filter(x=>{const sk=SKEYS.find(([,q])=>new RegExp(q).test(x.sec));if(!sk||sk[0]!==kk)return false;
   if(kk==='lifeskills'){if(/كراسة|الموسيق|الفنون/.test(x.sec)||/Karas|Activity|Workbook|_WB|WB_|Nashat|nshat|Interactive|Test|guide/i.test(x.name))return false}
   else if(BAD.test(x.name))return false;
   const sm=semOf(x.name);return !sm||sm===semester});
  let ids=pick(key[0]);
  // renamed subjects: G1-4 life skills / social became Identity and Citizenship
  if(!ids.length&&+g<=4&&(key[0]==='lifeskills'||key[0]==='social'))ids=pick('identity');
  const hay=subj+' '+String(extra||'');
  for(const [q,idRe] of BR){if(q.test(hay)){const f=ids.filter(x=>idRe.test(x.name));if(f.length){ids=f;break}}}
  ids=rank(ids.slice());
  if(!ids.length)return null;
  return {mode:'images',textFirst:['islamic','arabic','social','identity'].includes(key[0]),candidates:ids.slice(0,3).map(x=>({name:x.name,old:x.type==='old'&&+g<10}))};
 }
 async function renderPages(src,list,scale){
  const out=[];
  // MV3: no document in a service worker. Use OffscreenCanvas there, keep the DOM path elsewhere.
  const toBase64=async cv=>{
   if(typeof cv.toDataURL==='function')return cv.toDataURL('image/jpeg',0.6).split(',')[1];
   const blob=await cv.convertToBlob({type:'image/jpeg',quality:0.6});
   const buf=new Uint8Array(await blob.arrayBuffer());
   let bin='';for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));
   return btoa(bin);
  };
  for(const n of list){
   const page=await src.doc.getPage(n);const vp=page.getViewport({scale:scale||1.1});
   const w=Math.ceil(vp.width),h=Math.ceil(vp.height);
   const cv=typeof document!=='undefined'?(()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c})():new OffscreenCanvas(w,h);
   await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
   out.push({page:n,data:await toBase64(cv)});cv.width=cv.height=0;
  }
  return out;
 }
 // ask(parts)->parsed JSON. Returns {skip:true,note} | {text:'...',info} | {images:[{page,data}],info}; throws on read failure (fail closed).
 async function moeContext(c){
  if(!await enabled())return {skip:true,note:'ربط الكتاب موقوف'};
  const semester=c.semester||sem();
  const r=await resolve(c.grade,c.subject,semester,[c.unit,c.lesson].join(' ')).catch(()=>null);
  if(!r)return {skip:true,note:semester===2||!/english|إنجليز|انجليز/i.test(String(c.subject))?'كتاب هذا الفصل أو المادة غير متوفر بعد، تم العمل بدون كتاب':'كتاب هذا الفصل غير متوفر بعد، تم العمل بدون كتاب'};
  if(r.mode==='text'){
   const b=await build({tbUrl:r.tb,sbUrl:r.sb,grade:c.grade,subject:c.subject,unit:c.unit,lesson:c.lesson,locate:async p=>c.ask([{text:p}]),ask:c.ask});
   if(!b.ok)throw Error(b.error);
   return {text:'\nSOURCE PAGES FROM THE OFFICIAL MINISTRY OF EDUCATION BOOKS (the only book content to rely on; each page starts with [PAGE n]):\n=== TEACHER\'S BOOK ===\n'+b.teacher.text+'\n=== STUDENT\'S BOOK ===\n'+(b.student.text||(b.images&&b.images.length?'[scanned: see attached page images]':'[not available]'))+'\n',images:(b.images||[]).length?b.images:null,info:(b.tbRange?'كتاب المعلم ص '+b.tbRange[0]+'-'+b.tbRange[1]:'كتاب المعلم مصوّر بلا نص، اعتُمد كتاب الطالب')+(b.sbRange?' / كتاب الطالب ص '+b.sbRange[0]+'-'+b.sbRange[1]:'')+(r.old?' - طبعة قديمة':'')};
  }
  // images mode (Arabic, math, science...): student book PDF only; try up to 3 candidate books
  const lib=global.pdfjsLib;try{lib.GlobalWorkerOptions.workerSrc=browser.runtime.getURL('pdf.worker.min.js')}catch(_){}
  let lastErr='';
  // 2.8.165: text-based books (Islamic, Arabic, social, identity) are read as extracted TEXT like English (cheaper, faster, exact wording).
  // Falls back to page images when the PDF text is missing or garbled (scanned or odd font encoding), and always for science/math/IT.
  if(r.textFirst){
   for(const cand of r.candidates){
    try{
     const name=cand.name,g=String(c.grade).match(/\d+/)?.[0]||'';
     const src=await openSource('https://ict.moe.gov.om/book/PDF/'+g+'/'+e(name)+'/files/downloads/'+e(name)+'.pdf');
     const il=await globalThis.NoorBookIndex?.locate(name,c.unit,c.lesson,MAX_PAGES).catch(()=>null);
     if(il&&il.readable){
      const S0=await slice(src,[il.start,il.end]);
      if(S0.text.length>=600)return {text:'\nSOURCE PAGES FROM THE OFFICIAL MINISTRY OF EDUCATION STUDENT BOOK (the only book content to rely on; each page starts with [PAGE n]):\n'+S0.text+'\n',info:'كتاب الطالب ('+name+') ص '+il.start+'-'+il.end+' (نص، فهرس)'};
     }
     const idx=await pageIndex(src);
     const all=idx.join(' '),letters=(all.match(/[A-Za-z\u0600-\u06FF]/g)||[]).length,arabic=(all.match(/[\u0600-\u06FF]/g)||[]).length;
     if(src.n<8||all.length/src.n<60||arabic<letters*0.5||(all.match(/[\uFFFD\uE000-\uF8FF]/g)||[]).length>all.length*0.02)throw Error('النص غير صالح');
     const q='You help locate lesson pages in a Ministry of Education student book. Below is a page index (page number, then the first words on that page). Find the pages that teach the requested unit and lesson. Reply with JSON only: {"sb":{"start":N,"end":N}}. Use the page numbers shown (p-number), not printed numbers. Keep the range as small as possible, at most '+MAX_PAGES+' pages, covering the whole lesson with its exercises. If you cannot find the lesson, return {"sb":null}.\nGrade: '+c.grade+'\nSubject: '+c.subject+'\nUnit: '+c.unit+'\nLesson: '+c.lesson+'\n\n'+fmt('STUDENT BOOK',idx);
     const loc=await c.ask([{text:q}]);
     const rg=range(loc?.sb,src.n);if(!rg)throw Error('لم أجد الدرس');
     const S=await slice(src,rg);
     if(S.text.length<600)throw Error('نص قليل');
     return {text:'\nSOURCE PAGES FROM THE OFFICIAL MINISTRY OF EDUCATION STUDENT BOOK (the only book content to rely on; each page starts with [PAGE n]):\n'+S.text+'\n',info:'كتاب الطالب ('+name+') ص '+rg[0]+'-'+rg[1]+' (نص)'+(cand.old?' - طبعة قديمة':'')};
    }catch(err){lastErr=String(err?.message||err)}
   }
  }
  for(const cand of r.candidates){
   const name=cand.name;
   // 2.8.180: locate the lesson through the text index first (PDF page numbers, no printed-number guessing); fall back to the contents-page method below.
   try{
    const g0=String(c.grade).match(/\d+/)?.[0]||'';
    const src0=await openSource('https://ict.moe.gov.om/book/PDF/'+g0+'/'+e(name)+'/files/downloads/'+e(name)+'.pdf');
    const il0=await globalThis.NoorBookIndex?.locate(name,c.unit,c.lesson,10).catch(()=>null);
    if(il0){
     const l0=[];for(let i=il0.start;i<=il0.end;i++)l0.push(i);
     const pg0=await renderPages(src0,l0,1.1);
     return {images:pg0,info:'كتاب الطالب ('+name+') ص '+il0.start+'-'+il0.end+' (صور، فهرس)'+(cand.old?' - طبعة قديمة':'')};
    }
    if(src0.doc){
     const idx0=await pageIndex(src0);const all0=idx0.join(' ');
     if(src0.n>=8&&all0.length/src0.n>=40&&(all0.match(/[A-Za-z\u0600-\u06FF]/g)||[]).length>all0.length*0.3&&(all0.match(/[\u0600-\u06FF]/g)||[]).length>=(all0.match(/[A-Za-z\u0600-\u06FF]/g)||[]).length*0.5&&(all0.match(/[\uFFFD\uE000-\uF8FF]/g)||[]).length<=all0.length*0.02){
      const q0='You help locate lesson pages in a Ministry of Education student book. Below is a page index (page number, then the first words on that page). Find the pages that teach the requested unit and lesson (the lesson label may combine section numbers or use a different digit style than the book). Reply with JSON only: {"sb":{"start":N,"end":N}}. Use the page numbers shown (p-number), not printed numbers. Keep the range as small as possible, at most 10 pages, covering the whole lesson. If you cannot find the lesson, return {"sb":null}.\nGrade: '+c.grade+'\nSubject: '+c.subject+'\nUnit: '+c.unit+'\nLesson: '+c.lesson+'\n\n'+fmt('STUDENT BOOK',idx0);
      const loc0=await c.ask([{text:q0}]);
      const rg0=range(loc0?.sb,src0.n);
      if(rg0&&loc0?.sb&&parseInt(loc0.sb.start,10)>0){const a0=rg0[0],b0=Math.min(rg0[1],a0+9),l0=[];for(let i=a0;i<=b0;i++)l0.push(i);
       const pg0=await renderPages(src0,l0,1.1);
       return {images:pg0,info:'كتاب الطالب ('+name+') ص '+a0+'-'+b0+' (صور)'+(cand.old?' - طبعة قديمة':'')};}
     }
    }
   }catch(err0){lastErr=String(err0?.message||err0)}
   try{
    const sbUrl='https://ict.moe.gov.om/book/PDF/'+(String(c.grade).match(/\d+/)?.[0]||'')+'/'+e(name)+'/files/downloads/'+e(name)+'.pdf';
    const doc=await lib.getDocument({url:sbUrl,disableAutoFetch:true,rangeChunkSize:262144}).promise;const src={doc,n:doc.numPages};
    const front=[];for(let i=1;i<=Math.min(16,doc.numPages);i++)front.push(i);
    const mid=Math.min(doc.numPages,Math.max(14,Math.floor(doc.numPages/3)));
    const [fi,mi]=await Promise.all([renderPages(src,front,0.7),renderPages(src,[mid],0.8)]);
    const parts=[{text:'These are the first pages (contents) of an Omani Ministry of Education student book, then one later page. Find the printed page range that covers the requested unit and lesson (whole lesson with its activities), and read the printed page number shown on the last image. The contents can run over several pages (up to 5), and long books have 3 axes (المحور) each with its own units, so a unit number can repeat: decide by the lesson title (it may be only part of a longer title, e.g. a grammar lesson inside الأنشطة النحوية/الصرفية), and use the unit only to choose between equal titles. If this book does not contain that unit/lesson (for example it is a different subject branch or part), reply {"printedStart":0}. Reply JSON only: {"printedStart":N,"printedEnd":N,"laterPagePrinted":N}. Subject: '+c.subject+' Grade: '+c.grade+' Unit: '+c.unit+' Lesson: '+c.lesson+'. The later page is PDF page '+mid+'.'},...fi.map(x=>({inlineData:{mimeType:'image/jpeg',data:x.data}})),...mi.map(x=>({inlineData:{mimeType:'image/jpeg',data:x.data}}))];
    const loc=await c.ask(parts);
    const ps=parseInt(loc?.printedStart,10),pe=parseInt(loc?.printedEnd,10),lp=parseInt(loc?.laterPagePrinted,10);
    if(!ps||!pe||!lp||pe<ps){lastErr='لم أجد الدرس في '+name;continue}
    const off=mid-lp;const a=Math.max(1,ps+off),b=Math.min(doc.numPages,Math.min(pe+off,a+9));
    const list=[];for(let i=a;i<=b;i++)list.push(i);
    const pages=await renderPages(src,list,1.1);
    return {images:pages,info:'كتاب الطالب ('+name+') ص '+ps+'-'+Math.min(pe,ps+9)+' (صور)'+(cand.old?' - طبعة قديمة':'')};
   }catch(err){lastErr=String(err?.message||err)}
  }
  throw Error(lastErr||'لم أتمكن من تحديد صفحات الدرس في كتاب الطالب.');
 }

 // ---- 2.8.217: fallback to oman-school.com ONLY for a book the ministry site does not have (or lists without a readable file). ----
 const OSU='https://oman-school.com/wp-content/uploads/';
 const OSKEY={it:/تقنية/,islamic:/إسلام|اسلام/,arabic:/عربية|لغتي|عربي/,math:/رياض/,science:/علوم|فيزياء|كيمياء|أحياء|احياء/,social:/اجتماع/,identity:/هوية|الهوية/,english:/إنجليز/};
 function osFind(c,semester){
  const idx=global.STN_OMAN_INDEX;if(!Array.isArray(idx))return null;
  const g=+(String(c.grade||'').match(/\d+/)||[0])[0];if(!g)return null;
  const subj=String(c.subject||'');let k=/english|إنجليز|انجليز/i.test(subj)?'english':(SQ.find(([,q])=>new RegExp(q,'i').test(subj))||[])[0];
  if(!k||!OSKEY[k])return null;
  let rows=idx.filter(r=>r[0]===g&&(r[1]===semester||r[1]===0)&&OSKEY[k].test(r[2]+' '+r[3]));
  if(k==='english')rows=rows.filter(r=>/class ?book|كتاب الطالب/i.test(r[3]));
  const hay=subj+' '+String(c.unit||'')+' '+String(c.lesson||'');
  for(const [q,idRe] of [[/bio|احياء|أحياء/i,/أحياء|احياء|bio/i],[/chem|كيمياء/i,/كيمياء|chem/i],[/phys|فيزياء/i,/فيزياء|phys/i]]){if(q.test(hay)){const f=rows.filter(r=>idRe.test(r[3]));if(f.length){rows=f;break}}}
  return rows[0]?{k,path:rows[0][4],title:rows[0][3]}:null;
 }
 // oman-school sends no Accept-Ranges header, so pdf.js would download the whole file (up to 115 MB). Read it with our own Range requests.
 async function openOmanPdf(path){
  const url=OSU+encodeURI(path);const lib=global.pdfjsLib;if(!lib)throw Error('قارئ PDF غير محمّل');
  try{lib.GlobalWorkerOptions.workerSrc=browser.runtime.getURL('pdf.worker.min.js')}catch(_){}
  const f=await fetch(url,{headers:{Range:'bytes=0-65535'},cache:'no-store'});
  if(f.status!==206)throw Error('oman-school '+f.status);
  const total=+String(f.headers.get('content-range')||'').split('/')[1];if(!total)throw Error('oman-school size');
  const tr=new lib.PDFDataRangeTransport(total,new Uint8Array(await f.arrayBuffer()));
  tr.requestDataRange=(b,e)=>{fetch(url,{headers:{Range:'bytes='+b+'-'+(e-1)},cache:'no-store'}).then(r=>{if(r.status!==206)throw Error('range '+r.status);return r.arrayBuffer()}).then(buf=>tr.onDataRange(b,new Uint8Array(buf))).catch(()=>{try{tr.onDataRange(b,new Uint8Array(0))}catch(_){}})};
  const doc=await lib.getDocument({range:tr,length:total,disableAutoFetch:true,disableStream:true}).promise;
  return {kind:'pdf',url,n:doc.numPages,doc,async text(i){const p=await doc.getPage(i);const t=await p.getTextContent();return clean(t.items.map(x=>x.str+(x.hasEOL?' ':'')).join(' '))}};
 }
 async function omanFallback(c){
  const semester=c.semester||sem();const hit=osFind(c,semester);if(!hit||!c.ask)return null;
  const src=await openOmanPdf(hit.path);
  const idx=await pageIndex(src);const all=idx.join(' ');
  if(src.n<8||all.length/src.n<40)throw Error('oman-school: النص غير صالح');
  const q='You help locate lesson pages in a student book. Below is a page index (page number, then the first words on that page). Find the pages that teach the requested unit and lesson (the lesson label may combine section numbers or use a different digit style than the book). Reply with JSON only: {"sb":{"start":N,"end":N}}. Use the page numbers shown (p-number), not printed numbers. Keep the range as small as possible, at most 10 pages, covering the whole lesson. If you cannot find the lesson, return {"sb":null}.\nGrade: '+c.grade+'\nSubject: '+c.subject+'\nUnit: '+c.unit+'\nLesson: '+c.lesson+'\n\n'+fmt('STUDENT BOOK',idx);
  const loc=await c.ask([{text:q}]);const rg=range(loc?.sb,src.n);if(!rg||!(parseInt(loc.sb.start,10)>0))throw Error('oman-school: لم أجد الدرس');
  const note=' (نسخة بديلة من oman-school.com لأن الكتاب غير متوفر في موقع الوزارة)';
  if(hit.k==='english'){
   const S=await slice(src,rg);if(S.text.length<400)throw Error('oman-school: نص قليل');
   return {text:'\nSOURCE PAGES FROM THE STUDENT BOOK (the only book content to rely on; each page starts with [PAGE n]):\n'+S.text+'\n',info:'كتاب الطالب ص '+rg[0]+'-'+rg[1]+' (نص)'+note};
  }
  const a=rg[0],b=Math.min(rg[1],a+9),l=[];for(let i=a;i<=b;i++)l.push(i);
  const pg=await renderPages(src,l,1.1);
  return {images:pg,info:'كتاب الطالب ص '+a+'-'+b+' (صور)'+note};
 }
 async function contextFor(c){
  moeMissing=false;let res;
  try{res=await moeContext(c)}catch(err){
   if(moeMissing){const f=await omanFallback(c).catch(()=>null);if(f)return f}
   throw err;
  }
  if(res&&res.skip&&/غير متوفر/.test(String(res.note||''))){const f=await omanFallback(c).catch(()=>null);if(f)return f}
  return res;
 }
 function friendlyBook(n){n=String(n||'');const g=(n.match(/_g(\d+)/i)||[])[1],pt=(n.match(/p(\d)(?![0-9])/i)||[])[1];const nm=/lugati_jamila/i.test(n)?'لغتي الجميلة':/mufid/i.test(n)?'المفيد':/islam|tarbiya/i.test(n)?'التربية الإسلامية':/social|ijtima/i.test(n)?'الدراسات الاجتماعية':/scien|ulum/i.test(n)?'العلوم':/math/i.test(n)?'الرياضيات':n;return nm+(g?'، الصف '+g:'')+(pt?'، الجزء '+pt:'')}
 async function grounded(key,c){
  const ask=async parts=>{const g=await global.NoorGeminiModels.generate(key,{contents:[{parts}],generationConfig:{responseMimeType:'application/json',temperature:0,maxOutputTokens:600}},{timeoutMs:90000});
   const raw=(g.data?.candidates?.[0]?.content?.parts||[]).map(x=>String(x.text||'')).join('');try{return JSON.parse(raw)}catch(_){const a=raw.indexOf('{'),b=raw.lastIndexOf('}');try{return JSON.parse(raw.slice(a,b+1))}catch(_e){return null}}};
  try{
   const r=await contextFor({...c,ask});
   if(r.skip)return {used:false,note:r.note,text:'',parts:[]};
   if(r.text)return {used:true,info:r.info,text:r.text+(r.images?'\nSCANNED PAGES ARE ATTACHED AS IMAGES (labelled TEACHER or STUDENT book page). Read the printed text on them.\n':''),parts:(r.images||[]).flatMap(x=>[{text:(x.book==='TB'?"[Image: TEACHER'S BOOK page ":"[Image: STUDENT'S BOOK page ")+x.page+']'},{inlineData:{mimeType:'image/jpeg',data:x.data}}])};
   return {used:true,info:r.info,text:'\nPAGE IMAGES FROM THE OFFICIAL STUDENT BOOK FOLLOW (pages '+r.images.map(x=>x.page).join(', ')+'). Base the content on what is printed on these pages and do not invent content that is not there.\n',parts:r.images.map(x=>({inlineData:{mimeType:'image/jpeg',data:x.data}}))};
  }catch(e){return {used:false,failed:true,note:'تنبيه: تعذّرت قراءة الكتاب الرسمي لهذا الدرس ('+String(e?.message||e).replace(/[A-Za-z]+(?:_[A-Za-z0-9]+)+/g,friendlyBook).slice(0,120)+')، تم العمل بدون كتاب. راجع المحتوى قبل اعتماده.',text:'',parts:[]}}
 }
 global.NoorBookCtx=Object.freeze({contextFor,enabled,resolve,grounded});
 global.NoorBookReader=Object.freeze({build});
})(globalThis);
