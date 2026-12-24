"""OshiFit 研究版の分析を手順0〜7の順に実行する。

使い方（oshifit-study/ で）:
    python -m analysis.run --data 書き出したCSVのフォルダ --out 結果のフォルダ
または
    python analysis/run.py --data ... --out ...
"""
from __future__ import annotations

import argparse
import sys
import traceback
from datetime import datetime
from pathlib import Path

if __package__ in (None, ""):          # python analysis/run.py で呼ばれたとき
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    __package__ = "analysis"

from analysis import (step0_load, step1_scales, step2_baseline, step3_predict,  # noqa: E402
                      step4_groups, step5_wellbeing, step6_extra, step7_update,
                      step8_daily)
from analysis.common import SYNTH_MARKER, Ctx, Scheme  # noqa: E402

STEPS = [("0", step0_load), ("1", step1_scales), ("2", step2_baseline), ("3", step3_predict),
         ("4", step4_groups), ("5", step5_wellbeing), ("6", step6_extra), ("7", step7_update), ("8", step8_daily)]
REPORT = "分析レポート.md"


def end_of_day(text: str):
    """「2027-02-01」のような日付だけなら、その日の終わり（日本時間）。時刻つきならその時刻。UTC で返す。"""
    import pandas as pd
    t = pd.Timestamp(text)
    if t.tzinfo is None and len(text) <= 10:
        return (t.tz_localize("Asia/Tokyo") + pd.Timedelta(days=1)).tz_convert("UTC")
    return (t if t.tzinfo else t.tz_localize("Asia/Tokyo")).tz_convert("UTC")


def apply_cutoff(data: Path, cutoff: str):
    """締め日より後の記録を除いた写しを作り、そのフォルダを返す（元のファイルは変えない）。
    開始時：締め日より後に始めた人を除く。振り返り・毎日：記録の時刻（at）が締め日より後の行を除く。
    最後の調査：final_at が締め日より後なら除く（その人は「期間中」になる）。自由記述：残った人・残った調査の分だけ。
    README_export.txt（登録した人数）は、締め日より後に書き出したものなら写さない（締め日の時点の人数ではないため）。"""
    import shutil, tempfile
    import pandas as pd
    lim = end_of_day(cutoff)
    rd = lambda f: pd.read_csv(f, encoding="utf-8-sig", dtype=str, keep_default_na=False, na_values=[""])
    ts = lambda s: pd.to_datetime(s, errors="coerce", utc=True, format="mixed")
    dst = Path(tempfile.mkdtemp(prefix="oshifit_cutoff_"))
    note = []
    keep = None
    if (data / "baseline.csv").exists():
        b = rd(data / "baseline.csv")
        ok = ~(ts(b["created_at"]) > lim) if "created_at" in b.columns else pd.Series(True, index=b.index)
        note.append(f"開始時 {int((~ok).sum())} 人")
        b[ok].to_csv(dst / "baseline.csv", index=False, encoding="utf-8-sig")
        keep = set(b.loc[ok, "pid"])
    final_kept = set()
    for name, col in [("weekly.csv", "at"), ("daily.csv", "at"), ("trial.csv", "final_at")]:
        if not (data / name).exists():
            continue
        x = rd(data / name)
        ok = ~(ts(x[col]) > lim) if col in x.columns else pd.Series(True, index=x.index)
        if keep is not None and "pid" in x.columns:
            ok &= x["pid"].isin(keep)
        note.append(f"{name} {int((~ok).sum())} 行")
        x[ok].to_csv(dst / name, index=False, encoding="utf-8-sig")
        if name == "trial.csv":
            final_kept = set(x.loc[ok, "pid"])
    if (data / "free.csv").exists():
        f = rd(data / "free.csv")
        ok = f["pid"].isin(keep) if keep is not None else pd.Series(True, index=f.index)
        ok &= ~((f["where"] == "final_how") & ~f["pid"].isin(final_kept))
        f[ok].to_csv(dst / "free.csv", index=False, encoding="utf-8-sig")
    if (data / "ai_plans.csv").exists():   # AI が出した提案（2026-12-14）：締め日までに群を決めた人の分だけ
        a = rd(data / "ai_plans.csv")
        ok = ~(ts(a["decided_at"]) > lim) if "decided_at" in a.columns else pd.Series(True, index=a.index)
        if keep is not None:
            ok &= a["pid"].isin(keep)
        a[ok].to_csv(dst / "ai_plans.csv", index=False, encoding="utf-8-sig")
    for p in data.iterdir():
        if p.is_file() and not (dst / p.name).exists():
            if p.name == "README_export.txt":
                from analysis.feasibility import export_info
                ex = export_info(data).get("exported_at")
                if ex is not None and ex > lim + pd.Timedelta(days=1):
                    note.append("登録した人数は締め日より後の書き出しのため使わない")
                    continue
            shutil.copy2(p, dst / p.name)
    return dst, "除いた記録：" + "、".join(note)


def main(argv=None) -> Ctx:
    ap = argparse.ArgumentParser(description="OshiFit 研究版の分析（手順0〜8）")
    ap.add_argument("--data", required=True, help="baseline.csv などがあるフォルダ、または開発者ページで書き出した ZIP")
    ap.add_argument("--out", required=True, help="結果を書き出すフォルダ（実データを含むのでリポジトリの外に置く）")
    ap.add_argument("--seed", type=int, default=20261112)
    ap.add_argument("--boot", type=int, default=2000, help="媒介分析・α のブートストラップ回数")
    ap.add_argument("--boot-cluster", type=int, default=200, help="k-means 安定性のブートストラップ回数")
    ap.add_argument("--stab", type=int, default=200, help="LASSO 安定性選択の繰り返し回数")
    ap.add_argument("--prior-sd", type=float, default=8.0, help="提案の改善量の事前SD（点）")
    ap.add_argument("--steps", default="0,1,2,3,4,5,6,7,8", help="実行する手順（手順0は常に実行）")
    ap.add_argument("--synthetic", action="store_true", help="合成データとして扱う（目印ファイルがあれば自動）")
    ap.add_argument("--asof", help="人数を数える日（例 2027-02-01）。参加者の流れで「期間中」を決める。省くと書き出した日時。記録をこの日で区切る設定ではない")
    ap.add_argument("--line-friends", type=int, help="LINE 公式アカウントの友だち追加の数（管理画面の値）。参加者の流れの図のいちばん上に出す")
    ap.add_argument("--cutoff", help="締め日（論文は 2027-02-01。解析計画 第3節）。この日の終わり（日本時間）より後の記録を使わない。--asof を省くと、この日で人数を数える")
    ap.add_argument("--withdrawn", type=int, help="同意を撤回して記録を消した人の数（撤回の記録の値）。参加者の流れの図に出す")
    a = ap.parse_args(argv)

    data, out = Path(a.data), Path(a.out)
    if data.suffix.lower() == ".zip":   # 開発者ページの「分析用にまとめて書き出す（ZIP）」をそのまま使う
        import tempfile, zipfile
        tmp = Path(tempfile.mkdtemp(prefix="oshifit_data_"))
        with zipfile.ZipFile(data) as z:
            for m in z.namelist():
                if "/" in m or "\\" in m or m.startswith("."):
                    raise SystemExit(f"ZIP の中に想定外のファイルがあります：{m}")
                if m.endswith((".csv", ".txt", ".json")):   # plans.json（実験で使った提案の一覧）も手順7で使う
                    z.extract(m, tmp)
        print(f"ZIP を {tmp} に展開した（分析が終わったら消してよい）")
        data = tmp
    cut_info = None
    if a.cutoff:
        data, cut_info = apply_cutoff(data, a.cutoff)
    out.mkdir(parents=True, exist_ok=True)
    ctx = Ctx(data_dir=data, out_dir=out, scheme=Scheme(), seed=a.seed, n_boot=a.boot,
              n_boot_cluster=a.boot_cluster, n_stab=a.stab, prior_sd=a.prior_sd,
              synthetic=a.synthetic or (data / SYNTH_MARKER).exists())
    if a.asof or a.cutoff:
        ctx.store["asof"] = end_of_day(a.asof or a.cutoff)
    if a.line_friends is not None:
        ctx.store["line_friends"] = a.line_friends
    if a.withdrawn is not None:
        ctx.store["withdrawn"] = a.withdrawn
    want = set(a.steps.split(",")) | {"0"}
    log = []
    for key, mod in STEPS:
        if key not in want:
            continue
        if ctx.store.get("stop"):
            break
        try:
            mod.run(ctx)
            log.append({"step": key, "status": "ok"})
        except Exception as e:   # 1つの手順が失敗しても続ける
            ctx.md(f"**手順{key}は途中で止まった**（{type(e).__name__}: {e}）。ほかの手順は続けた。", "")
            log.append({"step": key, "status": "error", "error": f"{type(e).__name__}: {e}",
                        "trace": traceback.format_exc()})
    ctx.save_json("run_log.json", log)

    head = ["# OshiFit 分析レポート", ""]
    if ctx.synthetic:
        head += ["> **合成データ（SYNTHETIC）**：この結果は動作確認用の作り物のデータから出したもの。"
                 "研究の結果として使わない・引用しない。", ""]
    head += [f"- 作成：{datetime.now():%Y-%m-%d %H:%M}　データ：`{data}`",
             f"- 乱数の種 {a.seed}、ブートストラップ {a.boot} 回、k-means 安定性 {a.boot_cluster} 回、安定性選択 {a.stab} 回、事前SD {a.prior_sd}",
             *([f"- 締め日：{a.cutoff} の終わり（日本時間）。これより後の記録は使っていない（{cut_info}）"] if cut_info else
               ["- 締め日の指定なし（書き出したすべての記録を使った）。論文の数字は --cutoff 2027-02-01 で出す"]),
             "- 群は本人が選んだもの（無作為割り付けではない）。群の差・関連を因果として書かない。",
             "- 出力フォルダには参加者ごとの値を含むファイルがある。リポジトリにコミットしない。", ""]
    errs = [l for l in log if l["status"] == "error"]
    if errs:
        head += ["**止まった手順**：" + "、".join(f"手順{l['step']}（{l['error']}）" for l in errs), ""]
    (out / REPORT).write_text("\n".join(head + ctx.report + ["", "## 出力ファイル", ""] +
                                        [f"- `{f}`" for f in ctx.outputs]) + "\n", encoding="utf-8")
    print(f"レポート：{out / REPORT}（出力 {len(ctx.outputs)} 件、止まった手順 {len(errs)} 件）")
    return ctx


if __name__ == "__main__":
    main()
