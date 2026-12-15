"use client";

import dynamic from "next/dynamic";

// iPad の中に保存したデータ（localStorage）を使うため、画面はブラウザの中だけで組み立てる
const OshitakuApp = dynamic(() => import("./OshitakuApp"), {
  ssr: false,
  loading: () => <main className="app" />,
});

export default function Page() {
  return <OshitakuApp />;
}
