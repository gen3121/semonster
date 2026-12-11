// 振り返りのお知らせメール（2026-12-11）。希望した人（contacts/{uid} の notify が true）にだけ、
// 振り返りができる日になったら、ログインのメールアドレスへ1通送る。同じ回のお知らせは二度送らない（contacts/{uid}.sent）。
// ・送るアドレスは、送るときに Authentication から読む（contacts の email は記録用。ログインのアドレスと同じ）
// ・本文に点数・群・回答は書かない
// ・群A（振り返りなし）、群が決まっていない人、やめた人、最後の調査に答えた人、最後の調査が開いた人には送らない
// 「振り返りができる日」の決め方は、アプリ（index.html の canCheck）と同じ
const { FieldValue } = require("firebase-admin/firestore");

const DAY = 86400e3;
const DEF = { gapDays: 4, nChecks: 6, finalDay: 28, finalMaxDay: 35 };
const RANGE = { gapDays: [1, 14], nChecks: [1, 6], finalDay: [7, 60], finalMaxDay: [7, 90] };   // public/settings.js と同じ
const ms = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : typeof t === "number" ? t : t instanceof Date ? +t : null);

// 実験の条件（study/protocol）。範囲外・型の違う値は初期値を使う（settings.js と同じ考え）
function protocolOf(d) {
  const out = { ...DEF };
  for (const k of Object.keys(DEF)) {
    const v = d && d[k];
    if (typeof v === "number" && v >= RANGE[k][0] && v <= RANGE[k][1]) out[k] = v;
  }
  return out;
}

// 今、何回目の振り返りができるか。できなければ null
function dueCheck(p, checkins, cfg, now) {
  if (!p || p.withdrawn || p.final || !["B", "C"].includes(p.group)) return null;
  const dec = ms(p.decidedAt);
  if (dec == null) return null;
  const n = checkins.length;
  if (n >= cfg.nChecks) return null;
  const day = Math.floor((now - dec) / DAY);
  const finalOpen = day >= cfg.finalDay && (n >= cfg.nChecks || day >= cfg.finalMaxDay);
  if (finalOpen) return null;
  const last = n ? Math.max(...checkins.map((c) => ms(c.at) || 0)) : dec;
  if (Math.floor((now - last) / DAY) < cfg.gapDays) return null;
  return n + 1;
}

function mailText(k, appUrl) {
  return {
    subject: "【OshiFit】振り返りができる日になりました",
    text: [
      "OshiFit（推し活の研究）にご参加いただき、ありがとうございます。",
      "",
      `${k}回目の振り返りができるようになりました（約1分）。`,
      "答えられるときで大丈夫です。",
      "",
      appUrl,
      "",
      "このメールは、マイページで「振り返りの日をメールで知らせる」を選んだ方にだけ送っています。",
      "止めるときは、マイページでチェックを外してください。",
      "",
      "OshiFit（推し活の研究）",
      "大阪工業大学大学院 情報科学研究科",
    ].join("\n"),
  };
}

// 送る人を探して送る。send({to, subject, text}) は送る関数（本番は SMTP、テストでは偽物）
async function runReminders({ db, auth, send, now = Date.now(), appUrl = "https://oshifit-34941.web.app" }) {
  const proto = await db.doc("study/protocol").get();
  const cfg = protocolOf(proto.exists ? proto.data() : null);
  const list = await db.collection("contacts").where("notify", "==", true).get();
  const out = { checked: 0, sent: 0, skipped: 0, errors: 0 };
  for (const c of list.docs) {
    out.checked++;
    try {
      const uid = c.id, pRef = db.doc(`participants/${uid}`);
      const p = await pRef.get();
      if (!p.exists) { out.skipped++; continue; }
      const cks = (await pRef.collection("checkins").get()).docs.map((d) => d.data());
      const k = dueCheck(p.data(), cks, cfg, now);
      const key = "c" + k;
      if (!k || (c.data().sent && c.data().sent[key])) { out.skipped++; continue; }
      const user = await auth.getUser(uid).catch(() => null);
      if (!user || !user.email) { out.skipped++; continue; }
      await send({ to: user.email, ...mailText(k, appUrl) });
      await c.ref.set({ sent: { [key]: FieldValue.serverTimestamp() }, sentCount: FieldValue.increment(1) }, { merge: true });
      out.sent++;
    } catch (e) {
      out.errors++;
      console.error("お知らせメール", c.id, e && e.message);   // 失敗しても、ほかの人には続けて送る（次の日にもう一度試す）
    }
  }
  return out;
}

module.exports = { dueCheck, protocolOf, mailText, runReminders, DEF };
