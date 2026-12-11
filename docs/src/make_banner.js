// OshiFit のアイコンと研究のイラストを並べた横長の画像を作る（1920×1080・16:9）。
// 左：アイコン・名前・ひとこと。右：スマホの中の「2つの未来」（今のまま／整えた）と、うちわを持つファン。
// 字体は BIZ UDPゴシックだけ（ルートの CLAUDE.md）。絵文字は使わず、絵はすべて図形（SVG）で描く。
// 描く前に research-materials/src/fonts/setup_font.sh を実行して字体を入れておく。
//
//   node docs/src/make_banner.js
//
// 出力：docs/banner/OshiFit_banner_1920x1080.png
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'banner');
fs.mkdirSync(OUT, { recursive: true });
const ICON = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'line', 'icon.png')).toString('base64');

const C = { red:'#E60023', mizu:'#49C5EA', navy:'#0B3C6E', ink:'#24303F', sub:'#5A6676', skin:'#F7D7C2', hair:'#3B2A25', bg:'#FFF5F7' };
const FONT = "'BIZ UDPGothic','BIZ UDPゴシック',sans-serif";
const star = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s / 104})"><path d="M0 -52C8 -16 16 -8 52 0 16 8 8 16 0 52 -8 16 -16 8 -52 0 -16 -8 -8 -16 0 -52Z" fill="${c}"/></g>`;
const heart = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s / 84})"><path d="M0 28C-30 6 -40 -8 -30 -20 -22 -29 -8 -26 0 -14 8 -26 22 -29 30 -20 40 -8 30 6 0 28Z" fill="${c}"/></g>`;

// 似顔のアバター（mood: 1=元気、0=お疲れ）
const avatar = (x, y, s, mood, shirt) => {
  const mouth = mood ? `<path d="M-16 22 Q0 38 16 22" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`
                     : `<path d="M-14 30 Q0 22 14 30" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`;
  const eyes = mood ? `<path d="M-30 -2 q8 -10 16 0 M14 -2 q8 -10 16 0" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`
                    : `<circle cx="-22" cy="0" r="5" fill="${C.ink}"/><circle cx="22" cy="0" r="5" fill="${C.ink}"/><path d="M-34 14 q12 6 24 0 M10 14 q12 6 24 0" fill="none" stroke="#9AA4B2" stroke-width="3" stroke-linecap="round"/>`;
  const cheek = mood ? `<ellipse cx="-36" cy="16" rx="9" ry="6" fill="#FF9DB5" opacity=".8"/><ellipse cx="36" cy="16" rx="9" ry="6" fill="#FF9DB5" opacity=".8"/>` : '';
  const sweat = mood ? '' : `<path d="M52 -30 q8 14 0 20 q-8 -6 0 -20z" fill="${C.mizu}"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})">
    <path d="M-78 150 Q-78 74 0 74 Q78 74 78 150 Z" fill="${shirt}"/>
    <rect x="-14" y="50" width="28" height="30" fill="${C.skin}"/>
    <ellipse cx="0" cy="0" rx="62" ry="68" fill="${C.skin}"/>
    <path d="M-66 6 Q-70 -76 0 -74 Q70 -76 66 6 Q60 -34 30 -40 Q0 -20 -34 -38 Q-60 -30 -66 6Z" fill="${C.hair}"/>
    ${eyes}${cheek}${mouth}${sweat}
  </g>`;
};

// レーダー（5角形）
const radar = (x, y, r, vals, col) => {
  const pt = (k, v) => { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; return `${(x + Math.cos(a) * r * v).toFixed(1)},${(y + Math.sin(a) * r * v).toFixed(1)}`; };
  const ring = v => [0, 1, 2, 3, 4].map(k => pt(k, v)).join(' ');
  return `<polygon points="${ring(1)}" fill="#fff" stroke="#DCE3EC" stroke-width="2"/>
    <polygon points="${ring(.6)}" fill="none" stroke="#DCE3EC" stroke-width="2" stroke-dasharray="5 5"/>
    <polygon points="${vals.map((v, k) => pt(k, v)).join(' ')}" fill="${col}" fill-opacity=".25" stroke="${col}" stroke-width="4" stroke-linejoin="round"/>`;
};

// 未来のカード（スマホの中）
const card = (x, y, label, sub, mood, col, vals, bar) => `
  <g transform="translate(${x},${y})">
    <rect x="0" y="0" width="250" height="470" rx="26" fill="#fff" stroke="${col}" stroke-width="5"/>
    <rect x="0" y="0" width="250" height="64" rx="26" fill="${col}"/><rect x="0" y="34" width="250" height="30" fill="${col}"/>
    <text x="125" y="44" text-anchor="middle" font-size="30" font-weight="700" fill="#fff" font-family="${FONT}">${label}</text>
    <text x="125" y="98" text-anchor="middle" font-size="22" font-weight="700" fill="${C.sub}" font-family="${FONT}">${sub}</text>
    ${avatar(125, 190, .62, mood, col)}
    ${radar(125, 345, 62, vals, col)}
    <text x="24" y="444" font-size="21" font-weight="700" fill="${C.sub}" font-family="${FONT}">幸福度</text>
    <rect x="100" y="428" width="126" height="18" rx="9" fill="#EEF2F7"/><rect x="100" y="428" width="${126 * bar}" height="18" rx="9" fill="${col}"/>
  </g>`;

// うちわを持つファン（横向きではなく正面）
const fan = (x, y) => `
  <g transform="translate(${x},${y})">
    <!-- 体と腕 -->
    <path d="M-110 330 Q-110 170 0 170 Q110 170 110 330 Z" fill="${C.mizu}"/>
    <path d="M70 200 Q150 150 168 40" fill="none" stroke="${C.skin}" stroke-width="34" stroke-linecap="round"/>
    <!-- うちわ -->
    <rect x="158" y="-10" width="18" height="90" rx="9" fill="${C.red}"/>
    <circle cx="167" cy="-80" r="92" fill="#fff"/>
    <circle cx="167" cy="-80" r="84" fill="${C.red}"/>
    ${heart(167, -78, 92, '#fff')}
    ${star(110, -140, 30, C.mizu)}${star(232, -30, 22, '#fff')}
    <circle cx="168" cy="40" r="22" fill="${C.skin}"/>
    <!-- 顔 -->
    <rect x="-20" y="120" width="40" height="56" fill="${C.skin}"/>
    <ellipse cx="0" cy="60" rx="92" ry="100" fill="${C.skin}"/>
    <path d="M-98 70 Q-104 -56 0 -54 Q104 -56 98 70 Q92 6 54 -6 Q10 24 -46 -4 Q-86 6 -98 70Z" fill="${C.hair}"/>
    <path d="M-44 60 q12 -14 24 0 M20 60 q12 -14 24 0" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="-56" cy="88" rx="14" ry="9" fill="#FF9DB5" opacity=".8"/><ellipse cx="56" cy="88" rx="14" ry="9" fill="#FF9DB5" opacity=".8"/>
    <path d="M-22 100 Q0 124 22 100" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>
  </g>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF5F7"/><stop offset="1" stop-color="#E8F7FD"/></linearGradient>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#0B3C6E" flood-opacity=".18"/></filter>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <!-- 背景の水玉 -->
  <circle cx="1650" cy="160" r="220" fill="${C.mizu}" opacity=".12"/>
  <circle cx="1180" cy="980" r="260" fill="${C.red}" opacity=".07"/>
  <circle cx="120" cy="1000" r="180" fill="${C.mizu}" opacity=".1"/>
  ${star(1010, 170, 60, C.mizu)}${heart(1830, 470, 56, C.red)}${star(1840, 900, 44, C.mizu)}${heart(940, 900, 40, C.mizu)}${star(760, 140, 34, C.red)}

  <!-- 左：アイコンと名前 -->
  <g filter="url(#sh)"><circle cx="300" cy="400" r="190" fill="#fff"/></g>
  <clipPath id="ic"><circle cx="300" cy="400" r="178"/></clipPath>
  <image href="${ICON}" x="122" y="222" width="356" height="356" clip-path="url(#ic)"/>
  <text x="120" y="720" font-size="132" font-weight="700" fill="${C.navy}" font-family="${FONT}">OshiFit</text>
  <text x="128" y="790" font-size="46" font-weight="700" fill="${C.red}" font-family="${FONT}">推しフィット</text>
  <text x="128" y="870" font-size="40" font-weight="700" fill="${C.ink}" font-family="${FONT}">推し活を「やめる」のではなく</text>
  <text x="128" y="926" font-size="40" font-weight="700" fill="${C.ink}" font-family="${FONT}">「長く楽しく続ける」ために</text>

  <!-- 右：スマホの中の2つの未来 -->
  <g filter="url(#sh)">
    <rect x="1010" y="230" width="620" height="760" rx="70" fill="${C.ink}"/>
  </g>
  <rect x="1030" y="250" width="580" height="720" rx="54" fill="#F4F8FC"/>
  <rect x="1250" y="268" width="140" height="26" rx="13" fill="${C.ink}"/>
  <text x="1320" y="352" text-anchor="middle" font-size="34" font-weight="700" fill="${C.navy}" font-family="${FONT}">少し先の 2つの未来</text>
  ${card(1050, 390, 'プランA', '今のままの推し活', 0, '#8A96A8', [.5, .35, .45, .4, .55], .45)}
  ${card(1340, 390, 'プランB', '整えた推し活', 1, C.red, [.85, .75, .7, .8, .78], .8)}
  <text x="1320" y="918" text-anchor="middle" font-size="30" font-weight="700" fill="${C.ink}" font-family="${FONT}">あなたに合う工夫を選んで試す</text>
  <!-- 比べる矢印 -->
  <g transform="translate(1320,626)"><circle r="30" fill="#fff" stroke="${C.mizu}" stroke-width="5"/><path d="M-10 -12 L6 0 L-10 12" fill="none" stroke="${C.mizu}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>

  <!-- うちわを持つファン（スマホの左下） -->
  ${fan(820, 760)}
</svg>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>*{margin:0;padding:0}</style>${svg}`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const f = path.join(OUT, 'OshiFit_banner_1920x1080.png');
  await p.screenshot({ path: f });
  await b.close();
  console.log('saved', f);
})();
