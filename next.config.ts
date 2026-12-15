import type { NextConfig } from "next";

// 静的書き出し（out/ フォルダ）→ GitHub Pages（https://hibiki626.github.io/oshitaku-app/）で配信する
// ※ 社長判断による社内ルールの例外（2026-12-15）。詳細は AGENTS.md
const BASE_PATH = "/oshitaku-app";

const nextConfig: NextConfig = {
  output: "export",
  basePath: BASE_PATH,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
