/* بوابة المعلم — المرحلة الأولى.
 * الصفحة لا تعرف نور ولا تفتحه: تقرأ الفصول وأشجار الدروس من إضافة دفتر نور عبر جسر
 * الرسائل، وتعرضها فقط. لا تعبئة ولا حفظ في هذه المرحلة. */
(function () {
  'use strict';
  const PAGE_TAG = 'noor-portal-teacher';
  const $ = id => document.getElementById(id);
  const state = { ext: false, version: '', data: null, open: Object.create(null) };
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

  function setBar(kind, text, who) {
    const bar = $('bar');
    bar.className = 'bar' + (kind ? ' ' + kind : '');
    $('state').textContent = text;
    $('who').textContent = who || '';
  }
  function notice(html) { $('notice').innerHTML = html ? '<div class="hint">' + html + '</div>' : ''; }
  const esc = text => String(text == null ? '' : text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function unpack(result) {
    if (!result) return { ok: false, error: 'empty' };
    if (result.ok === true && result.reply && typeof result.reply === 'object') return result.reply;
    return result;
  }

  function renderTree(classItem) {
    const tree = state.data && state.data.trees ? state.data.trees[classItem.cid] : null;
    if (!tree || !Array.isArray(tree.units) || !tree.units.length) {
      return '<div class="empty">لم تُقرأ دروس هذا الصف بعد.<br>افتح صفحة نور مرة واحدة لتُقرأ الأشجار، أو اضغط «قراءة الدروس».' +
        '<br><button class="btn" type="button" data-collect="' + esc(classItem.cid) + '">قراءة الدروس</button></div>';
    }
    const terms = [];
    const byTerm = new Map();
    tree.units.forEach(unit => {
      const key = String(unit.termId || unit.term || '');
      if (!byTerm.has(key)) { byTerm.set(key, { title: unit.term || '', units: [] }); terms.push(key); }
      byTerm.get(key).units.push(unit);
    });
    return terms.map(key => {
      const term = byTerm.get(key);
      const units = term.units.map(unit => {
        const lessons = (unit.lessons || []).map((lesson, index) =>
          '<div class="lesson"><span class="n">' + (index + 1) + '</span><span>' + esc(lesson.title) + '</span></div>').join('');
        return '<div class="unit"><h5>' + esc(unit.unit || '') + '</h5><div class="lessons">' + lessons + '</div></div>';
      }).join('');
      return '<div class="term"><h4>' + esc(term.title || 'الفصل') + '</h4>' + units + '</div>';
    }).join('');
  }

  function render() {
    const box = $('classes');
    const data = state.data;
    if (!data || !Array.isArray(data.classes) || !data.classes.length) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = data.classes.map(item => {
      const tree = data.trees ? data.trees[item.cid] : null;
      const units = tree && Array.isArray(tree.units) ? tree.units.length : 0;
      const lessons = tree && Array.isArray(tree.units) ? tree.units.reduce((sum, unit) => sum + (unit.lessons || []).length, 0) : 0;
      const open = Boolean(state.open[item.cid]);
      const meta = units ? (units + ' وحدة، ' + lessons + ' درسًا') : 'الدروس غير مقروءة';
      return '<div class="card' + (open ? ' open' : '') + '" data-cid="' + esc(item.cid) + '">' +
        '<button class="head" type="button" data-toggle="' + esc(item.cid) + '">' +
        '<span><span class="name">' + esc(item.label) + '</span><span class="meta">' + esc(meta) + '</span></span>' +
        '<span class="caret">' + (open ? '▲' : '▼') + '</span></button>' +
        (open ? '<div class="tree">' + renderTree(item) + '</div>' : '') +
        '</div>';
    }).join('');
  }

  async function load(reason) {
    setBar('', 'جارٍ قراءة فصولك من نور…');
    const reply = unpack(await toExtension({ kind: 'snapshot' }, 30000));
    if (!reply || reply.ok !== true) {
      state.data = null;
      render();
      if (reply && reply.error === 'noor_closed') {
        setBar('off', 'صفحة نور غير مفتوحة');
        notice('افتح <b>صفحة نور</b> في تبويب آخر، ثم اضغط أيقونة <b>دفتر نور</b> مرة واحدة. البوابة تقرأ فصولك ودروسك من هناك، ولا تسجّل الدخول بدلًا عنك.');
      } else if (reply && reply.error === 'not_ready') {
        setBar('off', 'الإضافة لم تجهّز القراءة');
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
    setBar('on', classes + ' فصول · ' + trees + ' أشجار دروس', reply.teacher ? 'المعلم ' + String(reply.teacher).slice(-6) : '');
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
      load('ready');
      return;
    }
    if (data.type === 'PT_REPLY' && data.id && waiting.has(data.id)) {
      const resolve = waiting.get(data.id);
      resolve(data.result);
      return;
    }
    if (data.type === 'PT_EVENT' && data.payload) {
      const payload = data.payload;
      if (payload.kind === 'refresh' || payload.kind === 'teacherChanged') load('event');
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
    const collector = event.target.closest('[data-collect]');
    if (collector) { collect(collector.getAttribute('data-collect')); return; }
    if (event.target.closest('#refresh')) { load('manual'); return; }
    if (event.target.closest('#legacy')) {
      toExtension({ kind: 'openPanel' }, 8000).then(reply => {
        const inner = unpack(reply);
        if (!inner || inner.ok !== true) notice('لم تُفتح اللوحة القديمة. اضغط مطوّلًا على أيقونة دفتر نور في صفحة نور.');
      });
    }
  });

  setTimeout(() => {
    if (state.ext) return;
    setBar('off', 'إضافة دفتر نور غير مثبتة في هذا المتصفح');
    const legacy = $('legacy');
    if (legacy) legacy.hidden = true;
    notice('هذه الصفحة تعمل مع <b>إضافة دفتر نور</b>. ثبّت الإضافة ثم افتح صفحة نور واضغط أيقونتها، أو ثبّت الإضافة وأعد تحميل هذه الصفحة.');
  }, 2500);

  setBar('', 'جارٍ الاتصال بإضافة دفتر نور…');
})();
