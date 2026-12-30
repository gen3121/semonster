// 開発者ページの「設定と管理」を、エミュレーターの Google ログインで実際に操作して確かめる。
// 実験の条件を作る → 提案を書き込む → 変更（版2・履歴）→ 固定 → 提案を出さない → 運用の基準 → コンソールでの直接変更に警告
// 使い方：npx firebase emulators:exec --project demo-oshifit --only auth,firestore,hosting --config ../firebase.json "node admin_check.js"
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const { initializeTestEnvironment } = require("@firebase/rules-unit-testing");
const { doc, getDoc, getDocs, setDoc, updateDoc, collection, Timestamp } = require("firebase/firestore");

const BASE = "http://127.0.0.1:5000/";
const CACHE = path.join(__dirname, ".sdk-cache");
const OUT = process.env.SHOTS || path.join(__dirname, "shots");
fs.mkdirSync(CACHE, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const step = (m) => console.log("•", m);
const MAIL = "admin@oit.ac.jp";
function sdk(url) { const f = path.join(CACHE, url.split("/").pop()); if (!fs.existsSync(f)) execFileSync("curl", ["-sSf", "-o", f, url]); return fs.readFileSync(f); }
const TEST_CONFIG = `window.OSHIFIT_MODE="study";window.OSHIFIT_APP_VERSION="admin-check";
window.OSHIFIT_FIREBASE={apiKey:"demo-key",authDomain:"demo-oshifit.firebaseapp.com",projectId:"demo-oshifit",appId:"demo"};
window.OSHIFIT_EMULATOR={auth:"http://127.0.0.1:9099",firestore:["127.0.0.1",8080]};`;

(async () => {
  const env = await initializeTestEnvironment({ projectId: "demo-oshifit", firestore: { host: "127.0.0.1", port: 8080, rules: fs.readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8") } });
  await env.clearFirestore();
  const read = async (fn) => { let out; await env.withSecurityRulesDisabled(async (c) => { out = await fn(c.firestore()); }); return out; };
  await read((db) => setDoc(doc(db, "admins", MAIL), { name: "試験" }));
  // 書き出しの確認用：2人分の記録（群B と群C、毎日のアンケートは日付をずらす）
  await read(async (db) => {
    const T = (d) => Timestamp.fromDate(new Date(d));
    await setDoc(doc(db, "participants", "u1"), { pid: "AAAA-1111", mode: "study", group: "B", planIds: ["sns23"], joinRoute: "sns", plansOffered: [{ id: "sns23", title: "SNS は1日2〜3回だけ見る", axis: "sleep", ai: { title: "試験の AI の題名", how: "試験のやり方", fit: "試験の合う理由", avoid: [{ with: "mute", why: "試験のぶつかり" }], model: "mock", v: "ai-v6" } }, { id: "mute", title: "ミュート", axis: "compare" }], baselineDone: true, answers: { Q1: 21, Q4: "VTuber・配信者", Q5: "1年〜3年未満", Q5b: "1人・1組", Q6: "1万円〜3万円未満", Q17: 5, Q18: 4, Q19: 1 }, scores: { wb: 40, who5raw: 10 }, createdAt: T("2026-11-23T01:00:00Z"), decidedAt: Timestamp.fromMillis(Date.now() - 6 * 86400e3) });
    await setDoc(doc(db, "participants", "u2"), { pid: "BBBB-2222", mode: "study", group: "C", planIds: ["mute"], baselineDone: true, answers: { Q1: 22, Q4: "声優", Q17: 1, Q18: 2, Q19: 5 }, scores: { wb: 50 }, createdAt: T("2026-11-24T01:00:00Z"), decidedAt: T("2026-11-24T01:20:00Z") });
    for (const [u, d] of [["u1", "2026-11-24"], ["u1", "2026-11-25"], ["u1", "2026-11-26"], ["u2", "2026-11-25"], ["u2", "2026-11-27"]])
      await setDoc(doc(db, "participants", u, "daily", d), { date: d, day: 1, mood: 5, yen: 1000, minutes: 60, joy: 5, at: T(d + "T12:00:00Z") });
    await setDoc(doc(db, "notes", "BBBB-2222"), { text: "デバッグ参加", exclude: true });
    await setDoc(doc(db, "contacts", "u2"), { email: "u2@example.com", emailAt: T("2026-11-24T01:00:00Z") });
    await setDoc(doc(db, "contacts", "u1"), { email: "u1@example.com", emailAt: T("2026-11-24T00:30:00Z"), notify: true, updatedAt: T("2026-11-24T02:00:00Z") });   // 群を決めて6日目・振り返り0回 → 1回目のお知らせの対象   // お知らせメールを選んだ人（2026-12-11）
  });

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  await ctx.route("https://www.gstatic.com/firebasejs/**", (r) => r.fulfill({ body: sdk(r.request().url()), contentType: "text/javascript" }));
  await ctx.route("https://fonts.googleapis.com/**", (r) => r.fulfill({ body: "", contentType: "text/css" }));
  await ctx.route("**/config.js", (r) => r.fulfill({ body: TEST_CONFIG, contentType: "text/javascript" }));
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  let promptAnswer = "";
  const dialogs = []; page.on("dialog", (d) => { dialogs.push(d.message()); if (process.env.DEBUG) console.log("DIALOG", d.message()); return d.type() === "prompt" ? d.accept(promptAnswer) : d.accept(); });

  // 保存のあとはページが読み込み直される。その読み込みと表示を待つ
  const act = async (fn) => { const nav = page.waitForEvent("load", { timeout: 20000 }); await fn(); await nav; await page.locator("#manage").waitFor(); };
  const refused = async (fn) => { const dl = page.waitForEvent("dialog", { timeout: 10000 }); await fn(); await dl; await page.waitForTimeout(300); };

  // ---------- Google でログイン（エミュレーターの画面で新しいアカウントを作る）
  await page.goto(BASE + "admin.html");
  const [pop] = await Promise.all([page.waitForEvent("popup"), page.locator("#g").click()]);
  await pop.waitForLoadState();
  await pop.getByText("Add new account").click();
  await pop.locator("#email-input").fill(MAIL);
  await pop.locator("#display-name-input").fill("試験の開発者").catch(() => {});
  await pop.locator("#sign-in").click();
  await page.locator("#manage").waitFor({ timeout: 20000 });
  step("開発者（admins に登録した Google アカウント）でログインすると、「設定と管理」が出る");

  // ---------- 全体のようす（グラフ。2026-12-14）
  assert.equal(await page.locator("#summary svg").count(), 1, "人数のまとめは棒グラフ");
  assert.ok((await page.locator("#summary").innerText()).includes("同意して開始"));
  assert.ok(await page.locator("#plist td .mini").count() >= 4, "参加者の表の数値に小さな棒");
  await page.screenshot({ path: path.join(OUT, "12_admin_full.png"), fullPage: true });
  for (const id of ["d-flow", "d-group", "d-reg", "d-daily", "d-prog", "d-who5", "d-plans"]) assert.equal(await page.locator(`#${id} svg`).count(), 1, id + " のグラフがある");
  assert.ok((await page.locator("#d-flow").innerText()).includes("群が決まった") , "参加の流れ");
  assert.ok((await page.locator("#d-reg").innerText()).includes("SNS（どれか不明） 1人"), "経路ごとの人数（除外した人は数えない。0人の経路は出さない）");
  assert.equal(await page.locator("#d-prog [data-tip*='AAAA-1111']").count(), 6, "振り返りの進み具合：1人6つ");
  assert.equal(await page.locator("#d-prog [data-tip*='BBBB-2222']").count(), 0, "除外した人は出さない");
  await page.locator("#d-prog circle").first().hover(); await page.waitForTimeout(150);
  assert.ok((await page.locator("#tip").innerText()).includes("AAAA-1111　1回目"), "重ねると値が出る");
  await page.locator("#dash-all").check(); assert.equal(await page.locator("#d-prog [data-tip*='BBBB-2222']").count(), 6, "含めると出る");
  assert.ok((await page.locator("#d-plans").innerText()).includes("AI の文が出た提案 1／2"));
  assert.equal(await page.locator("#alerts details").count() > 0, true, "確認が必要は種類ごとにまとめる");
  await page.locator("#dash-wrap").screenshot({ path: path.join(OUT, "11_dashboard.png") });
  step("全体のようす：参加の流れ・群・登録の推移・毎日の記録・振り返りの進み具合・WHO-5・提案をグラフで見られる");
  {
    const t = await page.evaluate(() => window.__oshifitTables());
    const ap = t.ai_plans.replace(/^\uFEFF/, "").split("\r\n");
    assert.ok(ap[0].startsWith("pid,group,pilot,exclude,decided_at,rank,plan_id,plan_title,axis,chosen,ai,ai_model,ai_version,ai_title,ai_how,ai_fit,ai_avoid"));
    assert.ok(ap.some((l) => l.includes("AAAA-1111") && l.includes("sns23") && l.includes("試験の AI の題名") && l.includes("試験のやり方") && l.includes("mute：試験のぶつかり")), "AI の提案の中身を1行ずつ書き出す");
    step("AI が出した提案を ai_plans.csv（型・選んだか・AI の題名・やり方・合う理由・相性の悪い組み合わせ）で書き出せる");
  }

  // ---------- データを選んで書き出す
  await page.locator("#ex-kind").selectOption("daily");
  await page.locator("#ex-show").click();
  assert.match(await page.locator("#ex-count").innerText(), /表示中 5件／全 5件/);
  await page.locator("#ex-from").fill("2026-11-25"); await page.locator("#ex-to").fill("2026-11-26");
  await page.locator("#ex-show").click();
  assert.match(await page.locator("#ex-count").innerText(), /表示中 3件／全 5件/);
  await page.locator("#ex-pid").selectOption("AAAA-1111"); await page.locator("#ex-show").click();
  assert.match(await page.locator("#ex-count").innerText(), /表示中 2件/);
  await page.locator("#ex-pid").selectOption(""); await page.locator("#ex-from").fill(""); await page.locator("#ex-to").fill("");
  await page.locator("#ex-excl").uncheck(); await page.locator("#ex-show").click();
  assert.match(await page.locator("#ex-count").innerText(), /表示中 3件/, "除外した人（BBBB-2222）を外す");
  await page.locator("#ex-excl").check(); await page.locator("#ex-group").selectOption("C"); await page.locator("#ex-show").click();
  assert.match(await page.locator("#ex-count").innerText(), /表示中 2件/);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#ex-csv").click()]);
  const body = fs.readFileSync(await dl.path(), "utf8").replace(/^\uFEFF/, "").split("\r\n");
  assert.equal(body.length, 3, "見出し＋2行"); assert.ok(body[0].split(",").includes("yen")); assert.ok(body.slice(1).every((l) => l.startsWith("BBBB-2222")));
  assert.match(dl.suggestedFilename(), /oshifit_daily_groupC\.csv/);
  await page.locator("#ex-kind").selectOption("baseline"); await page.locator("#ex-group").selectOption(""); await page.locator("#ex-from").fill("2026-11-24"); await page.locator("#ex-show").click();
  assert.match(await page.locator("#ex-count").innerText(), /表示中 1件／全 2件/, "開始時は開始した日（日本時間）で絞る");
  await page.locator("#ex-kind").selectOption("daily"); await page.locator("#ex-from").fill(""); await page.locator("#ex-show").click();
  await page.locator("#extract").screenshot({ path: path.join(OUT, "07_extract.png") });
  step("「データを選んで書き出す」：種類・期間・研究用の番号・群・除外の有無で絞り、表示中の行だけを CSV に保存できる");

  // ---------- ② 実験の条件を作る（版1・履歴1）
  await act(() => page.locator("#pr-create").click());
  let pr = await read((db) => getDoc(doc(db, "study", "protocol")));
  assert.equal(pr.data().version, 1); assert.equal(pr.data().gapDays, 4); assert.equal(pr.data().locked, false);
  let hs = await read((db) => getDocs(collection(db, "study", "protocol", "history")));
  assert.equal(hs.size, 1);
  assert.match(await page.locator("#manage").innerText(), /版 1・変更できます/);
  assert.doesNotMatch(await page.locator("#manage").innerText(), /直接変えた可能性/, "開発者ページから作った直後は警告を出さない");
  step("「初期値で実験の条件を作る」→ study/protocol（版1）と history/1 ができる");

  // ---------- 提案を plans に書き込む
  await act(() => page.locator('[data-seed="plans"]').click());
  const pl = await read((db) => getDocs(collection(db, "plans")));
  assert.equal(pl.size, 15);
  step("「今の提案を plans に書き込む」→ plans に15件");

  // ---------- 変更する（理由なしは保存しない → 理由ありで版2）
  await page.locator('.pf[data-k="gapDays"]').fill("5");
  await refused(() => page.locator("#pr-save").click());   // 理由がないので保存しない（alert）
  pr = await read((db) => getDoc(doc(db, "study", "protocol")));
  assert.equal(pr.data().version, 1, "理由がなければ保存しない");
  await page.locator('.pf[data-k="gapDays"]').fill("5");
  await page.locator("#pr-reason").fill("試験：間隔を5日に");
  await act(() => page.locator("#pr-save").click());
  pr = await read((db) => getDoc(doc(db, "study", "protocol")));
  assert.equal(pr.data().version, 2); assert.equal(pr.data().gapDays, 5);
  const h2 = await read((db) => getDoc(doc(db, "study", "protocol", "history", "2")));
  assert.equal(h2.data().reason, "試験：間隔を5日に"); assert.deepEqual(h2.data().changed.map((c) => [c.k, c.before, c.after]), [["gapDays", 4, 5]]);
  assert.equal(h2.data().by, MAIL);
  assert.doesNotMatch(await page.locator("#manage").innerText(), /直接変えた可能性/, "開発者ページから変えた直後は警告を出さない");
  step("値を変えて理由を書くと版2になり、history/2 に前の値・新しい値・理由・だれが が残る（理由がないと保存しない）");

  // ---------- 範囲外の値は保存しない
  await page.locator('.pf[data-k="nChecks"]').fill("9");
  await page.locator("#pr-reason").fill("範囲外の試験");
  await refused(() => page.locator("#pr-save").click());
  pr = await read((db) => getDoc(doc(db, "study", "protocol")));
  assert.equal(pr.data().version, 2, "範囲外（振り返り9回）は保存しない");
  await page.reload(); await page.locator("#manage").waitFor();
  step("範囲外の値（振り返り9回）は保存しない");

  // ---------- 固定する → 変更の欄が閉じる。提案は出す・出さないだけ
  await act(() => page.locator("#pr-lock").click());
  pr = await read((db) => getDoc(doc(db, "study", "protocol")));
  assert.equal(pr.data().locked, true);
  assert.equal(await page.locator("#pr-save").count(), 0); assert.ok(await page.locator('.pf[data-k="gapDays"]').isDisabled());
  const ev = await read((db) => getDocs(collection(db, "study", "protocol", "events")));
  assert.equal(ev.size, 1); assert.equal(ev.docs[0].data().type, "lock");
  await act(() => page.locator('[data-plan="event"]').click());
  const evp = await read((db) => getDoc(doc(db, "plans", "event")));
  assert.equal(evp.data().active, false);
  step("「固定する」→ locked:true と固定の記録。固定中も提案の「出さないにする」はできる");

  // ---------- ③ 運用の基準
  await page.locator('.of[data-k="noCheckDays"]').fill("8");
  await act(() => page.locator("#op-save").click());
  const op = await read((db) => getDoc(doc(db, "ops", "alerts")));
  assert.equal(op.data().noCheckDays, 8);
  step("③ 運用の基準（振り返りがない日数）を保存できる（固定中でも変えられる）");

  // ---------- コンソールでの直接変更は警告する
  await read((db) => updateDoc(doc(db, "study", "protocol"), { gapDays: 6 }));
  await page.reload(); await page.locator("#manage").waitFor();
  assert.match(await page.locator("#manage").innerText(), /コンソールで直接変えた可能性があります/);
  await page.locator("#manage").screenshot({ path: path.join(OUT, "06_manage.png") });
  step("Firestore のコンソールで直接変えた（記録と値が違う）ときは、警告が出る");

  // ---------- 固定を外す（理由が必要）
  promptAnswer = "試験：誤りの修正";
  await act(() => page.locator("#pr-unlock").click());
  pr = await read((db) => getDoc(doc(db, "study", "protocol")));
  assert.equal(pr.data().locked, false); assert.equal(pr.data().lockReason, "試験：誤りの修正");
  step("「固定を外す」は理由を書いたときだけ。記録が残る");

  // ---------- 推し活のようす（2026-12-10）：除外した人（BBBB-2222）は最初は入れない。チェックで含める
  { const o = () => page.locator("#oshi").innerText();
    assert.match(await o(), /推し活のようす（1人）/); assert.match(await o(), /VTuber・配信者\s+1人（100%）/);
    assert.match(await o(), /推しに関係する音楽を聴いている\s+5\.0・100%/, "推し活の中身の平均と、大きな部分・中心の割合");
    assert.ok(!(await o()).includes("声優\t1人"));
    await page.locator("#oshi-all").check();
    assert.match(await o(), /推し活のようす（2人）/); assert.match(await o(), /声優\s+1人（50%）/); assert.match(await o(), /推しに関係する音楽を聴いている\s+3\.0・50%/);
    await page.locator("#oshi-all").uncheck(); assert.match(await o(), /推し活のようす（1人）/); }
  step("「推し活のようす」に、ジャンル・期間・金額の人数と、推し活の中身の平均が出る（プレ実験・除外した人を含めるかを選べる）");

  // ---------- 参加者の表：毎日の記録の日数と、最後の記録日（2026-12-10）
  { const row = await page.locator("tr", { hasText: "AAAA-1111" }).first().innerText();
    assert.match(row, /\s3日\t/, "毎日の記録の日数"); assert.match(row, /11\/26（\d+日前）/, "最後の毎日の記録の日付と、何日前か");
    assert.match(await page.locator("tr", { hasText: "BBBB-2222" }).first().innerText(), /\s2日\t11\/27（\d+日前）/); }
  step("参加者の表に、毎日の記録の日数と最後の記録日（何日前か）が出る");

  // ---------- 振り返りのお知らせメール（2026-12-11、12-14 に Outlook で送る形に）：今日お知らせする人・BCC のリンク・送った印。分析の CSV にメールアドレスは出さない
  { let mt = await page.locator("#manage").innerText();
    assert.match(mt, /振り返りのお知らせメール（contacts）　受け取る 1人・送った 0通/);
    assert.match(mt, /今日お知らせする人：1人/); assert.match(await page.locator("#due-table").innerText(), /AAAA-1111\t1回目/);
    const href = await page.locator("#mail-open").getAttribute("href");
    assert.ok(href.startsWith("mailto:m1m02530106%40oit.ac.jp?bcc=u1%40example.com&subject="), "宛先は自分、参加者は BCC：" + href.slice(0, 80));
    assert.ok(!href.includes("u2%40"), "希望していない人は入らない");
    assert.match(decodeURIComponent(href), /振り返りができるようになりました/);
    const T = await page.evaluate(() => window.__oshifitTables());
    const head = T.baseline.replace(/^\uFEFF/, "").split("\r\n")[0].split(","), i = head.indexOf("mail_notify");
    assert.ok(i > 0 && head[i + 1] === "mail_sent", "baseline.csv に mail_notify・mail_sent の列");
    const row = T.baseline.split("\r\n").find((l) => l.startsWith("AAAA-1111")).split(","); assert.equal(row[i], "1"); assert.equal(row[i + 1], "0");
    const row2 = T.baseline.split("\r\n").find((l) => l.startsWith("BBBB-2222")).split(","); assert.equal(row2[i], ""); assert.equal(row2[i + 1], "0");
    assert.ok(!Object.values(T).some((x) => x.includes("@example.com")), "分析の CSV にはメールアドレスを出さない");
    assert.match(mt, /メールアドレスの記録：2人/);
    const cc = await page.evaluate(() => window.__oshifitContacts()); const cl = cc.replace(/^\uFEFF/, "").split("\r\n");
    assert.equal(cl[0], "pid,email,mail_notify,mail_sent,email_at"); assert.ok(cl.some((l) => l.startsWith("AAAA-1111,u1@example.com,1,0,")) && cl.some((l) => l.startsWith("BBBB-2222,u2@example.com,,0,")), "連絡先は別の CSV に");
    await act(() => page.locator("#mail-mark").click());
    const c1 = (await read((db) => getDoc(doc(db, "contacts", "u1")))).data();
    assert.ok(c1.sent && c1.sent.c1, "送った回の印"); assert.equal(c1.sentCount, 1); assert.equal(c1.email, "u1@example.com", "メールアドレスは変えない");
    mt = await page.locator("#manage").innerText();
    assert.match(mt, /今日お知らせする人：0人/); assert.match(mt, /送った 1通/); }
  step("「振り返りのお知らせメール」：今日お知らせする人が出て、Outlook で開くリンクは宛先が自分・参加者は BCC。送った印を付けると同じ回は出ない。分析の CSV にメールアドレスは出さず、連絡先は contacts.csv に別に書き出す");

  // ---------- プレ実験：今いる参加者をまとめて入れる・1人ずつ外す（2026-12-03）
  await act(() => page.locator("#pilot-all").click());
  let pil = await read((db) => getDocs(collection(db, "pilots")));
  assert.deepEqual(pil.docs.map((d) => d.id).sort(), ["AAAA-1111", "BBBB-2222"], "今いる参加者がすべてプレ実験になる");
  assert.match(await page.locator("#pilot-all").innerText(), /（0人）/);
  await act(() => page.locator('[data-pilot="BBBB-2222"]').click());
  pil = await read((db) => getDocs(collection(db, "pilots")));
  assert.deepEqual(pil.docs.map((d) => d.id), ["AAAA-1111"], "1人ずつ外せる");
  step("参加者の表から、今いる参加者をまとめてプレ実験にでき、1人ずつ外せる");

  assert.deepEqual(errors, [], "ページのエラー: " + errors.join(" / "));
  await browser.close(); await env.cleanup();
  console.log("OK admin");
})().catch((e) => { console.error(e); process.exit(1); });
