// OshiFit の TikTok 用「写真（カルーセル）」投稿の画像を作る（1080×1920・PNG 9枚）。
// 見る人が好きなタイミングでスワイプして進められるよう、動画ではなく静止画にしている。
// 字体は BIZ UDPゴシックだけ（ルートの CLAUDE.md）。描く前に
// research-materials/src/fonts/setup_font.sh を実行して字体を入れておく。
// 絵文字・矢印の記号は使わず、チェック・矢印・ハートなどは図形（SVG）で描く。
//
//   node docs/src/make_tiktok.js
//
// 出力：docs/tiktok/slide_01.png 〜 slide_09.png
// TikTok の写真投稿では、下の約380px（説明文・ボタン）と右の約150px（いいね等）が隠れる。
// 大事な文字は 上130px〜下1540px、左右 80〜930px の内側に置く。
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'tiktok');
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^(scene_\d+\.png|slide_\d+\.png|OshiFit_TikTok\.mp4)$/.test(f)) fs.unlinkSync(path.join(OUT, f));
const b64 = p => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
const shot = f => b64(path.join(ROOT, '..', 'research-materials', 'src', 'shots', f));
const QR = b64(path.join(ROOT, 'OshiFit_LINE友だち追加QR.png'));
const ICON = b64(path.join(ROOT, 'line', 'icon.png'));

const C = { red:'#E60023', mizu:'#49C5EA', navy:'#0B3C6E', ink:'#24303F', sub:'#5A6676', line:'#06C755', pink:'#FFE3EA', sky:'#DDF3FB' };
const FONT = "'BIZ UDPGothic','BIZ UDPゴシック',sans-serif";
const star = (s, c) => `<svg viewBox="-52 -52 104 104" width="${s}" height="${s}"><path d="M0 -52C8 -16 16 -8 52 0 16 8 8 16 0 52 -8 16 -16 8 -52 0 -16 -8 -8 -16 0 -52Z" fill="${c}"/></svg>`;
const heart = (s, c) => `<svg viewBox="-42 -32 84 64" width="${s}" height="${s * 64 / 84}"><path d="M0 28C-30 6 -40 -8 -30 -20 -22 -29 -8 -26 0 -14 8 -26 22 -29 30 -20 40 -8 30 6 0 28Z" fill="${c}"/></svg>`;
const chev = (s, c) => `<svg viewBox="0 0 40 40" width="${s}" height="${s}"><path d="M14 8l12 12-12 12" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const box = (s, c) => `<svg viewBox="0 0 40 40" width="${s}" height="${s}"><rect x="3" y="3" width="34" height="34" rx="8" fill="#fff" stroke="${c}" stroke-width="4"/></svg>`;
const N = 10;

const base = `*{box-sizing:border-box;margin:0;padding:0;font-family:${FONT}}
body{width:1080px;height:1920px;overflow:hidden}
.s{width:1080px;height:1920px;position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;padding:200px 90px 0}
.d{position:absolute}
.brand{position:absolute;left:70px;top:120px;display:flex;align-items:center;gap:14px;font-weight:700;font-size:40px}
.brand img{width:64px;height:64px;border-radius:50%;background:#fff}
.pg{position:absolute;right:70px;top:128px;font-weight:700;font-size:36px;padding:8px 22px;border-radius:40px}
.swipe{position:absolute;left:0;right:0;top:1440px;display:flex;justify-content:center;align-items:center;gap:6px;font-weight:700;font-size:44px}
.tag{display:inline-block;font-weight:700;font-size:46px;padding:12px 36px;border-radius:60px}
.h{font-weight:700;text-align:center;line-height:1.25}
.pop{text-shadow:8px 8px 0 ${C.mizu}}
.phone{width:500px;height:930px;border:18px solid ${C.ink};border-radius:62px;overflow:hidden;background:#fff;box-shadow:0 30px 60px rgba(0,0,0,.2)}
.phone img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.cap{background:#fff;border-radius:40px;padding:30px 40px;text-align:center;box-shadow:0 16px 40px rgba(0,0,0,.15);width:880px;position:relative;margin-top:-80px}
.cap .k{display:inline-block;background:${C.red};color:#fff;font-weight:700;font-size:46px;padding:8px 32px;border-radius:50px}
.cap .v{font-weight:700;font-size:50px;color:${C.navy};margin-top:16px;line-height:1.35}`;

// 空の四角（見る人が頭の中でチェックする）。box はその四角
// 共通の枠：左上にアカウント名、右上に何枚目か、下にスワイプの案内
const frame = (i, bg, dark, body, swipe = true) => {
  const fg = dark ? '#fff' : C.navy;
  return `<div class="s" style="background:${bg}">
  <div class="brand" style="color:${fg}"><img src="${ICON}">OshiFit</div>
  <div class="pg" style="background:${dark ? 'rgba(255,255,255,.22)' : 'rgba(11,60,110,.1)'};color:${fg}">${i} / ${N}</div>
  ${body}
  ${swipe ? `<div class="swipe" style="color:${fg}">スワイプ${chev('48px', fg)}${chev('48px', fg).replace('<svg', '<svg style="margin-left:-34px;opacity:.55"')}</div>` : ''}
 </div>`;
};
const deco = (a = C.mizu, b = '#fff') => `<div class="d" style="left:80px;top:330px">${star('80px', a)}</div>
<div class="d" style="right:110px;top:300px">${heart('100px', b)}</div>
<div class="d" style="left:110px;top:1260px">${heart('70px', a)}</div>
<div class="d" style="right:140px;top:1230px">${star('64px', b)}</div>`;

const signs = [
  ['SNS を見ないと落ち着かない', 'SNS・比較'],
  ['気づくと夜ふかししている', '睡眠・生活'],
  ['グッズや遠征の出費が気になる', 'お金'],
  ['ほかのファンと比べてしまう', 'SNS・比較'],
  ['「行かなきゃ」で疲れてしまう', '義務感'],
];

const feature = (i, img, k, v, bg) => frame(i, bg, false, `
  <div class="phone" style="margin-top:10px">${'<img src="' + img + '">'}</div>
  <div class="cap"><span class="k">${k}</span><div class="v">${v}</div></div>`);

const slides = [
  // 1 お願い：院生の本人が頼む（応援したくなる）。ここで止めて、2枚目以降の中身につなぐ
  frame(1, '#fff', false, `
   <div class="d" style="left:80px;top:470px">${star('80px', C.mizu)}</div>
   <div class="d" style="right:90px;top:520px">${heart('96px', C.red)}</div>
   <div class="d" style="left:120px;top:1250px">${heart('70px', C.mizu)}</div>
   <div class="d" style="right:150px;top:1230px">${star('64px', C.red)}</div>
   <span class="tag" style="background:${C.navy};color:#fff;margin-top:150px">推し活の研究をしている大学院生です</span>
   <div class="h" style="color:${C.red};font-size:136px;margin-top:70px;text-shadow:8px 8px 0 ${C.mizu}">修論の<br>お手伝い<br>お願いします</div>
   <div style="display:flex;gap:26px;margin-top:40px">${[0, 1, 2].map(() => `<svg viewBox="0 0 30 100" width="34" height="112"><rect x="5" y="0" width="20" height="70" rx="10" fill="${C.red}"/><circle cx="15" cy="88" r="11" fill="${C.red}"/></svg>`).join('')}</div>
   <div class="h" style="color:${C.ink};font-size:54px;margin-top:60px;line-height:1.5">推し活をしている人に<br>アプリを使ってもらう研究です</div>`),
  // 1 フック：自分ごとにする問いかけ＋数字＋続きが気になる
  frame(2, C.red, true, `${deco()}
   <div class="h" style="color:#fff;font-size:64px;margin-top:190px">推し活してる人へ</div>
   <div class="h pop" style="color:#fff;font-size:150px;margin-top:50px">推し疲れ<br>サイン</div>
   <div style="margin-top:40px;background:#fff;color:${C.red};border-radius:40px;padding:10px 50px;font-weight:700;font-size:120px">5つ</div>
   <div class="h" style="color:#fff;font-size:56px;margin-top:60px">いくつ当てはまる？</div>`),
  // 2 チェックリスト（保存・コメントしたくなる中身）
  frame(3, '#fff', false, `
   <div class="h" style="color:${C.navy};font-size:70px;margin-top:70px">当てはまるものは？</div>
   <div style="margin-top:50px;display:flex;flex-direction:column;gap:26px;width:900px">
    ${signs.map(([t, k], j) => `<div style="display:flex;align-items:center;gap:26px;background:${j % 2 ? C.sky : C.pink};border-radius:30px;padding:28px 34px">
      ${box('70px', C.red)}<div><div style="font-weight:700;font-size:48px;color:${C.ink};line-height:1.3">${t}</div><div style="font-weight:700;font-size:34px;color:${C.sub};margin-top:6px">${k}</div></div></div>`).join('')}
   </div>`),
  // 3 結果（コメントを促す）
  frame(4, C.navy, true, `
   <div class="h" style="color:#fff;font-size:70px;margin-top:80px">いくつ当てはまった？</div>
   <div style="margin-top:56px;display:flex;flex-direction:column;gap:30px;width:880px">
    ${[['0〜1こ', '今のペースでOK', C.mizu], ['2〜3こ', 'ちょっとお疲れ気味かも', '#F5B300'], ['4〜5こ', '推し活の「整え時」かも', C.red]].map(([a, b, c]) =>
      `<div style="background:#fff;border-radius:34px;padding:34px 40px;display:flex;align-items:center;gap:30px"><div style="background:${c};color:#fff;font-weight:700;font-size:48px;border-radius:24px;padding:14px 24px;white-space:nowrap">${a}</div><div style="font-weight:700;font-size:48px;color:${C.ink};line-height:1.3">${b}</div></div>`).join('')}
   </div>
   <div class="h" style="color:#fff;font-size:54px;margin-top:70px">コメントで数を教えてね</div>
   <div class="h" style="color:rgba(255,255,255,.75);font-size:34px;margin-top:24px">※ 気軽な目安です。診断ではありません</div>`),
  // 4 転換：やめなくていい
  frame(5, '#fff', false, `
   <div class="h" style="color:${C.ink};font-size:66px;margin-top:150px">でも、推し活は</div>
   <div class="h" style="color:${C.red};font-size:110px;margin-top:20px">やめなくていい</div>
   <div class="h" style="color:${C.ink};font-size:56px;margin-top:60px;line-height:1.5">自分に合うやり方に<br>少し整えるだけ</div>
   <img src="${ICON}" style="width:330px;height:330px;margin-top:60px">
   <div class="h" style="color:${C.navy};font-size:66px;margin-top:6px">OshiFit（推しフィット）</div>`),
  feature(6, shot('2611_analysis.png'), '分かる', '自分の推し活の<br>「強み」と「疲れやすいところ」', C.pink),
  feature(7, shot('2611_future.png'), '見つかる', 'あなたの推しと性格に合わせた<br>無理のない工夫', C.sky),
  feature(8, shot('2611_avatar.png'), '見比べる', '自分に似せたアバターで<br>少し先の2つの未来', C.pink),
  // 8 気軽さ
  frame(9, C.navy, true, `
   <div class="h" style="color:#fff;font-size:84px;margin-top:150px">スマホだけでOK</div>
   <div style="display:flex;gap:28px;margin-top:70px">
    ${[['最初', '約15分'], ['毎日', '約1分'], ['4日ごと', '約1分']].map(([a, m]) => `<div style="background:#fff;border-radius:36px;width:262px;padding:36px 0;text-align:center"><div style="font-size:46px;font-weight:700;color:${C.sub}">${a}</div><div style="font-size:66px;font-weight:700;color:${C.red};margin-top:10px">${m}</div></div>`).join('')}
   </div>
   <div class="h" style="color:#fff;font-size:56px;margin-top:80px;line-height:1.6">インストール不要<br>名前は集めません<br>いつでもやめられます</div>`),
  // 10 行動のお願い：スクショして LINE の QR リーダーで読み込めば参加できる
  frame(10, C.red, true, `
   <span class="tag" style="background:#fff;color:${C.red}">研究参加者募集</span>
   <div class="h" style="color:#fff;font-size:64px;margin-top:36px">この画面をスクショして<br>LINE で読み込むだけ</div>
   <div style="background:#fff;border-radius:44px;margin-top:40px;padding:30px 50px 26px;text-align:center;border:10px solid ${C.line}">
    <img src="${QR}" style="width:400px;height:400px;display:block;image-rendering:pixelated">
    <div style="font-size:40px;font-weight:700;color:${C.sub};margin-top:10px">ID 検索なら <span style="color:${C.ink};font-size:52px">@315hokbp</span></div>
   </div>
   <div class="h" style="color:#fff;font-size:38px;margin-top:30px;line-height:1.5;background:rgba(0,0,0,.14);border-radius:26px;padding:18px 34px">LINE の「友だち追加」から「QRコード」を開き<br>右下の画像アイコンでスクショを選ぶ</div>
   <div class="h" style="color:#fff;font-size:44px;margin-top:30px;line-height:1.5">友だち追加すると参加コードが届きます<br>18歳以上で推しがいる方<br>受付：2027年1月20日まで</div>`, false),
];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const [i, html] of slides.entries()) {
    await p.setContent(`<!doctype html><meta charset="utf-8"><style>${base}</style>${html}`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const f = path.join(OUT, `slide_${String(i + 1).padStart(2, '0')}.png`);
    await p.screenshot({ path: f });
    console.log('saved', f);
  }
  await b.close();
})();
