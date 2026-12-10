// 「体験者募集中」の POP を A4 1枚に 8枚（2列×4段）並べた印刷用の PDF を作る。
// 切り取り線（薄い点線）つき。1枚は約 95×65mm で、A4 のポスターの右上に貼る大きさ。
// 先に node docs/src/make_pop.js で POP の画像を作っておく。
//
//   node docs/src/make_pop_sheet.js
//
// 出力：docs/pop/OshiFit_POP_体験者募集中_A4_8枚.pdf（印刷用）、同 .png（確認用）
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'pop');
const img = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, 'OshiFit_POP_体験者募集中.png')).toString('base64');

const html = `<!doctype html><meta charset="utf-8"><style>
@page{size:A4;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:210mm;height:297mm;background:#fff}
.g{width:210mm;height:297mm;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,1fr)}
.c{display:flex;align-items:center;justify-content:center;border-right:.3mm dashed #BBB;border-bottom:.3mm dashed #BBB}
.c:nth-child(2n){border-right:none}
.c:nth-last-child(-n+2){border-bottom:none}
.c img{width:95mm;height:auto;display:block}
</style><div class="g">${('<div class="c"><img src="' + img + '"></div>').repeat(8)}</div>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.pdf({ path: path.join(OUT, 'OshiFit_POP_体験者募集中_A4_8枚.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await p.screenshot({ path: path.join(OUT, 'OshiFit_POP_体験者募集中_A4_8枚.png') });
  await b.close();
  console.log('saved');
})();
