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

// 本文（ここを直せば文言が変わる）
const T = {
  catch1: '推し疲れ、',
  catch2: 'してない？',
  lead: '推し活を「やめる」のではなく、「長く楽しく続ける」ためのアプリ',
  badge: '研究参加者募集',
  merits: [
    ['分かる', '自分の推し活の「強み」と「疲れやすいところ」', '2611_analysis.png'],
    ['見つかる', 'あなたの推しと性格に合わせた、無理のない工夫', '2611_future.png'],
    ['見比べる', '自分に似せたアバターで、少し先の2つの未来', '2611_avatar.png'],
  ],
  steps: [
    ['LINE で友だち追加', '右の QR コードから'],
    ['URL と参加コードが届く', 'あいさつのメッセージで'],
    ['アプリで説明を読んで登録', '同意してからスタート'],
  ],
  todo: [
    ['最初', '質問とアバター作り', '約15分'],
    ['毎日', 'アンケート', '約1分'],
    ['4日ごと', '振り返り（全6回）', '約1分'],
    ['最後に', 'まとめの調査', '約10分'],
  ],
  easy: 'ふだんはスマートフォンだけで参加できます',
  gift: ['最後まで体験してくださった方に、粗品をお渡しします', '263研究室へ'],
  target: '18歳以上で、推しがいる方<br>ジャンルは問いません',
  period: '2027年1月20日（水）まで',
  periodSub: 'いつでも、スマホだけで始められます',
  notes: [
    '名前は集めません。回答は研究用の番号で管理し、研究の目的以外には使いません。',
    '参加は自由です。途中でやめても、成績などの不利益はありません。',
    'LINE を使っていない方は、下のメールアドレスにご連絡ください。参加コードをお送りします。',
  ],
  lab: '大阪工業大学大学院 情報科学研究科 メディアインタラクション研究室',
  who: '今井 元（指導教員：大井 翔 先生）',
  mail: 'm1m02530106@oit.ac.jp',
  lineName: 'OshiFit（推し活の研究）',
};

const star = (s, c) => `<svg viewBox="-52 -52 104 104" width="${s}" height="${s}"><path d="M0 -52C8 -16 16 -8 52 0 16 8 8 16 0 52 -8 16 -16 8 -52 0 -16 -8 -8 -16 0 -52Z" fill="${c}"/></svg>`;
const heart = (s, c) => `<svg viewBox="-42 -32 84 64" width="${s}" height="${s * 64 / 84}"><path d="M0 28C-30 6 -40 -8 -30 -20 -22 -29 -8 -26 0 -14 8 -26 22 -29 30 -20 40 -8 30 6 0 28Z" fill="${c}"/></svg>`;


// お菓子とジュースのイラスト（図形で描く。外の画像サイトはこの環境から使えないため）
const O = '#6B4A3A';
const svg = (vb, w, body) => `<svg viewBox="${vb}" width="${w}" style="display:block">${body}</svg>`;
const juice = w => svg('0 0 100 130', w, `
  <path d="M58 6 L74 2 L76 8 L62 12 L54 40" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M58 6 L74 2 L76 8 L62 12 L54 40" fill="none" stroke="#FF6FA0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M18 34 H82 L74 122 H26 Z" fill="#fff" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M21 54 H79 L74 118 H26 Z" fill="#FFA62B"/>
  <path d="M18 34 H82 L74 122 H26 Z" fill="none" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="40" cy="78" r="4" fill="#fff" opacity=".8"/><circle cx="58" cy="94" r="3" fill="#fff" opacity=".8"/><circle cx="48" cy="104" r="2.5" fill="#fff" opacity=".8"/>
  <circle cx="80" cy="36" r="12" fill="#FFD23F" stroke="${O}" stroke-width="4"/><path d="M80 26 V46 M70 36 H90" stroke="#FFA62B" stroke-width="2.5"/>`);
const cookie = w => svg('0 0 100 100', w, `
  <circle cx="50" cy="50" r="42" fill="#E9B56B" stroke="${O}" stroke-width="4"/>
  <circle cx="50" cy="50" r="34" fill="#F2C98A"/>
  <g fill="#6B3E26"><circle cx="34" cy="36" r="6"/><circle cx="62" cy="32" r="5"/><circle cx="52" cy="56" r="6.5"/><circle cx="30" cy="62" r="5"/><circle cx="70" cy="62" r="5.5"/><circle cx="48" cy="76" r="4"/></g>`);
const candy = w => svg('0 0 140 70', w, `
  <path d="M38 35 L8 14 L14 35 L8 56 Z" fill="#7FD6F2" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M102 35 L132 14 L126 35 L132 56 Z" fill="#7FD6F2" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <ellipse cx="70" cy="35" rx="34" ry="24" fill="#FF6FA0" stroke="${O}" stroke-width="4"/>
  <path d="M50 22 Q60 35 50 48 M70 12 Q80 35 70 58 M90 22 Q100 35 90 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`);
const donut = w => svg('0 0 100 100', w, `
  <circle cx="50" cy="52" r="42" fill="#E9B56B" stroke="${O}" stroke-width="4"/>
  <path d="M14 46 Q20 14 50 12 Q80 14 86 46 Q80 58 72 50 Q64 62 56 52 Q48 64 40 52 Q30 62 24 52 Q18 58 14 46 Z" fill="#FF8FB8"/>
  <circle cx="50" cy="52" r="42" fill="none" stroke="${O}" stroke-width="4"/>
  <circle cx="50" cy="50" r="12" fill="#fff" stroke="${O}" stroke-width="4"/>
  <g stroke-width="4" stroke-linecap="round"><path d="M30 30l5 3" stroke="#49C5EA"/><path d="M64 24l5-2" stroke="#FFD23F"/><path d="M72 38l3 5" stroke="#fff"/><path d="M38 20l-1 5" stroke="#fff"/><path d="M24 42l4-3" stroke="#FFD23F"/></g>`);
const lolli = w => svg('0 0 80 130', w, `
  <rect x="36" y="64" width="8" height="62" rx="4" fill="#fff" stroke="${O}" stroke-width="3.5"/>
  <circle cx="40" cy="38" r="32" fill="#fff" stroke="${O}" stroke-width="4"/>
  <path d="M40 38 m0 -24 a24 24 0 1 1 -1 0 M40 38 m0 -14 a14 14 0 1 0 1 0 M40 38 m0 -5 a5 5 0 1 1 -1 0" fill="none" stroke="#FF6FA0" stroke-width="6" stroke-linecap="round"/>`);

const html = `<!doctype html><meta charset="utf-8"><style>
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0;font-family:${FONT}}
html,body{width:210mm;height:297mm;background:#fff;color:${C.ink}}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;display:flex;flex-direction:column}
/* 上：キャッチ */
.top{background:${C.red};color:#fff;padding:9mm 12mm 4.5mm;position:relative}
.top .row{display:flex;align-items:center;gap:7mm}
.top .icon{width:31mm;height:31mm;flex:none;background:#fff;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center}
.top .icon img{width:29mm;height:29mm}
.catch{font-weight:700;font-size:14mm;line-height:1.1;letter-spacing:.5mm}
.catch span{display:block}
.catch .b{color:#fff;text-shadow:1.2mm 1.2mm 0 ${C.mizu}}
.lead{font-size:4.5mm;font-weight:700;margin-top:2.5mm;line-height:1.45}
.lead b{font-size:6.2mm;letter-spacing:.3mm}
.badge{position:absolute;right:10mm;top:3.5mm;background:#fff;color:${C.red};font-weight:700;font-size:5mm;padding:2mm 4.5mm;border-radius:20mm;transform:rotate(4deg)}
.deco{position:absolute}
/* 中 */
.mid{flex:1;padding:4mm 12mm 3mm;display:flex;flex-direction:column;gap:2.8mm}
h2{font-size:5.6mm;font-weight:700;color:${C.navy};display:flex;align-items:center;gap:2.5mm}
h2::before{content:"";width:2.2mm;height:6mm;background:${C.red};border-radius:1mm}
.merits{display:grid;grid-template-columns:repeat(3,1fr);gap:3.5mm;margin-top:2.5mm}
.merit{background:${C.bg};border:.5mm solid ${C.line};border-radius:4mm;padding:2.6mm;display:flex;gap:2.4mm;align-items:center}
.merit .ph{width:19mm;height:35mm;flex:none;border:.9mm solid ${C.ink};border-radius:3.2mm;overflow:hidden;background:#fff}
.merit .ph img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.merit .k{display:inline-block;background:${C.red};color:#fff;font-weight:700;font-size:4.4mm;padding:.8mm 3mm;border-radius:10mm}
.merit .v{font-size:3.7mm;line-height:1.45;margin-top:1.6mm;font-weight:700;color:${C.ink}}
.join{display:flex;gap:6mm;align-items:stretch}
.steps{flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:2mm;margin-top:2mm}
.step{display:flex;align-items:center;gap:3.5mm;border:.5mm solid #DCE3EC;border-radius:4mm;padding:1.5mm 3.5mm;background:#fff}
.step .n{width:8.5mm;height:8.5mm;flex:none;border-radius:50%;background:${C.mizu};color:#fff;font-weight:700;font-size:6mm;display:flex;align-items:center;justify-content:center}
.step .t{font-weight:700;font-size:4.8mm;color:${C.navy}}
.step .s{font-size:3.6mm;color:${C.sub};margin-top:.6mm}
.down{width:0;height:0;border-left:3mm solid transparent;border-right:3mm solid transparent;border-top:2.4mm solid ${C.mizu};margin:-1.2mm 0 -1.2mm 8mm}
.qr{width:46mm;flex:none;border:1mm solid #06C755;border-radius:5mm;padding:2.4mm 2.4mm 2mm;text-align:center;background:#fff;margin-top:2.5mm}
.qr .h{background:#06C755;color:#fff;font-weight:700;font-size:4.3mm;border-radius:2.5mm;padding:1.4mm 0}
.qr img{width:35mm;height:35mm;display:block;margin:1.2mm auto .6mm;image-rendering:pixelated}
.qr .nm{font-size:3.5mm;font-weight:700;color:${C.ink}}
.qr .id{font-size:3.2mm;color:${C.sub};margin-top:.4mm}
.todo{display:grid;grid-template-columns:repeat(4,1fr);gap:2.6mm;margin-top:2.5mm}
.td{border-radius:4mm;background:#F1F8FD;border:.5mm solid #CDE9F6;padding:1.6mm 2mm;text-align:center}
.td .w{font-size:3.7mm;color:${C.sub};font-weight:700}
.td .x{font-size:4.2mm;font-weight:700;color:${C.navy};margin:.4mm 0;line-height:1.3;min-height:5.5mm;display:flex;align-items:center;justify-content:center}
.td .m{display:inline-block;font-size:3.8mm;font-weight:700;color:#fff;background:${C.navy};border-radius:10mm;padding:.6mm 2.6mm}
.easy{margin-top:2mm;font-size:4.2mm;font-weight:700;color:${C.red};text-align:center}
.info{display:grid;grid-template-columns:1fr 1fr;gap:3.5mm}
.box{border:.5mm solid #DCE3EC;border-radius:4mm;padding:2.2mm 4mm;position:relative}
.box .sn{position:absolute;right:4mm;bottom:2.5mm;display:flex;align-items:flex-end;gap:1.5mm}
.box .l{font-size:3.8mm;font-weight:700;color:${C.sub}}
.box .v{font-size:3.9mm;font-weight:700;margin-top:1mm;line-height:1.45}
.box .big{font-size:5.6mm;color:${C.red}}
.gift{display:flex;align-items:center;gap:3.5mm;background:#FFF0F4;border:.8mm solid ${C.red};color:${C.red};border-radius:4mm;padding:1.5mm 4mm}
.gift .sn{display:flex;align-items:flex-end;gap:1.2mm;flex:none}
.gift .g{font-size:4.2mm;white-space:nowrap;font-weight:700;line-height:1.35}
.gift .r{margin-left:auto;font-size:4.2mm!important;background:${C.red};color:#fff;font-size:4.6mm;font-weight:700;border-radius:10mm;padding:1.4mm 4mm;white-space:nowrap}
.notes{font-size:3.2mm;color:${C.sub};line-height:1.45}
.notes li{list-style:none;padding-left:3.4mm;position:relative}
.notes li::before{content:"";position:absolute;left:0;top:1.9mm;width:1.5mm;height:1.5mm;border-radius:50%;background:${C.mizu}}
/* 下 */
.foot{background:${C.navy};color:#fff;padding:3.4mm 12mm;display:flex;justify-content:space-between;align-items:center;margin-top:auto}
.foot .a{font-size:3.2mm;line-height:1.5;white-space:nowrap}
.foot .a b{font-size:3.5mm}
.foot .mail{font-size:4.2mm;font-weight:700;background:#fff;color:${C.navy};border-radius:2.5mm;padding:1.6mm 3.5mm}
</style>
<div class="page">
 <div class="top">
  <div class="badge">${T.badge}</div>
  <div class="deco" style="right:58mm;top:34mm">${star('9mm', C.mizu)}</div>
  <div class="deco" style="right:14mm;top:30mm">${heart('12mm', '#fff')}</div>
  <div class="deco" style="right:34mm;top:20mm">${star('6mm', '#fff')}</div>
  <div class="row">
   <div class="icon"><img src="${img('line/icon.png')}"></div>
   <div class="catch"><span>${T.catch1}</span><span class="b">${T.catch2}</span></div>
  </div>
  <div class="lead">${T.lead}<br><b>OshiFit（推しフィット）</b></div>
 </div>

 <div class="mid">
  <section>
   <h2>参加すると（アプリの画面）</h2>
   <div class="merits">${T.merits.map(([k, v, f]) => `<div class="merit"><div class="ph"><img src="${shot(f)}"></div><div><span class="k">${k}</span><div class="v">${v}</div></div></div>`).join('')}</div>
  </section>

  <section>
   <h2>参加のしかた</h2>
   <div class="join">
    <div class="steps">${T.steps.map(([t, s], i) => `${i ? '<div class="down"></div>' : ''}<div class="step"><div class="n">${i + 1}</div><div><div class="t">${t}</div><div class="s">${s}</div></div></div>`).join('')}</div>
    <div class="qr"><div class="h">LINE で友だち追加</div><img src="${img('OshiFit_LINE友だち追加QR.png')}"><div class="nm">${T.lineName}</div><div class="id">ID：@315hokbp</div></div>
   </div>
  </section>

  <section>
   <h2>すること</h2>
   <div class="todo">${T.todo.map(([w, x, m]) => `<div class="td"><div class="w">${w}</div><div class="x">${x}</div><span class="m">${m}</span></div>`).join('')}</div>
  </section>

  <section class="info">
   <div class="box"><div class="l">対象</div><div class="v">${T.target}</div><div class="sn">${cookie('11mm')}${candy('15mm')}</div></div>
   <div class="box"><div class="l">受付</div><div class="v"><span class="big">${T.period}</span><br>${T.periodSub}</div></div>
  </section>

  <div class="gift"><div class="sn">${juice('8.5mm')}${donut('9.5mm')}${lolli('5.5mm')}</div><div class="g">${T.gift[0]}</div><div class="r">${T.gift[1]}</div></div>
  <ul class="notes">${T.notes.map(n => `<li>${n}</li>`).join('')}</ul>
 </div>

 <div class="foot">
  <div class="a"><b>${T.lab}</b><br>${T.who}</div>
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
