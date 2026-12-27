import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./seasons.css";

// GitHub Pages ではサイトが /oshitaku-app/ の下に置かれるため、ファイルの場所にこれを付ける
const BASE = "/oshitaku-app";

// 古い iPad などでアプリが動かなかったとき、真っ白にせず原因（iPadのバージョンとエラー）を画面に出す。
// 古いブラウザでも動くよう、わざと昔の書き方（ES5）で書いている。
const BOOT_CHECK = `(function(){var errs=[];window.addEventListener('error',function(e){errs.push(e.message||String(e));});window.addEventListener('unhandledrejection',function(e){var r=e.reason;errs.push('promise: '+((r&&r.message)||r));});setTimeout(function(){if(!document.querySelector('main.app')||document.querySelector('[role=tablist]'))return;var m=navigator.userAgent.match(/OS (\\d+)_(\\d+)/);var v=m?m[1]+'.'+m[2]:'?';var d=document.createElement('div');d.className='boot-msg';d.innerHTML='<p>うまく ひらけませんでした</p><p class="boot-sub">iPad のバージョン: '+v+'</p><p class="boot-sub">'+String(errs[0]||'エラーなし').replace(/</g,'&lt;')+'</p>';document.body.appendChild(d);},6000);})();`;


export const metadata: Metadata = {
  title: "おしたく",
  description: "あさとよるのおしたくチェック",
  manifest: `${BASE}/manifest.webmanifest`,
  appleWebApp: { capable: true, title: "おしたく", statusBarStyle: "default" },
  icons: { apple: `${BASE}/apple-touch-icon.png` },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#fff7e8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja">
      <body>
        <noscript>
          <div className="boot-msg">
            <p>JavaScript がオフになっています</p>
          </div>
        </noscript>
        {children}
        <script dangerouslySetInnerHTML={{ __html: BOOT_CHECK }} />
      </body>
    </html>
  );
}
