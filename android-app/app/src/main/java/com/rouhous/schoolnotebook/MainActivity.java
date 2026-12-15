package com.rouhous.schoolnotebook;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

import om.school.notebookwidget.LessonAlertService;
import om.school.notebookwidget.LessonAlarmScheduler;
import om.school.notebookwidget.ScheduleWidget;
import om.school.notebookwidget.WeeklyScheduleWidget;

/**
 * School teacher notebook (دفتر المعلم المدرسي) — WebView shell with the timetable widgets built in.
 *
 * Login: the page runs in "native" mode (?native=1) and calls AndroidBridge.openAuth(), which opens
 * the sign-in page in a Chrome Custom Tab. Google then redirects to
 * rouhousnotebook://auth?code=... ; this activity catches that deep link, exchanges the one-time code
 * for a session at the edge function, and hands the session to the page. No Google SDK in the WebView.
 */
public class MainActivity extends Activity {

    static final String NOTEBOOK_URL =
            "https://rouhous.github.io/School-Teacher-Notebook-App/school-edition/daftar.html?native=1";
    static final String AUTH_URL =
            "https://rouhous.github.io/School-Teacher-Notebook-App/school-edition/native-login.html";
    static final String SESSION_FN =
            "https://czljzhwmtqmtmlsbwgyz.supabase.co/functions/v1/school-teacher-session";
    static final String SCHEME = "rouhousnotebook";
    static final String HOST = "auth";

    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFFFFFFFF);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (u == null) return false;
                if (SCHEME.equals(u.getScheme())) { handleDeepLink(u); return true; }
                String host = u.getHost() == null ? "" : u.getHost();
                if (host.equals("rouhous.github.io") || host.equals("www.rouhous.com") || host.equals("rouhous.com")) {
                    return false; // stay inside the app
                }
                openExternal(u);
                return true;
            }
        });

        web.loadUrl(NOTEBOOK_URL);

        Intent in = getIntent();
        if (in != null && in.getData() != null) handleDeepLink(in.getData());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent != null && intent.getData() != null) handleDeepLink(intent.getData());
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) { web.goBack(); return; }
        super.onBackPressed();
    }

    private void openExternal(Uri u) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, u);
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(i);
        } catch (Exception ignored) { }
    }

    /** Opens the sign-in page in a Chrome Custom Tab (plain intent + Custom Tabs extras, no library). */
    private void openAuthTab() {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(AUTH_URL));
        i.addCategory(Intent.CATEGORY_BROWSABLE);
        i.putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", 0xFF0284C7);
        i.putExtra("android.support.customtabs.extra.SHOW_TITLE", true);
        try {
            startActivity(i);
        } catch (Exception e) {
            openExternal(Uri.parse(AUTH_URL));
        }
    }

    /** rouhousnotebook://auth?code=... — one-time, short-lived, verified on the server. */
    private void handleDeepLink(Uri u) {
        if (!SCHEME.equals(u.getScheme()) || !HOST.equals(u.getHost())) return;
        String code = u.getQueryParameter("code");
        if (code == null || !code.matches("[A-Za-z0-9_-]{16,200}")) {
            if (u.getQueryParameter("cancel") != null) fail("cancel");
            return;
        }
        exchange(code);
    }

    private void exchange(final String code) {
        new Thread(new Runnable() {
            @Override public void run() {
                String body = null;
                try {
                    JSONObject payload = new JSONObject();
                    payload.put("action", "redeem");
                    payload.put("code", code);
                    byte[] out = payload.toString().getBytes(StandardCharsets.UTF_8);
                    HttpURLConnection c = (HttpURLConnection) new URL(SESSION_FN).openConnection();
                    c.setRequestMethod("POST");
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(15000);
                    c.setDoOutput(true);
                    c.setRequestProperty("content-type", "application/json");
                    try (OutputStream os = c.getOutputStream()) { os.write(out); }
                    int status = c.getResponseCode();
                    InputStream is = status >= 400 ? c.getErrorStream() : c.getInputStream();
                    body = read(is);
                    if (status < 200 || status >= 300) body = null;
                } catch (Exception ignored) { body = null; }
                final String result = body;
                ui.post(new Runnable() {
                    @Override public void run() {
                        if (result == null) {
                            fail("expired");
                            return;
                        }
                        String data = "null", cred = "null";
                        try {
                            JSONObject j = new JSONObject(result);
                            if (j.optBoolean("ok")) {
                                if (j.optJSONObject("data") != null) data = j.getJSONObject("data").toString();
                                String c = j.optString("credential", "");
                                if (c.length() > 0) cred = JSONObject.quote(c);
                            }
                        } catch (Exception ignored) { }
                        if ("null".equals(cred)) { fail("expired"); return; }
                        web.evaluateJavascript(
                                "window.daftarNativeSession&&window.daftarNativeSession(" + cred + "," + data + ")", null);
                    }
                });
            }
        }, "auth-exchange").start();
    }

    private void fail(final String kind) {
        web.evaluateJavascript(
                "window.daftarNativeSessionError&&window.daftarNativeSessionError('" + kind + "')", null);
    }

    /** WebView version + whether this WebView can do WebAuthn (public-key credentials). */
    private String capsJson() {
        String version = "";
        boolean passkey = false;
        try {
            android.content.pm.PackageInfo pi = WebView.getCurrentWebViewPackage();
            if (pi != null && pi.versionName != null) {
                version = pi.versionName;
                int major = 0;
                try { major = Integer.parseInt(version.split("\\.")[0]); } catch (Exception ignored) { }
                passkey = major >= 105;   // Chromium 105+ ships public-key credentials in the Android WebView
            }
        } catch (Throwable ignored) { }
        JSONObject o = new JSONObject();
        try { o.put("webview", version); o.put("passkey", passkey); } catch (Exception ignored) { }
        return o.toString();
    }

    private static String read(InputStream is) throws Exception {
        if (is == null) return null;
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
        is.close();
        return new String(bos.toByteArray(), StandardCharsets.UTF_8);
    }

    /** JS bridge used by the notebook page (same names the school page already expects). */
    private class Bridge {

        @JavascriptInterface
        public void setSnapshot(String json) {
            if (json == null) return;
            try {
                SharedPreferences p = getSharedPreferences("widget", Context.MODE_PRIVATE);
                p.edit().putString("snapshot", json).apply();
                LessonAlarmScheduler.schedule(MainActivity.this, json);
                ScheduleWidget.refresh(MainActivity.this);
                WeeklyScheduleWidget.refresh(MainActivity.this);
            } catch (Throwable ignored) { }
        }

        @JavascriptInterface
        public void openLink(final String url) {
            if (url == null) return;
            ui.post(new Runnable() {
                @Override public void run() {
                    try { openExternal(Uri.parse(url)); } catch (Exception ignored) { }
                }
            });
        }

        @JavascriptInterface
        public String caps() {
            return capsJson();
        }

        @JavascriptInterface
        public void openAuth() {
            ui.post(new Runnable() {
                @Override public void run() { openAuthTab(); }
            });
        }

        @JavascriptInterface
        public void stopAlert() {
            try {
                LessonAlarmScheduler.stopEverything(MainActivity.this);
                LessonAlertService.stopNow(MainActivity.this);
            } catch (Throwable ignored) { }
        }

        @JavascriptInterface
        public void testAlert() {
            try { LessonAlertService.deliver(MainActivity.this, "تجربة تنبيه دفتر المعلم"); }
            catch (Throwable ignored) { }
        }
    }
}
