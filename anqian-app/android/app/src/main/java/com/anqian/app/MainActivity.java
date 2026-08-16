package com.anqian.app;

import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.graphics.Color;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // 透明状态栏：内容延伸到状态栏下方
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
        );
        // 透明导航栏
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

        // 禁用 WebView 缓存，确保每次加载都获取最新页面
        try {
            WebView webView = (WebView) getWindow().getDecorView().findViewById(
                getResources().getIdentifier("android.webkit.WebView", null, null)
            );
            if (webView == null) {
                // Capacitor 内部 WebView 查找方式
                webView = new WebView(this);
            }
            WebSettings ws = webView.getSettings();
            ws.setCacheMode(WebSettings.LOAD_NO_CACHE);
            ws.setDomStorageEnabled(true);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        // App 从后台切回前台时，向页面注入 JS 触发 checkAutoReset()
        try {
            // Capacitor 的 WebView 通常位于主布局的最后一个子 View
            View root = getWindow().getDecorView().findViewById(android.R.id.content);
            if (root instanceof android.view.ViewGroup) {
                android.view.ViewGroup vg = (android.view.ViewGroup) root;
                for (int i = 0; i < vg.getChildCount(); i++) {
                    View child = vg.getChildAt(i);
                    if (child instanceof WebView) {
                        ((WebView) child).evaluateJavascript(
                            "if(typeof checkAutoReset==='function')checkAutoReset();", null
                        );
                        break;
                    }
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
