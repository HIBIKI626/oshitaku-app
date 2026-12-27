// 季節の背景（app/seasons.css）を作るスクリプト。色や絵を変えたら `node make-seasons.mjs` で作り直す。
// 季節の期間と飾りの絵文字は app/OshitakuApp.tsx の SEASONS にある（名前をそろえること）。
// 絵が見えるのは画面の下の帯だけ（下から約95px）。左＝x200〜480、右＝x690〜1030 が空いている場所。
import { writeFileSync } from "node:fs";

const c = (x, y, r, f, o = 1) => `<circle cx='${x}' cy='${y}' r='${r}' fill='${f}'${o < 1 ? ` opacity='${o}'` : ""}/>`;
const p = (d, f, extra = "") => `<path d='${d}' fill='${f}' ${extra}/>`;
const line = (d, s, w) => `<path d='${d}' fill='none' stroke='${s}' stroke-width='${w}' stroke-linecap='round'/>`;
const flower = (x, y, r, f, m = "#ffe27a") =>
  [[0, -1], [0.95, -0.31], [0.59, 0.81], [-0.59, 0.81], [-0.95, -0.31]]
    .map(([a, b]) => c((x + a * r).toFixed(1), (y + b * r).toFixed(1), (r * 0.72).toFixed(1), f))
    .join("") + c(x, y, (r * 0.45).toFixed(1), m);
const star = (x, y, r, f) =>
  p("M" + Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r;
    return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`;
  }).join(" L") + " Z", f);
const fir = (x, y, s, f, snow) =>
  p(`M${x} ${y - 78 * s} L${x + 22 * s} ${y - 46 * s} L${x - 22 * s} ${y - 46 * s} Z M${x} ${y - 60 * s} L${x + 30 * s} ${y - 22 * s} L${x - 30 * s} ${y - 22 * s} Z M${x} ${y - 38 * s} L${x + 38 * s} ${y} L${x - 38 * s} ${y} Z`, f) +
  (snow ? p(`M${x} ${y - 78 * s} L${x + 11 * s} ${y - 62 * s} L${x} ${y - 66 * s} L${x - 11 * s} ${y - 62 * s} Z`, snow) : "");
const tree = (x, y, trunk, leaves) =>
  line(`M${x} ${y} V${y - 40} M${x} ${y - 24} L${x - 20} ${y - 44} M${x} ${y - 28} L${x + 20} ${y - 46}`, trunk, 7) +
  leaves.map(([a, b, r, f]) => c(x + a, y + b, r, f)).join("");
const carp = (x, y, f, k = 1) =>
  p(`M${x} ${y} Q${x + 55 * k} ${y - 16} ${x + 112 * k} ${y - 5} L${x + 134 * k} ${y - 13} L${x + 127 * k} ${y + 2} L${x + 134 * k} ${y + 16} L${x + 112 * k} ${y + 9} Q${x + 55 * k} ${y + 18} ${x} ${y + 13} Z`, f) +
  c(x + 14, y + 4, 5, "#fff") + c(x + 14, y + 4, 2.4, "#333") +
  line(`M${x + 38 * k} ${y - 3} q8 8 0 15 M${x + 60 * k} ${y - 5} q8 9 0 17 M${x + 82 * k} ${y - 4} q8 8 0 14`, "rgba(255,255,255,.75)", 3);
const ajisai = (x, y, a, b) =>
  p(`M${x - 40} ${y + 18} q18 -26 42 -4 q24 -22 40 4 q-22 22 -40 8 q-22 14 -42 -8 Z`, "#5fa66a") +
  [[-16, -4], [0, -14], [16, -4], [-9, 9], [9, 9], [0, 0]].map(([m, n], i) => flower(x + m, y + n, 7, i % 2 ? a : b, "#fff")).join("");
const pumpkin = (x, y, s) =>
  `<ellipse cx='${x}' cy='${y}' rx='${40 * s}' ry='${30 * s}' fill='#f08a24'/><ellipse cx='${x}' cy='${y}' rx='${20 * s}' ry='${30 * s}' fill='#f8a13c'/>` +
  p(`M${x - 5 * s} ${y - 28 * s} q-2 -14 8 -17 l5 6 q-6 3 -4 12 Z`, "#5b8c3a") +
  p(`M${x - 20 * s} ${y - 4 * s} l8 -12 l8 12 Z M${x + 4 * s} ${y - 4 * s} l8 -12 l8 12 Z M${x - 20 * s} ${y + 6 * s} q20 20 40 0 q-20 8 -40 0 Z`, "#4a2a12");
const bat = (x, y, s, f) => p(`M${x} ${y} q${-6 * s} ${-9 * s} ${-12 * s} ${-3 * s} q${-8 * s} ${-9 * s} ${-20 * s} 0 q${10 * s} ${-1 * s} ${12 * s} ${8 * s} q${9 * s} ${-3 * s} ${20 * s} ${6 * s} q${11 * s} ${-9 * s} ${20 * s} ${-6 * s} q${2 * s} ${-9 * s} ${12 * s} ${-8 * s} q${-12 * s} ${-9 * s} ${-20 * s} 0 q${-6 * s} ${-6 * s} ${-12 * s} ${3 * s} Z`, f);
const balloon = (x, y, f) => line(`M${x} ${y + 20} q-7 20 2 50`, "rgba(120,100,120,.6)", 2) + `<ellipse cx='${x}' cy='${y}' rx='17' ry='21' fill='${f}'/>` + `<ellipse cx='${x - 6}' cy='${y - 7}' rx='4' ry='6' fill='#fff' opacity='.6'/>`;
const scatter = (n, f) => Array.from({ length: n }, (_, i) => f(((i * 173 + 60) % 1180), 100 + ((i * 47) % 84), i)).join("");
const hill = (y, f) => p(`M0 ${y} Q150 ${y - 20} 330 ${y + 2} T700 ${y} T1180 ${y - 6} V220 H0 Z`, f);
const PLUM = "#f58ca6", SAKURA = ["#ffc4d6", "#ffb0c8", "#ffd7e3"], MAPLE = ["#e2572b", "#f08a24", "#d63c2f"];
const canopy = (cols) => [[-28, -50, 20, cols[0]], [26, -52, 21, cols[1]], [0, -62, 24, cols[2]], [-6, -42, 17, cols[1]], [14, -40, 15, cols[0]]];
const fuji = (f) => p("M720 220 L845 120 Q875 108 905 120 L1030 220 Z", f) + p("M845 120 Q875 108 905 120 L932 142 L914 137 L896 152 L876 138 L856 152 L836 137 L818 142 Z", "#fff");

// strip＝上の帯の色 / tab＝あさのタブの色（白い文字が読める濃さ）/ sky・hills＝[あさ, よる] / art(night)＝絵
const S = {
  newyear: { strip: ["#e0453a", "#ffffff"], tab: ["#e0453a", "#b5322a"],
    sky: [["#ffe9b8", "#fff4e0", "#ffd9c7"], ["#23254f", "#3a3474", "#5a3c78"]], hills: [["#f7c66b", "#e9a83f"], ["#6b3f6e", "#8a3b4c"]],
    art: (n) => c(375, 172, 62, n ? "#6a5590" : "#ffc9a8") + c(375, 172, 44, n ? "#f6d873" : "#f2604d") + fuji(n ? "#6e74bd" : "#8fb4dc"),
    front: () => flower(236, 150, 12, PLUM) + flower(270, 178, 8, PLUM) + flower(470, 172, 9, PLUM) + flower(1000, 140, 11, PLUM) },
  yuki: { strip: ["#7db7e0", "#ffffff"], tab: ["#3f86bd", "#2f6893"],
    sky: [["#d6ecfa", "#f2faff", "#d4e8f6"], ["#1d2b52", "#2c4377", "#46639a"]], hills: [["#ffffff", "#e3f0fa"], ["#b9cdea", "#9db6db"]],
    art: () => fir(790, 200, 0.9, "#5b9a86", "#fff") + fir(860, 204, 1.1, "#4b8a77", "#fff") + fir(935, 202, 0.95, "#5b9a86", "#fff") + scatter(16, (x, y, i) => c(x, y, 3 + (i % 3), "#fff", 0.95)),
    front: () => c(375, 184, 25, "#fff") + c(375, 145, 18, "#fff") + p("M358 131 h34 l-4 -20 h-26 Z M352 131 h46 v5 h-46 Z", "#d9534f") + c(368, 143, 2.6, "#333") + c(382, 143, 2.6, "#333") + p("M375 148 l16 4 l-16 3 Z", "#f08a24") + line("M358 160 q17 9 34 0", "#d9534f", 6) + c(375, 178, 2.6, "#333") + c(375, 190, 2.6, "#333") },
  hina: { strip: ["#f7a8bf", "#ffffff", "#9fd3a0"], tab: ["#dd5f86", "#b34468"],
    sky: [["#ffe3ec", "#fff5f3", "#ffdfe6"], ["#33264f", "#523569", "#7a4776"]], hills: [["#b8dfa8", "#97cb8b"], ["#4c6a68", "#3e5a5a"]],
    art: () => line("M700 122 Q800 150 900 128 T1035 150", "#8a5a44", 6) + [[725, 122], [768, 140], [812, 134], [855, 140], [900, 122], [945, 136], [990, 134]].map(([x, y], i) => flower(x, y, 11, i % 2 ? "#ff9fb8" : "#ffc2d1")).join(""),
    front: () => p("M375 122 L440 142 L375 162 L310 142 Z", "#ff9fb8") + p("M310 142 L375 162 L440 142 V154 L375 174 L310 154 Z", "#ffffff") + p("M310 154 L375 174 L440 154 V167 L375 187 L310 167 Z", "#8fcb87") + flower(240, 162, 12, PLUM) + flower(275, 182, 8, "#ffc2d1") + flower(470, 176, 9, PLUM) },
  sakura: { strip: ["#ffb0c8", "#ffffff"], tab: ["#e0608a", "#b8466c"],
    sky: [["#d9f0fb", "#fff3f7", "#ffe1ea"], ["#26305c", "#4a3f78", "#7a5590"]], hills: [["#a9d88c", "#86c26f"], ["#4a7465", "#3b6257"]],
    art: () => tree(330, 200, "#8a5a44", canopy(SAKURA)) + tree(800, 202, "#8a5a44", canopy(SAKURA)) + tree(900, 200, "#8a5a44", canopy(SAKURA)) + tree(985, 203, "#8a5a44", canopy(SAKURA)),
    front: () => tree(425, 206, "#8a5a44", canopy(SAKURA)) + scatter(18, (x, y) => `<ellipse cx='${x}' cy='${y}' rx='5' ry='3.2' fill='#ff9fbd' transform='rotate(${(x * 7) % 180} ${x} ${y})'/>`) },
  koinobori: { strip: ["#4d8fd6", "#ffffff", "#e8604c"], tab: ["#2f78c4", "#235c98"],
    sky: [["#bfe4fa", "#eaf8ff", "#dff3e6"], ["#1f2f5f", "#2f4a86", "#3f6a94"]], hills: [["#93cf7a", "#74b861"], ["#3f7362", "#336152"]],
    art: () => line("M700 212 V100", "#a07a4c", 6) + c(700, 98, 7, "#f0c040") + carp(708, 108, "#3f4a5c", 1.25) + carp(708, 138, "#e8604c", 1.05) + carp(708, 167, "#4d8fd6", 0.9) + c(300, 122, 18, "#fff", 0.9) + c(325, 116, 24, "#fff", 0.9) + c(352, 124, 17, "#fff", 0.9) + c(940, 116, 15, "#fff", 0.9) + c(962, 112, 20, "#fff", 0.9) + c(985, 118, 14, "#fff", 0.9),
    front: () => [235, 262, 380, 410, 440].map((x, i) => line(`M${x} 206 V170`, "#4f9a55", 5) + p(`M${x} 172 q-14 -4 -12 -20 q9 2 12 10 q3 -8 12 -10 q2 16 -12 20 Z`, i % 2 ? "#8a78d6" : "#6f62c4")).join("") },
  tsuyu: { strip: ["#8f86d9", "#ffffff", "#7dc4d6"], tab: ["#6a61c0", "#514998"],
    sky: [["#d5dff2", "#eaf1fa", "#dcead9"], ["#242d55", "#38426f", "#4b5a80"]], hills: [["#a4cf9d", "#84ba80"], ["#446b66", "#375a57"]],
    art: () => scatter(26, (x, y) => line(`M${x} ${y} l-4 14`, "rgba(110,150,215,.65)", 3)),
    front: () => ajisai(300, 174, "#8f86d9", "#b7aef0") + ajisai(400, 176, "#6fa8e6", "#a9cdf5") + ajisai(745, 176, "#d58ad0", "#edb9ea") + ajisai(845, 174, "#6fa8e6", "#a9cdf5") + ajisai(945, 176, "#8f86d9", "#b7aef0") },
  tanabata: { strip: ["#5a63c8", "#ffe27a"], tab: ["#4a55b8", "#38418f"],
    sky: [["#cfdcff", "#eef2ff", "#e6e0ff"], ["#141a45", "#272c6b", "#43408f"]], hills: [["#a7d3a0", "#86bd82"], ["#37625f", "#2b5150"]],
    art: (n) => p("M560 220 Q700 130 1180 96 V130 Q780 160 660 220 Z", n ? "#6f78d8" : "#ffffff", "opacity='.55'") + scatter(18, (x, y, i) => star(x, y, 6 + (i % 3) * 3, n ? "#ffe27a" : "#f2bd3a")),
    front: () => line("M330 214 Q345 150 430 104", "#5f9f4e", 7) + [[352, 158, "#f27a8a"], [378, 136, "#f6c945"], [404, 120, "#6fa8e6"], [338, 186, "#9a86e0"]].map(([x, y, f]) => p(`M${x} ${y} q24 -8 38 4 q-22 8 -38 -4 Z`, "#7cbc62") + `<rect x='${x + 12}' y='${y + 8}' width='13' height='34' rx='2' fill='${f}'/>`).join("") },
  natsu: { strip: ["#3fa7dc", "#ffffff"], tab: ["#1f86bd", "#176892"],
    sky: [["#a9e0fb", "#e4f7ff", "#fff3cf"], ["#152c57", "#1f4d80", "#2f6f98"]], hills: [["#58bfe3", "#f3d694"], ["#2a7ba6", "#8f8468"]],
    art: (n) => c(340, 142, 34, n ? "#f6e6a8" : "#ffb52e") + (n ? "" : c(340, 142, 46, "#ffd569", 0.45)) + p("M850 184 h96 l-16 20 h-62 Z", "#e8604c") + p("M893 106 V178 H852 Z", "#ffffff") + p("M901 116 V178 H936 Z", "#ffe9b0") + line("M897 104 V184", "#8a6a4a", 4) + [[745, 120], [985, 126]].map(([x, y]) => c(x, y, 15, "#fff", 0.9) + c(x + 22, y - 6, 20, "#fff", 0.9) + c(x + 44, y, 15, "#fff", 0.9)).join(""),
    front: () => [[245, 168], [440, 172]].map(([x, y]) => line(`M${x} 214 V${y}`, "#4f9a55", 5) + Array.from({ length: 10 }, (_, i) => `<ellipse cx='${x}' cy='${y - 17}' rx='5.5' ry='10' fill='#ffc21f' transform='rotate(${i * 36} ${x} ${y})'/>`).join("") + c(x, y, 11, "#8a5a2c")).join("") },
  tsukimi: { strip: ["#8a78c4", "#ffe9a8"], tab: ["#7a5fae", "#5d4788"],
    sky: [["#e6dcf5", "#fdf3e0", "#f7e3c0"], ["#181c42", "#2e2c62", "#4f4079"]], hills: [["#d3c07a", "#bda75e"], ["#5a5566", "#494557"]],
    art: () => c(375, 150, 54, "#ffe9a8", 0.45) + c(375, 150, 42, "#ffdf80") + c(362, 140, 7, "#f2c95c", 0.6) + c(390, 160, 9, "#f2c95c", 0.6),
    front: (n) => [720, 748, 776, 804, 930, 958, 986, 1012].map((x, i) => { const y = 122 + (i % 3) * 9; return line(`M${x} 212 Q${x + 2} 160 ${x + 14} ${y}`, "#a58d4a", 3) + line(`M${x + 14} ${y} q13 2 19 17 M${x + 11} ${y + 9} q12 3 16 16 M${x + 9} ${y + 18} q9 3 13 14`, n ? "#f3e3b4" : "#c79a45", 5); }).join("") + [[846, 190], [868, 190], [890, 190], [857, 172], [879, 172], [868, 154]].map(([x, y]) => c(x, y, 11, "#fffdf5")).join("") + p("M832 200 h72 l-7 14 h-58 Z", "#c98d4f") },
  halloween: { strip: ["#f08a24", "#5a3b86"], tab: ["#6b479c", "#503377"],
    sky: [["#ffe2b8", "#fff1dc", "#ead9f5"], ["#1c1538", "#3a2460", "#6b3a72"]], hills: [["#a98bc9", "#8a6bb0"], ["#33244f", "#251a3d"]],
    art: (n) => p("M790 206 V140 h16 v-14 l14 -22 l14 22 v26 h34 v-34 l18 -26 l18 26 v88 Z", n ? "#170f2c" : "#6b4a94") + [[812, 150], [880, 134], [846, 172], [880, 172]].map(([x, y]) => `<rect x='${x}' y='${y}' width='10' height='14' rx='4' fill='#ffd65a'/>`).join("") + bat(740, 124, 1, n ? "#c9a6f0" : "#5a3b86") + bat(985, 118, 1.2, n ? "#c9a6f0" : "#5a3b86") + bat(250, 122, 1, n ? "#c9a6f0" : "#5a3b86") + bat(462, 126, 0.8, n ? "#c9a6f0" : "#5a3b86"),
    front: () => pumpkin(330, 176, 1) + pumpkin(412, 184, 0.75) + pumpkin(980, 186, 0.7) },
  momiji: { strip: ["#e2572b", "#f6c04a"], tab: ["#c4492a", "#98361e"],
    sky: [["#ffe6bf", "#fff5e2", "#ffdcb8"], ["#2a2148", "#4f3058", "#7f4350"]], hills: [["#e0b35c", "#c9953f"], ["#6e4a48", "#58393b"]],
    art: () => p("M680 220 L790 126 L860 176 L930 120 L1050 220 Z", "#c98a5a", "opacity='.45'") + tree(320, 202, "#7a4a32", canopy(MAPLE)) + tree(790, 202, "#7a4a32", canopy(["#f08a24", "#f6b73c", "#e2572b"])) + tree(885, 200, "#7a4a32", canopy(MAPLE)) + tree(975, 203, "#7a4a32", canopy(["#f6b73c", "#f08a24", "#f6c95a"])),
    front: () => tree(415, 206, "#7a4a32", canopy(["#f6b73c", "#f08a24", "#f6c95a"])) + scatter(16, (x, y, i) => star(x, y, 7, MAPLE[i % 3])) },
  xmas: { strip: ["#d23b36", "#ffffff", "#3c9258"], tab: ["#c93530", "#992622"],
    sky: [["#dff0ea", "#f7fcf8", "#fbe4e0"], ["#132447", "#1f3f63", "#2f5f74"]], hills: [["#ffffff", "#e6f1f3"], ["#c4d6ea", "#a8bfdc"]],
    art: () => scatter(16, (x, y, i) => c(x, y, 3 + (i % 3), "#fff", 0.95)) + fir(320, 204, 0.8, "#4f9a68", "#fff") + fir(985, 204, 0.85, "#4f9a68", "#fff"),
    front: () => fir(395, 208, 1.15, "#2f7d4c") + star(395, 116, 12, "#ffc92e") + [[388, 146, "#ff6b6b"], [404, 160, "#ffd93d"], [380, 176, "#6fa8e6"], [408, 190, "#ff6b6b"], [372, 198, "#ffd93d"], [394, 200, "#fff"]].map(([x, y, f]) => c(x, y, 5, f)).join("") + p("M800 206 V160 h84 v46 Z", "#b5693f") + p("M788 164 L842 116 L896 164 Z", "#fff") + "<rect x='816' y='172' width='18' height='18' rx='2' fill='#ffe27a'/><rect x='852' y='172' width='18' height='34' rx='2' fill='#7a4326'/>" },
  birthday: { strip: ["#ff8fab", "#ffd93d", "#7ed0f0", "#a6e08f"], tab: ["#e0568a", "#b53f6b"],
    sky: [["#ffe3f0", "#fff8dc", "#dff4ff"], ["#2b2560", "#4a3488", "#7a4796"]], hills: [["#ffd1dc", "#ffb3c7"], ["#6b4a8c", "#573a78"]],
    art: () => scatter(24, (x, y, i) => x < 370 ? "" : `<rect x='${x}' y='${y}' width='7' height='11' rx='2' fill='${["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#c77dff"][i % 5]}' transform='rotate(${(x * 5) % 180} ${x} ${y})'/>`),
    front: () => balloon(720, 124, "#ff8fab") + balloon(764, 138, "#ffd05a") + balloon(806, 122, "#7ec8f0") + balloon(1000, 126, "#a98bf0") + p("M850 206 v-32 q0 -8 8 -8 h72 q8 0 8 8 v32 Z", "#fff") + p("M850 184 v-10 q0 -8 8 -8 h72 q8 0 8 8 v10 q-11 12 -22 0 q-11 12 -22 0 q-11 12 -22 0 q-11 12 -22 0 Z", "#ff9fbd") + [870, 894, 918].map((x) => `<rect x='${x - 3}' y='142' width='6' height='24' fill='#7ec8f0'/>` + p(`M${x} 126 q8 9 0 15 q-8 -6 0 -15 Z`, "#ff9f43")).join("") },
};

const uri = (inner) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1180 220' preserveAspectRatio='xMidYMax slice'>${inner}</svg>`;
  return `url("data:image/svg+xml,${svg.replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
};
const strip = (cols) => `repeating-linear-gradient(90deg, ${cols.map((f, i) => `${f} ${i * 40}px, ${f} ${(i + 1) * 40}px`).join(", ")})`;

let css = "/* このファイルは make-seasons.mjs が作る（直接直さない）。季節ごとの背景 */\n";
for (const [name, s] of Object.entries(S)) {
  ["morning", "night"].forEach((mode, n) => {
    const [a, b, d] = s.sky[n];
    const [h1, h2] = s.hills[n];
    const scene = uri(s.art(!!n) + hill(192, h1) + p("M0 208 Q200 192 420 207 T860 206 T1180 202 V220 H0 Z", h2) + s.front(!!n));
    css += `.app.season-${name}.${mode} {\n  background:\n    ${strip(s.strip)} top / 100% 10px no-repeat,\n    ${scene} bottom / 100% 200px no-repeat,\n    linear-gradient(180deg, ${a} 0%, ${b} 50%, ${d} 100%);\n}\n`;
  });
  css += `.season-${name}.morning .tab.active {\n  background: ${s.tab[0]};\n  box-shadow: 0 4px 0 ${s.tab[1]};\n}\n`;
}
writeFileSync(new URL("./app/seasons.css", import.meta.url), css);
console.log("app/seasons.css", css.length, "bytes", Object.keys(S).length, "seasons");
