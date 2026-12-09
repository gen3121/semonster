// 展示用（OSHIFIT_MODE="demo"）が今までどおり動くか：file:// で開き、通信しない・編集者モードがある・エラーがない
const path = require("path"), fs = require("fs"), os = require("os"), assert = require("node:assert/strict");
// 公開用の config.js は研究版なので、写しを作って展示用に切り替えて確かめる
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "oshifit-demo-"));
fs.cpSync(path.resolve(__dirname, "..", "public"), dir, { recursive: true });
fs.writeFileSync(path.join(dir, "config.js"), fs.readFileSync(path.join(dir, "config.js"), "utf8").replace(/window\.OSHIFIT_MODE = .*$/m, 'window.OSHIFIT_MODE = "demo";').replace("enabled: true,", "enabled: false,"));   // テストでは本物の AI を呼ばない
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
(async () => {
  const b = await chromium.launch(), page = await b.newPage(); const errs = [], reqs = [];
  page.on("pageerror", (e) => errs.push(e.message)); page.on("request", (r) => { if (!r.url().startsWith("file:") && !/fonts\.g/.test(r.url()) && !/firebasejs\/[\d.]+\/firebase-(app|ai)\.js|firebasevertexai\.googleapis\.com/.test(r.url())) reqs.push(r.url()); });   // 提案文の AI（ai.js）だけは送ってよい
  await page.goto("file://" + path.join(dir, "index.html"));
  assert.ok(await page.locator("#ed-sel").count(), "編集者モードがある");
  for (const v of ["analysis", "future", "home", "checkin", "final", "result", "mypage", "admin"]) { await page.evaluate((v) => (location.hash = v), v); await page.waitForTimeout(150); }
  assert.deepEqual(errs, []); assert.deepEqual(reqs, [], "展示用は保存の Firebase（Firestore・Authentication）に通信しない");
  // 端末がダークモードでも、明るい表示のまま（2026-12-02：暗い背景で文字が読みにくかったため、ライトモードに固定）
  await page.emulateMedia({ colorScheme: "dark" });
  for (const v of ["start", "q", "future", "home"]) {
    await page.evaluate((v) => (location.hash = v), v); await page.waitForTimeout(200);
    const lum = await page.evaluate(() => { const els = [document.body, document.querySelector("#app"), document.querySelector("main")].filter(Boolean);
      const L = (c) => { const m = c.match(/[\d.]+/g); if (!m || (m[3] !== undefined && +m[3] === 0)) return null; return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
      return els.map((e) => L(getComputedStyle(e).backgroundColor)).filter((x) => x != null); });
    assert.ok(lum.length && lum.every((x) => x > 0.8), `ダークモードの端末でも「${v}」の背景は明るい（${lum.map((x) => x.toFixed(2))}）`);
  }
  // Android：キーボードの出入りで画面の高さが変わっても、数字を打てて Backspace で消せる（2026-12-03 の報告：Pixel・Chrome・Gboard で年齢が入らない）
  {
    const { devices } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
    const ac = await b.newContext({ ...devices["Pixel 7"] }), ap = await ac.newPage();
    await ap.goto("file://" + path.join(dir, "index.html") + "#q"); await ap.locator("#f-num").waitFor();
    const vp = ap.viewportSize(); let n = 0; const got = [];
    await ap.locator("#f-num").tap();
    for (const ch of ["2", "1", "Backspace", "5"]) {
      await Promise.all([ap.keyboard.press(ch), ap.setViewportSize({ width: vp.width, height: Math.round(vp.height * (n++ % 2 ? 0.55 : 0.5)) })]);
      await ap.waitForTimeout(150); got.push(await ap.locator("#f-num").inputValue());
    }
    assert.deepEqual(got, ["2", "21", "2", "25"], "キーボードで高さが変わっても、数字を順に打てて Backspace で消せる");
    // 日本語キーボード（Gboard の日本語・Simeji など）：全角の数字や、変換中の文字でも入る（type="number" では捨てられていた）
    assert.equal(await ap.locator("#f-num").getAttribute("type"), "text", "数字の欄は type=text（inputmode=numeric で数字のキーボード）");
    assert.equal(await ap.locator("#f-num").getAttribute("inputmode"), "numeric");
    await ap.locator("#f-num").fill(""); await ap.keyboard.insertText("２２");
    assert.equal(await ap.locator("#f-num").inputValue(), "22", "全角の数字は半角に直る");
    assert.equal(await ap.locator("#sv-next").isDisabled(), false, "全角で打っても「次へ」が押せる");
    const cdp = await ac.newCDPSession(ap); await ap.locator("#f-num").fill("");
    await cdp.send("Input.imeSetComposition", { text: "３", selectionStart: 1, selectionEnd: 1 });
    await cdp.send("Input.imeSetComposition", { text: "３０", selectionStart: 2, selectionEnd: 2 });
    await cdp.send("Input.insertText", { text: "３０" });   // 変換を確定
    await ap.waitForTimeout(100);
    assert.equal(await ap.locator("#f-num").inputValue(), "30", "変換中の全角の数字も、確定すると半角で入る");
    await ap.locator("#f-num").fill("1,5 歳"); assert.equal(await ap.locator("#f-num").inputValue(), "15", "数字以外は消える");
    await ap.locator("#f-num").fill("25");
    // 毎日のアンケートの「今日、推し活に使ったお金」でも同じ（2026-12-05 の報告）
    await ap.setViewportSize(vp); await ap.locator("#ed-fill").click(); await ap.waitForTimeout(300);
    await ap.evaluate(() => (location.hash = "home")); await ap.waitForTimeout(400); await ap.evaluate(() => (location.hash = "daily")); await ap.waitForTimeout(600);
    for (let i = 0; i < 8 && !(await ap.locator("#f-num").count()); i++) { const r = ap.getByRole("radio").first(); if (await r.count()) { await r.click(); await ap.waitForTimeout(900); } else { await ap.locator("#sv-next").click(); await ap.waitForTimeout(400); } }
    assert.match(await ap.locator("main").innerText(), /今日、推し活に使ったお金/);
    const got2 = []; n = 0; await ap.locator("#f-num").tap();
    for (const ch of ["3", "0", "0", "Backspace", "5"]) {
      await Promise.all([ap.keyboard.press(ch), ap.setViewportSize({ width: vp.width, height: Math.round(vp.height * (n++ % 2 ? 0.55 : 0.5)) })]);
      await ap.waitForTimeout(150); got2.push(await ap.locator("#f-num").inputValue());
    }
    assert.deepEqual(got2, ["3", "30", "300", "30", "305"], "毎日のアンケートのお金の欄も、高さが変わっても打てる");
    await ac.close();
  }
  await b.close(); console.log("OK demo");
})().catch((e) => { console.error(e); process.exit(1); });
