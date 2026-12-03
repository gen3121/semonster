// OshiFit の TikTok 用の縦動画（1080×1920・MP4・音なし）を作る。
// 字体は BIZ UDPゴシックだけ（ルートの CLAUDE.md）。描く前に
// research-materials/src/fonts/setup_font.sh を実行して字体を入れておく。
// 場面ごとに PNG を作り（Chromium）、ffmpeg で少しずつ寄る動きとクロスフェードをつけてつなぐ。
// 音は入れない（TikTok のアプリで「楽曲」から付ける。著作権の処理が済んだ曲を使える）。
//
//   node docs/src/make_tiktok.js
//
// 出力：docs/tiktok/OshiFit_TikTok.mp4、docs/tiktok/scene_*.png（静止画。カルーセル投稿にも使える）
// TikTok の画面では、上の約130px・下の約420px・右の約150px がボタンや説明文で隠れる。大事な文字はその内側に置く。
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'tiktok');
fs.mkdirSync(OUT, { recursive: true });
const b64 = p => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
const shot = f => b64(path.join(ROOT, '..', 'research-materials', 'src', 'shots', f));
const ICON = b64(path.join(ROOT, 'line', 'icon.png'));

const C = { red:'#E60023', mizu:'#49C5EA', navy:'#0B3C6E', ink:'#24303F', sub:'#5A6676', line:'#06C755' };
const FONT = "'BIZ UDPGothic','BIZ UDPゴシック',sans-serif";
const star = (s, c) => `<svg viewBox="-52 -52 104 104" width="${s}" height="${s}"><path d="M0 -52C8 -16 16 -8 52 0 16 8 8 16 0 52 -8 16 -16 8 -52 0 -16 -8 -8 -16 0 -52Z" fill="${c}"/></svg>`;
const heart = (s, c) => `<svg viewBox="-42 -32 84 64" width="${s}" height="${s * 64 / 84}"><path d="M0 28C-30 6 -40 -8 -30 -20 -22 -29 -8 -26 0 -14 8 -26 22 -29 30 -20 40 -8 30 6 0 28Z" fill="${c}"/></svg>`;

const base = `*{box-sizing:border-box;margin:0;padding:0;font-family:${FONT}}
body{width:1080px;height:1920px;overflow:hidden}
.s{width:1080px;height:1920px;position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center}
.d{position:absolute}
.tag{display:inline-block;background:#fff;color:${C.red};font-weight:700;font-size:46px;padding:14px 36px;border-radius:60px}
.big{font-weight:700;color:#fff;text-align:center;line-height:1.2}
.pop{text-shadow:8px 8px 0 ${C.mizu}}
.phone{width:520px;height:1010px;border:18px solid ${C.ink};border-radius:64px;overflow:hidden;background:#fff;box-shadow:0 30px 60px rgba(0,0,0,.25)}
.phone img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.cap{background:#fff;border-radius:40px;padding:34px 46px;text-align:center;box-shadow:0 16px 40px rgba(0,0,0,.18)}
.cap .k{display:inline-block;background:${C.red};color:#fff;font-weight:700;font-size:48px;padding:8px 32px;border-radius:50px}
.cap .v{font-weight:700;font-size:54px;color:${C.navy};margin-top:18px;line-height:1.35}`;

const deco2 = `<div class="d" style="left:70px;top:150px">${star('70px', C.mizu)}</div>
<div class="d" style="right:90px;top:170px">${heart('90px', '#fff')}</div>
<div class="d" style="left:110px;bottom:330px">${heart('70px', C.mizu)}</div>
<div class="d" style="right:110px;bottom:360px">${star('60px', '#fff')}</div>`;
const deco = `<div class="d" style="left:90px;top:300px">${star('90px', C.mizu)}</div>
<div class="d" style="right:170px;top:250px">${heart('110px', '#fff')}</div>
<div class="d" style="left:140px;bottom:520px">${heart('80px', C.mizu)}</div>
<div class="d" style="right:200px;bottom:560px">${star('70px', '#fff')}</div>`;

const feature = (img, k, v, bg) => `<div class="s" style="background:${bg};padding-top:190px">
 <div class="phone">${'<img src="' + img + '">'}</div>
 <div class="cap" style="margin-top:-70px;width:860px;position:relative"><span class="k">${k}</span><div class="v">${v}</div></div>
</div>`;

// 場面（秒数は dur）
const scenes = [
  { dur: 2.6, html: `<div class="s" style="background:${C.red};justify-content:center;padding-bottom:200px">${deco}
    <div class="big" style="font-size:96px">推し活、楽しい。</div>
    <div class="big" style="font-size:96px;margin-top:30px">でも……</div>
    <div class="big pop" style="font-size:150px;margin-top:70px">推し疲れ、<br>してない？</div></div>` },
  { dur: 2.8, html: `<div class="s" style="background:#fff;justify-content:center;padding-bottom:220px">
    <div class="big" style="font-size:62px;color:${C.ink}">推し活を「やめる」のではなく</div>
    <div class="big" style="font-size:80px;color:${C.red};margin-top:24px">長く楽しく続けるための</div>
    <img src="${ICON}" style="width:420px;height:420px;margin-top:60px">
    <div class="big" style="font-size:110px;color:${C.navy};margin-top:10px">OshiFit</div>
    <div class="big" style="font-size:54px;color:${C.sub};margin-top:10px">推しフィット</div></div>` },
  { dur: 2.8, html: feature(shot('2611_analysis.png'), '分かる', '自分の推し活の<br>「強み」と「疲れやすいところ」', '#FFE3EA') },
  { dur: 2.8, html: feature(shot('2611_future.png'), '見つかる', 'あなたの推しと性格に合わせた<br>無理のない工夫', '#DDF3FB') },
  { dur: 2.8, html: feature(shot('2611_avatar.png'), '見比べる', '自分に似せたアバターで<br>少し先の2つの未来', '#FFE3EA') },
  { dur: 2.8, html: `<div class="s" style="background:${C.navy};justify-content:center;padding-bottom:220px">
    <div class="big" style="font-size:72px">スマホだけでOK</div>
    <div style="display:flex;gap:30px;margin-top:70px">
     ${[['毎日', '約1分'], ['4日ごと', '約1分'], ['最初', '約15分']].map(([a, m]) => `<div style="background:#fff;border-radius:36px;width:250px;padding:34px 0;text-align:center"><div style="font-size:46px;font-weight:700;color:${C.sub}">${a}</div><div style="font-size:66px;font-weight:700;color:${C.red};margin-top:10px">${m}</div></div>`).join('')}
    </div>
    <div class="big" style="font-size:56px;margin-top:70px;line-height:1.5">インストール不要<br>名前は集めません</div></div>` },
  { dur: 4.4, html: `<div class="s" style="background:${C.red};padding-top:200px">${deco2}
    <span class="tag">研究参加者募集</span>
    <div class="big" style="font-size:66px;margin-top:50px">LINE で友だち追加すると<br>参加コードが届きます</div>
    <div style="background:#fff;border-radius:44px;margin-top:60px;padding:40px 60px;text-align:center;border:10px solid ${C.line}">
     <div style="font-size:48px;font-weight:700;color:${C.line}">LINE ID で検索</div>
     <div style="font-size:104px;font-weight:700;color:${C.ink};margin-top:6px">@315hokbp</div>
     <div style="font-size:42px;font-weight:700;color:${C.sub};margin-top:6px">OshiFit（推し活の研究）</div>
    </div>
    <div class="big" style="font-size:50px;margin-top:56px;line-height:1.5">18歳以上で、推しがいる方<br>受付：2027年1月20日まで</div>
    <div class="big" style="font-size:36px;margin-top:40px;opacity:.9">大阪工業大学大学院 メディアインタラクション研究室</div></div>` },
];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const files = [];
  for (const [i, sc] of scenes.entries()) {
    await p.setContent(`<!doctype html><meta charset="utf-8"><style>${base}</style>${sc.html}`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const f = path.join(OUT, `scene_${i + 1}.png`);
    await p.screenshot({ path: f });
    files.push(f);
  }
  await b.close();

  // ffmpeg：各場面をゆっくり寄せ（1.00 -> 1.05）、0.4 秒のクロスフェードでつなぐ
  const FPS = 30, XF = 0.4;
  const args = ['-y'];
  files.forEach(f => args.push('-i', f)); // 1枚の静止画から zoompan が d フレームを作る
  let fc = scenes.map((sc, i) => {
    const n = Math.round(sc.dur * FPS);
    return `[${i}:v]scale=2160:3840,zoompan=z='1+0.05*on/${n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${n}:s=1080x1920:fps=${FPS},setsar=1,format=yuv420p[v${i}]`;
  }).join(';');
  let prev = 'v0', t = scenes[0].dur;
  for (let i = 1; i < scenes.length; i++) {
    const o = i === scenes.length - 1 ? 'out' : `x${i}`;
    fc += `;[${prev}][v${i}]xfade=transition=fade:duration=${XF}:offset=${(t - XF).toFixed(2)}[${o}]`;
    t += scenes[i].dur - XF;
    prev = o;
  }
  const mp4 = path.join(OUT, 'OshiFit_TikTok.mp4');
  args.push('-filter_complex', fc, '-map', '[out]', '-r', String(FPS), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', mp4);
  execFileSync('ffmpeg', args, { stdio: ['ignore', 'ignore', 'inherit'] });
  console.log('saved', mp4, `約${t.toFixed(1)}秒`);
})();
