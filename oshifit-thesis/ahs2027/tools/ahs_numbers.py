# AHs 2027 原稿の「途中経過」の数値を、deck_m1.py と同じ定義で出す。
# 本文の「Status and preliminary results」の数値はこれで出す。除外する人は baseline.csv の exclude = 1（開発者ページのメモで「分析から除外」）。
# α は analysis.run の出力の s1_alpha.csv を2つ目の引数に渡す。
# 使い方：python3 ahs_numbers.py DATA_DIR [ALPHA_CSV]
import json, os, sys
from collections import Counter
import numpy as np, pandas as pd
from scipy import stats

DATA = sys.argv[1]
b = pd.read_csv(os.path.join(DATA, "baseline.csv"))
dy = pd.read_csv(os.path.join(DATA, "daily.csv"))
wk = pd.read_csv(os.path.join(DATA, "weekly.csv"))
readme = open(os.path.join(DATA, "README_export.txt"), encoding="utf-8-sig").read()
n_reg = int(readme.split("参加者：")[1].split("人")[0])
exported = pd.Timestamp(readme.split("書き出した日時：")[1].split("（")[0])

b["main"] = (b.Q42 == 2) & (b.pilot != 1) & (b.exclude != 1)
b["days"] = (exported - pd.to_datetime(b.decided_at)).dt.total_seconds() / 86400
b["nd"] = b.pid.map(dy.groupby("pid").size()).fillna(0).astype(int)
b["nw"] = b.pid.map(wk.groupby("pid").size()).fillna(0).astype(int)
b["due_d"] = np.minimum(28, np.floor(b.days) + 1)
b["due_w"] = np.minimum(6, np.floor(b.days / 4))
m = b[b.main].copy()
g = m[m.group.notna()].copy()
cnt = g.group.value_counts().reindex(["A", "B", "C"]).fillna(0).astype(int)
B = g[g.group == "B"]
ch = Counter()
for v in B.plans_chosen.dropna():
    ch.update(v.split(";"))
nsel = B.plans_chosen.dropna().str.split(";").str.len()
gw = B.pred_B_wb - B.wb


def r_ci(x, y):
    d = pd.concat([x, y], axis=1).dropna()
    r, _ = stats.pearsonr(d.iloc[:, 0], d.iloc[:, 1])
    z, se = np.arctanh(r), 1 / np.sqrt(len(d) - 3)
    return len(d), round(r, 2), round(np.tanh(z - 1.96 * se), 2), round(np.tanh(z + 1.96 * se), 2)


out = dict(
    registrants=n_reg, baseline_done=len(b), excluded_by_note=int((b.exclude == 1).sum()),
    att_fail=int((b.Q42 != 2).sum()), in_groups=len(g), undecided=int(m.group.isna().sum()),
    A=int(cnt.A), B=int(cnt.B), C=int(cnt.C), offered=int(cnt.B + cnt.C),
    pct_B=round(cnt.B / (cnt.B + cnt.C) * 100), gain_mean=round(gw.mean(), 1), gain_min=int(gw.min()), gain_max=int(gw.max()),
    nsel={k: int((nsel == k).sum()) for k in (1, 2, 3)}, top=ch.most_common(6),
    r_wb_pss=r_ci(m.wb, m.pss), r_wb_joy=r_ci(m.joy, m.wb), r_wb_burnout=r_ci(m.burnout, m.wb),
    daily=(int(g.nd.sum()), int(g.due_d.sum())), checkins=(int(g.nw.sum()), int(g.due_w.sum())),
    min_age=float(m.Q1.min()), n_main=len(m),
)
if len(sys.argv) > 2:
    al = pd.read_csv(sys.argv[2]); out["alpha"] = al[["尺度", "n", "alpha"]].round(2).values.tolist()
print(json.dumps(out, ensure_ascii=False, indent=1, default=str))
