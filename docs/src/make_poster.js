// OshiFit の学内掲示用ポスター（A4 縦）を作る（HTML -> PDF・PNG、Chromium）。
// 字体は BIZ UDPゴシックだけ（ルートの CLAUDE.md）。描く前に
// research-materials/src/fonts/setup_font.sh を実行して字体を入れておく。
// 絵文字や矢印の記号は使わない。飾りは図形（CSS・SVG）で描く。
//
//   node docs/src/make_poster.js
//
// 出力：docs/poster/OshiFit_ポスター_A4.pdf（印刷用）、docs/poster/OshiFit_ポスター_A4.png（確認・SNS 用）
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'poster');
fs.mkdirSync(OUT, { recursive: true });
const img = p => 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, p)).toString('base64');

const shot = f => 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, '..', 'research-materials', 'src', 'shots', f)).toString('base64');

const C = { red:'#E60023', mizu:'#49C5EA', navy:'#0B3C6E', ink:'#24303F', sub:'#5A6676', bg:'#FFF5F7', line:'#F3C6CF' };
const FONT = "'BIZ UDPGothic','BIZ UDPゴシック',sans-serif";

// 本文（ここを直せば文言が変わる）。募集に必要な最低限だけを、遠くから読める大きさで載せる。
const T = {
  catch1: '推し疲れ、',
  catch2: 'してない？',
  lead: '推し活を長く楽しく続けるアプリ',
  badge: '研究参加者募集',
  shots: [['分かる', '2611_analysis.png'], ['見つかる', '2611_future.png'], ['見比べる', '2611_avatar.png']],
  points: ['スマホだけ', '毎日1分'],
  target: '18歳以上で<br>推しがいる方',
  period: '1月20日（水）まで',
  notes: '名前は集めません。参加は自由で、途中でやめても不利益はありません。謝礼はありません。LINE がない方はメールでご連絡ください。',
  lab: '大阪工業大学大学院 メディアインタラクション研究室',
  who: '今井 元（指導教員：大井 翔 先生）',
  mail: 'm1m02530106@oit.ac.jp',
};

const star = (s, c) => `<svg viewBox="-52 -52 104 104" width="${s}" height="${s}"><path d="M0 -52C8 -16 16 -8 52 0 16 8 8 16 0 52 -8 16 -16 8 -52 0 -16 -8 -8 -16 0 -52Z" fill="${c}"/></svg>`;
const heart = (s, c) => `<svg viewBox="-42 -32 84 64" width="${s}" height="${s * 64 / 84}"><path d="M0 28C-30 6 -40 -8 -30 -20 -22 -29 -8 -26 0 -14 8 -26 22 -29 30 -20 40 -8 30 6 0 28Z" fill="${c}"/></svg>`;

const html = `<!doctype html><meta charset="utf-8"><style>
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0;font-family:${FONT}}
html,body{width:210mm;height:297mm;background:#fff;color:${C.ink}}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;display:flex;flex-direction:column}
.top{background:${C.red};color:#fff;padding:6mm 10mm 5mm;position:relative}
.badge{display:inline-block;background:#fff;color:${C.red};font-weight:700;font-size:10mm;padding:1.5mm 7mm;border-radius:20mm;transform:rotate(-2deg);margin-bottom:2mm}
.row{display:flex;align-items:center;gap:6mm}
.icon{width:36mm;height:36mm;flex:none;background:#fff;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center}
.icon img{width:34mm;height:34mm}
.catch{font-weight:700;font-size:19.5mm;line-height:1.08}
.catch span{display:block}
.catch .b{text-shadow:1.4mm 1.4mm 0 ${C.mizu}}
.lead{font-size:7.5mm;font-weight:700;margin-top:3mm}
.lead b{font-size:11mm;display:block;margin-top:1mm;letter-spacing:.3mm}
.deco{position:absolute}
.mid{flex:1;padding:5mm 10mm 3mm;display:flex;flex-direction:column;gap:4.5mm}
.shots{display:flex;justify-content:space-between;gap:4mm}
.shot{flex:1;text-align:center}
.shot .ph{width:25mm;height:42mm;margin:0 auto;border:1.1mm solid ${C.ink};border-radius:4mm;overflow:hidden;background:#fff}
.shot .ph img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.shot .k{display:inline-block;margin-top:2mm;background:${C.red};color:#fff;font-weight:700;font-size:8mm;padding:1mm 5mm;border-radius:10mm}
.main{display:flex;gap:6mm;align-items:stretch}
.info{flex:1;display:flex;flex-direction:column;gap:4mm}
.box{border:.8mm solid #DCE3EC;border-radius:5mm;padding:3mm 5mm;flex:1;display:flex;flex-direction:column;justify-content:center}
.box .l{font-size:6mm;font-weight:700;color:${C.sub}}
.box .v{font-size:10mm;font-weight:700;line-height:1.25;margin-top:1mm}
.box .red{color:${C.red}}
.qr{width:70mm;flex:none;border:1.4mm solid #06C755;border-radius:6mm;padding:3.5mm;text-align:center;background:#fff;display:flex;flex-direction:column;justify-content:center}
.qr .h{background:#06C755;color:#fff;font-weight:700;font-size:5.8mm;white-space:nowrap;border-radius:3mm;padding:1.6mm 0}
.qr img{width:54mm;height:54mm;display:block;margin:2.5mm auto 1.5mm;image-rendering:pixelated}
.qr .id{font-size:5.5mm;font-weight:700;color:${C.ink}}
.points{display:flex;gap:5mm;justify-content:center}
.pt{background:${C.navy};color:#fff;font-weight:700;font-size:9mm;border-radius:20mm;padding:2mm 9mm}
.notes{font-size:3.6mm;color:${C.sub};line-height:1.5}
.foot{background:${C.navy};color:#fff;padding:3mm 10mm;display:flex;justify-content:space-between;align-items:center;gap:4mm}
.foot .a{font-size:3.6mm;line-height:1.5;white-space:nowrap}
.foot .mail{font-size:5mm;font-weight:700;background:#fff;color:${C.navy};border-radius:2.5mm;padding:1.6mm 3.5mm}
</style>
<div class="page">
 <div class="top">
  <div class="deco" style="right:22mm;top:12mm">${heart('16mm', '#fff')}</div>
  <div class="deco" style="right:12mm;top:44mm">${star('11mm', C.mizu)}</div>
  <div class="deco" style="right:44mm;top:30mm">${star('7mm', '#fff')}</div>
  <div class="badge">${T.badge}</div>
  <div class="row">
   <div class="icon"><img src="${img('line/icon.png')}"></div>
   <div class="catch"><span>${T.catch1}</span><span class="b">${T.catch2}</span></div>
  </div>
  <div class="lead">${T.lead}<b>OshiFit（推しフィット）</b></div>
 </div>

 <div class="mid">
  <div class="shots">${T.shots.map(([k, f]) => `<div class="shot"><div class="ph"><img src="${shot(f)}"></div><span class="k">${k}</span></div>`).join('')}</div>
  <div class="points">${T.points.map(t => `<span class="pt">${t}</span>`).join('')}</div>
  <div class="main">
   <div class="info">
    <div class="box"><div class="l">対象</div><div class="v">${T.target}</div></div>
    <div class="box"><div class="l">受付（2027年）</div><div class="v red">${T.period}</div></div>
   </div>
   <div class="qr"><div class="h">LINE で友だち追加</div><img src="${img('OshiFit_LINE友だち追加QR.png')}"><div class="id">ID：@315hokbp</div></div>
  </div>
  <div class="notes">${T.notes}</div>
 </div>

 <div class="foot">
  <div class="a">${T.lab}<br>${T.who}</div>
  <div class="mail">${T.mail}</div>
 </div>
</div>`;

(async () => {
  // 字体にない文字が混じっていないか確かめる（ルート CLAUDE.md：字体を混ぜない）
  const text = html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, '').replace(/data:image[^"]+/g, '');
  
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const used = await p.evaluate(() => [...new Set([...document.querySelectorAll('*')].map(e => getComputedStyle(e).fontFamily))]);
  console.log('font-family:', used.join(' | '));
  const over = await p.evaluate(() => { const pg = document.querySelector('.page'); return pg.scrollHeight - pg.clientHeight; });
  if (over > 0) console.log('WARNING: はみ出し', over, 'px');
  await p.pdf({ path: path.join(OUT, 'OshiFit_ポスター_A4.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await p.screenshot({ path: path.join(OUT, 'OshiFit_ポスター_A4.png'), fullPage: false });
  await b.close();
  console.log('saved', OUT);
})();
