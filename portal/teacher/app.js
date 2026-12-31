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
  const state = { ext: false, version: '', data: null, license: null, open: Object.create(null) };
  const waiting = new Map();
  let seq = 0;

  function toExtension(request, timeoutMs) {
    return new Promise(resolve => {
      const id = 'q' + (++seq);
      const timer = setTimeout(() => { waiting.delete(id); resolve({ ok: false, error: 'timeout' }); }, timeoutMs || 20000);
      waiting.set(id, reply => { clearTimeout(timer); waiting.delete(id); resolve(reply); });
      try { window.postMessage({ source: PAGE_TAG, type: 'PT_ASK', id, request }, location.origin); }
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

  function actionState() {
    if (!state.ext) return { disabled: true, label: 'يتطلب الإضافة', why: 'install' };
    if (!licenseOk()) return { disabled: true, label: 'اعتمادك موقوف', why: 'license' };
    return { disabled: true, label: 'المرحلة ٢', why: 'phase2' };
  }
  function renderServices() {
    const action = actionState();
    $('services').innerHTML = SERVICES.map(item =>
      '<div class="svc"><span class="ico">' + item.svg + '</span>' +
      '<span class="txt"><span class="nm">' + item.name + '</span><span class="ds">' + item.desc + '</span></span>' +
      '<button class="btn" type="button" disabled data-svc="' + item.key + '">' + action.label + '</button></div>').join('');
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
        const lessons = (unit.lessons || []).map((lesson, index) => {
          const picked = state.pick && String(state.pick.lessonId) === String(lesson.id) && String(state.pick.cid) === String(classItem.cid);
          return '<button class="lesson' + (picked ? ' pick' : '') + '" type="button" data-pick="' + esc([classItem.cid, unit.termId, unit.unitId, lesson.id].join('|')) + '" data-title="' + esc(lesson.title) + '" data-unit="' + esc(unit.unit || '') + '">' +
            '<span class="n">' + (index + 1) + '</span><span>' + esc(lesson.title) + '</span></button>';
        }).join('');
        return '<div class="unit"><h5>' + esc(unit.unit || '') + '</h5><div class="lessons">' + lessons + '</div></div>';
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

  function renderWork() {
    const bar = $('work');
    if (!state.pick) { bar.hidden = true; return; }
    bar.hidden = false;
    const item = state.data && Array.isArray(state.data.classes) ? state.data.classes.find(c => String(c.cid) === String(state.pick.cid)) : null;
    $('wkTitle').textContent = (item ? item.label + ' — ' : '') + (state.pick.unitTitle ? state.pick.unitTitle + ' — ' : '') + (state.pick.title || '');
    const go = $('wkGo');
    const caps = (state.data && state.data.capabilities) || {};
    const ready = state.ext && licenseOk() && caps.prepare === true;
    go.disabled = !ready;
    if (!state.ext) $('wkNote').textContent = 'ثبّت إضافة دفتر نور لتوليد التحضير وتعبئته في نور.';
    else if (!licenseOk()) $('wkNote').textContent = licenseText();
    else if (caps.prepare !== true) $('wkNote').textContent = 'الإضافة المثبتة قديمة ولا تعرف التحضير من البوابة. حدّثها.';
    else $('wkNote').textContent = 'سيُولّد التحضير ويُعبّأ في نور لهذا الدرس فقط.';
  }

  async function generate() {
    if (!state.pick) return;
    const plan = {
      cid: state.pick.cid,
      termId: state.pick.termId,
      unitId: state.pick.unitId,
      lessonId: state.pick.lessonId,
      periods: Number($('wkPeriods').value) || 2,
      date: $('wkDate').value || '',
      saveMode: $('wkSave').value || 'review',
      shift: $('wkShift').value || '1'
    };
    $('wkGo').disabled = true;
    $('wkNote').textContent = 'أُرسل الطلب إلى الإضافة…';
    const reply = unpack(await toExtension({ kind: 'prepare', plan }, 120000));
    const result = reply && reply.prepare ? reply.prepare : null;
    if (result && result.ok) {
      $('wkNote').textContent = result.started === 'navigating' ? 'الإضافة تفتح صفحة التحضير في نور وستكمل هناك.' : 'بدأ التحضير في نور. تابع الحالة على أيقونة دفتر نور.';
    } else {
      const reason = result && result.error ? result.error : (reply && reply.error) || 'unknown';
      $('wkNote').textContent = 'تعذّر البدء: ' + reason;
      $('wkGo').disabled = false;
    }
  }

  function render() { renderGate(); renderServices(); renderClasses(); renderWork(); }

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
      state.ext = true;
      state.version = String(data.version || '');
      $('ver').textContent = state.version ? 'الإضافة ' + state.version : '';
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
    const toggle = event.target.closest('[data-toggle]');
    if (toggle) {
      const cid = toggle.getAttribute('data-toggle');
      state.open[cid] = !state.open[cid];
      render();
      return;
    }
    const picker = event.target.closest('[data-pick]');
    if (picker) {
      const parts = String(picker.getAttribute('data-pick')).split('|');
      state.pick = { cid: parts[0], termId: parts[1], unitId: parts[2], lessonId: parts[3], title: picker.getAttribute('data-title') || '', unitTitle: picker.getAttribute('data-unit') || '' };
      render();
      return;
    }
    if (event.target.closest('#wkClose')) { state.pick = null; render(); return; }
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

  render();
  setBar('', 'جارٍ الاتصال بإضافة دفتر نور…');
  setTimeout(() => {
    if (state.ext) return;
    setBar('off', 'الإضافة غير مثبتة في هذا المتصفح');
    render();
  }, 2500);
})();
