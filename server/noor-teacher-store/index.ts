// دفتر نور 2.9.28 — النسخة السحابية لبيانات المعلم.
// تُحقّق من نفس تصريح دالة الترخيص (HMAC) ثم تقرأ أو تدمج سجل المعلم.
// لا تُرجع أبدًا مفتاحًا ولا تصريحًا ولا بيانات معلم آخر.
const ORIGIN = 'https://rouhous.github.io';
const BASE = 'https://czljzhwmtqmtmlsbwgyz.supabase.co';
const enc = new TextEncoder();
const issuer = 'stn-noor-license-v1';
const MAX_BODY = 1_400_000;          // أصغر من حد الدالة، ويحمي من الضخ
const MAX_PATCH = 512 * 1024;        // بعد فك الضغط
const KEY_RX = /^(stnCourseCatalog:v4:|stnNoorCurriculumTree:v1:|stnNoorOrderedUnit:v1:|stnBookIndex:v1:|stnBookIdx:v2:|stnBookMap:v2:|stnHubPins:v1$|stnNoorTeacherSelection:v2:|stnNoorPinnedCourse:v1:)/;

function headers(origin = ''): Record<string,string> {
  return {'content-type':'application/json; charset=utf-8','cache-control':'no-store','vary':'Origin',
    'access-control-allow-origin': origin === ORIGIN ? ORIGIN : '*',
    'access-control-allow-methods':'POST, OPTIONS',
    'access-control-allow-headers':'content-type'};
}
function send(status: number, data: unknown, origin = '') {
  return new Response(JSON.stringify(data), {status, headers: headers(origin)});
}
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
const fromB64 = (v: string) => Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/') + '='.repeat((4 - v.length % 4) % 4)), c => c.charCodeAt(0));
async function hmacKey() {
  const secret = Deno.env.get('NOOR_ADDON_SIGNING_SECRET') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!secret || secret.length < 30) throw Error('NOT_CONFIGURED');
  const material = await crypto.subtle.digest('SHA-256', enc.encode('noor-addon-token-v1:' + secret));
  return crypto.subtle.importKey('raw', material, {name:'HMAC', hash:'SHA-256'}, false, ['sign','verify']);
}
async function decode(token: string) {
  if (!/^[\w-]{30,2500}\.[\w-]{40,120}$/.test(token)) return null;
  const [body, sig] = token.split('.');
  if (!await crypto.subtle.verify('HMAC', await hmacKey(), fromB64(sig), enc.encode(body))) return null;
  let payload: Record<string, unknown>;
  try { payload = JSON.parse(new TextDecoder().decode(fromB64(body))); } catch { return null; }
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== issuer || payload.v !== 1) return null;
  if (typeof payload.sub !== 'string' || !/^([a-zA-Z0-9_:.\-]){3,200}$/.test(payload.sub)) return null;
  if (!/^([a-f0-9]){32}$/.test(String(payload.installId || ''))) return null;
  if (typeof payload.exp !== 'number' || payload.exp < now) return null;
  return payload;
}
function service() {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw Error('NOT_CONFIGURED');
  return {apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json'};
}
async function rpc(name: string, args: Record<string, unknown>) {
  const r = await fetch(BASE + '/rest/v1/rpc/' + name, {method:'POST', headers: service(), body: JSON.stringify(args)});
  const text = await r.text();
  if (!r.ok) {
    const reason = /record_too_large/.test(text) ? 'RECORD_TOO_LARGE'
      : /patch_too_large/.test(text) ? 'PATCH_TOO_LARGE'
      : /too_many_keys/.test(text) ? 'TOO_MANY_KEYS'
      : /book_owned/.test(text) ? 'BOOK_OWNED'
      : /book_too_large/.test(text) ? 'BOOK_TOO_LARGE'
      : 'STORE_FAILED';
    throw Error(reason);
  }
  try { return JSON.parse(text); } catch { return null; }
}
async function inflate(env: any): Promise<any> {
  if (!env || typeof env !== 'object') return null;
  if (env.gzip === true) {
    const bytes = fromB64(String(env.data || ''));
    if (bytes.length > MAX_BODY) throw Error('PATCH_TOO_LARGE');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const text = await new Response(stream).text();
    if (text.length > MAX_PATCH) throw Error('PATCH_TOO_LARGE');
    return JSON.parse(text);
  }
  const text = String(env.data || '');
  if (text.length > MAX_PATCH) throw Error('PATCH_TOO_LARGE');
  return JSON.parse(text);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin') || '';
  if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: headers(origin)});
  if (req.method !== 'POST') return send(405, {ok:false, reason:'METHOD_NOT_ALLOWED'}, origin);
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return send(413, {ok:false, reason:'TOO_LARGE'}, origin);
    const data = JSON.parse(raw);
    const permit = await decode(String(data?.permit || ''));
    if (!permit) return send(401, {ok:false, reason:'INVALID_OR_EXPIRED_PERMIT'}, origin);
    if (String(permit.installId) !== String(data?.installId || '')) return send(401, {ok:false, reason:'INSTALL_MISMATCH'}, origin);
    const subject = String(permit.sub);
    if (data?.subject && String(data.subject) !== subject) return send(401, {ok:false, reason:'SUBJECT_MISMATCH'}, origin);
    const noorUid = typeof data?.noorUid === 'string' && /^[A-Za-z0-9_-]{4,64}$/.test(data.noorUid) ? data.noorUid : null;
    const action = String(data?.action || '');

    if (action === 'get') {
      const rows = await rpc('noor_store_get', {p_subject: subject});
      const row = Array.isArray(rows) ? rows[0] : null;
      return send(200, {ok:true, revision: Number(row?.revision || 0), bytes: Number(row?.bytes || 0),
        payload: row ? {gzip:false, data: JSON.stringify({keys: row.payload || {}})} : null}, origin);
    }

    if (action === 'put') {
      const patch = await inflate(data?.patch);
      if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return send(400, {ok:false, reason:'BAD_PATCH'}, origin);
      const keys = Object.keys(patch);
      if (keys.length > 400) return send(413, {ok:false, reason:'TOO_MANY_KEYS'}, origin);
      const clean: Record<string, unknown> = {};
      for (const k of keys) {
        if (typeof k !== 'string' || k.length > 220 || !KEY_RX.test(k)) continue; // خارج النطاق: يُهمَل بهدوء
        clean[k] = patch[k];
      }
      if (!Object.keys(clean).length) return send(200, {ok:true, revision: 0, bytes: 0, ignored: keys.length}, origin);
      const rows = await rpc('noor_store_merge', {p_subject: subject, p_patch: clean, p_noor_uid: noorUid});
      const row = Array.isArray(rows) ? rows[0] : null;
      return send(200, {ok:true, revision: Number(row?.revision || 0), bytes: Number(row?.bytes || 0), saved: Object.keys(clean).length}, origin);
    }

    if (action === 'book_get') {
      const key = String(data?.bookKey || '');
      if (key.length < 4 || key.length > 400) return send(400, {ok:false, reason:'BAD_BOOK'}, origin);
      const rows = await rpc('noor_book_get', {p_book_key: key});
      const row = Array.isArray(rows) ? rows[0] : null;
      return send(200, {ok:true, pages: Number(row?.pages || 0), bytes: Number(row?.bytes || 0),
        payload: row ? {gzip:false, data: JSON.stringify({pages: row.payload || []})} : null}, origin);
    }

    if (action === 'book_put') {
      const key = String(data?.bookKey || '');
      if (key.length < 4 || key.length > 400) return send(400, {ok:false, reason:'BAD_BOOK'}, origin);
      const pages = await inflate(data?.payload);
      const list = Array.isArray(pages?.pages) ? pages.pages : null;
      if (!list) return send(400, {ok:false, reason:'BAD_PAYLOAD'}, origin);
      const rows = await rpc('noor_book_put', {p_book_key: key, p_subject: subject, p_pages: list.length, p_payload: list});
      const row = Array.isArray(rows) ? rows[0] : null;
      return send(200, {ok:true, bytes: Number(row?.bytes || 0)}, origin);
    }

    if (action === 'status') {
      const rows = await rpc('noor_store_get', {p_subject: subject});
      const row = Array.isArray(rows) ? rows[0] : null;
      return send(200, {ok:true, exists: !!row, revision: Number(row?.revision || 0), bytes: Number(row?.bytes || 0)}, origin);
    }

    return send(400, {ok:false, reason:'UNKNOWN_ACTION'}, origin);
  } catch (e) {
    const reason = String((e as Error).message || '');
    if (reason === 'NOT_CONFIGURED') return send(503, {ok:false, reason:'SERVICE_TEMPORARILY_UNAVAILABLE'}, origin);
    if (/^(RECORD_TOO_LARGE|PATCH_TOO_LARGE|TOO_MANY_KEYS|BOOK_OWNED|BOOK_TOO_LARGE)$/.test(reason)) return send(413, {ok:false, reason}, origin);
    if (reason === 'STORE_FAILED') return send(503, {ok:false, reason}, origin);
    return send(400, {ok:false, reason:'INVALID_REQUEST'}, origin);
  }
});
