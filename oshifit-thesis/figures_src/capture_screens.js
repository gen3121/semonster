// 論文の画面の図(図4.1・図4.2)を撮る。編集者用＝保存しない版を、見本の回答(真ん中の値)で表示する。
// 撮るときだけ文節で折り返し(word-break: auto-phrase)、それでも切れる語(KEEP)は折り返さないようにする。アプリ本体は変えない。
// 使い方：node capture_screens.js <展示用にした public の写し> <出力フォルダ>
//   写しの作り方：oshifit-study/public を写し、config.js の OSHIFIT_MODE を "demo"、OSHIFIT_AI の enabled を false にする(AI を呼ばず、承認済みの固定の文を出す)
const { chromium } = require("playwright"); const path = require("path");
const APP = process.argv[2], OUT = process.argv[3];
const CSS = `html{word-break:auto-phrase;line-break:strict}.toast{display:none!important}`;
const KEEP = ["19〜32歳", "いくつ", "義務感・人間関係", "睡眠・生活", "SNS・比較", "推し活の充実", "（記録 0日）", "(記録 0日)", "0.0時間"];
async function keep(p){ await p.evaluate((K) => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const ns = []; while (w.nextNode()) ns.push(w.currentNode);
  for (const n of ns) { const t = n.nodeValue; const pe = n.parentElement; if (!K.some(k => t.includes(k)) || pe.closest(".nwk,script,style,svg")) continue;
    const re = new RegExp("(" + K.map(k => k.replace(/[()（）.]/g, m => "\\" + m)).join("|") + ")"); const parts = t.split(re); const f = document.createDocumentFragment();
    for (const s of parts) { if (!s) continue; if (K.includes(s)) { const sp = document.createElement("span"); sp.className = "nwk"; sp.style.whiteSpace = "nowrap"; sp.textContent = s; f.appendChild(sp); } else f.appendChild(document.createTextNode(s)); }
    const box = document.createElement("span"); box.appendChild(f); n.parentNode.replaceChild(box, n); } }, KEEP); }
async function prep(p){ await p.evaluate(() => document.documentElement.setAttribute("lang", "ja")); await p.addStyleTag({ content: CSS }); await keep(p); await p.waitForTimeout(500); }
async function go(p, h){ await p.evaluate((h) => (location.hash = h), h); await p.waitForTimeout(700); await prep(p); }
async function edOn(p){ if (await p.locator("#ed-fill").count()) return; for (let i=0;i<5;i++){ await p.locator("#logo").click(); await p.waitForTimeout(80);} await p.waitForTimeout(400); }
async function edOff(p){ if (await p.locator("#ed-off").count()){ await p.locator("#ed-off").click(); await p.waitForTimeout(300);} }
async function choose(p){
  await p.locator("#pickThis").check(); await p.waitForTimeout(300);
  await p.locator('.seg[data-pi="1"]').click(); await p.waitForTimeout(400);
  await p.locator("#pickThis").check(); await p.waitForTimeout(300);
  await p.locator('.seg[data-pi="0"]').click(); await p.waitForTimeout(400);
}
(async () => {
  const b = await chromium.launch(); const errs = [];
  // 電話の幅
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
  await p.goto("file://" + path.join(APP, "index.html") + "#q"); await prep(p);
  await edOff(p); await go(p, "q"); await p.screenshot({ path: path.join(OUT, "a_q.png") });
  await edOn(p); await p.locator("#ed-fill").click(); await p.waitForTimeout(500); await edOff(p);
  await go(p, "analysis"); await p.screenshot({ path: path.join(OUT, "b_analysis.png") });
  await go(p, "future"); await p.waitForTimeout(800); await prep(p); await p.screenshot({ path: path.join(OUT, "c_future.png") });
  await choose(p); await prep(p); await p.screenshot({ path: path.join(OUT, "c_future_chosen.png") });
  await p.locator("#pickB").click(); await p.waitForTimeout(500); await p.locator("#lk-ok").click(); await p.waitForTimeout(800);
  await edOn(p); for (let i=0;i<3;i++){ await p.locator("#ed-day").click(); await p.waitForTimeout(300);} await edOff(p);
  await go(p, "home"); await p.screenshot({ path: path.join(OUT, "d_home.png") });
  // パソコンの幅の2つの未来
  const c2 = await b.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2 }); const q = await c2.newPage(); q.on("pageerror", e => errs.push(e.message));
  await q.goto("file://" + path.join(APP, "index.html") + "#q"); await prep(q);
  await q.locator("#ed-fill").click(); await q.waitForTimeout(500); await edOff(q);
  await go(q, "future"); await q.waitForTimeout(800); await prep(q);
  // 図4.1：下の固定のボタンの帯をページの最後に置き、右の「提案の組み合わせ」の欄は省く(図の説明に書く)
  await q.evaluate(() => { document.querySelectorAll(".dock").forEach(d => { d.style.position = "static"; });
    for (const h of document.querySelectorAll("h2,h3,h4,b,strong,div")) { if (h.children.length === 0 && h.textContent.trim() === "提案の組み合わせ") { const card = h.closest("section,.card,.panel") || h.parentElement.parentElement; card.style.display = "none"; break; } } });
  await q.waitForTimeout(400);
  await q.screenshot({ path: path.join(OUT, "fig2_desktop.png"), fullPage: true });
  console.log("errors", errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
