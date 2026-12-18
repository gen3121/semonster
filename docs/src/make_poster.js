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
  steps: [
    ['LINE で友だち追加', '右の QR コードから'],
    ['URL と参加コードが届く', 'LINE のあいさつのメッセージで'],
    ['アプリで登録', '説明を読んで、同意してからスタート'],
  ],
  todo: [['最初の質問', '約15分'], ['毎日のアンケート', '約1分'], ['4日ごと振り返り', '約1分'], ['最後のまとめ', '約10分']],
  easy: 'スマホだけで参加できます（来校不要）',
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
.badge{position:absolute;right:8mm;top:5mm;background:#fff;color:${C.red};font-weight:700;font-size:8mm;padding:1.5mm 6mm;border-radius:20mm;transform:rotate(4deg)}
.row{display:flex;align-items:center;gap:6mm}
.icon{width:32mm;height:32mm;flex:none;background:#fff;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center}
.icon img{width:30mm;height:30mm}
.catch{font-weight:700;font-size:16.5mm;line-height:1.08}
.catch span{display:block}
.catch .b{text-shadow:1.4mm 1.4mm 0 ${C.mizu}}
.lead{font-size:6.5mm;font-weight:700;margin-top:2.5mm}
.lead b{font-size:9.5mm;display:block;margin-top:1mm;letter-spacing:.3mm}
.deco{position:absolute}
.mid{flex:1;padding:4mm 10mm 3mm;display:flex;flex-direction:column;gap:3.5mm}
.shots{display:flex;justify-content:space-between;gap:4mm}
.shot{flex:1;display:flex;align-items:center;gap:2.5mm;background:${C.bg};border:.5mm solid ${C.line};border-radius:4mm;padding:2mm}
.shot .ph{width:15mm;height:27mm;flex:none;border:1.1mm solid ${C.ink};border-radius:4mm;overflow:hidden;background:#fff}
.shot .ph img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.shot .k{display:inline-block;background:${C.red};color:#fff;font-weight:700;font-size:6.2mm;padding:1mm 3.5mm;border-radius:10mm;white-space:nowrap}
.sec{display:flex;flex-direction:column;gap:2.5mm}
h2{font-size:7.5mm;font-weight:700;color:${C.navy};display:flex;align-items:center;gap:2.5mm}
h2::before{content:"";width:2.4mm;height:7mm;background:${C.red};border-radius:1mm}
.join{display:flex;gap:5mm;align-items:stretch}
.steps{flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:1.5mm}
.step{display:flex;align-items:center;gap:4mm;border:.6mm solid #DCE3EC;border-radius:4mm;padding:2.4mm 4mm;background:#fff;flex:1}
.step .n{width:11mm;height:11mm;flex:none;border-radius:50%;background:${C.mizu};color:#fff;font-weight:700;font-size:7.5mm;display:flex;align-items:center;justify-content:center}
.step .t{font-weight:700;font-size:6.8mm;color:${C.navy}}
.step .s{font-size:4.6mm;color:${C.sub};margin-top:.8mm;font-weight:700}
.down{width:0;height:0;border-left:3.2mm solid transparent;border-right:3.2mm solid transparent;border-top:2.6mm solid ${C.mizu};margin:-1mm 0 -1mm 8.5mm}
.qr{width:58mm;flex:none;border:1.2mm solid #06C755;border-radius:5mm;padding:2.6mm;text-align:center;background:#fff;display:flex;flex-direction:column;justify-content:center}
.qr .h{background:#06C755;color:#fff;font-weight:700;font-size:5mm;white-space:nowrap;border-radius:2.5mm;padding:1.2mm 0}
.qr img{width:44mm;height:44mm;display:block;margin:2mm auto 1mm;image-rendering:pixelated}
.qr .id{font-size:4.6mm;font-weight:700;color:${C.ink}}
.todo{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}
.td{border-radius:4mm;background:#F1F8FD;border:.6mm solid #CDE9F6;padding:2mm 1.5mm;text-align:center}
.td .x{font-size:5mm;font-weight:700;color:${C.navy};white-space:nowrap}
.td .m{display:inline-block;margin-top:1.2mm;font-size:5.6mm;font-weight:700;color:#fff;background:${C.navy};border-radius:10mm;padding:.6mm 3.5mm}
.easy{font-size:6.5mm;font-weight:700;color:${C.red};text-align:center}
.info{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.box{border:.8mm solid #DCE3EC;border-radius:5mm;padding:2.5mm 5mm}
.box .l{font-size:5mm;font-weight:700;color:${C.sub}}
.box .v{font-size:8mm;font-weight:700;line-height:1.25;margin-top:.8mm}
.box .red{color:${C.red}}
.notes{font-size:3.6mm;color:${C.sub};line-height:1.5}
.foot{background:${C.navy};color:#fff;padding:3mm 10mm;display:flex;justify-content:space-between;align-items:center;gap:4mm}
.foot .a{font-size:3.6mm;line-height:1.5;white-space:nowrap}
.foot .mail{font-size:5mm;font-weight:700;background:#fff;color:${C.navy};border-radius:2.5mm;padding:1.6mm 3.5mm}
</style>
<div class="page">
 <div class="top">
  <div class="deco" style="right:22mm;top:24mm">${heart('16mm', '#fff')}</div>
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
  <section class="sec">
   <h2>参加のしかた</h2>
   <div class="join">
    <div class="steps">${T.steps.map(([t, x], i) => `${i ? '<div class="down"></div>' : ''}<div class="step"><div class="n">${i + 1}</div><div><div class="t">${t}</div><div class="s">${x}</div></div></div>`).join('')}</div>
    <div class="qr"><div class="h">LINE で友だち追加</div><img src="${img('OshiFit_LINE友だち追加QR.png')}"><div class="id">ID：@315hokbp</div></div>
   </div>
  </section>
  <section class="sec">
   <h2>すること</h2>
   <div class="todo">${T.todo.map(([x, m]) => `<div class="td"><div class="x">${x}</div><span class="m">${m}</span></div>`).join('')}</div>
   <div class="easy">${T.easy}</div>
  </section>
  <div class="info">
   <div class="box"><div class="l">対象</div><div class="v">${T.target}</div></div>
   <div class="box"><div class="l">受付（2027年）</div><div class="v red">${T.period}<br><span style="font-size:4.6mm;color:${C.sub}">期間中ならいつでも始められます</span></div></div>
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
