package app.drugdirectory;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import java.io.OutputStream;

public class MainActivity extends Activity {
    static final String HOME = "https://clanbrother.github.io/DRUG-REPOSITORY/";
    static final int PICK = 1, SAVE = 2;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private String backup;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url.startsWith(HOME)) return false;
                if (url.startsWith("https://")) startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) offline();
            }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) {
                if (r.isForMainFrame()) offline();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                startActivityForResult(i, PICK);
                return true;
            }
        });
        web.loadUrl(HOME);
    }

    private void offline() {
        String page = "<meta name=viewport content='width=device-width'><body style='font-family:sans-serif;text-align:center;padding:30vh 24px;color:#2e2650'>"
            + "<h2>Could not open Drug Directory</h2><p>Connect to the internet and try again. It works offline after the first successful open.</p>"
            + "<a href='" + HOME + "' style='color:#6d4fd8;font-weight:bold'>Try again</a></body>";
        web.loadDataWithBaseURL(null, page, "text/html", "utf-8", null);
    }

    class Bridge {
        @JavascriptInterface public void saveBackup(final String json, final String name) {
            runOnUiThread(new Runnable() { public void run() {
                backup = json;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(i, SAVE);
            }});
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == PICK && picking != null) {
            picking.onReceiveValue(uri == null ? null : new Uri[]{uri});
            picking = null;
        } else if (code == SAVE && uri != null && backup != null) {
            try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                out.write(backup.getBytes("UTF-8"));
                Toast.makeText(this, "Backup saved", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, "Backup could not be saved", Toast.LENGTH_LONG).show();
            }
        }
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
