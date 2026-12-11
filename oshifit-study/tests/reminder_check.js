// 振り返りのお知らせメール（functions/reminder.js）の確かめ。だれに・いつ・何回送るか。本物のメールは送らない（偽の send）
// 動かし方（tests で）：npx firebase emulators:exec --project demo-oshifit --only auth,firestore --config ../firebase.json "node reminder_check.js"
const assert = require("node:assert/strict"), path = require("path");
const F = path.join(__dirname, "..", "functions");
const R = require(path.join(F, "reminder.js"));
const { initializeApp } = require(require.resolve("firebase-admin/app", { paths: [F] }));
const { getFirestore, Timestamp } = require(require.resolve("firebase-admin/firestore", { paths: [F] }));
const { getAuth } = require(require.resolve("firebase-admin/auth", { paths: [F] }));
const DAY = 86400e3;
const step = (m) => console.log("•", m);

// ---- 決め方だけ（アプリの canCheck と同じ）
{
  const cfg = R.protocolOf(null), now = Date.UTC(2026, 11, 20, 11);   // 20時（日本時間）
  const dec = (d) => ({ group: "B", decidedAt: now - d * DAY - 3600e3 });
  assert.equal(R.dueCheck(dec(4), [], cfg, now), 1, "群を決めて4日たつと1回目");
  assert.equal(R.dueCheck(dec(3), [], cfg, now), null, "3日目はまだ");
  assert.equal(R.dueCheck({ ...dec(4), group: "A" }, [], cfg, now), null, "群Aには送らない");
  assert.equal(R.dueCheck({ ...dec(4), group: undefined }, [], cfg, now), null, "群が決まっていない人には送らない");
  assert.equal(R.dueCheck({ ...dec(10), withdrawn: true }, [], cfg, now), null, "やめた人には送らない");
  assert.equal(R.dueCheck({ ...dec(10), final: { day: 28 } }, [], cfg, now), null, "最後の調査に答えた人には送らない");
  assert.equal(R.dueCheck(dec(9), [{ at: now - 5 * DAY }], cfg, now), 2, "前回から4日以上で2回目");
  assert.equal(R.dueCheck(dec(9), [{ at: now - 2 * DAY }], cfg, now), null, "前回から4日たつまで送らない");
  assert.equal(R.dueCheck(dec(36), [1, 2, 3].map((i) => ({ at: now - (30 - i * 4) * DAY })), cfg, now), null, "35日目を過ぎて最後の調査が開いたら送らない");
  assert.equal(R.dueCheck(dec(30), [{ at: now - 5 * DAY }], cfg, now), 2, "28日目を過ぎても、最後の調査が開くまでは送る");
  assert.equal(R.dueCheck(dec(30), [1, 2, 3, 4, 5, 6].map((i) => ({ at: now - i * DAY })), cfg, now), null, "6回終えたら送らない");
  assert.deepEqual(R.protocolOf({ gapDays: 5, nChecks: "x", finalDay: 999 }), { ...R.DEF, gapDays: 5 }, "範囲外・型違いの条件は初期値");
  assert.equal(R.dueCheck(dec(4), [], R.protocolOf({ gapDays: 5 }), now), null, "間隔を5日にすれば5日目から");
  const m = R.mailText(2, "https://example.test");
  assert.match(m.subject, /振り返りができる日/); assert.match(m.text, /2回目の振り返り/); assert.match(m.text, /https:\/\/example\.test/);
  assert.ok(!/週/.test(m.subject + m.text), "「週」を使わない"); assert.ok(!/点|群/.test(m.text), "点数や群を書かない");
  step("いつ送るか：群B・C で振り返りができる日だけ。群A・未決定・やめた人・最後の調査の人には送らない。本文に点数や群を書かない");
}

// ---- Firestore と Authentication（エミュレーター）で通して
(async () => {
  initializeApp({ projectId: "demo-oshifit" });
  const db = getFirestore(), auth = getAuth();
  const now = Date.now();
  const ts = (d) => Timestamp.fromMillis(now - d * DAY - 3600e3);
  const people = [
    ["due", { group: "B", decidedAt: ts(5) }, [], true],
    ["early", { group: "B", decidedAt: ts(2) }, [], true],
    ["groupA", { group: "A", decidedAt: ts(5) }, [], true],
    ["off", { group: "B", decidedAt: ts(5) }, [], false],
    ["noContact", { group: "B", decidedAt: ts(5) }, [], null],
    ["second", { group: "C", decidedAt: ts(9) }, [{ week: 1, at: ts(4) }], true],
  ];
  await db.doc("study/protocol").set({ version: 1, gapDays: 4 });
  for (const [id, p, cks, notify] of people) {
    await auth.createUser({ uid: "u_" + id, email: `${id}@example.com` }).catch(() => {});
    await db.doc(`participants/u_${id}`).set({ pid: id.slice(0, 9).padEnd(9, "x"), mode: "study", ...p });
    for (const c of cks) await db.doc(`participants/u_${id}/checkins/${c.week}`).set(c);
    if (notify !== null) await db.doc(`contacts/u_${id}`).set({ notify, updatedAt: Timestamp.now() });
  }
  const sent = [], send = async (m) => { sent.push(m); };
  let out = await R.runReminders({ db, auth, send, now, appUrl: "https://example.test" });
  assert.deepEqual(sent.map((m) => m.to).sort(), ["due@example.com", "second@example.com"], "希望して、振り返りができる日の人だけに送る");
  assert.match(sent.find((m) => m.to === "second@example.com").text, /2回目/);
  assert.equal(out.sent, 2); assert.equal(out.errors, 0);
  const c = (await db.doc("contacts/u_due").get()).data();
  assert.ok(c.sent && c.sent.c1, "送った回を記録する"); assert.equal(c.sentCount, 1);
  step("希望した人（notify）のうち、振り返りができる日の人にだけ、ログインのアドレスへ送る。送った回を contacts に残す");
  sent.length = 0;
  out = await R.runReminders({ db, auth, send, now: now + 3600e3 });
  assert.equal(sent.length, 0, "同じ回のお知らせは二度送らない");
  step("同じ回のお知らせは、次の日も二度送らない");
  // 送れなかった人がいても、ほかの人には送る。送れなかった人は記録しない（次の日にもう一度）
  await db.doc("contacts/u_early").update({ notify: true });
  await db.doc("participants/u_early").update({ decidedAt: ts(6) });
  await db.doc("participants/u_off").update({ decidedAt: ts(6) }); await db.doc("contacts/u_off").update({ notify: true });
  const failing = async (m) => { if (m.to.startsWith("early")) throw new Error("SMTP 失敗（試し）"); sent.push(m); };
  out = await R.runReminders({ db, auth, send: failing, now });
  assert.deepEqual(sent.map((m) => m.to), ["off@example.com"]); assert.equal(out.errors, 1);
  assert.ok(!((await db.doc("contacts/u_early").get()).data().sent), "送れなかった人には記録を付けない（次の日にもう一度送る）");
  step("1人に送れなくても、ほかの人には送る。送れなかった人は次の日にもう一度");
  console.log("OK reminder");
})().catch((e) => { console.error(e); process.exit(1); });
