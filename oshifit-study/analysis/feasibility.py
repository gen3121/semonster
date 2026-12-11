"""参加者の流れの図と、実現可能性の指標（解析計画 第5節・第11節。2026-12-10）。手順0のあとに必ず実行する。

出力：
  s0_flow.png / s0_flow.svg   参加者の流れ（1枚の図。BIZ UDPゴシック）
  s0_flow.csv                 図の各段階の人数
  s0_feasibility.csv          実現可能性の指標（区分・指標・群・値・分子・分母・注。縦長の表）
  s0_recruit_weekly.csv       週ごとの新しい参加の数（開始時の質問紙を終えた日。日本時間、月曜はじまり）

「期間中」：数えた日（as of）の時点で、群を決めてから finalMaxDay（35日）たっておらず、最後の調査にまだ答えていない人。
途中でやめた人と分けて数える（続けている人を、やめた人に数えない）。
"""
from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone

import numpy as np
import pandas as pd

from .common import Ctx, md_table, setup_font

JST = timezone(timedelta(hours=9))
FINAL_MAX_DAY = 35      # 振り返りを終えていなくても最後の調査が開く日（settings.js の finalMaxDay）
DAILY_DAYS = 28         # 毎日のアンケートの期間（finalDay）
AGREE_TOP = 4           # 5件法の「ややそう思う」以上
USE_ITEMS = {"J1": "推し活のどの仕方がストレスにつながっているかに気づいた", "J2": "推し活の仕方を見直そうと思った",
             "K1": "OshiFit は推し活を見直すのに役立った", "K2": "OshiFit は使いやすかった",
             "K3": "示された提案は自分に合っていた", "K4": "未来の見込みを見て不安になった（高いほど不安）",
             "K5": "これからも OshiFit を使いたい"}


def _read(path):
    return pd.read_csv(path, encoding="utf-8-sig", dtype=str, keep_default_na=False, na_values=[""]) if path.exists() else pd.DataFrame()


def _ts(s: pd.Series) -> pd.Series:
    t = pd.to_datetime(s, errors="coerce", utc=True, format="mixed")
    return t


def export_info(d) -> dict:
    """開発者ページの ZIP に入っている README_export.txt から、書き出した日時と登録した人数を読む。"""
    info = {}
    p = d / "README_export.txt"
    if not p.exists():
        return info
    txt = p.read_text(encoding="utf-8-sig", errors="replace")
    m = re.search(r"書き出した日時：(\S+?)（", txt)
    if m:
        info["exported_at"] = pd.Timestamp(m.group(1)).tz_convert("UTC") if pd.Timestamp(m.group(1)).tzinfo else pd.Timestamp(m.group(1), tz="UTC")
    m = re.search(r"参加者：(\d+)人", txt)
    if m:
        info["registered"] = int(m.group(1))
    return info


def _q(x: pd.Series) -> str:
    x = pd.to_numeric(x, errors="coerce").dropna()
    if not len(x):
        return "–"
    return f"{x.median():.1f}（{x.quantile(.25):.1f}〜{x.quantile(.75):.1f}）"


def run(ctx: Ctx):
    wide = ctx.store.get("wide")
    if wide is None or not len(wide):
        return
    d = ctx.data_dir
    base = _read(d / "baseline.csv").drop_duplicates("pid")
    daily = _read(d / "daily.csv")
    weekly = ctx.store.get("weekly", pd.DataFrame())
    info = export_info(d)

    # 数えた日（as of）：指定 → 書き出した日時 → データの中の最後の時刻
    asof = ctx.store.get("asof")
    if asof is None:
        asof = info.get("exported_at")
    if asof is None:
        cand = [_ts(base.get("created_at", pd.Series(dtype=str))).max()]
        for df in (daily, weekly):
            if len(df) and "at" in df.columns:
                cand.append(_ts(df["at"]).max())
        cand = [c for c in cand if pd.notna(c)]
        asof = max(cand) if cand else pd.Timestamp.now(tz="UTC")
    asof = pd.Timestamp(asof)
    asof = asof.tz_localize("UTC") if asof.tzinfo is None else asof

    W = wide.copy()
    W["created"] = W["pid"].map(dict(zip(base["pid"], _ts(base["created_at"])))) if "created_at" in base.columns else pd.NaT
    W["decided"] = W["pid"].map(dict(zip(base["pid"], _ts(base["decided_at"])))) if "decided_at" in base.columns else pd.NaT
    W["days_since"] = (asof - pd.to_datetime(W["decided"], utc=True)).dt.total_seconds() / 86400
    W["has_group"] = W["group"].isin(["A", "B", "C"])
    W["has_final"] = W["wb_post"].notna() if "wb_post" in W.columns else False
    W["in_period"] = W["has_group"] & ~W["has_final"] & (W["days_since"] < FINAL_MAX_DAY)
    W["dropped"] = W["has_group"] & ~W["has_final"] & ~W["in_period"]

    # 最後に記録した日（開始からの日数）：毎日のアンケート・振り返り・最後の調査のうち、いちばん遅いもの
    last = pd.Series(np.nan, index=W["pid"])
    for df in (daily, weekly):
        if len(df) and "day" in df.columns:
            m = df.assign(day=pd.to_numeric(df["day"], errors="coerce")).groupby("pid")["day"].max()
            last = pd.concat([last, m], axis=1).max(axis=1).reindex(W["pid"])
    if "final_day" in W.columns:
        last = pd.concat([last, pd.Series(pd.to_numeric(W["final_day"], errors="coerce").values, index=W["pid"])], axis=1).max(axis=1)
    W["last_day"] = last.reindex(W["pid"]).values
    # 毎日のアンケートに答えた日の割合：答えた日数 ÷ その人が経験した日数（最大28日）
    span = np.clip(np.floor(W["days_since"].fillna(0)), 1, DAILY_DAYS)
    W["daily_rate"] = np.where(W["has_group"], W["n_daily"] / span, np.nan)

    # ---------- 本分析の標本への流れ（外す理由は、プレ実験 → メモで除外 → 注意確認の誤答 の順に1つだけ数える）
    pilot = W["pilot"].fillna(0) == 1
    excl = ~pilot & (W["exclude"] == 1)
    att = ~pilot & ~excl & (W["att_ok"] == 0)
    M = W[~pilot & ~excl & ~att]
    flow = []
    def add(stage, n, note=""):
        flow.append({"段階": stage, "人数": n, "注": note})
    if ctx.store.get("line_friends") is not None:
        add("LINE の友だち追加", int(ctx.store["line_friends"]), "LINE 公式アカウントの管理画面の値（分析の実行時に指定）")
    reg = info.get("registered")
    if reg is not None:
        add("登録して同意", reg, "開発者ページの書き出しの記録（README_export.txt）")
        add("開始時の質問紙が未完了", max(reg - len(W), 0))
    if ctx.store.get("withdrawn") is not None:
        add("同意を撤回（記録を消した）", int(ctx.store["withdrawn"]), "撤回の記録の値（分析の実行時に指定）。記録は消してあるので、下の人数には入っていない")
    add("開始時の質問紙を完了", len(W))
    add("外した：プレ実験", int(pilot.sum()))
    add("外した：研究者のメモで除外", int(excl.sum()))
    add("外した：注意確認の誤答", int(att.sum()))
    add("本分析の対象", len(M))
    add("群が未決定", int((~M["has_group"]).sum()))
    for g in "ABC":
        G = M[M["group"] == g]
        add(f"群{g}", len(G))
        add(f"群{g}：期間中", int(G["in_period"].sum()), f"群を決めてから{FINAL_MAX_DAY}日たっておらず、最後の調査はまだ")
        add(f"群{g}：途中でやめた", int(G["dropped"].sum()), f"{FINAL_MAX_DAY}日たっても最後の調査に答えていない")
        add(f"群{g}：最後の調査まで", int(G["has_final"].sum()))
        add(f"群{g}：うち毎日の記録14日以上", int((G["has_final"] & (G["n_daily"] >= 14)).sum()))
    fl = pd.DataFrame(flow)
    ctx.save_csv("s0_flow.csv", fl)
    nB_primary = int(M.loc[M["group"] == "B", "has_final"].sum())

    # ---------- 実現可能性の指標（縦長の表）
    R = []
    def put(sec, name, grp, val, num=None, den=None, note=""):
        R.append({"区分": sec, "指標": name, "群": grp, "値": val,
                  "分子": num, "分母": den, "割合": (num / den if (num is not None and den) else np.nan), "注": note})
    def pct(n, m):
        return f"{n}/{m}（{n / m * 100:.0f}%）" if m else f"{n}/0"
    groups = [("全体", M[M["has_group"]])] + [(f"群{g}", M[M["group"] == g]) for g in "ABC"]

    # 集まり方
    if ctx.store.get("line_friends") is not None and reg is not None:
        lf = int(ctx.store["line_friends"])
        put("集まり方", "友だち追加 → 登録", "全体", pct(reg, lf), reg, lf)
    if reg is not None:
        put("集まり方", "登録 → 開始時の質問紙を完了", "全体", pct(len(W), reg), len(W), reg)
    put("集まり方", "開始時の質問紙を完了 → 群を決定（本分析）", "全体", pct(int(M["has_group"].sum()), len(M)), int(M["has_group"].sum()), len(M))
    for g in "ABC":
        n = int((M["group"] == g).sum())
        put("集まり方", f"群{g}を選んだ・判定された", "全体", pct(n, int(M["has_group"].sum())), n, int(M["has_group"].sum()))
    if "choice_order" in base.columns:
        co = M["pid"].map(dict(zip(base["pid"], base["choice_order"])))
        for o, lab in [("AB", "プランA のボタンが上"), ("BA", "プランB のボタンが上")]:
            sel = (co == o) & M["group"].isin(["B", "C"])
            nb = int((sel & (M["group"] == "B")).sum())
            put("集まり方", f"{lab}のとき、プランB（群B）を選んだ", "群B・C", pct(nb, int(sel.sum())), nb, int(sel.sum()),
                "並び順で選び方が偏っていないかを見る")

    # 続け方
    for gname, G in groups:
        ended = G[~G["in_period"]]
        put("続け方", "最後の調査まで答えた（期間が終わった人のうち）", gname, pct(int(ended["has_final"].sum()), len(ended)),
            int(ended["has_final"].sum()), len(ended), f"期間中の人（{int(G['in_period'].sum())}人）は分母に入れない")
        put("続け方", "途中でやめた", gname, pct(int(G["dropped"].sum()), len(ended)), int(G["dropped"].sum()), len(ended))
        put("続け方", "期間中", gname, f"{int(G['in_period'].sum())}人")
        put("続け方", "毎日のアンケートに答えた日数　中央値（四分位）", gname, _q(G["n_daily"]))
        put("続け方", "毎日のアンケートに答えた日の割合　中央値（四分位）", gname, _q(G["daily_rate"] * 100) + " %",
            note=f"答えた日数 ÷ 群を決めてからの日数（最大{DAILY_DAYS}日）")
        n14 = int((G["n_daily"] >= 14).sum())
        put("続け方", "毎日のアンケートに14日以上答えた", gname, pct(n14, len(G)), n14, len(G))
        put("続け方", "最後に記録した日（開始から何日目）　中央値（四分位）", gname, _q(G["last_day"]))
        if gname != "群A":
            GB = G[G["group"].isin(["B", "C"])]
            put("続け方", "振り返りの回数　中央値（四分位）", gname, _q(GB["n_reflect"]))
            n6 = int((GB["n_reflect"] >= 6).sum())
            put("続け方", "振り返りを6回すべて終えた", gname, pct(n6, len(GB)), n6, len(GB))

    # 振り返りのお知らせメール（任意。2026-12-11 から）。選んだ人とそうでない人の続け方を並べる（選んだのは本人なので、差を効果とは書かない）
    if "mail_notify" in base.columns:
        mn = pd.to_numeric(M["pid"].map(dict(zip(base["pid"], base["mail_notify"]))), errors="coerce")
        sel = M["group"].isin(["B", "C"])
        on = sel & (mn == 1)
        put("続け方", "振り返りのお知らせメールを受け取る", "群B・C", pct(int(on.sum()), int(sel.sum())), int(on.sum()), int(sel.sum()),
            "マイページで本人が選ぶ（任意。2026-12-11 から）。CSV の mail_notify が 1")
        for lab, S2 in [("受け取る人", M[on]), ("受け取らない人", M[sel & ~on])]:
            put("続け方", f"振り返りの回数　中央値（四分位）：メールを{lab}", "群B・C", _q(S2["n_reflect"]),
                note="本人が選んだので、差をメールの効果とは書かない")
    # 提案の実行・AI
    B = M[M["group"] == "B"]
    if "exec_rate" in B.columns:
        put("提案", "提案の実行率　中央値（四分位）", "群B", _q(pd.to_numeric(B["exec_rate"], errors="coerce") * 100) + " %",
            note="毎日のアンケートの「行った」=1・「一部」=0.5・「行わなかった」=0 の平均")
    if "plans_ai" in base.columns:
        pa = M["pid"].map(dict(zip(base["pid"], base["plans_ai"])))
        sel = M["group"].isin(["B", "C"])
        has_ai = pa.fillna("").astype(str).str.contains("1") & sel
        put("提案", "AI の文で提案を出せた", "群B・C", pct(int(has_ai.sum()), int(sel.sum())), int(has_ai.sum()), int(sel.sum()),
            "AI が使えなかったときは承認済みの固定の文")
        if "ai_model" in base.columns:
            am = M.loc[has_ai, "pid"].map(dict(zip(base["pid"], base["ai_model"]))).value_counts()
            if len(am):
                put("提案", "使ったモデル", "群B・C", "、".join(f"{k} {v}人" for k, v in am.items()))

    # 受け入れ（最後の調査の J・K。群A は聞いていない）
    F = M[M["has_final"] & M["group"].isin(["B", "C"])]
    for k, lab in USE_ITEMS.items():
        if k not in F.columns:
            continue
        for gname, G in [("群B・C", F), ("群B", F[F["group"] == "B"]), ("群C", F[F["group"] == "C"])]:
            x = pd.to_numeric(G[k], errors="coerce").dropna()
            if not len(x):
                continue
            hi = int((x >= AGREE_TOP).sum())
            put("受け入れ", f"{k} {lab}", gname, f"平均 {x.mean():.2f}・ややそう思う以上 {pct(hi, len(x))}", hi, len(x),
                "1＝まったくそう思わない 〜 5＝とてもそう思う")
    fe = pd.DataFrame(R)
    ctx.save_csv("s0_feasibility.csv", fe)

    # 週ごとの新しい参加（開始時の質問紙を終えた人。全員）
    if W["created"].notna().any():
        wk = pd.to_datetime(W["created"], utc=True).dt.tz_convert(JST).dt.tz_localize(None).dt.to_period("W-SUN").dt.start_time.dt.date
        rw = W.assign(週のはじめ=wk).groupby("週のはじめ").agg(人数=("pid", "size"),
                                                          うちプレ実験=("pilot", lambda s: int((s.fillna(0) == 1).sum()))).reset_index()
        ctx.save_csv("s0_recruit_weekly.csv", rw)
    else:
        rw = pd.DataFrame()

    fig_ok = draw_flow(ctx, fl, nB_primary, asof)
    ctx.store.update(flow=fl, feasibility=fe, asof=asof)

    # レポート
    ctx.md("### 参加者の流れと実現可能性の指標（解析計画 第5節）", "",
           f"- 数えた日（as of）：{(asof - pd.Timedelta(seconds=1)).tz_convert(JST):%Y-%m-%d %H:%M}（日本時間）。"
           f"群を決めてから{FINAL_MAX_DAY}日たっておらず最後の調査がまだの人は「期間中」とし、途中でやめた人に数えない。",
           f"- 図：`s0_flow.png`（{'BIZ UDPゴシック' if fig_ok == 'font' else '字体が見つからず別の字体。論文用は research-materials/src/fonts/setup_font.sh のあとで作り直す' if fig_ok else '作れなかった'}）。"
           f"主要の分析（群B の前後）に入るのは {nB_primary} 人。", "")
    piv = fe.pivot_table(index=["区分", "指標"], columns="群", values="値", aggfunc="first", sort=False).reset_index()
    cols = ["区分", "指標"] + [c for c in ["全体", "群A", "群B", "群C", "群B・C"] if c in piv.columns]
    ctx.md(*md_table(piv[cols].fillna(""), max_rows=80), "")
    if len(rw):
        ctx.md("週ごとの新しい参加（開始時の質問紙を終えた人。募集を出した時期と並べて見る）：", "", *md_table(rw), "")


# ---------------------------------------------------------------- 図
def draw_flow(ctx: Ctx, fl: pd.DataFrame, nB_primary: int, asof) -> str | bool:
    """参加者の流れの図。字体が入っていれば 'font'、別の字体なら True、作れなければ False。"""
    try:
        font = setup_font()
        import matplotlib.pyplot as plt
        from matplotlib.patches import FancyBboxPatch
    except Exception:
        return False
    v = dict(zip(fl["段階"], fl["人数"]))
    BLUE, LINE, FG, MUTED, BG = "#0058be", "#9aa3b5", "#141b2b", "#424754", "#f1f3ff"
    fig, ax = plt.subplots(figsize=(11.5, 9.6), dpi=200)
    ax.set_xlim(0, 100); ax.set_ylim(0, 100); ax.axis("off")

    def box(x, y, w, h, title, n, sub="", strong=False):
        ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h, boxstyle="round,pad=0,rounding_size=1.2",
                                    fc=BG if strong else "white", ec=BLUE if strong else LINE, lw=1.6 if strong else 1.0))
        ax.text(x, y + (2.4 if sub else 0.9), title, ha="center", va="center", fontsize=10.5, color=FG, fontweight="bold" if strong else "normal")
        ax.text(x, y - (0.4 if sub else 1.7), f"{n} 人", ha="center", va="center", fontsize=12, color=BLUE if strong else FG, fontweight="bold")
        if sub:
            ax.text(x, y - 3.0, sub, ha="center", va="center", fontsize=8, color=MUTED)

    def side(x, y, lines):
        ax.add_patch(FancyBboxPatch((x, y - 1.8 * len(lines) - 0.6), 30, 3.6 * len(lines) + 1.2, boxstyle="round,pad=0,rounding_size=1",
                                    fc="white", ec=LINE, lw=0.8, ls="--"))
        for i, t in enumerate(lines):
            ax.text(x + 1.5, y + 1.8 * (len(lines) - 1) - 3.6 * i, t, ha="left", va="center", fontsize=9, color=MUTED)

    def arrow(x1, y1, x2, y2):
        ax.annotate("", xy=(x2, y2), xytext=(x1, y1), arrowprops=dict(arrowstyle="-|>", color=MUTED, lw=1.0, shrinkA=0, shrinkB=0))

    CX, y = 38, 95
    stages = []
    if "LINE の友だち追加" in v:
        stages.append(("LINE の友だち追加", v["LINE の友だち追加"], None))
    if "登録して同意" in v:
        stages.append(("登録して同意", v["登録して同意"], [f"開始時の質問紙が未完了　{v.get('開始時の質問紙が未完了', 0)} 人"]))
    stages.append(("開始時の質問紙を完了", v["開始時の質問紙を完了"],
                   ([f"同意を撤回（記録を消した）　{v['同意を撤回（記録を消した）']} 人"] if "同意を撤回（記録を消した）" in v else []) +
                   [f"外した：プレ実験　{v['外した：プレ実験']} 人", f"外した：メモで除外　{v['外した：研究者のメモで除外']} 人",
                    f"外した：注意確認の誤答　{v['外した：注意確認の誤答']} 人"]))
    stages.append(("本分析の対象", v["本分析の対象"], [f"群が未決定　{v['群が未決定']} 人"]))
    step = 12 if len(stages) <= 3 else 10.5
    for i, (t, n, sd) in enumerate(stages):
        yy = y - i * step
        box(CX, yy, 30, 7, t, n, strong=(t == "本分析の対象"))
        if sd:
            ys = yy - (5.2 if t == "本分析の対象" else step / 2)   # 最後の段は、群へ分かれる線より上に置く
            ax.plot([CX, CX + 20], [ys, ys], color=MUTED, lw=0.8)
            side(CX + 20, ys, sd)
        if i:
            arrow(CX, yy + step - 3.5, CX, yy + 3.5)
    ytop = y - (len(stages) - 1) * step
    # 群の段
    yg = ytop - 19
    xs = {"A": 16, "B": 50, "C": 84}
    names = {"A": "群A（今のままで順調）", "B": "群B（プランB を選んだ）", "C": "群C（プランA を選んだ）"}
    YB = ytop - 11   # 群へ分かれる線
    ax.plot([xs["A"], xs["C"]], [YB, YB], color=MUTED, lw=1.0)
    ax.plot([CX, CX], [ytop - 3.5, YB], color=MUTED, lw=1.0)
    for g, x in xs.items():
        arrow(x, YB, x, yg + 3.5)
        box(x, yg, 30, 7, names[g], v[f"群{g}"], strong=(g == "B"))
        y2 = yg - 12
        arrow(x, yg - 3.5, x, y2 + 6)
        ax.add_patch(FancyBboxPatch((x - 15, y2 - 6), 30, 12, boxstyle="round,pad=0,rounding_size=1", fc="white", ec=LINE, lw=0.8))
        for k, (lab, key) in enumerate([("期間中", "期間中"), ("途中でやめた", "途中でやめた"), ("最後の調査まで", "最後の調査まで")]):
            ax.text(x - 13, y2 + 3.6 - 3.6 * k, lab, ha="left", va="center", fontsize=9, color=MUTED)
            ax.text(x + 13, y2 + 3.6 - 3.6 * k, f"{v[f'群{g}：{key}']} 人", ha="right", va="center", fontsize=9.5,
                    color=FG, fontweight="bold" if key == "最後の調査まで" else "normal")
        y3 = y2 - 13
        arrow(x, y2 - 6, x, y3 + 4.5)
        lab3 = "主要の分析（前後の変化）" if g == "B" else "副次の分析（前後の変化）"
        box(x, y3, 30, 9, lab3, v[f"群{g}：最後の調査まで"], sub=f"うち毎日の記録14日以上　{v[f'群{g}：うち毎日の記録14日以上']} 人",
            strong=(g == "B"))
    yb = y3 - 4.5 - 4
    ax.text(1, yb, f"数えた日（as of）：{(pd.Timestamp(asof) - pd.Timedelta(seconds=1)).tz_convert(JST):%Y-%m-%d}　"
                   f"「期間中」＝群を決めてから{FINAL_MAX_DAY}日たっておらず、最後の調査がまだの人（途中でやめた人に数えない）",
            ha="left", va="center", fontsize=8, color=MUTED)
    ax.set_ylim(yb - 3, 100)
    fig.set_size_inches(11.5, 11.5 * (100 - yb + 3) / 100 * 0.83)
    fig.tight_layout()
    fig.savefig(ctx.out_dir / "s0_flow.png", facecolor="white", bbox_inches="tight", pad_inches=0.15)
    fig.savefig(ctx.out_dir / "s0_flow.svg", facecolor="white", bbox_inches="tight", pad_inches=0.15)
    plt.close(fig)
    return "font" if font else True
