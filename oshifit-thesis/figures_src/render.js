// figures_src/*.html を PNG にする（BIZ UDPゴシック。画像の幅は body の幅に合わせる）。使い方：PW=<playwright> node render.js fig1_flow.html png/fig1_flow.png（そのあと python3 make_jpg.py）
const { chromium } = require(process.env.PW || "playwright"); const path = require("path");
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1400, height: 600 }, deviceScaleFactor: 2 })).newPage();
  await p.goto("file://" + path.resolve(process.argv[2])); await p.waitForTimeout(400);
  const w = await p.evaluate(() => document.body.getBoundingClientRect().width); await p.setViewportSize({ width: Math.ceil(w), height: 100 }); await p.waitForTimeout(200);
  await p.screenshot({ path: process.argv[3], fullPage: true }); await b.close(); })();
