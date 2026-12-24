// OshiFit 英語表示（体験版＝OSHIFIT_MODE "demo" のときだけ）。2026-12-24 追加。
// 海外の学会（AHs 2027）のデモで使う。研究版（"study"）では何もしない。
//
// しくみ：アプリの処理（採点・提案の選び方・保存）は日本語のまま動かし、画面に出た文字だけを英語に置き換える。
//   回答の値や判定に使う文字列は変えないので、研究版と同じ計算になる。
//   訳は i18n_en_dict.js（window.OSHIFIT_EN）。体験版で英語のときだけ読み込む。
// 切り替え：URL に ?lang=en（英語）/ ?lang=ja（日本語）。選んだ言語は端末に覚える。画面の右上のボタンでも切り替えられる。
// 訳がない文は日本語のまま出し、window.OF_I18N_MISSING に集める（tests/demo_en_check.js で 0 件か確かめる）。
(function () {
  "use strict";
  if (window.OSHIFIT_MODE !== "demo") return;
  let lang = null;
  try { lang = new URLSearchParams(location.search).get("lang"); } catch (e) { /* 古いブラウザ */ }
  try {
    if (lang === "en" || lang === "ja") localStorage.setItem("oshifit_lang", lang);
    else lang = localStorage.getItem("oshifit_lang");
  } catch (e) { /* 保存できない端末でも URL の指定だけで動く */ }
  window.OF_LANG = lang === "en" ? "en" : "ja";

  // 言語を切り替えるボタン：編集者モードの道具の列に足す（画面の中身に重ならないように）。編集者モードを閉じたときは URL の ?lang= で切り替える
  function toggleButton() {
    const tools = document.querySelector(".editbar .tools");
    if (!tools || tools.querySelector("#of-lang")) return;
    const b = document.createElement("button");
    b.id = "of-lang"; b.type = "button"; b.setAttribute("data-noi18n", "");
    b.textContent = window.OF_LANG === "en" ? "日本語" : "English";
    b.setAttribute("aria-label", window.OF_LANG === "en" ? "日本語で表示する" : "Show in English");
    b.onclick = () => {
      const next = window.OF_LANG === "en" ? "ja" : "en";
      try { localStorage.setItem("oshifit_lang", next); } catch (e) { /* なくてもよい */ }
      const u = new URL(location.href); u.searchParams.set("lang", next); location.href = u.toString();
    };
    tools.appendChild(b);
  }
  function watchBar() { toggleButton(); new MutationObserver(toggleButton).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchBar); else watchBar();

  if (window.OF_LANG !== "en") return;
  document.write('<script src="i18n_en_dict.js"><\/script>');   // 解析中に同期で読み込む（英語のときだけ）

  // かな・漢字があるときだけ訳す（全角の空白や記号だけの文字は触らない。画面の飾りで全角空白を並べているところがあるため）
  const JP = /[\u3040-\u30ff\u3400-\u9fff]/;
  const NUM = /\d[\d,]*(?:\.\d+)?/g;
  const missing = (window.OF_I18N_MISSING = new Set());
  const fallback = (window.OF_I18N_FALLBACK = new Set());   // 部品の組み合わせで訳した文（確認用）
  let D = null, PH = null, TPH = [];
  function dict() {
    if (D) return D;
    if (!window.OSHIFIT_EN) return {};   // 訳の読み込み前は何もしない（読み込んだあとで覚える）
    const src = window.OSHIFIT_EN;
    D = src.exact;
    PH = Object.keys(src.phrases).sort((a, b) => b.length - a.length).map((k) => [k, src.phrases[k]]);
    // 数字の入った文（提案の題名など）も、組み合わせの文の中で見つけられるようにする
    const esc = (x) => x.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
    TPH = Object.keys(src.exact).filter((k) => k.includes("{n}") && k.replace(/\{n\}/g, "").length >= 6)
      .sort((a, b) => b.length - a.length)
      .map((k) => [new RegExp(k.split("{n}").map(esc).join("(\\d[\\d,]*(?:\\.\\d+)?)"), "g"), src.exact[k]]);
    return D;
  }
  // 数字を {n} にした形で引く。英語の側は {n} を順に、{1}{2}… は番号の数字に置き換える
  function fill(en, nums) {
    let i = 0;
    return en.replace(/\{(n|\d+)\}/g, (m, k) => (k === "n" ? nums[i++] : nums[+k - 1]) ?? "");
  }
  const PUNCT = [[/「|」|『|』/g, "\""], [/（/g, " ("], [/）/g, ")"], [/：/g, ": "], [/、/g, ", "], [/。/g, ". "], [/・/g, ", "], [/／/g, " / "], [/〜/g, "–"], [/　/g, " "], [/＋/g, "+"], [/！/g, "!"], [/？/g, "?"], [/％/g, "%"], [/＝/g, " = "], [/×/g, "×"]];
  function tr(s) {
    if (!s || !JP.test(s)) return s;
    const d = dict();
    if (!D) return s;
    const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], t = s.trim();
    if (d[t] != null) return lead + d[t] + tail;
    const nums = t.match(NUM) || [];
    const k = t.replace(NUM, "{n}");
    if (nums.length && d[k] != null) return lead + fill(d[k], nums) + tail;
    if (t[0] === "・" && t.length > 1) { const x = tr(t.slice(1)); if (!JP.test(x)) return lead + "• " + x + tail; }   // 箇条書きの「・」
    // 組み合わせの文（理由の列挙など）：語句を長い順に置き換え、日本語が残らなければ採る
    let r = t;
    for (const [re, en] of TPH) r = r.replace(re, (...m) => fill(en, m.slice(1, -2)));
    for (const [a, b] of PH) if (r.includes(a)) r = r.split(a).join(b);
    if (JP.test(r)) for (const [re, b] of PUNCT) r = r.replace(re, b);
    r = r.replace(/\s{2,}/g, " ").replace(/\s+([,.)])/g, "$1").trim();
    if (!JP.test(r)) { fallback.add(t); return lead + r + tail; }
    missing.add(k);
    return s;
  }
  window.OF_TR = tr;
  const ATTR = ["placeholder", "aria-label", "title", "alt", "value"];
  function doNode(n) {
    if (n.nodeType === 3) {
      const p = n.parentNode;
      if (p && (p.nodeName === "SCRIPT" || p.nodeName === "STYLE")) return;
      const v = n.nodeValue, w = tr(v);
      if (w !== v) n.nodeValue = w;
      return;
    }
    if (n.nodeType !== 1 || n.hasAttribute("data-noi18n")) return;
    for (const a of ATTR) {
      if (a === "value" && !(n.nodeName === "BUTTON" || (n.nodeName === "INPUT" && /^(button|submit)$/i.test(n.type)))) continue;
      const v = n.getAttribute(a);
      if (v && JP.test(v)) { const w = tr(v); if (w !== v) n.setAttribute(a, w); }
    }
    for (let c = n.firstChild; c; c = c.nextSibling) doNode(c);
  }
  function start() {
    document.documentElement.lang = "en";
    document.title = tr(document.title);
    doNode(document.body);
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === "characterData") doNode(m.target);
        else if (m.type === "attributes") doNode(m.target);
        else m.addedNodes.forEach(doNode);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  // 訳（i18n_en_dict.js）を読み込んでから始める
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  // 確認の窓も英語にする（「最初から」など）
  const c = window.confirm.bind(window), a = window.alert.bind(window), p = window.prompt.bind(window);
  window.confirm = (m) => c(tr(String(m)));
  window.alert = (m) => a(tr(String(m)));
  window.prompt = (m, v) => p(tr(String(m)), v);
})();
