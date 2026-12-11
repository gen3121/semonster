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

// 推し活をしている人：頭を大きめにした立体的なアバター風（つや・やわらかい影）。片手でペンライト、片手でうちわ
const fan = (x, y, s = 1) => `
  <defs>
    <radialGradient id="fSkin" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#FFEDE2"/><stop offset=".55" stop-color="#F9D3BD"/><stop offset="1" stop-color="#E9AF92"/></radialGradient>
    <radialGradient id="fHand" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#FFE9DC"/><stop offset="1" stop-color="#EDB598"/></radialGradient>
    <linearGradient id="fHair" x1=".2" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#7A4E3A"/><stop offset=".45" stop-color="#55352A"/><stop offset="1" stop-color="#2F1D17"/></linearGradient>
    <linearGradient id="fHood" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#8EE0F7"/><stop offset=".6" stop-color="#45BDE6"/><stop offset="1" stop-color="#2394C2"/></linearGradient>
    <linearGradient id="fSleeve" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2FA6D2"/><stop offset=".5" stop-color="#7DD8F4"/><stop offset="1" stop-color="#2FA6D2"/></linearGradient>
    <radialGradient id="fIris" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#C98A55"/><stop offset=".55" stop-color="#7A4527"/><stop offset="1" stop-color="#2E180E"/></radialGradient>
    <radialGradient id="fGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#D8F6FF" stop-opacity=".95"/><stop offset=".5" stop-color="#49C5EA" stop-opacity=".4"/><stop offset="1" stop-color="#49C5EA" stop-opacity="0"/></radialGradient>
    <filter id="fBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="fBlur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
    <clipPath id="fFace"><ellipse cx="0" cy="-40" rx="118" ry="124"/></clipPath>
  </defs>
  <g transform="translate(${x},${y}) scale(${s})">
    <!-- ペンライト（左手） -->
    <ellipse cx="-190" cy="-200" rx="72" ry="160" fill="url(#fGlow)"/>
    <rect x="-202" y="-330" width="26" height="220" rx="13" fill="#E6FAFF" stroke="#49C5EA" stroke-width="5"/>
    <rect x="-196" y="-322" width="7" height="200" rx="3.5" fill="#fff" opacity=".9"/>
    <rect x="-206" y="-120" width="34" height="80" rx="10" fill="#2E3A48"/>
    <!-- 後ろ髪（ボブ） -->
    <path d="M-138 -40 C-150 -190 -60 -196 0 -196 C60 -196 150 -190 138 -40 C140 20 134 60 112 80 C70 92 -70 92 -112 80 C-134 60 -140 20 -138 -40Z" fill="url(#fHair)"/>
    <!-- 体（パーカー・小さめ） -->
    <path d="M-150 330 C-156 200 -120 132 -40 118 L40 118 C120 132 156 200 150 330Z" fill="url(#fHood)"/>
    <path d="M-150 330 C-156 200 -120 132 -40 118 L-20 118 C-90 150 -118 220 -110 330Z" fill="#1F8DBA" opacity=".35"/>
    <path d="M-62 118 C-40 162 40 162 62 118 C40 132 -40 132 -62 118Z" fill="#2391BE"/>
    <path d="M-16 150 L-22 222 M16 150 L22 222" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    <circle cx="-22" cy="226" r="7" fill="#fff"/><circle cx="22" cy="226" r="7" fill="#fff"/>
    <path d="M-70 270 L70 270 L60 326 L-60 326Z" fill="#2A9FCC" opacity=".5"/>
    <!-- 首 -->
    <path d="M-26 60 L-28 128 C-10 140 10 140 28 128 L26 60Z" fill="#EDB89C"/>
    <!-- 腕（袖） -->
    <path d="M-104 160 C-160 140 -190 70 -188 -40" fill="none" stroke="url(#fSleeve)" stroke-width="62" stroke-linecap="round"/>
    <path d="M104 160 C160 140 196 80 196 -20" fill="none" stroke="url(#fSleeve)" stroke-width="62" stroke-linecap="round"/>
    <!-- 左手 -->
    <ellipse cx="-189" cy="-62" rx="34" ry="38" fill="url(#fHand)"/>
    <path d="M-214 -74 C-198 -80 -180 -80 -164 -72 M-216 -56 C-200 -62 -182 -62 -166 -54" stroke="#DDA085" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".8"/>
    <!-- うちわ（右手） -->
    <rect x="188" y="-140" width="18" height="110" rx="9" fill="#B8001B"/>
    <g transform="rotate(8 197 -232)">
      <circle cx="197" cy="-226" r="102" fill="#000" opacity=".12" filter="url(#fBlur)"/>
      <circle cx="197" cy="-232" r="100" fill="#fff"/>
      <circle cx="197" cy="-232" r="92" fill="${C.red}"/>
      <ellipse cx="170" cy="-270" rx="46" ry="26" fill="#fff" opacity=".22" transform="rotate(-30 170 -270)"/>
      ${heart(197, -230, 96, '#fff')}
      ${star(136, -294, 32, C.mizu)}${star(266, -174, 22, '#fff')}
    </g>
    <ellipse cx="197" cy="-44" rx="34" ry="38" fill="url(#fHand)"/>
    <path d="M172 -56 C188 -62 206 -62 222 -54 M170 -38 C186 -44 204 -44 220 -36" stroke="#DDA085" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".8"/>
    <!-- 耳 -->
    <ellipse cx="-114" cy="-28" rx="18" ry="26" fill="#F2BFA4"/><ellipse cx="114" cy="-28" rx="18" ry="26" fill="#F2BFA4"/>
    <ellipse cx="-114" cy="-28" rx="8" ry="14" fill="#DE9E82" opacity=".6"/><ellipse cx="114" cy="-28" rx="8" ry="14" fill="#DE9E82" opacity=".6"/>
    <!-- 顔（大きめ・立体） -->
    <ellipse cx="0" cy="-40" rx="118" ry="124" fill="url(#fSkin)"/>
    <g clip-path="url(#fFace)">
      <ellipse cx="0" cy="96" rx="130" ry="40" fill="#D9927A" opacity=".45" filter="url(#fBlur)"/>
      <ellipse cx="-36" cy="-120" rx="60" ry="34" fill="#fff" opacity=".35" filter="url(#fBlur)"/>
      <ellipse cx="0" cy="-104" rx="140" ry="40" fill="#8C5A48" opacity=".35" filter="url(#fBlur)"/>
    </g>
    <!-- ほお -->
    <ellipse cx="-66" cy="14" rx="24" ry="14" fill="#FF8FA8" opacity=".55" filter="url(#fBlur2)"/>
    <ellipse cx="66" cy="14" rx="24" ry="14" fill="#FF8FA8" opacity=".55" filter="url(#fBlur2)"/>
    <!-- 眉 -->
    <path d="M-74 -64 C-62 -74 -40 -76 -26 -70 M26 -70 C40 -76 62 -74 74 -64" fill="none" stroke="#5A3628" stroke-width="7" stroke-linecap="round"/>
    <!-- 目（大きく・光を入れる） -->
    <g>
      <ellipse cx="-46" cy="-24" rx="27" ry="32" fill="#fff"/>
      <circle cx="-44" cy="-20" r="22" fill="url(#fIris)"/><circle cx="-44" cy="-20" r="10" fill="#1A0E08"/>
      <ellipse cx="-36" cy="-30" rx="8" ry="10" fill="#fff"/><circle cx="-52" cy="-6" r="4" fill="#fff" opacity=".85"/>
      <path d="M-76 -26 C-70 -56 -24 -60 -16 -32" fill="none" stroke="#1A0E08" stroke-width="9" stroke-linecap="round"/>
      <path d="M-66 4 C-56 10 -36 10 -26 4" fill="none" stroke="#B07560" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="46" cy="-24" rx="27" ry="32" fill="#fff"/>
      <circle cx="44" cy="-20" r="22" fill="url(#fIris)"/><circle cx="44" cy="-20" r="10" fill="#1A0E08"/>
      <ellipse cx="52" cy="-30" rx="8" ry="10" fill="#fff"/><circle cx="36" cy="-6" r="4" fill="#fff" opacity=".85"/>
      <path d="M16 -32 C24 -60 70 -56 76 -26" fill="none" stroke="#1A0E08" stroke-width="9" stroke-linecap="round"/>
      <path d="M26 4 C36 10 56 10 66 4" fill="none" stroke="#B07560" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    </g>
    <!-- 鼻（小さな影とつや） -->
    <ellipse cx="2" cy="22" rx="10" ry="6" fill="#D9927A" opacity=".55" filter="url(#fBlur2)"/>
    <ellipse cx="-2" cy="14" rx="4" ry="3" fill="#fff" opacity=".7"/>
    <!-- 口（大きく笑う） -->
    <path d="M-40 44 C-30 90 30 90 40 44 C16 52 -16 52 -40 44Z" fill="#8A2430"/>
    <path d="M-34 46 C-14 52 14 52 34 46 L32 56 C12 60 -12 60 -32 56Z" fill="#fff"/>
    <path d="M-18 78 C-8 86 8 86 18 78 C10 70 -10 70 -18 78Z" fill="#F07A8A"/>
    <!-- 前髪（ふんわり・つや） -->
    <path d="M-132 -20 C-146 -150 -60 -186 6 -184 C80 -182 148 -140 132 -20 C124 -66 104 -94 76 -106 C70 -80 46 -68 18 -66 C32 -80 36 -96 32 -108 C8 -84 -34 -72 -70 -74 C-54 -86 -46 -100 -46 -110 C-84 -94 -116 -64 -132 -20Z" fill="url(#fHair)"/>
    <path d="M-92 -136 C-50 -164 30 -168 84 -136" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".28" filter="url(#fBlur2)"/>
    <path d="M-70 -144 C-40 -158 10 -160 50 -148" fill="none" stroke="#C9967E" stroke-width="5" stroke-linecap="round" opacity=".6"/>
    <path d="M-130 -30 C-126 -70 -112 -96 -90 -112 M128 -34 C122 -70 108 -94 90 -108" fill="none" stroke="#2A1812" stroke-width="4" opacity=".4"/>
    <!-- ヘアピン（推し色） -->
    <rect x="62" y="-112" width="38" height="13" rx="6.5" fill="${C.red}" transform="rotate(-24 81 -105)"/>
    <rect x="66" y="-112" width="16" height="4" rx="2" fill="#fff" opacity=".6" transform="rotate(-24 81 -105)"/>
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
