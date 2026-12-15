import type { NextConfig } from "next";

// 静的書き出し（out/ フォルダ）→ Cloudflare Workers の静的アセットとして配信する
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
