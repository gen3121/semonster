// 振り返りのお知らせメール（2026-12-11、12-14 に作り替え）。だれに・いつ知らせるかの決まりと、メールの文。
// 送るのは研究者（今井）が Outlook から、大学のアドレスで BCC で送る（大学では SMTP 認証が使えないため、サーバーからは送らない）。
// 開発者ページ（admin.html）が「今日お知らせする人」をこの決まりで出し、送ったら contacts/{uid}.sent に印を付ける。
// ・知らせるのは、マイページで希望した人（contacts の notify が true）で、メールアドレスの記録がある人だけ
// ・群A（振り返りなし）、群が決まっていない人、やめた人、最後の調査に答えた人、最後の調査が開いた人には知らせない
// ・同じ回のお知らせは二度送らない（印の付いた回は出さない）
// ・本文に点数・群・回答は書かない
// 「振り返りができる日」の決め方は、アプリ（index.html の canCheck）と同じ
(function (root) {
  "use strict";
  const DAY = 86400e3;
  const DEF = { gapDays: 4, nChecks: 6, finalDay: 28, finalMaxDay: 35 };
  // 研究室の OB（joinRoute "ob"、2026-12-24）は最後の調査を14日目に開く（index.html の fDay と同じ）
  const OB_FINAL_DAY = 14;
  // 2026-12-29（日本時間）以降に群が決まった人も、最後の調査を14日目に開く（今井・大井先生と決定。人数を増やすため）。それより前に始めた人は28日のまま
  const SHORT_FROM = Date.parse("2026-12-29T00:00:00+09:00");
  const ms = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : typeof t === "number" ? t : t instanceof Date ? +t : null);
  const isShort = (p, now) => !!p && (p.joinRoute === "ob" || (ms(p.decidedAt) ?? (now ?? Date.now())) >= SHORT_FROM);
  const forP = (p, cfg) => (isShort(p) ? { ...cfg, finalDay: OB_FINAL_DAY, finalMaxDay: OB_FINAL_DAY } : cfg);
  const RANGE = { gapDays: [1, 14], nChecks: [1, 6], finalDay: [7, 60], finalMaxDay: [7, 90] };   // settings.js と同じ

  // 実験の条件。範囲外・型の違う値は初期値を使う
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
    cfg = forP(p, cfg);
    if (day >= cfg.finalDay && (n >= cfg.nChecks || day >= cfg.finalMaxDay)) return null;   // 最後の調査が開いた
    const last = n ? Math.max(...checkins.map((c) => ms(c.at) || 0)) : dec;
    if (Math.floor((now - last) / DAY) < cfg.gapDays) return null;
    return n + 1;
  }

  // 今日お知らせする人。people：[{uid, pid, p（参加者の記録）, cks（振り返り）, contact（contacts の記録）}]
  function dueList(people, cfg, now) {
    const out = [];
    for (const x of people) {
      const c = x.contact;
      if (!c || c.notify !== true || !c.email) continue;
      const k = dueCheck(x.p, x.cks || [], cfg, now);
      if (!k || (c.sent && c.sent["c" + k])) continue;
      out.push({ uid: x.uid, pid: x.pid, email: c.email, k });
    }
    return out;
  }

  // メールの文（全員に同じ文を BCC で送るので、何回目かは書かない）
  function mailText(appUrl) {
    return {
      subject: "【OshiFit】振り返りができる日になりました",
      text: [
        "OshiFit（推し活の研究）にご参加いただき、ありがとうございます。",
        "",
        "次の振り返りができるようになりました（約1分）。",
        "答えられるときで大丈夫です。",
        "",
        appUrl,
        "",
        "このメールは、マイページで「振り返りの日をメールで知らせる」を選んだ方にだけ、BCC でお送りしています。",
        "止めるときは、マイページでチェックを外してください。",
        "",
        "OshiFit（推し活の研究）",
        "大阪工業大学大学院 情報科学研究科",
      ].join("\n"),
    };
  }

  // Outlook などのメールソフトを開くリンク（宛先は自分、参加者は全員 BCC。参加者どうしにアドレスが見えない）
  function mailtoLink(self, bcc, appUrl) {
    const m = mailText(appUrl);
    return `mailto:${encodeURIComponent(self)}?bcc=${bcc.map(encodeURIComponent).join(",")}&subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.text)}`;
  }

  const api = { DEF, OB_FINAL_DAY, SHORT_FROM, isShort, forP, protocolOf, dueCheck, dueList, mailText, mailtoLink };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OSHIFIT_REMINDER = api;
})(typeof window !== "undefined" ? window : globalThis);
