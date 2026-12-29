// 振り返りのお知らせメールの決まり（public/reminder_rule.js）の確かめ。だれに・いつ知らせるか、メールの文、Outlook を開くリンク
// 動かし方（tests で）：node reminder_check.js（エミュレーターは要らない）
const assert = require("node:assert/strict"), path = require("path");
const R = require(path.join(__dirname, "..", "public", "reminder_rule.js"));
const DAY = 86400e3;
const step = (m) => console.log("•", m);

const cfg = R.protocolOf(null), now = Date.UTC(2026, 11, 20, 13);   // 22時（日本時間）
const dec = (d) => ({ group: "B", decidedAt: now - d * DAY - 3600e3 });
assert.equal(R.dueCheck(dec(4), [], cfg, now), 1, "群を決めて4日たつと1回目");
assert.equal(R.dueCheck(dec(3), [], cfg, now), null, "3日目はまだ");
assert.equal(R.dueCheck({ ...dec(4), group: "A" }, [], cfg, now), null, "群Aには知らせない");
assert.equal(R.dueCheck({ ...dec(4), group: undefined }, [], cfg, now), null, "群が決まっていない人には知らせない");
assert.equal(R.dueCheck({ ...dec(10), withdrawn: true }, [], cfg, now), null, "やめた人には知らせない");
assert.equal(R.dueCheck({ ...dec(10), final: { day: 28 } }, [], cfg, now), null, "最後の調査に答えた人には知らせない");
assert.equal(R.dueCheck(dec(9), [{ at: now - 5 * DAY }], cfg, now), 2, "前回から4日以上で2回目");
assert.equal(R.dueCheck(dec(9), [{ at: now - 2 * DAY }], cfg, now), null, "前回から4日たつまで知らせない");
assert.equal(R.dueCheck(dec(36), [1, 2, 3].map((i) => ({ at: now - (30 - i * 4) * DAY })), cfg, now), null, "35日目を過ぎて最後の調査が開いたら知らせない");
assert.equal(R.dueCheck(dec(30), [{ at: now - 5 * DAY }], cfg, now), 2, "28日目を過ぎても、最後の調査が開くまでは知らせる");
assert.equal(R.dueCheck(dec(30), [1, 2, 3, 4, 5, 6].map((i) => ({ at: now - i * DAY })), cfg, now), null, "6回終えたら知らせない");
assert.equal(R.dueCheck({ group: "C", decidedAt: { toMillis: () => now - 5 * DAY } }, [], cfg, now), 1, "Firestore の時刻（toMillis）も読める");
assert.deepEqual(R.protocolOf({ gapDays: 5, nChecks: "x", finalDay: 999 }), { ...R.DEF, gapDays: 5 }, "範囲外・型違いの条件は初期値");
assert.equal(R.dueCheck(dec(4), [], R.protocolOf({ gapDays: 5 }), now), null, "間隔を5日にすれば5日目から");
// 2026-12-29（日本時間）以降に群が決まった人は、最後の調査を14日目に開く。それより前の人は28日のまま
{
  const R0 = require(path.join(__dirname, "..", "public", "reminder_rule.js"));
  const at = (iso) => ({ group: "B", decidedAt: Date.parse(iso) });
  assert.equal(R0.isShort(at("2026-12-28T23:59:00+09:00")), false, "12/28 までに始めた人は28日のまま");
  assert.equal(R0.isShort(at("2026-12-29T00:00:00+09:00")), true, "12/29 から始めた人は14日");
  assert.equal(R0.isShort({ group: "B", decidedAt: Date.parse("2026-12-10T00:00:00+09:00"), joinRoute: "ob" }), true, "OB はいつ始めても14日");
  assert.equal(R0.forP(at("2027-01-05T10:00:00+09:00"), R0.DEF).finalDay, 14);
  assert.equal(R0.forP(at("2026-12-20T10:00:00+09:00"), R0.DEF).finalDay, 28);
}
// 研究室の OB（joinRoute "ob"、2026-12-24）：最後の調査が14日目に開くので、そこからは知らせない
const ob = (d) => ({ ...dec(d), joinRoute: "ob" });
assert.equal(R.dueCheck(ob(13), [1, 2].map((i) => ({ at: now - (13 - i * 4) * DAY - 5 * DAY })), cfg, now), 3, "OB も13日目までは振り返りを知らせる");
assert.equal(R.dueCheck(ob(14), [1, 2].map((i) => ({ at: now - 6 * DAY })), cfg, now), null, "OB は14日目に最後の調査が開くので知らせない");
assert.equal(R.dueCheck(dec(14), [{ at: now - 6 * DAY }], cfg, now), 2, "OB でない人は14日目でも知らせる");
step("いつ知らせるか：群B・C で振り返りができる日だけ。群A・未決定・やめた人・最後の調査の人には知らせない（アプリの canCheck と同じ）");

const people = [
  { uid: "a", pid: "A", p: dec(5), cks: [], contact: { email: "a@example.com", notify: true } },
  { uid: "b", pid: "B", p: dec(5), cks: [], contact: { email: "b@example.com", notify: false } },              // 止めた
  { uid: "c", pid: "C", p: dec(5), cks: [], contact: { email: "c@example.com" } },                             // 選んでいない
  { uid: "d", pid: "D", p: dec(5), cks: [], contact: { notify: true } },                                       // アドレスの記録なし
  { uid: "e", pid: "E", p: dec(5), cks: [], contact: { email: "e@example.com", notify: true, sent: { c1: 1 } } }, // 1回目は送った
  { uid: "f", pid: "F", p: dec(9), cks: [{ at: now - 5 * DAY }], contact: { email: "f@example.com", notify: true, sent: { c1: 1 } } }, // 2回目はまだ
  { uid: "g", pid: "G", p: dec(2), cks: [], contact: { email: "g@example.com", notify: true } },               // まだ日がたっていない
  { uid: "h", pid: "H", p: dec(5), cks: [] },                                                                   // contacts なし
];
assert.deepEqual(R.dueList(people, cfg, now).map((x) => [x.pid, x.k]), [["A", 1], ["F", 2]], "希望していて、アドレスがあり、まだ送っていない回だけ");
step("今日お知らせする人：希望していて（notify）、アドレスの記録があり、その回をまだ送っていない人だけ");

const m = R.mailText("https://example.test");
assert.match(m.subject, /振り返りができる日/); assert.match(m.text, /https:\/\/example\.test/); assert.match(m.text, /BCC/);
assert.ok(!/週/.test(m.subject + m.text), "「週」を使わない"); assert.ok(!/点|群/.test(m.text), "点数や群を書かない");
const link = R.mailtoLink("m1m02530106@oit.ac.jp", ["a@example.com", "f+x@example.com"], "https://example.test");
assert.ok(link.startsWith("mailto:m1m02530106%40oit.ac.jp?bcc=a%40example.com,f%2Bx%40example.com&subject="), "宛先は自分、参加者は BCC（記号も崩れない）");
assert.equal(decodeURIComponent(link.split("&body=")[1]), m.text, "本文がそのまま入る");
step("メールの文に点数・群を書かない。Outlook を開くリンクは、宛先が自分・参加者は全員 BCC");
console.log("OK reminder");
