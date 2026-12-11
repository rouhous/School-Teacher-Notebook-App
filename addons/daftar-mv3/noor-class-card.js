/* Open only the selected teacher course card and its requested feature page. */
(function(root){'use strict';
 const normalize=text=>String(text||'').normalize('NFKC').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[\u064b-\u065f\u0640]/g,'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776))
  .replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim();
 const visible=el=>el?.getClientRects?.().length&&!el.disabled&&el.getAttribute('aria-disabled')!=='true'&&getComputedStyle(el).visibility!=='hidden';
 const label=el=>normalize(el.getAttribute('aria-label')||el.textContent||el.value);
 const controls='a,button,[role="button"],[role="tab"],[onclick],[data-slide-to],[data-bs-slide-to],[data-page],[data-slide],input[type="button"],input[type="submit"]';
 function action(scope,match){
  if(!scope)return null;
  const items=[...scope.querySelectorAll(controls)].filter(el=>visible(el)&&!el.closest('#stnNoorHub')&&match.test(label(el)));
  const unique=items.filter(el=>!items.some(parent=>parent!==el&&parent.contains(el)));
  return unique.length===1?unique[0]:null;
 }
 function safeClick(element){
  const anchor=element?.closest?.('a');
  if(!element)return false;
  if(anchor?.href&&/^(?:https?:|\/)/i.test(anchor.getAttribute('href')||'')){
   const url=new URL(anchor.href,location.href);
   if(url.origin!==location.origin||!/^\/(?:teacher|digitalrepository|digital-repository)(?:\/|$)/i.test(url.pathname))return false;
   if(anchor.target==='_blank')anchor.target='_self';
  }else if(anchor&&/^javascript:/i.test(anchor.getAttribute('href')||'')&&
   !/^javascript:\s*(?:void\s*\(0\)|;?)\s*;?$/i.test(anchor.getAttribute('href')))return false;
  element.click();return true;
 }
 const popovers=()=>[...document.querySelectorAll('.popover,.dropdown-menu,[role="menu"],[role="dialog"],[class*="course-actions"],[class*="material-actions"]')]
  .filter(el=>visible(el)&&!el.closest('#stnNoorHub'));
 let opened=null;
 function openControl(card){
  if(!card)return null;
  const candidates=[...card.querySelectorAll('[data-toggle="popover"],[data-bs-toggle="popover"],[data-toggle="dropdown"],[data-bs-toggle="dropdown"],[aria-haspopup="true"],[aria-expanded],button[type="button"]')].filter(visible);
  const preferred=candidates.filter(el=>el.matches('[data-toggle="popover"],[data-bs-toggle="popover"],[data-toggle="dropdown"],[data-bs-toggle="dropdown"],[aria-haspopup="true"],[aria-expanded]'));
  const pool=preferred.length?preferred:candidates;
  const unique=pool.filter(el=>!pool.some(parent=>parent!==el&&parent.contains(el)));
  if(unique.length===1)return unique[0];
  if(unique.length>1)return null;
  return card.matches('a[href],button,[role="button"]')?card:null;
 }
 function linkedOpenMenu(card){
  if(!card)return null;
  const triggers=[...card.querySelectorAll('[aria-expanded="true"],[aria-controls],[aria-describedby],[data-target],[data-bs-target]')].filter(visible);
  for(const trigger of triggers){
   const ids=[trigger.getAttribute('aria-controls'),trigger.getAttribute('aria-describedby'),trigger.getAttribute('data-target'),trigger.getAttribute('data-bs-target'),trigger.getAttribute('href')]
    .filter(Boolean).flatMap(v=>v.split(/\s+/)).map(v=>v.replace(/^#/,'')).filter(v=>/^[A-Za-z][\w:.-]*$/.test(v));
   for(const id of ids){const target=document.getElementById(id);if(target&&visible(target)&&!target.closest('#stnNoorHub'))return target;}
   if(trigger.getAttribute('aria-expanded')==='true'){
    const related=[...document.querySelectorAll('.popover,.dropdown-menu,[role="menu"],[role="dialog"],[class*="course-actions"],[class*="material-actions"]')].filter(el=>visible(el)&&!el.closest('#stnNoorHub'));
    if(related.length===1)return related[0];
   }
  }
  return null;
 }
 function courseCard(course){
  const catalog=root.NoorCourseCatalog;
  const cards=catalog?.cards?.()||[];
  const matchLabel=c=>normalize(c.label)===normalize(course.label);
  const exact=cards.filter(matchLabel);
  if(exact.length===1)return exact[0];
  if(exact.length>1)return null;
  const byCid=/^\d+$/.test(String(course.cid||''))
   ?cards.filter(c=>String(catalog?.get?.(c.label)?.cidNumeric||'')===String(course.cid)):[];
  if(byCid.length===1)return byCid[0];
  if(byCid.length>1)return null;
  const grade=Number(course.grade);
  const subject=catalog?.subjectOf?.(course.label);
  const byClass=Number.isInteger(grade)&&grade>=1&&grade<=12&&subject
   ?cards.filter(c=>catalog.gradeOf(c.label)===grade&&catalog.subjectOf(c.label)===subject):[];
  if(byClass.length===1)return byClass[0];
  if(byClass.length>1)return null;
  // Looser fallbacks. Each accepts only a single unambiguous card, never a guess.
  const want=normalize(course.label);
  const contains=want?cards.filter(c=>{const l=normalize(c.label);return l&&(l.includes(want)||want.includes(l));}):[];
  if(contains.length===1)return contains[0];
  if(Number.isInteger(grade)&&grade>=1&&grade<=12){
   const byGrade=cards.filter(c=>catalog?.gradeOf?.(c.label)===grade);
   if(byGrade.length===1){
    const cardSubject=catalog?.subjectOf?.(byGrade[0].label);
    if(!subject||!cardSubject||cardSubject===subject)return byGrade[0];
   }
  }
  return null;
 }
 function nextRaw(course,page,match,createForScope){
  const matched=courseCard(course);
  if(!matched)return null;
  const card=matched.element;
  const directCreate=createForScope?.(card);
  if(directCreate)return {element:directCreate,step:'create'};
  const direct=action(card,match);
  if(direct)return {element:direct,step:'feature'};
  // Course card must be explicitly opened before inspecting its page-3 pager.
  if(opened?.card!==card){
   const previous=new Map(popovers().map(el=>[el,normalize(el.textContent)]));
   const alreadyOpen=linkedOpenMenu(card);
   opened={card,previous,retry:0,menu:alreadyOpen||null};
   if(!alreadyOpen){
    const opener=openControl(card);
    if(opener)return {element:opener,step:'open'};
   }
  }
  let scopes=[card];
  if(opened?.card===card){
   const linked=opened.menu&&visible(opened.menu)?opened.menu:linkedOpenMenu(card);
   const fresh=popovers().filter(el=>!opened.previous.has(el)||opened.previous.get(el)!==normalize(el.textContent));
   const menu=linked||(fresh.length===1?fresh[0]:null);
   if(menu){opened.menu=menu;scopes=[menu,card];}
  }
  if(opened?.card===card){for(const pop of popovers()){if(!scopes.includes(pop))scopes.push(pop);}}
  for(const scope of scopes){
   const create=createForScope?.(scope);
   if(create)return {element:create,step:'create'};
   const feature=action(scope,match);
   if(feature)return {element:feature,step:'feature'};
   const indicators=[...scope.querySelectorAll('[data-slide-to],[data-bs-slide-to],[data-page]')].filter(visible);
   const indicated=indicators.filter(el=>el.getAttribute('data-page')===String(page)||
    (el.getAttribute('data-bs-slide-to')||el.getAttribute('data-slide-to'))===String(page-1));
   const pager=(indicated.length===1?indicated[0]:null)||action(scope,new RegExp('^(?:'+page+'|(?:ال)?صفحه '+page+'|(?:Go to |Slide |Activate )?Page '+page+'|Slide '+page+')$','i'));
   const arrow=[...scope.querySelectorAll('[data-slide="next"],[data-bs-slide="next"],.carousel-control-next')].filter(visible);
   const carousel=action(scope,/^(?:التالي|next|›|»|❯|→)$/i)||(arrow.length===1?arrow[0]:null);
   const current=pager&&(pager.getAttribute('aria-current')==='page'||pager.classList.contains('active')||pager.parentElement?.classList.contains('active'));
   if(pager&&!current)return {element:pager,step:'page'};
   if(carousel&&!current)return {element:carousel,step:'next'};
  }
  // The control used by preparation/activity may do nothing on some Noor
  // layouts. Retry the same selected tile itself once before pausing.
  if(opened?.card===card&&opened.retry===0&&openControl(card)!==card){
   opened.retry=1;
   return {element:card,step:'open'};
  }
  return null;
 }
 // Phone layouts keep tiles in a carousel and long scrolling pages. Scroll the target
 // into view before the caller clicks it, so visibility and tap position are real.
 function next(course,page,match,createForScope){
  const r=nextRaw(course,page,match,createForScope);
  try{r?.element?.scrollIntoView?.({block:'center',inline:'center'});}catch(_){}
  return r;
 }
 function activityCourseOpener(course){
  const matched=courseCard(course);
  return matched?openControl(matched.element):null;
 }
 root.NoorClassCard=Object.freeze({action,next,openControl,activityCourseOpener,safeClick,visible,normalize,isHome:()=>/^\/teacher\/?$/i.test(location.pathname)});
})(globalThis);
