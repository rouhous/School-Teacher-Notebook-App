# دفتر المعلم المدرسي — تطبيق أندرويد أصلي

`applicationId com.rouhous.schoolnotebook` · minSdk 26 · targetSdk 35 · بلا أي اعتماديات خارجية.

## الدخول
- الصفحة تتحمّل من `https://rouhous.github.io/School-Teacher-Notebook-App/school-edition/daftar.html?native=1`.
- زر Google في التطبيق يفتح **Chrome Custom Tab** على
  `https://rouhous.github.io/School-Teacher-Notebook-App/school-edition/native-login.html`
  (لازم يكون من هذا الأصل بالضبط — CORS مقفول عليه).
- صفحة الدخول تطلب رمزًا مرة واحدة (`{action:"mint"}`) وترجع `rouhousnotebook://auth?code=…`.
- التطبيق يستبدل الرمز بجلسة (`{action:"redeem"}`) ويحقنها في الصفحة عبر
  `window.daftarNativeSession(credential, data)`. **التوكن ما يعدّيش في URL.**
- البصمة (WebAuthn): التطبيق يعرض إصدار WebView للصفحة عبر `AndroidBridge.caps()`، والصفحة تخفي زر
  البصمة إذا `passkey!==true` (WebView < 105).

## البناء (بلا Gradle)
```sh
AJ=/path/to/android-35/android.jar ; BT=/path/to/build-tools
$BT/aapt2 compile --dir res -o build/res.zip
$BT/aapt2 link -o build/app.apk -I $AJ --manifest AndroidManifest.xml -R build/res.zip \
  --java build/gen --min-sdk-version 26 --target-sdk-version 35 \
  --version-code 2 --version-name 0.2.0-native --auto-add-overlay
javac -encoding UTF-8 -d build/classes -cp $AJ build/gen/com/rouhous/schoolnotebook/R.java $(find java -name '*.java')
$BT/d8 --min-api 26 --lib $AJ --output build/dex $(find build/classes -name '*.class')
cp build/app.apk build/unsigned.apk && (cd build/dex && zip -q ../unsigned.apk classes.dex)
$BT/zipalign -p -f 4 build/unsigned.apk build/aligned.apk
$BT/apksigner sign --ks <keystore> --ks-key-alias schoolnotebook --ks-pass file:<pw> --key-pass file:<pw> \
  --out <out>.apk build/aligned.apk
```
ملاحظة: ملف كلمة السر لازم يكون **سطرين** (كلمة المخزن + كلمة المفتاح).

## المفتاح (المسار فقط — بلا كلمة سر)
- Keystore: `/home/sandbox/keys/school-notebook-release.jks` — alias `schoolnotebook`
- كلمة السر: `/home/sandbox/keys/school-notebook-release.pass` (ملف محلي، 600)
- المفتاح وكلمة السر **ما يدخلوش الريبو**. كل تحديث بنفس المفتاح وversionCode يزيد.
- SHA-1: `a10425aaa52e12f91f90dabd0a84fcc7910db059`
