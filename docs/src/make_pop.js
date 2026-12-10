// 「体験者募集中」のギザギザの POP（赤・黄・赤・黄の重ねたギザギザ、黒い縁取りの文字）を作る（HTML/SVG -> PNG、背景は透明）。
// ポスターや TikTok の画像に貼って使う。字体は BIZ UDPゴシックだけ（ルートの CLAUDE.md）。
// 描く前に research-materials/src/fonts/setup_font.sh を実行して字体を入れておく。
//
//   node docs/src/make_pop.js
//
// 出力：docs/pop/OshiFit_POP_体験者募集中.png（1600×1100・透明）
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'pop');
fs.mkdirSync(OUT, { recursive: true });

const W = 1600, H = 1100, CX = 800, CY = 540;
// ギザギザの星形（とがりの数・長さを少しずつ変えて手描きらしくする）
const burst = (n, rx, ry, depth, seed) => {
  let s = seed; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * 2 * i) / (n * 2) - Math.PI / 2;
    const k = i % 2 === 0 ? 1 + (rnd() - 0.5) * 0.16 : 1 - depth + (rnd() - 0.5) * 0.06;
    pts.push(`${(CX + Math.cos(a) * rx * k).toFixed(1)},${(CY + Math.sin(a) * ry * k).toFixed(1)}`);
  }
  return pts.join(' ');
};
const outer = burst(22, 760, 520, 0.2, 7);
const inner = burst(22, 640, 420, 0.17, 7);
// 中にもう一重の赤いギザギザ（とがりの位置を半分ずらす）と、その内側の黄色
const inner2 = burst(20, 545, 345, 0.15, 11);
const inner3 = burst(20, 480, 295, 0.13, 11);

const T = 'font-family="BIZ UDPGothic" font-weight="700" text-anchor="middle" stroke-linejoin="round" paint-order="stroke"';
const word = (txt, x, y, size, rot) => `
  <g transform="rotate(${rot} ${x} ${y})">
    <text x="${x + 14}" y="${y + 16}" ${T} font-size="${size}" fill="#1A1A1A" stroke="#1A1A1A" stroke-width="${size * 0.2}">${txt}</text>
    <text x="${x}" y="${y}" ${T} font-size="${size}" fill="#FFF200" stroke="#1A1A1A" stroke-width="${size * 0.16}">${txt}</text>
  </g>`;

const html = `<!doctype html><meta charset="utf-8"><style>*{margin:0;padding:0}html,body{background:transparent}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs><filter id="sh" x="-10%" y="-10%" width="130%" height="130%"><feDropShadow dx="14" dy="18" stdDeviation="10" flood-color="#000" flood-opacity=".28"/></filter></defs>
  <polygon points="${outer}" fill="#E60023" stroke="#fff" stroke-width="14" stroke-linejoin="round" filter="url(#sh)"/>
  <polygon points="${inner}" fill="#FFE600"/>
  <polygon points="${inner2}" fill="#E60023"/>
  <polygon points="${inner3}" fill="#FFE600"/>
  ${word('体験者', 790, 480, 205, -6)}
  ${word('募集中！', 800, 730, 235, -6)}
</svg>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const f = path.join(OUT, 'OshiFit_POP_体験者募集中.png');
  await p.screenshot({ path: f, omitBackground: true });
  await b.close();
  console.log('saved', f);
})();
