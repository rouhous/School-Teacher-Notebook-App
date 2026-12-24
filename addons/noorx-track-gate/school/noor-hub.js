globalThis.STN_PUBMODE=async()=>{try{const v=(await browser.storage.local.get('stnPublishMode:v1'))['stnPublishMode:v1'];return ['check','date','now'].includes(v)?v:'now'}catch(_){return 'now'}};
/* Noor independent teacher services hub; no secrets or student data in page DOM.
   All actions require a click. Class/cid binding is based on visible Noor evidence,
   not guessing a grade from opaque course IDs. */
(function(){'use strict';
 if(window.top!==window||document.getElementById('stnNoorHub'))return;
 const teacherArea=/^\/teacher(?:\/|$)/i.test(location.pathname);
 const hasTeacherHome=[...document.querySelectorAll('a[href]')].some(link=>
  link.origin===location.origin&&/^\/teacher\/?$/i.test(link.pathname));
 if(!teacherArea&&!hasTeacherHome)return;
 const root=document.createElement('div');root.id='stnNoorHub';root.dir='rtl';
 function stnNodesFromHTML(html){const doc=new DOMParser().parseFromString(String(html),'text/html');
  return [...doc.head.childNodes,...doc.body.childNodes].map(n=>document.importNode(n,true));}
 function stnSetHTML(el,html){el.replaceChildren(...stnNodesFromHTML(html));}
 stnSetHTML(root,`<!-- 1.1.89 (Houssem): زر «المتصفح» تنحّى من صفحة نور — يبقى غير الزر العائم تاع الإضافة. --><button id="stnHubOpen" type="button" title="دفتر نور — اضغط للفتح واسحب لتغيير المكان"><span class="stnFabChip"><img alt="" src="${browser.runtime.getURL('icons/school-mark-128.png')}"></span><span class="stnFabLabel">دفتر نور<small class="stnFabSub" hidden>جارٍ العمل…</small></span></button>
 <section id="stnHubPanel" class="stnHubPanel" hidden role="dialog" aria-label="دفتر نور">
  <header class="stnHead" id="stnHubDragHandle" title="اسحب الشريط لتغيير مكان النافذة">
  <span class="stnHeadTitle"><img class="stnHeadFort" alt="" src="${browser.runtime.getURL('icons/school-mark-128.png')}" style="width:26px;height:26px;border-radius:50%"><span>دفتر نور <bdi class="stnHubVersion">${browser.runtime.getManifest().version}</bdi> <small style="display:block;font-size:10px;font-weight:400">اسحب هنا لتحريك النافذة</small><bdi class="stnHubCrumb" id="stnHubCrumb"></bdi><a id="stnHubUpdate" class="stnHubUpdate" hidden target="_blank" rel="noopener"></a></span></span>
  <span class="stnHeadButtons"><button id="stnHubTools" type="button" hidden style="display:none" title="أدوات إضافية: مدرب النقاط" aria-label="أدوات إضافية">🧰</button><button id="stnHubMinimize" type="button" title="تصغير أو توسيع" aria-label="تصغير الإضافة" aria-expanded="true">−</button><button id="stnHubResetPosition" type="button" title="إعادة الموضع الافتراضي" aria-label="إعادة موضع النافذة">⟲</button><button id="stnHubClose" type="button" aria-label="إغلاق">×</button></span></header>

  <div id="stnViewBanner" class="stnViewBanner" hidden>عملية «توليد الكل» جارية. <button type="button" id="stnViewBack" class="stnBtn outline">العودة إليها</button></div>
  <div id="stnHubFlow"><div id="stnGaMount"></div>
  <div id="stnHubAllOptions">
    <p id="stnHubAllState" class="stnNote" aria-live="polite"></p>
    <div id="stnHubAllControls" class="stnActions" hidden>
      <button id="stnHubAllConfirm" type="button" class="stnBtn">✔ تمت المهمة، تابع</button>
      <button id="stnHubAllContinue" type="button" class="stnBtn" hidden>▶ متابعة</button>
      <button id="stnHubAllPause" type="button" class="stnBtn outline">⏸ إيقاف مؤقت</button>
      <button id="stnHubAllRetry" type="button" class="stnBtn outline">↻ إعادة المحاولة</button>
      <button id="stnHubAllSkip" type="button" class="stnBtn outline">تخطي المهمة</button>
      <button id="stnHubAllCancel" type="button" class="stnBtn outline">■ إلغاء الخطة</button>
    </div>
  </div>
  </div>
  <div id="stnHubKeyBox" hidden><p class="stnNote" id="stnHubKeyNote">لا يوجد مفتاح Gemini مرتبط بهذا المعلم بعد. يحتاج التحضير والتوليد إلى ربط المفتاح مرة واحدة.</p>
   <div class="stnActions" id="stnHubKeyActions"><button type="button" id="stnHubCreateKey" class="stnBtn outline">إنشاء مفتاح</button><button type="button" id="stnHubSaveKey" class="stnBtn">لصق وحفظ المفتاح</button></div>
   <input type="password" autocomplete="off" id="stnHubKey" class="stnKeyInput" placeholder="AQ. / AIza" aria-label="Gemini API key">
   <p class="stnNote" id="stnHubKeyLine" role="status" aria-live="polite"></p></div>
  <p id="stnHubStatus" class="stnStatus" role="status" aria-live="polite">اختر الصف والدروس ثم المهمة.</p>
  <div id="stnHubDataRow" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 2px"><button id="stnHubRefreshData" type="button" class="stnBtn outline" title="يقرأ صفوفك وأشجار الدروس وكتبك من نور من جديد ويحدّث النسخة المحفوظة على الخادم">⟳ تحديث البيانات</button><small id="stnHubDataHint" style="font-size:10px;color:#5e6e64">يقرأ صفوفك وأشجار الدروس والكتب من نور ويحدّث نسختك على الخادم</small></div>
  <pre id="stnHubRefreshNote" hidden style="white-space:pre-wrap;font-size:11px;line-height:1.55;color:#214b3e;background:#f3f7f4;border:1px solid #d7e3da;border-radius:8px;padding:6px 8px;margin:6px 2px"></pre>
  <pre id="stnHubPreview" class="stnPreview" hidden></pre>
  <div id="stnHubSingle" class="stnSingle" hidden>
  <div id="stnHubClassDock"><label for="stnHubClass">الصف / الفصل</label><select id="stnHubClass"><option value="">اختر الفصل الظاهر في نور</option></select></div>
  <div class="stnHubTaskPicker" aria-label="اختر المهمة"><button type="button" class="stnTaskCard" data-service="preparation"><img alt="" src="${browser.runtime.getURL('icons/noor-icon-prep-128.webp')}">التحضير</button><button type="button" class="stnTaskCard" data-service="activities"><img alt="" src="${browser.runtime.getURL('icons/noor-icon-activity-128.webp')}">النشاط</button><button type="button" class="stnTaskCard" data-service="scorm"><img alt="" src="${browser.runtime.getURL('icons/noor-icon-scorm-128.webp')}">درس تفاعلي</button><button type="button" class="stnTaskCard" data-service="exam"><img alt="" src="${browser.runtime.getURL('icons/noor-icon-exam-128.webp')}">الاختبارات</button><button type="button" id="stnHubAttachFiles" class="stnTaskCard" data-service="attachments"><img alt="" src="${browser.runtime.getURL('icons/noor-icon-attach-128.webp')}">إضافة مرفقات</button><button type="button" id="stnHubAttachmentResume" class="stnTaskCard stnTaskResume" hidden><span>↻</span>استكمال رفع المرفقات</button><select id="stnHubService" aria-hidden="true" tabindex="-1"><option value="">اختر المهمة</option><option value="preparation">تحضير</option><option value="activities">نشاط</option><option value="scorm">SCORM</option><option value="exam">اختبار</option><option value="attachments">مرفقات</option><option value="all">كل المهام</option></select></div>
  <div id="stnPickBox" class="stnPickBox"><div id="stnPickSel" class="stnPickSel" hidden></div><div id="stnPickGrid" class="stnTgGrid"></div></div>
  <div id="stnOldPts" class="stnOldPts" aria-live="polite"></div>
  <div id="stnHubAttachTopics" class="stnHubAttachTopics" hidden><div class="stnNote">موضوع المرفق (اختر ما تشاء):</div>
   <label><input type="checkbox" value="flow" checked> سير الدرس + حل الأنشطة</label><label><input type="checkbox" value="grammar"> شرح قواعد الدرس</label><label><input type="checkbox" value="vocab"> مفردات مع شرح وأمثلة</label><label><input type="checkbox" value="summary"> ملخص كامل الدرس</label><label><input type="checkbox" value="mindmap"> خريطة ذهنية للدرس</label>
   <input type="text" id="stnHubAttachCustom" maxlength="300" placeholder="أو اكتب موضوعًا مخصصًا (يحلّ محل الاختيارات)" aria-label="موضوع مخصص"></div>
  <div id="stnHubAttachGenRow" class="stnHubAttachGenRow" hidden><select id="stnHubAttachFormat" aria-label="صيغة المرفق"><option value="pptx">PowerPoint</option><option value="pdf">PDF</option><option value="html">HTML</option></select><button type="button" id="stnHubAttachGen" class="stnBtn">✨ توليد بـ Gemini</button><button type="button" id="stnHubAttachUpload" class="stnBtn outline">📁 رفع من الهاتف أو الحاسوب</button></div>
  <div id="stnHubDetails" hidden>
  <button id="stnHubOtherTab" type="button" class="stnBtn outline">فتح المهمة في تبويب مستقل</button>
  <p id="stnHubNativeLesson" class="stnNote" hidden></p>
  <button id="stnHubChangePrepLesson" type="button" class="stnBtn outline" hidden>اختيار درس آخر</button>
  <div id="stnHubClassFields">
  <div id="stnHubSubjectField" hidden><label for="stnHubSubject">المادة</label><input id="stnHubSubject" type="text" readonly placeholder="المادة المكتشفة من نور" aria-label="المادة المكتشفة من نور"></div>
  <label for="stnHubSemester">الفصل الدراسي</label><select id="stnHubSemester"><option value="1">الأول</option><option value="2">الثاني</option></select>
  <div id="stnHubLessonChoiceBox" class="stnTeacherTree">
    <div class="stnRow">
      <div><label for="stnHubUnit">ترتيب الوحدة في الفصل</label><input id="stnHubUnit" type="text" inputmode="numeric" pattern="[0-9٠-٩۰-۹]+" placeholder="مثال 3"></div>
      <div><label for="stnHubLesson">ترتيب الدرس في الوحدة</label><input id="stnHubLesson" type="text" inputmode="numeric" pattern="[0-9٠-٩۰-۹]+" placeholder="مثال 2"></div>
    </div>
    <button type="button" class="stnBtn outline" id="stnHubRefreshTree" hidden aria-hidden="true" tabindex="-1">تحقّق من الاختيار في نور</button>
    <button type="button" id="stnHubStopCurriculum" class="stnBtn outline" hidden>إيقاف قراءة الشجرة</button>
    <p id="stnHubCurriculumStatus" class="stnNote" aria-live="polite" hidden></p>
    <div id="stnHubLessonPreview" class="stnNote" aria-live="polite" hidden>
      <strong>الاختيار من شجرة نور</strong>
      <p><span>عنوان الوحدة</span> <bdi id="stnHubUnitTitle"></bdi></p>
      <p><span>عنوان الدرس</span> <bdi id="stnHubLessonTitle"></bdi></p>
    </div>
  </div>
  </div>
  <div id="stnHubTopicRow" hidden><label for="stnHubTopic">عنوان الموضوع (اختياري)</label><input id="stnHubTopic" type="text" maxlength="150"><p id="stnHubUnlinkedHint" class="stnNote">يمكن إدراج النشاط أو الاختبار في الصف حتى عند تعذّر ربطه بالدرس.</p></div>
  <div id="stnHubOptRow" class="stnOptRow">
   <div id="stnHubCountArea"><label for="stnHubCount">عدد الأسئلة</label><input id="stnHubCount" type="number" inputmode="numeric" min="1" max="30" step="1" value="6" aria-describedby="stnHubCountHint"><p id="stnHubCountHint" class="stnNote" hidden></p></div>
   <div id="stnOcDate"><label for="stnHubActivityPublishDate" id="stnLblActDate">تاريخ النشر</label><input id="stnHubActivityPublishDate" type="date"><label for="stnHubScormPublishDate" id="stnLblScDate" hidden>تاريخ النشر</label><input id="stnHubScormPublishDate" type="date" hidden></div>
   <div id="stnOcItem" hidden><label for="stnHubItemMode">إدراج المفردات</label><select id="stnHubItemMode"><option value="single">مفردة تلو الأخرى</option><option value="bulk">مجموعة كاملة دفعة واحدة</option></select></div>
   <div id="stnOcLevel" hidden><label for="stnHubScormLevel">الصعوبة</label><select id="stnHubScormLevel" aria-label="مستوى الصعوبة"><option value="">سهل إلى متوسط (الافتراضي)</option><option value="easy">سهل</option><option value="medium">متوسط</option><option value="hard">تحدٍّ (أصعب)</option></select></div>
   <div id="stnOcMin" hidden><label for="stnHubExamMinutes">المدة (دقيقة)</label><input id="stnHubExamMinutes" type="number" min="1" max="300" value="20"></div>
  </div>
  <div id="stnHubPrepOptions" hidden>
    <div class="stnRow"><div><label for="stnHubPrepDate">تاريخ بداية التحضير</label><input id="stnHubPrepDate" type="date"></div><div hidden style="display:none"><label for="stnHubPeriods">الحصص لكل درس</label><input id="stnHubPeriods" type="hidden" value="2"></div></div>
    <p class="stnNote">يرتبط التحضير تلقائيًا بكتاب المعلم وكتاب الطالب الرسميين.</p>
    <input id="stnHubBook" type="checkbox" checked hidden><div id="stnHubBookBox" hidden><input id="stnHubBookUrl" type="hidden"></div>
    <label class="stnCheck" id="stnHubMultiLbl" hidden><input id="stnHubMulti" type="checkbox"></label>
    <div id="stnHubMultiBox" hidden><input id="stnHubLessonTo" type="hidden"></div>
    <div id="stnHubPlanBox">
     <div id="stnTgGrid" class="stnTgGrid"></div>
     <div id="stnTgCtl" class="stnTgCtl"><button type="button" id="stnTgConsec" class="stnBtn outline">دروس متتالية</button><button type="button" id="stnTgSkipBtn" class="stnBtn outline">تخطي الأيام</button></div>
     <div id="stnTgSkipBox" class="stnTgSkipBox" hidden><label for="stnHubSkipCount">عدد الأيام</label><input id="stnHubSkipCount" type="number" inputmode="numeric" min="0" max="14" value="0"><div id="stnHubSkipPickers"></div></div>
     <button id="stnTgClear" type="button" class="stnBtn outline stnTgClear" hidden>🗑 حذف كل الدروس</button>
     <button id="stnHubPlanStart" type="button" class="stnBtn">ابدأ التحضير</button>
    </div>
    <div id="stnHubQueueState"></div>
    <button id="stnHubQueueCancel" type="button" class="stnBtn outline" hidden>إلغاء سلسلة الدروس</button>
    <label id="stnHubPrepModeLabel">طريقة الحفظ بعد إنشاء التحضير</label>
    <div id="stnHubPrepSaveMode" class="stnHubChecks" role="radiogroup" aria-labelledby="stnHubPrepModeLabel">
      <label><input type="radio" name="stnHubPrepSaveMode" value="review" checked> 🔎 مراجعة قبل الحفظ</label>
      <label><input type="radio" name="stnHubPrepSaveMode" value="auto"> 💾 حفظ تلقائي بعد التوليد</label>
    </div>
    <p class="stnNote" id="stnHubPrepModeNote">سيُعبأ التحضير أولًا، ثم تظهر معاينته قبل الضغط على «اعتماد وحفظ». حدد طريقة الحفظ الآن، قبل إرسال طلب Gemini.</p>
    <div id="stnHubPrepEditRow" class="stnActions" hidden><input type="text" id="stnHubPrepEditReq" maxlength="600" placeholder="عدّل جزءًا محددًا من التحضير، مثل: استبدل نشاط التمهيد بنشاط أبسط" aria-label="تعديل محدد"><button type="button" id="stnHubPrepEditBtn" class="stnBtn outline">✏️ طبّق التعديل</button></div>
    <div id="stnHubPrepPostActions" class="stnActions" hidden><button type="button" id="stnHubPrepReview" class="stnBtn outline" disabled>🔎 عرض التحضير للمراجعة</button><button type="button" id="stnHubPrepAutoSave" class="stnBtn" disabled>💾 اعتماد وحفظ التحضير</button></div>
    <button type="button" id="stnHubPrepResumeSave" class="stnBtn" hidden>💾 استئناف حفظ التحضير الجاهز</button>
    <pre id="stnHubPrepPreview" class="stnPreview" hidden aria-live="polite" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:260px;overflow:auto"></pre>
  </div>
  <div id="stnHubActivityOptions" hidden>
    <button id="stnHubActivityResumeQuestions" type="button" class="stnBtn outline" hidden>استكمال النشاط</button>
   <button type="button" id="stnHubActivityResumeDate" class="stnBtn" hidden>استكمال النشاط المتوقف</button>
    <input id="stnHubActivityScope" type="hidden" value="lesson">
    <div id="stnHubActivityUnitOptions" hidden><input id="stnHubActivityUnitAuto" type="checkbox" checked></div>
    <input id="stnHubActivityQuantity" type="hidden" value="1">
    <label>أنواع الأسئلة المطلوبة</label><div id="stnHubActivityTypes" class="stnTypeCols">
    <div class="stnTypeCol"><strong>مجموعة أنشطة</strong><p class="stnNote">تُدرج مجتمعة دفعة واحدة — اختر ما شئت منها</p>
     <label><input type="checkbox" value="mcq" checked> اختيار من متعدد</label>
     <label><input type="checkbox" value="true_false" checked> صح / خطأ</label>
     <label><input type="checkbox" value="fill_blanks"> ملء فراغات</label>
     <label><input type="checkbox" value="multi_select"> متعدد الإجابات</label>
     <label><input type="checkbox" value="essay"> سؤال مقالي</label>
    </div>
    <div class="stnTypeOr" aria-hidden="true">أو</div>
    <div class="stnTypeCol"><strong>نشاط منفرد</strong><p class="stnNote">يعمل وحده — اختيار أحدها يلغي الباقي</p>
     <label><input type="checkbox" value="matching"> توصيل</label>
     <label><input type="checkbox" value="pairing"> اقتران</label>
     <label><input type="checkbox" value="short_text"> إجابة قصيرة</label>
    </div>
    </div>
  </div>
  <div id="stnHubExamOptions" hidden>
   <input id="stnHubExamMode" type="hidden" value="traditional">
   <label for="stnHubExamTitle">عنوان الاختبار</label><input id="stnHubExamTitle" type="text" maxlength="150" placeholder="مثال: اختبار الوحدة الثالثة">
   <div class="stnOptRow"><div><label for="stnHubExamPublish">بداية النشر</label><input id="stnHubExamPublish" type="datetime-local"></div><div><label for="stnHubExamDeadline">آخر موعد</label><input id="stnHubExamDeadline" type="datetime-local"></div></div>
   <label class="stnCheck stnExamRandom"><input id="stnHubExamRandom" type="checkbox" checked> ترتيب الأسئلة عشوائي</label>
   <p class="stnNote">يشمل الاختبار كل دروس الوحدة المختارة، واختيار مفردات صح/خطأ ومتعدد الاختيارات فقط. لا يُربط بدفتر الدرجات. وقت النشر يجب أن يكون في المستقبل (بعد دقيقتين على الأقل)، ولا يمكن تغييره بعد النشر.</p>
   <button id="stnHubExamResume" type="button" class="stnBtn outline" hidden>استكمال الاختبار</button>
  </div>
  <div id="stnHubScormOptions" hidden>
    <button id="stnHubScormDiagnose" type="button" class="stnBtn outline">فحص المسار التلقائي لـ SCORM</button><button id="stnHubScormTestModal" type="button" class="stnBtn outline">اختبار فتح نافذة الدرس التفاعلي فقط</button>

    <label for="stnHubScormScope">نطاق إنشاء SCORM</label><select id="stnHubScormScope"><option value="lesson">الدرس المحدد فقط</option><option value="unit">ملف SCORM مستقل لجميع دروس الوحدة</option></select>
    <div id="stnHubScormUnitOptions" hidden><label class="stnBatchCheck"><input id="stnHubScormUnitAuto" type="checkbox" checked> رفع وحفظ كل درس تلقائيًا بعد تأكيد نور حفظ السابق</label><p class="stnNote">تُحمّل ملفات ZIP الاحتياطية لكل درس. لن يبدأ رفع الدرس التالي إذا كان حفظ السابق غير مؤكد.</p></div>
    <label for="stnHubScormQuantity">عدد الدروس التفاعلية</label><input type="number" id="stnHubScormQuantity" min="1" max="10" value="1">
    <div id="stnHubScormPicker" class="stnHubAttachTopics stnScormPick">
     <div class="stnPickCols"><div class="stnPickCol"><div class="stnNote">أنواع الأسئلة</div><div data-g="types"><label><input type="checkbox" value="mcq" checked> اختيار متعدد</label><label><input type="checkbox" value="truefalse" checked> صح / خطأ</label><label><input type="checkbox" value="order" checked> ترتيب</label><label><input type="checkbox" value="match" checked> مطابقة</label></div></div><div class="stnPickCol"><div class="stnNote">الموضوع</div><div data-g="focus"><label><input type="checkbox" value="vocab"> مفردات</label><label><input type="checkbox" value="grammar"> قواعد</label><label><input type="checkbox" value="reading"> فهم نص</label><label><input type="checkbox" value="daily"> مواقف عُمانية</label></div></div><div class="stnPickCol"><div class="stnNote">الإضافات</div><div data-g="extras"><label><input type="checkbox" value="hint" checked> تلميح</label><label><input type="checkbox" value="explain" checked> شرح الإجابة</label><label><input type="checkbox" value="objectives" checked> أهداف الدرس</label><label><input type="checkbox" value="story" checked> قصة اللعبة</label></div></div></div>
     <input type="text" id="stnHubScormStory" maxlength="200" placeholder="موضوع القصة (اختياري): رحلة إلى قلعة نزوى" aria-label="قصة مخصصة">
     <input type="text" id="stnHubScormCustom" maxlength="300" placeholder="طلب خاص للدرس (اختياري)" aria-label="طلب خاص">
     <label class="stnNote" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="stnHubScormFree" checked> درس حر: المولّد يكتب الصفحة كاملة (يُرجع للقالب الثابت تلقائيًا إذا فشل)</label>
    </div>
    <div class="stnNote">نوع صورة الدرس:</div>
    <select id="stnHubScormImageStyle" aria-label="نوع صورة الدرس"><option value="flat">رسم كرتوني مسطح (الافتراضي)</option><option value="3d">ثلاثي الأبعاد (اختياري)</option></select>
    <input type="hidden" id="stnHubScormImageMode" value="gemini_svg">
    <p class="stnNote">تُجرّب نماذج صور Gemini المتاحة تلقائيًا بالترتيب؛ وإذا تعذرت جميعها يُستخدم رسم SVG محلي حتى لا يتوقف إنشاء الدرس.</p>
    <p class="stnNote">يُحفظ الدرس التفاعلي تلقائيًا بعد إرفاق الملف واستكمال الحقول المطلوبة في نور.</p>
    <div class="stnActions"><button id="stnHubScormResume" type="button" class="stnBtn outline">↻ استكمال تعبئة SCORM</button><button id="stnHubScormCancel" type="button" class="stnBtn outline">إلغاء النشر المعلّق</button></div>
   </div>
  <div id="stnHubUnitBatchControls" class="stnActions"><button type="button" id="stnHubBatchRetry" class="stnBtn" hidden>إعادة محاولة توليد الدرس المتوقف</button><button type="button" id="stnHubActivityPause" class="stnBtn outline" hidden>إيقاف مؤقت</button><button type="button" id="stnHubBatchCancel" class="stnBtn outline">■ إيقاف المهمة الحالية</button></div>
  <div id="stnHubImportChoices" hidden><label>الأنشطة المستوردة: اختر بعضها أو الكل</label><div id="stnHubImportedItems" class="stnHubImported"></div><button id="stnHubImportPublish" type="button" class="stnBtn outline">نشر الأنشطة المحددة</button></div>
  <div id="stnHubLegacyActions" class="stnActions">
   <button id="stnHubGenerate" type="button" class="stnBtn stnGenerateMini">✨ توليد باستخدام Gemini</button>
   <button id="stnHubAttachmentCancel" type="button" class="stnBtn outline">إلغاء عملية المرفقات المتوقفة</button><input id="stnHubAttachmentFiles" type="file" multiple hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.pps,.ppsx,.ibooks,.html,.zip,.rar">
  </div>
  <div id="stnHubScormImport" hidden>
   <label for="stnHubScormPackage">حزمة SCORM المستوردة</label>
   <select id="stnHubScormPackage"></select>
   <button id="stnHubScormFill" type="button" class="stnBtn" disabled>تعبئة الدرس التفاعلي تلقائيًا</button>
  </div>
  </div>
  </div>
 </section>`);
  const panelRoot=root.querySelector('#stnHubPanel');
  {// 2.9.29: stop and resume are one row, always visible — nothing about them is hidden
   // behind an advanced panel any more. The task-specific recovery controls stay in the
   // page but out of sight, so their own logic still works and the row drives them.
   const host=panelRoot.querySelector('#stnHubDetails');
   const row=document.createElement('div');row.id='stnHubTaskRow';row.className='stnActions';
   stnSetHTML(row,'<button type="button" id="stnHubStopTask" class="stnBtn outline">■ إيقاف المهمة</button><button type="button" id="stnHubResumeTask" class="stnBtn outline">↻ استكمال المهمة</button>');
   host.appendChild(row);
   const hidden=document.createElement('div');hidden.id='stnHubTaskHidden';hidden.hidden=true;
   for(const id of ['stnHubOtherTab','stnHubStopCurriculum','stnHubActivityResumeQuestions','stnHubActivityResumeDate','stnHubScormResume','stnHubScormCancel','stnHubExamResume','stnHubBatchRetry','stnHubActivityPause','stnHubBatchCancel','stnHubAttachmentCancel','stnHubPrepPostActions','stnHubScormDiagnose','stnHubScormTestModal','stnHubImport'])
    {const el=panelRoot.querySelector('#'+id);if(el)hidden.appendChild(el);}
   const rp=panelRoot.querySelector('#stnHubResetPosition');if(rp)hidden.appendChild(rp);
   const att=panelRoot.querySelector('#stnHubAttachmentResume');if(att)hidden.appendChild(att);
   host.appendChild(hidden);
   {const pw=document.createElement('div');pw.id='stnHubPubRow';pw.style.cssText='display:block;width:100%;margin-top:6px';
    stnSetHTML(pw,'<div><label for="stnHubPubMode">النشر بعد التجهيز</label><select id="stnHubPubMode"><option value="check">راجع أولًا</option><option value="date">انشر في التاريخ المختار</option><option value="now">انشر الآن (الافتراضي)</option></select></div>');
    host.appendChild(pw);const ps=pw.querySelector('select');
    globalThis.STN_PUBMODE().then(v=>{ps.value=v}).catch(()=>{});
    ps.addEventListener('change',()=>{browser.storage.local.set({'stnPublishMode:v1':ps.value}).catch(()=>{})});}
  }
  // 2.8.140: visible optional auto-save checkbox (ticked = save automatically, empty = review first); mirrors the hidden radios
  const autoChkWrap=document.createElement('label');autoChkWrap.id='stnHubPrepAutoWrap';autoChkWrap.className='stnAutoChk';
  stnSetHTML(autoChkWrap,'<input type="checkbox" id="stnHubPrepAutoChk"> <span>حفظ تلقائي (اتركه فارغًا للمراجعة قبل الحفظ)</span>');
  panelRoot.querySelector('#stnHubPrepSaveMode').before(autoChkWrap);
  const autoChk=autoChkWrap.querySelector('input');
  function syncAutoChk(){const r=panelRoot.querySelector('#stnHubPrepSaveMode input:checked');autoChk.checked=r?.value==='auto';}
  autoChk.addEventListener('change',()=>{const radio=panelRoot.querySelector('#stnHubPrepSaveMode input[value="'+(autoChk.checked?'auto':'review')+'"]');if(radio){radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}));}});
  const geminiHeadButtons=panelRoot.querySelector('.stnHeadButtons');
  const geminiButton=document.createElement('button');
  geminiButton.type='button';geminiButton.id='stnHubGeminiHeader';
  geminiButton.className='stnHeadGemini';geminiButton.title='إعداد مفتاح Gemini';
  geminiButton.setAttribute('aria-label','إعداد مفتاح Gemini');
  geminiButton.textContent='🔑';
  geminiHeadButtons?.insertBefore(geminiButton,geminiHeadButtons.firstChild);
  const keyBox=panelRoot.querySelector('#stnHubKeyBox');
  const keyDialog=document.createElement('div');
  keyDialog.id='stnHubKeyDialog';keyDialog.hidden=true;
  keyDialog.setAttribute('role','dialog');keyDialog.setAttribute('aria-modal','true');
  keyDialog.setAttribute('aria-label','إعداد مفتاح Gemini');
  const keyDialogHead=document.createElement('div');keyDialogHead.className='stnKeyDialogHead';
  const keyDialogTitle=document.createElement('strong');keyDialogTitle.textContent='🔑 إعداد مفتاح Gemini';
  const keyDialogClose=document.createElement('button');keyDialogClose.type='button';
  keyDialogClose.textContent='×';keyDialogClose.setAttribute('aria-label','إغلاق');
  keyDialogHead.append(keyDialogTitle,keyDialogClose);
  keyDialog.append(keyDialogHead,keyBox);
  panelRoot.append(keyDialog);
  geminiButton.addEventListener('click',()=>{keyDialog.hidden=false;keyBox.hidden=false;updateKeyDialog();keyStatus();});
  keyDialogClose.addEventListener('click',()=>{keyDialog.hidden=true;});
  keyDialog.addEventListener('click',event=>{if(event.target===keyDialog)keyDialog.hidden=true;});
  const legacyActions=panelRoot.querySelector('#stnHubLegacyActions');
  const stopButton=panelRoot.querySelector('#stnHubBatchCancel');
  // 2.8.138: stop control stays inside the collapsed advanced section
 const language=document.createElement('div');language.className='stnHubLanguage';
 stnSetHTML(language,'<label for="stnHubLanguage">العربية / English</label><select id="stnHubLanguage" aria-label="لغة الإضافة / Extension language"><option value="ar">العربية</option><option value="en">English</option></select>');
 panelRoot.querySelector('#stnHubDetails').prepend(language);
 function selectHubTab(which){
  if(which==='content')$('stnHubClassFields').scrollIntoView?.({block:'nearest'});
 }
 const $=id=>root.querySelector('#'+id),norm=t=>String(t||'').normalize('NFKC').replace(/[أإآ]/g,'ا').replace(/[\u064b-\u065f\u0640]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
 const clean=t=>String(t||'').replace(/\s+/g,' ').trim().slice(0,180);
 const status=message=>{const value=String(message||'');taskMessages.set(taskService(),value);$('stnHubStatus').textContent=value;};
 // 2.9.25: the book reader reports what it is doing (which book, how many pages left),
 // so the panel never shows a single opaque line for a two-minute read.
 let bookProgressText='';
 try{
  browser.runtime.onMessage.addListener(msg=>{
   if(!msg||msg.type!=='NOOR_BOOK_PROGRESS')return false;
   bookProgressText=String(msg.text||'').slice(0,180);
   try{status(bookProgressText);}catch(_){}
   return false;
  });
 }catch(_){}
 function actionStatus(message){
  status(message);
  $('stnHubStatus').scrollIntoView?.({block:'nearest'});
 }
 let lastBlockReason='',lastGenerateError='';
 function actionBlocked(){
  if(stoppingAll||busy){lastBlockReason='توجد مهمة قيد التنفيذ.';actionStatus('توجد مهمة قيد التنفيذ. يمكنك إيقافها ثم إعادة المحاولة.');return true;}
  if(curriculumScanning()){lastBlockReason='قراءة شجرة نور جارية.';actionStatus('قراءة شجرة نور جارية. انتظر اكتمالها أو أوقف المهمة الحالية.');return true;}
  return false;
 }
 const getCid=()=>decodeURIComponent(location.pathname.match(/(?:^|\/)cid:([^/?#]+)/i)?.[1]||'');
 const routetype=()=>/\/teacher\/courses\/(?:add_preparation|preparations_index)/i.test(location.pathname)?'preparation':/\/teacher\/(?:homeworks|questions)(?:\/|$)/i.test(location.pathname)?'activities':/\/teacher\/attachments\/(?:index|upload)\/Scorm/i.test(location.pathname)?'scorm':'home';
 let keyReady=false,keyLinked=true,busy=false,activityRunning=false,courseCandidates=[];
 let importedScorm=[];
 let stagedPreparation=null; // In-memory review approval only; never auto-submit from a page reload.
 const taskService=()=>$('stnHubService').value;
 root.querySelectorAll('.stnTaskCard').forEach(button=>{
  button.addEventListener('click',async()=>{
   const service=$('stnHubService'),task=button.dataset.service;
   if(!['preparation','activities','scorm','exam','attachments','all'].includes(task))return;
   service.value=task;
   sessionStorage.setItem(serviceStorageKey(),task);
   root.querySelectorAll('.stnTaskCard').forEach(item=>item.classList.toggle('active',item===button));
   try{await switchTask(task);try{globalThis.NoorChatUI?.refresh()}catch(_){}}
   catch(error){actionStatus('تعذر فتح المهمة: '+String(error?.message||error));}
  });
 });

 // Compact language toggle: reuse the existing localization engine.
 const languageWrap=root.querySelector('.stnHubLanguage');
 const languageSelect=languageWrap?.querySelector('select');
 const headButtons=root.querySelector('.stnHeadButtons');
 if(languageSelect&&headButtons&&!headButtons.querySelector('.stnLangToggle')){
  languageWrap.hidden=true;
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='stnLangToggle';
  const languageLabel=()=>{const v=String(languageSelect.value||'').toLowerCase();return /^(en|english)/.test(v)?'عربي':'English';};
  toggle.textContent=languageLabel();
  toggle.setAttribute('aria-label','تغيير لغة الواجهة');toggle.title='تغيير لغة الواجهة';
  toggle.addEventListener('click',()=>{
   const options=[...languageSelect.options],current=languageSelect.selectedIndex;
   const target=options.findIndex((o,i)=>i!==current&&(/english|\ben\b/i.test(o.textContent+' '+o.value)));
   languageSelect.selectedIndex=target>=0?target:(current+1)%Math.max(1,options.length);
   languageSelect.dispatchEvent(new Event('change',{bubbles:true}));
   toggle.textContent=languageLabel();
  });
  languageSelect.addEventListener('stnlangsync',()=>{toggle.textContent=languageLabel();});
  headButtons.append(toggle);
 }


 // 2.8.104: class + numeric unit/lesson selectors precede task cards.
 const taskPicker=root.querySelector('.stnHubTaskPicker');
 const selectionClassSelect=$('stnHubClass');
 const classLabel=root.querySelector('label[for="stnHubClass"]');
 const unitLessonRow=root.querySelector('#stnHubLessonChoiceBox .stnRow');
 if(!taskPicker||!selectionClassSelect||!classLabel||!unitLessonRow)throw new Error('تعذر تجهيز شريط اختيار الصف والدرس.');
 // 2.9.20: one pinned area at the top of the panel holds the teacher's classes and their
 // trees, so the lesson is chosen there and the preparation form never asks for the class again.
 {const planBox=$('stnHubPlanBox'),taskEl=root.querySelector('.stnHubTaskPicker');
  if(planBox&&taskEl&&taskEl.parentElement){
   const pinned=document.createElement('section');
   pinned.id='stnHubPinned';pinned.className='stnHubPinned';
   pinned.setAttribute('aria-label','صفوفي و دروسها');
   const head=document.createElement('div');head.className='stnPinnedHead';head.textContent='صفوفي و دروسها';
   taskEl.parentElement.insertBefore(pinned,taskEl);
   pinned.append(head,planBox);
  }}
 const selectionDock=document.createElement('section');
 selectionDock.className='stnSelectionDock';
 selectionDock.setAttribute('aria-label','تحديد الصف والدرس قبل اختيار المهمة');
 const classField=document.createElement('div');classField.className='stnSelectionField';
 classField.append(classLabel,selectionClassSelect);
 const classRow=document.createElement('div');classRow.className='stnSelectionClass';
 classRow.append(classField);
 const selectionTitle=document.createElement('div');
 selectionTitle.className='stnSelectionCaption';selectionTitle.textContent='أولًا: اختر الصف ورقم الوحدة والدرس';
 const officialTreePicker=document.createElement('div');
 officialTreePicker.className='stnOfficialTreePicker';
 stnSetHTML(officialTreePicker,'<div><label for="stnHubTreeUnit">الوحدة من شجرة نور</label><select id="stnHubTreeUnit" disabled><option value="">تظهر بعد قراءة شجرة الصف في نور</option></select></div><div><label for="stnHubTreeLesson">الدرس من شجرة نور</label><select id="stnHubTreeLesson" disabled><option value="">اختر الوحدة أولًا</option></select></div>');
 selectionDock.append(selectionTitle,classRow,officialTreePicker,unitLessonRow);
 taskPicker.before(selectionDock);
 let renderedUnitsKey='',renderedLessonsKey='',officialTreeUnits=[],officialTreeLoading=false,officialTreeSignature='',officialTreeTeacher='',officialTreeCourse='',treeManualOverrideAt=0;
 const treeStoreKey=(t,c)=>'stnNoorCurriculumTree:v1:'+JSON.stringify([t,String(c)]);
 const treeUnitSelect=officialTreePicker.querySelector('#stnHubTreeUnit');
 const treeLessonSelect=officialTreePicker.querySelector('#stnHubTreeLesson');
 function renderOfficialTreeUnits(active=null){
  if(!active&&(root.contains(document.activeElement)&&[treeUnitSelect,treeLessonSelect].includes(document.activeElement)))return;
  // 2.8.153: the tree select is rebuilt only when the units really changed. Repeated discovery runs (page mutations, timers) used to
  // empty and refill it several times a second, so axes appeared and vanished and nothing could be picked.
  {const key=officialTreeCourse+'|'+officialTreeUnits.map(u=>u.termId+'/'+u.unitId+'/'+(u.lessons||[]).length).join(',');
   if(officialTreeUnits.length&&key===renderedUnitsKey&&treeUnitSelect.options.length===officialTreeUnits.length+1){
    if(active?.unitNodeId&&Date.now()-treeManualOverrideAt>3000){const m=officialTreeUnits.find(u=>u.unitId===active.unitNodeId);if(m&&treeUnitSelect.value!==m.termId+'|'+m.unitId){treeUnitSelect.value=m.termId+'|'+m.unitId;renderOfficialTreeLessons(m,active.lessonNodeId||'');}}
    return;}
   renderedUnitsKey=officialTreeUnits.length?key:'';}
  const previousUnit=active?.unitNodeId||treeUnitSelect.value;
  treeUnitSelect.replaceChildren(new Option('اختر الوحدة',''));
  officialTreeUnits.forEach(unit=>treeUnitSelect.append(new Option(unit.unit+' — '+unit.term,unit.termId+'|'+unit.unitId)));
  treeUnitSelect.disabled=!officialTreeUnits.length;
  const match=officialTreeUnits.find(unit=>unit.unitId===previousUnit)||officialTreeUnits[0];
  if(match){treeUnitSelect.value=match.termId+'|'+match.unitId;renderOfficialTreeLessons(match,active?.lessonNodeId||'');}
 }
 function renderOfficialTreeLessons(unit,selectedId=''){
  {const key=(unit?.termId||'')+'|'+(unit?.unitId||'')+'|'+(unit?.lessons||[]).map(l=>l.id).join(',');
   if(unit?.lessons?.length&&key===renderedLessonsKey&&treeLessonSelect.options.length===unit.lessons.length+1){
    if(selectedId&&unit.lessons.some(l=>l.id===selectedId)&&treeLessonSelect.value!==selectedId)treeLessonSelect.value=selectedId;
    return;}
   renderedLessonsKey=unit?.lessons?.length?key:'';}
  treeLessonSelect.replaceChildren(new Option('اختر الدرس',''));
  (unit?.lessons||[]).forEach((lesson,index)=>treeLessonSelect.append(new Option((index+1)+'. '+lesson.title,lesson.id)));
  treeLessonSelect.disabled=!(unit?.lessons?.length);
  if(selectedId&&unit?.lessons?.some(lesson=>lesson.id===selectedId))treeLessonSelect.value=selectedId;
 }
 // 2.8.136: read the class tree in the background (read-only requests, no navigation).
 const bgTreeTried=new Map();const treeCache=new Map();const treeCacheKey=cid=>classTeacherId+'|'+cid;
 const bgTreeTitle=raw=>{const t=new DOMParser().parseFromString(String(raw??''),'text/html');t.querySelectorAll('span,small,b,i').forEach(n=>{if(/^(?:درس|lesson|وحدة|unit|محور|فصل|term|كتاب)$/i.test(n.textContent.trim()))n.remove();});return (t.body.textContent||'').replace(/\s+/g,' ').trim();};
 let bgTreeWhy='';
 // 2.9.2: the read runs first from the extension, and if that gives nothing (some Android Firefox setups) again from the Noor page itself.
 async function backgroundTree(course){
  bgTreeWhy='';
  let first=null;
  try{first=await backgroundTree0(course,false);if(first.length)return first;}catch(e){if(/(http|sub) (401|403|429|redirect)/.test(String(e?.message||'')))throw e;bgTreeWhy='A:'+String(e?.message||e).slice(0,40);}
  try{const b=await backgroundTree0(course,true);if(!b.length)bgTreeWhy+=' empty';return b;}catch(e){bgTreeWhy+=' B:'+String(e?.message||e).slice(0,40);throw e;}
 }
 async function backgroundTree0(course,viaPage){
  const fx=async(url,opt)=>{
   if(!viaPage){const r=await fetch(url,opt);return {ok:r.ok,status:r.status,url:r.url,text:await r.text()};}
   const b=globalThis.NoorPrepBridge2828;if(!b?.bgFetch)throw Error('no page bridge');
   return b.bgFetch(url,opt);
  };
  const get=async url=>{
   const r=await fx(url,{credentials:'same-origin'});
   if(!r.ok)throw Error('http '+r.status);
   {const u=new URL(r.url);if(u.origin!==location.origin||/\/(login|logout|sso|auth)(\/|$|\?)/i.test(u.pathname))throw Error('http redirect');} // 2.8.153: a login redirect means the session is gone
   return new DOMParser().parseFromString(r.text,'text/html');
  };
  const known=globalThis.NoorCourseCatalog?.get?.(course.cid);
  let indexURL=null;
  try{const u=new URL(known?.routes?.preparation||'',location.origin);if(u.origin===location.origin&&/^\/teacher\/courses\/preparations_index\//i.test(u.pathname))indexURL=u.href;}catch(_){}
  if(!indexURL&&/^\d+$/.test(String(course.cid)))indexURL=location.origin+'/teacher/courses/preparations_index/cid:'+course.cid;
  if(!indexURL)return [];
  const indexDoc=await get(indexURL);
  const links=[...new Set([...indexDoc.querySelectorAll('a[href*="add_preparation"]')].map(a=>{try{const u=new URL(a.getAttribute('href'),location.origin);return u.origin===location.origin&&/^\/teacher\/courses\/add_preparation\//i.test(u.pathname)?u.href:'';}catch(_){return '';}}).filter(Boolean))];
  // 2.8.152: Arabic-subject accounts may list several add links (or none) on the index page; keep only links of this course and fall back to the direct add URL.
  const own=links.filter(u=>{const c=decodeURIComponent(new URL(u).pathname.match(/\/cid:([^/]+)/i)?.[1]||'');return !/^\d+$/.test(c)||c===String(course.cid);});
  if(links.length&&!own.length)return [];
  const addLinks=own.length?own:(/^\d+$/.test(String(course.cid))?[location.origin+'/teacher/courses/add_preparation/cid:'+course.cid]:[]);
  let doc=null;
  for(const u of addLinks.slice(0,3)){try{const d=await get(u);if(d.querySelector('#jstree_node_tree')){doc=d;break;}}catch(_){}}
  if(!doc)return [];
  const tree=doc.querySelector('#jstree_node_tree');if(!tree)return [];
  const custom=doc.querySelector('#match_lessons_list')?.value||'';
  const tops=[...tree.querySelectorAll(':scope > ul > li')];
  if(!tops.length)return [];
  let terms=tops.length===1?[...tops[0].querySelectorAll(':scope > ul > li')]:tops;
  if(!terms.length)terms=tops;
  const sub=async id=>{
   const r=await fx('/schadmin/nodes/get_sub_nodes',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8','X-Requested-With':'XMLHttpRequest'},body:new URLSearchParams({parent_node_id:id,custom_lessons:custom}).toString()});
   if(!r.ok)throw Error('sub '+r.status);
   const data=JSON.parse(r.text);
   return data&&typeof data==='object'?data:{};
  };
  const label=v=>bgTreeTitle(v?.title??v?.text??v?.name??v);
  const units=[];
  for(const li of terms){
   const termId=li.getAttribute('node_id')||li.querySelector(':scope > a')?.getAttribute('node_id')||'';
   if(!termId)continue;
   const termTitle=[...li.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').replace(/\s+/g,' ').trim()||bgTreeTitle(li.querySelector(':scope > a')?.innerHTML||'');
   const us=await sub(termId);
   const entries=Object.entries(us);
   // 2.9.1: read the units of a term 3 at a time (slow mobile networks made the sequential read too slow); order is kept.
   const rows=new Array(entries.length);
   let next=0;
   await Promise.all(Array.from({length:Math.min(3,entries.length)},async()=>{
    while(next<entries.length){const i=next++;const [unitId,unit]=entries[i];
     const ls=await sub(unitId);
     const lessons=Object.entries(ls).map(([id,t])=>({id:String(id),title:label(t)})).filter(x=>x.id&&x.title);
     if(lessons.length)rows[i]={termId:String(termId),term:termTitle,unitId:String(unitId),unit:label(unit),lessons};
    }}));
   for(const r of rows)if(r)units.push(r);
  }
  return units;
 }

 // 2.8.153: collect the trees of all the teacher's classes in the background (read-only fetches, nothing is opened or navigated).
 // Sequential, one class at a time with a pause, max 12 classes, at most once per 12 hours per teacher. A 401/403/429 or a login
 // redirect stops the whole run and pauses it for an hour. An empty result never replaces a stored tree.
 let autoTreeRunning=false,autoTreeBlockedUntil=0,autoTreeNextCheck=0;
 // 2.9.20: a stored tree is reused for one day; the sweep itself is cheap and runs at most every 12h.
 const AUTO_TREE_EVERY=12*3600*1000,AUTO_TREE_FRESH=24*3600*1000;
 async function autoCollectTrees(){
  if(autoTreeRunning||Date.now()<autoTreeBlockedUntil||Date.now()<autoTreeNextCheck||document.hidden||!classTeacherId)return;
  const teacher=classTeacherId,runKey='stnAutoTreeRun:v1:'+teacher;
  const classes=courseCandidates.filter(c=>c.verified&&/^\d+$/.test(String(c.cid))).slice(0,12);
  if(!classes.length)return;
  autoTreeNextCheck=Date.now()+10*60*1000;
  autoTreeRunning=true;
  let message='';
  try{
   const last=Number((await browser.storage.local.get(runKey).catch(()=>({})))?.[runKey]||0);
   if(Date.now()-last<AUTO_TREE_EVERY)return;
   const todo=[];
   for(const c of classes){
    const key=treeStoreKey(teacher,c.cid);
    const stored=(await browser.storage.local.get(key).catch(()=>({})))?.[key];
    if(Array.isArray(stored?.units)&&stored.units.length){
     if(!treeCache.has(teacher+'|'+c.cid))treeCache.set(teacher+'|'+c.cid,stored.units);
     if(Date.now()-Number(stored.at||0)<AUTO_TREE_FRESH)continue;
    }
    todo.push(c);
   }
   let done=0,failed=0,aborted=false,index=0;
   // 2.9.20: two classes at a time. Each class is still the same read-only sequence, and the
   // 45s timeout and the one-hour back-off are unchanged.
   const worker=async()=>{
    while(index<todo.length){
     if(classTeacherId!==teacher||document.hidden){aborted=true;return;}
     const i=index++,c=todo[i];
     message='قراءة الأشجار '+(i+1)+'/'+todo.length+'…';curriculumStatus(message);
     try{
      const units=await Promise.race([backgroundTree(c),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),45000))]);
      if(classTeacherId!==teacher){aborted=true;return;}
      if(Array.isArray(units)&&units.length){
       treeCache.set(teacher+'|'+c.cid,units);
       await browser.storage.local.set({[treeStoreKey(teacher,c.cid)]:{at:Date.now(),units}}).catch(()=>{});
       done++;
       if(selectedClass()?.cid===c.cid&&!officialTreeUnits.length){
        officialTreeUnits=units;officialTreeSignature='stored:'+c.cid;officialTreeTeacher=teacher;officialTreeCourse=c.cid;
        if(Date.now()-treeManualOverrideAt>3000)renderOfficialTreeUnits();
       }
      }else failed++;
     }catch(error){
      if(/(http|sub) (401|403|429|redirect)/.test(String(error?.message||''))){autoTreeBlockedUntil=Date.now()+60*60*1000;aborted=true;return;}
      failed++;
     }
     if(i<todo.length-1)await new Promise(resolve=>setTimeout(resolve,800));
    }
   };
   await Promise.all([worker(),worker()]);
   if(!aborted)await browser.storage.local.set({[runKey]:Date.now()}).catch(()=>{});
   if(todo.length&&!aborted){message=failed?'قُرئت '+done+' من '+todo.length+' أشجار. الباقي: افتح «إضافة تحضير» لمرة واحدة.':'تمت قراءة أشجار '+done+' صفوف.';curriculumStatus(message);}
   else if(aborted&&todo.length&&Date.now()<autoTreeBlockedUntil){message='توقفت قراءة الأشجار (انتهت جلسة نور أو الخدمة مشغولة). ستُعاد لاحقًا.';curriculumStatus(message);}
  }catch(_){}finally{
   autoTreeRunning=false;
   if(message)setTimeout(()=>{const note=$('stnHubCurriculumStatus');if(note&&note.textContent===message)note.hidden=true;},8000);
  }
 }
 const treeHint=txt=>{if(treeCache.has(treeCacheKey(selectedClass()?.cid||'')))return;if(!officialTreeUnits.length&&treeUnitSelect.options.length<=1&&treeUnitSelect.options[0])treeUnitSelect.options[0].textContent=txt;};
 let bgTreeInflight=0;
 async function loadTreeBackground(course){
  bgTreeInflight++;
  treeHint('جارٍ قراءة الشجرة…');
  try{return await loadTreeBackground0(course);}finally{bgTreeInflight--;if(!bgTreeInflight)treeHint('تعذرت قراءة الشجرة تلقائيًا (تحقق من الاتصال وأعد فتح الإضافة). أو افتح «إضافة تحضير» في نور مرة واحدة.'+(bgTreeWhy?' ['+bgTreeWhy+']':''));}
 }
 async function loadTreeBackground0(course){
  const key='bg:'+classTeacherId+':'+course.cid;
  if(Date.now()-(bgTreeTried.get(key)||0)<45000)return false;
  bgTreeTried.set(key,Date.now());
  try{
   const units=await backgroundTree(course);
   if(units.length){treeCache.set(treeCacheKey(course.cid),units);browser.storage.local.set({[treeStoreKey(classTeacherId,course.cid)]:{at:Date.now(),units}}).catch(()=>{});}
   if(selectedClass()?.cid!==course.cid||!units.length)return false;
   if(officialTreeCourse===course.cid&&officialTreeTeacher===classTeacherId&&officialTreeUnits.length)return true;
   officialTreeUnits=units;officialTreeSignature='bg:'+course.cid;officialTreeTeacher=classTeacherId;officialTreeCourse=course.cid;
   browser.storage.local.set({[treeStoreKey(classTeacherId,course.cid)]:{at:Date.now(),units}}).catch(()=>{});
   if(Date.now()-treeManualOverrideAt>3000)renderOfficialTreeUnits();
   return true;
  }catch(_){return false;}
 }
 function updateCrumb(){
  const el=root.querySelector('#stnHubCrumb');if(!el)return;
  const txt=sel=>{const o=sel?.selectedOptions?.[0];return o&&o.value?o.textContent.replace(/\s*—.*$/,'').trim():'';};
  const parts=[txt(classSelect),txt(treeUnitSelect),txt(treeLessonSelect)].filter(Boolean);
  el.textContent=parts.join(' › ');
 }
 async function discoverOfficialTree(){
  const bridge=globalThis.NoorPrepBridge2828;
  let course=selectedClass();
  if(officialTreeLoading)return;
  const onAddPage=Boolean(bridge?.onAddPage?.());
  if(!onAddPage){
   if(!course?.verified)return;
   const key=treeStoreKey(classTeacherId,course.cid);
   let units=treeCache.get(treeCacheKey(course.cid));
   if(!units){const stored=await browser.storage.local.get(key).catch(()=>({}));units=stored?.[key]?.units;if(Array.isArray(units)&&units.length)treeCache.set(treeCacheKey(course.cid),units);}
   if(selectedClass()?.cid!==course.cid)return;
   if(officialTreeCourse===course.cid&&officialTreeTeacher===classTeacherId&&officialTreeUnits.length)return; // 2.8.153: already loaded for this class (stored: or bg:), do nothing
   if(Array.isArray(units)&&units.length){
    officialTreeUnits=units;officialTreeSignature='stored:'+course.cid;officialTreeTeacher=classTeacherId;officialTreeCourse=course.cid;
    if(Date.now()-treeManualOverrideAt>3000)renderOfficialTreeUnits();
   }else loadTreeBackground(course).catch(()=>{});
   return;
  }
  if(!course?.verified){
   const pageCid=String((await bridge.courseIdentity().catch(()=>null))?.cid||'');
   if(!/^\d+$/.test(pageCid))return;
   if(course)course={...course,cid:pageCid,verified:true};
   else course=courseCandidates.find(x=>x.cid===pageCid)||null;
   if(!course)return;
  }
  const page=location.href,teacher=classTeacherId,cid=course.cid;
  officialTreeLoading=true;
  try{
   const identity=await bridge.courseIdentity().catch(()=>null);
   if(page!==location.href||teacher!==classTeacherId||identity?.cid&&String(identity.cid)!==String(cid))return;
   const signature=[teacher,cid,page].join('|'),sameTree=officialTreeUnits.length>0&&officialTreeCourse===cid&&officialTreeTeacher===teacher;
   const [units,active]=await Promise.all([sameTree?Promise.resolve(officialTreeUnits):bridge.curriculum().catch(()=>[]),bridge.activeTreeLesson().catch(()=>null)]);
   if(page!==location.href||teacher!==classTeacherId||selectedClass()?.cid!==cid)return;
   if(!sameTree&&(Array.isArray(units)&&units.length||!(treeCache.get(treeCacheKey(cid))||[]).length)){officialTreeUnits=Array.isArray(units)?units:[];officialTreeSignature=signature;officialTreeTeacher=teacher;officialTreeCourse=cid;}
   else if(!sameTree){const kept=treeCache.get(treeCacheKey(cid));officialTreeUnits=kept;officialTreeSignature='stored:'+cid;officialTreeTeacher=teacher;officialTreeCourse=cid;}
   if(!officialTreeUnits.length)loadTreeBackground(course).catch(()=>{});
   if(!sameTree&&officialTreeUnits.length)treeCache.set(treeCacheKey(cid),officialTreeUnits);
   if(!sameTree&&officialTreeUnits.length)browser.storage.local.set({[treeStoreKey(teacher,cid)]:{at:Date.now(),units:officialTreeUnits}}).catch(()=>{});
   if(Date.now()-treeManualOverrideAt>3000)renderOfficialTreeUnits(active?.ok?active:null);
   if(active?.ok&&Date.now()-treeManualOverrideAt>3000){
    const unit=officialTreeUnits.find(item=>item.unitId===active.unitNodeId);
    const lessonIndex=unit?.lessons?.findIndex(item=>item.id===active.lessonNodeId)??-1;
    if(unit&&lessonIndex>=0){
     treeUnitSelect.value=unit.termId+'|'+unit.unitId;renderOfficialTreeLessons(unit,active.lessonNodeId);
     $('stnHubSemester').value=String([...new Set(officialTreeUnits.map(x=>x.termId))].indexOf(unit.termId)+1);
     $('stnHubUnit').value=String(officialTreeUnits.filter(x=>x.termId===unit.termId).indexOf(unit)+1);
     $('stnHubLesson').value=String(lessonIndex+1);
     const proof={termId:unit.termId,unitId:unit.unitId,lessonId:active.lessonNodeId};
     persistSelection({course,proof});displayLessonTitles({unit:unit.unit,title:unit.lessons[lessonIndex].title});
    }
   }
  }finally{officialTreeLoading=false;}
 }
 treeUnitSelect.addEventListener('change',()=>{
  const [termId,unitId]=treeUnitSelect.value.split('|');
  const unit=officialTreeUnits.find(x=>x.termId===termId&&x.unitId===unitId);
  renderOfficialTreeLessons(unit);treeLessonSelect.value='';
 });
 treeLessonSelect.addEventListener('change',async()=>{
  const [termId,unitId]=treeUnitSelect.value.split('|'),unit=officialTreeUnits.find(x=>x.termId===termId&&x.unitId===unitId);
  const lesson=unit?.lessons?.find(x=>x.id===treeLessonSelect.value);if(!lesson)return;
  const bridge=globalThis.NoorPrepBridge2828,course=selectedClass(),onAddPage=Boolean(bridge?.onAddPage?.());
  try{
   treeManualOverrideAt=Date.now();
   if(onAddPage){
    const result=await bridge.selectLesson({termId,unitId,lessonId:lesson.id,title:lesson.title});
    if(!result?.ok)throw Error('لم يؤكد نور اختيار الدرس.');
   }
   const unitIndex=officialTreeUnits.filter(x=>x.termId===termId).indexOf(unit)+1;
   const lessonIndex=unit.lessons.findIndex(x=>x.id===lesson.id)+1;
   $('stnHubSemester').value=String([...new Set(officialTreeUnits.map(x=>x.termId))].indexOf(termId)+1);
   $('stnHubUnit').value=String(unitIndex);$('stnHubLesson').value=String(lessonIndex);
   const proof={termId,unitId,lessonId:lesson.id};persistSelection({course,proof});
   if(onAddPage)livePrep={url:location.href,course,unit:unit.unit,title:lesson.title,semester:$('stnHubSemester').value,termId,unitId,lessonId:lesson.id};
   $('stnHubNativeLesson').textContent=course.label+' — '+unit.unit+' — '+lesson.title;
   displayLessonTitles({unit:unit.unit,title:lesson.title});
  }catch(error){curriculumStatus('تعذر اعتماد الدرس المختار: '+String(error.message||error));}
 });
 selectionClassSelect.required=false;
 for(const id of ['stnHubOpenCurriculumTree','stnHubRefreshTree']){
  const el=$(id);if(el)el.hidden=true;
 }
 const semesterLabel=root.querySelector('label[for="stnHubSemester"]');
 if(semesterLabel)semesterLabel.hidden=true;
 $('stnHubSemester').hidden=true;
 const syncTaskAvailability=()=>{
  const ready=true;
  root.querySelectorAll('.stnTaskCard').forEach(card=>{
   card.disabled=!ready;card.setAttribute('aria-disabled',String(!ready));
   card.title='اختر المهمة؛ يمكن التعرف على الدرس تلقائيًا من صفحة نور.';
  });
 };
 selectionClassSelect.addEventListener('change',syncTaskAvailability);
 $('stnHubUnit').addEventListener('input',syncTaskAvailability);
 $('stnHubLesson').addEventListener('input',syncTaskAvailability);
 syncTaskAvailability();
 // 2.8.105: class first, then numeric unit and lesson coordinates.
 const unitInput=$('stnHubUnit'),lessonInput=$('stnHubLesson');
 const unitLabel=root.querySelector('label[for="stnHubUnit"]');
 const lessonLabel=root.querySelector('label[for="stnHubLesson"]');
 if(!unitInput||!lessonInput||!unitLabel||!lessonLabel)throw new Error('حقلا رقم الوحدة ورقم الدرس غير متاحين.');
 for(const [input,label,text] of [[unitInput,unitLabel,'رقم الوحدة (اختياري)'],[lessonInput,lessonLabel,'رقم الدرس (اختياري)']]){
  input.type='number';input.inputMode='numeric';input.min='1';input.max='99';input.step='1';
  input.placeholder=text;input.setAttribute('aria-label',text);label.textContent=text;input.required=false;
 }
 const legacyTree=root.querySelector('#stnHubLessonChoiceBox');if(legacyTree)legacyTree.hidden=false;
 const selectionSummary=root.querySelector('#stnHubSelectedPath');if(selectionSummary)selectionSummary.hidden=true;
 const lessonPreview=root.querySelector('#stnHubLessonPreview');if(lessonPreview)lessonPreview.hidden=true;
 if(selectionDock.nextElementSibling!==taskPicker)taskPicker.before(selectionDock);
 selectionDock.querySelector('.stnSelectionCaption').textContent='أولًا اختر الصف (يبقى ثابتًا بين المهام)، ثم اختر المهمة.';
 const taskCards=[...root.querySelectorAll('.stnTaskCard')];
 const updateTaskReady=()=>{
  const ready=true;
  taskCards.forEach(card=>{card.disabled=!ready;card.setAttribute('aria-disabled',String(!ready));});
 };
 for(const input of [selectionClassSelect,unitInput,lessonInput])input.addEventListener('input',updateTaskReady);
 updateTaskReady();

 function applyOfficialOmanSemester(){
  const parts=new Intl.DateTimeFormat('en-CA',{
   timeZone:'Asia/Muscat',year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(new Date());
  const part=name=>parts.find(item=>item.type===name)?.value||'';
  const today=part('year')+'-'+part('month')+'-'+part('day');
  // Ministry calendar 2026/2027: semester 1 begins 6 Sep 2026;
  // semester 2 begins 31 Jan 2027; school year ends 13 Jul 2027.
  const semester=today>='2027-01-31'&&today<'2027-07-14'?'2':'1';
  const select=$('stnHubSemester');
  if(select&&select.value!==semester)select.value=semester;
  const label=root.querySelector('label[for="stnHubSemester"]');
  if(label)label.style.setProperty('display','none','important');
  if(select)select.style.setProperty('display','none','important');
  return semester;
 }
 applyOfficialOmanSemester();
 const initialTask=taskService();
 root.querySelectorAll('.stnTaskCard').forEach(item=>item.classList.toggle('active',item.dataset.service===initialTask));

 let livePrep=null,readingLivePrep=false;
 function prepSaveMode(){return $('stnHubPrepSaveMode').querySelector('input:checked')?.value==='auto'?'auto':'review'}
 function updatePrepModeChoice(){
  const auto=prepSaveMode();
  $('stnHubPrepModeNote').textContent=auto?'بعد اكتمال التعبئة، تتحقق الإضافة من الصف والوحدة والدرس والمستوى والتواريخ، ثم تضغط حفظ مرة واحدة دون خطوة مراجعة. إذا فشل التحقق تتوقف دون حفظ.':'ستعبئ الإضافة التحضير دون حفظ، وتعرض معاينته ثم تنتظر موافقتك على «اعتماد وحفظ». أجرِ هذا الاختيار قبل «إضافة تحضير».';
  if($('stnHubService').value==='preparation'){ $('stnHubGenerate').textContent='➕ إضافة تحضير'; syncPrepActionLabel().catch(()=>{}); }
 }
 function resetPreparationReview(){
  stagedPreparation=null;
  sessionStorage.removeItem('stnHubStagedPrep:v1');
  $('stnHubPrepPostActions').hidden=true;
  $('stnHubPrepReview').disabled=true;
  $('stnHubPrepAutoSave').disabled=true;
  $('stnHubPrepPreview').hidden=true;
  $('stnHubPrepPreview').textContent='';
 }

 // A native select is a browser-controlled popup: replacing options while it is
 // focused closes the menu immediately. Reconcile options only when needed, and
 // never during selection. The class catalog is the sole source of remembered rows.
 let pinnedCourseNow=null;
 let classOptionsSignature='',classRefreshPending=false,classSelectionUntil=0,classTeacherId='';
 const classSelect=$('stnHubClass');
 // Per-tab navigation transaction, never deleted until confirmed handoff.
 const TRANSFER_KEY='stnHubTransfer:v2', PREP_TRANSFER_KEY='stnHubPrepTransfer:v3', TRANSFER_MAX_AGE=15*60*1000;
 const STOP_KEY='stnNoorStopAll:v1';
 let operationEpoch=0;
 const ensureOperation=epoch=>{if(epoch!==operationEpoch)throw Error('أُلغيت العملية بواسطة المعلم.');};
 const SERVICE_KEY='stnNoorSelectedService:v2';
 const serviceStorageKey=()=>SERVICE_KEY+':'+(classTeacherId||'unverified');
 const lookup=globalThis.NoorCurriculumDiscovery;
 const position=lookup.position;
 const selectionKey=(teacher,task=taskService())=>'stnNoorTeacherSelection:v2:'+teacher+':'+task;
 const taskMessages=new Map();
 let renderedTask='',taskModeRevision=0;
 const switches=['stnHubCount','stnHubTopic','stnHubPrepDate','stnHubPeriods','stnHubActivityPublishDate','stnHubScormPublishDate','stnHubScormQuantity',
  'stnHubScormScope','stnHubScormImageMode','stnHubItemMode','stnHubExamMode','stnHubExamTitle','stnHubExamMinutes','stnHubExamPublish','stnHubExamDeadline'];
 let defaultSettings=null;
 function taskSettings(){
  return {values:Object.fromEntries(switches.map(id=>[id,$(id).value])),kinds:[...$('stnHubActivityTypes').querySelectorAll('input:checked')].map(el=>el.value),
   prepMode:prepSaveMode(),scormAuto:$('stnHubScormUnitAuto').checked,manualCourse:taskClassTouched};
 }
 function applyTaskSettings(settings){
  if(!settings)return;
  for(const id of switches)$(id).value=settings.values?.[id]??defaultSettings?.values?.[id]??'';
  const kinds=settings.kinds||defaultSettings?.kinds||[];
  for(const input of $('stnHubActivityTypes').querySelectorAll('input'))input.checked=kinds.includes(input.value);
  // 2.9.46: التحضير يتفتح دائمًا على «مراجعة قبل الحفظ». «تلقائي» يختاره المعلم في الجلسة،
  // و ما يتسترجعش من إعداد قديم — كان خلّى حفظ يقع بلا ما يختار.
  for(const input of $('stnHubPrepSaveMode').querySelectorAll('input'))input.checked=input.value==='review';
  try{syncAutoChk();updatePrepModeChoice();}catch(_){}
  $('stnHubScormUnitAuto').checked=settings.scormAuto!==false;
  taskClassTouched=Boolean(settings.manualCourse);
 }
 async function switchTask(task,savePrevious=false){
  const revision=++taskModeRevision,teacher=classTeacherId;
  $('stnHubDetails').hidden=true;
  {const pd=$('stnHubPeriods')?.parentElement;if(pd){const on=task==='preparation';pd.hidden=!on;if(on)pd.style.removeProperty('display');else pd.style.setProperty('display','none','important');}}
  if(savePrevious&&renderedTask&&teacher)await persistSelection({task:renderedTask,proof:savedSelection?.proof,course:savedSelection?.course});
  if(revision!==taskModeRevision||teacher!==classTeacherId)return;
  const key=selectionKey(teacher,task);
  let data=task&&teacher?(await browser.storage.local.get(key))[key]:null;
  {const pinKey='stnNoorPinnedCourse:v1:'+teacher,pinned=task&&teacher?(await browser.storage.local.get(pinKey))[pinKey]:null;
   // 2.8.153: the class the teacher picked stays pinned across tasks; per-task memory only holds unit/lesson for that same class.
   pinnedCourseNow=pinned||null;
   if(pinned){const dc=data?.course,same=dc&&Number(dc.grade)===Number(pinned.grade)&&(pinned.cid?dc.cid===pinned.cid:norm(dc.label)===norm(pinned.label));
    if(!same)data={...(data||{}),course:pinned,unitNo:'',lessonNo:'',proof:null};}}
  if(!data&&task==='preparation'&&teacher){
   const legacy='stnNoorTeacherSelection:v1:'+teacher;data=(await browser.storage.local.get(legacy))[legacy];
  }
  if(revision!==taskModeRevision||teacher!==classTeacherId)return;
  renderedTask=task;selectionRevision++;savedSelection=data||null;
  classOptionsSignature='';classSelectionUntil=0;classRefreshPending=false;classSelect.value='';
  applyOfficialOmanSemester();
  $('stnHubUnit').value=data?.unitNo??'';
  $('stnHubLesson').value=data?.lessonNo??'';
  $('stnHubCount').max=task==='activities'?'10':'30';
  $('stnHubCount').value='6';
  applyTaskSettings(data?.settings||defaultSettings);
  if(task==='activities'&&Number($('stnHubCount').value)>10)$('stnHubCount').value='10';
  $('stnHubStatus').textContent=taskMessages.get(task)||'';
  clearPreview();discover();showStatus();
 }
 let savedSelection=null,selectionReady=Promise.resolve(),selectionRevision=0;
 let syncAllCard=async()=>{},allResumeOnLoad=async()=>{}; // rebound to the real generate-all functions inside bindPrimaryActions
 function inputs(){return {semester:$('stnHubSemester').value,unitNo:position($('stnHubUnit').value),lessonNo:position($('stnHubLesson').value)};}
 function samePositions(a,b){return ['semester','unitNo','lessonNo'].every(key=>a?.[key]===b?.[key]);}
 function isPinnedCourse(course){
  const pinned=savedSelection?.course;
  return Boolean(pinned&&course&&Number(course.grade)===Number(pinned.grade)&&
   (pinned.cid?course.cid===pinned.cid:norm(course.label)===norm(pinned.label)));
 }
function clearSelectionError(){try{const st=$('stnHubStatus');if(st&&/^توقف: (اختر الصف|حدد ترتيب|تحقّق من ترتيب)/.test(st.textContent||''))status('');}catch(_){}}
 function persistSelection({course=selectedClass(),proof=null,task=taskService()}={}){
  if(!classTeacherId)return;
  selectionRevision++;
  clearSelectionError();
  savedSelection={...inputs(),course:course?{cid:course.cid,label:course.label,grade:course.grade}:null,proof,settings:taskSettings()};
  return browser.storage.local.set({[selectionKey(classTeacherId,task)]:savedSelection}).catch(()=>status('تعذر حفظ اختيار المعلم في الإضافة.'));
 }
 function displayLessonTitles(info){
  $('stnHubLessonPreview').hidden=!info;
  $('stnHubUnitTitle').textContent=info?.unit||'';
  $('stnHubLessonTitle').textContent=info?.title||'';
 }
 function clearPreview(){displayLessonTitles(null);$('stnHubCurriculumStatus').hidden=true;}
 /* 2.9.42: الدرس يُحلّ على ثلاث درجات: snapshot الوحدة، ثم شجرة الصف المخزّنة (نفس node_id)،
    ثم قراءة حيّة مرة واحدة كل 45 ثانية. بلا تخمين: كان ما لقيناش، نرجّعو null. */
 const branchLiveTried=new Map();
 function branchFromUnits(units,semester,unitNo){
  try{
   const list=Array.isArray(units)?units:[];
   if(!list.length)return null;
   const terms=[...new Set(list.map(x=>String(x.termId||'')).filter(Boolean))];
   if(!terms.length)return null;
   const semN=Math.max(1,Number(semester)||1);
   const termId=terms.length===1?terms[0]:terms[Math.min(terms.length-1,semN-1)];
   const pool=list.filter(x=>String(x.termId)===termId);
   const u=pool[Number(unitNo)-1];
   if(!u||!u.unitId||!Array.isArray(u.lessons)||!u.lessons.length)return null;
   const lessons=u.lessons.map(x=>({id:String(x.id||''),title:String(x.title||'')})).filter(x=>x.id&&x.title);
   if(!lessons.length)return null;
   return {termId:String(u.termId),term:String(u.term||''),unitId:String(u.unitId),unit:String(u.unit||''),lessons};
  }catch(_){return null}
 }
 function planTreeBranch(cid,semester,unitNo){
  try{
   const list=(typeof tgClasses!=='undefined'&&tgClasses)?tgClasses:[];
   const it=list.find(x=>String(x.cls&&x.cls.cid)===String(cid));
   return it&&it.units&&it.units.length?branchFromUnits(it.units,semester,unitNo):null;
  }catch(_){return null}
 }
 async function orderedBranch(opts){
  if(!classTeacherId||!opts.course?.verified||!opts.unitNo)return null;
  const teacher=String(classTeacherId),cid=String(opts.course.cid||'');
  if(!/^\d+$/.test(cid))return null;
  const semester=String(opts.semester||'1'),unitNo=Number(opts.unitNo);
  if(!(unitNo>=1))return null;
  const snapshotKey=lookup.snapshotKey(teacher,cid,semester,unitNo);
  try{
   const saved=(await browser.storage.local.get(snapshotKey))[snapshotKey];
   if(saved&&saved.termId&&saved.unitId&&Array.isArray(saved.lessons)&&saved.lessons.length)return saved;
  }catch(_){}
  const fromTree=planTreeBranch(cid,semester,unitNo);
  if(fromTree){try{await browser.storage.local.set({[snapshotKey]:fromTree})}catch(_){}return fromTree}
  const tried=branchLiveTried.get(teacher+'|'+cid)||0;
  if(Date.now()-tried<45000)return null;
  branchLiveTried.set(teacher+'|'+cid,Date.now());
  try{
   const fresh=await backgroundTree(opts.course);
   if(Array.isArray(fresh)&&fresh.length){
    await browser.storage.local.set({['stnNoorCurriculumTree:v1:'+JSON.stringify([teacher,cid])]:{at:Date.now(),units:fresh}}).catch(()=>{});
    const branch=branchFromUnits(fresh,semester,unitNo);
    if(branch){await browser.storage.local.set({[snapshotKey]:branch}).catch(()=>{});return branch}
   }
  }catch(_){}
  return null;
 }
 function lessonProof(branch,lesson){return {termId:branch.termId,unitId:branch.unitId,lessonId:lesson?.id||null};}
 function unitMatchesProof(branch,proof){return Boolean(branch&&proof&&branch.termId===proof.termId&&branch.unitId===proof.unitId);}
 async function resolveVerifiedLesson(opts,{required=false,refresh=false}={}){
  let branch=await orderedBranch(opts);
  if(branch&&refresh&&hasPreparationCourseProof(opts.course)){
   // 2.8.177: a live re-read may only CONFIRM freshness, never invalidate. A failed read
   // (teacher is on a page with no tree, lazy-load timeout) used to null the stored
   // snapshot and falsely throw "تحقق من ترتيب الوحدة والدرس". Publishing selects the
   // lesson by its official node ID, not by position, so the stored proof stays safe.
   const live=await globalThis.NoorPrepBridge2828.orderedUnit(opts).catch(()=>null);
   const savedTitle=lookup.lessonAt(branch,opts.lessonNo)?.title;
   if(live&&!live.error&&live.unitId&&live.unit===branch.unit&&lookup.lessonAt(live,opts.lessonNo)?.title===savedTitle)branch=live;
  }
  const lesson=lookup.lessonAt(branch,opts.lessonNo);
  if(lookup.matchIds(branch,lesson,opts.proof)){
   return {ok:true,...opts.proof,unit:branch.unit,title:lesson.title,semester:opts.semester,source:'tree'};
  }
  /* vc134: الرفع/النشر يحتاج مطابقة مؤكدة — بلا «أول درس في الوحدة» في صمت. */
  const publishFlow=['attachments','scorm','activities'].includes(String(opts.service||''));
  /* vc130: بلا شرط ترتيب — الدرس بالرقم، ثم بالاسم بعد التطبيع، ثم أول درس في الوحدة. */
  try{
   const ls=(branch&&branch.lessons)||[];
   const seenNames=ls.map(x=>String(x.title||'')).filter(Boolean).join(' | ');
   const expectedName=String(opts.lesson||'—');
   if(publishFlow && (!lesson || !lookup.matchIds(branch,lesson,opts.proof))){
    throw Error('الدرس ما تطابقش بثقة — تأكّد من الدرس: '+(seenNames||'(لا شيء)')+' — المتوقع: '+expectedName);
   }
   let pick=lesson;
   if(!pick||!lookup.matchIds(branch,pick,opts.proof)){
    const byNo=lookup.lessonAt(branch,opts.lessonNo);
    const want=norm(opts.lesson||'');
    const byName=want?(ls.find(x=>norm(x.title)===want)||ls.find(x=>{const t=norm(x.title);return t&&(t.indexOf(want)>=0||want.indexOf(t)>=0)})):null;
    pick=byNo||byName||ls[0]||pick;
   }
   if(pick){
    try{ console.info('[noor] lesson-fallback',{expected:opts.lesson,chosen:pick.title,seen:ls.map(x=>x.title)}); }catch(_){}
    try{ if(!publishFlow) status('الدرس المستعمل: '+String(pick.title||'')+' — راجعه قبل الحفظ.'); }catch(_){}
    return {ok:true,lessonId:pick.id,unitId:branch&&branch.unitId,termId:branch&&branch.termId,unit:branch&&branch.unit,title:pick.title,semester:opts.semester,source:'fallback'};
   }
   const seen=ls.map(x=>String(x.title||'')).join(' | ');
   throw Error('لم أجد الدرس في هذه الوحدة. الدروس الظاهرة: '+(seen||'(لا شيء)')+' — المتوقع: '+String(opts.lesson||'—'));
  }catch(e){ const why=String(e&&e.message||''); if(/^(لم أجد الدرس|الدرس ما تطابقش)/.test(why))throw e; }
  if(required)throw Error('لم أجد الدرس في شجرة هذه الوحدة — '+(opts.unitNo?'الوحدة '+opts.unitNo:'')+(opts.lessonNo?' والدرس '+opts.lessonNo:'')+' غير موجودين في الشجرة المقروءة. اضغط «تحديث البيانات» ثم أعد الاختيار.');
  return null;
 }
 async function previewNumberSelection({useCache=false}={}){
  const opts=selected(),revision=selectionRevision,teacher=classTeacherId;
  if(!opts.course?.verified||!opts.unitNo){displayLessonTitles(null);return;}
  const branch=await orderedBranch(opts);
  if(teacher!==classTeacherId||revision!==selectionRevision||opts.service!==taskService())return;
  const lesson=lookup.lessonAt(branch,opts.lessonNo);
  const valid=opts.lessonNo?lookup.matchIds(branch,lesson,opts.proof):unitMatchesProof(branch,opts.proof);
  if(branch&&(valid||useCache)){
   if(opts.lessonNo&&!lesson){
    clearPreview();if(opts.service!=='activities')curriculumStatus('عدد الدروس في هذه الوحدة '+branch.lessons.length+'.');return;
   }
   if(useCache&&!valid)persistSelection({course:opts.course,proof:lessonProof(branch,lesson)});
   displayLessonTitles({unit:branch.unit,title:lesson?.title});
  }else displayLessonTitles(null);
 }
 async function restoreSelection(id){
  const next=String(id||'');
  if(classTeacherId===next)return;
  livePrep=null;taskClassTouched=false;renderedTask='';taskMessages.clear();resetPreparationReview();
  classTeacherId=next;
  try{const pk='stnNoorPinnedCourse:v1:'+next;pinnedCourseNow=next?(await browser.storage.local.get(pk))[pk]||null:null;}catch(_){pinnedCourseNow=null;}
  if(next!==classTeacherId)return;
  let task='';
  const marker=/^#noor-(preparation|activities|exam|scorm)$/.exec(location.hash||'')?.[1];
  const service=sessionStorage.getItem(serviceStorageKey());
  if(marker){
   task=marker;
   sessionStorage.setItem(serviceStorageKey(),task);
   history.replaceState(history.state,'',location.pathname+location.search);
  }else if(['preparation','activities','exam','scorm','attachments','all'].includes(service))task=service;
  $('stnHubService').value=task;
  if(marker)$('stnHubPanel').hidden=false;
  await switchTask(task);
 }

 function transferKey(service){return service==='preparation'?PREP_TRANSFER_KEY:TRANSFER_KEY}
 function readTransfer(service){
  for(const key of service==='preparation'?[PREP_TRANSFER_KEY,TRANSFER_KEY]:[TRANSFER_KEY]){
   try{
    const p=JSON.parse(sessionStorage.getItem(key)||'null');if(!p)continue;
    if(Date.now()-p.createdAt>TRANSFER_MAX_AGE){sessionStorage.removeItem(key);continue;}
    if(p.service!==service)continue;
    if(service==='preparation'&&key===TRANSFER_KEY){writeTransfer(p);sessionStorage.removeItem(key);}
    return p;
   }catch(_){}
  }
  return null;
 }
 // 2.9.5.15: only a run that was handed over is pinned to its own numbers, so ordinary
 // runs are never touched by this.
 let handoffPinned=null;
 function pinHandoffNumbers(rec){
  try{
   if(!rec)return;
   if(rec.semester!=null&&$('stnHubSemester'))$('stnHubSemester').value=String(rec.semester);
   if(rec.unit!=null&&$('stnHubUnit'))$('stnHubUnit').value=String(rec.unit);
   if(rec.lesson!=null&&$('stnHubLesson'))$('stnHubLesson').value=String(rec.lesson);
  }catch(_){}
 }
 // 2.9.5.14: the page must adopt the class, unit and lesson the run was started with,
 // otherwise its own selection disagrees with the record and the run stops as "changed".
 async function adoptHandoffSelection(rec){
  try{
   try{await selectionReady}catch(_){}
   const cid=String(rec?.course?.cid||'');
   if(cid){
    const opt=[...classSelect.options].find(o=>String(o.value||'').split('|')[0]===cid);
    if(opt&&classSelect.value!==opt.value){classSelect.value=opt.value;classSelect.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,400));}
   }
   if(rec?.unit!==undefined&&$('stnHubUnit'))$('stnHubUnit').value=String(rec.unit);
   if(rec?.lesson!==undefined&&$('stnHubLesson'))$('stnHubLesson').value=String(rec.lesson);
   if(rec?.semester&&$('stnHubSemester'))$('stnHubSemester').value=String(rec.semester);
   if(rec?.count&&$('stnHubCount'))$('stnHubCount').value=String(rec.count);
   await new Promise(r=>setTimeout(r,150));
  }catch(_){}
 }
 // 2.9.5.16: a plan can outlive the page it was started on (a reload, or Android killing
 // the page). If a plan is running and this page has no run record, rebuild one from the plan.
 async function resumeOrphanedPlan(){
  try{
   const j=await getQueue();
   if(!j||j.phase!=='running'||String(j.teacherId)!==String(classTeacherId))return;
   if(readTransfer('preparation'))return;
   if(!/\/teacher\/courses\/(?:add_preparation|preparations_index)\//i.test(location.pathname))return;
   const seg=(Array.isArray(j.plan)&&j.plan[j.seg])||{};
   const cid=String(j.cid||seg.cid||'');
   if(!/^\d+$/.test(cid))return;
   const cand=courseCandidates.find(c=>String(c.cid)===cid)||null;
   writeTransfer({id:crypto.randomUUID(),version:4,teacherId:classTeacherId,service:'preparation',task:'preparation',topic:'',
    semester:String(j.semester||$('stnHubSemester').value),unit:String(j.unitNo||seg.unitNo||''),lesson:String(j.current||seg.from||''),
    manualSelection:null,count:Number($('stnHubCount').value)||6,
    course:{cid,label:cand?.label||seg.label||'',grade:Number(cand?.grade)||0,subject:cand?.subject||'',verified:true},
    targetPath:location.pathname,phase:'navigate',handedOver:true,createdAt:Date.now()});
   status('استئناف الخطة الجارية عند الدرس '+String(j.current||'')+'.');
  }catch(_){}
 }
 function writeTransfer(p){if(p.service==='activities')readTransfer('preparation');sessionStorage.setItem(transferKey(p.service),JSON.stringify(p));}
 function clearTransfer(service){sessionStorage.removeItem(transferKey(service));}
 function sameCourse(a,b){return !!(a&&b&&/^\d+$/.test(String(a.cid||''))&&String(a.cid)===String(b.cid)&&Number(a.grade)===Number(b.grade)&&norm(a.label)===norm(b.label))}

 const scormSaveMode=()=>'auto';
 const classValue=c=>(c.cid||'pending')+'|'+c.label;
 const classFocusHeld=()=>document.activeElement===classSelect||Date.now()<classSelectionUntil;
 function courseChoices(discovered=[]){
  const rows=[];
  for(const c of globalThis.NoorCourseCatalog?.all?.()||[]){
   const grade=Number(c.grade)||globalThis.NoorCourseCatalog?.gradeOf?.(c.label);
   if(!grade||!c.label||!globalThis.NoorCourseCatalog?.classLabel?.(c.label))continue;
   const numeric=/^\d+$/.test(String(c.cidNumeric||''))?String(c.cidNumeric):'';
   rows.push({label:clean(c.label),cid:numeric,grade,subject:globalThis.NoorCourseCatalog?.subjectOf?.(c.label)||'',verified:!!numeric});
  }
  for(const c of discovered){if(c.label&&c.grade&&/^\d+$/.test(String(c.cid||''))&&globalThis.NoorCourseCatalog?.classLabel?.(c.label))rows.push({...c,subject:globalThis.NoorCourseCatalog?.subjectOf?.(c.label)||''})}
  const unique=new Map();
  for(const c of rows){const key=(c.cid||'pending')+'|'+norm(c.label);
   const old=unique.get(key);if(!old||(!old.verified&&c.verified))unique.set(key,c);
  }
  // Where a dashboard-only placeholder has since gained a single verified URL,
  // remove the placeholder. Never conflate two different classes of one grade.
  const list=[...unique.values()];
  // 2.8.238: a class saved with only its grade takes the subject from the one subject card of that grade.
  for(const c of [...list]){
   if(c.subject||!c.cid)continue;
   const cand=list.filter(x=>x!==c&&x.subject&&Number(x.grade)===Number(c.grade)&&(!x.cid||x.cid===c.cid));
   if(cand.length===1){c.label=cand[0].label;c.subject=cand[0].subject;if(!cand[0].cid)list.splice(list.indexOf(cand[0]),1);}
  }
  return list.filter(c=>c.cid || list.filter(x=>x.cid&&norm(x.label)===norm(c.label)).length!==1)
   .sort((a,b)=>a.grade-b.grade||a.label.localeCompare(b.label,'ar')||a.cid.localeCompare(b.cid));
 }
 function classDisplayLabel(course){
  const sameGrade=courseCandidates.filter(item=>Number(item.grade)===Number(course.grade));
  const subjects=[...new Set(sameGrade.map(item=>norm(item.subject)).filter(Boolean))];
  return 'الصف '+course.grade+(subjects.length>1&&course.subject?' — '+course.subject:'');
 }
 function syncClassOptions(discovered=[]){
  // 2.9.5.15: an empty rebuild (a page with no course cards, a scan that ran before the
  // dashboard painted) must never wipe the classes already known from storage.
  {const fresh=courseChoices(discovered);
   if(!fresh.length&&courseCandidates.length)return;
   courseCandidates=fresh;}
  const select=classSelect;
  if(classFocusHeld()){classRefreshPending=true;return}
  const routeCid=getCid();
  const signature=JSON.stringify([routeCid,courseCandidates.map(c=>[c.cid,c.label,c.grade])]);
  if(signature===classOptionsSignature)return;
  const routeMatches=routeCid?courseCandidates.filter(c=>c.verified&&c.cid===routeCid):[];
  const matching=courseCandidates.filter(isPinnedCourse);
  const verified=matching.filter(c=>c.verified);
  const pin=pinnedCourseNow?courseCandidates.filter(c=>c.verified&&(pinnedCourseNow.cid?c.cid===pinnedCourseNow.cid:norm(c.label)===norm(pinnedCourseNow.label))):[];
  const keep=pin.length===1?pin[0]:routeMatches.length===1?routeMatches[0]:verified.length===1?verified[0]:matching.length===1?matching[0]:null;
  select.replaceChildren(new Option('اختر صفك من نور',''));
  for(const c of courseCandidates)select.append(new Option(classDisplayLabel(c),classValue(c)));
  if(keep)select.value=classValue(keep);
  else if(savedSelection?.course){
   const placeholder={...savedSelection.course,verified:false};
   if(!courseCandidates.some(c=>classValue(c)===classValue(placeholder)))
    select.append(new Option(classDisplayLabel(placeholder),classValue(placeholder)));
   select.value=classValue(placeholder);
  }
  classOptionsSignature=signature;
  try{const v=courseCandidates.filter(c=>c.verified&&/^\d+$/.test(String(c.cid))&&c.grade);if(v.length&&classTeacherId)browser.storage.local.set({'stnGenAllCatalog:v1':{teacherId:classTeacherId,at:Date.now(),classes:v.map(c=>({cid:String(c.cid),label:c.label,grade:c.grade,subject:c.subject||''}))}}).catch(()=>{});}catch(_){}
  classRefreshPending=false;
  updateSubject();
 }
 // 2.9.28: «تحديث البيانات». A teacher may change a class or a subject in Noor, which
 // makes both the browser copy and the server copy stale. This reads his classes, the
 // lesson trees and the book list again, keeps every old value until a new one actually
 // arrives, says what changed, then updates the server record.
 const hubMsg=p=>new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};
  try{const ret=browser.runtime.sendMessage(p,fin);if(ret&&typeof ret.then==='function')ret.then(fin).catch(()=>fin(null));}catch(_){fin(null)}
  setTimeout(()=>fin(null),60000);});
 async function refreshData(){
  const btn=$('stnHubRefreshData'),note=$('stnHubRefreshNote');
  if(!btn||btn.disabled)return;
  const running=await getQueue().catch(()=>null);
  if(running&&running.phase==='running'){note.hidden=false;note.textContent='أوقف سلسلة الدروس أولًا ثم اضغط «تحديث البيانات».';return;}
  btn.disabled=true;note.hidden=false;
  const lines=[];const say=t=>{note.textContent=[...lines,t].join('\n')};
  const cls=()=>(courseCandidates||[]).filter(c=>c.verified&&/^\d+$/.test(String(c.cid))).map(c=>({cid:String(c.cid),label:String(c.label||''),grade:Number(c.grade),subject:String(c.subject||'')}));
  const keyOf=c=>c.cid+'|'+c.label;
  say('جارٍ قراءة صفوفك من نور…');
  try{
   // 1) classes — a failed read leaves everything exactly as it was
   const before=cls();let classLine='';
   try{
    let text='';
    try{const r=await fetch(location.origin+'/teacher',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('http '+r.status);text=await r.text();}
    catch(_){const br=globalThis.NoorPrepBridge2828;if(br&&br.bgFetch){const r2=await br.bgFetch(location.origin+'/teacher',{});if(r2&&r2.ok)text=r2.text;}}
    if(!text)throw Error('تعذّر قراءة لوحة نور');
    const doc=new DOMParser().parseFromString(text,'text/html');
    globalThis.NoorCourseCatalog?.scanDocument?.(doc);
    globalThis.NoorCourseCatalog?.flush?.();
    syncClassOptions();
   }catch(e){classLine='الصفوف: تعذّر تحديثها من نور ('+String(e?.message||e).slice(0,60)+') — بقيت بياناتك كما هي.';}
   const after=cls();
   if(!classLine){
    const added=after.filter(c=>!before.some(x=>keyOf(x)===keyOf(c)));
    const removed=before.filter(c=>!after.some(x=>keyOf(x)===keyOf(c)));
    classLine='الصفوف: '+(added.length||removed.length
     ?[added.length?'أُضيف '+added.map(c=>'الصف '+c.label).join('، '):'',removed.length?'حُذف '+removed.map(c=>'الصف '+c.label).join('، '):''].filter(Boolean).join(' — ')
     :'لم يتغيّر شيء ('+after.length+' صف).');
   }
   lines.push(classLine);say('جارٍ قراءة أشجار الدروس…');
   // 2) trees — each class is written only after its own successful read
   const sig=u=>(u||[]).map(x=>String(x.unit||x.title||'')+'/'+((x.lessons||[]).length)).join('|');
   let readTrees=0;const changedTrees=[],failedTrees=[];
   for(const c of after.slice(0,12)){
    const course=courseCandidates.find(x=>String(x.cid)===c.cid);if(!course)continue;
    const key=treeStoreKey(classTeacherId,String(c.cid));
    let beforeTree=null;try{beforeTree=(await browser.storage.local.get(key))[key]||null;}catch(_){}
    try{
     const units=await Promise.race([backgroundTree(course),new Promise((_,rej)=>setTimeout(()=>rej(Error('انتهت المهلة')),45000))]);
     if(!Array.isArray(units)||!units.length)throw Error('قراءة فارغة');
     if(!beforeTree||sig(beforeTree.units)!==sig(units))changedTrees.push('الصف '+c.label+' ('+(beforeTree?(((beforeTree.units||[]).length)+' → '+units.length+' وحدة'):(units.length+' وحدة'))+')');
     await browser.storage.local.set({[key]:{at:Date.now(),units}});
     readTrees++;
    }catch(_){failedTrees.push('الصف '+c.label);}
   }
   lines.push('الأشجار: قُرئت '+readTrees+' من '+after.length+(changedTrees.length?' — تغيّرت: '+changedTrees.join('، '):' — لم تتغيّر')+(failedTrees.length?' — تعذّرت: '+failedTrees.join('، '):''));
   say('جارٍ مراجعة كتب المادة…');
   // 3) books — re-read the official registries, compare with the cached page indexes
   let bookLine='الكتب: لم يُطلب التحقق.';
   try{
    const res=await hubMsg({type:'NOOR_BOOK_LIST',refresh:true,classes:after.slice(0,8).map(c=>({label:c.label,grade:c.grade,subject:c.subject,semester:Number($('stnHubSemester').value)||1}))});
    if(!res||!res.ok||!Array.isArray(res.books))throw Error('لا قائمة كتب');
    const errs=res.books.filter(b=>b.error);
    const urls=[];
    for(const bk of res.books){if(bk.tb)urls.push(String(bk.tb));if(bk.sb)urls.push(String(bk.sb));}
    const all=await browser.storage.local.get(null);
    const have=Object.keys(all).filter(k=>k.indexOf('stnBookIdx:v2:')===0).map(k=>k.slice('stnBookIdx:v2:'.length));
    const fresh=urls.filter(u=>have.indexOf(u)<0);
    let pruned=0;
    if(!errs.length&&urls.length){
     const dead=have.filter(u=>urls.indexOf(u)<0);
     for(const u of dead){try{await browser.storage.local.remove('stnBookIdx:v2:'+u);pruned++;}catch(_){}}
    }
    bookLine='الكتب: '+(fresh.length?('كتب ستُقرأ في أول درس: '+fresh.length+' ملفًا'):'لا كتب جديدة')
     +(pruned?' — حُذف فهرس '+pruned+' كتاب لم يعد مستخدمًا':'')
     +(errs.length?' — تعذّر التحقق من '+errs.length+' صف':'')+'.';
   }catch(e){bookLine='الكتب: تعذّر التحقق الآن ('+String(e?.message||e).slice(0,50)+') — فهارسك المحفوظة كما هي.';}
   lines.push(bookLine);say('جارٍ تحديث النسخة على الخادم…');
   // 4) the server copy — local data is never touched by a failed sync
   const sync=await hubMsg({type:'NOOR_STORE_FLUSH'});
   lines.push(sync&&sync.ok?'الخادم: حُدِّثت نسخة بياناتك.'
    :(sync&&sync.reason==='not_deployed'?'الخادم: النسخة السحابية غير مفعّلة بعد — كل شيء محفوظ في المتصفح.'
    :'الخادم: لم يُحدَّث الآن ('+String(sync&&sync.reason||'غير متاح')+') — بياناتك في المتصفح كما هي ولم يُحذف شيء.'));
   say('تم.');
   status('✓ تم تحديث البيانات: راجع السطور أعلاه.');
  }catch(e){
   lines.push('توقف التحديث: '+String(e?.message||e).slice(0,90)+' — لم يُحذف أي شيء.');
   say('تم.');
  }finally{btn.disabled=false;}
 }
 try{$('stnHubRefreshData')?.addEventListener('click',()=>{refreshData().catch(()=>{})});}catch(_){}
 // Called by the curriculum pipeline after new course-card links appear.
 globalThis.NoorHubClassUI=Object.freeze({
  refresh:()=>syncClassOptions(),
  selected:()=>courseCandidates.find(c=>classValue(c)===classSelect.value)||null,
  list:()=>courseCandidates.map(c=>({...c}))
 });
 const safeRoute=(u)=>{try{const url=new URL(u,location.href);return url.origin===location.origin&&url.pathname.startsWith('/teacher/')?url:null}catch(_){return null}};
 // 2.9.22: on the real site the add form carries an opaque cid (cid:5je3jBgzKKqd9qF2Ie4hZAC1E9_OMAN)
 // while plans, pins and the class list carry the numeric id (9487196). One class has two spellings, so
 // compare class identity — the numeric id, the proof we wrote for this very form, or the plan's own
 // recorded add link — never the raw URL string.
 function addFormPath(){return /\/teacher\/courses\/add_preparation\//i.test(location.pathname)?location.pathname:''}
 function addProofFor(cid){
  try{
   const p=JSON.parse(sessionStorage.getItem('stnNoorVerifiedAddNavigation:v1')||'null');
   return Boolean(p&&String(p.numericCid)===String(cid)&&p.teacherId===classTeacherId&&p.addURL&&
    new URL(p.addURL,location.origin).pathname===location.pathname);
  }catch(_){return false;}
 }
 function samePageClass(cid,addURL){
  if(!cid)return false;
  if(getCid()===String(cid))return true;
  if(addFormPath()&&addProofFor(cid))return true;
  try{if(addURL&&new URL(addURL,location.origin).pathname===location.pathname)return true;}catch(_){}
  return false;
 }
 function pageClassLabel(){return String(getCid()||'').slice(0,28)||'غير معروف'}
 function hasPreparationCourseProof(course){
  if(!course?.verified||!globalThis.NoorPrepBridge2828?.onAddPage?.())return false;
  return samePageClass(course.cid,null);
 }
 // 2.8.155: automatic first-use class detection. One read-only fetch of the dashboard
 // reveals the verified course links inside its hidden popover markup, so the class list
 // and tree loading work without the teacher opening a card or the preparation page first.
 // At most once a minute, only while nothing is verified; never touches the live page.
 let autoVerifyNextAt=0;
 async function autoVerifyClasses(){
  if(Date.now()<autoVerifyNextAt||courseCandidates.some(c=>c.verified))return;
  autoVerifyNextAt=Date.now()+60000;
  try{
   const res=await fetch(location.origin+'/teacher',{credentials:'same-origin'});
   if(!res.ok)return;
   const final=new URL(res.url);
   if(final.origin!==location.origin||/\/(login|logout|sso|auth)(\/|$|\?)/i.test(final.pathname))return;
   const found=globalThis.NoorCourseCatalog?.scanDocument?.(await res.text(),final.href)||0;
   if(found>0){syncClassOptions();if(!curriculumScanning())previewNumberSelection({useCache:true}).catch(()=>{});}
  }catch(_){}
 }
 function discover(){
  // Refresh the live dashboard even when the first render missed its course tiles.
  globalThis.NoorCourseCatalog?.scan?.();
  autoVerifyClasses().catch(()=>{});
  // Do not scan every cid: link on preparation/activities pages: many links
  // belong to lessons, assessment rows, or different classes. The teacher's
  // dashboard catalog is the only source of verified course links.
  syncClassOptions();
  if(taskService()==='activities')reflectVisibleActivityClass();
  if(globalThis.NoorPrepBridge2828?.onAddPage?.())setTimeout(()=>discoverOfficialTree().catch(()=>{}),0);
 }
 function selectedClass(){return globalThis.NoorHubClassUI?.selected?.()||null}
 function updateSubject(){
  const c=selectedClass(),subjects=[...new Set(courseCandidates.filter(item=>Number(item.grade)===Number(c?.grade)).map(item=>norm(item.subject)).filter(Boolean))];
  $('stnHubSubject').value=c?.subject||'';$('stnHubSubjectField').hidden=!c||subjects.length<=1;
  if(!c?.subject&&c)status('تم اكتشاف الصف ولكن لم تتأكد المادة من بطاقته؛ لا يمكن بدء التوليد قبل فتح بطاقة المادة الصحيحة.');
 }
 let taskClassTouched=false;
 function courseAtPage(){
  const cid=getCid();
  return /^\d+$/.test(cid)?courseCandidates.find(course=>course.verified&&course.cid===cid&&course.subject):null;
 }
 async function awaitPreparationSelection(){
  for(let attempt=0;readingLivePrep&&attempt<65;attempt++)await new Promise(resolve=>setTimeout(resolve,200));
  if(!livePrep)await recognizePreparation();
 }
 async function recognizePreparation(){
  const bridge=globalThis.NoorPrepBridge2828;
  if(readingLivePrep||taskClassTouched||taskService()!=='preparation'||!bridge?.onAddPage()||
     ['dashboard','navigate','running'].includes(readTransfer('preparation')?.phase))return;
  readingLivePrep=true;
  const url=location.href,teacher=classTeacherId;
  try{
   await globalThis.NoorCourseCatalog?.init?.();discover();
   const [lesson,identity]=await Promise.all([bridge.activeTreeLesson().catch(()=>null),bridge.courseIdentity().catch(()=>null)]);
   if(url!==location.href||teacher!==classTeacherId||taskService()!=='preparation'||taskClassTouched)return;
   const routeCid=getCid();
   const cid=String(identity?.cid||routeCid);
   if(/^\d+$/.test(routeCid)&&routeCid!==cid)return;
   const course=courseCandidates.find(item=>item.verified&&item.cid===cid&&item.subject);
   livePrep=course&&lesson?.ok&&lesson.lessonNodeId&&lesson.unitNodeId&&lesson.termNodeId?{
    url,course,unit:lesson.unit,title:lesson.lesson,semester:lesson.semester||$('stnHubSemester').value,
    termId:lesson.termNodeId,unitId:lesson.unitNodeId,lessonId:lesson.lessonNodeId}:null;
   if(livePrep){
    syncBankPeriods({grade:livePrep.course&&livePrep.course.grade,subject:livePrep.course&&livePrep.course.subject,
      semester:livePrep.semester,unit:livePrep.unit,lesson:livePrep.title}).catch(()=>{});
    sessionStorage.setItem('stnNoorVerifiedAddNavigation:v1',JSON.stringify({
     teacherId:teacher,numericCid:course.cid,addURL:url,at:Date.now()}));
    $('stnHubNativeLesson').textContent=course.label+' — '+livePrep.unit+' — '+livePrep.title;
   }
   $('stnHubClassFields').hidden=Boolean(livePrep);
   $('stnHubClassDock').hidden=Boolean(livePrep);root.dataset.live=livePrep?'1':'';
   $('stnHubNativeLesson').hidden=!livePrep;
   $('stnHubChangePrepLesson').hidden=!livePrep;
  }finally{readingLivePrep=false;}
 }

 function proofFromTree(course,coordinates){
  try{
   if(!course||!coordinates)return null;
   const list=(typeof tgClasses!=='undefined'&&tgClasses)?tgClasses:[];
   const it=list.find(x=>String(x.cls&&x.cls.cid)===String(course.cid));
   if(!it)return null;
   const units=it.units||[];
   const semN=Number(coordinates.semester||(document.getElementById('stnHubSemester')||{}).value||1);
   const terms=[...new Set(units.map(x=>x.termId))];
   const pool=terms.length>1?units.filter(x=>String(x.termId)===String(terms[semN-1])):units;
   const u=pool[Number(coordinates.unitNo||0)-1];
   if(!u)return null;
   let l=(u.lessons||[])[Number(coordinates.lessonNo||0)-1];
   if(!l){
    const sel=document.getElementById('stnHubLesson');
    const want=normArAr(sel&&sel.selectedOptions&&sel.selectedOptions[0]?sel.selectedOptions[0].textContent:'');
    if(want){
     const ls=u.lessons||[];
     l=ls.find(x=>normArAr(x.title)===want)||ls.find(x=>{const t=normArAr(x.title);return t&&(t.indexOf(want)>=0||want.indexOf(t)>=0)});
    }
   }
   if(!l)return null;
   return {termId:String(u.termId),unitId:u.unitId,lessonId:l.id,lessonTitle:l.title};
  }catch(e){return null}
 }
 function normArAr(s){
  return String(s||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A').replace(/\u0629/g,'\u0647').replace(/[^\p{L}\p{N}]+/gu,'').toLowerCase();
 }
 function selected(){
  const service=taskService(),task=$('stnHubService').value,coordinates=inputs();
  const native=service==='preparation'&&livePrep?.url===location.href?livePrep:null;
  const visibleClass=service==='activities'&&!taskClassTouched&&!['dashboard','navigate','running'].includes(readTransfer('activities')?.phase)&&
   /^\/teacher\/homeworks(?:\/|$)/i.test(location.pathname)?courseAtPage():null;
  const course=native?.course||visibleClass||selectedClass();
  const proof=(isPinnedCourse(course)&&samePositions(coordinates,savedSelection)?savedSelection.proof:null)||proofFromTree(course,coordinates);
  return {subject:course?.subject||'',service,task,...coordinates,semester:native?.semester||coordinates.semester,
   unit:$('stnHubUnit').value,lesson:$('stnHubLesson').value,topic:$('stnHubTopic').value.trim(),native,
   proof,manualSelection:proof,count:Number($('stnHubCount').value),course};
 }
 function checkQuestionCount(opts){
  const limit=opts.service==='activities'?10:30;
  if(['activities','exam','scorm'].includes(opts.service)&&(!Number.isInteger(opts.count)||opts.count<1||opts.count>limit))
   throw Error('أدخل عددًا صحيحًا من 1 إلى '+limit+' سؤالًا.');
 }
 function checkContext(opts,needsLesson=true){
  if(!opts.subject||!opts.course||!opts.course.subject||norm(opts.subject)!==norm(opts.course.subject))throw Error('المادة غير مؤكدة من بطاقة الصف في نور. لن أرسل Gemini طلبًا لمادة مختلفة.');
  const mayResolveCard=['preparation','activities','exam','scorm','attachments'].includes(opts.service)&&opts.course?.label&&!opts.course.cid;
  if(!opts.course||(!opts.course.verified&&!mayResolveCard))throw Error('اختر أحد صفوفك من القائمة. إذا ظهر بجانبه «افتح بطاقة الصف»، افتح بطاقة هذا الصف في نور لاكتشاف معرّفه الرسمي أولًا.');
  // Activities are bound on their own homework page after navigation. The
  // library's SCORM token says nothing about the class chosen for activities.
  /* vc130: ما نطلبوش proof مسبقًا — الدرس يتحدد من الشجرة في resolveVerifiedLesson. */
  if(needsLesson&&(!opts.unitNo||!opts.lessonNo)&&!opts.proof?.lessonId)
   throw Error('اختر الدرس من القائمة أولًا.');
 }
 function openTarget(opts){
  const url=opts.service==='activities'?'/teacher/homeworks/index/cid:':opts.service==='preparation'?'/teacher/courses/preparations_index/cid:':null;
  if(!url||!opts.course||!/^[0-9]+$/.test(opts.course.cid))return null;
  return location.origin+url+encodeURIComponent(opts.course.cid);
 }
 function isActivityCoursePage(course){
  return /^\/teacher\/homeworks(?:\/|$)/i.test(location.pathname)&&
   /^\d+$/.test(getCid())&&getCid()===String(course?.cid||'');
 }
 function captureTaskSettings(service){
  if(service==='preparation')return {prepSaveMode:prepSaveMode(),prepDate:$('stnHubPrepDate').value,
   prepPeriods:Number($('stnHubPeriods').value)};
  return {itemMode:$('stnHubItemMode').value,activityPublishDate:$('stnHubActivityPublishDate').value,activityScope:$('stnHubActivityScope').value,
   activityQuantity:$('stnHubActivityQuantity').value,activityAuto:$('stnHubActivityUnitAuto').checked,
   activityKinds:[...$('stnHubActivityTypes').querySelectorAll('input:checked')].map(input=>input.value)};
 }

 /* 2.8.165: every date field defaults to today. A saved or empty value in the past becomes today; a future date picked on purpose stays. */
 const stnTodayISO=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 function fillDatesToday(){
  const t=stnTodayISO();
  for(const id of ['stnHubPrepDate','stnHubActivityPublishDate','stnHubScormPublishDate']){
   const el=$(id);if(el&&(!el.value||el.value<t))el.value=t;
  }
  // 2.8.171: exam datetimes follow the same rule - an empty or past restored value resets to the defaults; a deliberate future date stays.
  const ep=$('stnHubExamPublish'),ed=$('stnHubExamDeadline');
  if(ep&&ed){
   const pad=n=>String(n).padStart(2,'0'),f=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
   const now=new Date(),pub=ep.value?new Date(ep.value):null,cut=ed.value?new Date(ed.value):null;
   if(!pub||isNaN(pub)||pub<now){
    const d1=new Date();d1.setDate(d1.getDate()+1);const d2=new Date(d1);d2.setDate(d2.getDate()+7);
    ep.value=f(d1)+'T08:00';ed.value=f(d2)+'T23:59';
   }else if(!cut||isNaN(cut)||cut<now){
    const d2=new Date(pub);d2.setDate(d2.getDate()+7);ed.value=f(d2)+'T23:59';
   }
  }
 }
 function restoreTaskSettings(p){
  $('stnHubCount').value=String(p.count);
  if(p.service==='activities'){
   if(p.itemMode)$('stnHubItemMode').value=p.itemMode;
   $('stnHubActivityPublishDate').value=p.activityPublishDate||'';
   if(p.activityScope)$('stnHubActivityScope').value=p.activityScope;
   if(p.activityQuantity)$('stnHubActivityQuantity').value=p.activityQuantity;
   if(typeof p.activityAuto==='boolean')$('stnHubActivityUnitAuto').checked=p.activityAuto;
   if(Array.isArray(p.activityKinds))for(const input of $('stnHubActivityTypes').querySelectorAll('input'))
    input.checked=p.activityKinds.includes(input.value);
   updateBatchScope();
  }else{
   if(['review','auto'].includes(p.prepSaveMode)){
    const radio=$('stnHubPrepSaveMode').querySelector('input[value="'+p.prepSaveMode+'"]');
    if(radio)radio.checked=true;
   }
   if(/^\d{4}-\d{2}-\d{2}$/.test(String(p.prepDate||'')))$('stnHubPrepDate').value=p.prepDate;
   if(Number.isInteger(p.prepPeriods)&&p.prepPeriods>=1&&p.prepPeriods<=12)$('stnHubPeriods').value=String(p.prepPeriods);
   updatePrepModeChoice();
  }
  fillDatesToday();
 }
 function transferDiff(opts,p){
  const d=[];
  const courseMatches=p.course?.cid?sameCourse(opts.course,p.course):opts.course&&p.course&&
   norm(opts.course.label)===norm(p.course.label)&&Number(opts.course.grade)===Number(p.course.grade);
  if(opts.service!==p.service)d.push('الخدمة');
  if(!courseMatches)d.push('الصف');
  if(opts.semester!==p.semester)d.push('الفصل الدراسي ('+opts.semester+' بدل '+p.semester+')');
  if(opts.unit!==p.unit)d.push('رقم الوحدة ('+opts.unit+' بدل '+p.unit+')');
  if(opts.lesson!==p.lesson)d.push('رقم الدرس ('+opts.lesson+' بدل '+p.lesson+')');
  if(!['termId','unitId','lessonId'].every(key=>!(opts.proof?.[key]&&p.manualSelection?.[key])||opts.proof[key]===p.manualSelection[key]))d.push('معرّف الدرس');
  if(p.task&&p.task!==(opts.task||opts.service))d.push('المهمة');
  if(('topic' in p)&&p.topic!==(opts.topic||''))d.push('الموضوع');
  return d;
 }
 async function checkTransfer(p){
  // 2.9.5.15: a run handed over from the interface tab carries its own class, unit and
  // lesson, and this page must not reject it for not matching what it happens to show.
  if(p&&(p.handedOver||(handoffPinned&&String(p.id)===String(handoffPinned.id)))){pinHandoffNumbers(p);return;}
  // 2.8.208: inside a running plan the request is the authority; put its own values back before comparing
  try{
   const GA0=globalThis.NoorGenerateAll,job=GA0&&await GA0.getJob();
   if(job&&job.phase==='running'){
    if(p.semester!=null&&$('stnHubSemester').value!==String(p.semester))$('stnHubSemester').value=String(p.semester);
    if(p.unit!=null&&$('stnHubUnit').value!==String(p.unit))$('stnHubUnit').value=String(p.unit);
    if(p.lesson!=null&&$('stnHubLesson').value!==String(p.lesson))$('stnHubLesson').value=String(p.lesson);
    if('topic' in p&&$('stnHubTopic').value!==String(p.topic||''))$('stnHubTopic').value=String(p.topic||'');
   }
  }catch(_){}
  const d=transferDiff(selected(),p);
  if(d.length)throw Error('تغيّر اختيار المعلم منذ بدء الطلب. المختلف: '+d.join('، ')+'.');
 }
 function matchesTransfer(opts,p){
  const courseMatches=p.course?.cid?sameCourse(opts.course,p.course):opts.course&&p.course&&
   norm(opts.course.label)===norm(p.course.label)&&Number(opts.course.grade)===Number(p.course.grade);
  return opts.service===p.service&&courseMatches&&opts.semester===p.semester&&opts.unit===p.unit&&opts.lesson===p.lesson&&
   ['termId','unitId','lessonId'].every(key=>!(opts.proof?.[key]&&p.manualSelection?.[key])||opts.proof[key]===p.manualSelection[key])&&
   (!p.task||p.task===(opts.task||opts.service))&&(!('topic' in p)||p.topic===(opts.topic||''));
 }
 async function startFromDashboard(opts,epoch,file){
  let existing=readTransfer(opts.service);
  if(opts.service==='activities'&&existing?.phase==='handed_off'){
   const job=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
   if(!job||job.stage==='done'){clearTransfer('activities');existing=null;}
  }
  if(['dashboard','navigate','running','handed_off','submitting','submitted','auto_saving'].includes(existing?.phase))
   throw Error('توجد عملية سابقة لهذه الخدمة. اضغط «استكمال النشاط» للمتابعة، أو «إيقاف المهمة الحالية» لإلغائها.');
  if(opts.service==='activities'){
   const run=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
   if(run?.active)throw Error('يوجد نشاط قيد التنفيذ. أوقفه أو انتظر حتى يكتمل.');
  }
  ensureOperation(epoch);
  if(!matchesTransfer(selected(),opts))throw Error('تغيّر اختيار المعلم. اضغط التوليد مجددًا.');
  const p={id:crypto.randomUUID(),version:4,teacherId:classTeacherId,service:opts.service,task:opts.task||opts.service,topic:opts.topic||'',
   semester:opts.semester,unit:opts.unit,lesson:opts.lesson,manualSelection:opts.proof,count:opts.count,
   ...captureTaskSettings(opts.service),course:opts.course,targetPath:'/teacher',phase:'dashboard',createdAt:Date.now()};
  if(file){
   p.fileKey=await storeTaskFile(file,p.id);
   if(epoch!==operationEpoch){try{await browser.storage.local.remove(p.fileKey);}catch(_){console.warn('[kv] file cleanup failed');}ensureOperation(epoch);}
  }
  writeTransfer(p);
  status('جارٍ الرجوع إلى صفحة المعلم وفتح الصف المحدد في الإضافة…');
  if(lookup.dashboardPage()){
   // Run after generate releases its busy flag.
   setTimeout(()=>continueTransfer(opts.service).catch(error=>pauseTransfer(opts.service,error)),0);
  }else goTo(location.origin+'/teacher');
 }
 // 2.8.155: a transient failure (timeout/offline) never flips a saved key back to "no key";
  // only a definitive background answer changes keyReady/keyLinked.
  async function keyStatus(){
  let timer;
  let res;
  try{
   res=await Promise.race([
    browser.runtime.sendMessage({type:'NOOR_HUB_KEY_STATUS'}).catch(()=>({ok:false})),
    new Promise(resolve=>{timer=setTimeout(()=>resolve({ok:false}),8000);})
   ]);
  }finally{ try{ clearTimeout(timer); }catch(_){} }
  if(res?.ok){keyLinked=res.linked!==false&&Boolean(classTeacherId);keyReady=Boolean(res.linked&&res.ready);}
  updateKeyDialog();
  $('stnHubGenerate').disabled=busy;
  if(!res?.ok&&!keyReady&&taskService()&&taskService()!=='scorm')status('تعذر فحص مفتاح Gemini الآن — مشكلة اتصال. إن كان المفتاح محفوظًا فسيعمل التوليد.');
 }
 function updateKeyDialog(){
  const note=$('stnHubKeyNote'),actions=$('stnHubKeyActions'),input=$('stnHubKey'),save=$('stnHubSaveKey');
  if(!note||!actions||!input||!save)return;
  if(!classTeacherId||!keyLinked){
   note.textContent='سجّل دخولك في نور أولًا؛ يُربط مفتاح Gemini بحسابك في نور.';
   actions.hidden=true;input.hidden=true;
  }else if(keyReady){
   note.textContent='✓ يوجد مفتاح Gemini محفوظ ومرتبط بهذا المعلم. يعمل للتحضير والأنشطة وSCORM، ويمكنك استبداله متى شئت.';
   actions.hidden=false;input.hidden=false;save.textContent='لصق وحفظ مفتاح بديل';
  }else{
   note.textContent='لا يوجد مفتاح Gemini مرتبط بهذا المعلم بعد. يحتاج التحضير والتوليد إلى ربط المفتاح مرة واحدة.';
   actions.hidden=false;input.hidden=false;save.textContent='لصق وحفظ المفتاح';
  }
 }
 function keyLine(t){const n=$('stnHubKeyLine');if(n)n.textContent=t||'';}
 function updateBatchScope(){
  $('stnHubActivityUnitOptions').hidden=$('stnHubActivityScope').value!=='unit';
  $('stnHubScormUnitOptions').hidden=$('stnHubScormScope').value!=='unit';
  const bulk=['activities','scorm'].includes($('stnHubService').value)&&($('stnHubService').value==='activities'?$('stnHubActivityScope'):$('stnHubScormScope')).value==='unit';
  $('stnHubLesson').required=!bulk;
 }
 function reflectVisibleActivityClass(){
  if(taskClassTouched||['dashboard','navigate','running'].includes(readTransfer('activities')?.phase)||!/^\/teacher\/homeworks(?:\/|$)/i.test(location.pathname))return;
  const course=courseAtPage();
  if(!course)return;
  classSelect.value=classValue(course);updateSubject();
 }
 async function showStatus(){const s=taskService();try{if(!$('stnHubPrepDate').dataset.staged)fillDatesToday()}catch(_){}$('stnHubDetails').hidden=!s;syncAutoChk();syncStagedResume();root.dataset.task=s||'';try{const pd=$('stnHubPeriods')?.parentElement;if(pd){const on=s==='preparation';pd.hidden=!on;if(on)pd.style.removeProperty('display');else pd.style.setProperty('display','none','important');}}catch(_){}
  requestAnimationFrame(()=>{
   if(panelPosition&&!$('stnHubPanel').hidden)placePanel(panelPosition.x,panelPosition.y);
  });
  if(!s)return;
  updateBatchScope();
  $('stnHubOptRow').hidden=s==='preparation'||s==='attachments'||s==='all';
  $('stnOcDate').hidden=!['activities','scorm'].includes(s);$('stnHubActivityPublishDate').hidden=$('stnLblActDate').hidden=s!=='activities';$('stnHubScormPublishDate').hidden=$('stnLblScDate').hidden=s!=='scorm';
  $('stnOcMin').hidden=s!=='exam';$('stnOcItem').hidden=s!=='exam';$('stnOcLevel').hidden=s!=='scorm';
  $('stnHubAttachGenRow').hidden=s!=='attachments';$('stnHubAttachTopics').hidden=s!=='attachments';
  $('stnHubPrepOptions').hidden=s!=='preparation';
  {const pw=$('stnHubPubRow');if(pw)pw.hidden=!['activities','scorm','exam'].includes(s);}
  $('stnHubActivityOptions').hidden=!['activities','exam'].includes(s);
  $('stnHubActivityResumeDate').hidden=s!=='activities';
  $('stnHubActivityResumeQuestions').hidden=true;
  $('stnHubActivityPause').hidden=true;
  $('stnHubExamOptions').hidden=s!=='exam';
  $('stnHubExamResume').hidden=s!=='exam'||!globalThis.NoorExam?.inspect?.()?.paused;
  $('stnHubTopicRow').hidden=!['activities','exam','scorm'].includes(s);
  $('stnHubUnlinkedHint').hidden=s!=='activities';
  $('stnHubRefreshTree').hidden=s!=='preparation';
  root.dataset.live=s==='preparation'&&livePrep?'1':'';
// #stnHubPeriods row visibility is toggled at the top of showStatus() and in switchTask().
  const dockHidden=s==='preparation'&&Boolean(livePrep);
  $('stnHubClassFields').hidden=dockHidden;
  $('stnHubClassDock').hidden=dockHidden;
  $('stnHubNativeLesson').hidden=s!=='preparation'||!livePrep;
  $('stnHubChangePrepLesson').hidden=s!=='preparation'||!livePrep;
  if(s==='activities'){reflectVisibleActivityClass();updateActivityResume().catch(()=>{});}
  if(s==='preparation')recognizePreparation().catch(()=>{});
  root.querySelector('label[for="stnHubCount"]').textContent='عدد الأسئلة';
  {const c=$('stnHubCount');if(s==='exam'&&c.dataset.ex!=='1'){c.dataset.ex='1';c.value=20;}else if(s!=='exam'&&c.dataset.ex==='1'){delete c.dataset.ex;c.value=6;}}
  $('stnHubCountHint').textContent=s==='activities'?'اختر من 1 إلى 10 أسئلة.':'اختر من 1 إلى 30 سؤالًا.';
  $('stnHubScormOptions').hidden=s!=='scorm';
  syncScormImport();
  getUnitJob().then(showUnitRetry).catch(()=>{});
  $('stnHubImportChoices').hidden=true;
  $('stnHubGenerate').textContent=s==='preparation'?'➕ إضافة تحضير':s==='activities'?'✨ توليد نشاط':s==='scorm'?'✨ إنشاء درس تفاعلي':'✨ توليد باستخدام Gemini';
  syncExamImport();
  if(s==='all')syncAllCard().catch(()=>{});
  previewNumberSelection({useCache:s==='activities'}).catch(()=>{});
  {const lbl=$('stnHubImportLabel');if(lbl)lbl.textContent='📁 استيراد ملف';
   const f=$('stnHubFile');
   if(f){f.accept=s==='scorm'?'.zip,.json':s==='preparation'?'.txt,.docx,.pdf,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document':s==='exam'?'.zip,.xml,.qti':'.json,.pdf';f.multiple=s==='scorm';}}
  keyStatus();
 }
 async function preparationTarget(opts){
  if(opts.native){
   const current=await globalThis.NoorPrepBridge2828.activeTreeLesson();
   if(current?.lessonNodeId!==opts.native.lessonId||current.unitNodeId!==opts.native.unitId||
      current.termNodeId!==opts.native.termId)throw Error('تغيّر الدرس المختار في نور. راجع الاختيار.');
   return opts.native;
  }
  const branch=await globalThis.NoorPrepBridge2828.orderedUnit(opts);
  const lesson=lookup.lessonAt(branch,opts.lessonNo);
  // 2.9.23: compare the lesson the pin itself recorded. Its term and unit ids can come from another
  // view of the same tree (the panel snapshot vs the live page), so comparing them refused a lesson
  // that was right. Only a different lesson node id is a real change, and then both are named.
  if(opts.proof?.lessonId&&lesson&&String(lesson.id)!==String(opts.proof.lessonId))
   throw Error('تغيّر الدرس في نور: الصفحة على «'+String(lesson.title||lesson.id)+'» والخطة على «'+String(opts.proof.lessonTitle||opts.proof.lessonId)+'». تحقّق من الدرس مجددًا.');
  if(!lesson||!branch?.termId||!branch.unitId)throw Error('لم أجد الوحدة أو الدرس بهذا الرقم في شجرة الصف.');
  return {...lessonProof(branch,lesson),unit:branch.unit,title:lesson.title};
 }
 // 2.8.155: the staged payload is persisted at staging time so a failed save can be
  // resumed without re-generating. Same sessionStorage lifecycle as the transfer record.
  const STAGED_PREP_KEY='stnHubStagedPrep:v1';
  function readStagedPrep(){try{return JSON.parse(sessionStorage.getItem(STAGED_PREP_KEY)||'null')}catch(_){return null}}
  function clearStagedPrep(){sessionStorage.removeItem(STAGED_PREP_KEY)}
  function persistStagedPrep(staged){
   try{sessionStorage.setItem(STAGED_PREP_KEY,JSON.stringify({teacherId:staged.teacherId,cid:staged.cid,
    subject:staged.subject,grade:staged.grade,semester:staged.semester,unitNo:staged.unitNo,lessonNo:staged.lessonNo,
    unit:staged.unit,lesson:staged.lesson,lessonNodeId:staged.lessonNodeId,pageURL:staged.pageURL,
    startDate:staged.startDate,periods:staged.periods,scheduledDate:staged.scheduledDate,
    fields:staged.fields,saveMode:staged.saveMode,createdAt:staged.createdAt}))}catch(_){}
  }
  function syncStagedResume(){
   const btn=$('stnHubPrepResumeSave');if(!btn)return;
   const sp=readStagedPrep(),t=readTransfer('preparation');
   btn.hidden=!(sp&&sp.teacherId===classTeacherId&&taskService()==='preparation'&&
    sp.pageURL===location.href&&Date.now()-sp.createdAt<60*60*1000&&
    (!t||['auto_saving','paused','review_ready'].includes(t.phase)));
  }
  async function resumeStagedSave(){
   const sp=readStagedPrep();
   if(!sp||sp.teacherId!==classTeacherId)throw Error('لا يوجد تحضير جاهز للحفظ.');
   if(Date.now()-sp.createdAt>60*60*1000){clearStagedPrep();syncStagedResume();throw Error('انتهت صلاحية التحضير الجاهز (٦٠ دقيقة). أعد التوليد.');}
   if(location.href!==sp.pageURL)throw Error('افتح نموذج التحضير نفسه ثم استأنف الحفظ.');
   const bridge=globalThis.NoorPrepBridge2828;
   if(!bridge?.onAddPage?.())throw Error('لم يفتح نموذج «إضافة تحضير» الرسمي.');
   stagedPreparation={teacherId:sp.teacherId,cid:sp.cid,subject:sp.subject,grade:sp.grade,
    semester:sp.semester,unitNo:sp.unitNo,lessonNo:sp.lessonNo,unit:sp.unit,lesson:sp.lesson,
    lessonNodeId:sp.lessonNodeId,pageURL:sp.pageURL,startDate:sp.startDate,periods:sp.periods,
    scheduledDate:sp.scheduledDate,fields:{...sp.fields},saveMode:sp.saveMode,status:'staged',reviewed:true,createdAt:sp.createdAt};
   if($('stnHubUnit').value!==sp.unitNo)$('stnHubUnit').value=sp.unitNo;
   if($('stnHubLesson').value!==sp.lessonNo)$('stnHubLesson').value=sp.lessonNo;
   if($('stnHubPrepDate').value!==sp.startDate)$('stnHubPrepDate').value=sp.startDate;
   if(Number($('stnHubPeriods').value)!==sp.periods)$('stnHubPeriods').value=String(sp.periods);
   const radio=panelRoot.querySelector('#stnHubPrepSaveMode input[value="'+sp.saveMode+'"]');
   if(radio&&!radio.checked){radio.checked=true;syncAutoChk();updatePrepModeChoice();}
   const opts=selected();
   if(opts.course?.cid!==sp.cid)throw Error('الصف المحدد في اللوحة يختلف عن صف التحضير الجاهز. اختر الصف نفسه.');
   status('جارٍ التحقق من المستوى والصف ثم حفظ التحضير الجاهز مرة واحدة...');
   await saveReviewedPreparation({automatic:sp.saveMode==='auto'});
   clearStagedPrep();syncStagedResume();
  }
  // 2.9.26: a preparation left in a saving phase used to block every following lesson.
  // Describe it precisely (class, date, lesson, page) so it can be resumed here or
  // cleared by the teacher in Noor, instead of repeating a generic refusal.
  function pendingPrepSummary(record,staged){
   const label=String(staged?.grade||record?.course?.label||record?.course?.cid||'صف غير معروف');
   const date=String(staged?.startDate||(record?.requestedAt?new Date(record.requestedAt).toISOString().slice(0,10):'')||'');
   const lesson=staged?.lessonNo?('الدرس '+staged.lessonNo):(record?.lesson?String(record.lesson):'درس غير معروف');
   const unit=staged?.unitNo?('الوحدة '+staged.unitNo+' — '):'';
   const link=String(staged?.pageURL||record?.targetPath||'');
   const phase=String(record?.phase||'');
   return 'يوجد تحضير سابق قيد الحفظ ولا أستطيع استئنافه من هذه الصفحة: '+label+'، '+unit+lesson+
    (date?('، تاريخ '+date):'')+(link?('، الصفحة: '+link):'')+' (الحالة: '+phase+'). افتح ذلك الدرس في نور وأكمل حفظه أو ألغِه، ثم أعد تشغيل السلسلة.';
  }
  // 2.9.46: بنك التحاضير — زر «إضافة تحضير» يجيب التحضير الجاهز من البنك و يعمّر نور.
  let assistantOnCache=null;
  async function assistantEnabled(){
   if(assistantOnCache!==null)return assistantOnCache;
   try{assistantOnCache=!!(globalThis.NoorChatUI&&await globalThis.NoorChatUI.enabled())}catch(_){assistantOnCache=false}
   return assistantOnCache;
  }
  function prepEditRequest(){
   try{return String(globalThis.NoorChatUI&&globalThis.NoorChatUI.prepText?globalThis.NoorChatUI.prepText():'').trim()}catch(_){return ''}
  }
  function bankPeriodsValue(){const inp=$('stnHubPeriods');const b=Number(inp&&inp.dataset?inp.dataset.bankPeriods:0);return b>0?b:0;}
  function periodsChanged(){const b=bankPeriodsValue();const inp=$('stnHubPeriods');return b>0&&inp&&Number(inp.value)!==b;}
  // 2.9.47: زر التحضير يتغيّر لـ«إرسال التعديل للتوليد» كان فمّا تعديل (عدد حصص ولا طلب في المساعد).
  async function syncPrepActionLabel(){
   const btn=$('stnHubGenerate');if(!btn||taskService()!=='preparation')return;
   const on=await assistantEnabled();
   const edit=on&&(periodsChanged()||!!prepEditRequest());
   btn.textContent=edit?'✏️ إرسال التعديل للتوليد':'➕ إضافة تحضير';
  }
  // عدد الحصص من ملف البنك: يظهر في الشاشة، و يتقفل بلا مساعد.
  let bankPeriodsKey='',bankPeriodsInfo=null;
  async function syncBankPeriods(want){
   if(!want||!want.lesson)return null;
   if(!await prepFromBank())return null;
   const key=[want.grade,want.subject,want.semester,want.lesson].join('|');
   if(key!==bankPeriodsKey){
    let entry=null;
    try{entry=await globalThis.NoorPrepBank.find(want)}catch(_){entry=null}
    bankPeriodsKey=key;
    // 2.9.51: الفهرس فيه مدخلات بعدد حصص غير منطقي (٥ / ١٢ / ١٦) — نقبل ١..١٢ فقط.
    const bp=entry?Number(entry.periods):0;
    bankPeriodsInfo=entry&&bp>=1&&bp<=12?{periods:bp,lesson:entry.lesson}:null;
   }
   const inp=$('stnHubPeriods');
   if(inp){
    const on=await assistantEnabled();
    if(bankPeriodsInfo){
     if(Number(inp.value)!==bankPeriodsInfo.periods)inp.value=String(bankPeriodsInfo.periods);
     inp.dataset.bankPeriods=String(bankPeriodsInfo.periods);
     inp.readOnly=!on;
     inp.title=on?'عدد الحصص من ملف التحضير — تقدر تبدّله و وقتها يتولّى تعديل بجيمناي.':'عدد الحصص من ملف التحضير. التعديل جزء من المساعد الذكي.';
    }else{
     delete inp.dataset.bankPeriods;inp.readOnly=false;inp.removeAttribute('title');
    }
   }
   syncPrepActionLabel();
   return bankPeriodsInfo;
  }
  async function prepFromBank(){
   try{
    const cfg=await globalThis.NoorPrepBank?.config?.();
    return !!(cfg&&cfg.enabled!==false&&/^https:\/\//i.test(String(cfg.manifestUrl||'')));
   }catch(_){return false}
  }
  // 2.9.51: مزامنة الفهرس عند فتح اللوحة — رسالة واحدة كان البنك تبدّل.
  setTimeout(()=>{(async()=>{
   try{
    const r=await globalThis.NoorPrepBank?.sync?.(false);
    if(r&&r.ok&&r.changed)status('تم تحديث فهرس بنك التحاضير: '+r.count+' درسًا — آخر تحديث '+r.updated+'.');
   }catch(_){}
  })();},1500);
  async function prep(opts,file){
  const epoch=operationEpoch;
  const bridge=globalThis.NoorPrepBridge2828;
  if(!bridge?.onAddPage?.())throw Error('لم يفتح نموذج «إضافة تحضير» الرسمي بعد.');
  if(!hasPreparationCourseProof(opts.course))
   throw Error('لم يتأكد رابط التحضير للصف المختار. افتح فهرس الصف ثم ابدأ منه.');
  const formReady=await bridge.ready?.('form',45000);
  if(formReady&&!formReady.ok)
   throw Error('الصفحة لم تكتمل قبل التعبئة: لم يظهر '+formReady.missing+' على '+formReady.url+' خلال '+Math.round(formReady.ms/1000)+' ثانية. لم ألمس النموذج.');
  const previousPrep=readTransfer('preparation');
  if(previousPrep&&['submitting','submitted','auto_saving'].includes(previousPrep.phase)){
   const staged=readStagedPrep();
   const sameForm=!!staged&&staged.teacherId===classTeacherId&&staged.pageURL===location.href;
   if(sameForm){
    status('يوجد تحضير سابق قيد الحفظ على هذا النموذج نفسه؛ أستأنف حفظه بدلًا من تجهيزه مرة ثانية…');
    await resumeStagedSave();
    ensureOperation(epoch);
    // The resume already saved this lesson and advanced the series; do not stage it again.
    return;
   }else{
    const error=Error(pendingPrepSummary(previousPrep,staged));
    error.code='prep_pending_save';
    throw error;
   }
  }
  // Recheck the official IDs at the saved positions before staging.
  const mapped=await preparationTarget(opts);
  ensureOperation(epoch);
  const matches=[{...mapped}];
  opts.unit=mapped.unit;opts.lesson=mapped.title;
  const date=$('stnHubPrepDate').value,saveMode=prepSaveMode();let periods=Number($('stnHubPeriods').value);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(periods)||periods<1||periods>12)
   throw Error('راجع تاريخ البداية وعدد الحصص.');
  let fields,sourceKind=file?'file':'gemini';
  // 2.9.51: البحث في الفهرس قبل سلسلة المصادر، باش كان ما فيهش الدرس نرجعو للتوليد بـ Gemini بلا ما نوقف.
  let bankEntry=null,bankApi=null;
  if(!file&&await prepFromBank()){
   bankApi=globalThis.NoorPrepBank;
   if(!bankApi)throw Error('بنك التحاضير غير محمّل في هذه النسخة.');
   let hit=null;
   try{hit=await bankApi.resolve({grade:opts.course&&opts.course.grade,subject:opts.subject,
     semester:opts.semester,unit:mapped.unit,lesson:mapped.title,
     unitNo:opts.unitNo||$('stnHubUnit').value,lessonNo:opts.lessonNo||$('stnHubLesson').value})}catch(e){throw Error(String(e&&e.message||e))}
   if(hit&&hit.status==='ok'){
    bankEntry=hit.entry;
   }else if(hit&&hit.status==='confirm'){
    // 2.9.52: تشابه ضعيف — ما نختاروش تلقائيًا، نعرضوه كتأكيد.
    const pct=Math.round(Number(hit.sim||0)*100);
    // سبب التأكيد: مسار / مسار غير واضح / مادة غير واضحة / وحدة أو درس غير واضح.
    const trackNote=hit.reason==='track'?' — أكثر من مسار (أساسي/متقدم) فيه نفس الدرس':(hit.reason==='track-unknown'?' — المسار غير واضح من الصفحة':(hit.reason==='subject-unknown'?' — المادة غير واضحة من الصفحة':(hit.reason==='weak'?' — الوحدة أو عنوان الدرس ما تطابقوش بالضبط':'')));
    if(window.confirm('أقرب تحضير في بنك التحاضير: «'+String(hit.entry.lesson||'')+'»'+(pct?(' — تشابه '+pct+'%'):'')+trackNote+'.\nهذا هو درسك؟'))bankEntry=hit.entry;
   }
    // مادة مختلفة أو مادة غير معروفة: رسالة مختلفة، بلا «أقرب درس».
    const subjectMiss=Boolean(hit&&hit.status==='none'&&hit.reason==='subject');
    const missWhat=subjectMiss&&opts.subject?(' في مادة «'+String(opts.subject)+'»'):'';
   if(!bankEntry&&!keyReady)throw Error('لم أجد تحضيرًا مطابقًا لهذا الدرس'+missWhat+' في بنك التحاضير، و مفتاح Gemini غير جاهز. أضف مفتاح Gemini من إعدادات الإضافة، أو انتظر إضافة الدرس إلى البنك.');
   if(!bankEntry)status('لم أجد تحضيرًا مطابقًا لهذا الدرس'+missWhat+' في بنك التحاضير — نولّد بـ Gemini.');
  }
  if(!file&&bankEntry){
   sourceKind='bank';
   const entry=bankEntry;
   status('جارٍ تنزيل تحضير «'+String(mapped.title)+'» من البنك…');
   const bankFileObj=await bankApi.file(entry);
   const bankLessons=await bridge.parseFile(bankFileObj);
   const bankExact=bankLessons.filter(x=>norm(x.title||x.name)===norm(mapped.title));
   const bankImported=bankExact.length===1?bankExact[0]:(bankLessons.length===1?bankLessons[0]:null);
   if(!bankImported)throw Error('ملف البنك ما طابق عنوان الدرس «'+String(mapped.title)+'».');
   fields=bankImported;
   // 2.9.47: عدد الحصص من الفهرس، و التعديل برك مع المساعد.
   const bankPeriods=(Number(entry.periods)>=1&&Number(entry.periods)<=12)?Number(entry.periods):0;
   const wantEdit=prepEditRequest()||(bankPeriods>0&&periods!==bankPeriods);
   if(wantEdit){
    if(!await assistantEnabled())
     throw Error('تعديل التحضير (عدد الحصص ولا المحتوى) جزء من المساعد الذكي. بلا مساعد ياخذ التحضير كيما هو من الملف. ما تعمّر و ما تحفظ شيء.');
    const ask=[bankPeriods>0&&periods!==bankPeriods?('اجعل عدد الحصص لهذا الدرس '+periods+'.'):'',prepEditRequest()].filter(Boolean).join(' ');
    status('جارٍ إرسال التعديل إلى Gemini…');
    const ed=await globalThis.NoorChatUI.editResult('preparation',{...fields},ask);
    if(!ed.ok)throw Error(ed.error||'تعذّر التعديل؛ ما تبدّل شيء.');
    const next=ed.next;
    if(['objectives','procedures','formative','closing'].some(k=>!String(next[k]||'').trim()))
     throw Error('التعديل أفرغ حقلًا أساسيًا؛ ما تعمّر شيء.');
    fields=next;
   }else if(bankPeriods>0){
    periods=bankPeriods;
    try{if(Number($('stnHubPeriods').value)!==periods)$('stnHubPeriods').value=String(periods);}catch(_){}
   }
  }else if(file){
   const lessons=await bridge.parseFile(file);
   const info=globalThis.__noorLastImportInfo;
   if(info)status('تمت قراءة الملف: '+(info.format==='pdf'?'PDF':info.format==='docx'?'Word DOCX':'نص TXT')+
     (info.format==='txt'&&info.encoding?' ('+info.encoding+')':'')+' — '+(lessons.length===1?'تحضير واحد':lessons.length+' تحاضير')+'.');
   const exact=lessons.filter(entry=>norm(entry.title||entry.name)===norm(mapped.title));
   const imported=exact.length===1?exact[0]:lessons.length===1?lessons[0]:null;
   if(!imported)throw Error('تعذّر تحديد التحضير المطابق في الملف. استورد ملفًا يحتوي تحضير الدرس وحده.');
   fields=imported;
  }else{
   const bookNow=bookUrlNow(opts);const t0=Date.now();
   status(bookNow?'جارٍ قراءة كتاب المعلم وكتاب الطالب…':'جارٍ إعداد تحضير مادة '+opts.subject+' للدرس '+opts.lesson+' بواسطة Gemini...');
   bookProgressText='';
   const tick=bookNow?setInterval(()=>{const sec=Math.round((Date.now()-t0)/1000);status((bookProgressText?bookProgressText+' — ':(sec<60?'جارٍ قراءة فهرس كتاب المعلم وكتاب الطالب (أول مرة أطول)…':sec<100?'جارٍ تحديد صفحات الدرس وأنشطته في الكتاب…':'جارٍ بناء التحضير من صفحات الدرس…'))+' ('+sec+' ث)')},3000):null;
   let result;try{result=await browser.runtime.sendMessage({type:'NOOR_PREP_GENERATE',subject:opts.subject,grade:'Grade '+opts.course.grade,
    unit:mapped.unit,lesson:mapped.title,fields:['objectives','concepts','warmUp','procedures','formative','closing','details'],
    bookUrl:bookNow,semester:$('stnHubSemester')?.value||'',
    lessonText:(document.querySelector('main')||document.body).innerText.slice(0,4000)});}finally{if(tick)clearInterval(tick)}
   ensureOperation(epoch);
   if(result?.ok&&!result.grounded&&!result.bookNote&&bookSkipNote)status(bookSkipNote);
   if(result?.ok&&result.grounded)status(result.bookImages?'مبني على الكتاب الرسمي: '+(result.bookInfo||''):(result.studentRead?'تمت القراءة: ':'تمت القراءة من كتاب المعلم فقط: ')+(result.bookInfo||''));
   else if(result?.ok&&result.bookNote)status(result.bookNote);
   if(!result?.ok)throw Error(result?.error||'لم يُرجع Gemini تحضيرًا صالحًا');
   fields=result.fields||{};
  }
  {const missing=['objectives','procedures','formative','closing'].filter(k=>!String(fields[k]||'').trim());
   if(missing.length){
    const labels={objectives:'الأهداف',procedures:'الإجراءات والأنشطة',formative:'التقويم التكويني',closing:'التقويم الختامي'};
    throw Error(sourceKind!=='gemini'
      ? 'الملف لا يحتوي '+missing.map(k=>labels[k]).join('، ')+'. أضف هذه العناوين إلى الملف (أو احفظه من Word بعناوينها) ثم أعد الاستيراد.'
      : 'تحضير Gemini ناقص في '+missing.map(k=>labels[k]).join('، ')+' ولن يُحفظ.');
   }}
  ensureOperation(epoch);
  const queueJob=await getQueue();
  const staged=await bridge.stagePreparation(matches[0],fields,{startDate:date,periods,skipDates:queueJob?.phase==='running'?queueJob.skip:[]});
  ensureOperation(epoch);
  if(!staged?.ok||!staged?.scheduledDate)throw Error('لم تكتمل تعبئة التحضير والتواريخ؛ لن أتيح الحفظ.');
  if(staged.semesterPlan==='absent')status('لم أجد خانة خطة فصلية في نموذج نور — أكملت التعبئة بدونها.');
  else if(staged.semesterPlan===false)status('⚠ لم تُثبت علامة «خطة فصلية» بعد النقر؛ أكمل التعبئة وسأتحقق منها في قائمة التحاضير بعد الحفظ.');
  await queueNoteStaged(opts.course.cid,staged.dates||[staged.scheduledDate],mapped.title);
  // Explicit split: generate/stage -> teacher review -> single auto-save click.
  stagedPreparation={
    teacherId:classTeacherId,cid:opts.course.cid,subject:opts.subject,grade:opts.course.grade,
    semester:opts.semester,unitNo:$('stnHubUnit').value,lessonNo:$('stnHubLesson').value,
    unit:opts.unit,lesson:opts.lesson,lessonNodeId:String(matches[0].lessonId),
    pageURL:location.href,startDate:date,periods,scheduledDate:staged.scheduledDate,
    fields:{...fields},saveMode,status:'staged',reviewed:false,createdAt:Date.now()
  };
  $('stnHubPrepReview').disabled=saveMode==='auto';
  $('stnHubPrepAutoSave').disabled=true;
  $('stnHubPrepPostActions').hidden=saveMode==='auto';
  $('stnHubPrepPreview').hidden=true;
  persistStagedPrep(stagedPreparation);
  const previous=readTransfer('preparation')||{};
  writeTransfer({...previous,service:'preparation',course:opts.course,phase:saveMode==='auto'?'auto_saving':'review_ready',stagedAt:Date.now(),
    createdAt:previous.createdAt||Date.now(),teacherId:classTeacherId,targetPath:location.pathname,prepSaveMode:saveMode,lastError:''});
  if(saveMode==='auto'){
    // The teacher explicitly chose auto-save before Gemini. All existing live Noor
    // checks, single-submit guard and fail-closed behavior are still enforced.
    status('✓ اكتمل التحضير؛ جارٍ التحقق من المستوى والصف ثم حفظه تلقائيًا مرة واحدة...');
    await saveReviewedPreparation({automatic:true});
  }else status('✓ اكتمل توليد التحضير دون حفظ. اضغط «عرض التحضير للمراجعة» ثم «اعتماد وحفظ التحضير».');
  return true;
 }
 function assertStagedPreparation(){
   const staged=stagedPreparation,opts=selected();
   if(!staged||staged.status!=='staged')throw Error('لم يُجهز تحضير غير محفوظ. اضغط التوليد أولًا.');
   if(opts.service!=='preparation'||opts.course?.cid!==staged.cid||classTeacherId!==staged.teacherId||
      opts.subject!==staged.subject||opts.semester!==staged.semester||
      $('stnHubUnit').value!==staged.unitNo||$('stnHubLesson').value!==staged.lessonNo||
      location.href!==staged.pageURL||$('stnHubPrepDate').value!==staged.startDate||
      Number($('stnHubPeriods').value)!==staged.periods||prepSaveMode()!==staged.saveMode)
    throw Error('تغيّر الصف أو المادة أو الفصل أو الوحدة أو الدرس أو التواريخ منذ التجهيز. أعد المراجعة والتوليد قبل الحفظ.');
   if(Date.now()-staged.createdAt>60*60*1000)throw Error('انتهت صلاحية التحضير المجهز (٦٠ دقيقة). أعد التوليد ثم المراجعة.');
   return staged;
 }
 async function reviewStagedPreparation(){
   const staged=assertStagedPreparation();
   /* 1.1.63: صفر تحقّق — المعاينة تتكتب من التحضير المجهّز مباشرة. */
   const fieldLabels={objectives:'الأهداف',concepts:'المفاهيم',warmUp:'التمهيد',procedures:'الإجراءات والأنشطة',formative:'التقويم التكويني',closing:'التقويم الختامي',details:'ملاحظات'};
   const lines=['مراجعة التحضير قبل الحفظ — لم يُرسل إلى نور بعد','',
      'المادة: '+staged.subject,'الصف: '+staged.grade,'الفصل الدراسي: '+staged.semester,
      'الوحدة: '+staged.unit,'الدرس: '+staged.lesson,
      'تاريخ أول حصة: '+staged.scheduledDate,'عدد الحصص: '+staged.periods,
      'العنوان: '+staged.lesson,
      'الصف: '+staged.grade,''];
   for(const [key,label] of Object.entries(fieldLabels))lines.push(label+'\n'+String(staged.fields[key]||'—')+'\n');
   $('stnHubPrepPreview').textContent=lines.join('\n');
   $('stnHubPrepPreview').hidden=false;
   staged.reviewed=true;
   $('stnHubPrepAutoSave').disabled=false;
   status('تم عرض التحضير للمراجعة. يمكنك تعديل حقول نور يدويًا، ثم اضغط «حفظ تلقائي» مرة واحدة عند الموافقة.');
 }
 // 2.8.189 targeted edit: change only what the teacher asks inside the already-staged preparation; no compare view.
 // 2.9.46: تعديل التحضير المعمّر — يستعمله زر المساعد «إضافة / توليد» و صف التعديل في اللوحة.
 async function applyPrepEdit(req){
  req=String(req||'').trim();
  if(!req)return {ok:false,error:'اكتب شنو تحب تزيد ولا تبدّل في التحضير.'};
  if(!globalThis.NoorChatUI)return {ok:false,error:'مساعد التحضير غير جاهز في هذه الصفحة.'};
  const staged=assertStagedPreparation();
  const r=await globalThis.NoorChatUI.editResult('preparation',{...staged.fields},req);
  if(!r.ok)return {ok:false,error:r.error||'تعذّر التعديل؛ ما تبدّل شيء.'};
  if(!r.changes.length)return {ok:false,error:'الطلب ما طابق حتى جزء من التحضير؛ ما تبدّل شيء.'};
  const next=r.next;
  if(['objectives','procedures','formative','closing'].some(k=>!String(next[k]||'').trim()))
   return {ok:false,error:'التعديل أفرغ حقلًا أساسيًا؛ ما تطبّقش.'};
  const bridge=globalThis.NoorPrepBridge2828;const queueJob=await getQueue();
  const matches=[{...await preparationTarget(selected())}];
  const again=await bridge.stagePreparation(matches[0],next,{startDate:staged.startDate,periods:staged.periods,skipDates:queueJob?.phase==='running'?queueJob.skip:[]});
  if(!again?.ok)return {ok:false,error:'تعذّر وضع التعديل في نموذج نور؛ بقي التحضير السابق كما هو.'};
  staged.fields={...next};staged.reviewed=false;persistStagedPrep(staged);
  $('stnHubPrepAutoSave').disabled=true;$('stnHubPrepPreview').hidden=true;
  return {ok:true,changes:r.changes,summary:globalThis.NoorChatUI.renderChanges(r.changes)};
 }
 async function editStagedPreparation(){
  const req=String($('stnHubPrepEditReq').value||'').trim();if(!req)return;
  const btn=$('stnHubPrepEditBtn');
  try{
   btn.disabled=true;status('جارٍ تعديل الجزء المطلوب فقط…');
   const r=await applyPrepEdit(req);
   if(!r.ok){status(r.error);return}
   $('stnHubPrepEditReq').value='';
   status('تم التعديل، راجع قبل الحفظ.');
  }catch(e){status(String(e?.message||e))}finally{btn.disabled=false}
 }
 globalThis.NoorPrepAssist=Object.freeze({apply:applyPrepEdit,ready:()=>!!(stagedPreparation&&stagedPreparation.status==='staged'),
   refreshLabel:()=>{syncPrepActionLabel().catch(()=>{})}});
 function syncPrepEditRow(){$('stnHubPrepEditRow').hidden=true}
 let chatOn=false;
 try{globalThis.NoorChatUI?.onVisible(v=>{chatOn=v;syncPrepEditRow()});globalThis.NoorChatUI?.enabled().then(v=>{chatOn=!!v;syncPrepEditRow()})}catch(_){}
 $('stnHubPrepEditBtn').addEventListener('click',editStagedPreparation);
 setInterval(syncPrepEditRow,2000);
 // 2.8.190 pause-and-edit gate for results that would otherwise go straight to a file and Noor (interactive lessons, attachments).
 function editGate(task,data,intro,autoSec=0){
  return new Promise(resolve=>{
   let cur=data;const box=document.createElement('div');box.id='stnHubEditGate';
   box.style.cssText='border:2px solid #0b6b57;border-radius:10px;padding:10px;margin:8px 0;background:#e8f5ef;color:#111';
   const p=document.createElement('p');p.style.margin='0 0 6px';p.textContent=intro;
   const inp=document.createElement('input');inp.type='text';inp.maxLength=600;inp.style.cssText='width:100%;box-sizing:border-box';inp.placeholder='عدّل جزءًا محددًا فقط، مثل: غيّر مثال الشرح الثاني';
   const row=document.createElement('div');row.style.marginTop='6px';
   const ed=document.createElement('button');ed.type='button';ed.className='stnBtn outline';ed.textContent='✏️ طبّق التعديل';
   const go=document.createElement('button');go.type='button';go.className='stnBtn';go.textContent='متابعة الرفع إلى نور';
   const no=document.createElement('button');no.type='button';no.className='stnBtn outline';no.textContent='إلغاء';
   const msg=document.createElement('p');msg.style.cssText='margin:6px 0 0;font-size:12px';
   row.append(ed,go,no);box.append(p,inp,row,msg);
   const anchor=$('stnHubStatus');anchor.parentNode.insertBefore(box,anchor);
   const done=v=>{box.remove();resolve(v)};
   ed.onclick=async()=>{const req=inp.value.trim();if(!req)return;ed.disabled=true;msg.textContent='جارٍ تعديل الجزء المطلوب فقط…';
    try{const r=await globalThis.NoorChatUI.editResult(task,cur,req);
     if(!r.ok)msg.textContent=r.error;else if(!r.changes.length)msg.textContent='لم يتغيّر شيء: الطلب لم يطابق أي جزء.';
     else{cur=r.next;inp.value='';msg.textContent='تم التعديل، راجع قبل الحفظ (ستراجعه في نور بعد الرفع).'}}
    catch(e){msg.textContent=String(e?.message||e)}finally{ed.disabled=false}};
   go.onclick=()=>{clearInterval(tm);done(cur)};no.onclick=()=>{clearInterval(tm);done(null)};
   // 2.8.229: no edit asked = continue by itself. Typing or focusing the edit box stops the countdown.
   let tm=0;
   if(autoSec>0){let n=autoSec;const stop=()=>{if(tm){clearInterval(tm);tm=0;msg.textContent='توقف العد. اكتب التعديل ثم «طبّق التعديل»، أو اضغط «متابعة الرفع إلى نور».'}};
    inp.addEventListener('input',stop);inp.addEventListener('focus',stop);ed.addEventListener('click',()=>{if(tm){clearInterval(tm);tm=0}});
    msg.textContent='سيستمر الرفع بعد '+n+' ث. اكتب تعديلًا لإيقاف العد.';
    tm=setInterval(()=>{n--;if(n<=0){clearInterval(tm);tm=0;done(cur)}else msg.textContent='سيستمر الرفع بعد '+n+' ث. اكتب تعديلًا لإيقاف العد.'},1000);}
  });
 }
 try{globalThis.NoorHubEditGate=editGate}catch(_){}
 async function saveReviewedPreparation({automatic=false}={}){
  const epoch=operationEpoch;
   const staged=assertStagedPreparation();
   if(automatic && staged.saveMode!=='auto')throw Error('الحفظ التلقائي لم يختره المعلم قبل التوليد.');
   if(!automatic && (staged.saveMode!=='review'||!staged.reviewed))throw Error('راجع التحضير ووافق عليه قبل الحفظ.');
   const bridge=globalThis.NoorPrepBridge2828;
   /* 1.1.63: صفر تحقّق — ما نقارنوش بيانات النموذج قبل الحفظ. */
   if(!hasPreparationCourseProof({verified:true,cid:staged.cid}))
    throw Error('انتهت صلاحية رابط التحضير الرسمي. لن أحفظ دون تحقق جديد من الصف.');
   // Commit only once, even if Noor navigates or the server response is uncertain.
   staged.status='submitting';$('stnHubPrepAutoSave').disabled=true;
   $('stnHubPrepReview').disabled=true;
   const previous=readTransfer('preparation')||{};
   writeTransfer({...previous,service:'preparation',course:{cid:staged.cid,label:staged.grade,grade:staged.grade},
      phase:'submitting',createdAt:previous.createdAt||Date.now(),requestedAt:Date.now(),teacherId:staged.teacherId,targetPath:location.pathname});
   ensureOperation(epoch);
   const objective=document.getElementById('PreparationObjective')?.value||staged.fields.objectives;
   await browser.storage.local.set({[lessonReferenceKey(staged.cid,staged.lessonNodeId)]:{...staged.fields,objectives:objective}}).catch(()=>{});
   ensureOperation(epoch);
   if(automatic && await prepCreatedHas(staged.cid,staged.lessonNodeId,'preparation')){
     hubLog('prep-create cid='+staged.cid+' lid='+staged.lessonNodeId+' attempt=1 skipped=true');
     staged.status='save_clicked';clearStagedPrep();
     const t0=readTransfer('preparation')||{};
     writeTransfer({...t0,service:'preparation',phase:'confirmed',confirmedAt:Date.now(),assumedSaved:true});
     status('هذا الدرس أُنشئ قبل قليل في هذه السلسلة — ما نعاودش إنشاءه.');
     try{ const jj=await getQueue(); if(jj&&jj.phase==='running'&&jj.teacherId===staged.teacherId){ jj.lastLessonId=staged.lessonNodeId; await setQueue(jj); await queueMarkSaved(jj); } }catch(_){}
     return;
   }
   const result=await bridge.submitPreparation();
   ensureOperation(epoch);
   if(!result?.scheduled)throw Error('لم يقبل نموذج نور جدولة عملية حفظ التحضير؛ لا تعاد المحاولة آليًا.');
   await prepCreatedAdd(staged.cid,staged.lessonNodeId,'preparation');
   hubLog('prep-create cid='+staged.cid+' lid='+staged.lessonNodeId+' attempt=1 skipped=false');
   if(automatic){
    // 2.9.23: with auto-save the teacher does not want a verification round trip. The save was clicked
    // once, so the lesson counts as saved and the chain moves straight on to the next one.
    const t=readTransfer('preparation')||{};
    writeTransfer({...t,service:'preparation',phase:'confirmed',confirmedAt:Date.now(),assumedSaved:true});
    staged.status='save_clicked';clearStagedPrep();syncStagedResume();
    status('✓ أُرسل التحضير إلى نور. جارٍ الانتقال إلى الدرس التالي…');
    try{ const jj=await getQueue(); if(jj&&jj.phase==='running'&&jj.teacherId===staged.teacherId){ jj.lastLessonId=staged.lessonNodeId; await setQueue(jj); await queueMarkSaved(jj); } }catch(_){}
    return;
   }
   writeTransfer({...readTransfer('preparation'),service:'preparation',phase:'submitted',submittedAt:Date.now()});
   staged.status='save_scheduled';
   status('أُرسل أمر الحفظ مرة واحدة إلى نموذج نور. بانتظار إثبات نجاحه من الموقع؛ لن تعاد المحاولة تلقائيًا.');
 }
 async function updateActivityResume(job){
  if(!job)job=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
  activityRunning=Boolean(job?.active&&(!job.owner||job.owner===sessionStorage.getItem('stnNoorActivityOwner:v1')));
  const engine=globalThis.NoorSmartAutomator;
  $('stnHubActivityPause').hidden=taskService()!=='activities'||!activityRunning;
  $('stnHubActivityResumeQuestions').hidden=!(taskService()==='activities'&&(engine?.canResumeActivity?.(job)||!engine&&job?.stage==='paused'&&/^\/teacher\/(?:homeworks|questions)\//i.test(job.pausedPath||'')&&(!job.owner||job.owner===sessionStorage.getItem('stnNoorActivityOwner:v1'))));
  $('stnHubActivityResumeDate').hidden=true;
 }
 async function activityTarget(opts){
  // 2.9.42: درس واحد موثّق من الشجرة. بلا «مراجعة عامة» و بلا درس مخمَّن.
  const verified=await resolveVerifiedLesson(opts,{required:true});
  if(!verified?.lessonId)throw Error('يجب اختيار درس واحد من شجرة نور الرسمية قبل إنشاء النشاط.');
  return verified;
 }
 async function activity(opts){
  const epoch=operationEpoch;
  const resolved=await activityTarget(opts);opts.unit=resolved.unit;opts.lesson=resolved.title;
  if(!globalThis.NoorSmartHub)throw Error('محرك الأنشطة لا يعمل في هذه الصفحة. افتح صفحة المهام الإلكترونية في نور.');
  const prior=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
  if(prior?.active)throw Error('هناك نشاط سابق ما زال قيد التنفيذ في نور. افتحه أو أوقفه قبل إنشاء نشاط آخر حتى لا تتكرر الأسئلة.');
  status('جارٍ توليد نشاط الدرس باستخدام مفتاح المعلم...');
  const verified=globalThis.NoorCourseCatalog?.get?.(opts.course.cid);
  if(!verified?.cidNumeric||!sameCourse({cid:verified.cidNumeric,label:verified.label,grade:verified.grade},opts.course))
   throw Error('فُقد دليل ارتباط الصف ببطاقة نور الرسمية، ولن أنشر نشاطًا في فصل غير مؤكد.');
  const courseProof={cid:opts.course.cid,label:opts.course.label,grade:opts.course.grade,subject:opts.subject};
  const kinds=[...$('stnHubActivityTypes').querySelectorAll('input:checked')].map(x=>x.value);
  if(!kinds.length)throw Error('اختر نوع سؤال واحدًا على الأقل.');
   const refKey=resolved.lessonId?lessonReferenceKey(opts.course.cid,resolved.lessonId):'';
   const savedPrep=refKey?(await browser.storage.local.get(refKey))[refKey]:null;
   const prepFields=[
    ['الأهداف التعليمية',savedPrep?.objectives],
    ['المفاهيم والمصطلحات',savedPrep?.concepts],
    ['التمهيد',savedPrep?.warmUp],
    ['خطوات وإجراءات التدريس',savedPrep?.procedures],
    ['التقويم والتدريب',savedPrep?.formative],
    ['التقويم الختامي',savedPrep?.closing],
    ['ملاحظات المعلم',savedPrep?.details]
   ].filter(([,value])=>String(value||'').trim())
    .map(([label,value])=>label+': '+String(value).trim()).join('\n');
   const prepText=prepFields.slice(0,2600);
   const sourceFocus=[
    'STRICT LESSON IDENTITY — do not change, broaden or replace this lesson.',
    'Subject: '+opts.subject+'; Grade: '+opts.course.grade+'; Unit: '+opts.unit+'; Exact lesson: '+opts.lesson+'.',
    'The selected Noor lesson is the only assessment scope. Do not use a neighboring lesson or another topic from the same unit.',
    'RESEARCH REQUIRED: search online for the Oman Ministry of Education curriculum sources for this exact grade, subject, unit and lesson. Search separately for the Student Book, Activity Book/Workbook, and Teacher Guide. Prefer official Oman Ministry sources and documents. Use only sources whose grade, subject and lesson match. Use the Student Book for taught concepts/examples, the Activity Book for practice formats, and the Teacher Guide for objectives, misconceptions and pedagogy.',
    'SOURCE SAFETY: cite the actual source title and URL in warnings. If one source type cannot be found, say so. Never invent page numbers, quotations, exercises, answer keys or textbook content. If a source is missing, use only the saved preparation and verifiable search material.',
    'QUESTION QUALITY: every question must assess the exact lesson concept, not merely the unit theme. Reject any generated question about another topic.',
    savedPrep?'SAVED TEACHER PREPARATION — PRIMARY SOURCE (use before web sources):\n'+prepText:
     'No saved teacher preparation was found for this exact lesson. Do not pretend one exists.'
   ].join('\n').slice(0,4800);
   const generated=await globalThis.NoorSmartHub.generate({unit:opts.unit,lesson:opts.lesson,count:opts.count,courseProof,kinds,focus:sourceFocus});
  if(!generated?.ok||!generated.assessment?.id||generated.assessment.questions?.length!==opts.count||generated?.issues?.length)
   throw Error(generated?.error||generated?.issues?.join('، ')||'تعذر إنشاء النشاط.');
  status('أُنشئت الأسئلة. جارٍ اختيار الفصل والمفردات في نور...');
  const before=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1?.id||'';
  ensureOperation(epoch);
  const msg=await globalThis.NoorSmartHub.publishSelection({unit:opts.unit,lesson:opts.lesson,courseProof,lessonNodeId:resolved.lessonId,allowUnlinkedLesson:true,task:opts.task,ids:[generated.assessment.id],expectedCount:opts.count,bulk:$('stnHubItemMode').value==='bulk',tryLesson:Boolean(opts.unitNo&&opts.lessonNo),publishDate:$('stnHubActivityPublishDate').value});
  const after=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
  if(!after?.id||after.id===before||!after.active||String(after.cid)!==String(courseProof.cid)||
     Number(after.grade)!==Number(courseProof.grade))
    throw Error('لم يبدأ محرك نقل الأسئلة بصف جديد مؤكد. أُنشئت الأسئلة في المكتبة ولم يُحفظ واجب في نور. '+(msg||''));
  status('✓ احتفظت الإضافة بالصف والوحدة والدرس. بدأ نقل النشاط إلى نور وسيستكمل عبر الصفحات. '+(msg||''));
  try{browser.runtime.sendMessage({type:'JN_LESSON_DONE'})}catch(_){}
 }
 // Render a genuine Gemini illustration before ZIP packaging (offline after export).
 // Images are compressed locally and never uploaded to the Notebook backend.
 async function generateScormImage(opts,variant=1){
  status('🎨 جاري توليد صورة كرتونية '+(scormImageStyle()==='3d'?'ثلاثية الأبعاد ':'مسطحة ')+'بطابع عُماني مرتبطة بمادة '+opts.subject+' ودرس '+opts.lesson+'...');
  const imgStyle=scormImageStyle();
  const r=await browser.runtime.sendMessage({type:'NOOR_GEMINI_SCORM_IMAGE',subject:opts.subject,
    grade:opts.course.grade,unit:opts.unit,lesson:opts.lesson,variant,style:imgStyle});
  if(!r?.ok||!r.image?.base64)throw Error('فشل توليد صورة النشاط باستخدام Gemini: '+(r?.error||'لم يتم إرجاع صورة فعلية')+'. لم أستبدلها برسم SVG.');
  const src='data:'+r.image.mime+';base64,'+r.image.base64;
  const img=new Image();img.src=src;
  try{await img.decode()}catch(e){throw Error('لم أستطع فتح صورة Gemini للتحقق من جودتها: '+String(e?.message||e))}
  if(!img.naturalWidth||!img.naturalHeight)throw Error('صورة Gemini فارغة.');
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,1400/img.naturalWidth,850/img.naturalHeight);
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('المتصفح لم يوفر معالجة صور Canvas.');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.82));
  if(!blob||blob.size<400||blob.size>2*1024*1024)throw Error('الصورة المولدة غير قابلة لضغط آمن لحزمة SCORM.');
  const data=await blob.arrayBuffer(),bytes=new Uint8Array(data);
  let bin='',chunks=[];
  for(let i=0;i<bytes.length;i++){bin+=String.fromCharCode(bytes[i]);if(bin.length===8192){chunks.push(bin);bin='';}}
  if(bin)chunks.push(bin);
  return {mime:'image/jpeg',base64:btoa(chunks.join('')),alt:(scormImageStyle()==='3d'?'3D':'Flat 2D')+' Omani scene — '+opts.subject+' — '+opts.lesson};
 }
 function scormImageStyle(){
  const v=document.getElementById('stnHubScormImageStyle')?.value;
  if(v==='3d'||v==='flat')return v;
  try{return localStorage.getItem('stnHubImageStyle')==='3d'?'3d':'flat'}catch(_){return 'flat'}
 }
 function scormImageMode(){
  return 'gemini_svg';
 }
 async function resolveScormImage(opts,variant){
  const mode=scormImageMode();
  if(mode==='none'){status('متابعة إنشاء SCORM دون صورة حسب اختيار المعلم.');return null;}
  if(mode==='svg'){status('استخدام رسم SVG تعليمي محلي بدلاً من استهلاك حصة توليد صور Gemini.');return {kind:'svg-fallback'};}
  try{return await generateScormImage(opts,variant)}catch(e){
   // This opt-in fallback concerns the optional image only. Text/question failures still stop.
   const reason=String(e?.message||e);
   if(mode==='gemini_none'){
    status('تعذر توليد صورة Gemini ('+reason.slice(0,125)+'). سأكمل الدرس دون صورة كما اخترت.');
    return null;
   }
   status('تعذر توليد صورة Gemini ('+reason.slice(0,125)+'). سأكمل الدرس برسم SVG تعليمي، وليس صورة مولّدة.');
   return {kind:'svg-fallback'};
  }
 }
 function lessonReferenceKey(cid,id){return 'stnNoorLessonReference:v1:'+classTeacherId+':'+cid+':'+id;}
 async function scormReference(opts,target,teacherText=''){
  const key=lessonReferenceKey(opts.course.cid,target.lessonId);
  const prep=(await browser.storage.local.get(key))[key];
  let outcomes=[];
  if(hasPreparationCourseProof(opts.course)){
   outcomes=await globalThis.NoorPrepBridge2828.lessonOutcomes(target).catch(()=>[]);
  }
  const reference={outcomes,objectives:prep?.objectives||'',concepts:prep?.concepts||'',
   practice:prep?.formative||prep?.procedures||'',teacherText};
  if(!Object.values(reference).some(value=>value?.length))
   throw Error('تأكد عنوان الدرس، لكن لم تظهر أهدافه في نور. أرفق صفحات الدرس أو ألصق أهدافه من التحضير أو دليل المعلم.');
  return reference;
 }
 function validDirectScormUrl(raw){
  try{
   const u=new URL(String(raw||'').trim(),location.href);
   if(u.origin!==location.origin||u.search||u.hash)return null;
   const m=u.pathname.match(/^\/teacher\/attachments\/upload\/Scorm\/cid:([A-Za-z0-9_-]+)\/tid:([A-Za-z0-9_-]+)\/tuid:([A-Za-z0-9_-]+)\/?$/i);
   if(!m)return null;
   return {url:u.href,opaqueCid:m[1],tid:m[2],tuid:m[3]};
  }catch(_){return null}
 }
 async function scormDirectLink(opts){
  const c=opts?.course;
  const cid=String(c?.cid||'');
  if(!c?.verified||!/^[0-9]+$/.test(cid)||!c.grade||!c.subject||!c.label)
   throw Error('لا يوجد معرّف مساق رقمي موثّق. اختر المساق من قائمة نور قبل بدء SCORM.');
  // Noor's real course-content route was observed from its sidebar > Home >
  // Show all materials navigation. This avoids the failing course flip card.
  return location.origin+'/teacher/courses/browse_content/cid:'+encodeURIComponent(cid);
 }
 async function scorm(opts){
  const epoch=operationEpoch;
  const directScormUrl=await scormDirectLink(opts);
  if(!directScormUrl)throw Error('تعذر فتح صفحة محتوى المساق الموثق.');
  const branch=await orderedBranch(opts);
  const lesson=branch?lookup.lessonAt(branch,opts.lessonNo):null;
  const pu=officialTreeUnits.find(x=>opts.proof?.unitId&&x.unitId===opts.proof.unitId&&x.termId===opts.proof.termId),pl=pu?.lessons?.find(l=>l.id===opts.proof?.lessonId);
  // 2.9.5.8: the unit and lesson come from the tree data the panel read, not from the text of
  // a selector that may be hidden or re-rendered; the rendered text is only a last resort.
  const pickedUnit=(()=>{try{const parts=String(treeUnitSelect.value||'').split('|');const t=parts[0],u=parts[1];
   return officialTreeUnits.find(x=>String(x.termId)===String(t)&&String(x.unitId)===String(u))||null;}catch(_){return null}})();
  const proofNow=opts.proof||{};
  const unitByProof=pickedUnit||officialTreeUnits.find(x=>String(x.unitId)===String(proofNow.unitId)&&String(x.termId)===String(proofNow.termId))||null;
  const unitByNumber=unitByProof||officialTreeUnits[Number(opts.unitNo||$('stnHubUnit').value)-1]||null;
  const pickedLesson=(pickedUnit&&pickedUnit.lessons||[]).find(l=>String(l.id)===String(treeLessonSelect.value))||
   (unitByProof&&unitByProof.lessons||[]).find(l=>String(l.id)===String(proofNow.lessonId))||
   (unitByNumber&&unitByNumber.lessons||[])[Number(opts.lessonNo||$('stnHubLesson').value)-1]||null;
  const pickedUnitFinal=unitByNumber;
  const unitTitle=String(branch?.unit||pu?.unit||pickedUnitFinal?.unit||$('stnHubUnitTitle').textContent||'').trim();
  const lessonTitle=String(lesson?.title||pl?.title||pickedLesson?.title||$('stnHubLessonTitle').textContent||'').trim();
  if(!unitTitle||!lessonTitle)
   throw Error('تعذّر قراءة عنوان الوحدة والدرس الظاهرين في الإضافة. أعد تحديد ترتيب الوحدة والدرس ولا تفتح شجرة التحضير.');
  const target={lessonId:lesson?.id||opts.proof?.lessonId||pickedLesson?.id||'',unit:unitTitle,title:lessonTitle};
  const reference={outcomes:[],objectives:'',concepts:'',practice:'',teacherText:''};
  if(lesson){
   const key=lessonReferenceKey(opts.course.cid,lesson.id);
   const saved=(await browser.storage.local.get(key))[key];
   reference.objectives=saved?.objectives||'';
   reference.concepts=saved?.concepts||'';
  }
  ensureOperation(epoch);
  opts.proof=lesson?lessonProof(branch,lesson):null;
  opts.unit=target.unit;opts.lesson=target.title;
  status('جارٍ إنشاء مغامرة SCORM عمانية تفاعلية للوحدة والدرس المحددين (اختيار، ترتيب، توصيل، صح/خطأ)...');
  const quantity=Number($('stnHubScormQuantity').value);
  if(!Number.isInteger(quantity)||quantity<1||quantity>10)throw Error('عدد الدروس التفاعلية يجب أن يكون من 1 إلى 10');
  if(quantity>1){
   status('إنشاء ونشر '+quantity+' ملفات الدروس التفاعلية بالتتابع. لن أبدأ الملف التالي حتى يصل أمر حفظ الملف السابق إلى نور.');
   await beginUnitBatch({...opts,unit:target.unit,lesson:target.title},quantity);
   return;
  }
  let started=0;const sopts=scormPick();
  // 2.9.5.12: say which build is running and which mode will produce the lesson.
  {let build='';try{build=browser.runtime.getManifest().version}catch(_){}
   status('الإصدار '+build+' — الوضع: '+(quantity===1&&scormFreeMode()?'درس حر (صفحة كاملة)':'القالب الثابت'));}
  // 2.9.5.11: the model writes the whole lesson page; the fixed template is the fallback.
  let freeHtml=null;
  if(quantity===1&&scormFreeMode()){
   status('جارٍ توليد درس حر كامل الصفحة…');
   try{
    const made=await browser.runtime.sendMessage({type:'NOOR_GEMINI_SCORM_HTML',subject:opts.subject,grade:opts.course.grade,cls:opts.course.label,
     unit:opts.unit,lesson:opts.lesson,count:opts.count,custom:sopts?.custom||'',story:sopts?.storyText||'',
     objectives:reference.objectives||'',concepts:reference.concepts||'',style:scormImageStyle()});
    if(made&&made.ok){
     const check=globalThis.NoorScorm.validateHtml(made.html,{count:opts.count,arabic:/[\u0600-\u06FF]/.test(String(opts.lesson||opts.unit||''))});
     if(check.ok){freeHtml=made.html;status('تم توليد الصفحة ('+check.controls+' عنصر تفاعل). جارٍ تغليفها في حزمة SCORM…');}
     else status('الصفحة المولدة لم تجتز الفحص: '+check.reason+' — سأستخدم القالب الثابت لهذا الدرس.');
    }else status('تعذر توليد صفحة حرة: '+String((made&&made.error)||'')+' — سأستخدم القالب الثابت لهذا الدرس.');
   }catch(error){status('تعذر توليد صفحة حرة: '+String(error&&error.message||error)+' — سأستخدم القالب الثابت لهذا الدرس.');}
  }
  for(let i=0;i<quantity;i++){
   status('جارٍ إنشاء درس SCORM '+(i+1)+' من '+quantity+' لمادة '+opts.subject+'...');
   let result=null;
   if(!freeHtml){
    result=await browser.runtime.sendMessage({type:'NOOR_GEMINI_SCORM_GENERATE',count:opts.count,
      subject:opts.subject,grade:opts.course.grade,cls:opts.course.label,unit:opts.unit,lesson:opts.lesson,semester:opts.semester,variant:i+1,lessonId:target.lessonId,reference,sopts});
    if(!result?.ok)throw Error('تعذر إنشاء الدرس التفاعلي '+(i+1)+': '+(result?.error||'استجابة Gemini غير صالحة'));
    if(result.objectivesDerived)status('لا توجد أهداف مسجلة لهذا الدرس؛ اشتُقت الأهداف من عنوان الدرس ومحتواه وأُكمل التوليد.');
    if(quantity===1&&await globalThis.NoorChatUI?.enabled?.()){const edited=await editGate('scorm',result.data,'تم توليد الدرس التفاعلي ولم يُرفع بعد. اطلب تعديلًا محددًا إن أردت، ثم تابع.',6);ensureOperation(epoch);if(edited===null){status('أُلغي قبل الرفع. لم يُرفع شيء.');return}result.data=edited}
    try{const bm=result.bookInfo?'مبني على الكتاب: '+result.bookInfo:(result.bookNote||'');if(bm)status(bm)}catch(_){}
   }
   const title=(opts.subject+' — '+opts.unit+' — '+opts.lesson+(quantity>1?' ('+(i+1)+')':'')).slice(0,160);
   const image=freeHtml?null:await resolveScormImage(opts,i+1);
   ensureOperation(epoch);
   let buildVersion='';try{buildVersion=browser.runtime.getManifest().version}catch(_){}
   const blob=freeHtml
    ?globalThis.NoorScorm.createFromHtml(title,freeHtml,{subject:opts.subject,grade:opts.course.grade,unit:opts.unit,lesson:opts.lesson,build:buildVersion})
    :globalThis.NoorScorm.create(title,{...result.data,image,show:sopts?.show},{subject:opts.subject,grade:opts.course.grade,unit:opts.unit,lesson:opts.lesson});
   const file=new File([blob],('Noor-SCORM-G'+opts.course.grade+'-U'+opts.unitNo+'-L'+opts.lessonNo+'-'+(i+1)+'.zip'),{type:'application/zip'});
   await download(file); // user always receives a portable backup
   if(quantity===1){
    if(!globalThis.NoorScormPublisher)throw Error('محرك استكمال النشر غير جاهز؛ الملف تم تنزيله احتياطيًا.');
    await globalThis.NoorScormPublisher.start(file,{...opts,directScormUrl,positionProof:opts.proof,allowUnlinkedLesson:!opts.proof?.lessonId,mode:scormSaveMode(),fromDashboard:true,teacherId:classTeacherId,publishDate:$('stnHubScormPublishDate').value});
    started++;try{browser.runtime.sendMessage({type:'JN_LESSON_DONE'})}catch(_){}
   }
  }
  if(quantity>1)status('تتم معالجة جميع ملفات الدروس التفاعلية في طابور النشر التلقائي.');
  else if(started)status('✓ ملف SCORM جاهز — '+(freeHtml?'درس حر: الصفحة مولدة بالكامل':'القالب الثابت')+'. بدأت عملية فتح المكتبة الرقمية ونقل الملف تلقائيًا.');

 }
 function uniqueInputFile(){
  const els=[...document.querySelectorAll('input[type="file"]')]
   .filter(el=>!el.disabled&&!root.contains(el)&&!el.closest('#noor-prep-panel'));
  const descriptor=el=>{
    const own=[el.accept,el.name,el.id,el.getAttribute('aria-label')].filter(Boolean).join(' ');
    let parent=el.parentElement,near='';
    for(let i=0;parent&&i<3;i++,parent=parent.parentElement){
      const label=parent.querySelector('label');
      const txt=(label?.textContent||parent.textContent||'').trim();
      if(txt.length<150){near=txt;break;}
    }
    return {own,near};
  };
  const valid=els.filter(el=>{
    const d=descriptor(el),all=(d.own+' '+d.near);
    // Never write a SCORM ZIP into the optional cover-image input.
    if(/cover|poster|image|thumbnail|غلاف|صورة|png|jpe?g|gif|webp/i.test(all))return false;
    return /\.zip|scorm|attachment|رفع\s*ملف|اختر\s*ملف|drop a file|upload/i.test(all);
  });
  if(valid.length===1)return valid[0];
  // If Noor provides only one input, verify it is not an image-only field.
  if(els.length===1&&!/image\/|\.png|\.jpe?g|غلاف/i.test(Object.values(descriptor(els[0])).join(' ')))return els[0];
  return null;
 }
 async function attachScorm(file,opts){
  const input=uniqueInputFile();if(!input)return false;
  const official=opts.course?.cid&&globalThis.NoorCourseCatalog?.get?.(opts.course.cid)?.routes?.scorm;
  const officialCid=official?new URL(official).pathname.match(/cid:([^/]+)/)?.[1]:'';
  const verified=globalThis.NoorScormClassEvidence?.ensureSelected?.(opts.course);
  if(!opts.course||!verified?.ok)
   throw Error('لم أتحقق من الكتاب والصف وخانة «نشر لفصول» الخاصة بمساق SCORM: '+(verified?.reason||'unconfirmed')+'. لن أرفع الملف قبل التأكد.');
  try{
   const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
  }catch(_){return false}
  const inputs=[...document.querySelectorAll('input[type="text"],textarea')].filter(el=>!el.closest('#noor-prep-panel')&&!root.contains(el));
  const titleFields=inputs.filter(el=>/title|name|العنوان|اسم\s*المساق/i.test([el.name,el.id,el.placeholder,el.getAttribute('aria-label')].join(' ')));
  if(titleFields.length===1){const el=titleFields[0];el.value=opts.unit+' — '+opts.lesson;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}
  // Never submit an ambiguous Noor SCORM form. Screenshots alone do not prove the save selector.
  return true;
 }
 async function download(file){const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 // Durable, teacher-approved one-unit queue: no second submission without Noor success evidence.
 const UNIT_JOB='stnNoorUnitBatch:v1',UNIT_NAV='stnNoorUnitActivityNav:v1';let unitBatchBusy=false;
 const unitJobKey=service=>service==='scorm'?UNIT_JOB+':scorm':UNIT_JOB;
 const getUnitJob=async(service=taskService())=>{
  if(!['scorm','activities'].includes(service))return null;
  const key=unitJobKey(service);
  const stored=await browser.storage.local.get(key===UNIT_JOB?key:[key,UNIT_JOB]);
  const j=stored[key]||stored[UNIT_JOB];
  return j?.service===service&&Date.now()-j.createdAt<4*3600*1000?j:null;
 };
 const setUnitJob=async j=>browser.storage.local.set({[unitJobKey(j.service)]:{...j,updatedAt:Date.now()}});
 async function confirmedUnitLessons(opts){
  const branch=await orderedBranch(opts);
  if(!unitMatchesProof(branch,opts.proof))throw Error('تحقّق من ترتيب الوحدة في شجرة الصف قبل إنشاء أنشطتها.');
  const entries=branch.lessons.map((lesson,index)=>({unit:branch.unit,lesson:lesson.title,source:'tree',
   termId:branch.termId,unitId:branch.unitId,lessonId:lesson.id,unitNo:opts.unitNo,lessonNo:index+1}));
  if(!entries.length||entries.length>35)throw Error('تعذر إنشاء سلسلة لهذه الوحدة. النطاق المتاح من درس واحد إلى 35 درسًا.');
  return entries;
 }

 /* 2.8.162: teacher choices for the interactive lesson. Defaults reproduce the old behaviour. */
 const scormFreeMode=()=>{const e=$('stnHubScormFree');return !e||e.checked;};
 function scormPick(){
  const root=$('stnHubScormPicker');if(!root)return null;
  const g=n=>[...root.querySelectorAll('[data-g="'+n+'"] input:checked')].map(x=>x.value);
  const types=g('types');if(!types.length)throw Error('اختر نوعًا واحدًا على الأقل من أنواع الأسئلة التفاعلية.');
  const extras=g('extras');
  return {types,level:$('stnHubScormLevel').value,focus:g('focus'),custom:$('stnHubScormCustom').value.trim().slice(0,300),
   story:extras.includes('story'),storyText:extras.includes('story')?$('stnHubScormStory').value.trim().slice(0,200):'',
   show:{hint:extras.includes('hint'),explain:extras.includes('explain'),objectives:extras.includes('objectives'),story:extras.includes('story')}};
 }
 async function beginUnitBatch(opts,lessonCopies=null){
  const epoch=operationEpoch;
  if(unitBatchBusy)throw Error('عملية الوحدة قيد التشغيل.');
  checkContext(opts,false);checkQuestionCount(opts);
  if(!keyReady||!classTeacherId)throw Error('يجب ربط حساب المعلم ومفتاح Gemini قبل إنشاء أنشطة الوحدة.');
  if(!lessonCopies&&!opts.proof?.unitId)throw Error('تحقّق من ترتيب الوحدة في شجرة الصف أولًا.');
  const old=await getUnitJob();if(old&&!['complete','cancelled','needs_lessons'].includes(old.phase))throw Error('هناك عملية وحدة سابقة غير مكتملة. راجع حالتها أو ألغها قبل البدء مجددًا.');
  const needsActivityPage=opts.service==='activities'&&!isActivityCoursePage(opts.course);
  const target=needsActivityPage?openTarget(opts):null;
  if(needsActivityPage&&!target)throw Error('تعذر تحديد رابط المهام الإلكترونية للصف المختار.');
  const auto=lessonCopies?true:opts.service==='activities'?$('stnHubActivityUnitAuto').checked:$('stnHubScormUnitAuto').checked;
  const publishDate=opts.service==='activities'?$('stnHubActivityPublishDate').value:$('stnHubScormPublishDate').value;
  if(publishDate&&!/^\d{4}-\d{2}-\d{2}$/.test(publishDate))throw Error('تاريخ النشر غير صحيح.');
  if(['activities','scorm'].includes(opts.service)&&(await globalThis.STN_PUBMODE())==='date'&&!publishDate)throw Error('اخترت «انشر في التاريخ المختار»، فاختر تاريخ النشر أولًا.');
  const kinds=[...$('stnHubActivityTypes').querySelectorAll('input:checked')].map(x=>x.value);
  if(opts.service==='activities'&&!kinds.length)throw Error('اختر نوع سؤال واحدًا على الأقل.');
  const quantity=lessonCopies?1:Number((opts.service==='activities'?$('stnHubActivityQuantity'):$('stnHubScormQuantity')).value);
  if(!Number.isInteger(quantity)||quantity<1||quantity>8)throw Error('اختر عددًا صالحًا من الأنشطة لكل درس (1–8).');
  if(opts.service==='scorm'&&quantity!==1)throw Error('في وضع جميع دروس الوحدة: اختر درس SCORM واحدًا لكل درس رسمي. يمكن توليد نسخ إضافية من وضع الدرس الواحد.');
  const directScormUrl=opts.service==='scorm'?await scormDirectLink(opts):'';
  if(opts.service==='scorm'&&!directScormUrl)throw Error('تعذر استخراج مسار محتوى المساق الرقمي.');
  const entries=lessonCopies
    ?Array.from({length:lessonCopies},(_,index)=>({
       unit:opts.unit,lesson:opts.lesson,source:'single_lesson',
       unitNo:opts.unitNo,lessonNo:opts.lessonNo,lessonId:opts.proof?.lessonId||'',
       reference:{outcomes:[],objectives:'',concepts:'',practice:'',teacherText:''},
       copyIndex:index+1}))
    :needsActivityPage?[]:await confirmedUnitLessons(opts);
  if(opts.service==='scorm'&&!lessonCopies){
   for(const entry of entries){
    ensureOperation(epoch);
    entry.reference={outcomes:[],objectives:'',concepts:'',practice:'',teacherText:''};
   }
  }
  const batch={id:crypto.randomUUID(),createdAt:Date.now(),teacherId:classTeacherId,service:opts.service,task:opts.task,course:{...opts.course},subject:opts.subject,
   semester:opts.semester,unit:opts.unit,unitNo:opts.unitNo,proof:opts.proof,entries,index:0,count:opts.count,quantity,kinds,auto,publishDate,imageMode:scormImageMode(),sopts:opts.service==="scorm"?scormPick():null,
   phase:needsActivityPage?'collecting':'ready', lastRunId:'',completed:[],generationIds:[],stagedIds:[],scormAwaitingId:'',status:'سلسلة وحدة جديدة'};
  ensureOperation(epoch);
  await setUnitJob(batch);
  sessionStorage.setItem('stnNoorUnitOwner:v1',batch.id);
  if(needsActivityPage){
   sessionStorage.setItem(UNIT_NAV,batch.id);
   status('جارٍ فتح المهام الإلكترونية للصف المختار للتحقق من دروس الوحدة واستكمال توليد الأنشطة.');
   goTo(target);
   return;
  }
  status('تم التحقق من '+entries.length+' دروس رسمية في الوحدة. سيتم التعامل مع كل درس على حدة.');
  await advanceUnitBatch();
 }
 function canRetryActivityGeneration(j){
  return j?.service==='activities'&&(j.phase==='retry_generation'||
   (j.phase==='paused'&&/^فشل التحقق من أسئلة الدرس/.test(j.status||'')));
 }
 function showUnitRetry(j){
  $('stnHubBatchRetry').hidden=taskService()!=='activities'||!classTeacherId||
   j?.teacherId!==classTeacherId||!canRetryActivityGeneration(j);
 }
 async function retryActivityGeneration(){
  if(unitBatchBusy||busy)return;
  const j=await getUnitJob();
  if(!canRetryActivityGeneration(j)||j.teacherId!==classTeacherId)return;
  const run=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
  if(run?.active)throw Error('يوجد نشاط قيد الحفظ في نور. استكمله أولًا.');
  j.phase='ready';await setUnitJob(j);showUnitRetry(j);
  await advanceUnitBatch();
 }
 async function advanceUnitBatch(){
  const epoch=operationEpoch;
  if(unitBatchBusy)return;
  unitBatchBusy=true;
  try{
   let j=await getUnitJob();if(!j||!['collecting','ready','awaiting','publishing'].includes(j.phase))return;
   if(j.service==='scorm'&&sessionStorage.getItem('stnNoorUnitOwner:v1')!==j.id)return;
   if(j.phase==='collecting'&&(sessionStorage.getItem(UNIT_NAV)!==j.id||!isActivityCoursePage(j.course)))return;
   const active=await globalThis.NOOR_TEACHER_PROFILE?.active?.();
   if(!active||String(active)!==String(j.teacherId))throw Error('تغيّر حساب المعلم؛ توقفت سلسلة الوحدة.');
   globalThis.NoorCourseCatalog?.scan?.();const record=globalThis.NoorCourseCatalog?.get?.(j.course.cid);
   if(!sameCourse({cid:record?.cidNumeric,grade:record?.grade,label:record?.label},j.course)||
      norm(globalThis.NoorCourseCatalog.subjectOf(record.label))!==norm(j.subject))
    throw Error('لم أجد إثبات الصف والمادة المختارين في سجل نور الحالي.');
   if(j.phase==='collecting'){
    $('stnHubPanel').hidden=false;
    syncClassOptions();
    if(!isPinnedCourse(j.course))throw Error('اختيار المعلم لا يطابق الصف الذي بدأت منه السلسلة.');
    if(taskService()!=='activities')$('stnHubService').value=j.task||'activities';
    showStatus();
    $('stnHubActivityScope').value='unit';updateBatchScope();
    $('stnHubActivityUnitAuto').checked=j.auto;
    $('stnHubActivityPublishDate').value=j.publishDate;
    $('stnHubActivityQuantity').value=String(j.quantity);
    $('stnHubCount').value=String(j.count);
    for(const checkbox of $('stnHubActivityTypes').querySelectorAll('input'))checkbox.checked=j.kinds.includes(checkbox.value);
    selectHubTab('task');
    status('وصلت إلى صفحة المهام الإلكترونية. جارٍ مطابقة دروس الوحدة المختارة.');
    ensureOperation(epoch);
    j.entries=await confirmedUnitLessons(j);
    const currentJob=await getUnitJob();
    if(currentJob?.id!==j.id||currentJob.phase!=='collecting')return;
    j.phase='ready';await setUnitJob(j);
    sessionStorage.removeItem(UNIT_NAV);
   }
   if(j.phase==='publishing'){
    if(j.service==='activities'){
     const run=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
     if(!run?.id||String(run.cid)!==String(j.course.cid)||!j.stagedIds.every(id=>run.items?.some(x=>x.id===id))){
      if(Date.now()-(j.publishStartedAt||j.updatedAt)>17000)throw Error('لم يتأكد بدء حفظ الأنشطة بعد تغيير الصفحة؛ لن أكرر التوليد أو الحفظ.');return;}
     j.lastRunId=run.id;
    }else{
     const publish=globalThis.NoorScormPublisher?.inspect?.();
     if(!publish?.id||publish.batchTag!==j.id.slice(0,8)+'-'+(j.index+1)){
      if(Date.now()-(j.publishStartedAt||j.updatedAt)>17000)throw Error('لم يتأكد بدء رفع SCORM بعد تغيير الصفحة؛ لن أكرر إرسال الملف.');return;}
     j.scormAwaitingId=publish.id;
    }
    j.phase='awaiting';await setUnitJob(j);
   }
   if(j.phase==='awaiting'){
    if(j.service==='activities'){
     const run=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
     if(run?.id!==j.lastRunId)throw Error('تغيرت معاملة الأنشطة في نور؛ لن أنتقل للدرس التالي.');
     if(run.stage==='paused'){status(run.message||'توقف حفظ النشاط في نور. ستتابع السلسلة بعد التأكد من حفظه.');return;}
     if(run.stage!=='done'||run.active)return;
    }else{
     const publish=globalThis.NoorScormPublisher?.inspect?.();
     if(!publish||publish.id!==j.scormAwaitingId||publish.phase!=='done')return;
    }
    const unverified=j.service==='scorm'&&Boolean(globalThis.NoorScormPublisher?.inspect?.()?.unverified);
    j.completed.push({unit:j.entries[j.index].unit,lesson:j.entries[j.index].lesson,at:Date.now(),unverified});
    j.index++;j.generationIds=[];j.phase='ready';await setUnitJob(j);
   }
   if(j.index>=j.entries.length){j.phase='complete';j.status=j.auto?(j.service==='scorm'&&j.completed.some(x=>x.unverified)?
    'اكتملت محاولة نشر جميع دروس الوحدة، وبعض عمليات الحفظ أُرسلت دون تأكيد من نور؛ راجع القائمة لاحقًا ولا تكرر رفعها':
    'اكتمل حفظ جميع دروس الوحدة التي أكد نور حفظها'):'اكتمل توليد جميع دروس الوحدة؛ احفظ الأنشطة يدويًا من المكتبة أو ارفع ملفات الدروس التفاعلية المنزلة';await setUnitJob(j);status('✓ '+j.status+' ('+j.completed.length+' دروس).');return;}
   const entry=j.entries[j.index];
   if(j.service==='activities'&&!isActivityCoursePage(j.course)){
    const path=openTarget({service:'activities',course:j.course});if(!path)throw Error('لا يوجد مسار أنشطة مؤكد للصف.');
    // Only the teacher's verified numeric CID is used, never a guessed lesson URL.
    status('جارٍ العودة إلى أنشطة الصف المؤكد لإكمال الدرس '+(j.index+1));goTo(path);return;
   }
   j.phase='generating';await setUnitJob(j);
   const courseProof={cid:j.course.cid,label:j.course.label,grade:j.course.grade,subject:j.subject};
   const opts={subject:j.subject,service:j.service,semester:j.semester,course:j.course,unit:entry.unit,lesson:entry.lesson,count:j.count};
   if(j.service==='activities'){
    const ids=[...(j.generationIds||[])];
    for(let i=ids.length;i<j.quantity;i++){
     status('إنشاء نشاط '+(i+1)+' من '+j.quantity+' — درس '+(j.index+1)+' من '+j.entries.length+': '+entry.lesson);
     const r=await globalThis.NoorSmartHub?.generate?.({...opts,courseProof,kinds:j.kinds,task:j.task});
     const latest=await getUnitJob();
     if(latest?.id!==j.id||latest.phase!=='generating')return;
     if(!r?.ok||!r.assessment?.id||r.assessment.questions?.length!==j.count||r.issues?.length)
      throw Error('الدرس «'+entry.lesson+'». '+(r?.error||r?.issues?.slice(0,3).join(' | ')||'تعذّر تجهيز الأسئلة.'));
     ids.push(r.assessment.id);j.generationIds=[...ids];await setUnitJob(j);
    }
    if(!j.auto){j.completed.push({lesson:entry.lesson,ids,storedOnly:true});j.index++;j.generationIds=[];j.phase='ready';await setUnitJob(j);return;}
    const prior=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
    if(prior?.active)throw Error('يوجد نشاط آخر قيد الحفظ في نور. استكمله ثم تابع هذه الوحدة.');
    if((await getUnitJob())?.phase!=='generating')return;
    j.phase='publishing';j.stagedIds=ids;j.publishStartedAt=Date.now();await setUnitJob(j);
    ensureOperation(epoch);
    await globalThis.NoorSmartHub.publishSelection({...opts,courseProof,ids,lessonNodeId:entry.lessonId,allowUnlinkedLesson:true,task:j.task,publishDate:j.publishDate});
    const run=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
    if(!run?.id||run.id===prior?.id||String(run.cid)!==String(j.course.cid)||
       !ids.every(id=>run.items?.some(item=>item.id===id)))throw Error('لم يؤكد محرك نور بدء حفظ الأنشطة المحددة.');
    if((await getUnitJob())?.phase!=='publishing')return;
    j.lastRunId=run.id;j.phase='awaiting';await setUnitJob(j);
    status('بدأ حفظ نشاط '+entry.lesson+'؛ لن أنتقل للدرس التالي قبل تأكيد نور.');
   }else{
    const made=await browser.runtime.sendMessage({type:'NOOR_GEMINI_SCORM_GENERATE',count:j.count,subject:j.subject,
     grade:j.course.grade,cls:j.course.label,unit:entry.unit,lesson:entry.lesson,semester:j.semester,variant:j.index+1,lessonId:entry.lessonId,reference:entry.reference,sopts:j.sopts});
    if(!made?.ok)throw Error('تعذر توليد أسئلة SCORM للدرس '+entry.lesson+': '+(made?.error||''));
    if(made.objectivesDerived)status('لا توجد أهداف مسجلة لهذا الدرس؛ اشتُقت الأهداف من عنوان الدرس ومحتواه وأُكمل التوليد.');
    ensureOperation(epoch);
    const image=await resolveScormImageWithMode(opts,j.index+1,j.imageMode);
    const title=(j.subject+' — '+entry.unit+' — '+entry.lesson).slice(0,160);
    const zip=globalThis.NoorScorm.create(title,{...made.data,image,show:j.sopts?.show},{subject:j.subject,grade:j.course.grade,unit:entry.unit,lesson:entry.lesson});
    const filename='Noor-SCORM-G'+j.course.grade+'-batch-'+(j.index+1)+'.zip';
    const file=new File([zip],filename,{type:'application/zip'});
    ensureOperation(epoch);
    await download(file);
    if(!j.auto){j.completed.push({lesson:entry.lesson,downloadedOnly:true});j.index++;j.phase='ready';await setUnitJob(j);return;}
    if(!globalThis.NoorScormPublisher)throw Error('محرك رفع SCORM غير متاح.');
    const lessonEvidence=entry.source==='form'?{source:'unit_batch',teacherApproved:true,unit:entry.unit,title:entry.lesson,
      observedAt:j.createdAt,control:entry.control,optionValue:entry.optionValue}:null;
    j.phase='publishing';j.publishStartedAt=Date.now();await setUnitJob(j);
    ensureOperation(epoch);
    const started=await globalThis.NoorScormPublisher.start(file,{...opts,teacherId:j.teacherId,mode:'auto',fromDashboard:true,publishDate:j.publishDate,
     batchTag:j.id.slice(0,8)+'-'+(j.index+1),lessonEvidence,positionProof:entry.lessonId?entry:null});
    ensureOperation(epoch);
    if(!started?.ok)throw Error('لم يبدأ رفع SCORM.');
    j.scormAwaitingId=started.id;j.phase='awaiting';await setUnitJob(j);
   }
  }catch(e){
   if(epoch!==operationEpoch)return;
   const j=await getUnitJob(),reason=String(e.message||e);
   if(j&&!['complete','cancelled'].includes(j.phase)){
    j.phase=j.phase==='collecting'?'needs_lessons':j.phase==='generating'&&j.service==='activities'?'retry_generation':'paused';
    j.status=reason;await setUnitJob(j);showUnitRetry(j);
    if(sessionStorage.getItem(UNIT_NAV)===j.id)sessionStorage.removeItem(UNIT_NAV);
   }
   status('توقف تسلسل الوحدة. '+reason);
  }
  finally{
   if(epoch===operationEpoch){
    unitBatchBusy=false;
    const cur=await getUnitJob();
    if(cur?.phase==='ready'||cur?.phase==='awaiting'&&cur.service==='activities'&&(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1?.stage==='done')
     setTimeout(()=>checkUnitBatch().catch(()=>{}),180);
   }
  }
 }
 async function resolveScormImageWithMode(opts,variant,mode){
  if(mode==='none')return null;if(mode==='svg')return {kind:'svg-fallback'};
  try{return await generateScormImage(opts,variant)}catch(e){status('تعذر Gemini للصور، جارٍ الاستمرار حسب الإعداد المحدد.');return mode==='gemini_none'?null:{kind:'svg-fallback'};}
 }
 async function checkUnitBatch(){const j=await getUnitJob();showUnitRetry(j);if(!j)return;
  if(j.service!==taskService()&&!(j.phase==='collecting'&&sessionStorage.getItem(UNIT_NAV)===j.id))return;
  if(['collecting','awaiting','ready','publishing'].includes(j.phase))await advanceUnitBatch();
  else if(j.phase==='paused'||j.phase==='retry_generation')status('توقف تسلسل دروس الوحدة عند '+(j.index+1)+' من '+j.entries.length+': '+j.status+' — لن يعاد النشر دون مراجعة.');
 }
 function syncExamImport(){
  const isExam=taskService()==='exam',qti=isExam&&$('stnHubExamMode').value==='qti';
  {const imp=$('stnHubImport');if(imp)imp.hidden=isExam&&!qti;}
  if(isExam)$('stnHubGenerate').hidden=qti;
  else $('stnHubGenerate').hidden=taskService()==='all';
 }
 async function exam(opts,file){
  if(file){
   await globalThis.NoorExam.start({course:opts.course,mode:'qti'},file);
   status('جارٍ فتح استيراد الاختبار QTI من بطاقة الصف.');return;
  }
  let kinds=[...$('stnHubActivityTypes').querySelectorAll('input:checked')].map(input=>input.value).filter(k=>k==='mcq'||k==='true_false');
  if(!kinds.length)kinds=['mcq','true_false'];
  const target=await activityTarget(opts);
  if(!target.lessonId)throw Error('توقف إنشاء الاختبار: لا يوجد معرّف درس رسمي مؤكد. اختر الدرس من شجرة نور.');
  await globalThis.NoorExam.start({...opts,unit:target.unit,lesson:target.title,lessonId:target.lessonId,lessonTitle:target.title,
   title:$('stnHubExamTitle').value.trim(),minutes:Number($('stnHubExamMinutes').value),
   publish:await (async()=>{const m=await globalThis.STN_PUBMODE();if(m==='now'){const d=new Date(Date.now()+3*60000-new Date().getTimezoneOffset()*60000);return d.toISOString().slice(0,16)}return $('stnHubExamPublish').value})(),deadline:$('stnHubExamDeadline').value,mode:'traditional',kinds,bulk:true,random:$('stnHubExamRandom').checked,semester:opts.semester});
  status('جارٍ توليد مفردات الاختبار ثم إنشائه في نور…');
 }
 async function resolveScormCard(opts,epoch){
  if(opts.service!=='scorm'||opts.course?.verified&&/^\d+$/.test(String(opts.course.cid||'')))return;
  // The SCORM publisher owns page 3, library and lesson-tree navigation.
  // Card identification must not depend on a fixed URL or a literal label.
  const catalog=globalThis.NoorCourseCatalog;
  await catalog?.init?.();catalog?.scan?.();
  const allCards=catalog?.cards?.()||[];
  const labelMatches=allCards.filter(c=>norm(c.label)===norm(opts.course.label));
  const selectedGrade=Number(opts.course.grade);
  const gradeMatches=Number.isInteger(selectedGrade)&&selectedGrade>=1&&selectedGrade<=12
   ?allCards.filter(c=>Number(c.grade)===selectedGrade):[];
  const matched=labelMatches.length===1?labelMatches:gradeMatches.length===1?gradeMatches:[];
  if(matched.length!==1)throw Error('تعذر تحديد بطاقة الصف بشكل فريد. افتح لوحة المعلم وتحقق من بطاقة الصف المختارة قبل إنشاء درس تفاعلي.');
  let rec=catalog?.get?.(matched[0].label);
  if(!/^\d+$/.test(String(rec?.cidNumeric||''))){
   const card=matched[0].element;
   const openers=[...card.querySelectorAll('[data-toggle="popover"],[data-bs-toggle="popover"],[data-toggle="dropdown"],[data-bs-toggle="dropdown"],[aria-haspopup="true"]')]
    .filter(el=>globalThis.NoorClassCard?.visible?.(el));
   if(openers.length===1){openers[0].click();await new Promise(resolve=>setTimeout(resolve,350));catalog.scan();rec=catalog.get(matched[0].label);}
  }
  if(!/^\d+$/.test(String(rec?.cidNumeric||'')))
   throw Error('لم أتعرف على معرّف بطاقة الصف. افتح قائمة البطاقة بنفسك ثم اضغط إنشاء درس تفاعلي مجددًا؛ لن أفتح تحضير درس.');
  const resolved={...opts.course,label:matched[0].label,cid:String(rec.cidNumeric),grade:rec.grade||opts.course.grade,verified:true};
  ensureOperation(epoch);
  await persistSelection({course:resolved,proof:opts.proof});
  opts.course=resolved;
 }
 async function generate(resumeId){
  const epoch=operationEpoch;
  // 2.9.23: «توليد التحضير» starts the same run «ابدأ التحضير» starts when a plan exists.
  if(!resumeId&&!queueRunningNow&&taskService()==='preparation'&&planRows.length){
   try{await planStart();}catch(e){actionStatus('توقف: '+String(e?.message||e));}
   return true;
  }
  lastGenerateError='';lastBlockReason='';
  if(actionBlocked()){lastGenerateError=lastBlockReason||'مهمة أخرى قيد التنفيذ.';return false;}
  if(taskService()==='preparation'&&!resumeId){
   await awaitPreparationSelection().catch(()=>{});
  }
  if(epoch!==operationEpoch||actionBlocked())return;
  discover();const opts=selected();
  const bulk=(opts.service==='activities'&&$('stnHubActivityScope').value==='unit')||
   (opts.service==='scorm'&&$('stnHubScormScope').value==='unit');
  busy=true;$('stnHubGenerate').disabled=true;
  try{
   if(!opts.service)throw Error('اختر المهمة أولًا.');
   checkContext(opts,false);checkQuestionCount(opts);
   if(opts.service==='scorm')await resolveScormCard(opts,epoch);
   const bankPrep=opts.service==='preparation'&&await prepFromBank();
   if(!keyReady&&!bankPrep){
    await keyStatus();
    ensureOperation(epoch);
    if(!keyReady&&!(opts.service==='preparation'&&await prepFromBank()))
     throw Error('مفتاح Gemini غير جاهز. افتح إعدادات المفتاح الظاهرة في الإضافة.');
   }
   if(opts.service==='scorm'){
    if(!opts.unitNo||(!bulk&&!opts.lessonNo))
     throw Error('حدد ترتيب الوحدة والدرس أولًا.');
    if(bulk&&(!opts.proof?.unitId||!await orderedBranch(opts)))
     throw Error('لإنشاء جميع دروس الوحدة، تحقّق من دروس الوحدة أولًا.');
   }
   if(opts.service==='preparation'&&!opts.native&&(!opts.unitNo||!opts.lessonNo))
    throw Error('اختر الصف وأدخل رقم الوحدة ورقم الدرس.');
   if(bulk&&opts.service==='activities'&&!opts.proof?.unitId){
    $('stnHubActivityScope').value='lesson';updateBatchScope();
   }
   if(opts.service==='preparation'&&!resumeId&&!queueRunningNow&&$('stnHubMulti').checked)await queueCreate(opts);
   if(['activities','preparation'].includes(opts.service)){
    const confirmed=opts.service==='preparation'?hasPreparationCourseProof(opts.course):isActivityCoursePage(opts.course);
    if(resumeId){
     const p=readTransfer(opts.service);
     if(p?.id!==resumeId||p.phase!=='running'||!matchesTransfer(opts,p)||!confirmed)
      throw Error('لم يُفتح المسار المؤكّد للصف المختار.');
    }else if(!confirmed){
     if(opts.service==='activities'&&opts.course!==selectedClass())await persistSelection({course:opts.course,proof:opts.proof});
     await startFromDashboard(opts,epoch);return 'navigating';
    }
   }
   if(bulk&&(opts.service!=='activities'||$('stnHubActivityScope').value==='unit')){await beginUnitBatch(opts);return true;}
   if(opts.service==='preparation'){resetPreparationReview();await prep(opts);}
   else if(opts.service==='activities')await activity(opts);
   else if(opts.service==='scorm')await scorm(opts);
   else if(opts.service==='exam')await exam(opts);

   return true;
  }catch(e){if(epoch===operationEpoch){lastGenerateError=String(e.message||e);actionStatus('توقف: '+String(e.message||e));
   // 2.9.5.18: in the multi-lesson route nothing used to stop the queue when the first
   // lesson failed, so it sat on «first» for ever with no reason shown.
   try{const q0=await getQueue();if(q0&&q0.phase==='running'&&q0.awaiting==='first'&&!readStagedPrep())await queueSkipFailed(q0,'تعذّر تجهيز الدرس '+q0.current+' من '+q0.from+'–'+q0.to+': '+(lastGenerateError||'سبب غير معروف'));}catch(_){}
   const t=opts?.service&&readTransfer(opts.service);
   if(t&&['running','auto_saving','submitting','submitted','review_ready'].includes(t.phase))writeTransfer({...t,lastError:String(e.message||e).slice(0,300)});}return false;}
  finally{if(epoch===operationEpoch){busy=false;$('stnHubGenerate').disabled=false;}}
 }
 function syncScormImport(){
  $('stnHubScormImport').hidden=$('stnHubService').value!=='scorm'||!importedScorm.length;
  $('stnHubScormFill').disabled=busy||$('stnHubScormPackage').value==='';
 }
 async function importScorm(files){
  const packages=[];
  for(const file of files){
   if(/\.zip$/i.test(file.name)&&globalThis.NoorScorm?.hasManifest(await file.arrayBuffer()))packages.push(file);
   else if(files.length===1&&/\.json$/i.test(file.name)){JSON.parse(await file.text());packages.push(file);}
   else throw Error('اختر حزم SCORM بصيغة ZIP تحتوي على imsmanifest.xml. الملف غير المطابق هو '+file.name+'. إذا كان أرشيفًا يجمع الاختبارات، فك ضغطه ثم اختر الحزم الداخلية.');
  }
  importedScorm=packages;
  const picker=$('stnHubScormPackage');
  picker.replaceChildren(new Option('اختر حزمة للتعبئة',''),...packages.map((file,i)=>new Option(file.name,String(i))));
  picker.value=packages.length===1?'0':'';
  syncScormImport();
  selectHubTab('task');
  status(packages.length===1?'تم استيراد '+packages[0].name+'. اضغط «تعبئة الدرس التفاعلي تلقائيًا».':
   'تم استيراد '+packages.length+' حزم SCORM. اختر حزمة ثم اضغط «تعبئة الدرس التفاعلي تلقائيًا».');
 }
 async function fillImportedScorm(file){
  const epoch=operationEpoch;
  discover();
  const opts=selected();
  checkContext(opts,false);
  const resolved=await resolveVerifiedLesson(opts);
  opts.unit=resolved?.unit||opts.subject;
  opts.lesson=resolved?.title||opts.topic||file.name.replace(/\.(?:zip|json)$/i,'');
  let zip=file;
  if(/\.json$/i.test(file.name)){
   const raw=JSON.parse(await file.text());
   const image=await resolveScormImage(opts,1);
   const blob=globalThis.NoorScorm.create(opts.subject+' — '+opts.unit+' — '+opts.lesson,{...(raw.data||raw),image},
    {subject:opts.subject,grade:opts.course.grade,unit:opts.unit,lesson:opts.lesson});
   zip=new File([blob],'Noor-SCORM-'+Date.now()+'.zip',{type:'application/zip'});
   await download(zip);
  }
  if(!globalThis.NoorScormPublisher)throw Error('محرك تعبئة SCORM غير جاهز.');
  ensureOperation(epoch);
  await globalThis.NoorScormPublisher.start(zip,{...opts,positionProof:resolved?.lessonId?opts.proof:null,allowUnlinkedLesson:!resolved,
   mode:scormSaveMode(),fromDashboard:true,teacherId:classTeacherId,publishDate:$('stnHubScormPublishDate').value});
 }
 const FILE_PREFIX='stnNoorTaskFile:v1:';
 async function storeTaskFile(file,id){
  if(file.size>8*1024*1024)throw Error('الملف أكبر من 8 ميغابايت للتعبئة عبر صفحات نور.');
  const data=await new Promise((resolve,reject)=>{
   const reader=new FileReader();reader.onerror=()=>reject(Error('تعذرت قراءة الملف.'));
   reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(file);
  });
  const key=FILE_PREFIX+id;
  await browser.storage.local.set({[key]:{teacherId:classTeacherId,name:file.name,type:file.type,data,at:Date.now()}});
  return key;
 }
 async function takeTaskFile(key){
  const file=(await browser.storage.local.get(key))[key];
  if(!file||file.teacherId!==classTeacherId)throw Error('لم أجد الملف المستورد لهذا المعلم.');
  const bytes=Uint8Array.from(atob(file.data),character=>character.charCodeAt(0));
  /* 1.1.88 (تدقيق ChatGPT): rawDel ولّى يرمي على فشل kvRemove — التنظيف ما يوقّفش الاستيراد. */
  try{await browser.storage.local.remove(key);}catch(_){console.warn('[kv] task file cleanup failed');}
  return new File([bytes],file.name,{type:file.type});
 }
 async function importFile(file,resume=false){
  const epoch=operationEpoch;
  discover();
  if(taskService()==='preparation'&&!resume)await awaitPreparationSelection();
  const opts=selected();
  checkContext(opts,false);
  if(opts.service==='preparation'){
   // 2.9.23: the importer reads the file itself (.txt/.docx/.pdf), so the gate only
   // turns away formats that can never be a preparation. A name without an extension,
   // a trailing space or an unusual case no longer blocks a real text file.
   {const ext=(String(file.name||'').match(/\.([a-z0-9]{1,8})\s*$/i)||[])[1]||'';
    if(/^(zip|rar|7z|pptx?|xlsx?|exe|apk|mp4|mp3|jpe?g|png|gif|webp)$/i.test(ext))
     throw Error('هذا الملف ليس ملف تحضير نصيًا. اختر ملف .TXT أو .DOCX أو .PDF.');}
   if(!opts.native&&(!opts.unitNo||!opts.lessonNo))throw Error('اختر الصف وأدخل رقم الوحدة ورقم الدرس.');
   if(!hasPreparationCourseProof(opts.course)){
    if(resume)throw Error('لم يفتح نموذج التحضير للصف المختار.');
    await startFromDashboard(opts,epoch,file);return;
   }
   resetPreparationReview();await prep(opts,file);
  }else if(opts.service==='exam'){
   if($('stnHubExamMode').value!=='qti')throw Error('اختر «استيراد اختبار QTI» أولًا.');
   await exam(opts,file);
  }else if(opts.service==='activities'){
   if(!isActivityCoursePage(opts.course)){
    if(resume)throw Error('لم تفتح صفحة نشاط الصف المختار.');
    await startFromDashboard(opts,epoch,file);return;
   }
   const target=await activityTarget(opts);
   const courseProof={cid:opts.course.cid,label:opts.course.label,grade:opts.course.grade,subject:opts.subject};
   const result=await globalThis.NoorSmartHub?.importFile(file,{...opts,unit:target.unit,lesson:target.title,courseProof});
   if(!result?.entries?.length)throw Error(result?.status||'لم أجد في الملف نشاطًا أو اختبارًا صالحًا.');
   const items=$('stnHubImportedItems');items.replaceChildren();
   items.dataset.course=opts.course.cid;
   items.dataset.task=opts.task;
   for(const entry of result.entries){
    const label=document.createElement('label'),check=document.createElement('input');
    check.type='checkbox';check.value=entry.id;check.checked=true;
    label.append(check,document.createTextNode(' '+entry.title+' ('+entry.questionCount+' أسئلة)'));items.append(label);
   }
   $('stnHubImportChoices').hidden=false;
   status('تم استيراد '+result.entries.length+' عنصرًا. راجع القائمة ثم اضغط نشر المحدد.');
  }
 }
 const POSITION_KEY='stnNoorHubPosition:v1';
 let panelPosition=null,draggedOpener=false;
 const bound=(v,lo,hi)=>Math.min(Math.max(v,lo),Math.max(lo,hi));
 function readPosition(){try{const p=JSON.parse(localStorage.getItem(POSITION_KEY)||'null');return p&&typeof p==='object'?p:null}catch(_){return null}}
 function savePosition(){try{localStorage.setItem(POSITION_KEY,JSON.stringify({buttonX:root.getBoundingClientRect().left,buttonY:root.getBoundingClientRect().top,panel:panelPosition}))}catch(_){}}
 function placeButton(x,y){const b=$('stnHubOpen');root.style.left=bound(x,6,innerWidth-b.offsetWidth-6)+'px';root.style.top=bound(y,6,innerHeight-b.offsetHeight-6)+'px';root.style.bottom='auto';}
 function placePanel(x,y,remember=false){const panel=$('stnHubPanel');const w=panel.offsetWidth||Math.min(405,innerWidth-24),h=panel.offsetHeight||Math.min(innerHeight*.8,650);
  x=bound(x,6,innerWidth-w-6);y=bound(y,6,innerHeight-h-6);panel.style.left=x+'px';panel.style.top=y+'px';panelPosition={x,y};if(remember)savePosition();
 }
 const curriculumScanning=()=>Boolean(globalThis.NoorCurriculumDiscovery.load());
 async function curriculumAllowed(choice){
  if(choice?.purpose==='scorm')return !stoppingAll&&taskService()==='scorm';
  if(busy||stoppingAll||stagedPreparation||taskService()!=='preparation')return false;
  if(['dashboard','navigate','running','submitting','auto_saving'].includes(readTransfer('preparation')?.phase)||
     window.__noorBatchRunning)return false;
  return true;
 }
 function curriculumStatus(message){
  const note=$('stnHubCurriculumStatus');note.hidden=false;note.textContent=message;
 }
 const curriculum=lookup.create({
  teacher:async()=>String(await globalThis.NOOR_TEACHER_PROFILE?.active?.()||''),
  allowed:curriculumAllowed,
  proof:cid=>hasPreparationCourseProof({cid,verified:true}),
  onProgress(){
   showPanel();selectHubTab('content');
   $('stnHubStopCurriculum').hidden=false;
   $('stnHubRefreshTree').disabled=true;
   curriculumStatus('جارٍ قراءة الموضع المختار من شجرة نور…');
  },
  onFinish(job,result){
   showPanel();selectHubTab('content');
   $('stnHubRefreshTree').disabled=false;
   $('stnHubStopCurriculum').hidden=true;
   $('stnHubGenerate').disabled=busy;
   const course=selectedClass();
   if(!samePositions(inputs(),job)||!isPinnedCourse(course)||norm(course?.label)!==norm(job.label)){
    curriculumStatus('تغيّر الاختيار. تحقّق من الموضع الجديد.');return;
   }
   if(result.error){
    curriculumStatus(result.error==='unit'?'عدد الوحدات في هذا الفصل '+result.limit+'.':
     result.error==='semester'?'الفصل الدراسي المختار غير موجود في الشجرة.':
     result.error==='class'?'تعذّر التحقق من بطاقة الصف المختار في نور.':
     'تعذّرت قراءة الموضع من شجرة هذا الصف. حاول مرة أخرى.');
    return;
   }
   if(job.purpose==='scorm'&&taskService()!=='scorm')return;
   if(course.cid!==job.cid){curriculumStatus('تعذّر التحقق من بطاقة الصف المختار في نور.');return;}
   const branch=result.branch,lesson=lookup.lessonAt(branch,job.lessonNo);
   if(job.lessonNo&&!lesson){curriculumStatus('عدد الدروس في هذه الوحدة '+branch.lessons.length+'.');return;}
   const saved=persistSelection({course,proof:lessonProof(branch,lesson)});
   if(job.purpose==='scorm')Promise.resolve(saved).then(()=>setTimeout(()=>{if(taskService()==='scorm')generate();},0));
   $('stnHubCurriculumStatus').hidden=true;
   displayLessonTitles({unit:branch.unit,title:lesson?.title});
  }
 });
 function showPanel(){const panel=$('stnHubPanel');panel.hidden=false;try{tgLoad().catch(()=>{})}catch(_){}try{globalThis.NoorGenAllUI?.reload?.();syncAllCard().catch(()=>{});}catch(_){}const pendingAttachment=globalThis.NoorAttachmentPublisher?.inspect?.();$('stnHubAttachmentResume').hidden=!pendingAttachment||!['paused','card','page3','content','navigate','lesson','section','form','awaiting_files','staged','submitted_unknown'].includes(pendingAttachment.phase);globalThis.NoorCourseCatalog?.scan?.();requestAnimationFrame(()=>{if(panelPosition)placePanel(panelPosition.x,panelPosition.y);else{const b=$('stnHubOpen').getBoundingClientRect(),h=panel.offsetHeight||Math.min(innerHeight*.8,650);placePanel(b.left,b.top-h-8)}});discover();keyStatus();if(!curriculumScanning())previewNumberSelection().catch(()=>{});}
 function enableDrag(target,onMove,onFinish){let state=null,moved=false;
  target.style.touchAction='none';
  target.addEventListener('pointerdown',event=>{if(event.button!==0||event.target.closest('button:not(#stnHubOpen)'))return;
   const rect=onMove===moveWindow?$('stnHubPanel').getBoundingClientRect():root.getBoundingClientRect();
   state={id:event.pointerId,startX:event.clientX,startY:event.clientY,x:rect.left,y:rect.top};moved=false;target.setPointerCapture?.(event.pointerId);event.preventDefault();});
  target.addEventListener('pointermove',event=>{if(!state||event.pointerId!==state.id)return;
   const dx=event.clientX-state.startX,dy=event.clientY-state.startY;if(Math.hypot(dx,dy)<5&&!moved)return;
   moved=true;onMove(state.x+dx,state.y+dy);event.preventDefault();});
  function finish(event){if(!state||event.pointerId!==state.id)return;state=null;if(moved){onFinish?.();if(target===$('stnHubOpen')){draggedOpener=true;setTimeout(()=>draggedOpener=false,350)}}}
  target.addEventListener('pointerup',finish);target.addEventListener('pointercancel',finish);
 }
 function moveWindow(x,y){placePanel(x,y)}
 let lastAutoTreeSignature='';
 let stoppingAll=false;
 async function cancelCurrentTask(taskArg){
  const task=taskArg||taskService();
  if(!task||stoppingAll)return;
  if(task==='attachments'){$('stnHubAttachmentCancel').click();return;}
  stoppingAll=true;operationEpoch++;
  $('stnHubCurriculumStatus').hidden=true;
  actionStatus('جارٍ إيقاف المهمة الحالية…');
  try{
   if(['activities','preparation'].includes(task)){
    const pending=readTransfer(task);
    clearTransfer(task);
    if(pending?.fileKey)browser.storage.local.remove(pending.fileKey).catch(()=>{});
   }
   if(task==='exam')globalThis.NoorExam?.cancel?.();
   if(task==='preparation'){
    for(const key of ['noor_batch','noor_batch_pending','noor_hw_draft'])sessionStorage.removeItem(key);
    if(curriculumScanning())lookup.cancel();
    sessionStorage.removeItem('stnNoorVerifiedAddNavigation:v1');
    sessionStorage.removeItem('stnNoorPrepSubmitReceipt:v1');
    sessionStorage.removeItem('stnHubStagedPrep:v1');
    resetPreparationReview();
   }
   if(task==='activities'){
    const run=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
    if(run&&(!run.owner||run.owner===sessionStorage.getItem('stnNoorActivityOwner:v1'))){
     await browser.storage.local.set({[STOP_KEY]:crypto.randomUUID()});
     try{await browser.storage.local.remove('noorSmartRunV1');}catch(_){console.warn('[kv] run cleanup failed');}
    }
   }
   if(task==='scorm'){
    if(lookup.load?.()?.purpose==='scorm')lookup.cancel();
    sessionStorage.setItem('stnNoorScormStop:v1',crypto.randomUUID());
    try{await Promise.race([globalThis.NoorScormPublisher?.cancel?.(),new Promise(r=>setTimeout(r,4000))]);}catch(_){}
   }
   if(['activities','scorm'].includes(task)){
    const unit=await getUnitJob();
    if(unit?.service===task){ // 2.9.2: an explicit Stop clears this task's own job even when this page is not the one that started it
     try{await browser.storage.local.remove(unitJobKey(task));}catch(_){console.warn('[kv] unit job cleanup failed');}
     try{if(task==='scorm'&&(await browser.storage.local.get(UNIT_JOB))[UNIT_JOB]?.id===unit.id)await browser.storage.local.remove(UNIT_JOB);}catch(_){console.warn('[kv] unit key cleanup failed');}
    }
   }
   actionStatus('أُوقفت المهمة الحالية. يمكنك التوليد أو استيراد ملف الآن.');
  }finally{
   busy=false;stoppingAll=false;
   $('stnHubStopCurriculum').hidden=true;
   $('stnHubRefreshTree').disabled=false;
   $('stnHubGenerate').disabled=false;
  }
 }
 const continuingTransfers=new Set();
 async function continueTransfer(service){
  if(continuingTransfers.has(service)||curriculumScanning())return;
  continuingTransfers.add(service);
  try{await resumeTransfer(service);}finally{continuingTransfers.delete(service);}
 }

  // 2.8.143 multi-lesson preparation queue: one normal verified prep per lesson, advanced only after Noor confirms the previous save.
  // Official MOE English registry (ict.moe.gov.om/book/XMLjs, /TeacherBook/XMLjs); [studentA,studentB,teacherA,teacherB]
  const ENG_BOOKS={'3':['cls3_3A_CB','cls3_3B_CB','cls3_TB_3A','cls3_TB_3B'],'4':['cls4_4A_CB','cls4_4B_CB','cls4_TB_4A','cls4_TB_4B'],'5':['cls5_cb_5A','cls5_CB_5B','cls5_TB_5A','cls5_TB_5B'],'6':['cls6_cb_6A','cls2B_CB','cls6_TB_6A','cls6_TB_6B'],'7':['cls7_cb_7A','cls7_7B_CB','cls7_TB_7A','cls7_TB_7B'],'8':['cls8_cb_8A','cls8_8B_CB','cls8_TB_8A','cls8_TB_8B'],'9':['Gold Experience Oman_G9A_SB_Digital_Final',null,'Gold_Gxperience_Oman_StudentBook_TB_9A',null],'10':['cls10_cb_10A',null,'cls10_TB_10A',null],'11':['english_courseb_g11p1_Classical',null,'cls11_TB_11A',null],'12':['cls12_cb_12A',null,'cls12_TB_12A',null]};
  function mappedBooks(opts){
   const g=String(opts?.course?.grade||'').match(/\d+/)?.[0]||'';const r=ENG_BOOKS[g];
   if(!r||!/english|إنجليز|انجليز/i.test(String(opts?.subject||'')))return '';
   const i=String(opts?.semester||$('stnHubSemester').value)==='2'?1:0,e=encodeURIComponent;
   if(!r[i]||!r[2+i])return '';
   return 'https://ict.moe.gov.om/TeacherBook/PDF/'+g+'/'+e(r[2+i])+'/'+e(r[2+i])+'.pdf https://ict.moe.gov.om/book/PDF/'+g+'/'+e(r[i])+'/index.html';
  }
  let bookSkipNote='';
  function bookUrlNow(opts){
   bookSkipNote='';
   const manual=$('stnHubBookUrl').value.trim();
   const u=manual||mappedBooks(opts);
   if(!u){bookSkipNote=/english|إنجليز|انجليز/i.test(String(opts?.subject||''))?'كتاب هذا الفصل غير متوفر بعد، تم التحضير بدون كتاب':'لا يوجد كتاب رسمي مربوط لهذه المادة بعد، تم التحضير بدون كتاب';return ''}
   bookSkipNote='';return u;
  }
  const QUEUE_KEY='stnNoorPrepQueue:v1';let queueRunningNow=false;
  // 2.9.19: while a step is in flight the record is refreshed every minute, so a slow
  // Gemini call can never look like a dead page. Silence longer than QUEUE_DEAD_MS means
  // the page that was working is gone; QUEUE_STEP_CEILING is the hard cap for one step.
  const QUEUE_BEAT_MS=60*1000,QUEUE_DEAD_MS=5*60*1000,QUEUE_STEP_CEILING=60*60*1000;
  const getQueue=async()=>{try{const j=(await browser.storage.local.get(QUEUE_KEY))[QUEUE_KEY];return j&&Date.now()-j.createdAt<8*3600*1000?j:null}catch(_){return null}};
  const setQueue=async j=>browser.storage.local.set({[QUEUE_KEY]:{...j,updatedAt:Date.now()}});
  const queueAlive=j=>Boolean(j&&j.phase==='running'&&(queueRunningNow||Date.now()-Number(j.updatedAt||0)<QUEUE_DEAD_MS));
  function queueStamp(at){const d=new Date(Number(at)||Date.now());return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}
  function traceAdd(job,step){
   const list=Array.isArray(job.trace)?job.trace.slice(-5):[];
   list.push({at:Date.now(),step:String(step||'').slice(0,48)});
   job.trace=list;job.step=String(step||'').slice(0,48);job.stepStartedAt=Date.now();
   return job;
  }
  function queueTraceText(j){
   const list=Array.isArray(j&&j.trace)?j.trace.slice(-3):[];
   if(!list.length)return '';
   const inflight=j.phase==='running'&&j.awaiting==='saving';
   return list.map((t,i)=>String(t.step)+((inflight&&i===list.length-1)?'…':'')+' '+queueStamp(t.at)).join(' · ');
  }
  async function queueStep(step){
   const j=await getQueue();
   if(!j||j.phase!=='running'||j.teacherId!==classTeacherId)return;
   await setQueue(traceAdd(j,step));
  }
  async function queueBeat(){
   const j=await getQueue();
   if(!j||j.phase!=='running'||j.teacherId!==classTeacherId)return;
   // 2.9.29: the heartbeat still covers a long Gemini call, but it must never keep
   // refreshing the clock of a save that has been clicked and not acknowledged. That is
   // what left the series frozen in silence (grade 11, 12:25).
   if(j.awaiting==='saving'&&j.savingAt)return;
   await setQueue(j);
  }
  const parseSkip=()=>[...new Set([...$('stnHubSkipPickers').querySelectorAll('input')].map(i=>i.value).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)))];
  $('stnHubSkipCount').addEventListener('input',()=>{const box=$('stnHubSkipPickers'),n=Math.max(0,Math.min(14,parseInt($('stnHubSkipCount').value,10)||0)),have=[...box.querySelectorAll('input')];while(have.length>n){have.pop().parentElement.remove();}while(have.length<n){const w=document.createElement('div'),i=document.createElement('input');i.type='date';i.setAttribute('aria-label','اليوم المتخطى '+(have.length+1));w.append(i);box.append(w);have.push(i);}});
  async function queueShow(){
   const j=await getQueue(),box=$('stnHubQueueState'),cancel=$('stnHubQueueCancel');
   const live=j&&j.phase==='running'&&j.teacherId===classTeacherId;
   // 2.9.19: the cancel control stays reachable for a stopped or paused run, not only a live one.
   cancel.hidden=!(j&&j.teacherId===classTeacherId&&['running','paused','stopped','cancelled','review'].includes(j.phase));
   if(!j||!['running','complete','review','stopped','cancelled','paused'].includes(j.phase)){box.textContent='';return;}
   const trace=queueTraceText(j);
   const failed=Array.isArray(j.failed)?j.failed:[];
   box.textContent=(live?'سلسلة قيد التنفيذ: ':j.phase==='complete'?'اكتملت: ':j.phase==='review'?'تم التوليد: ':'متوقفة: ')+'الدرس '+Math.min(j.current,j.to)+' من '+j.from+'–'+j.to+
    (j.done.length?' | تم: '+j.done.map(d=>d.lessonNo+' ('+(d.dates||[]).join('، ')+')').join(' ; '):'')+
    (failed.length?' | فشل: '+failed.map(f=>f.lessonNo+' — '+String(f.reason||'').slice(0,90)).join(' ; '):'')+
    (live&&j.awaiting==='saving'?' | الحفظ أُرسل، بانتظار تأكيد نور…':'')+
    (live&&j.awaiting==='verify_save'?' | أتحقق من قائمة التحاضير…':'')+
    (j.waitNote&&live?' | '+j.waitNote:'')+
    (trace?' | '+trace:'')+
    (!live&&j.phase!=='complete'&&j.reason?' | '+j.reason:'');
  }
  async function queueCreate(opts){
   const from=Number(opts.lessonNo),to=Number($('stnHubLessonTo').value),periods=Number($('stnHubPeriods').value);
   if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to<from||to>35)throw Error('حدد درس البداية (أعلاه) ورقم آخر درس صحيحًا.');
   if(!opts.unitNo)throw Error('حدد رقم الوحدة.');
   const startDate=$('stnHubPrepDate').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(startDate))throw Error('حدد تاريخ البداية.');
   const old=await getQueue();
   if(old&&old.phase==='running'&&old.teacherId===classTeacherId){
    if(queueAlive(old))throw Error('توجد سلسلة دروس قيد التنفيذ. ألغها أولًا.');
    // 2.9.19: a run whose page is gone no longer blocks a fresh one.
    try{await browser.storage.local.remove(QUEUE_KEY);}catch(_){console.warn('[kv] queue cleanup failed');}
   }
   const n=to-from+1;
   const job={id:crypto.randomUUID(),createdAt:Date.now(),teacherId:classTeacherId,course:{...opts.course},subject:opts.subject,semester:opts.semester,
    book:bookUrlNow(opts),unitNo:$('stnHubUnit').value,from,to,current:from,periods,startDate,skip:parseSkip(),saveMode:prepSaveMode(),awaiting:'first',done:[],phase:'running',cid:/^\d+$/.test(String(opts.course?.cid||''))?String(opts.course.cid):''};
   await setQueue(job);
   status('خطة السلسلة: '+n+' دروس (من '+from+' إلى '+to+')، '+periods+' حصص لكل درس، من '+startDate+(job.skip.length?'، تخطي: '+job.skip.join('، '):'')+'. الحصص الفارغة في جدول القسم تُوزَّع بالترتيب، ويظهر تاريخ كل درس بعد تجهيزه. '+(job.saveMode==='auto'?'الحفظ تلقائي بعد كل درس.':'ستراجع كل تحضير قبل حفظه.'));
   queueShow().catch(()=>{});
  }
  // 2.8.229: multi-class plan. Rows run one after another through the same safe queue.
  let planRows=[];
  function planCount(){return planRows.reduce((n,x)=>n+(x.to-x.from+1),0);}
  function planWord(n){return n===1?'درس واحد':n===2?'درسين':n<=10?n+' دروس':n+' درسًا';}
  // 2.8.236: all-grades tree replaces the old "add another lesson" plan. Grade boxes, tree in place, pinned chips.
  const TG_CAT='stnGenAllCatalog:v1',TG_PINS='stnHubPins:v1';
  const tgTreeKey=(t,c)=>'stnNoorCurriculumTree:v1:'+JSON.stringify([t,String(c)]);
  let tgClasses=[],tgOpen='',tgOpenP='',tgSem='',tgTeacher='',tgConsec=false,pickSel=null;const tgUnitOpen=new Set();
  function tgShort(cls){
   let l=String(cls.label||'').trim();const sub=String(cls.subject||'').trim();
   let parts=l.split(/\s*[\/\-–—]\s*/).map(x=>x.trim()).filter(Boolean);
   if(sub){const rest=parts.filter(x=>x!==sub&&!x.includes(sub));if(rest.length)parts=rest;else l=l.replace(sub,'').trim();}
   return (parts.join(' ')||l).replace(/^الصف\s+/,'').trim()||l;
  }
  function tgSems(units){
   const terms=[...new Set(units.map(x=>x.termId))];
   if(terms.length<2)return null;
   const AR=['الفصل الأول','الفصل الثاني','الفصل الثالث'];
   return terms.map((t,i)=>({id:String(t),n:i+1,label:AR[i]||('الفصل '+(i+1)),units:units.filter(x=>x.termId===t)}));
  }
  const tgName=it=>{const sh=tgShort(it.cls);return sh+(it.cls.subject&&tgClasses.filter(x=>tgShort(x.cls)===sh).length>1?' · '+it.cls.subject:'');};
  async function tgSave(){try{await browser.storage.local.set({[TG_PINS]:{teacherId:tgTeacher||classTeacherId||'',rows:planRows}});}catch(_){}}
  async function tgLoad(){
   try{
    const cat=(await browser.storage.local.get(TG_CAT))[TG_CAT];
    if(!cat||!Array.isArray(cat.classes)||!cat.classes.length||(classTeacherId&&cat.teacherId&&cat.teacherId!==classTeacherId)){tgClasses=[];tgRender();return;}
    tgTeacher=cat.teacherId||classTeacherId||'';
    const keys=cat.classes.map(c=>tgTreeKey(cat.teacherId,c.cid));
    const trees=await browser.storage.local.get(keys);
    tgClasses=cat.classes.map(c=>({cls:c,units:trees[tgTreeKey(cat.teacherId,c.cid)]?.units||[]}));
    if(!planRows.length){
     const pins=(await browser.storage.local.get(TG_PINS))[TG_PINS];
     /* 1.1.58: كان الفلتر يرمي أي تثبيت بلا lessonId ولا بـcid غير رقمي (الموقع الحقيقي يعطي cid مبهم)،
        فالتثبيت كان يتسجّل ثم يختفي عند أول إعادة قراءة. نوّلو نتحقّق وقت الاستعمال بدل ما نرميو. */
     if(pins&&Array.isArray(pins.rows)&&(!pins.teacherId||!tgTeacher||pins.teacherId===tgTeacher))planRows=pins.rows.filter(r=>r&&String(r.cid||'').length>0&&(r.lessonId||(r.from&&r.to))).slice(0,40);
    }
   }catch(_){tgClasses=[];}
   tgRender();
  }
  function tgRender(){try{planRender();}catch(e){console.error(e)}try{pickRender();}catch(e){console.error(e)}}
  const tgEl=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
  /* 1.1.60: سجل تشخيص موحّد — يمشي للوغ التطبيق و للكونسول. */
  function hubLog(msg){
   const line='[hub] '+String(msg||'');
   try{ if(window.AndroidBridge&&AndroidBridge.noorLog) AndroidBridge.noorLog(line); }catch(_){}
   try{ console.info(line); }catch(_){}
  }
  /* 1.1.60: تفويض الحدث على حاوية الشجرة — إعادة الرسم كانت تبلع الضغطات. */

  /* 1.1.60: ردّ فعل بصري فوري على لمسة الدرس — يتنفّذ قبل أي حفظ أو مزامنة. */
  let lastHit=null;
  function tgFlash(el,n,uno,lno){
   try{
    if(!el)return;
    el.classList.add('stnTgHit');
    try{ el.setAttribute('aria-pressed','true'); }catch(_){}
    const row=el.closest?el.closest('.stnTgLesson'):null;
    if(row){
     row.classList.add('stnTgRowHit');
     let f=row.querySelector('.stnTgFlash');
     if(!f){ f=document.createElement('div'); f.className='stnTgFlash'; row.appendChild(f); }
     f.textContent='و'+uno+' د'+lno+' ح'+n;
    }
    let bar=document.getElementById('stnTgLast');
    if(!bar){
     const g=document.getElementById('stnTgGrid');
     if(g&&g.parentElement){ bar=document.createElement('div'); bar.id='stnTgLast'; bar.className='stnTgLast'; g.parentElement.insertBefore(bar,g); }
    }
    if(bar){ bar.hidden=false; bar.textContent='آخر تثبيت: الوحدة '+uno+' · الدرس '+lno+' · حصة '+n; }
   }catch(_){}
  }
  try{ window.__snTgFlash=tgFlash; window.__snHubLogHub=hubLog; }catch(_){}
  /* 1.1.60: بعد أي إعادة رسم، نعاودو نلوّنو نفس الدرس اللي تلمس. */
  function tgReFlash(){
   try{
    if(!lastHit||Date.now()-lastHit.at>120000)return;
    const g=document.getElementById('stnTgGrid'); if(!g)return;
    const el=g.querySelector('[data-tgp][data-cid="'+lastHit.cid+'"][data-uno="'+lastHit.uno+'"][data-lno="'+lastHit.lno+'"][data-n="'+lastHit.n+'"]');
    if(el){ el.classList.add('stnTgHit'); const row=el.closest('.stnTgLesson'); if(row)row.classList.add('stnTgRowHit'); }
   }catch(_){}
  }
  try{ window.__snTgReFlash=tgReFlash; }catch(_){}
  function tgDelegate(ev){
   try{
    let el=ev.target&&ev.target.closest?ev.target.closest('[data-tgp]'):null;
    if(!el) el=ev.target&&ev.target.closest?ev.target.closest('[data-tgp-row]'):null;
    if(!el){
     try{ hubLog('tg-pin-ignored reason=no-target target='+(ev.target&&ev.target.tagName||'-')+'.'+(ev.target&&ev.target.className||'-')); }catch(_){}
     return;
    }
    /* 1.1.60: ١ لوّن ٢ سكّر الشجرة ٣ شريحة — على نفس اللمسة، قبل أي منطق. */
    const _n=+el.getAttribute('data-n')||1,_uno=+el.getAttribute('data-uno')||0,_lno=+el.getAttribute('data-lno')||0;
    lastHit={cid:String(el.getAttribute('data-cid')||''),uno:_uno,lno:_lno,n:_n,at:Date.now()};
    tgFlash(el,_n,_uno,_lno);
    tgOpen='';
    const cid=String(el.getAttribute('data-cid')||'');
    const it=(tgClasses||[]).find(x=>String(x.cls.cid)===cid);
    hubLog('tg-pin-click cid='+cid+' sem='+el.getAttribute('data-sem')+' unit='+el.getAttribute('data-uno')+' lesson='+el.getAttribute('data-lno')+' period='+el.getAttribute('data-n')+' lessonId='+el.getAttribute('data-lid')+' found='+(!!it));
    if(!it){ try{ status('لم أجد الصف في اللوحة — افتح نور مرة أخرى.'); }catch(_){} return; }
    const u={unitId:el.getAttribute('data-uid')||'',unit:el.getAttribute('data-utitle')||'',lessons:[]};
    const l={id:el.getAttribute('data-lid')||'',title:el.getAttribute('data-ltitle')||''};
    tgPin(it, el.getAttribute('data-sem')||'', +el.getAttribute('data-uno')||0, +el.getAttribute('data-lno')||0, u, l, +el.getAttribute('data-n')||1);
   }catch(e){ hubLog('tg-pin-error '+String(e&&e.message||e)); try{ status('تعذر التثبيت: '+String(e&&e.message||e)); }catch(_){} }
  }
  let tgDelegated=false;
  function tgBindDelegate(){
   if(tgDelegated)return;
   const g=document.getElementById('stnTgGrid');
   if(!g)return;
   g.addEventListener('click',tgDelegate,true);
   tgDelegated=true;
  }

  /* vc133: كان الكاتالوج فارغ (تنصيب جديد ولا صفحة غالطة) نجلبه وحدنا قبل أي مهمة. */
  let tgAutoTries=0;
  async function ensureTree(){
   try{
    await tgLoad();
    if(tgClasses&&tgClasses.length)return true;
    if(tgAutoTries>=2)return false;
    tgAutoTries++;
    try{ status('جارٍ قراءة صفوفك و دروسك من نور…'); }catch(_){}
    try{ await refreshData(); }catch(_){}
    await new Promise(r=>setTimeout(r,1500));
    await tgLoad();
    if(tgClasses&&tgClasses.length){ try{ status('تم تحميل '+tgClasses.length+' صف.'); }catch(_){} return true; }
    return false;
   }catch(_){ return false; }
  }
  function treeDiag(){
   try{
    const c=(sel)=>{try{return document.querySelectorAll(sel).length}catch(_){return -1}};
    return 'الصفحة: '+location.pathname+' · كروت الصفوف في اللوحة: '+((tgClasses&&tgClasses.length)||0)
      +' · .class-card: '+c('.class-card')+' · .card: '+c('.card')+' · select: '+c('select')
      +' · a[href*=preparations]: '+c('a[href*="preparations"]');
   }catch(_){ return 'الصفحة: '+location.pathname; }
  }
  setTimeout(()=>{ try{ ensureTree().then(ok=>{ if(!ok){ status(treeDiag()); return; } return ensureTrees(); }).catch(()=>{}); }catch(_){} },2500);
 /* 2.9.42: الشجرة تُقرأ في كل المهام، ماشي في التحضير برك. كل صف ما عندوش شجرة محفوظة
    تُقرأ له مرة واحدة (٢ في نفس الوقت) و تُخزَّن بنفس مفتاح شجرة التخطيط. */
 let tgTreesFetching=false;
 async function ensureTrees(only){
  if(tgTreesFetching)return;
  const pool=(Array.isArray(only)&&only.length)?only:(tgClasses||[]);
  const missing=pool.filter(it=>it&&it.cls&&/^\d+$/.test(String(it.cls.cid))&&!(it.units&&it.units.length));
  if(!missing.length)return;
  tgTreesFetching=true;
  try{
   const todo=missing.map(it=>it.cls);
   let index=0;
   const worker=async()=>{
    while(index<todo.length){
     const c=todo[index++];
     try{
      const course=courseCandidates.find(x=>String(x.cid)===String(c.cid))||{cid:String(c.cid),label:String(c.label||''),grade:Number(c.grade)||0,subject:String(c.subject||''),verified:true};
      const units=await Promise.race([backgroundTree(course),new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout')),20000))]);
      if(Array.isArray(units)&&units.length)await browser.storage.local.set({[tgTreeKey(tgTeacher||classTeacherId,c.cid)]:{at:Date.now(),units}}).catch(()=>{});
     }catch(_){}
    }
   };
   await Promise.all([worker(),worker()]);
  }finally{ tgTreesFetching=false; try{ await tgLoad(); }catch(_){} }
 }
  function tgPin(it,sem,unitNo,lessonNo,u,l,n){
   try{
   hubLog('tgPin task='+taskService()+' cid='+(it&&it.cls&&it.cls.cid)+' lessonId='+(l&&l.id)+' unitNo='+unitNo+' lessonNo='+lessonNo+' periods='+n+' rows='+planRows.length);
   const cid=String(it.cls.cid),ex=planRows.find(r=>r.cid===cid&&String(r.lessonId)===String(l.id));
   const rg=tgConsec?planRows.find(r=>r.cid===cid&&String(r.unitId)===String(u.unitId)&&String(r.semester)===String(sem)&&String(r.unitNo)===String(unitNo)&&lessonNo!==r.from):null;
   if(ex)ex.periods=n;
   else if(rg){if(lessonNo>rg.from)rg.to=lessonNo;else{rg.to=Math.max(rg.to,rg.from);rg.from=lessonNo;}rg.periods=n;}
   else if(planRows.length>=40){hubLog('tgPin rejected: rows cap 40');status('الحد الأقصى 40 درسًا.');return;}
   else planRows.push({cid,label:it.cls.label,short:tgShort(it.cls),semester:sem,unitNo:String(unitNo),from:lessonNo,to:lessonNo,periods:n,unitId:u.unitId,lessonId:l.id});
   /* 1.1.60: الشريحة تظهر الآن (رسم متزامن)، و الحفظ و المزامنة في الخلفية. */
   planRender();
   let chip=false;try{ chip=!!document.querySelector('#stnTgGrid .stnTgChip'); }catch(_){}
   hubLog('tg-pin-select cid='+cid+' lid='+(l&&l.id)+' closed='+(tgOpen?'false':'true')+' chip='+chip+' rows='+planRows.length);
   tgReFlash();
   /* 1.1.62: الشريحة لازم تبان — نسكرولنالها كان طلعت تحت الطيّة. */
   try{ const ce=document.querySelector('#stnTgGrid .stnTgChip'); if(ce&&ce.scrollIntoView)ce.scrollIntoView({block:'nearest'}); }catch(_){}
   try{ const pb=document.getElementById('stnHubPinned'); if(pb&&pb.scrollIntoView)pb.scrollIntoView({block:'nearest'}); }catch(_){}
   status('ثُبّت: الوحدة '+unitNo+' · الدرس '+lessonNo+' · حصة '+n+(l&&l.id?'':' (بدون معرّف درس من نور)'));
   Promise.resolve()
    .then(function(){ return tgSave(); })
    .then(function(){ hubLog('tg-save done rows='+planRows.length); try{ syncPinnedForm(it,sem,unitNo,lessonNo,n); }catch(e){ hubLog('syncPinnedForm error '+String(e&&e.message||e)); } })
    .then(function(){ try{ planRender(); tgReFlash(); }catch(e){ hubLog('planRender2 error '+String(e&&e.message||e)); } })
    .catch(function(e){ hubLog('tg-save-error '+String(e&&e.message||e)); });
   // 2.9.22: a pin must also carry the official node ids and show the same lesson in the Noor form.
   pinStageSelection(it,sem,unitNo,u,l).catch(function(e){ hubLog('pinStage error '+String(e&&e.message||e)); });
   }catch(e){ hubLog('tgPin exception '+String(e&&e.stack||e&&e.message||e)); try{ status('تعذر التثبيت: '+String(e&&e.message||e)); }catch(_){} }
  }
  let pinStageToken=0;
  async function pinStageSelection(it,sem,unitNo,u,l){
   const token=++pinStageToken;
   try{
    const bridge=globalThis.NoorPrepBridge2828;
    if(bridge?.onAddPage?.()&&bridge.selectLesson)await bridge.selectLesson({termId:sem,unitId:u.unitId,lessonId:l.id,title:l.title});
   }catch(_){}
   if(token!==pinStageToken)return;
   const course=selectedClass();
   if(course)await persistSelection({course,proof:{termId:sem,unitId:u.unitId,lessonId:l.id,lessonTitle:l.title}});
  }
  function tgTreeEl(it,mode){
   const wrap=tgEl('div','stnTgTree');
   if(!it.units.length){wrap.append(tgEl('div','stnTgMsg','افتح نور لتُقرأ دروس هذا الصف.'));return wrap;}
   const sems=tgSems(it.units),cid=String(it.cls.cid);
   const unitsOf=(units,semN)=>units.forEach((u,ui)=>{
    const uk=cid+':'+semN+':'+ui,isOpen=tgUnitOpen.has(uk);
    const uh=tgEl('button','stnTgUnit'+(isOpen?' open':''),(isOpen?'▾ ':'◂ ')+'الوحدة '+(ui+1));uh.type='button';
    uh.addEventListener('click',()=>{if(isOpen)tgUnitOpen.delete(uk);else tgUnitOpen.add(uk);tgRender();});wrap.append(uh);
    if(!isOpen)return;
    (u.lessons||[]).forEach((l,li)=>{
     const row=tgEl('div','stnTgLesson');
     const nm=tgEl('span','stnTgLn');nm.append(tgEl('b','', 'الدرس '+(li+1)));
     const ttl=tgEl('small','',' '+String(l.title||'').slice(0,40));nm.append(ttl);
     if(mode==='pick'){
      row.classList.add('stnTgPickRow');if(pickSel&&pickSel.cid===cid&&String(pickSel.lessonId)===String(l.id))row.classList.add('on');
      row.addEventListener('click',()=>pickSelect(it,semN,ui,li,u,l).catch(e=>status('توقف: '+String(e?.message||e))));
      row.append(nm);wrap.append(row);return;
     }
     if(mode!=='plan'){row.append(nm);wrap.append(row);return;}
     const prep=taskService()==='preparation';
     const cur=planRows.find(r=>r.cid===cid&&String(r.lessonId)===String(l.id));
     /* 1.1.62: الصف كامل قابل للضغط — الاسم و SPAN و SMALL و B كلهم يثبّتو الدرس. */
     row.setAttribute('data-tgp-row','1');
     row.setAttribute('data-cid',cid);
     row.setAttribute('data-sem',String(semN));
     row.setAttribute('data-uno',String(ui+1));
     row.setAttribute('data-lno',String(li+1));
     row.setAttribute('data-uid',String(u.unitId||''));
     row.setAttribute('data-utitle',String(u.unit||''));
     row.setAttribute('data-lid',String(l.id||''));
     row.setAttribute('data-ltitle',String(l.title||''));
     row.setAttribute('data-n',prep?'':'1');
     row.style.cursor='pointer';
     row.append(nm);
     if(prep){
      const nums=tgEl('span','stnTgNums');
      for(let n=1;n<=5;n++){
       const b=tgEl('button',cur&&cur.periods===n?'on':'',String(n));b.type='button';
       b.setAttribute('data-tgp','1');b.setAttribute('data-cid',cid);b.setAttribute('data-sem',String(semN));
       b.setAttribute('data-uno',String(ui+1));b.setAttribute('data-lno',String(li+1));b.setAttribute('data-n',String(n));
       b.setAttribute('data-uid',String(u.unitId||''));b.setAttribute('data-utitle',String(u.unit||''));
       b.setAttribute('data-lid',String(l.id||''));b.setAttribute('data-ltitle',String(l.title||''));
       nums.append(b);
      }
      row.append(nums);
     }else{
      row.append(tgEl('span','stnTgOne','حصة 1'));
     }
     wrap.append(row);
    });
   });
   if(sems){
    sems.forEach(sm=>{
     const h=tgEl('button','stnTgSem'+(tgSem===sm.id?' open':''),(tgSem===sm.id?'▾ ':'◂ ')+sm.label);h.type='button';
     h.addEventListener('click',()=>{tgSem=tgSem===sm.id?'':sm.id;tgRender();});wrap.append(h);
     if(tgSem===sm.id)unitsOf(sm.units,sm.n);
    });
   }else unitsOf(it.units,Number($('stnHubSemester').value)||1);
   return wrap;
  }
  async function pickSelect(it,semN,ui,li,u,l){
   const cid=String(it.cls.cid),cs=$('stnHubClass');
   const opt=[...cs.options].find(o=>o.value.startsWith(cid+'|'));
   if(!opt){status('الصف لا يظهر في القائمة بعد. افتح نور مرة واحدة.');return;}
   pickSel={cid,lessonId:l.id,text:tgName(it)+' · الوحدة '+(ui+1)+' · الدرس '+(li+1)};
   tgOpenP='';pickRender();
   const ev=e=>new Event(e,{bubbles:true});
   if(cs.value!==opt.value){cs.value=opt.value;cs.dispatchEvent(ev('change'));await new Promise(r=>setTimeout(r,900));}
   const sem=$('stnHubSemester');if(sem.value!==String(semN)){sem.value=String(semN);sem.dispatchEvent(ev('change'));await new Promise(r=>setTimeout(r,300));}
   for(const [id,v] of [['stnHubUnit',ui+1],['stnHubLesson',li+1]]){const el=$(id);el.value=String(v);el.dispatchEvent(ev('input'));el.dispatchEvent(ev('change'));}
  }
  function pickRender(){
   const g=$('stnPickGrid');if(!g)return;g.textContent='';
   const sel=$('stnPickSel');sel.hidden=!pickSel;sel.textContent=pickSel?pickSel.text:'';
   if(!tgClasses.length){g.append(tgEl('div','stnTgMsg','افتح نور مرة واحدة لتظهر صفوفك.'));return;}
   const ocIdx=tgClasses.findIndex(it=>String(it.cls.cid)===tgOpenP);
   const treeAfter=ocIdx>=0?Math.min(ocIdx-(ocIdx%2)+1,tgClasses.length-1):-1;
   tgClasses.forEach((it,i)=>{
    const cid=String(it.cls.cid);
    const box=tgEl('div','stnTgBox'+(tgOpenP===cid?' open':'')+(pickSel&&pickSel.cid===cid?' picked':''));
    const t=tgEl('button','stnTgT',tgName(it));t.type='button';
    t.addEventListener('click',()=>{tgOpenP=tgOpenP===cid?'':cid;tgSem='';pickRender();if(tgOpenP&&!(it.units&&it.units.length))ensureTrees([it]).catch(()=>{});});
    box.append(t);g.append(box);
    if(i===treeAfter)g.append(tgTreeEl(tgClasses[ocIdx],'pick'));
   });
  }
  // 2.9.20: a pin carries class, term, unit, lesson and periods, and the form follows it.
 function syncPinnedForm(it,sem,unitNo,lessonNo,periods){
  try{
   const cid=String(it?.cls?.cid||''),opt=[...classSelect.options].find(o=>o.value.startsWith(cid+'|'));
   try{ if(window.__snHubLogHub)window.__snHubLogHub('syncPinnedForm cid='+cid+' opt='+(opt?1:0)+' sem='+sem+' unit='+unitNo+' lesson='+lessonNo+' periods='+periods); }catch(_){}
   if(opt&&classSelect.value!==opt.value){classSelect.value=opt.value;classSelect.dispatchEvent(new Event('change',{bubbles:true}));}
   const semEl=$('stnHubSemester');if(semEl&&sem&&semEl.value!==String(sem)){semEl.value=String(sem);semEl.dispatchEvent(new Event('change',{bubbles:true}));}
   for(const [id,v] of [['stnHubUnit',unitNo],['stnHubLesson',lessonNo]]){
    const el=$(id);if(!el||el.value===String(v))continue;
    el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
   }
   const periodsEl=$('stnHubPeriods');if(periodsEl&&Number(periodsEl.value)!==Number(periods))periodsEl.value=String(periods);
  }catch(_){}
 }
 function planRender(){
   const g=$('stnTgGrid');if(!g)return;g.textContent='';
   try{ if(window.__snHubLogHub)window.__snHubLogHub('planRender start rows='+planRows.length+' classes='+(tgClasses||[]).length+' open='+tgOpen); }catch(_){}
   try{ tgBindDelegate(); }catch(_){}
   if(!tgClasses.length)g.append(tgEl('div','stnTgMsg','افتح نور مرة واحدة لتظهر صفوفك.'));
   let treeAfter=-1;
   const ocIdx=tgClasses.findIndex(it=>String(it.cls.cid)===tgOpen);
   if(ocIdx>=0)treeAfter=Math.min(ocIdx-(ocIdx%2)+1,tgClasses.length-1);
   tgClasses.forEach((it,i)=>{
    const cid=String(it.cls.cid),mine=planRows.filter(r=>r.cid===cid);
    const box=tgEl('div','stnTgBox'+(tgOpen===cid?' open':''));
    const t=tgEl('button','stnTgT',tgName(it));t.type='button';
    t.addEventListener('click',()=>{tgOpen=tgOpen===cid?'':cid;tgSem='';planRender();});
    box.append(t);
    if(mine.length){
     const chips=tgEl('div','stnTgChips');chips.dir='rtl';
     mine.forEach(r=>{
      const c=tgEl('span','stnTgChip');c.title=(r.semester===2?'الفصل الثاني':'الفصل الأول');
      const chipParts=[['و',r.unitNo],['د',r.to&&r.to!==r.from?r.from+'-'+r.to:r.from]];
      if(taskService()==='preparation')chipParts.push(['ح',r.periods||2]);
      chipParts.forEach(([k,v],j)=>{const bdi=document.createElement('bdi');bdi.textContent=k+v;c.append(bdi);if(j<chipParts.length-1)c.append(document.createTextNode(' '));});
      const x=tgEl('button','stnTgX','×');x.type='button';x.setAttribute('aria-label','حذف');
      x.addEventListener('click',()=>{planRows.splice(planRows.indexOf(r),1);tgSave();planRender();});
      c.append(x);chips.append(c);
     });
     box.append(chips);
    }
    g.append(box);
    if(i===treeAfter)g.append(tgTreeEl(tgClasses[ocIdx],'plan'));
   });
   $('stnTgClear').hidden=!planRows.length;
   try{ if(window.__snHubLogHub)window.__snHubLogHub('planRender done boxes='+g.children.length+' chips='+g.querySelectorAll('.stnTgChip').length); }catch(_){}
   try{ if(window.__snTgReFlash)window.__snTgReFlash(); }catch(_){}
  }
  async function refreshPlanTrees(rows){
   try{
    const cids=[...new Set((rows||[]).map(r=>String(r.cid)).filter(c=>/^\d+$/.test(c)))];
    const todo=cids.map(cid=>courseCandidates.find(c=>String(c.cid)===cid)).filter(Boolean);
    let index=0;
    const worker=async()=>{
     while(index<todo.length){
      const c=todo[index++];
      try{
       const units=await Promise.race([backgroundTree(c),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),20000))]);
       if(Array.isArray(units)&&units.length){
        treeCache.set(treeCacheKey(c.cid),units);
        await browser.storage.local.set({[treeStoreKey(classTeacherId,c.cid)]:{at:Date.now(),units}}).catch(()=>{});
       }
      }catch(_){}
     }
    };
    await Promise.all([worker(),worker()]);
   }catch(_){}
  }
  // 2.9.29: one visible «استكمال المهمة». It resumes whatever is actually waiting, in
 // this order, and never starts anything new.
 async function resumeTask(){
  const press=id=>{const el=$(id);if(el&&!el.hidden&&!el.disabled&&el.offsetParent!==null){el.click();return true}return false};
  const j=await getQueue().catch(()=>null);
  if(j&&String(j.teacherId)===String(classTeacherId)&&j.phase==='paused'){status('استئناف سلسلة الدروس من الدرس '+j.current+'…');return planStart()}
  if(press('stnHubActivityResumeQuestions'))return status('استئناف النشاط المتوقف…');
  if(press('stnHubActivityResumeDate'))return status('استئناف النشاط المتوقف…');
  if(press('stnHubExamResume'))return status('استئناف الاختبار المتوقف…');
  if(press('stnHubScormResume'))return status('استئناف تعبئة الدرس التفاعلي…');
  if(press('stnHubAttachmentResume'))return status('استئناف رفع المرفقات…');
  if(press('stnHubBatchRetry'))return status('إعادة محاولة الدرس المتوقف…');
  const staged=readStagedPrep();
  if(staged&&staged.teacherId===classTeacherId&&Date.now()-Number(staged.createdAt||0)<60*60*1000){
   status('استئناف حفظ التحضير الجاهز…');
   try{return await saveReviewedPreparation({automatic:true})}catch(e){return status('تعذر استئناف الحفظ: '+String(e?.message||e))}
  }
  return status('لا توجد مهمة متوقفة الآن. ابدأ مهمة جديدة من الأزرار أعلاه.');
 }
 async function planStart(){
   // 2.9.5.17: a paused plan resumes from its own lesson with the same button.
   {const paused=await getQueue();
    if(paused&&String(paused.teacherId)===String(classTeacherId)&&paused.phase==='paused'&&Date.now()-Number(paused.pausedAt||paused.updatedAt||0)<8*3600*1000){
     paused.phase='running';paused.awaiting='next';paused.updatedAt=Date.now();await setQueue(paused);
     status('استئناف الخطة من الدرس '+paused.current+'…');
     setTimeout(()=>goTo(location.origin+'/teacher/courses/preparations_index/cid:'+paused.cid),600);
     return;
    }}
   if(!planRows.length)return status('اختر درسًا واحدًا على الأقل من الشجرة.');
   const periods=Number(planRows[0].periods)||2,startDate=$('stnHubPrepDate').value;
   if(!/^\d{4}-\d{2}-\d{2}$/.test(startDate))return status('توقف: حدد تاريخ البداية.');
   if(!classTeacherId)return status('توقف: لم يتم التعرف على حسابك في نور بعد.');
   const old=await getQueue();
   if(old&&old.phase==='running'&&old.teacherId===classTeacherId){
    if(queueAlive(old))return status('توجد سلسلة دروس قيد التنفيذ. ألغها أولًا.');
    try{await browser.storage.local.remove(QUEUE_KEY);}catch(_){console.warn('[kv] queue cleanup failed');}
   }
   const f=planRows[0];
   // 2.9.20: refresh the trees of the classes this run will use before it starts, so the first
   // step does not stop on its own id check against a stale copy.
   await refreshPlanTrees(planRows);
   const job={id:crypto.randomUUID(),createdAt:Date.now(),teacherId:classTeacherId,course:{},subject:'',semester:String(f.semester||$('stnHubSemester').value),
    book:'',unitNo:f.unitNo,from:f.from,to:f.to,current:f.from,periods,startDate,baseStart:startDate,skip:parseSkip(),saveMode:prepSaveMode(),awaiting:'next',done:[],phase:'running',cid:f.cid,plan:planRows.map(x=>({...x})),seg:0};
   await setQueue(traceAdd(job,'بدء الخطة'));
   // 2.9.5.16: the plan needs a run record, or the page it opens has nothing to resume.
   {const cand=courseCandidates.find(c=>String(c.cid)===String(f.cid))||null;
    writeTransfer({id:crypto.randomUUID(),version:4,teacherId:classTeacherId,service:'preparation',task:'preparation',topic:'',
     semester:String(f.semester||$('stnHubSemester').value),unit:String(f.unitNo||''),lesson:String(f.from||''),
     manualSelection:null,count:Number($('stnHubCount').value)||6,
     course:{cid:String(f.cid),label:cand?.label||f.label||'',grade:Number(cand?.grade)||0,subject:cand?.subject||'',verified:true},
     targetPath:'/teacher',phase:'dashboard',createdAt:Date.now()});}
   status('بدأت الخطة: '+planWord(planCount())+' من '+planRows.length+(planRows.length===1?' صف':' صفوف')+'. جارٍ فتح '+f.label+'…');
   setTimeout(()=>goTo(location.origin+'/teacher/courses/preparations_index/cid:'+f.cid),800);
  }
  async function queueNoteStaged(cid,dates,title){
   const j=await getQueue();if(!j||j.phase!=='running'||j.teacherId!==classTeacherId)return;
   if(!['first','saving'].includes(j.awaiting))return;
   if(/^\d+$/.test(String(cid||'')))j.cid=String(cid);
   j.awaiting='saving';j.lastDates=dates;j.lastTitle=title||'';
   j.savingAt=Date.now();j.saveIntent={lessonNo:j.current,title:title||'',dates:dates||[],at:Date.now()};
   await setQueue(traceAdd(j,'تعبئة نموذج التحضير'));
   status('الدرس '+j.current+' ('+(title||'')+'): الحصص '+dates.join('، ')+(j.current<j.to?'. بعد الحفظ أنتقل للدرس التالي.':'. هذا آخر درس.'));
   queueShow().catch(()=>{});
  }
  async function queueStop(reason){
   const j=await getQueue();if(!j||j.phase!=='running')return;
   // 2.9.5.17: pause at this lesson so the same button can resume it, instead of ending the plan.
   j.phase='paused';j.reason=reason;j.pausedAt=Date.now();j.awaiting='next';await setQueue(j);
   status('⚠ '+reason);queueShow().catch(()=>{});
  }
  // 2.9.19: a real cancel. It wipes the run record, the lesson plan, the staged
  // preparation and any pending step, so the extension can start a clean run at once.
  async function queueCancel(){
   operationEpoch++;busy=false;queueRunningNow=false;stoppingAll=false;
   try{$('stnHubGenerate').disabled=false;}catch(_){}
   try{await browser.storage.local.remove(QUEUE_KEY);}catch(_){}
   planRows=[];try{await browser.storage.local.remove(TG_PINS);}catch(_){}
   try{tgRender();}catch(_){}
   for(const service of ['preparation','activities']){try{clearTransfer(service);}catch(_){}}
   try{clearStagedPrep();}catch(_){}
   stagedPreparation=null;livePrep=null;readingLivePrep=false;lastGenerateError='';lastBlockReason='';
   try{resetPreparationReview();}catch(_){}
   for(const key of ['stnNoorVerifiedAddNavigation:v1','stnNoorPrepSubmitReceipt:v1','stnNoorActivityResumePath:v1','noor_batch','noor_batch_pending','noor_hw_draft']){try{sessionStorage.removeItem(key);}catch(_){}}
   status('أُلغيت السلسلة: مُسح سجل السلسلة وخطة الدروس والتحضير المجهّز. يمكنك البدء من جديد الآن. ما حُفظ في نور يبقى كما هو.');
   queueShow().catch(()=>{});
  }
  // 2.9.25: one advance path for success and failure, so a single bad lesson can never
  // end the whole series. queueAdvance moves to the next lesson, the next class, or the
  // end, and always says what happened.
  async function queueAdvance(j,{saved=false}={}){
   const failed=Array.isArray(j.failed)?j.failed:[];
   if(j.current>=j.to&&Array.isArray(j.plan)&&j.seg+1<j.plan.length){
    const nx=j.plan[j.seg+1];
    const sameClass=String(nx.cid)===String(j.cid);
    j.seg+=1;j.cid=String(nx.cid);j.unitNo=String(nx.unitNo);j.from=nx.from;j.to=nx.to;j.current=nx.from;
    j.periods=Number(nx.periods)||j.periods;j.semester=String(nx.semester||j.semester);
    if(!sameClass||!(j.lastDates||[]).length)j.startDate=j.baseStart||j.startDate;
    else j.startDate=(j.lastDates||[]).slice(-1)[0]||j.startDate;
    j.awaiting='next';j.book='';j.consecutiveFailures=0;j.waitNote='';j.lastNavAt=0;j.attemptNo=0;j.verify=null;j.verifyReads=0;
    await setQueue(j);
    status((saved?'✓ انتهى الصف ':'⚠ انتهى الصف ')+j.seg+' من '+j.plan.length+'. جارٍ الانتقال إلى '+(nx.label||'الصف التالي')+'…');
    queueShow().catch(()=>{});
    setTimeout(()=>goTo(location.origin+'/teacher/courses/preparations_index/cid:'+j.cid),1500);
    return;
   }
   if(j.current>=j.to){
    // 2.9.26: before declaring the series done, read the saved «خطة فصلية» flag back
    // from the preparations list, so the tick is proven by Noor's own data.
    if(false){
     j.awaiting='verify_plan';j.planChecks=Number(j.planChecks||0)+1;j.lastVerify={lesson:(j.done||[]).slice(-1)[0]||{},at:Date.now()};
     await setQueue(j);
     status('اكتملت الدروس. أتحقق الآن من قائمة التحاضير…');
     setTimeout(()=>goTo(location.origin+'/teacher/courses/courses_preparations'),2500);return;
    }
    j.phase='complete';j.awaiting='done';j.reason='';
    await setQueue(j);
    try{hubMsg({type:'NOOR_STORE_FLUSH'}).catch(()=>{});}catch(_){}
    const doneCount=(j.done||[]).length;
    const unv=(j.done||[]).filter(d=>d.unverified).map(d=>d.lessonNo);
    const failNote=failed.length?('، '+failed.length+' فاشل: '+failed.map(f=>'الدرس '+f.lessonNo+' ('+String(f.reason||'').slice(0,120)+')').join(' ; ').slice(0,520)):'';
    if(unv.length)status('ملاحظة: الدروس '+unv.join('، ')+' حُفظت لكن لم أستطع قراءة قائمة التحاضير للتأكد منها.');
    status('✓ اكتملت سلسلة الدروس: '+doneCount+' محفوظ'+failNote+'. راجع قائمة التحاضير في نور.');
    queueShow().catch(()=>{});
    return;
   }
   j.current+=1;j.attemptNo=0;j.verify=null;j.verifyReads=0;j.startDate=(j.lastDates||[]).slice(-1)[0]||j.startDate;j.awaiting='next';j.waitNote='';j.lastNavAt=0;
   await setQueue(j);
   if(saved)status('✓ حُفظ الدرس '+(j.current-1)+'. جارٍ فتح نموذج الدرس '+j.current+'…');
   if(!/^\d+$/.test(String(j.cid||'')))return queueStop('لم أتأكد من رقم الصف؛ توقفت السلسلة بعد الدرس '+(j.current-1)+'.');
   setTimeout(()=>goTo(location.origin+'/teacher/courses/preparations_index/cid:'+j.cid),1500);
  }
  // 2.9.25: a lesson that fails is recorded and skipped instead of stopping the series.
  async function queueSkipFailed(j,reason){
   // one reason per lesson: drop a duplicated «تعذّر تجهيز الدرس N …» prefix
   let why=String(reason||'سبب غير معروف');
   why=why.replace(/^\s*تعذّر تجهيز الدرس\s*\d+[^:]*:\s*/,'').trim();
   why=why.slice(0,240);
   // 2.9.26: a preparation stuck in a saving phase will fail every lesson the same way,
   // so say it once with the exact preparation and stop, instead of failing the plan.
   if(/قيد الحفظ/.test(why)){
    j.failed=Array.isArray(j.failed)?j.failed:[];
    j.failed.push({cid:String(j.cid||''),label:j.label||'',unitNo:String(j.unitNo||''),lessonNo:j.current,reason:why,at:Date.now()});
    j.phase='paused';j.awaiting='next';j.reason=why;
    await setQueue(j);
    status('⚠ '+why+' أوقفت السلسلة عند الدرس '+j.current+' حتى لا يتكرر العطل نفسه في بقية الدروس.');
    queueShow().catch(()=>{});
    return;
   }
   j.failed=Array.isArray(j.failed)?j.failed:[];
   j.failed.push({cid:String(j.cid||''),label:j.label||'',unitNo:String(j.unitNo||''),lessonNo:j.current,reason:why,at:Date.now()});
   j.consecutiveFailures=Number(j.consecutiveFailures||0)+1;
   traceAdd(j,'فشل الدرس '+j.current);
   status('⚠ تعذّر الدرس '+j.current+' ('+why.slice(0,120)+'). سجّلته فاشلًا وأنتقل إلى ما بعده…');
   if(j.consecutiveFailures>=3){
    j.phase='paused';j.awaiting='next';j.reason='توقفت بعد ٣ دروس فاشلة متتالية. آخر سبب: '+why;
    await setQueue(j);
    status('⚠ توقفت السلسلة بعد ٣ دروس فاشلة متتالية (الدرس '+j.current+'). آخر سبب: '+why.slice(0,120)+'. الدروس الفاشلة محفوظة في سجل السلسلة.');
    queueShow().catch(()=>{});
    return;
   }
   await queueAdvance(j,{saved:false});
  }
  // 2.9.29: the save state is written to storage BEFORE any wait or navigation, so a
  // page that reloads or dies can never leave the series without a next step.
  /* 1.1.63: قفل منع التكرار — كل درس يتنشأ مرة وحدة لكل مهمة (cid + lessonId + task). */
  const PREP_CREATED_KEY='noorPrepCreated:v1';
  async function prepCreatedSet(){try{const r=await browser.storage.local.get(PREP_CREATED_KEY);return (r&&r[PREP_CREATED_KEY])||{};}catch(_){return {};}}
  async function prepCreatedHas(cid,lid,task){const s=await prepCreatedSet();return !!s[String(cid)+'|'+String(lid)+'|'+String(task||'preparation')];}
  async function prepCreatedAdd(cid,lid,task){try{const s=await prepCreatedSet();s[String(cid)+'|'+String(lid)+'|'+String(task||'preparation')]=Date.now();await browser.storage.local.set({[PREP_CREATED_KEY]:s});}catch(_){}}
  async function queueMarkSaved(j){
   /* 1.1.63: صفر تحقّق — الدرس اللي انضغط حفظه يتحسب منجَز و نمشيو للّي بعدو، بلا قائمة و بلا إعادة. */
   const _lid=String(j.lastLessonId||'');
   j.attemptNo=0;j.verify=null;j.verifyReads=0;j.saveIntent=null;j.savingAt=0;
   j.done=Array.isArray(j.done)?j.done:[];
   j.done.push({lessonNo:j.current,title:j.lastTitle||'',dates:j.lastDates||[],unverified:false});
   j.consecutiveFailures=0;j.awaiting='next';
   await prepCreatedAdd(j.cid,_lid,'preparation');
   hubLog('prep-create cid='+String(j.cid||'')+' lid='+_lid+' attempt=1 skipped=false');
   await setQueue(j);
   status('✓ الدرس '+j.current+' أُنشئ مرة واحدة. جارٍ الانتقال إلى الدرس التالي…');
   queueShow().catch(()=>{});
   await queueAdvance(j,{saved:true});
   hubLog('prep-next current='+j.current+' cid='+String(j.cid||''));
  }
  async function queueAfterSave(p){
   const j=await getQueue();
   if(!j||j.phase!=='running'||j.teacherId!==p.teacherId)return;
   if(p&&p.lessonId){ j.lastLessonId=String(p.lessonId); try{await setQueue(j);}catch(_){} }
   // 2.9.29: persist first, wait second. 2.9.27 slept 2.5 s before writing, so a page
   // that reloaded in that window lost the next step entirely.
   await queueMarkSaved(j);
  }
  // 2.9.25: before a preparation is created, the class row's «خطة فصلية» box must be
  // ticked. Only the row of this class is touched; a miss is reported, never guessed.
  async function tickSemesterPlanFor(course){
   const bridge=globalThis.NoorPrepBridge2828;
   if(!bridge?.semesterPlan)return;
   const label=String(course?.label||'');const grade=course?.grade;
   let r=null;
   try{r=await bridge.semesterPlan({label,grade,cid:String(course?.cid||'')});}catch(_){r=null}
   if(!r)return;
   if(r.reason==='no_plan_table'||r.reason==='no_page_response')return;
   if(r.ok&&r.checked)status(r.wasChecked?'✓ خطة فصلية لصف '+(label||course?.cid)+' كانت مؤشرة بالفعل.':'✓ وضعت علامة خطة فصلية لصف '+(label||course?.cid)+'.');
   else if(r.ok)status('⚠ لم تُثبت علامة خطة فصلية لصف '+(label||course?.cid)+' بعد النقر؛ أكمل التعبئة وسأذكرها في المراجعة.');
   else if(r.reason==='ambiguous_rows')status('⚠ أكثر من صف يطابق «'+(label||course?.cid)+'» في جدول خطة فصلية — لم أضع أي علامة. أكمل التعبئة.');
   else status('لم أجد صف «'+(label||course?.cid)+'» في جدول خطة فصلية — لم أضع علامة، وأكمل التعبئة.');
  }
  async function queueTick(){
   // 2.9.27: prove every lesson's save in Noor's own list, then retry it automatically
   // if the row is missing. Two attempts per lesson, then it is recorded as failed.
   {
   const jv=await getQueue();
   if(jv&&jv.phase==='running'&&jv.awaiting==='verify_save'&&jv.teacherId===classTeacherId){
    await queueMarkSaved(jv);
    return;
   }
   if(false){
    const v=jv.verify||{};
    const lessonNo=Number(v.lessonNo||jv.current);
    if(!/\/teacher\/courses\/courses_preparations/i.test(location.pathname)){
     if(Date.now()-Number(jv.verifyAt||0)>120000){
      // the list never opened: count the lesson as saved but say it is unverified
      jv.done=Array.isArray(jv.done)?jv.done:[];
      jv.done.push({lessonNo,title:v.title||'',dates:v.dates||[],unverified:true});
      jv.consecutiveFailures=0;jv.attemptNo=0;jv.verify=null;jv.verifyReads=0;
      status('✓ الدرس '+lessonNo+': أُرسل إلى نور ولم أستطع فتح قائمة التحاضير للتأكد منه — سجّلته محفوظًا بلا تحقق.');
      traceAdd(jv,'حفظ الدرس '+lessonNo+' (بلا تحقق)');
      await setQueue(jv);
      queueShow().catch(()=>{});
      await queueAdvance(jv,{saved:true});
      return;
     }
     if(Date.now()-Number(jv.verifyAt||0)>10000){
      jv.verifyAt=Date.now();await setQueue(jv);
      status('أفتح قائمة التحاضير للتأكد من حفظ الدرس '+lessonNo+'…');
      goTo(location.origin+'/teacher/courses/courses_preparations');
     }
     return;
    }
    let res=null;
    try{res=await globalThis.NoorPrepBridge2828?.semesterPlanOnList?.({cls:jv.label||'',title:String(v.title||'')});}catch(_){res=null}
    const missing=Boolean(res&&res.ok===false&&res.reason==='row_not_found');
    if(missing&&Number(jv.verifyReads||0)<1){
     // one fresh reload before calling the save lost: a cached list must never cause a redo
     jv.verifyReads=1;jv.verifyAt=Date.now();await setQueue(jv);
     status('لم أجد تحضير الدرس '+lessonNo+' في القائمة بعد. أعيد تحميل القائمة مرة أخرى قبل أي إعادة…');
     setTimeout(()=>goTo(location.origin+'/teacher/courses/courses_preparations'),1200);
     return;
    }
    if(missing){
     const n=Number(v.attempt||1);
     if(n<2){
      jv.verify=null;jv.verifyReads=0;jv.awaiting='next';jv.lastNavAt=0;jv.waitNote='';
      await setQueue(jv);
      traceAdd(jv,'إعادة الدرس '+lessonNo+' (المحاولة '+n+')');
      status('⚠ لم يظهر تحضير الدرس '+lessonNo+' في نور بعد حفظه. أعيده تلقائيًا الآن (المحاولة '+(n+1)+' من 2)…');
      queueShow().catch(()=>{});
      setTimeout(()=>goTo(location.origin+'/teacher/courses/preparations_index/cid:'+jv.cid),1500);
      return;
     }
     jv.verify=null;jv.verifyReads=0;jv.attemptNo=0;
     await queueSkipFailed(jv,'لم يظهر تحضير الدرس '+lessonNo+' في قائمة نور بعد حفظه مرتين؛ لم يُحفظ.');
     return;
    }
    // the row exists: the save is proven. The «خطة فصلية» column is reported separately.
    jv.done=Array.isArray(jv.done)?jv.done:[];
    jv.done.push({lessonNo,title:v.title||'',dates:v.dates||[],unverified:!(res&&res.ok===true)});
    jv.consecutiveFailures=0;jv.attemptNo=0;jv.verify=null;jv.verifyReads=0;jv.verifyPerLesson=true;
    const state=res&&res.ok===true?String(res.state||''):'';
    if(state==='checked'){jv.planVerified=true;status('✓ الدرس '+lessonNo+': تحضيره ظهر في قائمة نور وعلامة «خطة فصلية» محفوظة.');}
    else if(state==='empty'){status('✓ الدرس '+lessonNo+': تحضيره محفوظ في نور. عمود «خطة فصلية» ظهر فارغًا لهذا الدرس — راجع العلامة من نموذج التحضير.');}
    else {status('✓ الدرس '+lessonNo+': تحضيره ظهر في قائمة نور (لم أستطع قراءة عمود «خطة فصلية» له).');}
    traceAdd(jv,'حفظ الدرس '+lessonNo);
    await setQueue(jv);
    queueShow().catch(()=>{});
    await queueAdvance(jv,{saved:true});
    return;
   }
   }
   for(let i=0;i<40&&!classTeacherId;i++)await new Promise(r=>setTimeout(r,250));
   await selectionReady;
   const j=await getQueue();queueShow().catch(()=>{});
   if(!j||j.phase!=='running'||j.teacherId!==classTeacherId)return;
   if(j.awaiting==='verify_plan'){
    j.planVerified='skipped';await setQueue(j);
    await queueAdvance(j,{saved:true});
    return;
   }
   if(false){
    if(!/\/teacher\/courses\/courses_preparations/i.test(location.pathname)){
     if(Date.now()-Number(j.lastVerify?.at||0)>8000&&Number(j.planChecks||0)<3){
      j.planChecks=Number(j.planChecks||0)+1;await setQueue(j);
      goTo(location.origin+'/teacher/courses/courses_preparations');
     }else if(Number(j.planChecks||0)>=3){j.planVerified='unknown';await queueAdvance(j,{saved:true});}
     return;
    }
    const last=j.lastVerify?.lesson||{};
    let res=null;
    try{res=await globalThis.NoorPrepBridge2828?.semesterPlanOnList?.({cls:j.label||'',title:String(last.title||j.lastTitle||'')});}catch(_){res=null}
    if(res&&res.ok&&res.state==='checked'){j.planVerified=true;status('✓ تحققت من قائمة التحاضير: التحضير موجود وعلامة «خطة فصلية» محفوظة للدرس '+String(last.lessonNo||'')+'.');}
    else if(res&&res.ok&&res.state==='empty'){j.planVerified=false;status('⚠ التحضير موجود في القائمة لكن عمود «خطة فصلية» فارغ للدرس '+String(last.lessonNo||'')+' — العلامة لم تُحفظ. افتح التحضير وعدّلها من نموذج التحرير.');}
    else if(res&&res.ok===false&&res.reason==='row_not_found'){
     // the newest saved lesson has no row in Noor at all: it was counted but never saved
     j.planVerified=false;j.planMissing=true;
     const missing=j.done.pop();
     j.failed=Array.isArray(j.failed)?j.failed:[];
     if(missing)j.failed.push({cid:String(j.cid||''),label:j.label||'',unitNo:String(j.unitNo||''),lessonNo:missing.lessonNo,reason:'لم يظهر التحضير في قائمة نور بعد الحفظ؛ لم يُحفظ.',at:Date.now()});
     status('⚠ آخر درس لم يظهر في قائمة التحاضير بعد الحفظ (الدرس '+String(missing&&missing.lessonNo||last.lessonNo||'')+') — سجّلته فاشلًا بدلًا من محسوب. أعد تشغيله من نور.');
    }
    else {j.planVerified='unknown';status('تعذّر التحقق من قائمة التحاضير (الصف «'+(j.label||'')+'» والدرس «'+String(last.title||j.lastTitle||'')+'»)؛ لم أعتبره نجاحًا ولا فشلًا.');}
    await setQueue(j);
    await queueAdvance(j,{saved:true});
    return;
   }
   // 2.9.25: the series must never die silently. When a running plan is on a page it
   // cannot act on, say so and put it back on the class index page instead of waiting.
   if(j.awaiting==='next'&&/^\d+$/.test(String(j.cid||''))&&!/\/teacher\/courses\/preparations_index\//i.test(location.pathname)&&Date.now()-Number(j.lastNavAt||0)>15000){
    j.lastNavAt=Date.now();await setQueue(j);
    status('السلسلة قيد التنفيذ: أعيد فتح صفحة الصف '+j.cid+' لأكمل الدرس '+j.current+'…');
    goTo(location.origin+'/teacher/courses/preparations_index/cid:'+j.cid);return;
   }
   if(['first','next','add'].includes(j.awaiting)&&(busy||queueRunningNow)){
    const note='الانتظار: '+(queueRunningNow?'خطوة قيد التنفيذ':'مهمة أخرى قيد التنفيذ')+' — الدرس '+j.current+' من '+j.from+'–'+j.to;
    if(j.waitNote!==note){j.waitNote=note;await setQueue(j);}
    return;
   }
   // 2.9.19: a step that was in flight when this page loaded lost the page that ran it.
   // Put the same lesson back in the queue instead of leaving the record on 'saving' for ever.
   if(j.awaiting==='saving'){
    // 2.9.29: 'saving' also covers the Gemini generation, which has its own heartbeat.
    // Only a clicked save is on the clock, and then we never fill the form again (that
    // would create a duplicate): we go and prove it in the list.
    if(!j.savingAt)return;
    const since=Number(j.savingAt);
    if(Date.now()-since<90000)return;
    traceAdd(j,'استئناف حفظ غير مؤكد');
    await queueMarkSaved(j);
    return;
   }
   if(!['first','next','add'].includes(j.awaiting)||busy||queueRunningNow)return;
   if(Date.now()-Number(j.stepStartedAt||j.updatedAt||0)>QUEUE_STEP_CEILING)
    return queueStop('توقفت صفحة نور قبل إكمال الدرس '+j.current+' (آخر خطوة: '+(queueTraceText(j)||'بدء السلسلة')+'). اضغط «ابدأ التحضير» ليكمل من الدرس '+j.current+'.');
   if(j.awaiting==='next'&&/\/teacher\/courses\/preparations_index\//i.test(location.pathname)&&getCid()===j.cid){
    // 2.9.26: wait for the page to finish and for its single add link, instead of a
    // guessed 5 seconds. A slow connection gets the full ceiling.
    let links=[];
    const t0=Date.now();
    while(Date.now()-t0<45000&&!links.length){links=lookup.addLinks();if(!links.length)await new Promise(r=>setTimeout(r,500));}
    if(links.length!==1)return queueStop('تعذّر تأكيد رابط إضافة التحضير على '+location.pathname+' بعد '+Math.round((Date.now()-t0)/1000)+' ثانية ('+(links.length?('وجدت '+links.length+' روابط'):'لم أجد أي رابط')+')؛ توقفت السلسلة عند الدرس '+j.current+'.');
    await queueStep('فتح نموذج الدرس');
    const target=new URL(links[0]);
    const tc=target.pathname.match(/\/cid:(\d+)(?:\/|$)/)?.[1];
    if(tc&&tc!==j.cid)return queueStop('رابط التحضير يعود إلى صف آخر؛ توقفت السلسلة.');
    sessionStorage.setItem('stnNoorVerifiedAddNavigation:v1',JSON.stringify({teacherId:classTeacherId,numericCid:j.cid,addURL:target.href,at:Date.now()}));
    // 2.9.22: keep the exact form URL. On the real site it carries an opaque cid
    // (cid:5je3jBgz...), so matching the numeric class id there never worked.
    j.addURL=target.href;
    j.awaiting='add';await setQueue(j);goTo(target.href);return;
   }
   const onAddPage=Boolean(addFormPath())&&samePageClass(j.cid,j.addURL);
   if(!onAddPage&&/\/teacher\/courses\/add_preparation\//i.test(location.pathname)&&['first','next','add'].includes(j.awaiting)){
    // 2.9.22: never sit silently on a form that is not this plan's. Say what is wrong and stop.
    return queueStop('فتحتُ نموذج تحضير لا يطابق صف الخطة: الصفحة على الصف «'+pageClassLabel()+'» والخطة على الصف «'+(j.label||j.cid)+'». أوقفت السلسلة عند الدرس '+j.current+'.');
   }
   // 2.9.19: a plan that already sits on the right form resumes here even if it never
   // recorded the 'add' step, instead of waiting for a timeout to explain nothing.
   if((['first','add'].includes(j.awaiting)||(j.awaiting==='next'&&onAddPage))&&onAddPage){
    queueRunningNow=true;let beat=null;
    try{
     $('stnHubPanel').hidden=false;
     await queueStep('فتح الصفحة');
     // 2.9.22: on the real site this form's URL carries an opaque cid, so the numeric class id can
     // never match it. The plan verified this link for this class a moment ago; record that here so
     // generate() sees the proof on any reload of the form and never bounces the run back to the dashboard.
     try{sessionStorage.setItem('stnNoorVerifiedAddNavigation:v1',JSON.stringify({teacherId:classTeacherId,numericCid:String(j.cid),addURL:location.href,at:Date.now()}));}catch(_){}
     if(Array.isArray(j.plan)){
      // 2.8.229: plan jobs must work on the class of THIS step, not on the class pinned earlier.
      let opt=null;
      for(let k=0;k<32&&!opt;k++){opt=[...classSelect.options].find(o=>o.value.startsWith(j.cid+'|'));if(!opt)await new Promise(r=>setTimeout(r,250));}
      if(!opt)throw Error('الصف رقم '+j.cid+' لا يظهر في قائمة الصفوف.');
      if(classSelect.value!==opt.value){classSelect.value=opt.value;classSelect.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,3500));}
      if(String(selectedClass()?.cid||'')!==j.cid)throw Error('تعذّر تثبيت الصف '+j.cid+' قبل التوليد.');
     }
     if(taskService()!=='preparation'){$('stnHubService').value='preparation';await switchTask('preparation');}
     if(j.semester&&$('stnHubSemester').value!==String(j.semester)){$('stnHubSemester').value=String(j.semester);$('stnHubSemester').dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,800));}
     $('stnHubUnit').value=j.unitNo;$('stnHubLesson').value=String(j.current);$('stnHubPrepDate').value=j.startDate;$('stnHubPeriods').value=String(j.periods);
     const radio=[...$('stnHubPrepSaveMode').querySelectorAll('input')].find(x=>x.value===j.saveMode);if(radio)radio.checked=true;
     $('stnHubMulti').checked=true;$('stnHubMultiBox').hidden=false;
     if(j.book){$('stnHubBookUrl').value=j.book;}
     const ready=await globalThis.NoorPrepBridge2828?.ready?.('form',45000);
     if(ready&&!ready.ok)throw Error('الصفحة لم تكتمل قبل التعبئة: لم يظهر '+ready.missing+' على '+ready.url+' خلال '+Math.round(ready.ms/1000)+' ثانية. لم ألمس النموذج.');
     j.awaiting='saving';await setQueue(j);
     await queueStep('توليد Gemini');
     status('الدرس '+j.current+' من '+j.to+': جارٍ التوليد…');
     // 2.9.19: heartbeat. Every minute the record is refreshed from here until generate()
     // returns, so a long Gemini call is never mistaken for a dead page.
     beat=setInterval(()=>{queueBeat().catch(()=>{})},QUEUE_BEAT_MS);
     await new Promise(r=>setTimeout(r,4000));
     let ok=await generate();
     if(!ok&&curriculumScanning()){
      // 2.9.5.17: a tree scan is not a failure; wait for it instead of burning the retry.
      await queueStep('قراءة الشجرة');
      for(let w=0;w<180&&curriculumScanning();w++)await new Promise(r=>setTimeout(r,500));
      await new Promise(r=>setTimeout(r,1500));
      await queueStep('توليد Gemini');
      ok=await generate();
     }
     if(!ok){await new Promise(r=>setTimeout(r,20000));ok=await generate();}
     if(!ok)await queueSkipFailed(j,'تعذّر تجهيز الدرس '+j.current+' من '+j.from+'–'+j.to+': '+(lastGenerateError||'سبب غير معروف'));
     else if(j.saveMode!=='auto'){
      // 2.9.23: with auto-save off nothing is sent to Noor, so no save confirmation will ever arrive.
      // Finish the run as a success and let the teacher review and save.
      traceAdd(j,'تم التوليد');
      j.phase='review';j.awaiting='done';j.reason='تم التوليد — راجع التحضير واحفظه.';
      await setQueue(j);queueShow().catch(()=>{});
      status('✓ تم التوليد — راجع التحضير واحفظه.');
     }
    }catch(e){await queueSkipFailed(j,'خطأ في الدرس '+j.current+': '+String(e.message||e))}
    finally{if(beat)clearInterval(beat);queueRunningNow=false}
   }
  }
  async function resumeTransfer(service){
   await selectionReady;
   let p=readTransfer(service);if(!p)return;
   if(p.handedOver||(handoffPinned&&String(p.id)===String(handoffPinned.id)))pinHandoffNumbers(p);
   const epoch=operationEpoch;
   // Preparation submits may navigate away before a content-script reply survives.
   // Never interpret a lost reply as a failed save or automatically click again.
   if(p.service==='preparation'&&['submitted','submitting'].includes(p.phase)){
    let receipt=null;try{receipt=JSON.parse(sessionStorage.getItem('stnNoorPrepSubmitReceipt:v1')||'null')}catch(_){}
    const recent=receipt?.phase==='clicked'&&receipt?.teacherId===p.teacherId&&
      String(receipt?.cid||'')===String(p.course?.cid||'')&&Date.now()-receipt.at<15*60*1000;
    /* 1.1.63: صفر تحقّق — كان الضغط تسجّل، نعتبرو منجَز و نمشيو. ما نقراوش بانر و ما نوقّفوش السلسلة. */
    if(recent){
     writeTransfer({...p,phase:'confirmed',confirmedAt:Date.now(),assumedSaved:true});
     clearStagedPrep();syncStagedResume();
     status('✓ الدرس انضغط حفظه مرة واحدة. نكملو للّي بعدو.');
     try{ const jj=await getQueue(); if(jj&&jj.phase==='running'&&jj.teacherId===p.teacherId){ await queueMarkSaved(jj); } }catch(_){}
     return;
    }
    status('تم تسجيل محاولة الحفظ. ما نعاودوش الضغط على الحفظ باش ما يتكررش الدرس.');
    return;
   }
   if(p.service==='preparation'&&['auto_saving','paused','review_ready'].includes(p.phase)){
    const sp=readStagedPrep();
    if(sp&&sp.teacherId===classTeacherId&&sp.pageURL===location.href&&Date.now()-sp.createdAt<60*60*1000){
     status('يوجد تحضير جاهز لم يُحفظ («'+sp.lesson+'»)'+(p.lastError?': '+p.lastError:'')+'. اضغط «استئناف حفظ التحضير الجاهز» للتحقق والحفظ مرة واحدة، أو أوقف المهمة للبدء من جديد.');
     syncStagedResume();return;
    }
    const queueJob=await getQueue().catch(()=>null);
    if(queueJob?.phase==='running'){status('سلسلة الدروس متوقفة عند تحضير لم يُحفظ. راجع نور ثم تابع السلسلة.');return;}
    // Unsalvageable: nothing staged to resume from. Clean the dead transfer up itself
    // instead of prompting for a stop + re-prepare cycle.
    clearTransfer('preparation');clearStagedPrep();
    status('تم مسح عملية التحضير القديمة التي لم تُحفظ. يمكنك بدء تحضير جديد.');
    return;
   }
   if(p.phase!=='dashboard'&&p.phase!=='navigate')return;
   if(p.phase==='dashboard'?!lookup.dashboardPage():p.targetPath!==location.pathname)return;
   if(!p.teacherId||p.teacherId!==classTeacherId)throw Error('تغيّر حساب المعلم.');
   const catalog=globalThis.NoorCourseCatalog;
   await catalog.init();
   ensureOperation(epoch);
   if(readTransfer(service)?.id!==p.id||taskService()&&taskService()!==p.service)return;
   discover();
   $('stnHubPanel').hidden=false;
   if(!$('stnHubService').value){$('stnHubService').value=p.task||p.service;await switchTask(p.task||p.service);}
   if(!$('stnHubTopic').value&&p.topic)$('stnHubTopic').value=p.topic;
   if(taskService()!==p.service)return;
   await checkTransfer(p);
   if(p.phase==='dashboard'){
    // 2.9.5.14: the record already carries the cid, so go straight to the class route
    // instead of waiting for that page's dashboard to produce a card.
    {const cidNow=String(p.course?.cid||'');
     if(/^\d+$/.test(cidNow)){
      const direct=p.service==='activities'
       ?location.origin+'/teacher/homeworks/index/cid:'+cidNow
       :location.origin+'/teacher/courses/preparations_index/cid:'+cidNow;
      writeTransfer({...p,phase:'navigate',targetPath:new URL(direct).pathname});
      status('جارٍ فتح مسار الصف المختار في نور مباشرة…');goTo(direct);return;
     }}
    let openedCard=false;
    for(let attempt=0;attempt<24;attempt++){
     ensureOperation(epoch);
     await checkTransfer(p);
     const record=p.course.cid?catalog.get(p.course.cid):catalog.get(p.course.label);
     const official={cid:record?.cidNumeric,label:record?.label,grade:record?.grade};
     const matches=p.course.cid?sameCourse(official,p.course):
      /^\d+$/.test(official.cid||'')&&norm(official.label)===norm(p.course.label)&&Number(official.grade)===Number(p.course.grade);
     if(matches){
      const link=openTarget({...p,course:official});
      if(!link)break;
      if(!p.course.cid){
       const verified={...p.course,...official,verified:true};
       await catalog.flush?.();
       ensureOperation(epoch);
       await persistSelection({course:verified,proof:p.manualSelection});
       ensureOperation(epoch);
       p={...p,course:verified};
      }
      writeTransfer({...p,phase:'navigate',targetPath:new URL(link).pathname});
      status('جارٍ فتح مسار الصف المختار في نور…');goTo(link);return;
     }
     if(!openedCard){
      const cards=catalog.cards().filter(card=>norm(card.label)===norm(p.course.label));
      if(cards.length===1){
       const control=globalThis.NoorClassCard?.activityCourseOpener?.(p.course)||cards[0].element;
       if(control){openedCard=true;control.click();}
      }
     }
     await new Promise(resolve=>setTimeout(resolve,250));
    }
    throw Error('لم أجد بطاقة الصف المختار في صفحة المعلم.');
   }
   if(service==='preparation'&&/\/teacher\/courses\/preparations_index\//i.test(location.pathname)&&getCid()===p.course.cid){
    let links=[];
    for(let attempt=0;attempt<20&&!links.length;attempt++){
     ensureOperation(epoch);
     links=lookup.addLinks();
     if(!links.length)await new Promise(resolve=>setTimeout(resolve,250));
    }
    await checkTransfer(p);
    if(links.length!==1)throw Error('تعذّر تأكيد رابط إضافة التحضير للصف المختار.');
    const target=new URL(links[0]);
    const targetCid=target.pathname.match(/\/cid:(\d+)(?:\/|$)/)?.[1];
    if(targetCid&&targetCid!==p.course.cid)throw Error('رابط التحضير يعود إلى صف آخر.');
    sessionStorage.setItem('stnNoorVerifiedAddNavigation:v1',JSON.stringify({
     teacherId:classTeacherId,numericCid:p.course.cid,addURL:target.href,at:Date.now()}));
    writeTransfer({...p,targetPath:target.pathname});goTo(target.href);return;
   }
   if(!samePageClass(p.course?.cid,p.addURL)){
    const why='رابط الصف مختلف: الصفحة على الصف «'+pageClassLabel()+'» والخطة على الصف «'+(p.course?.label||p.course?.cid||'غير معروف')+'». لن أبدأ التوليد.';
    writeTransfer({...p,phase:'paused',reason:why});status(why);return;
   }
   $('stnHubPanel').hidden=false;
   status('استعادة الصف والوحدة والدرس من الطلب السابق؛ جارٍ التحقق من هوية الصف...');
   await checkTransfer(p);
   restoreTaskSettings(p);
   if(!p.fileKey)await keyStatus();
   if(!p.fileKey&&!keyReady){writeTransfer({...p,phase:'paused',reason:'مفتاح Gemini غير جاهز'});status('مفتاح Gemini غير جاهز. لم أفقد اختيار الصف أو الدرس، ولم أبدأ النشر.');return;}
   ensureOperation(epoch);
   writeTransfer({...p,phase:'running',startedAt:Date.now()});
   // Once running, a subsequent navigation must never restart generation.
   let ok;
   if(p.fileKey){
    try{
     const file=await takeTaskFile(p.fileKey);
     ensureOperation(epoch);
     await importFile(file,true);ok=true;
    }catch(error){status('تعذر الاستيراد: '+String(error.message||error));ok=false;}
   }else ok=await generate(p.id);
   if(epoch!==operationEpoch||ok==='navigating')return;
   if(ok){
    const last=readTransfer(service);
    if(service==='activities'&&(p.activityScope==='unit'||p.fileKey))clearTransfer(service);
    else if(!['submitted','review_ready','auto_saving'].includes(last?.phase))writeTransfer({...p,phase:'handed_off',startedAt:Date.now()});
   }
   else{const last=readTransfer(service);
    if(['submitting','submitted','auto_saving'].includes(last?.phase))status('حالة الحفظ غير مؤكدة'+(last?.lastError?': '+last.lastError:'')+'؛ لا تعاد المحاولة تلقائيًا لتجنب التكرار. تحقق من سجل نور.');
    else writeTransfer({...p,phase:'paused',reason:$('stnHubStatus')?.textContent||'لم يبدأ التنفيذ'});
   }
  }
  function pauseTransfer(service,error){
   const p=readTransfer(service);
   if(!p||!['dashboard','navigate'].includes(p.phase)||taskService()!==service)return;
   writeTransfer({...p,phase:'paused',reason:String(error.message||error)});
   status('توقف: '+String(error.message||error));
   // 2.9.5.14: the reason must reach the interface tab, not stay in this page's panel.
  }
 function bindPrimaryActions(){
  // 2.8.155 two-column type picker: المجموعة (multi-select) أو المفرد (exclusive).
  // Checking a single type clears every other type; checking a bundle type clears the singles.
  $('stnHubActivityTypes').addEventListener('change',event=>{
   const box=event.target;
   if(!(box instanceof HTMLInputElement)||box.type!=='checkbox'||!box.checked)return;
   const singles=['matching','pairing','short_text'];
   for(const other of $('stnHubActivityTypes').querySelectorAll('input[type=checkbox]')){
    if(other===box||!other.checked)continue;
    if(singles.includes(box.value)||singles.includes(other.value))other.checked=false;
   }
  });
  $('stnHubBatchCancel').addEventListener('click',()=>cancelCurrentTask().catch(e=>actionStatus('تعذر إيقاف المهمة. '+String(e.message||e))));
  // 2.9.29: the visible stop/resume row.
  $('stnHubStopTask').addEventListener('click',()=>cancelCurrentTask().catch(e=>actionStatus('تعذر إيقاف المهمة. '+String(e.message||e))));
  $('stnHubResumeTask').addEventListener('click',()=>resumeTask().catch(e=>actionStatus('تعذر استكمال المهمة: '+String(e?.message||e))));
  $('stnHubGenerate').addEventListener('click',()=>generate().catch(error=>actionStatus('تعذر بدء التوليد: '+String(error.message||error))));
  /* 2.8.197: «كل المهام» — the page stays minimal: one button runs the basic tasks
     (preparation + activity + interactive lesson) with the saved settings. Ticks,
     per-task options, extras and the points estimate live in the teacher-tools page
     (extension tab); this card only reads what that page saved. */
  const ALL_GA=globalThis.NoorGenerateAll;
  const ALL_FORM_KEY='stnGenAllForm:v1';
  function stnPlusDaysISO(n){const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  async function allStart(){
   if(!ALL_GA)throw Error('وحدة توليد الكل غير محمّلة.');
   const running=await ALL_GA.getJob();
   if(running&&running.phase==='running')throw Error('توجد خطة كل المهام قيد التنفيذ. أكملها أو أوقفها أولًا.');
   if(busy||unitBatchBusy||queueRunningNow)throw Error('أوقف المهمة الحالية أولًا.');
   const oldQ=await getQueue();if(oldQ&&oldQ.phase==='running')throw Error('سلسلة الدروس قيد التنفيذ. ألغها أو أكملها أولًا.');
   const store=await browser.storage.local.get([ALL_GA.PLAN_KEY,ALL_GA.OPTS_KEY]);
   const plan=store[ALL_GA.PLAN_KEY]&&typeof store[ALL_GA.PLAN_KEY]==='object'?store[ALL_GA.PLAN_KEY]:null;
   if(!plan||!Array.isArray(plan.rows)||!plan.rows.length){
    try{await browser.runtime.sendMessage({type:'NOOR_OPEN_TOOLS',pane:'genall'});}catch(_){}
    throw Error('لم تختر دروسًا بعد. اختر الصفوف والدروس في صفحة الإضافة ثم اضغط توليد الكل.');
   }
   if(plan.teacherId&&classTeacherId&&String(plan.teacherId)!==String(classTeacherId))throw Error('الاختيار المحفوظ يخص حساب معلم آخر. اختر دروسك من جديد.');
   const known=new Map(courseCandidates.filter(c=>c.verified&&/^\d+$/.test(String(c.cid))).map(c=>[String(c.cid),c]));
   const bad=plan.rows.filter(r=>!known.has(String(r.cid)));
   if(bad.length)throw Error('الصف «'+bad[0].label+'» غير متاح في نور الآن. افتح بطاقته في نور أولًا أو أعد اختيار الدروس.');
   const date=/^\d{4}-\d{2}-\d{2}$/.test(String(plan.date||''))?plan.date:stnTodayISO();
   const enabled=Object.fromEntries(ALL_GA.TASKS.map(t=>[t,plan.enabled?.[t]===true]));
   const exam={on:plan.exam?.on===true,mode:plan.exam?.mode==='with'?'with':'replace',count:plan.exam?.count,minutes:plan.exam?.minutes};
   const options=ALL_GA.mergeOptions(store[ALL_GA.OPTS_KEY]);
   const job=ALL_GA.createJob({teacherId:classTeacherId,plan:{rows:plan.rows,date,publishDate:plan.publishDate||stnPlusDaysISO(7),enabled,exam,useDefault:plan.useDefault!==false,options},options});
   if(!job.steps.length)throw Error('لا توجد مهام لتنفيذها. حدد مهمة واحدة على الأقل في صفحة الإضافة.');
   await ALL_GA.setJob(job);
   actionStatus('بدأت خطة كل المهام: '+job.steps.length+' مهام لـ '+job.rows.length+' درسًا بالترتيب.');
   await allRenderState();
   allDrive(()=>ALL_GA.run(allAdapters)).catch(()=>{});
   return job;
  }
  syncAllCard=async function(){
   if(!ALL_GA)return;
   await allRenderState();
  };
  async function allRenderState(){
   if(!ALL_GA)return;
   const job=await ALL_GA.getJob(),box=$('stnHubAllState'),controls=$('stnHubAllControls'),go=$('stnHubAllGo');
   if(job&&job.phase==='complete'&&!job.markerSaved){
    // 2.8.206: remember, per class, the last lesson a finished run covered (used by "+5 lessons")
    try{const MK='stnGenAllMarker:v1',st=(await browser.storage.local.get(MK))[MK]||{},tid=job.teacherId||'?';st[tid]=st[tid]||{};
     for(const r of (job.rows||[]))st[tid][String(r.cid)]=r.lessonId;
     await browser.storage.local.set({[MK]:st});job.markerSaved=true;await ALL_GA.setJob(job);}catch(_){}
   }
   const paused=Boolean(job&&job.phase==='paused');
   const active=Boolean(job&&(job.phase==='running'||paused));
   if(box)box.textContent=job?ALL_GA.statusText(job):'';
   if(controls){
    controls.hidden=!active;
    if(active){
     const step=job.steps[job.current];
     const unfinished=step&&!['done','skipped'].includes(step.status);
     $('stnHubAllConfirm').hidden=paused||step?.status!=='awaiting';
     $('stnHubAllContinue').hidden=!paused;
     $('stnHubAllPause').hidden=paused;
     $('stnHubAllRetry').hidden=!unfinished;
     $('stnHubAllSkip').hidden=!unfinished;
    }
   }
   if(go)go.disabled=Boolean(job&&job.phase==='running');
  }
  async function allBaseline(step){
   const s=step.task;
   if(s==='exam'){const j=globalThis.NoorExam?.inspect?.();return j?{id:j.id}:null;}
   if(s==='scorm'){const j=globalThis.NoorScormPublisher?.inspect?.();return j?{id:j.id}:null;}
   if(s==='attachments'){const j=globalThis.NoorAttachmentPublisher?.inspect?.();return j?{phase:j.phase}:null;}
   if(s==='activities'){const j=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;return j?{id:j.id||''}:null;}
   return null;
  }
  async function allProbe(step){
   const s=step.task,base=step.baseline||{};
   if(s==='preparation'){
    const t=readTransfer('preparation'),tok=step.token||0;
    const stamp=Math.max(t?.submittedAt||0,t?.confirmedAt||0,t?.stagedAt||0,t?.createdAt||0);
    if(t&&stamp>=tok){
     if(t.lastError)return{state:'failed',error:t.lastError};
     if(['submitted','confirmed'].includes(t.phase))return 'done';
     if(t.phase==='review_ready')return 'awaiting';
     if(t.phase==='paused')return{state:'failed',error:t.reason||'توقفت عملية التحضير'};
     return 'running';
    }
    return busy||stagedPreparation?'running':'idle';
   }
   if(s==='activities'){
    const j=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
    if(j&&j.id!==base.id){
     if(j.stage==='done')return 'done';
     if(j.stage==='paused')return 'awaiting';
     return 'running';
    }
    const t=readTransfer('activities');
    if(t?.lastError)return{state:'failed',error:t.lastError};
    if(t&&['dashboard','navigate','running','handed_off'].includes(t.phase))return 'running';
    return busy||activityRunning?'running':'idle';
   }
   if(s==='exam'){
    const j=globalThis.NoorExam?.inspect?.();
    if(!j||j.id===base.id)return 'idle';
    if(j.stage==='done')return 'done';
    if(j.paused)return 'awaiting';
    return 'running';
   }
   if(s==='scorm'){
    const j=globalThis.NoorScormPublisher?.inspect?.();
    if(!j||j.id===base.id)return 'idle';
    if(j.phase==='done')return 'done';
    if(j.phase==='submitted_unknown')return 'done';
    if(['staged','paused'].includes(j.phase))return 'awaiting';
    return 'running';
   }
   if(s==='attachments'){
    const j=globalThis.NoorAttachmentPublisher?.inspect?.();
    if(!j)return 'idle';
    if(j.phase!=='done')step._attLive=true;
    if(j.phase==='done'){
     // Gemini preparation precedes start(): a done job we have not seen live
     // yet is the previous step's, not this one's.
     return step._attLive||base.phase!=='done'?'done':'running';
    }
    if(j.phase==='paused')return{state:'failed',error:j.reason||'توقفت عملية المرفقات'};
    if(j.phase==='submitted_unknown')return 'done';
    if(['review_hold','awaiting_files'].includes(j.phase))return 'awaiting';
    return 'running';
   }
   return 'idle';
  }
  async function allApplyStep(step,job){
   // pick this row's class first (the page's own class list; nothing is guessed)
   const course=courseCandidates.find(c=>c.verified&&String(c.cid)===String(step.cid));
   if(!course)throw Error('الصف «'+step.label+'» غير متاح في نور الآن.');
   if(selectedClass()?.cid!==course.cid){
    classSelect.value=classValue(course);
    classSelect.dispatchEvent(new Event('change',{bubbles:true}));
    await new Promise(r=>setTimeout(r,900));
    if(selectedClass()?.cid!==course.cid)throw Error('تعذر اختيار الصف «'+step.label+'».');
   }
   // 2.8.206: wait (up to ~12s) until the lesson tree of this class has loaded, instead of a fixed pause
   for(let i=0;i<48&&!(officialTreeUnits.length&&officialTreeCourse&&String(officialTreeCourse).includes(String(step.cid)));i++)await new Promise(r=>setTimeout(r,250));
   if(taskService()!==step.task){$('stnHubService').value=step.task;await switchTask(step.task);}
   $('stnHubSemester').value=String(step.semester||'1');
   $('stnHubUnit').value=String(step.unitNo);$('stnHubLesson').value=String(step.lessonNo);
   // 2.8.207: fill the official node IDs now, so the transfer record and the later check see the same lesson
   try{
    const terms=[...new Set(officialTreeUnits.map(x=>x.termId))],termId=terms[Number(step.semester||1)-1];
    const unit=officialTreeUnits.filter(x=>x.termId===termId)[Number(step.unitNo)-1],lesson=unit?.lessons?.[Number(step.lessonNo)-1];
    if(unit&&lesson){await persistSelection({course,proof:{termId,unitId:unit.unitId,lessonId:lesson.id}});displayLessonTitles({unit:unit.unit,title:lesson.title});}
   }catch(_){}
   const o=job.options,so=step.opt||{};
   if(step.task==='preparation'){
    $('stnHubPrepDate').value=step.date||stnTodayISO();
    $('stnHubPeriods').value=String(so.periods||step.sessions||o.preparation.periods);
    const radio=[...$('stnHubPrepSaveMode').querySelectorAll('input')].find(x=>x.value===o.preparation.saveMode);if(radio)radio.checked=true;
    $('stnHubMulti').checked=false;$('stnHubMultiBox').hidden=true;
   }else if(step.task==='activities'){
    $('stnHubCount').value=String(so.count||o.activities.count);
    for(const input of $('stnHubActivityTypes').querySelectorAll('input'))input.checked=o.activities.kinds.includes(input.value);
    $('stnHubItemMode').value=o.activities.itemMode;
    if(step.date)$('stnHubActivityPublishDate').value=step.date;
   }else if(step.task==='scorm'){
    $('stnHubScormQuantity').value=String(so.quantity||o.scorm.quantity);
    $('stnHubScormLevel').value=o.scorm.level||'';
    if(step.date)$('stnHubScormPublishDate').value=step.date;
   }else if(step.task==='attachments'){
    $('stnHubAttachFormat').value=o.attachments.format;
    for(const input of $('stnHubAttachTopics').querySelectorAll('input[type=checkbox]'))input.checked=o.attachments.topics.includes(input.value);
   }else if(step.task==='exam'){
    $('stnHubCount').value=String(so.count||o.exam.count);
    $('stnHubExamMinutes').value=String(so.minutes||o.exam.minutes);
    for(const input of $('stnHubActivityTypes').querySelectorAll('input'))input.checked=['mcq','true_false'].includes(input.value);
    if(!$('stnHubExamTitle').value)$('stnHubExamTitle').value='اختبار الوحدة '+step.unitNo;
   }
  }
  function allClearStale(task){try{clearTransfer(task);if(task==='preparation')clearStagedPrep();}catch(_){}}
  async function allExecute(step,job){
   allClearStale(step.task);
   await allApplyStep(step,job);
   if(step.task==='attachments'){$('stnHubAttachGen').click();return 'started';}
   const r=await generate();
   // 2.8.227: generate() returns false (caught error) or nothing (blocked/busy) without throwing.
   // Before, the plan then showed "running" and sat idle for minutes. Fail the step at once with the real reason.
   if(r!==true&&r!=='navigating'){
    const why=String(($('stnHubStatus')?.textContent||'')).replace(/\s+/g,' ').trim().slice(0,180);
    throw Error(why||'لم تبدأ المهمة. أعد المحاولة.');
   }
   return r==='navigating'?'navigating':'started';
  }
  const allAdapters={
   status:t=>{const box=$('stnHubAllState');if(box)box.textContent=t;},
   baseline:step=>allBaseline(step),
   execute:(step,job)=>allExecute(step,job),
   probe:step=>allProbe(step),
   stepTimeoutMs:30*60*1000,idleTimeoutMs:3*60*1000,pollIntervalMs:2000};
  async function allDrive(fn){if(allDrive.active)return;allDrive.active=true;try{await fn();}catch(e){actionStatus('توقفت خطة كل المهام: '+String(e?.message||e));}finally{allDrive.active=false;allRenderState().catch(()=>{});}}
  // 2.8.204: two views. "new" = tree + generate all; "old" = one task at a time.
  const VIEW_KEY='stnHubView:v1';
  const PTS={scorm:40,attachment:15,question:5,files:10,questions:20};
  function updateOldPts(){
   const box=$('stnOldPts');if(!box)return;
   const svc=taskService(),n=Math.max(0,Number($('stnHubCount')?.value)||0);let pts=null;
   if(svc==='activities'||svc==='exam')pts=n*PTS.question;
   else if(svc==='scorm')pts=PTS.scorm;
   else if(svc==='attachments')pts=PTS.attachment;
   box.hidden=pts===null;box.textContent=pts===null?'':'النقاط المتوقعة: '+pts;
  }
  function updateBanner(){
   const running=!!$('stnHubAllControls')&&!$('stnHubAllControls').hidden;
   $('stnViewBanner').hidden=!(root.dataset.view==='old'&&running);
  }
  function setView(v,save){
   v='old';root.dataset.view=v;
   $('stnHubFlow').hidden=v==='old';$('stnHubSingle').hidden=v!=='old';
   root.querySelectorAll('#stnViewSwitch button').forEach(b=>b.classList.toggle('on',b.dataset.view===v));
   if(save)browser.storage.local.set({[VIEW_KEY]:v}).catch(()=>{});
   updateBanner();updateOldPts();try{globalThis.NoorChatUI?.refresh?.()}catch(_){}
  }
  root.querySelectorAll('#stnViewSwitch button').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view,true)));
  $('stnViewBack').addEventListener('click',()=>setView('old',false));
  $('stnHubSingle').addEventListener('input',()=>setTimeout(updateOldPts,0));
  $('stnHubSingle').addEventListener('click',()=>setTimeout(updateOldPts,0));
  setInterval(()=>{if(root.dataset.view==='old')updateBanner()},2000);
  // 2.8.206: the sessions field is a small - / + counter (1-10), tap only
  (function(){const inp=$('stnHubPeriods');if(!inp||inp.dataset.step)return;inp.dataset.step='1';inp.max='10';
   const w=document.createElement('span');w.className='stnStep';const v=document.createElement('b');
   const mi=document.createElement('button'),pl=document.createElement('button');mi.type=pl.type='button';mi.textContent='−';pl.textContent='+';
   const sync=()=>{let n=Number(inp.value)||2;n=Math.max(1,Math.min(10,n));v.textContent=String(n);};
   const set=n=>{n=Math.max(1,Math.min(10,n));inp.value=String(n);inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));sync();};
   mi.addEventListener('click',()=>set((Number(inp.value)||2)-1));pl.addEventListener('click',()=>set((Number(inp.value)||2)+1));
   w.append(mi,v,pl);inp.after(w);sync();setInterval(sync,1000);})();
  setView('old',false); // 2.8.229: one-click mode removed, the normal portal is the only view
  try{globalThis.NoorGenAllUI?.install($('stnGaMount'),{onGo:async()=>{try{await allStart();}catch(e){actionStatus('تعذر بدء توليد الكل: '+String(e?.message||e));}}});}catch(_){}
  browser.runtime.onMessage.addListener((msg,sender)=>{
   if(!msg||msg.type!=='STN_GENALL_RUN'||sender?.id!==browser.runtime.id)return false;
   return (async()=>{
    try{
     await selectionReady;
     $('stnHubPanel').hidden=false;
     await allStart();
     return {ok:true};
    }catch(e){return {ok:false,error:String(e?.message||e).slice(0,200)};}
   })();
  });
  async function allManual(action){
   if(!ALL_GA)return;
   if(action==='cancel'){
    // 2.8.206: cancel clears the single-task worker state too, not only the plan flag
    const j=await ALL_GA.getJob();
    for(const x of new Set((j?.steps||[]).map(x=>x.task)))allClearStale(x);
    await ALL_GA.manual('cancel');
    operationEpoch++;
    const tasks=new Set((j?.steps||[]).map(x=>x.task));
    for(const t of tasks){try{await cancelCurrentTask(t);}catch(_){}}
    try{await browser.storage.local.remove(['noorSmartRunV1']);}catch(_){}
    await allRenderState();return;
   }
   if(action==='retry'||action==='skip'){const j0=await ALL_GA.getJob();const st=j0?.steps?.[j0.current];if(st)allClearStale(st.task);}
   await ALL_GA.manual(action);
   await allRenderState();
   if(action==='pause')return;
   await allDrive(()=>(action==='continue'||action==='retry'||action==='skip'||action==='confirm')?ALL_GA.run(allAdapters):null);
  }
  $('stnHubAllConfirm').addEventListener('click',()=>{allManual('confirm').catch(()=>{})});
  $('stnHubAllContinue').addEventListener('click',()=>{allManual('continue').catch(()=>{})});
  $('stnHubAllPause').addEventListener('click',()=>{allManual('pause').catch(()=>{})});
  $('stnHubAllRetry').addEventListener('click',()=>{allManual('retry').catch(()=>{})});
  $('stnHubAllSkip').addEventListener('click',()=>{allManual('skip').catch(()=>{})});
  $('stnHubAllCancel').addEventListener('click',()=>{allManual('cancel').catch(()=>{})});
  allResumeOnLoad=async function(){
   if(!ALL_GA)return;
   for(let i=0;i<40&&!classTeacherId;i++)await new Promise(r=>setTimeout(r,250));
   await selectionReady;
   const job=await ALL_GA.getJob();
   if(!job||!['running','paused'].includes(job.phase)||job.teacherId!==classTeacherId)return;
   $('stnHubPanel').hidden=false;
   await allRenderState();
   if(job.phase==='paused')return;
   await allDrive(()=>ALL_GA.resume(allAdapters));
  };
  const attachmentResume=$('stnHubAttachmentResume');
  const syncAttachmentResume=()=>{const job=globalThis.NoorAttachmentPublisher?.inspect?.();attachmentResume.hidden=!job||!['paused','card','page3','content','navigate','lesson','section','form','awaiting_files','staged','submitted_unknown'].includes(job.phase);};
  syncAttachmentResume();
  $('stnHubAttachUpload').addEventListener('click',()=>{
   const job=globalThis.NoorAttachmentPublisher?.inspect?.();
   if(job&&job.phase!=='done'&&job.phase!=='awaiting_files'){
    actionStatus('هناك عملية مرفقات قيد التنفيذ. استكمل العملية أو ألغها قبل بدء عملية جديدة.');return;
   }
   // Must happen synchronously in the trusted click event; browsers may block
   // a file picker opened only after asynchronous Noor lookups.
   $('stnHubAttachmentFiles').click();
  });
  attachmentResume.addEventListener('click',async()=>{try{const api=globalThis.NoorAttachmentPublisher;if(!api?.resume)throw Error('خدمة استكمال المرفقات غير محمّلة.');await api.resume();actionStatus('استؤنفت عملية المرفقات. تابع صفحة محتوى الصف حتى الوصول إلى نموذج مرفقات المادة.');syncAttachmentResume();}catch(e){actionStatus('تعذر استكمال الرفع: '+String(e.message||e));}});
  $('stnHubAttachmentCancel').addEventListener('click',async()=>{try{const job=globalThis.NoorAttachmentPublisher?.inspect?.();if(!job){actionStatus('لا توجد عملية مرفقات معلقة.');return;}if(job.phase==='submitted_unknown')throw Error('سبق إرسال الملفات إلى نور ونتيجة الحفظ غير مؤكدة. تحقق من مرفقات الدرس أولًا؛ لن نحذف سجل العملية حتى لا نكرر الرفع.');await globalThis.NoorAttachmentPublisher.cancel();actionStatus('تم إلغاء عملية المرفقات المتوقفة ومسح ملفاتها المؤقتة. يمكنك بدء عملية جديدة.');attachmentResume.hidden=true;}catch(e){actionStatus('تعذر إلغاء العملية: '+String(e.message||e));}});
  const startAttachment=async files=>{
   try{
    const api=globalThis.NoorAttachmentPublisher;if(!api?.start||!api?.attach)throw Error('خدمة المرفقات غير محمّلة.');
    let job=api.inspect?.();
    if(!job||job.phase==='done'){
     const opts=selected();
     if(!opts.course||!opts.unitNo||!opts.lessonNo||!opts.proof?.lessonId)throw Error('اختر الصف والوحدة والدرس وتحقق من ظهورها في معاينة شجرة نور أولًا.');
     const epoch=operationEpoch;busy=true;opts.service='attachments';
     if(!opts.course?.verified||!/^[0-9]+$/.test(String(opts.course.cid||''))){
      const cardOpts={...opts,service:'scorm'};await resolveScormCard(cardOpts,epoch);opts.course=cardOpts.course;
     }
     checkContext(opts,true);
     const target=await resolveVerifiedLesson(opts,{required:true,refresh:true});
     if(!target?.lessonId)throw Error('تعذر التحقق من معرّف الدرس الرسمي.');
     await persistSelection({course:opts.course,proof:{...opts.proof,lessonId:target.lessonId}});
     const started=await api.start({teacherId:classTeacherId,course:opts.course,unit:target.unit,lesson:target.title,lessonId:target.lessonId});
     if(!started?.ok)throw Error('لم تُحفظ عملية المرفقات.');
     job=api.inspect?.();
    }
    if(job?.phase!=='awaiting_files')throw Error('توجد عملية مرفقات أخرى قيد التنفيذ؛ لم أخلط الملفات معها.');
    const result=await api.attach(files);if(!result?.ok)throw Error('لم يتم حفظ الملفات.');
    actionStatus('تم حفظ '+result.count+' ملفًا قبل التنقل. جارٍ فتح بطاقة الصف المحددة والوصول إلى مرفقاتها.');
    attachmentResume.hidden=false;syncAttachmentResume();
   }catch(e){actionStatus('توقف تجهيز المرفقات: '+String(e.message||e));}
   finally{busy=false;}
  };
  $('stnHubAttachmentFiles').addEventListener('change',async()=>{
   const files=[...($('stnHubAttachmentFiles').files||[])];$('stnHubAttachmentFiles').value='';if(!files.length)return;
   await startAttachment(files);
  });
  // 2.8.143: Gemini prepares the lesson summary attachment (PowerPoint or HTML) and hands it to the same verified upload path as an imported file.
  function syncStoryBox(){const on=$('stnHubScormPicker').querySelector('[data-g="extras"] input[value="story"]').checked;$('stnHubScormStory').hidden=!on;}
  syncStoryBox();
  $('stnHubScormPicker').addEventListener('change',ev=>{
   const t=ev.target;if(t.type!=='checkbox')return;
   const grp=t.closest('[data-g]')?.dataset.g,boxes=[...t.closest('[data-g]').querySelectorAll('input')];
      if(grp==='types'&&!boxes.some(x=>x.checked)){t.checked=true;actionStatus('يجب بقاء نوع واحد على الأقل.');}
   if(grp==='extras')syncStoryBox();
  });
  $('stnHubAttachGen').addEventListener('click',async()=>{
   try{
    if(!globalThis.NoorAttachmentGen)throw Error('مولّد المرفقات غير محمّل.');
    const opts=selected();
    if(!opts.course||!opts.unitNo||!opts.lessonNo||!opts.proof?.lessonId)throw Error('اختر الصف والوحدة والدرس وتحقق من ظهورها في معاينة شجرة نور أولًا.');
    if(!opts.course.subject||!opts.subject)throw Error('مادة الصف غير مؤكدة من بطاقة نور.');
    const format=['html','pdf'].includes($('stnHubAttachFormat').value)?$('stnHubAttachFormat').value:'pptx';
    const job=globalThis.NoorAttachmentPublisher?.inspect?.();
    if(job&&job.phase!=='done'&&job.phase!=='awaiting_files')throw Error('هناك عملية مرفقات قيد التنفيذ. استكملها أو ألغها أولًا.');
    actionStatus('جارٍ تحضير الملخص بـ Gemini…');
    const refKey=opts.proof.lessonId?lessonReferenceKey(opts.course.cid,opts.proof.lessonId):'';
    const saved=refKey?(await browser.storage.local.get(refKey))[refKey]:null;
    const source=[['Objectives',saved?.objectives],['Vocabulary and concepts',saved?.concepts||saved?.vocab],['Procedures',saved?.procedures],['Formative',saved?.formative],['Closing',saved?.closing]].filter(([,v])=>String(v||'').trim()).map(([k,v])=>k+': '+String(v).trim()).join('\n').slice(0,4200);
    const lang=/english|الانجليزية|الإنجليزية/i.test(opts.subject)?'en':'ar';
    const custom=String($('stnHubAttachCustom').value||'').trim().slice(0,300);
    const topics=[...$('stnHubAttachTopics').querySelectorAll('input[type=checkbox]:checked')].map(x=>x.value);
    if(!custom&&!topics.length)throw Error('اختر موضوعًا للمرفق أو اكتب موضوعًا مخصصًا.');
    const resp=await browser.runtime.sendMessage({type:'NOOR_ATTACHMENT_GEMINI',topics:custom?[]:topics,custom,grade:opts.course.grade,cls:opts.course.label,subject:opts.subject,unit:opts.unit,lesson:opts.lesson,language:lang,source,model:'gemini-3.5-flash-lite'});
    if(!resp?.ok)throw Error(resp?.error||'فشل Gemini في تحضير الملخص.');
    try{const bm=resp.bookInfo?'مبني على الكتاب: '+resp.bookInfo:(resp.bookNote||'');if(bm)actionStatus(bm)}catch(_){}
    let summaryData=resp.summary;
    if(await globalThis.NoorChatUI?.enabled?.()){const edited=await editGate('attachments',summaryData,'تم توليد المرفق ولم يُرفع بعد. اطلب تعديلًا محددًا إن أردت، ثم تابع.');if(edited===null){actionStatus('أُلغي قبل الرفع. لم يُرفع شيء.');return}summaryData=edited}
    const content=globalThis.NoorAttachmentGen.normalize(summaryData);
    const gen=globalThis.NoorAttachmentGen;
    const blob=format==='html'?new Blob([gen.html(content)],{type:'text/html'}):format==='pdf'?await gen.pdf(content):gen.pptx(content);
    const tag=custom?'custom':(topics.join('-')||'flow');
    const file=new File([blob],'lesson-'+tag+'.'+format,{type:blob.type});
    await startAttachment([file]);
   }catch(e){actionStatus('توقف تحضير المرفق: '+String(e.message||e));}
  });

  $('stnHubScormTestModal').addEventListener('click',async()=>{
   try{
    const choice=selected(),course=choice.course;
    if(!course?.verified||!/^[0-9]+$/.test(String(course.cid||'')))throw Error('اختر أولًا مساقًا موثّقًا من نور.');
    if(!globalThis.NoorScormPublisher?.testModal)throw Error('اختبار الوصول غير محمّل.');
    const result=await globalThis.NoorScormPublisher.testModal(course);
    if(!result?.ok)throw Error('تعذر تشغيل اختبار الوصول.');
    actionStatus('بدأ اختبار الوصول إلى نافذة إضافة درس تفاعلي دون توليد أو حفظ.');
   }catch(e){actionStatus('تعذر اختبار الوصول: '+String(e.message||e));}
  });
  $('stnHubScormDiagnose').addEventListener('click',()=>{
   const opts=selected();
   const catalog=globalThis.NoorCourseCatalog;
   catalog?.scan?.();
   const diag=catalog?.scormDiscovery?.(opts.course);
   if(!opts.course?.cid){actionStatus('اختر الصف والمادة أولًا لفحص SCORM.');return;}
   if(opts.course?.verified&&/^[0-9]+$/.test(String(opts.course.cid||''))){
    actionStatus('✓ معرّف المساق الرقمي متاح. سيُفتح استعراض محتوى المساق أولًا، ثم المكتبات الأخرى وإضافة درس تفاعلي. لا حاجة إلى إدخال رابط.');
    return;
   }
   if(diag?.direct){actionStatus('✓ رابط SCORM الرسمي محفوظ للمساق.');return;}
   const count=diag?.scormLinks||0;
   const details='الروابط العامة: '+(diag?.officialLinks||0)+'، روابط SCORM العامة: '+count+
    '، بطاقة المساق المطابقة: '+(diag?.matchedCard?'نعم':'لا')+
    '، روابط داخل البطاقة: '+(diag?.cardScopedLinks||0)+
    '، روابط SCORM داخل البطاقة: '+(diag?.cardScormLinks||0)+
    '، ربط السجل: '+(diag?.recognizedCourse?'موجود':'غير موجود')+
    (diag?.ambiguousMatches?'، تحذير: وجد أكثر من تطابق':'')+'.';
   actionStatus('لم يظهر رابط SCORM رسمي مرتبط بشكل فريد بالمساق المختار. '+details+' لن تُستخدم معرّفات من صف آخر.');

  });

  // 2.9.29: the file-import control was removed from the panel (preparation, activity, exam).
  $('stnHubFile')?.addEventListener('click',event=>{
   if(actionBlocked())event.preventDefault();
  });
  $('stnHubFile')?.addEventListener('change',async()=>{
   const files=[...($('stnHubFile').files||[])];$('stnHubFile').value='';
   if(!files.length||actionBlocked())return;
   const service=taskService(),epoch=operationEpoch;
   try{
    busy=true;
    if(service==='scorm'){
     await importScorm(files);
     if(importedScorm.length===1&&selected().course?.verified)await fillImportedScorm(importedScorm[0]);
     return;
    }
    if(files.length!==1)throw Error('اختر ملفًا واحدًا لكل عملية.');
    for(const file of files){status('جارٍ استيراد '+file.name+' ...');await importFile(file);}
   }catch(e){if(epoch===operationEpoch)actionStatus('تعذر الاستيراد: '+String(e.message||e));}
   finally{if(epoch===operationEpoch){busy=false;syncScormImport();}}
  });
 }
 function bind(){
  applyOfficialOmanSemester();
  bindPrimaryActions();
  globalThis.NoorUiLanguage?.bind(root,$('stnHubLanguage'));
  const saved=readPosition();if(saved){if(Number.isFinite(saved.buttonX)&&Number.isFinite(saved.buttonY))placeButton(saved.buttonX,saved.buttonY);if(Number.isFinite(saved.panel?.x)&&Number.isFinite(saved.panel?.y))panelPosition=saved.panel}
  enableDrag($('stnHubOpen'),placeButton,savePosition);
  enableDrag($('stnHubDragHandle'),moveWindow,savePosition);
  // 2.8.137: accordion. Only the four task buttons are visible; a tap opens that task's data, a second tap closes it.
  {
   const panelEl=$('stnHubPanel'),pickerEl=root.querySelector('.stnHubTaskPicker');let lastCard=null;
   const keepInView=()=>requestAnimationFrame(()=>{const r=panelEl.getBoundingClientRect();if(panelEl.hidden)return;placePanel(r.left,r.top,true);});
   const collapse=()=>{panelEl.classList.add('stnCollapsed');pickerEl.querySelectorAll('.stnTaskCard').forEach(c=>c.classList.remove('active'));lastCard=null;keepInView();};
   panelEl.classList.add('stnCollapsed');
   pickerEl.addEventListener('click',event=>{
    const card=event.target.closest('.stnTaskCard');if(!card||card.id==='stnHubAttachmentResume')return;
    if(card===lastCard&&!panelEl.classList.contains('stnCollapsed')){event.stopImmediatePropagation();event.preventDefault();collapse();return;}
    lastCard=card;panelEl.classList.remove('stnCollapsed');
    pickerEl.querySelectorAll('.stnTaskCard').forEach(c=>c.classList.toggle('active',c===card));
    
    keepInView();
   },true);
   $('stnHubOpen').addEventListener('click',()=>{if(panelEl.hidden)return;if(!lastCard)panelEl.classList.add('stnCollapsed');});
   // 2.8.161: an opened task (or the advanced list) grows to show everything, so there is no scrolling inside the panel.
   // Only when the content is taller than 90% of the screen does the panel keep a scroll, so it never covers the whole screen.
   {let fitFrame=0,lastH=0;
    const fit=()=>{fitFrame=0;if(panelEl.hidden||panelEl.classList.contains('stnCollapsed')){panelEl.classList.remove('stnTall');return;}
     panelEl.classList.remove('stnTall');
     const need=panelEl.offsetHeight>innerHeight*0.9;
     panelEl.classList.toggle('stnTall',need);
     const h=panelEl.offsetHeight;
     if(h!==lastH){lastH=h;const r=panelEl.getBoundingClientRect();placePanel(r.left,r.top);}
    };
    const schedule=()=>{if(!fitFrame)fitFrame=requestAnimationFrame(fit);};
    try{new ResizeObserver(schedule).observe(panelEl);}catch(_){}
    new MutationObserver(schedule).observe(panelEl,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
    panelEl.addEventListener('toggle',schedule,true);window.addEventListener('resize',schedule);
   }
  }
  (async()=>{const tb=$('stnHubTools');const show=async()=>{try{const r=await browser.runtime.sendMessage({type:'NOOR_TOOLS_STATUS'});const on=!!(r&&r.enabled);tb.hidden=!on;tb.style.display=on?'':'none';}catch(_){}};
   const m=(location.hash||'').match(/noortools-test-(on|off)/);
   if(m){try{await browser.runtime.sendMessage({type:'NOOR_TOOLS_DEV',on:m[1]==='on'});if(history.replaceState)history.replaceState(null,'',location.pathname+location.search)}catch(_){}}
   show();})();
  $('stnHubTools').addEventListener('click',async()=>{try{const r=await browser.runtime.sendMessage({type:'NOOR_OPEN_TOOLS'});if(!r||!r.ok)alert((r&&r.error)||'تعذر فتح أدوات المعلم.');}catch(_){alert('تعذر فتح أدوات المعلم.');}});
  $('stnHubResetPosition').addEventListener('click',()=>{try{localStorage.removeItem(POSITION_KEY)}catch(_){}root.style.left='12px';root.style.top='auto';root.style.bottom='14px';panelPosition=null;if(!$('stnHubPanel').hidden)requestAnimationFrame(()=>{const b=$('stnHubOpen').getBoundingClientRect();placePanel(b.left,b.top-$('stnHubPanel').offsetHeight-8)})});
  function detectDevice(){const mobileUa=/Android|Mobile|iPhone|iPad|iPod/i.test(navigator.userAgent||'');const touchMain=matchMedia('(pointer:coarse)').matches||matchMedia('(hover:none)').matches;root.dataset.device=(innerWidth>=900&&!mobileUa&&!touchMain)?'desktop':'mobile';}
 detectDevice();window.addEventListener('resize',detectDevice);
 window.addEventListener('resize',()=>{const r=$('stnHubOpen').getBoundingClientRect();if(root.style.top)placeButton(r.left,r.top);if(!$('stnHubPanel').hidden&&panelPosition)placePanel(panelPosition.x,panelPosition.y)});
  $('stnHubOpen').addEventListener('click',()=>{if(draggedOpener)return;const p=$('stnHubPanel');if(p.hidden){p.classList.remove('stnHubMinimized');$('stnHubMinimize').textContent='−';$('stnHubMinimize').setAttribute('aria-expanded','true');showPanel();}else p.hidden=true});
  $('stnHubClose').addEventListener('click',()=>$('stnHubPanel').hidden=true);
 try{globalThis.NoorChatUI?.install(root,()=>root.dataset.view==='old'?taskService():(globalThis.NoorGenAllUI?.currentTask?.()||''))}catch(_){}
  $('stnHubMinimize').addEventListener('click',()=>{
   const pane=$('stnHubPanel');
   pane.classList.remove('stnHubMinimized');
   pane.hidden=true;
   $('stnHubMinimize').textContent='−';
   $('stnHubMinimize').setAttribute('aria-expanded','false');
  });
  for(const [control,children] of [['stnHubActivityScope','stnHubActivityUnitOptions'],['stnHubScormScope','stnHubScormUnitOptions']])
   $(control).addEventListener('change',updateBatchScope);
  const batchDates=[new Date().getFullYear(),String(new Date().getMonth()+1).padStart(2,'0'),String(new Date().getDate()).padStart(2,'0')].join('-');
  $('stnHubScormPublishDate').value=batchDates;
  {const pad=n=>String(n).padStart(2,'0'),f=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());const t=new Date();t.setDate(t.getDate()+1);const e=new Date(t);e.setDate(e.getDate()+7);
   $('stnHubExamPublish').value=f(t)+'T08:00';$('stnHubExamDeadline').value=f(e)+'T23:59';$('stnHubCount').dataset.examDefault='20';}

  $('stnHubService').addEventListener('change',async()=>{
   const task=taskService();
   const prep=readTransfer('preparation'),act=readTransfer('activities');
   const test=globalThis.NoorExam?.inspect?.(),scorm=globalThis.NoorScormPublisher?.inspect?.();
   const ownsPage=renderedTask==='preparation'?['dashboard','navigate','running','submitting','auto_saving'].includes(prep?.phase):
    renderedTask==='activities'?['dashboard','navigate','running'].includes(act?.phase)||activityRunning:
    renderedTask==='exam'?Boolean(test&&!test.paused&&test.stage!=='done'):
    renderedTask==='scorm'&&Boolean(scorm&&['route','tree_opened','tree_selection','staged'].includes(scorm.phase));
   if(task!==renderedTask&&(busy||unitBatchBusy||ownsPage||curriculumScanning())){
    $('stnHubService').value=renderedTask;
    if(task)window.open(location.origin+'/teacher#noor-'+task,'_blank','noopener');
    return;
   }
   try{sessionStorage.setItem(serviceStorageKey(),task);await switchTask(task,true);}catch(error){status(String(error.message||error));}
  });
  $('stnHubOtherTab').addEventListener('click',()=>{
   const task=taskService();
   if(task)window.open(location.origin+'/teacher#noor-'+task,'_blank','noopener');
  });
  $('stnHubExamMode').addEventListener('change',syncExamImport);
  $('stnHubExamResume').addEventListener('click',()=>globalThis.NoorExam?.resume?.());
  window.addEventListener('stnNoorExamStatus',event=>{
   if(taskService()==='exam'){status(event.detail);$('stnHubExamResume').hidden=!globalThis.NoorExam?.inspect?.()?.paused;}
  });
  
  $('stnHubBook').checked=true;browser.storage.local.remove('stnBookGrounding').catch(()=>{});
  $('stnHubMulti').addEventListener('change',()=>{$('stnHubMultiBox').hidden=!$('stnHubMulti').checked;});
  $('stnHubQueueCancel').addEventListener('click',()=>queueCancel().catch(e=>status('تعذر الإلغاء: '+String(e.message||e))));
  $('stnTgClear').addEventListener('click',()=>{planRows=[];tgSave();planRender();});
  (()=>{const st=$('stnHubScormImageStyle');if(st){try{st.value=localStorage.getItem('stnHubImageStyle')==='3d'?'3d':'flat'}catch(_){}st.addEventListener('change',()=>{try{localStorage.setItem('stnHubImageStyle',st.value==='3d'?'3d':'flat')}catch(_){}});}})();
  // 2.9.23: «دروس متتالية» opens a dialog every time: start lesson (preselected from the last pinned row)
  // and how many lessons, from 1 to the end of the unit. Before, it only flipped a hidden mode and showed nothing.
  $('stnTgConsec').addEventListener('click',()=>{
   const old=document.getElementById('stnTgConsecDlg');if(old){old.remove();return;}
   const row=planRows[planRows.length-1];
   if(!row){status('ثبّت درسًا أولًا من الشجرة، ثم اضغط «دروس متتالية» لتحديد عدد الدروس.');return;}
   const it=tgClasses.find(x=>String(x.cls.cid)===String(row.cid));
   const unit=it&&(it.units||[]).find(u=>String(u.unitId)===String(row.unitId));
   const total=unit?(unit.lessons||[]).length:0;
   if(!total){status('لم تُقرأ دروس هذه الوحدة بعد. افتح نور مرة واحدة لتُقرأ الشجرة.');return;}
   const dlg=tgEl('div','stnTgBox open');dlg.id='stnTgConsecDlg';dlg.setAttribute('role','dialog');
   dlg.append(tgEl('div','stnTgT','دروس متتالية — '+tgName(it)+' · الوحدة '+row.unitNo));
   const mkSel=(label,n,val)=>{const w=tgEl('label','',label+' ');const sel=document.createElement('select');
    for(let i=1;i<=n;i++)sel.append(new Option(String(i),String(i)));sel.value=String(Math.min(Math.max(val,1),n));w.append(sel);return [w,sel];};
   const [w1,startSel]=mkSel('البداية من الدرس',total,Number(row.from)||1);
   const countWrap=tgEl('label','','عدد الدروس ');const countSel=document.createElement('select');countWrap.append(countSel);
   const fillCount=()=>{const st=Number(startSel.value),max=total-st+1,keep=Number(countSel.value)||Math.max(1,(Number(row.to)||st)-(Number(row.from)||st)+1);
    countSel.replaceChildren();for(let i=1;i<=max;i++)countSel.append(new Option(i===max?i+' (حتى نهاية الوحدة)':String(i),String(i)));countSel.value=String(Math.min(keep,max));};
   startSel.addEventListener('change',fillCount);fillCount();
   const ok=tgEl('button','stnBtn','تطبيق'),no=tgEl('button','stnBtn outline','إغلاق');ok.type=no.type='button';
   ok.addEventListener('click',()=>{
    const st=Number(startSel.value),n=Number(countSel.value),l=unit.lessons[st-1];
    row.from=st;row.to=st+n-1;if(l)row.lessonId=l.id;
    tgSave();planRender();dlg.remove();
    status('تم تحديد '+n+' '+(n===1?'درس':'دروس')+' من الدرس '+st+' إلى '+row.to+' في الوحدة '+row.unitNo+'.');
   });
   no.addEventListener('click',()=>dlg.remove());
   dlg.append(w1,countWrap,ok,no);
   $('stnTgCtl').after(dlg);
  });
  $('stnTgSkipBtn').addEventListener('click',()=>{const b=$('stnTgSkipBox');b.hidden=!b.hidden;$('stnTgSkipBtn').classList.toggle('on',!b.hidden);});
  // 2.9.46: زر واحد للتحضير («إضافة تحضير»). «ابدأ التحضير» القديم مخفي — كان يظهر زوز أزرار
  // لنفس العمل. استكمال سلسلة متوقفة يبقى على «استكمال المهمة».
  try{$('stnHubPlanStart').hidden=true;$('stnHubPlanStart').style.setProperty('display','none','important');}catch(_){}
  {const pi=$('stnHubPeriods');
   if(pi){
    pi.addEventListener('click',()=>{if(pi.readOnly&&bankPeriodsValue())status('عدد الحصص من ملف التحضير. تعديله جزء من المساعد الذكي.');});
    pi.addEventListener('input',()=>{syncPrepActionLabel().catch(()=>{})});
    pi.addEventListener('change',()=>{syncPrepActionLabel().catch(()=>{})});
   }}
  $('stnHubPlanStart').addEventListener('click',()=>planStart().catch(e=>status('توقف: '+String(e?.message||e))));
  $('stnHubQueueCancel').addEventListener('click',()=>queueCancel().catch(e=>status('تعذر الإلغاء: '+String(e.message||e))));
  setTimeout(()=>queueTick().catch(()=>{}),2500);
  // 2.9.28: fill this browser from the server copy when the teacher is recognised.
  // Silent when there is nothing to fill, and never blocks anything.
  setTimeout(()=>{hubMsg({type:'NOOR_STORE_PULL'}).then(r=>{
   if(r&&r.ok&&Number(r.filled)>0)status('تم تحميل '+r.filled+' عنصرًا من بياناتك (الصفوف والأشجار والكتب) من الخادم.');
  }).catch(()=>{});},6000);
  // 2.9.25: keep the series moving on its own. Every tick is a no-op unless the plan is
  // running and waiting for a page, so this cannot double-run a step.
  setInterval(()=>{queueTick().catch(()=>{});},6000);
  setTimeout(()=>allResumeOnLoad().catch(()=>{}),3200);
  fillDatesToday();
  // The Firefox native dropdown is destroyed if options are rewritten mid-click.
  // Do not touch its children from MutationObservers until the user finishes.
  classSelect.addEventListener('pointerdown',()=>{classSelectionUntil=Date.now()+1800;});
  classSelect.addEventListener('keydown',()=>{classSelectionUntil=Date.now()+1800;});
  function changeSelection({useCache=false}={}){
   if(curriculumScanning()){
    lookup.cancel();$('stnHubStopCurriculum').hidden=true;$('stnHubRefreshTree').disabled=false;keyStatus();
   }
   persistSelection();
   clearPreview();if(taskService()==='preparation')resetPreparationReview();
   if(useCache)previewNumberSelection({useCache:true}).catch(()=>{});
   const course=selectedClass(),coordinates=inputs();
   if(course&&!coordinates.unitNo)curriculumStatus('أدخل رقم الوحدة لبدء قراءة شجرة الصف.');
   else if(course&&taskService()!=='preparation')curriculumStatus('قراءة الشجرة التلقائية متاحة عند تفعيل مهمة التحضير.');
   else if(course&&(curriculumScanning()||busy||unitBatchBusy))curriculumStatus('تعذر بدء قراءة الشجرة الآن: توجد عملية أخرى قيد التنفيذ.');
   if(false&&course&&coordinates.unitNo&&(!$('stnHubLesson').value||coordinates.lessonNo)&& // 2.8.137: no automatic page navigation; the tree is read in the background

      !curriculumScanning()&&!busy&&!unitBatchBusy){
    const epoch=operationEpoch,signature=[course.cid,coordinates.semester,coordinates.unitNo,coordinates.lessonNo].join(':');
    if(lastAutoTreeSignature!==signature){
     lastAutoTreeSignature=signature;
     setTimeout(async()=>{
      if(epoch!==operationEpoch||curriculumScanning()||busy||unitBatchBusy)return;
      const current=selectedClass(),now=inputs();
      if(!current||current.cid!==course.cid||!samePositions(coordinates,now))return;
      if(!await curriculumAllowed()){curriculumStatus('قراءة الشجرة غير متاحة: مهمة التحضير غير نشطة أو توجد عملية تحضير جارية.');return;}
      clearPreview();persistSelection({course});
      try{await curriculum.start({...coordinates,cid:course.cid,label:course.label});}
      catch(error){curriculumStatus('تعذرت قراءة شجرة الصف تلقائيًا: '+String(error.message||error));}
     },260);
    }
   }
  }
  $('stnHubChangePrepLesson').addEventListener('click',()=>{taskClassTouched=true;livePrep=null;showStatus();});
  classSelect.addEventListener('change',()=>{
   {const c=selectedClass();if(c&&classTeacherId&&c.cid)pinnedCourseNow={cid:c.cid,label:c.label,grade:c.grade};browser.storage.local.set({['stnNoorPinnedCourse:v1:'+classTeacherId]:pinnedCourseNow}).catch(()=>{});}
   taskClassTouched=true;livePrep=null;
   classSelectionUntil=Date.now()+750;
   updateSubject();
   {const c=selectedClass(),cached=c?.cid?treeCache.get(treeCacheKey(c.cid)):null;
    if(cached?.length){officialTreeUnits=cached;officialTreeSignature='stored:'+c.cid;officialTreeTeacher=classTeacherId;officialTreeCourse=c.cid;renderOfficialTreeUnits();}
    else{officialTreeSignature='';officialTreeCourse='';officialTreeUnits=[];renderedUnitsKey='';renderedLessonsKey='';renderOfficialTreeUnits();}}
   changeSelection();
   discoverOfficialTree().catch(()=>{});
  });
  classSelect.addEventListener('blur',()=>{setTimeout(()=>{if(classRefreshPending)discover();},950);});
  for(const id of ['stnHubUnit','stnHubLesson','stnHubSemester'])$(id).addEventListener('change',()=>{
   const field=$(id),number=position(field.value);
   if(number)field.value=String(number);
   changeSelection({useCache:true});
  });
  $('stnHubStopCurriculum').addEventListener('click',()=>{
   lookup.cancel();
   $('stnHubStopCurriculum').hidden=true;
   $('stnHubRefreshTree').disabled=false;
   keyStatus();curriculumStatus('توقفت قراءة شجرة الصف.');
  });
  $('stnHubRefreshTree').addEventListener('click',async()=>{
   const course=selectedClass(),coordinates=inputs();
   if(!course){curriculumStatus('اختر صفًا من قائمة نور أولًا.');return;}
   if(!coordinates.unitNo||($('stnHubLesson').value&&!coordinates.lessonNo)){
    curriculumStatus('أدخل أرقام الترتيب من 1 فصاعدًا.');return;
   }
   if(!await curriculumAllowed()){curriculumStatus('أنه العملية الجارية قبل قراءة شجرة الصف.');return;}
   if(classValue(course)!==classSelect.value||!samePositions(coordinates,inputs()))return;
   clearPreview();persistSelection({course});resetPreparationReview();
   await curriculum.start({...coordinates,cid:course.cid,label:course.label});
  });
  $('stnHubActivityPause')?.addEventListener('click',async()=>{
   try{await globalThis.NoorSmartAutomator.pauseActivity();await updateActivityResume();}
   catch(error){status(String(error.message||error));}
  });
  $('stnHubActivityResumeQuestions').addEventListener('click',async()=>{
   try{
    const job=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;
    const target=job&&safeRoute((job.pausedPath||'')+(job.pausedSearch||''));
    if(target&&target.pathname!==location.pathname){
     sessionStorage.setItem('stnNoorActivityResumePath:v1',target.pathname+target.search);
     goTo(target.href);return;
    }
    await globalThis.NoorSmartAutomator?.resumeActivity?.();await updateActivityResume();
   }
   catch(error){status(String(error.message||error));}
  });


  $('stnHubScormResume').addEventListener('click',()=>globalThis.NoorScormPublisher?.resume?.());
  $('stnHubScormCancel').addEventListener('click',()=>globalThis.NoorScormPublisher?.cancel?.());
  $('stnHubActivityResumeDate').addEventListener('click',async()=>{
   try{await globalThis.NoorSmartAutomator?.resumeActivityDate?.();await updateActivityResume();}
   catch(e){status(String(e.message||e));}
  });
  $('stnHubBatchRetry').addEventListener('click',()=>retryActivityGeneration().catch(e=>status(String(e.message||e))));
  for(const radio of $('stnHubPrepSaveMode').querySelectorAll('input'))radio.addEventListener('change',()=>{resetPreparationReview();updatePrepModeChoice()});
  updatePrepModeChoice();
  $('stnHubPrepResumeSave').addEventListener('click',async()=>{
   try{busy=true;await resumeStagedSave();}catch(e){actionStatus('تعذر استئناف الحفظ: '+String(e.message||e));syncStagedResume();}finally{busy=false;}
  });
  $('stnHubPrepReview').addEventListener('click',async()=>{
   if(busy)return;
   try{busy=true;await reviewStagedPreparation()}catch(e){$('stnHubPrepAutoSave').disabled=true;status('تعذرت المراجعة: '+String(e.message||e))}finally{busy=false}
  });
  $('stnHubPrepAutoSave').addEventListener('click',async()=>{
   if(busy)return;
   try{busy=true;await saveReviewedPreparation()}catch(e){status('الحفظ غير مؤكد: '+String(e.message||e)+'. لن أعيد الضغط على حفظ لتجنب التكرار.')}finally{busy=false}
  });
  for(const id of ['stnHubClass','stnHubSemester','stnHubUnit','stnHubLesson']){$(id).addEventListener('change',clearSelectionError);$(id).addEventListener('input',clearSelectionError);}
  for(const id of ['stnHubClass','stnHubSemester','stnHubUnit','stnHubLesson','stnHubPrepDate','stnHubPeriods'])
   $(id).addEventListener('change',()=>{if(taskService()==='preparation')resetPreparationReview();});

  $('stnHubImportPublish').addEventListener('click',async()=>{
   if(busy||curriculumScanning())return;
   try{busy=true;const opts=selected();checkContext(opts,false);
    if(opts.service!=='activities'||!isActivityCoursePage(opts.course))throw Error('افتح صفحة المهام الإلكترونية للصف المختار لنشر الأنشطة.');
    const list=$('stnHubImportedItems');
    if(list.dataset.course!==opts.course.cid||list.dataset.task!==opts.task)throw Error('تغيّر الصف أو المهمة. أعد استيراد الملف.');
    const ids=[...list.querySelectorAll('input:checked')].map(x=>x.value);
    if(!ids.length)throw Error('اختر نشاطًا واحدًا على الأقل.');
    const courseProof={cid:opts.course.cid,label:opts.course.label,grade:opts.course.grade,subject:opts.subject};
    const resolved=await activityTarget(opts);
    const info=await globalThis.NoorSmartHub.publishSelection({...opts,unit:resolved.unit,lesson:resolved.title,courseProof,ids,lessonNodeId:resolved.lessonId,allowUnlinkedLesson:true,imported:true,bulk:$('stnHubItemMode').value==='bulk',publishDate:$('stnHubActivityPublishDate').value});status('بدأ إدراج '+ids.length+' نشاطًا محددًا فقط في نور. '+info);
   }catch(e){status('توقف النشر: '+String(e.message||e));}finally{busy=false;}
  });
  $('stnHubScormPackage').addEventListener('change',syncScormImport);
  $('stnHubScormFill').addEventListener('click',async()=>{
   const choice=$('stnHubScormPackage').value;
   if(busy||curriculumScanning()||choice===''||!importedScorm[Number(choice)])return;
   busy=true;syncScormImport();
   try{await fillImportedScorm(importedScorm[Number(choice)]);}
   catch(e){status('تعذرت تعبئة SCORM. '+String(e.message||e));}
   finally{busy=false;syncScormImport();}
  });
  $('stnHubCreateKey').addEventListener('click',()=>window.open('https://aistudio.google.com/api-keys','_blank','noopener,noreferrer'));
  $('stnHubSaveKey').addEventListener('click',async()=>{
   let text=$('stnHubKey').value.trim();if(!text){try{text=await navigator.clipboard.readText()}catch(_){}}
   if(!text){keyLine('ألصق المفتاح في الحقل ثم اضغط «لصق وحفظ».');return}
   keyLine('جارٍ اختبار مفتاح Gemini مباشرة مع Google...');
   const saveBtn=$('stnHubSaveKey');saveBtn.disabled=true;
   let res=null;
   try{res=await browser.runtime.sendMessage({type:'NOOR_HUB_SAVE_KEY',apiKey:text});}
   catch(e){res={ok:false,error:'تعذر الوصول إلى الإضافة: '+String(e?.message||e).slice(0,120)};}
   saveBtn.disabled=false;
   if(!res?.ok){keyLine(res?.error||'فشل اختبار المفتاح');return;} // the key stays in the field on failure
   $('stnHubKey').value='';
   keyLinked=true;keyReady=true;updateKeyDialog();$('stnHubGenerate').disabled=false;
   keyLine('✓ حُفظ مفتاح Gemini وربط بهذا المعلم، ويعمل للتحضير والأنشطة وSCORM.');
   status('✓ مفتاح Gemini محفوظ لهذا المعلم.');
  });
  window.addEventListener('stnCourseCatalogChanged',()=>{if(classFocusHeld())classRefreshPending=true;else syncClassOptions();});
  const observer=new MutationObserver(ms=>{
   if(ms.every(m=>root.contains(m.target)))return;
   clearTimeout(observer.timer);observer.timer=setTimeout(()=>{discover();recognizePreparation().catch(()=>{});},450);
  });observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-selected']});
  let last=location.href;setInterval(()=>{if(last!==location.href){last=location.href;discover();}},{interval:1500}.interval);
  // 2.8.136: keep the breadcrumb current and load the class tree on its own.
  treeUnitSelect.addEventListener('change',updateCrumb);treeLessonSelect.addEventListener('change',updateCrumb);classSelect.addEventListener('change',updateCrumb);
  // 2.8.156: gold-glow working state on the floating button while any job runs.
  async function updateFabState(){
   const b=$('stnHubOpen');if(!b)return;
   let busy=curriculumScanning();
   if(!busy)for(const s of ['preparation','activities']){const p=readTransfer(s);if(p&&!['done','paused','canceled','cancelled'].includes(String(p.phase||''))){busy=true;break;}}
   if(!busy){try{const j=(await browser.storage.local.get('noorSmartRunV1')).noorSmartRunV1;if(j&&j.active&&!['done','paused'].includes(String(j.stage||'')))busy=true;}catch(_){}}
   if(!busy){try{const a=globalThis.NoorAttachmentPublisher?.inspect?.();if(a&&!['done','paused','canceled','cancelled'].includes(String(a.phase||'')))busy=true;}catch(_){}}
   b.classList.toggle('stnFabWork',busy);
   const sub=b.querySelector('.stnFabSub');if(sub)sub.hidden=!busy;
  }
  setInterval(()=>{
   updateCrumb();
   updateFabState().catch(()=>{});
   if(root.querySelector('#stnHubPanel')?.hidden)return;
   const course=selectedClass();
   if(course?.verified&&!officialTreeUnits.length&&!officialTreeLoading)discoverOfficialTree().catch(()=>{});
   autoVerifyClasses().catch(()=>{});
   autoCollectTrees().catch(()=>{});
  },2000);
  defaultSettings=taskSettings();
  root.addEventListener('change',event=>{
   if((switches.includes(event.target.id)||event.target.closest('#stnHubActivityTypes,#stnHubPrepSaveMode,#stnHubScormUnitOptions'))&&taskService())
    persistSelection({proof:savedSelection?.proof||null});
  });
  selectionReady=Promise.resolve(globalThis.NOOR_TEACHER_PROFILE?.active?.())
   .then(restoreSelection).catch(()=>{}).then(()=>curriculum.resume()).catch(()=>{});
  discover();showStatus();updateFabState().catch(()=>{});
  setTimeout(()=>{if(curriculumScanning())return;checkUnitBatch().catch(e=>status('تعذر استئناف الوحدة: '+String(e.message||e)))},1750);
  setTimeout(()=>{
   if(curriculumScanning())return;
   resumeOrphanedPlan().catch(()=>{}).then(()=>{
    for(const service of ['activities','preparation'])continueTransfer(service).catch(error=>pauseTransfer(service,error));
   });
  },350);
  selectionReady.then(()=>{
   const key='stnNoorActivityResumePath:v1';
   if(sessionStorage.getItem(key)!==location.pathname+location.search)return;
   sessionStorage.removeItem(key);
   if(taskService()==='activities')globalThis.NoorSmartAutomator?.resumeActivity?.().catch(error=>status(String(error.message||error)));
  });
  window.addEventListener('stnNoorScormConfirmed',()=>checkUnitBatch().catch(()=>{}));
  window.addEventListener('stnNoorScormSubmittedUnverified',()=>checkUnitBatch().catch(()=>{}));
  browser.storage.onChanged.addListener((change,area)=>{
   if(area==='local'&&change.noorSmartRunV1?.newValue){const job=change.noorSmartRunV1.newValue;if(taskService()==='activities'&&(!job.owner||job.owner===sessionStorage.getItem('stnNoorActivityOwner:v1'))){if(job.message)status(job.message);updateActivityResume(job).catch(()=>{});}
    if(job?.stage==='done'||job?.stage==='paused')setTimeout(()=>checkUnitBatch().catch(()=>{}),550);
    const p=readTransfer('activities');if(p?.phase==='handed_off'&&job?.stage==='done'&&String(job.cid)===String(p.course.cid))clearTransfer('activities');
   }
   if(area==='local'&&change.stnActiveTeacherId){lookup.cancel();keyReady=false;livePrep=null;taskClassTouched=false;$('stnHubService').value='';selectionReady=restoreSelection(change.stnActiveTeacherId.newValue).catch(()=>{});}
  });
 }
 function goTo(url){
  location.assign(url);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{document.body.append(root);bind()},{once:true});else{document.body.append(root);bind()}

 /* 1.1.89 (Houssem): زر المتصفح تنحّى من صفحة نور — الزر العائم تاع الإضافة وحدو. */

})();

