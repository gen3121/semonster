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

// 推し活をしている人（陰影つき）：片手でうちわ、片手でペンライトを掲げて応援している
const fan = (x, y, s = 1) => `
  <defs>
    <radialGradient id="fSkin" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#FCE3D3"/><stop offset=".7" stop-color="#F4CDB5"/><stop offset="1" stop-color="#E8B497"/></radialGradient>
    <linearGradient id="fHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A3129"/><stop offset="1" stop-color="#2A1B17"/></linearGradient>
    <linearGradient id="fHood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6FD3F1"/><stop offset="1" stop-color="#2FA9D3"/></linearGradient>
    <radialGradient id="fIris" cx=".5" cy=".35" r=".6"><stop offset="0" stop-color="#8A5A3C"/><stop offset="1" stop-color="#3B2418"/></radialGradient>
    <radialGradient id="fGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#BFF0FF" stop-opacity=".95"/><stop offset=".5" stop-color="#49C5EA" stop-opacity=".45"/><stop offset="1" stop-color="#49C5EA" stop-opacity="0"/></radialGradient>
  </defs>
  <g transform="translate(${x},${y}) scale(${s})">
    <!-- ペンライト（左手） -->
    <ellipse cx="-168" cy="-150" rx="70" ry="150" fill="url(#fGlow)"/>
    <rect x="-180" y="-270" width="26" height="210" rx="13" fill="#DFF7FF" stroke="#49C5EA" stroke-width="5"/>
    <rect x="-184" y="-70" width="34" height="80" rx="10" fill="#2E3A48"/>
    <!-- 後ろ髪 -->
    <path d="M-96 -20 C-112 -130 -50 -150 0 -150 C50 -150 112 -130 96 -20 L100 70 C80 96 60 100 40 96 L-40 96 C-60 100 -80 96 -100 70Z" fill="url(#fHair)"/>
    <!-- 体（パーカー） -->
    <path d="M-170 340 C-172 220 -130 170 -48 150 L48 150 C130 170 172 220 170 340Z" fill="url(#fHood)"/>
    <path d="M-60 148 C-40 190 40 190 60 148 C40 160 -40 160 -60 148Z" fill="#2595BE"/>
    <path d="M-18 180 L-24 250 M18 180 L24 250" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <circle cx="-24" cy="254" r="6" fill="#fff"/><circle cx="24" cy="254" r="6" fill="#fff"/>
    <!-- 首 -->
    <path d="M-28 80 L-30 156 C-10 170 10 170 30 156 L28 80Z" fill="#EDBFA4"/>
    <path d="M-28 110 C-10 124 10 124 28 110 L28 96 C10 110 -10 110 -28 96Z" fill="#D9A285" opacity=".6"/>
    <!-- 左腕（ペンライト） -->
    <path d="M-120 182 C-170 160 -196 90 -180 10" fill="none" stroke="url(#fHood)" stroke-width="58" stroke-linecap="round"/>
    <path d="M-196 -10 C-206 -40 -150 -48 -146 -20 C-142 6 -150 26 -170 28 C-192 30 -196 14 -196 -10Z" fill="url(#fSkin)"/>
    <path d="M-192 -18 C-176 -22 -160 -22 -148 -16 M-194 0 C-178 -4 -162 -4 -150 2" stroke="#D9A285" stroke-width="3" fill="none" stroke-linecap="round"/>
    <!-- 右腕（うちわ） -->
    <path d="M120 182 C170 160 200 100 190 20" fill="none" stroke="url(#fHood)" stroke-width="58" stroke-linecap="round"/>
    <rect x="184" y="-80" width="18" height="110" rx="9" fill="${C.red}"/>
    <g transform="rotate(8 193 -170)">
      <circle cx="193" cy="-170" r="100" fill="#fff"/>
      <circle cx="193" cy="-170" r="92" fill="${C.red}"/>
      ${heart(193, -168, 96, '#fff')}
      ${star(132, -232, 32, C.mizu)}${star(262, -112, 22, '#fff')}
    </g>
    <path d="M168 -6 C162 -34 222 -40 222 -12 C224 14 214 30 194 32 C172 32 166 18 168 -6Z" fill="url(#fSkin)"/>
    <path d="M172 -14 C188 -18 204 -18 218 -12 M170 4 C186 0 202 0 216 6" stroke="#D9A285" stroke-width="3" fill="none" stroke-linecap="round"/>
    <!-- 耳 -->
    <ellipse cx="-88" cy="14" rx="14" ry="22" fill="#EDBFA4"/><ellipse cx="88" cy="14" rx="14" ry="22" fill="#EDBFA4"/>
    <!-- 顔 -->
    <path d="M0 -112 C70 -112 92 -52 88 8 C84 70 46 108 0 112 C-46 108 -84 70 -88 8 C-92 -52 -70 -112 0 -112Z" fill="url(#fSkin)"/>
    <!-- 眉 -->
    <path d="M-62 -30 C-50 -40 -30 -42 -16 -36 M16 -36 C30 -42 50 -40 62 -30" fill="none" stroke="#3A241C" stroke-width="6" stroke-linecap="round"/>
    <!-- 目 -->
    <g>
      <path d="M-66 0 C-56 -22 -24 -22 -14 0 C-24 12 -56 12 -66 0Z" fill="#fff"/>
      <circle cx="-40" cy="-2" r="14" fill="url(#fIris)"/><circle cx="-40" cy="-2" r="6" fill="#1B110C"/>
      <circle cx="-35" cy="-8" r="5" fill="#fff"/><circle cx="-45" cy="4" r="2.5" fill="#fff" opacity=".8"/>
      <path d="M-68 0 C-56 -24 -24 -24 -12 -2" fill="none" stroke="#1B110C" stroke-width="5" stroke-linecap="round"/>
      <path d="M14 0 C24 -22 56 -22 66 0 C56 12 24 12 14 0Z" fill="#fff"/>
      <circle cx="40" cy="-2" r="14" fill="url(#fIris)"/><circle cx="40" cy="-2" r="6" fill="#1B110C"/>
      <circle cx="45" cy="-8" r="5" fill="#fff"/><circle cx="35" cy="4" r="2.5" fill="#fff" opacity=".8"/>
      <path d="M12 -2 C24 -24 56 -24 68 0" fill="none" stroke="#1B110C" stroke-width="5" stroke-linecap="round"/>
    </g>
    <!-- 鼻・ほお・口（応援して笑っている） -->
    <path d="M2 18 C6 30 4 38 -6 40" fill="none" stroke="#D49A7C" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="-56" cy="34" rx="16" ry="9" fill="#FF9DB5" opacity=".55"/><ellipse cx="56" cy="34" rx="16" ry="9" fill="#FF9DB5" opacity=".55"/>
    <path d="M-28 58 C-18 84 18 84 28 58 C10 64 -10 64 -28 58Z" fill="#8E2A32"/>
    <path d="M-22 60 C-8 64 8 64 22 60 L20 66 C6 69 -6 69 -20 66Z" fill="#fff"/>
    <path d="M-12 76 C-4 82 4 82 12 76 C6 72 -6 72 -12 76Z" fill="#E86C7A"/>
    <!-- 前髪（毛の流れを重ねる） -->
    <path d="M-92 4 C-100 -96 -40 -132 8 -128 C64 -126 104 -88 92 4 C86 -30 70 -54 50 -64 C44 -40 24 -30 4 -28 C16 -42 20 -56 18 -66 C0 -46 -30 -34 -56 -36 C-44 -46 -38 -58 -38 -66 C-60 -54 -80 -30 -92 4Z" fill="url(#fHair)"/>
    <path d="M-60 -96 C-30 -116 30 -118 60 -96" fill="none" stroke="#6B4A3E" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    <path d="M30 -112 C50 -100 66 -84 74 -60" fill="none" stroke="#6B4A3E" stroke-width="4" stroke-linecap="round" opacity=".6"/>
    <!-- ヘアピン（推し色） -->
    <rect x="52" y="-74" width="30" height="10" rx="5" fill="${C.red}" transform="rotate(-24 67 -69)"/>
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
  ${star(1010, 170, 60, C.mizu)}${heart(1830, 470, 56, C.red)}${star(1840, 900, 44, C.mizu)}${heart(860, 330, 40, C.mizu)}${star(760, 140, 34, C.red)}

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
  ${fan(865, 810, .84)}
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
