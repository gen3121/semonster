// OshiFit の LINE 公式アカウントの画像を作る（HTML -> PNG、Chromium）。
// 字体は BIZ UDPゴシックに固定（docs/CLAUDE.md・ルートの決まり）。描く前に
// research-materials/src/fonts/setup_font.sh を実行して字体を入れておく。
// 絵文字は BIZ UDPゴシックにないため使わない。アイコンはすべて図形（SVG）で描く。
//
//   node docs/src/make_line_assets.js
//
// 出力：docs/line/richmenu.png（2500×1686）、docs/line/icon.png（640×640）
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const OUT = __dirname + '/../line/';

// 色（アプリのモックと同じ）
const C = { navy:'#0B3C6E', pink:'#E8457C', blue:'#0099FF', bg:'#F4F8FC',
            teal:'#12A38A', gold:'#F5B300', ink:'#24303F', sub:'#5A6676', line:'#DCE8F4' };

const FONT = "'BIZ UDPGothic','BIZ UDPゴシック',sans-serif";
const APP = 'https://oshifit-34941.web.app';

// ---- アイコン（図形だけ。文字は使わない） ----
const ic = {
  // 今日の記録：チェックの付いた用紙
  rec: `<svg viewBox="0 0 100 100"><rect x="24" y="16" width="52" height="68" rx="9" fill="none" stroke="currentColor" stroke-width="7"/><path d="M36 44l9 9 18-20" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><line x1="36" y1="66" x2="64" y2="66" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg>`,
  // 振り返り：ぐるりと戻る矢印
  look:`<svg viewBox="0 0 100 100"><path d="M74 50a24 24 0 1 1-7-17" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M69 20v16H53" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  // 最後の調査：旗
  flag:`<svg viewBox="0 0 100 100"><line x1="30" y1="14" x2="30" y2="86" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M30 18h38l-9 13 9 13H30z" fill="currentColor"/></svg>`,
  // 使い方：丸の中のはてな（はてなは図形で描く）
  help:`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="33" fill="none" stroke="currentColor" stroke-width="7"/><path d="M40 41c0-7 5-11 11-11s11 4 11 10c0 7-9 8-11 14" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="72" r="4.5" fill="currentColor"/></svg>`,
  // 相談先：ハート
  heart:`<svg viewBox="0 0 100 100"><path d="M50 78C24 60 20 44 28 34c7-9 18-6 22 3 4-9 15-12 22-3 8 10 4 26-22 44z" fill="currentColor"/></svg>`,
  // 問い合わせ：封筒
  mail:`<svg viewBox="0 0 100 100"><rect x="18" y="28" width="64" height="44" rx="7" fill="none" stroke="currentColor" stroke-width="7"/><path d="M21 33l29 22 29-22" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

const tiles = [
  { ic:ic.rec,  color:C.pink, t:'今日の記録',   s:'毎日 約1分' },
  { ic:ic.look, color:C.blue, t:'振り返り',     s:'4日ごと 全6回' },
  { ic:ic.flag, color:C.teal, t:'最後の調査',   s:'28日目から' },
  { ic:ic.help, color:C.navy, t:'使い方',       s:'よくある質問' },
  { ic:ic.heart,color:C.pink, t:'相談先',       s:'つらいとき' },
  { ic:ic.mail, color:C.navy, t:'お問い合わせ', s:'メール' },
];

const richmenu = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0;font-family:${FONT}}
body{width:2500px;height:1686px;background:${C.bg}}
.wrap{width:2500px;height:1686px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);gap:6px;background:${C.line};padding:6px}
.tile{background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;position:relative}
.ico{width:300px;height:300px}
.ico svg{width:100%;height:100%}
.t{font-size:116px;font-weight:700;color:${C.navy};letter-spacing:1px}
.s{font-size:62px;color:${C.sub};margin-top:-8px}
.band{position:absolute;left:0;top:0;width:100%;height:14px}
</style>
<div class="wrap">
${tiles.map(x=>`<div class="tile"><div class="band" style="background:${x.color}"></div><div class="ico" style="color:${x.color}">${x.ic}</div><div class="t">${x.t}</div><div class="s">${x.s}</div></div>`).join('')}
</div>`;

// ---- アカウントのアイコン（640×640） ----
// 白背景・赤いうちわ・白い「推」（水色の影・丸い縁取り・少し傾け）・水色のハートときらきら。
const RED = '#E60023';       // うちわの赤
const MIZU = '#49C5EA';      // ハートときらきらの水色
const icon = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0;font-family:${FONT}}
body{width:640px;height:640px;background:#fff}
.bg{width:640px;height:640px;background:#fff;position:relative}
.fan{position:absolute;left:0;top:0;width:640px;height:640px}
</style>
<div class="bg">
<svg class="fan" viewBox="0 0 640 640">
  <!-- 持ち手 -->
  <rect x="298" y="470" width="44" height="150" rx="22" fill="${RED}"/>
  <!-- うちわの面（丸・白フチ） -->
  <circle cx="320" cy="276" r="244" fill="#fff"/>
  <circle cx="320" cy="276" r="236" fill="${RED}"/>
  <!-- きらきら（応援のキラキラ）と ハート（推しへの気持ち）。すべてうちわの上に置く -->
  <g fill="${MIZU}">
    <g transform="translate(158,210)"><path d="M0 -52C8 -16 16 -8 52 0 16 8 8 16 0 52 -8 16 -16 8 -52 0 -16 -8 -8 -16 0 -52Z"/></g>
    <g transform="translate(476,432) scale(.8)"><path d="M0 -52C8 -16 16 -8 52 0 16 8 8 16 0 52 -8 16 -16 8 -52 0 -16 -8 -8 -16 0 -52Z"/></g>
    <g transform="translate(470,118) scale(1.15)"><path d="M0 28C-30 6 -40 -8 -30 -20 -22 -29 -8 -26 0 -14 8 -26 22 -29 30 -20 40 -8 30 6 0 28Z"/></g>
  </g>
  <!-- 「推」：字体は BIZ UDPゴシックのまま。太い丸い縁取りと水色の影、少し傾けてポップに -->
  <g transform="rotate(-7 320 286)" font-family="BIZ UDPGothic" font-weight="700" font-size="255"
     text-anchor="middle" dominant-baseline="central" stroke-linejoin="round" stroke-linecap="round">
    <text x="329" y="297" fill="${MIZU}" stroke="${MIZU}" stroke-width="12">推</text>
    <text x="320" y="286" fill="#fff" stroke="#fff" stroke-width="6">推</text>
  </g>
</svg>
</div>`;

(async () => {
  const b = await chromium.launch();
  const shot = async (html, w, h, file) => {
    const p = await b.newPage({ viewport:{ width:w, height:h }, deviceScaleFactor:1 });
    await p.setContent(html, { waitUntil:'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path:OUT+file, clip:{ x:0, y:0, width:w, height:h } });
    await p.close();
    console.log('saved', OUT+file);
  };
  await shot(richmenu, 2500, 1686, 'richmenu.png');
  await shot(icon, 640, 640, 'icon.png');
  await b.close();
})();
