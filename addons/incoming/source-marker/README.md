# Source marker (platform + version) for the Noor extension — portable patch

**الخلاصة:** هذا الباتش يخلّي كل نداء للسيرفر يقول من وين جاء — `app` (داخل جاهز للدَّفتر) / `firefox` / `edge` / `chrome` / `unknown` — و بأي إصدار. السيرفر (دالة `jn-usage`، جدول `jn_source`) يسجّل لكل معرف نور: أول مصدر و تاريخه، آخر مصدر و تاريخه، و هل دخل من التطبيق أبدًا. هذا هو أساس بونص التطبيق.

المستودع: `rouhous/School-Teacher-Notebook-App` — المكان الموجود فيه الباتشات فعلًا هو `addons/incoming/` (فيه `noor-attachment-publisher-v2.8.120.patch` و غيرها)، فحطّوا هذا المجلد هناك: `addons/incoming/source-marker/`.

## What it changes

Only three files, nothing else:

| file | change |
|---|---|
| `noor-license.js` | adds `PLATFORM` / `VERSION` / `PLAT`, and appends `...PLAT` to the 3 `body:JSON.stringify({...})` calls (status/allow/claim/prepmark, restore, install) |
| `noor-teacher-store.js` | adds `PLATFORM` / `VERSION`, and wraps `post()` body as `{...body,platform:PLATFORM,version:VERSION}` |
| `manifest.json` | version bump only |

Detection order matters and is deliberate: **app first** (the app's WebView spoofs a desktop Chrome UA, so UA alone would read `chrome`), then Firefox, then Edge (`Edg/`), then Chrome.

## Two ways to apply

1. **Exact patch** against the live 2.9.50 tree (`addons/files` / archive copy):

       patch -p1 < source-marker-v2.9.51.patch

2. **Portable applier** for any archive copy (2.8.240 / 2.8.242 / 2.9.41 / 2.9.43 / 2.9.50 …), idempotent, fails loudly if an anchor is gone:

       python3 apply-source-marker.py <extension-dir> --version <new-version>
       python3 apply-source-marker.py <extension-dir> --check     # dry run

   Best place: run it in the build script on the extracted extension folder, right before zipping, so no future official build can silently lose the marker.

## Proof it reproduces the delivered 2.9.51

Applying either route to a clean extract of the **live 2.9.50** from AMO gives byte-identical files to the delivered `jahez-linoor-2.9.51-test-unsigned.xpi`:

```
noor-license.js        sha256 732e5c536ce965b40598119b108f7076b6ad99956c8fba0177bd8c1422962329
noor-teacher-store.js  sha256 f8b6d5fd01896b1f23681035cbd81b912f9740e1611d55f465f62d8cc1790249
manifest.json          semantically equal (version 2.9.51)
```

Both files pass `node --check`. See `VERIFY.txt` for the full run.

## Caveats (read before the next official build)

1. **Edge on Android** sends `EdgA/…`, which the current regex reads as `chrome`. Desktop Edge is correct. If Edge Android matters, change `/Edg\//` to `/EdgA?\//` in both files (2 places) — that is a new build, not this patch.
2. **School/free edition has no `jn-usage`.** It licenses through `noor-addon-license` and has no lesson quota, so the applier skips its `noor-license.js` on purpose. Tagging it would need a server-side change to that function first.
3. **The server stores the marker only in `jn-usage`.** `noor-teacher-store` now receives `platform`/`version` but does not record them; that is enough, because every session calls `jn-usage` (status) before any sync.
4. **Old builds stay `unknown`.** Installs from Dec 6–21 have no source history; the ledger starts with the first call from a marked build.
5. **The in-app version string is the extension version** (`browser.runtime.getManifest()` returns what the app's shim fakes, 2.8.240), not the APK version. To record the APK build, read `AndroidBridge.appVersion` — one optional line, not in this patch.

## Files here

- `apply-source-marker.py` — portable applier (idempotent, dry-run, cross-version)
- `source-marker-v2.9.51.patch` — exact `patch -p1` diff, 2.9.50 → 2.9.51
- `VERIFY.txt` — the checks I ran, with outputs
