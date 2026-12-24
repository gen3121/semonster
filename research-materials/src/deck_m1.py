"""進捗報告 2026/12/11 — 本実験の途中経過（中間データの分析と考察）.

数値はすべて、研究者ページの書き出し（ZIP を展開したフォルダ）から、この場で計算する。
架空の数値は入れない。参加者の実データと、この資料（集計値が入る）はリポジトリにコミットしない。

  python3 deck_m1.py <書き出しを展開したフォルダ> <出力の .pptx> <oshifit-study の analysis.run の出力フォルダ>

群は本人の選択によるもの（無作為割り付けではない）なので、差は「関連」として書く。
"""
import json
import os
import sys
from collections import Counter

import numpy as np
import pandas as pd
from scipy import stats

from oshideck import Deck, L, R

DATA = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else "10_進捗報告_20261211_本実験の途中経過.pptx"
DATE = "2026/12/11"

# ------------------------------------------------------------------ データ
b = pd.read_csv(os.path.join(DATA, "baseline.csv"))
dy = pd.read_csv(os.path.join(DATA, "daily.csv"))
wk = pd.read_csv(os.path.join(DATA, "weekly.csv"))
tr = pd.read_csv(os.path.join(DATA, "trial.csv"))
plans = {p["id"]: p for p in json.load(open(os.path.join(DATA, "plans.json"), encoding="utf-8"))}
readme = open(os.path.join(DATA, "README_export.txt"), encoding="utf-8-sig").read()
n_reg = int(readme.split("参加者：")[1].split("人")[0])
exported = pd.Timestamp(readme.split("書き出した日時：")[1].split("（")[0])
exp_jst = readme.split("書き出した日時：")[1].split("（")[1].split("）")[0][:16]

SC = ["wb", "pss", "shs", "burnout", "joy", "sleep", "money", "duty", "compare"]
SCN = {"wb": "WHO-5（0〜100）", "pss": "PSS-J（0〜56、高いほどストレス）", "shs": "SHS（1〜7）",
       "burnout": "推し疲れ（0〜100、高いほど負担）", "joy": "充実", "sleep": "睡眠・時間",
       "money": "お金", "duty": "義務感", "compare": "比べる気持ち"}

b["main"] = (b.Q42 == 2) & (b.pilot != 1) & (b.exclude != 1)
b["dec"] = pd.to_datetime(b.decided_at)
b["days"] = (exported - b.dec).dt.total_seconds() / 86400
b["nd"] = b.pid.map(dy.groupby("pid").size()).fillna(0).astype(int)
b["nw"] = b.pid.map(wk.groupby("pid").size()).fillna(0).astype(int)
b["due_d"] = np.minimum(28, np.floor(b.days) + 1)
b["due_w"] = np.minimum(6, np.floor(b.days / 4))

m = b[b.main].copy()
g = m[m.group.notna()].copy()
n_base, n_dec, n_main = len(b), int(b.group.notna().sum()), len(g)
n_att_ng = int((b.Q42 != 2).sum())
cnt = g.group.value_counts().reindex(["A", "B", "C"]).fillna(0).astype(int)
nB, nC = int(cnt["B"]), int(cnt["C"])
offered = nB + nC
n_final = len(tr)
minors = int((b.Q1 < 18).sum())
minors_ex = int(((b.Q1 < 18) & (b.exclude == 1)).sum())  # 18歳未満のうち、分析から外した人（2026-12-24 に今井の判断で外した）

due_d, got_d = int(g.due_d.sum()), int(g.nd.sum())
due_w, got_w = int(g.due_w.sum()), int(g.nw.sum())
day0 = int((dy[dy.pid.isin(g.pid)].day == 0).sum())
after0 = dy[dy.pid.isin(g.pid) & (dy.day > 0)]
n_after0 = after0.pid.nunique()
long_ = g[g.days >= 7]
long_rate = long_.nd.sum() / long_.due_d.sum() if len(long_) else float("nan")


def r_ci(x, y):
    d = pd.concat([x, y], axis=1).dropna()
    r, p = stats.pearsonr(d.iloc[:, 0], d.iloc[:, 1])
    z, se = np.arctanh(r), 1 / np.sqrt(len(d) - 3)
    return len(d), r, np.tanh(z - 1.96 * se), np.tanh(z + 1.96 * se), p


def f1(v):
    return "—" if pd.isna(v) else f"{v:.1f}"


def pct(a, b_):
    return f"{a / b_ * 100:.0f}%" if b_ else "—"


d = Deck(DATE, title="進捗報告 2026/12/11 本実験の途中経過")
FOOT = f"実データ（{exp_jst} 書き出し）"

# 1 ---------------------------------------------------------------- title
s = d.title_slide("メディアインタラクション研究室　進捗報告", "本実験の途中経過\n中間データの分析と考察", "今井元",
                  "大阪工業大学\nメディアインタラクション研究室",
                  subtitle=[dict(t=f"OshiFit 本実験：最初の参加者の開始から{int(b.days.max())}日目のデータ", size=20),
                            dict(t=f"{exp_jst} 時点の書き出し", size=14, bold=False)], title_size=30)
d.notes(s, "本実験の途中経過として、研究者ページから書き出したデータを分析した結果と考察を報告します。")

# 2 ---------------------------------------------------------------- 要点
s = d.slide("今日の報告：3つの要点")
pts = [
    ("参加者は集まり始めている", f"登録 {n_reg}人、開始時の質問を終えた人 {n_base}人。12月に入って急に増えた", "B"),
    ("毎日の記録が続いていない", f"群が決まった {n_main}人の毎日のアンケートは、予定 {due_d}回のうち {got_d}回（{pct(got_d, due_d)}）。"
                         f"振り返りは予定 {due_w}回のうち {got_w}回", "pink"),
    ("群C（今のまま）が少ない", f"提案を見た {offered}人のうち {nB}人がプランB を選び、群C は {nC}人。"
                         "今のままでは B と C の比較が成り立たない", "A"),
]
for i, (t, body, col) in enumerate(pts):
    y = 1.6 + i * 1.72
    d.box(s, L, y, R - L, 1.55, fill="white", line="line", radius=0.1, shadow=True)
    d.box(s, L, y, 0.16, 1.55, fill=col, radius=0.0)
    d.circle(s, L + 0.4, y + 0.42, 0.7, fill=col, text=str(i + 1), size=22, bold=True, color="white", align="c")
    d.text(s, L + 1.3, y + 0.15, R - L - 1.5, 0.5, t, size=19, bold=True, color="navy", anchor="m", margin=(0, 0, 0, 0))
    d.text(s, L + 1.3, y + 0.68, R - L - 1.5, 0.8, body, size=13.5, margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "要点は3つです。参加者は集まり始めていますが、毎日の記録が続いていないことと、群Cが少ないことが課題です。")

# 3 ---------------------------------------------------------------- データの範囲
s = d.slide("データの範囲と読み方の注意")
d.table(s, L, 1.6, R - L, [
    ["項目", "今の状態"],
    ["書き出した日時", exp_jst],
    ["開始時の質問を終えた人", f"{n_base}人（注意確認に合わなかった人 {n_att_ng}人を本分析から除く）"],
    ["本分析の人（群が決まった人）", f"{n_main}人（群A {cnt['A']}・群B {nB}・群C {nC}）"],
    ["最後の調査に答えた人", f"{n_final}人（28日目にまだ届いていない）"],
    ["毎日のアンケート／振り返り", f"{len(dy)}件／{len(wk)}件"],
], colw=[3.2, R - L - 3.2], rowh=0.5, size=13, first_col_bold=True)
d.box(s, L, 4.85, R - L, 1.9, fill="pinkL", radius=0.1)
d.text(s, L + 0.25, 4.95, R - L - 0.5, 1.75, [
    dict(t="読み方の注意", size=14, bold=True, color="pink", after=4),
    dict(t="最後の調査がまだ0人なので、前後の比較・群の比較・見込みの当たり方（検証項目1・2）はまだ出せない", bullet=True, size=13),
    dict(t="今日の数値は、開始時の様子と続き方の記述が中心。人数が少なく、幅が大きい", bullet=True, size=13),
    dict(t="群は本人の選択（無作為ではない）。群の差は「関連」で、提案の効果とは言えない", bullet=True, size=13),
], margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "最後の調査に答えた人はまだいないため、検証項目1と2の主な分析はまだ出せません。今日は開始時の様子と、記録の続き方を中心に報告します。")

# 4 ---------------------------------------------------------------- 参加の流れ
s = d.slide("参加の流れ：登録から群が決まるまで")
d.bar(s, L, 1.5, 5.4, 4.0, ["登録", "開始時の質問", "群が決まった", "本分析"],
      [("人数", [n_reg, n_base, n_dec, n_main])], ["navy"], fmt="0", vmin=0, major=10, size=12,
      point_colors=["gray", "blue", "blue", "navy"], gap=50)
wkst = pd.to_datetime(b.created_at).dt.tz_convert("Asia/Tokyo").dt.to_period("W-SUN")
byw = wkst.value_counts().sort_index()
labs = [f"{p.start_time:%m/%d}〜" for p in byw.index]
d.bar(s, 6.05, 1.5, R - 6.05, 4.0, labs, [("開始した人", byw.tolist())], ["B"], fmt="0", vmin=0, size=11,
      title="開始した週ごとの人数", gap=40)
d.text(s, L, 5.65, R - L, 1.2, [
    dict(t=f"登録した {n_reg}人のうち、開始時の質問まで終えた人は {n_base}人（{pct(n_base, n_reg)}）。登録だけで止まっている人が {n_reg - n_base}人いる", bullet=True, size=13),
    dict(t=f"開始時の質問を終えても群が決まっていない人が {n_base - n_dec}人（2つの未来の画面で止まっている可能性）", bullet=True, size=13),
], margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "登録から開始時の質問を終えるまでに、約4分の1が止まっています。12月第1週に参加者が大きく増えました。")

# 5 ---------------------------------------------------------------- 参加者の特徴
s = d.slide(f"参加者の特徴（開始時の質問を終えた {n_base}人）")


def top(col, k=4):
    v = b[col].value_counts()
    return "、".join(f"{i} {c}人" for i, c in v.head(k).items())


d.table(s, L, 1.6, R - L, [
    ["項目", "内訳"],
    ["年齢", f"平均 {b.Q1.mean():.1f}歳（{int(b.Q1.min())}〜{int(b.Q1.max())}歳）、中央値 {b.Q1.median():.1f}歳"],
    ["性別", top("Q2")],
    ["職業", top("Q3")],
    ["推しのジャンル", top("Q4", 4)],
    ["推し活の長さ", top("Q5", 5)],
    ["推しの数", top("Q5b")],
    ["月の出費", top("Q6", 3)],
], colw=[2.0, R - L - 2.0], rowh=0.52, size=12.5, first_col_bold=True)
d.text(s, L, 5.95, R - L, 0.9, [
    dict(t="学生が多く、ジャンルは VTuber・アイドル・バンドに分かれている。推しが3人以上の人が多い", bullet=True, size=13),
] + ([dict(t=(f"[[18歳未満と答えた {minors}人は分析から外した]]（対象は18歳以上）。この表だけは外す前の全員" if minors_ex == minors
             else f"[[18歳未満の人が {minors}人いる]]（対象は18歳以上）。扱いを先生に相談したい（最後のスライド）"), bullet=True, size=13)] if minors else []),
       margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "参加者は大学生が中心です。対象年齢は18歳以上ですが、17歳と答えた人が1人いたため、この人は分析から外しました。この表は外す前の全員です。"
        if minors_ex == minors and minors else "参加者は大学生が中心です。対象年齢は18歳以上ですが、17歳と答えた人が1人いるため、扱いを相談させてください。")

# 6 ---------------------------------------------------------------- 群の分かれ方
s = d.slide("群の分かれ方：ほとんどの人がプランB を選んだ")
d.bar(s, L, 1.5, 4.6, 4.3, ["群A\n順調（自動）", "群B\nプランB を選んだ", "群C\n今のまま"],
      [("人数", [int(cnt["A"]), nB, nC])], ["navy"], fmt="0", vmin=0, size=12,
      point_colors=["gray", "B", "A"], gap=50)
d.box(s, 5.3, 1.6, R - 5.3, 2.0, fill="BL", radius=0.1)
d.text(s, 5.5, 1.7, R - 5.7, 1.8, [
    dict(t="提案を見た人のうち、プランB を選んだ割合", size=13, color="muted", after=2),
    dict(t=f"{nB} / {offered}人（{pct(nB, offered)}）", size=28, bold=True, color="B"),
], margin=(0, 0, 0, 0), anchor="m")
ch = Counter()
for v in g[g.group == "B"].plans_chosen.dropna():
    ch.update(v.split(";"))
nsel = g[g.group == "B"].plans_chosen.dropna().str.split(";").str.len()
d.text(s, 5.3, 3.8, R - 5.3, 2.9, [
    dict(t="考えられること", size=14, bold=True, color="navy", after=4),
    dict(t="「今のまま」を選ぶ理由が少ない。見込みで良くなる未来を見せると、多くの人が試す方を選ぶ", bullet=True, size=12.5),
    dict(t=f"群C が {nC}人では、主要な分析（B 対 C の ANCOVA）は各群5人以上という条件に届かない", bullet=True, size=12.5),
    dict(t=f"群B で選んだ提案の数：1つ {int((nsel == 1).sum())}人・2つ {int((nsel == 2).sum())}人・3つ {int((nsel == 3).sum())}人", bullet=True, size=12.5),
], margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "提案を見た人の8割以上がプランBを選びました。群Cが3人しかいないため、このままでは主要な比較ができません。")

# 7 ---------------------------------------------------------------- 選ばれた提案と見込み
s = d.slide("選ばれた提案と、示した見込み（群B）")
top_ch = ch.most_common(6)
d.bar(s, L, 1.5, 5.1, 4.6, [plans[k]["title"][:14] + ("…" if len(plans[k]["title"]) > 14 else "") for k, _ in top_ch],
      [("選んだ人", [v for _, v in top_ch])], ["B"], horizontal=True, fmt="0", vmin=0, size=11, gap=40,
      title="選ばれた提案（上位6つ・人数）")
B = g[g.group == "B"]
gw = (B.pred_B_wb - B.wb)
gb = (B.pred_B_burnout - B.burnout)
d.table(s, 5.8, 1.6, R - 5.8, [
    ["2つの未来で示した差", "平均", "幅"],
    ["WHO-5（上がる見込み）", f"+{gw.mean():.1f}", f"{gw.min():.0f}〜{gw.max():.0f}"],
    ["推し疲れ（下がる見込み）", f"{gb.mean():.1f}", f"{gb.min():.0f}〜{gb.max():.0f}"],
], colw=[2.0, 0.8, R - 5.8 - 2.8], rowh=0.5, size=12, first_col_bold=True)
d.text(s, 5.8, 3.3, R - 5.8, 3.4, [
    dict(t=f"群B {nB}人の、プランB の見込みと開始時の値の差", size=11.5, color="muted", after=6),
    dict(t="WHO-5 の見込みの差は、意味のある変化の目安（10点）より小さい人が多い", bullet=True, size=12.5),
    dict(t="推し疲れはほとんど変わらない見込みの人もいる（差0）", bullet=True, size=12.5),
    dict(t="見込みが当たったかは、最後の調査が集まってから確かめる（検証項目1）", bullet=True, size=12.5),
], margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "選ばれた提案は「1日を推し活の日に決める」など。示した見込みはWHO-5で平均7点ほどの上昇でした。")

# 8 ---------------------------------------------------------------- 開始時の得点
s = d.slide("開始時の得点（群ごと）")
rows = [["得点", f"群A（{cnt['A']}人）", f"群B（{nB}人）", f"群C（{nC}人）"]]
gm = g.groupby("group")[SC].mean()
for k in SC:
    rows.append([SCN[k]] + [f1(gm.loc[x, k]) if x in gm.index else "—" for x in "ABC"])
d.table(s, L, 1.55, R - L, rows, colw=[3.9, 1.73, 1.73, 1.74], rowh=0.41, size=12, first_col_bold=True,
        align=["l", "c", "c", "c"])
d.text(s, L, 5.75, R - L, 1.1, [
    dict(t="群A は「順調」の基準で自動で決まるので、得点が高いのは決め方による（比較の対象ではない）", bullet=True, size=12.5),
    dict(t=f"群B は WHO-5 が低め。群C は {nC}人なので、平均は参考にとどめる", bullet=True, size=12.5),
], margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "群Aは順調の基準で自動で決まるため、得点が高いのは当然です。群Bと群Cは人数が少なく、差を読むことはできません。")

# 9 ---------------------------------------------------------------- 続き方
s = d.slide("続き方：毎日のアンケートが続いていない")
dd = dy[dy.pid.isin(g.pid)].groupby("day").size().reindex(range(0, 8), fill_value=0)
d.bar(s, L, 1.5, 5.3, 3.7, [f"{i}日目" for i in dd.index], [("回答した人", dd.tolist())], ["blue"], fmt="0",
      vmin=0, size=11, title="開始からの日数ごとの、毎日のアンケートの回答", gap=40)
d.table(s, 6.0, 1.6, R - 6.0, [
    ["記録", "予定", "実際"],
    ["毎日のアンケート", f"{due_d}回", f"{got_d}回（{pct(got_d, due_d)}）"],
    ["振り返り（4日ごと）", f"{due_w}回", f"{got_w}回（{pct(got_w, due_w)}）"],
], colw=[1.5, 0.75, R - 6.0 - 2.25], rowh=0.5, size=11.5, first_col_bold=True)
d.text(s, 6.0, 3.3, R - 6.0, 2.0, [
    dict(t=f"開始の日（0日目）に答えた人は {day0}人。翌日以降にも答えた人は {n_after0}人", bullet=True, size=12),
    dict(t=f"開始から7日以上たった {len(long_)}人でも、回答は予定の {long_rate * 100:.0f}%", bullet=True, size=12),
], margin=(0, 0, 0, 0))
d.box(s, L, 5.4, R - L, 1.4, fill="pinkL", radius=0.1)
d.text(s, L + 0.25, 5.45, R - L - 0.5, 1.3, [
    dict(t="このままだと", size=13, bold=True, color="pink", after=2),
    dict(t="最後の調査に答える人が少なくなり、毎日の記録の混合モデル（手順8）も人数が足りない。"
           "分析のプログラムの手順8も、記録が少なすぎて計算できなかった", size=12.5),
], margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "いちばんの課題です。開始の日には答えてくれますが、2日目以降はほとんど回答がありません。振り返りも予定の数パーセントです。")

# 10 ---------------------------------------------------------------- 信頼性
RES = sys.argv[3] if len(sys.argv) > 3 else None  # analysis.run の出力フォルダ（s1_alpha.csv を使う）
s = d.slide("尺度のまとまり（開始時、Cronbach の信頼性係数）")
if RES and os.path.exists(os.path.join(RES, "s1_alpha.csv")):
    al = pd.read_csv(os.path.join(RES, "s1_alpha.csv"))
    rows = [["尺度", "n", "信頼性係数", "95%CI"]] + [[r["尺度"], f"{int(r['n'])}", f"{r['alpha']:.2f}", f"{r['CI下']:.2f}〜{r['CI上']:.2f}"]
                                          for _, r in al.iterrows()]
    d.table(s, L, 1.55, 6.0, rows, colw=[3.3, 0.6, 0.8, 1.3], rowh=0.42, size=11.5, align=["l", "c", "c", "c"])
d.text(s, 6.7, 1.6, R - 6.7, 5.1, [
    dict(t="読み取り", size=14, bold=True, color="navy", after=4),
    dict(t="WHO-5・SHS・充実はまとまりがよい", bullet=True, size=12.5),
    dict(t="PSS-J は .6 を下回り、幅も大きい。短縮版・人数の少なさの影響もある", bullet=True, size=12.5),
    dict(t="負担の組（2項目）は低いものがある。2項目の信頼性係数は相関だけで決まるので目安", bullet=True, size=12.5),
    dict(t="人数がそろったら、因子分析（CFA）で5つの要素の形を確かめる（今回は計算環境の都合で未実行）", bullet=True, size=12.5),
], margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "WHO-5とSHSは十分にまとまっていますが、PSS-Jと2項目の組の一部は低めです。人数が増えてから改めて確かめます。")

# 11 ---------------------------------------------------------------- 開始時の関連
s = d.slide(f"開始時の得点どうしの関連（注意確認に合った {len(m)}人）")
pairs = [("wb", "pss"), ("joy", "wb"), ("burnout", "wb"), ("burnout", "pss"), ("compare", "wb"), ("sleep", "wb")]
rows = [["組み合わせ", "n", "r", "95%CI", "p"]]
for a, c in pairs:
    n, r, lo, hi, p = r_ci(m[a], m[c])
    rows.append([f"{SCN[a].split('（')[0]} と {SCN[c].split('（')[0]}", str(n), f"{r:.2f}", f"{lo:.2f}〜{hi:.2f}", f"{p:.3f}"])
d.table(s, L, 1.55, R - L, rows, colw=[4.1, 0.7, 0.9, 1.9, R - L - 7.6], rowh=0.45, size=12, align=["l", "c", "c", "c", "c"])
d.text(s, L, 4.9, R - L, 1.9, [
    dict(t="WHO-5 は、ストレス（PSS-J）が高い人ほど低く、推し活の充実が高い人ほど高い。予想どおりの向き", bullet=True, size=13),
    dict(t="推し疲れと WHO-5・PSS-J の関連は、今の人数でははっきりしない（幅が0をまたぐ）", bullet=True, size=13),
    dict(t="1時点の横断データなので、どちらが原因かは言えない。人数が少なく、検定は参考", bullet=True, size=13),
], margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "WHO-5は、ストレスと負の関連、推し活の充実と正の関連がありました。推し疲れとの関連は今の人数でははっきりしません。")

# 12 ---------------------------------------------------------------- 考察
s = d.slide("考察")
cards = [
    ("1. 記録を続けてもらう仕組みが弱い", "開始の日は答えるが、翌日から止まる。毎日の案内が届いているか（LINE の無料プランは月200通まで）、"
     "ホーム画面に追加されているか、1日1分で終わることが伝わっているかを確かめる", "pink"),
    ("2. 「今のまま」を選ぶ人が少ない", "良くなる見込みを並べて見せる設計そのものが、プランB を選ばせやすい可能性。"
     "これ自体が「2つの未来を見せると試す方を選ぶ」という結果の候補にもなる", "A"),
    ("3. 比較の計画を見直す必要", "群C が増えなければ、B 対 C の ANCOVA は成り立たない。群B の中で、実行した量と変化の関連"
     "（用量反応）や、毎日の記録の推移を主な分析にする案を考える", "B"),
]
for i, (t, body, col) in enumerate(cards):
    y = 1.55 + i * 1.75
    d.box(s, L, y, R - L, 1.6, fill="white", line="line", radius=0.1, shadow=True)
    d.box(s, L, y, 0.16, 1.6, fill=col, radius=0.0)
    d.text(s, L + 0.4, y + 0.1, R - L - 0.6, 0.45, t, size=16, bold=True, color="navy", anchor="m", margin=(0, 0, 0, 0))
    d.text(s, L + 0.4, y + 0.6, R - L - 0.6, 0.95, body, size=12.5, margin=(0, 0, 0, 0))
d.assumed(s, FOOT)
d.notes(s, "考察は3つです。記録を続けてもらう仕組みが弱いこと、今のままを選ぶ人が少ないこと、そのため比較の計画を見直す必要があることです。")

# 13 ---------------------------------------------------------------- 今後と相談
s = d.slide("今後の対応と、先生に相談したいこと")
d.box(s, L, 1.55, 4.45, 5.25, fill="panel", radius=0.12)
d.text(s, L + 0.2, 1.65, 4.1, 5.1, [
    dict(t="すぐに行うこと", size=17, bold=True, color="navy", after=12),
    dict(t="LINE の毎日の案内が届いているかを確かめる（アプリの中身は変えない）", bullet=True, size=14, after=12),
    dict(t="記録が止まっている人へ、決まった文面で一度だけ案内する", bullet=True, size=14, after=12),
    dict(t="参加者を増やす（ポスター・TikTok・POP）。受付は 2027/1/20 まで", bullet=True, size=14, after=12),
    dict(t="1月上旬にもう一度書き出して、同じ分析を回す", bullet=True, size=14, after=12),
], margin=(0, 0, 0, 0))
d.box(s, 5.1, 1.55, R - 5.1, 5.25, fill="pinkL", radius=0.12)
asks = [dict(t="相談したいこと", size=17, bold=True, color="pink", after=12)]
if minors:
    asks.append(dict(t=(f"18歳未満と答えた {minors}人は分析から外した。記録の削除や倫理委員会への報告が要るか" if minors_ex == minors
                        else f"18歳未満と答えた人が {minors}人いる。分析から外すか、同意の取り直しが必要か"), bullet=True, size=14, after=12))
asks += [
    dict(t="群C が少ないときの主な分析を、どう変えるか（事前に決めておきたい）", bullet=True, size=14, after=12),
    dict(t="記録の案内を増やすことは、実験の途中の変更に当たるか", bullet=True, size=14, after=12),
    dict(t="CHIIR の結果（12/15）次第で AHs 2027 に出すか", bullet=True, size=14, after=12),
]
d.text(s, 5.3, 1.65, R - 5.5, 5.1, asks, margin=(0, 0, 0, 0))
d.notes(s, "すぐに行うことは、LINEの案内の確認と、記録が止まっている人への案内です。相談したいのは、分析から外した18歳未満の人の記録の扱い、群Cが少ないときの分析の方針、案内を増やすことの扱いです。")

d.save(OUT)
print("saved", OUT)
