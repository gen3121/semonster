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
  // 推し活ツアー・リンクのカード（2026-12-25）
  {
    const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
    assert.ok(/property="og:image" content="https:\/\/oshifit-34941\.web\.app\/og\.png"/.test(html), "リンクを貼ったときの画像を指定");
    assert.ok(fs.existsSync(path.join(dir, "og.png")), "カードの画像がある");
  }
  // はじめの画面（2026-12-30 作り直し）：推し疲れの背景 → OshiFit がすること。街をめぐる場面と、上の大きなタイルはなくした
  {
    const lp = await b.newPage({ viewport: { width: 390, height: 780 } }); const lerr = []; lp.on("pageerror", (e) => lerr.push(e.message));
    await lp.goto("file://" + path.join(dir, "index.html")); await lp.waitForTimeout(400);
    assert.equal(await lp.locator("#sec-tour").count(), 0, "街をめぐる場面はない（長すぎたため）");
    assert.equal(await lp.locator(".tiles").count(), 0, "上の大きなタイルはない");
    assert.match(await lp.locator("#sec-why").innerText(), /推し疲れ/, "背景：推し疲れ");
    assert.match(await lp.locator("#sec-why").innerText(), /内向的[\s\S]*外向的/, "性格で合う推し活が違う");
    assert.equal(await lp.locator(".solsteps li").count(), 3, "OshiFit がすること 3つ");
    assert.match(await lp.locator(".hfacts").innerText(), /大学の研究/, "最初の画面に、研究であることと時間を出す");
    assert.equal(await lp.locator("#town-hero .spot").count(), 1, "街の絵にペンライトの光がある");
    const h = await lp.evaluate(() => document.documentElement.scrollHeight);
    assert.ok(h < 8000, `スマホでのページの長さ（${h}px）が短くなった`);
    const rm = await b.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 780 } }), rp = await rm.newPage();
    await rp.goto("file://" + path.join(dir, "index.html")); await rp.waitForTimeout(300);
    assert.equal(await rp.locator(".rv").count(), 0, "動きを減らす設定では、ふわっと出す仕掛けを付けない");
    assert.deepEqual(lerr, []); await lp.close(); await rm.close();
  }
  // 呼びかけた場所ごとの URL（2026-12-30）
  {
    const fp = await b.newPage(); await fp.goto("file://" + path.join(dir, "index.html") + "?from=x");
    assert.equal(await fp.evaluate(() => sessionStorage.getItem("oshifit_from")), "x", "?from=x を覚える");
    await fp.goto("file://" + path.join(dir, "index.html") + "?from=spam");
    assert.equal(await fp.evaluate(() => sessionStorage.getItem("oshifit_from")), "x", "決めた値のほかは受け付けない"); await fp.close();
  }
  // 推し活グッズ（2026-12-24）：答えた日の合計でもらえる。連続日数は数えない。付ける・外すは端末の中だけ
  {
    const gp = await b.newPage(); const gerr = []; gp.on("pageerror", (e) => gerr.push(e.message));
    await gp.goto("file://" + path.join(dir, "index.html")); await gp.locator("#ed-fill").click(); await gp.waitForTimeout(300);
    const home = async () => { await gp.evaluate(() => (location.hash = "mypage")); await gp.waitForTimeout(150); await gp.evaluate(() => (location.hash = "home")); await gp.waitForTimeout(500); };
    await home(); const d0 = await gp.evaluate(() => __OSHIFIT_CHECK.answeredDays());
    await gp.evaluate(() => __OSHIFIT_CHECK.seedDays(7)); await home();
    assert.ok((await gp.evaluate(() => __OSHIFIT_CHECK.answeredDays())) >= 7, "7日分の記録で7日以上と数える");
    assert.equal(await gp.locator('[data-good="band"]').isDisabled(), false, "7日でハチマキがもらえる");
    assert.equal(await gp.locator('[data-good="gold"]').isDisabled(), true, "28日の金のペンライトはまだ");
    assert.doesNotMatch(await gp.locator("#goods-card").innerText(), /連続/, "連続日数は出さない");
    assert.ok((await gp.locator("#tour-card .tday.tl").count()) >= 6, "推し活ツアー：答えた日のペンライトが光る");
    assert.equal(await gp.locator("#tour-card .tday").count(), 14, "推し活ツアーは14日分（千秋楽まで。体験版はこれから始める人と同じ）");
    assert.doesNotMatch(await gp.locator("#tour-card").innerText(), /連続|途切れ/, "推し活ツアーでも連続日数は出さない");
    assert.ok(await gp.locator("#av-live .gd-light").count(), "アバターにペンライトが付く");
    await gp.locator('[data-good="light"]').click(); await gp.waitForTimeout(300);
    assert.equal(await gp.locator("#av-live .gd-light").count(), 0, "外すとアバターから消える");
    assert.ok(d0 >= 0); assert.deepEqual(gerr, []); await gp.close();
  }
  // 研究室の OB（?from=ob、2026-12-24）：最後の調査が14日目に開く。ほかの人は28日目
  for (const [q, want] of [["?from=ob", true], ["", false]]) {
    const op = await b.newPage(); const oerr = []; op.on("pageerror", (e) => oerr.push(e.message));
    await op.goto("file://" + path.join(dir, "index.html") + q); await op.evaluate(() => sessionStorage.clear()); await op.goto("file://" + path.join(dir, "index.html") + q);
    if (want) assert.match(await op.locator("main, #app").first().innerText(), /研究室の OB の方/, "OB の入口では、14日目に最後の調査があると書く");
    await op.locator("#ed-fill").click(); await op.waitForTimeout(300);
    await op.evaluate(() => (location.hash = "home")); await op.waitForTimeout(300);
    const off = await op.evaluate(() => { const m = document.querySelector(".chip")?.textContent.match(/(\d+)日目/); return m ? +m[1] : 0; });
    for (let d = off; d < 16; d += 4) { await op.locator("#ed-day").click(); await op.waitForTimeout(120); }
    await op.evaluate(() => (location.hash = "mypage")); await op.waitForTimeout(150); await op.evaluate(() => (location.hash = "home")); await op.waitForTimeout(400);
    const day = await op.evaluate(() => +(document.querySelector(".chip")?.textContent.match(/(\d+)日目/) || [0, 0])[1]);
    assert.ok(day >= 14 && day < 28, `14〜27日目にした（${day}日目）`);
    assert.equal(await op.locator('a[href="#final"]').count() > 0, true, "14日目以降に最後の調査が開く（OB も、2026-12-29 以降に始めた人も）");
    assert.deepEqual(oerr, []); await op.close();
  }
  {
    const rp = await b.newPage(); await rp.goto("file://" + path.join(dir, "index.html"));
    assert.match(await rp.locator(".road").innerText(), /最後の調査[\s\S]*14日目〜/, "はじめの画面の日程は14日目に最後の調査");
    assert.match(await rp.locator("#sec-join").innerText(), /約14日間/, "参加の欄も14日間"); await rp.close();
  }
  await b.close(); console.log("OK demo");
})().catch((e) => { console.error(e); process.exit(1); });
