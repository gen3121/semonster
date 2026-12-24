// 体験版の英語表示（i18n_en.js）の確認：?lang=en で全画面を回し、訳のない文が 0 件か。研究版では英語にならないか。
// 使い方：node demo_en_check.js（Playwright が要る。PLAYWRIGHT_MODULE で場所を指定できる）
const path = require("path"), fs = require("fs"), os = require("os"), assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

function copy(mode) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "oshifit-en-"));
  fs.cpSync(path.resolve(__dirname, "..", "public"), dir, { recursive: true });
  const cfg = path.join(dir, "config.js");
  fs.writeFileSync(cfg, fs.readFileSync(cfg, "utf8")
    .replace(/window\.OSHIFIT_MODE = .*$/m, `window.OSHIFIT_MODE = "${mode}";`)
    .replace("enabled: true,", "enabled: false,"));
  return dir;
}

(async () => {
  const b = await chromium.launch(), miss = new Set(), errs = [];
  const dir = copy("demo");
  for (let r = 0; r < 3; r++) {   // 答え方を変えて、出る提案を変える
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage();
    page.on("pageerror", (e) => errs.push(e.message));
    page.on("dialog", (d) => d.accept());
    await page.goto("file://" + path.join(dir, "index.html") + "?lang=en");
    await page.waitForTimeout(300);
    const scan = async () => {
      await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
      (await page.evaluate(() => [...window.OF_I18N_MISSING])).forEach((k) => miss.add(k));
    };
    await scan();
    await page.evaluate(() => (location.hash = "q"));
    await page.waitForTimeout(200);
    for (let i = 0; i < 200 && (await page.$(".qcard")); i++) {
      await scan();
      if (await page.$("#f-num")) { await page.fill("#f-num", String(19 + r * 3)); await page.click("#sv-next"); }
      else if (await page.$("#f-text")) await page.click("#sv-next");
      else {
        const o = await page.$$("[data-j]");
        const j = r % 2 === 0 ? o.length - 1 - ((i + r) % 2) : (i * 7 + r * 3) % o.length;
        await o[j].click(); await o[j].click().catch(() => {});
      }
      await page.waitForTimeout(60);
    }
    for (const v of ["avatar", "analysis", "future", "home", "checkin", "final", "result", "mypage", "daily"]) {
      await page.evaluate((v) => (location.hash = v), v);
      await page.waitForTimeout(250);
      await scan();
    }
    // 提案を選んだときの表示（選んだ数・組み合わせの注意・すべて選ぶ）も確かめる
    await page.evaluate(() => (location.hash = "future")); await page.waitForTimeout(300);
    for (const sel of ["#pickThis", "button.seg >> nth=1", "#pickThis", "#pickAll", "#pickAll", "#pickAll"]) {
      const e = await page.$(sel); if (e) { await e.click().catch(() => {}); await page.waitForTimeout(200); await scan(); }
    }
    assert.equal(await page.evaluate(() => document.documentElement.lang), "en");
    await ctx.close();
  }
  assert.deepEqual(errs, [], "エラーがない");
  assert.deepEqual([...miss], [], "訳のない文がない");

  // 研究版：?lang=en を付けても日本語のまま、訳も読み込まない
  const sdir = copy("study"), page = await b.newPage();
  await page.goto("file://" + path.join(sdir, "index.html") + "?lang=en");
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.OF_LANG), undefined, "研究版では英語表示を使わない");
  assert.equal(await page.evaluate(() => !!window.OSHIFIT_EN), false, "研究版では訳を読み込まない");
  await b.close();
  console.log("OK demo English");
})().catch((e) => { console.error(e); process.exit(1); });
