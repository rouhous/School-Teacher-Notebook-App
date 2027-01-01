/* بوابة المعلم — المرحلة الأولى.
 * الصفحة عامة: تعرض الخدمات لأي معلم. البيانات والأزرار لا تعمل إلا مع إضافة دفتر نور
 * ومع اعتماد المعلم. لا تُقرأ بيانات فصل من دون الإضافة، ولا يُعبّأ شيء في نور بعد. */
(function () {
  'use strict';
  const PAGE_TAG = 'noor-portal-teacher';
  const $ = id => document.getElementById(id);
  const SERVICES = [
    { key: 'prep', name: 'التحضير', desc: 'تحضير الدروس من كتاب المادة، وتعبئته في نور وحفظه.',
      svg: '<svg viewBox="0 0 24 24"><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 8h7M8 12h7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' },
    { key: 'act', name: 'الأنشطة', desc: 'أنشطة مجموعة أو نشاط منفرد مع الأسئلة والنقاط.',
      svg: '<svg viewBox="0 0 24 24"><path d="M10 4h4v2.5a2 2 0 1 0 4 0V4h2v6h-2.5a2 2 0 1 0 0 4H20v6h-6v-2.5a2 2 0 1 0-4 0V20H4v-6h2.5a2 2 0 1 0 0-4H4V4h6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>' },
    { key: 'scorm', name: 'الدرس التفاعلي', desc: 'درس تفاعلي SCORM يُبنى ويُنشر على فصلك.',
      svg: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10v4M6 12h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="16" cy="11" r="1.2" fill="currentColor"/><circle cx="18" cy="13.5" r="1.2" fill="currentColor"/></svg>' },
    { key: 'exam', name: 'الاختبارات', desc: 'اختبار لدرس أو عدة دروس، بنماذج الأسئلة والدرجات.',
      svg: '<svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 7l4 4" stroke="currentColor" stroke-width="1.6"/></svg>' },
    { key: 'attach', name: 'المرفقات', desc: 'ملفات PowerPoint وPDF وHTML تُرفع إلى درسك.',
      svg: '<svg viewBox="0 0 24 24"><path d="M9 12l5-5a3 3 0 0 1 4 4l-7 7a5 5 0 0 1-7-7l6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' },
    { key: 'settings', name: 'الإعدادات', desc: 'المفتاح واللغة والمدرسة ونظام الحصص.',
      svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' }
  ];
  const state = { ext: false, version: '', protocol: 0, sent: false, token: '', expiresAt: 0, kinds: [], data: null, license: null, open: Object.create(null), pick: null, bank: null, suggest: null, task: 'preparation', tab: 'work', openUnit: Object.create(null) };
  // فهرس البنك: عدد الحصص لكل درس حسب نظام المدرسة (النشرة) أو دليل المعلم.
  const GRADES = { 'الأول': 1, 'الثاني': 2, 'الثالث': 3, 'الرابع': 4, 'الخامس': 5, 'السادس': 6, 'السابع': 7, 'الثامن': 8, 'التاسع': 9, 'العاشر': 10, 'الحادي عشر': 11, 'الثاني عشر': 12, 'ثاني عشر': 12, 'حادي عشر': 11 };
  const SUBJECTS = [
    [/english|الإنجليزية|الانجليزية/i, 'English'], [/رياضيات/i, 'Math'], [/علوم بيئية|العلوم\b/i, 'Science'],
    [/فيزياء/i, 'Physics'], [/كيمياء/i, 'Chemistry'], [/أحياء|احياء/i, 'Biology'],
    [/اجتماعيات|الدراسات الاجتماعية/i, 'SocialStudies'], [/إسلامية|اسلامية/i, 'Islamic'],
    [/حياة|المهارات الحياتية/i, 'LifeSkills'], [/العربية\b|لغة عربية/i, 'Arabic']
  ];
  const norm = t => String(t == null ? '' : t).replace(/[\u064b-\u065f\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').trim().toLowerCase();
  function classInfo(label) {
    const text = String(label || '');
    let grade = 0;
    for (const key of Object.keys(GRADES).sort((x, y) => y.length - x.length)) if (text.indexOf(key) >= 0) { grade = GRADES[key]; break; }
    let subject = '';
    for (const [re, key] of SUBJECTS) if (re.test(text)) { subject = key; break; }
    return { grade, subject };
  }
  function termIndex(cid, termId) {
    const tree = state.data && state.data.trees ? state.data.trees[cid] : null;
    if (!tree || !Array.isArray(tree.units)) return 1;
    const order = [];
    tree.units.forEach(u => { const k = String(u.termId || ''); if (order.indexOf(k) < 0) order.push(k); });
    const i = order.indexOf(String(termId));
    return i < 0 ? 1 : i + 1;
  }
  const bankKey = 'ptBank:v1';
  async function bank() {
    if (state.bank) return state.bank;
    try {
      const cached = JSON.parse(localStorage.getItem(bankKey) || 'null');
      if (cached && cached.at && Date.now() - cached.at < 86400000 && cached.data) { state.bank = cached.data; return state.bank; }
    } catch (_) { }
    try {
      const r = await fetch('https://notebook.rouhous.com/bank/manifest.json', { cache: 'no-cache' });
      if (!r.ok) return null;
      const data = await r.json();
      state.bank = data;
      try { localStorage.setItem(bankKey, JSON.stringify({ at: Date.now(), data })); } catch (_) { }
      return data;
    } catch (_) { return null; }
  }
  function shift() { return localStorage.getItem('ptShift') === '2' ? '2' : '1'; }
  function editKey(cid, lessonId) { return 'ptPeriods:' + (state.data && state.data.teacher ? state.data.teacher : '') + ':' + cid + ':' + lessonId; }
  async function suggestPeriods(pick) {
    const info = classInfo((state.data && state.data.classes || []).find(c => String(c.cid) === String(pick.cid))?.label || '');
    const semester = String(termIndex(pick.cid, pick.termId));
    const data = await bank();
    if (!data || !Array.isArray(data.lessons) || !info.grade || !info.subject) return { periods: null, src: '' };
    const rows = data.lessons.filter(x => String(x.grade) === String(info.grade) && x.subject === info.subject && String(x.semester) === semester);
    if (!rows.length) return { periods: null, src: '' };
    const unit = rows.filter(x => norm(x.unit) === norm(pick.unitTitle));
    const pool = unit.length ? unit : rows;
    const index = Number(pick.lessonNo) || 0;
    let row = pool.find(x => Number(x.lesson_no) === index);
    if (!row) row = pool.find(x => norm(x.title) === norm(pick.title)) || null;
    if (!row) return { periods: null, src: '' };
    const byShift = row.periods_by_shift || null;
    const periods = byShift ? Number(byShift[shift() === '2' ? 'two' : 'one']) : Number(row.periods);
    return { periods: Number.isInteger(periods) && periods > 0 ? periods : null, src: String(row.periods_src || ''), title: row.title || '' };
  }

  const waiting = new Map();
  let seq = 0;

  function toExtension(request, timeoutMs) {
    return new Promise(resolve => {
      const id = 'q' + (++seq);
      const timer = setTimeout(() => { waiting.delete(id); resolve({ ok: false, error: 'timeout' }); }, timeoutMs || 20000);
      waiting.set(id, reply => { clearTimeout(timer); waiting.delete(id); resolve(reply); });
      try { window.postMessage({ source: PAGE_TAG, type: 'PT_ASK', id, request, token: state.token }, location.origin); }
      catch (_) { clearTimeout(timer); waiting.delete(id); resolve({ ok: false, error: 'post_failed' }); }
    });
  }
  const esc = text => String(text == null ? '' : text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function unpack(result) {
    if (!result) return { ok: false, error: 'empty' };
    if (result.ok === true && result.reply && typeof result.reply === 'object') return result.reply;
    return result;
  }
  function setBar(kind, text, who) {
    $('bar').className = 'bar' + (kind ? ' ' + kind : '');
    $('state').textContent = text;
    $('who').textContent = who || '';
  }
  function notice(html) { $('notice').innerHTML = html ? '<div class="hint warn">' + html + '</div>' : ''; }

  function licenseOk() { return Boolean(state.license && state.license.ok); }
  function licenseText() {
    const reason = state.license && state.license.reason;
    if (licenseOk()) return 'اعتمادك فعّال';
    if (!reason) return 'لم يصل رد الاعتماد من الإضافة';
    if (reason === 'OPEN_NOOR_LOGGED_IN_TO_VERIFY' || reason === 'OPEN_NOTEBOOK_TO_VERIFY') return 'سجّل الدخول في نور وافتح دفتر المعلم مرة للتحقق من اعتمادك';
    if (reason === 'NOOR_NOT_REGISTERED') return 'حساب نور هذا غير مسجّل في دفتر نور. سجّل مرة واحدة من دفتر المعلم';
    if (reason === 'NOOR_BIND_PENDING') return 'تعذّر الوصول لخدمة التحقق الآن. أعد المحاولة بعد قليل';
    if (reason === 'RATE_LIMITED') return 'طلبات كثيرة على التحقق. انتظر قليلًا ثم أعد المحاولة';
    if (reason === 'NOOR_ACCOUNT_NOT_REGISTERED') return 'حساب نور المفتوح غير مرتبط باعتمادك';
    return 'اعتمادك غير مفعّل: ' + reason;
  }

  const SVC_TASKS = { prep: 'preparation', act: 'activities', scorm: 'scorm', exam: 'exam', attach: 'attachments' };
  function actionState(key) {
    if (!state.ext) return { disabled: true, label: 'يتطلب الإضافة', why: 'install' };
    if (!licenseOk()) return { disabled: true, label: 'اعتمادك موقوف', why: 'license' };
    if (key === 'settings') return { disabled: false, label: 'افتح الإعدادات', why: 'settings' };
    if (!state.pick) return { disabled: false, label: 'اختر درسًا', why: 'pick' };
    return { disabled: false, label: taskName(SVC_TASKS[key] || 'preparation'), why: 'send' };
  }
  function renderServices() {
    $('services').innerHTML = SERVICES.map(item => {
      const action = actionState(item.key);
      return '<div class="svc"><span class="ico">' + item.svg + '</span>' +
        '<span class="txt"><span class="nm">' + item.name + '</span><span class="ds">' + item.desc + '</span></span>' +
        '<button class="btn" type="button"' + (action.disabled ? ' disabled' : '') + ' data-svc="' + item.key + '">' + esc(action.label) + '</button></div>';
    }).join('');
  }
  function serviceClick(key) {
    const action = actionState(key);
    if (action.disabled) {
      notice(action.why === 'install'
        ? 'أزرار البطاقات تعمل بعد تثبيت <b>إضافة دفتر نور</b> وفتح صفحة نور مرة واحدة.'
        : licenseText());
      return;
    }
    if (action.why === 'settings') {
      toExtension({ kind: 'openPanel' }, 8000).then(reply => {
        const inner = unpack(reply);
        if (!inner || inner.ok !== true) notice('لم تُفتح الإعدادات. اضغط مطوّلًا على أيقونة دفتر نور في صفحة نور.');
      });
      return;
    }
    if (action.why === 'pick') {
      notice('اختر درسًا من <b>فصولك ودروسك</b> أولًا، ثم اضغط البطاقة مرة أخرى.');
      const mine = $('mine');
      if (mine && mine.scrollIntoView) mine.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    state.task = SVC_TASKS[key] || 'preparation';
    state.sent = false;
    renderWork();
    renderTable();
    const work = $('work');
    if (work && work.scrollIntoView) work.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function renderGate() {
    if (!state.ext) {
      $('gate').innerHTML = '<div class="hint warn"><b>الإضافة غير مثبتة في هذا المتصفح.</b> البوابة تعرض الخدمات لأي معلم، لكن أنشئ وأرسل إلى نور يعملان من داخل إضافة <b>دفتر نور</b>. ' +
        'ثبّت الإضافة ثم افتح صفحة نور واضغط أيقونتها.</div>';
      return;
    }
    if (!licenseOk()) {
      $('gate').innerHTML = '<div class="hint warn"><b>الإضافة مثبتة، والاعتماد غير مفعّل.</b> ' + esc(licenseText()) + '</div>';
      return;
    }
    $('gate').innerHTML = '';
  }

  function renderTree(classItem) {
    const tree = state.data && state.data.trees ? state.data.trees[classItem.cid] : null;
    if (!tree || !Array.isArray(tree.units) || !tree.units.length) {
      return '<div class="empty">لم تُقرأ دروس هذا الصف بعد.<br>افتح صفحة نور مرة واحدة لتُقرأ الأشجار، أو اضغط «قراءة الدروس».' +
        '<br><button class="btn" type="button" data-collect="' + esc(classItem.cid) + '">قراءة الدروس</button></div>';
    }
    const order = [];
    const byTerm = new Map();
    tree.units.forEach(unit => {
      const key = String(unit.termId || unit.term || '');
      if (!byTerm.has(key)) { byTerm.set(key, { title: unit.term || '', units: [] }); order.push(key); }
      byTerm.get(key).units.push(unit);
    });
    return order.map(key => {
      const term = byTerm.get(key);
      const units = term.units.map(unit => {
        const openUnit = state.openUnit[classItem.cid] || '';
        const uKey = String(unit.termId || '') + '|' + String(unit.unitId || '');
        const open = openUnit === uKey;
        const lessons = open ? (unit.lessons || []).map((lesson, index) => {
          const picked = state.pick && String(state.pick.lessonId) === String(lesson.id) && String(state.pick.cid) === String(classItem.cid);
          return '<button class="lesson' + (picked ? ' pick' : '') + '" type="button" data-pick="' + esc([classItem.cid, unit.termId, unit.unitId, lesson.id].join('|')) + '" data-title="' + esc(lesson.title) + '" data-unit="' + esc(unit.unit || '') + '" data-no="' + (index + 1) + '">' +
            '<span class="n">' + (index + 1) + '</span><span>' + esc(lesson.title) + '</span></button>';
        }).join('') : '';
        const count = (unit.lessons || []).length;
        return '<div class="unit">' +
          '<button class="unithead' + (open ? ' open' : '') + '" type="button" data-unitopen="' + esc(classItem.cid) + '" data-term="' + esc(unit.termId || '') + '" data-unitid="' + esc(unit.unitId || '') + '">' +
          '<h5>' + esc(unit.unit || '') + '</h5><span class="ucount">' + count + ' درسًا</span><span class="caret">' + (open ? '▲' : '▼') + '</span></button>' +
          (open ? '<div class="lessons">' + lessons + '</div>' : '') + '</div>';
      }).join('');
      return '<div class="term"><h4>' + esc(term.title || 'الفصل') + '</h4>' + units + '</div>';
    }).join('');
  }

  function renderClasses() {
    const box = $('mine');
    if (!state.ext) {
      box.innerHTML = '<div class="locked">🔒 بيانات الفصول والدروس لا تظهر بدون إضافة دفتر نور.<br>الصفحة لا تفتح نور ولا تسجّل الدخول بدلًا عنك.</div>';
      return;
    }
    const data = state.data;
    if (!data || !Array.isArray(data.classes) || !data.classes.length) {
      box.innerHTML = '<div class="locked">لم تُقرأ فصولك بعد. افتح <b>صفحة نور</b> في تبويب آخر ثم اضغط ⟳ أعلى الصفحة.</div>';
      return;
    }
    box.innerHTML = '<div class="grid">' + data.classes.map(item => {
      const tree = data.trees ? data.trees[item.cid] : null;
      const units = tree && Array.isArray(tree.units) ? tree.units.length : 0;
      const lessons = tree && Array.isArray(tree.units) ? tree.units.reduce((sum, unit) => sum + (unit.lessons || []).length, 0) : 0;
      const open = Boolean(state.open[item.cid]);
      const meta = units ? (units + ' وحدة، ' + lessons + ' درسًا') : 'الدروس غير مقروءة';
      return '<div class="card' + (open ? ' open' : '') + '">' +
        '<button class="head" type="button" data-toggle="' + esc(item.cid) + '">' +
        '<span><span class="name">' + esc(item.label) + '</span><span class="meta">' + esc(meta) + '</span></span>' +
        '<span class="caret">' + (open ? '▲' : '▼') + '</span></button>' +
        (open ? '<div class="tree">' + renderTree(item) + '</div>' : '') +
        '</div>';
    }).join('') + '</div>';
  }

  async function applyPeriods() {
    if (!state.pick) return;
    const key = editKey(state.pick.cid, state.pick.lessonId);
    const saved = localStorage.getItem(key);
    if (saved) { $('wkPeriods').value = saved; state.suggest = { periods: Number(saved), src: 'manual' }; renderWork(); return; }
    const found = await suggestPeriods(state.pick);
    state.suggest = found;
    if (state.pick && found.periods) $('wkPeriods').value = String(found.periods);
    renderWork();
  }
  function savePeriods(value) {
    if (!state.pick) return;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 12) return;
    try { localStorage.setItem(editKey(state.pick.cid, state.pick.lessonId), String(n)); } catch (_) { }
  }
  function sourceLabel() {
    const s = state.suggest;
    if (!s) return '';
    if (s.src === 'manual') return 'العدد من تعديلك السابق.';
    if (s.src === 'bulletin') return 'العدد من نشرة توزيع المنهج (عمود ' + (shift() === '2' ? 'مدارس الفترتين' : 'مدارس الفترة الواحدة') + ').';
    if (s.src === 'guide') return 'العدد من دليل المعلم (لا توجد حصة في النشرة لهذا الدرس).';
    return '';
  }
  const TASK_LABEL = { preparation: 'توليد التحضير', activities: 'توليد النشاط', scorm: 'إنشاء الدرس التفاعلي', exam: 'توليد الاختبار', attachments: 'توليد المرفقات' };
  function syncTaskFields() {
    const t = state.task;
    $('wkPeriodsWrap').hidden = t !== 'preparation';
    $('wkSaveWrap').hidden = t !== 'preparation';
    $('wkCountWrap').hidden = !(t === 'activities' || t === 'exam' || t === 'scorm');
    $('wkDateWrap').hidden = t === 'exam' || t === 'attachments';
    $('wkGo').textContent = TASK_LABEL[t] || 'ابدأ';
    [...document.querySelectorAll('#wkTasks .chip')].forEach(chip => chip.classList.toggle('on', chip.getAttribute('data-task') === t));
  }
  function renderWork() {
    const bar = $('work');
    if (!state.pick) { bar.hidden = true; return; }
    bar.hidden = false;
    syncTaskFields();
    const item = state.data && Array.isArray(state.data.classes) ? state.data.classes.find(c => String(c.cid) === String(state.pick.cid)) : null;
    $('wkTitle').textContent = (item ? item.label + ' — ' : '') + (state.pick.unitTitle ? state.pick.unitTitle + ' — ' : '') + (state.pick.title || '');
    const go = $('wkGo');
    const caps = (state.data && state.data.capabilities) || {};
    const ready = state.ext && licenseOk() && caps.prepare === true;
    go.disabled = !ready;
    if (!state.ext) $('wkNote').textContent = 'ثبّت إضافة دفتر نور لتوليد التحضير وتعبئته في نور.';
    else if (!licenseOk()) $('wkNote').textContent = licenseText();
    else if (caps.prepare !== true) $('wkNote').textContent = 'الإضافة المثبتة قديمة ولا تعرف التحضير من البوابة. حدّثها.';
    else if (state.task === 'preparation') $('wkNote').textContent = (state.suggest && state.suggest.periods ? sourceLabel() + ' ' : 'عدد الحصص غير معروف لهذه المادة، عدّله يدويًا. ') + 'ثم يُولّد التحضير ويُعبّأ في نور لهذا الدرس فقط.';
    else $('wkNote').textContent = 'يُنفَّذ في نور على هذا الدرس فقط، بنفس خيارات الإضافة.';
  }

  async function generate() {
    if (!state.pick) return;
    const plan = {
      cid: state.pick.cid,
      termId: state.pick.termId,
      unitId: state.pick.unitId,
      lessonId: state.pick.lessonId,
      periods: Number($('wkPeriods').value) || 2,
      count: Number($('wkCount').value) || 10,
      date: $('wkDate').value || '',
      saveMode: $('wkSave').value || 'review',
      shift: $('wkShift').value || '1'
    };
    $('wkGo').disabled = true;
    $('wkNote').textContent = 'أُرسل الطلب إلى الإضافة…';
    const request = state.task === 'preparation' ? { kind: 'prepare', plan } : { kind: 'run', task: state.task, plan };
    const reply = unpack(await toExtension(request, 180000));
    const result = reply && (reply.run || reply.prepare) ? (reply.run || reply.prepare) : null;
    if (result && result.ok) {
      state.sent = true;
      $('wkNote').textContent = result.started === 'navigating' ? 'الإضافة تفتح الصفحة المطلوبة في نور وستكمل هناك.' : 'بدأ التنفيذ في نور. تابع الحالة على أيقونة دفتر نور.';
    } else {
      const reason = result && result.error ? result.error : (reply && reply.error) || '';
      if (!result && !reason) $('wkNote').textContent = 'الإضافة المثبتة لا تعرف هذه المهمة بعد. حدّث الإضافة.';
      else $('wkNote').textContent = 'تعذّر البدء: ' + (reason || 'سبب غير معروف');
      $('wkGo').disabled = false;
    }
  }

  function render() { renderGate(); renderServices(); renderClasses(); renderWork(); renderTabs(); renderResume(); renderTable(); renderSettings(); }

  const TABS = [{ key: 'work', label: 'جاهز لنور' }, { key: 'notebook', label: 'دفتر نور' }, { key: 'settings', label: 'الإعدادات والترخيص' }];
  function showTab(key) {
    const wanted = TABS.some(item => item.key === key) ? key : 'work';
    state.tab = wanted;
    try { localStorage.setItem('ptTab', wanted); } catch (_) { }
    try { document.body.setAttribute('data-tab', wanted); } catch (_) { }
    TABS.forEach(item => {
      const page = document.getElementById('page-' + item.key);
      if (page) page.hidden = item.key !== wanted;
    });
    renderTabs();
    if (wanted === 'notebook') renderTable();
    if (wanted === 'settings') renderSettings();
  }
  function renderTabs() {
    const host = $('tabs');
    if (!host) return;
    host.innerHTML = TABS.map(item =>
      '<button type="button" data-tab="' + item.key + '" class="' + (state.tab === item.key ? 'on' : '') + '">' + esc(item.label) + '</button>').join('');
  }
  const RESUME_KEY = 'ptLast';
  function saveResume() {
    if (!state.pick) return;
    const item = state.data && Array.isArray(state.data.classes) ? state.data.classes.find(c => String(c.cid) === String(state.pick.cid)) : null;
    try {
      localStorage.setItem(RESUME_KEY, JSON.stringify({
        cid: state.pick.cid, termId: state.pick.termId, unitId: state.pick.unitId, lessonId: state.pick.lessonId,
        title: state.pick.title, unitTitle: state.pick.unitTitle, lessonNo: state.pick.lessonNo,
        label: item ? item.label : '', at: Date.now()
      }));
    } catch (_) { }
    renderResume();
  }
  function renderResume() {
    const host = $('resumeHost');
    if (!host) return;
    let last = null;
    try { last = JSON.parse(localStorage.getItem(RESUME_KEY) || 'null'); } catch (_) { }
    if (!last || !last.lessonId) { host.innerHTML = ''; return; }
    const line = [last.label, last.unitTitle, last.title].filter(Boolean).join(' · ');
    host.innerHTML = '<div class="resume"><span><span class="t">تابع من حيث توقفت</span><span class="l">' + esc(line) + '</span></span>' +
      '<button type="button" id="rsGo">افتح الدرس</button></div>';
    const go = $('rsGo');
    if (go) go.addEventListener('click', () => {
      state.pick = { cid: last.cid, termId: last.termId, unitId: last.unitId, lessonId: last.lessonId, title: last.title || '', unitTitle: last.unitTitle || '', lessonNo: last.lessonNo || 0 };
      state.suggest = null;
      state.sent = false;
      showTab('work');
      loadDraft();
      render();
      applyPeriods();
      const work = $('work');
      if (work && work.scrollIntoView) work.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
  function renderSettings() {
    const lic = $('setLic');
    if (lic) lic.innerHTML = licenseOk() ? '<b>اعتمادك فعّال</b> ويمكنك التوليد والإرسال إلى نور.' : licenseText();
    const ver = $('setVer');
    if (ver) ver.textContent = state.version ? 'إصدار الإضافة: ' + state.version : 'الإضافة غير مثبتة في هذا المتصفح.';
    const sel = $('setShift');
    if (sel) sel.value = shift();
  }

  const TASK_NAMES = { preparation: 'التحضير', activities: 'النشاط', scorm: 'الدرس التفاعلي', exam: 'الاختبارات', attachments: 'المرفقات' };
  function taskName(key) { return TASK_NAMES[key] || TASK_NAMES.preparation; }

  function draftKey() { return state.pick ? 'ptDraft:' + state.pick.cid + ':' + state.pick.lessonId : 'ptDraft:free'; }
  function renderPreview() {
    const box = $('edPreview');
    if (!box) return;
    const text = String($('edText').value || '').trim();
    box.innerHTML = text ? esc(text) : '<span class="ph">المعاينة تظهر هنا.</span>';
  }
  function loadDraft() {
    try { $('edText').value = localStorage.getItem(draftKey()) || ''; } catch (_) { }
    renderPreview();
  }

  function renderTable() {
    const host = $('noorTable');
    if (!host) return;
    const pick = state.pick;
    const tree = pick && state.data && state.data.trees ? state.data.trees[pick.cid] : null;
    const units = tree && Array.isArray(tree.units) ? tree.units : [];
    const rows = [];
    units.forEach(unit => (unit.lessons || []).forEach(lesson => rows.push({ unit: unit.unit || '', term: unit.term || '', lesson: lesson.title || '', id: lesson.id })));
    if (!rows.length) {
      host.innerHTML = '<div class="hint">لا توجد دروس مقروءة بعد. افتح صفحة نور واضغط ↻ لتُقرأ فصولك ودروسك.</div>';
      return;
    }
    const periods = state.suggest && state.suggest.periods ? String(state.suggest.periods) : '';
    host.innerHTML = '<table class="tbl"><thead><tr><th>الوحدة</th><th>الدرس</th><th>الحصص</th><th>الحضور</th><th>الدرجات</th><th>الحالة</th></tr></thead><tbody>' +
      rows.slice(0, 300).map(row => {
        const picked = String(row.id) === String(pick && pick.lessonId);
        return '<tr><td>' + esc(row.unit) + '</td><td>' + esc(row.lesson) + '</td>' +
          '<td class="num">' + (picked && periods ? esc(periods) : '—') + '</td>' +
          '<td>—</td><td>—</td>' +
          '<td>' + (picked ? '<b style="color:#075b49">المحدد الآن</b>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  async function load() {
    if (!state.ext) { render(); return; }
    setBar('', 'جارٍ قراءة فصولك من نور…');
    const reply = unpack(await toExtension({ kind: 'snapshot' }, 30000));
    state.license = reply && reply.license ? reply.license : state.license;
    if (!reply || reply.ok !== true) {
      state.data = null;
      render();
      if (reply && reply.error === 'noor_closed') {
        setBar('off', 'صفحة نور غير مفتوحة');
        notice('افتح <b>صفحة نور</b> في تبويب آخر، ثم اضغط أيقونة <b>دفتر نور</b> مرة واحدة. البوابة تقرأ فصولك ودروسك من هناك، ولا تسجّل الدخول بدلًا عنك.');
      } else if (reply && reply.error === 'not_ready') {
        setBar('off', 'الإضافة لم تجهّز القراءة بعد');
        notice('افتح صفحة نور وانتظر ثوانٍ حتى تظهر أيقونة دفتر نور، ثم اضغط ⟳ أعلى الصفحة.');
      } else {
        setBar('off', 'تعذّر الاتصال بنور');
        notice('لم يصل رد من صفحة نور. تأكد أن التبويب مفتوح وأن الإضافة مثبتة، ثم اضغط ⟳.');
      }
      return;
    }
    state.data = reply;
    const classes = Array.isArray(reply.classes) ? reply.classes.length : 0;
    const trees = reply.trees ? Object.keys(reply.trees).length : 0;
    setBar(licenseOk() ? 'on' : '', classes + ' فصول · ' + trees + ' أشجار دروس', reply.teacher ? 'المعلم ' + String(reply.teacher).slice(-6) : '');
    notice('');
    render();
  }

  async function collect(cid) {
    notice('<span class="spin"></span> جارٍ قراءة دروس هذا الصف من نور…');
    const reply = unpack(await toExtension({ kind: 'collect', cid }, 60000));
    if (reply && reply.ok === true) {
      state.data = state.data || {};
      state.data.trees = Object.assign({}, state.data.trees || {}, reply.trees || {});
      if (Array.isArray(reply.classes) && reply.classes.length) state.data.classes = reply.classes;
      notice('');
      render();
      if (!reply.trees || !reply.trees[cid]) notice('لم تُرجع نور دروسًا لهذا الصف. افتح «إضافة تحضير» في نور مرة واحدة ثم أعد المحاولة.');
    } else {
      notice('تعذّرت قراءة الدروس. تأكد أن صفحة نور مفتوحة ثم أعد المحاولة.');
    }
  }

  window.addEventListener('message', event => {
    if (event.source !== window || event.origin !== location.origin) return;
    const data = event.data;
    if (!data || typeof data !== 'object' || data.source !== 'noor-portal-bridge') return;
    if (data.type === 'PT_READY') {
      if (data.token) { state.token = String(data.token); state.expiresAt = Number(data.expiresAt) || 0; state.kinds = Array.isArray(data.kinds) ? data.kinds : []; state.protocol = Number(data.protocol) || 0; }
      if (data.error) {
        state.ext = false;
        setBar('off', 'الإضافة رفضت فتح جلسة للبوابة: ' + String(data.error));
        render();
        return;
      }
      state.ext = true;
      state.version = String(data.version || '');
      $('ver').textContent = state.version ? 'الإضافة ' + state.version : '';
      if (state.version && state.version !== '2.9.57') {
        notice('النسخة العاملة في هذا التبويب <b>' + esc(state.version) + '</b> وليست 2.9.57. حدّث الإضافة ثم <b>أعد تحميل هذه الصفحة</b> وصفحة نور، لأن الإضافة لا تستبدل نفسها في تبويب مفتوح.');
      }
      $('legacy').hidden = false;
      load();
      return;
    }
    if (data.type === 'PT_REPLY' && data.id && waiting.has(data.id)) {
      waiting.get(data.id)(data.result);
      return;
    }
    if (data.type === 'PT_EVENT' && data.payload) {
      const payload = data.payload;
      if (payload.kind === 'refresh' || payload.kind === 'teacherChanged' || payload.kind === 'license') load();
    }
  });

  document.addEventListener('click', event => {
    const unitToggle = event.target.closest('[data-unitopen]');
    if (unitToggle) {
      const cid = unitToggle.getAttribute('data-unitopen');
      const key = String(unitToggle.getAttribute('data-term') || '') + '|' + String(unitToggle.getAttribute('data-unitid') || '');
      state.openUnit[cid] = (state.openUnit[cid] || '') === key ? '' : key;
      render();
      return;
    }
    const toggle = event.target.closest('[data-toggle]');
    if (toggle) {
      const cid = toggle.getAttribute('data-toggle');
      const wasOpen = Boolean(state.open[cid]);
      state.open = Object.create(null);
      state.openUnit = Object.create(null);
      if (!wasOpen) {
        state.open[cid] = true;
        // الدرس المختار يبقى ظاهرًا: تُفتح وحدته وحدها إن كان في هذا الصف.
        if (state.pick && String(state.pick.cid) === String(cid) && state.pick.lessonId) {
          state.openUnit[cid] = String(state.pick.termId || '') + '|' + String(state.pick.unitId || '');
        }
      }
      render();
      return;
    }
    const picker = event.target.closest('[data-pick]');
    if (picker) {
      const parts = String(picker.getAttribute('data-pick')).split('|');
      state.pick = { cid: parts[0], termId: parts[1], unitId: parts[2], lessonId: parts[3], title: picker.getAttribute('data-title') || '', unitTitle: picker.getAttribute('data-unit') || '', lessonNo: Number(picker.getAttribute('data-no')) || 0 };
      state.suggest = null;
      state.sent = false;
      saveResume();
      loadDraft();
      render();
      applyPeriods();
      return;
    }
    const tab = event.target.closest('[data-tab]');
    if (tab) { showTab(tab.getAttribute('data-tab')); return; }
    const svc = event.target.closest('[data-svc]');
    if (svc) { serviceClick(svc.getAttribute('data-svc')); return; }
    const chip = event.target.closest('[data-task]');
    if (chip) { state.task = chip.getAttribute('data-task'); renderWork(); return; }
    if (event.target.closest('#wkClose')) { state.pick = null; state.suggest = null; render(); return; }
    if (event.target.closest('#wkGo')) { generate(); return; }
    const collector = event.target.closest('[data-collect]');
    if (collector) { collect(collector.getAttribute('data-collect')); return; }
    if (event.target.closest('#refresh')) { load(); return; }
    if (event.target.closest('#legacy')) {
      toExtension({ kind: 'openPanel' }, 8000).then(reply => {
        const inner = unpack(reply);
        if (!inner || inner.ok !== true) notice('لم تُفتح اللوحة القديمة. اضغط مطوّلًا على أيقونة دفتر نور في صفحة نور.');
      });
    }
  });

  document.addEventListener('change', event => {
    if (event.target.id === 'wkShift') {
      try { localStorage.setItem('ptShift', event.target.value); } catch (_) { }
      const setSel = $('setShift');
      if (setSel) setSel.value = event.target.value;
      if (state.pick) { localStorage.removeItem(editKey(state.pick.cid, state.pick.lessonId)); state.suggest = null; applyPeriods(); }
      return;
    }
    if (event.target.id === 'wkPeriods') { savePeriods(event.target.value); state.suggest = { periods: Number(event.target.value), src: 'manual' }; renderWork(); }
  });
  try { $('wkShift').value = shift(); } catch (_) { }

  // ——— اختبار الجسر (لا يظهر إلا مع ?selftest=1): يقرأ حقلًا في نور ويكتبه ثم يرجعه.
  function bridgeLogLine(rows) {
    return (rows || []).slice(-8).map(row => {
      const t = new Date(row.t).toLocaleTimeString('ar-OM', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const field = row.detail && row.detail.field ? ' · ' + row.detail.field + ': ' + (row.detail.before == null ? '—' : esc(row.detail.before)) + ' ← ' + (row.detail.after == null ? '—' : esc(row.detail.after)) : '';
      return t + ' · ' + row.kind + field + ' · ' + (row.ok ? 'تم' : 'رُفض:' + (row.err || '')) + (row.ms != null ? ' · ' + row.ms + 'ms' : '');
    }).join('<br>');
  }
  function mountSelfTest() {
    if (!/[?&]selftest=1/.test(location.search)) return;
    const style = document.createElement('style');
    style.textContent = '#stBox{margin:14px 0 104px}#stBox .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}' +
      '#stBox .row .btn{white-space:normal;flex:1 1 45%;min-width:150px;padding:10px 12px;font-size:13px}' +
      '#stState{margin-top:8px;font-weight:700}#stOut{margin-top:10px;line-height:1.9}';
    document.head.appendChild(style);
    const box = document.createElement('section');
    box.className = 'hint';
    box.id = 'stBox';
    box.innerHTML = '<b>اختبار الجسر</b>' +
      '<div id="stState">جارٍ فحص الإضافة…</div>' +
      '<div class="row">' +
      '<button class="btn" id="stRun" type="button">اقرأ حقل الحصص، اكتبه، أرجعه</button>' +
      '<button class="btn" id="stLog" type="button">اعرض سجل الإرسال</button>' +
      '</div>' +
      '<div id="stOut">لم يُشغَّل بعد.</div>';
    const host = document.getElementById('stBoxHost');
    if (host) host.appendChild(box);
    else { const f = document.querySelector('footer') || document.body; f.parentNode.insertBefore(box, f); }
    const stateLine = () => {
      const line = document.getElementById('stState');
      const run = document.getElementById('stRun');
      if (!line || !run) return;
      if (state.ext) {
        line.textContent = 'الإضافة موجودة — اضغط للاختبار' + (state.version ? ' (نسخة ' + state.version + ')' : '');
        line.style.color = '#0a765d';
        run.disabled = false;
      } else {
        line.textContent = 'الإضافة غير مثبتة في هذا المتصفح';
        line.style.color = '#a4541f';
        run.disabled = true;
      }
    };
    stateLine();
    setInterval(stateLine, 1200);
    const out = () => document.getElementById('stOut');
    document.getElementById('stRun').addEventListener('click', async () => {
      out().textContent = 'جارٍ الاختبار…';
      const step = async (label, request) => {
        const reply = unpack(await toExtension(request, 20000));
        const inner = reply && reply.reply ? reply.reply : reply;
        return { label, inner };
      };
      const before = await step('قبل', { kind: 'field', field: 'periods', op: 'read' });
      if (!before.inner || before.inner.ok !== true) { out().innerHTML = 'تعذّرت القراءة: ' + esc((before.inner && before.inner.error) || 'لا رد'); return; }
      const original = String(before.inner.value == null ? '' : before.inner.value);
      const target = original === '5' ? '6' : '5';
      const write = await step('كتبنا', { kind: 'field', field: 'periods', op: 'set', value: target });
      const read = await step('قراءة', { kind: 'field', field: 'periods', op: 'read' });
      const back = await step('أرجعنا', { kind: 'field', field: 'periods', op: 'set', value: original });
      const final = await step('قراءة أخيرة', { kind: 'field', field: 'periods', op: 'read' });
      const value = item => item.inner && item.inner.value != null ? String(item.inner.value) : '—';
      const ok = value(read) === target && value(final) === original;
      out().innerHTML = [
        'قبل: ' + esc(original),
        'كتبنا: ' + esc(value(write)) + ' (السابق ' + esc(String((write.inner && write.inner.previous) || '')) + ')',
        'قراءة: ' + esc(value(read)),
        'أرجعنا: ' + esc(value(back)),
        'قراءة أخيرة: ' + esc(value(final)),
        '<b>' + (ok ? 'النتيجة: الجسر يعمل والحقل رجع إلى قيمته' : 'النتيجة: لم تكتمل الدورة') + '</b>'
      ].join('<br>');
      const logReply = unpack(await toExtension({ kind: 'bridgeLog' }, 10000));
      const logRows = logReply && logReply.reply && logReply.reply.log ? logReply.reply.log : (logReply && logReply.log) || [];
      const fieldRows = logRows.filter(row => row.kind === 'field');
      if (fieldRows.length) out().innerHTML += '<div style="margin-top:8px"><b>سجل الإرسال (آخر عمليات الحقل):</b><br>' + bridgeLogLine(fieldRows) + '</div>';
    });
    document.getElementById('stLog').addEventListener('click', async () => {
      out().textContent = 'جارٍ قراءة السجل…';
      const reply = unpack(await toExtension({ kind: 'bridgeLog' }, 10000));
      const rows = reply && reply.reply && reply.reply.log ? reply.reply.log : (reply && reply.log) || [];
      out().innerHTML = rows.length ? bridgeLogLine(rows) : 'السجل فارغ.';
    });
  }
  mountSelfTest();

  try {
    $('edText').addEventListener('input', () => {
      try { localStorage.setItem(draftKey(), $('edText').value); } catch (_) { }
      renderPreview();
    });
    loadDraft();
  } catch (_) { }

  try { state.tab = localStorage.getItem('ptTab') || 'work'; } catch (_) { }
  try {
    $('setShift').value = shift();
    $('setShift').addEventListener('change', () => {
      try { localStorage.setItem('ptShift', $('setShift').value); } catch (_) { }
      const wk = $('wkShift');
      if (wk) wk.value = $('setShift').value;
      if (state.pick) { localStorage.removeItem(editKey(state.pick.cid, state.pick.lessonId)); state.suggest = null; applyPeriods(); }
    });
    $('setOpen').addEventListener('click', () => {
      toExtension({ kind: 'openPanel' }, 8000).then(reply => {
        const inner = unpack(reply);
        if (!inner || inner.ok !== true) notice('لم تُفتح الإعدادات. اضغط مطوّلًا على أيقونة دفتر نور في صفحة نور.');
      });
    });
  } catch (_) { }

  showTab(state.tab);
  render();
  setBar('', 'جارٍ الاتصال بإضافة دفتر نور…');
  setTimeout(() => {
    if (state.ext) return;
    setBar('off', 'الإضافة غير مثبتة في هذا المتصفح');
    render();
  }, 2500);
})();
