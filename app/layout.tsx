import type { Metadata, Viewport } from "next";
import "./globals.css";

// GitHub Pages ではサイトが /oshitaku-app/ の下に置かれるため、ファイルの場所にこれを付ける
const BASE = "/oshitaku-app";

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
      <body>{children}</body>
    </html>
  );
}
