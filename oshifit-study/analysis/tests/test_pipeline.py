"""分析パイプラインの確認。oshifit-study/ で `python -m pytest analysis/tests -q` を実行する。"""
from __future__ import annotations

from pathlib import Path
import json
import math

import numpy as np
import pandas as pd
import pytest

from analysis import make_synthetic, run
from analysis.common import Scheme, cronbach_alpha, holm, shrink

S = Scheme()


def base_answers():
    A = {k: 4 for k in S.axis_items["joy"] + S.burnout_items}
    A.update({k: 3 for k in S.who5_items})
    A.update({k: 4 for k in S.shs_items})
    A.update({k: 2 for k in S.pss_items})
    A.update({f"Q{i}": 3 for i in range(7, 17)})
    return A


# ---------------------------------------------------------------- 採点
def test_who5_times4():
    A = base_answers()
    A.update(W1=5, W2=5, W3=4, W4=0, W5=1)
    sc = S.score(A)
    assert sc["who5raw"] == 15 and sc["wb"] == 60


def test_pss_reverse():
    A = base_answers()
    for k in S.pss_items:
        A[k] = 4                       # 全部4：否定7項目は4、肯定7項目は 4−4=0
    assert S.score(A)["pss"] == 28
    assert set(S.pss_reverse) == {"P4", "P5", "P6", "P7", "P9", "P10", "P13"}
    for k in S.pss_items:
        A[k] = 0 if k in S.pss_reverse else 4   # 最もストレスが高い答え方
    assert S.score(A)["pss"] == 56


def test_shs_h4_reverse():
    A = base_answers()
    A.update(H1=7, H2=7, H3=7, H4=1)  # H4=1 は逆転して 7
    assert S.score(A)["shs"] == 7
    A["H4"] = 7
    assert S.score(A)["shs"] == pytest.approx((7 + 7 + 7 + 1) / 4)


def test_axis_reverse_and_joy():
    A = base_answers()
    for k in S.axis_items["joy"]:
        A[k] = 7
    A.update(Q44=1, Q50=1)            # 睡眠の負担が最小 → 100（高いほど良い）
    A.update(Q45=7, Q46=7)            # お金の負担が最大 → 0
    A.update(Q47=4, Q49=4)            # 真ん中 → 50
    sc = S.score(A)
    assert sc["joy"] == 100 and sc["sleep"] == 100 and sc["money"] == 0 and sc["duty"] == 50
    # 推し疲れは逆転しない：(平均−1)÷6×100
    b = np.mean([A[k] for k in S.burnout_items])
    assert sc["burnout"] == pytest.approx((b - 1) / 6 * 100)


def test_missing_item_gives_nan():
    A = base_answers()
    del A["P3"]
    assert math.isnan(S.score(A)["pss"])


def test_tipi():
    A = base_answers()
    A.update(Q7=5, Q12=1)             # 外向性が最大
    assert S.tipi(A)["E"] == 100


# ---------------------------------------------------------------- 統計の道具
def test_cronbach_known():
    # 3項目が完全に同じ → α = 1
    x = np.array([[1, 1, 1], [2, 2, 2], [3, 3, 3], [5, 5, 5]])
    assert cronbach_alpha(x) == pytest.approx(1.0)
    # 手計算：項目分散 [1,1]、合計の分散 = 1+1+2×共分散(0.5)=3 → α = 2×(1−2/3) = 2/3
    y = np.array([[1, 2], [2, 1], [3, 3]], dtype=float)
    iv = y.var(axis=0, ddof=1).sum()
    tv = y.sum(axis=1).var(ddof=1)
    assert cronbach_alpha(y) == pytest.approx(2 * (1 - iv / tv))
    assert cronbach_alpha(y) == pytest.approx(2 / 3)


def test_shrinkage_known():
    # 事前 10（SD 8）、観測 20（SE 8）→ 精度が同じなので 15、事後SD = 8/√2
    m, s = shrink(10, 8, 20, 8)
    assert m == pytest.approx(15) and s == pytest.approx(8 / math.sqrt(2))
    # 観測 SE 4（精度4倍）→ (10×1 + 20×4)/5 = 18
    m, _ = shrink(10, 8, 20, 4)
    assert m == pytest.approx(18)
    # 観測がない → 事前のまま
    assert shrink(12, 8, float("nan"), float("nan")) == (12, 8)


def test_holm_known():
    p = [0.01, 0.04, 0.03, 0.005]
    # 並べ替え 0.005×4=.02, 0.01×3=.03, 0.03×2=.06, 0.04×1=.04→単調化で .06
    assert np.allclose(holm(p), [0.03, 0.06, 0.06, 0.02])
    assert np.allclose(holm([0.5, 0.9]), [1.0, 1.0])
    r = holm([0.01, float("nan")])
    assert r[0] == pytest.approx(0.01) and math.isnan(r[1])


# ---------------------------------------------------------------- 通しの実行（合成データ）
EXPECTED = ["分析レポート.md", "run_log.json", "s0_summary.json", "s0_score_mismatches.csv", "s1_alpha.csv",
            "s1_cfa.json", "s1_validity_checks.csv", "s2_kmeans.json", "s2_sem.json", "s2_pc.json", "s2_dml.json",
            "s3_ridge_cv.csv", "s3_ridge_coefficients.json", "s4_paired.csv", "s4_primary_B.csv", "s4_ancova.csv",
            "s4_propensity.json", "s4_ipw_regression.csv", "s4_ancova_sensitivity.csv", "s0_participation.csv", "s0_attrition.csv", "s0_flow.csv", "s0_flow.png", "s0_feasibility.csv", "s4_ancova_daily14.csv",
            "s5_improved_logit.json", "s5_mixed_who5.json", "s5_dose_response.csv", "s5_mediation.json",
            "s6_interactions.csv", "s6_stability_selection.csv", "s7_plan_effects.csv",
            "plan_effects_updated.json", "prediction_interval_updated.json"]


@pytest.fixture(scope="module")
def synth_run(tmp_path_factory):
    d = tmp_path_factory.mktemp("synth")
    make_synthetic.make(d / "data", n=120, seed=3)
    ctx = run.main(["--data", str(d / "data"), "--out", str(d / "out"),
                    "--boot", "200", "--boot-cluster", "20", "--stab", "40"])
    return d / "out", ctx


def test_end_to_end_outputs(synth_run):
    out, _ = synth_run
    for f in EXPECTED:
        assert (out / f).exists(), f
    log = json.loads((out / "run_log.json").read_text(encoding="utf-8"))
    assert all(l["status"] == "ok" for l in log), log
    rep = (out / "分析レポート.md").read_text(encoding="utf-8")
    assert "合成データ" in rep
    for k in range(8):
        assert f"## 手順{k}" in rep


def test_synthetic_scores_match(synth_run):
    out, _ = synth_run
    mm = pd.read_csv(out / "s0_score_mismatches.csv", encoding="utf-8-sig")
    assert len(mm) == 0


def test_plan_effects_json(synth_run):
    out, ctx = synth_run
    pe = json.loads((out / "plan_effects_updated.json").read_text(encoding="utf-8"))
    ids = {p["id"] for p in pe["plans"]}
    assert {"sns23", "archive", "budget", "good3", "choose3"} <= ids and len(ids) == 15
    for p in pe["plans"]:
        if p["n"] >= 2:   # 事後平均は事前と観測の間にある
            lo, hi = sorted([p["prior"], p["observed"]])
            assert lo - 1e-9 <= p["posterior"] <= hi + 1e-9
            assert p["posterior_sd"] < p["prior_sd"]


def test_small_sample_does_not_crash(tmp_path):
    make_synthetic.make(tmp_path / "data", n=12, seed=5)
    ctx = run.main(["--data", str(tmp_path / "data"), "--out", str(tmp_path / "out"),
                    "--boot", "50", "--boot-cluster", "5", "--stab", "10"])
    log = json.loads((tmp_path / "out" / "run_log.json").read_text(encoding="utf-8"))
    assert all(l["status"] == "ok" for l in log), log
    rep = (tmp_path / "out" / "分析レポート.md").read_text(encoding="utf-8")
    assert "実行しなかった" in rep


def test_without_trial(tmp_path):
    make_synthetic.make(tmp_path / "data", n=60, seed=7)
    (tmp_path / "data" / "trial.csv").unlink()
    (tmp_path / "data" / "weekly.csv").unlink()
    run.main(["--data", str(tmp_path / "data"), "--out", str(tmp_path / "out"),
              "--boot", "50", "--boot-cluster", "5", "--stab", "10"])
    log = json.loads((tmp_path / "out" / "run_log.json").read_text(encoding="utf-8"))
    assert all(l["status"] == "ok" for l in log), log


def test_mismatch_detected(tmp_path):
    d = make_synthetic.make(tmp_path / "data", n=40, seed=9)
    b = pd.read_csv(d / "baseline.csv", encoding="utf-8-sig")
    b.loc[0, "pss"] = b.loc[0, "pss"] + 5
    b.to_csv(d / "baseline.csv", index=False, encoding="utf-8-sig")
    run.main(["--data", str(d), "--out", str(tmp_path / "out"), "--steps", "0"])
    mm = pd.read_csv(tmp_path / "out" / "s0_score_mismatches.csv", encoding="utf-8-sig")
    assert len(mm) == 1 and mm.loc[0, "得点"] == "pss"


def test_personal_shrink_matches_app():
    """手順8の個人補正は、アプリ（index.html の shrink）と同じ式。記録がなければ最初の見込みと幅のまま。"""
    from analysis.step8_daily import PC_APP, shrink
    su, se = PC_APP["burnout"]["su"], PC_APP["burnout"]["se"]
    est, hw, n = shrink([], su, se, 15.0, 40.0)
    assert n == 0 and est == 40.0 and abs(hw - 15.0) < 1e-6
    est, hw, n = shrink([10.0] * 20, su, se, 15.0, 40.0)
    k = se * se / (su * su)
    assert abs(est - (40 + 200 / (20 + k))) < 1e-9 and hw < 15.0
    src = (Path(__file__).resolve().parents[2] / "public" / "settings.js").read_text(encoding="utf-8")
    assert "pc: { burnout: { su: 10, se: 14 }, wb: { su: 9, se: 10 } }" in src, "アプリと分析の仮の分散をそろえる"


def test_load_plans_reads_plans_js_and_export(tmp_path):
    """提案の一覧は plans.js から読む。書き出した plans.json があれば、そちらを優先する。"""
    from analysis.common import load_plans
    plans, src = load_plans()
    assert len(plans) >= 15 and "plans.js" in src and plans["mute"]["axis"] == "compare"
    (tmp_path / "plans.json").write_text(json.dumps([{"id": "mute", "axis": "compare", "eff": 13}, {"id": "walk", "axis": "wb", "eff": 8}]), encoding="utf-8")
    plans2, src2 = load_plans(data_dir=tmp_path)
    assert plans2["mute"]["eff"] == 13 and "walk" in plans2 and "plans.json" in src2


def test_participation_categories(synth_run):
    """参加の区分（ア〜エ）が出て、人数の合計が本分析の人数と同じ"""
    import pandas as pd
    out = synth_run[0]
    flow = pd.read_csv(out / "s0_participation.csv")
    assert set(flow["区分"]) == {"未決定", "ア_開始のみ", "イ_途中まで", "ウ_最後まで_記録少", "エ_最後まで"}
    main = pd.read_csv(out / "s0_clean_main.csv")
    assert flow["人数"].sum() == len(main)
    assert (main.loc[main["part_cat"] == "エ_最後まで", "n_daily"] >= 14).all()


# ---------------------------------------------------------------- 参加者の流れと実現可能性の指標（2026-12-10）
def test_flow_counts_add_up(synth_run):
    """流れの図の人数がつじつまが合う：本分析 = 群A+B+C+未決定、各群 = 期間中+途中でやめた+最後まで"""
    out = synth_run[0]
    v = dict(pd.read_csv(out / "s0_flow.csv", encoding="utf-8-sig")[["段階", "人数"]].values)
    assert v["開始時の質問紙を完了"] == v["本分析の対象"] + v["外した：プレ実験"] + v["外した：研究者のメモで除外"] + v["外した：注意確認の誤答"]
    assert v["本分析の対象"] == v["群A"] + v["群B"] + v["群C"] + v["群が未決定"]
    for g in "ABC":
        assert v[f"群{g}"] == v[f"群{g}：期間中"] + v[f"群{g}：途中でやめた"] + v[f"群{g}：最後の調査まで"]
    main = pd.read_csv(out / "s0_clean_main.csv")
    assert v["群B：最後の調査まで"] == int(((main["group"] == "B") & main["wb_post"].notna()).sum()), "主要の分析の人数と同じ"


def test_feasibility_with_export_record(tmp_path):
    """開発者ページの書き出しの形（README_export.txt・choice_order・plans_ai）なら、登録の人数・並び順・AI の行も出る。
    数えた日を早めると、続けている人は「期間中」になり、途中でやめた人に数えない"""
    d = make_synthetic.make(tmp_path / "data", n=60, seed=11)
    b = pd.read_csv(d / "baseline.csv", encoding="utf-8-sig")
    b["choice_order"] = np.where(np.arange(len(b)) % 2, "AB", "BA")
    b["plans_ai"] = np.where(b["group"].isin(["B", "C"]), "1;1;0", "")
    b["ai_model"] = np.where(b["group"].isin(["B", "C"]), "gemini-4-hydrogen", "")
    b["mail_notify"] = np.where(b["group"].isin(["B", "C"]) & (np.arange(len(b)) % 3 == 0), "1", "")
    b.to_csv(d / "baseline.csv", index=False, encoding="utf-8-sig")
    (d / "README_export.txt").write_text("\ufeff書き出した日時：2030-01-01T00:00:00.000Z（2030/1/1 9:00:00）\r\n参加者：70人（開始時の質問を終えた人 60人）\r\n", encoding="utf-8")
    run.main(["--data", str(d), "--out", str(tmp_path / "o1"), "--steps", "0", "--line-friends", "100"])
    fl = dict(pd.read_csv(tmp_path / "o1" / "s0_flow.csv", encoding="utf-8-sig")[["段階", "人数"]].values)
    assert fl["LINE の友だち追加"] == 100 and fl["登録して同意"] == 70 and fl["開始時の質問紙が未完了"] == 10
    assert sum(fl[f"群{g}：期間中"] for g in "ABC") == 0, "書き出した日（2030年）には全員の期間が終わっている"
    fe = pd.read_csv(tmp_path / "o1" / "s0_feasibility.csv", encoding="utf-8-sig")
    names = set(fe["指標"])
    assert "友だち追加 → 登録" in names and "AI の文で提案を出せた" in names
    assert "振り返りのお知らせメールを受け取る" in names, "mail_notify の列があれば、お知らせメールを選んだ人数を出す"
    assert any(n.startswith("プランB のボタンが上のとき") for n in names)
    ai = fe[fe["指標"] == "AI の文で提案を出せた"].iloc[0]
    assert ai["分子"] == ai["分母"] > 0
    assert (tmp_path / "o1" / "s0_flow.png").exists()
    # 数えた日を最初の参加の日にすると、最後の調査がまだの人は「期間中」で、途中でやめた人は0
    first = pd.to_datetime(b["decided_at"]).min().strftime("%Y-%m-%d")
    run.main(["--data", str(d), "--out", str(tmp_path / "o2"), "--steps", "0", "--asof", first])
    f2 = dict(pd.read_csv(tmp_path / "o2" / "s0_flow.csv", encoding="utf-8-sig")[["段階", "人数"]].values)
    assert sum(f2[f"群{g}：途中でやめた"] for g in "ABC") == 0


def test_cutoff_drops_later_records(tmp_path):
    """--cutoff（締め日）：その日の終わりより後に始めた人・後の振り返り・毎日の記録・最後の調査を使わない。
    元のファイルは変えない。撤回の数は流れの図に出る"""
    d = make_synthetic.make(tmp_path / "data", n=60, seed=17)
    b = pd.read_csv(d / "baseline.csv", encoding="utf-8-sig")
    w = pd.read_csv(d / "weekly.csv", encoding="utf-8-sig")
    t = pd.read_csv(d / "trial.csv", encoding="utf-8-sig")
    created = pd.to_datetime(b["created_at"], utc=True, format="mixed")
    cut = created.sort_values().iloc[len(b) // 2].tz_convert("Asia/Tokyo").strftime("%Y-%m-%d")
    lim = run.end_of_day(cut)
    run.main(["--data", str(d), "--out", str(tmp_path / "o"), "--steps", "0", "--cutoff", cut, "--withdrawn", "2"])
    fl = dict(pd.read_csv(tmp_path / "o" / "s0_flow.csv", encoding="utf-8-sig")[["段階", "人数"]].values)
    assert fl["開始時の質問紙を完了"] == int((created <= lim).sum()) < len(b)
    assert fl["同意を撤回（記録を消した）"] == 2
    cut_dir, note = run.apply_cutoff(d, cut)
    w2 = pd.read_csv(cut_dir / "weekly.csv", encoding="utf-8-sig")
    t2 = pd.read_csv(cut_dir / "trial.csv", encoding="utf-8-sig")
    assert (pd.to_datetime(w2["at"], utc=True, format="mixed") <= lim).all() and len(w2) < len(w)
    assert (pd.to_datetime(t2["final_at"], utc=True, format="mixed").dropna() <= lim).all()
    assert len(pd.read_csv(d / "weekly.csv", encoding="utf-8-sig")) == len(w), "元のファイルは変えない"
    assert len(pd.read_csv(d / "trial.csv", encoding="utf-8-sig")) == len(t)
    rep = (tmp_path / "o" / run.REPORT).read_text(encoding="utf-8")
    assert f"締め日：{cut}" in rep


def test_zip_keeps_plans_json(tmp_path):
    """開発者ページの ZIP をそのまま渡しても、実験で使った提案の一覧（plans.json）を手順7で使う"""
    import zipfile
    d = make_synthetic.make(tmp_path / "data", n=40, seed=13)
    (d / "plans.json").write_text(json.dumps([{"id": "mute", "axis": "compare", "eff": 13}]), encoding="utf-8")
    z = tmp_path / "oshifit_data.zip"
    with zipfile.ZipFile(z, "w") as zf:
        for f in d.iterdir():
            zf.write(f, f.name)
    run.main(["--data", str(z), "--out", str(tmp_path / "out"), "--steps", "0,7"])
    pe = json.loads((tmp_path / "out" / "plan_effects_updated.json").read_text(encoding="utf-8"))
    assert "plans.json" in pe["source_prior"]
