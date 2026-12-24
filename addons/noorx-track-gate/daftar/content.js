/* Noor Prep Filler v2.7.1 – homework form auto-fill on create page */
(function () {
  "use strict";

  // Render status messages without interpreting untrusted lesson/file names as HTML.
  // Only the extension's own <br> and <b> formatting tokens are supported.
  function setSafeStatusMarkup(node, markup) {
    if (!node) return;
    const parts = String(markup ?? "").split(/(<br\s*\/?>|<\/?b>)/gi);
    const fragment = document.createDocumentFragment();
    let bold = null;
    for (const part of parts) {
      if (/^<br\s*\/?>$/i.test(part)) {
        fragment.appendChild(document.createElement("br"));
      } else if (/^<b>$/i.test(part)) {
        bold = document.createElement("b");
        fragment.appendChild(bold);
      } else if (/^<\/b>$/i.test(part)) {
        bold = null;
      } else if (part) {
        (bold || fragment).appendChild(document.createTextNode(part));
      }
    }
    node.replaceChildren(fragment);
  }
  function getSafeStatusMarkup(node) {
    if (!node) return "";
    return Array.from(node.childNodes, n => n.nodeName === "BR" ? "<br>" : n.nodeName === "B" ? "<b>" + n.textContent + "</b>" : n.textContent).join("");
  }


  const api = typeof browser !== "undefined" ? browser : chrome;
  const pending = new Map();
  let msgSeq = 0;
  let pageReady = false;
  let fileLesson = null;
  let fileLessons = []; // all lessons imported from a local file
  // A clean add-on must not reuse preparation history saved under the Noor site origin.
  // All keys below were created by older versions of this extension, not by Noor itself.
  // Do not reset other teachers' live Noor data or any files they intentionally import.
  const OLD_PREP_KEYS = ['noor_prep_settings_v1', 'noor_prepared_titles_v1'];
  const OLD_PREP_SESSION_KEYS = ['noor_batch', 'noor_batch_pending', 'noor_hw_draft'];
  function wipeLegacyPrepState() {
    try {
      for (const key of OLD_PREP_KEYS) localStorage.removeItem(key);
      // Run once per tab/session: after this a teacher may start their OWN new batch.
      const stamp = 'stn_noor_clean_prep_session_v2823';
      if (sessionStorage.getItem(stamp) !== '1') {
        for (const key of OLD_PREP_SESSION_KEYS) sessionStorage.removeItem(key);
        sessionStorage.setItem(stamp, '1');
      }
    } catch (_) {}
  }
  wipeLegacyPrepState();
  // No shared Noor-origin settings or prepared-lesson tracking, across teacher accounts.
  function loadSettings() { return {}; }
  function saveSettings(_partial) { /* intentionally session-only */ }


  window.addEventListener("message", (ev) => {
    if (ev.source !== window || !ev.data) return;
    if (ev.data.__noor === "ready") { pageReady = true; return; }
    if (ev.data.__noor !== "res") return;
    const p = pending.get(ev.data.id);
    if (!p) return;
    pending.delete(ev.data.id);
    clearTimeout(p.timer);
    if (ev.data.ok) p.resolve(ev.data.result);
    else p.reject(new Error(ev.data.error || "helper_error"));
  });

  (function injectPageHelper() {
    try {
      const s = document.createElement("script");
      s.src = api.runtime.getURL("page-helper.js");
      s.onload = () => s.remove();
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {
      console.warn("[Noor] helper inject failed", e);
    }
  })();

  // 2.9.26: never touch a page that is still loading. The chain waits for what it
  // actually needs (the form, its fields, the mounted editors, a table) and says which
  // element never appeared and on which URL if the ceiling is reached.
  async function waitPageReady(kind = 'form', timeoutMs = 45000) {
    const started = Date.now(), url = location.href;
    const formThere = () => Boolean(document.getElementById('add_preparation_form') || document.getElementById('PreparationObjective'));
    const editorsThere = () => {
      const frames = document.querySelectorAll('iframe.cke_wysiwyg_frame, .cke_wysiwyg_frame, .cke_contents iframe').length;
      const areas = document.querySelectorAll('textarea.cke_source, div[contenteditable="true"]').length;
      return frames + areas > 0;
    };
    const tableThere = () => Boolean(document.querySelector('table tr td'));
    const settled = () => document.readyState !== 'loading';
    while (Date.now() - started < timeoutMs) {
      let ready = false;
      if (kind === 'form') ready = settled() && formThere() && editorsThere();
      else if (kind === 'table') ready = settled() && tableThere();
      else ready = settled();
      if (ready) return { ok: true, ms: Date.now() - started, url: location.href };
      await new Promise(r => setTimeout(r, 400));
    }
    const missing = kind === 'form'
      ? (!formThere() ? 'add_preparation_form' : (!editorsThere() ? 'CKEditor' : 'document.readyState'))
      : (!tableThere() ? 'table' : 'document.readyState');
    return { ok: false, ms: Date.now() - started, url: location.href, missing };
  }

  function callPage(cmd, args = {}, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const id = "noor-" + Date.now() + "-" + (++msgSeq);
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error("helper_timeout"));
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      window.postMessage({ __noor: "req", id, cmd, args }, location.origin);
    });
  }

  async function waitHelper(ms = 8000) {
    for (let t = 0; t < ms && !pageReady; t += 100) {
      await new Promise(r => setTimeout(r, 100));
    }
    if (!pageReady) {
      try {
        const s = document.createElement("script");
        s.src = api.runtime.getURL("page-helper.js");
        (document.head || document.documentElement).appendChild(s);
        for (let t = 0; t < 3000 && !pageReady; t += 100) {
          await new Promise(r => setTimeout(r, 100));
        }
      } catch (_) {}
    }
    return pageReady;
  }

  function isAddPage() {
    return /\/add_preparation/i.test(location.pathname) &&
      !!(document.getElementById("add_preparation_form") || document.getElementById("PreparationObjective"));
  }
  function findAddPreparationUrl() {
    const anchors = [...document.querySelectorAll('a[href*="add_preparation"]')];
    for (const a of anchors) {
      const href = a.href || a.getAttribute("href") || "";
      if (/add_preparation/i.test(href)) return href;
    }
    for (const el of document.querySelectorAll("[onclick], button, a")) {
      const oc = el.getAttribute("onclick") || "";
      const m = oc.match(/['"]([^'"]*add_preparation[^'"]*)['"]/i);
      if (m) {
        try { return new URL(m[1], location.origin).href; } catch (_) {}
      }
    }
    try {
      const saved = sessionStorage.getItem("noor_add_url");
      if (saved && /add_preparation/i.test(saved)) return saved;
    } catch (_) {}
    return null;
  }
  function rememberAddUrl() {
    if (isAddPage()) {
      try { sessionStorage.setItem("noor_add_url", location.href); } catch (_) {}
    }
  }
  async function goToAddPreparation() {
    rememberAddUrl();
    if (isAddPage()) return true;
    const url = findAddPreparationUrl();
    if (url) {
      try { sessionStorage.setItem("noor_add_url", url); } catch (_) {}
      location.href = url;
      return true;
    }
    const labels = [
      "add preparation", "new preparation", "create preparation",
      "إضافة تحضير", "اضافة تحضير", "تحضير جديد", "إضافة", "اضافة",
      "أضف تحضيرا", "اضف تحضيرا", "تحضير"
    ];
    for (const el of document.querySelectorAll("a, button, input[type=button], input[type=submit]")) {
      const t = (el.textContent || el.value || "").trim().toLowerCase();
      if (labels.some(l => t.includes(l))) {
        el.click();
        await new Promise(r => setTimeout(r, 1500));
        if (isAddPage()) return true;
        const u2 = findAddPreparationUrl();
        if (u2) { location.href = u2; return true; }
      }
    }
    return false;
  }

  function toHtml(text) {
    if (!text) return "";
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br>");
  }

  // ----- Section extraction from free text (Word/PDF/TXT) -----
  function normalizeText(t) {
    return String(t || "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  // ----- 2.9.23: one importer for .txt / .docx / .pdf -----
  // Extraction and parsing stay in the extension: an unreachable server must never
  // break an import. Only the tunable vocabulary (section headings, block markers,
  // theme names, thresholds) comes from the server config served to the background.
  const IMPORT_CFG_DEFAULT = Object.freeze({
    schema: 1,
    maxFileBytes: 18874368,
    minTextLength: 20,
    lessonBlockPattern: 'Lesson\\s+Plan\\s+(\\d+)\\s*[:\\-\u2013]?\\s*([^\\n\\r]*)',
    themePattern: 'Theme\\s*(\\d+)\\s*(?:\\(([^)]+)\\)|:\\s*([A-Za-z][^.\\n]{2,40}))?',
    themeNames: { 1: 'Retail Therapy', 2: 'Starting University', 3: 'Tourism and Hospitality', 4: 'Travel and Transport' },
    unitPatterns: [
      'Theme\\s*&\\s*Unit\\s*:\\s*Theme\\s*(\\d+)\\s*\\(([^)]+)\\)',
      'Theme\\s*(\\d+)\\s*\\(([^)]+)\\)',
      'Theme\\s*(\\d+)\\s*:\\s*([A-Za-z][^\\n\\r]{2,40})',
      'Theme\\s*(\\d+)'
    ],
    titlePatterns: [
      'Lesson\\s*\\/\\s*Activity\\s*:\\s*([^\\n]+)',
      'Unit\\s*:\\s*([^\\n]+)'
    ],
    gradePatterns: [
      'Grade\\s*(12|11|10|9)\\b',
      'صف\\s*(الثاني\\s*عشر|الحادي\\s*عشر|العاشر|التاسع)'
    ],
    sections: {
      objectives: {
        start: ['Aims/ Learning outcomes', 'Aims / Learning outcomes', 'Aims/Learning outcomes', 'Learning outcomes', 'Aims:', 'Objectives:', 'OBJECTIVES', 'By the end of the lesson', 'الأهداف', 'أهداف الدرس'],
        end: ['To Start', 'Warm up', 'Warm-up', 'Strategies', 'Focus skill', 'Target language', 'Concepts', 'Implementation', 'Task 1', 'Materials', 'التمهيد', 'التهيئة', 'المفاهيم']
      },
      objectivesAlt: {
        start: ['To scan', 'To use', 'To express', 'To identify', 'To recognize'],
        end: ['To Start', 'Warm up', 'Strategies']
      },
      warmUp: {
        start: ['To Start:', 'To Start', 'Warm up Activity', 'Warm-up Activity', 'Warm up:', 'Warm-up:', 'التهيئة', 'التمهيد'],
        end: ['Strategies', 'Implementation', 'Task 1', 'School Activities', 'Lesson Procedures', 'Materials', 'Formative', 'Activity 1', 'إجراءات سير الدرس']
      },
      procedures: {
        start: ['School Activities / Lesson Procedures', 'Lesson Procedures', 'School Activities', 'Implementation of Approaches', 'Implementation of Approaches / Activities', 'Task 1:', 'Task 1', 'إجراءات سير الدرس', 'الأنشطة'],
        end: ['Formative Assessment', 'Formative assessment', 'Enrichment', 'Finishing the lesson', 'Closing Assessment', 'Homework', "Teacher's Comments", 'التقويم التكويني']
      },
      formative: {
        start: ['Formative Assessment', 'Formative assessment', 'التقويم التكويني'],
        end: ['Closing Assessment', 'Summative', 'Finishing the lesson', 'Enrichment', 'Homework', "Teacher's Comments", 'التقويم الختامي', 'Closing']
      },
      closing: {
        start: ['Closing Assessment', 'Finishing the lesson', 'Summative Assessment', 'التقويم الختامي', 'Closing:'],
        end: ['Homework', "Teacher's Comments", 'Comments', 'Enrichment', 'Senior Teacher', 'الواجب']
      },
      concepts: {
        start: ['Focus skill', 'Target language', 'Concepts', 'Key Vocabulary', 'المفاهيم'],
        end: ['Aims', 'Objectives', 'To Start', 'Warm up', 'Strategies', 'Learning outcomes']
      },
      homework: {
        start: ['Homework:', 'Homework', 'الواجب'],
        end: ["Teacher's Comments", 'Teacher\u2019s Comments', 'Comments', 'Senior Teacher', 'Supervisor']
      },
      comments: {
        start: ["Teacher's Comments", 'Teacher\u2019s Comments', 'Comments for the weekly', 'Comments:'],
        end: ['Senior Teacher', 'Supervisor', 'Signature']
      }
    },
    fallbackProceduresMax: 8000,
    fallbackObjectivesLine: 'See lesson procedures (imported from file).',
    noTextLayerMessage: 'هذا الملف PDF بصور فقط ولا يحتوي طبقة نص، لذلك لا يمكن استيراد التحضير منه. صدّره من Word بصيغة .docx أو .txt.',
    legacyDocMessage: 'ملف Word القديم (.doc) لا يمكن قراءته. افتحه في Word واحفظه بصيغة .docx أو .txt ثم أعد الاستيراد.',
    unsupportedMessage: 'تعذر قراءة هذا الملف. استخدم .TXT أو .DOCX أو .PDF.',
    // 2.9.51: بنك التحاضير — فهرس واحد على موقعنا يربط درس نور بملف التحضير الجاهز.
    bank: {
      enabled: true,
      manifestUrl: 'https://notebook.rouhous.com/bank/manifest.json',
      maxBytes: 18874368
    }
  });

  let importCfgCache = null, importCfgAt = 0;

  function mergeImportCfg(base, remote) {
    const out = { ...base };
    if (!remote || typeof remote !== 'object') return out;
    for (const key of Object.keys(remote)) {
      if (key === 'schema') continue;
      const value = remote[key];
      if (value === null || value === undefined) continue;
      if (key === 'sections' && typeof value === 'object') {
        const sections = { ...base.sections };
        for (const name of Object.keys(value)) {
          const def = value[name];
          if (def && Array.isArray(def.start) && Array.isArray(def.end) && def.start.length && def.end.length) {
            sections[name] = { start: def.start.map(String), end: def.end.map(String) };
          }
        }
        out.sections = sections;
      } else if (key === 'themeNames' && typeof value === 'object') {
        out.themeNames = { ...base.themeNames, ...value };
      } else if (key === 'bank' && value && typeof value === 'object') {
        out.bank = { ...(base.bank || {}), ...value };
      } else if (Array.isArray(value)) {
        if (value.length) out[key] = value.map(String);
      } else if (typeof value === typeof base[key] || typeof base[key] === 'undefined') {
        out[key] = value;
      }
    }
    return out;
  }

  async function importConfig() {
    if (importCfgCache && Date.now() - importCfgAt < 36e5) return importCfgCache;
    let merged = IMPORT_CFG_DEFAULT;
    try {
      const res = await api.runtime.sendMessage({ type: 'NOOR_PREP_IMPORT_CONFIG' });
      if (res && res.ok && res.config) merged = mergeImportCfg(IMPORT_CFG_DEFAULT, res.config);
    } catch (_) {}
    importCfgCache = merged; importCfgAt = Date.now();
    return merged;
  }

  // Copies into an array this realm owns, without touching the source buffer's realm.
  function copyBytes(view) {
    const out = new Uint8Array(view.length);
    out.set(view);
    return out;
  }

  function decodeTextBytes(bytes) {
    const b = copyBytes(bytes || new Uint8Array(0));
    if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) {
      return { text: new TextDecoder('utf-8').decode(b.subarray(3)), encoding: 'utf-8-bom' };
    }
    if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) {
      return { text: new TextDecoder('utf-16le').decode(b.subarray(2)), encoding: 'utf-16le' };
    }
    if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) {
      return { text: new TextDecoder('utf-16be').decode(b.subarray(2)), encoding: 'utf-16be' };
    }
    // UTF-16 without a BOM: Word's "Unicode text" always writes one, but other
    // exporters do not. Zero high bytes on every other position give it away.
    if (b.length >= 40) {
      let zeros = 0;
      const probe = Math.min(b.length - (b.length % 2), 400);
      for (let i = 0; i < probe; i += 2) if (b[i + 1] === 0) zeros++;
      if (zeros > probe / 4) return { text: new TextDecoder('utf-16le').decode(b), encoding: 'utf-16le' };
    }
    try {
      return { text: new TextDecoder('utf-8', { fatal: true }).decode(b), encoding: 'utf-8' };
    } catch (_) {}
    try {
      // Arabic Word on Windows writes .txt as Windows-1256 (ANSI).
      return { text: new TextDecoder('windows-1256').decode(b), encoding: 'windows-1256' };
    } catch (_) {}
    return { text: new TextDecoder('utf-8').decode(b), encoding: 'utf-8-lossy' };
  }

  async function inflateRawBytes(bytes) {
    if (typeof DecompressionStream !== 'function') throw Error('المتصفح لا يدعم فك ضغط .docx هنا. حدّث المتصفح أو استخدم .txt.');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function zipFindEntry(bytes, wanted) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const sig = 0x06054b50;
    let eocd = -1;
    const from = Math.max(0, bytes.length - 66560);
    for (let i = bytes.length - 22; i >= from; i--) {
      if (view.getUint32(i, true) === sig) { eocd = i; break; }
    }
    if (eocd < 0) return null;
    const count = view.getUint16(eocd + 10, true);
    let ptr = view.getUint32(eocd + 16, true);
    const decoder = new TextDecoder('utf-8');
    let fallback = null;
    for (let n = 0; n < count && ptr + 46 <= bytes.length; n++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const method = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localOff = view.getUint32(ptr + 42, true);
      const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;
      if (!wanted(name)) continue;
      if (view.getUint32(localOff, true) !== 0x04034b50) continue;
      const lNameLen = view.getUint16(localOff + 26, true);
      const lExtraLen = view.getUint16(localOff + 28, true);
      const start = localOff + 30 + lNameLen + lExtraLen;
      const raw = bytes.subarray(start, start + compSize);
      const entry = { method, raw, name };
      if (name === 'word/document.xml') return entry;
      if (!fallback) fallback = entry;
    }
    return fallback;
  }

  function xmlToPlainText(xml) {
    return String(xml || '')
      .replace(/<w:tab\b[^>]*\/?>/gi, '\t')
      .replace(/<w:br\b[^>]*\/?>/gi, '\n')
      .replace(/<\/w:p>/gi, '\n')
      .replace(/<\/w:tc>/gi, '\t')
      .replace(/<\/w:tr>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(Number(d)))
      .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&amp;/g, '&');
  }

  async function docxToText(bytes) {
    const entry = zipFindEntry(bytes, name => name === 'word/document.xml' || /^word\/document\d*\.xml$/i.test(name));
    if (!entry) throw Error('الملف .docx لا يحتوي نصًا قابلًا للقراءة.');
    const xmlBytes = entry.method === 0 ? entry.raw : await inflateRawBytes(entry.raw);
    return xmlToPlainText(new TextDecoder('utf-8').decode(xmlBytes));
  }

  function bytesToBase64(input) {
    const bytes = copyBytes(input || new Uint8Array(0));
    let out = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(out);
  }

  async function pdfToText(bytes, cfg) {
    const res = await api.runtime.sendMessage({ type: 'NOOR_PREP_PDF_TEXT', data: bytesToBase64(bytes) });
    if (!res) throw Error((cfg || IMPORT_CFG_DEFAULT).unsupportedMessage);
    if (!res.ok) throw Error(res.noTextLayer ? (cfg || IMPORT_CFG_DEFAULT).noTextLayerMessage : String(res.error || (cfg || IMPORT_CFG_DEFAULT).unsupportedMessage));
    return String(res.text || '');
  }

  // One entry point for every accepted file. The extension decides by content first,
  // so a .txt whose name lost its extension (or carries a trailing space, or came from
  // a phone file provider) still imports, and a .docx or .pdf is read rather than refused.
  async function textFromFile(file, cfg) {
    const conf = cfg || await importConfig();
    if (!file) throw Error('لم يصل أي ملف.');
    const limit = Number(conf.maxFileBytes) || IMPORT_CFG_DEFAULT.maxFileBytes;
    if (file.size > limit) throw Error('الملف أكبر من 18 ميغابايت.');
    const name = String(file.name || '');
    const ext = (name.match(/\.([a-z0-9]{1,8})\s*$/i) || [])[1] ? (name.match(/\.([a-z0-9]{1,8})\s*$/i) || [])[1].toLowerCase() : '';
    // 2.9.24: read the picked File through the extension's own Response so the bytes
    // belong to this realm. Firefox throws «Permission denied to access property
    // "constructor"» when a typed array built over the page's ArrayBuffer is sliced
    // (subarray/slice/fromCharCode.apply/btoa), which broke every import.
    let bytes;
    try { bytes = new Uint8Array(await new Response(file).arrayBuffer()); }
    catch (_) { bytes = copyBytes(new Uint8Array(await file.arrayBuffer())); }
    const isPdf = bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
    const isZip = bytes.length > 3 && bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07);
    const isOle = bytes.length > 7 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
    if (isPdf) {
      const text = await pdfToText(bytes, conf);
      if (!String(text).replace(/\s+/g, '').length) throw Error(conf.noTextLayerMessage);
      return { text, format: 'pdf', encoding: '', name };
    }
    if (isZip) {
      const text = await docxToText(bytes);
      if (!String(text).replace(/\s+/g, '').length) throw Error('الملف .docx لا يحتوي نصًا.');
      return { text, format: 'docx', encoding: 'utf-8', name };
    }
    if (isOle || ext === 'doc') throw Error(conf.legacyDocMessage);
    if (isZip || /^(zip|rar|7z|pptx|ppt|xlsx|xls|exe|apk|mp4|mp3|jpg|jpeg|png|gif|webp)$/i.test(ext)) {
      throw Error(conf.unsupportedMessage);
    }
    const decoded = decodeTextBytes(bytes);
    return { text: decoded.text, format: 'txt', encoding: decoded.encoding, name };
  }

  function extractBetween(text, startPatterns, endPatterns) {
    const lower = text.toLowerCase();
    let start = -1;
    let startLen = 0;
    for (const p of startPatterns) {
      const i = lower.indexOf(p.toLowerCase());
      if (i !== -1 && (start === -1 || i < start)) {
        start = i;
        startLen = p.length;
      }
    }
    if (start === -1) return "";
    let from = start + startLen;
    // skip colon / dashes after heading
    while (from < text.length && /[:\-\s]/.test(text[from])) from++;
    let end = text.length;
    for (const p of endPatterns) {
      const i = lower.indexOf(p.toLowerCase(), from);
      if (i !== -1 && i < end) end = i;
    }
    return text.slice(from, end).trim();
  }

  function sectionPatterns(cfg, name) {
    const def = cfg.sections && cfg.sections[name];
    return def && def.start && def.end ? def : { start: [], end: [] };
  }

  function parsePreparationText(raw, fileName, cfg) {
    const conf = cfg || IMPORT_CFG_DEFAULT;
    const text = normalizeText(raw);
    if (!text || text.length < (Number(conf.minTextLength) || 20)) return null;

    const pick = name => extractBetween(text, sectionPatterns(conf, name).start, sectionPatterns(conf, name).end);

    let objectives = pick('objectives');
    if (!objectives) objectives = pick('objectivesAlt');
    const warmUp = pick('warmUp');
    const procedures = pick('procedures');
    const formative = pick('formative');
    const closing = pick('closing');
    const concepts = pick('concepts');
    const homework = pick('homework');
    const comments = pick('comments');

    // Title from filename or first line
    let title = (fileName || '').replace(/\.(pdf|docx?|txt)$/i, '').replace(/[_-]+/g, ' ').trim();
    const firstLine = text.split("\n").map(l => l.trim()).find(l => l.length > 5 && l.length < 80);
    if (firstLine && /lesson|unit|grade|class/i.test(firstLine)) title = firstLine;
    for (const pattern of (conf.titlePatterns || [])) {
      let re; try { re = new RegExp(pattern, 'i'); } catch (_) { continue; }
      const found = text.match(re);
      if (found && found[1]) { title = found[1].trim().slice(0, 80); break; }
    }

    const lesson = {
      id: "file-" + Date.now(),
      unit: "From file",
      name: title || "Imported preparation",
      title: title || "Imported preparation",
      objectives: objectives || "",
      concepts: concepts || "",
      warmUp: warmUp || "",
      procedures: procedures || "",
      formative: formative || "",
      closing: (closing + (homework ? "\n\nHomework:\n" + homework : "")).trim(),
      details: comments || ""
    };

    // If almost nothing was extracted, put whole text into procedures
    const filled = [lesson.objectives, lesson.warmUp, lesson.procedures, lesson.formative, lesson.closing]
      .filter(s => s && s.length > 10).length;
    if (filled === 0 && text.length > 50) {
      lesson.procedures = text.slice(0, Number(conf.fallbackProceduresMax) || 8000);
      lesson.objectives = conf.fallbackObjectivesLine || "See lesson procedures (imported from file).";
    }

    return lesson;
  }

  function splitIntoLessonBlocks(raw, cfg) {
    const conf = cfg || IMPORT_CFG_DEFAULT;
    var text = normalizeText(raw);
    if (!text) return [];
    var re;
    try { re = new RegExp(conf.lessonBlockPattern || IMPORT_CFG_DEFAULT.lessonBlockPattern, 'gi'); }
    catch (_) { re = new RegExp(IMPORT_CFG_DEFAULT.lessonBlockPattern, 'gi'); }
    var matches = [];
    var m;
    while ((m = re.exec(text)) !== null) {
      if (m[0] === "") { re.lastIndex++; continue; }
      matches.push({ index: m.index, num: m[1], title: (m[2] || "").trim(), full: m[0] });
    }
    if (matches.length < 1) {
      return text.length > 50 ? [{ text: text, num: "1", title: "" }] : [];
    }
    var blocks = [];
    for (var i = 0; i < matches.length; i++) {
      var start = matches[i].index;
      var end = i + 1 < matches.length ? matches[i + 1].index : text.length;
      blocks.push({
        text: text.slice(start, end).trim(),
        num: matches[i].num,
        title: matches[i].title,
        index: start
      });
    }
    return blocks;
  }

  function detectUnitFromBlock(blockText, cfg) {
    if (!blockText) return null;
    const conf = cfg || IMPORT_CFG_DEFAULT;
    for (const pattern of (conf.unitPatterns || [])) {
      let m;
      try { m = blockText.match(new RegExp(pattern, 'i')); } catch (_) { continue; }
      if (!m) continue;
      const num = String(m[1] || '').trim();
      if (!num) continue;
      const name = String(m[2] || '').trim().replace(/\s+from\s+.*/i, '').replace(/[\u2013\u2014-].*$/, '').trim();
      return "Unit " + num + (name ? ": " + name : "");
    }
    return null;
  }

  function parseAllLessonsFromText(raw, fileName, cfg) {
    const conf = cfg || IMPORT_CFG_DEFAULT;
    var blocks = splitIntoLessonBlocks(raw, conf);
    var lessons = [];
    var lastUnit = null;
    var themeHits = [];
    var themeNames = conf.themeNames || {};
    // Pre-scan full text for theme headers in order
    var full = normalizeText(raw);
    var tre;
    try { tre = new RegExp(conf.themePattern || IMPORT_CFG_DEFAULT.themePattern, 'gi'); }
    catch (_) { tre = new RegExp(IMPORT_CFG_DEFAULT.themePattern, 'gi'); }
    var tm;
    while ((tm = tre.exec(full)) !== null) {
      if (tm[0] === "") { tre.lastIndex++; continue; }
      var n = tm[1];
      var nm = (tm[2] || tm[3] || themeNames[n] || "").trim().replace(/[\u2013\u2014-].*$/, "").trim();
      if (!nm) nm = themeNames[n] || "";
      themeHits.push({ index: tm.index, unit: "Unit " + n + (nm ? ": " + nm : "") });
    }

    function unitAt(pos) {
      var best = null;
      for (var k = 0; k < themeHits.length; k++) {
        if (themeHits[k].index <= pos) best = themeHits[k].unit;
      }
      return best;
    }

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      var blockText = typeof b === "string" ? b : b.text;
      var L = parsePreparationText(blockText, fileName, conf);
      if (!L) continue;
      var u = detectUnitFromBlock(blockText, conf);
      if (!u && typeof b === "object") u = unitAt(b.index || 0);
      if (!u) u = lastUnit;
      if (!u) {
        // fallback: group by 5
        var themeNum = String(Math.floor(lessons.length / 5) + 1);
        u = "Unit " + themeNum + (themeNames[themeNum] ? ": " + themeNames[themeNum] : "");
      }
      lastUnit = u;
      var num = (typeof b === "object" && b.num) ? b.num : String(lessons.length + 1);
      var title = (typeof b === "object" && b.title) ? b.title : "";
      if (!title) {
        var nm2 = blockText.match(/Lesson\s+Plan\s+\d+\s*[:\-\u2013]?\s*([^\n\r]+)/i);
        title = nm2 ? nm2[1].trim() : "";
      }
      L.id = "file-" + Date.now() + "-" + i;
      L.unit = u;
      L.name = ("Lesson " + num + (title ? " \u2013 " + title : "")).slice(0, 90);
      L.title = L.unit + " / " + L.name;
      L.grade = null; // set below from whole text
      lessons.push(L);
    }

    if (!lessons.length) {
      var one = parsePreparationText(raw, fileName, conf);
      if (one) {
        one.unit = detectUnitFromBlock(raw, conf) || "Unit 1";
        lessons.push(one);
      }
    }
    // Detect grade from document
    var gMatch = null;
    for (const pattern of (conf.gradePatterns || [])) {
      try { gMatch = full.match(new RegExp(pattern, 'i')); } catch (_) { gMatch = null; }
      if (gMatch) break;
    }
    var detectedGrade = "From file";
    if (gMatch) {
      var g = gMatch[1].toLowerCase();
      if (g === "12" || g.indexOf("ثاني") >= 0) detectedGrade = "Grade 12";
      else if (g === "11" || g.indexOf("حادي") >= 0) detectedGrade = "Grade 11";
      else if (g === "10" || g.indexOf("عاشر") >= 0) detectedGrade = "Grade 10";
      else if (g === "9" || g.indexOf("تاسع") >= 0) detectedGrade = "Grade 9";
    }
    lessons.forEach(function (L) { L.grade = detectedGrade; });
    return lessons;
  }

  async function handleFile(file) {
    const status = document.querySelector("#noor-prep-panel .status");
    const setStatus = (msg, ok) => {
      if (status) {
        status.textContent = msg;
        status.style.color = ok === false ? "#c40" : ok === true ? "#0a7" : "#555";
      }
    };
    setStatus("Reading " + file.name + "…");

    try {
      const cfg = await importConfig();
      const read = await textFromFile(file, cfg);
      const text = read.text;

      const lessons = parseAllLessonsFromText(text, file.name, cfg);
      if (!lessons.length) throw new Error("Could not extract lessons from file.");

      fileLessons = lessons;
      fileLesson = lessons[0];

      var unitNames = [];
      var seenU = {};
      lessons.forEach(function (L) {
        if (!seenU[L.unit]) { seenU[L.unit] = true; unitNames.push(L.unit); }
      });
      setStatus(
        "Loaded " + lessons.length + " lessons · " + unitNames.length + " units\\n" +
        unitNames.join(" · "),
        true
      );

      const gradeSel = document.querySelector("#noor-grade");
      const unitSel = document.querySelector("#noor-unit");
      const lessonSel = document.querySelector("#noor-lesson");
      const detectedGrade = (lessons[0] && lessons[0].grade) || "From file";

      function populateFileSelectors() {
        if (!gradeSel || !unitSel || !lessonSel) return;

        // Ensure grade option exists and shows file count
        var optG = null;
        for (var i = 0; i < gradeSel.options.length; i++) {
          if (gradeSel.options[i].value === detectedGrade) { optG = gradeSel.options[i]; break; }
        }
        if (!optG) {
          optG = document.createElement("option");
          optG.value = detectedGrade;
          gradeSel.appendChild(optG);
        }
        optG.textContent = detectedGrade + " (" + fileLessons.length + ")";
        gradeSel.value = detectedGrade;

        // Units from imported file
        unitSel.replaceChildren();
        unitNames.forEach(function (u) {
          var o = document.createElement("option");
          o.value = u;
          o.textContent = u;
          unitSel.appendChild(o);
        });

        function fillLessons() {
          var u = unitSel.value;
          var list = fileLessons.filter(function (L) { return L.unit === u; });
          if (!list.length) list = fileLessons.slice();
          lessonSel.replaceChildren();
          list.forEach(function (L) {
            var o = document.createElement("option");
            o.value = L.id;
            o.textContent = L.name;
            lessonSel.appendChild(o);
          });
        }
        unitSel.onchange = fillLessons;
        fillLessons();
      }
      populateFileSelectors();

      console.log("[Noor] Parsed file lessons", lessons.length, detectedGrade, unitNames, lessons.map(function (L) { return L.unit + " / " + L.name; }));
      return lessons[0];
    } catch (e) {
      console.error(e);
      setStatus("Error: " + e.message, false);
      alert("Could not read file:\n" + e.message);
      return null;
    }
  }

  // ---- Dates / periods ----
  function isoDate(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function parseIso(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function schoolDates(count, fromToday, startIso) {
    const out = [];
    const base = startIso ? parseIso(startIso) : new Date();
    const startK = startIso ? 0 : (fromToday == null ? 1 : fromToday);
    for (let k = startK; out.length < count && k < 400; k++) {
      const x = new Date(base.getFullYear(), base.getMonth(), base.getDate() + k);
      if (x.getDay() === 5 || x.getDay() === 6) continue;
      out.push(isoDate(x));
    }
    return out;
  }
  function buildSchedule(days, n, fromIso) {
    const byClass = new Map();
    const sorted = [...(days || [])].sort((a, b) => (a.date < b.date ? -1 : 1));
    for (const d of sorted) {
      if (fromIso && d.date < fromIso) continue;
      for (const it of d.items || []) {
        if (it.has || !it.tsId) continue;
        const k = (it.level || "") + " / " + (it.section || "");
        if (!byClass.has(k)) byClass.set(k, []);
        const arr = byClass.get(k);
        if (arr.length < n) arr.push({ date: d.date, tsId: it.tsId, period: it.period });
      }
    }
    return byClass;
  }
  function scheduleToPicks(byClass) {
    const byDate = new Map();
    for (const slots of byClass.values()) {
      for (const s of slots) {
        if (!byDate.has(s.date)) byDate.set(s.date, new Set());
        byDate.get(s.date).add(s.tsId);
      }
    }
    return [...byDate.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .slice(0, 20)
      .map(([date, set]) => ({ date, tsIds: [...set] }));
  }

  async function assignDatesAndSave(opts) {
    const periods = Math.max(1, Math.min(15, Number(opts.periods) || 1));
    const doSave = !!opts.save;
    const start = opts.startDate || null;
    const results = [];

    await waitHelper();

    try {
      const ping = await callPage("ping", {}, 4000);
      results.push("cid=" + (ping.cid || "?") + " jq=" + !!ping.hasJq + " dateRow=" + !!ping.hasDateRow);
      if (!ping.cid) {
        results.push("ERROR: course id not found — open Add Preparation from a course page");
        return results;
      }
      if (!ping.hasDateRow) {
        results.push("ERROR: publishdate-1 missing — are you on the preparation form?");
        return results;
      }
    } catch (e) {
      results.push("ping fail: " + e.message);
      return results;
    }

    const skipSet = new Set((opts.skipDates || []).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(String(x))));
    const dates = schoolDates(Math.max(30, periods * 10) + skipSet.size, start ? 0 : 1, start).filter(d => !skipSet.has(d));
    results.push("Querying " + dates.length + " school days from " + (start || "tomorrow"));

    let days = [];
    try {
      const ts = await callPage("timeslots", { dates }, 60000);
      if (ts && ts.error) {
        results.push("Timeslots error: " + ts.error + (ts.cid ? " cid=" + ts.cid : ""));
        return results;
      }
      days = (ts && ts.days) || [];
      const freeCount = days.reduce((n, d) => n + (d.items || []).filter(i => i.tsId && !i.has).length, 0);
      results.push("Days with data: " + days.filter(d => (d.items || []).length).length + ", free slots: " + freeCount);
      if (!freeCount) {
        results.push("No free periods. Does this course have a timetable?");
        return results;
      }
    } catch (e) {
      results.push("Timeslots fail: " + e.message);
      return results;
    }

    const byClass = buildSchedule(days, periods, start || null);
    const usedDates=[...byClass.values()].flat().map(x=>x.date).filter(Boolean).sort();
    if (opts && typeof opts.onDates==='function')opts.onDates(usedDates);
    const picks = scheduleToPicks(byClass);
    if (!picks.length) {
      results.push("Could not build period picks.");
      return results;
    }
    for (const [cls, slots] of byClass.entries()) {
      results.push((cls || "class") + ": " + slots.map(s => s.date + " " + (s.period || s.tsId)).join(" | "));
    }
    results.push("Form rows: " + picks.length);

    try {
      const ap = await callPage("applyPeriods", { picks }, 90000);
      if (ap && ap.error) results.push("applyPeriods: " + ap.error);
      let okN = 0;
      for (const r of (ap && ap.results) || []) {
        results.push(
          "Row " + (r.n || "?") + " " + r.date + ": " +
          (r.ok ? "OK checked=" + r.checked : "FAIL " + (r.reason || "") + " boxes=" + (r.foundBoxes || 0)) +
          (r.week ? " week=" + r.week : "")
        );
        if (r.ok) okN++;
      }
      results.push("Periods applied: " + okN + "/" + ((ap && ap.results) || []).length);
    } catch (e) {
      results.push("Apply periods fail: " + e.message);
    }

    try { await callPage("publishFlags"); } catch (_) {}

    // Multi-select dropdowns (Bloom levels, strategies, educational resources).
    // Choose options offered by Noor only; never replace existing selections.
    try {
      const activeLesson = opts.lesson || {};
      const text = [activeLesson.title,activeLesson.name,activeLesson.objectives,activeLesson.procedures].join(' ').toLowerCase();
      const groups={
        levels: /debate|argue|evaluate|assess|judge|ناقش|تقييم|حجج/.test(text)
          ? ['التقييم','التذكر'] : ['الفهم','التطبيق'],
        strategies: /debate|discussion|discuss|group|collaborat|حوار|نقاش/.test(text)
          ? ['التعلم التعاوني','التعلم التشاركي'] : ['التعلم التعاوني','التعلم بالاكتشاف'],
        resources: ['الكتاب','السبورة التقليدية','الأقلام','جهاز الحاسب']
      };
      const chosen=await callPage('fillMultiChoices',{groups},6000);
      results.push('Dropdowns: '+JSON.stringify(chosen));
      if(!['selected','selected_fallback'].includes(chosen?.levels?.status)){
        results.push('FAIL: لم يُحدّد «المستوى» في نموذج التحضير. أوقف الحفظ حتى يُختار مستوى تعليمي موجود في نور.');
        return results;
      }
      // 2.8.141: strategies and teaching resources must also be filled; never save them empty.
      for(const [field,label] of [['strategies','الاستراتيجيات'],['resources','المصادر التعليمية']]){
        if(!['selected','selected_fallback','already_selected'].includes(chosen?.[field]?.status)&&!(chosen?.[field]?.matched||[]).length){
          results.push('FAIL: لم تُحدَّد «'+label+'» في نموذج التحضير. أوقف الحفظ حتى تُملأ.');
          return results;
        }
      }
    } catch(e) {results.push('Dropdowns: FAIL '+e.message);}

    if (doSave) {
      await new Promise(r => setTimeout(r, 600));
      try {
        const s = await callPage("clickSave");
        results.push("Save: " + (s && s.ok ? "clicked حفظ" : "no button"));
      } catch (e) {
        results.push("Save fail: " + e.message);
      }
    }
    return results;
  }

  async function fillLessonWithDates(lesson, opts) {
    opts = opts || {};
    const status = document.querySelector("#noor-prep-panel .status");
    if (status) {
      setSafeStatusMarkup(status, "Filling lesson…");
      status.style.color = "#0984e3";
    }
    await fillLesson(lesson, { save: false });
    if (status) setSafeStatusMarkup(status, (getSafeStatusMarkup(status) || "") + "<br>Setting dates / periods…");
    const extra = await assignDatesAndSave(opts);
    if (status) {
      setSafeStatusMarkup(status, (getSafeStatusMarkup(status) || "") + "<br><br><b>Dates / periods</b><br>" + extra.join("<br>"));
      status.style.color = extra.some(l => /ERROR|FAIL|fail|error|No free/.test(l)) ? "#c40" : "#0a7";
    }
    console.log("[Noor] dates", extra);
  }

  function normTitle(t) {
    return String(t || "")
      .toLowerCase()
      .replace(/[ً-ْـ]/g, "")
      .replace(/[^\w\u0600-\u06ff\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function matchBankToTree(bankLessons, treeUnits, preferredUnitName) {
    if (!bankLessons || !bankLessons.length || !(treeUnits || []).length) return [];
    const want = normTitle(preferredUnitName || bankLessons[0].unit || "");
    function scoreUnit(name) {
      const tn = normTitle(name);
      if (!want) return 0;
      if (tn === want) return 100;
      if (tn.includes(want) || want.includes(tn)) return 85;
      const ww = want.split(" ").filter((w) => w.length > 2);
      return ww.filter((w) => tn.includes(w)).length * 15;
    }
    let bestU = null, bestS = -1;
    for (const u of treeUnits) {
      const sc = scoreUnit(u.unit) * 10 + (u.lessons || []).length;
      if (sc > bestS) { bestS = sc; bestU = u; }
    }
    if (!bestU) bestU = treeUnits[0];
    const treeLessons = bestU.lessons || [];
    const n = Math.min(bankLessons.length, treeLessons.length);
    const matched = [];
    for (let i = 0; i < n; i++) {
      matched.push({
        bank: bankLessons[i],
        tree: {
          termId: bestU.termId,
          unitId: bestU.unitId,
          unit: bestU.unit,
          lessonId: treeLessons[i].id,
          title: treeLessons[i].title
        },
        score: 1
      });
    }
    return matched;
  }

  async function startBatchUnit(lessonsInUnit, opts) {
    if (!lessonsInUnit || !lessonsInUnit.length) {
      alert("لا توجد دروس في هذه الوحدة.");
      return;
    }
    try { sessionStorage.removeItem("noor_batch"); } catch (_) {}

    if (!isAddPage()) {
      const status0 = document.querySelector("#noor-prep-panel .status");
      if (status0) {
        setSafeStatusMarkup(status0, "Opening Add Preparation…");
        status0.style.color = "#0984e3";
      }
      try {
        sessionStorage.setItem("noor_batch_pending", JSON.stringify({
          bankIds: lessonsInUnit.map((L) => L.id),
          unit: lessonsInUnit[0].unit || "",
          grade: lessonsInUnit[0].grade || "",
          opts: opts
        }));
      } catch (_) {}
      const ok = await goToAddPreparation();
      if (!ok) {
        alert("Could not open Add Preparation automatically.\nOpen it once, then run batch again.");
      }
      return;
    }

    await waitHelper(12000);
    await new Promise((r) => setTimeout(r, 1000));

    const status = document.querySelector("#noor-prep-panel .status");
    if (status) {
      setSafeStatusMarkup(status, "Reading LMS course tree…");
      status.style.color = "#0984e3";
    }

    let tree;
    try {
      tree = await callPage("curriculum", {}, 90000);
    } catch (e) {
      alert("Could not read course tree:\n" + e.message + "\n\nWait until the left tree is fully loaded.");
      return;
    }
    if (!tree || tree.error || !(tree.units || []).length) {
      alert(
        "LMS tree not ready or empty.\n" +
        "Error: " + ((tree && tree.error) || "no units") + "\n" +
        "rootChildren: " + ((tree && tree.rootChildren) || 0) + "\n\n" +
        "Open Add Preparation, expand the tree, then try again."
      );
      return;
    }

    const preferredUnit = lessonsInUnit[0].unit || "";
    const matched = matchBankToTree(lessonsInUnit, tree.units, preferredUnit);
    const unitList = tree.units.map((u) =>
      "• " + u.unit + " (" + (u.lessons || []).length + " lessons)"
    ).join("\n");

    if (!matched.length) {
      alert("Could not pair bank lessons with tree.\n\nTree units:\n" + unitList);
      return;
    }

    const preview = matched.slice(0, 10).map((m, i) =>
      (i + 1) + ". " + (m.bank.name || "").slice(0, 28) + " → " + (m.tree.title || "").slice(0, 28)
    ).join("\n");

    const statusPrev = document.querySelector("#noor-prep-panel .status");
    if (statusPrev) {
      setSafeStatusMarkup(statusPrev, "Batch: " + matched.length + " lessons · periods=" + (opts.periods || 2) + " · auto-save ON<br>" +
        preview.replace(/\n/g, "<br>"));
      statusPrev.style.color = "#0984e3";
    }

    const state = {
      active: true,
      auto: true,
      periods: opts.periods || 2,
      startDate: opts.startDate || schoolDates(1, 1, null)[0],
      cursorDate: opts.startDate || schoolDates(1, 1, null)[0],
      addUrl: location.href,
      index: 0,
      items: matched.map((m) => ({
        bankId: m.bank.id,
        bankName: m.bank.name,
        termId: m.tree.termId,
        unitId: m.tree.unitId,
        lessonId: m.tree.lessonId,
        treeTitle: m.tree.title,
        status: "pending"
      }))
    };
    sessionStorage.setItem("noor_batch", JSON.stringify(state));
    await runBatchStep();
  }

  async function runBatchStep() {
    let state;
    try { state = JSON.parse(sessionStorage.getItem("noor_batch") || "null"); } catch (_) { state = null; }
    if (!state || !state.active) return false;
    if (state.index >= (state.items || []).length) {
      sessionStorage.removeItem("noor_batch");
      alert("Batch complete: all " + state.items.length + " lessons processed.");
      return false;
    }

    const it = state.items[state.index];
    const label = (state.index + 1) + "/" + state.items.length + " – " + (it.bankName || it.treeTitle || "");
    const bank = (typeof SITE_LESSONS !== "undefined" ? SITE_LESSONS : []).concat(fileLessons || []);
    const lesson = bank.find(L => L.id === it.bankId);

    const status = document.querySelector("#noor-prep-panel .status");
    if (status) {
      setSafeStatusMarkup(status, "Batch " + label + "<br>Selecting in tree…");
      status.style.color = "#0984e3";
    }

    if (!isAddPage()) {
      sessionStorage.setItem("noor_batch", JSON.stringify(state));
      const url = state.addUrl || findAddPreparationUrl();
      if (url) location.href = url;
      else await goToAddPreparation();
      return false;
    }

    await waitHelper(12000);
    await new Promise((r) => setTimeout(r, 600));

    let sel;
    try {
      sel = await callPage("selectLesson", {
        termId: it.termId,
        unitId: it.unitId,
        lessonId: it.lessonId,
        title: it.treeTitle
      }, 45000);
    } catch (e) {
      if (status) setSafeStatusMarkup(status, "Select error: " + e.message);
      alert("Tree select failed for:\n" + it.treeTitle + "\n" + e.message);
      return false;
    }
    if (!sel || !sel.ok) {
      alert(
        "Could not select lesson in tree:\n" + it.treeTitle +
        "\nReason: " + ((sel && sel.reason) || "unknown") +
        "\n\nMake sure the course tree is visible and this lesson exists in it."
      );
      return false;
    }
    if (status) {
      setSafeStatusMarkup(status, "Batch " + label + "<br>Selected (" + (sel.method || "") + "): " +
        (sel.title || "") + "<br>Filling…");
    }

    await new Promise((r) => setTimeout(r, 700));

    if (!lesson) {
      alert("Bank content missing for: " + it.bankName);
      return false;
    }

    await fillLesson(lesson, { save: false });
    const extra = await assignDatesAndSave({
      startDate: state.cursorDate,
      periods: state.periods,
      save: false
    });
    if (status) setSafeStatusMarkup(status, "Batch " + label + "<br>" + extra.join("<br>"));

    const used = schoolDates(Math.max(state.periods * 4, 5), 0, state.cursorDate);
    if (used.length) {
      const last = parseIso(used[Math.min(used.length, state.periods) - 1] || used[0]);
      last.setDate(last.getDate() + 1);
      state.cursorDate = isoDate(last);
    }

    if (state.auto) {
      if (status) setSafeStatusMarkup(status, getSafeStatusMarkup(status) + ("<br>Saving…"));
      await new Promise((r) => setTimeout(r, 500));
      try {
        if(!sessionStorage.getItem("noor_batch"))return false;
        const s = await callPage("clickSave");
        if(!sessionStorage.getItem("noor_batch"))return false;
        if (!s || !s.ok) {
          alert("Save button not found. Save manually, then re-open Add Preparation to continue.");
          it.status = "filled";
          sessionStorage.setItem("noor_batch", JSON.stringify(state));
          return false;
        }
      } catch (e) {
        alert("Save failed: " + e.message);
        sessionStorage.setItem("noor_batch", JSON.stringify(state));
        return false;
      }
      it.status = "saved";
      state.index++;
      sessionStorage.setItem("noor_batch", JSON.stringify(state));
      setTimeout(async () => {
        if (!sessionStorage.getItem("noor_batch")) return;
        if (isAddPage()) await runBatchStep();
        else {
          const st2 = JSON.parse(sessionStorage.getItem("noor_batch") || "null");
          const url = (st2 && st2.addUrl) || findAddPreparationUrl();
          if (url) location.href = url;
        }
      }, 3000);
      return true;
    }

    // Fully automatic: always save and continue
    if (status) setSafeStatusMarkup(status, getSafeStatusMarkup(status) + ("<br>Saving…"));
    await new Promise((r) => setTimeout(r, 500));
    try {
      if(!sessionStorage.getItem("noor_batch"))return false;
      const s = await callPage("clickSave");
      if(!sessionStorage.getItem("noor_batch"))return false;
      if (!s || !s.ok) {
        it.status = "filled";
        sessionStorage.setItem("noor_batch", JSON.stringify(state));
        if (status) setSafeStatusMarkup(status, getSafeStatusMarkup(status) + ("<br><span style=color:#c40>Save button not found — stop</span>"));
        return false;
      }
    } catch (e) {
      sessionStorage.setItem("noor_batch", JSON.stringify(state));
      if (status) setSafeStatusMarkup(status, getSafeStatusMarkup(status) + ("<br><span style=color:#c40>Save failed: " + e.message + "</span>"));
      return false;
    }
    it.status = "saved";
    state.index++;
    sessionStorage.setItem("noor_batch", JSON.stringify(state));
    setTimeout(async () => {
      if (!sessionStorage.getItem("noor_batch")) return;
      if (isAddPage()) await runBatchStep();
      else {
        const st2 = JSON.parse(sessionStorage.getItem("noor_batch") || "null");
        const url = (st2 && st2.addUrl) || findAddPreparationUrl();
        if (url) location.href = url;
      }
    }, 3000);
    return true;
  }

  async function fillLesson(lesson, opts) {
    if (!lesson) { alert("لم يتم اختيار درس"); return; }
    opts = opts || {};
    const doSave = !!opts.save;

    const ready = await waitHelper();
    const results = [];

    if (!ready) {
      results.push("Helper: FAIL (CKEditor not reachable)");
    } else {
      try {
        const ping = await callPage("ping", {}, 3000);
        results.push("CKEditor: " + (ping.hasCk ? "yes" : "NO") +
          (ping.editors && ping.editors.length ? " (" + ping.editors.length + " editors)" : ""));
      } catch (e) {
        results.push("Ping: " + e.message);
      }
    }

    try {
      const r = await callPage("setTitle", { text: lesson.title || (lesson.unit + ": " + lesson.name) });
      results.push("Title: " + (r && r.set ? "OK" : "FAIL"));
    } catch (e) { results.push("Title: FAIL " + e.message); }

    try {
      const r = await callPage("setObjective", { text: lesson.objectives || "" });
      results.push("Objectives: " + (r && r.set ? "OK (" + r.len + ", official outcomes selected: " + Number(r.selectedOutcomes||0) + ")" : "FAIL"));
    } catch (e) { results.push("Objectives: FAIL " + e.message); }

    const editorMap = {
      lesson_vocabulary:          toHtml(lesson.concepts),
      description:                toHtml(lesson.warmUp),
      thinking_skills:            toHtml(lesson.procedures),
      formative_assessment:       toHtml(lesson.formative),
      closing_assessment:         toHtml(lesson.closing),
      weekly_study_plan_comments: toHtml(lesson.details || lesson.closing || "")
    };

    try {
      const r = await callPage("fillEditors", { map: editorMap }, 20000);
      results.push("Editors: " + ((r && r.done && r.done.length) ? r.done.join(", ") : "none") +
                   (r && r.error ? " [" + r.error + "]" : ""));
    } catch (e) {
      results.push("Editors: FAIL " + e.message);
    }

    try {
      await callPage("setTextareas", {
        map: {
          lesson_vocabulary: lesson.concepts || "",
          description: lesson.warmUp || "",
          thinking_skills: lesson.procedures || "",
          formative_assessment: lesson.formative || "",
          closing_assessment: lesson.closing || "",
          weekly_study_plan_comments: lesson.details || lesson.closing || "",
          pre_learning: lesson.warmUp || "",
          activities: (lesson.procedures || "").slice(0, 800)
        }
      });
    } catch (_) {}

    try {
      const phrases = (lesson.objectives || "").split(/[;\n•\-\.]/).map(s => s.trim()).filter(s => s.length > 15);
      const r = await callPage("checkOutcomes", { phrases });
      results.push("Outcomes/criteria: " + (r ? r.checked : 0));
    } catch (_) {}

    // 2.9.26: «خطة فصلية» is a field of this form; set it and prove it reads checked.
    let semesterPlan = null;
    try {
      semesterPlan = await callPage("setSemesterPlan", {}, 6000);
      results.push("Semester plan: " + (semesterPlan && semesterPlan.ok ? "OK" : (semesterPlan && semesterPlan.reason === 'field_not_found' ? "absent" : "FAIL")));
    } catch (e) { semesterPlan = { ok: false, reason: 'error:' + e.message }; results.push("Semester plan: FAIL " + e.message); }

    try { await callPage("publishFlags"); } catch (_) {}

    try {
      const strategies = lesson.procedures
        ? ("Strategies / Methods:\n" + String(lesson.procedures).slice(0, 1200))
        : "";
      const materials = lesson.concepts
        ? ("Key vocabulary / concepts:\n" + String(lesson.concepts).slice(0, 800))
        : "";
      const notes = lesson.details || lesson.closing || "";
      const r = await callPage("fillExtraFields", { strategies, materials, notes });
      if (r && r.done && r.done.length) results.push("Extra fields: " + r.done.length);
    } catch (_) {}

    if (doSave) {
      await new Promise(r => setTimeout(r, 600));
      try {
        const s = await callPage("clickSave");
        results.push("Save: " + (s && s.ok ? "clicked حفظ" : "no button"));
        // Never store previously prepared lesson titles across teachers.
      } catch (e) {
        results.push("Save fail: " + e.message);
      }
    }

    const status = document.querySelector("#noor-prep-panel .status");
    if (status) {
      setSafeStatusMarkup(status, results.join("<br>"));
      status.style.color = results.some(r => /FAIL|NO\b/.test(r)) ? "#c40" : "#0a7";
    }
    console.log("[Noor v2.6]", results);
    const required=['Title: OK','Objectives: OK'];
    const ok=required.every(k=>results.some(x=>x.startsWith(k))) &&
      !results.some(x=>/^(?:Title|Objectives|Editors):\s*(?:FAIL|none)/.test(x));
    return {ok,results,semesterPlan};
  }





  function buildHomeworkDraft(lesson) {
    if (!lesson) return null;
    const title = "واجب: " + (lesson.name || lesson.title || "الدرس").replace(/^Lesson\s+\d+\s*[–-]\s*/i, "");
    const vocab = String(lesson.concepts || "")
      .split(/[\n,;•]+/)
      .map(function (s) { return s.replace(/\*+/g, "").trim(); })
      .filter(function (s) { return s.length > 2 && s.length < 40; })
      .slice(0, 8);
    const objs = String(lesson.objectives || "")
      .split(/[\n;•]+/)
      .map(function (s) { return s.replace(/^[\-\d\.\)\s]+/, "").trim(); })
      .filter(function (s) { return s.length > 15; })
      .slice(0, 5);

    const lines = [];
    lines.push(title);
    lines.push("");
    lines.push("أجب عن الأسئلة التالية:");
    lines.push("");

    let n = 1;
    // True/False from objectives
    objs.slice(0, 3).forEach(function (o) {
      lines.push(n + ") صح / خطأ: " + o.slice(0, 120));
      lines.push("   الإجابة النموذجية: (يحددها المعلم)");
      lines.push("");
      n++;
    });
    // MCQ-style from vocabulary
    vocab.slice(0, 4).forEach(function (w, i) {
      const others = vocab.filter(function (x) { return x !== w; }).slice(0, 3);
      while (others.length < 3) others.push("—");
      lines.push(n + ") اختر المعنى / الاستخدام الأنسب لكلمة: **" + w + "**");
      lines.push("   أ) " + w);
      lines.push("   ب) " + others[0]);
      lines.push("   ج) " + others[1]);
      lines.push("   د) " + others[2]);
      lines.push("   الإجابة: أ");
      lines.push("");
      n++;
    });
    if (n === 1) {
      lines.push("1) لخّص أفكار الدرس الرئيسة في 4–5 جمل.");
      lines.push("2) اكتب جملة من إنشائك مستخدماً مفردات الدرس.");
      lines.push("");
    }
    lines.push("---");
    lines.push("من الدرس: " + (lesson.unit || "") + " / " + (lesson.name || ""));
    if (lesson.details) {
      lines.push("");
      lines.push("ملاحظات: " + String(lesson.details).slice(0, 300));
    }
    return {
      title: title.slice(0, 120),
      text: lines.join("\n"),
      lessonId: lesson.id,
      lessonName: lesson.name || lesson.title
    };
  }

  function findHomeworkUrl() {
    const links = Array.from(document.querySelectorAll("a[href]"));
    const prefer = [
      /homework/i, /assignment/i, /e-?task/i, /واجب/, /مهام/
    ];
    for (const re of prefer) {
      for (const a of links) {
        const h = a.getAttribute("href") || "";
        const t = (a.textContent || "").trim();
        if (re.test(h) || re.test(t)) {
          try { return new URL(h, location.href).href; } catch (_) {}
        }
      }
    }
    // common LMS paths
    const cid = (location.href.match(/cid[=:]([^&/]+)/i) || [])[1];
    if (cid) {
      return location.origin + "/teacher/courses/homeworks_index/cid:" + cid;
    }
    return null;
  }

  function findAttachmentUrl() {
    const links = Array.from(document.querySelectorAll("a[href]"));
    const prefer = [/attachment/i, /resource/i, /مرفق/, /مستودع/, /content/i];
    for (const re of prefer) {
      for (const a of links) {
        const h = a.getAttribute("href") || "";
        const t = (a.textContent || "").trim();
        if (re.test(h) || re.test(t)) {
          try { return new URL(h, location.href).href; } catch (_) {}
        }
      }
    }
    const cid = (location.href.match(/cid[=:]([^&/]+)/i) || [])[1];
    if (cid) {
      return location.origin + "/teacher/courses/attachments/cid:" + cid;
    }
    return null;
  }

  function createPanel(lessons) {
    if (document.getElementById("noor-prep-panel")) return;

    // Group: grade -> unit -> lessons
    const byGrade = {};
    lessons.forEach(L => {
      const g = L.grade || "Grade 9";
      const u = L.unit || "General";
      if (!byGrade[g]) byGrade[g] = {};
      if (!byGrade[g][u]) byGrade[g][u] = [];
      byGrade[g][u].push(L);
    });
    const grades = Object.keys(byGrade).sort();

    function noorSetHTML(el, html) {
      const doc = new DOMParser().parseFromString(String(html), "text/html");
      el.replaceChildren(...[...doc.head.childNodes, ...doc.body.childNodes].map(n => document.importNode(n, true)));
    }
    const panel = document.createElement("div");
    panel.id = "noor-prep-panel";
    noorSetHTML(panel, `
      <div class="header" id="noor-drag-handle" title="اسحب لتحريك اللوحة">
        <strong>أدوات نور | دفتر المعلم</strong>
        <span class="hdr-actions">
          <button id="noor-min" type="button" title="تصغير">–</button>
          <button id="noor-close" type="button" title="إغلاق">×</button>
        </span>
      </div>
      <div class="body">
        <div id="noor-selected-current" role="status" aria-live="polite">جارٍ اكتشاف الدرس المحدد في نور…</div>
        <label for="noor-context-semester" class="noor-term-label">الفصل الدراسي</label>
        <select id="noor-context-semester" aria-label="الفصل الدراسي"><option value="">اختر الفصل الدراسي</option><option value="1">الفصل الأول</option><option value="2">الفصل الثاني</option></select>
        <div class="noor-context-bar" id="noor-context-bar" hidden></div>
        <details id="noor-prep-controls" hidden><summary>✎ تعديل بيانات الدرس (عند الحاجة)</summary>
        <p class="hint"></p>
        <label>المادة / Subject</label>
        <input id="noor-subject" type="text" placeholder="تُكتشف من صفحة نور أو أدخل المادة" autocomplete="off">
        <details id="noor-lesson-library"><summary>📁 تحاضيرك المستوردة من ملف (اختياري)</summary>
          <p class="note">لا توجد تحاضير محفوظة مسبقًا في الإضافة. ارفع ملفًا من جهازك أو ولّد تحضيرًا جديدًا باستخدام Gemini.</p>
          <label>الصف</label><select id="noor-grade"></select>
          <label>الوحدة</label><select id="noor-unit"></select>
          <label>الدرس</label><select id="noor-lesson"></select>
        </details>
        <details id="noor-lesson-context"><summary>🎯 الصف والوحدة والدرس للنشاط</summary>
          <label>الصف</label><input id="noor-context-grade" placeholder="مثال: 10">
          <label>الوحدة / Theme</label><input id="noor-context-unit" placeholder="اسم الوحدة أو موضوع الدرس">
          <label>الدرس / Lesson</label><input id="noor-context-lesson" placeholder="عنوان الدرس">
          
          <p class="note">راجع البيانات المكتشفة قبل إنشاء النشاط. يمكنك تعديلها لأي مادة.</p>
        </details>
        <hr class="sep">
        <label>تاريخ البدء وعدد الحصص</label>
        <div style="display:flex;gap:6px;margin-bottom:6px;">
          <input type="date" id="noor-start-date" style="flex:1;padding:6px;border:1px solid #ccc;border-radius:6px;font-size:12px;">
          <input type="number" id="noor-periods" min="1" max="15" value="2" title="عدد الحصص للدرس" style="width:52px;padding:6px;border:1px solid #ccc;border-radius:6px;font-size:12px;">
        </div>
        <input type="hidden" id="noor-autosave" checked>
        <label style="display:flex;align-items:center;gap:8px;font-weight:500;margin-bottom:10px;">
          <input type="checkbox" id="noor-preview" checked style="width:18px;height:18px;">
          معاينة قبل التعبئة
        </label>
        <button id="noor-fill-btn" type="button" style="width:100%;padding:10px;background:#6c5ce7;color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer;margin-bottom:6px;">▶ تعبئة + تواريخ + حفظ</button>
        <button id="noor-fill-dates-btn" type="button" style="display:none">Fill + set dates</button>
        <button id="noor-batch-btn" type="button" style="width:100%;padding:8px;background:#e17055;color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer;">▶ تعبئة الوحدة كاملة (تلقائي)</button>
        <p class="note">يعمل تلقائياً: تعبئة ← توزيع الحصص من تاريخ البدء ← حفظ. الدفعة تنتقل للدرس التالي بعد كل حفظ.</p>
        </details>
        <details class="noor-ai-prep" open><summary>✨ توليد تحضير Gemini</summary>
          <div id="noor-key-setup">
          <p class="note">يرتبط المفتاح بحساب المعلم الذي فتح دفتر المعلم المدرسي في Firefox. لا يُزامَن المفتاح بين الأجهزة؛ وعند توليد التحضير تتصل الإضافة مباشرة بخدمة Google Gemini باستخدام حصة مشروع المعلم نفسه، دون إرسال المفتاح إلى خادم دفتر المعلم. لا تفعّل الفوترة تلقائيًا.</p>
          <p class="note" id="noor-teacher-profile-status" role="status">جارٍ التعرف على حساب المعلم…</p>
          <p class="note">لتفعيل التحضير الذكي لأول مرة: اضغط الزر، سجّل الدخول بحساب Google، أنشئ مفتاح API وانسخه ثم الصقه أدناه. لا تُدخل كلمة مرور Google داخل الإضافة.</p>
          <button type="button" id="noor-open-gemini-setup">🔑 إنشاء مفتاح Gemini</button>
          <p class="note">في Google AI Studio اختر Get API key ثم Create API key، وحدد مشروعًا إذا طُلب منك ذلك. قد تختلف الخيارات حسب الحساب، وقد تتطلب الموافقة على الشروط. استخدام Gemini يخضع لحصة الحساب وخطة الفوترة.</p>
          <details class="noor-key-guide"><summary>📖 دليل خطوة بخطوة للحصول على المفتاح (مجاني)</summary>
            <ol dir="rtl" style="padding-inline-start:20px;line-height:1.7">
              <li>اضغط الزر «🔑 إنشاء مفتاح Gemini» (يفتح موقع Google AI Studio)، وإلا افتح aistudio.google.com/apikey.</li>
              <li>ادخل بحساب Google متاعك (Gmail).</li>
              <li>اضغط «Create API key» (إنشاء مفتاح). كان يطلب منك مشروع، اختار مشروع موجود وإلا «Create API key in new project».</li>
              <li>باش يطلعلك مفتاح طويل يبدأ بـ AIza أو AQ. اضغط على أيقونة النسخ.</li>
              <li>ارجع لنور، الصق المفتاح في خانة «مفتاح Gemini API الشخصي» واضغط «📋 لصق وحفظ المفتاح».</li>
              <li>المفتاح سري، ما تبعثوش لحد. هو محفوظ في متصفحك إنت برك.</li>
            </ol>
            <p class="note">الاستعمال المجاني فيه حد يومي يتجدد كل يوم (حوالي 11 صباحًا بتوقيت عُمان في الشتاء). كان تطلعلك رسالة حد الاستخدام، استنى التجديد وإلا جرّب بعد دقيقة. المحتوى المرسل في الخطة المجانية ممكن تستعملو Google لتحسين خدماتها، ما تحطش بيانات شخصية للطلبة.</p>
            <p class="note" dir="ltr" style="text-align:left"><b>English:</b> 1) Press "Create Gemini key" (opens Google AI Studio) or go to aistudio.google.com/apikey. 2) Sign in with your Google account. 3) Click "Create API key" (pick a project or "Create API key in new project"). 4) Copy the key (starts with AIza or AQ.). 5) Paste it in the "personal Gemini API key" box here and press Save. Keep it private; it stays in your own browser. The free plan has a daily limit that resets daily (about 11am Oman time in winter). Free-plan content may be used by Google to improve its products, so do not include student personal data.</p>
          </details>
          <label for="noor-teacher-gemini-key">مفتاح Gemini API الشخصي</label>
          <input id="noor-teacher-gemini-key" type="password" autocomplete="off" placeholder="ألصق مفتاح Gemini من Google AI Studio (قد يبدأ AQ. أو AIza)" style="width:100%;box-sizing:border-box" />
          <button type="button" id="noor-save-teacher-key">📋 لصق وحفظ المفتاح</button>
          </div>
          <button type="button" id="noor-migrate-teacher-key">نقل مفتاح النسخة القديمة لهذا المعلم (اختياري)</button>
          <button type="button" id="noor-remove-teacher-key">حذف مفتاح هذا المعلم</button>
          <p class="note" id="noor-key-status" aria-live="polite"></p><div id="noor-prep-primary-actions" hidden><button type="button" id="noor-generate-prep">✨ تحضير الدرس</button><button type="button" id="noor-apply-prep" disabled>📋 نسخ التحضير / تعبئته في نور</button></div><p class="note" id="noor-prep-ai-status" aria-live="polite"></p><details id="noor-generated-output" hidden><summary>مراجعة التحضير الناتج</summary><textarea readonly id="noor-generated-preview" rows="8" style="width:100%"></textarea></details></details>
        <details class="noor-ai-section"><summary>🎮 نشاط SCORM (تجريبي)</summary>
          <label>عدد الأسئلة</label><select id="noor-ai-count"><option>5</option><option selected>10</option><option>15</option><option>20</option><option>25</option><option>30</option><option>40</option></select>
          <label>نوع النشاط</label><select id="noor-ai-type"><option value="mixed">متنوع حسب الدرس</option><option value="quiz">اختيار من متعدد</option><option value="matching">مطابقة</option><option value="gap">إكمال الفراغات</option><option value="game">مسابقة تفاعلية</option></select>
          <p class="note">تستخدم هذه الأداة نفس مفتاح Gemini الخاص بالمعلم المرتبط أعلاه، دون مشاركة المفتاح بين حسابات المعلمين. لا ترسل بيانات طلاب لتوليد الأنشطة.</p>
          <button id="noor-ai-generate" type="button" style="width:100%">✨ إنشاء وتنزيل SCORM ZIP باستخدام Gemini</button>
          <p id="noor-ai-progress" class="note" aria-live="polite">يُنشأ ملف SCORM 1.2 محليًا بعد استلام الأسئلة. نوع النشاط في هذه التجربة: اختيار من متعدد.</p>
        </details>
        <details class="noor-att-section"><summary>📎 إرفاق ملف SCORM / PDF</summary>
          <button id="noor-att-btn" type="button">اختيار ملف للإرفاق</button>
          <input type="file" id="noor-att-file" accept=".zip,.scorm,.html,.htm,.pdf,.pptx,.ppt,.docx,.mp4,.webm" style="display:none">
        </details>
        <details class="noor-file-section"><summary>📁 استيراد تحضير من ملف</summary><label>أو تحميل من ملف</label>
        <input type="file" id="noor-file" accept=".txt,text/plain">
        <p class="note">يدعم ملفات txt</p></details>
        <div class="status" style="max-height:160px;overflow:auto;font-size:11px;margin-top:8px;"></div>
      </div>
    `);;
    document.body.appendChild(panel);
    // No badges or previous preparations are retained in the extension.

    // Restore last position if any
    try {
      const pos = JSON.parse(sessionStorage.getItem("noor_panel_pos") || "null");
      if (pos && typeof pos.left === "number" && typeof pos.top === "number") {
        panel.style.right = "auto";
        panel.style.left = pos.left + "px";
        panel.style.top = pos.top + "px";
      }
    } catch (_) {}

    // Drag by header (mouse + touch)
    (function enableDrag() {
      const handle = panel.querySelector("#noor-drag-handle");
      if (!handle) return;
      let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
      const savePos = () => {
        try {
          const r = panel.getBoundingClientRect();
          sessionStorage.setItem("noor_panel_pos", JSON.stringify({ left: r.left, top: r.top }));
        } catch (_) {}
      };
      const onDown = (e) => {
        if (e.target.closest("button")) return;
        dragging = true;
        const rect = panel.getBoundingClientRect();
        panel.style.right = "auto";
        panel.style.left = rect.left + "px";
        panel.style.top = rect.top + "px";
        startX = e.clientX;
        startY = e.clientY;
        origLeft = rect.left;
        origTop = rect.top;
        e.preventDefault();
      };
      const onMove = (e) => {
        if (!dragging) return;
        let nx = origLeft + (e.clientX - startX);
        let ny = origTop + (e.clientY - startY);
        const maxX = window.innerWidth - panel.offsetWidth - 4;
        const maxY = window.innerHeight - 40;
        nx = Math.max(4, Math.min(maxX, nx));
        ny = Math.max(4, Math.min(maxY, ny));
        panel.style.left = nx + "px";
        panel.style.top = ny + "px";
      };
      const onUp = () => {
        if (dragging) { dragging = false; savePos(); }
      };
      handle.addEventListener("mousedown", onDown);
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      handle.addEventListener("touchstart", (e) => {
        if (e.target.closest("button")) return;
        const touch = e.touches[0];
        const rect = panel.getBoundingClientRect();
        panel.style.right = "auto";
        panel.style.left = rect.left + "px";
        panel.style.top = rect.top + "px";
        dragging = true;
        startX = touch.clientX;
        startY = touch.clientY;
        origLeft = rect.left;
        origTop = rect.top;
      }, { passive: true });
      window.addEventListener("touchmove", (e) => {
        if (!dragging) return;
        if (e.cancelable) e.preventDefault();
        const touch = e.touches[0];
        let nx = origLeft + (touch.clientX - startX);
        let ny = origTop + (touch.clientY - startY);
        const maxX = window.innerWidth - panel.offsetWidth - 4;
        const maxY = window.innerHeight - 40;
        nx = Math.max(4, Math.min(maxX, nx));
        ny = Math.max(4, Math.min(maxY, ny));
        panel.style.left = nx + "px";
        panel.style.top = ny + "px";
        panel.style.right = "auto";
        panel.style.bottom = "auto";
      }, { passive: false });
      window.addEventListener("touchend", onUp);
    })();

    // Open AI website only after an explicit user click. Never send Noor data automatically.
    function makeActivityPrompt() {
      const lesson = currentLesson();
      const grade = panel.querySelector('#noor-context-grade').value.trim() || panel.querySelector('#noor-grade').value;
      const unit = panel.querySelector('#noor-context-unit').value.trim() || panel.querySelector('#noor-unit').value;
      const title = panel.querySelector('#noor-context-lesson').value.trim() || panel.querySelector('#noor-lesson').selectedOptions[0]?.textContent || '';
      const subject = panel.querySelector('#noor-subject').value.trim() || 'Not specified';
      const count = Number(panel.querySelector('#noor-ai-count').value);
      const kind = panel.querySelector('#noor-ai-type').selectedOptions[0]?.textContent || 'متنوع';
      return `Act as an expert instructional designer for the Omani school curriculum. Subject: ${subject}. Create a complete, age-appropriate, engaging interactive learning activity.\nGrade/level: ${grade}\nTheme or unit: ${unit}\nLesson: ${title}\nActivity format: ${kind}\nExactly ${count} scored questions.\nLearning objectives: ${lesson?.objectives || 'Infer carefully from the given lesson title; do not invent textbook facts.'}\nLesson content: ${(lesson?.procedures || '').slice(0,2200)}\nRequirements: Match the grade and specific lesson, vary difficulty, use accurate English, provide immediate answer feedback and a brief explanation, responsive mobile-first interface, accessible controls, and a final score. Include Arabic support only for brief explanations where useful. Avoid repetition and off-topic questions. Provide a complete downloadable self-contained HTML activity first, then explain how to package it as SCORM 1.2 with imsmanifest.xml and LMSInitialize/LMSSetValue/LMSCommit/LMSFinish for score and completion. If direct ZIP generation is available, provide a valid SCORM 1.2 ZIP package ready to upload to the LMS. Do not claim SCORM compatibility without a valid manifest and runtime integration.`;
    }
    // ZIP stored entries (no external CDN, works offline after Gemini responds).
    function makeZip(entries) {
      const enc=new TextEncoder(), parts=[], central=[]; let offset=0;
      const u16=(n)=>[n&255,(n>>>8)&255],u32=(n)=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
      const crcTable=makeZip.table||(makeZip.table=Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=n&1?(0xedb88320^(n>>>1)):(n>>>1);return n>>>0;}));
      const crc=(bytes)=>{let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
      for(const [name,content] of entries){const filename=enc.encode(name),data=enc.encode(content),check=crc(data),len=data.length;
        const local=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x800),...u16(0),...u16(0),...u16(0),...u32(check),...u32(len),...u32(len),...u16(filename.length),...u16(0),...filename]);
        parts.push(local,data);
        central.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x800),...u16(0),...u16(0),...u16(0),...u32(check),...u32(len),...u32(len),...u16(filename.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset),...filename]));offset+=local.length+len;
      }
      const centralLength=central.reduce((n,a)=>n+a.length,0), end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(central.length),...u16(central.length),...u32(centralLength),...u32(offset),...u16(0)]);
      return new Blob([...parts,...central,end],{type:'application/zip'});
    }
    function makeScorm(data){
      const escapeXml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
      const manifest=`<?xml version="1.0" encoding="UTF-8"?><manifest identifier="NOOR_GEMINI_SCORM" version="1.0" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata><organizations default="ORG1"><organization identifier="ORG1"><title>${escapeXml(data.title)}</title><item identifier="ITEM1" identifierref="RES1"><title>${escapeXml(data.title)}</title></item></organization></organizations><resources><resource identifier="RES1" type="webcontent" adlcp:scormtype="sco" href="index.html"><file href="index.html"/><file href="questions.json"/></resource></resources></manifest>`;
      const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Interactive activity</title><style>body{font:16px system-ui,sans-serif;background:#eef5fb;color:#172b43;margin:0;padding:15px}.app{max-width:650px;margin:auto;background:white;border-radius:16px;padding:20px;box-shadow:0 4px 22px #0001}button{display:block;width:100%;margin:9px 0;padding:13px;border:1px solid #b8cbd9;border-radius:10px;background:#f5faff;text-align:left;font:inherit}button:disabled{opacity:.8}.next{background:#1558a4;color:white;text-align:center}#feedback{margin-top:12px;line-height:1.6}h1{font-size:23px}</style></head><body><div class="app"><h1 id="title">Activity</h1><p id="progress"></p><h2 id="question"></h2><div id="choices"></div><div id="feedback" aria-live="polite"></div><button id="next" class="next" hidden>Next</button></div><script src="questions.js"></`+`script><script src="runtime.js"></`+`script></body></html>`;
      const runtime=`(function(){'use strict';const d=window.ACTIVITY_DATA;let i=0,score=0,answered=false;const el=id=>document.getElementById(id);let api=null,w=window;for(let n=0;n<10&&w;n++){try{if(w.API){api=w.API;break;}if(w.parent===w)break;w=w.parent;}catch(e){break;}}try{if(api)api.LMSInitialize('');}catch(e){}function save(){if(!api)return;try{api.LMSSetValue('cmi.core.score.raw',String(Math.round(score*100/d.questions.length)));api.LMSSetValue('cmi.core.score.min','0');api.LMSSetValue('cmi.core.score.max','100');api.LMSSetValue('cmi.core.lesson_status','completed');api.LMSCommit('');}catch(e){}}function draw(){answered=false;el('feedback').textContent='';el('next').hidden=true;el('title').textContent=d.title;el('progress').textContent='Question '+(i+1)+' / '+d.questions.length;const q=d.questions[i];el('question').textContent=q.question;el('choices').replaceChildren();q.options.forEach((option,n)=>{const b=document.createElement('button');b.textContent=String.fromCharCode(65+n)+'. '+option;b.onclick=()=>{if(answered)return;answered=true;if(n===q.correct)score++;for(const c of el('choices').children)c.disabled=true;el('feedback').textContent=(n===q.correct?'Correct! ':'Correct answer: '+q.options[q.correct]+'. ')+q.explanation;el('next').hidden=false;el('next').textContent=i===d.questions.length-1?'Show results':'Next question';};el('choices').appendChild(b);});}el('next').onclick=()=>{i++;if(i>=d.questions.length){save();el('question').textContent='Finished!';el('progress').textContent='Score: '+score+' / '+d.questions.length;el('choices').replaceChildren();el('feedback').textContent='Your score has been submitted to the LMS when available.';el('next').hidden=true;try{if(api)api.LMSFinish('');}catch(e){}}else draw();};window.addEventListener('pagehide',()=>{try{if(api)api.LMSFinish('');}catch(e){}});draw();})();`;
      return makeZip([['imsmanifest.xml',manifest],['index.html',html],['questions.js','window.ACTIVITY_DATA='+JSON.stringify(data).replace(/</g,'\\u003c')+';'],['runtime.js',runtime]]);
    }
    panel.querySelector('#noor-ai-generate').addEventListener('click',async()=>{
      const button=panel.querySelector('#noor-ai-generate'),status=panel.querySelector('#noor-ai-progress');
      const {id,key}=await teacherProfile.read();if(!id||!key){status.textContent='اربط حسابك واحفظ مفتاح Gemini لهذا المعلم أولًا.';return;}
      if(panel.querySelector('#noor-ai-type').value!=='quiz'){status.textContent='الإصدار التجريبي يولد اختيارًا من متعدد فقط؛ غيّر نوع النشاط.';return;}
      button.disabled=true;status.textContent='جارٍ إنشاء الأسئلة بواسطة Gemini...';
      try{const result=await browser.runtime.sendMessage({type:'NOOR_GEMINI_GENERATE',count:Number(panel.querySelector('#noor-ai-count').value),prompt:makeActivityPrompt()});
        if(!result?.ok)throw Error(result?.error||'تعذر الاتصال بخدمة Gemini');
        status.textContent='تم إنشاء '+result.data.questions.length+' سؤالًا. جارٍ تجهيز SCORM ZIP...';
        const blob=makeScorm(result.data),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='noor-scorm-gemini-'+Date.now()+'.zip';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
        status.textContent='تم إعداد ملف SCORM 1.2. تحقق من تنزيل ZIP، ثم اختبره على نور قبل نشره.';
      }catch(e){status.textContent='تعذر الإنشاء: '+String(e.message||e);}finally{button.disabled=false;}
    });

    // Detect the actual selected Noor tree item, not the bundled lesson bank.
    // A tree click is remembered only when it is on a lesson item.
    let lastTreeLesson = null;
    const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
    // Noor uses lesson badges for Arabic titles (e.g. "1-3 الشيفرة الجينية")
    // and some English courses label entire units as lessons.
    const lessonPattern = /(?:\bLesson\s*\d+\b|\bدرس\s*\d+\b|(?:^|\s)\d+\s*[-–.]\s*\d+(?:\s|$)|^Starter$)/i;
    const treeLesson = el => {
      if (!el || el.closest('#noor-prep-panel')) return null;
      const node = el.closest('a, li, [role="treeitem"], .jstree-anchor, .jstree-node, .tree-node, span');
      if (!node) return null;
      const label = node.closest('li, [role="treeitem"], .jstree-node, .tree-node') || node.parentElement || node;
      // Read the actual row, not the small purple "درس" badge clicked by the user.
      const row = clean([...label.childNodes].filter(n=>n.nodeType===3 || (n.nodeType===1 && !n.matches?.('ul,ol'))).map(n=>n.textContent||'').join(' '));
      const own = clean(node.innerText || node.textContent);
      const badge = [...label.querySelectorAll('span,small,b,em,strong')]
        .some(x => /^(?:درس|Lesson)$/i.test(clean(x.innerText || x.textContent)));
      const strip = t => clean(t.replace(/^(?:درس|Lesson)\s*/i,'').replace(/\s*(?:درس|Lesson)$/i,''));
      const candidates = [strip(own), strip(row)].filter(t => t && !/^(?:درس|Lesson)$/i.test(t) && t.length <= 150);
      const text = candidates.find(t => lessonPattern.test(t)) || (badge ? candidates.find(t => t !== 'درس') : '');
      if (!text || (!badge && !lessonPattern.test(text))) return null;
      if (/^(?:فصل|Semester|Chapter|وحدة|كتاب|Book)\b/i.test(text)) return null;
      const match = text.match(/(?:Unit\s*\d+\s*:\s*[^:]+?)\s*:\s*Lesson\s*\d+/i);
      let unit = match ? clean(match[0].replace(/\s*:\s*Lesson\s*\d+.*/i,'')) : '';
      let semester='';
      let ancestor=label.closest('li,[role=treeitem],.jstree-node,.tree-node');
      for(let depth=0;ancestor&&depth<6;depth++){
        ancestor=ancestor.parentElement?.closest('li,[role=treeitem],.jstree-node,.tree-node');
        if(!ancestor)break;
        const name=clean(ancestor.querySelector(':scope > a,:scope > .jstree-anchor,:scope > .tree-label')?.textContent||'');
        if(!name)continue;
        if(!unit&&/^(?:unit|theme|الوحدة|وحدة)/i.test(name))unit=name.replace(/\s*(?:وحدة|Unit)$/i,'').trim();
        if(!semester&&/الفصل\s*(?:الدراسي\s*)?(?:الاول|الأول|الثاني)/.test(name))semester=/الثاني/.test(name)?'2':'1';
      }
      return {text,unit,semester};
    };
    document.addEventListener('click', event => {
      const selected = treeLesson(event.target);
      if (selected) { lastTreeLesson = selected; setTimeout(updateContextBar, 120); }
    }, true);
    function detectNoorContext() {
      const main = document.querySelector('main') || document.body;
      const text = clean(main.innerText.slice(0, 18000));
      const pick = patterns => {for (const re of patterns) {const m=text.match(re);if(m?.[1])return clean(m[1]).slice(0,120);}return '';};
      const header = [...document.querySelectorAll('h1,h2,h3,h4,.page-title,.breadcrumb, .course-title')]
        .map(n=>clean(n.innerText)).filter(Boolean).join(' | ');
      const courseText = (header + ' | ' + text.slice(0,450)).replace(/#noor-prep-panel/g,'');
      let subject = pick([/(?:المادة|اسم المادة|Subject)\s*[:：]\s*([^|\n]{2,65})/i]);
      if (!subject) {
        const m = courseText.match(/(?:اللغة\s+الإنجليزية|اللغة\s+الانجليزية|English\s+Language|الرياضيات|Mathematics|العلوم|Science|اللغة\s+العربية|Arabic|التربية\s+الإسلامية|الأحياء|أحياء|Biology|الفيزياء|Physics|الكيمياء|Chemistry|الجغرافيا|التاريخ|الدراسات\s+الاجتماعية|تقنية\s+المعلومات)/i);
        if (m) subject = m[0];
      }
      let grade = pick([/(?:الصف|Grade|Class)\s*[:：]?\s*(العاشر|الحادي عشر|الثاني عشر|التاسع|الثامن|السابع|السادس|الخامس|الرابع|الثالث|الثاني|الأول|\d{1,2})/i]);
      if (!grade) {const m=courseText.match(/(?:صف\s*(?:عاشر|تاسع|ثامن|سابع|سادس|خامس|رابع|ثالث|ثاني|أول)|Grade\s*\d{1,2})/i);if(m)grade=m[0];}
      // Prefer the course book heading over generic page notices such as "الصفوف 1-12".
      const bookLabel = [...document.querySelectorAll('main *, body *')]
        .filter(el => el.children.length < 5 && /(?:عرض الشجرة|Book|كتاب)/i.test(clean(el.innerText || '')))
        .map(el => clean(el.innerText || '')).find(t => t.length < 180 && /(?:صف|Grade)/i.test(t)) || '';
      // Prefer the book node and explicit grade labels; never infer grade from a lesson number.
      const gradeSource = bookLabel || courseText;
      const courseBookNodes = [...document.querySelectorAll('main *, body *')]
        .filter(el => el.children.length < 5)
        .map(el => clean(el.innerText || ''))
        .filter(t => t.length > 8 && t.length < 190 && /(?:عرض الشجرة|Book|كتاب)/i.test(t));
      const courseBookText = courseBookNodes.find(t => /(?:صف|الصف|Grade)\s*(?:ال)?(?:ثاني\s*عشر|حادي\s*عشر|[1-9]|1[0-2])/i.test(t)) || bookLabel;
      // Support Arabic ordinal grades both with and without definite articles, and with optional spaces.
      const explicitGrade = (courseBookText || courseText).match(/(?:الصف|صف)\s+(?:(?:ال)?ثاني\s+(?:ال)?عشر|(?:ال)?حادي\s+(?:ال)?عشر|(?:ال)?عاشر|(?:ال)?تاسع|(?:ال)?ثامن|(?:ال)?سابع|(?:ال)?سادس|(?:ال)?خامس|(?:ال)?رابع|(?:ال)?ثالث|(?:ال)?ثاني|(?:ال)?أول|1[0-2]|[1-9])(?=\s|[-–.)،]|$)/i);
      const explicitGradeNumber = explicitGrade ? (explicitGrade[0].match(/ثاني\s+(?:ال)?عشر/) ? '12' : explicitGrade[0].match(/حادي\s+(?:ال)?عشر/) ? '11' : '') : '';

      // Arabic book labels can say "صف ثاني عشر" (without definite article).
      const gradeWords = {'أول':1,'ثاني':2,'ثالث':3,'رابع':4,'خامس':5,'سادس':6,'سابع':7,'ثامن':8,'تاسع':9,'عاشر':10};
      const bookGrade = gradeSource.match(/(?:الصف|صف)\s+(?:ال)?(حادي\s+عشر|ثاني\s+عشر|عاشر|تاسع|ثامن|سابع|سادس|خامس|رابع|ثالث|ثاني|أول)(?!\S)/i);
      let exactBookGrade = '';
      if (bookGrade) {
        const v=bookGrade[1].replace(/\s+/g,' ').trim();
        exactBookGrade = v==='حادي عشر'?'Grade 11':v==='ثاني عشر'?'Grade 12':('Grade '+(gradeWords[v]||10));
      }

      const arGrade = gradeSource.match(/(?:صف|الصف)\s*(?:ال)?\s*(الثاني\s*عشر|الحادي\s*عشر|عاشر|تاسع|ثامن|سابع|سادس|خامس|رابع|ثالث|ثاني|أول|العاشر|التاسع|الثامن|السابع|السادس|الخامس|الرابع|الثالث|الثاني|الأول)/i);
      const enGrade = gradeSource.match(/Grade\s*(1[0-2]|[1-9])\b/i);
      if (arGrade) grade = arGrade[1]; else if (enGrade) grade = enGrade[1];
      const gradeMap={'الثاني عشر':'12','الحادي عشر':'11','عاشر':'10','العاشر':'10','تاسع':'9','التاسع':'9','ثامن':'8','الثامن':'8','سابع':'7','السابع':'7','سادس':'6','السادس':'6','خامس':'5','الخامس':'5','رابع':'4','الرابع':'4','ثالث':'3','الثالث':'3','ثاني':'2','الثاني':'2','أول':'1','الأول':'1'};
      for(const [word,num] of Object.entries(gradeMap))if(grade.includes(word)){grade='Grade '+num;break;}
      if (/^\d{1,2}$/.test(grade))grade='Grade '+grade;
      if (exactBookGrade) grade=exactBookGrade;
      // Avoid the old substring bug: "ثاني عشر" was reduced to "ثاني" -> Grade 2.
      if (explicitGradeNumber) grade='Grade '+explicitGradeNumber;
      if (explicitGrade && !explicitGradeNumber) {
        const raw=explicitGrade[0].replace(/^(?:الصف|صف)\s+/,'').replace(/^ال/,'').trim();
        const gradeOrdinals={أول:1,ثاني:2,ثالث:3,رابع:4,خامس:5,سادس:6,سابع:7,ثامن:8,تاسع:9,عاشر:10};
        if (gradeOrdinals[raw]) grade='Grade '+gradeOrdinals[raw];
        else if (/^(?:1[0-2]|[1-9])$/.test(raw))grade='Grade '+raw;
      }
      // If the book grade is missing, do not accept grade extracted from lesson numbering.
      if (!explicitGrade && !exactBookGrade && !/Grade\s*(?:1[0-2]|[1-9])\b/i.test(header)) grade='';
      if (!subject) {
        const sm=(courseBookText+' '+header).match(/الأحياء|أحياء|Biology|الفيزياء|Physics|الكيمياء|Chemistry|اللغة\s+العربية|اللغة\s+الإنجليزية|الرياضيات|العلوم|التربية\s+الإسلامية/i);
        if(sm)subject=sm[0];
      }
      const active = [...document.querySelectorAll('#jstree_node_tree [aria-selected="true"], #jstree_node_tree .jstree-clicked, #jstree_node_tree .jstree-wholerow-clicked')]
        .map(el=>treeLesson(el)).find(Boolean);
      const selected = lastTreeLesson || active;
      let unit = '',lesson = '';
      if (selected) {
        lesson = selected.text;
        unit = selected.unit || (selected.text.match(/Unit\s*\d+\s*:\s*[^:]+/i)||[])[0] || '';
        if(!unit) {
          const ancestor = [...document.querySelectorAll('[role="treeitem"],li,.jstree-node')].find(el=>el.contains(document.activeElement));
          const m=clean(ancestor?.parentElement?.innerText).match(/Unit\s*\d+\s*:\s*[^:]+/i);
          if(m)unit=m[0];
        }
      }
      // Highest-priority grade source: exact course book label, never a lesson number.
      // Match full Arabic compound ordinals BEFORE simple ordinals (ثاني عشر != ثاني).
      const bookHeading = courseBookNodes.find(t => /(?:عرض الشجرة|Book|كتاب)/i.test(t) && /(?:صف|الصف|Grade)/i.test(t)) || bookLabel;
      const fullArabicGrade = bookHeading.match(/(?:الصف|صف)\s+(?:(?:ال)?(ثاني|حادي)\s+(?:ال)?عشر|(?:ال)?(عاشر|تاسع|ثامن|سابع|سادس|خامس|رابع|ثالث|ثاني|أول))(?![\p{L}])/iu);
      const numericBookGrade = bookHeading.match(/(?:Grade|الصف|صف)\s*[:：]?\s*(1[0-2]|[1-9])(?=\D|$)/i);
      if (fullArabicGrade) {
        const compound = fullArabicGrade[1];
        const single = fullArabicGrade[2];
        if (compound) grade = 'Grade ' + (compound === 'ثاني' ? 12 : 11);
        else grade = 'Grade ' + ({أول:1,ثاني:2,ثالث:3,رابع:4,خامس:5,سادس:6,سابع:7,ثامن:8,تاسع:9,عاشر:10}[single] || '');
      } else if (numericBookGrade) grade = 'Grade ' + numericBookGrade[1];
      // Fallback for Noor book headings with no spaces around punctuation.
      if (/صف\s+(?:ال)?ثاني\s+(?:ال)?عشر/.test(bookHeading)) grade = 'Grade 12';
      if (/صف\s+(?:ال)?حادي\s+(?:ال)?عشر/.test(bookHeading)) grade = 'Grade 11';
      const values=[['noor-subject',subject],['noor-context-grade',grade],['noor-context-unit',unit],['noor-context-lesson',lesson]];
      for(const [id,value] of values){const field=panel.querySelector('#'+id);if(field && value && (id==='noor-context-lesson'||id==='noor-context-unit'||id==='noor-context-grade'||id==='noor-subject'||!field.value.trim()))field.value=value;}
      return Boolean(subject && grade && lesson);
    }
    const contextBar=panel.querySelector('#noor-context-bar');
    const selectedCurrent=panel.querySelector('#noor-selected-current');
    const semesterSel=panel.querySelector('#noor-context-semester');
    const field=id=>panel.querySelector('#'+id);
    let lastContextUrl=location.href;
    let lastSourceSignature='';
    let semesterManuallySet=false;
    let contextSequence=0;
    semesterSel.addEventListener('change',()=>{semesterManuallySet=true;refreshCurrentDisplay();});
    const semesterFromText=txt=>{
      if(/(?:الفصل\s*(?:الدراسي\s*)?(?:الأول|الاول|1)|(?:first|1st)\s*(?:semester|term)|semester\s*(?:1|one)|term\s*1)/i.test(txt))return '1';
      if(/(?:الفصل\s*(?:الدراسي\s*)?(?:الثاني|2)|(?:second|2nd)\s*(?:semester|term)|semester\s*(?:2|two)|term\s*2)/i.test(txt))return '2';
      return '';
    };
    function refreshCurrentDisplay(){
      const subject=field('noor-subject').value.trim(),grade=field('noor-context-grade').value.trim();
      const unit=field('noor-context-unit').value.trim(),lesson=field('noor-context-lesson').value.trim();
      const term=semesterSel.value==='1'?'الفصل الأول':semesterSel.value==='2'?'الفصل الثاني':'اختر الفصل الدراسي';
      selectedCurrent.replaceChildren();
      const line=document.createElement('strong');line.textContent=lesson||'اختر درسًا من شجرة نور أولًا';
      const small=document.createElement('small');small.textContent=[subject,grade,term,unit].filter(Boolean).join(' · ');
      selectedCurrent.append(line,small);
      contextBar.textContent=[subject,grade,term,unit,lesson].filter(Boolean).join(' · ');
    }
    function refreshLessonContext(){
      if(location.href!==lastContextUrl){lastContextUrl=location.href;lastTreeLesson=null;lastSourceSignature='';semesterManuallySet=false;}
      const active=[...document.querySelectorAll('#jstree_node_tree .jstree-clicked,#jstree_node_tree [aria-selected="true"],#jstree_node_tree .jstree-wholerow-clicked')]
        .map(el=>treeLesson(el)).find(Boolean);
      if(active && (!lastTreeLesson||active.text!==lastTreeLesson.text))lastTreeLesson=active;
    }
    async function updateContextBar(){
      const sequence=++contextSequence;
      refreshLessonContext();
      detectNoorContext();
      refreshCurrentDisplay();
      // Main-world jsTree exposes the selected leaf and all ancestor titles,
      // including the term and unit. It is more reliable than text scraping.
      try{
        if(!pageReady)await waitHelper(1200);
        const result=await callPage('activeTreeLesson',{},2600);
        if(sequence!==contextSequence)return;
        if(result?.ok&&result.lesson){
          const signature=[result.nodeId||'',result.lesson,result.unit,result.semester].join('|');
          if(signature!==lastSourceSignature){
            field('noor-context-lesson').value=result.lesson;
            if(result.unit)field('noor-context-unit').value=result.unit;
            if(result.semester){semesterSel.value=result.semester;semesterManuallySet=false;}
            lastSourceSignature=signature;
          }
        }else if(lastTreeLesson){
          if(lastTreeLesson.text)field('noor-context-lesson').value=lastTreeLesson.text;
          if(lastTreeLesson.unit)field('noor-context-unit').value=lastTreeLesson.unit;
          if(lastTreeLesson.semester&&!semesterManuallySet)semesterSel.value=lastTreeLesson.semester;
        }
      }catch(_){
        // Content-world click detection remains available when jsTree loads slowly.
      }
      if(!semesterManuallySet&&!semesterSel.value){
        const tree=document.querySelector('#jstree_node_tree');
        const navText=clean((tree?.querySelector('.jstree-clicked')?.closest('li')?.parentElement?.innerText)||'');
        const guessed=semesterFromText(navText);
        if(guessed)semesterSel.value=guessed;
      }
      refreshCurrentDisplay();
      const needsCorrection=!field('noor-context-lesson').value.trim()||!field('noor-context-unit').value.trim()||!field('noor-context-grade').value.trim()||!field('noor-subject').value.trim();
      panel.querySelector('#noor-prep-controls').hidden=!needsCorrection;
      if(needsCorrection)panel.querySelector('#noor-lesson-context').open=true;
    }
    void updateContextBar();
    // Tree click detection should work both on purple درس badges and on a jsTree anchor.
    document.addEventListener('click',event=>{
      if(event.target.closest?.('#noor-prep-panel'))return;
      const treeClick=event.target.closest?.('#jstree_node_tree');
      const clickedLesson=treeLesson(event.target);
      if(treeClick&&!clickedLesson){
        lastTreeLesson=null;
        panel.querySelector('#noor-context-lesson').value='';
      }
      if(treeClick||clickedLesson){
        setTimeout(()=>void updateContextBar(),160);
        setTimeout(()=>void updateContextBar(),700);
      }
    },false);
    const contextObserver=new MutationObserver(mutations=>{
      if(!mutations.some(m=>!m.target.closest?.('#noor-prep-panel')&&!m.target.closest?.('#stnNoorWidget')))return;
      clearTimeout(contextTimer);contextTimer=setTimeout(()=>void updateContextBar(),400);
    });
    let contextTimer;
    contextObserver.observe(document.querySelector('#jstree_node_tree')||document.querySelector('main')||document.body,
      {childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-selected']});
    ['noor-subject','noor-context-grade','noor-context-unit','noor-context-lesson'].forEach(id=>{
      field(id).addEventListener('change',()=>refreshCurrentDisplay());
    });
    const refreshDelayed=[900,2100,4400];refreshDelayed.forEach(ms=>setTimeout(()=>void updateContextBar(),ms));
    const teacherKeyInput=panel.querySelector('#noor-teacher-gemini-key');
    const keyStatus=panel.querySelector('#noor-key-status');
    const validTeacherKey=key=>teacherProfile.validKey(key);
    const teacherProfile=window.NOOR_TEACHER_PROFILE;
    const profileStatus=panel.querySelector('#noor-teacher-profile-status');
    let currentTeacherId='';
    async function refreshTeacherProfile(){
      try{
        const {id,key}=await teacherProfile.read();
        currentTeacherId=id;
        const ready=Boolean(id&&key&&validTeacherKey(key));
        teacherKeyInput.value='';
        panel.querySelector('#noor-key-setup').hidden=ready;
        panel.querySelector('#noor-prep-primary-actions').hidden=!ready;
        profileStatus.textContent=id?'':'افتح دفتر المعلم المدرسي بحسابك أولًا لربط المفتاح.';
        keyStatus.textContent=ready?'':'لم يتم حفظ مفتاح Gemini لهذا المعلم بعد.';
      }catch(e){teacherKeyInput.value='';profileStatus.textContent='تعذر قراءة حساب المعلم.';}
    }
    void refreshTeacherProfile();
    api.storage.onChanged.addListener((changes,area)=>{
      if(area==='local' && (changes.stnActiveTeacherId || (currentTeacherId&&changes['stnGeminiKey:'+currentTeacherId])))
        void refreshTeacherProfile();
    });
    panel.querySelector('#noor-open-gemini-setup').addEventListener('click',()=>{
      window.open('https://aistudio.google.com/api-keys','_blank','noopener,noreferrer');
      keyStatus.textContent='بعد إنشاء المفتاح في Google AI Studio، انسخه لهذا المعلم ثم اضغط حفظ.';
    });
    panel.querySelector('#noor-save-teacher-key').addEventListener('click',async()=>{
      if(!teacherKeyInput.value.trim()){
        try{teacherKeyInput.value=(await navigator.clipboard.readText()).trim();}catch(_){teacherKeyInput.focus();keyStatus.textContent='الصق المفتاح في الحقل ثم اضغط لصق وحفظ.';return;}
      }
      const key=teacherKeyInput.value.trim();
      if(!validTeacherKey(key)){keyStatus.textContent='صيغة المفتاح غير معروفة. انسخ مفتاح Gemini API كاملًا من Google AI Studio دون إضافة حروف؛ المفاتيح الجديدة قد تبدأ بـ AQ. والقديمة بـ AIza.';return;}
      try {
        await teacherProfile.save(key);
        keyStatus.textContent='تم حفظ المفتاح لهذا المعلم. جارٍ اختبار اتصاله بـ Google…';
        let testResult;
        try { testResult=await api.runtime.sendMessage({type:'NOOR_GEMINI_TEST_KEY'}); }
        catch(e) { testResult={ok:false,error:'تعذر الاتصال بخدمة التحقق: '+String(e.message||e).slice(0,100)}; }
        if(testResult?.ok){
          keyStatus.textContent='';
          panel.querySelector('#noor-key-setup').hidden=true;
          panel.querySelector('#noor-prep-primary-actions').hidden=false;
          teacherKeyInput.value='';
        }else{
          keyStatus.textContent='تعذر التحقق من المفتاح: '+String(testResult?.error||'تعذر التحقق').slice(0,220)+' — راجع المفتاح ثم احفظه مجددًا.';
          panel.querySelector('#noor-key-setup').hidden=false;
          panel.querySelector('#noor-prep-primary-actions').hidden=true;
        }
      }
      catch(e){keyStatus.textContent=String(e.message||e);}
    });
    panel.querySelector('#noor-migrate-teacher-key').addEventListener('click',async()=>{
      if(!confirm('هل هذا المفتاح القديم يخص حساب المعلم الحالي؟ لا تنقل مفتاح شخص آخر.'))return;
      try {await teacherProfile.migrateLegacy();await refreshTeacherProfile();keyStatus.textContent='نُقل مفتاح الإضافة القديمة لهذا المعلم وحُذف المفتاح العام.';}
      catch(e){keyStatus.textContent=String(e.message||e);}
    });
    panel.querySelector('#noor-remove-teacher-key').addEventListener('click',async()=>{
      if(!confirm('حذف مفتاح Gemini المحفوظ لهذا المعلم فقط؟'))return;
      try {await teacherProfile.remove();await refreshTeacherProfile();keyStatus.textContent='تم حذف مفتاح هذا المعلم.';}
      catch(e){keyStatus.textContent=String(e.message||e);}
    });
    const aiStatus = panel.querySelector('#noor-prep-ai-status');
    let generatedPrep = null;
    panel.querySelector('#noor-generate-prep').addEventListener('click',async () => {
      updateContextBar();
      const subject=panel.querySelector('#noor-subject').value.trim();
      const grade=panel.querySelector('#noor-context-grade').value.trim();
      const unit=panel.querySelector('#noor-context-unit').value.trim();
      const semester=panel.querySelector('#noor-context-semester').value;
      const lesson=panel.querySelector('#noor-context-lesson').value.trim();
      if(!semester){aiStatus.textContent='اختر الفصل الدراسي أولًا.';return;}
      const official=globalThis.NoorHubClassUI?.selected?.();
      const actual=globalThis.NoorCourseCatalog?.subjectOf?.(official?.label||'')||'';
      const normSubject=t=>String(t||'').normalize('NFKC').replace(/[أإآ]/g,'ا').trim().toLowerCase();
      if(!actual||normSubject(actual)!==normSubject(subject)){
       aiStatus.textContent='مادة الصف الرسمي في نور غير متطابقة مع حقل التحضير. افتح بطاقة المادة الصحيحة؛ لن نرسل Gemini طلبًا لمادة افتراضية.';return;
      }
      if(!subject||!grade||!unit||!lesson){aiStatus.textContent='تعذر تحديد المادة أو الصف أو الدرس؛ افتح تفاصيل الدرس أو صحح البيانات في قسم التحضير.';return;}
      const {id,key:personalKey}=await teacherProfile.read();
      if(!id||!validTeacherKey(personalKey)){aiStatus.textContent='اربط حسابك من دفتر المعلم واحفظ مفتاح Gemini الخاص بك أولًا.';return;}
      const btn=panel.querySelector('#noor-generate-prep');btn.disabled=true;
      aiStatus.textContent='جارٍ توليد التحضير…';
      try {
        const result=await api.runtime.sendMessage({type:'NOOR_PREP_GENERATE',subject,grade,unit:(semester==='1'?'First semester':'Second semester')+' — '+unit,lesson,
          lessonText:(document.querySelector('main')||document.body).innerText.slice(0,4500),
          fields:['objectives','concepts','warmUp','procedures','formative','closing','details']});
        if(!result?.ok)throw new Error(result?.error||'تعذر التوليد');
        generatedPrep={title:lesson,name:lesson,unit,semester,grade,...result.fields};
        if(!generatedPrep.objectives||!generatedPrep.procedures)throw new Error('استجابة ناقصة: الأهداف أو الإجراءات');
        panel.querySelector('#noor-apply-prep').disabled=false;
        const lines=['الدرس: '+lesson,'الوحدة: '+unit,'الفصل: '+(semester==='1'?'الأول':'الثاني'),...['objectives','concepts','warmUp','procedures','formative','closing','details'].map(k=>k+':\n'+(generatedPrep[k]||''))];
        panel.querySelector('#noor-generated-preview').value=lines.join('\n\n');
        panel.querySelector('#noor-generated-output').hidden=false;
        aiStatus.textContent='✅ التحضير جاهز للمراجعة. استخدم زر النسخ أو التعبئة دون حفظ تلقائي.';
      }catch(e){aiStatus.textContent='خطأ: '+String(e.message||e);}
      finally{btn.disabled=false;}
    });
    panel.querySelector('#noor-apply-prep').addEventListener('click',async()=>{
      if(!generatedPrep)return;
      if(!isAddPage()){
        const preparedText=panel.querySelector('#noor-generated-preview').value;
        try{await navigator.clipboard.writeText(preparedText);aiStatus.textContent='✅ نُسخ التحضير. افتح نموذج التحضير في نور للصقه.';}
        catch(_){
          const txt=panel.querySelector('#noor-generated-preview');
          panel.querySelector('#noor-generated-output').open=true;
          txt.focus();txt.select();
          const copied=document.execCommand('copy');
          aiStatus.textContent=copied?'✅ تم نسخ التحضير.':'حدد النص وانسخه يدويًا من مربع المراجعة.';
        }
        return;
      }
      if(!confirm('ستُملأ حقول التحضير الظاهرة في نور دون حفظ نهائي. متابعة؟'))return;
      try{
        await fillLesson(generatedPrep,{save:false});
        const context=[generatedPrep.title,generatedPrep.unit,generatedPrep.objectives,generatedPrep.procedures].join(' ').toLowerCase();
        const debate=/debate|argument|discuss|evaluate|judge|نقاش|حوار|تقييم/.test(context);
        const groups={
          levels:debate?['التقييم','الفهم']:['الفهم','التطبيق'],
          strategies:debate?['التعلم التعاوني','التعلم التشاركي']:['التعلم التعاوني','التعلم بالاكتشاف'],
          resources:['الكتاب','جهاز الحاسب','عروض تقديمية']
        };
        let summary='';
        try{
          const picks=await callPage('fillMultiChoices',{groups},10000);
          summary=Object.entries(picks||{}).map(([k,v])=>k+': '+(v.status||'unknown')+' '+(v.matched||[]).join('، ')).join(' | ');
        }catch(dropErr){summary='فشل تعبئة القوائم: '+String(dropErr.message||dropErr);}
        aiStatus.textContent='تمت تعبئة النصوص. نتائج القوائم: '+summary+' — راجعها قبل الحفظ.';
      }
      catch(e){aiStatus.textContent='فشلت التعبئة: '+String(e.message||e);}
    });
    const gradeSel = panel.querySelector("#noor-grade");
    const unitSel = panel.querySelector("#noor-unit");
    const lessonSel = panel.querySelector("#noor-lesson");

    if (!grades.length) {
      const empty = document.createElement("option");
      empty.value = ""; empty.textContent = "لا توجد تحاضير مستوردة";
      gradeSel.appendChild(empty);
    }
    grades.forEach(g => {
      const o = document.createElement("option");
      o.value = g; o.textContent = g + " (" + Object.values(byGrade[g]).reduce((n, a) => n + a.length, 0) + ")";
      gradeSel.appendChild(o);
    });

    function fileGradeActive() {
      return fileLessons && fileLessons.length &&
        fileLessons[0].grade && gradeSel.value === fileLessons[0].grade;
    }
    function refreshUnits() {
      const g = gradeSel.value;
      unitSel.replaceChildren();
      if (fileGradeActive() || (g === "From file" && fileLessons && fileLessons.length)) {
        const seen = {};
        fileLessons.forEach(function (L) {
          if (seen[L.unit]) return;
          seen[L.unit] = true;
          const o = document.createElement("option");
          o.value = L.unit;
          o.textContent = L.unit.length > 55 ? L.unit.slice(0, 52) + "…" : L.unit;
          unitSel.appendChild(o);
        });
        refreshLessons();
        return;
      }
      const units = Object.keys(byGrade[g] || {});
      if (!units.length) {
        const empty = document.createElement("option"); empty.value = "";
        empty.textContent = "استورد تحضيرًا لعرض الوحدات"; unitSel.appendChild(empty);
      }
      units.forEach(u => {
        const o = document.createElement("option");
        o.value = u;
        o.textContent = u.length > 55 ? u.slice(0, 52) + "…" : u;
        unitSel.appendChild(o);
      });
      refreshLessons();
    }
    function refreshLessons() {
      var list;
      if (fileGradeActive() || (gradeSel.value === "From file" && fileLessons && fileLessons.length)) {
        const u = unitSel.value;
        list = fileLessons.filter(function (L) { return L.unit === u; });
        if (!list.length) list = fileLessons.slice();
      } else {
        list = (byGrade[gradeSel.value] || {})[unitSel.value] || [];
      }
      lessonSel.replaceChildren();
      if (!list.length) {
        const empty = document.createElement("option"); empty.value = "";
        empty.textContent = "لا توجد تحاضير محفوظة"; lessonSel.appendChild(empty);
      }
      list.forEach(function (L) {
        const o = document.createElement("option");
        o.value = L.id;
        o.textContent = L.name;
        lessonSel.appendChild(o);
      });
    }
    refreshUnits();
    // Keep the premade lesson library hidden; selecting one can populate editable context.
    function syncSelectedLessonContext(){
      if(!panel.querySelector('#noor-lesson-library').open) return;
      panel.querySelector('#noor-context-grade').value=gradeSel.value;
      panel.querySelector('#noor-context-unit').value=unitSel.value;
      panel.querySelector('#noor-context-lesson').value=lessonSel.selectedOptions[0]?.textContent || '';
    }
    panel.querySelector('#noor-lesson-library').addEventListener('toggle',syncSelectedLessonContext);
    lessonSel.addEventListener('change',syncSelectedLessonContext);
    gradeSel.addEventListener('change',()=>setTimeout(syncSelectedLessonContext,0));
    unitSel.addEventListener('change',()=>setTimeout(syncSelectedLessonContext,0));
    gradeSel.onchange = refreshUnits;
    unitSel.onchange = refreshLessons;

    try {
      const st = loadSettings();
      const dateEl = panel.querySelector("#noor-start-date");
      const perEl = panel.querySelector("#noor-periods");
      if (dateEl) dateEl.value = st.startDate || new Date().toISOString().slice(0, 10);
      if (perEl && st.periods) perEl.value = st.periods;
      if (st.grade && [...gradeSel.options].some(o => o.value === st.grade)) {
        gradeSel.value = st.grade;
        refreshUnits();
        if (st.unit && [...unitSel.options].some(o => o.value === st.unit)) {
          unitSel.value = st.unit;
          refreshLessons();
        }
      }
    } catch (_) {
      try { panel.querySelector("#noor-start-date").value = new Date().toISOString().slice(0, 10); } catch (__) {}
    }

    function currentLesson() {
      if (fileLessons && fileLessons.length) {
        const f = fileLessons.find(function (L) { return L.id === lessonSel.value; });
        if (f) return f;
      }
      if (fileLesson && lessonSel.value === fileLesson.id) return fileLesson;
      return lessons.find(L => L.id === lessonSel.value);
    }

    panel.querySelector("#noor-close").onclick = (ev) => {
      ev.stopPropagation();
      panel.remove();
    };
    const minBtn = panel.querySelector("#noor-min");
    if (minBtn) {
      minBtn.onclick = (ev) => {
        ev.stopPropagation();
        panel.classList.toggle("minimized");
        minBtn.textContent = panel.classList.contains("minimized") ? "+" : "–";
      };
    }
    panel.querySelector("#noor-fill-btn").onclick = async () => {
      const lesson = currentLesson();
      if (!lesson) { alert("لم يتم اختيار درس"); return; }
      const startDate = panel.querySelector("#noor-start-date").value;
      const periods = Number(panel.querySelector("#noor-periods").value) || 2;
      saveSettings({
        grade: gradeSel.value,
        unit: unitSel.value,
        startDate: startDate,
        periods: periods
      });
      const previewOn = panel.querySelector("#noor-preview") ? panel.querySelector("#noor-preview").checked : true;
      if (previewOn) {
        const ok = confirm(
          "معاينة قبل التعبئة\n\n" +
          "الدرس: " + (lesson.name || lesson.title || "") + "\n" +
          "الوحدة: " + (lesson.unit || "") + "\n" +
          "التاريخ: " + (startDate || "اليوم") + " · الحصص: " + periods + "\n\n" +
          "الأهداف: " + String(lesson.objectives || "").slice(0, 160).replace(/\s+/g, " ") + "…\n\n" +
          "متابعة التعبئة والحفظ؟"
        );
        if (!ok) return;
      }
      const opts = { startDate, periods, save: true };
      const status = panel.querySelector(".status");
      if (status) { setSafeStatusMarkup(status, "جاري التعبئة التلقائية…"); status.style.color = "#0984e3"; }
      try {
        await fillLessonWithDates(lesson, opts);
        if (status) setSafeStatusMarkup(status, getSafeStatusMarkup(status) + ("<br><b>تم.</b>"));
      } catch (e) {
        if (status) { setSafeStatusMarkup(status, getSafeStatusMarkup(status) + ("<br>خطأ: " + e.message)); status.style.color = "#c40"; }
      }
    };
    panel.querySelector("#noor-fill-dates-btn").onclick = panel.querySelector("#noor-fill-btn").onclick;
    panel.querySelector("#noor-batch-btn").onclick = async () => {
      let list = (byGrade[gradeSel.value] || {})[unitSel.value] || [];
      if (fileLessons && fileLessons.length &&
          (gradeSel.value === "From file" || gradeSel.value === (fileLessons[0] && fileLessons[0].grade))) {
        list = fileLessons.filter(function (L) { return L.unit === unitSel.value; });
        if (!list.length) list = fileLessons.slice();
      }
      if (!list.length) { alert("لا توجد دروس في هذه الوحدة."); return; }
      await startBatchUnit(list, {
        startDate: panel.querySelector("#noor-start-date").value,
        periods: Number(panel.querySelector("#noor-periods").value) || 2,
        save: true
      });
    };
    panel.querySelector("#noor-file").onchange = async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (file) {
        await handleFile(file);
        // handleFile already fills grade/unit/lesson dropdowns — do not overwrite
      }
    };

    
    const hwFill = panel.querySelector("#noor-hw-fill");
    const hwAutoSubmit = panel.querySelector("#noor-hw-autosubmit");
    if (hwFill) hwFill.onclick = async () => {
      const lesson = currentLesson();
      const draft = buildHomeworkDraft(lesson) || {
        title: "واجب " + new Date().toISOString().slice(0, 10),
        text: "أجب عن أسئلة الدرس."
      };
      try { sessionStorage.setItem("noor_hw_draft", JSON.stringify(draft)); } catch (_) {}
      const status = panel.querySelector(".status");
      try {
        await waitHelper();
        const page = await callPage("detectLmsPage", {}, 2000);
        if (page && page.isHomework) {
          const due = new Date(); due.setDate(due.getDate() + 3);
          const r = await callPage("fillHomeworkDraft", {
            title: draft.title,
            description: draft.text,
            dueDate: due.toISOString().slice(0, 10),
            publishDate: new Date().toISOString().slice(0, 10),
            autoSubmit: !!(hwAutoSubmit && hwAutoSubmit.checked),
            grade: (lesson && lesson.grade) || ""
          }, 20000);
          if (status) {
            let msg = r && r.ok
              ? "تم تعبئة نموذج الواجب ✓ (" + (r.done || []).join(", ") + ")"
              : "تعذّرت تعبئة بعض الحقول";
            if (r && r.failed && r.failed.length) msg += "<br>تخطّي: " + r.failed.join(", ");
            if (r && r.submitted) msg += "<br>تم الضغط على إضافة";
            setSafeStatusMarkup(status, msg);
            status.style.color = r && r.ok ? "#0a7" : "#c40";
          }
          return;
        }
      } catch (e) {
        if (status) { setSafeStatusMarkup(status, "خطأ التعبئة: " + e.message); status.style.color = "#c40"; }
      }
      // Not on homework page → navigate
      const url = findHomeworkUrl();
      if (url) {
        if (confirm("لست على صفحة الواجب.\nالانتقال الآن لتعبئة النموذج؟")) {
          location.href = url;
        }
      } else {
        alert("افتح صفحة «إضافة واجب جديد» من قائمة المادة، ثم اضغط «تعبئة نموذج الواجب في الصفحة».");
      }
    };

    const hwBtn = panel.querySelector("#noor-hw-btn");
    const hwOut = panel.querySelector("#noor-hw-out");
    const hwCopy = panel.querySelector("#noor-hw-copy");
    const hwOpen = panel.querySelector("#noor-hw-open");
    const attBtn = panel.querySelector("#noor-att-btn");
    const attFile = panel.querySelector("#noor-att-file");

    if (hwBtn) hwBtn.onclick = () => {
      const lesson = currentLesson();
      if (!lesson) { alert("اختر درساً أولاً"); return; }
      const draft = buildHomeworkDraft(lesson);
      if (!draft) return;
      try {
        sessionStorage.setItem("noor_hw_draft", JSON.stringify(draft));
      } catch (_) {}
      if (hwOut) {
        hwOut.style.display = "block";
        hwOut.value = draft.text;
      }
      if (hwCopy) hwCopy.style.display = "block";
      const status = panel.querySelector(".status");
      if (status) {
        setSafeStatusMarkup(status, "تم إنشاء مسودة واجب: <b>" + draft.title + "</b><br>انسخ النص أو افتح صفحة الواجبات للصقها.");
        status.style.color = "#0a7";
      }
    };

    if (hwCopy) hwCopy.onclick = async () => {
      const text = (hwOut && hwOut.value) || "";
      try {
        await navigator.clipboard.writeText(text);
        hwCopy.textContent = "تم النسخ ✓";
        setTimeout(() => { hwCopy.textContent = "نسخ نص الواجب"; }, 1500);
      } catch (_) {
        if (hwOut) { hwOut.select(); document.execCommand("copy"); }
      }
    };

    if (hwOpen) hwOpen.onclick = async () => {
      const lesson = currentLesson();
      if (lesson) {
        const draft = buildHomeworkDraft(lesson);
        try { sessionStorage.setItem("noor_hw_draft", JSON.stringify(draft)); } catch (_) {}
      }
      // try fill if already on homework page
      try {
        const page = await callPage("detectLmsPage", {}, 2000);
        if (page && page.isHomework) {
          const draft = JSON.parse(sessionStorage.getItem("noor_hw_draft") || "null");
          if (draft) {
            const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 2);
            const iso = tomorrow.toISOString().slice(0, 10);
            await callPage("fillHomeworkDraft", {
              title: draft.title,
              description: draft.text,
              dueDate: iso,
              publishDate: ""
            });
            const status = panel.querySelector(".status");
            if (status) setSafeStatusMarkup(status, "تم تعبئة حقول الواجب في الصفحة الحالية.");
            return;
          }
        }
      } catch (_) {}
      const url = findHomeworkUrl();
      if (url) location.href = url;
      else alert("لم يُعثر على رابط الواجبات. افتح صفحة الواجبات من قائمة المادة يدوياً، ثم اضغط الزر مرة أخرى للتعبئة.");
    };

    if (attBtn && attFile) {
      attBtn.onclick = () => attFile.click();
      attFile.onchange = async () => {
        const file = attFile.files && attFile.files[0];
        if (!file) return;
        const lesson = currentLesson();
        const meta = {
          title: (lesson && (lesson.name || lesson.title)) || file.name,
          description: lesson
            ? ("مرفق للدرس: " + (lesson.unit || "") + " / " + (lesson.name || "") + "\\n" + (lesson.objectives || "").slice(0, 200))
            : file.name,
          fileName: file.name
        };
        try { sessionStorage.setItem("noor_att_meta", JSON.stringify(meta)); } catch (_) {}
        const status = panel.querySelector(".status");
        if (status) {
          setSafeStatusMarkup(status, "ملف جاهز: <b>" + file.name + "</b><br>افتح صفحة مرفقات المادة، اختر نفس الملف من زر الرفع في نور، والعنوان سيُقترح من الدرس.");
          status.style.color = "#0984e3";
        }
        try {
          const page = await callPage("detectLmsPage", {}, 2000);
          if (page && (page.isAttachment || page.hasFileInput)) {
            await callPage("fillAttachmentMeta", meta);
            if (status) setSafeStatusMarkup(status, getSafeStatusMarkup(status) + ("<br>تم تعبئة عنوان المرفق في الصفحة."));
            return;
          }
        } catch (_) {}
        const url = findAttachmentUrl();
        if (url && confirm("الانتقال إلى صفحة المرفقات الآن؟\\nبعدها اختر الملف من زر الرفع في نور.")) {
          location.href = url;
        }
      };
    }

    // Auto-apply draft when landing on homework/attachment pages
    (async function applyPendingDrafts() {
      try {
        await waitHelper();
        const page = await callPage("detectLmsPage", {}, 2500);
        if (!page) return;
        if (page.isHomework) {
          const draft = JSON.parse(sessionStorage.getItem("noor_hw_draft") || "null");
          if (draft) {
            const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 2);
            await callPage("fillHomeworkDraft", {
              title: draft.title,
              description: draft.text,
              dueDate: tomorrow.toISOString().slice(0, 10),
              publishDate: new Date().toISOString().slice(0, 10),
              autoSubmit: false
            });
            const status = document.querySelector("#noor-prep-panel .status");
            if (status) {
              setSafeStatusMarkup(status, "تم تعبئة مسودة الواجب في النموذج. راجعها ثم احفظ/انشر.");
              status.style.color = "#0a7";
            }
          }
        }
        if (page.isAttachment || page.hasFileInput) {
          const meta = JSON.parse(sessionStorage.getItem("noor_att_meta") || "null");
          if (meta) {
            await callPage("fillAttachmentMeta", meta);
          }
        }
      } catch (_) {}
    })();

  }

  function maybeShow(lessons) {
    if (document.getElementById("noor-prep-panel")) return;
    const url = location.href.toLowerCase();
    const body = (document.body && document.body.innerText) || "";
    if (url.includes("add_preparation") || url.includes("preparation") ||
        body.includes("Warm up Activity") || body.includes("Formative Assessment") ||
        body.includes("OBJECTIVES") || body.includes("اجراءات سير") ||
        document.getElementById("PreparationObjective") ||
        document.querySelector('a[href*="add_preparation"]')) {
      createPanel(lessons);
    }
  }

  const lessons = typeof SITE_LESSONS !== "undefined" ? SITE_LESSONS : [];

  async function resumeBatchIfNeeded() {
    try {
      const pending = JSON.parse(sessionStorage.getItem("noor_batch_pending") || "null");
      if (pending && isAddPage()) {
        sessionStorage.removeItem("noor_batch_pending");
        await new Promise(r => setTimeout(r, 2000));
        await waitHelper(10000);
        const bank = (typeof SITE_LESSONS !== "undefined" ? SITE_LESSONS : []).concat(fileLessons || []);
        const list = (pending.bankIds || []).map(id => bank.find(L => L.id === id)).filter(Boolean);
        if (list.length) {
          if (window.__noorBatchRunning) return;
          window.__noorBatchRunning = true;
          try {
            await startBatchUnit(list, pending.opts || {});
          } finally {
            window.__noorBatchRunning = false;
          }
          return;
        }
      }

      const st = JSON.parse(sessionStorage.getItem("noor_batch") || "null");
      if (!st || !st.active) return;
      if (st.index >= (st.items || []).length) return;

      if (!isAddPage()) {
        const url = st.addUrl || findAddPreparationUrl();
        if (url) {
          location.href = url;
          return;
        }
        await goToAddPreparation();
        return;
      }

      if (!document.getElementById("add_preparation_form") && !document.getElementById("PreparationObjective")) {
        await new Promise(r => setTimeout(r, 1500));
      }
      await new Promise(r => setTimeout(r, 2000));
      await waitHelper(8000);
      if (window.__noorBatchRunning) return;
      window.__noorBatchRunning = true;
      try { await runBatchStep(); } finally { window.__noorBatchRunning = false; }
    } catch (e) { console.warn("[Noor] resume batch", e); }
  }

  // Verified, headless preparation interface for the unified teacher pipeline.
  // Reuses the existing Noor tree/timeslot APIs, without duplicating form selectors.
  // ----- 2.9.51: بنك التحاضير -----
  // فهرس واحد على موقعنا: صف / مادة / فصل / وحدة / عنوان الدرس بالحرف -> ملف التحضير.
  // العنوان بالحرف هو المفتاح، بلا تخمين و بلا تطبيع للنص.
  let bankManifestCache = null, bankManifestAt = 0, bankManifestUrl = '', bankMeta = { updated: '', count: 0, at: 0 };
  async function bankConfig() {
    const cfg = await importConfig();
    return Object.assign({ enabled: true, manifestUrl: '', maxBytes: 18874368 }, cfg.bank || {});
  }
  // 2.9.51: المزامنة في الخلفية: الفهرس المخزّن يُقرأ محليًا، و التغيّر يُكتشف بـ If-None-Match
  // عند فتح التطبيق و عند فتح اللوحة — فما ننزّلش الفهرس كامل كل مرة كان البنك ما تبدّلش.
  async function bankSync(force) {
    const bank = await bankConfig();
    if (bank.enabled === false) return { ok: false, disabled: true };
    const url = String(bank.manifestUrl || '');
    if (!/^https:\/\//i.test(url)) return { ok: false, error: 'رابط فهرس البنك غير مضبوط.' };
    const res = await api.runtime.sendMessage({ type: 'NOOR_BANK_SYNC', url, force: !!force });
    if (!res || !res.ok) return { ok: false, error: String((res && res.error) || 'لا اتصال') };
    if (res.data && Array.isArray(res.data.lessons)) {
      bankManifestCache = res.data; bankManifestAt = Date.now(); bankManifestUrl = url;
      bankMeta = { updated: String(res.data.updated || ''), count: res.data.lessons.length, at: bankManifestAt };
    }
    return { ok: true, changed: !!res.changed, updated: bankMeta.updated, count: bankMeta.count, at: bankMeta.at, offline: !!res.offline };
  }
  async function bankManifest(force) {
    if (!force && bankManifestCache && bankManifestUrl && Date.now() - bankManifestAt < 10 * 6e4)
      return bankManifestCache;
    const r = await bankSync(force);
    if (!r.ok) throw Error('تعذّر قراءة فهرس البنك: ' + String(r.error || 'لا اتصال'));
    if (!bankManifestCache) throw Error('فهرس البنك غير صالح.');
    return bankManifestCache;
  }
  function bankNum(v) { const m = String(v == null ? '' : v).match(/\d+/); return m ? String(parseInt(m[0], 10)) : ''; }
  function bankSame(a, b) { return String(a == null ? '' : a).trim() === String(b == null ? '' : b).trim(); }
  // 2.9.52: تطبيع العنوان قبل المقارنة — همزات و ألف و ياء و تاء مربوطة، تشكيل، ترقيم،
  // أرقام عربية/لاتينية، حالة الأحرف، و المسافات الزائدة.
  function bankNormTitle(v) {
    let s = String(v == null ? '' : v);
    try { s = s.normalize('NFKC'); } catch (_) {}
    s = s.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    s = s.replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627');
    s = s.replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/\u0629/g, '\u0647');
    s = s.replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660));
    s = s.replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0));
    s = s.toLowerCase();
    try { s = s.replace(/[^\p{L}\p{N}]+/gu, ' '); }
    catch (_) { s = s.replace(/[^0-9a-z\u0600-\u06FF]+/g, ' '); }
    return s.replace(/\s+/g, ' ').trim();
  }
  function bankBigrams(s) {
    const t = String(s || ''), out = [];
    for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2));
    return out;
  }
  function bankSimilarity(a, b) {
    const A = bankBigrams(a), B = bankBigrams(b);
    if (!A.length || !B.length) return a && a === b ? 1 : 0;
    const map = new Map();
    for (const g of A) map.set(g, (map.get(g) || 0) + 1);
    let hit = 0;
    for (const g of B) { const n = map.get(g) || 0; if (n > 0) { hit++; map.set(g, n - 1); } }
    return (2 * hit) / (A.length + B.length);
  }
  // الصف و الفصل: كان الرقم متوفر في الجهتين و مختلف، الدرس يُرفض.
  function bankHardOk(entry, want) {
    const eg = bankNum(entry.grade), wg = bankNum(want.grade);
    if (eg && wg && eg !== wg) return false;
    const es = bankNum(entry.semester), ws = bankNum(want.semester);
    if (es && ws && es !== ws) return false;
    return true;
  }
  function bankSubjectBonus(entry, want) {
    const sub = s => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '');
    const a = sub(entry.subject), b = sub(want.subject);
    return a && b && (a === b || a.includes(b) || b.includes(a)) ? 6 : 0;
  }
  // أربع درجات: بالحرف، بعد التطبيع، بأرقام الوحدة و الدرس، ثم تشابه جزئي.
  // التشابه الضعيف ما يُختارش تلقائيًا: يرجع «تأكيد» للمعلم.
  // ترجيح إضافي بالوحدة: النص المطابق، ثم رقم الوحدة، باش درسين بنفس العنوان ما يتعادلوش.
  function bankUnitBonus(entry, want) {
    let bonus = 0;
    const ne = bankNormTitle(entry.unit), nw = bankNormTitle(want.unit);
    if (ne && nw) {
      if (ne === nw) bonus += 3;
      else if (ne.includes(nw) || nw.includes(ne)) bonus += 2;
      else if (bankSimilarity(ne, nw) >= 0.45) bonus += 1;
    }
    const eu = bankNum(entry.unit_no), wu = bankNum(want.unitNo);
    if (eu && wu && eu === wu) bonus += 2;
    return bonus;
  }
  function bankUnitOk(entry, want) {
    const ne = bankNormTitle(entry.unit), nw = bankNormTitle(want.unit);
    if (!ne || !nw) return true;
    if (ne === nw || ne.includes(nw) || nw.includes(ne)) return true;
    return bankSimilarity(ne, nw) >= 0.45;
  }
  // المسار (أساسي/متقدم): من حقل track في المانيفست، و من نص المادة أو الوحدة في صفحة نور.
  function bankTrackKey(v) {
    const s = String(v == null ? '' : v);
    if (/أساسي|اساسي|basic/i.test(s)) return 'basic';
    if (/متقدم|advanced/i.test(s)) return 'advanced';
    return '';
  }
  function bankWantTrack(want) {
    const own = String((want && want.track) || '').toLowerCase();
    if (own === 'basic' || own === 'advanced') return own;
    return bankTrackKey(want && want.subject) || bankTrackKey(want && want.unit) || '';
  }
  // بادئات الأرقام: «6-3 »، «١٢-١ »، «3-1-»، «الدرس 3:» — تُحذف من الطرفين قبل المقارنة.
  function bankStripNum(v) {
    let s = String(v == null ? '' : v);
    const pat = /^\s*(?:الدرس|الوحدة|الحصة)?\s*[٠-٩۰-۹\d]+\s*(?:[-–_.]\s*[٠-٩۰-۹\d]+\s*)*(?:[-–_.:]\s*)?/;
    for (let i = 0; i < 3; i++) {
      const t = s.replace(pat, '').trim();
      if (t === s.trim()) break;
      s = t;
    }
    return s;
  }
  // المادة: مفتاح واحد من نص الصفحة العربية أو من مفتاح المانيفست الإنجليزي.
  function bankSubjectKey(v) {
    const s = bankNormTitle(v);
    if (!s) return '';
    if (/math/.test(s) || /رياض/.test(s)) return 'Math';
    if (/physics/.test(s) || /فيزيا/.test(s)) return 'Physics';
    if (/chemistry/.test(s) || /كيميا/.test(s)) return 'Chemistry';
    if (/biology/.test(s) || /احيا/.test(s)) return 'Biology';
    if (/islamic/.test(s) || /اسلام/.test(s)) return 'Islamic';
    if (/social/.test(s) || /اجتماع/.test(s)) return 'SocialStudies';
    if (/arabic/.test(s) || /عربي/.test(s)) return 'Arabic';
    if (/english/.test(s) || /انجليز/.test(s)) return 'English';
    return '';
  }
  function bankCandidate(entry, want) {
    if (!entry || !bankHardOk(entry, want)) return null;
    const sub = bankSubjectBonus(entry, want) + bankUnitBonus(entry, want);
    // المادة بوابة إلزامية، ماهيش ترجيح: مادة مختلفة = ما فماش مطابقة.
    const es = bankSubjectKey(entry.subject), ws = bankSubjectKey(want.subject);
    if (es && ws && es !== ws) return { entry, level: 'subject-clash', score: 800 + sub };
    const subjectUnconfirmed = Boolean(es && !ws);
    const rawE = String(entry.lesson || '').trim(), rawW = String(want.lesson || '').trim();
    if (rawE && rawW && rawE === rawW) return { entry, level: 'exact', score: 1000 + sub, subjectUnconfirmed };
    const ne = bankNormTitle(rawE), nw = bankNormTitle(rawW);
    const neS = bankStripNum(ne), nwS = bankStripNum(nw);
    if (ne && nw && (ne === nw || (neS && nwS && neS === nwS))) return { entry, level: 'normalized', score: 900 + sub, subjectUnconfirmed };
    // المسار بوابة إضافية قبل المطابقة بأرقام الوحدة و الدرس.
    // المسار المخالف ما ينحذفش بالسكات: يرجع مرشحًا مميزًا باش نعرضوه للمعلم بدل ما نطيحو على درس آخر.
    const et = bankTrackKey(entry.track) || String(entry.track || '').toLowerCase();
    const wt = bankWantTrack(want);
    if (et && wt && et !== wt) return { entry, level: 'track-clash', score: 800 + sub };
    const trackUnconfirmed = Boolean(et && !wt);
    const eu = bankNum(entry.unit_no), el = bankNum(entry.lesson_no);
    const wu = bankNum(want.unitNo), wl = bankNum(want.lessonNo);
    // أرقام الوحدة و الدرس ما تكفيش بوحدها: لازم عنوان الوحدة ما يكونش مختلفًا تمامًا.
    if (eu && el && wu && wl && eu === wu && el === wl && bankUnitOk(entry, want)) {
      // درجة الأرقام: الوحدة لازم تكون واضحة (0.75) و عنوان الدرس كذلك (0.60)، و إلا نسألو المعلم.
      const unitSim = bankSimilarity(bankNormTitle(entry.unit), bankNormTitle(want.unit));
      const nt = bankNormTitle(entry.title), ntS = bankStripNum(nt);
      const lessonSim = Math.max(bankSimilarity(ne, nw), bankSimilarity(neS, nwS), bankSimilarity(nt, nw), bankSimilarity(ntS, nwS));
      // الوحدة و الدرس بلا أي تشابه: الأرقام بوحدها ما تكفيش — ما فماش مطابقة أصلًا.
      if (unitSim < 0.75 && lessonSim < 0.6) return null;
      const weak = (unitSim < 0.75) || (lessonSim < 0.6);
      return { entry, level: 'numbers', score: 800 + sub, trackUnconfirmed, subjectUnconfirmed,
        weak, unitSim: Math.round(unitSim * 100) / 100, lessonSim: Math.round(lessonSim * 100) / 100 };
    }
    if (!ne || !nw) return null;
    const sim = bankSimilarity(ne, nw);
    const inside = ne.includes(nw) || nw.includes(ne);
    if (inside && sim >= 0.85) return { entry, level: 'partial', score: 700 + sub + Math.round(sim * 50), sim, subjectUnconfirmed };
    if (inside && sim >= 0.6) return { entry, level: 'similar', score: 600 + sub + Math.round(sim * 50), sim, subjectUnconfirmed };
    if (!inside && sim >= 0.9) return { entry, level: 'partial', score: 690 + sub + Math.round(sim * 50), sim, subjectUnconfirmed };
    if (!inside && sim >= 0.78) return { entry, level: 'similar', score: 590 + sub + Math.round(sim * 50), sim, subjectUnconfirmed };
    return null;
  }
  async function bankResolve(want) {
    const pick = data => data.lessons.map(e => bankCandidate(e, want)).filter(Boolean).sort((a, b) => b.score - a.score);
    let data = await bankManifest();
    if (!data) return { status: 'none' };
    let list = pick(data);
    // درس جديد زيد في الفهرس و النسخة المخزّنة قديمة: نقرا الفهرس مرة أخرى قبل ما نحكمو «ما فيهش».
    if (!list.length && Date.now() - bankManifestAt > 5 * 6e4) {
      try { data = await bankManifest(true); list = pick(data); } catch (_) {}
    }
    const wantTrack = bankWantTrack(want);
    const wantSubject = bankSubjectKey(want.subject);
    const alts = arr => arr.slice(0, 3).map(x => ({ lesson: String(x.entry.lesson || ''), grade: String(x.entry.grade || ''), subject: String(x.entry.subject || ''), track: String(x.entry.track || '') }));
    const subjectClashes = list.filter(x => x.level === 'subject-clash');
    const trackClashes = list.filter(x => x.level === 'track-clash');
    list = list.filter(x => x.level !== 'subject-clash' && x.level !== 'track-clash');
    if (!list.length) {
      // مسار مخالف لنفس المادة: نسأل المعلم قبل أي حكم آخر.
      const trackHit = trackClashes.find(x => !wantSubject || bankSubjectKey(x.entry.subject) === wantSubject);
      if (trackHit)
        return { status: 'confirm', entry: trackHit.entry, level: 'numbers', reason: 'track', sim: 0, alternatives: alts(trackClashes) };
      // مادة مختلفة: لا مطابقة و لا «أقرب درس» — الرسالة تقول «لم أجد الدرس في هذه المادة».
      if (subjectClashes.length && wantSubject) return { status: 'none', reason: 'subject', subject: wantSubject };
      return { status: 'none' };
    }
    const best = list[0];
    const tie = list[1] && list[1].score === best.score;
    if (tie && (best.level === 'exact' || best.level === 'normalized'))
      throw Error('أكثر من درس في البنك بنفس العنوان «' + String(want.lesson) + '»؛ لازم تمييز الصف أو المادة أو الفصل في الفهرس.');
    // مادة الصفحة غير معروفة: ما نختاروش تلقائيًا.
    if (best.subjectUnconfirmed)
      return { status: 'confirm', entry: best.entry, level: best.level, reason: 'subject-unknown', sim: 0, alternatives: alts(list) };
    // تعادل بين مسارين مختلفين: تأكيد المعلم، لا اختيار تلقائي.
    if (tie && String(best.entry.track || '') !== String(list[1].entry.track || ''))
      return { status: 'confirm', entry: best.entry, level: best.level, reason: 'track', sim: 0, alternatives: alts(list) };
    // مسار الصفحة غير واضح و في البنك مسار آخر لنفس الدرس: تأكيد المعلم.
    if (best.level === 'numbers' && best.trackUnconfirmed &&
        list.some(x => x.entry !== best.entry && String(x.entry.track || '') && String(x.entry.track || '') !== String(best.entry.track || '')))
      return { status: 'confirm', entry: best.entry, level: best.level, reason: 'track-unknown', sim: 0, alternatives: alts(list) };
    // مسار مخالف موجود و أحسن مطابقة عندنا ضعيفة (ماهيش عنوان حرفي): ما نختاروش درسًا آخر بالسكات.
    if (trackClashes.length && best.score < 900 && !(wantTrack && String(best.entry.track || '') === wantTrack))
      return { status: 'confirm', entry: trackClashes[0].entry, level: best.level, reason: 'track', sim: 0, alternatives: alts(trackClashes) };
    // درجة الأرقام و الوحدة أو عنوان الدرس ماهوش واضح: نعرضو الاسم للمعلم قبل ما نكتب.
    if (best.level === 'numbers' && best.weak)
      return { status: 'confirm', entry: best.entry, level: best.level, reason: 'weak', sim: 0,
        unitSim: best.unitSim || 0, lessonSim: best.lessonSim || 0, alternatives: alts(list) };
    if (best.level === 'similar')
      return { status: 'confirm', entry: best.entry, level: best.level, sim: best.sim || 0, alternatives: alts(list) };
    return { status: 'ok', entry: best.entry, level: best.level, sim: best.sim || 0 };
  }
  async function bankFindLesson(want) {
    const r = await bankResolve(want);
    return r && r.status === 'ok' ? r.entry : null;
  }
  function bankAbsoluteUrl(entry) {
    const file = String((entry && entry.file) || '');
    if (/^https:\/\//i.test(file)) return file;
    try { return new URL(file, bankManifestUrl || '').href; } catch (_) { return ''; }
  }
  async function bankFile(entry) {
    const url = bankAbsoluteUrl(entry);
    if (!url) throw Error('رابط ملف الدرس في الفهرس غير صالح.');
    const bank = await bankConfig();
    const res = await api.runtime.sendMessage({ type: 'NOOR_BANK_FETCH', url, kind: 'bytes', maxBytes: bank.maxBytes });
    if (!res || !res.ok) throw Error('تعذّر تنزيل ملف التحضير: ' + String((res && res.error) || 'لا اتصال'));
    const bin = atob(String(res.data || ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const name = String((entry && entry.file) || '').split('/').pop() || (String((entry && entry.lesson) || 'lesson') + '.docx');
    return new File([bytes], name, { type: res.mime || 'application/octet-stream' });
  }
  globalThis.NoorPrepBank = Object.freeze({ config: bankConfig, manifest: bankManifest, sync: bankSync, find: bankFindLesson, resolve: bankResolve, norm: bankNormTitle, similar: bankSimilarity, file: bankFile, meta: () => ({ ...bankMeta }) });

  globalThis.NoorPrepBridge2828 = Object.freeze({
    onAddPage: isAddPage,
    async courseIdentity() {
      if (!isAddPage()) return {};
      await waitHelper(7000);
      return callPage('courseId',{strict:true},6000);
    },
    async activeTreeLesson() {
      if (!isAddPage()) return {ok:false,reason:'not_preparation_page'};
      await waitHelper(7000);
      return callPage('activeTreeLesson',{},6000);
    },
    async bgFetch(url,opt){
      await waitHelper(8000);
      return callPage('bgFetch',{url:String(url),method:opt?.method||'GET',headers:opt?.headers||{},body:opt?.body||null},30000);
    },
    // 2.9.26: readiness gate for every navigation in the chain.
    async ready(kind, timeoutMs) {
      return waitPageReady(kind || 'form', Number(timeoutMs) || 45000);
    },
    // 2.9.26: read the saved «خطة فصلية» flag back from the preparations list.
    async semesterPlanOnList(args) {
      await waitPageReady('table', 30000);
      await waitHelper(3000);
      return callPage('semesterPlanOnList',{cls:String(args&&args.cls||''),title:String(args&&args.title||'')},12000);
    },
    // 2.9.25: tick the «خطة فصلية» checkbox of this class on the preparations list.
    async semesterPlan(args) {
      await waitHelper(4000);
      return callPage('tickSemesterPlan',{label:String(args&&args.label||''),grade:String(args&&args.grade||''),cid:String(args&&args.cid||'')},15000);
    },
    findAddPage: findAddPreparationUrl,
    openAddPage: goToAddPreparation,
    async orderedUnit({semester,unitNo}) {
      if(!isAddPage())return {error:'tree'};
      await waitHelper(12000);
      return callPage('orderedUnit',{semester,unitNo},42000);
    },
    async curriculum() {
      if (!isAddPage()) throw Error('افتح نموذج إضافة تحضير من الصف الصحيح أولًا.');
      await waitHelper(12000);
      const tree=await callPage('curriculum',{},90000);
      if (tree?.error || !Array.isArray(tree?.units) || !tree.units.length)
        throw Error('لم أتمكن من قراءة شجرة نور الحقيقية: '+(tree?.error||'empty_tree'));
      return tree.units;
    },
    async textFromFile(file) {
      const cfg=await importConfig();
      const read=await textFromFile(file,cfg);
      return {text:read.text,format:read.format,encoding:read.encoding,name:read.name,chars:String(read.text||'').length};
    },
    async parseFile(file) {
      if (!file) throw Error('ملف التحضير غير موجود.');
      const cfg=await importConfig();
      const read=await textFromFile(file,cfg);
      const text=read.text;
      if(!String(text||'').replace(/\s+/g,'').length)throw Error(cfg.unsupportedMessage);
      const list=parseAllLessonsFromText(text,file.name,cfg);
      if (!list.length) throw Error('لم أستطع استخراج أي درس من الملف.');
      globalThis.__noorLastImportInfo={format:read.format,encoding:read.encoding,name:read.name,chars:String(text||'').length,lessons:list.length};
      // Preserve imported text in memory only; pipeline state is stored under the verified teacher.
      fileLessons=list;fileLesson=list[0];
      return list.map(l=>({id:l.id,unit:l.unit,name:l.name,title:l.title,
        objectives:l.objectives,concepts:l.concepts,warmUp:l.warmUp,
        procedures:l.procedures,formative:l.formative,closing:l.closing,details:l.details}));
    },
    async selectLesson(tree) {
      if (!isAddPage())throw Error('نموذج التحضير لم يفتح بعد.');
      if (!tree?.termId||!tree?.unitId||!tree?.lessonId)throw Error('معرفات الدرس غير مؤكدة من شجرة نور.');
      await waitHelper(12000);
      const sel=await callPage('selectLesson',{termId:tree.termId,unitId:tree.unitId,
        lessonId:tree.lessonId},45000);
      // Unsafe title_click fallback is not enough to prove the target lesson.
      if(!sel?.ok||sel.method!=='node_id'||String(sel.lessonId)!==String(tree.lessonId))
        throw Error('لم يؤكد نور اختيار الدرس بالمعرف الرسمي. تم إيقاف الحفظ.');
      return sel;
    },
    async lessonOutcomes(tree) {
      await this.selectLesson(tree);
      await new Promise(resolve=>setTimeout(resolve,550));
      const expires=Date.now()+2500;
      do{
        const result=await callPage('readLessonOutcomes',{lessonId:tree.lessonId},4000);
        if(Array.isArray(result)&&result.length)return result;
        await new Promise(resolve=>setTimeout(resolve,300));
      }while(Date.now()<expires);
      return [];
    },
    async readLessonReference(file) {
      if(!file)throw Error('اختر ملف مرجع.');
      const read=await textFromFile(file);
      return read.text;
    },
    async stagePreparation(tree,content,options={}) {
      await this.selectLesson(tree);
      const required=['objectives','procedures','formative','closing'];
      if(required.some(k=>String(content?.[k]||'').trim().length<15))
        throw Error('التحضير يحتاج أهدافًا وإجراءات وتقييمًا تكوينيًا وختاميًا كاملة.');
      const fillOnce=()=>fillLesson({...content,name:tree.title,title:(tree.title||content.title),unit:tree.unit||content.unit},{save:false});
      let filled=await fillOnce();
      if(!filled?.ok){
        // 2.9.26: a form that was not ready yet is the usual cause right after a previous
        // save navigated the page. Re-select the lesson and fill once more before failing.
        await this.selectLesson(tree);
        await new Promise(resolve=>setTimeout(resolve,900));
        filled=await fillOnce();
      }
      if(!filled?.ok){
        const bad=(filled?.results||[]).filter(x=>/^(?:Title|Objectives|Editors|Ping|Helper):\s*(?:FAIL|NO\b|none)/.test(x));
        const detail=(bad.length?bad:(filled?.results||[])).join(' | ').slice(0,220);
        throw Error('لم أتحقق من تعبئة النموذج قبل الحفظ ('+detail+'). لم يُرسل أي حفظ إلى نور لهذا الدرس.');
      }
      let selectedDates=[];
      const log=await assignDatesAndSave({startDate:options.startDate,
        periods:options.periods,save:false,lesson:content,onDates:ds=>{selectedDates=ds},skipDates:options.skipDates||[]});
      if(log.some(s=>/(?:ERROR|FAIL|fail|No free periods|Could not|0\/)/.test(s)))
        throw Error('لم ينجح توزيع الحصص والتواريخ: '+log.filter(s=>/(?:ERROR|FAIL|fail|No free|Could not|0\/)/.test(s)).join(' | ').slice(0,280));
      if(!log.some(s=>/^Periods applied: [1-9]/.test(s)))
        throw Error('لم يتم إثبات اختيار الحصص في نور.');
      if(!selectedDates.length)throw Error('لم يُحدد نور تاريخًا للحصة.');
      return {ok:true,log,scheduledDate:selectedDates[0],dates:[...selectedDates],
        semesterPlan:filled?.semesterPlan&&filled.semesterPlan.ok?true:(filled?.semesterPlan?.reason==='field_not_found'?'absent':false)};
    },
    async verifyPreparationBeforeSave(expectedLessonNodeId){
      if(!isAddPage())return {ok:false,reason:'not_add_preparation_page'};
      const report=await callPage('reviewPreparationState',{},10000);
      if(!report?.ok)return report||{ok:false,reason:'no_page_response'};
      // 2.8.155: the tree exposes two id spaces (official li_attr.node_id and the jsTree
      // internal id). Staging stores the official id; accept a match on either so a page whose
      // markup only carries one space does not fail every save.
      const idsMatch=!expectedLessonNodeId||[report.lessonNodeId,report.treeNodeId].some(id=>id&&String(id)===String(expectedLessonNodeId));
      if(!idsMatch)return {ok:false,reason:'lesson_tree_selection_changed'};
      return report;
    },
    async submitPreparation(){
      if(!isAddPage())throw Error('لسنا في نموذج حفظ التحضير.');
      const result=await callPage('clickSave',{},12000);
      if(!result?.ok||!result?.scheduled)throw Error('لم يقبل نور حفظ التحضير: '+(result?.reason||'no_save_ack'));
      return {scheduled:true,needsServerVerification:true};
    }
  });

  function start() { maybeShow(lessons); resumeBatchIfNeeded(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  [1000, 3000, 6000].forEach(t => setTimeout(start, t));
  try {
    new MutationObserver(() => maybeShow(lessons)).observe(document.documentElement, { childList: true, subtree: true });
  } catch (_) {}
})();
