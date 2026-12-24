// 使い方：oshifit-thesis/ahs2027/tools で node video.js && python3 compose.py。出力は video/OshiFit_AHs2027_demo.mp4（コミットしない）
// About one minute walk-through of the English demo, recorded at phone size; writes timings for captions
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const OUT = path.join(__dirname, "video");
fs.mkdirSync(OUT, { recursive: true });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "of-video-"));
fs.cpSync("/home/user/semonster/oshifit-study/public", dir, { recursive: true });
const cfg = path.join(dir, "config.js");
fs.writeFileSync(cfg, fs.readFileSync(cfg, "utf8")
  .replace(/window\.OSHIFIT_MODE = .*$/m, 'window.OSHIFIT_MODE = "demo";')
  .replace("enabled: true,", "enabled: false,"));

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on("dialog", (d) => d.accept());
  // record with the DevTools screencast, which keeps the device pixel ratio (Playwright's video does not)
  const frames = [], FR = path.join(OUT, "frames"); fs.mkdirSync(FR, { recursive: true });
  const cdp = await ctx.newCDPSession(p);
  cdp.on("Page.screencastFrame", async (f) => {
    const n = String(frames.length).padStart(5, "0"); fs.writeFileSync(path.join(FR, n + ".jpg"), Buffer.from(f.data, "base64"));
    frames.push([n, f.metadata.timestamp]); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 780, maxHeight: 1688 });
  const t0 = Date.now(), marks = [];  // seconds since t0
  const mark = (s) => marks.push([(Date.now() - t0) / 1000, s]);
  const wait = (ms) => p.waitForTimeout(ms);
  const scroll = async (px, steps = 6) => { for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, px / steps); await wait(120); } };
  const clearToast = () => p.evaluate(() => document.querySelectorAll(".toast,#toast").forEach((t) => t.remove()));

  await p.goto("file://" + path.join(dir, "index.html") + "?lang=en");
  await wait(300);
  // sample answers first (editor bar), then close the bar so the screens look as attendees see them
  await p.click("#ed-fill"); await wait(200);
  await p.click("#ed-off"); await wait(300); await clearToast();
  mark("OshiFit: six elements of fan activities");
  await p.evaluate(() => (location.hash = "")); await wait(2500); await scroll(900); await wait(1500);

  await p.evaluate(() => (location.hash = "avatar")); await wait(900);
  mark("1  Build an avatar from parts (no photo)");
  for (const name of ["Hair", "Glasses", "Clothes"]) {
    const tab = await p.$(`button:text-is("${name}")`);
    if (!tab) continue;
    await tab.click(); await wait(500);
    const opts = await p.$$("[data-v]");
    if (opts[3]) { await opts[3].click(); await wait(800); }
  }
  await wait(600);

  await p.evaluate(() => { location.hash = "analysis"; window.scrollTo(0, 0); }); await wait(900);
  mark("2  Analysis on the axes, with each formula");
  await wait(2000); await scroll(700); await wait(1500);

  await p.evaluate(() => { location.hash = "future"; window.scrollTo(0, 0); }); await wait(900);
  mark("3  Personalised proposals with their evidence");
  await wait(1800); await scroll(600); await wait(1500);
  const pick = await p.$("#pickThis");
  if (pick) { await pick.scrollIntoViewIfNeeded(); await wait(400); await pick.click(); await wait(900); }
  const segs = await p.$$("button.seg");
  if (segs[1]) { await p.evaluate(() => window.scrollTo(0, 0)); await wait(300); await segs[1].click(); await wait(1200);
    const pk = await p.$("#pickThis"); if (pk) { await pk.scrollIntoViewIfNeeded(); await wait(400); await pk.click(); await wait(900); } }

  mark("4  Two futures after 28 days on your avatar");
  await p.evaluate(() => document.querySelector("section.futures")?.scrollIntoView({ block: "center", behavior: "smooth" })); await wait(2600);
  await p.evaluate(() => { const c = [...document.querySelectorAll(".col.side section.card")].pop(); c && c.scrollIntoView({ block: "start", behavior: "smooth" }); });
  await wait(3500);

  await p.evaluate(() => { location.hash = "home"; }); await wait(900);
  await p.evaluate(() => window.scrollTo(0, 0));
  mark("5  28 days: daily survey and six check-ins");
  await wait(2500); await scroll(600); await wait(2000);

  await p.evaluate(() => { location.hash = "daily"; window.scrollTo(0, 0); }); await wait(900);
  mark("6  One-minute daily survey");
  await wait(2500);
  mark("end");
  await cdp.send("Page.stopScreencast");
  await ctx.close(); await b.close();
  // ffmpeg concat list: each frame shown until the next one
  const T = frames[0][1], lines = [];
  for (let i = 0; i < frames.length; i++) {
    const d = (i + 1 < frames.length ? frames[i + 1][1] : frames[i][1] + 1) - frames[i][1];
    lines.push(`file 'frames/${frames[i][0]}.jpg'`, `duration ${d.toFixed(3)}`);
  }
  lines.push(`file 'frames/${frames[frames.length - 1][0]}.jpg'`);
  fs.writeFileSync(path.join(OUT, "frames.txt"), lines.join("\n"));
  fs.writeFileSync(path.join(OUT, "start.json"), JSON.stringify({ wallStart: t0 / 1000, firstFrame: T }));
  fs.writeFileSync(path.join(OUT, "marks.json"), JSON.stringify(marks));
  console.log(marks);
})();
