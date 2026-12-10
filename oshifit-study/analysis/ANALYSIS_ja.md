# OshiFit 研究版の分析手順（手順0〜8）

研究者が、開発者ページから書き出した CSV（`baseline.csv`・`weekly.csv`・`trial.csv`・`free.csv`・`daily.csv`）を分析するための手順。
どの問いにどの手順を使うか（主要・副次・探索）と締め日は、解析計画 `OshiFit_解析計画_20261210.md` で決める。
CSV の形は `../DATA_SCHEMA_ja.md`、項目と採点規則は `../public/questionnaire.json`、提案の一覧（id・軸・改善の見込み eff）は `../public/index.html` の `PLANS` から読む。

## 大事な前提

- **群は本人が選んだもの**（群A は自動判定、群B は提案を選んだ人＝プランB「最適化された推し活」、群C は今のままを選んだ人＝プランA「現在のままの推し活」）。無作為割り付けではないので、群の差や変化との結びつきは **「関連」** と書き、「効果」「〜によって改善した」と書かない。
- 手順2 は開始時1回の横断データ。PC アルゴリズム・SEM・DML の矢印や係数も「関連」。
- 参加者の CSV と出力フォルダはリポジトリに入れない（出力には参加者ごとの値が入る）。`analysis/.gitignore` で CSV・図・出力フォルダを除外しているが、置き場所は `oshifit-study/` の外にする。
- 合成データ（`make_synthetic.py`）の結果は動作確認用。論文・発表に使わない。合成データのフォルダには目印ファイル `合成データ_SYNTHETIC.txt` があり、レポートの冒頭に「合成データ」と出る。

## 準備と実行

```bash
cd oshifit-study
python -m venv .venv && . .venv/bin/activate      # Windows は .venv\Scripts\activate
pip install -r analysis/requirements.txt

# 開発者ページの「分析用にまとめて書き出す（ZIP）」で保存したファイルを、そのまま渡せる（展開しなくてよい）
python -m analysis.run --data ~/oshifit_data/oshifit_data_2027-01-10.zip --out ~/oshifit_results/2027-01-10

# 実データ（フォルダはリポジトリの外）
python -m analysis.run --data ~/oshifit_data/2027-01-10 --out ~/oshifit_results/2027-01-10
# 同じこと：python analysis/run.py --data ... --out ...

# 人数を数える日と、LINE の友だち追加の数（管理画面の値）を指定すると、参加者の流れの図のいちばん上に出る
python -m analysis.run --data ~/oshifit_data/oshifit_data_2027-02-01.zip --out ~/oshifit_results/2027-02-01 --cutoff 2027-02-01 --line-friends 120 --withdrawn 0

# 合成データで動作確認
python -m analysis.make_synthetic --out /tmp/oshifit_synth --n 120
python -m analysis.run --data /tmp/oshifit_synth --out /tmp/oshifit_synth_out

# テスト
python -m pytest analysis/tests -q
```

主な設定：`--boot`（媒介分析と α のブートストラップ、既定 2000）、`--boot-cluster`（k-means 安定性、既定 200）、`--stab`（安定性選択、既定 200）、`--prior-sd`（提案の改善量の事前SD、既定 8 点）、`--seed`、`--steps 0,4,5`（一部だけ。手順0は常に実行）。
120人・既定の回数で数分かかる。人数が足りない方法は止まらずに飛ばし、レポートに「実行しなかった（理由）」と書く。1つの手順が失敗しても次へ進み、`run_log.json` に記録する。

## 標本

- **本分析**：注意確認（Q42 = 2）に合った人、かつプレ実験でない人（`pilot` が baseline・trial のどちらでも 1 でない）。
- **感度分析**：全員（注意確認に合わなかった人・プレ実験の人を含む）。手順4 の主要な ANCOVA を感度分析でも出す。

## 各手順

| 手順 | 何に答えるか | 方法 | 主な出力 |
|---|---|---|---|
| 0 読み込み | データはそろっているか。保存された得点は採点規則どおりか | 項目から得点を計算し直し、保存値と照合（差 0.5 まで一致とみなす）。実行率も weekly から計算し直して照合。以後は計算し直した値を使う | `s0_summary.json`、`s0_score_mismatches.csv`、`s0_clean_main.csv`。参加者の流れの図 `s0_flow.png`（`.svg`・`s0_flow.csv`）、実現可能性の指標 `s0_feasibility.csv`、週ごとの新しい参加 `s0_recruit_weekly.csv`（`feasibility.py`。下の「参加者の流れと実現可能性の指標」） |
| 1 尺度の確認 | 尺度はまとまっているか。5つの要素の構造は成り立つか | Cronbach の α（ブートストラップ95%CI）。5因子（充実7項目＋負担4軸×2項目）の CFA（semopy、CFI・TLI・RMSEA・SRMR）。期待する向きの相関（推し疲れ⇔PSS-J 正、充実⇔WHO-5・SHS 正 など） | `s1_alpha.csv`、`s1_cfa.json`、`s1_validity_checks.csv`、`s1_correlations.csv` |
| 2 開始時の構造 | どんなタイプの人がいるか。性格・活動・負担・幸福度はどう結びついているか | k-means（k = 2〜6、シルエット、ブートストラップ ARI で安定性）。SEM の経路モデル（性格 → 活動の割合 → 5要素 → WHO-5／PSS-J、変数は標準化。式は `step2_baseline.py` の `SEM_DESC`）。PC アルゴリズム（Fisher-z、α = .05）。DML（部分線形モデル、5分割の交差適合 × 5回、ランダムフォレストと LASSO）：SNS の割合（Q24・Q25 の平均）と比較の軸・WHO-5。調整は性格5特性・ほかの活動の割合・年齢 | `s2_kmeans.json`、`s2_kmeans_profile.csv`、`s2_sem.json`、`s2_pc.json`、`s2_dml.json`、`s2_kmeans_k.png` |
| 3 予測 | 開始時の情報から約4週間後の WHO-5・推し疲れをどこまで予測できるか | リッジ回帰。外側10分割で性能（CV R²・RMSE）、内側の RidgeCV で正則化の強さ。「開始時の値をそのまま予測にした場合」の RMSE と比べる | `s3_ridge_cv.csv`、`s3_ridge_coefficients.json` |
| 4 群の比較 | 各群で前後に変化があったか。B と C で最後の値に差があるか | 群内：対応のある t 検定・Wilcoxon、dz。B 対 C：ANCOVA（最後 ~ 群 + 開始時、TIPI も足した版）。傾向スコア（B になる確率、弱い L2 のロジスティック回帰）で安定化 IPW（1〜99パーセンタイルで切り詰め）、重み付き回帰（HC3）。釣り合い（SMD）と有効標本サイズも出す | `s4_paired.csv`、`s4_ancova.csv`、`s4_propensity.json`、`s4_ipw_regression.csv`、`s4_ancova_sensitivity.csv` |
| 5 幸福度の根拠 | WHO-5 が意味のある大きさで上がった人は B に多いか。変化はいつ起きたか。提案を多く実行した人ほど変化したか | WHO-5 が10点以上（0〜100）上がったかの IPW 重み付きロジスティック回帰。線形混合モデル（WHO-5 の3時点：開始時0日・3回目の振り返りの日・最後の調査の日、日数 × 群、人ごとのランダム切片、基準は群C）。用量反応（群B：変化 ~ 実行率 + 開始時、HC3）。媒介（群B：実行率 → 推し疲れの変化 → WHO-5 の変化、パーセンタイル法ブートストラップ） | `s5_improved_logit.json`、`s5_mixed_who5.json`、`s5_dose_response.csv`、`s5_mediation.json`、`s5_who5_trajectory.png` |
| 6 今回追加（探索） | 性格によって結びつきが違うか。変化を予測する特徴はどれか | 交互作用（変化 ~ 群B × 性格、群B内で 実行率 × 性格、HC3、20本を Holm 補正）。LASSO の安定性選択（B∪C、50%の部分標本 × 200回、全体の LassoCV で選んだ α を固定、選択確率 ≥ 0.6 を「安定」） | `s6_interactions.csv`、`s6_stability_selection.csv` |
| 7 研究終了後 | 軸ごと（主）・提案ごと（参考）の改善の見込み（eff）と見込みの幅（±15・±12）を実測でどう直すか | 縮約（正規分布どうしの精度重み付き平均）：事前＝PLANS の eff（SD 8）、観測＝群Bでその提案を選んだ人のその軸の前後差（SE＝SD/√n、下限 1 点）。参考に提案間のばらつき τ をモーメント法で推定した版も出す。見込みの誤差（観測 − 見込み）の絶対値の80パーセンタイルを新しい半幅の候補にし、今の区間に入った割合も出す | `s7_axis_effects.csv`（軸ごと。主に使う）、`plan_effects_updated.json`、`s7_plan_effects.csv`、`prediction_interval_updated.json` |
| 8 毎日の記録と個人補正（2026-11-17 追加） | 毎日の気分・推し疲れはどう動いたか。提案を行った日は気分が高いか。実行は続いたか。本人の記録で直した見込みは当たったか。一人ひとりに信頼できる変化があったか | 8a 線形混合モデル（気分・負担4項目 ~ 日数 × 群、人ごとのランダム切片と傾き。収束しなければ切片だけ）。8b 個人内・個人間に分けた混合モデル（その日の実行の、本人の平均からのずれと本人の平均）。8c 実行（一部も含む）のロジスティック混合モデル（変分ベイズ）と GEE（交換可能相関、頑健SE）。8d アプリと同じ式で個人補正を計算し直し、最後の調査と比べる（平均絶対誤差・80%区間の包含率）。補正の分散 σu・σe を混合モデルで推定。8e RCI（WHO-5・PSS-J、α は逆転をそろえて計算） | `s8a_daily_trend.json`、`s8b_within_between.json`、`s8c_exec_logit.json`、`s8d_prediction_accuracy.csv`、`s8_personal_prediction.csv`、`personal_correction_params.json`、`s8e_rci.csv`、`s8f_n_plans.csv`（提案の数ごとの変化。2つめ0.8倍・3つめ0.6倍の仮定を確かめる） |

最後に全体をまとめた `分析レポート.md` を出力フォルダに書く。

## 参加者の流れと実現可能性の指標（2026-12-10 追加、解析計画 第5節・第11節）

手順0のあとに必ず作る（`feasibility.py`）。
- **参加者の流れの図**（`s0_flow.png`）：LINE の友だち追加（`--line-friends` を指定したとき）→ 登録して同意（ZIP の `README_export.txt` の人数）→ 開始時の質問紙を完了 → 外した人（プレ実験 → メモで除外 → 注意確認の誤答 の順に1つだけ数える）→ 本分析の対象 → 群A・B・C → 期間中／途中でやめた／最後の調査まで → 主要・副次の分析。図は BIZ UDPゴシック（`research-materials/src/fonts/setup_font.sh` で入れてから作る）。
- **期間中**：数えた日（`--asof`。省くと書き出した日時）の時点で、群を決めてから35日（`finalMaxDay`）たっておらず、最後の調査がまだの人。続けている人を「途中でやめた」に数えないため。`--asof` は数える日を決めるだけで、記録をその日で区切る設定ではない。
- **締め日**（`--cutoff 2027-02-01`。解析計画 第3節）：その日の終わり（日本時間）より後に始めた人・後の振り返り・毎日の記録・最後の調査を除いた写しで分析する（元のファイルは変えない）。何を除いたかはレポートの最初に出る。`--asof` を省くと、締め日で人数を数える。
- **同意の撤回**（`--withdrawn N`）：撤回した人の記録は消してあるので書き出しに入らない。消した人数だけを流れの図に出す（手順は `README_ja.md` の「同意の撤回があったとき」）。
- **実現可能性の指標**（`s0_feasibility.csv`。縦長の表：区分・指標・群・値・分子・分母・割合・注。レポートには群ごとに横に並べて出す）
  - 集まり方：友だち追加 → 登録、登録 → 開始時の完了、群の内訳、ボタンの並び順ごとのプランB を選んだ割合
  - 続け方：最後の調査まで答えた割合（期間が終わった人のうち）、途中でやめた人、期間中の人、毎日のアンケートに答えた日数と割合（答えた日数 ÷ 群を決めてからの日数、最大28日）、14日以上答えた人、最後に記録した日、振り返りの回数と6回すべて終えた人
  - 提案：群B の実行率、AI の文で提案を出せた割合と使ったモデル
  - 受け入れ：最後の調査の J1・J2・K1〜K5 の平均と「ややそう思う」以上の割合（群A は聞いていない。K4 は高いほど不安）

## 統計手法の選び方（2026-11-17、研究計画書からの変更）

研究計画書は「無作為割り付け＋2週間の記録だけの期間」を前提に、2週目の値を共変量にした共分散分析と、実行率のロジスティック混合モデルを予定していた。実際の設計は「本人の選択で群が決まる・記録だけの期間はない・28日間・毎日の記録あり」なので、次のように置き換える。

| 問い | 研究計画書 | この研究で使う方法 | 理由 |
|---|---|---|---|
| 主要：B と C で28日目の WHO-5・PSS-J に差があるか | 2週目を共変量にした ANCOVA | **開始時の値を共変量にした ANCOVA**（手順4）。TIPI を足した版も出す。主要2本を Holm 補正 | 記録だけの期間がないので、開始時が最も近い共変量。前後差の t 検定より検出力が高く、開始時の差による偏りも小さい（Vickers & Altman, 2001） |
| 自己選択の偏り | （無作為化で対処） | **傾向スコアの重み付け**（安定化 IPW、手順4）を感度分析。釣り合い（SMD）と有効標本サイズを必ず出す | 群は本人の選択なので、測った共変量の偏りを調整する。重みが極端なときは overlap weights（Li et al., 2018）も候補 |
| 毎日・振り返りの推移 | 混合効果モデル | **線形混合モデル**（日数 × 群、ランダム切片と傾き、手順5・8a） | 欠けた日があっても全員を使える（欠測はランダムに近いと仮定）。人ごとの出発点と変わり方の違いを分けられる（Laird & Ware, 1982） |
| 提案を行った日に気分は良いか | なし | **個人内・個人間に分けた混合モデル**（手順8b） | 「よく行う人ほど元々気分が良い」（個人間）と「同じ人が行った日に気分が良い」（個人内）を混ぜないため（Curran & Bauer, 2011）。個人内の係数が提案の効果に最も近い（ただし因果ではない） |
| 実行は続いたか | ロジスティック混合モデル | **ロジスティック混合モデル**（変分ベイズ）＋**GEE**（手順8c） | 計画書どおりの混合モデルに加え、収束が安定し頑健SEを出せる GEE（Liang & Zeger, 1986）を並べて確かめる |
| 見込みは当たったか（検証項目1） | 予備調査のモデル＋本人の記録での補正（混合モデル） | 最初の見込みと **個人補正（経験ベイズ、ランダム切片）** の見込みを、最後の調査と比べる（MAE・80%区間の包含率、手順8d）。補正の分散も推定し直す | 計画書の「本人の記録で補正」をアプリで実装した（`index.html` の `personalPred`）。同じ式で分析し直すので、アプリの表示と論文の数字がそろう |
| 一人ひとりの変化 | なし | **RCI**（手順8e） | 平均の差だけでなく、測定誤差を超えて良くなった・悪くなった人の数を示せる（Jacobson & Truax, 1991） |
| 多重比較 | 未定 | Holm（下の節） | 主要・副次・探索を分けて補正する |

## 多重比較（Holm）

- **主要（2026-12-03 変更）**：群B（プランB）の前後変化の WHO-5（wb）と PSS-J（pss）の2本（`s4_primary_B.csv`、差の平均の95%CI・dz・対応のある t 検定）。この2本で Holm 補正する。群は本人の選択で、群C（今のまま）がほとんど集まらない見込みのため（12月3日時点の試し：群が決まった10人のうち C は0人）。対照のない前後差なので、**実現可能性の研究**として効果量と信頼区間で報告し、「効果」とは書かない。
- **副次**：B 対 C の ANCOVA（開始時の値で調整）。WHO-5・PSS-J の2本と、SHS・推し疲れ・5要素の7本を分けて Holm 補正。どちらかの群が5人未満なら出さない。IPW 回帰も同じ分け方。毎日の記録の混合モデル（手順8a・8b）も、途中でやめた人の記録まで使えるので重視する。
- 群内の前後比較は群ごとに9変数で Holm（副次）。手順6 の交互作用は20本で Holm（探索）。
- 主要・副次の分け方は、データを見る前に指導教員と確認し、論文の方法の章に書く。

## 仮定と限界

- ANCOVA：開始時の値と最後の値の関係が群で同じ（傾きが平行）、残差がおおむね正規。IPW：測った共変量で選び方の偏りが説明できる（測っていない理由は残る）。傾向スコアの範囲・SMD・有効標本サイズを必ず見る。
- 混合モデル：3回目の振り返りの WHO-5 が抜けた人も、開始時と最後の値で入る（欠測はランダムに近いと仮定）。
- 用量反応・媒介：実行率は本人が決めるので、もともと良くなりやすい人ほど実行した可能性がある。媒介の M と Y は同じ期間の変化で、時間の順序はない。
- CFA：負担の4軸は各2項目なので、識別はできても推定は不安定になりやすい（不適解の警告を出す）。n が 50 未満なら実行しない。
- PC アルゴリズム：推し疲れ（burnout）は4つの負担の軸の平均と同じ情報なので入れていない（入れると相関行列が特異になる）。
- 手順7 の観測は対照のない前後差で、時間の経過・平均への回帰を含む。群Cの同じ軸の変化を並べて出すので、比べて読む。複数の提案を選んだ人は、選んだ全部の提案に重ねて数える（提案ごとの効果は分けられない）。結果を PLANS に入れる前に指導教員と確認する。
- WHO-5 の素点：アプリは欠けた項目を 0 として足すが、分析では欠けたら空（NaN）にする。食い違いは手順0 で一覧になる。

## 出力の読み方

- `分析レポート.md`：手順ごとの人数・表・注意書き。まずここを読む。
- CSV は UTF-8（BOM 付き）で Excel で開ける。JSON は数値の詳細（モデル式、係数、収束の有無）。
- p 値の列は `p`、Holm 補正後は `p_holm`。CI は95%。効果量 dz は「差の平均 ÷ 差の SD」。

## 論文に使う出力

- 方法・結果（主要）：`s0_summary.json`（人数の流れ）、`s4_primary_B.csv`（主要：群B の前後変化）、`s1_alpha.csv`、`s1_cfa.json`、`s4_ancova.csv`（副次：B 対 C）、`s4_ancova_sensitivity.csv`、`s4_ipw_regression.csv`＋`s4_propensity.json`（感度）、`s5_mixed_who5.json`、`s5_improved_logit.json`。
- 結果（副次・探索）：`s4_paired.csv`、`s5_dose_response.csv`、`s5_mediation.json`、`s6_*.csv`、手順2 の出力（横断の関連として）、`s3_ridge_cv.csv`。
- 考察・次の版：`s7_axis_effects.csv`（軸ごと、主）、`plan_effects_updated.json`、`prediction_interval_updated.json`。
- 図：`s2_kmeans_k.png`、`s5_who5_trajectory.png`（BIZ UDPゴシック。`~/.fonts` に字体がないと別の字体になるので、論文用は字体を入れてから作る）。

## 方法の文献（論文に載せる前に原典で確認する）

- Chernozhukov, V., Chetverikov, D., Demirer, M., Duflo, E., Hansen, C., Newey, W., & Robins, J. (2018). Double/debiased machine learning for treatment and structural parameters. *The Econometrics Journal, 21*(1), C1–C68.
- Holm, S. (1979). A simple sequentially rejective multiple test procedure. *Scandinavian Journal of Statistics, 6*(2), 65–70.
- Hu, L., & Bentler, P. M. (1999). Cutoff criteria for fit indexes in covariance structure analysis: Conventional criteria versus new alternatives. *Structural Equation Modeling, 6*(1), 1–55.
- Meinshausen, N., & Bühlmann, P. (2010). Stability selection. *Journal of the Royal Statistical Society: Series B, 72*(4), 417–473.

- Curran, P. J., & Bauer, D. J. (2011). The disaggregation of within-person and between-person effects in longitudinal models of change. *Annual Review of Psychology, 62*, 583–619.
- Jacobson, N. S., & Truax, P. (1991). Clinical significance: A statistical approach to defining meaningful change in psychotherapy research. *Journal of Consulting and Clinical Psychology, 59*(1), 12–19.
- Laird, N. M., & Ware, J. H. (1982). Random-effects models for longitudinal data. *Biometrics, 38*(4), 963–974.
- Li, F., Morgan, K. L., & Zaslavsky, A. M. (2018). Balancing covariates via propensity score weighting. *Journal of the American Statistical Association, 113*(521), 390–400.
- Liang, K.-Y., & Zeger, S. L. (1986). Longitudinal data analysis using generalized linear models. *Biometrika, 73*(1), 13–22.
- Vickers, A. J., & Altman, D. G. (2001). Analysing controlled trials with baseline and follow up measurements. *BMJ, 323*, 1123–1124.

## ファイル

```
analysis/
  run.py             手順0〜7をまとめて実行（CLI）
  common.py          採点・提案一覧の読み込み・保存・Holm・α・縮約・図の字体
  step0_load.py … step8_daily.py   各手順
  feasibility.py     参加者の流れの図と、実現可能性の指標（手順0のあとに実行）
  make_synthetic.py  合成データ（動作確認用）
  tests/test_pipeline.py  採点・α・縮約・Holm・通しの実行のテスト
  requirements.txt
```


## 限界として書くこと（決定 2026-11-17）
- PSS-J は文言・選択肢を変えずに使った。頻度の受け取り方には個人差がある（同じ出来事の数でも「ほとんどなし」と「何度もあった」に分かれうる）。
- 短縮版（`qset=short`）では、採点に使わない17項目を聞いていない。これらの項目を使う分析はできない。
