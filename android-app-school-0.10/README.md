# تطبيق أندرويد — دفتر المعلم المدرسي (0.10.19)

مصدر تطبيق أندرويد «دفتر المعلم» (package `om.school.notebookwidget`) — نفس التطبيق اللي يفتح الدفتر و يخدم الويدجت، مع متصفح داخلي لصفحات وزارة التربية و تعبئة درجات البوابة.

## النسخة

- **الإصدار:** 0.10.19 — `versionCode 55` (`app/build.gradle`).
- `source.zip` = المصدر الكامل (52 ملف): `app/src` (Java + assets/www + res)، `app/build.gradle`، `build.gradle`، `settings.gradle`، `gradle.properties`، و ملفات README/FIXES.
- ما فيهش أي مفتاح توقيع ولا كلمة سر. التوقيع يقرا كلمة السر من متغيّر بيئة.

## البناء

1. فك `source.zip` في مجلد.
2. يلزم JDK 17 و Android SDK (compileSdk 35، build-tools 35).
3. مفتاح التوقيع: حطّ ملف `app/teacher-notebook-release.jks` (اسم الملف و الـalias `schoolnotebook` كما في `app/build.gradle`)، و صدّر:
   ```
   export ANDROID_KEYSTORE_PASSWORD='…'
   export ANDROID_KEY_ALIAS=schoolnotebook
   export ANDROID_KEY_PASSWORD='…'
   ```
4. `./gradlew assembleRelease` (ولا `gradle assembleRelease`)، الملف يطلع في `app/build/outputs/apk/release/`.
5. تحقّق: `apksigner verify --print-certs` — بصمة SHA-256 لازم تكون `90c0917ad365c2ba30e2ad3e2120f8c3b022d42749f49e87cea3b5438d7243ff` باش التحديث يتنصّب فوق النسخ القديمة.

## شنية فيه هالنسخة

- متصفح داخلي (SiteActivity): كل رابط http/https يبقى داخل التطبيق، بلا متصفح خارجي.
- جلسة الوزارة تبقى (CookieManager + flush)، و بعد الدخول التطبيق يرجع بوحدو لصفحة إدخال الدرجات (حد أقصى محاولتين).
- `window.open` الفارغ يرجّع كائن مزيف truthy باش `checkPopUpBlocker` متاع الوزارة يعدّي، بلا نافذة تغطّي الصفحة.
- تحويل http→https على `moe.gov.om`، و `network_security_config` يسمح بالـcleartext كان لمواقع الوزارة.
- تعبئة «التقويم المستمر»: `assets/www/marks-fill.js` — ترابط بالترتيب (الأول للأول) + تحقّق الاسم (عتبة 0.75)، مجموع العناصر نحوّلوه لـ60، **بلا ما نضغط «حفظ»** — المعلم يراجع و يحفظ بنفسه.
- سجل تشخيص `grades-fill/site-log.txt` داخل مجلد التطبيق، و زر «⤴ السجل» في شريط الأدوات يشاركو.
